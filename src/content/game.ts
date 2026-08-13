import type { Category, Question } from "@/lib/types";

/* ============================================================
   SMWORKS RISKuj — hlavní board
   5 kategorií × 4 hodnoty = 20 polí.

   Úprava otázky = úprava tohoto souboru. Komponenty se needitují.
   Položky s `mock: true` jsou placeholder obsah k nahrazení.
   ============================================================ */

export const CATEGORIES: Category[] = [
  {
    id: "znacky",
    label: "ZNAČKY",
    color: "#f5b53f",
    tagline: "Poznej značku podle detailu",
  },
  {
    id: "wtf",
    label: "WTF ZNALOSTI",
    color: "#a78bfa",
    tagline: "Fakta, která nedávají smysl",
  },
  {
    id: "znelky",
    label: "ZNĚLKY",
    color: "#38cfe0",
    tagline: "Poznej zvuk",
  },
  {
    id: "traparny",
    label: "TRAPÁRNY",
    color: "#f4728c",
    tagline: "Splň (trapný) úkol",
  },
  {
    id: "hledej",
    label: "HLEDEJ",
    color: "#5bd08a",
    tagline: "Najdi a přines",
  },
];

export const QUESTIONS: Question[] = [
  // ===================== ZNAČKY (image) =====================
  {
    id: "znacky-100",
    categoryId: "znacky",
    points: 100,
    type: "image",
    title: "Dominantní barva",
    prompt: "Které značce patří tato ikonická barva?",
    imageSrc: "/images/brands/mock-100.svg",
    answer: "MOCK — doplňte značku",
    hostNotes: [
      "Nahraďte obrázek v public/images/brands/ a upravte answer v src/content/game.ts.",
    ],
    mock: true,
  },
  {
    id: "znacky-200",
    categoryId: "znacky",
    points: 200,
    type: "image",
    title: "Část loga",
    prompt: "Poznáte značku podle výřezu loga?",
    imageSrc: "/images/brands/mock-200.svg",
    answer: "MOCK — doplňte značku",
    hostNotes: ["Nahraďte výřez loga vlastním obrázkem."],
    mock: true,
  },
  {
    id: "znacky-300",
    categoryId: "znacky",
    points: 300,
    type: "image",
    title: "Část obalu",
    prompt: "Z jakého produktu je tento kousek obalu?",
    imageSrc: "/images/brands/mock-300.svg",
    answer: "MOCK — doplňte značku / produkt",
    hostNotes: ["Nahraďte detail packagingu vlastním obrázkem."],
    mock: true,
  },
  {
    id: "znacky-400",
    categoryId: "znacky",
    points: 400,
    type: "image",
    title: "Detail brand identity",
    prompt: "Který brand používá tento detail vizuální identity?",
    imageSrc: "/images/brands/mock-400.svg",
    answer: "MOCK — doplňte značku",
    hostNotes: ["Nejtěžší úroveň — font, vzor nebo drobný detail identity."],
    mock: true,
  },

  // ===================== WTF ZNALOSTI (text) =====================
  {
    id: "wtf-100",
    categoryId: "wtf",
    points: 100,
    type: "text",
    prompt: "Kolik srdcí má chobotnice?",
    answer: "3",
    explanation: "Dvě žaberní srdce a jedno systémové.",
    mock: true,
  },
  {
    id: "wtf-200",
    categoryId: "wtf",
    points: 200,
    type: "text",
    prompt: "Které zvíře produkuje trus ve tvaru téměř pravidelných kostek?",
    answer: "Vombat",
    explanation: "Kostky se nekutálejí — vombat jimi značkuje území.",
    mock: true,
  },
  {
    id: "wtf-300",
    categoryId: "wtf",
    points: 300,
    type: "text",
    prompt: "Která země má jako své národní zvíře jednorožce?",
    answer: "Skotsko",
    explanation: "Jednorožec je oficiálním národním zvířetem Skotska už od 15. století.",
    mock: true,
  },
  {
    id: "wtf-400",
    categoryId: "wtf",
    points: 400,
    type: "text",
    prompt:
      "Na které planetě trvá jedna otočka kolem vlastní osy déle než jeden oběh kolem Slunce?",
    answer: "Venuše",
    explanation: "Jedna rotace Venuše trvá déle než její oběh kolem Slunce.",
    mock: true,
  },

  // ===================== ZNĚLKY (audio) =====================
  {
    id: "znelky-100",
    categoryId: "znelky",
    points: 100,
    type: "audio",
    prompt: "Odkud znáte tuto znělku?",
    audioSrc: "/audio/questions/znelka-100.mp3",
    answer: "Netflix",
    hostNotes: ["Vložte soubor public/audio/questions/znelka-100.mp3 (Netflix „ta-dum“)."],
    mock: true,
  },
  {
    id: "znelky-200",
    categoryId: "znelky",
    points: 200,
    type: "audio",
    prompt: "Odkud znáte tento zvuk?",
    audioSrc: "/audio/questions/znelka-200.mp3",
    answer: "Windows XP (startup)",
    hostNotes: ["Vložte soubor public/audio/questions/znelka-200.mp3 (Windows XP startup)."],
    mock: true,
  },
  {
    id: "znelky-300",
    categoryId: "znelky",
    points: 300,
    type: "audio",
    prompt: "Odkud znáte tento zvuk?",
    audioSrc: "/audio/questions/znelka-300.mp3",
    answer: "PlayStation 2 (startup)",
    hostNotes: ["Vložte soubor public/audio/questions/znelka-300.mp3 (PS2 startup)."],
    mock: true,
  },
  {
    id: "znelky-400",
    categoryId: "znelky",
    points: 400,
    type: "audio",
    prompt: "Odkud znáte tento zvuk?",
    audioSrc: "/audio/questions/znelka-400.mp3",
    answer: "THX Deep Note",
    hostNotes: ["Vložte soubor public/audio/questions/znelka-400.mp3 (THX Deep Note)."],
    mock: true,
  },

  // ===================== TRAPÁRNY (challenge) =====================
  {
    id: "traparny-100",
    categoryId: "traparny",
    points: 100,
    type: "challenge",
    title: "MOCK · Trapárna 100",
    prompt: "Předveďte 30sekundový stand-up na téma „pondělní ranní porada“.",
    instructions: [
      "Tým vybere jednoho řečníka.",
      "Řečník má 30 sekund na stand-up.",
      "Zbytek týmu smí napovídat pouze gesty.",
    ],
    timeLimit: 45,
    owner: "IVAN",
    hostNotes: ["MOCK obsah — finální trapárnu doplní IVAN."],
    mock: true,
  },
  {
    id: "traparny-200",
    categoryId: "traparny",
    points: 200,
    type: "challenge",
    title: "MOCK · Trapárna 200",
    prompt: "Zazpívejte refrén libovolné písně operním stylem.",
    instructions: [
      "Zpívají minimálně dva členové týmu.",
      "Refrén musí být rozpoznatelný.",
      "Opera znamená OPERA — žádné šeptání.",
    ],
    timeLimit: 45,
    owner: "LEA",
    hostNotes: ["MOCK obsah — finální trapárnu doplní LEA."],
    mock: true,
  },
  {
    id: "traparny-300",
    categoryId: "traparny",
    points: 300,
    type: "challenge",
    title: "MOCK · Trapárna 300",
    prompt: "Celý tým vytvoří živou sochu na téma, které zadá moderátor.",
    instructions: [
      "Zapojí se všichni členové týmu.",
      "Socha musí vydržet 10 sekund bez pohybu.",
      "Téma zadává moderátor až po startu časomíry.",
    ],
    timeLimit: 60,
    owner: "IVAN",
    hostNotes: ["MOCK obsah — finální trapárnu doplní IVAN.", "Připravte si téma sochy."],
    mock: true,
  },
  {
    id: "traparny-400",
    categoryId: "traparny",
    points: 400,
    type: "challenge",
    title: "MOCK · Trapárna 400",
    prompt: "Dva členové týmu sehrají dramatickou scénu z telenovely ve smyšleném jazyce.",
    instructions: [
      "Hrají přesně dva členové týmu.",
      "Žádná skutečná slova — pouze smyšlený jazyk.",
      "Scéna musí mít dramatický vrchol.",
    ],
    timeLimit: 60,
    owner: "LEA",
    hostNotes: ["MOCK obsah — finální trapárnu doplní LEA."],
    mock: true,
  },

  // ===================== HLEDEJ (search) =====================
  {
    id: "hledej-100",
    categoryId: "hledej",
    points: 100,
    type: "search",
    title: "MOCK · Hledej 100",
    prompt: "Přineste předmět, který je celý žlutý.",
    instructions: [
      "Hledat může celý tým.",
      "Předmět musí být u moderátora před vypršením času.",
    ],
    timeLimit: 60,
    hostNotes: ["MOCK obsah — upravte podle prostoru, kde se hraje."],
    mock: true,
  },
  {
    id: "hledej-200",
    categoryId: "hledej",
    points: 200,
    type: "search",
    title: "MOCK · Hledej 200",
    prompt: "Přineste předmět, který je starší než 10 let.",
    instructions: [
      "Hledat může celý tým.",
      "Stáří předmětu musíte umět obhájit.",
    ],
    timeLimit: 60,
    hostNotes: ["MOCK obsah — upravte podle prostoru, kde se hraje."],
    mock: true,
  },
  {
    id: "hledej-300",
    categoryId: "hledej",
    points: 300,
    type: "search",
    title: "MOCK · Hledej 300",
    prompt: "Přineste 3 předměty, jejichž názvy začínají na stejné písmeno.",
    instructions: [
      "Hledat může celý tým.",
      "Všechny tři předměty musí být na stole moderátora před koncem časomíry.",
    ],
    timeLimit: 75,
    hostNotes: ["MOCK obsah — upravte podle prostoru, kde se hraje."],
    mock: true,
  },
  {
    id: "hledej-400",
    categoryId: "hledej",
    points: 400,
    type: "search",
    title: "MOCK · Hledej 400",
    prompt: "Přineste předmět, který nemá žádný jiný tým.",
    instructions: [
      "Každý tým přinese jeden předmět.",
      "Pokud má stejný předmět více týmů, nezíská ho nikdo z nich.",
    ],
    timeLimit: 90,
    hostNotes: ["MOCK obsah — vyhodnocuje se až po přinesení všech předmětů."],
    mock: true,
  },
];

// ===== Odvozené mapy (needitovat) =====

export const CATEGORY_BY_ID: Record<string, Category> = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c]),
);

export const QUESTION_BY_ID: Record<string, Question> = Object.fromEntries(
  QUESTIONS.map((q) => [q.id, q]),
);

export function questionsForCategory(categoryId: string): Question[] {
  return QUESTIONS.filter((q) => q.categoryId === categoryId).sort(
    (a, b) => a.points - b.points,
  );
}
