import type { Minigame } from "@/lib/types";

/* ============================================================
   SMWORKS RISKuj — minihry
   Po každém z 5 kol se hraje jedna minihra (všechny týmy současně).
   Úprava minihry = úprava tohoto souboru.
   ============================================================ */

export const MINIGAMES: Minigame[] = [
  {
    id: "mg-1-kresleni",
    round: 1,
    title: "KRESLENÍ",
    type: "judged",
    owner: "LEA",
    description: "Týmy kreslí zadaný pojem. Porota hodnotí výsledky.",
    instructions: [
      "Každý tým dostane papír a fix.",
      "Všechny týmy kreslí stejné zadání současně.",
      "Kreslí se do vypršení časomíry.",
      "Porota seřadí výtvory od nejlepšího po nejhorší.",
    ],
    hostNotes: [
      "MOCK — konkrétní pojmy ke kreslení doplní LEA.",
      "Zadání vyhlaste ústně až po startu časomíry.",
    ],
    timeLimit: 120,
    mock: true,
  },
  {
    id: "mg-2-pantomima",
    round: 2,
    title: "PANTOMIMA",
    type: "judged",
    owner: "LEA",
    description: "Týmy předvádějí pojmy beze slov.",
    instructions: [
      "Každý tým vybere jednoho předvádějícího.",
      "Předvádí se beze slov a bez zvuků.",
      "Zbytek týmu hádá.",
      "Porota hodnotí rychlost a provedení.",
    ],
    hostNotes: [
      "MOCK — konkrétní pojmy k pantomimě doplní LEA.",
      "Doporučení: 3 pojmy na tým, měřte čas každého týmu.",
    ],
    timeLimit: 120,
    mock: true,
  },
  {
    id: "mg-3-geoguessr",
    round: 3,
    title: "TIPNI SI — GOOGLE MAPY",
    type: "judged",
    owner: "IVAN",
    description: "Poznávejte místa ze Street View záběrů.",
    instructions: [
      "Na projektoru se objeví záběr místa.",
      "Každý tým napíše svůj tip na papír.",
      "Po odpočtu moderátor přepne na další záběr.",
      "Vyhrává tým s nejpřesnějšími tipy.",
    ],
    hostNotes: [
      "MOCK — nahraďte obrázky ve složce public/images/minigames/geoguessr/.",
      "Správná řešení si připravte mimo aplikaci (nebo je doplňte sem do hostNotes).",
      "Šipkami v ovládání přepínáte záběry, časomíru resetujte pro každý záběr.",
    ],
    timeLimit: 30,
    images: [
      { src: "/images/minigames/geoguessr/mock-1.svg", label: "Místo 1" },
      { src: "/images/minigames/geoguessr/mock-2.svg", label: "Místo 2" },
      { src: "/images/minigames/geoguessr/mock-3.svg", label: "Místo 3" },
      { src: "/images/minigames/geoguessr/mock-4.svg", label: "Místo 4" },
    ],
    mock: true,
  },
  {
    id: "mg-4-origami",
    round: 4,
    title: "ORIGAMI",
    type: "judged",
    owner: "IVAN",
    description: "Poskládejte z papíru útvar podle předlohy.",
    instructions: [
      "Každý tým dostane list papíru.",
      "Na projektoru vidíte hotovou předlohu.",
      "Skládejte do vypršení časomíry.",
      "Porota hodnotí přesnost a eleganci výsledku.",
    ],
    hostNotes: [
      "MOCK — finální origami vybere IVAN.",
      "Předlohu nahraďte v public/images/minigames/origami/ (reference-mock.svg).",
      "Obrázkový návod (guide-mock.svg) vidí jen moderátor — tlačítkem NÁVOD.",
    ],
    timeLimit: 300,
    images: [
      { src: "/images/minigames/origami/reference-mock.svg", label: "Předloha" },
      {
        src: "/images/minigames/origami/guide-mock.svg",
        label: "Návod (jen pro moderátora)",
        hostOnly: true,
      },
    ],
    mock: true,
  },
  {
    id: "mg-5-tbd",
    round: 5,
    title: "TBD — MINIHRA 5",
    type: "judged",
    description: "MOCK — pátá minihra bude teprve doplněna.",
    instructions: [
      "MOCK — instrukce doplňte v souboru src/content/minigames.ts.",
      "Stačí změnit title, description, instructions, timeLimit a případně images.",
    ],
    hostNotes: ["MOCK — celá minihra čeká na finální obsah."],
    timeLimit: 120,
    mock: true,
  },
];

// ===== Odvozené mapy (needitovat) =====

export const MINIGAME_BY_ID: Record<string, Minigame> = Object.fromEntries(
  MINIGAMES.map((m) => [m.id, m]),
);

export const MINIGAME_BY_ROUND: Record<number, Minigame> = Object.fromEntries(
  MINIGAMES.map((m) => [m.round, m]),
);
