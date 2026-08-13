import { describe, expect, it } from "vitest";
import { QUESTIONS } from "@/content/game";
import { MINIGAME_BY_ROUND } from "@/content/minigames";
import { exportGameJson, importGameJson, validateState } from "@/lib/persistence";
import { createInitialState, gameReducer, type GameAction } from "@/lib/reducer";
import {
  activeBenches,
  getPublicQuestion,
  getStandings,
  timerRemainingMs,
} from "@/lib/selectors";
import type { GameState } from "@/lib/types";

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

/** Dohraje kolo do konce — bere první nepoužité otázky. */
function playRound(state: GameState, outcome: "correct" | "wrong" = "correct"): GameState {
  let s = state;
  while (s.phase === "board") {
    const q = QUESTIONS.find((x) => !s.usedQuestionIds.includes(x.id));
    if (!q) throw new Error("Došly otázky");
    s = playQuestion(s, q.id, outcome);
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
    const s = run(startedGame(), { type: "SELECT_QUESTION", questionId: "traparny-100" });
    expect(s.timer?.totalMs).toBe(45000);
  });
});

describe("display view (bezpečnost odpovědí)", () => {
  it("odpověď se do view nedostane před reveal", () => {
    let s = run(startedGame(), { type: "SELECT_QUESTION", questionId: "wtf-300" });
    const before = getPublicQuestion(s);
    expect(before?.revealed).toBe(false);
    expect(before?.answer).toBeUndefined();
    expect(before?.explanation).toBeUndefined();
    s = run(s, { type: "REVEAL_ANSWER" });
    const after = getPublicQuestion(s);
    expect(after?.revealed).toBe(true);
    expect(after?.answer).toBe("Skotsko");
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
