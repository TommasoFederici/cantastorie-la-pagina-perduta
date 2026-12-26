# Cantastorie: La pagina perduta

Mini gioco di ruolo 2D per browser, con vista dall'alto e battaglie a turni decise da un d20.
Un villaggio in rovina, un culto che venera un drago, quattro eroi, tre sigilli da conquistare e l'ultima pagina di un libro da ritrovare.

È un gioco originale: nomi, mappa, creature, grafica, storia e musica sono creati per questo progetto.
I quattro eroi (Esau, Sigrid, Ludo, Axel) sono i personaggi del nostro gruppo.

**Stato:** tappa 6 in corso. Il gioco si finisce: prologo, villaggio, tre capi con i loro sigilli, caverna, sentiero della torre, Bandecus e tre finali. Musica ed effetti, esportazione e importazione del salvataggio ci sono. Mancano la prova completa e la pubblicazione.

## La storia

Rovoscuro è marcito da quando il drago verde Bandecus si è insediato nella torre sulla collina e si è preso il Libro di Rovoscuro. Ciò che vi è scritto accade, e finché il racconto non finisce non finisce nulla. Manca l'ultima pagina. I quattro eroi ci sono finiti dentro, e per tornare a casa devono chiudere la storia.

## La strada fino alla torre

1. **Prologo:** si sceglie un eroe e si liberano gli altri tre.
2. **Villaggio:** tre capi e tre sigilli, in qualsiasi ordine.
3. **Porta di Pietra:** con i tre sigilli si apre. Nello stesso momento cede il muro del canale.
4. **Caverna:** l'ultima pagina è là sotto, con i goblin: due scontri e poi Gozzo. Si esce dal canale.
5. **Sentiero della Torre:** si sale a tornanti sulla collina. Senza la pagina si torna indietro.
6. **Torre:** Bandecus. Si combatte, si tratta o si inganna.

## Struttura del codice

| Cartella | Contenuto |
|---|---|
| `src/core/`, `src/engine/` | Regole pure, senza Phaser |
| `src/data/` | Mappe, personaggi, creature, dialoghi |
| `src/scenes/` | Schermate e scene sulla mappa |
| `src/art/`, `src/fx/` | Disegni e animazioni da codice |
| `src/audio/` | Musica ed effetti, scritti come testo e sintetizzati |
| `src/ui/`, `src/input/` | Interfaccia, tastiera e tocco |
| `tests/`, `tools/` | Test e anteprime |

I dettagli sono in [09-tecnica](docs/09-tecnica.md).

## Avvio

```
npm install
npm run dev
```

`npm test` esegue i test (oggi 1340), `npm run build` crea il sito statico in `dist/`.

Comandi: frecce o WASD per muoversi, Z o Invio per interagire, X o Shift per correre, Esc per il menu del gruppo e per tornare indietro nei menu, M per il silenzio. I volumi stanno in **Audio**, nel titolo e nel menu del gruppo. Su telefono compaiono i controlli a schermo.

Si salva dal menu del gruppo, ovunque tranne in battaglia, e in automatico da Nonna Ortica, a ogni sigillo e nella caverna, quando si recupera l'ultima pagina. All'avvio, **Continua** riprende la partita. C'è un solo salvataggio, nel browser in cui si gioca; per portarlo su un altro dispositivo c'è **Codice**, nel titolo. Dopo un finale «Continua» diventa **Prova altri finali** e riporta davanti a Bandecus.

## Documenti

| File | Contenuto |
|---|---|
| [01-visione](docs/01-visione.md) | Cos'è il gioco, cosa resta fuori |
| [02-decisioni](docs/02-decisioni.md) | Registro delle scelte e di chi le ha prese |
| [03-storia](docs/03-storia.md) | Premessa, personaggi non giocanti, finali |
| [04-eroi](docs/04-eroi.md) | I quattro eroi, statistiche e mosse |
| [05-combattimento](docs/05-combattimento.md) | Regole, formule, essenze, stati |
| [06-mappa](docs/06-mappa.md) | Zone, incontri, Porta di Pietra, gruppo |
| [07-nemici](docs/07-nemici.md) | Creature, capi del culto, drago |
| [08-grafica-audio](docs/08-grafica-audio.md) | Stile, palette, elenco degli asset |
| [14-audio](docs/14-audio.md) | Come si scrivono e si collegano musica ed effetti |
| [09-tecnica](docs/09-tecnica.md) | Stack, struttura del codice, salvataggi, test |
| [10-roadmap](docs/10-roadmap.md) | Tappe e criteri di completamento |
| [11-domande-aperte](docs/11-domande-aperte.md) | Cosa manca da decidere |
| [12-dialoghi](docs/12-dialoghi.md) | Voci degli eroi e tutti i dialoghi |
| [13-stile](docs/13-stile.md) | Guida per chi disegna da codice |
| [archivio/ultima-pagina](docs/archivio/ultima-pagina/ROADMAP.md) | La prima roadmap, chiusa fino alla M5, con il suo [avanzamento](docs/archivio/ultima-pagina/AVANZAMENTO.md) |
| [archivio/due-autori](docs/archivio/due-autori/ROADMAP.md) | La seconda, finita, con il suo [avanzamento](docs/archivio/due-autori/AVANZAMENTO.md) |

La roadmap in corso è [ROADMAP.md](ROADMAP.md), con lo stato in [AVANZAMENTO.md](AVANZAMENTO.md) e le cose aperte in [TODO.md](TODO.md).
