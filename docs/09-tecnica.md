# Tecnica

## Stack

| | |
|---|---|
| Linguaggio | TypeScript, modalità strict |
| Motore | Phaser 4.3 |
| Build | Vite |
| Test | Vitest |
| Mappa | Testo, una lettera per casella. Prologo in `src/data/camp.ts`, villaggio in `src/data/village.ts`, uniti in `src/data/world.ts` |
| Pubblicazione | Sito statico, senza server |

## Struttura

```
src/
  core/      regole pure, senza Phaser: battaglia, dadi, livelli
    save.ts    salvataggio: da partita a testo e ritorno, con controllo dei dati
  data/      eroi, mosse, creature, dialoghi
    camp.ts    prologo, in coordinate proprie
    village.ts villaggio: mappa, guardie, oggetti, casse, cartelli, scorciatoie
    world.ts   unisce villaggio e prologo in una sola mappa
    zones.ts   zone con livelli e incontri
  scenes/    TitleScene, HeroSelectScene, MapScene, BattleScene
    MapProps.ts arredi della mappa: in scena solo quelli vicini
  storage.ts legge e scrive il salvataggio in localStorage
  ui/        riquadri, candela dei PF, d20, controlli a schermo
  input/     tastiera e tocco tradotti nelle stesse azioni
  art/       sprite, terreno e oggetti disegnati da codice
tools/       anteprima dei disegni
tests/       test di core e controlli sui dati
```

**Regola principale:** `core/` non importa Phaser. Le battaglie si possono così testare e simulare senza grafica.

## Simboli della mappa

Quelli del prologo sono in cima a `camp.ts`. Il villaggio aggiunge:

| Simbolo | Casella | Simbolo | Casella |
|---|---|---|---|
| `w` | Pozzo | `*` | Rovi |
| `G` | Porta di Pietra | `^` | Acqua |
| `v` | Tino | `-` | Ponte in orizzontale |
| `c` | Panni stesi | `W` | Ruota del mulino |
| `g` | Lapide | `o` | Albero da frutto |

Le coordinate del villaggio sono già quelle del mondo. Quelle del prologo vengono spostate da `world.ts`.

## Dadi

Tutti i tiri passano da un generatore con seme, quindi una battaglia si può riprodurre nei test.

## Gruppo in fila

Il movimento è a caselle. Si conserva la lista delle ultime posizioni dell'eroe in testa e ogni compagno occupa quella precedente. Nessuna ricerca di percorso, nessuna collisione tra compagni.

## Comandi

| Azione | PC | Telefono |
|---|---|---|
| Muoversi | Frecce o WASD | Croce direzionale |
| Conferma, interagisci | Z o Invio | A |
| Annulla, corri | X o Shift | B |
| Menu | Esc | Pulsante menu |

Su telefono si gioca in orizzontale o in verticale; in verticale i controlli stanno sotto lo schermo di gioco.

## Salvataggi

`localStorage`, uno spazio, con numero di versione (ora 1). Si salva dal menu del gruppo, ovunque tranne in battaglia, e in automatico da Nonna Ortica. Dalla tappa 5 anche a ogni sigillo.

| Si salva | Dettagli |
|---|---|
| Eroi | Livello, esperienza, PF, Fiato, veleno, oggetto ritrovato |
| Borsa | Monete e oggetti |
| Progressi | Prigionieri, guardie sconfitte, passaggi aperti, casse frugate, incontro con Nonna Ortica |
| Posizione | Casella, direzione, punto di risveglio, data |

Statistiche e mosse non si salvano: si ricavano dal livello, così seguono le regole aggiornate. Un salvataggio rovinato o di un'altra versione viene rifiutato e il titolo lo segnala.

Da fare: esportazione e importazione tramite codice testuale, per passare da PC a telefono (tappa 6).

## Test

- Regole di battaglia: efficacia, critici, stati, KO, sconfitta.
- Dati: ogni mossa, creatura e zona citata esiste.
- Simulatore: migliaia di battaglie automatiche per tarare i numeri.
- Prologo: completabile con ognuno dei quattro eroi.
- Mappa: ogni zona è raggiungibile e la Serra solo con 3 sigilli.
