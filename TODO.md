# Todo aperti

Cose da fare fuori dalla [ROADMAP](ROADMAP.md). Il master non le comincia da solo. Finché una è aperta, la M_alpha non parte, salvo che l'utente dica diversamente.

## [ ] Rivedere i nomi dei luoghi

Da fare con l'utente. Nomi di oggi:

| Dove | Nomi |
|---|---|
| Zone | Campo della Congrega, Ponte Rotto, Piazza del Pozzo, Frutteto Storto, Filanda, Mulino Sommerso, Cimitero a Terrazze, Sentiero della Torre (nuovo) |
| Edifici | Quelli in `src/data/interiors/` |
| Altri | Rovoscuro, Porta di Pietra, Torre di Bandecus, Caverna sotto il canale |

- «Mulino Sommerso» va ripensato per primo: dopo T10 l'acqua non c'è più.
- I nomi compaiono in `src/data/zones.ts`, negli interni, nei cartelli di `src/data/village.ts` e in `docs/`.
- Gli id nel codice e nei salvataggi non si toccano.

## [ ] Più narratore

Aggiungere riferimenti al narratore e suoi interventi durante il gioco. Va d'accordo con il titolo: il Cantastorie è lui.

- Oggi la «Voce narrante» parla solo sul sentiero della torre, a chi ci arriva senza l'ultima pagina (`src/data/trailLines.ts`).
- **Da decidere con l'utente:** dove interviene, quanto spesso, se gli eroi lo sentono e gli rispondono, se nei dialoghi il nome diventa «Cantastorie».
- Non rivela mai difficoltà, soglie o conseguenze nascoste.

## [ ] Rivedere gli oggetti

Da fare con l'utente: quali tenere, cambiare o aggiungere, con nomi, effetti e testi.

- **Da usare:** infuso, miele e preparati rari (`src/core/battle.ts`, `src/core/brews.ts`).
- **Degli eroi:** i quattro oggetti personali (`src/data/heroCombat.ts`) e la tutina (`src/data/outfits.ts`).
- **Da tenere:** registro delle offerte, ultima pagina, anello scarico.
- **Dove si trovano:** casse e scaffali, `LOOT` e `SHELVES` in `src/data/village.ts`.
- Conviene farlo prima dello zaino nel menu nuovo.

## [ ] Rivedere il menu

Oggi il menu (`src/scenes/map/partyMenu.ts`) mette insieme eroi, sigilli, salvataggio e uscita. Voci nuove:

| Voce | Cosa fa |
|---|---|
| **Eroi** | Mostra gli eroi disponibili. Scegliendone uno si apre la sua scheda |
| **Zaino** | Oggetti e monete |
| **Salva** | Come oggi |
| **Esci** | Come oggi, con la conferma |

- **Scheda dell'eroe:** sprite, breve descrizione ironica del narratore, mosse con la loro descrizione, passiva.
- **Sigilli:** non sono più una voce. Il numero è scritto da qualche parte nel menu.
- **Da non perdere:** livello, PF, Fatica, esperienza e stato di ogni eroe; usare un oggetto su un eroe; la tutina di Esau; gli oggetti da tenere.
- Deve restare leggibile e comodo anche da telefono.

## [ ] Il pozzo deve far perdere monete

Al gioco dei dadi, a lungo andare, il giocatore deve perdere monete e non guadagnarne.

- **Oggi** è già sfavorevole, ma di poco: si vince il 31,7% delle volte, il pozzo paga il doppio della posta e in media si perde il 5%. Dopo 20 tiri quasi metà dei giocatori è ancora in guadagno, quindi sembra conveniente.
- **Proposta:** il pozzo bara 2 volte su 5 invece di 1 su 3. In media si perde il 14,5% e le battute restano uguali.
- Da controllare: salvare, giocare e ricaricare quando si perde aggira qualsiasi probabilità.
- Regola in `src/core/pastimes.ts`, testo in `docs/06-mappa.md`, «Dadi col pozzo». Serve un test sulla perdita media.
- Le probabilità non si mostrano al giocatore.

## [ ] Rivedere gli effetti del critico in battaglia

- **Regole di oggi** (`src/core/battle.ts`): con 20 naturale si colpisce sempre e i dadi di danno raddoppiano, il bonus fisso no. Lama Curva è critica con 19-20, Colpo Basso con 18-20 da nascosto. Il critico spezza anche i rovi di Gramigna e fa saltare la pentola del Corazzato. Vale anche per i nemici.
- **Cosa si vede oggi:** «Colpo critico!», numero dorato, contraccolpo più forte e schermo che trema. Alcune mosse hanno un'animazione più grande (`src/fx/`).
- **Da decidere con l'utente:** se cambiare le regole, quello che si vede, o entrambi. Per esempio un effetto diverso per ogni eroe.
- Se cambiano le regole vanno rifatte le simulazioni della difficoltà, capi e Bandecus compresi.

## [ ] Rivedere livelli ed esperienza, con esperienza di gruppo

- **Oggi** (`src/core/heroState.ts`, `src/core/battle.ts`): ogni eroe ha il suo livello, da 3 a 12, e sale con livello × 40 punti. Chi ha combattuto prende l'esperienza piena, chi è rimasto fuori la metà, chi è KO niente. Con capi e Gozzo la prendono tutti piena.
- **Problema:** chi resta fuori o a terra rimane indietro, e poi lo si usa ancora meno.
- **Direzione:** l'esperienza è del gruppo.
- **Da decidere con l'utente:** un livello solo per tutti, oppure livelli separati con la stessa esperienza a ognuno; se chi è KO la riceve; quanto si cresce a ogni livello e quando arrivano le mosse nuove (oggi ai livelli 5 e 9).
- **Attenzione:** cambia la difficoltà di tutto il gioco, quindi vanno rifatte le simulazioni. I salvataggi già fatti hanno livelli diversi per eroe e vanno convertiti.
- Conviene farlo insieme al critico, per tarare la difficoltà una volta sola, e prima della scheda eroe del menu.

## [ ] Rivedere la passiva di Esau, Ho Contato

Deve svelare la Difesa del nemico dopo due turni di Esau, e dargli +1 a colpire fino a fine battaglia.

- **Controllato:** negli scontri di gruppo si attiva al secondo turno se Esau attacca senza abbattere nessuno, o se sta in guardia.
- **Difetto trovato:** se Esau abbatte il suo bersaglio, quel turno non viene contato. Con un nemico abbattuto si attiva al terzo turno, con due al quarto. In `src/core/battle.ts`, `study()` si ferma se il bersaglio del momento è a terra, anche se altri nemici sono in piedi.
- **Da fare:** contare il turno finché resta un nemico in piedi, con un test in `tests/skirmish.test.ts`.
- **Da controllare:** il segnale a schermo quando si attiva, la veglia di Esau al falò, il cambio di eroe nei duelli. Da decidere con l'utente se due turni sono il tempo giusto.

## [ ] Aggiungere cutscene dove servono

Brevi scene e passaggi nei momenti importanti. Primo esempio, chiesto dall'utente: a fine combattimento lo schermo sfuma in nero, poi si torna alla mappa.

- **Da scegliere con l'utente:** gli altri momenti. Proposte: inizio della partita, incontro e sconfitta dei capi, apertura della Porta di Pietra, arrivo alla torre, finali.
- Devono essere brevi e si devono poter saltare. Con le animazioni ridotte attive, il passaggio è immediato.

## [ ] Novizi che si allenano nella caserma

Aggiungere qualche novizio nella caserma di Broumotto. Si allenano camminando per la stanza e non attaccano il gruppo: nessuno scontro se li si incrocia o li si tocca.

- **Oggi** nella stanza c'è solo Broumotto (`src/data/interiors/east.ts`).
- Per il movimento si può partire dalla ronda di Pastoperlupi (`src/scenes/map/cave.ts`).
- Non devono bloccare la porta, il passaggio o Broumotto, nemmeno in una stanza così piccola.
- **Da decidere con l'utente:** quanti sono, se parlano quando li si interroga, se sono gli stessi che combattono con Broumotto e dove finiscono dopo la sua sconfitta.
- Il test `tests/interiors-east.test.ts` elenca chi c'è nella stanza e va aggiornato.

## [ ] Risveglio da Nonna Ortica dopo una sconfitta

Quando tutto il gruppo cade, si ricompare davanti a Nonna Ortica, che dice qualcosa sull'averli curati. Il narratore dice qualcosa sul libro, per esempio che le pagine scorrono all'indietro.

- **Ordine proposto:** schermo che sfuma in nero, battuta del narratore sulle pagine, risveglio davanti a Ortica, battuta di Ortica.
- Oggi ci si risveglia già da lei, curati e con il 10% di monete in meno (`defeat()` in `src/scenes/MapScene.ts`). Le regole non cambiano.
- Servono più battute, a rotazione: chi perde spesso non deve rileggere sempre la stessa.
- **Gli altri risvegli restano dove sono**, con battute del narratore anche lì: nel prologo, prima di conoscere Ortica, e nella prigione della caverna, dove poi parla Pastoperlupi (`CAVE_DEFEAT` in `src/data/caveLines.ts`).
- **Da decidere con l'utente:** i testi.
- Da fare insieme a «Più narratore» e «Aggiungere cutscene dove servono».

## [ ] Cornice: il Cantastorie nel bar

- **Scena iniziale:** in un bar, qualcuno di misterioso racconta una storia, che è questa. Da lì comincia il gioco.
- **Scena finale:** dopo il finale si torna nel bar.
- **Deciso:** chi racconta è il narratore del gioco, cioè il Cantastorie. Non ha un volto preciso e non si scopre chi è: potrebbe essere un ubriacone, un bardo o un fannullone al bar.
- **Proposta per il disegno:** di spalle o in ombra, col viso mai visibile. Gli altri nel bar possono dire di lui cose diverse, senza che nessuna sia confermata.
- La stessa cornice può aprire e chiudere ogni capitolo della serie.
- **Da decidere con l'utente:** chi lo ascolta, i testi, se la scena finale cambia secondo il finale ottenuto e se lascia un aggancio al capitolo dopo.
- La scena iniziale parte solo con «Nuova partita», e si deve poter saltare.
- Servono disegni nuovi: l'interno del bar, chi racconta e chi ascolta. I finali di oggi sono in `src/scenes/EndingScene.ts`.
- Da fare prima di «Più narratore»: il tono della voce nasce qui.

## [ ] Solo se si pubblica: nomi presi da altri e controllo del titolo

Da fare **solo se l'utente decide di pubblicare davvero**. Fino ad allora non blocca la M_alpha.

- **Nomi di Dungeons & Dragons:** cambiare «Marchi Rossi» e «Il gigante addormentato», tra gli oggetti del sentiero, nei testi e in `docs/`.
- **Repository:** il nome contiene «Pokemon» e «Phandalin».
- **Titolo:** cercare «Cantastorie» in TMview (classi 9, 28 e 41) e sentire la comunità «I Cantastorie» di itch.io.
- **Il resto:** rileggere nomi, testi e immagini in cerca di altro materiale non originale.
