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

/** Výchozí čtyři týmy — archetypy. Názvy lze změnit v setupu i v nastavení. */
export const DEFAULT_TEAMS: TeamPreset[] = [
  { id: "vladci", name: "VLÁDCI", color: "#fc4f00", icon: "👑" },
  { id: "kouzelnici", name: "KOUZELNÍCI", color: "#ffc842", icon: "🪄" },
  { id: "pecovatele", name: "PEČOVATELÉ", color: "#ff8b32", icon: "🤲" },
  { id: "jedni-z-nas", name: "JEDNI Z NÁS", color: "#eaeae8", icon: "🙌" },
];

/**
 * Text pre-game aktivity „Najdi si svůj tým“.
 * POZOR: veřejná část NESMÍ prozradit archetypy ani jejich názvy —
 * hráči musí na společný vizuální princip přijít sami. Řešení i postup
 * jsou v `hostSecret` a nikdy se nedostanou na projektor.
 */
export const PREGAME_CONTENT = {
  title: "NAJDI SI SVŮJ TÝM",
  intro: [
    "Každý z vás dostal jeden obrázek.",
    "Najděte ostatní lidi, jejichž obrázky podle vás patří do stejné skupiny.",
  ],
  /** Hlavní pravidlo — na projekci zvýrazněné. */
  headline: "NESMÍTE MLUVIT",
  forbiddenTitle: "NESMÍTE",
  forbidden: [
    "mluvit",
    "psát si zprávy na telefonu",
    "vysvětlovat svůj obrázek slovy",
  ],
  allowedTitle: "MŮŽETE",
  allowed: [
    "ukazovat svůj obrázek",
    "prohlížet si obrázky ostatních",
    "gestikulovat",
  ],
  outro: "Až si myslíte, že jste našli svůj tým, postavte se společně.",
  /** HOST-ONLY — řešení aktivity. Nikdy nezobrazovat na projektoru. */
  hostSecret: [
    "ŘEŠENÍ: obrázky patří ke čtyřem archetypům — VLÁDCI, KOUZELNÍCI, PEČOVATELÉ, JEDNI Z NÁS.",
    "Každý archetyp = jeden tým. Hráči názvy nesmí znát dopředu.",
    "1. Před hrou rozdej každému jednu samolepku / kartičku.",
    "2. Neříkej, že existují archetypy, ani názvy skupin.",
    "3. Řekni jen: bez mluvení najděte lidi, jejichž obrázky patří dohromady.",
    "4. Nech je experimentovat a přesouvat se — obrázky si ukazovat SMÍ.",
    "5. Pomoz jen když se aktivita úplně zasekne.",
    "6. Až vzniknou 4 skupiny, zkontroluj jejich správnost.",
    "7. Teprve potom klikni ZOBRAZIT TÝMY — tím se archetypy odhalí.",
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
    group: "PRE-GAME — NAJDI SI SVŮJ TÝM",
    items: [
      "Vytisknout samolepky / kartičky s obrázky",
      "Vystřihnout je",
      "Rozdělit je do 4 archetypových skupin",
      "Před akcí zkontrolovat skutečný počet účastníků",
      "Případně upravit počet samolepek v jednotlivých skupinách",
      "Při rozdávání zamíchat pořadí",
    ],
  },
  {
    group: "VÝHRA / FINÁLNÍ POŘADÍ",
    items: [
      "Vyrobit / vytisknout nápisy pro vítězný tým",
      "Text: „Vyhrál/a jsem RISKUJ, nemusím nic uklízet!“",
      "Kolíčky / špendlíky / jiný způsob připnutí",
      "Dost kusů pro všechny členy jednoho týmu (max velikost týmu)",
      "Po vyhlášení rozdat vítězům badge",
      "Připomenout poslednímu týmu drobný VIP servis vítězům",
    ],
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

/**
 * Odměny a následky podle celkového pořadí — čistě fyzické, po hře.
 * NEMĚNÍ skóre; zobrazují se až když je finální pořadí jednoznačné.
 */
export const FINAL_CONSEQUENCES = {
  title: "ODMĚNY & NÁSLEDKY",
  winner: {
    label: "🏆 VÍTĚZOVÉ",
    text: "Po celý zbytek teambuildingu nemusíte nic uklízet.",
    note: "Dobrovolné privilegium — kdo uklízet chce, může. Nikdo to po nich nesmí chtít.",
  },
  last: {
    label: "DNEŠNÍ VIP SERVIS",
    text: "Vítězům doneste drink, uděláte kafe a pomůžete s drobnostmi.",
    note: "Vtipná drobnost — žádné ponižování, úklid ani výdaje.",
  },
  neutral: "2. a 3. místo — bez následků.",
  /** HOST-ONLY připomínky k vyhlášení. */
  hostReminders: [
    "Po vyhlášení rozdej vítězům badge / kolíčky („Vyhrál/a jsem RISKUJ, nemusím nic uklízet!“).",
    "Připomeň poslednímu týmu drobný VIP servis vítězům po zbytek teambuildingu.",
    "Následky nejsou body — do skóre se nijak nepromítají.",
  ],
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
