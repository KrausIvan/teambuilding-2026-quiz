# SMWORKS RISKuj

Teambuildingová game-show ve stylu Riskuj/Jeopardy. Moderátor řídí hru z notebooku
(`/host`), projektor/TV zrcadlí dění v druhém okně (`/display`). Vše běží lokálně
v prohlížeči — žádný server, žádná databáze, žádný internet (po instalaci).

- **4 týmy** (Jaro / Léto / Podzim / Zima), počet je technicky flexibilní
- **5 kategorií × 4 hodnoty** (100–400) = 20 otázek, **5 kol**
- po každém kole **minihra** (všechny týmy současně)
- globální event **🌋 ZEM JE LÁVA** kdykoli klávesou `L`
- undo, historie bodů, ruční úpravy skóre, export/import, obnova po refreshi

---

## Rychlý start

```bash
npm install
npm run dev        # vývoj — http://localhost:3000
```

Pro samotnou akci doporučuji produkční build (rychlejší, bez dev režimu):

```bash
npm run build
npm start          # http://localhost:3000
```

Další příkazy:

```bash
npm run lint       # ESLint
npm test           # testy herní logiky (vitest)
```

## Routy

| Routa      | K čemu je                                                      |
| ---------- | -------------------------------------------------------------- |
| `/`        | úvodní obrazovka (Moderovat hru / Režim projektoru / Pokračovat) |
| `/host`    | **moderátor** — vidí vše, ovládá vše                           |
| `/display` | **projektor** — read-only zrcadlo, žádné ovládání              |

## Setup s projektorem (checklist na akci)

1. Připoj notebook k projektoru/TV v režimu **rozšířené plochy** (Win+P → Rozšířit).
2. Spusť `npm start` a otevři `http://localhost:3000/host`.
3. V horní liště klikni na **DISPLAY** — otevře se projekční okno.
4. Přetáhni projekční okno na projektor a stiskni v něm `F` (fullscreen).
5. V host okně nastav týmy a spusť pre-game.
6. Vedle tlačítka DISPLAY svítí ● zeleně = projekce je připojená.

> Zvuk hraje **výhradně host okno** (obě okna běží na stejném počítači, takže jde
> do stejných reproduktorů — nastav výstup zvuku ve Windows na TV/repro).
> Display okno je záměrně němé, aby nic nehrálo dvakrát.

## Průběh hry

**Pre-game** „Najdi si svůj tým“ (roční období, neboduje se) → **5 kol**
(v každém si každý tým vybere 1 pole) → po každém kole **minihra** → **finále**
s postupným odhalováním pódia.

Bodování: správně `+hodnota`, špatně/nesplněno `−polovina hodnoty` (skóre může
být záporné). Minihry: 1.–4. místo = 200/150/100/50 bodů (změna v nastavení),
nebo ruční body.

## Klávesové zkratky (jen host)

| Klávesa      | Akce                          |
| ------------ | ----------------------------- |
| `Mezerník`   | start / pauza časomíry        |
| `R`          | ukázat odpověď na projektoru  |
| `C`          | správně / splněno             |
| `X`          | špatně / nesplněno            |
| `L`          | 🌋 Zem je láva                |
| `F`          | fullscreen                    |
| `Ctrl/Cmd+Z` | undo poslední akce            |
| `Esc`        | zavřít dialog                 |
| `?`          | nápověda zkratek              |

---

# Kde co měnit

Veškerý obsah je oddělený od komponent ve třech souborech:

| Soubor                     | Obsah                                          |
| -------------------------- | ---------------------------------------------- |
| `src/content/game.ts`      | kategorie + všech 20 otázek                    |
| `src/content/minigames.ts` | 5 miniher                                      |
| `src/content/config.ts`    | pravidla, výchozí týmy, texty pre-game, cesty  |

Položky s `mock: true` jsou placeholder obsah — v host UI mají štítek **MOCK**
(na projektoru se nezobrazuje). Po nahrazení obsahu flag prostě smažte.

## Úprava otázky

Otevřete `src/content/game.ts`, najděte otázku podle `id` (např. `wtf-300`)
a upravte texty. Komponenty se needitují — nic dalšího není potřeba.

```ts
{
  id: "wtf-300",
  categoryId: "wtf",
  points: 300,
  type: "text",
  prompt: "Která země má jako své národní zvíře jednorožce?",
  answer: "Skotsko",
  explanation: "Jednorožec je oficiálním národním zvířetem Skotska.",
  timeLimit: 30,        // volitelné — jinak default 20 s
},
```

## Obrázková otázka (ZNAČKY)

1. Vložte obrázek do `public/images/brands/` (např. `kofola.webp`).
2. V otázce nastavte `imageSrc`:

```ts
{
  id: "znacky-200",
  categoryId: "znacky",
  points: 200,
  type: "image",
  prompt: "Poznáte značku podle výřezu loga?",
  imageSrc: "/images/brands/kofola.webp",
  answer: "Kofola",
  answerImageSrc: "/images/brands/kofola-cele.webp",  // volitelné — ukáže se s odpovědí
},
```

Chybějící obrázek hru neshodí — host uvidí cestu k souboru, projektor elegantní fallback.

## Audio otázka (ZNĚLKY)

Finální znělky pouští **moderátor externě** — zvuk není v aplikaci. U každé
otázky je host-only YouTube odkaz, který se v host UI zobrazí jako velké
tlačítko **OTEVŘÍT ZVUK** (nová záložka):

```ts
{
  type: "audio",
  answer: "Windows XP",
  answerDisplay: "WINDOWS XP",
  explanation: "Tento startovací zvuk doprovázel systém Windows XP…",
  timeLimit: 15,
  moderator: {
    links: [{
      label: "Otevřít zvuk na YouTube",
      url: "https://www.youtube.com/watch?v=…",
      status: "ready",
      primary: true,   // ← z tohoto odkazu se udělá tlačítko OTEVŘÍT ZVUK
      note: "Pustit pouze zvuk. Hráči nesmí vidět video ani název.",
    }],
  },
},
```

Projektor u znělek ukáže jen zadání, veřejná pravidla a časomíru — žádný
přehrávač, žádnou URL, žádný název videa.

**Chcete zvuk přehrávat přímo z aplikace?** Vložte mp3 do
`public/audio/questions/` a doplňte otázce `audioSrc`. Tím se zapne vestavěný
přehrávač: host dostane PŘEHRÁT / STOP / PŘEHRÁT ZNOVU a projektor neutrální
vizualizaci. Když soubor chybí, host vidí **„Audio asset pending“** a přehraje
se náhradní syntetický tón. Počet povolených REPLAY (default 1) změníte
v nastavení hry nebo v `src/content/config.ts` → `audioMaxReplays`.

## Trapárny a Hledej

Typy `challenge` a `search` — mají `instructions` (kroky, zobrazují se i na
projektoru), `hostNotes` (jen pro moderátora), `timeLimit` a `owner`
(`"IVAN"` / `"LEA"`). Vyhodnocují se tlačítky **SPLNĚNO / NESPLNĚNO**
(stejné bodování jako správně/špatně).

## Minihry

`src/content/minigames.ts` — každá minihra má `round` (po kterém kole se hraje),
`title`, `description`, `instructions`, `timeLimit`, volitelně `images` a `owner`.

- **TIPNI SI — GOOGLE MAPY:** nahraďte `mock-*.svg` v
  `public/images/minigames/geoguessr/` vlastními Street View screenshoty a
  upravte pole `images`. Šipkami v host UI přepínáte záběry na projektoru.
- **ORIGAMI:** předloha (`reference-mock.svg`) se ukazuje na projektoru; návod
  s `hostOnly: true` vidí jen moderátor za tlačítkem NÁVOD. Soubory v
  `public/images/minigames/origami/`.
- **MINIHRA 5 (TBD):** stačí přepsat `title`, `description`, `instructions`,
  `timeLimit` — žádná změna komponent.

## Zem je láva

- Spuštění: tlačítko 🌋 v horní liště nebo klávesa `L` — funguje kdykoli.
- Sekvence: znělka → odpočet 5…1 → buzzer → **KDO PROHRÁL?** (výběr týmu,
  případně konkrétního hráče, pokud jsou zadaná jména).
- Penalizace „hráč na střídačce“ platí do konce **následujícího** kola; na
  boardu jde zkrátit/prodloužit/zrušit. Hru nijak neblokuje.
- Vlastní znělka: vložte `public/audio/events/lava.mp3` (jinak hraje syntetická
  siréna). Délka odpočtu: nastavení hry nebo `lavaCountdownSeconds` v configu.

## Pravidla a výchozí hodnoty (`src/content/config.ts`)

```ts
DEFAULT_SETTINGS = {
  defaultQuestionTimeSeconds: 20,   // výchozí časomíra otázky
  wrongPenaltyFactor: 0.5,          // špatně = −polovina hodnoty
  minigamePlacementPoints: { 1: 200, 2: 150, 3: 100, 4: 50 },
  audioMaxReplays: 1,
  lavaCountdownSeconds: 5,
  benchDurationRounds: 1,           // délka lava penalizace
  // …
}
DEFAULT_TEAMS   // názvy, barvy a ikony týmů
PREGAME_CONTENT // texty aktivity „Najdi si svůj tým“
```

Většinu z toho jde měnit i za běhu v **Nastavení** (ozubené kolo v liště) —
hodnoty v configu jsou výchozí pro novou hru.

## Barvy / vzhled

Design tokens jsou CSS proměnné v `src/app/globals.css` (`--background`,
`--surface`, `--accent`, `--danger`, `--success`, …). Barvy kategorií jsou u
kategorií v `game.ts`, barvy týmů v `config.ts`.

---

# Struktura assetů

```text
public/
  audio/
    questions/    znelka-100.mp3 … (znělky)
    events/       lava.mp3
    ui/           (rezerva pro vlastní UI zvuky)
  images/
    brands/       obrázky pro ZNAČKY
    minigames/
      geoguessr/  Street View screenshoty
      origami/    předloha + návod (hostOnly)
```

Chybějící asset nikdy neshodí hru — všude je fallback.

---

# Uložení hry a recovery

- Hra se **automaticky ukládá do localStorage** po každé akci.
- Refresh / pád prohlížeče: otevřete `/host` → objeví se
  **„ROZEHRANÁ HRA NALEZENA“** → **POKRAČOVAT VE HŘE**. Skóre, použité otázky,
  kolo i penalizace zůstávají.
- Display okno se po otevření samo synchronizuje na aktuální stav
  (BroadcastChannel + localStorage fallback).
- **Undo** (`Ctrl+Z`, drží ~50 kroků) vrací bodování, minihry, lava penalizace,
  ruční úpravy i použité otázky. Historie bodů: ikona hodin v liště.
- **Záloha:** Nastavení → EXPORT GAME STATE (JSON). Obnova: IMPORT GAME STATE.
  Import se validuje; poškozený soubor se odmítne.
- Poškozená data v localStorage se ignorují a nabídne se nová hra.

> Používejte **jedno** host okno. Display oken může být víc, host jen jeden
> (host je jediný, kdo stav zapisuje).

# Dev / debug

`/host?debug=1` zobrazí nenápadný debug panel: skok na kolo, auto-dohrání kola,
skok na finále, trigger lávy, smazání uložení. V produkci se bez `?debug=1`
nezobrazuje.

# Testy

`tests/game.test.ts` pokrývá kritickou logiku: bodování (±), použité otázky,
konec kola, minihry, konec hry, pořadí týmů, undo, lávu, timer a
persistence/import. Spuštění: `npm test`.

# Tech stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · lucide-react ·
vitest. Bez databáze, bez backendu, bez externích API. Fonty (Space Grotesk,
Archivo Black — OFL) jsou přibalené v repu, takže build i běh fungují offline.
