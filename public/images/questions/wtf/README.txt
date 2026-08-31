Reveal obrázky pro kategorii WTF ZNALOSTI.

Zobrazují se AŽ po kliknutí na UKÁZAT ODPOVĚĎ — nikdy dřív.

Soubory (podle src/content/game.ts) — všechny dodané:
  octopus.webp            — WTF 100, chobotnice
  scotland-unicorn.webp   — WTF 200, skotský heraldický jednorožec
  liver.webp              — WTF 300, lidská játra
  kangaroo.webp           — WTF 400, schéma reprodukční anatomie klokana

Kdyby některý soubor chyběl nebo se přejmenoval:
  - projektor ukáže reveal bez obrázku (text zůstane vycentrovaný,
    žádná ikona rozbitého obrázku),
  - moderátor vidí v poznámkách placeholder s cestou k souboru.

Výměna obrázku = přepsat soubor stejným názvem, nebo upravit
answerImageSrc u dané otázky v src/content/game.ts. Pokud by asset
zatím nebyl k dispozici, nastavte moderator.links[0].status na
"pending" — host pak uvidí štítek CHYBÍ DODAT.

Doporučení: šířka cca 1200 px, formát .webp, u anatomického
schématu světlé pozadí (na projektoru se vykresluje s object-fit: contain,
takže se nic neořízne).
