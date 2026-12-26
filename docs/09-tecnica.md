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
    gangs.ts   gregari dei tre capi
    campfire.ts veglie al falò: scene e vantaggi
    reading.ts cartelli e lapidi letti da Sigrid
    finale.ts  dialoghi con Bandecus e testi dei finali
    narrator.ts il Cantastorie durante il gioco: luoghi e momenti
    cutscenes.ts le brevi scene senza parole: tappe dell'inquadratura
    barracks.ts i tre novizi della caserma: giri e battute
    tavern.ts  la cornice nella locanda: inizio, fine e commenti sugli esiti
  scenes/    TitleScene, TavernScene (la cornice, prima e dopo), HeroSelectScene, MapScene, BattleScene, SkirmishScene (i tre capi, in gruppo), EndingScene
    MapProps.ts arredi della mappa: in scena solo quelli vicini
    map/       cosa succede sulla mappa, un file per argomento
      trail.ts   sentiero: voce narrante, pagina alla luce, oggetti
      dragon.ts  il confronto con Bandecus
      fall.ts    la sconfitta: nero, Cantastorie, risveglio
      narrator.ts quando parla il Cantastorie, una volta sola per pezzo
      reel.ts    muove l'inquadratura nelle cutscene; A o B le salta
      barracks.ts i novizi che si allenano
  engine/    caselle, mappe, trattative, vista: senza Phaser, non dipende dal gioco
  audio/     musica ed effetti: notazione, sintesi in un worker, lettore, regole su cosa si sente. Vedi 14-audio.md
  storage.ts legge e scrive il salvataggio in localStorage
  ui/        scheda dell'eroe, riquadri, barre di PF e Fatica, d20, controlli a schermo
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
    backdrops.ts torre da fuori, sfondo dell'interno e immagini dei finali
  fx/        animazioni delle mosse, un file per eroe più i nemici; entrance.ts è il sipario di ingresso in battaglia
    stage.ts     ciò che una mossa può fare in scena: disegni, movimenti, attese
    status.ts    disegni degli stati; auras.ts li tiene addosso ai combattenti
tools/       anteprima dei disegni e delle mosse
tests/       test di core e controlli sui dati
  simulator.ts battaglie automatiche e crescita del gruppo, usato dai test
  groupSimulator.ts lo stesso per gli scontri di gruppo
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

`node tools/export-sprites.mjs [cartella]` salva nemici ed eroi, un PNG ciascuno, ingranditi su fondo magenta (di base in `img/nemici/` e `img/eroi/`). Gli eroi ci sono anche con l'oggetto personale.

`python tools/import-sprites.py [cartelle]` fa il percorso inverso (di base da `img/nemici_nuovi/`): legge immagini quadrate su fondo magenta, chiamate come il personaggio, e riscrive `src/art/imported.ts`. Va lanciato con tutte le cartelle insieme, perché il file viene rifatto da capo. Serve Python con Pillow e numpy. Le varianti si chiamano `personaggio-variante` (`broumotto-riposo`, `gramigna-spoglia`). Se il disegno è più fitto di 64 quadretti per lato (96 o 128) lo riduce. Bandecus poi si ingrandisce a 104 × 92. Il gioco usa le immagini importate per tutti i nemici; Gozzo svanito si ricava da Gozzo. Gli scarti stanno in `img/nemici_nuovi/scartati/`, che non viene letta. Serve come riferimento per ridisegnarli con altri strumenti.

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

Su telefono si gioca in orizzontale o in verticale; in verticale i controlli stanno sotto lo schermo di gioco.

## Salvataggi

`localStorage`, uno spazio, con numero di versione (ora 4). Si salva dal menu del gruppo, ovunque tranne in battaglia, e in automatico da Nonna Ortica, a ogni sigillo e nella caverna, quando si recupera l'ultima pagina. I finali non salvano.

| Si salva | Dettagli |
|---|---|
| Gruppo | Livello ed esperienza, uguali per tutti |
| Eroi | PF, Fatica (nei salvataggi vecchi il Fiato rimasto, convertito alla lettura), veleno, oggetto ritrovato |
| Borsa | Monete, oggetti e pozioni rare |
| Vestiti e roba sequestrata (`outfit`, `stash`) | La tutina di Esau; borsa e oggetti personali in mano ai goblin. Facoltativi |
| Progressi | Prigionieri, guardie sconfitte, passaggi aperti, serrature bloccate e porte sfondate, casse e scaffali frugati, rune lette, chiavi rubate, veglie fatte, incontro con Nonna Ortica |
| Voci del finale e del sentiero (in `opened`) | `pagina-bianca`: vista alla luce. `pagina-rivelata`: Bandecus sa che è bianca. `pagina-consegnata`. `voce-sentiero`: la voce si è già sentita. `amuleto-gettato` |
| Capi (`bosses`) | Per ogni capo battuto, se è stato risparmiato o cacciato. Vale anche come sigillo |
| Fila di partenza (`line`) | Solo finché chi guida è a terra. Facoltativa |
| Veglia (`boon`) | Chi ha vegliato, finché non si combatte. Facoltativo: i salvataggi senza restano validi |
| Registro (`ledger`) | Se è stato trovato |
| Posizione | Mappa, casella, direzione, punto di risveglio, data |

Statistiche e mosse non si salvano: si ricavano dal livello, così seguono le regole aggiornate. I salvataggi delle versioni 1, 2 e 3 si leggono ancora. Lì ogni eroe aveva il suo livello: il gruppo prende quello più alto, con la stessa quota di esperienza verso il prossimo, e chi cresce riceve i PF nuovi. In quelli della 1 non ci sono capi battuti né registro. Uno rovinato o di altre versioni viene rifiutato e il titolo lo segnala.

Chi aveva salvato nel vecchio cortile della torre, con qualsiasi versione, riparte davanti alla Porta di Pietra. Lo stesso vale per chi era dentro la torre senza l'ultima pagina, che prima del sentiero era possibile. Il falò del sentiero si salva con il nome di quello del cortile: una veglia già fatta resta fatta.

Da fare: esportazione e importazione tramite codice testuale, per passare da PC a telefono (tappa 6).

## Test

- Regole di battaglia: efficacia, critici, stati, KO, sconfitta.
- Dati: ogni mossa, creatura e zona citata esiste.
- Simulatore: migliaia di battaglie automatiche per tarare i numeri.
- Prologo: completabile con ognuno dei quattro eroi.
- Mappa: ogni zona è raggiungibile e la torre solo con 3 sigilli.
