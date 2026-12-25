# Avanzamento

Stato della [ROADMAP](ROADMAP.md) «Due autori, una pagina». Lo aggiorna solo il master, alla fine di ogni ondata. Lo stato dei singoli task è in [tasks.json](tasks.json).

**Chi riprende il lavoro** legge, nell'ordine: questo file, `node tools/tasks.mjs pronti`, `git log`, ROADMAP sezione 5.

## Adesso

La roadmap è **approvata** (25 dicembre 2026), M_alpha esclusa. Il lavoro è sul ramo `roadmap/due-autori`. Ondate 1, 2 e 3 fatte (la 2 e la 3 lanciate insieme: dipendenze già fatte, nessun file in comune). In corso T24.

## Ondate

| Ondata | Task | Stato | Commit |
|---|---|---|---|
| 1 | T01 | fatto | merge di `c22e26a` |
| 2 | T10, T11, T20, T21, T30 | fatto | fino a `91595c0` |
| 3 | T22, T23, T25, T31 | fatto | fino a `91595c0` |
| 4 | T24 | in corso | |
| 5 | T40 | da fare | |
| 6 | T41 | da fare | |
| M_alpha | A1-A5 | **ferma**: serve l'approvazione dell'utente e nessun todo aperto | |

Un'ondata è fatta solo con tipi, test e build verdi e il gioco provato in browser.

## Agenti attivi

| Task | Ramo | Commit di partenza | Note |
|---|---|---|---|
| T24 | `worktree-agent-*` | `91595c0` | un sotto-agente Opus |

## Decisioni prese in autonomia

- **T30, `tests/story.test.ts`:** vietava la parola «bianca» in ogni battuta di Bandecus. Ora la permette solo dove la pagina si apre davanti a lui (`DRAGON_LINES.fight`, `HAND_OVER`). File aggiunto ai permessi di T30.
- **T30, racconto della battaglia:** dopo «È ancora bianca, e la penna è vostra» la riga seguente ripeteva «È bianca. Lo è sempre stata.»: tolte quelle due frasi, resta «Il finale lo scrive chi ce l'ha in mano.» La roadmap diceva di tenere le tre righe.
- **T30, Esau a terra:** Bandecus rispondeva a una battuta che non c'era. In quel caso chiude con «Nessuna obiezione? Datemela.»
- **T30:** «Soprattutto.» è diventato «Voi soprattutto.», così regge anche con Ludo a terra.

- **T31, «Inganna» senza registro:** se il drago sa già che la pagina è bianca e il registro manca, il sottomenu ha tre voci spente e si esce con «Indietro». È la tabella alla lettera.
- **T31, saluto dopo la rivelazione:** ricaricando una partita in cui sa già che è bianca, Bandecus dice «Ancora voi...» invece di richiedere la pagina.
- **T25, lancia con la tutina:** «Manca solo il cavallo. / Manca ancora.» sostituisce la battuta di Sigrid, non si aggiunge. Se Ludo o Esau sono a terra torna Sigrid.
- **T25, risposte appese:** cadono le battute che rispondono a chi è a terra («Per una volta che leggi bene.», «Non più.»).

## Provato in browser

Con un pilota che manda tasti al gioco vero e ne accelera il tempo. «Aiuto» vuol dire nemici a 1 PF.

- **Caverna:** vittoria su Gozzo (con aiuto), pagina, orecchino con «'O tessssoro mio!», anello, strada indicata, uscita a piedi dal canale fino al ponte.
- **Mulino:** vasca asciutta vista in gioco; testi di fango (fuori e dentro) e pontile letti a schermo.
- **Finale:** consegna della pagina (a terra, buio con il testo leggibile, tutti in piedi, PF, Fatica e monete uguali), ritorno al menu, trucchi spenti, battaglia persa, risveglio, menu senza «Dategli la pagina». Battaglia vinta senza aiuto. Menu a cinque voci leggibile a 375 × 812.

## Non verificato

Ereditato dalla [roadmap precedente](docs/archivio/ultima-pagina/AVANZAMENTO.md):

- la difficoltà di goblin e Bandecus con una persona alla tastiera: è tarata solo con simulazioni;
- «Rimetti il cappotto» per la tutina, nel menu del gruppo.

## Da rivedere con l'utente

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
