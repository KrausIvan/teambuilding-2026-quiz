/* ============================================================
   SMWORKS RISKuj — typy
   Obsahové typy (otázky, minihry) + runtime herní stav.
   ============================================================ */

// ===== Obsah =====

export type QuestionType = "text" | "image" | "audio" | "challenge" | "search";
export type QuestionPoints = 100 | 200 | 300 | 400;
export type Owner = "IVAN" | "LEA";

export interface Category {
  id: string;
  label: string;
  /** Akcentová barva sloupce na boardu. */
  color: string;
  /** Krátký popis principu — vidí jen moderátor. */
  tagline?: string;
}

export interface Question {
  id: string;
  categoryId: string;
  points: QuestionPoints;
  type: QuestionType;

  /** Interní/hostí titulek (např. „Část loga“). */
  title?: string;
  /** Zadání — zobrazuje se na projektoru. */
  prompt: string;

  answer?: string;
  explanation?: string;

  imageSrc?: string;
  /** Volitelný obrázek zobrazený až s odpovědí (např. celé logo). */
  answerImageSrc?: string;
  audioSrc?: string;

  /** Limit v sekundách; jinak platí default z nastavení. */
  timeLimit?: number;

  /** Kroky/pravidla pro challenge a search — zobrazují se i na projektoru. */
  instructions?: string[];
  /** Poznámky jen pro moderátora (nikdy se nezobrazí na projektoru). */
  hostNotes?: string[];

  owner?: Owner;
  /** Placeholder obsah, který se bude nahrazovat. */
  mock?: boolean;
}

export type MinigameType = "judged" | "scored";

export interface MinigameImage {
  src: string;
  label?: string;
  /** true = obrázek vidí jen moderátor (návody). */
  hostOnly?: boolean;
}

export interface Minigame {
  id: string;
  /** Po kterém hlavním kole se hraje (1–5). */
  round: number;
  title: string;
  type: MinigameType;
  description: string;
  instructions: string[];
  hostNotes?: string[];
  timeLimit?: number;
  images?: MinigameImage[];
  owner?: Owner;
  mock?: boolean;
}

// ===== Týmy =====

export interface Player {
  id: string;
  name: string;
  /** Hráč sedí na střídačce, dokud currentRound <= benchedUntilRound. */
  benchedUntilRound?: number;
}

export interface Team {
  id: string;
  name: string;
  color: string;
  icon: string;
  score: number;
  players: Player[];
}

// ===== Nastavení =====

export type TurnOrderMode = "fixed" | "lowest-first" | "manual";

export interface GameSettings {
  defaultQuestionTimeSeconds: number;
  /** 0.5 = špatná odpověď odečte polovinu hodnoty otázky. */
  wrongPenaltyFactor: number;
  minigamePlacementPoints: Record<number, number>;
  /** Kolikrát lze znělku PŘEHRÁT ZNOVU (po prvním přehrání). */
  audioMaxReplays: number;
  turnOrderMode: TurnOrderMode;
  masterVolume: number;
  muted: boolean;
  animations: boolean;
  lavaCountdownSeconds: number;
  /** Na kolik následujících kol platí lava penalizace. */
  benchDurationRounds: number;
}

// ===== Herní stav =====

export type GamePhase =
  | "setup"
  | "pregame"
  | "board"
  | "question"
  | "round-complete"
  | "minigame"
  | "minigame-results"
  | "finished";

export type PregameStep = "instructions" | "teams";
export type QuestionPhase = "prompt" | "answer";

export interface TimerState {
  totalMs: number;
  /** Zbývající čas — platný, když timer neběží. */
  remainingMs: number;
  /** Absolutní čas konce (epoch ms) — platný, když timer běží. */
  endsAt: number | null;
  running: boolean;
  expired: boolean;
}

export type AudioStatus = "idle" | "playing" | "ended";

export interface AudioPlaybackState {
  status: AudioStatus;
  playsUsed: number;
  startedAt: number | null;
  durationMs: number | null;
  /** Soubor chybí → hraje se náhradní syntetický tón. */
  mockTone: boolean;
  missing: boolean;
}

/**
 * Globální eventy. Aktivně implementovaná je zatím jen „Zem je láva“;
 * typ je připraven na rozšíření (blackout, double-points, …).
 */
export type GameEventType = "floor-is-lava";

export type LavaStage = "intro" | "countdown" | "resolve";

export interface LavaState {
  type: "floor-is-lava";
  stage: LavaStage;
  startedAt: number;
  countdownEndsAt: number | null;
}

export interface BenchPenalty {
  id: string;
  teamId: string;
  playerId?: string;
  /** Jméno hráče, nebo „−1 hráč“ pokud jména nejsou zadaná. */
  label: string;
  fromRound: number;
  /** Penalizace platí, dokud currentRound <= untilRound. */
  untilRound: number;
}

export interface MinigamePlacement {
  teamId: string;
  place: number;
  points: number;
}

export interface MinigameResult {
  minigameId: string;
  round: number;
  mode: "ranking" | "manual";
  placements: MinigamePlacement[];
  at: number;
}

/** Krátký vizuální feedback (SPRÁVNĚ +300 apod.) — řízený časem `at`. */
export interface ResolutionFlash {
  kind: "question" | "lava";
  teamId: string;
  delta: number;
  outcome: "correct" | "wrong" | "skip" | "bench";
  label: string;
  questionType?: QuestionType;
  at: number;
}

export interface LogEntry {
  id: string;
  at: number;
  teamId?: string;
  delta?: number;
  text: string;
}

/** Stav ukládaný do undo snapshotů — bez `past` a bez `log` (log je append-only audit). */
export type CoreState = Omit<GameState, "past" | "log">;

export interface GameSnapshot {
  at: number;
  label: string;
  state: CoreState;
}

export interface GameState {
  version: 1;
  gameId: string;
  phase: GamePhase;
  createdAt: number;
  updatedAt: number;

  settings: GameSettings;
  teams: Team[];

  currentRound: number;
  currentTurnIndex: number;
  turnOrder: string[];
  playedThisRound: number;

  usedQuestionIds: string[];

  pregameStep: PregameStep;
  activeQuestionId: string | null;
  questionPhase: QuestionPhase | null;
  timer: TimerState | null;
  audio: AudioPlaybackState | null;

  activeMinigameId: string | null;
  minigameImageIndex: number;
  minigameResults: MinigameResult[];

  lava: LavaState | null;
  benches: BenchPenalty[];

  flash: ResolutionFlash | null;
  finishedRevealStep: number;

  log: LogEntry[];
  past: GameSnapshot[];
}
