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

/* ---- ZNĚLKY: společná pravidla a průběh (stejné pro všechny 4 otázky) ---- */

/** Veřejná pravidla — zobrazují se hráčům na projektoru. */
const ZNELKA_RULES = [
  "Poslouchejte pozorně.",
  "Znělku můžete slyšet maximálně dvakrát.",
];

/** Postup pro moderátora — nikdy se nezobrazí na projektoru. */
const ZNELKA_FLOW = [
  "Otevřít zvuk tlačítkem OTEVŘÍT ZVUK (otevře se v nové záložce).",
  "Přehrát pouze zvuk — hráči nesmí vidět obrazovku ani název videa.",
  "Vrátit se do aplikace a spustit časomíru.",
  "Na vyžádání povolit jeden jediný replay.",
  "Po odpovědi kliknout UKÁZAT ODPOVĚĎ a pak SPRÁVNĚ / ŠPATNĚ.",
];

/** Čas na odpověď po přehrání znělky (s). */
const ZNELKA_TIME_LIMIT = 15;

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
    answerDisplay: "3 SRDCE",
    explanation:
      "Chobotnice má tři srdce. Dvě pumpují krev přes žábry a třetí rozvádí okysličenou krev do zbytku těla.",
    answerImageSrc: "/images/questions/wtf/octopus.webp",
    answerImageAlt: "Chobotnice",
    timeLimit: 20,
    moderator: {
      preparation: ["Ověřit, že je připravený reveal obrázek."],
      links: [
        {
          label: "Reveal obrázek — chobotnice",
          status: "ready",
          note: "Asset: /images/questions/wtf/octopus.webp",
        },
      ],
      evaluation: ["Uznat odpovědi: 3, tři."],
    },
  },
  {
    id: "wtf-200",
    categoryId: "wtf",
    points: 200,
    type: "text",
    prompt: "Která země má jako své národní zvíře jednorožce?",
    answer: "Skotsko",
    answerDisplay: "SKOTSKO",
    explanation:
      "Jednorožec je skotským národním symbolem už po staletí. V heraldice symbolizoval sílu, čistotu a nezávislost.",
    answerImageSrc: "/images/questions/wtf/scotland-unicorn.webp",
    answerImageAlt: "Skotský heraldický jednorožec",
    timeLimit: 20,
    moderator: {
      preparation: ["Ověřit, že je připravený reveal obrázek."],
      links: [
        {
          label: "Reveal obrázek — skotský jednorožec",
          status: "ready",
          note: "Asset: /images/questions/wtf/scotland-unicorn.webp",
        },
      ],
      evaluation: ["Uznat odpovědi: Skotsko, Scotland."],
    },
  },
  {
    id: "wtf-300",
    categoryId: "wtf",
    points: 300,
    type: "text",
    prompt:
      "Který lidský orgán má mimořádnou schopnost obnovit svou původní velikost i po odstranění velké části?",
    answer: "Játra",
    answerDisplay: "JÁTRA",
    explanation:
      "Játra mají mimořádnou regenerační schopnost. Po odstranění části může zbývající tkáň znovu dorůst přibližně k potřebné velikosti, i když dlouhodobé poškození tuto schopnost omezuje.",
    answerImageSrc: "/images/questions/wtf/liver.webp",
    answerImageAlt: "Lidská játra",
    timeLimit: 20,
    moderator: {
      preparation: ["Ověřit, že je připravený reveal obrázek."],
      links: [
        {
          label: "Reveal obrázek — lidská játra",
          status: "ready",
          note: "Asset: /images/questions/wtf/liver.webp",
        },
      ],
      evaluation: ["Uznat odpovědi: játra, jatra, liver."],
    },
  },
  {
    id: "wtf-400",
    categoryId: "wtf",
    points: 400,
    type: "text",
    prompt: "Kolik vagin má samice klokana?",
    answer: "3",
    answerDisplay: "3",
    explanation:
      "Samice klokana má dva boční vaginální kanály a prostřední porodní kanál. Zároveň má dvě oddělené dělohy, což je typické pro anatomii mnoha vačnatců.",
    answerImageSrc: "/images/questions/wtf/kangaroo.webp",
    answerImageAlt: "Schéma reprodukční anatomie samice klokana",
    timeLimit: 20,
    moderator: {
      preparation: ["Ověřit, že je připravený reveal obrázek."],
      links: [
        {
          label: "Reveal obrázek — anatomie klokana",
          status: "ready",
          note: "Asset: /images/questions/wtf/kangaroo.webp",
        },
      ],
      evaluation: ["Uznat odpovědi: 3, tři."],
    },
  },

  // ===================== ZNĚLKY (audio) =====================
  // Zvuk pouští moderátor externě z host-only YouTube odkazu
  // (`moderator.links` s `primary: true`) — v aplikaci není žádné audio,
  // takže se na projektor nedostane přehrávač ani název videa.
  {
    id: "znelky-100",
    categoryId: "znelky",
    points: 100,
    type: "audio",
    title: "POZNEJ ZNĚLKU",
    prompt: "Poznejte, odkud pochází tato znělka.",
    instructions: ZNELKA_RULES,
    answer: "Windows XP",
    answerDisplay: "WINDOWS XP",
    explanation:
      "Tento startovací zvuk doprovázel systém Windows XP, který Microsoft uvedl v roce 2001.",
    timeLimit: ZNELKA_TIME_LIMIT,
    moderator: {
      preparation: [
        "Otevřít video před přehráním.",
        "Ujistit se, že hráči nevidí název ani thumbnail videa.",
        "Zkontrolovat hlasitost.",
        "Povolit maximálně jeden replay.",
      ],
      links: [
        {
          label: "Otevřít zvuk na YouTube",
          url: "https://www.youtube.com/watch?v=7nQ2oiVqKHw",
          status: "ready",
          primary: true,
          note: "Pustit pouze zvuk. Hráči nesmí vidět video ani název.",
        },
      ],
      flow: ZNELKA_FLOW,
      evaluation: [
        "Uznat Windows XP, Microsoft Windows XP nebo XP.",
        "Nestačí odpověď pouze „Windows“.",
      ],
    },
  },
  {
    id: "znelky-200",
    categoryId: "znelky",
    points: 200,
    type: "audio",
    title: "POZNEJ ZNĚLKU",
    prompt: "Poznejte, odkud pochází tato znělka.",
    instructions: ZNELKA_RULES,
    answer: "PlayStation 2",
    answerDisplay: "PLAYSTATION 2",
    explanation:
      "Startovací zvuk patří konzoli PlayStation 2, která vyšla v roce 2000 a stala se nejprodávanější herní konzolí své generace.",
    timeLimit: ZNELKA_TIME_LIMIT,
    moderator: {
      preparation: [
        "Otevřít video.",
        "Skrýt video před hráči.",
        "Pustit pouze zvuk.",
        "Povolit maximálně jeden replay.",
      ],
      links: [
        {
          label: "Otevřít zvuk na YouTube",
          url: "https://www.youtube.com/watch?v=y9Ln-qyvX_I",
          status: "ready",
          primary: true,
          note: "Pustit pouze zvuk. Hráči nesmí vidět video ani název.",
        },
      ],
      flow: ZNELKA_FLOW,
      evaluation: [
        "Uznat PlayStation 2 / PS2 / Sony PlayStation 2.",
        "Samotné „PlayStation“ nestačí.",
      ],
    },
  },
  {
    id: "znelky-300",
    categoryId: "znelky",
    points: 300,
    type: "audio",
    title: "POZNEJ ZNĚLKU",
    prompt: "Poznejte, odkud pochází tento ikonický zvuk.",
    instructions: ZNELKA_RULES,
    answer: "MGM",
    answerDisplay: "MGM",
    explanation:
      "Řvoucí lev je součástí identity filmového studia Metro-Goldwyn-Mayer už od 20. let 20. století. Studio během své historie používalo několik různých lvů.",
    timeLimit: ZNELKA_TIME_LIMIT,
    moderator: {
      preparation: [
        "Otevřít video.",
        "Hráčům neukazovat obraz ani název videa.",
        "Pustit pouze zvuk řevu / intra.",
        "Povolit maximálně jeden replay.",
      ],
      links: [
        {
          label: "Otevřít zvuk na YouTube",
          url: "https://www.youtube.com/watch?v=DhNMHcRSNdo",
          status: "ready",
          primary: true,
          note: "Pustit pouze zvuk. Hráči nesmí vidět video ani název.",
        },
      ],
      flow: ZNELKA_FLOW,
      evaluation: [
        "Uznat MGM, Metro-Goldwyn-Mayer nebo Metro Goldwyn Mayer.",
        "Nestačí pouze „filmové studio“ nebo „lev“.",
      ],
    },
  },
  {
    id: "znelky-400",
    categoryId: "znelky",
    points: 400,
    type: "audio",
    title: "POZNEJ ZNĚLKU",
    prompt: "Poznejte, odkud pochází tento zvuk.",
    instructions: ZNELKA_RULES,
    answer: "ICQ",
    answerDisplay: "ICQ",
    explanation:
      "„Uh-oh!“ byl ikonický notification sound komunikátoru ICQ, který patřil mezi nejznámější internetové messengery přelomu 90. let a začátku 21. století.",
    timeLimit: ZNELKA_TIME_LIMIT,
    moderator: {
      preparation: [
        "Otevřít video.",
        "Hráčům neukazovat obraz ani název.",
        "Pustit samotný zvuk „Uh-oh!“.",
        "Povolit maximálně jeden replay.",
      ],
      links: [
        {
          label: "Otevřít zvuk na YouTube",
          url: "https://www.youtube.com/watch?v=6iCPIUGnHQ8",
          status: "ready",
          primary: true,
          note: "Pustit pouze zvuk. Hráči nesmí vidět video ani název.",
        },
      ],
      flow: ZNELKA_FLOW,
      evaluation: [
        "Uznat pouze ICQ.",
        "Odpověď typu Messenger / MSN / Skype je špatně.",
      ],
    },
  },

  // ===================== TRAPÁRNY (challenge) =====================
  {
    id: "traparny-100",
    categoryId: "traparny",
    points: 100,
    type: "challenge",
    title: "KARAOKE",
    prompt: "Celý tým musí společně zazpívat celý určený refrén písničky.",
    instructions: [
      "Zapojit se musí celý tým.",
      "Moderátor pustí karaoke.",
      "Úkol je splněný, pokud tým společně odzpívá celý určený refrén.",
      "Kvalita zpěvu se nehodnotí. Důležité je to skutečně odzpívat.",
    ],
    // Časomíra je jen orientační — moderátor vyhodnocuje ručně.
    timeLimit: 120,
    moderator: {
      preparation: [
        "Před akcí ověřit, že funguje internet a zvuk.",
        "Otevřít karaoke video před začátkem challenge.",
        "Připravit video přibližně na čas 0:42.",
        "Zkontrolovat hlasitost reproduktorů.",
      ],
      links: [
        {
          label: "Karaoke – YouTube",
          url: "https://youtu.be/GIVRM3R04gY?si=dn3lI9UECoVvAcGR&t=42",
          status: "ready",
          note: "Začít přibližně od 0:42.",
        },
      ],
      flow: [
        "Otevřít video.",
        "Nastavit přibližně 0:42.",
        "Až je tým připravený, pustit karaoke.",
        "Nechat tým odzpívat celý určený refrén.",
        "Potom kliknout SPLNĚNO nebo NESPLNĚNO.",
      ],
      evaluation: [
        "Musí zpívat celý tým.",
        "Musí dokončit celý určený refrén.",
        "Kvalita zpěvu se nehodnotí.",
      ],
    },
  },
  {
    id: "traparny-200",
    categoryId: "traparny",
    points: 200,
    type: "challenge",
    title: "HŘÍŠNÝ TANEC",
    prompt:
      "Vyberte dvojici. Podívejte se na originální taneční scénu a potom ji co nejvěrněji naparodujte.",
    instructions: [
      "Vyberte dva členy týmu.",
      "Nejprve pozorně sledujte originální ukázku.",
      "Potom dostanete krátký čas na domluvu.",
      "Po opětovném spuštění hudby / ukázky scénu co nejvěrněji napodobte.",
      "Není nutné provádět nebezpečné zvedačky nebo jiné riskantní prvky.",
    ],
    // Časomíra slouží na 30sekundovou přípravu dvojice mezi ukázkou a výkonem.
    timeLimit: 30,
    owner: "IVAN",
    moderator: {
      preparation: [
        "Před akcí otevřít referenční video.",
        "Zvolit konkrétní cca 20–30sekundový úsek.",
        "Ověřit zvuk.",
        "Přesný YouTube odkaz zatím ještě není dodán.",
      ],
      links: [
        {
          label: "Hříšný tanec – referenční YouTube scéna",
          status: "pending",
          note: "TODO IVAN – dodat přesný YouTube odkaz a timestamp / začátek a konec úseku.",
        },
      ],
      flow: [
        "Pustit originální ukázku.",
        "Po ukázce dát dvojici 30 sekund na přípravu (časomíra je na 30 s).",
        "Spustit hudbu / ukázku znovu.",
        "Dvojice napodobuje scénu.",
        "Po dokončení kliknout SPLNĚNO.",
      ],
      evaluation: [
        "Musí se zapojit dva členové.",
        "Musí se pokusit napodobit celou určenou pasáž.",
        "Kvalita se nehodnotí porotou.",
        "Nebezpečný lift není povinný.",
      ],
    },
  },
  {
    id: "traparny-300",
    categoryId: "traparny",
    points: 300,
    type: "challenge",
    title: "VÝMĚNA OUTFITŮ",
    prompt:
      "Vyberte dobrovolnou dvojici – holku a kluka. Vyměňte si navzájem co největší část svého outfitu.",
    instructions: [
      "Vyberte dobrovolnou dvojici.",
      "Spodní prádlo se samozřejmě nevyměňuje.",
      "Vyměňte všechny běžné svrchní kusy oblečení, které lze rozumně vyměnit.",
      "Pokud nějaký kus objektivně nejde kvůli velikosti obléct, není to automaticky fail.",
      "Po převlečení se vraťte a oba předveďte 10sekundovou runway.",
      "Vyměněný outfit musí zůstat na sobě až do konce následující minihry.",
    ],
    timeLimit: 240,
    grantsEffect: { type: "outfit-swap" },
    moderator: {
      preparation: [
        "Ověřit, kde se mohou účastníci soukromě převléct.",
        "Upozornit, že účast dvojice je dobrovolná.",
      ],
      flow: [
        "Tým vybere dobrovolnou dvojici.",
        "Dvojice se převlékne mimo hlavní prostor.",
        "Po návratu oba udělají cca 10sekundovou runway.",
        "Po splnění se automaticky vytvoří Outfit Swap efekt.",
        "Připomenout, že outfit musí zůstat až do konce následující minihry.",
      ],
      evaluation: [
        "Spodní prádlo se nemění.",
        "Velikostně nemožný kus není automaticky fail.",
        "Musí proběhnout skutečná výměna většiny rozumně vyměnitelných svrchních kusů.",
        "Oba musí udělat runway.",
      ],
      reminders: [
        "Po následující minihře aplikace připomene, že se mohou převléct zpět.",
      ],
    },
  },
  {
    id: "traparny-400",
    categoryId: "traparny",
    points: 400,
    type: "challenge",
    title: "RAP BATTLE",
    prompt:
      "Vyberte soupeřův tým. Každý tým vyšle jednoho rappera. Jde se do battle.",
    instructions: [
      "Každý tým vybere jednoho rappera.",
      "Dostanete 30 sekund na přípravu.",
      "Challenger rapuje 30 sekund.",
      "Opponent rapuje 30 sekund.",
      "Zbytek obou týmů tvoří hype crew / publikum.",
      "Vtipné dissy jsou povolené, ale cílem je zábava, ne skutečné osobní útoky.",
      "O vítězi rozhodne porota.",
    ],
    // Časomíru řídí jednotlivé fáze duelu (30 s), ne globální timeLimit.
    specialChallenge: { type: "rap-battle" },
    moderator: {
      preparation: [
        "Otevřít beat před challenge.",
        "Zkontrolovat zvuk.",
        "Připravit porotu na jednoduché rozhodnutí A/B.",
        "Připomenout, že cílem jsou vtipné dissy, ne reálné osobní útoky.",
      ],
      links: [
        {
          label: 'Rap Battle beat – DEXTAH "BATTLE"',
          url: "https://www.youtube.com/watch?v=jmvRhcq9vbo",
          status: "ready",
          note: "93 BPM. Free for non-commercial use dle popisu autora. Používáme pouze jako background při interním teambuildingu.",
        },
      ],
      flow: [
        "Challenger vybere soupeřův tým.",
        "Oba týmy zvolí jednoho rappera.",
        "Otevřít beat.",
        "30 sekund příprava.",
        "Challenger 30 sekund.",
        "Opponent 30 sekund.",
        "Porota rozhodne vítěze.",
        "Moderátor zadá výsledek do aplikace.",
      ],
      evaluation: [
        "O vítězi rozhoduje porota.",
        "Není potřeba numerické hodnocení jednotlivých kategorií.",
        "Porota může zohlednit vtipnost, flow, diss, performance a reakci publika.",
        "BODY — vyhraje challenger (nebo soupeř odmítne): challenger +400, soupeř 0.",
        "BODY — vyhraje soupeř (nebo challenger odmítne): challenger −200, soupeř +200.",
        "Ostatní dva týmy nedostávají nic; battle je jeden tah challengera.",
      ],
    },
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
