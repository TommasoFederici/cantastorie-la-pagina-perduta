# Avanzamento

Stato della [ROADMAP](ROADMAP.md). Lo aggiorna solo il master, alla fine di ogni ondata. Chi riprende il lavoro parte da qui e da `git log`.

## Regole del lavoro autonomo

- Si lavora solo sul ramo `roadmap/ultima-pagina`. Niente merge su `main`, push solo quando lo chiede l'utente, nessun comando su server remoti.
- Ogni task delegato va in un worktree con ramo proprio. Il master fa review, merge e controllo di fine ondata (ROADMAP, sezione 5).
- Un'ondata si segna fatta solo con tipi, test e build verdi e il gioco provato in browser.
- Nei dubbi si sceglie l'opzione più prudente, la si annota qui sotto e si va avanti.
- Se un task fallisce due volte lo riprende il master. Se resta bloccato si annota e si passa a ciò che non ne dipende.
- **Ci si ferma prima di T60:** la rifinitura grafica (M6) richiede l'approvazione dell'utente.

## Ondate

| Ondata | Task | Stato | Commit |
|---|---|---|---|
| 1 | T01, T02, T05 | fatta | `94aee17` |
| 2 | T03, T04, T21, T30, T43 | fatta | `15f59ea` e merge seguenti |
| 3 | T06, T31, T42 | fatta | `8bc846c` e precedenti |
| 4 | T11, T12, T13, T14, T32, T40, T41 | fatta | merge fino a T40 |
| 5 | T15 | fatta | `6d4d23c` |
| 6 | T16 | fatta | `9e13aff` |
| 7 | T20, poi T22 | fatta | `a9ac51e`, `8853d57` |
| 8 | T44, T50, T52, T53 | fatta | `f80a08f`, `22fd12a`, `f56a524` |
| 9 | T45, T51, T56 | fatta | `f80a08f`, `8a93244`, `982c254` |
| 10 | T54 | fatta | `dfb711a` |
| 11 | T55 | fatta | `dfb711a` |

## In corso

Niente. Le ondate 1-11 (M0-M5) sono chiuse e i testi principali sono stati rivisti con l'utente. **La M6 (da T60) non si comincia per ora**, per scelta dell'utente.

## Decisioni prese in autonomia

- La scrittura di `.git/info/exclude` è stata negata dai permessi: `.claude/worktrees/` compare quindi tra i file non tracciati finché esiste un worktree. Si fa commit solo su percorsi espliciti (mai `git add -A`) e i test si lanciano con `npx vitest run --dir tests`, altrimenti Vitest legge anche quelli dei worktree.
- Esperienza e monete si sommano solo nei gruppi senza capo: sommarle anche con un capo avrebbe cambiato i tre scontri di oggi (T30).
- La tutina lascia a Esau gli stivali di cuoio (T21).
- **Caverna a grotte irregolari**, quasi spoglia, brandine solo nella grotta grande, prigione nuda: indicazione data dall'utente durante il lavoro. La mappa di ROADMAP 4.D è stata riscritta (T41).
- I goblin non hanno un'essenza. Gozzo, quando ricompare, attacca con vantaggio oltre ai 2d6 in più (T32).
- Gli scontri dei goblin sono tarati su un giocatore attento: circa 97%, 96% e 90% di vittorie simulate. Con una strategia più ingenua si scende a 88%, 87% e 68% (T32).
- **Bandecus** (T50): livello 12, 410 PF, Potere 8, due azioni per giro. Il Soffio vale 1,5 e arriva dopo un giro intero di preavviso. I colpi larghi si alternano.
- **Goblin ridisegnati dall'utente:** le immagini stanno in `img/nemici_nuovi/` (fuori da git) e si importano con `python tools/import-sprites.py`. Il secondo `corazzato`, senza pentola, è stato rinominato `corazzato-spentolato`: due file con lo stesso nome bloccavano l'importazione.
- **Ingresso della caverna** (indicazione dell'utente): la scossa butta giù gli alberi della sponda sud, un tronco porta nel letto del canale e si entra verso nord. L'inquadratura va a vedere la caduta.
- La piena arriva dopo tre passi nella caverna. Dalla prigione ci si libera sempre, anche con i dadi peggiori (T44).
- Chi perde nella caverna si risveglia nella prigione, slegato e curato. Finché la roba è sequestrata non si perdono monete. Dopo Gozzo la partita si salva da sola (T45).
- Trattare e ingannare si tentano una volta sola per partita. Il vecchio requisito dei due capi risparmiati non c'è più: ogni capo risparmiato aiuta soltanto (T54).
- Rivelare il finale e fallire fa cominciare Bandecus offeso, con il fiato già trattenuto: tutti hanno comunque un turno per ripararsi (T54).
- L'autore del Libro è **F.K. Cola** (indicazione dell'utente): lo nomina Nonna Ortica al primo incontro, e nel finale «oro» Bandecus va a cercarlo per fargli scrivere altre storie. Sostituisce Fefi, il copista.
- Si può riprendere un salvataggio fatto su una casella liberata, come la frana o la Porta di Pietra. Prima si ripartiva dall'ultimo riposo.

## Provato in browser

Partita nuova con Axel fino a Bandecus, a tappe e con ricaricamenti: prologo, tre capi, Porta di Pietra, scossa, tronco, piena, prigionia (tutti i tiri falliti), quattro scontri dei goblin, casse, pagina, anello, confessione di Gozzo, scala, cortile, torre. **I combattimenti sono stati vinti da uno strumento di prova** che cura gli eroi e porta i nemici a 1 PF.
Tutti gli otto esiti visti fino in fondo, partendo da un salvataggio davanti a Bandecus. Visti anche la rivelazione fallita, il lettore bocciato con lo scontro in tre, le risposte di Nonna Ortica sul libro, le animazioni di Bandecus, la sconfitta in caverna e gli interni di mercante, filatori e frutteto.

## Non verificato

- **Difficoltà con una persona alla tastiera:** l'equilibrio di goblin e Bandecus è tarato solo con simulazioni.
- «Rimetti il cappotto» per la tutina, nel menu del gruppo.
- Il lettore è stato visto solo con Ludo; le altre tre versioni sono coperte dai test.
- Un salvataggio fatto dentro la vecchia torre, possibile solo su questo ramo, riparte dall'ultimo riposo.

## Da rivedere con l'utente

Testi nuovi scritti dal master o dai sotto-agenti. **Tutti approvati dall'utente il 25 dicembre 2026:**

- ~~Goblin~~ **rivisti con l'utente** (`src/data/goblins.ts`, `src/core/battle.ts`): presentazioni («Nuje simmo Gozzo. Tutti e uno.»), mosse («Bastonata», «Mazzata», «Accettata», «Nun Ce Simmo», «Stammo Ccà») e note di battaglia («Si fa coraggio», «Pentola in testa», «Non c'è. Dice lui»).
- ~~Nomi dei luoghi~~ **approvati** (`src/data/interiors/`): «Casa dei libri», «Casa dei segreti», «Magazzino del frutteto», «Sartoria Cocciniglia», «Caserma», «Cripta».
- ~~Libro e trama~~ **rivisti con l'utente** (T20, `src/data/dialogues.ts`, `src/data/village.ts`): prologo, Nonna Ortica, biglietti e cartelli.
- ~~Tutina~~ **approvata** (T21, T22): battute dei quattro eroi e di Nonna Ortica.
- ~~Trattare e ingannare~~ **rivisti con l'utente** (T52, T53, `src/data/parley/`): domande, risposte, offerte e trucchi. «Perché vuole sapere come finisce» è stata accorciata per entrare nel menu; Sigrid risponde «SIGRID SIGRID SIGRID».
- ~~Caverna~~ **rivista con l'utente**, goblin con parlata storta e un po' napoletana (T44, T45, `src/data/caveLines.ts`): tutto, compresi Pastoperlupi, anello e Gozzo.
- ~~Finali~~ **rivisti con l'utente** (T55, `src/data/finale.ts`): tre titoli, otto racconti, trentadue ultime frasi.
- ~~Scossa~~ **rivista con l'utente** (`src/data/village.ts`): le due frasi sugli alberi e sul buco.

I testi della caverna e dei finali sono raccolti in `docs/12-dialoghi.md`.
