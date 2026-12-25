# Roadmap: L'ultima pagina

Piano per le feature A-H. **Stato: approvato il 2026-12-25.** L'avanzamento è in [AVANZAMENTO.md](AVANZAMENTO.md).

Punto di partenza: commit `1098dd4`, 410 test verdi, tipi a posto. Dopo l'approvazione questo file sostituisce le tappe di `docs/10-roadmap.md`, tranne la 6 (audio, esportazione del salvataggio, pubblicazione), che resta fuori.

**Indice:** [1. Decisioni](#1-decisioni) · [2. Storia (B)](#2-storia-b) · [3. Sistemi condivisi](#3-sistemi-condivisi) · [4. Feature](#4-feature) · [5. Milestone e dipendenze](#5-milestone-e-dipendenze) · [6. Brief dei task](#6-brief-dei-task) · [7. Tabella finale](#7-tabella-finale)

---

## 1. Decisioni

### Prese da te

| Tema | Decisione |
|---|---|
| Obiettivo | L'ultima pagina |
| Caverna | Ultimo passo prima di Bandecus. L'ingresso si sblocca con i tre sigilli |
| Tutina | Rossa, da fantino, tutta in tinta unita, semplice e attillata |
| Grafica | Si continua come ora: stesso stile e stesso modo di lavorare |
| Offrire un pg | Se il tiro riesce, il pg resta con Bandecus come lettore per una stagione. Se fallisce, va KO |
| Trattare e ingannare | Possibili ma molto difficili. Dialoghi a scelta multipla: ogni risposta alza o abbassa la CD |

### Assunzioni

| # | Assunzione |
|---|---|
| S1 | Ogni strada pacifica si tenta **una volta sola** per partita. Altrimenti basterebbe riprovare. Ricaricare resta permesso, come per gli altri tiri |
| S2 | CD, modificatori ed effetti delle risposte non si mostrano mai. Il giocatore vede il suo bonus, il totale, l'esito e la reazione di chi ascolta |
| S3 | Trattare non richiede più due capi risparmiati: ogni capo risparmiato dà +1 |
| S4 | Nella caverna si perdono borsa, monete e oggetti personali. Si recupera tutto dopo il primo scontro |
| S5 | L'anello è una gag sulla mappa, senza effetti in battaglia |
| S6 | La tutina è solo estetica |
| S7 | Hanno un interno proprio tutti i 14 edifici e la torre |
| S8 | La vecchia bozza "Già letto" per Bandecus non entra: era pensata per il duello |
| S9 | I goblin non fanno parte della Congrega: vivono sotto il villaggio e hanno chiuso la diga |
| S10 | Il punto H si fa per ultimo e **dentro lo stile attuale**: più cura, non un aspetto nuovo |

---

## 2. Storia (B)

### Premessa nuova

Il **Libro di Rovoscuro** è la cronaca del villaggio, scritta da **F.K. Cola**. Ciò che vi è scritto accade, e finché il racconto non finisce non può finire nulla: i morti non riposano, le piante non appassiscono, chi vi è nominato non può andarsene.

Bandecus se n'è impossessato tre anni fa e lo legge. Non arriva mai in fondo perché **l'ultima pagina manca**: per questo è "sempre a metà capitolo". L'ha strappata **Gozzo**, un goblin che viveva sotto il canale, convinto che senza finale non sarebbe morto mai.

Dopo l'imboscata i nomi dei quattro eroi compaiono nel libro. La strada per uscire li riporta al ponte. Per tornare a casa devono:

1. ottenere i tre sigilli e aprire la Porta di Pietra;
2. recuperare l'ultima pagina nella caverna;
3. farla mettere al suo posto, con Bandecus, senza di lui o contro di lui.

**La sorpresa:** l'ultima pagina è bianca. Il finale lo scrive chi la tiene.

Questo spiega anche una regola che c'è già: chi cade si risveglia, perché la sua storia non può finire.

### Righe da cambiare

Bozze, da approvare insieme al piano.

**Prologo** (`MapScene.create`, tre righe):

> L'imboscata è durata meno di un minuto. La Congrega della Linfa Nera vi aspettava sul ponte. Sapeva già i vostri nomi.
> {A}, {B} e {C} sono prigionieri nel campo. {Leader} no. La strada per cercare aiuto torna sempre al ponte: tre tentativi su tre.
> Vanno liberati. Il primo è vicino: segui il sentiero a sinistra.

**Nonna Ortica**, primo incontro (dopo "Quattro eroi, otto stivali infangati"):

> **Nonna Ortica:** Siete nel Libro di Rovoscuro. Il drago lo legge, e chi c'è scritto non se ne va. Neanche da morto: chiedete al mugnaio.
> **Esau:** Come finisce il libro?
> **Nonna Ortica:** Non finisce. Manca l'ultima pagina.

**Porta di Pietra**, quando si apre:

> La terra trema. Lungo il canale, a sud della Piazza, un pezzo di muro cede.

**Portone della torre**, senza la pagina:

> **Cartello:** SI RICEVE SOLO CON L'ULTIMA PAGINA. Gli altri lascino un'offerta e se stessi.

**Bandecus**, in `DRAGON_LINES.before`: Esau risponde "Per il libro", non più "Per il villaggio".

---

## 3. Sistemi condivisi

Si costruiscono una volta sola, prima delle feature che li usano. Le interfacce qui sotto sono il contratto per i lavori in parallelo: si cambiano solo passando dal coordinatore.

### 3.1 Mappe e passaggi (usato da C, D, F)

**Oggi:** una sola griglia, `WORLD_MAP`, 96 × 100. `MapScene` la carica in `create` e la conosce per intero.

```ts
// src/engine/maps.ts
export interface Warp {
  at: Cell;
  to: { map: string; cell: Cell; facing: Direction };
  /** Voce di `session.opened` necessaria per passare. */
  needs?: string;
}
export interface MapDef {
  id: string;
  name: string;
  rows: readonly string[];
  warps: readonly Warp[];
  /** Visibilità ridotta attorno a chi guida. */
  dark?: boolean;
}
/** Errore se un passaggio porta fuori mappa, su un muro o a una mappa che non esiste. */
export function checkMaps(maps: readonly MapDef[]): string[];
```

- La mappa esterna ha id `mondo`. Le altre: `casa-mercante`, `tintoria`, `caverna`, `torre`…
- `MapScene` resta una sola. Un metodo `loadMap(id)` rifà griglia, terreno, arredi e personaggi. Il terreno di ogni mappa si disegna al primo ingresso e resta in memoria.
- Guardie, oggetti, capi e casse prendono un campo `map`, che se manca vale `mondo`.
- **Passaggio:** dissolvenza in nero 220 ms, cambio mappa, dissolvenza 220 ms. Il gruppo riparte in fila sulla casella d'arrivo. Comandi bloccati per tutta la durata.

### 3.2 Eventi della mappa (usato da tutto)

**Oggi:** `interact()` è una catena di circa 20 `if`, e `MapScene` ha 880 righe.

```ts
// src/scenes/map/context.ts
export interface MapContext {
  readonly session: Session;
  readonly rng: Rng;
  readonly map: MapDef;
  talk(lines: readonly Line[]): Promise<void>;
  ask<T>(options: readonly Option<T>[], canCancel: boolean): Promise<T | undefined>;
  showRoll(check: Check, text?: string): Promise<boolean>;
  fight(foe: FoeId | GroupId, level: number, options?: FightOptions): Promise<Phase>;
  defeat(): Promise<void>;
  travel(to: Warp['to']): Promise<void>;
  save(): boolean;
  readonly director: Director;
}
export interface Interaction {
  id: string;
  /** La prima che risponde vince: l'ordine dell'elenco conta. */
  matches(target: Cell, kind: TileKind, context: MapContext): boolean;
  run(target: Cell, context: MapContext): Promise<void>;
}
```

Ogni argomento diventa un file in `src/scenes/map/`: `doors`, `search`, `guards`, `chiefs`, `camp`, `partyMenu`, `dragon`, `cave`.

### 3.3 Regia delle scene (usato da C, D, F, G)

Le scene restano funzioni `async`, come oggi. Un linguaggio a dati per le cutscene non serve: ce ne sono tre.

```ts
// src/scenes/map/director.ts
export interface Director {
  fadeOut(ms?: number): Promise<void>;
  fadeIn(ms?: number): Promise<void>;
  shake(ms: number, force?: number): void;
  pause(ms: number): Promise<void>;
  /** Un'immagine che attraversa lo schermo, per esempio la piena. */
  sweep(texture: string, ms: number): Promise<void>;
  hideParty(hidden: boolean): void;
}
```

### 3.4 Dialoghi con scelta e CD variabile (usato da D, F)

```ts
// src/engine/parley.ts: regole pure, senza Phaser
export interface Answer {
  text: string;
  /** Quanto cambia la CD: negativo aiuta. Non si mostra mai. */
  shift: number;
  reply: readonly Line[];
}
export interface Question { ask: readonly Line[]; answers: readonly Answer[] }
export interface Parley { base: number; min: number; max: number; questions: readonly Question[] }

export function parleyTarget(parley: Parley, chosen: readonly number[]): number; // min ≤ CD ≤ max
export function rollParley(target: number, bonus: number, rng: Rng): Check;     // 20 riesce, 1 fallisce
```

Le risposte si mostrano in ordine mescolato, così la posizione non è un indizio.

**Numeri per Bandecus**, uguali per trattare e ingannare: CD di partenza **25**, tre domande, risposte da **-2, 0, +1, +2**, CD finale tra **20 e 28**, bonus massimo **+7**.

| Bonus | Tre risposte giuste | Due giuste, una neutra | Risposte a caso | Tutte sbagliate |
|---|---|---|---|---|
| +2 | 15% | 10% | 5,4% | 5% |
| +4 | 25% | 20% | 7,0% | 5% |
| +7 | 40% | 35% | 13,7% | 5% |

Le percentuali sono calcolate su tutte le 64 combinazioni di risposte. Il 5% minimo è il 20 naturale.

### 3.5 Battaglia di gruppo estesa (usato da D, F)

**Oggi:** `Skirmish` gestisce i tre capi in 4 contro 4. Dà per scontato che il primo nemico sia un capo e che alla sua caduta gli altri scappino. L'esperienza conta un nemico solo. Bandecus usa invece `Battle`, il duello.

```ts
// src/data/gangs.ts
export type GroupId = BossId | 'bandecus' | 'goblin-1' | 'goblin-2' | 'goblin-3' | 'gozzo';
export interface GroupDef {
  foes: (level: number) => Enemy[];
  /** Vero: caduto il primo, gli altri scappano. Falso: si vince quando cadono tutti. */
  led: boolean;
  background: 'battle-bg' | 'battle-bg-tower' | 'battle-bg-cave';
  /** Azioni del primo nemico per giro. */
  turns?: number;
}
// src/core/fighter.ts, in Move
targets?: 1 | 2 | 4;
/** Moltiplicatore del danno per numero di bersagli davvero colpiti. */
export const SPREAD = { 1: 1, 2: 0.65, 3: 0.5, 4: 0.4 };
```

- **Bersagli multipli:** un evento per ogni eroe colpito. In scena si resta sulla vista d'insieme, che mostra già danni e barre.
- **Se i bersagli in piedi sono meno,** si usa il moltiplicatore del numero reale: colpirne due con il Soffio fa più male a testa.
- **Esperienza e monete:** somma dei nemici abbattuti, non solo dell'ultimo.
- I tre capi attuali non cambiano: i loro test devono restare verdi senza modifiche.

### 3.6 Visibilità (usato da D)

`createLantern` disegna già cerchi di buio attorno a chi guida. Serve una seconda texture, `lantern-dark`: raggio chiaro di circa 3 caselle e mezzo, poi tre gradini fino al 96% di buio. `MapScene` sceglie quale usare da `MapDef.dark`. Falò e bracieri accendono un cerchio proprio.

### 3.7 Salvataggi, versione 3 (usato da C, D, E, F)

| Campo nuovo | Contenuto |
|---|---|
| `map` | Mappa in cui ci si trova |
| `respawnMap` | Mappa del punto di risveglio |
| `outfit` | Facoltativo: `{ esau: 'fantino' }` |
| `stash` | Facoltativo: borsa e oggetti personali sequestrati nella caverna |

Il resto usa `opened`, che è già un insieme di voci salvate: `piena`, `legami-sciolti`, `ultima-pagina`, `anello-scarico`, `tutina`, `tentato-trattare`, `tentato-ingannare`.

**Conversione delle versioni 1 e 2:**

| Caso | Cosa succede |
|---|---|
| Casse e scaffali frugati | Il nome salvato resta la vecchia coordinata (`35,16`), anche se la cassa ora è in un interno. Nessuna perdita |
| Posizione dentro un edificio | Davanti alla sua porta |
| Posizione nella torre | In cortile, davanti al portone |
| Porta di Pietra già aperta | L'ingresso della caverna è già franato |
| Porta aperta ma niente pagina | Il portone della torre è chiuso: serve la caverna |

Un salvataggio della versione 3 non si apre con il gioco di prima. È voluto.

---

## 4. Feature

### A. Architettura modulare

**È possibile e ha senso, ma in piccolo.** Le regole in `core/` non usano Phaser e i contenuti in `data/` sono già tabelle. I punti deboli sono due:

- `MapScene.ts` mescola motore e contenuti;
- sette file di `core/` importano da `data/`.

**Approccio scelto: contenuti come dati, comportamenti come funzioni registrate.**

| Alternativa | Perché no |
|---|---|
| Entity-component-system | Pochi personaggi, a caselle e a turni: aggiunge strati senza vantaggi |
| Gerarchie di classi | Ogni nemico o edificio nuovo diventerebbe una classe. Oggi è una riga di tabella |
| Tutto a dati, dialoghi e cutscene compresi | Bisognerebbe scrivere un interprete per tre scene |
| Pacchetti o repo separati | Prematuro: si fa quando esiste un secondo gioco |

**Struttura d'arrivo:**

```
src/engine/   riusabile così com'è: mappe, passaggi, griglia, vista, dadi, dialoghi con CD
src/core/     regole di questo tipo di gioco: battaglia, eroi, oggetti, salvataggio
src/data/     contenuti: mappe, dialoghi, nemici, oggetti, quest
src/scenes/   Phaser; map/ contiene un file per argomento
```

**Regola:** `engine/` non importa da `core/`, `data/`, `scenes/`. La controlla un test. Le 14 importazioni attuali di `core/` da `data/` restano elencate nel test: si possono togliere, non aggiungere.

Per un altro gioco si tiene `engine/`, si tiene o si adatta `core/` e si riscrive `data/`.

- **Task:** T01, T02, T03, T04.
- **Rischi:** T01 sposta molto codice senza rete, perché `MapScene` non ha test. Contromisure: solo spostamenti, nessun cambio di comportamento, prova in gioco del prologo.
- **Accettazione:** `MapScene.ts` sotto le 350 righe; il test dei confini passa; il gioco si comporta come prima.

### C. Case, tetti e interni

**Oggi:** i 14 edifici sono stanze senza tetto dentro la mappa esterna.

**Atteso:** da fuori si vede un tetto; si entra dalla porta, con dissolvenza; dentro c'è una mappa propria, più grande.

| Edificio | Id | Porta esterna | Interno | Carattere |
|---|---|---|---|---|
| Casa del mercante | `casa-mercante` | 37,20 (chiusa) | 11 × 9 | Bancone, bilancia, merce impilata |
| Casa di Piazza a nord-est | `casa-libri` | 59,21 | 12 × 10 | Libreria, scrittoio, camino spento |
| Casa di Piazza a sud-ovest | `casa-segreti` | 37,37 | 10 × 8 | Piccola, scaffali fino al soffitto |
| Casa dei cuscini | `casa-cuscini` | 60,37 (chiusa) | 11 × 9 | Letti, cuscini ovunque |
| Casa del frutteto | `casa-frutteto` | 6,28 (chiusa) | 10 × 8 | Attrezzi, ceste di mele |
| Magazzino del frutteto | `magazzino` | 21,43 | 14 × 10 | Botti, torchio, mele marce |
| Tintoria | `tintoria` | 73,10 | 13 × 10 | Tini, panni stesi, macchie sul pavimento |
| Sartoria (capo) | `sartoria` | 84,9 | 14 × 11 | Manichini, rotoli di stoffa, specchio |
| Casa dei filatori | `casa-filatori` | 90,18 (chiusa) | 10 × 8 | Filatoi, rocchetti |
| Mulino | `mulino` | 80,42 | 15 × 11 | Macina, ingranaggi, pozze |
| Caserma (capo) | `caserma` | 88,42 | 13 × 10 | Brande in fila, manichini d'allenamento |
| Cripta (capo) | `cripta` | 17,3 | 13 × 12 | Sarcofagi, candele, rovi |
| Nonna Ortica | `ortica` | 38,60 | 12 × 10 | La più calda: camino, erbe, tappeto |
| Cantina del campo | `cantina` | 36,86 | 9 × 8 | Botti, catene |
| Torre | `torre` | Portone nuovo, 47-48,6 | 36 × 16 | Le due ali e la tana di oggi, più ampie |

**Design:**

- Nella mappa esterna il pavimento diventa tetto. L'ingombro esterno resta uguale, quindi sentieri, guardie e scorciatoie non cambiano.
- Tre tetti: paglia (frutteto, campo), tegole viola (Piazza, Filanda), ardesia (mulino, cripta). Con comignoli, muschio, buchi.
- Oggetti personali, casse, scaffali e guardie interne seguono il loro edificio. Bastone di Axel in `tintoria`, teschio di Esau e avvelenatrice in `mulino`.
- Le aperture laterali del cortile della torre si murano: si entra solo dal portone.
- Il prologo resta breve: la cantina è piccola e il prigioniero è in vista della porta.

- **Task:** T06, T11-T16.
- **Rischi:** un oggetto necessario che finisce irraggiungibile; il risveglio da Nonna Ortica ora è in un'altra mappa; una porta abbattuta male fa ancora arrivare un nemico all'esterno.
- **Accettazione:** nessun interno visibile da fuori; ogni interno più grande dell'edificio esterno; si entra e si esce da tutti e 15; ogni cassa, scaffale e oggetto si raggiunge; una partita vecchia si carica senza perdere nulla.
- **Test:** `checkMaps` senza errori; ogni passaggio ha il ritorno; raggiungibilità su più mappe; conversione dei salvataggi.

### D. Caverna

**Oggi:** non esiste. Il canale è già in secca, e la diga dei goblin ne diventa il motivo.

**Ingresso:** all'apertura della Porta di Pietra la terra trema, gli alberi della sponda sud cadono e cede il muro nord del canale. Passato il ponte, un tronco caduto (da 52,44 a 52,42) porta giù nel letto e si entra verso nord in **52,41** (indicazione dell'utente). Il portone della torre resta chiuso finché manca la pagina.

**Mappa, 44 × 27.** Rivista su indicazione dell'utente: niente stanze, ma **grotte irregolari scavate nella roccia**, unite da cunicoli larghi una casella. Quasi spoglie: qualche fuoco, qualche cassa, delle brandine solo nella grotta più grande. La prigione è nuda. Vale `src/data/cave.ts`; i test controllano che sia tutto raggiungibile e nessuno scontro aggirabile.

```
MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM
MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM^^^^^^MMMM
MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM^^^^^^^^^^MM
MMMMMMMMMMMMMMMMM;z;z;MMMMMMMMMMM^^^^^^^^MMM
MMMMMMMMMMMMMMM;z;;;;;;z;MMMMMMMMHHHHHHHHMMM
MMMMMMMMMMMMMM;;;;;;;;;;;b;MMMMM;;;uuu;;;;xM
MMMMMMMMMMMMM;;;;;;;f;;;;;;;MMMf;;;uuu;;;;MM
MMMMMMMMMMMMM;z;;;;;;;;;;;;;MMMM;;;uuu;;;bMM
MMMMMMMMMMMMMM;;;;;;;;;;;;;;;;MM;;uuu;;;;;MM
MMMMMMMMMMMMMMMMz;;;;;;;;;b;M;MMM;;uuu;;;;MM
MMMMMMMMMMMMMMMMMM;z;;;;;;;MM;;MM;;uuu;;;MMM
MMMMMMMMMMMMMMMMMMMMMMM;MMMMMM;MM;;uuu;;MMMM
MMMMMMMMMMMMMMMMM;bbMMM;MMMMM;;MM;;;uuu;;MMM
MMMMMMMMMMMMMMMM;;;;;MM;MMMMM;M;;;;;uuu;;MMM
MMMMMMMMMMMMMMM;;;;;;;M;MMMMM;;;;;;;uuu;;;MM
MMMMM;;;;MMMMMM;;;;;;;;;MMMMMMM;;;;uuu;;;;MM
MMMM;;;;;;;MMMM;;;;;;;MMMMMMMMMM;;;uuu;;;;;M
MMMs;;;;;;;MM;;;;;;;;;;MMMMMMMMMM;;;uuu;;;MM
MMM;;;;;;;;;;;M;;;;;f;;MMMMMMMMMM;;;uuu;;MMM
MM;;;;;;;;;;MMMMM;;;;;MMMMMMMMMM;;;uuu;;;MMM
MMM;;;;;;;;MMMMMMM;;;MMMMMMMMMMM;;;uuu;;;;MM
MMMM;;;;;;MMMMMMMMMMMMMMMMMMMMMMM;;uuu;;;;MM
MMMMM;;;MMMMMMMMMMMMMMMMMMMMMMMMMM;;uuu;;MMM
MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM;uuu;MMMM
MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMuuuMMMMM
MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMxMMMMMM
MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM
```

`M` roccia · `;` terra · `u` letto del fiume · `^` acqua · `H` diga · `s` roccia tagliente · `b` casse · `f` fuoco · `z` brandina · `x` uscita

| Dove | Casella | Cosa |
|---|---|---|
| Prigione, a sinistra (la "stanza 3" dei testi sotto) | 6,19 | Risveglio, legati. Roccia tagliente in 3,17. Pastoperlupi passeggia |
| Cunicolo verso il deposito | 14,17 | Scontro 1. Oltre, le casse in 18-19,12 con la roba del gruppo e un fuoco |
| Cunicolo verso il dormitorio | 23,11 | Scontro 2. Oltre, la grotta grande con brandine e fuoco |
| Cunicolo verso il fiume | 30,14 | Scontro 3 |
| Davanti alla diga | riga 10; Gozzo è in 36,6 | Scontro 4 |
| Uscite | 37,25 e 42,5 | Canale; scala che sale al cortile della torre, vicino al falò |

La scala per la torre si apre solo dopo Gozzo.

**Scena d'ingresso.** Si entra, buio, tre passi. La terra trema. Un goblin, fuori campo: «Tira la leva! No, l'altra!». La piena attraversa lo schermo, dissolvenza, risveglio legati nella stanza 3 con PF e Fatica a posto. Si vede una volta sola.

**Liberarsi.** Il gruppo è legato: niente movimento, solo un menu con due strade.

| Strada | Prova | Se fallisce |
|---|---|---|
| Corda sulla roccia | d20 + bonus di Sigrid (abbattere), CD 15 | Chi prova perde 1d4 PF, mai l'ultimo. La corda si logora: CD -3 a ogni tentativo |
| Parlare a Pastoperlupi | Una frase, poi d20 + 3, CD 13 | La frase è bruciata; restano le altre e la corda |

| Frase | Modifica alla CD | Risposta se riesce |
|---|---|---|
| "Elogia": che bel nome, Pastoperlupi | -3 | Nessuno glielo aveva mai detto. Scioglie i nodi e si commuove |
| "Prometti oro": ti paghiamo appena ci liberi | -1 | Accetta una promessa, perché le monete le conta male |
| "Inganna": Gozzo ha detto di scioglierci | +1 | Gozzo dice sempre cose. Sarà vero |
| "Minaccia": i lupi li conosciamo di persona | +3 | Sviene. La chiave gli cade di mano |

**Nessun blocco possibile:** la quinta prova della corda ha CD 3; dalla sesta la corda cede da sola. Se Sigrid non è in piedi prova chi lo è, senza bonus.

**Scontri**, livello 10. Il gruppo arriva in media al livello 11.

| Scontro | Nemici | Fine |
|---|---|---|
| 1, 2, 3 | 2 sgherri e 1 corazzato | Quando cadono tutti |
| 4 | Gozzo, 2 sgherri e 1 corazzato | Caduto Gozzo gli altri scappano |

| Goblin | Ruolo | Particolarità |
|---|---|---|
| Sgherro | Attaccante fragile e veloce | Se un altro sgherro è in piedi, +2 a colpire: si fanno coraggio |
| Corazzato | Tank | Difesa +3 finché non subisce un critico, che gli fa cadere la pentola dalla testa |
| Gozzo | Boss | Parla di sé al plurale. Ogni tre turni sparisce: chi lo attacca ha -5. Ricompare e colpisce con 2d6 in più |

Lo scontro 1 si fa **senza oggetti né borsa**: va tarato a parte.

**Se si perde:** risveglio nella stanza 3, slegati, PF pieni. Gli scontri vinti restano vinti e la roba ripresa resta al gruppo. Finché la borsa è sequestrata non si perdono monete.

**Dopo Gozzo.** Si ottiene l'ultima pagina, poi l'anello, che Gozzo portava come orecchino: al dito lo renderebbe invisibile.

> **Gozzo:** È nostro! Ce l'ha ragalato 'o dito 'e quaccheduno.

Il giocatore sceglie chi lo infila. L'eroe scompare per cinque secondi mentre gli altri commentano, poi ricompare e l'anello si scarica. Resta nello zaino con la nota "Un anello scarico. Prima faceva qualcosa".

> **Ludo** (se lo mette Axel): Finalmente Graele ti vede per quello che sei.

- **Task:** T30-T32, T40-T45.
- **Casi limite:** uscire dal gioco da legati; salvare con la roba sequestrata; rientrare dopo la vittoria; un eroe KO durante la cattura; Ludo KO, quindi senza bonus; anello scelto da chi guida.
- **Accettazione:** un giocatore sfortunato (tutti i tiri a 1) esce comunque; la roba torna identica; il buio lascia vedere circa 3 caselle; la scena d'ingresso non si ripete.
- **Test:** simulazione con dado sempre a 1; salvataggio e ritorno a ogni passo; nessuno scontro aggirabile; vittorie nella fascia prevista.

### E. Tutina rossa

**Atteso:** nella tintoria c'è una cassa nuova. Contiene una tutina rossa da fantino, in tinta unita e attillata. Esaù può metterla o toglierla quando vuole dal menu del gruppo.

- **Ritrovamento:** la cassa si apre senza prova, e subito si può scegliere se indossarla.
- **Sprite:** corpo rosso `#c8402f`, ombra `#8c2a3a`, luce `#e0644a`. Niente cappotto né foulard; corna, viso e capelli non cambiano. Serve sulla mappa (4 direzioni, 3 fotogrammi, KO) e in battaglia, con e senza teschio: 4 texture.
- **Codice:** `heroTexture` riceve anche `outfit` e lo usano già tutte le scene. La persistenza è in 3.7.

> **Esau:** È della mia misura. È anche aerodinamica.
> **Sigrid:** Si vede tutto.
> **Esau:** Sì. È aderente.
> **Ludo:** Il cavallo dov'è?

- **Task:** T21, T22.
- **Casi limite:** Esau alla guida, KO o con il teschio; salvataggi senza il campo; l'immagine del finale.
- **Accettazione:** si vede in mappa, battaglia, ordine dei turni e transizioni; resta dopo aver ricaricato; toglierla riporta l'aspetto di prima.
- **Test:** le quattro texture esistono; il salvataggio con e senza tutina torna uguale.

### F. Scontro finale

**Oggi:** duello con cambio di eroe, due fasi, 297 PF. Trattare riesce al 55-65%, ingannare al 60%, con un tiro solo.

#### Combattere

Bandecus da solo contro quattro, con **due azioni per giro**. Le due fasi restano.

| Fase | Mossa | Bersagli | Danno |
|---|---|---|---|
| Annoiato | Zampata Svogliata | 1 | 3d6 |
| Annoiato | Colpo di Coda | 2 | 3d6, × 0,65 |
| Offeso (sotto metà PF) | Artigliata Offesa | 1 | 3d6 |
| Offeso | Colpo d'Ala | 2 | 3d6, × 0,65, e -1 Difesa per 2 turni |
| Offeso | Soffio di Miasma | tutti e 4 | 4d8, × 0,4, colpisce sempre |

- Il Soffio resta annunciato il turno prima. Nascosto lo dimezza; **Difendi lo dimezza**, così c'è una risposta per tutti. I due effetti non si sommano.
- Commenti di Bandecus: gli stessi sei. "Cambio" diventa "Difendi", perché in gruppo non si cambia eroe.
- **Obiettivi di bilanciamento**, con oggetti e gioco attento: livello 11 tra 75% e 88%, livello 12 tra 88% e 96%. Livello 10 sotto il 60%. Durata: 7-11 giri. PF e moltiplicatori sono valori di partenza da tarare col simulatore.

#### Trattare

Tre domande, un'offerta, un tiro. Una volta sola per partita.

| Domanda di Bandecus | Risposta | CD |
|---|---|---|
| Perché dovrei ascoltarvi? | Perché anche lei vuole sapere come finisce | -2 |
| | Perché è tardi, e siamo tutti stanchi | 0 |
| | Perché glielo chiediamo per favore | +1 |
| | Perché siamo in quattro | +2 |
| E del villaggio che cosa mi importa? | Niente. Ma i personaggi fermi annoiano | -2 |
| | Ci abita della gente | 0 |
| | Nonna Ortica si arrabbia | +1 |
| | È nostro | +2 |
| Che finale mi proponete? | Uno che non ha previsto | -2 |
| | Uno breve | 0 |
| | Uno lieto | +1 |
| | Quello in cui lei perde | +2 |

| Offerta | Bonus | Se riesce | Se fallisce |
|---|---|---|---|
| Oro | +1 da 100 monete, +2 da 250, +3 da 450, +4 da 650 | Dà tutto l'oro | Battaglia. L'oro resta |
| Un pg (non chi guida, e in piedi) | +4 | Resta come lettore per una stagione | Bandecus lo manda KO e si combatte in tre |
| Un racconto ogni autunno | +1 | Il patto del finale di oggi | Battaglia |
| La parte migliore nel libro | +2 | Bandecus diventa un personaggio memorabile | Battaglia |

In più, **+1 per ogni capo risparmiato**. Le monete fisse nel gioco sono circa 660 oltre agli incontri, quindi il +4 richiede di non aver speso quasi nulla.

#### Ingannare

Si sceglie il trucco, poi tre domande e un tiro. Una volta sola per partita.

| Trucco | Serve | Bonus | Se fallisce |
|---|---|---|---|
| Leggergli un finale falso | L'ultima pagina, che si ha sempre | +4 | Battaglia |
| Rivelargli il finale | Come sopra | +3 | Bandecus odia le anticipazioni: comincia già offeso e trattiene il fiato |
| Mostrargli i conti della Congrega | Registro delle offerte | +5 | Battaglia |

In più, +1 per ciascuno dei due indizi sul libro: il racconto di Nonna Ortica (chiedendole del libro, con il gruppo al completo) e la confessione di Gozzo (dopo lo scontro, se gli si parla).

Domande per "finale falso", come modello per gli altri due trucchi:

| Domanda | -2 | 0 | +1 | +2 |
|---|---|---|---|---|
| Chi l'ha scritta? | Non è firmata. È il suo difetto | Un monaco | Io | Lei |
| La carta sembra nuova | Era chiusa al buio, tra le ossa | È carta buona | È nuova | Quale carta? |
| E il drago, alla fine? | Se ne va, e nessuno capisce perché | Dorme | È felice | Muore |

- **Task:** T43, T50-T54.
- **Casi limite:** offrire un pg con un solo compagno in piedi; tutti KO tranne chi guida (l'offerta è disattivata); sconfitta dopo l'offerta fallita; strada già tentata; salvataggi vecchi senza indizi.
- **Accettazione:** CD mai visibile; probabilità come in 3.4; ogni fallimento porta alla battaglia; il pg KO non può agire; Bandecus colpisce 1, 2 e 4 bersagli.
- **Test:** tabella delle probabilità; tutte le combinazioni di risposte; simulatore di gruppo; conseguenze di ogni fallimento.

### G. Finali

Tre titoli, otto esiti. L'ultima frase resta dell'eroe che guida, e le sorti dei tre capi restano come oggi.

| Condizione | Finale | Cosa succede |
|---|---|---|
| Battaglia vinta | **L'ultima pagina** | Gli eroi scrivono il finale. I morti riposano, la strada si apre |
| Trattato, oro | **Un finale d'autore** | Bandecus va a cercare F.K. Cola, l'autore, per fargli scrivere altre storie. Il villaggio è libero e il gruppo al verde |
| Trattato, pg | **Un finale d'autore** | Il pg legge per una stagione e torna in autunno. Quattro versioni, una per eroe |
| Trattato, racconto | **Un finale d'autore** | Ogni autunno si va a raccontargli l'anno, con i dettagli |
| Trattato, parte migliore | **Un finale d'autore** | Il libro finisce bene, soprattutto per il drago |
| Ingannato, finale falso | **Un'altra storia** | Bandecus parte per cercare il seguito, che non esiste |
| Ingannato, rivelazione | **Un'altra storia** | "Finisce con una pagina bianca." Offeso con l'autore, abbandona il libro |
| Ingannato, registro | **Un'altra storia** | Dà la caccia alla Congrega. La mucca si salva, come oggi |
| Battaglia persa | Nessuno | Risveglio, si riprova. La storia non può finire |

**Dati:** `Ending` diventa `{ title, image, lines, last }` con chiave `EndingId`, più `variant` per l'esito. Tre immagini nuove o ritoccate, una per titolo.

- **Task:** T55, T56.
- **Casi limite:** il pg offerto non può dire l'ultima frase; Graele libera compare solo se coerente; `readSave` a fine partita dice quanti finali restano, e il testo "altri due" va corretto.
- **Accettazione:** ogni riga della tabella si raggiunge ed ha il suo testo. **Test:** ogni esito ha titolo, immagine, righe e quattro ultime frasi diverse.

### H. Grafica

Si resta nello stile attuale. Prima si scrive la guida, poi la si applica ai nuovi asset e, alla fine, si rifiniscono le texture esistenti.

**Guida di stile** (T05 la scrive per esteso in `docs/13-stile.md`):

| Regola | Valore |
|---|---|
| Risoluzione e tile | 240 × 160, tile 16 × 16 |
| Personaggi | 16 × 24 sulla mappa, 64 × 64 in battaglia, Bandecus 104 × 92 |
| Palette | Quella di `docs/08`. Colori nuovi solo come rampe di 3: ombra, base, luce |
| Contorni | Scuri (`INK`) su personaggi e oggetti, nessuno sul terreno |
| Luce | Dall'alto a sinistra. Ombre a terra verso il viola `#171128`, mai nero puro |
| Terreno | Chiazze morbide, niente ripetizioni visibili ogni 16 px |
| Tetti | Tre rampe: paglia, tegole viola, ardesia |
| Interni | Caldi se abitati, freddi se abbandonati. Almeno 5 arredi diversi per stanza |
| Caverna | Roccia `#2a2438` / `#3a3448` / `#4a4458`, acqua come al mulino |
| Goblin | Verde oliva spento, distinto dal verde acceso del miasma |

**Metodo:** come ora. Terreno, arredi e personaggi sulla mappa sono disegnati da codice. I goblin in battaglia nascono da codice e, se vuoi, li ridisegni con Gemini e li importi come gli altri nemici.

- **Task:** T05, T60-T62.
- **Rischi:** peggiorare ciò che funziona. Per ogni zona si guarda un prima e dopo, e si tiene solo ciò che approvi.
- **Accettazione:** anteprime esportate; nessun colore fuori guida; la mappa si carica in un tempo paragonabile a oggi.

---

## 5. Milestone e dipendenze

Ogni milestone finisce con una build giocabile dall'inizio alla fine.

| M | Contenuto | Si può giocare |
|---|---|---|
| M0 | Basi: eventi, salvataggio 3, passaggi, guida di stile | Il gioco di oggi, identico |
| M1 | Tetti, interni, torre | Il gioco di oggi, con gli edifici nuovi |
| M2 | Storia nuova e tutina | Prologo e villaggio con il nuovo obiettivo. **Il portone resta aperto senza pagina** |
| M3 | Battaglia di gruppo estesa, goblin | Come M2; i goblin si provano dalla console di sviluppo |
| M4 | Caverna | Tutto fino al portone, che ora chiede la pagina. Bandecus è ancora quello vecchio |
| M5 | Scontro finale e finali | La nuova storia completa |
| M6 | Rifinitura grafica, documenti, prova completa | Versione definitiva |

```mermaid
graph LR
  T01[T01 Eventi] --> T03[T03 Mappe e passaggi]
  T02[T02 Salvataggio 3] --> T03
  T01 --> T04[T04 Test confini]
  T03 --> T06[T06 Caselle nuove]
  T05[T05 Guida di stile] --> T06
  T06 --> T11[T11 Tetti]
  T06 --> T12[T12 Arredi]
  T06 --> T13[T13 Interni A]
  T06 --> T14[T14 Interni B]
  T11 --> T15[T15 Integrazione edifici]
  T12 --> T15
  T13 --> T15
  T14 --> T15
  T15 --> T16[T16 Torre]
  T16 --> T20[T20 Testi del libro]
  T05 --> T21[T21 Sprite tutina]
  T15 --> T22[T22 Indossare la tutina]
  T21 --> T22
  T20 --> T22
  T02 --> T30[T30 Gruppo esteso]
  T21 --> T31[T31 Sprite goblin]
  T30 --> T32[T32 Goblin e bilanciamento]
  T31 --> T32
  T06 --> T40[T40 Grafica caverna]
  T06 --> T41[T41 Mappa caverna]
  T03 --> T42[T42 Buio]
  T02 --> T43[T43 Dialoghi con CD]
  T22 --> T44[T44 Piena e prigionia]
  T40 --> T44
  T41 --> T44
  T42 --> T44
  T43 --> T44
  T32 --> T45[T45 Scontri, Gozzo, anello]
  T44 --> T45
  T32 --> T50[T50 Bandecus in gruppo]
  T50 --> T51[T51 Animazioni]
  T43 --> T52[T52 Testi trattare]
  T43 --> T53[T53 Testi ingannare]
  T45 --> T54[T54 Integrazione finale]
  T50 --> T54
  T52 --> T54
  T53 --> T54
  T54 --> T55[T55 Finali]
  T05 --> T56[T56 Immagini finali]
  T55 --> T60[T60 Terreno]
  T56 --> T60
  T51 --> T60
  T60 --> T61[T61 Vegetazione e arredi]
  T60 --> T62[T62 Sfondi]
  T61 --> T63[T63 Documenti]
  T62 --> T63
  T63 --> T64[T64 Prova completa]
```

### Ordine di lavoro

I task della stessa ondata vanno in parallelo, ognuno nel suo worktree. Alla fine di ogni ondata si fa il controllo qui sotto.

| Ondata | Task | Ondata | Task |
|---|---|---|---|
| 1 | T01, T02, T05 | 8 | T44, T50, T52, T53 |
| 2 | T03, T04, T21, T30, T43 | 9 | T45, T51, T56 |
| 3 | T06, T31, T42 | 10 | T54 |
| 4 | T11, T12, T13, T14, T32, T40, T41 | 11 | T55 |
| 5 | T15 | 12 | T60 |
| 6 | T16 | 13 | T61, T62 |
| 7 | T20, poi T22 | 14 | T63, poi T64 |

Le ondate mescolano le milestone per non lasciare fermo chi può lavorare. Il ramo principale resta comunque giocabile, perché ciò che non è ancora collegato non si vede.

**Controllo di fine ondata** (Opus):

1. Merge di un ramo alla volta. Conflitti risolti dal coordinatore.
2. `npx tsc --noEmit`, `npm test`, `npm run build`.
3. Review delle differenze rispetto al brief e alle interfacce della sezione 3.
4. In browser: nuova partita, un salvataggio della versione 2, e il tratto toccato dall'ondata.
5. A fine milestone: partita completa dal prologo a un finale.

---

## 6. Brief dei task

Chi riceve un task riceve **il brief comune, il brief del task e le sezioni citate**. Non vede la conversazione da cui nasce il piano.

### Brief comune

> **Progetto.** "I Sigilli di Rovoscuro", gioco di ruolo 2D per browser: TypeScript strict, Phaser 4, Vite, Vitest. Testi e commenti in italiano, nomi nel codice in inglese. Cupo ma ironico.
>
> **Leggi prima:** `ROADMAP.md` (le sezioni citate), `docs/09-tecnica.md`, e per i testi `docs/12-dialoghi.md`, sezione "Voci".
>
> **Regole.**
> - Modifica solo i file elencati. Se ne serve un altro, fermati e scrivilo nel rapporto.
> - `core/` ed `engine/` non importano Phaser. `engine/` non importa da `core/`, `data/`, `scenes/`.
> - Non cambiare le interfacce della sezione 3.
> - Non mostrare mai al giocatore CD, difese, probabilità o conseguenze nascoste: solo bonus, totale ed esito.
> - Tutto originale: niente nomi, sprite, mappe o testi di altri giochi. Gozzo è una parodia, non una citazione.
> - Ludo parla poco ma punge, soprattutto Axel; mai "Mh". Esau è preciso e letterale, e la battuta non è mai sul suo essere autistico. Sigrid non ammette di non saper leggere. Axel ringrazia sempre.
> - I caratteri del gioco sono in `src/ui/glyphs.ts`: non usare segni che non ci sono.
> - Non indebolire un test per farlo passare.
>
> **Prima di consegnare:** `npx tsc --noEmit` e `npm test` verdi. Un solo commit sul tuo ramo. Nel rapporto: cosa hai fatto, cosa non hai verificato, dubbi.

### M0. Basi

**T01 · Eventi della mappa** · Opus · L
- **Fai:** dividi `MapScene` come in 3.2 e 3.3. Solo spostamenti, nessun cambio di comportamento.
- **Leggi:** `src/scenes/MapScene.ts`, `MapProps.ts`; sezioni 3.2, 3.3, 4.A.
- **Modifica:** `src/scenes/MapScene.ts`, `src/scenes/map/*` (nuovi).
- **Accettazione:** `MapScene.ts` sotto le 350 righe; l'ordine delle interazioni è quello di oggi. Prologo giocato in browser fino al ponte.
- **Test:** `tests/interactions.test.ts`: id unici, e per ogni casella interattiva risponde l'evento giusto.

**T02 · Salvataggio versione 3** · Opus · M
- **Fai:** campi e conversione di 3.7. `map` vale `mondo` se manca. La tabella che sposta le posizioni è una funzione che riceve i rettangoli degli edifici: i dati li mette T15.
- **Leggi:** `src/core/save.ts`, `session.ts`, `tests/save.test.ts`; 3.7.
- **Modifica:** `src/core/save.ts`, `src/core/session.ts`, `src/core/heroState.ts` (campo `outfit`), `tests/save.test.ts`.
- **Accettazione:** versioni 1 e 2 si leggono; campi nuovi rovinati fanno rifiutare il file; `stash` torna identico.
- **Test:** un testo fisso della versione 2, da non rigenerare, come quello della tappa 4.

**T03 · Mappe e passaggi** · Opus · L · dopo T01, T02
- **Fai:** 3.1: `MapDef`, `checkMaps`, `loadMap`, `travel` con dissolvenza. Sposta `grid`, `sight`, `rng` in `engine/`, lasciando in `core/` file che li riesportano.
- **Leggi:** `src/core/grid.ts`, `src/art/world.ts` (`createGround`, `visibleTiles`), `src/data/world.ts`; 3.1.
- **Modifica:** `src/engine/{maps,grid,sight,rng}.ts`, `src/core/{grid,sight,rng}.ts`, `src/scenes/MapScene.ts`, `src/scenes/MapProps.ts`, `src/scenes/map/{context,director,travel}.ts`, `src/data/maps.ts` (nuovo, solo `mondo`).
- **Accettazione:** con una mappa di prova si va e si torna dieci volte senza immagini doppie né memoria che cresce; salvare e ricaricare in una mappa interna funziona.
- **Test:** `tests/maps.test.ts` con passaggi validi e rotti.

**T04 · Test dei confini** · Haiku · S · dopo T01
- **Fai:** un test che legge le righe `import` di `src/engine` e `src/core` e applica la regola di 4.A. Elenco delle 14 importazioni ammesse, tra valori e tipi, preso dal codice di oggi.
- **Modifica:** `tests/boundaries.test.ts` (nuovo).
- **Accettazione:** passa oggi; fallisce se si aggiunge un'importazione vietata (provalo e poi togli la prova). Se `src/engine` non esiste ancora, il test passa.

**T05 · Guida di stile** · Sonnet · S
- **Fai:** scrivi per esteso la guida di 4.H, ricavando rampe e regole dal codice di disegno.
- **Leggi:** `docs/08-grafica-audio.md`, `src/art/{pixels,world,walkers,heroArt}.ts`; 4.H.
- **Modifica:** `docs/13-stile.md` (nuovo).
- **Accettazione:** ogni colore citato ha codice e uso; c'è una rampa per tetti, interni, roccia, goblin, tutina.

### M1. Case, tetti e interni

**T06 · Caselle nuove** · Opus · M · dopo T03, T05
- **Fai:** aggiungi i tipi di casella e un disegno provvisorio per ognuno, così i task dopo lavorano su file separati. Simboli: `A` tetto, `O` porta, `M` roccia, `;` terra di caverna, `u` letto del fiume, `H` diga, `s` roccia tagliente, `x` uscita. Per gli interni: tavolo, sedia, camino, botte, libreria, tappeto, letto doppio, bancone, manichino, filatoio, macina, sarcofago, candela, specchio, stuoia d'uscita (simboli liberi a tua scelta, elencati in `docs/09`). Camminabili: `O`, `;`, `u`, `x`, tappeto, stuoia.
- **Modifica:** `src/engine/grid.ts`, `src/art/world.ts` (solo l'aggancio), `src/art/tiles/{roof,interior,cave}.ts` (nuovi), `docs/09-tecnica.md`.
- **Accettazione:** la mappa di oggi si disegna identica; ogni simbolo nuovo si disegna.
- **Test:** ogni tipo di casella ha un disegno.

**T11 · Tetti** · Sonnet · M · dopo T06
- **Fai:** i tre tetti di 4.C, con bordi, comignoli, muschio e porta. Devono funzionare per ingombri da 5 × 4 a 9 × 8.
- **Leggi:** `docs/13-stile.md`, `src/art/tiles/roof.ts`.
- **Modifica:** `src/art/tiles/roof.ts`.
- **Accettazione:** anteprima dei tre tetti su tre misure, senza ripetizioni evidenti.

**T12 · Arredi degli interni** · Sonnet · L · dopo T06
- **Fai:** pavimenti (legno, pietra, terra), pareti e tutti gli arredi elencati in T06.
- **Modifica:** `src/art/tiles/interior.ts`.
- **Accettazione:** anteprima con ogni arredo; contorni e luce come da guida; camino e candela animati a 2 fotogrammi.

**T13 · Interni di Piazza, Frutteto, Ortica e campo** · Sonnet · M · dopo T06
- **Fai:** otto mappe della tabella 4.C: `casa-mercante`, `casa-libri`, `casa-segreti`, `casa-cuscini`, `casa-frutteto`, `magazzino`, `ortica`, `cantina`. Per ognuna esporta anche dove finiscono casse, scaffali e persone, con il **nome salvato di oggi** (per esempio `35,16`).
- **Leggi:** `src/data/{village,camp}.ts`; 3.1, 4.C.
- **Modifica:** `src/data/interiors/west.ts`, `tests/interiors-west.test.ts` (nuovi).
- **Accettazione:** misure come da tabella; almeno 5 arredi diversi; piante diverse tra loro; tutto raggiungibile dalla porta.

**T14 · Interni di Filanda, Mulino e Cimitero** · Sonnet · M · dopo T06
- **Fai:** come T13 per `tintoria`, `sartoria`, `casa-filatori`, `mulino`, `caserma`, `cripta`. In `tintoria` aggiungi una cassa di nome `tutina`. Le stanze dei capi hanno almeno 3 caselle libere davanti al capo.
- **Modifica:** `src/data/interiors/east.ts`, `tests/interiors-east.test.ts` (nuovi).
- **Accettazione:** come T13; bastone in `tintoria`, teschio e avvelenatrice in `mulino`.

**T15 · Integrazione degli edifici** · Opus · L · dopo T11-T14
- **Fai:** tetti e porte nella mappa esterna, passaggi, campo `map` per capi, guardie, oggetti e casse, zone per mappa, dati di conversione per T02. Nonna Ortica cura e fa risvegliare nel suo interno.
- **Modifica:** `src/data/{village,camp,world,zones,bosses,maps}.ts`, `src/scenes/MapScene.ts`, `src/scenes/map/*`, `src/core/save.ts`, `tests/{village,camp,save}.test.ts`.
- **Accettazione:** quella di C. I test di raggiungibilità passano a più mappe senza perdere controlli.

**T16 · Torre** · Sonnet · M · dopo T15
- **Fai:** interno `torre` con due ali, casse, erba e tana; muri al posto delle aperture laterali del cortile; portone in 47-48,6. Per ora sempre aperto.
- **Leggi:** `src/data/village.ts` righe 0-12 della mappa, `src/scenes/map/dragon.ts`.
- **Modifica:** `src/data/interiors/tower.ts`, `src/data/{village,maps,zones}.ts`, `src/scenes/MapProps.ts` (Bandecus si anima nella sua mappa), `tests/village.test.ts`.
- **Accettazione:** si arriva a Bandecus e si finisce il gioco; un salvataggio vecchio nella torre riparte dal cortile.

### M2. Storia e tutina

**T20 · Testi del libro** · Sonnet · M · dopo T16
- **Fai:** le righe della sezione 2, in forma neutra per ogni eroe. Aggiungi "Chiedi del libro" da Nonna Ortica con il gruppo al completo: registra `indizio-ortica` in `opened`. Due cartelli o epitaffi che accennano al libro.
- **Modifica:** `src/data/{dialogues,village}.ts`, `src/data/finale.ts` (solo `before`), `src/scenes/MapScene.ts` (prologo), `src/scenes/map/camp.ts`, `docs/{03-storia,12-dialoghi}.md`.
- **Accettazione:** un giocatore nuovo sa entro la visita a Nonna Ortica perché è lì, cosa manca e chi lo ha. Prologo non più lungo di 4 righe.

**T21 · Sprite della tutina** · Sonnet · M · dopo T05
- **Fai:** le 4 texture di 4.E: `walk-esau-fantino`, `fight-esau-fantino` e le versioni `-armed`.
- **Leggi:** `img/img_ref/esau_ref.jpeg`, `src/art/{walkers,heroArt,fighters}.ts`.
- **Modifica:** `src/art/{walkers,heroArt,fighters}.ts`, `tests/outfit.test.ts` (nuovo).
- **Accettazione:** si riconosce Esau; tinta unita, attillata, senza cappotto. `heroTexture` accetta `outfit` facoltativo e senza si comporta come oggi.

**T22 · Indossare la tutina** · Sonnet · S · dopo T15, T20, T21
- **Fai:** cassa `tutina`, dialogo di 4.E, voce "Vesti" nel menu di Esau.
- **Modifica:** `src/scenes/map/{search,partyMenu}.ts`, `src/data/outfits.ts` (nuovo), `src/scenes/MapScene.ts` (texture), `docs/12-dialoghi.md`.
- **Accettazione:** quella di E.

### M3. Battaglia di gruppo e goblin

**T30 · Battaglia di gruppo estesa** · Opus · L · dopo T02
- **Fai:** 3.5: gruppi senza capo, bersagli multipli, più azioni per giro, esperienza sommata, sfondo per gruppo. Bandecus **non** ancora.
- **Modifica:** `src/core/{skirmish,battle,fighter}.ts`, `src/data/gangs.ts`, `src/scenes/{SkirmishScene,BattleScene}.ts`, `tests/{skirmish.test,groupSimulator}.ts`.
- **Accettazione:** test dei tre capi verdi senza cambiare le soglie; un colpo a 4 bersagli mostra 4 danni nella vista d'insieme.
- **Test:** moltiplicatori con 4, 3, 2, 1 in piedi; vittoria solo quando cadono tutti; esperienza sommata.

**T31 · Sprite dei goblin** · Sonnet · M · dopo T21
- **Fai:** `sgherro`, `corazzato` (con e senza pentola), `gozzo` (visibile e svanito), `pastoperlupi` solo sulla mappa. Mappa e battaglia.
- **Modifica:** `src/art/goblinArt.ts` (nuovo), `src/art/{walkers,fighters}.ts`.
- **Accettazione:** i quattro si distinguono a colpo d'occhio; verde diverso da quello del miasma; Gozzo è un personaggio originale.

**T32 · Goblin e bilanciamento** · Opus · M · dopo T30, T31
- **Fai:** numeri e comportamenti di 4.D, i quattro gruppi, animazioni di base in `fx/`.
- **Modifica:** `src/data/{goblins,creatures,gangs}.ts`, `src/core/{battle,skirmish}.ts`, `src/fx/{goblins,index}.ts`, `src/scenes/SkirmishScene.ts` (visi), `tests/goblins.test.ts` (nuovo).
- **Accettazione:** livello 10 contro gruppo a 11, gioco attento. Scontro 1 senza oggetti: 90-98%. Scontri 2 e 3: 92-99%. Gozzo: 80-92%. Durata sotto 6 giri, Gozzo sotto 9.

### M4. Caverna

**T40 · Grafica della caverna** · Sonnet · M · dopo T06
- **Fai:** roccia, terra, letto del fiume, diga, roccia tagliente, uscite, sfondo `battle-bg-cave`, immagine della piena.
- **Modifica:** `src/art/tiles/cave.ts`, `src/art/caveBackdrop.ts` (nuovo).
- **Accettazione:** al buio si distinguono pareti e passaggi.

**T41 · Mappa della caverna** · Sonnet · S · dopo T06
- **Fai:** la mappa di 4.D, copiata tale e quale, con posizioni e passaggi.
- **Modifica:** `src/data/cave.ts`, `tests/cave-map.test.ts` (nuovi).
- **Accettazione:** il test dimostra che nessuno scontro si aggira e che, vinti tutti, si raggiunge ogni punto.

**T42 · Buio** · Sonnet · S · dopo T03
- **Fai:** 3.6.
- **Modifica:** `src/art/lantern.ts` (nuovo), `src/scenes/map/darkness.ts` (nuovo), `src/scenes/MapScene.ts` (aggancio).
- **Accettazione:** 3 caselle e mezzo visibili; nessuno scatto durante il passo; le mappe normali non cambiano.

**T43 · Dialoghi con CD variabile** · Opus · M · dopo T02
- **Fai:** 3.4: regole e una funzione che le mostra a schermo con `ChoiceMenu`.
- **Modifica:** `src/engine/parley.ts`, `src/scenes/map/parley.ts`, `tests/parley.test.ts` (nuovi).
- **Accettazione:** la tabella di 3.4 è riprodotta dal test; a schermo la CD non compare mai; Esc non annulla a metà.

**T44 · Piena e prigionia** · Sonnet · L · dopo T22, T40-T43
- **Fai:** frana del canale all'apertura della Porta, scena d'ingresso, sequestro in `stash`, prigionia, corda, Pastoperlupi, casse con la roba.
- **Leggi:** 4.D, 3.3, 3.4, 3.7; `src/core/checks.ts`.
- **Modifica:** `src/scenes/map/cave.ts`, `src/core/captivity.ts` (nuovi), `src/scenes/map/chiefs.ts` (apertura della Porta), `src/scenes/MapScene.ts`, `src/data/{caveLines,maps,zones,village}.ts`, `tests/captivity.test.ts` (nuovo), `docs/12-dialoghi.md`.
- **Accettazione:** con tutti i tiri a 1 ci si libera entro sei tentativi; uscire e ricaricare in ogni passo funziona; la roba torna identica.

**T45 · Scontri, Gozzo e anello** · Sonnet · M · dopo T32, T44
- **Fai:** i quattro scontri sulla mappa, sconfitta, pagina, anello, confessione di Gozzo (`indizio-gozzo`), scala per la torre, portone chiuso senza `ultima-pagina`.
- **Modifica:** `src/scenes/map/cave.ts`, `src/data/caveLines.ts`, `src/data/{maps,interiors/tower}.ts`, `src/scenes/map/{doors,partyMenu}.ts`, `tests/cave.test.ts` (nuovo), `docs/12-dialoghi.md`.
- **Accettazione:** quella di D; l'anello funziona con ognuno dei quattro; non ci si può chiudere fuori dalla torre.

### M5. Scontro finale e finali

**T50 · Bandecus in gruppo** · Opus · L · dopo T32
- **Fai:** 4.F, "Combattere". Togli il drago dal duello solo quando il nuovo è pronto.
- **Modifica:** `src/core/{skirmish,battle}.ts`, `src/data/{bosses,gangs}.ts`, `src/scenes/SkirmishScene.ts` (posto e misura di Bandecus), `tests/{bosses.test,dragon.test,groupSimulator}.ts`.
- **Accettazione:** obiettivi di 4.F rispettati su almeno 1000 scontri per caso; i test del drago in duello sono sostituiti da test equivalenti, non cancellati.

**T51 · Animazioni di Bandecus** · Sonnet · M · dopo T50
- **Fai:** Colpo di Coda, Colpo d'Ala, Soffio su quattro, libro che si chiude al cambio di fase.
- **Modifica:** `src/fx/{foes,index}.ts`, `src/art/bossArt.ts` (libro aperto nella prima fase), `tests/fx.test.ts`.
- **Accettazione:** il colpo parte da lui e arriva a tutti i bersagli; con A si accorcia.

**T52 · Testi del trattare** · Sonnet · M · dopo T43
- **Fai:** le tre domande di 4.F con le reazioni, le quattro offerte, riuscita e fallimento di ognuna, e le battute per ogni pg offerto.
- **Modifica:** `src/data/parley/treat.ts`, `tests/treat.test.ts` (nuovi).
- **Accettazione:** ogni domanda ha -2, 0, +1, +2; nessuna reazione dice se la risposta era giusta in modo esplicito.

**T53 · Testi dell'ingannare** · Sonnet · M · dopo T43
- **Fai:** i tre trucchi di 4.F, con tre domande ciascuno.
- **Modifica:** `src/data/parley/trick.ts`, `tests/trick.test.ts` (nuovi).
- **Accettazione:** come T52. Il registro riusa le battute dei revisori di oggi.

**T54 · Integrazione dello scontro finale** · Opus · M · dopo T45, T50, T52, T53
- **Fai:** scelta dell'approccio, bonus, conseguenze, tentativo unico, passaggio al finale con l'esito.
- **Modifica:** `src/scenes/map/dragon.ts`, `src/core/finale.ts`, `tests/finale.test.ts`.
- **Accettazione:** ogni riga delle tabelle di 4.F provata; `EndingScene` riceve `{ ending, variant, session }`.

**T55 · Finali** · Sonnet · M · dopo T54
- **Fai:** la tabella di 4.G.
- **Modifica:** `src/data/finale.ts`, `src/scenes/EndingScene.ts`, `tests/endings.test.ts` (nuovo), `docs/{03-storia,12-dialoghi}.md`.
- **Accettazione:** quella di G.

**T56 · Immagini dei finali** · Sonnet · M · dopo T05
- **Fai:** tre immagini: il gruppo che scrive la pagina, Bandecus che parte col libro, Bandecus che cerca un'altra storia. Mantieni le chiavi attuali: `ending-combattere`, `ending-trattare`, `ending-ingannare`.
- **Modifica:** `src/art/backdrops.ts`.
- **Accettazione:** 240 × 160, leggibili con il riquadro di testo davanti.

### M6. Rifinitura

**T60 · Terreno** · Sonnet · M · dopo T51, T55, T56
- **Fai:** sentieri, erba, canale, muri e palizzate più curati, dentro la guida.
- **Modifica:** `src/art/world.ts`, `src/art/backdrops.ts` (riceve lo sfondo del villaggio, per T62). **Accettazione:** prima e dopo affiancati; approvazione dell'utente.

**T61 · Vegetazione e arredi esterni** · Sonnet · M · dopo T60
- **Fai:** alberi con più varianti, erba alta, lapidi, tini, casse. Separali in un file proprio.
- **Modifica:** `src/art/props.ts` (nuovo), `src/art/world.ts`. **Accettazione:** come T60.

**T62 · Sfondi di battaglia** · Sonnet · S · dopo T60
- **Fai:** sfondo del villaggio e della torre allo stesso livello di quello della caverna.
- **Modifica:** `src/art/backdrops.ts`. Lo sfondo del villaggio lo ha già spostato qui T60. **Accettazione:** come T60.

**T63 · Documenti** · Haiku · S · dopo T61, T62
- **Fai:** allinea README e `docs/` al gioco. Registra le decisioni nuove, da D63 in poi, senza cancellare quelle superate. `docs/01` e `docs/06` dicono ancora "una sola mappa".
- **Modifica:** `README.md`, `docs/*`. **Accettazione:** nessuna affermazione smentita dal codice.

**T64 · Prova completa** · Opus · M · dopo T63
- **Fai:** partita intera con ogni approccio, un salvataggio per ogni versione, schermo da telefono. Correzioni comprese.
- **Accettazione:** tutti gli esiti di 4.G visti; nessun errore in console; nessun blocco.

---

## 7. Tabella finale

"In parallelo con" elenca i task della stessa ondata. I percorsi sono dentro `src/` se non indicato.

| Task | Dipendenze | Modello | Complessità | Parallelizzabile | File toccati |
|---|---|---|---|---|---|
| T01 Eventi della mappa | - | Opus 5.6 | L | T02, T05 | `scenes/MapScene`, `scenes/map/*` |
| T02 Salvataggio 3 | - | Opus 5.6 | M | T01, T05 | `core/save`, `core/session`, `core/heroState` |
| T05 Guida di stile | - | Sonnet 5.6 | S | T01, T02 | `docs/13-stile.md` |
| T03 Mappe e passaggi | T01, T02 | Opus 5.6 | L | T04, T21, T30, T43 | `engine/{maps,grid,sight,rng}`, `core/{grid,sight,rng}`, `scenes/MapScene`, `scenes/MapProps`, `scenes/map/{context,director,travel}`, `data/maps` |
| T04 Test dei confini | T01 | Haiku 5.5 | S | T03, T21, T30, T43 | `tests/boundaries` |
| T21 Sprite tutina | T05 | Sonnet 5.6 | M | T03, T04, T30, T43 | `art/{walkers,heroArt,fighters}` |
| T30 Gruppo esteso | T02 | Opus 5.6 | L | T03, T04, T21, T43 | `core/{skirmish,battle,fighter}`, `data/gangs`, `scenes/{SkirmishScene,BattleScene}` |
| T43 Dialoghi con CD | T02 | Opus 5.6 | M | T03, T04, T21, T30 | `engine/parley`, `scenes/map/parley` |
| T06 Caselle nuove | T03, T05 | Opus 5.6 | M | T31, T42 | `engine/grid`, `art/world`, `art/tiles/*`, `docs/09` |
| T31 Sprite goblin | T21 | Sonnet 5.6 | M | T06, T42 | `art/goblinArt`, `art/{walkers,fighters}` |
| T42 Buio | T03 | Sonnet 5.6 | S | T06, T31 | `art/lantern`, `scenes/map/darkness`, `scenes/MapScene` |
| T11 Tetti | T06 | Sonnet 5.6 | M | Ondata 4 | `art/tiles/roof` |
| T12 Arredi | T06 | Sonnet 5.6 | L | Ondata 4 | `art/tiles/interior` |
| T13 Interni A | T06 | Sonnet 5.6 | M | Ondata 4 | `data/interiors/west` |
| T14 Interni B | T06 | Sonnet 5.6 | M | Ondata 4 | `data/interiors/east` |
| T32 Goblin | T30, T31 | Opus 5.6 | M | Ondata 4 | `data/{goblins,creatures,gangs}`, `core/{battle,skirmish}`, `fx/{goblins,index}`, `scenes/SkirmishScene` |
| T40 Grafica caverna | T06 | Sonnet 5.6 | M | Ondata 4 | `art/tiles/cave`, `art/caveBackdrop` |
| T41 Mappa caverna | T06 | Sonnet 5.6 | S | Ondata 4 | `data/cave` |
| T15 Integrazione edifici | T11, T12, T13, T14 | Opus 5.6 | L | No | `data/{village,camp,world,zones,bosses,maps}`, `scenes/MapScene`, `scenes/map/*`, `core/save` |
| T16 Torre | T15 | Sonnet 5.6 | M | No | `data/interiors/tower`, `data/{village,maps,zones}`, `scenes/MapProps` |
| T20 Testi del libro | T16 | Sonnet 5.6 | M | No | `data/{dialogues,village,finale}`, `scenes/MapScene`, `scenes/map/camp`, `docs/{03,12}` |
| T22 Indossare la tutina | T15, T20, T21 | Sonnet 5.6 | S | No | `scenes/map/{search,partyMenu}`, `data/outfits`, `scenes/MapScene`, `docs/12` |
| T44 Piena e prigionia | T22, T40, T41, T42, T43 | Sonnet 5.6 | L | T50, T52, T53 | `scenes/map/{cave,chiefs}`, `core/captivity`, `scenes/MapScene`, `data/{caveLines,maps,zones,village}`, `docs/12` |
| T50 Bandecus in gruppo | T32 | Opus 5.6 | L | T44, T52, T53 | `core/{skirmish,battle}`, `data/{bosses,gangs}`, `scenes/SkirmishScene` |
| T52 Testi trattare | T43 | Sonnet 5.6 | M | T44, T50, T53 | `data/parley/treat` |
| T53 Testi ingannare | T43 | Sonnet 5.6 | M | T44, T50, T52 | `data/parley/trick` |
| T45 Scontri, Gozzo, anello | T32, T44 | Sonnet 5.6 | M | T51, T56 | `scenes/map/{cave,doors,partyMenu}`, `data/{caveLines,maps}`, `data/interiors/tower`, `docs/12` |
| T51 Animazioni Bandecus | T50 | Sonnet 5.6 | M | T45, T56 | `fx/{foes,index}`, `art/bossArt` |
| T56 Immagini finali | T05 | Sonnet 5.6 | M | T45, T51 | `art/backdrops` |
| T54 Integrazione finale | T45, T50, T52, T53 | Opus 5.6 | M | No | `scenes/map/dragon`, `core/finale` |
| T55 Finali | T54 | Sonnet 5.6 | M | No | `data/finale`, `scenes/EndingScene`, `docs/{03,12}` |
| T60 Terreno | T51, T55, T56 | Sonnet 5.6 | M | No | `art/world`, `art/backdrops` |
| T61 Vegetazione e arredi | T60 | Sonnet 5.6 | M | T62 | `art/props`, `art/world` |
| T62 Sfondi | T60 | Sonnet 5.6 | S | T61 | `art/backdrops` |
| T63 Documenti | T61, T62 | Haiku 5.5 | S | No | `README.md`, `docs/*` |
| T64 Prova completa | T63 | Opus 5.6 | M | No | Correzioni dove servono |

**Totale:** 36 task, di cui 11 Opus, 23 Sonnet, 2 Haiku. Haiku ha poco perché quasi tutto il lavoro è di disegno, testi o integrazione.
