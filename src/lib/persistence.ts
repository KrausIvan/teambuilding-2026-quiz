import { DEFAULT_SETTINGS, SCHEMA_VERSION, STORAGE_KEY } from "@/content/config";
import { createInitialState, normalizeLoadedState } from "@/lib/reducer";
import type {
  GamePhase,
  GameState,
  GoogleMapsPhase,
  GoogleMapsState,
  RapBattlePhase,
  RapBattleState,
} from "@/lib/types";

/* ============================================================
   Persistence — localStorage + export/import do JSON.
   Refresh stránky hru nesmí zničit; poškozená data failují bezpečně.
   ============================================================ */

interface SaveEnvelope {
  version: number;
  savedAt: number;
  state: unknown;
}

const PHASES: GamePhase[] = [
  "setup",
  "pregame",
  "board",
  "question",
  "round-complete",
  "minigame",
  "minigame-results",
  "finished",
];

function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === "object" && x !== null;
}

const RAP_BATTLE_PHASES: RapBattlePhase[] = [
  "select-opponent",
  "prep",
  "challenger-turn",
  "opponent-turn",
  "judge",
];

const GMAPS_PHASES: GoogleMapsPhase[] = [
  "intro",
  "guessing",
  "scoring",
  "reveal",
  "results",
];

/** Rozehraná minihra Tipni si musí přežít refresh — ověříme její tvar. */
function isGoogleMaps(x: unknown): x is GoogleMapsState {
  if (!isRecord(x)) return false;
  if (typeof x.minigameId !== "string") return false;
  if (typeof x.locationIndex !== "number" || x.locationIndex < 0) return false;
  if (!GMAPS_PHASES.includes(x.phase as GoogleMapsPhase)) return false;
  if (!Array.isArray(x.scores) || !x.scores.every(isRecord)) return false;
  if (x.finalOrder !== null && !Array.isArray(x.finalOrder)) return false;
  return true;
}

/** Rozehraný Rap Battle musí přežít refresh — ověříme jeho tvar. */
function isRapBattle(x: unknown): x is RapBattleState {
  if (!isRecord(x)) return false;
  if (typeof x.questionId !== "string") return false;
  if (typeof x.challengerTeamId !== "string") return false;
  if (x.opponentTeamId !== null && typeof x.opponentTeamId !== "string") return false;
  return RAP_BATTLE_PHASES.includes(x.phase as RapBattlePhase);
}

/**
 * Strukturální validace + doplnění chybějících polí.
 * Vrací bezpečný GameState, nebo null pokud data nedávají smysl.
 */
export function validateState(raw: unknown): GameState | null {
  if (!isRecord(raw)) return null;
  if (raw.version !== SCHEMA_VERSION) return null;
  if (!PHASES.includes(raw.phase as GamePhase)) return null;
  if (!Array.isArray(raw.teams) || raw.teams.length < 2) return null;

  for (const t of raw.teams) {
    if (!isRecord(t)) return null;
    if (typeof t.id !== "string" || typeof t.name !== "string") return null;
    if (typeof t.score !== "number" || !Number.isFinite(t.score)) return null;
    if (!Array.isArray(t.players)) return null;
  }
  if (!Array.isArray(raw.turnOrder) || !Array.isArray(raw.usedQuestionIds)) return null;
  if (typeof raw.currentRound !== "number" || raw.currentRound < 1) return null;

  const base = createInitialState();
  const settings = isRecord(raw.settings) ? raw.settings : {};

  const state: GameState = {
    ...base,
    ...(raw as Partial<GameState>),
    version: SCHEMA_VERSION,
    settings: {
      ...DEFAULT_SETTINGS,
      ...settings,
      minigamePlacementPoints: {
        ...DEFAULT_SETTINGS.minigamePlacementPoints,
        ...(isRecord(settings.minigamePlacementPoints)
          ? (settings.minigamePlacementPoints as Record<number, number>)
          : {}),
      },
    },
    teams: raw.teams as GameState["teams"],
    turnOrder: (raw.turnOrder as string[]).filter((id) => typeof id === "string"),
    usedQuestionIds: (raw.usedQuestionIds as string[]).filter(
      (id) => typeof id === "string",
    ),
    log: Array.isArray(raw.log) ? (raw.log as GameState["log"]) : [],
    past: Array.isArray(raw.past) ? (raw.past as GameState["past"]) : [],
    benches: Array.isArray(raw.benches) ? (raw.benches as GameState["benches"]) : [],
    minigameResults: Array.isArray(raw.minigameResults)
      ? (raw.minigameResults as GameState["minigameResults"])
      : [],
    // Novější pole — starší uložené hry je nemají, doplníme bezpečné defaulty.
    effects: Array.isArray(raw.effects) ? (raw.effects as GameState["effects"]) : [],
    rapBattle: isRapBattle(raw.rapBattle) ? raw.rapBattle : null,
    googleMaps: isGoogleMaps(raw.googleMaps) ? raw.googleMaps : null,
  };

  // turnOrder musí odpovídat týmům; jinak ho obnovíme.
  const teamIds = state.teams.map((t) => t.id);
  const orderValid =
    state.turnOrder.length === teamIds.length &&
    teamIds.every((id) => state.turnOrder.includes(id));
  if (!orderValid) state.turnOrder = teamIds;
  if (state.currentTurnIndex >= state.turnOrder.length) state.currentTurnIndex = 0;

  return normalizeLoadedState(state);
}

export function saveGame(state: GameState): void {
  if (typeof window === "undefined") return;
  try {
    const envelope: SaveEnvelope = {
      version: SCHEMA_VERSION,
      savedAt: Date.now(),
      state,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope));
  } catch {
    // localStorage plný / nedostupný — hra běží dál bez uložení.
  }
}

export function loadGame(): GameState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const envelope = JSON.parse(raw) as SaveEnvelope;
    if (!isRecord(envelope) || envelope.version !== SCHEMA_VERSION) return null;
    return validateState(envelope.state);
  } catch {
    return null;
  }
}

export function hasSave(): boolean {
  return loadGame() !== null;
}

export function clearSave(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

/** Export stavu do JSON (bez undo historie — záloha má být malá a čistá). */
export function exportGameJson(state: GameState): string {
  const envelope: SaveEnvelope = {
    version: SCHEMA_VERSION,
    savedAt: Date.now(),
    state: { ...state, past: [] },
  };
  return JSON.stringify(envelope, null, 2);
}

/** Import JSON zálohy; vrací validovaný stav nebo null. */
export function importGameJson(json: string): GameState | null {
  try {
    const envelope = JSON.parse(json) as SaveEnvelope;
    if (!isRecord(envelope)) return null;
    if (envelope.version !== SCHEMA_VERSION) return null;
    return validateState(envelope.state);
  } catch {
    return null;
  }
}
