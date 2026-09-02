/* ============================================================
   SMWORKS RISKuj — typy
   Obsahové typy (otázky, minihry) + runtime herní stav.
   ============================================================ */

// ===== Obsah =====

export type QuestionType = "text" | "image" | "audio" | "challenge" | "search";
export type QuestionPoints = 100 | 200 | 300 | 400;
export type Owner = "IVAN" | "LEA";

// ===== Poznámky pro moderátora =====

export interface ModeratorLink {
  label: string;
  url?: string;
  note?: string;
  /** `pending` = asset ještě není dodaný (host uvidí štítek CHYBÍ DODAT). */
  status?: "ready" | "pending";
  /**
   * Hlavní zdroj otázky (např. zvuk znělky). Host ho dostane i jako
   * výrazné tlačítko v ovládacím panelu, ne jen v poznámkách.
   */
  primary?: boolean;
}

/**
 * Strukturované poznámky pro člověka, který akci moderuje.
 * Použitelné u otázek i miniher. NIKDY se nedostanou na projektor —
 * veřejné view modely v selectors.ts je nepřenášejí.
 */
export interface ModeratorMeta {
  preparation?: string[];
  links?: ModeratorLink[];
  flow?: string[];
  evaluation?: string[];
  reminders?: string[];
  /** Bezpečnostní pokyny — v host UI zvýrazněné. */
  safety?: string[];
}

/**
 * Deklarace speciálního challenge flow. Komponenty podle ní delegují
 * do specializovaného UI místo obecných tlačítek SPLNĚNO/NESPLNĚNO.
 */
export type SpecialChallenge = { type: "rap-battle" };

/** Efekt, který otázka po splnění zapne (viz ActiveGameEffect). */
export type GameEffectType = "outfit-swap";
export interface EffectGrant {
  type: GameEffectType;
}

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

  /** Správná odpověď (kanonická podoba — vidí ji moderátor). */
  answer?: string;
  /** Velký titulek odpovědi na projektoru; jinak se použije `answer`. */
  answerDisplay?: string;
  /** Krátká zajímavost k odpovědi („Věděli jste?“) — až po revealu. */
  explanation?: string;

  imageSrc?: string;
  /** Volitelný obrázek zobrazený až s odpovědí (např. celé logo). */
  answerImageSrc?: string;
  answerImageAlt?: string;
  audioSrc?: string;

  /** Limit v sekundách; jinak platí default z nastavení. */
  timeLimit?: number;

  /** Kroky/pravidla pro challenge a search — zobrazují se i na projektoru. */
  instructions?: string[];
  /** Jednoduché poznámky jen pro moderátora (starší formát, stále podporovaný). */
  hostNotes?: string[];
  /** Strukturované poznámky pro moderátora — nikdy se nezobrazí na projektoru. */
  moderator?: ModeratorMeta;

  /** Nestandardní průběh challenge (např. duel Rap Battle). */
  specialChallenge?: SpecialChallenge;
  /** Efekt, který se zapne po vyhodnocení SPLNĚNO. */
  grantsEffect?: EffectGrant;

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

/**
 * Deklarace speciální minihry. Komponenty podle ní delegují do
 * specializovaného UI místo obecného průběhu.
 */
export type MinigameVariant =
  /** 4 lokace, body 0 / +50 / +100 se připisují přímo u každé lokace. */
  | "google-maps"
  /** Vyhrává jeden tým, ostatní 0 (Kreslení, Vlaštovky). */
  | "winner-takes-all"
  /** Každý tým zvlášť: splněno / nesplněno (Pantomima). */
  | "per-team-success";

/** Jedna lokace v minihře „Tipni si — Google Mapy“. */
export interface GuessLocation {
  imageSrc: string;
  /** Kanonický název — vidí ho jen moderátor. */
  city: string;
  country: string;
  /** Titulky pro projektor (česky, verzálky); jinak se použijí city/country. */
  cityDisplay?: string;
  countryDisplay?: string;
  /** Jedna krátká věta zobrazená při revealu. */
  fact?: string;
  /** Co moderátor uznává — host-only. */
  acceptedCity: string[];
  acceptedCountry: string[];
}

export interface Minigame {
  id: string;
  /** Po kterém hlavním kole se hraje (1–5). */
  round: number;
  title: string;
  /** Volitelný podtitulek pod názvem (např. „KDO DOLETÍ NEJDÁL?“). */
  subtitle?: string;
  type: MinigameType;
  /** Nestandardní průběh minihry (např. Google Mapy). */
  variant?: MinigameVariant;
  /** Finální disciplína celé hry — vyšší sázky a výraznější reveal. */
  isFinal?: boolean;
  /**
   * Vlastní body za umístění POUZE pro tuto minihru.
   * Když chybí, platí globální `settings.minigamePlacementPoints`.
   */
  placementPointsOverride?: Record<number, number>;
  /**
   * Body pro varianty `winner-takes-all` (vítěz) a `per-team-success`
   * (každý tým, který uspěl). Ostatní týmy dostanou 0.
   */
  awardPoints?: number;
  /** Lokace pro variantu `google-maps`. */
  locations?: GuessLocation[];
  description: string;
  instructions: string[];
  /** Jednoduché poznámky jen pro moderátora (starší formát, stále podporovaný). */
  hostNotes?: string[];
  /** Strukturované poznámky pro moderátora — nikdy se nezobrazí na projektoru. */
  moderator?: ModeratorMeta;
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

export type PregameStep = "instructions" | "teams" | "rules";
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

// ===== Rap Battle (speciální challenge) =====

export type RapBattlePhase =
  | "select-opponent"
  | "prep"
  | "challenger-turn"
  | "opponent-turn"
  | "judge";

export type RapBattleOutcome =
  | "challenger-win"
  | "opponent-win"
  | "challenger-forfeit"
  | "opponent-forfeit";

export interface RapBattleState {
  questionId: string;
  /** Tým, který vybral pole — je stále na tahu. */
  challengerTeamId: string;
  opponentTeamId: string | null;
  phase: RapBattlePhase;
}

// ===== Přetrvávající efekty (host-only) =====

/**
 * Efekt, který přetrvává napříč fázemi hry (např. vyměněné outfity).
 * Je čistě organizační pomůckou pro moderátora — nemění herní pravidla.
 */
export interface ActiveGameEffect {
  id: string;
  type: GameEffectType;
  teamId: string;
  activatedRound: number;
  /** Efekt končí po dokončení minihry tohoto kola. */
  expiresAfterMinigameRound: number;
  active: boolean;
}

export interface MinigamePlacement {
  teamId: string;
  place: number;
  points: number;
}

export interface MinigameResult {
  minigameId: string;
  round: number;
  /** `direct` = body už byly připsané během minihry, výsledek se jen zaznamená. */
  mode: "ranking" | "manual" | "direct";
  placements: MinigamePlacement[];
  /** Interní skóre speciální minihry (např. 0–12 bodů z Google Map) — pro kontrolu. */
  internalScores?: Record<string, number>;
  at: number;
}

// ===== Tipni si — Google Mapy (speciální minihra) =====

export type GoogleMapsPhase = "intro" | "guessing" | "scoring" | "reveal" | "results";

/** Body za jednu lokaci: 0 = špatně, 50 = správná země, 100 = země i město. */
export type LocationScore = 0 | 50 | 100;

export interface GoogleMapsState {
  minigameId: string;
  locationIndex: number;
  phase: GoogleMapsPhase;
  /** scores[locationIndex][teamId] = 0 | 50 | 100 */
  scores: Record<string, LocationScore>[];
  /** Indexy lokací, jejichž body už byly připsány týmům. */
  committed: number[];
}

/** Krátký vizuální feedback (SPRÁVNĚ +300 apod.) — řízený časem `at`. */
export interface ResolutionFlash {
  kind: "question" | "lava";
  teamId: string;
  delta: number;
  outcome: "correct" | "wrong" | "skip" | "bench";
  label: string;
  questionType?: QuestionType;
  /** Vlastní hlavní slovo místo SPRÁVNĚ/ŠPATNĚ (např. vítěz Rap Battle). */
  word?: string;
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
  /** Běžící duel u otázky se `specialChallenge: rap-battle`. */
  rapBattle: RapBattleState | null;

  activeMinigameId: string | null;
  minigameImageIndex: number;
  minigameResults: MinigameResult[];
  /** Běžící minihra s variantou `google-maps`. */
  googleMaps: GoogleMapsState | null;

  lava: LavaState | null;
  benches: BenchPenalty[];
  /** Přetrvávající host-only efekty (Outfit Swap). */
  effects: ActiveGameEffect[];

  flash: ResolutionFlash | null;
  finishedRevealStep: number;

  log: LogEntry[];
  past: GameSnapshot[];
}
