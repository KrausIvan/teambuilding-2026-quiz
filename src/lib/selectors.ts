import { CATEGORIES, CATEGORY_BY_ID, QUESTION_BY_ID, questionsForCategory } from "@/content/game";
import { MINIGAME_BY_ID, MINIGAME_BY_ROUND } from "@/content/minigames";
import type {
  ActiveGameEffect,
  AudioPlaybackState,
  BenchPenalty,
  GameSettings,
  GameState,
  GoogleMapsPhase,
  GoogleMapsState,
  GuessLocation,
  Minigame,
  MinigameImage,
  Question,
  QuestionType,
  RapBattlePhase,
  Team,
  TimerState,
} from "@/lib/types";

/* ============================================================
   Selektory — odvozený stav.
   `getPublicQuestion` je jediná cesta, kterou display dostává
   data otázky: odpověď obsahuje až po REVEAL.
   ============================================================ */

export interface BoardTile {
  questionId: string;
  points: number;
  used: boolean;
  mock: boolean;
}

export interface BoardColumn {
  id: string;
  label: string;
  color: string;
  tagline?: string;
  tiles: BoardTile[];
}

export function getBoard(state: GameState): BoardColumn[] {
  return CATEGORIES.map((c) => ({
    id: c.id,
    label: c.label,
    color: c.color,
    tagline: c.tagline,
    tiles: questionsForCategory(c.id).map((q) => ({
      questionId: q.id,
      points: q.points,
      used: state.usedQuestionIds.includes(q.id),
      mock: q.mock === true,
    })),
  }));
}

export function getCurrentTeam(state: GameState): Team | null {
  const id = state.turnOrder[state.currentTurnIndex];
  return state.teams.find((t) => t.id === id) ?? null;
}

/** Plná otázka včetně odpovědi — POUZE pro host UI. */
export function getActiveQuestion(state: GameState): Question | null {
  if (!state.activeQuestionId) return null;
  return QUESTION_BY_ID[state.activeQuestionId] ?? null;
}

export function getActiveMinigame(state: GameState): Minigame | null {
  if (!state.activeMinigameId) return null;
  return MINIGAME_BY_ID[state.activeMinigameId] ?? null;
}

export function getUpcomingMinigame(state: GameState): Minigame | null {
  return MINIGAME_BY_ROUND[state.currentRound] ?? null;
}

export interface Standing {
  team: Team;
  rank: number;
}

/** Pořadí týmů; při shodě skóre sdílené pořadí (1., 1., 3., …). */
export function getStandings(state: GameState): Standing[] {
  const sorted = [...state.teams].sort((a, b) => b.score - a.score);
  return sorted.map((team) => ({
    team,
    rank: 1 + sorted.filter((o) => o.score > team.score).length,
  }));
}

export interface PodiumReveal {
  /** Odhalené týmy od posledního místa (bez vítězů). */
  revealedLosers: Standing[];
  remainingLosers: number;
  winnerRevealed: boolean;
  winners: Standing[];
  isTie: boolean;
  showTable: boolean;
  done: boolean;
}

export function getPodiumReveal(state: GameState): PodiumReveal {
  const standings = getStandings(state);
  const winners = standings.filter((s) => s.rank === 1);
  const losers = standings.filter((s) => s.rank !== 1).reverse(); // od posledního
  const step = state.finishedRevealStep;
  const revealedLosers = losers.slice(0, Math.min(step, losers.length));
  const winnerRevealed = step >= losers.length + 1;
  const showTable = step >= losers.length + 2;
  return {
    revealedLosers,
    remainingLosers: losers.length - revealedLosers.length,
    winnerRevealed,
    winners,
    isTie: winners.length > 1,
    showTable,
    done: showTable,
  };
}

export interface FinalConsequences {
  /** true = pořadí je jednoznačné a následky lze vyhlásit. */
  available: boolean;
  winner: Team | null;
  last: Team | null;
  lastRank: number;
  /** Proč se následky ještě nezobrazují (jen pro hosta). */
  blockedReason?: string;
}

/**
 * Fyzické odměny/tresty podle celkového pořadí. Nikdy nemění skóre.
 * Při remíze na 1. nebo posledním místě se nezobrazí — pořadí musí být jasné.
 */
export function getFinalConsequences(state: GameState): FinalConsequences {
  const standings = getStandings(state);
  if (standings.length === 0) {
    return { available: false, winner: null, last: null, lastRank: 0 };
  }
  const lastRank = Math.max(...standings.map((s) => s.rank));
  const winners = standings.filter((s) => s.rank === 1);
  const lasts = standings.filter((s) => s.rank === lastRank);

  if (winners.length > 1 || lasts.length > 1) {
    return {
      available: false,
      winner: null,
      last: null,
      lastRank,
      blockedReason:
        winners.length > 1
          ? "Remíza na 1. místě — nejdřív vyřešte tie-break."
          : "Remíza na posledním místě — nejdřív vyřešte tie-break.",
    };
  }
  return {
    available: true,
    winner: winners[0].team,
    last: lasts[0].team,
    lastRank,
  };
}

export function activeBenches(state: GameState): BenchPenalty[] {
  return state.benches.filter((b) => b.untilRound >= state.currentRound);
}

// ===== Přetrvávající efekty (host-only) =====

export function activeEffects(state: GameState): ActiveGameEffect[] {
  return state.effects.filter((e) => e.active);
}

/** Doběhlé efekty — host má hráčům připomenout návrat do vlastního oblečení. */
export function endedEffects(state: GameState): ActiveGameEffect[] {
  return state.effects.filter((e) => !e.active);
}

export function benchesForTeam(state: GameState, teamId: string): BenchPenalty[] {
  return activeBenches(state).filter((b) => b.teamId === teamId);
}

export function getRoundProgress(state: GameState): { played: number; total: number } {
  return { played: state.playedThisRound, total: state.teams.length };
}

// ===== Veřejná reprezentace otázky (display) =====

export interface PublicQuestionView {
  categoryLabel: string;
  categoryColor: string;
  points: number;
  type: QuestionType;
  prompt: string;
  imageSrc?: string;
  instructions?: string[];
  revealed: boolean;
  /** Vyplněno POUZE pokud revealed === true. */
  answer?: string;
  explanation?: string;
  answerImageSrc?: string;
  answerImageAlt?: string;
  audio: AudioPlaybackState | null;
  timer: TimerState | null;
}

/**
 * Jediný zdroj dat o aktivní otázce pro display.
 * Odpověď a vysvětlení jsou k dispozici až po REVEAL — před ním
 * se do view (a tedy do DOMu projekce) vůbec nedostanou.
 */
export function getPublicQuestion(state: GameState): PublicQuestionView | null {
  const q = getActiveQuestion(state);
  if (!q) return null;
  const cat = CATEGORY_BY_ID[q.categoryId];
  const revealed = state.questionPhase === "answer";
  return {
    categoryLabel: cat?.label ?? q.categoryId,
    categoryColor: cat?.color ?? "#fc4f00",
    points: q.points,
    type: q.type,
    prompt: q.prompt,
    imageSrc: q.imageSrc,
    instructions: q.instructions,
    revealed,
    // Na projektoru může být titulek delší než kanonická odpověď („3“ → „3 SRDCE“).
    answer: revealed ? (q.answerDisplay ?? q.answer) : undefined,
    explanation: revealed ? q.explanation : undefined,
    answerImageSrc: revealed ? q.answerImageSrc : undefined,
    answerImageAlt: revealed ? q.answerImageAlt : undefined,
    audio: state.audio,
    timer: state.timer,
  };
}

// ===== Veřejná reprezentace Rap Battle (display) =====

export interface PublicBattleTeam {
  name: string;
  color: string;
  icon: string;
}

export interface PublicRapBattleView {
  phase: RapBattlePhase;
  points: number;
  /** Veřejná pravidla duelu — stejná jako instructions otázky. */
  rules: string[];
  prompt: string;
  challenger: PublicBattleTeam;
  opponent: PublicBattleTeam | null;
  timer: TimerState | null;
}

function publicTeam(team: Team): PublicBattleTeam {
  return { name: team.name, color: team.color, icon: team.icon };
}

/**
 * Data duelu pro projektor — jen týmy, fáze, pravidla a časomíra.
 * Moderátorské poznámky ani odkazy se sem nikdy nedostanou.
 */
export function getPublicRapBattle(state: GameState): PublicRapBattleView | null {
  const rb = state.rapBattle;
  if (!rb) return null;
  const q = QUESTION_BY_ID[rb.questionId];
  const challenger = state.teams.find((t) => t.id === rb.challengerTeamId);
  if (!q || !challenger) return null;
  const opponent = rb.opponentTeamId
    ? (state.teams.find((t) => t.id === rb.opponentTeamId) ?? null)
    : null;
  return {
    phase: rb.phase,
    points: q.points,
    rules: q.instructions ?? [],
    prompt: q.prompt,
    challenger: publicTeam(challenger),
    opponent: opponent ? publicTeam(opponent) : null,
    timer: state.timer,
  };
}

// ===== Tipni si — Google Mapy =====

export function getActiveGoogleMaps(state: GameState): {
  minigame: Minigame;
  gm: GoogleMapsState;
  locations: GuessLocation[];
} | null {
  const gm = state.googleMaps;
  if (!gm) return null;
  const minigame = MINIGAME_BY_ID[gm.minigameId];
  if (!minigame?.locations?.length) return null;
  return { minigame, gm, locations: minigame.locations };
}

export interface GoogleMapsStanding {
  team: Team;
  score: number;
}

/** Součet bodů (0–400), které tým v minihře skutečně nasbíral. */
export function googleMapsTotals(state: GameState): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const team of state.teams) totals[team.id] = 0;
  for (const row of state.googleMaps?.scores ?? []) {
    for (const [teamId, value] of Object.entries(row)) {
      if (totals[teamId] !== undefined) totals[teamId] += value;
    }
  }
  return totals;
}

/**
 * Přehled nasbíraných bodů od nejvyšších.
 * Žádné pořadí 1.–4. se nedělá — body se připisují přímo u lokací.
 */
export function googleMapsStandings(state: GameState): GoogleMapsStanding[] {
  const totals = googleMapsTotals(state);
  return [...state.teams]
    .map((team) => ({ team, score: totals[team.id] ?? 0 }))
    .sort((a, b) => b.score - a.score);
}

export interface PublicGoogleMapsView {
  title: string;
  phase: GoogleMapsPhase;
  locationIndex: number;
  locationCount: number;
  rules: string[];
  description: string;
  timer: TimerState | null;
  imageSrc?: string;
  /** Vyplněno POUZE ve fázi `reveal`. */
  answerCity?: string;
  answerCountry?: string;
  answerFact?: string;
  /** Vyplněno POUZE ve fázi `results`. */
  results?: { teamName: string; teamColor: string; score: number }[];
  /** Body, které si týmy odnesou z právě potvrzené lokace (fáze `reveal`). */
  locationPoints?: { teamName: string; teamColor: string; points: number }[];
}

/**
 * Data minihry pro projektor. Správná lokace se do view dostane až
 * ve fázi `reveal` — dřív ji hráči nemají jak uvidět.
 */
export function getPublicGoogleMaps(state: GameState): PublicGoogleMapsView | null {
  const active = getActiveGoogleMaps(state);
  if (!active) return null;
  const { minigame, gm, locations } = active;
  const location = locations[gm.locationIndex];
  const revealed = gm.phase === "reveal";
  const showResults = gm.phase === "results";

  return {
    title: minigame.title,
    phase: gm.phase,
    locationIndex: gm.locationIndex,
    locationCount: locations.length,
    rules: minigame.instructions,
    description: minigame.description,
    timer: state.timer,
    imageSrc: gm.phase === "intro" || showResults ? undefined : location?.imageSrc,
    answerCity: revealed ? (location?.cityDisplay ?? location?.city) : undefined,
    answerCountry: revealed ? (location?.countryDisplay ?? location?.country) : undefined,
    answerFact: revealed ? location?.fact : undefined,
    results: showResults
      ? googleMapsStandings(state).map((s) => ({
          teamName: s.team.name,
          teamColor: s.team.color,
          score: s.score,
        }))
      : undefined,
    locationPoints: revealed
      ? state.teams.map((t) => ({
          teamName: t.name,
          teamColor: t.color,
          points: gm.scores[gm.locationIndex]?.[t.id] ?? 0,
        }))
      : undefined,
  };
}

// ===== Veřejná reprezentace minihry (display) =====

export interface PublicMinigameView {
  title: string;
  subtitle?: string;
  /** Finální disciplína — projekce ukáže sázky. */
  isFinal: boolean;
  /** Body za umístění pro tuto minihru (1.–4.). */
  placementPoints: Record<number, number>;
  description: string;
  instructions: string[];
  images: MinigameImage[];
  imageIndex: number;
  timer: TimerState | null;
  round: number;
}

export function getPublicMinigame(state: GameState): PublicMinigameView | null {
  const mg = getActiveMinigame(state);
  if (!mg) return null;
  return {
    title: mg.title,
    subtitle: mg.subtitle,
    isFinal: mg.isFinal === true,
    placementPoints: placementPointsFor(mg, state.settings),
    description: mg.description,
    instructions: mg.instructions,
    images: (mg.images ?? []).filter((i) => !i.hostOnly),
    imageIndex: state.minigameImageIndex,
    timer: state.timer,
    round: state.currentRound,
  };
}

export function getLastMinigameResult(state: GameState) {
  return state.minigameResults[state.minigameResults.length - 1] ?? null;
}

/**
 * Body za umístění pro konkrétní minihru — jediné místo, kde se rozhoduje
 * mezi globálním nastavením a vlastním bodováním finální disciplíny.
 */
export function placementPointsFor(
  minigame: Minigame | null | undefined,
  settings: GameSettings,
): Record<number, number> {
  return minigame?.placementPointsOverride ?? settings.minigamePlacementPoints;
}

/** Zbývající čas timeru v ms (0 = vypršel). */
export function timerRemainingMs(timer: TimerState | null, now: number): number {
  if (!timer) return 0;
  if (timer.running) return Math.max(0, (timer.endsAt ?? now) - now);
  return timer.remainingMs;
}
