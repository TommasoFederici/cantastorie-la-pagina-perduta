# Guida di stile
Per chi disegna da codice. Completa [08-grafica-audio](08-grafica-audio.md). Rampe sempre in ordine **ombra, base, luce**. "Nuovo" = colore introdotto da questa guida.
## Misure
| Cosa | Pixel | Note |
|---|---|---|
| Schermo | 240 × 160 | Ingrandito per multipli interi |
| Casella (`TILE`) | 16 × 16 | |
| Personaggio sulla mappa | 16 × 24 | 12 fotogrammi di passo più 1 KO. Massimo 16 colori (`limitColors`) |
| Battaglia | 64 × 64 | Rivolto a destra, piedi a y≈60. I nemici sono specchiati in scena |
| Bandecus | 104 × 92 | In tana: `drawMapDragon`, 72 × 56 |
| Sprite importati | 64 × 64 | 24 colori |
| Arredi | 16 × 16-30 | Più alti della casella se serve. Albero 32 × 40, pozzo 34 × 38 |
## Palette di base
| Codice | Nome nel codice | Uso |
|---|---|---|
| `#140e20` | `INK` | Contorni, fessure nere |
| `#171128` | `night` (`world.ts`) | Ombre a terra |
| `#1b1430` | letterale | Notte, vuoti, occhi, fondo pagina |
| `#4a2c6d` | letterale (`uiArt`) | Viola del cielo, essenza d'ombra |
| `#6f6a80` | letterale | Pietra |
| `#2f4a34` | letterale | Vegetazione scura |
| `#7fb03a` | letterale | Miasma |
| `#f2a541` | `CANDLE` | Candela, finestre accese |
| `#c8402f` | letterale | Brace, pericolo |
| `#fbe9a0` | letterale | Cuore di fiamma, riflesso dell'oro |
| `#f1e8d6` | letterale | Testo, carta, cera, luccichii |

Il verde acceso è **solo** del miasma e della linfa: `#8fc040` (linfa, calderone), `#b4e050` e `#d8f090` (bagliore), `#d3ea8e` (luce del miasma), `#c8e070` (feritoie).
## Rampe già pronte
| Ombra, base, luce | Costante (file) | Uso |
|---|---|---|
| `#4b3340` `#80594a` `#a87c5e` | `WOOD` (`shared`, `world`) | Legno. `#c49670` filo di luce, `#33242e` fronte in ombra |
| `#5b6478` `#98a3b8` `#e2e8f2` | `STEEL` (`shared`) | Acciaio |
| `#262331` `#4a4350` `#857a80` | `IRON` (`uiArt`) | Ferro vecchio, cerchi, catene |
| `#4f495f` `#7d778f` `#a8a2ba` | `stone` (`world`) | Menhir, lapidi, sigilli |
| `#77708c` `#b4aec4` `#e6e0ee` | `marble` (`world`) | Marmo |
| `#8c8474` `#c4bba4` `#ece5d0` | `BONE` (`shared`) | Ossa, teschi |
| `#8a5a30` `#d0983f` `#fbe9a0` | `gold` (`world`, `hoard`) | Oro, monete. `#e0ae48` per borchie e serrature |
| `#22382d` `#3f6640` `#6f9a4c` | `LEAF` (`shared`) | Foglie, edera. Muschio a terra: `#35553f` `#4d7a48` `#6f9a4c` |
| `#a07a64` `#d3a88c` `#efcdb0` | `SKIN` (`shared`) | Pelle. Sulla mappa `PALE`: `#a9775f` `#d8a98c` `#f0cdb0` |
| `#8c7c6a` `#c4b5a0` `#ece2d0` | `FUR` (`shared`) | Pelliccia |
| `#3c1230` `#66183a` `#8e2c4c` | `BORDEAUX` (`curios`) | Mantello dei Marchi Rossi. Non è il rosso della tutina |
| `#6e4a34` `#a8743a` `#c89858` | `SCALES` (`curios`) | Scaglie di coboldo |
## Regole
| Tema | Regola |
|---|---|
| Colori nuovi | Solo come rampe di 3. Prima cerca qui sopra |
| Passo di rampa | L'ombra vira verso il viola, la luce verso il caldo o il pallido. Non basta scurire o schiarire |
| Sfumature | Nessuna, niente trasparenze. Passaggi a retino `(x + y) % 2` o con `mix()` in toni piatti |
| Contorni | `outline()` con `INK` su personaggi e arredi. Mai sul terreno. Magia, fiamme volanti e scintille si aggiungono **dopo**, senza contorno |
| Parti sovrapposte | Ognuna contornata a sé, poi posata (`part` in `heroArt`, `layer` in `cultistArt`) |
| Luce | Alto a sinistra: filo chiaro in alto e a sinistra, ombra a destra e sotto |
| Ombre a terra | `tint(p, '#171128', 0.4, ...)` a ellisse sotto l'oggetto; striscia di 3 px sotto muri e palizzate. Mai nero puro |
| Luce di fuoco | `tint` con `CANDLE`, 2-3 ellissi concentriche, forza 0.12-0.16, l'esterna a retino |
## Terreno senza ripetizioni
Il terreno è **una sola texture** (`drawGround`). Il disegno non riparte a ogni casella.

| Strumento | Come si usa |
|---|---|
| `noise(px, py, sale)` | Sempre con coordinate assolute o di casella. Mai `Math.random` |
| `blotch(px, py, lato, sale)` | Chiazze morbide. Lato 24 per l'erba, 5 per bordi mossi |
| `stones(px, py, lato, sale)` | Ciottoli, roccia, crepe: `edge` piccolo = fuga, `id` = tono, `dy` < 0 = in luce |
| `inset(zona, a, b)` | Distanza dal bordo della zona: bordi tondi, più `blotch` per frastagliarli |
| File sfalsate | Lastre e assi di lato diverso da 16 (lastre 12 × 8), sfalsate per riga |
| Dettagli rari | `noise(x, y, sale) > 0.9`: ciuffo, sasso, osso. Posizione a caso nella casella |

Controllo: guarda almeno 6 × 6 caselle uguali affiancate. Se vedi la griglia, è sbagliato.
## Tetti
Disegnati come terreno, sull'ingombro dell'edificio. File di coppi o fasci sfalsate, con giunto scuro e filo di luce. Falda in alto e a sinistra in luce, gronda in basso in ombra.

| Tetto | Dove | Ombra | Base | Luce | Giunto | Stato |
|---|---|---|---|---|---|---|
| Paglia | Frutteto, campo | `#7c6a48` | `#b8a070` | `#d8c494` | `#4b3340` | Esiste (corde della palizzata) |
| Tegole viola | Piazza, Filanda | `#3d2b58` | `#5e437c` | `#8a65a4` | `#231a38` | Esiste (chiome viola) |
| Ardesia | Mulino, cripta | `#353b50` | `#4a5268` | `#5b6478` | `#2a2438` | Nuovo (la luce è di `STEEL`) |
| Cono spezzato | Torre sulla collina (`tower.ts`) | `#3d2b58` | `#5e437c` | `#8a65a4` | verso `#171128` | Esiste |

| Dettaglio | Colori e uso |
|---|---|
| Comignolo | Rampa `stone`, bocca `#1b1430`. Uno o due per tetto |
| Muschio | `#35553f` `#4d7a48` `#6f9a4c`, verso la gronda |
| Buco | `#1b1430` con travi `#4b3340`, bordo irregolare |
| Colmo | Riga con la luce del tetto, sotto una riga di giunto |
## Collina del sentiero
Solo con `look.hill` (`tiles/hill.ts`). I colori vanno dal verde del villaggio, in basso, al viola della cima: 7 scalini, passaggi a retino. Sopra, banchi di miasma `#7fb03a` a retino.

| Cosa | In basso (ombra, base, luce) | In cima (ombra, base, luce) |
|---|---|---|
| Terra | `#273a3c` `#304a44` `#3b5a4a` | `#2b2142` `#3a2d55` `#4a3a68` |
| Erba alta | `#23443a` `#2c5540` `#3a6a3e` | `#2b2142` `#3d2b58` `#55407a` |
| Sentiero | `#695a60` `#7a6a69` `#8a7872` | `#6e5c74` `#7f6c84` `#8f7c92` |
| Ciottoli | `#5e5058` `#8d8088` `#a89a9c` | `#5e5070` `#928aa8` `#aca4be` |
| Ciglio della scarpata | `#4d7a48` `#6f9a4c` `#a8c070` | `#5e437c` `#8a65a4` `#c0b0d8` |
| Roccia della scarpata | `#2c2a3a` `#4a4452` `#655c66` | `#271f3c` `#423660` `#5c4e7c` |
| Strati di terra | `#3a2a36` `#5c4448` `#7a5a50` | `#33223f` `#513a5e` `#6c507a` |

## Fango del mulino
Disegno in `tiles/mud.ts`. Non si vede acqua: fango crepato, segno dell'acqua sui bordi, qualche asse (`WOOD`).

| Cosa | Colori |
|---|---|
| Fondo, fuori | `#4d4057` `#574860` `#6a5868`, crepe `#2b2238` |
| Pozze di linfa (solo nel canale) | `#3a4a38` `#4d6a38` `#8fb848` |
| Pozza asciutta, dentro | `#5e5058` `#695a60` `#7a6a69`, crepe `#2b2238`, crosta `#a8a2ba` |
| Segno dell'acqua | Fuori `#1b1430` e `#c4bba4` mescolati. Dentro `#3a3448` e `#8a7872` |

## Interni
**Caldo** se ci si abita (letto, camino acceso). **Freddo** se abbandonato. Almeno 5 arredi diversi per stanza.

| Superficie | Ombra | Base | Luce | Uso e dettagli |
|---|---|---|---|---|
| Legno caldo | `#523a40` | `#7d584a` | `#8a6250` | Assi alte 4 px; l'ombra è il giunto |
| Legno freddo | `#352a42` | `#4d4057` | `#6a5868` | Assi di casa abbandonata, con chiodi e buchi |
| Pietra fredda | `#2c273a` | `#453f55` | `#5b556c` | Lastre umide di cantina; secondo tono `#4c465c` |
| Pietra calda | `#4d434e` | `#695a60` | `#8a7872` | Mulino, caserma, attorno ai camini |
| Terra battuta | `#4d434e` | `#5e5058` | `#7a6a69` | Magazzino. Paglia sparsa `#80704e` `#a8905a` |
| Parete calda | `#5c4048` | `#8a6a5c` | `#9c7a66` | Intonaco, battiscopa in ombra, travi `WOOD` |
| Parete fredda | `#4a4458` | `#575168` | `#625c73` | Mattoni; filo di luce `#7a748b` |

Ai piedi delle pareti, 2 px d'ombra sul pavimento: `#4a323c` caldo, `#241f32` freddo.

| Arredi | Ombra | Base | Luce | Uso |
|---|---|---|---|---|
| Legno dei mobili | `#4b3340` | `#80594a` | `#a87c5e` | `WOOD`: tavoli, sedie, librerie, botti (cerchi `IRON`) |
| Legno scuro | `#33242e` | `#5f4648` | `#876458` | Scrittoio, torchio, ciò che deve staccare dal pavimento |
| Stoffa rossa | `#5a2438` | `#84303f` | `#a8464a` | Tappeto; orlo `#d0983f` |
| Coperta | `#8c2a3a` | `#b04450` | `#c8585a` | Letti, cuscini |
| Stoffa viola | `#2b2142` | `#4a3a68` | `#76629e` | Cuscini, tende |
| Stoffa verde | `#1b352c` | `#2f5744` | `#4d7c58` | Drappi, rotoli |
| Stoffa turchese | `#22585a` | `#3f8a80` | `#7cc8b0` | Panni tinti, macchie |
| Lino | `#c4b498` | `#d8cfc0` | `#f8f2e4` | Lenzuola, manichini |
| Fuoco | `#c8402f` | `#f2a541` | `#fbe9a0` | Camino, candela, braciere. Cera `#f1e8d6` |

Camino spento: bocca `#1b1430`, cenere `#4a4350` `#857a80`. Specchio: `STEEL`, cornice `gold`.

**Carte da leggere.** L'arredo che porta una [lettura](06-mappa.md#letture-nelle-case) le mostra: due fogli sul tavolo (`table-papers`), la lettera nella libreria del mulino (`bookcase-papers`). Al mercante basta il registro già disegnato. Restano anche dopo aver letto; interazione e collisioni non cambiano. La coppia arredo-variante sta in `WITH_PAPERS`, in `src/art/tiles/interior.ts`.
## Caverna
Si guarda al buio: pareti e passaggi si devono distinguere per **valore**, non per tinta.

| Cosa | Ombra | Base | Luce | Uso e dettagli |
|---|---|---|---|---|
| Roccia `M` | `#2a2438` | `#3a3448` | `#4a4458` | `stones`. Sul bordo verso il passaggio, 1 px `#6f6a80` e sotto ombra `#171128` |
| Terra `;` | `#4d434e` | `#5e5058` | `#695a60` | Più calda e chiara della roccia. Sassi `#7a6a69` |
| Letto del fiume `u` | `#4d4057` | `#574860` | `#6a5868` | Fango del canale: crepe `#2b2238`, ossa `BONE` |
| Acqua `^` | `#1d3440` | `#274648` | `#33584f` | Solo in caverna. Increspature `#5f8f86` |
| Diga `H` | `#4b3340` | `#80594a` | `#a87c5e` | Tronchi storti, corde `#b8a070`, cerchi `IRON`, base bagnata `#33242e` |
| Roccia tagliente `s` | `#4f495f` | `#7d778f` | `#a8a2ba` | Spigoli netti, un punto `#e2e8f2` |

Braciere `f`: ferro `IRON` e fuoco. Casse `b`: l'arredo `crates`. Uscita `x`: chiarore `#8a7fa8` che sfuma a retino.
## Goblin
Verde **oliva spento**, tendente al giallo-bruno. Mai i verdi del miasma, mai il verde fogliame.

| Parte | Ombra | Base | Luce | Stato e uso |
|---|---|---|---|---|
| Pelle | `#45422a` | `#6b6636` | `#948c50` | Nuovo. Orecchie, naso, mani |
| Stracci di sacco | `#7c6a48` | `#b8a070` | `#d8c494` | Esiste. Sgherri |
| Cuoio | `#2e1d18` | `#523629` | `#7c5742` | Esiste (`leather`, Ludo). Cinghie, giubbe |
| Ferro e pentola | `#262331` | `#4a4350` | `#857a80` | `IRON`. Corazzato; ruggine `#a8743a` |
| Mantello di Gozzo | `#2c213d` | `#4d3b67` | `#735a94` | `PLUM`. Fregi con la rampa `gold` |

Occhi `#f2a541` con pupilla `#1b1430`; denti `#ece5d0`. Gozzo svanito: solo contorno e occhi, a retino.
## Tutina rossa
| Ombra | Base | Luce |
|---|---|---|
| `#8c2a3a` | `#c8402f` | `#e0644a` (nuovo) |

- In battaglia gli eroi sono immagini importate dai disegni dell'utente, tutina compresa: i colori di battaglia qui sotto valgono per il disegno da codice, di riserva.
- Tinta unita su busto, braccia e gambe. Attillata: niente gonna, cappotto, foulard, collo di pelo.
- Corna, viso, capelli e teschio restano quelli di Esau. Pelle sulla mappa: `#4f42a8` `#7566dc` `#9d90f4`; in battaglia: `#43368f` `#6a5acd` `#9a8cf2`.
- Sulla mappa è un `Look` a sé: `robe: false`, `outfit` e `pants` con la rampa, `trim` `#c8402f`. Le gambe usano solo ombra e base.
- In `walkers.ts` i dettagli di Esau dipendono da `look === LOOKS.esau` (cappotto, foulard, KO): il nuovo `Look` non li eredita.
## Come si disegna
### `pixels.ts`
| Funzione | Cosa fa |
|---|---|
| `new Pix(w, h)` | Tela trasparente. Colori `#rrggbb` (`mix` vuole 6 cifre) |
| `dot`, `rect`, `ellipse`, `poly`, `line` | Forme piene, senza antialias. Si concatenano |
| `ball(rampa, cx, cy, rx, ry)` | Volume tondo già illuminato |
| `limb(rampa, punti, spessore)` | Arto o ramo con ombra e luce |
| `outline()` | Contorno esterno: lascia 1 px libero attorno e chiamala alla fine |
| `mirrored`, `get`, `each` | Specchio, lettura, giro sui pixel |
| `Pix.of({ colors, rows })` | Da righe di testo: cifre in base 36 come indici, `.` vuoto |
| `noise(x, y, sale)` | Caso ripetibile in [0, 1) |

Teste sulla mappa: righe di 14 lettere (`Head` in `walkers.ts`).

| Lettere | Significato |
|---|---|
| `s` `S` `e` | Pelle base, pelle in ombra, occhi |
| `i` `h` `H` | Capelli o cappuccio: luce, base, ombra |
| `p` `o` `O` | Veste: luce, base, ombra |
| `t` `x` `b` `m` | Bordo, dettaglio, sopracciglia, bocca (`#43202c`) |
| `X` `g` `w` | Corna (`#7a6c92`), anello (`#e0ae48`), bianco (`#ece6ee`) |
### Registrare una texture
`addTexture(scene, chiave, fotogrammi)`: tele della stessa misura, affiancate. Se la chiave esiste non fa nulla.

| Cosa | Chiave | Dove |
|---|---|---|
| Arredo | `vat`, `bed`... | `drawProps()` più una voce in `PROPS` (`dx` se largo, `frames` per le varianti) |
| Sulla mappa | `walk-<id>` | `LOOKS` e `createWalkers` |
| In battaglia | `fight-<id>` | `createFighters` |

Esporta sempre una funzione pura che restituisce `Pix`: serve a test e anteprime.
### Animazioni a 2 fotogrammi
- Restituisci `[disegno(0), disegno(1)]` con la stessa sagoma di base: cambiano 1-2 px.
- La scena alterna con `setFrame(Math.floor(time / ms) % 2)` in `MapProps.update`. Fuoco 220 ms, respiro di Bandecus 1100 ms.
- Il `frames` di `PROPS` **non** anima: sceglie una variante per casella. Un camino va aggiunto a una lista come `fires`.
### Anteprima
`node tools/preview-art.mjs <voce> <file.png> [scala]`, con il file fuori dal repo. Voci: `props`, `walkers`, `heroes`, `world`, `ground`, `curios` e le altre elencate in testa allo script.
Per un disegno nuovo senza voce, chi può modificare `tools/` aggiunge un ramo allo script. Il fondo è `#4d5a4c`: controlla anche sul pavimento vero e al buio.
## Prima di consegnare un disegno
- [ ] Misure giuste; piedi o base appoggiati in fondo alla tela.
- [ ] Solo colori di questa guida o già nel codice; nuovi solo come rampa, aggiunta qui.
- [ ] Luce in alto a sinistra, ombre `#171128`, `INK` solo su personaggi e arredi, contorno non tagliato.
- [ ] Sulla mappa al massimo 16 colori: controlla che `limitColors` non ne fonda di importanti.
- [ ] Terreno: nessuna griglia visibile su 6 × 6 caselle; niente `Math.random`.
- [ ] Nessun verde del miasma fuori da miasma e linfa.
- [ ] Originale, riconoscibile a scala 1, si stacca dallo sfondo anche al buio.
- [ ] Anteprima guardata; `npx tsc --noEmit` e `npm test` verdi.
