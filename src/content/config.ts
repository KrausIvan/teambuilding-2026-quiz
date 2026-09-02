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

/**
 * Text pre-game aktivity „Najdi si svůj tým“.
 * POZOR: veřejná část NESMÍ prozradit, že řešením jsou roční období —
 * hráči na společný koncept musí přijít sami. Řešení je v `hostSecret`
 * a nikdy se nedostane na projektor.
 */
export const PREGAME_CONTENT = {
  title: "NAJDI SI SVŮJ TÝM",
  intro: [
    "Každý z vás dostal jednu kartičku.",
    "Najděte ostatní lidi, kteří podle vás patří do stejné skupiny.",
  ],
  forbiddenTitle: "NESMÍTE",
  forbidden: [
    "ukázat svou kartičku",
    "přečíst obsah kartičky",
    "říct přímo slovo, které na ní máte",
  ],
  allowedTitle: "MŮŽETE",
  allowed: [
    "gestikulovat",
    "dělat pantomimu",
    "vydávat zvuky",
    "kreativně naznačovat",
  ],
  outro: "Až si myslíte, že jste našli svůj tým, sedněte si společně.",
  /** HOST-ONLY — řešení aktivity. Nikdy nezobrazovat na projektoru. */
  hostSecret: [
    "ŘEŠENÍ: kartičky jsou čtyři roční období — jaro, léto, podzim, zima.",
    "Každé období = jeden tým, na kartičce je slovo z daného období.",
    "Hráči to nesmí vědět dopředu — musí na společný koncept přijít sami.",
    "Neříkej slovo „roční období“, dokud týmy nesedí pohromadě.",
    "Až se najdou, klikni ZOBRAZIT TÝMY — teprve tím se koncept odhalí.",
  ],
};

/**
 * Fyzické věci, které musí Ivan přivézt. Doplňuje per-aktivitní přípravu
 * v moderátorském taháku (záložka PŘED AKCÍ).
 */
export const PRE_EVENT_ITEMS: { group: string; items: string[] }[] = [
  {
    group: "PAPÍRY — VZÍT MINIMÁLNĚ 60 ČISTÝCH A4 (ideálně 80)",
    items: [
      "Vlaštovky: cca 20 A4 (jeden na hráče)",
      "Egg Drop: 20 A4 (5 na tým)",
      "Google Mapy: minimálně 4 odpovědní papíry",
      "Pantomima: 1 A4 na výrobu papírků stačí",
      "Rezerva: minimálně 10–15 A4",
    ],
  },
  {
    group: "PRE-GAME",
    items: ["Připravené fyzické kartičky pro aktivitu Najdi si svůj tým"],
  },
  {
    group: "KRESLENÍ",
    items: ["Tabule / whiteboard / flipchart", "Fix, který je dobře vidět", "Něco na mazání"],
  },
  {
    group: "PANTOMIMA",
    items: [
      "4 papírky: mravenečník, klaustrofobie, světlomet, dýně",
      "Propiska + nůžky na jejich výrobu",
      "Nádoba / klobouk na losování",
    ],
  },
  {
    group: "GOOGLE MAPY",
    items: ["Odpovědní papíry nebo tabulky pro 4 týmy", "Propisky / fixy"],
  },
  {
    group: "VLAŠTOVKY",
    items: ["Cca 20 A4 + rezerva", "Propisky / fixy na označení", "Pásmo", "Startovní čára"],
  },
  {
    group: "EGG DROP",
    items: [
      "8 syrových vajec (4 soutěžní + 4 rezervní)",
      "4 plastové kelímky",
      "16 brček",
      "20 A4",
      "Izolepa / páska — celá role",
      "Předem naměřit 4× 50 cm pásky",
      "Ochrana podlahy + úklidové věci",
      "Bezpečná drop zone (1 m, 2 m, 3 m)",
    ],
  },
  {
    group: "OUTFIT SWAP",
    items: [
      "Velké baterky / svítilny (+ nabité baterie)",
      "Runway hudba",
      "Možnost zhasnout / ztlumit místnost",
      "Soukromé místo na převlečení",
    ],
  },
  {
    group: "RAP BATTLE",
    items: [
      "Šátek",
      "Řetěz",
      "Rekvizita doutníku",
      "Bílé tílko",
      "Baseballová čepice (bejska)",
      "Beat připravený a otevřený",
    ],
  },
];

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
