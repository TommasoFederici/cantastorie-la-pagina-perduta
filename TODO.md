# Todo aperti

Cose da fare fuori dalla [ROADMAP](ROADMAP.md). Il master non le comincia da solo. Finché una è aperta, la M_alpha non parte, salvo che l'utente dica diversamente.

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

## [ ] Gestire i salvataggi

Oggi c'è un solo salvataggio, nel browser in cui si gioca.

- **Già previsto nella tappa 6:** esportare e importare la partita con un codice di testo, per passare da PC a telefono.
- **Da decidere con l'utente:** se servono più spazi di salvataggio, o altro.

## [ ] Zone di erba alta che non si possono evitare

In alcuni punti l'erba alta deve occupare tutto il passaggio, così per proseguire bisogna attraversarla e rischiare uno scontro.

- **Da decidere:** in quali zone e quanto lunghi i tratti.
- **Da ricontrollare dopo:** la difficoltà, perché più scontri danno più esperienza.

## [ ] Rivedere i riposi, perché il gioco non sia troppo semplice

Oggi i falò e Nonna Ortica ridanno tutti i PF e azzerano la Fatica, gratis e quante volte si vuole.

- **Da decidere:** come limitarli, per esempio un numero di riposi, un costo o un recupero parziale.
- **Da vedere insieme:** l'erba alta che non si può evitare, perché anche quella cambia la difficoltà.

## [ ] Rivedere il menu di Nonna Ortica

- **Monete possedute:** spostarle in un altro posto del menu. Oggi sono in fondo alla descrizione di ogni oggetto in vendita.
- **Prima scelta:** parlando con lei compaiono due tasti, «Riposa» e «Cura». Oggi cura e salva da sola, poi apre subito il negozio.
- **Da chiarire con l'utente:** cosa fa ciascuno dei due tasti, e dove finiscono negozio, salvataggio e «Chiedi del libro».
- **Da vedere insieme:** la revisione dei riposi.

## [ ] Il pozzo bara di più se si puntano più monete

Oggi, quando perderebbe, bara 2 volte su 5 qualunque sia la posta (`src/core/pastimes.ts`).

- **Da decidere:** quanto bara per ogni posta.
- Al giocatore non si dice: se ne accorge giocando.

## [ ] Il pozzo è troppo facile per accumulare monete

A lungo andare il pozzo fa perdere circa il 14% di ogni posta, quindi il guadagno non viene dalle probabilità.
La causa probabile è il salvataggio: dal menu si salva ovunque, anche accanto al pozzo. Si gioca, se va male si ricarica, e si tiene solo ciò che si vince.

- **Da confermare con l'utente:** se le monete le ha fatte così o solo giocando.
- **Possibili rimedi:** un numero massimo di partite o di monete vinte, oppure salvare da soli dopo ogni partita.
- **Da vedere insieme:** il pozzo che bara secondo la posta (da solo non basta contro chi ricarica) e la gestione dei salvataggi.

## [ ] Le prove le fa il capogruppo, con il bonus che cresce con lui

Vale per tutte le prove fuori dalla battaglia, come frugare. Oggi le fa lo specialista del gruppo e aggiunge la sua Mira:
Esau fruga, Ludo scassina, sorprende e borseggia, Sigrid abbatte le porte, Axel legge le rune.
Se lo specialista manca o è a terra, prova il primo in piedi, senza bonus (`doer` in `src/core/checks.ts`).

- **Da confermare con l'utente:** il bonus. «Seguendo il suo aggiornamento» è inteso come: cresce con il livello del capogruppo.
- **Da decidere:** se gli specialisti tengono un vantaggio quando guidano loro, e chi prova se il capogruppo è a terra.
- **Da ricontrollare dopo:** la difficoltà delle prove e le battute scritte per lo specialista, per esempio quelle di Axel alle rune.

## [ ] Solo se si pubblica: nomi presi da altri e controllo del titolo

Da fare **solo se l'utente decide di pubblicare davvero**. Fino ad allora non blocca la M_alpha.

- **Nomi di Dungeons & Dragons:** cambiare «Marchi Rossi» e «Il gigante addormentato», tra gli oggetti del sentiero, nei testi e in `docs/`.
- **Repository:** già rinominato in `cantastorie-la-pagina-perduta`.
- **Titolo:** cercare «Cantastorie» in TMview (classi 9, 28 e 41) e sentire la comunità «I Cantastorie» di itch.io.
- **Il resto:** rileggere nomi, testi e immagini in cerca di altro materiale non originale.
