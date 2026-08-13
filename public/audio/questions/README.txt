Sem patří audio soubory pro kategorii ZNĚLKY.

Očekávané soubory (podle src/content/game.ts):
  znelka-100.mp3   (Netflix "ta-dum")
  znelka-200.mp3   (Windows XP startup)
  znelka-300.mp3   (PlayStation 2 startup)
  znelka-400.mp3   (THX Deep Note)

Dokud soubor chybí, host uvidí "Audio asset pending" a přehraje se
náhradní syntetický tón (aplikace nespadne).

Vlastní znělku přidáte tak, že sem vložíte soubor a v src/content/game.ts
upravíte audioSrc dané otázky, např.:
  audioSrc: "/audio/questions/moje-znelka.mp3"
