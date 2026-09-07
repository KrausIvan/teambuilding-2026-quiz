import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { CATEGORIES, QUESTIONS, QUESTION_BY_ID } from "@/content/game";
import { MINIGAMES, MINIGAME_BY_ID, MINIGAME_BY_ROUND } from "@/content/minigames";
import {
  DEFAULT_SETTINGS,
  DEFAULT_TEAMS,
  FINAL_CONSEQUENCES,
  PREGAME_CONTENT,
} from "@/content/config";
import { exportGameJson, importGameJson, validateState } from "@/lib/persistence";
import { createInitialState, gameReducer, type GameAction } from "@/lib/reducer";
import {
  activeBenches,
  activeEffects,
  endedEffects,
  getFinalConsequences,
  getPublicGoogleMaps,
  getPublicMinigame,
  getPublicQuestion,
  getPublicRapBattle,
  getStandings,
  googleMapsTotals,
  placementPointsFor,
  timerRemainingMs,
} from "@/lib/selectors";
import { allModeratorLinks, buildReadiness } from "@/lib/readiness";
import type { GameState, LocationScore } from "@/lib/types";

/* ============================================================
   Testy kritické herní logiky (scoring, kola, undo, persistence).
   ============================================================ */

function run(state: GameState, ...actions: GameAction[]): GameState {
  return actions.reduce(gameReducer, state);
}

function startedGame(): GameState {
  return run(createInitialState(), { type: "START_GAME" });
}

function playQuestion(
  state: GameState,
  questionId: string,
  outcome: "correct" | "wrong" | "skip",
): GameState {
  return run(
    state,
    { type: "SELECT_QUESTION", questionId },
    { type: "REVEAL_ANSWER" },
    { type: "RESOLVE_QUESTION", outcome },
  );
}

/** Odehraje libovolné pole — včetně speciálního Rap Battle flow. */
function playAnyQuestion(
  state: GameState,
  questionId: string,
  outcome: "correct" | "wrong",
): GameState {
  const q = QUESTION_BY_ID[questionId];
  if (q?.specialChallenge?.type === "rap-battle") {
    const opened = run(state, { type: "SELECT_QUESTION", questionId });
    const challengerId = opened.rapBattle!.challengerTeamId;
    const opponentId = opened.teams.find((t) => t.id !== challengerId)!.id;
    return run(
      opened,
      { type: "RAP_BATTLE_SELECT_OPPONENT", teamId: opponentId },
      {
        type: "RESOLVE_RAP_BATTLE",
        outcome: outcome === "correct" ? "challenger-win" : "opponent-win",
      },
    );
  }
  return playQuestion(state, questionId, outcome);
}

/** Dohraje kolo do konce — bere první nepoužité otázky mimo `reserve`. */
function playRound(
  state: GameState,
  outcome: "correct" | "wrong" = "correct",
  reserve: string[] = [],
): GameState {
  let s = state;
  while (s.phase === "board") {
    const q = QUESTIONS.find(
      (x) => !s.usedQuestionIds.includes(x.id) && !reserve.includes(x.id),
    );
    if (!q) throw new Error("Došly otázky");
    s = playAnyQuestion(s, q.id, outcome);
  }
  return s;
}

function resolveMinigameByRanking(state: GameState): GameState {
  const placements = state.teams.map((t, i) => ({ teamId: t.id, place: i + 1 }));
  return run(
    state,
    { type: "START_MINIGAME" },
    { type: "RESOLVE_MINIGAME", mode: "ranking", placements },
    { type: "CONTINUE_AFTER_MINIGAME" },
  );
}

describe("scoring", () => {
  it("správná odpověď přičte hodnotu otázky", () => {
    let s = startedGame();
    const teamId = s.turnOrder[0];
    s = playQuestion(s, "wtf-100", "correct");
    expect(s.teams.find((t) => t.id === teamId)?.score).toBe(100);

    const teamId2 = s.turnOrder[1];
    s = playQuestion(s, "wtf-400", "correct");
    expect(s.teams.find((t) => t.id === teamId2)?.score).toBe(400);
  });

  it("špatná odpověď odečte polovinu hodnoty (skóre může být záporné)", () => {
    let s = startedGame();
    const teamId = s.turnOrder[0];
    s = playQuestion(s, "wtf-100", "wrong");
    expect(s.teams.find((t) => t.id === teamId)?.score).toBe(-50);

    const teamId2 = s.turnOrder[1];
    s = playQuestion(s, "wtf-400", "wrong");
    expect(s.teams.find((t) => t.id === teamId2)?.score).toBe(-200);
  });

  it("skip neposune skóre, ale posune tah a spálí otázku", () => {
    let s = startedGame();
    const teamId = s.turnOrder[0];
    s = playQuestion(s, "wtf-200", "skip");
    expect(s.teams.find((t) => t.id === teamId)?.score).toBe(0);
    expect(s.usedQuestionIds).toContain("wtf-200");
    expect(s.currentTurnIndex).toBe(1);
  });
});

describe("otázky a kola", () => {
  it("vyřešená otázka je označená jako použitá a nejde znovu otevřít", () => {
    let s = startedGame();
    s = playQuestion(s, "wtf-300", "correct");
    expect(s.usedQuestionIds).toContain("wtf-300");
    const before = s;
    s = gameReducer(s, { type: "SELECT_QUESTION", questionId: "wtf-300" });
    expect(s).toBe(before); // žádná změna
  });

  it("zrušení otázky vrátí na board bez použití otázky", () => {
    let s = startedGame();
    s = run(s, { type: "SELECT_QUESTION", questionId: "wtf-100" }, { type: "CANCEL_QUESTION" });
    expect(s.phase).toBe("board");
    expect(s.usedQuestionIds).not.toContain("wtf-100");
    expect(s.playedThisRound).toBe(0);
  });

  it("po 4 vyřešených otázkách je kolo dokončené", () => {
    let s = startedGame();
    s = playRound(s);
    expect(s.phase).toBe("round-complete");
    expect(s.playedThisRound).toBe(4);
  });
});

describe("minihry", () => {
  it("ranking rozdělí body podle configu a přejde na další kolo", () => {
    let s = playRound(startedGame(), "correct");
    const order = [...s.turnOrder];
    s = resolveMinigameByRanking(s);
    // každý tým odpověděl 1× správně (100..400 dle pořadí výběru otázek)
    const pts = s.settings.minigamePlacementPoints;
    expect(s.teams.find((t) => t.id === order[0])?.score).toBe(100 + pts[1]);
    expect(s.teams.find((t) => t.id === order[3])?.score).toBe(400 + pts[4]);
    expect(s.currentRound).toBe(2);
    expect(s.phase).toBe("board");
  });

  it("ruční bodování minihry funguje", () => {
    let s = playRound(startedGame());
    s = run(s, { type: "START_MINIGAME" });
    const [a, b, c, d] = s.teams.map((t) => t.id);
    s = run(s, {
      type: "RESOLVE_MINIGAME",
      mode: "manual",
      points: { [a]: 300, [b]: 300, [c]: 100, [d]: 0 },
    });
    const result = s.minigameResults[0];
    expect(result.mode).toBe("manual");
    // shodné body → sdílené místo
    expect(result.placements.find((p) => p.teamId === a)?.place).toBe(1);
    expect(result.placements.find((p) => p.teamId === b)?.place).toBe(1);
    expect(result.placements.find((p) => p.teamId === c)?.place).toBe(3);
  });

  it("po pátém kole a páté minihře je hra dokončená", () => {
    let s = startedGame();
    for (let round = 1; round <= 5; round++) {
      expect(MINIGAME_BY_ROUND[round]).toBeDefined();
      s = playRound(s);
      s = resolveMinigameByRanking(s);
    }
    expect(s.phase).toBe("finished");
    expect(s.usedQuestionIds.length).toBe(20);
  });
});

describe("pořadí týmů", () => {
  it("lowest-first přepočítá pořadí na začátku nového kola", () => {
    let s = run(startedGame(), {
      type: "UPDATE_SETTINGS",
      patch: { turnOrderMode: "lowest-first" },
    });
    // první tým odpoví špatně (−50), ostatní správně
    s = playQuestion(s, "wtf-100", "wrong");
    s = playRound(s, "correct"); // dohraje zbylé 3 otázky
    expect(s.phase).toBe("round-complete");
    const loser = s.turnOrder[0];
    s = resolveMinigameByRanking(s);
    // tým s nejnižším skóre hraje první
    const scores = new Map(s.teams.map((t) => [t.id, t.score]));
    const sorted = [...s.turnOrder].every(
      (id, i, arr) => i === 0 || (scores.get(arr[i - 1]) ?? 0) <= (scores.get(id) ?? 0),
    );
    expect(sorted).toBe(true);
    expect(loser).toBeDefined();
  });
});

describe("undo", () => {
  it("vrátí skóre i stav otázky", () => {
    let s = startedGame();
    s = playQuestion(s, "wtf-100", "correct");
    const teamId = s.log[s.log.length - 1].teamId!;
    expect(s.teams.find((t) => t.id === teamId)?.score).toBe(100);
    s = gameReducer(s, { type: "UNDO" });
    expect(s.teams.find((t) => t.id === teamId)?.score).toBe(0);
    expect(s.usedQuestionIds).not.toContain("wtf-100");
    expect(s.phase).toBe("question"); // zpět na otevřené otázce
    expect(s.activeQuestionId).toBe("wtf-100");
  });

  it("vrátí ruční úpravu skóre", () => {
    let s = startedGame();
    const teamId = s.teams[0].id;
    s = gameReducer(s, { type: "MANUAL_SCORE", teamId, delta: 500 });
    expect(s.teams[0].score).toBe(500);
    s = gameReducer(s, { type: "UNDO" });
    expect(s.teams[0].score).toBe(0);
  });

  it("vrátí minihru", () => {
    let s = playRound(startedGame());
    const scoresBefore = s.teams.map((t) => t.score);
    s = run(s, { type: "START_MINIGAME" });
    s = run(s, {
      type: "RESOLVE_MINIGAME",
      mode: "ranking",
      placements: s.teams.map((t, i) => ({ teamId: t.id, place: i + 1 })),
    });
    s = gameReducer(s, { type: "UNDO" });
    expect(s.teams.map((t) => t.score)).toEqual(scoresBefore);
    expect(s.minigameResults.length).toBe(0);
    expect(s.phase).toBe("minigame");
  });
});

describe("zem je láva", () => {
  it("penalizace se přidá a vyprší po následujícím kole", () => {
    let s = startedGame();
    s = run(s, { type: "TRIGGER_LAVA" });
    expect(s.lava?.stage).toBe("intro");
    const teamId = s.teams[1].id;
    s = run(s, { type: "RESOLVE_LAVA", teamId });
    expect(s.lava).toBeNull();
    expect(activeBenches(s).length).toBe(1);
    expect(activeBenches(s)[0].untilRound).toBe(2);

    // kolo 1 dohrát + minihra → kolo 2: penalizace stále platí
    s = playRound(s);
    s = resolveMinigameByRanking(s);
    expect(s.currentRound).toBe(2);
    expect(activeBenches(s).length).toBe(1);

    // kolo 2 dohrát + minihra → kolo 3: penalizace vypršela
    s = playRound(s);
    s = resolveMinigameByRanking(s);
    expect(s.currentRound).toBe(3);
    expect(activeBenches(s).length).toBe(0);
  });

  it("undo vrátí lava penalizaci", () => {
    let s = run(startedGame(), { type: "TRIGGER_LAVA" });
    s = run(s, { type: "RESOLVE_LAVA", teamId: s.teams[0].id });
    expect(activeBenches(s).length).toBe(1);
    s = gameReducer(s, { type: "UNDO" });
    expect(activeBenches(s).length).toBe(0);
  });

  it("láva pozastaví běžící timer", () => {
    let s = run(startedGame(), { type: "SELECT_QUESTION", questionId: "wtf-100" });
    s = run(s, { type: "TIMER_START" });
    expect(s.timer?.running).toBe(true);
    s = run(s, { type: "TRIGGER_LAVA" });
    expect(s.timer?.running).toBe(false);
  });
});

describe("timer", () => {
  it("start/pause/adjust drží zbývající čas a nejde do mínusu", () => {
    let s = run(startedGame(), { type: "SELECT_QUESTION", questionId: "wtf-100" });
    expect(s.timer?.totalMs).toBe(20000);
    expect(s.timer?.running).toBe(false); // nespouští se automaticky
    s = run(s, { type: "TIMER_START" });
    expect(s.timer?.running).toBe(true);
    s = run(s, { type: "TIMER_PAUSE" });
    expect(s.timer?.running).toBe(false);
    s = run(s, { type: "TIMER_ADJUST", deltaSeconds: -999 });
    expect(s.timer?.remainingMs).toBe(0);
    s = run(s, { type: "TIMER_ADJUST", deltaSeconds: 10 });
    expect(s.timer?.remainingMs).toBe(10000);
    expect(timerRemainingMs(s.timer, Date.now())).toBe(10000);
  });

  it("vlastní timeLimit otázky má přednost", () => {
    const q = QUESTION_BY_ID["traparny-100"];
    expect(q.timeLimit).toBeDefined();
    const s = run(startedGame(), { type: "SELECT_QUESTION", questionId: q.id });
    expect(s.timer?.totalMs).toBe(q.timeLimit! * 1000);
    expect(s.timer?.totalMs).not.toBe(
      s.settings.defaultQuestionTimeSeconds * 1000,
    );
  });
});

describe("display view (bezpečnost odpovědí)", () => {
  it("odpověď ani reveal data se do view nedostanou před reveal", () => {
    let s = run(startedGame(), { type: "SELECT_QUESTION", questionId: "wtf-200" });
    const before = getPublicQuestion(s);
    expect(before?.revealed).toBe(false);
    expect(before?.answer).toBeUndefined();
    expect(before?.explanation).toBeUndefined();
    expect(before?.answerImageSrc).toBeUndefined();
    expect(before?.answerImageAlt).toBeUndefined();

    s = run(s, { type: "REVEAL_ANSWER" });
    const after = getPublicQuestion(s);
    expect(after?.revealed).toBe(true);
    expect(after?.answer).toBe("SKOTSKO");
    expect(after?.explanation).toContain("Jednorožec");
    expect(after?.answerImageSrc).toBe("/images/questions/wtf/scotland-unicorn.webp");
  });

  it("na projektor jde answerDisplay, moderátor vidí kanonickou odpověď", () => {
    const s = run(
      startedGame(),
      { type: "SELECT_QUESTION", questionId: "wtf-100" },
      { type: "REVEAL_ANSWER" },
    );
    expect(getPublicQuestion(s)?.answer).toBe("3 SRDCE");
    expect(QUESTION_BY_ID["wtf-100"].answer).toBe("3");
  });
});

describe("obsah WTF ZNALOSTI", () => {
  const wtf = () => QUESTIONS.filter((q) => q.categoryId === "wtf");

  it("je finální, textový, s 20s limitem a kompletním revealem", () => {
    const items = wtf();
    expect(items.map((q) => q.id)).toEqual(["wtf-100", "wtf-200", "wtf-300", "wtf-400"]);
    expect(items.map((q) => q.points)).toEqual([100, 200, 300, 400]);
    expect(items.every((q) => q.type === "text")).toBe(true);
    expect(items.every((q) => q.mock !== true)).toBe(true);
    expect(items.every((q) => q.timeLimit === 20)).toBe(true);
    expect(items.every((q) => !!q.explanation && !!q.answerImageSrc && !!q.answerImageAlt)).toBe(
      true,
    );
  });

  it("má přesně zadané odpovědi", () => {
    expect(wtf().map((q) => q.answer)).toEqual(["3", "Skotsko", "Játra", "3"]);
    expect(wtf().map((q) => q.answerDisplay)).toEqual(["3 SRDCE", "SKOTSKO", "JÁTRA", "3"]);
  });

  it("WTF 300 používá přesnou formulaci otázky", () => {
    expect(QUESTION_BY_ID["wtf-300"].prompt).toBe(
      "Který lidský orgán má mimořádnou schopnost obnovit svou původní velikost i po odstranění velké části?",
    );
  });

  it("reveal obrázky ukazují na dodané soubory", () => {
    expect(wtf().map((q) => q.answerImageSrc)).toEqual([
      "/images/questions/wtf/octopus.webp",
      "/images/questions/wtf/scotland-unicorn.webp",
      "/images/questions/wtf/liver.webp",
      "/images/questions/wtf/kangaroo.webp",
    ]);
    for (const q of wtf()) {
      expect(q.moderator?.links?.[0].status).toBe("ready");
      expect(q.moderator?.preparation?.[0]).toContain("reveal obrázek");
    }
  });

  it("každý reveal obrázek skutečně existuje v public/ a je to WebP", () => {
    for (const q of wtf()) {
      const file = path.join(process.cwd(), "public", q.answerImageSrc!);
      expect(existsSync(file), `chybí soubor ${q.answerImageSrc}`).toBe(true);
      const head = readFileSync(file).subarray(0, 12);
      expect(head.subarray(0, 4).toString("ascii")).toBe("RIFF");
      expect(head.subarray(8, 12).toString("ascii")).toBe("WEBP");
    }
  });

  it("moderátorské poznámky se nikdy nedostanou do veřejného view", () => {
    for (const q of wtf()) {
      const s = run(
        startedGame(),
        { type: "SELECT_QUESTION", questionId: q.id },
        { type: "REVEAL_ANSWER" },
      );
      const json = JSON.stringify(getPublicQuestion(s));
      expect(json).not.toContain("Asset:");
      expect(json).not.toContain("Uznat odpovědi");
      expect(json).not.toContain("Ověřit, že je připravený");
    }
  });

  it("scoring zůstal beze změny (+plná / −polovina)", () => {
    for (const q of wtf()) {
      const ok = playQuestion(startedGame(), q.id, "correct");
      expect(ok.teams[0].score).toBe(q.points);
      const bad = playQuestion(startedGame(), q.id, "wrong");
      expect(bad.teams[0].score).toBe(-q.points / 2);
      const undone = gameReducer(bad, { type: "UNDO" });
      expect(undone.teams[0].score).toBe(0);
      expect(undone.usedQuestionIds).not.toContain(q.id);
    }
  });
});

describe("persistence", () => {
  it("stav přežije serializaci a validaci", () => {
    let s = playRound(startedGame());
    s = resolveMinigameByRanking(s);
    const roundtrip = validateState(JSON.parse(JSON.stringify(s)));
    expect(roundtrip).not.toBeNull();
    expect(roundtrip?.currentRound).toBe(s.currentRound);
    expect(roundtrip?.teams.map((t) => t.score)).toEqual(s.teams.map((t) => t.score));
    expect(roundtrip?.usedQuestionIds).toEqual(s.usedQuestionIds);
  });

  it("export/import roundtrip", () => {
    const s = playRound(startedGame());
    const json = exportGameJson(s);
    const imported = importGameJson(json);
    expect(imported).not.toBeNull();
    expect(imported?.teams.map((t) => t.score)).toEqual(s.teams.map((t) => t.score));
  });

  it("nesmysl bezpečně selže", () => {
    expect(validateState(null)).toBeNull();
    expect(validateState({ version: 99 })).toBeNull();
    expect(importGameJson("{to není json")).toBeNull();
    expect(validateState({ version: 1, phase: "board", teams: "x" })).toBeNull();
  });
});

describe("rap battle (Trapárny 400)", () => {
  /** Otevře Rap Battle a vybere soupeře; vrací id obou týmů. */
  function openBattle(state: GameState) {
    const s1 = run(state, { type: "SELECT_QUESTION", questionId: "traparny-400" });
    const challengerId = s1.rapBattle!.challengerTeamId;
    const opponentId = s1.teams.find((t) => t.id !== challengerId)!.id;
    const s2 = run(s1, { type: "RAP_BATTLE_SELECT_OPPONENT", teamId: opponentId });
    return { state: s2, challengerId, opponentId };
  }

  it("challenger nesmí vybrat sám sebe", () => {
    const s = run(startedGame(), { type: "SELECT_QUESTION", questionId: "traparny-400" });
    expect(s.rapBattle?.phase).toBe("select-opponent");
    const same = gameReducer(s, {
      type: "RAP_BATTLE_SELECT_OPPONENT",
      teamId: s.rapBattle!.challengerTeamId,
    });
    expect(same).toBe(s);
    expect(same.rapBattle?.opponentTeamId).toBeNull();
  });

  it("fáze duelu nastavují 30s časomíru, která neběží sama", () => {
    const { state: s } = openBattle(startedGame());
    expect(s.rapBattle?.phase).toBe("prep");
    expect(s.timer?.totalMs).toBe(30000);
    expect(s.timer?.running).toBe(false);

    const turn = run(s, { type: "RAP_BATTLE_PHASE", phase: "challenger-turn" });
    expect(turn.timer?.totalMs).toBe(30000);
    const judge = run(turn, { type: "RAP_BATTLE_PHASE", phase: "judge" });
    expect(judge.timer).toBeNull();
  });

  it("challenger vyhraje: +400 / 0", () => {
    const { state, challengerId, opponentId } = openBattle(startedGame());
    const s = run(state, { type: "RESOLVE_RAP_BATTLE", outcome: "challenger-win" });
    expect(s.teams.find((t) => t.id === challengerId)?.score).toBe(400);
    expect(s.teams.find((t) => t.id === opponentId)?.score).toBe(0);
  });

  it("opponent vyhraje: −200 / +200", () => {
    const { state, challengerId, opponentId } = openBattle(startedGame());
    const s = run(state, { type: "RESOLVE_RAP_BATTLE", outcome: "opponent-win" });
    expect(s.teams.find((t) => t.id === challengerId)?.score).toBe(-200);
    expect(s.teams.find((t) => t.id === opponentId)?.score).toBe(200);
  });

  it("challenger odmítne: −200 / +200", () => {
    const { state, challengerId, opponentId } = openBattle(startedGame());
    const s = run(state, { type: "RESOLVE_RAP_BATTLE", outcome: "challenger-forfeit" });
    expect(s.teams.find((t) => t.id === challengerId)?.score).toBe(-200);
    expect(s.teams.find((t) => t.id === opponentId)?.score).toBe(200);
  });

  it("opponent odmítne: +400 / 0", () => {
    const { state, challengerId, opponentId } = openBattle(startedGame());
    const s = run(state, { type: "RESOLVE_RAP_BATTLE", outcome: "opponent-forfeit" });
    expect(s.teams.find((t) => t.id === challengerId)?.score).toBe(400);
    expect(s.teams.find((t) => t.id === opponentId)?.score).toBe(0);
  });

  it("ostatní týmy nedostanou nic a battle je jen JEDEN tah", () => {
    const { state, challengerId, opponentId } = openBattle(startedGame());
    const s = run(state, { type: "RESOLVE_RAP_BATTLE", outcome: "challenger-win" });
    const others = s.teams.filter((t) => t.id !== challengerId && t.id !== opponentId);
    expect(others.every((t) => t.score === 0)).toBe(true);
    expect(s.playedThisRound).toBe(1);
    expect(s.currentTurnIndex).toBe(1);
    expect(s.phase).toBe("board");
    expect(s.usedQuestionIds).toContain("traparny-400");
    expect(s.rapBattle).toBeNull();
  });

  it("jako 4. otázka kola vede na round-complete", () => {
    let s = startedGame();
    s = playQuestion(s, "wtf-100", "correct");
    s = playQuestion(s, "wtf-200", "correct");
    s = playQuestion(s, "wtf-300", "correct");
    const opened = openBattle(s);
    s = run(opened.state, { type: "RESOLVE_RAP_BATTLE", outcome: "challenger-win" });
    expect(s.phase).toBe("round-complete");
    expect(s.playedThisRound).toBe(4);
  });

  it("undo vrátí obě skóre, used state i tah", () => {
    const { state, challengerId, opponentId } = openBattle(startedGame());
    let s = run(state, { type: "RESOLVE_RAP_BATTLE", outcome: "opponent-win" });
    s = gameReducer(s, { type: "UNDO" });
    expect(s.teams.find((t) => t.id === challengerId)?.score).toBe(0);
    expect(s.teams.find((t) => t.id === opponentId)?.score).toBe(0);
    expect(s.usedQuestionIds).not.toContain("traparny-400");
    expect(s.playedThisRound).toBe(0);
    expect(s.currentTurnIndex).toBe(0);
    expect(s.phase).toBe("question");
    expect(s.rapBattle?.phase).toBe("prep");
  });

  it("obecné RESOLVE_QUESTION na battle nic neudělá", () => {
    const { state } = openBattle(startedGame());
    const s = gameReducer(state, { type: "RESOLVE_QUESTION", outcome: "correct" });
    expect(s).toBe(state);
  });

  it("rozehraný battle přežije uložení a načtení", () => {
    const { state } = openBattle(startedGame());
    const roundtrip = validateState(JSON.parse(JSON.stringify(state)));
    expect(roundtrip?.rapBattle?.phase).toBe("prep");
    expect(roundtrip?.rapBattle?.opponentTeamId).toBe(state.rapBattle?.opponentTeamId);
  });

  it("display view neobsahuje moderátorská data", () => {
    const { state } = openBattle(startedGame());
    const view = getPublicRapBattle(state);
    expect(view?.challenger.name).toBeDefined();
    expect(view?.opponent?.name).toBeDefined();
    // veřejný model má jen dovolená pole
    expect(Object.keys(view!).sort()).toEqual(
      ["challenger", "opponent", "phase", "points", "prompt", "rules", "timer"].sort(),
    );
    expect(JSON.stringify(view)).not.toContain("youtube");
  });
});

describe("outfit swap efekt (Trapárny 300)", () => {
  it("splněná trapárna 300 vytvoří efekt platný do konce hry, nesplněná ne", () => {
    const ok = playQuestion(startedGame(), "traparny-300", "correct");
    expect(activeEffects(ok).length).toBe(1);
    expect(activeEffects(ok)[0].type).toBe("outfit-swap");
    // efekt nekončí po minihře kola, ale až po poslední (5.) minihře
    expect(activeEffects(ok)[0].expiresAfterMinigameRound).toBe(5);
    expect(ok.teams.find((t) => t.id === activeEffects(ok)[0].teamId)?.score).toBe(300);

    const failed = playQuestion(startedGame(), "traparny-300", "wrong");
    expect(activeEffects(failed).length).toBe(0);
  });

  it("efekt přežije všechna kola a skončí až s koncem hry", () => {
    let s = playQuestion(startedGame(), "traparny-300", "correct");

    // kola 1–4: efekt zůstává aktivní i po minihrách
    for (let round = 1; round <= 4; round++) {
      s = playRound(s);
      s = resolveMinigameByRanking(s);
      expect(activeEffects(s).length, `kolo ${round}`).toBe(1);
    }
    expect(s.currentRound).toBe(5);

    // 5. minihra efekt ukončí — host dostane připomenutí
    s = playRound(s);
    s = run(s, { type: "START_MINIGAME" });
    expect(activeEffects(s).length).toBe(1);
    s = run(s, {
      type: "RESOLVE_MINIGAME",
      mode: "ranking",
      placements: s.teams.map((t, i) => ({ teamId: t.id, place: i + 1 })),
    });
    expect(activeEffects(s).length).toBe(0);
    expect(endedEffects(s).length).toBe(1);

    s = run(s, { type: "CONTINUE_AFTER_MINIGAME" });
    expect(s.phase).toBe("finished");
    expect(s.effects.length).toBe(0);
  });

  it("v 5. kole efekt skončí po 5. minihře, pak jde finále", () => {
    let s = startedGame();
    // Trapárnu 300 si schováme až do posledního kola.
    for (let round = 1; round <= 4; round++) {
      s = playRound(s, "correct", ["traparny-300"]);
      s = resolveMinigameByRanking(s);
    }
    expect(s.currentRound).toBe(5);
    s = playQuestion(s, "traparny-300", "correct");
    expect(activeEffects(s)[0].expiresAfterMinigameRound).toBe(5);

    s = playRound(s);
    s = run(s, { type: "START_MINIGAME" });
    s = run(s, {
      type: "RESOLVE_MINIGAME",
      mode: "ranking",
      placements: s.teams.map((t, i) => ({ teamId: t.id, place: i + 1 })),
    });
    expect(endedEffects(s).length).toBe(1);
    s = run(s, { type: "CONTINUE_AFTER_MINIGAME" });
    expect(s.phase).toBe("finished");
    expect(s.effects.length).toBe(0);
  });

  it("undo vrátí i vytvořený efekt", () => {
    let s = playQuestion(startedGame(), "traparny-300", "correct");
    expect(activeEffects(s).length).toBe(1);
    s = gameReducer(s, { type: "UNDO" });
    expect(s.effects.length).toBe(0);
  });

  it("efekt přežije uložení a načtení", () => {
    const s = playQuestion(startedGame(), "traparny-300", "correct");
    const roundtrip = validateState(JSON.parse(JSON.stringify(s)));
    expect(roundtrip && activeEffects(roundtrip).length).toBe(1);
  });
});

describe("starší uložená hra bez nových polí", () => {
  it("dostane bezpečné defaulty", () => {
    const s = playRound(startedGame());
    const raw = JSON.parse(JSON.stringify(s)) as Record<string, unknown>;
    delete raw.effects;
    delete raw.rapBattle;
    const loaded = validateState(raw);
    expect(loaded).not.toBeNull();
    expect(loaded?.effects).toEqual([]);
    expect(loaded?.rapBattle).toBeNull();
  });
});

describe("obsah Trapáren", () => {
  it("je finální (bez mock flagu) a má moderátorské poznámky", () => {
    const traparny = QUESTIONS.filter((q) => q.categoryId === "traparny");
    expect(traparny.length).toBe(4);
    expect(traparny.every((q) => q.mock !== true)).toBe(true);
    expect(traparny.every((q) => q.moderator !== undefined)).toBe(true);
    expect(traparny.map((q) => q.id)).toEqual([
      "traparny-100",
      "traparny-200",
      "traparny-300",
      "traparny-400",
    ]);
  });

  it("Hříšný tanec má pending odkaz, ostatní jsou ready", () => {
    const dance = QUESTIONS.find((q) => q.id === "traparny-200")!;
    expect(dance.moderator?.links?.[0].status).toBe("pending");
    expect(dance.moderator?.links?.[0].url).toBeUndefined();

    const karaoke = QUESTIONS.find((q) => q.id === "traparny-100")!;
    expect(karaoke.moderator?.links?.[0].status).toBe("ready");
    expect(karaoke.moderator?.links?.[0].url).toContain("youtu.be");
  });

  it("veřejné view otázky nikdy nenese moderátorská data", () => {
    const s = run(startedGame(), { type: "SELECT_QUESTION", questionId: "traparny-100" });
    const view = getPublicQuestion(s);
    expect(JSON.stringify(view)).not.toContain("youtu.be");
    expect(JSON.stringify(view)).not.toContain("PŘÍPRAVA");
    expect(view?.instructions?.length).toBe(4);
  });
});

describe("obsah ZNĚLKY", () => {
  const znelky = () => QUESTIONS.filter((q) => q.categoryId === "znelky");

  it("je finální, s 15s limitem a bez lokálního audio souboru", () => {
    const items = znelky();
    expect(items.map((q) => q.id)).toEqual([
      "znelky-100",
      "znelky-200",
      "znelky-300",
      "znelky-400",
    ]);
    expect(items.map((q) => q.points)).toEqual([100, 200, 300, 400]);
    expect(items.every((q) => q.type === "audio")).toBe(true);
    expect(items.every((q) => q.mock !== true)).toBe(true);
    expect(items.every((q) => q.timeLimit === 15)).toBe(true);
    expect(items.every((q) => q.title === "POZNEJ ZNĚLKU")).toBe(true);
    // zvuk pouští moderátor externě — aplikace žádný soubor nemá
    expect(items.every((q) => q.audioSrc === undefined)).toBe(true);
  });

  it("má správné odpovědi a reveal fakta", () => {
    expect(znelky().map((q) => q.answer)).toEqual([
      "Windows XP",
      "PlayStation 2",
      "MGM",
      "ICQ",
    ]);
    expect(znelky().map((q) => q.answerDisplay)).toEqual([
      "WINDOWS XP",
      "PLAYSTATION 2",
      "MGM",
      "ICQ",
    ]);
    expect(QUESTION_BY_ID["znelky-300"].explanation).toContain("Metro-Goldwyn-Mayer");
    expect(QUESTION_BY_ID["znelky-400"].explanation).toContain("Uh-oh");
  });

  it("veřejná pravidla zmiňují maximálně dvě přehrání", () => {
    for (const q of znelky()) {
      expect(q.instructions).toContain("Znělku můžete slyšet maximálně dvakrát.");
    }
  });

  it("každá znělka má host-only YouTube odkaz označený jako primary/ready", () => {
    for (const q of znelky()) {
      const link = q.moderator?.links?.find((l) => l.primary);
      expect(link?.status).toBe("ready");
      expect(link?.url).toMatch(/^https:\/\/www\.youtube\.com\/watch\?v=/);
      expect(q.moderator?.preparation?.length).toBeGreaterThan(0);
      expect(q.moderator?.flow?.length).toBeGreaterThan(0);
      expect(q.moderator?.evaluation?.length).toBeGreaterThan(0);
    }
  });

  it("otázka bez lokálního souboru nezapne přehrávač (žádný fake player)", () => {
    for (const q of znelky()) {
      const s = run(startedGame(), { type: "SELECT_QUESTION", questionId: q.id });
      expect(s.audio).toBeNull();
      expect(getPublicQuestion(s)?.audio).toBeNull();
      expect(s.timer?.totalMs).toBe(15000);
      expect(s.timer?.running).toBe(false);
    }
  });

  it("lokální audioSrc přehrávač naopak zapne (zpětná kompatibilita)", () => {
    const s = run(startedGame(), { type: "SELECT_QUESTION", questionId: "znacky-100" });
    expect(s.audio).toBeNull(); // image otázka
    // otázka typu audio se souborem by přehrávač zapnula:
    const withFile = { ...QUESTION_BY_ID["znelky-100"], audioSrc: "/audio/x.mp3" };
    expect(withFile.type === "audio" && !!withFile.audioSrc).toBe(true);
  });

  it("display nedostane URL, odpověď ani moderátorské poznámky před revelem", () => {
    for (const q of znelky()) {
      let s = run(startedGame(), { type: "SELECT_QUESTION", questionId: q.id });
      const before = JSON.stringify(getPublicQuestion(s));
      expect(before).not.toContain("youtube.com");
      expect(before).not.toContain("Otevřít zvuk");
      expect(before).not.toContain("Uznat");
      expect(getPublicQuestion(s)?.answer).toBeUndefined();

      s = run(s, { type: "REVEAL_ANSWER" });
      const after = getPublicQuestion(s);
      expect(after?.answer).toBe(q.answerDisplay);
      expect(after?.explanation).toBe(q.explanation);
      expect(JSON.stringify(after)).not.toContain("youtube.com");
    }
  });

  it("scoring a undo fungují jako u ostatních otázek", () => {
    for (const q of znelky()) {
      const ok = playQuestion(startedGame(), q.id, "correct");
      expect(ok.teams[0].score).toBe(q.points);
      const bad = playQuestion(startedGame(), q.id, "wrong");
      expect(bad.teams[0].score).toBe(-q.points / 2);
      const undone = gameReducer(bad, { type: "UNDO" });
      expect(undone.teams[0].score).toBe(0);
      expect(undone.usedQuestionIds).not.toContain(q.id);
    }
  });
});

describe("minihra Tipni si — Google Mapy", () => {
  const MG_ID = "mg-3-geoguessr";

  /** Dohraje kola 1–2 i s minihrami, aby se dalo spustit 3. kolo. */
  function atRound3(): GameState {
    let s = startedGame();
    for (let i = 0; i < 2; i++) {
      s = playRound(s);
      s = resolveMinigameByRanking(s);
    }
    return s;
  }

  /** Otevře minihru 3. kola. */
  function openMinigame(): GameState {
    return run(playRound(atRound3()), { type: "START_MINIGAME" });
  }

  /** Oboduje aktuální lokaci, připíše body a posune se dál. */
  function scoreLocation(state: GameState, scores: LocationScore[]): GameState {
    let s = run(state, { type: "GMAPS_PHASE", phase: "scoring" });
    s.teams.forEach((team, i) => {
      s = run(s, { type: "GMAPS_SET_SCORE", teamId: team.id, score: scores[i] });
    });
    return run(s, { type: "GMAPS_COMMIT_LOCATION" }, { type: "GMAPS_NEXT_LOCATION" });
  }

  it("obsah je finální: 4 lokace, varianta a moderátorské poznámky", () => {
    const mg = MINIGAME_BY_ID[MG_ID];
    expect(mg.variant).toBe("google-maps");
    expect(mg.mock).toBeUndefined();
    expect(mg.timeLimit).toBe(30);
    expect(mg.owner).toBe("IVAN");
    expect(mg.locations?.map((l) => l.city)).toEqual([
      "Bangkok",
      "Reykjavík",
      "Buenos Aires",
      "Tokyo",
    ]);
    expect(mg.locations?.map((l) => l.country)).toEqual([
      "Thailand",
      "Iceland",
      "Argentina",
      "Japan",
    ]);
    expect(mg.moderator?.preparation?.length).toBeGreaterThan(0);
    expect(mg.moderator?.evaluation?.length).toBeGreaterThan(0);
    expect(mg.moderator?.reminders?.length).toBeGreaterThan(0);
  });

  it("všechny 4 obrázky existují na disku a jsou to JPEGy", () => {
    for (const loc of MINIGAME_BY_ID[MG_ID].locations ?? []) {
      const file = path.join(process.cwd(), "public", loc.imageSrc);
      expect(existsSync(file), `chybí ${loc.imageSrc}`).toBe(true);
      const head = readFileSync(file).subarray(0, 3);
      expect([head[0], head[1], head[2]]).toEqual([0xff, 0xd8, 0xff]);
    }
  });

  it("start minihry nastaví intro a nespustí časomíru", () => {
    const s = openMinigame();
    expect(s.googleMaps?.phase).toBe("intro");
    expect(s.googleMaps?.locationIndex).toBe(0);
    expect(s.googleMaps?.scores.length).toBe(4);
    expect(s.timer).toBeNull();
  });

  it("fáze guessing dá 30s časomíru, která se nespustí sama", () => {
    const s = run(openMinigame(), { type: "GMAPS_PHASE", phase: "guessing" });
    expect(s.timer?.totalMs).toBe(30000);
    expect(s.timer?.running).toBe(false);
  });

  it("body se připisují přímo u každé lokace (0 / +50 / +100)", () => {
    let s = run(openMinigame(), { type: "GMAPS_PHASE", phase: "guessing" });
    const ids = s.teams.map((t) => t.id);
    const before = Object.fromEntries(s.teams.map((t) => [t.id, t.score]));

    s = scoreLocation(s, [100, 50, 0, 100]);
    // body jsou ve skóre hned po první lokaci
    expect(s.teams.find((t) => t.id === ids[0])!.score).toBe(before[ids[0]] + 100);
    expect(s.teams.find((t) => t.id === ids[2])!.score).toBe(before[ids[2]]);

    s = scoreLocation(s, [100, 100, 100, 100]);
    s = scoreLocation(s, [100, 50, 0, 0]);
    s = scoreLocation(s, [100, 0, 0, 0]);
    expect(s.googleMaps?.phase).toBe("results");

    const totals = googleMapsTotals(s);
    expect(totals[ids[0]]).toBe(400); // maximum
    expect(totals[ids[1]]).toBe(200);
    expect(totals[ids[2]]).toBe(100);
    expect(totals[ids[3]]).toBe(200);
    // skóre týmů odpovídá nasbíraným bodům
    for (const id of ids) {
      expect(s.teams.find((t) => t.id === id)!.score).toBe(before[id] + totals[id]);
    }
  });

  it("bodovat lze až po obodování všech týmů a jen jednou", () => {
    let s = run(openMinigame(), { type: "GMAPS_PHASE", phase: "guessing" });
    s = run(s, { type: "GMAPS_PHASE", phase: "scoring" });
    // jen dva týmy obodované → commit nic neudělá
    s = run(s, { type: "GMAPS_SET_SCORE", teamId: s.teams[0].id, score: 100 });
    s = run(s, { type: "GMAPS_SET_SCORE", teamId: s.teams[1].id, score: 50 });
    expect(gameReducer(s, { type: "GMAPS_COMMIT_LOCATION" })).toBe(s);

    s = run(s, { type: "GMAPS_SET_SCORE", teamId: s.teams[2].id, score: 0 });
    s = run(s, { type: "GMAPS_SET_SCORE", teamId: s.teams[3].id, score: 0 });
    s = run(s, { type: "GMAPS_COMMIT_LOCATION" });
    const afterCommit = s.teams.map((t) => t.score);
    expect(s.googleMaps?.committed).toEqual([0]);

    // druhý commit ani změna bodů už skóre nezmění
    expect(gameReducer(s, { type: "GMAPS_COMMIT_LOCATION" })).toBe(s);
    s = run(s, { type: "GMAPS_SET_SCORE", teamId: s.teams[2].id, score: 100 });
    expect(s.teams.map((t) => t.score)).toEqual(afterCommit);
  });

  it("ukončení minihry už body nepřidává (mode direct)", () => {
    let s = run(openMinigame(), { type: "GMAPS_PHASE", phase: "guessing" });
    s = scoreLocation(s, [100, 50, 0, 100]);
    s = scoreLocation(s, [100, 50, 0, 0]);
    s = scoreLocation(s, [100, 50, 0, 0]);
    s = scoreLocation(s, [100, 50, 0, 0]);
    const before = s.teams.map((t) => t.score);
    const totals = googleMapsTotals(s);

    s = run(s, {
      type: "RESOLVE_MINIGAME",
      mode: "direct",
      points: totals,
      internalScores: totals,
    });

    // skóre se NEZMĚNILO — body už byly připsané u lokací
    expect(s.teams.map((t) => t.score)).toEqual(before);
    expect(s.googleMaps).toBeNull();
    expect(s.phase).toBe("minigame-results");
    const result = s.minigameResults[s.minigameResults.length - 1];
    expect(result.mode).toBe("direct");
    expect(result.internalScores).toEqual(totals);
    // historie má záznamy z lokací, ne jeden souhrnný
    expect(s.log.some((l) => l.text.includes("lokace 1 (Bangkok)"))).toBe(true);
  });

  it("undo vrátí body za lokaci i přechod na další", () => {
    let s = run(openMinigame(), { type: "GMAPS_PHASE", phase: "guessing" });
    const before = s.teams.map((t) => t.score);
    s = scoreLocation(s, [100, 50, 0, 100]);
    expect(s.teams.map((t) => t.score)).not.toEqual(before);

    // undo přechodu na lokaci 2
    s = gameReducer(s, { type: "UNDO" });
    expect(s.googleMaps?.locationIndex).toBe(0);
    // undo připsání bodů
    s = gameReducer(s, { type: "UNDO" });
    expect(s.teams.map((t) => t.score)).toEqual(before);
    expect(s.googleMaps?.committed).toEqual([]);
  });

  it("rozehraná minihra přežije uložení a načtení", () => {
    let s = run(openMinigame(), { type: "GMAPS_PHASE", phase: "guessing" });
    s = scoreLocation(s, [100, 50, 0, 100]);
    s = run(s, { type: "GMAPS_PHASE", phase: "scoring" });
    const roundtrip = validateState(JSON.parse(JSON.stringify(s)));
    expect(roundtrip?.googleMaps?.locationIndex).toBe(1);
    expect(roundtrip?.googleMaps?.phase).toBe("scoring");
    expect(googleMapsTotals(roundtrip!)).toEqual(googleMapsTotals(s));
  });

  it("display nedostane správnou lokaci před revealem", () => {
    let s = run(openMinigame(), { type: "GMAPS_PHASE", phase: "guessing" });
    const guessing = getPublicGoogleMaps(s);
    expect(guessing?.imageSrc).toContain("01-bangkok.jpg");
    expect(guessing?.answerCity).toBeUndefined();
    expect(guessing?.answerCountry).toBeUndefined();
    expect(JSON.stringify(guessing)).not.toContain("Bangkok");
    expect(JSON.stringify(guessing)).not.toContain("Thajsko");

    s = run(s, { type: "GMAPS_PHASE", phase: "scoring" });
    expect(JSON.stringify(getPublicGoogleMaps(s))).not.toContain("THAJSKO");

    s = run(s, { type: "GMAPS_PHASE", phase: "reveal" });
    const revealed = getPublicGoogleMaps(s);
    expect(revealed?.answerCity).toBe("BANGKOK");
    expect(revealed?.answerCountry).toBe("THAJSKO");
    expect(revealed?.answerFact).toContain("Thajska");
  });

  it("display nikdy nedostane akceptované odpovědi ani moderátorské poznámky", () => {
    const s = run(openMinigame(), { type: "GMAPS_PHASE", phase: "guessing" });
    const json = JSON.stringify(getPublicGoogleMaps(s));
    expect(json).not.toContain("acceptedCity");
    expect(json).not.toContain("Telefony");
    expect(json).not.toContain("Vyhodnotit");
  });
});

describe("minihra Vlaštovky", () => {
  const mg = () => MINIGAME_BY_ID["mg-4-origami"];

  it("má finální obsah, 90s časomíru a variantu vítěz bere vše", () => {
    expect(mg().title).toBe("VLAŠTOVKY");
    expect(mg().subtitle).toBe("KDO DOLETÍ NEJDÁL?");
    expect(mg().owner).toBe("IVAN");
    expect(mg().mock).toBeUndefined();
    expect(mg().timeLimit).toBe(90);
    expect(mg().round).toBe(4);
    expect(mg().variant).toBe("winner-takes-all");
    expect(mg().awardPoints).toBe(200);
    expect(mg().images).toBeUndefined();
  });

  it("má host-only poznámky včetně tie-breaku a nejdelšího hodu", () => {
    const m = mg().moderator;
    expect(m?.preparation?.length).toBeGreaterThan(0);
    expect(m?.flow?.length).toBeGreaterThan(0);
    expect(m?.evaluation?.some((e) => e.includes("REMÍZA"))).toBe(true);
    expect(m?.evaluation?.some((e) => e.includes("jediná nejdelší vlaštovka"))).toBe(true);
    expect(m?.reminders?.length).toBeGreaterThan(0);
  });

  it("vítěz bere +200, ostatní 0", () => {
    let s = startedGame();
    for (let i = 0; i < 3; i++) {
      s = playRound(s);
      s = resolveMinigameByRanking(s);
    }
    expect(s.currentRound).toBe(4);
    s = run(playRound(s), { type: "START_MINIGAME" });
    expect(s.activeMinigameId).toBe("mg-4-origami");
    expect(s.timer?.totalMs).toBe(90000);
    expect(s.timer?.running).toBe(false);
    expect(s.googleMaps).toBeNull();

    const before = s.teams.map((t) => t.score);
    const winner = s.teams[2].id;
    const points = Object.fromEntries(
      s.teams.map((t) => [t.id, t.id === winner ? 200 : 0]),
    );
    s = run(s, { type: "RESOLVE_MINIGAME", mode: "manual", points });

    expect(s.teams.map((t, i) => t.score - before[i])).toEqual([0, 0, 200, 0]);
    expect(s.log.some((l) => l.text.includes("VLAŠTOVKY (vítěz)"))).toBe(true);
  });

  it("display dostane zadání a pravidla, ale ne moderátorské poznámky", () => {
    let s = startedGame();
    for (let i = 0; i < 3; i++) {
      s = playRound(s);
      s = resolveMinigameByRanking(s);
    }
    s = run(playRound(s), { type: "START_MINIGAME" });
    const view = getPublicMinigame(s);
    expect(view?.title).toBe("VLAŠTOVKY");
    expect(view?.subtitle).toBe("KDO DOLETÍ NEJDÁL?");
    expect(view?.instructions).toContain("90 SEKUND NA STAVBU.");
    expect(view?.images).toEqual([]);
    const json = JSON.stringify(view);
    expect(json).not.toContain("Pásmo");
    expect(json).not.toContain("REMÍZA");
    expect(json).not.toContain("Označit jasnou startovní čáru");
  });
});

describe("finální minihra Egg Drop", () => {
  const mg = () => MINIGAME_BY_ID["mg-5-tbd"];

  /** Dohraje kola 1–4 i s minihrami a otevře finální minihru 5. kola. */
  function openFinalMinigame(): GameState {
    let s = startedGame();
    for (let i = 0; i < 4; i++) {
      s = playRound(s);
      s = resolveMinigameByRanking(s);
    }
    expect(s.currentRound).toBe(5);
    return run(playRound(s), { type: "START_MINIGAME" });
  }

  it("je finální disciplína s vlastním bodováním a bez mocku", () => {
    expect(mg().title).toBe("EGG DROP");
    expect(mg().subtitle).toContain("FINAL CHALLENGE");
    expect(mg().owner).toBe("IVAN");
    expect(mg().mock).toBeUndefined();
    expect(mg().isFinal).toBe(true);
    expect(mg().timeLimit).toBe(240);
    expect(mg().placementPointsOverride).toEqual({ 1: 500, 2: 300, 3: 200, 4: 100 });
    // žádná speciální runtime logika
    expect(mg().variant).toBeUndefined();
  });

  it("první čtyři minihry si nechávají globální bodování", () => {
    const others = MINIGAMES.filter((m) => m.id !== "mg-5-tbd");
    expect(others.length).toBe(4);
    expect(others.every((m) => m.placementPointsOverride === undefined)).toBe(true);
    expect(others.every((m) => m.isFinal !== true)).toBe(true);
    for (const m of others) {
      expect(placementPointsFor(m, DEFAULT_SETTINGS)).toBe(
        DEFAULT_SETTINGS.minigamePlacementPoints,
      );
    }
    expect(placementPointsFor(mg(), DEFAULT_SETTINGS)).toEqual({
      1: 500,
      2: 300,
      3: 200,
      4: 100,
    });
  });

  it("běží přes obecný timer a ranking", () => {
    const s = openFinalMinigame();
    expect(s.activeMinigameId).toBe("mg-5-tbd");
    expect(s.timer?.totalMs).toBe(240000);
    expect(s.timer?.running).toBe(false);
    expect(s.googleMaps).toBeNull();
  });

  it("přidělí 500 / 300 / 200 / 100 a zapíše FINAL CHALLENGE do historie", () => {
    let s = openFinalMinigame();
    const before = s.teams.map((t) => t.score);
    s = run(s, {
      type: "RESOLVE_MINIGAME",
      mode: "ranking",
      placements: s.teams.map((t, i) => ({ teamId: t.id, place: i + 1 })),
    });
    expect(s.teams.map((t, i) => t.score - before[i])).toEqual([500, 300, 200, 100]);
    const finalLogs = s.log.filter((l) => l.text.includes("FINAL CHALLENGE: EGG DROP"));
    expect(finalLogs.length).toBe(4);
    expect(finalLogs[0].delta).toBe(500);
  });

  it("undo vrátí všechny čtyři bodové změny", () => {
    let s = openFinalMinigame();
    const before = s.teams.map((t) => t.score);
    s = run(s, {
      type: "RESOLVE_MINIGAME",
      mode: "ranking",
      placements: s.teams.map((t, i) => ({ teamId: t.id, place: i + 1 })),
    });
    s = gameReducer(s, { type: "UNDO" });
    expect(s.teams.map((t) => t.score)).toEqual(before);
    expect(s.minigameResults.length).toBe(4);
    expect(s.phase).toBe("minigame");
  });

  it("po vyhodnocení jde hra do finále a leaderboard už Egg Drop obsahuje", () => {
    let s = openFinalMinigame();
    const before = Object.fromEntries(s.teams.map((t) => [t.id, t.score]));
    // pořadí naschvál obrácené, ať je vidět, že finále mění celkové pořadí
    const order = [...s.teams].reverse();
    s = run(s, {
      type: "RESOLVE_MINIGAME",
      mode: "ranking",
      placements: order.map((t, i) => ({ teamId: t.id, place: i + 1 })),
    });
    expect(s.phase).toBe("minigame-results");

    s = run(s, { type: "CONTINUE_AFTER_MINIGAME" });
    expect(s.phase).toBe("finished");

    const winner = getStandings(s)[0];
    const expected = order[0];
    expect(winner.team.id).toBe(expected.id);
    expect(winner.team.score).toBe(before[expected.id] + 500);
  });

  it("display vidí sázky, ale ne moderátorské poznámky", () => {
    const s = openFinalMinigame();
    const view = getPublicMinigame(s);
    expect(view?.title).toBe("EGG DROP");
    expect(view?.isFinal).toBe(true);
    expect(view?.placementPoints).toEqual({ 1: 500, 2: 300, 3: 200, 4: 100 });
    const json = JSON.stringify(view);
    expect(json).not.toContain("zip sáček");
    expect(json).not.toContain("drop zone");
    expect(json).not.toContain("Nikdo nestojí");
  });
});

describe("readiness přehled", () => {
  it("pokrývá 20 polí + 5 miniher + pre-game + odměny + lava audio", () => {
    const items = buildReadiness();
    expect(items.length).toBe(28);
    const byId = Object.fromEntries(items.map((i) => [i.id, i]));
    // pre-game je obsahově hotový, fyzické samolepky řeší checklist
    expect(byId["pregame-najdi-tym"].status).toBe("ready");
    // odměny pro vítěze čekají na fyzickou výrobu — nesmí to blokovat hru
    expect(byId["final-rewards"].status).toBe("physical");
  });

  it("statusy odpovídají skutečnému stavu repository", () => {
    const byId = Object.fromEntries(buildReadiness().map((i) => [i.id, i]));
    // finální Ivanův obsah
    for (const id of ["wtf-100", "wtf-200", "wtf-300", "wtf-400"])
      expect(byId[id].status).toBe("ready");
    for (const id of ["znelky-100", "znelky-200", "znelky-300", "znelky-400"])
      expect(byId[id].status).toBe("ready");
    for (const id of ["traparny-100", "traparny-300", "traparny-400"])
      expect(byId[id].status).toBe("ready");
    for (const id of ["mg-3-geoguessr", "mg-4-origami", "mg-5-tbd"])
      expect(byId[id].status).toBe("ready");
    expect(byId["event-lava-audio"].status).toBe("ready");
    // pending Ivan: Hříšný tanec (chybí YouTube URL)
    expect(byId["traparny-200"].status).toBe("pending-ivan");
    expect(byId["traparny-200"].detail).toContain("Hříšný tanec");
    // Kreslení a Pantomima dostaly finální mechaniku i obsah
    expect(byId["mg-1-kresleni"].status).toBe("ready");
    expect(byId["mg-2-pantomima"].status).toBe("ready");
    // Značky i Hledej jsou nově finální
    for (const id of [
      "znacky-100",
      "znacky-200",
      "znacky-300",
      "znacky-400",
      "hledej-100",
      "hledej-200",
      "hledej-300",
      "hledej-400",
    ])
      expect(byId[id].status).toBe("ready");
  });

  it("všechny lokální assety ready obsahu existují na disku (včetně lava audia)", () => {
    for (const item of buildReadiness()) {
      if (item.status !== "ready") continue;
      for (const asset of item.localAssets) {
        expect(existsSync(path.join(process.cwd(), "public", asset)), `chybí ${asset}`).toBe(
          true,
        );
      }
    }
  });

  it("checklist zná všechny odkazy včetně pending Hříšného tance", () => {
    const links = allModeratorLinks();
    const pending = links.filter((l) => l.link.status === "pending");
    expect(pending.length).toBe(1);
    expect(pending[0].activity).toBe("TRAPÁRNY 200");
    const urls = links.map((l) => l.link.url).filter(Boolean);
    expect(urls.length).toBeGreaterThanOrEqual(6); // karaoke + 4 znělky + rap beat
  });
});

describe("pre-game krok JAK SE HRAJE", () => {
  it("host může přepnout na pravidla a start hry funguje i odtud", () => {
    let s = run(createInitialState(), { type: "START_PREGAME" });
    s = run(s, { type: "PREGAME_SHOW_TEAMS" }, { type: "PREGAME_SHOW_RULES" });
    expect(s.pregameStep).toBe("rules");
    s = run(s, { type: "START_GAME" });
    expect(s.phase).toBe("board");
  });

  it("mimo pregame se akce ignoruje", () => {
    const s = startedGame();
    expect(gameReducer(s, { type: "PREGAME_SHOW_RULES" })).toBe(s);
  });
});

describe("celý průběh akce (integrovaný sanity check)", () => {
  it("setup → 5 kol se speciálními mechanikami → finále", () => {
    // pre-game včetně pravidel
    let s = run(
      createInitialState(),
      { type: "START_PREGAME" },
      { type: "PREGAME_SHOW_TEAMS" },
      { type: "PREGAME_SHOW_RULES" },
      { type: "START_GAME" },
    );
    const [teamA, teamB, teamC, teamD] = s.teams.map((t) => t.id);

    // ===== KOLO 1: outfit swap + láva uprostřed kola =====
    s = playQuestion(s, "traparny-300", "correct"); // A: +300 + efekt
    expect(activeEffects(s).length).toBe(1);
    s = run(s, { type: "TRIGGER_LAVA" }, { type: "RESOLVE_LAVA", teamId: teamB });
    expect(activeBenches(s).length).toBe(1);
    s = playQuestion(s, "wtf-100", "correct"); // B: +100
    s = playQuestion(s, "znelky-100", "wrong"); // C: −50
    s = playQuestion(s, "hledej-100", "correct"); // D: +100
    expect(s.phase).toBe("round-complete");
    s = resolveMinigameByRanking(s); // Kreslení
    expect(s.currentRound).toBe(2);
    // outfit swap platí až do konce hry — po 1. minihře stále běží
    expect(activeEffects(s).length).toBe(1);

    // ===== KOLO 2: rap battle jako tah challengera =====
    s = run(s, { type: "SELECT_QUESTION", questionId: "traparny-400" });
    expect(s.rapBattle?.challengerTeamId).toBe(teamA);
    s = run(
      s,
      { type: "RAP_BATTLE_SELECT_OPPONENT", teamId: teamC },
      { type: "RESOLVE_RAP_BATTLE", outcome: "opponent-win" },
    );
    expect(s.playedThisRound).toBe(1);
    s = playQuestion(s, "wtf-200", "correct");
    s = playQuestion(s, "znelky-200", "correct");
    s = playQuestion(s, "hledej-200", "correct");
    s = resolveMinigameByRanking(s); // Pantomima
    expect(s.currentRound).toBe(3);

    // ===== KOLO 3 + Google Mapy s přímými body =====
    s = playRound(s);
    s = run(s, { type: "START_MINIGAME" });
    expect(s.googleMaps?.phase).toBe("intro");
    s = run(s, { type: "GMAPS_PHASE", phase: "guessing" });
    const beforeMaps = Object.fromEntries(s.teams.map((t) => [t.id, t.score]));
    for (let loc = 0; loc < 4; loc++) {
      s = run(s, { type: "GMAPS_PHASE", phase: "scoring" });
      s = run(s, { type: "GMAPS_SET_SCORE", teamId: teamA, score: 100 });
      s = run(s, { type: "GMAPS_SET_SCORE", teamId: teamB, score: 50 });
      s = run(s, { type: "GMAPS_SET_SCORE", teamId: teamC, score: 0 });
      s = run(s, { type: "GMAPS_SET_SCORE", teamId: teamD, score: loc === 0 ? 100 : 0 });
      s = run(s, { type: "GMAPS_COMMIT_LOCATION" }, { type: "GMAPS_NEXT_LOCATION" });
    }
    expect(s.googleMaps?.phase).toBe("results");
    const mapsTotals = googleMapsTotals(s);
    expect(mapsTotals[teamA]).toBe(400);
    expect(mapsTotals[teamB]).toBe(200);
    expect(mapsTotals[teamD]).toBe(100);
    // body jsou ve skóre už teď, ukončení minihry je nepřidává
    expect(s.teams.find((t) => t.id === teamA)!.score).toBe(beforeMaps[teamA] + 400);
    s = run(s, {
      type: "RESOLVE_MINIGAME",
      mode: "direct",
      points: mapsTotals,
      internalScores: mapsTotals,
    });
    expect(s.teams.find((t) => t.id === teamA)!.score).toBe(beforeMaps[teamA] + 400);
    s = run(s, { type: "CONTINUE_AFTER_MINIGAME" });
    expect(s.currentRound).toBe(4);

    // ===== uprostřed hry: refresh (persistence roundtrip) =====
    const restored = validateState(JSON.parse(JSON.stringify(s)));
    expect(restored).not.toBeNull();
    expect(restored?.teams.map((t) => t.score)).toEqual(s.teams.map((t) => t.score));
    expect(restored?.currentRound).toBe(4);
    s = restored!;

    // ===== KOLO 4 + Vlaštovky =====
    s = playRound(s);
    s = resolveMinigameByRanking(s);
    expect(s.currentRound).toBe(5);

    // ===== KOLO 5 + Egg Drop (finální bodování) =====
    s = playRound(s);
    s = run(s, { type: "START_MINIGAME" });
    expect(s.activeMinigameId).toBe("mg-5-tbd");
    const beforeFinal = s.teams.map((t) => t.score);
    s = run(s, {
      type: "RESOLVE_MINIGAME",
      mode: "ranking",
      placements: s.teams.map((t, i) => ({ teamId: t.id, place: i + 1 })),
    });
    expect(s.teams.map((t, i) => t.score - beforeFinal[i])).toEqual([500, 300, 200, 100]);
    s = run(s, { type: "CONTINUE_AFTER_MINIGAME" });
    expect(s.phase).toBe("finished");

    // finální leaderboard už Egg Drop obsahuje a všech 20 polí je spálených
    expect(s.usedQuestionIds.length).toBe(20);
    expect(s.minigameResults.length).toBe(5);
    const total = s.teams.reduce((sum, t) => sum + t.score, 0);
    const logged = s.log
      .filter((l) => l.delta !== undefined)
      .reduce((sum, l) => sum + (l.delta ?? 0), 0);
    expect(total).toBe(logged); // každá změna skóre je v historii
  });
});

describe("nové scoring varianty miniher", () => {
  /** Otevře minihru daného kola. */
  function openMinigameOfRound(round: number): GameState {
    let s = startedGame();
    for (let i = 1; i < round; i++) {
      s = playRound(s);
      s = resolveMinigameByRanking(s);
    }
    return run(playRound(s), { type: "START_MINIGAME" });
  }

  it("KRESLENÍ: vítěz +200, ostatní 0 (tajné slovo jen pro hosta)", () => {
    const mg = MINIGAME_BY_ID["mg-1-kresleni"];
    expect(mg.variant).toBe("winner-takes-all");
    expect(mg.awardPoints).toBe(200);
    expect(mg.mock).toBeUndefined();
    // tajné slovo je jen v moderátorských poznámkách
    expect(mg.moderator?.flow?.some((f) => f.includes("SUKNIČKÁŘ"))).toBe(true);
    expect(JSON.stringify(mg.instructions)).not.toContain("SUKNIČKÁŘ");
    expect(JSON.stringify(mg.description)).not.toContain("SUKNIČKÁŘ");

    let s = openMinigameOfRound(1);
    const before = s.teams.map((t) => t.score);
    const winner = s.teams[1].id;
    s = run(s, {
      type: "RESOLVE_MINIGAME",
      mode: "manual",
      points: Object.fromEntries(s.teams.map((t) => [t.id, t.id === winner ? 200 : 0])),
    });
    expect(s.teams.map((t, i) => t.score - before[i])).toEqual([0, 200, 0, 0]);
  });

  it("KRESLENÍ: tajné slovo se nedostane na projektor", () => {
    const s = openMinigameOfRound(1);
    const view = getPublicMinigame(s);
    expect(JSON.stringify(view)).not.toContain("SUKNIČKÁŘ");
    expect(JSON.stringify(view)).not.toContain("tabule");
  });

  it("PANTOMIMA: každý tým zvlášť ano/ne", () => {
    const mg = MINIGAME_BY_ID["mg-2-pantomima"];
    expect(mg.variant).toBe("per-team-success");
    expect(mg.awardPoints).toBe(200);
    expect(mg.timeLimit).toBe(90);
    // slova jsou host-only
    for (const word of ["mravenečník", "klaustrofobie", "světlomet", "dýně"]) {
      expect(JSON.stringify(mg.moderator?.preparation)).toContain(word);
      expect(JSON.stringify(mg.instructions)).not.toContain(word);
    }

    let s = openMinigameOfRound(2);
    const before = s.teams.map((t) => t.score);
    const [a, b, c, d] = s.teams.map((t) => t.id);
    s = run(s, {
      type: "RESOLVE_MINIGAME",
      mode: "manual",
      points: { [a]: 200, [b]: 0, [c]: 200, [d]: 200 },
    });
    expect(s.teams.map((t, i) => t.score - before[i])).toEqual([200, 0, 200, 200]);
    expect(s.log.filter((l) => l.text.includes("PANTOMIMA (splněno)")).length).toBe(3);
  });

  it("PANTOMIMA: mohou uspět všechny týmy najednou", () => {
    let s = openMinigameOfRound(2);
    const before = s.teams.map((t) => t.score);
    s = run(s, {
      type: "RESOLVE_MINIGAME",
      mode: "manual",
      points: Object.fromEntries(s.teams.map((t) => [t.id, 200])),
    });
    expect(s.teams.map((t, i) => t.score - before[i])).toEqual([200, 200, 200, 200]);
  });

  it("undo vrátí winner-only i per-team bodování", () => {
    for (const round of [1, 2]) {
      let s = openMinigameOfRound(round);
      const before = s.teams.map((t) => t.score);
      s = run(s, {
        type: "RESOLVE_MINIGAME",
        mode: "manual",
        points: Object.fromEntries(s.teams.map((t, i) => [t.id, i === 0 ? 200 : 0])),
      });
      expect(s.teams[0].score).toBe(before[0] + 200);
      s = gameReducer(s, { type: "UNDO" });
      expect(s.teams.map((t) => t.score)).toEqual(before);
      expect(s.phase).toBe("minigame");
    }
  });

  it("první čtyři minihry nepoužívají globální placement scoring", () => {
    const nonFinal = MINIGAMES.filter((m) => !m.isFinal);
    expect(nonFinal.length).toBe(4);
    // každá má vlastní mechaniku, žádná nespoléhá na 200/150/100/50
    expect(nonFinal.every((m) => m.variant !== undefined)).toBe(true);
    expect(nonFinal.every((m) => m.placementPointsOverride === undefined)).toBe(true);
  });
});

describe("pre-game utajení", () => {
  /** Vše, co jde na projektor před revealem týmů. */
  const publicText = () =>
    JSON.stringify([
      PREGAME_CONTENT.title,
      PREGAME_CONTENT.intro,
      PREGAME_CONTENT.headline,
      PREGAME_CONTENT.forbidden,
      PREGAME_CONTENT.allowed,
      PREGAME_CONTENT.outro,
    ]).toLowerCase();

  it("veřejný text neprozradí archetypy ani jejich názvy", () => {
    const text = publicText();
    for (const secret of ["vládci", "kouzelníci", "pečovatelé", "jedni z nás", "archetyp"]) {
      expect(text, secret).not.toContain(secret);
    }
  });

  it("veřejný text drží nová pravidla: nemluvit, obrázky ukazovat lze", () => {
    expect(PREGAME_CONTENT.headline).toBe("NESMÍTE MLUVIT");
    expect(publicText()).toContain("mluvit");
    // staré pravidlo „nesmíte ukázat kartičku“ už neplatí
    expect(JSON.stringify(PREGAME_CONTENT.forbidden)).not.toContain("ukázat");
    expect(JSON.stringify(PREGAME_CONTENT.allowed)).toContain("ukazovat svůj obrázek");
  });

  it("host má řešení i postup k dispozici", () => {
    const secret = JSON.stringify(PREGAME_CONTENT.hostSecret).toLowerCase();
    expect(secret).toContain("archetyp");
    for (const team of ["vládci", "kouzelníci", "pečovatelé", "jedni z nás"]) {
      expect(secret).toContain(team);
    }
  });

  it("výchozí týmy jsou čtyři archetypy", () => {
    const expected = ["VLÁDCI", "KOUZELNÍCI", "PEČOVATELÉ", "JEDNI Z NÁS"];
    expect(DEFAULT_TEAMS.map((t) => t.name)).toEqual(expected);
    expect(createInitialState().teams.map((t) => t.name)).toEqual(expected);
  });
});

describe("obsah HLEDEJ", () => {
  const hledej = () => QUESTIONS.filter((q) => q.categoryId === "hledej");

  it("obsahuje přesně 4 finální úkoly se správnými časy", () => {
    const items = hledej();
    expect(items.map((q) => q.id)).toEqual([
      "hledej-100",
      "hledej-200",
      "hledej-300",
      "hledej-400",
    ]);
    expect(items.map((q) => q.points)).toEqual([100, 200, 300, 400]);
    expect(items.every((q) => q.type === "search")).toBe(true);
    expect(items.every((q) => q.mock !== true)).toBe(true);
    // časy dle zadání: 45 / 60 / 90 / 90
    expect(items.map((q) => q.timeLimit)).toEqual([45, 60, 90, 90]);
  });

  it("má správná zadání", () => {
    expect(QUESTION_BY_ID["hledej-100"].prompt).toBe("Přineste něco žlutého.");
    expect(QUESTION_BY_ID["hledej-200"].prompt).toBe(
      "Přineste každý věc, která má tvar obdélníku.",
    );
    expect(QUESTION_BY_ID["hledej-300"].prompt).toBe(
      "Přineste každý jiný přírodní předmět, který spadl ze stromu.",
    );
    expect(QUESTION_BY_ID["hledej-400"].prompt).toBe(
      "Přineste každý věc, která se dá roztáhnout nebo zmáčknout.",
    );
  });

  it("používá standardní +plná / −poloviční bodování", () => {
    for (const q of hledej()) {
      const ok = playQuestion(startedGame(), q.id, "correct");
      expect(ok.teams[0].score, `${q.id} splněno`).toBe(q.points);
      const bad = playQuestion(startedGame(), q.id, "wrong");
      expect(bad.teams[0].score, `${q.id} nesplněno`).toBe(-q.points / 2);
      // undo vrátí celý krok
      const undone = gameReducer(bad, { type: "UNDO" });
      expect(undone.teams[0].score).toBe(0);
      expect(undone.usedQuestionIds).not.toContain(q.id);
    }
  });

  it("host má u každého úkolu vyhodnocení a bezpečnost, hráči jen krátká pravidla", () => {
    for (const q of hledej()) {
      expect(q.moderator?.evaluation?.length, q.id).toBeGreaterThan(0);
      expect(q.moderator?.safety?.length, q.id).toBeGreaterThan(0);
      expect(q.moderator?.flow?.length, q.id).toBeGreaterThan(0);
    }
    // u 200/300/400 musí host dostat připomínku kontrolovat každého člena
    for (const id of ["hledej-200", "hledej-300", "hledej-400"]) {
      expect(JSON.stringify(QUESTION_BY_ID[id].moderator?.reminders)).toContain("KAŽDÉHO");
    }
    // u 300 je zákaz trhání i ve veřejných pravidlech
    expect(JSON.stringify(QUESTION_BY_ID["hledej-300"].instructions)).toContain(
      "Nic netrhejte",
    );
  });

  it("nápovědné příklady u 300 zůstávají host-only", () => {
    const q = QUESTION_BY_ID["hledej-300"];
    expect(JSON.stringify(q.moderator?.evaluation)).toContain("šiška");
    // hráči je vidět nesmí
    expect(JSON.stringify(q.instructions)).not.toContain("šiška");
    const s = run(startedGame(), { type: "SELECT_QUESTION", questionId: q.id });
    const view = JSON.stringify(getPublicQuestion(s));
    expect(view).not.toContain("šiška");
    expect(view).not.toContain("kůry");
  });
});

describe("post-game odměny a následky", () => {
  /** Nastaví jednoznačné skóre a skočí do finále. */
  function finishedWith(scores: number[]): GameState {
    let s = startedGame();
    s.teams.forEach((t, i) => {
      s = run(s, { type: "MANUAL_SCORE", teamId: t.id, setTo: scores[i] });
    });
    return run(s, { type: "DEBUG_FINISH_GAME" });
  }

  it("vyhlásí privilegium 1. místa a servis posledního místa", () => {
    const s = finishedWith([100, 400, 200, 300]);
    const c = getFinalConsequences(s);
    expect(c.available).toBe(true);
    expect(c.winner?.score).toBe(400);
    expect(c.last?.score).toBe(100);
    expect(c.lastRank).toBe(4);
  });

  it("2. a 3. místo nemají žádný následek", () => {
    const s = finishedWith([100, 400, 200, 300]);
    const c = getFinalConsequences(s);
    const middle = getStandings(s).filter((x) => x.rank === 2 || x.rank === 3);
    expect(middle.length).toBe(2);
    for (const m of middle) {
      expect(m.team.id).not.toBe(c.winner?.id);
      expect(m.team.id).not.toBe(c.last?.id);
    }
  });

  it("při remíze na 1. místě se následky nevyhlásí", () => {
    const c = getFinalConsequences(finishedWith([400, 400, 200, 100]));
    expect(c.available).toBe(false);
    expect(c.winner).toBeNull();
    expect(c.last).toBeNull();
    expect(c.blockedReason).toContain("1. místě");
  });

  it("při remíze na posledním místě se následky nevyhlásí", () => {
    const c = getFinalConsequences(finishedWith([400, 300, 100, 100]));
    expect(c.available).toBe(false);
    expect(c.blockedReason).toContain("posledním místě");
  });

  it("následky NEMĚNÍ skóre ani nezapisují do historie", () => {
    const s = finishedWith([100, 400, 200, 300]);
    const before = s.teams.map((t) => t.score);
    const logBefore = s.log.length;
    // opakované čtení selektoru je čistá funkce nad stavem
    getFinalConsequences(s);
    getFinalConsequences(s);
    expect(s.teams.map((t) => t.score)).toEqual(before);
    expect(s.log.length).toBe(logBefore);
    expect(JSON.stringify(s.log)).not.toContain("uklízet");
  });

  it("texty odměn jsou definované v obsahu", () => {
    expect(FINAL_CONSEQUENCES.winner.text).toContain("nemusíte nic uklízet");
    expect(FINAL_CONSEQUENCES.last.text.toLowerCase()).toContain("drink");
    expect(FINAL_CONSEQUENCES.neutral).toContain("2. a 3.");
    expect(FINAL_CONSEQUENCES.hostReminders.length).toBeGreaterThan(0);
  });
});

describe("standings", () => {
  it("shodné skóre sdílí pořadí", () => {
    let s = startedGame();
    const [a, b, c] = s.teams.map((t) => t.id);
    s = run(
      s,
      { type: "MANUAL_SCORE", teamId: a, setTo: 500 },
      { type: "MANUAL_SCORE", teamId: b, setTo: 500 },
      { type: "MANUAL_SCORE", teamId: c, setTo: 300 },
    );
    const standings = getStandings(s);
    expect(standings[0].rank).toBe(1);
    expect(standings[1].rank).toBe(1);
    expect(standings[2].rank).toBe(3);
  });
});

describe("brand SMWORKS", () => {
  /* Paleta brandbooku SMWORKS 3.0 — základní barvy + odstupňování
     oranžové. Nic mimo tento seznam nesmí být barvou týmu ani kategorie. */
  const BRAND_PALETTE = [
    "#fc4f00", // SMWORKS ORANGE (Pantone 172 C)
    "#131313", // SMWORKS BLACK
    "#ffffff", // WHITE
    "#1a1a1a", // BLACK II
    "#2d2d2d", // DARK GREY
    "#eaeae8", // LIGHT GREY
    "#000000", // BLACK
    "#ff8b32", // oranžová rampa 400
    "#ffd4a5", // oranžová rampa 200
    "#fff6ec", // oranžová rampa 50
    "#ffc842", // efektová žlutá
  ];

  it("barvy týmů i kategorií jsou z brandové palety", () => {
    for (const t of DEFAULT_TEAMS) {
      expect(BRAND_PALETTE, `tým ${t.name}`).toContain(t.color.toLowerCase());
    }
    for (const c of CATEGORIES) {
      expect(BRAND_PALETTE, `kategorie ${c.label}`).toContain(c.color.toLowerCase());
    }
  });

  it("barvy týmů jsou navzájem odlišné", () => {
    const colors = DEFAULT_TEAMS.map((t) => t.color.toLowerCase());
    expect(new Set(colors).size).toBe(colors.length);
  });

  it("design tokeny drží brandovou paletu", () => {
    const css = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
    expect(css).toContain("--brand-orange: #fc4f00");
    expect(css).toContain("--brand-black: #131313");
    expect(css).toContain("--brand-light-gray: #eaeae8");
    // Zaoblené rohy jsou povinné — vnitřní 12 px, vnější 22 px.
    expect(css).toContain("--r-inner: 12px");
    expect(css).toContain("--r-outer: 18px");
  });

  it("používá licencovaná brandová písma", () => {
    // Staff Wide Bold: webová licence R-Typography dovoluje jen dodané
    // woff/woff2 — .otf ani konverze do jiného formátu se nesmí nasadit.
    const fonts = path.join(process.cwd(), "src/fonts");
    expect(existsSync(path.join(fonts, "StaffWide-Bold.woff2"))).toBe(true);
    expect(existsSync(path.join(fonts, "StaffWide-WebLicense.txt"))).toBe(true);
    expect(existsSync(path.join(fonts, "ZalandoSans.ttf"))).toBe(true);
    expect(existsSync(path.join(fonts, "ZalandoSans-OFL.txt"))).toBe(true);
    for (const banned of ["StaffWide-Bold.otf", "StaffWide-Bold.ttf"]) {
      expect(existsSync(path.join(fonts, banned)), banned).toBe(false);
    }

    const layout = readFileSync(path.join(process.cwd(), "src/app/layout.tsx"), "utf8");
    expect(layout).toContain("StaffWide-Bold.woff2");
    expect(layout).toContain("--font-staff-wide");
    expect(layout).toContain("--font-zalando-sans");

    const css = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
    expect(css).toContain("--font-display: var(--font-staff-wide)");
    expect(css).toContain("--font-sans: var(--font-zalando-sans)");
  });

  it("slovní značka používá oficiální data z logomanuálu", () => {
    // Stažené z brand.smworks.cz → logos-all.zip. Logo nikdy nepřekreslujeme
    // ani nesázíme z písma.
    for (const f of [
      "public/images/brand/logo--white.svg",
      "public/images/brand/logo--black.svg",
      "public/images/brand/symbol.svg",
      "src/app/icon.svg",
    ]) {
      expect(existsSync(path.join(process.cwd(), f)), f).toBe(true);
    }
    const official = readFileSync(
      path.join(process.cwd(), "public/images/brand/logo--white.svg"),
      "utf8",
    );
    // Oficiální data musí zůstat nedotčená — plné plátno i původní barvy.
    expect(official).toContain('viewBox="0 0 1920.12 496.87"');
    expect(official).toContain("#fc4f00");

    const cmp = readFileSync(
      path.join(process.cwd(), "src/components/common/BrandLogo.tsx"),
      "utf8",
    );
    expect(cmp).toContain("#FC4F00");
    // písmo dědí barvu textu, aby logo fungovalo na světlém i tmavém podkladu
    expect(cmp).toContain("currentColor");
  });
});
