# Roadmap: Conti in sospeso

Chiude i todo di [TODO.md](TODO.md) decisi con l'utente il 26 dicembre 2026. **Stato: approvata e avviata dall'utente il 26 dicembre 2026.**

Punto di partenza: `main`, 1037 test verdi. Le roadmap precedenti sono in [docs/archivio](docs/archivio/).

| File | A cosa serve |
|---|---|
| Questo | Decisioni, metodo e brief |
| [TODO.md](TODO.md) | Il dettaglio di ogni voce: testi approvati, cause, punti del codice. I brief ci rimandano |
| [tasks.json](tasks.json) | Dipendenze, ondate e file riservati a ogni task |
| [AVANZAMENTO.md](AVANZAMENTO.md) | A che punto siamo. Lo scrive solo il master |
| `tools/tasks.mjs` | Dice quali task sono pronti e se un ramo ha toccato file non suoi |

## 1. Decisioni dell'utente

| Tema | Decisione |
|---|---|
| Falò, sconfitta, erba alta | Restano come oggi |
| Nonna Ortica | Due tasti: **Riposa** (dà tutto) e **Acquista** (apre il negozio) |
| Pozzo | Bara di più se la posta è alta: 40, 50 e 60% per 5, 10 e 20 monete. Nessun salvataggio automatico e nessun limite: l'utente aveva vinto puntando sempre 20 |
| Salvataggi | Uno spazio solo, più un codice di testo per esportare e importare |
| Mossa di Ludo | Al posto di Tasche Altrui c'è **Dove Fa Male**: 1d8, 2 Fatica. Se colpisce, il suo prossimo attacco su quel nemico fa critico da 2 numeri prima |
| Registro | Sotto la lapide «TORNO SUBITO». Broumotto dà solo l'indovinello |
| Letture nelle case | Nove pezzi: Bandecus voleva fare l'autore, e gli abitanti gli hanno respinto i racconti. Lette tutte: +2 a Tratta |
| Goblin | Primo scontro con 2 soli Sgherri, PF × 1,1 e Potere +8. Secondo scontro e Gozzo come nella tabella di `TODO.md` |
| Capi | Entrano in scena sia i gregari di Madama Cocciniglia sia i rovi di Suor Gramigna |
| Porta di Pietra | Breve scena: l'incavo si accende |
| Sprite | Le varianti che mancano si ricavano dalle immagini dell'utente. Le giudica alla fine |
| Testi nuovi | Si scrivono in autonomia, l'utente li approva alla fine |
| Rami | Tutto su un ramo a parte. Merge su `main` solo dell'utente, nessun push |
| M_alpha | **Fuori.** Finiti i todo ci si ferma |

Le altre decisioni sono già in `TODO.md`. Resta fuori anche la voce «Solo se si pubblica».

## 2. Contratti

- **Boss degli oggetti.** `CultistPost` ha un campo facoltativo `relic?: HeroId` (lo aggiunge T06, lo usa T11). Chi ce l'ha, e i guardiani in `RELIC_SPOTS`, combattono al livello del gruppo più 4, calcolato all'inizio dello scontro.
- **Dove Fa Male.** In `Move` il campo `exposes?: number`. Lo stato vive nella battaglia, legato alla coppia Ludo-nemico: non si salva. Mosse e livelli non cambiano ordine.
- **Letture.** `src/data/books.ts` esporta `BOOKS`, nove voci: `{ id, map, title, read, bySigrid }`. `id` è l'id della casa. T30 aggiunge la casella. Letta: `lettura-<id>` in `opened`.
- **Partita finita.** `SavedGame` ha un campo facoltativo `finished?: true`. La versione del salvataggio non cambia: un campo che manca vuol dire «non finita».
- **Ponte.** Le righe si aggiungono solo in fondo a `CAMP_MAP`: nessuna coordinata esistente si sposta.

## 3. Ondate

| Ondata | Task | Contenuto |
|---|---|---|
| 0 | master | Ramo, controlli, misure di partenza |
| 1 | T01-T08 | Testi, Ludo, capi, riquadro, locanda, Ortica, caverna, letture |
| 2 | T10-T13 | Paura, oggetti personali, ponte, sprite |
| 3 | T20-T22 | Bersagli, registro, salvataggi e altri finali |
| 4 | T30-T31 | Letture nelle case, taratura |
| 5 | T40 | Documenti |
| 6 | T41 | Prova completa |

Un task parte appena sono fatti quelli da cui dipende, anche se l'ondata prima non è finita. Quanti sotto-agenti usare, e quanti insieme, lo decide il master.

## 4. Come lavora il master

Coordina, rivede, unisce. Scrive codice solo per i conflitti e per i task che riprende lui. Lavora in autonomia fino a T41, poi si ferma.

### 4.1 Avvio

1. Leggi questo file, `TODO.md`, `AVANZAMENTO.md`, `docs/09-tecnica.md` e le voci dei personaggi in `docs/12-dialoghi.md`.
2. Crea il ramo `roadmap/conti-in-sospeso` da `main` e fai commit di questa roadmap.
3. `npx tsc --noEmit`, `npx vitest run --dir tests`, `npm run build`, `node tools/tasks.mjs verifica`: tutto verde.
4. **Misure di partenza**, prima di ogni modifica: i casi di 6.1, scritti in `AVANZAMENTO.md`. Senza, T31 non ha un confronto.

### 4.2 Ogni task

1. `node tools/tasks.mjs pronti`. In `tasks.json` metti `in-corso` e fai commit: da lì quei file sono di quel task.
2. Un sotto-agente per task, nel suo worktree, con il modello indicato. Riceve il brief comune, il suo brief, la voce di `TODO.md` citata e il commit di partenza.
3. `node tools/tasks.mjs controlla T10 <ramo>`: file toccati fuori dal permesso.
4. Rivedi le differenze contro brief, contratti e regole dei testi. Se qualcosa non va, torna allo stesso agente.
5. Unisci un ramo alla volta, con tipi e test dopo ogni merge.
6. Prova in browser il tratto toccato, poi `npm run build`.
7. Stato `fatto`, riga in `AVANZAMENTO.md`, commit. Segna `[x]` la voce di `TODO.md` con una riga «Fatto: …». Togli il worktree unito.

### 4.3 Quando qualcosa non va

| Caso | Regola |
|---|---|
| A un agente serve un file non suo | Si ferma e lo scrive. Il master allarga il permesso in `tasks.json`, se nessun task in corso lo usa, oppure fa lui la modifica |
| Un test di un altro task si rompe per un cambio voluto | Come sopra: si aggiorna con un controllo equivalente, non si indebolisce |
| Conflitto nel merge | Lo risolve il master, tenendo il comportamento di entrambi |
| Dopo un merge i test si rompono | Si annulla il merge e il ramo torna all'agente con l'errore |
| Un task fallisce due volte | Lo riprende il master |
| Un task resta bloccato | Stato `bloccato`, motivo in `AVANZAMENTO.md`, si prosegue con ciò che non ne dipende |
| Manca una decisione | Si sceglie l'opzione più prudente, la si scrive in `AVANZAMENTO.md` e si va avanti |

**File del solo master:** `ROADMAP.md`, `AVANZAMENTO.md`, `tasks.json`, `TODO.md`, `.gitignore`, `package.json`, `package-lock.json`. `README.md` e `docs/` li toccano solo T40 e T41.

### 4.4 Regole fisse

- Nessun merge su `main`, nessun push, nessun comando su server remoti.
- Commit solo su percorsi espliciti, mai `git add -A`.
- `img/eroi_nuovi/` e `img/nemici_nuovi/` non sono in git: nei worktree non ci sono. Si leggono dalla cartella principale, con il percorso assoluto, e non si modificano.
- Se la sessione si interrompe, chi riprende parte da `AVANZAMENTO.md`, `node tools/tasks.mjs pronti` e `git log`.

## 5. Brief comune

> **Progetto.** «Cantastorie: La pagina perduta», gioco di ruolo 2D per browser: TypeScript strict, Phaser 4, Vite, Vitest. Testi e commenti in italiano, nomi nel codice in inglese. Cupo ma ironico.
>
> **Per prima cosa** controlla che il tuo ramo parta dal commit indicato dal master. Poi leggi il tuo brief, la voce di `TODO.md` citata, la sezione 2 di `ROADMAP.md` e `docs/09-tecnica.md`. Per i testi anche `docs/12-dialoghi.md`, «Voci»; per i disegni `docs/13-stile.md`.
>
> **Regole.**
> - Modifica solo i file che `tasks.json` assegna al tuo task: vale quell'elenco, non il brief. Se ne serve un altro, fermati e scrivilo nel rapporto.
> - `core/` ed `engine/` non importano Phaser. `engine/` non importa da `core/`, `data/`, `scenes/`.
> - Al giocatore non si mostrano mai difficoltà, soglie, probabilità o conseguenze nascoste.
> - I testi approvati in `TODO.md` si copiano alla lettera.
> - Ludo parla poco ma punge, soprattutto con Axel, mai «Mh». Esau è preciso e letterale, e la battuta non è mai sul suo essere autistico. Sigrid non ammette di non saper leggere. Axel ringrazia sempre. Solo i goblin parlano storto. Il Cantastorie racconta al passato.
> - Chi è a terra o non è nel gruppo tace: nessun fatto necessario affidato a un eroe solo.
> - Una riga di dialogo sta in 150 caratteri e usa solo i caratteri di `src/ui/glyphs.ts`.
> - Le scene nuove si saltano con A o B. Con le animazioni ridotte non si muove nulla, e il risultato è lo stesso.
> - I salvataggi vecchi continuano a funzionare.
> - Non indebolire un test per farlo passare. Se il comportamento cambia apposta, aggiornalo con un controllo equivalente.
>
> **Prima di consegnare:** `npx tsc --noEmit` e `npx vitest run --dir tests` verdi, un solo commit sul tuo ramo. Nel rapporto: cosa hai fatto, cosa non hai verificato, dubbi, testi nuovi parola per parola.

## 6. Brief dei task

Tra «virgolette» il titolo della voce di `TODO.md` da leggere.

### Ondata 1

**T01 · Testi già approvati e pozzo** · Sonnet
- **Voci:** «La lapide dei Borgia quando guida Sigrid», «Cambiare una battuta del Cantastorie dopo una sconfitta», «La voce sul sentiero parla della storia», la parte alla locanda di «Dopo Gozzo», «Il pozzo bara di più».
- **Fai:** i testi alla lettera. Il pozzo, quando perderebbe, bara nel 40, 50 e 60% dei casi per 5, 10 e 20 monete.
- **Controlla:** nella lapide con Sigrid in testa la risposta di Esau regge anche se manca qualcuno; nessun altro testo scritto ha lo stesso problema. Quelli fuori dai tuoi file vanno nel rapporto.
- **Test:** frequenza del barare per ogni posta; la lapide con ogni eroe in testa e con chi è a terra.

**T02 · Dove Fa Male e frasi della veglia** · Opus
- **Voci:** «Cambiare una mossa di Ludo», «Il vantaggio della veglia va ricordato».
- **Mossa:** sostituisce Tasche Altrui, sempre al livello 5. 2 Fatica, 1d8, acciaio, da vicino. Se colpisce, il prossimo attacco di Ludo contro quel nemico fa critico da 2 numeri prima: Lama Curva e Freccia dal Nulla da 17, Colpo Basso da 18, da nascosto da 16. Si consuma con quell'attacco, anche se manca, e finisce con la battaglia. Usarla di nuovo non somma: consuma il vantaggio e, se colpisce, lo ridà.
- **Si vede:** uno stato sul nemico, come gli altri. Nota senza numeri del dado, per esempio «Il prossimo colpo di Ludo fa critico più spesso.»
- **Togli** furto e calo di Potere solo se nessun altro li usa. Suono ed effetto nuovi, legati al nome della mossa.
- **Veglia:** una frase del Cantastorie a inizio scontro per ognuna delle quattro, nei duelli e nei gruppi, al passato. Quella di Axel è già scritta. Il vantaggio vale anche contro Bandecus.
- **Test:** soglie di critico con e senza vantaggio, con e senza arco, nascosto e no; consumo; due nemici diversi nel gruppo; le quattro frasi, una volta sola.

**T03 · Scene dei capi** · Opus
- **Voci:** «Risparmiare un capo», «Controllare l'animazione del sigillo», «Madama Cocciniglia», «Niente zoom sul capo dopo lo scontro».
- **Gregari:** scelto «Combatti», i tre di Cocciniglia entrano dalla porta della sartoria e si mettono ai lati. I tre rovi di Gramigna spuntano dal pavimento tra i sarcofagi. Finito lo scontro non restano.
- **Sigillo:** prova dal vivo i tre capi, in ordini diversi, con i dialoghi letti e saltati. Se non parte, correggi la causa.
- **Incavo:** dopo la battuta del Cantastorie l'inquadratura va sulla Porta di Pietra, l'incavo si accende con il suo suono, si torna al gruppo. Il capo sta in un interno e la porta fuori: mostrare la porta non deve cambiare posizione, risveglio, zona o musica, né rifare il salvataggio dal posto sbagliato.
- **Accettazione:** provato in browser per tutti e tre; ricaricando subito dopo ci si ritrova dove si era.

**T04 · Riquadro dell'eroe insieme al menu** · Sonnet
- **Voce:** «Scontri di gruppo: il riquadro dell'eroe insieme al menu».
- **Accettazione:** immagini a 1280 × 720, 375 × 812 e 812 × 375, con quattro nemici e quattro eroi: il riquadro non copre ordine dei turni, barre e freccia, nemmeno scegliendo mossa, bersaglio e oggetto. I duelli non cambiano.

**T05 · Nero alla locanda** · Sonnet
- **Voce:** «Finale alla locanda: un attimo di nero».
- **Test:** premere avanti durante il nero non salta la frase dopo; il tasto Menu porta sempre in fondo.

**T06 · Nonna Ortica, veglia e risveglio** · Opus
- **Voci:** «Rivedere il menu di Nonna Ortica», «Dopo una sconfitta ci si sveglia davanti a Nonna Ortica», «Falò: la veglia prima di dormire».
- **Menu:** dopo il saluto, **Riposa** (PF pieni, Fatica a zero, chi è a terra si rialza, partita salvata: quello che oggi succede da solo) e **Acquista** (il negozio). Con il gruppo al completo c'è anche «Chiedi del libro», come terza voce. «Indietro» dal negozio torna qui.
- **Monete:** si leggono una volta sola nel menu, non più in fondo a ogni oggetto.
- **Primo incontro:** la prima volta cura e salva da sola come oggi, poi apre il menu.
- **Risveglio:** nella casella davanti a lei, (5,4) nella sua mappa, rivolti verso di lei. PF e Fatica come oggi. Chi ha salvato con il punto vecchio prende quello nuovo.
- **Falò:** ordine della voce. Restano illimitati.
- **Contratto:** aggiungi `relic?: HeroId` a `CultistPost`, senza usarlo.
- **Test:** menu con gruppo parziale e completo; salvataggio vecchio; falò con un eroe a terra, senza veglia scelta e con veglie finite.

**T07 · Caverna** · Opus
- **Voci:** «Caverna: la piena scende dall'alto», «Caverna: senza oggetti anche sulla mappa», «Caverna: due scontri più Gozzo», la camminata di «Dopo Gozzo».
- **Numeri:** quelli approvati nella tabella della voce. Dopo T10 e T20 li rimisura T31.
- **Primo scontro:** restano due guardie, e una tappa il cunicolo in (14,17). Il test della pentola del Corazzato passa a `goblin-2`.
- **Salvataggi:** chi è legato, chi è tra il secondo e il terzo scontro, chi ha già vinto il terzo.
- **Accettazione:** in browser, dalla piena all'uscita. Mani vuote dopo la piena e oggetti di nuovo in mano dopo le casse, anche ricaricando in mezzo e con Esau in tutina. Pastoperlupi non passa sopra a nessuno.

**T08 · Le nove letture** · Opus
- **Voce:** «Qualcosa da scoprire dentro le case».
- **Fai:** solo `src/data/books.ts`. Nove testi brevi, ognuno di chi abitava lì e con la sua voce: 3-5 righe tra lettere, registri, diari, ricevute. Ogni testo vale da solo come battuta e contiene un pezzo.
- **Filo:** anni prima di prendere il libro, un certo «B.» mandava i suoi racconti agli abitanti di Rovoscuro. Glieli hanno respinti con cortesia, uno dopo l'altro. Le storie finivano sempre allo stesso modo: morivano tutti. Nessun testo dice «Bandecus»: ci si arriva mettendoli insieme.
- **Con Sigrid in testa** (`bySigrid`): legge a modo suo, e un compagno in piedi dice il contenuto.
- **Altri due testi:** lo scambio tra gli eroi quando si legge l'ultimo pezzo, e la riga che si aggiunge a Tratta. Fanno capire che ora si sa come parlargli, senza nominare vantaggi.
- **Non contraddire** `docs/03-storia.md`: il libro è di F.K. Cola, Bandecus lo ha da tre anni, l'ultima pagina è bianca e non lo si anticipa.

### Ondata 2

**T10 · La paura fa esitare** · Opus
- **Voce:** «Rivedere lo spavento di Esau».
- **Partenza:** un nemico spaventato perde il turno 3 volte su 10, e il malus a colpire scende da 3 a 2. Per i capi e Bandecus 15%. Mai due esitazioni di fila per lo stesso nemico.
- **Quello Dietro di Me** resta l'unico modo sicuro di far saltare un turno. Un turno già annunciato (Soffio, Carica) non si perde: lì vale solo il malus.
- **Eroi:** quando sono loro ad avere paura resta il -3 di oggi, senza esitare.
- **Testi:** una battuta per tipo di nemico o poche comuni, a rotazione. Le note delle mosse non dicono quanto spesso.
- **Test:** `tests/fear.test.ts`, con tutte le regole qui sopra, nei duelli e nei gruppi.

**T11 · Oggetti personali e loro boss** · Opus
- **Voce:** «Oggetti personali: ognuno ha il suo boss», con i luoghi e i nemici decisi lì.
- **Fai:** livello del gruppo più 4 per tutti e quattro, oggetti di Axel ed Esau legati alla vittoria, arco di Ludo nella casa del frutteto, zelota dentro la tintoria.
- **Provare a prendere l'oggetto** con il guardiano ancora in piedi fa partire il suo scontro.
- **Test:** ogni oggetto senza vittoria, con Fuga e con vittoria; chi ha già battuto lo zelota o l'avvelenatrice in una partita salvata; chi ha già l'arco; ogni guardiano e oggetto raggiungibile e non sopra un arredo.

**T12 · Il ponte del prologo** · Opus
- **Voce:** «Prologo: il ponte da cui non si va via».
- **Fai:** strada e ponte a sud della partenza, ben visibili dal punto iniziale. In fondo dissolvenza e rientro dallo stesso ponte, verso nord. Tre battute approvate, una volta l'una, al singolare se l'eroe è solo; poi in silenzio.
- **Accettazione:** nessuna coordinata esistente si sposta; tenendo premuto il tasto non si torna a girare da soli; dopo una ricarica le battute già dette non tornano. Vale per tutta la partita, anche dopo il prologo.

**T13 · Sprite nuovi degli eroi** · Opus
- **Voce:** «Nuovi sprite per gli eroi».
- **Ricava** le varianti che mancano sulla griglia di 64 quadretti: Axel e Sigrid senza oggetto, Ludo ed Esau con l'oggetto, Esau con la tutina, con e senza teschio. Si cambia solo l'oggetto, e la mano o il fondo che scopre. I disegni di oggi, in `src/art/heroArt.ts` e `img/eroi/`, dicono forma e posizione. Salvale in `img/eroi_ricavati/`, con lo strumento che le rifà.
- **Importa** insieme ai nemici: le voci dei nemici in `src/art/imported.ts` devono restare identiche.
- **Tutto o niente:** un eroe passa agli sprite nuovi solo se tutte le sue varianti sono dello stesso livello. Altrimenti resta com'è, e lo si scrive.
- **Accettazione:** foglio con le varianti prima e dopo, a misura reale e ingrandite; ogni mossa parte dal punto giusto; ritratti nell'ordine dei turni e scheda dell'eroe a posto; sulla mappa si riconoscono ancora.

### Ondata 3

**T20 · Bersagli secondo il carattere** · Opus
- **Voce:** «Rivedere come attaccano gli avversari», con la tabella approvata.
- **Partenza:** il carattere decide 7 volte su 10, il resto è a caso come oggi. Le eccezioni di oggi (mira, avvinghiato, nascosto) vengono prima.
- **Completa la tabella:**

| Nemico | Chi colpisce |
|---|---|
| Spinello | Chi lo ha appena colpito da vicino |
| Sporone | Chi non ha ancora uno stato |
| Sgherro | Lo stesso eroe colpito dal goblin prima di lui |
| Corazzato | Chi lo ha appena colpito |
| Gozzo | A caso: non si mette d'accordo con sé stesso |
| Bandecus | Come oggi |

- **Broumotto:** il bersaglio scelto da lui vale per tutti i novizi fino al suo turno dopo. Una sua battuta lo fa capire.
- **Duelli:** invariati.
- **Test:** ogni riga delle due tabelle; bersaglio caduto o nascosto; nessun eroe può essere bersagliato con certezza per tutto lo scontro.

**T21 · Il registro sotto la lapide** · Sonnet
- **Voce:** «Rivedere l'indizio e il nascondiglio del registro».
- **Nascondiglio:** la lapide in (26,2), in cima al cimitero, oggi già «TORNO SUBITO». Le altre cinque con lo stesso testo prendono un altro epitaffio: deve essercene una sola.
- **Indizio di Broumotto:** «Qualcuno ruba sulle paghe dei miei ragazzi. Il contabile è uscito col registro.» / «Ha lasciato scritto che tornava subito. Tre anni fa.» Poi una battuta di Ludo che non spiega.
- **Alla lapide:** si legge l'epitaffio, si nota la terra smossa, si trova il registro. Funziona anche prima di Broumotto e con Sigrid in testa.
- **Allinea:** `LEDGER_LINES`, la battuta di Esau a Madama Cocciniglia, il terzo tino, che torna un tino qualsiasi. Il cartello dei tini resta.
- **Salvataggi:** chi ha già il registro lo tiene, e la lapide non lo ridà.

**T22 · Codice di salvataggio e altri finali** · Opus
- **Voci:** «Gestire i salvataggi», «A partita finita, Continua diventa Prova altri finali», «Dategli la pagina».
- **Codice:** al titolo, voce «Codice»: esporta (testo in un riquadro e tasto Copia) e importa (si incolla). Testo in una riga sola, con un controllo contro gli errori di copia. Passa da `decodeSave`, quindi legge anche le versioni vecchie. Prima di sostituire una partita chiede conferma. Un codice rovinato lascia tutto com'è e lo dice.
- **Mentre si scrive** nel riquadro i tasti non comandano il gioco. Funziona da telefono, e se gli appunti non sono permessi il testo si può selezionare.
- **Altri finali:** la partita si fotografa arrivando davanti a Bandecus, prima di ogni scelta, e si scrive solo a finale raggiunto, con `finished`. Alla scrittura si riaprono le strade già tentate, si toglie ciò che il drago sa della pagina e la pagina torna consegnabile. Salvare di nuovo toglie `finished`.
- **Testo alla locanda:** «Il salvataggio è fermo a prima di questo finale» non è più vero: va riscritto senza dire quanti finali ci sono.
- **Consegna:** si rialzano al buio, come nella voce.
- **Test:** andata e ritorno del codice, spazi e a capo aggiunti incollando, codice tagliato; finale raggiunto dopo una trattativa fallita e una sconfitta; browser chiuso prima del finale; spazio di salvataggio negato.

### Ondata 4

**T30 · Le letture nelle case** · Opus
- **Voce:** «Qualcosa da scoprire dentro le case».
- **Fai:** una lettura per casa, in una casella raggiungibile, con un arredo adatto e senza prendere il posto di un bottino. Si rilegge quando si vuole. Letta la nona, lo scambio di T08, una volta sola.
- **Vantaggio:** +2 a Tratta con tutte e nove, in `treatBonus`. A Inganna niente. In Tratta la riga di T08, solo con tutte e nove. Nessun conteggio visibile.
- **Se Sigrid è l'unica in piedi** la lettura non conta, e si può rifare.
- **Test:** nove case, nove letture; nessuna si può perdere; bonus con otto e con nove; `parleyTarget` non cambia; il finale resta raggiungibile senza.

**T31 · Taratura** · Opus
- **Fai:** rimisura i casi di 6.1 e correggi con i numeri, non con le regole. Prima PF e Potere dei gregari, poi dei capi, per ultime le quote di esitazione e di carattere, che possono muoversi tra 20 e 35% e tra 50 e 80%.
- **Obiettivi:** quelli di 6.1. Tra due valori che li rispettano si sceglie il più teso.
- **Consegna:** tabella prima e dopo, per `AVANZAMENTO.md` e `docs/05-combattimento.md`.

### 6.1 Misure

Con `tests/simulator.ts` e `tests/groupSimulator.ts`, almeno 1000 scontri per caso. Due modi di giocare: colpi divisi a caso senza infusi, e gioco attento con tre infusi. Gruppo riposato, e gruppo a metà PF e metà Fatica.

| Caso | Obiettivo a gruppo riposato (a caso / attento) |
|---|---|
| Cocciniglia, Broumotto e Gramigna ai livelli 6, 8 e 10 | Entro 5 punti dalle misure di partenza |
| Bandecus, gruppo a 10, 11 e 12 | Entro 5 punti dalle misure di partenza |
| Primo scontro coi goblin, livello 10, senza oggetti | Numeri fissati dall'utente: si misura e non si tocca. Oggi 100 / 100% |
| Secondo scontro, livello 10 | 86-93 / 95-99% |
| Gozzo, livello 10 | 66-74 / 85-91% |
| Guardiani degli oggetti, livelli 5, 7 e 9, gruppo +4 | In quattro a metà PF e Fatica almeno 85% |
| Duelli contro creature e cultisti | Entro 5 punti dalle misure di partenza |

- **Esperienza:** con uno scontro e un Corazzato in meno nella caverna, chi segue la strada normale deve arrivare a Bandecus allo stesso livello di oggi. Se non succede, i punti mancanti vanno al secondo scontro e a Gozzo.
- **Gruppo stanco:** si misura e si scrive, senza obiettivo, tranne per i guardiani. I due falò della caverna restano dove sono.

### Ondate 5 e 6

**T40 · Documenti** · Sonnet
- **Fai:** allinea `README.md` e `docs/` al gioco: mosse, paura, bersagli, mappa, nemici, dialoghi nuovi, salvataggi. Le decisioni nuove vanno in `docs/02-decisioni.md` da D89 in poi; quelle superate si segnano, non si cancellano.
- **Accettazione:** nessuna frase smentita dal codice.

**T41 · Prova completa** · Opus
- **Fai:** una partita intera dal prologo a un finale, poi «Prova altri finali» e gli altri esiti. Salvataggi delle versioni 1-4, presi prima di questa roadmap. Esportazione e importazione. Telefono (375 × 812 e 812 × 375), movimento ridotto, Sigrid in testa. Correzioni comprese.
- **Accettazione:** nessun errore in console, nessun blocco. In `AVANZAMENTO.md` ciò che è stato provato, con quali aiuti, e ciò che non è verificato.

## 7. Fine

Con T41 fatto il master si ferma e consegna all'utente:

1. i testi nuovi da approvare, task per task;
2. il foglio degli sprite, eroe per eroe;
3. la tabella della difficoltà, prima e dopo;
4. le decisioni prese da solo e ciò che non è verificato;
5. la scelta sul merge. La M_alpha resta da approvare a parte: i brief sono nella [roadmap archiviata](docs/archivio/due-autori/ROADMAP.md#7-m_alpha).
