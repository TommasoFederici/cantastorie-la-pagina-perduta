# Avanzamento

Stato della [ROADMAP](ROADMAP.md) «Due autori, una pagina». Lo aggiorna solo il master, alla fine di ogni ondata. Lo stato dei singoli task è in [tasks.json](tasks.json).

**Chi riprende il lavoro** legge, nell'ordine: questo file, `node tools/tasks.mjs pronti`, `git log`, ROADMAP sezione 5.

## Adesso

**Roadmap finita: T01-T43 fatti** (25 dicembre 2026), sul ramo `roadmap/due-autori`, non unito a `main` né pubblicato. Il lavoro è fermo prima della M_alpha, che aspetta l'approvazione dell'utente.

## Ondate

| Ondata | Task | Stato | Commit |
|---|---|---|---|
| 1 | T01 | fatto | merge di `c22e26a` |
| 2 | T10, T11, T20, T21, T30 | fatto | fino a `91595c0` |
| 3 | T22, T23, T25, T31 | fatto | fino a `91595c0` |
| 4 | T24 | fatto | `7044b94` |
| 5 | T40 | fatto | merge di `5de050d` |
| 6 | T41, T42, T43 | fatto | `7231a4a`, `b3d4da2`, `632794d` |
| M_alpha | A1-A5 | **ferma**: serve l'approvazione dell'utente e nessun todo aperto | |

Un'ondata è fatta solo con tipi, test e build verdi e il gioco provato in browser.

## Agenti attivi

Nessuno.

## Decisioni prese in autonomia

- **T30, `tests/story.test.ts`:** vietava la parola «bianca» in ogni battuta di Bandecus. Ora la permette solo dove la pagina si apre davanti a lui (`DRAGON_LINES.fight`, `HAND_OVER`). File aggiunto ai permessi di T30.
- **T30, racconto della battaglia:** dopo «È ancora bianca, e la penna è vostra» la riga seguente ripeteva «È bianca. Lo è sempre stata.»: tolte quelle due frasi, resta «Il finale lo scrive chi ce l'ha in mano.» La roadmap diceva di tenere le tre righe.
- **T30, Esau a terra:** Bandecus rispondeva a una battuta che non c'era. In quel caso chiude con «Nessuna obiezione? Datemela.»
- **T30:** «Soprattutto.» è diventato «Voi soprattutto.», così regge anche con Ludo a terra.

- **T31, «Inganna» senza registro:** se il drago sa già che la pagina è bianca e il registro manca, il sottomenu ha tre voci spente e si esce con «Indietro». È la tabella alla lettera.
- **T31, saluto dopo la rivelazione:** ricaricando una partita in cui sa già che è bianca, Bandecus dice «Ancora voi...» invece di richiedere la pagina.
- **T25, lancia con la tutina:** «Manca solo il cavallo. / Manca ancora.» sostituisce la battuta di Sigrid, non si aggiunge. Se Ludo o Esau sono a terra torna Sigrid.
- **T25, risposte appese:** cadono le battute che rispondono a chi è a terra («Per una volta che leggi bene.», «Non più.»).
- **T24, falò in cima:** riposo e veglia come quello del cortile, e conserva il suo nome nei salvataggi (`51,9`): una veglia già fatta non si ripete. Non è un punto di risveglio, come nessun falò: chi perde da Bandecus riparte da Nonna Ortica e rifà la salita.
- **T24, pagina alla luce:** non parte se Bandecus sa già che è bianca (partite vecchie), perché «Il drago non lo sa» sarebbe falso.
- **T24, posizione sul sentiero senza pagina:** aprendo un salvataggio così, la voce narrante rimanda subito alla Porta.
- **T24, tasto premuto:** dopo la voce narrante il tasto rimasto giù non vale finché non lo si preme di nuovo.
- **T24, bosco oltre la Porta:** fa parte della Piazza del Pozzo. La zona «Cortile della Torre» non c'è più.

- **T43, torre:** tonda, 7 × 12 caselle, con torretta dal cono spezzato, corona crollata e stemma con l'occhio di drago. Dettagli scelti da noi: l'utente ha chiesto solo «torre senza stanza accanto» e «più elaborata».
- **T42, salvataggi sul sentiero:** chi ha salvato in una casella che non c'è più riparte dal suo punto di risveglio. Riguarda solo partite fatte su questo ramo.
- **T41, torre senza pagina:** un salvataggio vecchio dentro la torre senza l'ultima pagina riparte davanti alla Porta di Pietra.
- **Terreno più veloce:** il sentiero nuovo raddoppiava il tempo di disegno. Ora il rumore resta in memoria: tutte le mappe sono identiche pixel per pixel e il villaggio si disegna in metà tempo.
- **Sprite nuovi di Bandecus, dell'utente:** importati in battaglia, annoiato e offeso, e nel finale della biblioteca. I disegni hanno 64 quadretti per lato: l'importatore li porta a 104 × 92, la misura di prima. Soffio, respiro trattenuto e viso nell'ordine dei turni seguono la testa nuova. Sulla mappa e negli altri due finali resta il disegno di prima.

## Provato in browser

Con un pilota che manda tasti al gioco vero e ne accelera il tempo. «Aiuto» vuol dire nemici a 1 PF.

- **Caverna:** vittoria su Gozzo (con aiuto), pagina, orecchino con «'O tessssoro mio!», anello, strada indicata, uscita a piedi dal canale fino al ponte.
- **Mulino:** vasca asciutta vista in gioco; testi di fango (fuori e dentro) e pontile letti a schermo.
- **Finale:** consegna della pagina (a terra, buio con il testo leggibile, tutti in piedi, PF, Fatica e monete uguali), ritorno al menu, trucchi spenti, battaglia persa, risveglio, menu senza «Dategli la pagina». Battaglia vinta senza aiuto. Menu a cinque voci leggibile a 375 × 812.
- **Sentiero:** voce narrante due volte con ritorno davanti alla Porta; con la pagina, salita intera con i cinque oggetti, visione di Axel, pagina alla luce, ingresso nella torre. Da telefono (375 × 812) la strada si legge.
- **Sentiero, prove del sotto-agente in Edge:** tasto premuto, eroe solo, eroe a terra, ricarica con l'amuleto sparito, sconfitta vera da Bandecus, vecchio cortile nelle versioni 1, 2 e 3.

- **Partita intera (T41):** dal prologo a un finale, una sola e continua, senza aiuto, con Ludo alla guida, tre ricariche e i tre capi risparmiati. Fatta in Edge, prima dei disegni nuovi e della correzione al salvataggio.
- **Otto esiti:** tutti arrivano al finale e al titolo. La battaglia è vinta senza aiuto; gli altri sette hanno il dado fissato alto. Le strade fallite hanno il dado fissato basso e finiscono tutte in combattimento.
- **Consegna della pagina:** cinque squadre diverse, con eroi a terra e con la sola Sigrid in piedi.
- **Salvataggi 1, 2 e 3:** 22 casi, ricavati da un salvataggio di oggi e non da file d'epoca.
- **Movimento ridotto e telefono** (375 × 812 e 812 × 375, tocco emulato): voce, visioni, consegna, battaglia e menu a cinque voci.
- **Sentiero e torre nuovi:** voce narrante due volte senza la pagina; con la pagina, salita intera con cartelli, cinque oggetti, amuleto che sparisce, pagina alla luce, falò con la veglia, ingresso e uscita dalla torre. Anche a 375 × 812.
- **Bandecus nuovo:** battaglia vinta senza aiuto e battaglia persa, disegno annoiato e offeso, respiro trattenuto. Anche a 375 × 812.
- Nessun errore in console in nessuna prova.

## Non verificato

- un telefono vero, altri browser, il ritmo a velocità reale: le prove accelerano il tempo del gioco;
- la partita intera rifatta dopo T42 e T43: riprovati solo salita, torre e battaglia;
- una partita intera con una guida diversa da Ludo o con i capi cacciati.

Ereditato dalla [roadmap precedente](docs/archivio/ultima-pagina/AVANZAMENTO.md):

- la difficoltà di goblin e Bandecus con una persona alla tastiera: è tarata solo con simulazioni;
- «Rimetti il cappotto» per la tutina, nel menu del gruppo.

## Da rivedere con l'utente

**Disegni:** sentiero, torre e Bandecus nuovi approvati dall'utente il 25 dicembre 2026.

**Incongruenze lasciate com'erano**
- Lo sfondo di battaglia `drawBackdrop` mostra ancora la torre con il corpo basso.
- Nell'offerta «La parte migliore» si parla di «ultime sei pagine»; altrove ne manca una sola.
- «Il drago si ferma con la pagina a mezz'aria» può sembrare l'ultima pagina, ma è quella del suo libro.
- Il libro di Bandecus in battaglia ora è chiuso anche prima della mossa «Chiude il Libro».
- `docs/07-nemici.md` non descrive i goblin né Gozzo.

I testi nuovi, task per task. Qui solo quelli che non sono già alla lettera nella roadmap.

**T30, `src/data/finale.ts`**
- Incontro con Esau a terra: «Nessuna obiezione? Datemela.»
- Prima di combattere: «Voi soprattutto.»
- Racconto dell'offerta «racconto»: «…con il libro sotto un'ala, senza l'ultima pagina e senza salutare nessuno.»
- Racconto del finale falso: «Nessuno di voi ha fretta di riempirla.»

**T25, `src/data/trailLines.ts`**
- Dopo la visione: «{nome} non ha capito che cos'era. Ha il fiato corto e le mani che tremano.»
- Ludo alla guida, con Axel a terra: «Quando Axel si rialza, cammina dietro di me.»
- Insegna con Sigrid alla guida, Esau: «C'è scritto «Il Gigante Addormentato».»

**T30, `src/data/parley/treat.ts`**
- Terza domanda se sa già che è bianca: «La pagina torna davanti al drago. È sempre bianca.» / «Il finale è ancora da scrivere. Il mio è sempre quello: muoiono tutti.»
- Oro: «Con questo si paga un autore. Troverò F.K. Cola: il finale lo scriverà lui, e poi altre storie.» / fallita: «Il mio finale non è in vendita. Lo scrivo io: muoiono tutti.»
- Lettore: «Con qualcuno che mi legge non ho tempo di scrivere. La pagina tenetela voi.» / fallita: «Con letture così, tanto vale scrivere. Il finale è mio: muoiono tutti.»
- Racconto: «La pagina tenetela. Voglio sapere come la finite.» / fallita: «Un anno non lo aspetto. Il finale lo scrivo stasera: muoiono tutti.»
- Parte: «Nessuna. Accetto: scrivete voi. Me ne vado prima che scegliate gli aggettivi.» / fallita: «E ce n'è una anche migliore: l'autore. Il finale lo scrivo io: muoiono tutti.» e «Il drago chiude il libro, cerca l'inchiostro e si alza. Si combatte.»

**T30, `src/data/parley/trick.ts`**
- Finale falso, riuscito: «Della pagina si è già dimenticato. Resta a voi.»
- Rivelazione, riuscita: «Con F.K. Cola ho chiuso. Tenetevelo, il vostro libro: non ho più voglia neanche di scriverlo.»
- Registro, riuscito: «Parte senza chiedere della pagina. Resta a voi.»
