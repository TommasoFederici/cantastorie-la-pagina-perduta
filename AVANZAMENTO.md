# Avanzamento

Stato della [ROADMAP](ROADMAP.md) «Conti in sospeso». Lo aggiorna solo il master. Lo stato dei singoli task è in [tasks.json](tasks.json).

**Chi riprende il lavoro** legge, nell'ordine: questo file, `node tools/tasks.mjs pronti`, `git log`, ROADMAP sezione 4.

## Adesso

**In corso** dal 26 dicembre 2026, sul ramo `roadmap/conti-in-sospeso`. Ondate 0, 1, 2 e 3 finite; 4 in corso.

## Ondate

| Ondata | Task | Stato |
|---|---|---|
| 0 | Ramo, controlli, misure di partenza | fatto |
| 1 | T01-T08 | fatto |
| 2 | T10-T13 | fatto |
| 3 | T20-T22 | fatto |
| 4 | T30, T31 | in corso |
| 5 | T40 | da fare |
| 6 | T41 | da fare |

## Agenti attivi

T31, nel suo worktree. Gli altri sono uniti.

## Misure di partenza

Percentuali di vittoria prima di ogni modifica, 2000 scontri per caso, con `node tools/measure.mjs` (circa 20 secondi). «A caso»: mossa più forte su un nemico a caso, senza infusi. «Attento»: tre infusi e le combinazioni che il gioco insegna. «Stanco»: metà PF e metà Fatica. Gli stessi casi li ripete T31.

**capi**

| Caso | riposato a caso | giri a caso | riposato attento | giri attento | stanco a caso | stanco attento |
|---|---|---|---|---|---|---|
| cocciniglia liv. 6 | 98.8 | 5.6 | 100 | 5.9 | 52.6 | 87.6 |
| cocciniglia liv. 8 | 95.9 | 6.3 | 99.7 | 5.7 | 33.3 | 60.3 |
| cocciniglia liv. 10 | 93.8 | 7.1 | 96 | 7.3 | 26 | 43.9 |
| broumotto liv. 6 | 100 | 5.6 | 99.9 | 6.1 | 79.8 | 92.8 |
| broumotto liv. 8 | 99.7 | 6.4 | 99.8 | 6.7 | 61.4 | 70.7 |
| broumotto liv. 10 | 99.8 | 7 | 99.6 | 7.6 | 56.1 | 69.2 |
| gramigna liv. 6 | 99.2 | 5.5 | 99.8 | 5.6 | 63.4 | 87.3 |
| gramigna liv. 8 | 98.3 | 6.6 | 99.9 | 5.3 | 41.3 | 70.8 |
| gramigna liv. 10 | 95.6 | 7.5 | 99 | 6.4 | 28.5 | 46.6 |

**bandecus**

| Caso | riposato a caso | giri a caso | riposato attento | giri attento | stanco a caso | stanco attento |
|---|---|---|---|---|---|---|
| Bandecus, gruppo a 10 | 26.7 | 8.4 | 45 | 8.9 | 0 | 0.3 |
| Bandecus, gruppo a 11 | 55.8 | 7.9 | 76.2 | 8.2 | 0.1 | 1.4 |
| Bandecus, gruppo a 12 | 86 | 7.3 | 93 | 7.5 | 0.7 | 5.2 |

**goblin**

| Caso | riposato a caso | giri a caso | riposato attento | giri attento | stanco a caso | stanco attento |
|---|---|---|---|---|---|---|
| goblin-1, gruppo a 10 | 71.6 | 5.7 | 90 | 6 | 7.2 | 18.5 |
| goblin-1, gruppo a 11 | 86.5 | 5.1 | 96.8 | 5.1 | 13.1 | 30.8 |
| goblin-2, gruppo a 10 | 76.3 | 5.3 | 88.5 | 6 | 8.6 | 12.9 |
| goblin-2, gruppo a 11 | 88.5 | 4.9 | 96.9 | 5.2 | 17.1 | 25.3 |
| goblin-3, gruppo a 10 | 76.3 | 5.3 | 88.5 | 6 | 8.6 | 12.9 |
| goblin-3, gruppo a 11 | 88.5 | 4.9 | 96.9 | 5.2 | 17.1 | 25.3 |
| gozzo, gruppo a 10 | 51.5 | 8.1 | 78.9 | 9.5 | 2.6 | 6.4 |
| gozzo, gruppo a 11 | 69 | 7.8 | 91.8 | 8.5 | 4.3 | 10.9 |

**guardiani**

| Caso | 4 riposati | 4 stanchi | 4 stanchi attenti | 2 riposati | 1 riposato | 1 stanco |
|---|---|---|---|---|---|---|
| ragno +4, gruppo a 5 | 99.9 | 91.5 | 97.4 | 82.8 | 36.3 | 14.3 |
| ragno +4, gruppo a 7 | 100 | 96.7 | 99.3 | 91.2 | 47.5 | 19.1 |
| ragno +4, gruppo a 9 | 100 | 99.5 | 99.7 | 98.6 | 65.4 | 24.2 |
| becchino +4, gruppo a 5 | 100 | 98 | 99.4 | 93.3 | 53 | 18.9 |
| becchino +4, gruppo a 7 | 100 | 99.7 | 99.9 | 97.8 | 64.7 | 25.4 |
| becchino +4, gruppo a 9 | 100 | 100 | 99.9 | 99.7 | 78.1 | 36.3 |
| zelota +4, gruppo a 5 | 100 | 96 | 99.8 | 89 | 35.5 | 7.5 |
| zelota +4, gruppo a 7 | 100 | 99.2 | 100 | 97.2 | 54.2 | 9.5 |
| zelota +4, gruppo a 9 | 100 | 99.8 | 100 | 99.8 | 68.8 | 19.5 |
| avvelenatrice +4, gruppo a 5 | 100 | 95.2 | 98.4 | 92.7 | 52.3 | 16.9 |
| avvelenatrice +4, gruppo a 7 | 100 | 98.7 | 99.5 | 97.2 | 59.7 | 19.8 |
| avvelenatrice +4, gruppo a 9 | 100 | 99.6 | 99.9 | 99.4 | 73.8 | 23.1 |

**duelli**

| Caso | 4 riposati | 4 stanchi | 4 stanchi attenti | 2 riposati | 1 riposato | 1 stanco |
|---|---|---|---|---|---|---|
| spinello liv. 3 | 100 | 100 | 100 | 100 | 97.2 | 75 |
| spinello liv. 6 | 100 | 100 | 100 | 100 | 95.4 | 63.9 |
| spinello liv. 10 | 100 | 100 | 100 | 100 | 86.8 | 49.3 |
| radicante liv. 3 | 100 | 100 | 100 | 100 | 99.3 | 90.9 |
| radicante liv. 6 | 100 | 100 | 100 | 100 | 98.7 | 82.3 |
| radicante liv. 10 | 100 | 100 | 100 | 100 | 93.9 | 65.8 |
| sporone liv. 3 | 100 | 100 | 100 | 100 | 93.5 | 68.7 |
| sporone liv. 6 | 100 | 100 | 100 | 100 | 93.1 | 67.8 |
| sporone liv. 10 | 100 | 100 | 100 | 100 | 94 | 65.2 |
| minatore liv. 3 | 100 | 100 | 100 | 99.9 | 92.5 | 63.2 |
| minatore liv. 6 | 100 | 100 | 100 | 100 | 94.5 | 68.8 |
| minatore liv. 10 | 100 | 100 | 100 | 99.9 | 92.7 | 63.8 |
| panettiere liv. 3 | 100 | 100 | 100 | 100 | 97.4 | 78.9 |
| panettiere liv. 6 | 100 | 100 | 100 | 100 | 95.7 | 68.7 |
| panettiere liv. 10 | 100 | 100 | 100 | 100 | 88.4 | 53.7 |
| becchino liv. 3 | 100 | 100 | 100 | 100 | 94.4 | 67.2 |
| becchino liv. 6 | 100 | 100 | 100 | 100 | 95.4 | 70.3 |
| becchino liv. 10 | 100 | 100 | 100 | 100 | 94.2 | 67.3 |
| ragno liv. 3 | 100 | 100 | 100 | 99.8 | 85.8 | 53 |
| ragno liv. 6 | 100 | 100 | 100 | 99.9 | 85.9 | 56 |
| ragno liv. 10 | 100 | 100 | 100 | 100 | 89.1 | 55 |
| novizio liv. 3 | 100 | 100 | 100 | 100 | 99.8 | 92 |
| novizio liv. 6 | 100 | 100 | 100 | 100 | 99.6 | 91.9 |
| novizio liv. 10 | 100 | 100 | 100 | 100 | 99.5 | 86.1 |
| balestriere liv. 3 | 100 | 99.9 | 99.9 | 99.8 | 91.4 | 58.2 |
| balestriere liv. 6 | 100 | 100 | 100 | 100 | 95.3 | 66.3 |
| balestriere liv. 10 | 100 | 100 | 100 | 100 | 95.7 | 62 |
| avvelenatrice liv. 3 | 100 | 100 | 100 | 99.9 | 92.1 | 65.1 |
| avvelenatrice liv. 6 | 100 | 100 | 100 | 100 | 93.1 | 57.2 |
| avvelenatrice liv. 10 | 100 | 100 | 100 | 100 | 95 | 59 |
| zelota liv. 3 | 100 | 100 | 100 | 100 | 99.2 | 83 |
| zelota liv. 6 | 100 | 100 | 100 | 100 | 98 | 74.7 |
| zelota liv. 10 | 100 | 100 | 100 | 100 | 97.4 | 64 |
| predicatore liv. 3 | 100 | 100 | 100 | 100 | 88.8 | 66.8 |
| predicatore liv. 6 | 100 | 100 | 100 | 99.8 | 88 | 58.9 |
| predicatore liv. 10 | 100 | 100 | 100 | 100 | 86.7 | 48.8 |

**strada**

| Caso | prima dei capi | dopo i capi | davanti a Bandecus |
|---|---|---|---|
| livello lungo la partita | 7.63 | 11.22 | 12 |

## Decisioni prese in autonomia

- **T01.** Nella lapide dei Borgia lo scambio si ferma alla prima battuta di chi manca o è a terra, così nessuno risponde al vuoto.
- **T05.** Le conferme sono ferme finché la luce non è tornata del tutto. Il «nero» è il blu scurissimo delle altre dissolvenze. Menu va in fondo senza dissolvenza.
- **T06.** Le due battute già scritte sono divise: «Ancora vivi. Bene.» è il saluto e «Fermi, che brucia.» si dice con Riposa; «Qualcuno aveva lasciato acceso un falò.» è alla luce e «Si riposarono.» al buio. Al fuoco chi è a terra si rialza con 1 PF, il resto torna dormendo. Gli acquisti fatti dopo Riposa non sono salvati, come prima.
- **T08.** Nessuno dice a B. che cosa non va nei suoi racconti: è ciò che si impara. Bandecus è nominato solo nello scambio finale e in Tratta. In Tratta le righe sono due, non una, e non parla nessun eroe: potrebbe essere a terra.
- **T11.** I suoi test stanno in `tests/guardians.test.ts`, per non toccare `relics.test.ts` mentre lo usa T02.
- **T04.** A 1280 × 720 e 812 × 375 il riquadro sta nell'asse del menu, a sinistra delle scelte: in alto coprirebbe barre e freccia. In gruppo il menu può arrivare alla larghezza del quadro.
- **T03.** Il sigillo partiva già: ritoccata solo la salita (18 pixel invece di 22). I rovi di Gramigna usano il disegno dei rovi della mappa, perché le tre piante non hanno uno sprite da mappa. Sulla porta si va e si torna con uno stacco al nero. La partita si salva prima della scena della porta; la Porta di Pietra sbiadisce secondo dov'è il gruppo, non l'inquadratura.
- **T02.** Il vantaggio di Dove Fa Male resta se Ludo esce dal campo, e non lo consumano Contropiede o attacchi ad altri. La frase della veglia dura 3 secondi e si salta con A. Tolto il suono del furto, senza più usi. Nelle misure cambia un caso solo: Bandecus attento a 11 passa da 76 a 82%, lo guarda T31.
- **T07.** Riprovando il secondo scontro si dice solo «Chiano. Ce sta chi drome.»; «Gozzo penza ancora.» sparisce con il terzo scontro. Finita la scena Gozzo resta accanto al gruppo, e ricaricando torna al suo posto. Chi aveva salvato dove ora c'è la roccia riparte da 5,18 (modifica del master in `MapScene.ts`).
- **T11.** Agguato e borseggio sui custodi usano ancora il livello del luogo, non il +4. Anche le battute del ritrovamento e il biglietto di Graele si fermano a chi è a terra. Il livello del custode si legge in battaglia, come per ogni nemico.
- **T12.** La battuta arriva dopo la dissolvenza, quando il ponte si rivede. Il singolare vale solo se il gruppo ha un eroe; il conto delle battute è unico.
- **T10.** Gozzo conta come capo; Predicatore e custodi degli oggetti come comuni. Oltre a Soffio e Carica, la paura non toglie Dardo Mirato, Riposo, il ritorno di Gozzo sparito, Badilata Memorabile e filo perso. Dopo Quello Dietro di Me non si esita. Esitare non consuma la paura.
- **T20:** quota di carattere al 70%. «Ferito» per Suor Gramigna vuol dire sotto metà PF. Cocciniglia guarda la Difesa effettiva. Per Sporone anche la paura è uno stato. Broumotto indica qualcuno anche al Riposo; senza novizi solo alla Carica. Minatore, Panettiere, Becchino, Ragno, Predicatore e Gozzo scelgono a caso.
- **T20:** unito con un test rosso noto, la fascia del secondo scontro coi goblin (94,7% contro un minimo di 95): la sistema T31.
- **T22:** «Nuova partita» confermata fa tornare «Continua» anche se poi non si salva; il salvataggio resta quello davanti a Bandecus. Dopo una sconfitta e un ritorno alla torre si riparte dall'ultimo arrivo. L'importazione chiede conferma anche sopra un salvataggio rovinato. Se il browser non permette di salvare, il finale si vede lo stesso.
- **T13:** le mosse partono dalla mano, dal bastone o dalla bocca del disegno nuovo. Se manca una delle due immagini di un eroe, tornano entrambe al disegno da codice. Il master ha corretto `tools/export-sprites.mjs`, che avrebbe esportato gli sprite importati al posto dei disegni da codice.
- **T30:** tavoli e banconi rispondono da ogni loro casella. Due arredi nuovi, una libreria nel mulino e un tavolino nella locanda dei cuscini. Il +2 finisce nel bonus che il dado già mostrava, senza spiegazione.
- **T30, proposta:** sull'arredo le carte non si vedono, tranne il registro del mercante: si scopre che c'è da leggere premendo A. Un foglio disegnato sull'arredo aiuterebbe. Non era nel piano: decide l'utente.

## Provato in browser

- **T05.** Nero alla locanda: passaggio normale, avanti e Menu durante il nero, movimento ridotto simulato.
- **T06.** Primo incontro, menu in tre e in quattro, negozio e ritorno, falò con un eroe a terra, risveglio dopo una sconfitta, salvataggio con il punto vecchio, negozio a 375 × 812.
- **T04.** Riquadro alle tre misure, con quattro nemici e quattro eroi; duello a 1280 × 720.
- **T03.** Nove partite: ogni capo come primo, secondo e terzo; dialoghi letti e saltati, tre sconfitte con ritorno, movimento ridotto, ricarica subito dopo la scena della porta. PF e Mira forzati.
- **T07.** Dalla piena all'uscita con Esau in tutina, ricaricando da legati, prima e dopo le casse e dopo il secondo scontro; sconfitta con Gozzo; ronda di Pastoperlupi. Nemici a 1 PF e colpi sicuri.
- **T11.** I quattro oggetti con custode in piedi, Fuga e vittoria; zelota già battuto in un salvataggio; biglietto con due eroi a terra. Nemici forzati.
- **T12.** Ponte da soli e in quattro, tasto tenuto premuto e corsa, ricarica dopo la prima battuta, fine prologo, animazioni ridotte; visibile dalla partenza alle tre misure.
- **T21.** Registro con Axel e con Sigrid in testa, con il solo Ludo in piedi, già preso, terzo tino, indizio con e senza registro. Scene avviate da console.
- **T22 (agente):** esporta, copia, appunti negati, codice rovinato o con a capo, conferma, tasti mentre si scrive; importa anche in formato telefono. Consegna al buio, sconfitta e ritorno, tre finali di fila. Partita costruita a mano, dadi forzati, drago a 1 PF.
- **T13 (agente):** gruppo con e senza oggetti, tutina, ritratti, duello di Ludo, schede di Esau e Ludo.
- **T30 (agente):** mulino a piedi dall'ingresso; locanda dei cuscini con la nona lettura e lo scambio; le altre sette lette davanti all'arredo; Sigrid in testa e da sola; Tratta con otto e con nove letture.

## Non verificato

- **T05.** La durata del nero in tempo reale: il pannello era nascosto e il gioco avanzava a mano.
- **T06.** 812 × 375, audio, movimento ridotto, falò della caverna e del sentiero: li copre T41.
- **T04.** Il menu copre le barre della fila davanti a 812 × 375, come prima. Un telefono vero e schermi più piccoli.
- **T03.** Fluidità e audio delle scene dei capi in tempo reale, soprattutto sul telefono.
- **T02.** Suono di Dove Fa Male mai ascoltato; stato «Esposto» e frasi della veglia da vedere in gioco (T41).
- **T07.** Caverna dal telefono, suoni, animazioni ridotte e salto della camminata di Gozzo nel gioco vero.
- **T11.** Sconfitta contro un custode, apertura della casa del frutteto dalla porta e agguato allo zelota nel gioco vero.
- **T10.** Battute sulla paura e nota della Mano mai viste a schermo (T41).
- **T20:** le battute di Broumotto a schermo e il ritmo degli scontri: da vedere in T41.
- **T22:** telefono vero (tastiera, incolla con pressione lunga, Safari), incolla con Ctrl+V. In browser mancano il finale con la tratta riuscita e quello dopo la consegna senza sconfitta: li coprono i test.
- **T13:** telefono, animazioni ridotte, una battaglia intera, schede di Axel, Sigrid ed Esau in tutina, mosse di Esau in tutina tranne Sussurro Viola.
- **T30:** telefono; una partita intera fino al finale; una casa aperta davvero con chiave o scasso prima di leggere.

## Da rivedere con l'utente

### Testi nuovi

**T06, Nonna Ortica e falò**

- Cantastorie, al falò con qualcuno a terra: «Chi era a terra si trascinò vicino al fuoco, e si rialzò. Nessuno fece domande.»
- Riposa: «PF pieni, Fatica a zero, e la partita si salva.»
- Acquista: «Rimedi fatti in casa. Lo sconto non esiste.»
- Casella «Monete: N»: «Non sono in vendita. Nonna Ortica le ha già contate.»

**T08, le nove letture:** tutto `src/data/books.ts`: nove testi, le versioni con Sigrid in testa, lo scambio dopo l'ultima e le due righe in Tratta.

**T02, Ludo e veglia**

- Dove Fa Male, nota: «Il prossimo colpo di Ludo fa critico più spesso.» Quando va a segno: «Ludo ha visto dove fa male.»
- Stato: «Esposto»
- Veglia di Esau: «Esau ripassò l'elenco della terza maledizione. Le difese le aveva già contate.»
- Veglia di Sigrid: «Al falò Sigrid li aveva allenati tutti. I colpi venivano meglio, e nessuno osò lamentarsi.»
- Veglia di Ludo: «Al falò Ludo aveva contato le monete. Da quello scontro ne voleva il doppio.»

**T11, biglietto di Graele se Esau è a terra**

- Cantastorie: «Il biglietto diceva: «Sono al cimitero, i morti hanno bisogno di pace. Torno per cena. Sorella Graele».»
- Cantastorie: «L'inchiostro era sbiadito. Quella cena era di settimane prima.»

**T12, ponte da soli** (completano le tracce approvate)

- Cantastorie: «Attraversò il ponte. Dall'altra parte c'era il ponte.»
- Cantastorie: «Ci riprovò, più in fretta. Il ponte aspettava.»

**T10, paura**

- Mano dall'Altrove, nota: «Spaventa: mira peggio, e a volte esita.»
- Una battuta per ogni tipo di nemico e quattro comuni: `FREEZES` e `FREEZES_AGAIN` in `src/data/creatures.ts`.

**T21, registro**

- Ludo, dopo l'indizio di Broumotto: «Uno di parola.»
- Cantastorie, alla lapide: «Sotto quel «Torno subito» la terra era smossa. Di solito, lì, la smuovono da sotto. Stavolta no.» / «Scavarono poco. C'era un pacco di tela cerata, legato con molta cura.»
- Cantastorie, se Esau è a terra: «Erano tutte le offerte della Congrega: in nero quelle arrivate a Bandecus, in verde le altre. Di verde ce n'era parecchio.»
- Esau a Madama Cocciniglia: «Al cimitero. Sotto la lapide «Torno subito».»
- Cinque epitaffi: «IRMA, sarta. Aveva preso le misure anche per questa.» «BRUNO, campanaro. Finalmente un po' di silenzio.» «QUI RIPOSA ADA. Si prega di non chiederle più niente.» «GINO. Diceva di stare benissimo.» «OTTAVIO. Aveva un sistema per vincere al pozzo.»

- **Broumotto indica chi attaccare (T20):** «Broumotto indica Axel col bastone. «Tutti là. Insieme, stavolta.»»; «Punta Axel. «Tutti dietro!»»; «Broumotto indica Axel con la pipa. «Riposo per me. Voi, là.»».

- **Locanda, voce «Fine» (T22):** «Grazie di aver giocato. Dal titolo si torna davanti a Bandecus. Il libro conosce altri finali.»

- **Titolo e menu Codice (T22):** «Prova altri finali»; «Per portare la partita su un altro dispositivo.»; «La partita salvata diventa un codice da copiare.»; «Non c'è nessuna partita salvata.»; «Riprende qui una partita di un altro dispositivo.»; «Tutto il codice, in una riga sola.»; «Da tastiera, Invio esce dal riquadro e torna qui.»; «La partita salvata qui va persa.»

- **Foglio del codice (T22):** «Copia questo codice. Sull'altro dispositivo si incolla da Codice, Importa.»; «Copiato. Sull'altro dispositivo si incolla da Codice, Importa.»; «Il browser non permette di copiare da qui. Il codice è selezionato: copialo a mano.»; «Incolla qui il codice, poi scegli Importa.»; «Il riquadro è vuoto. Prima incolla il codice.»; «Il codice è rovinato o incompleto. Non è cambiato niente.»; «Il browser non permette di salvare. Non è cambiato niente.»; «Partita importata.»

### Sprite

- **T13:** foglio prima e dopo in `img/eroi_ricavati/confronto.png`. Ricavati: Axel senza bastone, Sigrid senza Artiglio, Ludo con l'arco, Esau col teschio, Esau in tutina con e senza teschio.
- **Ritocchi ai disegni dell'utente:** la riduzione perdeva particolari, rimessi a mano: bocche di Axel, Ludo ed Esau, bianco di un occhio di Axel e Ludo, blu di capelli e calzoni di Esau. Le borchie del cappotto sono lilla.
- **Da guardare meglio:** la tutina, ridisegnata nel corpo, con stivali prugna invece che marroni.
