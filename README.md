# I Sigilli di Rovoscuro

*(titolo provvisorio)*

Mini gioco di ruolo 2D per browser, con vista dall'alto e battaglie a turni decise da un d20.
Un villaggio in rovina, un culto che venera un drago, quattro eroi e tre sigilli da conquistare.

È un gioco originale: nomi, mappa, creature, grafica, storia e musica sono creati per questo progetto.
I quattro eroi (Esau, Sigrid, Ludo, Axel) sono i personaggi del nostro gruppo.

**Stato:** tappa 5. Il gioco si finisce: prologo, villaggio, tre capi con i loro sigilli, torre di Bandecus, Bandecus e tre finali. Mancano audio, esportazione del salvataggio e pubblicazione, che sono della tappa 6.

## Avvio

```
npm install
npm run dev
```

`npm test` esegue i test, `npm run build` crea il sito statico in `dist/`.

Comandi: frecce o WASD per muoversi, Z o Invio per interagire, X o Shift per correre, Esc per il menu del gruppo e per tornare indietro nei menu. Su telefono compaiono i controlli a schermo.

Si salva dal menu del gruppo, ovunque tranne in battaglia, e in automatico da Nonna Ortica e a ogni sigillo. All'avvio, **Continua** riprende la partita. C'è un solo salvataggio, nel browser in cui si gioca.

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
| [09-tecnica](docs/09-tecnica.md) | Stack, struttura del codice, salvataggi, test |
| [10-roadmap](docs/10-roadmap.md) | Tappe e criteri di completamento |
| [11-domande-aperte](docs/11-domande-aperte.md) | Cosa manca da decidere |
| [12-dialoghi](docs/12-dialoghi.md) | Voci degli eroi e dialoghi di liberazione |
