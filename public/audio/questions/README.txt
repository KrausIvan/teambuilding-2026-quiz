Volitelné audio soubory pro otázky.

POZOR: finální ZNĚLKY tuto složku NEPOUŽÍVAJÍ.
Zvuk pouští moderátor externě z host-only YouTube odkazu, který je
u každé znělky v src/content/game.ts pod moderator.links (primary: true).
Díky tomu se na projektor nedostane přehrávač, název videa ani thumbnail.

Chcete-li místo toho přehrávat zvuk přímo z aplikace:
  1. vložte sem soubor, např. znelka-100.mp3,
  2. v src/content/game.ts doplňte dané otázce audioSrc:
       audioSrc: "/audio/questions/znelka-100.mp3"

Jakmile otázka typu "audio" má audioSrc, aplikace zapne vlastní
přehrávač: host dostane tlačítka PŘEHRÁT / STOP / PŘEHRÁT ZNOVU
(počet replayů řídí nastavení audioMaxReplays) a projektor ukáže
neutrální vizualizaci přehrávání bez názvu souboru a bez odpovědi.

Když soubor v audioSrc chybí, aplikace nespadne — host uvidí
"Audio asset pending" a přehraje se náhradní syntetický tón.
