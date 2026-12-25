# Roadmap: Due autori, una pagina

**Stato: approvata dall'utente il 25 dicembre 2026**, da T01 a T41. La M_alpha resta esclusa e va approvata a parte.

Punto di partenza: ramo `roadmap/ultima-pagina`, 705 test verdi. La roadmap precedente è chiusa fino alla M5 e sta in [docs/archivio/ultima-pagina](docs/archivio/ultima-pagina/ROADMAP.md).

| File | A cosa serve |
|---|---|
| Questo | Cosa fare e perché |
| [AVANZAMENTO.md](AVANZAMENTO.md) | A che punto siamo. Lo scrive solo il master |
| [tasks.json](tasks.json) | Task, dipendenze, ondate e file riservati a ognuno |
| `tools/tasks.mjs` | Dice quali task sono pronti e se un ramo ha toccato file non suoi |
| [TODO.md](TODO.md) | Cose aperte fuori da questa roadmap |

**Indice:** [1. Decisioni](#1-decisioni) · [2. Obiettivi](#2-obiettivi) · [3. Contratti condivisi](#3-contratti-condivisi) · [4. Milestone e ondate](#4-milestone-e-ondate) · [5. Come lavora il master](#5-come-lavora-il-master) · [6. Brief dei task](#6-brief-dei-task) · [7. M_alpha](#7-m_alpha)

---

## 1. Decisioni

### Prese dall'utente

| Tema | Decisione |
|---|---|
| Bandecus | Combatte per scrivere lui il finale sulla pagina bianca |
| Consegnare la pagina | È una quarta scelta, con la scena di 2.1 |
| Mulino | La storia resta, l'acqua no |
| Tessssoro | Gozzo: «'O tessssoro mio!» Esau: «Quattro esse. Ne bastava una.» |
| Senza la pagina | Sul sentiero parla la voce narrante e i quattro tornano indietro |
| Torre | Oltre la Porta di Pietra c'è un sentiero a curve fino alla torre in cima alla collina, come nello sfondo di battaglia |
| Scala caverna-torre | **Tolta.** Dalla caverna si esce solo dal canale: dal sentiero devono passare tutti |
| Visioni dell'amuleto | Quelle scritte in 2.6 |
| Oggetti sul sentiero | Mantello dei Marchi Rossi, insegna del Gigante Addormentato, lancia da giostra, amuleto con l'occhio, zampa di coboldo |
| Rifinitura grafica | Diventa M_alpha, in fondo, solo su approvazione |
| Nomi dei luoghi | Todo aperto, fuori da questa roadmap |

### Assunzioni

| # | Assunzione |
|---|---|
| S1 | L'interno della torre (36 × 16) non cambia. Cambia solo come la si vede da fuori |
| S2 | Sul sentiero non ci sono scontri né erba alta. C'è il falò che oggi sta nel cortile |
| S3 | Gli oggetti del sentiero si guardano e basta: niente zaino, niente bonus. L'amuleto sparisce dopo la visione |
| S4 | Il nome «Mulino Sommerso» resta: i nomi si rivedono con il todo |
| S5 | Il fango del mulino non si attraversa, come l'acqua di oggi. Così percorsi e guardie non cambiano |
| S6 | Il salvataggio resta alla versione 3: bastano voci nuove in `opened` |
| S7 | I tre titoli, gli otto esiti, le tre immagini e tutti i numeri di battaglia e trattativa restano uguali |

---

## 2. Obiettivi

I testi qui sotto sono bozze: chi scrive può limarli, non cambiarne il senso. Le battute **decise** dall'utente si copiano tali e quali. Nessuna riga supera i 150 caratteri. Chi è a terra tace, quindi ogni fatto necessario lo dice il narratore.

### 2.1 Due autori, una pagina

**Oggi:** Bandecus vuole leggere la fine, gli eroi gliela portano, eppure si combatte.

**Atteso:** la pagina è bianca, e il finale lo scrive chi la tiene. Gli eroi vogliono salvare il villaggio. Bandecus ha già il suo finale: muoiono tutti.

**Prima: la pagina alla luce.** Una volta sola, sul sentiero, poco prima della cima (`pagina-bianca`).

> *In cima alla salita, dalle finestre della torre, scende abbastanza luce per leggere.*
> *La pagina si apre in quattro. Davanti è bianca. Dietro anche.*
> **Sigrid:** L'avevo detto.
> **Ludo:** Per una volta che leggi bene.
> *Ciò che è scritto nel Libro accade. Qui non è scritto niente: il finale lo decide chi lo scrive.*
> **Axel:** Allora lo scriviamo noi. Con garbo.
> **Esau:** Il drago non lo sa. Non è una bugia finché non lo chiede.

**L'incontro.** `DRAGON_LINES.before`:

> *Su un letto di offerte, un drago verde tiene aperto un libro con un'unghia. Non alza gli occhi.*
> **Bandecus:** Siete entrati dalla porta. I miei fedeli, in tre anni, non sono mai riusciti ad aprirla.
> **Bandecus:** E avete portato la mia ultima pagina. La sento da qui: sa di goblin.
> **Esau:** «Mia» non è esatto.
> **Bandecus:** Una precisazione. Non ne ricevevo una da decenni. Datemela.

**Le scelte.** Chi sa che la pagina è bianca si segna con `pagina-rivelata`.

| Scelta | Cosa succede | `pagina-rivelata` |
|---|---|---|
| Combatti | Gli dicono che è bianca e che la scrivono loro. Lui vuole la penna | Sì |
| Tratta | Lo scopre nella terza domanda. Se fallisce vuole scrivere lui il finale | Sì, alla terza domanda |
| Inganna | Come oggi | Solo se fallisce il finale falso |
| Dategli la pagina | La scena qui sotto. Poi si torna al menu | Sì |
| Non ancora | Come oggi | No |

Se `pagina-rivelata` c'è già:

- «Leggergli un finale falso» e «Rivelargli il finale» sono spenti: «Sa già che è bianca.» Il registro resta;
- «Dategli la pagina» non compare più;
- prima di combattere si usa la versione corta.

**Combatti:**

> *La pagina si apre davanti al drago. È bianca.*
> **Sigrid:** Il finale lo scriviamo noi.
> **Bandecus:** Bianca. Allora lo scrivo io. Ne ho uno pronto: muoiono tutti. È un classico.
> **Ludo:** Noi compresi?
> **Bandecus:** Soprattutto.
> *Il drago posa il libro. Per la prima volta in tre anni sembra sveglio.*

Versione corta, se lo sa già:

> **Bandecus:** La pagina. E la penna, già che ci siete.
> **Sigrid:** Vieni a prenderle.

**Tratta.** Le prime due domande restano. La terza diventa:

> *La pagina si apre sul libro. È bianca.*
> **Bandecus:** Dunque il finale è da scrivere. Il mio è pronto: muoiono tutti. È un classico.
> **Bandecus:** Voi che finale mi proponete?

Ogni offerta fallita dice perché si combatte: il finale vuole scriverlo lui. Ogni offerta riuscita dice, o lascia capire, che la pagina resta agli eroi. L'eccezione è l'oro: il finale lo scrive F.K. Cola, come oggi.

**Inganna.** I trucchi restano. «L'avete trovata» diventa «Volete leggermela voi», perché Bandecus sa già che ce l'hanno. Il finale falso e il registro falliti aggiungono il motivo:

> **Bandecus:** La pagina è bianca. La vedo da qui, in controluce. Allora il finale lo scrivo io.

> **Bandecus:** Il registro lo leggerò dopo. Prima la pagina.

**Dategli la pagina.** Descrizione nel menu: «È quello che ha chiesto.» Una volta sola (`pagina-consegnata`).

> *La pagina passa dalle vostre mani ai suoi artigli. La gira. La rigira. La annusa.*
> **Bandecus:** È bianca. Meglio: ho sempre voluto scrivere.
> *Intinge un'unghia nell'inchiostro.*
> **Bandecus:** «Morirono tutti.» Punto.
> *(tutti a terra, pausa, buio)*
> **Bandecus:** No. Frettoloso.
> *(luce)* *Qualcosa viene cancellato con cura. Vi rialzate.*
> **Esau:** Siamo morti per nove secondi.
> **Ludo:** Questa la riprendo io.
> *La pagina torna nel vostro zaino prima che il drago se ne accorga.*
> **Bandecus:** Restituitela. Ci stavo prendendo gusto.

PF, Fatica e chi è a terra restano identici a prima della scena.

**Racconto della battaglia vinta** (`TALES.battaglia`). La pagina bianca non è più una sorpresa:

> All'alba il libro è ancora aperto. L'ultima pagina torna al suo posto, e combacia. È ancora bianca, e la penna è vostra.

Le tre righe seguenti restano.

**Accettazione:**

- chi gioca capisce prima dello scontro perché si combatte, da ogni strada;
- gli otto esiti si raggiungono ancora;
- difficoltà e conseguenze non si vedono mai;
- la scena della consegna non cambia PF, Fatica, monete né fila.

### 2.2 'O tessssoro mio

Quando l'orecchino si stacca (`RING_FOUND`), subito dopo la riga di Gozzo. Battute **decise**:

> **Gozzo:** 'O tessssoro mio!
> **Esau:** Quattro esse. Ne bastava una.

### 2.3 Dalla caverna si esce dal canale

- Si toglie la scala in 42,5 della caverna: la casella diventa roccia e il passaggio sparisce.
- Dopo l'anello, il narratore indica la strada: «Si esce da dove si è entrati: giù lungo il letto del fiume, fino al canale.»
- **Accettazione:** vinto Gozzo, si raggiunge il canale a piedi. Nessuna mappa porta alla torre se non il sentiero.

### 2.4 Mulino asciutto

**Perché regge:** i goblin hanno chiuso la diga sotto il canale. Il canale si è seccato e il mulino, che era sommerso, si è svuotato. Restano il fango, il segno dell'acqua sui muri e la ruota ferma. L'acqua dietro la diga, nella caverna, resta.

| Dove | Oggi | Diventa |
|---|---|---|
| Vasca fuori e pozze dentro | Acqua `^` | Fango `N`: crepe, qualche asse, riga dell'acqua sui bordi |
| Ruota | Nell'acqua | Ferma nel fango |
| Cartello 79,31 | «...Il nuoto non era previsto.» | MULINO SOMMERSO. Pericolo: sei annegati su dieci. L'acqua se n'è andata, gli annegati no. |
| Cartello 82,46 | «...scivolare è gratis.» | PONTILE. Correre è vietato, scivolare è gratis. Per l'acqua, ripassare. |
| Balestriere | «Sott'acqua.» | Mi farà fare dieci giri del mulino. Nel fango. |
| Zelota | «È ANCHE SOTT'ACQUA» | IL MULINO È CHIUSO! ERA ANCHE SOTT'ACQUA, MA SOPRATTUTTO È CHIUSO! |
| Scaffale 79,37 | «L'unica cosa asciutta» | Un infuso. È l'unica cosa ancora umida del mulino. |
| Guardando il fango | - | Fango secco. Sul muro, il segno dell'acqua arriva più in alto di Ludo. |

- **Accettazione:** nessuna casella d'acqua fuori dalla caverna; nessun testo dà il mulino ancora allagato; guardie, casse e porta della caserma si raggiungono come prima.

### 2.5 La voce narrante

Chi varca la Porta di Pietra senza l'ultima pagina arriva sul sentiero. I quattro sono sparsi, non uno sopra l'altro.

1. Parla la **Voce narrante**: «Ehi... sì, dico a voi.»
2. I quattro saltellano e si guardano intorno, ognuno in una direzione.
3. **Voce narrante:** «Non potete andare da Bandecus senza l'ultima pagina. Non è così che è stato pensato il gioco!»
4. Si girano verso sud. Dissolvenza: sono davanti alla Porta di Pietra, lato villaggio.

Dalla seconda volta (`voce-sentiero`) salta il punto 1 e la battuta è: «Ancora voi. L'ultima pagina. Nella caverna, sotto il canale.» Il saltello resta.

- **Casi limite:** un eroe solo, un eroe a terra (non salta), chi tiene premuto il tasto.
- **Accettazione:** senza pagina non si fa un passo libero sul sentiero; con la pagina la voce non si sente mai.

### 2.6 Il sentiero della torre

**Oggi:** oltre la Porta c'è subito il cortile, con mastio e serre nella mappa esterna.

**Atteso:** oltre la Porta la strada entra nel bosco e porta a una mappa nuova, `sentiero`. Si sale a curve lungo la collina fino alla torre. Riferimento: la collina in `drawBackdrop` (`node tools/preview-art.mjs backdrop <file.png>`): una torre alta e rovinata in cima, finestre verdi, miasma sopra.

**Rivisto dall'utente dopo T24:** «sentiero e torre non sono bellissimi. Il sentiero è troppo regolare. La torre solo torre senza stanza accanto, e esteticamente più elaborata». Lo fanno T42 e T43, che superano il primo disegno di T20-T22.

| Cosa | Regola |
|---|---|
| Misura | Circa 34 × 46, da sud a nord |
| Percorso | Salita ondeggiante e naturale: curve morbide a gradini di una casella, tratti di lunghezza e inclinazione diverse, larghezza che varia (almeno 2 caselle), qualche slargo, scarpate irregolari. Percorso unico, tra 50 e 75 passi dall'ingresso alla porta: chi perde lo rifà |
| Partenza | Uno spiazzo di almeno 4 × 3, dove i quattro stanno affiancati |
| Cima | Spiazzo davanti alla torre, falò, cartello |
| Torre | Vista da fuori: 7 × 12, sola, senza corpo basso, porta a sud al centro. Più alta e più elaborata. Sempre aperta: chi arriva fin qui ha la pagina |
| Colore | Dal verde del villaggio al viola della collina, sempre più miasma |

**Cartelli.** In basso quello che oggi sta in 45,9, con lo stesso testo. Accanto alla porta: «SI RICEVE SOLO CON L'ULTIMA PAGINA. Gli altri lascino un'offerta e se stessi.»

**Mappa esterna.** Le righe 0-10 tra x 31 e 66 perdono torre, serre e cortile e diventano bosco. Restano le caselle di sentiero oltre la Porta, che portano a `sentiero`. La Porta di Pietra non cambia.

**Salvataggi.** Chi ha salvato, o si risveglia, nel vecchio cortile (`mondo`, x 31-66, y 0-10) riparte da 47,13, davanti alla Porta. Vale per le versioni 1, 2 e 3. Chi è dentro `torre` ci resta.

#### Oggetti lungo il percorso

Uno per tratto, sul bordo: non bloccano la strada. In ordine dal basso.

| Id | Cosa si vede | Testo |
|---|---|---|
| `mantello` | Mantello rosso bordeaux impigliato a un ramo | *Un mantello rosso bordeaux. È quello dei Marchi Rossi.* **Axel:** Il proprietario avrà freddo. **Ludo:** Non più. |
| `insegna` | Insegna di locanda, rotta | **Cartello:** IL GIGANTE ADDORMENTATO. *È l'insegna di una locanda, rovinata. La locanda non c'è.* **Esau:** Forse si è svegliato. |
| `lancia` | Lancia da giostra a strisce, piantata storta | *Una lancia da giostra, da torneo a cavallo. Del cavallo nessuna traccia.* **Sigrid:** La mia spada è più corta e ha vinto di più. |
| `amuleto` | Amuleto con un occhio al centro | Vedi sotto |
| `zampa` | Zampa di coboldo, bruciacchiata | *La zampa di un coboldo. Da sola.* **Esau:** Deve essergli saltata mentre maneggiava polvere nera. **Ludo:** Gli serviva una mano. |

Se Esau indossa la tutina, la lancia finisce così: **Ludo:** Manca solo il cavallo. **Esau:** Manca ancora.

**Amuleto.** Riguarda chi guida il gruppo, una volta sola (`amuleto-gettato`).

> *Un amuleto con un occhio al centro. L'occhio si muove. Guarda {nome}.*
> *(lampo, lo schermo si scurisce)* la visione
> *(si torna)* {nome} getta l'amuleto oltre la scarpata.

| Chi | Visione | Dopo |
|---|---|---|
| Axel | *Piove. Una mano tiene accesa una fiamma. La fiamma si spegne.* | **Axel:** Non era niente. Andiamo, vi prego. |
| Esau | *Una libreria in fiamme. Esau entra di corsa per salvare i libri. Il tetto crolla.* | **Esau:** Non so che cos'era. Non lo voglio sapere. |
| Sigrid | *Il villaggio di una tribù. La sua spada è a terra. Nessuno la raccoglie. Nemmeno lei.* | **Sigrid:** Pesava. |
| Ludo | *Una voce alle spalle: «Finalmente ti abbiamo trovato, gnomo.» Poi una freccia, nella schiena.* | **Ludo:** Axel, da adesso cammini dietro di me. **Axel:** Ti ringrazio della fiducia. |

Le quattro visioni sono **decise** dall'utente. Il testo dice che chi guarda si è spaventato e che non ha capito. Non dice mai «morte»: lo intuisce chi gioca.

**Accettazione:**

- il percorso è uno solo e ogni oggetto si raggiunge;
- i cinque oggetti si riconoscono a misura reale;
- nella mappa esterna non resta traccia di torre e cortile;
- un salvataggio nel vecchio cortile si apre;
- la strada è leggibile anche da telefono.

---

## 3. Contratti condivisi

Li crea T01. Dopo li cambia solo il master.

### 3.1 Caselle nuove

| Simbolo | Tipo | Si cammina | Disegno |
|---|---|---|---|
| `N` | `mud`, fango del mulino | No | `src/art/tiles/mud.ts` |
| `R` | `cliff`, scarpata della collina | No | `src/art/tiles/hill.ts` |

`RoofStyle` riceve `'spire'`, la torre sulla collina: il disegno sta in `src/art/tiles/tower.ts`. `MapLook` riceve `hill?: boolean`, che accende i colori della collina.

### 3.2 Mappa `sentiero`

```ts
// src/data/trail.ts. Non importa da maps.ts.
export const TRAIL: MapDef;                                  // id 'sentiero', name 'Sentiero della Torre'
export const TRAIL_ENTRY: Cell;                              // dove si arriva dalla Porta di Pietra
export const TRAIL_PLACES: readonly [Cell, Cell, Cell, Cell]; // i quattro affiancati; la prima è TRAIL_ENTRY
export const TRAIL_TOWER: { area: readonly [number, number, number, number]; door: Cell };
export const LIGHT_ROW: number;                              // da questa riga in su si guarda la pagina
export const TRAIL_SIGNS: Readonly<Record<string, string>>;  // 'sentiero:x,y' -> testo
export type CurioId = 'mantello' | 'insegna' | 'lancia' | 'amuleto' | 'zampa';
export const CURIOS: readonly { id: CurioId; cell: Cell }[];
```

`TRAIL.warps` contiene solo il ritorno a `mondo` 47,13. Il passaggio alla torre lo aggiunge T24. Le immagini degli oggetti si chiamano `curio-<id>`. L'amuleto ha 3 fotogrammi: occhio al centro, a sinistra, a destra.

### 3.3 Scena

```ts
// src/scenes/map/context.ts
interface Member { /* ... */ lift?: number; /** A terra solo per scena. */ down?: boolean }  // li usa drawParty
interface Curio { id: CurioId; cell: Cell; sprite: Image }
interface MapCast { /* ... */ curios: Curio[] }
// src/scenes/map/director.ts
hop(times?: number): Promise<void>;                     // salta chi è in piedi, sfasati tra loro
```

### 3.4 Voci nuove in `opened`

`pagina-bianca` · `pagina-rivelata` · `pagina-consegnata` · `voce-sentiero` · `amuleto-gettato`

---

## 4. Milestone e ondate

Ogni milestone lascia il gioco finibile dall'inizio alla fine.

| M | Contenuto | Task |
|---|---|---|
| M0 | Contratti condivisi | T01 |
| M1 | Mulino asciutto, tessssoro, scala tolta | T10, T11 |
| M2 | Sentiero, torre, oggetti, voce narrante | T20-T25 |
| M3 | Due autori, una pagina | T30, T31 |
| M4 | Documenti e prova completa | T40-T43 |
| **M_alpha** | Rifinitura grafica. **Non si comincia senza approvazione** | A1-A5 |

```mermaid
graph LR
  T01[T01 Contratti] --> T10[T10 Mulino]
  T01 --> T20[T20 Mappa sentiero]
  T01 --> T21[T21 Collina]
  T01 --> T22[T22 Torre]
  T01 --> T23[T23 Oggetti]
  T11[T11 Tessssoro e scala] --> T24[T24 Integrazione]
  T30[T30 Testi finale] --> T31[T31 Scelte finale]
  T01 --> T31
  T10 --> T24
  T20 --> T24
  T21 --> T24
  T22 --> T24
  T23 --> T24
  T25[T25 Testi sentiero] --> T24
  T24 --> T40[T40 Documenti]
  T31 --> T40
  T40 --> T41[T41 Prova completa]
  T40 --> T42[T42 Sentiero naturale]
  T40 --> T43[T43 Torre sola]
  T41 -. approvazione .-> MA[M_alpha]
```

| Ondata | Task | Perché insieme |
|---|---|---|
| 1 | T01 | Tutti gli altri si appoggiano ai contratti |
| 2 | T10, T11, T20, T21, T30 | File separati |
| 3 | T22, T23, T25, T31 | File separati |
| 4 | T24 | Tocca le parti comuni: va da solo |
| 5 | T40 | Racconta il gioco finito |
| 6 | T41, T42, T43 | T41 prova tutto tranne i file di T42 e T43. La salita la riprova il master dopo l'unione |

---

## 5. Come lavora il master

Il master è una sessione Opus. Coordina, rivede e unisce: scrive codice solo per i conflitti e per i task che riprende lui. Lavora in autonomia fino a T41, poi si ferma.

### 5.1 Avvio

1. Leggi questo file, `AVANZAMENTO.md`, `docs/09-tecnica.md` e le voci dei personaggi in `docs/12-dialoghi.md`.
2. Crea il ramo `roadmap/due-autori` da `roadmap/ultima-pagina`.
3. Controlla che tipi, test e build siano verdi prima di toccare qualcosa.
4. `node tools/tasks.mjs verifica`: l'elenco dei task è coerente.

### 5.2 Un'ondata

1. **Scegli.** `node tools/tasks.mjs pronti` elenca i task che si possono cominciare.
2. **Riserva.** In `tasks.json` metti lo stato `in-corso` e fai commit. Da qui quei file sono di quel task.
3. **Delega.** Un sotto-agente per task, ognuno nel suo worktree, con il modello indicato. Riceve il brief comune, il suo brief, le sezioni citate e il commit di partenza.
4. **Controlla il ramo.** `node tools/tasks.mjs controlla T10 <ramo>` elenca i file toccati fuori dal permesso.
5. **Rivedi.** Differenze contro brief, contratti e regole dei testi. Se qualcosa non va, rimandalo allo stesso agente.
6. **Unisci** un ramo alla volta, con tipi e test dopo ogni merge.
7. **Prova in browser** il tratto toccato, poi `npm run build`.
8. **Chiudi.** Stato `fatto` in `tasks.json`, riga in `AVANZAMENTO.md`, commit. Rimuovi i worktree uniti.

### 5.3 Conflitti

| Caso | Regola |
|---|---|
| Due task vogliono lo stesso file | Non vanno nella stessa ondata. `verifica` lo segnala |
| A un agente serve un file non suo | Si ferma e lo scrive nel rapporto. Il master allarga il permesso, oppure fa lui la modifica |
| Un contratto della sezione 3 non basta | Lo cambia il master sul ramo principale, e lo dice a tutti gli agenti attivi |
| Conflitto nel merge | Lo risolve il master, tenendo il comportamento di entrambi. Mai scegliere un lato alla cieca |
| Dopo un merge i test si rompono | Si annulla quel merge, si rimanda il ramo all'agente con l'errore |
| Un task fallisce due volte | Lo riprende il master |
| Un task resta bloccato | Stato `bloccato`, motivo in `AVANZAMENTO.md`, si prosegue con ciò che non ne dipende |

**File del solo master:** `AVANZAMENTO.md`, `tasks.json`, `ROADMAP.md`, `TODO.md`, `package.json`, `package-lock.json`. `README.md` e `docs/` li tocca solo T40, tranne la tabella dei simboli che è di T01.

### 5.4 Regole fisse

- Niente merge su `main`. Push solo se lo chiede l'utente. Nessun comando su server remoti.
- Commit solo su percorsi espliciti, mai `git add -A`.
- I test si lanciano con `npx vitest run --dir tests`: altrimenti Vitest legge anche quelli dei worktree.
- Nei dubbi si sceglie l'opzione più prudente, la si scrive in `AVANZAMENTO.md` e si va avanti.
- I testi nuovi si elencano in `AVANZAMENTO.md`, «Da rivedere con l'utente».
- Se la sessione si interrompe, chi riprende parte da `AVANZAMENTO.md`, `tasks.json` e `git log`.

---

## 6. Brief dei task

I file permessi a ogni task sono in `tasks.json`: vale quello, non il brief.

### Brief comune

> **Progetto.** "I Sigilli di Rovoscuro", gioco di ruolo 2D per browser: TypeScript strict, Phaser 4, Vite, Vitest. Testi e commenti in italiano, nomi nel codice in inglese. Cupo ma ironico.
>
> **Per prima cosa** controlla che il tuo ramo parta dal commit indicato dal master. Se no, riallinealo prima di lavorare.
>
> **Leggi:** le sezioni citate di `ROADMAP.md`, `docs/09-tecnica.md`; per i disegni `docs/13-stile.md`; per i testi `docs/12-dialoghi.md`, "Voci".
>
> **Regole.**
> - Modifica solo i file che `tasks.json` assegna al tuo task. Se ne serve un altro, fermati e scrivilo nel rapporto.
> - Non cambiare i contratti della sezione 3.
> - `core/` ed `engine/` non importano Phaser. `engine/` non importa da `core/`, `data/`, `scenes/`.
> - Non mostrare mai al giocatore difficoltà, soglie, probabilità o conseguenze nascoste.
> - Tutto originale, tranne le citazioni chieste dall'utente: «tessssoro», Marchi Rossi, Gigante Addormentato. Nessun'altra.
> - Ludo parla poco ma punge, mai "Mh". Esau è preciso e letterale, e la battuta non è mai sul suo essere autistico. Sigrid non ammette di non saper leggere. Axel ringrazia sempre. Solo i goblin parlano storto.
> - Chi è a terra tace: nessun fatto necessario affidato a un eroe.
> - Una riga di dialogo sta in 150 caratteri. Usa solo i caratteri di `src/ui/glyphs.ts`.
> - Non indebolire un test per farlo passare. Se il comportamento cambia apposta, aggiorna il test con un controllo equivalente.
>
> **Prima di consegnare:** `npx tsc --noEmit` e `npx vitest run --dir tests` verdi. Un solo commit sul tuo ramo. Nel rapporto: cosa hai fatto, cosa non hai verificato, dubbi, testi nuovi.

### M0. Contratti

**T01 · Contratti condivisi** · Opus · M
- **Fai:** tutta la sezione 3. Caselle nuove con un disegno provvisorio nei loro file, così i disegnatori lavorano da soli. `src/data/trail.ts` con una mappa minima valida, **non** ancora in `MAPS`. `lift`, `down`, `hop` e `curios`, per ora vuoto. `spire` disegnata per ora come `keep`. Gli agganci in `world.ts` sono tutti tuoi: la ruota accanto al fango poggia sul fango, e i bordi del canale trattano `mud` come `water`.
- **Accettazione:** il gioco è identico a prima. Ogni simbolo nuovo si disegna. `hop` provato in browser.

### M1. Mulino e caverna

**T10 · Mulino asciutto** · Sonnet · M · dopo T01
- **Fai:** 2.4. Il disegno del fango, `^` che diventa `N` nel villaggio e in `mulino`, la ruota ferma, i testi.
- **Test:** nessuna casella `water` fuori dalla caverna.
- **Accettazione:** quella di 2.4. Anteprima di vasca e interno, prima e dopo. Il bordo del canale accanto alla vasca non ha salti.

**T11 · Tessssoro e scala tolta** · Sonnet · S
- **Fai:** 2.2 e 2.3. I test che oggi si aspettano la scala controllano invece l'uscita dal canale.
- **Accettazione:** quella di 2.3, provata in browser da dopo Gozzo fino al ponte.

### M2. Sentiero

**T20 · Mappa del sentiero** · Sonnet · M · dopo T01
- **Fai:** la mappa di 2.6, con posizioni, cartelli e oggetti, al posto di quella minima.
- **Test:** misure e passi nei limiti; percorso unico; `TRAIL_PLACES` libere e distinte; ogni oggetto e cartello raggiungibile e fuori dalla strada; `LIGHT_ROW` sempre attraversata prima della torre; righe regolari.
- **Accettazione:** vista dall'alto sembra una salita, non un labirinto.

**T21 · Disegno della collina** · Sonnet · M · dopo T01
- **Fai:** scarpate, bordi del sentiero e colori di `look.hill`, solo in `hill.ts`. Lavora su una griglia di prova: la mappa vera arriva da T20.
- **Accettazione:** si capisce cosa è alto e cosa è basso; niente ripetizioni evidenti; le altre mappe non cambiano.

**T22 · Torre sulla collina** · Sonnet · M · dopo T01
- **Fai:** `spire` in `tower.ts`, con il corpo basso di fianco, come nello sfondo di battaglia.
- **Accettazione:** accanto allo sfondo si riconosce la stessa torre. La porta si vede.

**T23 · Oggetti del sentiero** · Sonnet · S · dopo T01
- **Fai:** `src/art/curios.ts` con `drawCurios(): Record<CurioId, Pix[]>` e `createCurios(scene)`. Voce `curios` in `tools/preview-art.mjs`.
- **Accettazione:** i cinque si riconoscono a misura reale; bordeaux diverso dal rosso della tutina; l'occhio si muove.

**T25 · Testi del sentiero** · Sonnet · S · dopo T01
- **Fai:** `src/data/trailLines.ts`: voce narrante, pagina alla luce, oggetti, amuleto per ogni eroe, variante della tutina.
- **Test:** lunghezza, nomi di chi parla, quattro visioni diverse, senso intatto togliendo un eroe qualsiasi.

**T24 · Integrazione del sentiero** · Opus · L · dopo T10, T11, T20-T23, T25
- **Fai:** 2.5 e 2.6 nel gioco.
  - `sentiero` in `MAPS`, zona senza incontri, passaggi Porta ↔ sentiero ↔ torre. La torre non ha più `needs`.
  - `BUILDINGS.torre` sulla mappa `sentiero`; bosco al posto di torre e cortile.
  - Oggetti in scena, falò, cartelli, amuleto.
  - Voce narrante all'arrivo senza pagina, pagina alla luce a `LIGHT_ROW`.
  - Via `TOWER_DOOR` e `TOWER_NOTE`. Spostamento dei salvataggi dal cortile, per tutte le versioni.
- **File nuovo:** `src/scenes/map/trail.ts`.
- **Accettazione:** quelle di 2.5 e 2.6. Provati in browser: senza pagina due volte, con pagina, un salvataggio nel vecchio cortile, sconfitta da Bandecus e ritorno.
- **Rischio:** i test della torre e del villaggio contano caselle del cortile. Vanno riscritti con gli stessi controlli sul sentiero, non tolti.

### M3. Finale

**T30 · Testi del finale** · Sonnet · M
- **Fai:** 2.1 in `finale.ts`, `treat.ts`, `trick.ts`. In `DRAGON_LINES` aggiungi `fightKnown` (versione corta) e `handOver`, diviso in `before`, `fallen`, `after`. `handOver` sta fuori dal `Record` di righe semplici, se serve ai tipi. Le strade fallite dicono perché si combatte; quelle riuscite, a chi resta la pagina.
- **Non toccare:** risposte, modificatori, bonus, titoli.
- **Accettazione:** letti di fila, incontro, scelta, esito e finale non si contraddicono, per ognuno degli otto esiti.

**T31 · Scelte del finale** · Opus · M · dopo T01, T30
- **Fai:** la tabella di 2.1 in `dragon.ts`: `pagina-rivelata`, trucchi spenti, «Dategli la pagina» con la sua scena, ritorno al menu.
- **Test:** ogni riga della tabella; la consegna non cambia lo stato del gruppo; gli otto esiti si raggiungono; salvataggio e ritorno delle voci nuove; una partita vecchia con strade già tentate.
- **Accettazione:** quella di 2.1. Provato in browser: la consegna, poi una battaglia persa, poi il menu. Con cinque voci il menu resta leggibile da telefono.

### M4. Chiusura

**T40 · Documenti** · Sonnet · M · dopo T24, T31
- **Fai:** allinea `README.md` e `docs/` al gioco: storia, mappa, dialoghi nuovi in `docs/12-dialoghi.md`, decisioni nuove da D63 in poi. Aggiungi l'archivio all'elenco dei documenti. Le decisioni superate si segnano, non si cancellano.
- **Accettazione:** nessuna frase smentita dal codice.

**T41 · Prova completa** · Opus · M · dopo T40
- **Fai:** partita dal prologo a un finale, poi gli otto esiti da un salvataggio davanti a Bandecus. Salvataggi delle versioni 1, 2 e 3, schermo da telefono, Sigrid alla guida. Correzioni comprese.
- **Accettazione:** nessun errore in console, nessun blocco. In `AVANZAMENTO.md` ciò che è stato provato con strumenti e ciò che non è verificato.

---

**T42 · Sentiero naturale** · Opus · M · dopo T40, richiesto dall'utente
- **Fai:** la salita ondeggiante di 2.6, con bordi e scarpate irregolari, vegetazione e rocce sparse. La mappa resta 34 × 46.
- **Contratto con T43:** `TRAIL_TOWER = { area: [12, 1, 18, 12], door: { x: 15, y: 12 } }`.
- **Accettazione:** non si vedono tratti dritti e angoli retti ripetuti; valgono ancora i limiti di 2.6; il falò conserva il nome salvato; chi ha salvato su una casella che non c'è più non resta bloccato.

**T43 · Torre sola** · Opus · M · dopo T40, richiesto dall'utente
- **Fai:** `spire` senza corpo basso, alta e imponente: base allargata, contrafforti, cornici, cima rotta, finestre verdi diverse, rampicanti, crepe, portone curato, miasma.
- **Accettazione:** accanto allo sfondo di battaglia si riconosce la stessa torre; la porta si vede.

---

## 7. M_alpha

**Ultima milestone. Non si comincia da soli.** Servono entrambe le condizioni:

1. l'utente la approva in chat;
2. non ci sono todo aperti in `TODO.md`, né task aperti qui sopra, salvo che l'utente dica diversamente.

È la vecchia M6. Si resta dentro `docs/13-stile.md`: più cura, non un aspetto nuovo. Di ogni zona si mostra un prima e dopo, e si tiene solo ciò che l'utente approva.

| Task | Modello | Contenuto | Dopo |
|---|---|---|---|
| A1 Terreno | Sonnet | Sentieri, erba, canale, muri e palizzate | Approvazione |
| A2 Vegetazione e arredi | Sonnet | Alberi, erba alta, lapidi, tini, casse, in un file proprio | A1 |
| A3 Sfondi di battaglia | Sonnet | Villaggio e torre al livello di quello della caverna | A1 |
| A4 Documenti | Sonnet | Allineare README e `docs/` | A2, A3 |
| A5 Prova completa | Opus | Partita intera, correzioni comprese | A4 |

I brief dettagliati sono T60-T64 della [roadmap archiviata](docs/archivio/ultima-pagina/ROADMAP.md). Prima di partire il master aggiunge A1-A5 a `tasks.json` con i file riservati. La collina e la torre nuove (T21, T22) entrano nel confronto prima e dopo.
