# Avanzamento

Stato della [ROADMAP](ROADMAP.md). Lo aggiorna solo il master, alla fine di ogni ondata. Chi riprende il lavoro parte da qui e da `git log`.

## Regole del lavoro autonomo

- Si lavora solo sul ramo `roadmap/ultima-pagina`. Niente merge su `main`, niente push, nessun comando su server remoti.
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
| 5 | T15 | da fare | |
| 6 | T16 | da fare | |
| 7 | T20, poi T22 | da fare | |
| 8 | T44, T50, T52, T53 | da fare | |
| 9 | T45, T51, T56 | da fare | |
| 10 | T54 | da fare | |
| 11 | T55 | da fare | |

## In corso

Ondata 5: T15 (master), edifici collegati alla mappa esterna.

## Decisioni prese in autonomia

- La scrittura di `.git/info/exclude` è stata negata dai permessi: `.claude/worktrees/` compare quindi tra i file non tracciati finché esiste un worktree. Si fa commit solo su percorsi espliciti (mai `git add -A`) e i test si lanciano con `npx vitest run --dir tests`, altrimenti Vitest legge anche quelli dei worktree.
- Esperienza e monete si sommano solo nei gruppi senza capo: sommarle anche con un capo avrebbe cambiato i tre scontri di oggi (T30).
- La tutina lascia a Esau gli stivali di cuoio (T21).
- **Caverna a grotte irregolari**, quasi spoglia, brandine solo nella grotta grande, prigione nuda: indicazione data dall'utente durante il lavoro. La mappa di ROADMAP 4.D è stata riscritta (T41).
- I goblin non hanno un'essenza. Gozzo, quando ricompare, attacca con vantaggio oltre ai 2d6 in più (T32).
- Gli scontri dei goblin sono tarati su un giocatore attento: circa 97%, 96% e 90% di vittorie simulate. Con una strategia più ingenua si scende a 88%, 87% e 68% (T32).

## Da rivedere con l'utente

Testi nuovi scritti dal master o dai sotto-agenti, da approvare:

- **Goblin** (`src/data/goblins.ts`, `src/core/battle.ts`): presentazioni («Noi siamo Gozzo. Tutti e uno.»), mosse («Gamba di Tavolo», «Mestolata», «Scettrata», «Non Ci Siamo», «Eccoci») e note di battaglia («Si fa coraggio», «Pentola in testa», «Non c'è. Dice lui»).
- **Nomi dei luoghi** (`src/data/interiors/`): «Casa dei libri», «Casa dei segreti», «Magazzino del frutteto», «Sartoria Cocciniglia», «Caserma», «Cripta».
