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
    color: "#fc4f00",
    tagline: "Poznej značku podle detailu",
  },
  {
    id: "wtf",
    label: "WTF ZNALOSTI",
    color: "#ff8b32",
    tagline: "Fakta, která nedávají smysl",
  },
  {
    id: "znelky",
    label: "ZNĚLKY",
    color: "#ffc842",
    tagline: "Poznej zvuk",
  },
  {
    id: "traparny",
    label: "TRAPÁRNY",
    color: "#ffd4a5",
    tagline: "Splň (trapný) úkol",
  },
  {
    id: "hledej",
    label: "HLEDEJ",
    color: "#eaeae8",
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

/* ---- HLEDEJ: společná pravidla, příprava a bezpečnost ---- */

/** Veřejná pravidla — vidí je i projektor. Krátce, bez detailů. */
const HLEDEJ_RULES = [
  "Hraje celý tým — klidně se rozdělte.",
  "Hledat můžete v chatě i v bezpečném okolí.",
  "Musíte být zpátky před koncem času.",
  "Nic neničte a nevstupujte do soukromých prostor.",
  "Půjčené věci po hře vraťte na místo.",
];

const HLEDEJ_PREPARATION = [
  "Vymezit týmům, kam smí (chata + bezprostřední okolí).",
  "Mít volný průchod — nikdo nemá překážet v cestě.",
  "Mít po ruce stopky v aplikaci a přehled o tom, kdo se vrátil.",
];

const HLEDEJ_SAFETY = [
  "Nelézt do zamčených ani soukromých prostor.",
  "Neničit zařízení chaty a nebrat věci cizím lidem bez dovolení.",
  "Nelézt na nebezpečná místa — ani kvůli bodům.",
];

export const QUESTIONS: Question[] = [
  // ===================== ZNAČKY (image) =====================
  {
    id: "znacky-100",
    categoryId: "znacky",
    points: 100,
    type: "image",
    title: "Barvy značky",
    prompt: "Které značce patří tyto barvy?",
    imageSrc: "/images/brands/lidl-detail.jpg",
    answer: "LIDL",
    answerDisplay: "LIDL",
    answerImageSrc: "/images/brands/lidl-full.jpg",
    answerImageAlt: "Logo Lidl",
    moderator: {
      evaluation: ["Uznat: Lidl.", "Nejlehčí značka — barvy jsou hodně nápadné."],
    },
  },
  {
    id: "znacky-200",
    categoryId: "znacky",
    points: 200,
    type: "image",
    title: "Detail loga",
    prompt: "Poznáte značku podle tohoto detailu?",
    imageSrc: "/images/brands/barbie-detail.jpg",
    answer: "Barbie",
    answerDisplay: "BARBIE",
    answerImageSrc: "/images/brands/barbie-full.jpg",
    answerImageAlt: "Logo Barbie",
    moderator: {
      evaluation: ["Uznat: Barbie."],
    },
  },
  {
    id: "znacky-300",
    categoryId: "znacky",
    points: 300,
    type: "image",
    title: "Detail loga",
    prompt: "Poznáte značku podle tohoto detailu?",
    imageSrc: "/images/brands/duolingo-detail.jpg",
    answer: "Duolingo",
    answerDisplay: "DUOLINGO",
    answerImageSrc: "/images/brands/duolingo-full.jpg",
    answerImageAlt: "Logo Duolingo",
    moderator: {
      evaluation: ["Uznat: Duolingo.", "„Ta zelená sova“ uznat jen po doplnění názvu."],
    },
  },
  {
    id: "znacky-400",
    categoryId: "znacky",
    points: 400,
    type: "image",
    title: "Slogan značky",
    prompt: "Které značce patří tento slogan?",
    imageSrc: "/images/brands/northface-detail.jpg",
    answer: "The North Face",
    answerDisplay: "THE NORTH FACE",
    answerImageSrc: "/images/brands/northface-full.jpg",
    answerImageAlt: "Logo The North Face",
    moderator: {
      evaluation: [
        "Uznat: The North Face, North Face.",
        "Samotné „TNF“ uznat, pokud tým dodá celý název.",
      ],
    },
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
      "Celý tým dostane 5 minut mimo místnost na nacvičení taneční scény z Hříšného tance. Potom ji zahrajete před ostatními.",
    instructions: [
      "Zapojit se musí celý tým — role si rozdělte.",
      "Nemusí všichni tancovat hlavní pár: tanečníci, obecenstvo, komparz.",
      "Během přípravy smíte používat telefon a pouštět si scénu.",
      "Máte 5 minut, pak se vrátíte a scénu zahrajete.",
      "Nebezpečné zvedačky ani akrobacie nejsou povinné.",
    ],
    // Časomíra měří 5 minut přípravy mimo místnost.
    timeLimit: 300,
    owner: "IVAN",
    moderator: {
      preparation: [
        "Před akcí vybrat referenční scénu a mít ji po ruce.",
        "Ověřit, že tým má kam odejít nacvičovat.",
        "Přesný YouTube odkaz zatím ještě není dodán.",
      ],
      links: [
        {
          label: "Hříšný tanec – referenční YouTube scéna",
          status: "pending",
          note: "TODO IVAN – dodat referenční YouTube video / scénu a timestamp.",
        },
      ],
      flow: [
        "Vysvětli challenge a pusť týmu referenční scénu.",
        "Celý tým odejde z hlavní místnosti.",
        "Spusť časomíru na 5 minut.",
        "Tým si scénu studuje, rozdělí role a nacvičuje.",
        "Po návratu tým scénu zahraje před ostatními.",
        "Potom klikni SPLNĚNO nebo NESPLNĚNO.",
      ],
      evaluation: [
        "Musí se zapojit celý tým — každý má nějakou roli.",
        "Musí scénu skutečně odehrát, ne jen popsat.",
        "Kvalita tance se nehodnotí.",
        "SPLNĚNO +200 · odmítnou nebo nedokončí −100.",
      ],
      safety: ["Nebezpečné zvedačky a akrobacie nevynucovat."],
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
      "Po převlečení se vraťte na módní přehlídku ve stylu Victoria's Secret.",
      "Vyměněný outfit vám zůstane až do konce celé hry.",
    ],
    timeLimit: 240,
    grantsEffect: { type: "outfit-swap" },
    moderator: {
      preparation: [
        "VZÍT VELKÉ BATERKY / SVÍTILNY — nasvěcují runway.",
        "Ověřit baterie / nabití baterek.",
        "Připravit runway hudbu a zvuk.",
        "Najít prostor na runway a možnost ztlumit nebo zhasnout světla.",
        "Zajistit soukromé místo na převlečení.",
        "Upozornit, že účast dvojice je dobrovolná.",
      ],
      links: [
        {
          label: "Runway hudba — reference 1",
          url: "https://www.youtube.com/watch?v=EyT6aDlbgqU",
          status: "ready",
          note: "Pustit až při návratu dvojice. Hráčům neukazovat obrazovku.",
        },
        {
          label: "Rihanna – Phresh Out the Runway (VS Fashion Show 2012)",
          url: "https://www.youtube.com/watch?v=Uaax-B8oNlY",
          status: "ready",
          note: "Alternativa k runway hudbě.",
        },
      ],
      flow: [
        "Tým vybere dobrovolnou dvojici — holku a kluka.",
        "Dvojice se převlékne mimo hlavní prostor, v soukromí.",
        "Mezitím připrav runway: ztlum světla, rozdej baterky publiku.",
        "Moderátoři nasvítí runway velkými baterkami.",
        "Po návratu spusť runway hudbu.",
        "Dvojice předvede výraznou módní přehlídku, ostatní jsou publikum.",
        "Potom klikni SPLNĚNO nebo NESPLNĚNO.",
      ],
      evaluation: [
        "Spodní prádlo se nemění.",
        "Velikostně nemožný kus není automaticky fail.",
        "Musí proběhnout skutečná výměna — symbolická výměna jednoho doplňku nestačí.",
        "Runway musí proběhnout.",
        "SPLNĚNO +300 · odmítnou nebo nedokončí −150.",
      ],
      reminders: [
        "Vyměněný outfit zůstává až do KONCE CELÉ HRY, ne jen do minihry.",
        "Aplikace ti drží připomínku v pruhu pod horní lištou.",
      ],
      safety: [
        "Převlékání vždy mimo hlavní místnost a dobrovolně.",
        "Nevynucovat kus oblečení, který objektivně nesedí.",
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
      "Rappeři si můžou vzít připravené rekvizity a nastylovat se.",
      "Zbytek obou týmů tvoří hype crew / publikum.",
      "Vtipné dissy jsou povolené, ale cílem je zábava, ne skutečné osobní útoky.",
      "O vítězi rozhodne porota.",
    ],
    // Časomíru řídí jednotlivé fáze duelu (30 s), ne globální timeLimit.
    specialChallenge: { type: "rap-battle" },
    moderator: {
      preparation: [
        "REKVIZITY: šátek, řetěz, doutník (rekvizita), bílé tílko, baseballová čepice.",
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
        "Nabídni rapperům rekvizity — nech je nastylovat.",
        "Dej jim chvíli na převlečení a přípravu výstupu.",
        "Otevřít beat.",
        "30 sekund příprava.",
        "Challenger 30 sekund — jeho tým hypuje a dělá atmosféru.",
        "Opponent 30 sekund — jeho tým hypuje.",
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
    title: "NĚCO ŽLUTÉHO",
    prompt: "Přineste něco žlutého.",
    instructions: [...HLEDEJ_RULES, "Stačí jeden jasně žlutý předmět za celý tým."],
    timeLimit: 45,
    moderator: {
      preparation: HLEDEJ_PREPARATION,
      flow: [
        "Přečti zadání a spusť 45 s.",
        "Tým se může rozdělit, ale musí být zpátky včas.",
        "Po návratu se podívej na přinesený předmět.",
      ],
      evaluation: [
        "Stačí JEDEN validní žlutý předmět za celý tým.",
        "U hraničních odstínů rozhoduješ ty — buď spíš velkorysý.",
        "SPLNĚNO +100 · nestihnou čas nebo předmět není žlutý −50.",
      ],
      safety: HLEDEJ_SAFETY,
    },
  },
  {
    id: "hledej-200",
    categoryId: "hledej",
    points: 200,
    type: "search",
    title: "OBDÉLNÍK PRO KAŽDÉHO",
    prompt: "Přineste každý věc, která má tvar obdélníku.",
    instructions: [
      ...HLEDEJ_RULES,
      "Každý člen týmu přinese vlastní předmět.",
      "Předměty nemusí být stejné.",
    ],
    timeLimit: 60,
    moderator: {
      preparation: HLEDEJ_PREPARATION,
      flow: [
        "Přečti zadání a spusť 60 s.",
        "Po návratu projdi tým člověk po člověku.",
      ],
      evaluation: [
        "KAŽDÝ hrající člen týmu musí mít vlastní předmět.",
        "Stačí převážně obdélníkový tvar — rozumně obhajitelný.",
        "SPLNĚNO +200 · někdo nemá předmět nebo nestihnou čas −100.",
      ],
      reminders: ["Zkontroluj KAŽDÉHO člena týmu."],
      safety: HLEDEJ_SAFETY,
    },
  },
  {
    id: "hledej-300",
    categoryId: "hledej",
    points: 300,
    type: "search",
    title: "SPADLO ZE STROMU",
    prompt: "Přineste každý jiný přírodní předmět, který spadl ze stromu.",
    instructions: [
      ...HLEDEJ_RULES,
      "Každý přinese JINÝ druh předmětu.",
      "Předmět už musí ležet na zemi.",
      "Nic netrhejte ani nelámejte.",
    ],
    timeLimit: 90,
    moderator: {
      preparation: [
        ...HLEDEJ_PREPARATION,
        "Zkontrolovat, že je venku bezpečné a osvětlené místo na hledání.",
      ],
      flow: [
        "Přečti zadání a spusť 90 s.",
        "Hledá se venku u chaty a v bezpečném okolí.",
        "Po návratu projdi tým člověk po člověku a porovnej předměty.",
      ],
      evaluation: [
        "Příklady (NEŘÍKAT předem, moc by napovídaly): šiška, kus kůry, zajímavý list, spadaná větev.",
        "KAŽDÝ člen musí přinést JINÝ druh předmětu — dva stejné listy neuznávej.",
        "Předmět musel už ležet na zemi.",
        "SPLNĚNO +300 · někdo nemá, předměty se opakují nebo nestihnou čas −150.",
      ],
      reminders: ["Zkontroluj KAŽDÉHO člena týmu a že se předměty neopakují."],
      safety: [
        ...HLEDEJ_SAFETY,
        "Netrhat listy, nelámat větve, nestrhávat kůru — nic živého se nepoškozuje.",
      ],
    },
  },
  {
    id: "hledej-400",
    categoryId: "hledej",
    points: 400,
    type: "search",
    title: "ROZTÁHNOUT NEBO ZMÁČKNOUT",
    prompt: "Přineste každý věc, která se dá roztáhnout nebo zmáčknout.",
    instructions: [
      ...HLEDEJ_RULES,
      "Každý člen týmu přinese vlastní předmět.",
      "Po návratu každý krátce ukáže, jak jeho předmět funguje.",
    ],
    timeLimit: 90,
    moderator: {
      preparation: HLEDEJ_PREPARATION,
      flow: [
        "Přečti zadání a spusť 90 s.",
        "Po návratu nech KAŽDÉHO člena krátce předvést jeho předmět.",
      ],
      evaluation: [
        "Předmět musí jít bezpečně roztáhnout NEBO zmáčknout / stlačit.",
        "Nemusí být elastický — stačí, že jde tvar nebo objem rozumně změnit.",
        "Musí to předvést, ne jen tvrdit.",
        "SPLNĚNO +400 · někdo nemá validní předmět nebo nestihnou čas −200.",
      ],
      reminders: ["Zkontroluj KAŽDÉHO člena týmu — každý musí předmět ukázat."],
      safety: [...HLEDEJ_SAFETY, "Nic se nepoškozuje ani nerozbíjí kvůli předvedení."],
    },
  }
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
