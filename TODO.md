# Todo aperti

Il 26 dicembre 2026 tutte le voci aperte sono entrate nella [ROADMAP](ROADMAP.md) «Conti in sospeso», tranne le ultime due, che riguardano la pubblicazione e non bloccano la M_alpha. Accanto al titolo c'è il task che la chiude. Finché una è aperta, la M_alpha non parte, salvo che l'utente dica diversamente.

## [x] Rivedere i nomi dei luoghi

Fatto: cambiano quattro zone e quattro edifici, a partire da «Mulino Sommerso», ora Mulino a Secco (D84). Gli id nel codice e nei salvataggi non sono cambiati.

## [x] Più narratore

Fatto: il Cantastorie parla in 16 momenti chiave, una volta sola ciascuno, e i ragazzini lo interrompono. Anche tutte le altre parti raccontate sono sue, al passato (D81) (`src/data/narrator.ts`). Gli eroi non lo sentono.

## [x] Rivedere gli oggetti

Fatto: Infuso della Nonna, Sali da Morto (rialzano chi è KO) e Petardo della Filanda; la Pozione Potenziante dà +2 ai danni (D87). Gli altri restano com'erano.

## [x] Rivedere il menu

Fatto: Eroi, Zaino, Salva, Esci (`src/scenes/map/partyMenu.ts`). La scheda dell'eroe è una pagina di libro (`src/ui/heroPage.ts`), con il pulsante «Imposta come capogruppo». Il Cantastorie lo spiega quando si libera il primo compagno.

## [x] Il pozzo deve far perdere monete

Fatto: quando perderebbe, il pozzo bara 2 volte su 5 invece di 1 su 3. In media si perde il 14,5% della posta, prima il 5%. Le battute sono le stesse.

- Resta possibile salvare, giocare e ricaricare quando si perde: nessuna probabilità lo impedisce.

## [x] Rivedere gli effetti del critico in battaglia

Fatto: ogni eroe ha il suo effetto, oltre ai dadi doppi (D85). Quello che si vede non cambia.

## [x] Rivedere livelli ed esperienza, con esperienza di gruppo

Fatto: un livello solo per tutto il gruppo, KO compresi, con lo stesso ritmo di prima e la quarta mossa al livello 8 (D86). I salvataggi vecchi si convertono da soli. Difficoltà ritarata (D88).

## [x] Rivedere la passiva di Esau, Ho Contato

Fatto: negli scontri di gruppo il turno di Esau conta anche quando abbatte il suo bersaglio, finché resta un nemico in piedi. I turni necessari restano due.

## [x] Aggiungere cutscene dove servono

Fatto: inizio della partita, incontro e sconfitta dei capi, torre vista da sotto, finali, e il nero dopo ogni scontro (`src/data/cutscenes.ts`, D82). Si saltano con A o B; con le animazioni ridotte non si vedono.

## [x] Novizi che si allenano nella caserma

Fatto: i tre novizi di Broumotto camminano per la stanza e non attaccano (`src/data/barracks.ts`, D83). Battute approvate, in `docs/12-dialoghi.md`.

## [x] Risveglio da Nonna Ortica dopo una sconfitta

Fatto: schermo nero, battuta del Cantastorie, risveglio, battuta di Nonna Ortica, tutte a rotazione (`src/scenes/map/fall.ts`). Nel prologo e nella caverna il luogo del risveglio resta quello di prima. Le regole non cambiano.

## [x] Cornice: il Cantastorie nel bar

Fatto: scena iniziale con «Nuova partita» e scena finale dopo ogni finale (`src/scenes/TavernScene.ts`), con le tre immagini dell'utente (`img/cornice/`). Una battuta cambia con l'esito, nessun aggancio al capitolo dopo.

## Criterio per la difficoltà

Vale per tutte le voci qui sotto che la toccano: il gioco non deve essere troppo semplice. Con un po' di sfortuna o giocando male si può perdere, ma non così spesso da stancare.

## [x] Gestire i salvataggi (T22)

Fatto: dal titolo, voce «Codice»: «Esporta» trasforma la partita in una riga da copiare, «Importa» la riprende su un altro dispositivo, con conferma. Un codice rovinato si rifiuta senza toccare niente.

Oggi c'è un solo salvataggio, nel browser in cui si gioca.

- **Deciso dall'utente:** resta uno spazio solo. Si aggiunge un codice di testo per esportare e importare la partita, per passare da PC a telefono.

## [x] Zone di erba alta che non si possono evitare

Chiusa senza modifiche: l'utente lascia l'erba alta com'è.

## [x] Rivedere i riposi, perché il gioco non sia troppo semplice

Chiusa senza modifiche: i falò restano gratis e senza limite, e anche dopo una sconfitta si riparte con PF pieni e Fatica a zero. La difficoltà cambia con i nemici che scelgono il bersaglio e con i boss degli oggetti.

## [x] Rivedere il menu di Nonna Ortica (T06)

Fatto: dopo il saluto Riposa e Acquista, più «Chiedi del libro» in quattro (`visitOrtica` in `src/scenes/map/camp.ts`). La prima volta cura da sola. Le monete stanno in una casella sola.

- **Monete possedute:** spostarle in un altro posto del menu. Oggi sono in fondo alla descrizione di ogni oggetto in vendita.
- **Deciso dall'utente:** due tasti, «Riposa», che dà tutto, e «Acquista», che apre il negozio. Oggi cura e salva da sola, poi apre subito il negozio.
- **Scelto da noi:** «Riposa» salva anche la partita. «Chiedi del libro» resta, come terza voce, quando il gruppo è al completo.

## [x] Il pozzo bara di più se si puntano più monete (T01)

Fatto: 40, 50 e 60% (`CHEATS` in `src/core/pastimes.ts`).

Oggi, quando perderebbe, bara 2 volte su 5 qualunque sia la posta (`src/core/pastimes.ts`).

- **Deciso dall'utente:** 40, 50 e 60% per 5, 10 e 20 monete. A lungo andare si perde circa il 14, 29 e 43% della posta.
- Al giocatore non si dice: se ne accorge giocando.

## [x] Il pozzo è troppo facile per accumulare monete

Confluita nella voce qui sopra: l'utente ha vinto puntando sempre 20 monete, non ricaricando. Nessun limite di partite e nessun salvataggio automatico.

## [x] Oggetti personali: ognuno ha il suo boss, da battere per forza (T11)

Fatto: i quattro custodi combattono al livello del gruppo più 4 (`GUARDIAN_EDGE` in `src/data/village.ts`), e senza batterli l'oggetto non si prende. L'arco è nella Casa del frutteto, lo zelota dentro la tintoria. Chi li aveva già battuti prende l'oggetto e basta.

Ogni oggetto ha un boss che lo custodisce, e per prenderlo bisogna batterlo: non si può saltare. Il livello del nemico è quello del gruppo più 4, calcolato quando comincia lo scontro.

| Oggetto di | Nemico | Livello oggi | Si può saltare oggi? |
|---|---|---|---|
| Ludo | Ragno, sull'oggetto | 5 | No: l'oggetto arriva solo vincendo |
| Sigrid | Becchino, sull'oggetto | 7 | No: l'oggetto arriva solo vincendo |
| Axel | Zelota davanti alla tintoria | 6 | Sì: l'oggetto non controlla se è stato battuto |
| Esau | Avvelenatrice dentro il mulino | 7 | Sì: l'oggetto non controlla se è stata battuta |

- **Da fare:** legare gli oggetti di Axel e di Esau alla vittoria sul loro nemico (`RELIC_SPOTS` in `src/data/village.ts`, `recover` in `src/scenes/map/camp.ts`).
- **Arco di Ludo:** spostarlo dal frutteto (casella 4,45) a dentro la Casa del frutteto, in un angolo della stanza. Il ragno resta il suo boss.
  - Oggi i quattro angoli sono occupati da casse, tavolo e ceste: il posto più semplice è quello delle ceste in basso a sinistra (`casa-frutteto` in `src/data/interiors/west.ts`).
  - La casa è chiusa: si apre con la chiave dello zelota della porta di pietra, scassinando o a spallate. Il commento su `HOUSES` dice che le case chiuse non contengono nulla di necessario: va aggiornato.
- **Axel ed Esau:** restano i nemici di oggi, senza mostri nuovi, ma obbligatori.
  - Lo zelota (`tintorie-zelota`) passa da davanti alla tintoria a dentro, accanto al bastone. La sua battuta sul bastone nel capannone va bene anche lì.
  - L'avvelenatrice (`mulino-avvelenatrice`) è già nella stanza del teschio e resta dov'è.
  - Chi li ha già battuti in una partita salvata prende l'oggetto senza rifare lo scontro.
- **La Fuga resta:** chi scappa non prende l'oggetto, e chi arriva con pochi eroi può tornare più tardi.
- **Già misurato:** 1500 scontri simulati per caso, ai livelli 5, 7 e 9. A +4 un gruppo di quattro vince sempre se è riposato, 92-100 volte su 100 se parte a metà PF e Fatica. In due vince 83-100 volte su 100, un eroe da solo 36-77.

## [x] Dopo una sconfitta ci si sveglia davanti a Nonna Ortica (T06)

Fatto: ci si sveglia in 5,4, rivolti verso di lei. I salvataggi vecchi prendono il punto nuovo (`wakeNow` in `src/storage.ts`).

Quando cade tutto il gruppo, il risveglio è nella casella davanti a lei. Oggi, dopo averla conosciuta, si riparte già da casa sua ma vicino alla porta (`ORTICA_DOOR` in `src/data/camp.ts`, `fall` in `src/scenes/map/fall.ts`).

- **Restano come sono** i due casi in cui oggi non si torna da lei. Nel prologo, prima di conoscerla, si riparte dall'ultimo compagno liberato, o dall'inizio; nella caverna si resta nella caverna.
- **Attenzione:** `ORTICA_DOOR` serve anche ai salvataggi vecchi. Chi ha già salvato conserva il punto di risveglio di prima, quindi va aggiornato.

## [x] Qualcosa da scoprire dentro le case (T08, T30)

Fatto: in ognuna delle nove case c'è una lettura, che si può rifare quando si vuole. Alla nona gli eroi capiscono di chi erano i racconti, una volta sola. Con tutte e nove si ha +2 quando si tratta, senza dirlo al giocatore.

Entrare in una casa deve valere la pena, anche solo per una storia da leggere. Oggi dentro si trovano casse e scaffali da frugare; tutto il resto è arredo muto, e gli scaffali senza bottino dicono la stessa frase in ogni casa.

- **Base:** in ogni casa almeno una cosa da leggere, legata a chi ci abitava: un diario, una lettera, un registro, un libro. Testi brevi e nel tono del gioco.
- **Le case:** bottega del mercante, casa dei libri, casa dei segreti, locanda dei cuscini, casa del frutteto, sidreria, tintoria, casa dei filatori, mulino.
- **Scoperta per chi le legge tutte:** ogni testo contiene un pezzo su Bandecus; messi insieme danno un vantaggio nella trattativa finale. Niente monete o cure in più, e il finale resta raggiungibile anche senza.
- **Al giocatore non si dice** quanti pezzi mancano né quanto vale il vantaggio: lo fa capire il racconto.
- **Deciso dall'utente:** Bandecus voleva fare l'autore. Mandava i suoi racconti agli abitanti, che glieli hanno respinti con cortesia. Chi legge tutti e nove i pezzi ha +2 quando tratta, non quando inganna.
- **Attenzione:** quattro case sono chiuse a chiave, ma si possono sempre aprire; nessun pezzo deve potersi perdere.
- **Da riusare:** chi legge ha già una battuta, e Sigrid legge a modo suo (`src/data/reading.ts`); le descrizioni partono da `src/scenes/map/writings.ts`.

## [x] La lapide dei Borgia quando guida Sigrid (T01)

Fatto: se guida Sigrid c'è il dialogo approvato. Chi è a terra non parla, e lo scambio si ferma lì; vale anche per i commenti a cartelli e lapidi.

Con Sigrid in testa la lapide si legge «SIGRID SIGRID SIGRID SIGRID», ma Esau risponde come se avesse letto il testo vero: «Si chiamano proprio come i miei genitori».
Succede perché quella lapide ha un dialogo fisso (`BORGIA_GRAVE` in `src/data/village.ts`), mentre le altre hanno battute apposta per quando legge lei (`GRAVE_REMARKS` in `src/data/reading.ts`).

- **Da fare:** un dialogo diverso per quando guida Sigrid. Con gli altri in testa resta quello di oggi.
- **Testo approvato dall'utente:**
  - Lapide: SIGRID SIGRID SIGRID SIGRID.
  - Sigrid: Quattro me nella stessa tomba. Stavo stretta.
  - Esau: C'è scritto «Signore e signora Borgia». Come i miei genitori.
  - Axel: Esau... i tuoi genitori come stanno?
  - Esau: Non scrivono da un po'.
  - Sigrid: Vedi? Nemmeno loro sanno scrivere.
- **Da controllare:** che nessun altro testo scritto abbia lo stesso problema, e che non parli chi manca o è a terra.

## [x] Cambiare una mossa di Ludo (T02)

Fatto: Dove Fa Male (`exposes` in `src/core/fighter.ts`), con lo stato «Esposto» sul nemico, animazione e suono suoi. Furto e calo di Potere in battaglia non ci sono più.

**Deciso dall'utente:** Tasche Altrui diventa **Dove Fa Male**. 1d8, 2 Fatica. Se colpisce, il prossimo attacco di Ludo contro quel nemico fa critico da 2 numeri prima. Il critico lo fa tornare Nascosto, quindi si lega al resto del suo kit.

- **Si perde** il furto di monete, infusi e miele in battaglia, e il calo di Potere.
- **Da ricontrollare dopo:** i suoni e gli effetti legati al nome della mossa, e l'equilibrio degli scontri.

## [x] Risparmiare un capo: togliere «Bandecus potrebbe tenerne conto» (T03)

Fatto: tolta in entrambi i posti.

La frase svela una conseguenza della scelta, e le conseguenze non si dicono al giocatore. Si toglie e basta: l'effetto nella trattativa resta.

- **Capi con la frase comune** (`src/scenes/map/chiefs.ts`): resta «<nome> resta a Rovoscuro.».
- **Suor Gramigna** (`src/data/bosses.ts`): resta «Graele lo ripianta al cimitero.».

## [x] Controllare l'animazione del sigillo dopo Suor Gramigna (T03)

Fatto: partiva già, in nove partite con i capi in ordini diversi. Con lo zoom usciva di 2 pixel dal bordo alto: ora si vede intero. Dopo la battuta del Cantastorie si vede l'incavo accendersi (`lightSocket` in `src/scenes/map/bossScenes.ts`).

Verificare in gioco che, battuta Suor Gramigna, l'animazione parta davvero.

- **Cosa dovrebbe succedere:** il sigillo sale dal capo e svanisce, con la sua fanfara (`meetBoss` in `src/scenes/map/chiefs.ts`). Il codice è lo stesso per i tre capi: leggendolo non si vede un errore, quindi va provato.
- **Da provare:** Suor Gramigna battuta per prima, seconda e terza; i dialoghi letti con calma e saltati in fretta.
- **Incavo sulla Porta di Pietra:** oggi si accende senza che si veda, lo dice solo il Cantastorie. Deciso dall'utente: una breve scena sulla porta, per tutti e tre i capi.

## [x] Nuovi sprite per gli eroi (T13)

Fatto: le dieci figure sono in gioco, anche Esau in tutina. Le mancanti si ricavano con `tools/derive-heroes.py`. Il giudizio finale spetta all'utente, sul foglio `img/eroi_ricavati/confronto.png`; togliendo le immagini di un eroe torna il disegno di prima.

Usare in battaglia le immagini messe dall'utente in `img/eroi_nuovi/`, fatte con Gemini a partire dai nostri sprite. Stessa posa di oggi, volti e dettagli più curati.

| Eroe | Senza oggetto | Con l'oggetto |
|---|---|---|
| Axel | manca | c'è |
| Esau | c'è | manca |
| Ludo | c'è | manca |
| Sigrid | manca | c'è |

- **Le quattro che mancano:** deciso dall'utente, si ricavano da quelle che ci sono, togliendo o aggiungendo solo l'oggetto. Manca anche Esau con la tutina.
- **Importazione:** `tools/import-sprites.py`, come per i nemici. Oggi però gli eroi non passano dagli sprite importati (`withImported` non è usato in `src/art/heroArt.ts`), e lo strumento riscrive tutto `src/art/imported.ts`: va lanciato insieme alla cartella dei nemici.
- **Da controllare:** le animazioni delle mosse sopra gli sprite nuovi, e che gli eroi sulla mappa restino riconoscibili accanto a quelli in battaglia.
- **Come procedere:** tutti e quattro insieme. L'utente li giudica alla fine, e quelli che non convincono restano come oggi.

## [x] Cambiare una battuta del Cantastorie dopo una sconfitta (T01)

Fatto: testo approvato, in `src/data/narrator.ts`.

È la seconda del giro (`FALLS` in `src/data/narrator.ts`). Cambia solo l'ultima riga:

- Cantastorie: E qui caddero.
- Ragazzino col quaderno: Nel libro c'è scritto così?
- Cantastorie: ~~C'era scritto. Adesso le pagine scorrono all'indietro. Succede.~~ **Forse c'era scritto, non ricordo. Cambiamolo.**

## [x] Madama Cocciniglia: i suoi entrano nella stanza prima dello scontro (T03)

Fatto: entrano dalla porta e si mettono ai lati; per Gramigna spuntano tre rovi (`bringCrew` in `src/scenes/map/bossScenes.ts`). Spariscono a sipario chiuso.

Con lei combattono uno Zelota, un Balestriere e un'Avvelenatrice (`GANGS` in `src/data/gangs.ts`), ma sulla mappa c'è solo lei: compaiono dal nulla in battaglia.

- **Da fare:** scelto «Combatti», i tre entrano dalla porta della sartoria e si mettono ai lati, poi parte lo scontro (`meetBoss` in `src/scenes/map/chiefs.ts`). Scena breve, che si salta con A o B come le altre.
- **Finito lo scontro** non restano nella stanza. Chi perde e ritorna li vede entrare di nuovo.
- **Suor Gramigna:** deciso dall'utente, anche i suoi tre rovi entrano in scena: spuntano dal pavimento della cripta. Broumotto ha già i novizi nella stanza.

## [x] Rivedere come attaccano gli avversari (T20, T31)

Fatto: sette volte su dieci un nemico sceglie chi colpire secondo il suo carattere, le altre a caso. Broumotto indica a voce il bersaglio ai novizi. Difficoltà rimisurata e nelle fasce.

**Oggi:**

- **Nei gruppi** il bersaglio è a caso tra chi si può colpire (`choose` in `src/core/skirmish.ts`). Fanno eccezione il Balestriere, che tira a chi aveva preso di mira, e chi si nutre di eroi avvinghiati. Nessuno guarda i PF, l'essenza o chi è pericoloso.
- **Nei duelli** ogni nemico segue il suo schema fisso (`enemyTurn` in `src/core/battle.ts`). Le mosse speciali semplici partono a caso, 4 volte su 10, se l'eroe non ha già uno stato.

**Proposta accettata dall'utente:** negli scontri di gruppo ogni nemico sceglie il bersaglio secondo il suo carattere. I comuni restano sciocchi, i capi diventano pericolosi senza alzare i livelli.

| Nemico | Chi colpisce |
|---|---|
| Novizio | Uno a caso, come oggi |
| Zelota | Chi lo ha appena colpito |
| Balestriere | Chi ha preso di mira, come oggi |
| Avvelenatrice | Chi non è ancora avvelenato |
| Radicante | Chi ha avvinghiato, come oggi |
| Madama Cocciniglia | Chi ha la Difesa più bassa |
| Broumotto | Fa attaccare a tutti lo stesso eroe |
| Suor Gramigna | Chi è già avvinghiato o ferito |

- **Non sempre:** una parte dei colpi resta a caso, così nessuno viene preso di mira per tutto lo scontro. Quanto spesso si decide misurando.
- **Da completare:** le altre creature e i goblin, con la stessa idea.
- **I duelli** per ora restano come sono.
- **Da rimisurare dopo:** gli scontri di gruppo e i capi, con il criterio per la difficoltà in cima.
- **Al giocatore non si spiega:** lo capisce guardando, o da un avviso in battaglia come già fa il Balestriere.

## [x] Rivedere lo spavento di Esau (T10, T31)

Fatto: un nemico spaventato esita 3 volte su 10 (i capi il 15%), mai due di fila, e il malus a colpire è 2 invece di 3. Gli eroi spaventati restano a -3. Difficoltà rimisurata e nelle fasce.

**Oggi:** chi ha paura ha -3 a colpire per i suoi 2 attacchi successivi, 3 con il Teschio. Spaventare di nuovo riporta la durata piena, senza sommare.

- **Spaventano:** Mano dall'Altrove (2 Fatica), Quello Dietro di Me (4) e il critico di Esau.
- **Sfruttano la paura:** Patto Scomodo cura Esau invece di ferirlo; Quello Dietro di Me fa saltare un turno, una volta per battaglia.

**Proposta accettata dall'utente:** un nemico che ha paura, quando tocca a lui, a volte esita e perde il turno, con una battuta che lo dice. Così la paura si vede. Il -3 a colpire si può ridurre per compensare.

- **Sugli eroi no:** quando sono i nemici a spaventare (Predicatore, Novizio) resta il -3 di oggi, perché perdere il turno a caso è fastidioso.
- **Da decidere misurando:** quanto spesso esita, quanto resta del -3, e se vale anche per i capi e per Bandecus.
- **Da rivedere insieme:** Quello Dietro di Me, che fa già saltare un turno e non deve diventare inutile.
- **Da rimisurare dopo:** gli scontri, con il criterio per la difficoltà in cima.

## [x] Niente zoom sul capo dopo lo scontro (T03)

Fatto: resta solo quello del primo incontro.

Finito lo scontro il capo parla e cede il sigillo senza che l'inquadratura si avvicini (`meetBoss` in `src/scenes/map/chiefs.ts`: il secondo `closeUp`, e il ritorno sul gruppo che lo chiude). Vale per tutti e tre i capi.

- **Resta** lo zoom di prima dello scontro, quando si incontrano la prima volta.
- **Da fare insieme:** il controllo dell'animazione del sigillo, che parte proprio in quel momento e deve restare ben visibile.

## [x] Rivedere l'indizio e il nascondiglio del registro (T21)

Fatto: sotto la lapide in 26,2, l'unica «TORNO SUBITO» (`LEDGER_GRAVE` in `src/data/village.ts`). Broumotto dà solo l'indovinello. Si trova anche prima di lui e con Sigrid in testa.

**Oggi:** battuto Broumotto, lui dice il posto esatto: «Il registro vero è nel terzo tino della Filanda». Ludo lo ripete, e resta solo da camminarci (`LEDGER_HINT`, `LEDGER_VAT` e `LEDGER_LINES` in `src/data/bosses.ts`). Non c'è niente da capire.

- **Deciso dall'utente:** il registro è al cimitero, sotto la lapide «TORNO SUBITO». Broumotto dice solo che il contabile è uscito col registro, e che ha lasciato scritto che tornava subito. Tre anni fa.
- **Da mantenere:** si può trovare anche prima di Broumotto, che allora ha già una battuta diversa. Non deve potersi perdere, perché serve per ingannare Bandecus.
- **Da allineare se cambia il posto:** la battuta di Esau a Madama Cocciniglia («Nel terzo tino. A pochi passi da qui.»), i cartelli dei tini e i documenti.

## [x] Falò: la veglia prima di dormire (T06)

Fatto: ordine nuovo in `rest` (`src/scenes/map/camp.ts`).

La scelta della veglia («Ludo conta le monete», «Axel cura il fuoco» e le altre) e la sua scena vengono prima del riposo; oggi arrivano dopo il risveglio (`rest` in `src/scenes/map/camp.ts`).

- **Ordine nuovo:** falò acceso, scelta e scena della veglia, schermo nero e riposo, risveglio con PF e Fatica a posto.
- **Chi è a terra** si rialza appena il gruppo si siede al fuoco, con una frase del Cantastorie, prima della veglia: nelle scene parlano tutti e quattro. Se non è caduto nessuno, la frase non si dice.
- **Chi non sceglie nessuna veglia** si riposa lo stesso.

## [x] La voce sul sentiero parla della storia, non del gioco (T01)

Fatto: testo approvato, in `src/data/trailLines.ts`.

Quando il gruppo sale al sentiero della torre senza l'ultima pagina, il Cantastorie lo richiama (`voiceScene` in `src/data/trailLines.ts`, da riportare in `docs/12-dialoghi.md`). Cambia la fine della battuta:

- Oggi: Non potete andare da Bandecus senza l'ultima pagina. ~~Non è così che è stato pensato il gioco!~~
- Nuova: Non potete andare da Bandecus senza l'ultima pagina. **La storia non era pensata così!**

## [x] Caverna: la piena scende dall'alto, e il gruppo è legato intorno alla roccia (T07)

Fatto: la piena scende dall'alto, la roccia è in 5,17 e i quattro ci stanno attorno. Chi ha salvato da legato si ritrova lì.

- **La piena:** l'acqua attraversa lo schermo dall'alto verso il basso, come scorre il fiume dalla diga (`flood` in `src/scenes/map/cave.ts`, `sweep` in `src/scenes/map/director.ts`).
- **La roccia** su cui si logora la corda si sposta dalla parete, così i quattro ci stanno legati tutti intorno, sempre in alto a sinistra nella stanza. Proposta: da 3,17 a 5,17 (`s` in `CAVE_ROWS` e `SHARP_ROCK` in `src/data/cave.ts`); al vecchio posto torna la parete.
- **I prigionieri:** uno per lato della roccia, cioè 5,18, 4,17, 6,17 e 5,16 (`WAKE` e `WAKE_COMPANIONS`). Oggi sono al centro della stanza, attorno a 6,19.
- **Attenzione:** `WAKE` è anche il posto in cui si torna perdendo nella caverna. Pastoperlupi non deve passarci sopra durante la ronda, e chi ha salvato da legato deve ritrovarsi nel posto nuovo.

## [x] Caverna: senza oggetti anche sulla mappa (T07)

Fatto: l'immagine si aggiorna quando gli oggetti spariscono e quando tornano (`redraw` in `src/scenes/map/cave.ts`).

Dopo la piena i goblin portano via gli oggetti personali, ma fuori dal combattimento gli eroi li hanno ancora in mano.

- **Causa, letta nel codice e non ancora provata in gioco:** `capture` disarma gli eroi, ma nessuno cambia l'immagine sulla mappa; in battaglia è giusta. Ricaricando la partita si sistema.
- **Stesso errore al contrario:** chi ricarica mentre è senza oggetti e poi li recupera dalle casse resta a mani vuote sulla mappa (`STUFF` in `src/scenes/map/cave.ts`).
- **Da fare:** aggiornare l'immagine di tutti sia quando gli oggetti spariscono sia quando tornano, con un test per i due casi. Vale anche per Esau con la tutina.

## [x] Caverna: due scontri più Gozzo, e goblin un po' più deboli (T07, T31)

Fatto: tolto `goblin-3`, numeri approvati, battute e salvataggi a posto. Al livello 10 si vince 100 / 100%, 89 / 97% e 69 / 90%.

I goblin sono tarati per un gruppo di livello 11, mentre l'utente è arrivato al 10. Decisione dell'utente: gli scontri prima di Gozzo passano da tre a due, tutti tarati sul livello 10. Rigiocando ha trovato davvero duro solo il primo, senza oggetti e armi: quello si abbassa di più, gli altri solo leggermente. Tutti i numeri della tabella sono approvati.

| Scontro | Nemici | PF e Potere oggi | Proposta | Vittorie al livello 10 oggi | Con la proposta |
|---|---|---|---|---|---|
| Primo, senza roba | 2 Sgherri (prima 2 Sgherri e 1 Corazzato) | × 1,2 e +10 | × 1,1 e +8 | 72 / 92% | 100 / 100% |
| Secondo, con la roba | 2 Sgherri e 1 Corazzato | × 1,3 e +11 | × 1,2 e +9 | 77 / 91% | 90 / 97% |
| Gozzo | Gozzo, 2 Sgherri e 1 Corazzato | gregari × 0,7 e +4 | gregari × 0,65 e +3; Gozzo 5% di PF e 2 Potere in meno | 57 / 78% | 70 / 88% |

Gruppo riposato, da 400 a 1200 scontri simulati per caso. Il primo numero è per chi divide i colpi a caso senza infusi, il secondo per chi si concentra su un nemico alla volta, con tre infusi dal secondo scontro in poi.

- **Numeri** in `src/data/gangs.ts` (`BARE`, `FULL`, `COURT`) e `src/data/goblins.ts` (Gozzo).
- **Si toglie il terzo scontro** (`goblin-3`), nel cunicolo prima del fiume: il passaggio resta libero. Vanno sistemati `FIGHTS` in `src/data/cave.ts`, le guardie sulla mappa e i test.
- **Battute del secondo scontro** (`CAVE_BEFORE` in `src/data/caveLines.ts`), con in coda lo scambio del terzo, come deciso dall'utente:
  - Sgherro: 'A llà se dorme. Avite pernotato?
  - Sigrid: Sì.
  - Corazzato: Nun ce sta nisciuna Sì ncopp'a lista. 'A qua nun se passa. Gozzo penza.
  - Ludo: Da solo?
  - Sgherro: Mai.
- **Primo scontro:** in media dura due giri e costa un quarto dei PF. I due Sgherri devono comunque tappare il cunicolo.
- **Battute del primo scontro:** quelle del Corazzato, che non c'è più, le dice uno Sgherro, anche quando si riprova. «Tre contro quattro» diventa «Due contro quattro. Simmo 'e cchiù.»
- **Frase del Cantastorie dopo il terzo scontro** («Si sentiva l'acqua, trattenuta da qualcosa che non ne aveva voglia»): prepara la diga di Gozzo, da spostare dopo il secondo.
- **Salvataggi:** chi ha già passato il terzo scontro, o è tra il secondo e il terzo, deve poter continuare.
- **Arrivare stanchi pesa moltissimo:** con PF al 60% e metà Fatica, dividendo i colpi, si vince il 95% del primo, il 26% del secondo e il 12% di Gozzo. Oggi c'è un falò prima del secondo e uno prima di Gozzo: devono restare.
- **Meno esperienza:** con uno scontro in meno si arriva a Bandecus un po' più indietro. Da ricontrollare anche quello.
- **Da aggiornare insieme:** i test di equilibrio in `tests/goblins.test.ts`, che oggi misurano un gruppo di livello 11, e i documenti.

## [x] Scontri di gruppo: il riquadro dell'eroe insieme al menu (T04)

Fatto: il riquadro compare col menu e resta fino alla scelta (`choose` in `src/scenes/SkirmishScene.ts`). In verticale sta sopra il quadro, altrimenti dentro l'asse del menu, dove non copre niente.

Quando tocca a un eroe, il suo riquadro di pergamena (nome, PF, Fatica, stati) compare insieme al menu Mossa, Oggetto, Difendi, e resta finché non si è scelto. Oggi durante la scelta non c'è: PF e Fatica stanno solo nella riga in basso, e il riquadro si vede quando parte l'azione (`pick` in `src/scenes/SkirmishScene.ts`).

- **La riga in basso** può allora dire solo «Cosa fa <nome>?», come nei duelli.
- **Attenzione:** il riquadro non deve coprire i ritratti dell'ordine dei turni, le barre dei PF e la freccia sul bersaglio, neanche sul telefono.

## [x] Dopo Gozzo: lui si avvicina, e i ragazzini chiedono della pagina (T01, T07)

Fatto: cammina fino al gruppo e poi parla (`approach` in `src/scenes/map/cave.ts`); alla locanda c'è lo scambio nuovo.

- **Gozzo:** finito lo scontro cammina fino al gruppo e solo dopo parla (`src/scenes/map/cave.ts`). La camminata è breve e non attraversa nessuno.
- **Alla locanda** lo scambio tra il Cantastorie e i ragazzini comincia così (`pagina` in `EVENT_TALES`, `src/data/narrator.ts`):
  - Ragazzino educato: ~~E che cosa c'è scritto, se posso chiedere?~~ **Ma nella pagina cosa c'era scritto?**
  - Cantastorie: Eh. Se te lo dico adesso, che racconto a fare?

## [x] Il vantaggio della veglia va ricordato a inizio scontro (T02)

Fatto: una frase del Cantastorie per veglia (`opening` in `src/data/campfire.ts`), una volta sola, nei duelli, nei gruppi e contro Bandecus.

L'utente ha trovato Bandecus già in fiamme e non ha capito perché. Non è un errore: è la veglia «Axel cura il fuoco», che fa cominciare in fiamme il nemico della battaglia dopo (`bless` in `src/core/battle.ts`). Nel codice è l'unica cosa che incendia un nemico prima che lo scontro cominci.
Il vantaggio però si annuncia solo al falò, e in battaglia nessuno ne parla.

- **Da fare:** una frase a inizio scontro per ognuna delle quattro veglie. Per Axel, per esempio: «Axel lanciò la brace che si era portato dal falò.»
- **Deciso dall'utente:** il vantaggio vale anche contro Bandecus, come oggi.

## [x] Prologo: il ponte da cui non si va via (T12)

Fatto: canale, ponte e strada in fondo a `CAMP_MAP` (`src/data/bridge.ts`, `src/scenes/map/bridge.ts`). Le battute già dette si salvano in `opened`.

All'inizio del prologo, a sud del punto di partenza, si vede un ponte. Chi lo attraversa per andarsene si ritrova lì, all'inizio. Lo dice già il prologo: «Cercò aiuto, ma ogni strada tornava al ponte. Tre volte su tre». Oggi laggiù ci sono solo alberi e il ponte non si vede.

- **Come funziona:** arrivati in fondo al ponte c'è una dissolvenza, e il gruppo rientra dallo stesso ponte, rivolto verso il campo.
- **Battute del Cantastorie,** approvate dall'utente, una per volta le prime tre; dopo si torna indietro in silenzio:
  1. Attraversarono il ponte. Dall'altra parte c'era il ponte.
  2. Ci riprovarono, più in fretta. Il ponte li aspettava.
  3. Alla terza il ponte cominciò a offendersi.
- **All'inizio l'eroe è da solo:** le prime due servono anche al singolare («Attraversò il ponte...», «Ci riprovò, più in fretta. Il ponte aspettava.»).
- **Mappa:** il campo è in fondo alla mappa unica (`CAMP_MAP` in `src/data/camp.ts`, partenza in 19,45). Le righe nuove si aggiungono in basso, così le posizioni già salvate non si spostano.
- **Deciso dall'utente:** il ponte resta per tutta la partita. Da Rovoscuro non si esce finché non si finisce la storia.
- **Da non confondere** con il Ponte Rotto, più a nord: lì il Cantastorie dice già «Quello era un altro».

## [x] Finale alla locanda: un attimo di nero dopo la battuta sul camino (T05)

Fatto: 300 ms per spegnersi e 400 per riaccendersi (`DARK` in `src/scenes/TavernScene.ts`). Durante il nero le conferme non contano, Menu sì.

Dopo «Io? Io ero... oh, ma il camino va a fuoco.» l'immagine passa di colpo alla sedia vuota (`gone` in `src/data/tavern.ts`). Serve una breve dissolvenza al nero prima del cambio: si spegne, cambia l'immagine, si riaccende con «Si voltano verso il camino...» (`show` e `turn` in `src/scenes/TavernScene.ts`).

- **Durata:** circa 300 ms per spegnersi e 400 per riaccendersi, da ritoccare guardandola. Il riquadro del testo sparisce durante il nero.
- **Attenzione:** chi preme avanti durante il nero non deve saltare la frase dopo. Chi preferisce meno movimento vede il cambio secco di oggi.
- **Solo lì:** gli altri cambi di immagine alla locanda restano come sono.

## [x] A partita finita, «Continua» diventa «Prova altri finali» (T22)

Fatto: dopo un finale il titolo dice «Prova altri finali» e si riparte davanti a Bandecus con tutte le scelte aperte. Torna «Continua» appena si salva o si comincia un'altra partita.

Dopo il finale e la locanda si torna al titolo, come oggi, ma la voce «Continua» si chiama «Prova altri finali» (`src/scenes/TitleScene.ts`).

- **Oggi manca il punto da cui ripartire:** arrivando al finale non si salva niente. «Continua» riporta all'ultimo salvataggio, che può essere anche molto prima della torre.
- **Da fare:** ricordare la partita com'era arrivando davanti a Bandecus, prima di qualunque scelta. «Prova altri finali» riprende da lì, con tutte le strade di nuovo aperte: combattere, trattare, ingannare, consegnare la pagina.
- **Deciso dall'utente:** questo punto prende il posto del salvataggio normale. Si scrive solo a finale raggiunto: chi chiude il gioco prima ritrova il suo salvataggio di sempre. La partita finita si riconosce anche dopo aver chiuso il browser. I salvataggi vecchi continuano a funzionare.
- **Se poi si salva di nuovo** o si comincia un'altra partita, la voce torna «Continua».
- **Al giocatore non si dice** quanti finali ci sono né come si ottengono.

## [x] «Dategli la pagina»: si rialzano mentre è ancora buio (T22)

Fatto: «Si rialzarono» si sente al buio, e quando torna la luce sono già in piedi.

«Qualcosa venne cancellato con cura. Si rialzarono.» va detto a schermo ancora nero, subito dopo «No. Frettoloso.». Quando torna la luce gli eroi sono già in piedi, ed Esau dice «Siamo morti per nove secondi.»

- **Oggi, dal codice,** la frase arriva dopo la dissolvenza: la luce torna con gli eroi ancora a terra, e si rialzano di colpo un attimo prima che il Cantastorie lo dica.
- **Da fare:** in `handOver` (`src/scenes/map/dragon.ts`) dire la frase e rimettere in piedi il gruppo prima di `fadeIn`; in `src/data/finale.ts` spostarla da `after` a `fallen`. Aggiornare anche `docs/12-dialoghi.md`.

## [ ] Pubblicare il gioco su GitHub Pages

A gioco finito, per farlo provare con un link: `https://tommasofederici.github.io/cantastorie-la-pagina-perduta/`. L'utente pensa di rendere pubblico il repository, oggi privato: con il piano gratuito, Pages lo richiede.

**Prima di rendere pubblico il repository**

- **Nomi e materiale di altri:** chiudere la voce qui sotto. I nomi vecchi restano comunque nella cronologia.
- **Immagini di riferimento:** controllare di poter pubblicare i quattro ritratti in `img/img_ref/`, o toglierli.
- **Email:** quella dell'utente è in tutti i commit. Se dà fastidio, si pubblica un repository nuovo che parte da un solo commit, e questo resta privato come archivio. In quel caso cambia anche l'indirizzo, se cambia il nome.
- **Rami vecchi:** decidere se tenere su GitHub `revisione-eroi`, `roadmap/due-autori` e `roadmap/ultima-pagina`.
- **Spoiler:** trama e finali si leggono in `docs/` e nel codice.
- **Licenza:** oggi non c'è. Decidere se aggiungerla.
- **Chiavi e password:** cercate il 26 dicembre 2026 in tutta la cronologia, nei formati più comuni: nessuna trovata. Ricontrollare i commit successivi.

**Pubblicazione**

- **Come:** un workflow di GitHub Actions che a ogni push su `main` esegue `npm ci`, `npm test` e `npm run build`, poi pubblica `dist/`. In Settings, Pages, la sorgente è «GitHub Actions». I percorsi della build sono già relativi.
- **Prima di mandare il link:** provare sul sito pubblicato, da PC e da telefono, comandi a schermo, audio, salvataggio e «Continua».
- **Dopo:** non cambiare nome al repository né all'utente GitHub. Il link si romperebbe, e con un altro nome utente si perderebbero anche i salvataggi.
- **A ogni aggiornamento:** controllare che i salvataggi della versione già pubblicata si carichino ancora.

## [ ] Solo se si pubblica: nomi presi da altri e controllo del titolo

Da fare **solo se l'utente decide di pubblicare davvero**. Fino ad allora non blocca la M_alpha.

- **Nomi di Dungeons & Dragons:** cambiare «Marchi Rossi» e «Il gigante addormentato», tra gli oggetti del sentiero, nei testi e in `docs/`.
- **Repository:** già rinominato in `cantastorie-la-pagina-perduta`.
- **Titolo:** cercare «Cantastorie» in TMview (classi 9, 28 e 41) e sentire la comunità «I Cantastorie» di itch.io.
- **Il resto:** rileggere nomi, testi e immagini in cerca di altro materiale non originale.
