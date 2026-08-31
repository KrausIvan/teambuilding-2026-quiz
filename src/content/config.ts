import type { GameSettings } from "@/lib/types";

/* ============================================================
   SMWORKS RISKuj — herní konfigurace
   Tady se mění pravidla hry. Otázky jsou v game.ts,
   minihry v minigames.ts.
   ============================================================ */

export const SCHEMA_VERSION = 1 as const;
export const STORAGE_KEY = "smworks-riskuj:game:v1";
export const CHANNEL_NAME = "smworks-riskuj:sync";

export const ROUNDS_TOTAL = 5;

/** Kolik sekund před koncem se timer vizuálně/zvukově zvýrazní. */
export const TIMER_WARNING_SECONDS = 5;

/** Délka úvodní „ZEM JE LÁVA!“ animace před odpočtem (ms). */
export const LAVA_INTRO_MS = 1800;

/** Rap Battle — délka přípravy i každého ze dvou rapových kol (s). */
export const RAP_BATTLE_SECONDS = 30;

export const DEFAULT_SETTINGS: GameSettings = {
  defaultQuestionTimeSeconds: 20,
  wrongPenaltyFactor: 0.5,
  // Body za umístění v minihře — 1. až 4. místo.
  minigamePlacementPoints: { 1: 200, 2: 150, 3: 100, 4: 50 },
  audioMaxReplays: 1,
  turnOrderMode: "fixed",
  masterVolume: 0.8,
  muted: false,
  animations: true,
  lavaCountdownSeconds: 5,
  benchDurationRounds: 1,
};

export interface TeamPreset {
  id: string;
  name: string;
  color: string;
  icon: string;
}

/** Výchozí čtyři týmy — roční období. Názvy lze změnit v setupu i v nastavení. */
export const DEFAULT_TEAMS: TeamPreset[] = [
  { id: "jaro", name: "Tým Jaro", color: "#53d769", icon: "🌸" },
  { id: "leto", name: "Tým Léto", color: "#f8c630", icon: "☀️" },
  { id: "podzim", name: "Tým Podzim", color: "#f2793c", icon: "🍂" },
  { id: "zima", name: "Tým Zima", color: "#48b7e8", icon: "❄️" },
];

/** Text pre-game aktivity „Najdi si svůj tým“. */
export const PREGAME_CONTENT = {
  title: "NAJDI SI SVŮJ TÝM",
  intro: [
    "Každý z vás patří k jednomu ze čtyř ročních období.",
    "Najděte ostatní členy svého týmu.",
  ],
  forbiddenTitle: "NESMÍTE",
  forbidden: ["říct název svého období", "ukázat svou kartičku"],
  allowedTitle: "MŮŽETE",
  allowed: ["gestikulovat", "dělat pantomimu", "vydávat zvuky"],
  outro: "Až se najdete, sedněte si společně.",
};

/** Cesty k vlastním audio souborům (pokud neexistují, hraje se syntetický fallback). */
export const AUDIO_PATHS = {
  lava: "/audio/events/the-floor-is-lava.mp3",
};

/**
 * Veřejné vysvětlení hry — promítá se v pre-game krokem JAK SE HRAJE.
 * Záměrně bez detailů Trapáren a bez Zem je láva (surprise mechaniky).
 */
export const PUBLIC_RULES = {
  title: "JAK SE HRAJE",
  lines: [
    "Hrají 4 týmy — sbíráte body.",
    "Tým na tahu vybere kategorii a hodnotu (100–400).",
    "Správná odpověď body přidá, špatná odečte polovinu hodnoty.",
    "Po každém kole přijde minihra pro všechny týmy najednou.",
    "Hraje se 5 kol — finální minihra má nejvyšší sázky.",
    "Čekejte nečekané…",
  ],
};
