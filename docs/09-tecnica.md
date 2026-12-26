# Tecnica

## Stack

| | |
|---|---|
| Linguaggio | TypeScript, modalità strict |
| Motore | Phaser 4.3 |
| Build | Vite |
| Test | Vitest |
| Mappa | Testo, una lettera per casella. Prologo in `src/data/camp.ts`, villaggio in `src/data/village.ts`, uniti in `src/data/world.ts` |
| Pubblicazione | Sito statico, senza server |

## Struttura

```
src/
  core/      regole pure, senza Phaser: battaglia, dadi, livelli
    save.ts    salvataggio: da partita a testo e ritorno, con controllo dei dati
    finale.ts  condizioni e prove di d20 per trattare e ingannare
    checks.ts  prove sulla mappa: porte chiuse, casse, scaffali, rune, guardie alle spalle
    pastimes.ts dadi col pozzo
    skirmish.ts scontri di gruppo: turni, bersagli, gregari
    saveCode.ts il codice di testo per portare la partita altrove
    brews.ts   pozioni rare
  data/      eroi, mosse, creature, dialoghi
    camp.ts    prologo, in coordinate proprie
    village.ts villaggio: mappa, guardie, oggetti, casse, scaffali, rune, case chiuse, cartelli, scorciatoie
    trail.ts   sentiero della torre: mappa, cartelli, oggetti, posto della torre
    trailLines.ts voce narrante, pagina alla luce, oggetti e amuleto
    cave.ts    caverna sotto il canale: mappa, guardie, frasi
    caveLines.ts dialoghi della caverna
    maps.ts    tutte le mappe, i passaggi e gli edifici visti da fuori
    interiors/ gli interni, torre compresa
    parley/    domande e offerte per trattare e ingannare
    world.ts   unisce villaggio e prologo in una sola mappa
    zones.ts   zone con livelli e incontri
    bosses.ts  capi e Bandecus: numeri, stanze, sigilli, dialoghi, registro
    creatures.ts creature, carattere dei bersagli, battute della paura
    cultists.ts, goblins.ts numeri di cultisti e goblin
    gangs.ts   scontri di gruppo: gregari dei tre capi, bande dei goblin, Bandecus
    books.ts   le nove letture nelle case
    bridge.ts  il ponte del prologo
    campfire.ts veglie al falò: scene e vantaggi
    reading.ts cartelli e lapidi letti da Sigrid
    finale.ts  dialoghi con Bandecus e testi dei finali
    narrator.ts il Cantastorie durante il gioco: luoghi e momenti
    cutscenes.ts le brevi scene senza parole: tappe dell'inquadratura
    barracks.ts i tre novizi della caserma: giri e battute
    tavern.ts  la cornice nella locanda: inizio, fine e commenti sugli esiti
  scenes/    TitleScene, TavernScene (la cornice, prima e dopo), HeroSelectScene, MapScene, BattleScene, SkirmishScene (gli scontri di gruppo), EndingScene
    MapProps.ts arredi della mappa: in scena solo quelli vicini. Sull'arredo di una lettura disegna le carte (`WITH_PAPERS`, in art/tiles/interior.ts)
    map/       cosa succede sulla mappa, un file per argomento
      trail.ts   sentiero: voce narrante, pagina alla luce, oggetti
      dragon.ts  il confronto con Bandecus
      fall.ts    la sconfitta: nero, Cantastorie, risveglio
      narrator.ts quando parla il Cantastorie, una volta sola per pezzo
      reel.ts    muove l'inquadratura nelle cutscene; A o B le salta
      barracks.ts i novizi che si allenano
      books.ts     le letture nelle case
      bossScenes.ts gregari che entrano, rovi che escono, incavo che si accende
      bridge.ts    il ponte del prologo
  engine/    caselle, mappe, trattative, vista: senza Phaser, non dipende dal gioco
  audio/     musica ed effetti: notazione, sintesi in un worker, lettore, regole su cosa si sente. Vedi 14-audio.md
  storage.ts legge e scrive il salvataggio in localStorage
  ui/        scheda dell'eroe, riquadri, barre di PF e Fatica, d20, controlli a schermo
    saveCode.ts  menu e riquadro per esportare e importare il codice
    glyphs.ts    lettere dei due caratteri, disegnate a pixel
    font.ts      le trasforma in un carattere vero all'avvio
    skin.ts      porta i disegni dell'interfaccia nel CSS
  input/     tastiera e tocco tradotti nelle stesse azioni
  art/       sprite, terreno e oggetti disegnati da codice
    bossArt.ts   capi e Bandecus
    curios.ts    i cinque oggetti del sentiero
    tiles/       terreno, tetti e torre; hill.ts la collina, mud.ts il fango
    uiArt.ts     pergamene, assi, ceralacca, dado, barre, emblemi
    cornice/     le tre immagini della locanda, 192 × 128, create da tools/import-scenes.py
    finali/      le tre immagini dei finali, 240 × 160, dallo stesso strumento
    backdrops.ts torre da fuori, sfondo dell'interno
  fx/        animazioni delle mosse, un file per eroe più i nemici; entrance.ts è il sipario di ingresso in battaglia
    stage.ts     ciò che una mossa può fare in scena: disegni, movimenti, attese
    status.ts    disegni degli stati; auras.ts li tiene addosso ai combattenti
tools/       anteprima dei disegni e delle mosse
tests/       test di core e controlli sui dati
  simulator.ts battaglie automatiche e crescita del gruppo, usato dai test
  groupSimulator.ts lo stesso per gli scontri di gruppo
  measures.ts  i casi di difficoltà, usati dai test e da tools/measure.mjs
```

**Regola principale:** `core/` non importa Phaser. Le battaglie si possono così testare e simulare senza grafica.

## Simboli della mappa

Quelli del prologo sono in cima a `camp.ts`. Il villaggio aggiunge:

| Simbolo | Casella | Simbolo | Casella |
|---|---|---|---|
| `w` | Pozzo | `*` | Rovi |
| `G` | Porta di Pietra | `^` | Acqua (solo in caverna) |
| `v` | Tino | `-` | Ponte in orizzontale |
| `c` | Panni stesi | `W` | Ruota del mulino |
| `g` | Lapide | `o` | Albero da frutto |
| `V` | Muro della torre | `:` | Lastre |
| `P` | Aiuola | `m` | Offerte ammucchiate |
| `B` | Bandecus | `N` | Fango del mulino |
| `R` | Scarpata della collina | | |

Edifici visti da fuori, caverna e interni (in grassetto le caselle in cui si cammina):

| Simbolo | Casella | Simbolo | Casella | Simbolo | Casella |
|---|---|---|---|---|---|
| `A` | Tetto | `a` | Tavolo (in fila si unisce) | `y` | Filatoio |
| `O` | **Porta** | `i` | Sedia | `q` | Macina, larga 2 |
| `M` | Roccia | `C` | Camino acceso | `S` | Sarcofago, largo 2 |
| `;` | **Terra di caverna** | `K` | Camino spento | `F` | Candela |
| `u` | **Letto del fiume** | `n` | Botte | `X` | Specchio |
| `H` | Diga | `L` | Libreria | `+` | **Tappeto** |
| `s` | Roccia tagliente | `E` | Letto doppio, largo 2 | `U` | **Stuoia d'uscita** |
| `z` | Brandina da goblin | | | | |
| `x` | **Uscita** | `l` | Bancone (in fila si unisce) | `j` | Manichino |

Gli arredi larghi 2 si scrivono con due simboli affiancati (`EE`). Pareti e pavimento di un interno sono `#` e `_`: il materiale lo dice `MapDef.look` (`ground`: `wood`, `stone`, `earth` o `cave`; `cold` per le stanze abbandonate). Lo stile di ogni tetto è in `look.roofs`; `spire` è la torre sulla collina, e dove il suo disegno è vuoto si vede il terreno. `look.hill` accende i colori della collina: terra e sentiero passano dal verde al viola salendo. I disegni sono in `src/art/tiles/`.

Le coordinate del villaggio sono già quelle del mondo. Quelle del prologo vengono spostate da `world.ts`.

## Anteprima dei disegni

`node tools/preview-art.mjs <voce> <file.png> [scala]`. I file vanno salvati fuori dal repo.

`node tools/export-sprites.mjs [cartella]` salva nemici ed eroi come disegnati da codice, un PNG ciascuno, ingranditi su fondo magenta (di base in `img/nemici/` e `img/eroi/`). Gli eroi ci sono anche con l'oggetto personale.

`python tools/derive-heroes.py [sorgenti] [uscita]` prepara gli eroi: legge i quattro disegni dell'utente in `img/eroi_nuovi/` (non in git) e salva in `img/eroi_ricavati/` le quattro figure e le sei varianti che mancavano, dove cambia l'oggetto o il vestito.

`node tools/measure.mjs [sezione ...]` misura la difficoltà con migliaia di scontri simulati, vedi [05-combattimento](05-combattimento.md#taratura-di-conti-in-sospeso).

`python tools/import-sprites.py [cartelle]` fa il percorso inverso (di base da `img/nemici_nuovi/`): legge immagini quadrate su fondo magenta, chiamate come il personaggio, e riscrive `src/art/imported.ts`. Va lanciato con tutte le cartelle insieme, perché il file viene rifatto da capo: oggi `python tools/import-sprites.py img/nemici_nuovi img/eroi_ricavati`. Serve Python con Pillow e numpy. Le varianti si chiamano `personaggio-variante` (`broumotto-riposo`, `gramigna-spoglia`). Se il disegno è più fitto di 64 quadretti per lato (96 o 128) lo riduce. Bandecus poi si ingrandisce a 104 × 92. Il gioco usa le immagini importate per tutti i nemici e per gli eroi in battaglia; Gozzo svanito si ricava da Gozzo. Se manca una delle due immagini di un eroe, con e senza oggetto, tornano entrambe al disegno da codice. Gli scarti stanno in `img/nemici_nuovi/scartati/`, che non viene letta. Serve come riferimento per ridisegnarli con altri strumenti.

| Voce | Cosa esporta |
|---|---|
| `heroes`, `cultists`, `creatures` | Sprite di battaglia |
| `bosses` | Capi e Bandecus in battaglia, con le varianti |
| `dragon` | Bandecus sulla mappa |
| `walkers` | Personaggi sulla mappa |
| `props`, `relics`, `seals` | Arredi, oggetti personali, sigilli |
| `ground`, `world` | Terreno del prologo, mappa intera con gli arredi |
| `stanze:<modulo>` | Tutte le mappe esportate da un modulo, con gli arredi (`stanze:src/data/interiors/west.ts`) |
| `backdrop`, `torre` | Sfondi di battaglia |
| `curios` | Oggetti del sentiero, su erba e su terra di collina |
| `endings` | Immagini dei finali |
| `fx:ludo`, `fx:sigrid`, `fx:axel`, `fx:esau`, `fx:foes`, `fx:status` | Disegni delle mosse e degli stati |

`node tools/preview-fx.mjs "<mossa>" <file.png> <chi> <bersaglio> <esito> [ms]` esporta una mossa come sequenza di fotogrammi, senza aprire il gioco. Esito: `hit`, `crit`, `half`, `miss`, `fumble`, `support`.

## Dadi

Tutti i tiri passano da un generatore con seme, quindi una battaglia si può riprodurre nei test.

## Gruppo in fila

Il movimento è a caselle. Si conserva la lista delle ultime posizioni dell'eroe in testa e ogni compagno occupa quella precedente. Nessuna ricerca di percorso, nessuna collisione tra compagni.

## Comandi

| Azione | PC | Telefono |
|---|---|---|
| Muoversi | Frecce o WASD | Croce direzionale |
| Conferma, interagisci | Z o Invio | A |
| Annulla, corri | X o Shift | B |
| Menu; dentro un menu, torna indietro | Esc | Pulsante menu |
| Silenzio | M | Menu, Audio |

Una partita nuova spiega come si corre subito dopo il prologo, con il tasto giusto per PC o telefono.

Su telefono si gioca in orizzontale o in verticale; in verticale i controlli stanno sotto lo schermo di gioco.

## Salvataggi

`localStorage`, uno spazio, con numero di versione (ora 4). Si salva dal menu del gruppo, ovunque tranne in battaglia, e in automatico da Nonna Ortica, a ogni sigillo e nella caverna, quando si recupera l'ultima pagina. Si salva anche quando si arriva a un finale, vedi sotto.

| Si salva | Dettagli |
|---|---|
| Gruppo | Livello ed esperienza, uguali per tutti |
| Eroi | PF, Fatica (nei salvataggi vecchi il Fiato rimasto, convertito alla lettura), veleno, oggetto ritrovato |
| Borsa | Monete, oggetti e pozioni rare |
| Vestiti e roba sequestrata (`outfit`, `stash`) | La tutina di Esau; borsa e oggetti personali in mano ai goblin. Facoltativi |
| Progressi | Prigionieri, guardie sconfitte, passaggi aperti, serrature bloccate e porte sfondate, casse e scaffali frugati, rune lette, chiavi rubate, veglie fatte, incontro con Nonna Ortica |
| Voci del finale e del sentiero (in `opened`) | `pagina-bianca`: vista alla luce. `pagina-rivelata`: Bandecus sa che è bianca. `pagina-consegnata`. `voce-sentiero`: la voce si è già sentita. `amuleto-gettato` |
| Letture e ponte (in `opened`) | `lettura-<id>` per ogni carta capita, `letture-capite` dopo lo scambio. `ponte-prologo-1`, `-2`, `-3` per le battute già dette |
| Partita finita (`finished`) | Vero dopo un finale. Facoltativo: se manca, la partita non è finita |
| Capi (`bosses`) | Per ogni capo battuto, se è stato risparmiato o cacciato. Vale anche come sigillo |
| Fila di partenza (`line`) | Solo finché chi guida è a terra. Facoltativa |
| Veglia (`boon`) | Chi ha vegliato, finché non si combatte. Facoltativo: i salvataggi senza restano validi |
| Registro (`ledger`) | Se è stato trovato |
| Posizione | Mappa, casella, direzione, punto di risveglio, data |

Statistiche e mosse non si salvano: si ricavano dal livello, così seguono le regole aggiornate. I salvataggi delle versioni 1, 2 e 3 si leggono ancora. Lì ogni eroe aveva il suo livello: il gruppo prende quello più alto, con la stessa quota di esperienza verso il prossimo, e chi cresce riceve i PF nuovi. In quelli della 1 non ci sono capi battuti né registro. Uno rovinato o di altre versioni viene rifiutato e il titolo lo segnala.

Chi aveva salvato nel vecchio cortile della torre, con qualsiasi versione, riparte davanti alla Porta di Pietra. Lo stesso vale per chi era dentro la torre senza l'ultima pagina, che prima del sentiero era possibile. Il falò del sentiero si salva con il nome di quello del cortile: una veglia già fatta resta fatta.

**Dopo un finale** si salva la partita com'era all'arrivo da Bandecus, con `finished`, senza i tentativi di trattare e ingannare e senza ciò che il drago sapeva della pagina. Il titolo mostra «Prova altri finali».

**Codice.** Dal titolo, voce Codice, la partita si esporta e si importa come una riga di testo, `Cantastorie.<controllo>.<partita>`: il controllo è un CRC-32, la partita è il salvataggio in base64. Serve per passare da PC a telefono. Un codice rovinato non cambia niente; prima di sostituire una partita si chiede conferma.

In una partita salvata prima di «Conti in sospeso», dopo una sconfitta ci si sveglia comunque davanti a Nonna Ortica. Chi era nella caverna dove ora c'è la roccia riparte dal punto del risveglio.

## Test

- Regole di battaglia: efficacia, critici, stati, KO, sconfitta.
- Dati: ogni mossa, creatura e zona citata esiste.
- Simulatore: migliaia di battaglie automatiche per tarare i numeri.
- Prologo: completabile con ognuno dei quattro eroi.
- Mappa: ogni zona è raggiungibile e la torre solo con 3 sigilli.
