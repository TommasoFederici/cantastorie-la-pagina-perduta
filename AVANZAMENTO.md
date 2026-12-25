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
| 3 | T06, T31, T42 | da fare | |
| 4 | T11, T12, T13, T14, T32, T40, T41 | da fare | |
| 5 | T15 | da fare | |
| 6 | T16 | da fare | |
| 7 | T20, poi T22 | da fare | |
| 8 | T44, T50, T52, T53 | da fare | |
| 9 | T45, T51, T56 | da fare | |
| 10 | T54 | da fare | |
| 11 | T55 | da fare | |

## In corso

Ondata 3: T06 e T42 uniti; manca T31 (`task/t31`, sotto-agente Sonnet in worktree). Ondata 4 già partita: T11 (`task/t11`) e T12 (`task/t12`), poi T13, T14, T40, T41 e, dopo T31, T32 (master).

## Decisioni prese in autonomia

- La scrittura di `.git/info/exclude` è stata negata dai permessi: `.claude/worktrees/` compare quindi tra i file non tracciati finché esiste un worktree. Si fa commit solo su percorsi espliciti (mai `git add -A`) e i test si lanciano con `npx vitest run --dir tests`, altrimenti Vitest legge anche quelli dei worktree.
- Esperienza e monete si sommano solo nei gruppi senza capo: sommarle anche con un capo avrebbe cambiato i tre scontri di oggi (T30).
- La tutina lascia a Esau gli stivali di cuoio (T21).

## Da rivedere con l'utente

Nessuna.
