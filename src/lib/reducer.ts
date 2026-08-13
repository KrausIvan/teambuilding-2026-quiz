import {
  DEFAULT_SETTINGS,
  DEFAULT_TEAMS,
  LAVA_INTRO_MS,
  ROUNDS_TOTAL,
} from "@/content/config";
import { CATEGORY_BY_ID, QUESTION_BY_ID } from "@/content/game";
import { MINIGAME_BY_ID, MINIGAME_BY_ROUND } from "@/content/minigames";
import type {
  CoreState,
  GameSettings,
  GameSnapshot,
  GameState,
  LavaStage,
  LogEntry,
  Question,
  Team,
  TimerState,
  TurnOrderMode,
} from "@/lib/types";
import { shuffled, uid } from "@/lib/util";

/* ============================================================
   SMWORKS RISKuj — herní reducer
   Jediné místo, kde se mění skóre a herní stav.
   Undo = snapshot historie (bez logu, log je append-only audit).
   ============================================================ */

const UNDO_LIMIT = 50;
const LOG_LIMIT = 300;

export type GameAction =
  | { type: "LOAD_STATE"; state: GameState }
  | { type: "NEW_GAME" }
  | { type: "SETUP_UPDATE_TEAM"; teamId: string; name?: string; playerNames?: string[] }
  | { type: "SET_ORDER_MODE"; mode: TurnOrderMode }
  | { type: "SET_TURN_ORDER"; order: string[] }
  | { type: "SHUFFLE_ORDER" }
  | { type: "START_PREGAME" }
  | { type: "BACK_TO_SETUP" }
  | { type: "PREGAME_SHOW_TEAMS" }
  | { type: "PREGAME_SHOW_INSTRUCTIONS" }
  | { type: "START_GAME" }
  | { type: "SELECT_QUESTION"; questionId: string }
  | { type: "CANCEL_QUESTION" }
  | { type: "REVEAL_ANSWER" }
  | { type: "RESOLVE_QUESTION"; outcome: "correct" | "wrong" | "skip" }
  | { type: "TIMER_START" }
  | { type: "TIMER_PAUSE" }
  | { type: "TIMER_RESET"; seconds?: number }
  | { type: "TIMER_ADJUST"; deltaSeconds: number }
  | { type: "TIMER_EXPIRED" }
  | { type: "AUDIO_PLAYING"; durationMs: number | null; mockTone: boolean }
  | { type: "AUDIO_STOP" }
  | { type: "AUDIO_ENDED" }
  | { type: "START_MINIGAME" }
  | { type: "MINIGAME_IMAGE"; index: number }
  | {
      type: "RESOLVE_MINIGAME";
      mode: "ranking" | "manual";
      placements?: { teamId: string; place: number }[];
      points?: Record<string, number>;
    }
  | { type: "CONTINUE_AFTER_MINIGAME" }
  | { type: "FINISHED_REVEAL_NEXT" }
  | { type: "FINISHED_REVEAL_ALL" }
  | { type: "TRIGGER_LAVA" }
  | { type: "LAVA_STAGE"; stage: LavaStage; countdownEndsAt?: number | null }
  | { type: "RESOLVE_LAVA"; teamId: string; playerId?: string }
  | { type: "CANCEL_LAVA" }
  | { type: "BENCH_REMOVE"; benchId: string }
  | { type: "BENCH_ADJUST"; benchId: string; deltaRounds: number }
  | { type: "MANUAL_SCORE"; teamId: string; delta?: number; setTo?: number }
  | { type: "UPDATE_SETTINGS"; patch: Partial<GameSettings> }
  | { type: "UNDO" }
  | { type: "DEBUG_SET_ROUND"; round: number }
  | { type: "DEBUG_UNUSE_QUESTION"; questionId: string }
  | { type: "DEBUG_FINISH_GAME" };

// ===== Init =====

export function createInitialState(now: number = Date.now()): GameState {
  return {
    version: 1,
    gameId: uid("game"),
    phase: "setup",
    createdAt: now,
    updatedAt: now,
    settings: { ...DEFAULT_SETTINGS, minigamePlacementPoints: { ...DEFAULT_SETTINGS.minigamePlacementPoints } },
    teams: DEFAULT_TEAMS.map((t) => ({
      id: t.id,
      name: t.name,
      color: t.color,
      icon: t.icon,
      score: 0,
      players: [],
    })),
    currentRound: 1,
    currentTurnIndex: 0,
    turnOrder: DEFAULT_TEAMS.map((t) => t.id),
    playedThisRound: 0,
    usedQuestionIds: [],
    pregameStep: "instructions",
    activeQuestionId: null,
    questionPhase: null,
    timer: null,
    audio: null,
    activeMinigameId: null,
    minigameImageIndex: 0,
    minigameResults: [],
    lava: null,
    benches: [],
    flash: null,
    finishedRevealStep: 0,
    log: [],
    past: [],
  };
}

/**
 * Normalizace stavu po načtení (localStorage / import / broadcast cold-start):
 * timer se pozastaví, rozjetá láva a přehrávané audio se bezpečně ukončí.
 */
export function normalizeLoadedState(state: GameState): GameState {
  const next: GameState = { ...state };
  if (next.timer) next.timer = pauseTimer(next.timer, Date.now());
  if (next.lava) next.lava = null;
  if (next.audio && next.audio.status === "playing") {
    next.audio = { ...next.audio, status: "idle", startedAt: null };
  }
  next.flash = null;
  return next;
}

// ===== Pomocné funkce =====

function touch(state: GameState): GameState {
  return { ...state, updatedAt: Date.now() };
}

function pauseTimer(timer: TimerState, now: number): TimerState {
  if (!timer.running) return timer;
  return {
    ...timer,
    running: false,
    remainingMs: Math.max(0, (timer.endsAt ?? now) - now),
    endsAt: null,
  };
}

function makeTimer(seconds: number): TimerState {
  return {
    totalMs: seconds * 1000,
    remainingMs: seconds * 1000,
    endsAt: null,
    running: false,
    expired: false,
  };
}

function coreOf(state: GameState): CoreState {
  const { past: _past, log: _log, ...core } = state;
  const clone = structuredClone(core);
  if (clone.timer) clone.timer = pauseTimer(clone.timer, Date.now());
  return clone;
}

/** Uloží snapshot PŘED provedením akce (pro Undo). */
function pushSnapshot(state: GameState, label: string): GameState {
  const snap: GameSnapshot = { at: Date.now(), label, state: coreOf(state) };
  return { ...state, past: [...state.past, snap].slice(-UNDO_LIMIT) };
}

function addLog(
  state: GameState,
  entry: { teamId?: string; delta?: number; text: string },
): GameState {
  const item: LogEntry = { id: uid("log"), at: Date.now(), ...entry };
  return { ...state, log: [...state.log, item].slice(-LOG_LIMIT) };
}

function teamById(state: GameState, teamId: string): Team | undefined {
  return state.teams.find((t) => t.id === teamId);
}

function currentTeamId(state: GameState): string | null {
  return state.turnOrder[state.currentTurnIndex] ?? null;
}

function orderForNewRound(state: GameState): string[] {
  if (state.settings.turnOrderMode === "lowest-first") {
    // Nejméně bodů hraje první; při shodě drží dosavadní pořadí (stabilní sort).
    return [...state.turnOrder].sort(
      (a, b) => (teamById(state, a)?.score ?? 0) - (teamById(state, b)?.score ?? 0),
    );
  }
  return state.turnOrder;
}

function outcomeLabel(outcome: "correct" | "wrong" | "skip", q: Question): string {
  const doing = q.type === "challenge" || q.type === "search";
  if (outcome === "correct") return doing ? "Splněno" : "Správně";
  if (outcome === "wrong") return doing ? "Nesplněno" : "Špatně";
  return "Přeskočeno";
}

function questionLabel(q: Question): string {
  const cat = CATEGORY_BY_ID[q.categoryId]?.label ?? q.categoryId;
  return `${cat} ${q.points}`;
}

/** Vyčistí hráčům benchedUntilRound, který už neplatí. */
function expireBenches(teams: Team[], round: number): Team[] {
  return teams.map((t) => ({
    ...t,
    players: t.players.map((p) =>
      p.benchedUntilRound !== undefined && p.benchedUntilRound < round
        ? { id: p.id, name: p.name }
        : p,
    ),
  }));
}

// ===== Reducer =====

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case "LOAD_STATE":
      return touch(normalizeLoadedState(action.state));

    case "NEW_GAME":
      return createInitialState();

    case "SETUP_UPDATE_TEAM": {
      const team = teamById(state, action.teamId);
      if (!team) return state;
      return touch({
        ...state,
        teams: state.teams.map((t) => {
          if (t.id !== action.teamId) return t;
          return {
            ...t,
            name: action.name !== undefined ? action.name.trim() || t.name : t.name,
            players:
              action.playerNames !== undefined
                ? action.playerNames
                    .map((n) => n.trim())
                    .filter(Boolean)
                    .map((n, i) => {
                      const existing = t.players[i];
                      return existing && existing.name === n
                        ? existing
                        : { id: uid("p"), name: n };
                    })
                : t.players,
          };
        }),
      });
    }

    case "SET_ORDER_MODE":
      return touch({
        ...state,
        settings: { ...state.settings, turnOrderMode: action.mode },
      });

    case "SET_TURN_ORDER": {
      const valid =
        action.order.length === state.teams.length &&
        state.teams.every((t) => action.order.includes(t.id));
      if (!valid) return state;
      const s =
        state.phase === "setup" || state.phase === "pregame"
          ? state
          : pushSnapshot(state, "Změna pořadí týmů");
      return touch({ ...s, turnOrder: action.order });
    }

    case "SHUFFLE_ORDER": {
      const s =
        state.phase === "setup" || state.phase === "pregame"
          ? state
          : pushSnapshot(state, "Zamíchání pořadí týmů");
      return touch({ ...s, turnOrder: shuffled(s.turnOrder) });
    }

    case "START_PREGAME":
      if (state.phase !== "setup") return state;
      return touch({ ...state, phase: "pregame", pregameStep: "instructions" });

    case "BACK_TO_SETUP":
      if (state.phase !== "pregame") return state;
      return touch({ ...state, phase: "setup" });

    case "PREGAME_SHOW_TEAMS":
      if (state.phase !== "pregame") return state;
      return touch({ ...state, pregameStep: "teams" });

    case "PREGAME_SHOW_INSTRUCTIONS":
      if (state.phase !== "pregame") return state;
      return touch({ ...state, pregameStep: "instructions" });

    case "START_GAME": {
      if (state.phase !== "setup" && state.phase !== "pregame") return state;
      let s: GameState = {
        ...state,
        phase: "board",
        currentRound: 1,
        currentTurnIndex: 0,
        playedThisRound: 0,
        turnOrder: orderForNewRound(state),
      };
      s = addLog(s, { text: "Hra začala" });
      return touch(s);
    }

    case "SELECT_QUESTION": {
      if (state.phase !== "board") return state;
      const q = QUESTION_BY_ID[action.questionId];
      if (!q || state.usedQuestionIds.includes(q.id)) return state;
      const seconds = q.timeLimit ?? state.settings.defaultQuestionTimeSeconds;
      return touch({
        ...state,
        phase: "question",
        activeQuestionId: q.id,
        questionPhase: "prompt",
        timer: makeTimer(seconds),
        audio:
          q.type === "audio"
            ? {
                status: "idle",
                playsUsed: 0,
                startedAt: null,
                durationMs: null,
                mockTone: false,
                missing: false,
              }
            : null,
        flash: null,
      });
    }

    case "CANCEL_QUESTION": {
      if (state.phase !== "question") return state;
      return touch({
        ...state,
        phase: "board",
        activeQuestionId: null,
        questionPhase: null,
        timer: null,
        audio: null,
      });
    }

    case "REVEAL_ANSWER": {
      if (state.phase !== "question" || state.questionPhase !== "prompt") return state;
      return touch({
        ...state,
        questionPhase: "answer",
        timer: state.timer ? pauseTimer(state.timer, Date.now()) : null,
      });
    }

    case "RESOLVE_QUESTION": {
      if (state.phase !== "question" || !state.activeQuestionId) return state;
      const q = QUESTION_BY_ID[state.activeQuestionId];
      const teamId = currentTeamId(state);
      if (!q || !teamId) return state;
      const team = teamById(state, teamId);
      if (!team) return state;

      const delta =
        action.outcome === "correct"
          ? q.points
          : action.outcome === "wrong"
            ? -Math.round(q.points * state.settings.wrongPenaltyFactor)
            : 0;

      let s = pushSnapshot(
        state,
        `${outcomeLabel(action.outcome, q)} — ${questionLabel(q)} (${team.name})`,
      );

      const played = s.playedThisRound + 1;
      const roundDone = played >= s.teams.length;

      s = {
        ...s,
        teams: s.teams.map((t) =>
          t.id === teamId ? { ...t, score: t.score + delta } : t,
        ),
        usedQuestionIds: [...s.usedQuestionIds, q.id],
        activeQuestionId: null,
        questionPhase: null,
        timer: null,
        audio: null,
        playedThisRound: played,
        currentTurnIndex: roundDone ? s.currentTurnIndex : s.currentTurnIndex + 1,
        phase: roundDone ? "round-complete" : "board",
        flash: {
          kind: "question",
          teamId,
          delta,
          outcome: action.outcome,
          label: questionLabel(q),
          questionType: q.type,
          at: Date.now(),
        },
      };

      s = addLog(s, {
        teamId,
        delta,
        text:
          action.outcome === "skip"
            ? `${team.name} — přeskočeno (${questionLabel(q)})`
            : `${team.name} ${delta > 0 ? "+" : ""}${delta} — ${questionLabel(q)}`,
      });
      return touch(s);
    }

    // ===== Timer (otázky i minihry) =====

    case "TIMER_START": {
      const t = state.timer;
      if (!t || t.running) return state;
      const remaining = t.remainingMs > 0 ? t.remainingMs : t.totalMs;
      return touch({
        ...state,
        timer: {
          ...t,
          running: true,
          expired: false,
          remainingMs: remaining,
          endsAt: Date.now() + remaining,
        },
      });
    }

    case "TIMER_PAUSE": {
      const t = state.timer;
      if (!t || !t.running) return state;
      return touch({ ...state, timer: pauseTimer(t, Date.now()) });
    }

    case "TIMER_RESET": {
      const t = state.timer;
      if (!t && action.seconds === undefined) return state;
      const totalMs = action.seconds !== undefined ? action.seconds * 1000 : t!.totalMs;
      return touch({
        ...state,
        timer: { totalMs, remainingMs: totalMs, endsAt: null, running: false, expired: false },
      });
    }

    case "TIMER_ADJUST": {
      const t = state.timer;
      if (!t) return state;
      const deltaMs = action.deltaSeconds * 1000;
      if (t.running) {
        const endsAt = Math.max(Date.now(), (t.endsAt ?? Date.now()) + deltaMs);
        return touch({ ...state, timer: { ...t, endsAt } });
      }
      const remainingMs = Math.max(0, t.remainingMs + deltaMs);
      return touch({
        ...state,
        timer: { ...t, remainingMs, expired: remainingMs === 0 ? t.expired : false },
      });
    }

    case "TIMER_EXPIRED": {
      const t = state.timer;
      if (!t || !t.running) return state;
      return touch({
        ...state,
        timer: { ...t, running: false, remainingMs: 0, endsAt: null, expired: true },
      });
    }

    // ===== Audio otázky =====

    case "AUDIO_PLAYING": {
      if (!state.audio) return state;
      return touch({
        ...state,
        audio: {
          status: "playing",
          playsUsed: state.audio.playsUsed + 1,
          startedAt: Date.now(),
          durationMs: action.durationMs,
          mockTone: action.mockTone,
          missing: action.mockTone,
        },
      });
    }

    case "AUDIO_STOP": {
      if (!state.audio) return state;
      return touch({
        ...state,
        audio: { ...state.audio, status: "idle", startedAt: null },
      });
    }

    case "AUDIO_ENDED": {
      if (!state.audio) return state;
      return touch({
        ...state,
        audio: { ...state.audio, status: "ended", startedAt: null },
      });
    }

    // ===== Minihry =====

    case "START_MINIGAME": {
      if (state.phase !== "round-complete") return state;
      const mg = MINIGAME_BY_ROUND[state.currentRound];
      if (!mg) return state;
      return touch({
        ...state,
        phase: "minigame",
        activeMinigameId: mg.id,
        minigameImageIndex: 0,
        timer: mg.timeLimit ? makeTimer(mg.timeLimit) : null,
        flash: null,
      });
    }

    case "MINIGAME_IMAGE": {
      if (state.phase !== "minigame" || !state.activeMinigameId) return state;
      const mg = MINIGAME_BY_ID[state.activeMinigameId];
      const publicImages = (mg?.images ?? []).filter((i) => !i.hostOnly);
      const max = Math.max(0, publicImages.length - 1);
      const index = Math.min(Math.max(0, action.index), max);
      return touch({ ...state, minigameImageIndex: index });
    }

    case "RESOLVE_MINIGAME": {
      if (state.phase !== "minigame" || !state.activeMinigameId) return state;
      const mg = MINIGAME_BY_ID[state.activeMinigameId];
      if (!mg) return state;

      let placements: { teamId: string; place: number; points: number }[];
      if (action.mode === "ranking") {
        if (!action.placements || action.placements.length !== state.teams.length)
          return state;
        placements = action.placements.map((p) => ({
          teamId: p.teamId,
          place: p.place,
          points: state.settings.minigamePlacementPoints[p.place] ?? 0,
        }));
      } else {
        const pts = action.points ?? {};
        const entries = state.teams.map((t) => ({ teamId: t.id, points: pts[t.id] ?? 0 }));
        placements = entries.map((e) => ({
          ...e,
          place:
            1 + entries.filter((o) => o.points > e.points).length,
        }));
      }

      let s = pushSnapshot(state, `Minihra — ${mg.title}`);
      s = {
        ...s,
        teams: s.teams.map((t) => {
          const p = placements.find((x) => x.teamId === t.id);
          return p ? { ...t, score: t.score + p.points } : t;
        }),
        minigameResults: [
          ...s.minigameResults,
          {
            minigameId: mg.id,
            round: s.currentRound,
            mode: action.mode,
            placements,
            at: Date.now(),
          },
        ],
        phase: "minigame-results",
        timer: null,
      };
      for (const p of placements) {
        const team = teamById(s, p.teamId);
        if (team && p.points !== 0) {
          s = addLog(s, {
            teamId: p.teamId,
            delta: p.points,
            text: `${team.name} +${p.points} — Minihra ${s.currentRound}: ${mg.title} (${p.place}. místo)`,
          });
        }
      }
      return touch(s);
    }

    case "CONTINUE_AFTER_MINIGAME": {
      if (state.phase !== "minigame-results") return state;
      if (state.currentRound >= ROUNDS_TOTAL) {
        let s: GameState = {
          ...state,
          phase: "finished",
          finishedRevealStep: 0,
          activeMinigameId: null,
          timer: null,
        };
        s = addLog(s, { text: "Hra dokončena — finální výsledky" });
        return touch(s);
      }
      const newRound = state.currentRound + 1;
      let s: GameState = {
        ...state,
        currentRound: newRound,
        currentTurnIndex: 0,
        playedThisRound: 0,
        phase: "board",
        activeMinigameId: null,
        minigameImageIndex: 0,
        timer: null,
        turnOrder: orderForNewRound(state),
        benches: state.benches.filter((b) => b.untilRound >= newRound),
        teams: expireBenches(state.teams, newRound),
      };
      s = addLog(s, { text: `Kolo ${newRound} začíná` });
      return touch(s);
    }

    case "FINISHED_REVEAL_NEXT":
      if (state.phase !== "finished") return state;
      return touch({ ...state, finishedRevealStep: state.finishedRevealStep + 1 });

    case "FINISHED_REVEAL_ALL":
      if (state.phase !== "finished") return state;
      return touch({ ...state, finishedRevealStep: 99 });

    // ===== Zem je láva =====

    case "TRIGGER_LAVA": {
      if (state.lava) return state;
      return touch({
        ...state,
        lava: {
          type: "floor-is-lava",
          stage: "intro",
          startedAt: Date.now(),
          countdownEndsAt: Date.now() + LAVA_INTRO_MS + state.settings.lavaCountdownSeconds * 1000,
        },
        timer: state.timer ? pauseTimer(state.timer, Date.now()) : null,
      });
    }

    case "LAVA_STAGE": {
      if (!state.lava) return state;
      return touch({
        ...state,
        lava: {
          ...state.lava,
          stage: action.stage,
          countdownEndsAt:
            action.countdownEndsAt !== undefined
              ? action.countdownEndsAt
              : state.lava.countdownEndsAt,
        },
      });
    }

    case "RESOLVE_LAVA": {
      if (!state.lava) return state;
      const team = teamById(state, action.teamId);
      if (!team) return state;
      const player = action.playerId
        ? team.players.find((p) => p.id === action.playerId)
        : undefined;
      const untilRound = state.currentRound + state.settings.benchDurationRounds;
      const label = player ? player.name : "−1 hráč";

      let s = pushSnapshot(state, `Láva — ${team.name}: ${label} na střídačce`);
      s = {
        ...s,
        lava: null,
        benches: [
          ...s.benches,
          {
            id: uid("bench"),
            teamId: team.id,
            playerId: player?.id,
            label,
            fromRound: s.currentRound,
            untilRound,
          },
        ],
        teams: s.teams.map((t) =>
          t.id === team.id && player
            ? {
                ...t,
                players: t.players.map((p) =>
                  p.id === player.id ? { ...p, benchedUntilRound: untilRound } : p,
                ),
              }
            : t,
        ),
        flash: {
          kind: "lava",
          teamId: team.id,
          delta: 0,
          outcome: "bench",
          label: `${team.name} — ${label}`,
          at: Date.now(),
        },
      };
      s = addLog(s, {
        teamId: team.id,
        text: `Zem je láva: ${team.name} (${label}) na střídačce do konce kola ${untilRound}`,
      });
      return touch(s);
    }

    case "CANCEL_LAVA": {
      if (!state.lava) return state;
      return touch({ ...state, lava: null });
    }

    case "BENCH_REMOVE": {
      const bench = state.benches.find((b) => b.id === action.benchId);
      if (!bench) return state;
      const team = teamById(state, bench.teamId);
      let s = pushSnapshot(state, `Zrušení penalizace (${team?.name ?? "?"})`);
      s = {
        ...s,
        benches: s.benches.filter((b) => b.id !== action.benchId),
        teams: s.teams.map((t) =>
          t.id === bench.teamId
            ? {
                ...t,
                players: t.players.map((p) =>
                  p.id === bench.playerId ? { id: p.id, name: p.name } : p,
                ),
              }
            : t,
        ),
      };
      s = addLog(s, { teamId: bench.teamId, text: `Penalizace zrušena (${team?.name ?? "?"} — ${bench.label})` });
      return touch(s);
    }

    case "BENCH_ADJUST": {
      const bench = state.benches.find((b) => b.id === action.benchId);
      if (!bench) return state;
      const untilRound = Math.max(state.currentRound - 1, bench.untilRound + action.deltaRounds);
      let s = pushSnapshot(state, "Úprava penalizace");
      s = {
        ...s,
        benches: s.benches
          .map((b) => (b.id === action.benchId ? { ...b, untilRound } : b))
          .filter((b) => b.untilRound >= s.currentRound),
        teams: s.teams.map((t) =>
          t.id === bench.teamId
            ? {
                ...t,
                players: t.players.map((p) =>
                  p.id === bench.playerId
                    ? untilRound >= s.currentRound
                      ? { ...p, benchedUntilRound: untilRound }
                      : { id: p.id, name: p.name }
                    : p,
                ),
              }
            : t,
        ),
      };
      return touch(s);
    }

    // ===== Ruční úprava skóre =====

    case "MANUAL_SCORE": {
      const team = teamById(state, action.teamId);
      if (!team) return state;
      const newScore =
        action.setTo !== undefined ? action.setTo : team.score + (action.delta ?? 0);
      const delta = newScore - team.score;
      if (delta === 0) return state;

      let s = pushSnapshot(state, `Ruční úprava skóre (${team.name})`);
      s = {
        ...s,
        teams: s.teams.map((t) => (t.id === team.id ? { ...t, score: newScore } : t)),
        flash: {
          kind: "question",
          teamId: team.id,
          delta,
          outcome: delta >= 0 ? "correct" : "wrong",
          label: "Ruční úprava",
          at: Date.now(),
        },
      };
      s = addLog(s, {
        teamId: team.id,
        delta,
        text: `Ruční úprava: ${team.name} ${delta > 0 ? "+" : ""}${delta} (nově ${newScore})`,
      });
      return touch(s);
    }

    case "UPDATE_SETTINGS":
      return touch({ ...state, settings: { ...state.settings, ...action.patch } });

    // ===== Undo =====

    case "UNDO": {
      const last = state.past[state.past.length - 1];
      if (!last) return state;
      const restored: GameState = {
        ...structuredClone(last.state),
        log: state.log,
        past: state.past.slice(0, -1),
      };
      restored.flash = null;
      const withLog = addLog(restored, { text: `↩ Vráceno: ${last.label}` });
      return touch(withLog);
    }

    // ===== Debug =====

    case "DEBUG_SET_ROUND": {
      const round = Math.min(Math.max(1, action.round), ROUNDS_TOTAL);
      return touch({
        ...state,
        phase: "board",
        currentRound: round,
        currentTurnIndex: 0,
        playedThisRound: 0,
        activeQuestionId: null,
        questionPhase: null,
        activeMinigameId: null,
        timer: null,
        audio: null,
        lava: null,
      });
    }

    case "DEBUG_UNUSE_QUESTION":
      return touch({
        ...state,
        usedQuestionIds: state.usedQuestionIds.filter((id) => id !== action.questionId),
      });

    case "DEBUG_FINISH_GAME":
      return touch({ ...state, phase: "finished", finishedRevealStep: 0, timer: null, lava: null });

    default:
      return state;
  }
}
