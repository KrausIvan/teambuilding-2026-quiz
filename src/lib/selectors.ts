import { CATEGORIES, CATEGORY_BY_ID, QUESTION_BY_ID, questionsForCategory } from "@/content/game";
import { MINIGAME_BY_ID, MINIGAME_BY_ROUND } from "@/content/minigames";
import type {
  AudioPlaybackState,
  BenchPenalty,
  GameState,
  Minigame,
  MinigameImage,
  Question,
  QuestionType,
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

export function activeBenches(state: GameState): BenchPenalty[] {
  return state.benches.filter((b) => b.untilRound >= state.currentRound);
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
    categoryColor: cat?.color ?? "#f5b53f",
    points: q.points,
    type: q.type,
    prompt: q.prompt,
    imageSrc: q.imageSrc,
    instructions: q.instructions,
    revealed,
    answer: revealed ? q.answer : undefined,
    explanation: revealed ? q.explanation : undefined,
    answerImageSrc: revealed ? q.answerImageSrc : undefined,
    audio: state.audio,
    timer: state.timer,
  };
}

// ===== Veřejná reprezentace minihry (display) =====

export interface PublicMinigameView {
  title: string;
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

/** Zbývající čas timeru v ms (0 = vypršel). */
export function timerRemainingMs(timer: TimerState | null, now: number): number {
  if (!timer) return 0;
  if (timer.running) return Math.max(0, (timer.endsAt ?? now) - now);
  return timer.remainingMs;
}
