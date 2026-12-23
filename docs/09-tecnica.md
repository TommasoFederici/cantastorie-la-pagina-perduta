# Tecnica

## Stack

| | |
|---|---|
| Linguaggio | TypeScript, modalità strict |
| Motore | Phaser 4.3 |
| Build | Vite |
| Test | Vitest |
| Mappa | Testo, una lettera per casella. Il prologo è in `src/data/camp.ts` |
| Pubblicazione | Sito statico, senza server |

## Struttura prevista

```
src/
  core/      regole pure, senza Phaser: battaglia, dadi, livelli, salvataggi
  data/      eroi, mosse, creature, zone, dialoghi
  scenes/    Avvio, Titolo, SceltaEroe, Mappa, Battaglia, Menu, Finale
  ui/        riquadri, candela dei PF, d20, controlli a schermo
  input/     tastiera e tocco tradotti nelle stesse azioni
  art/       sprite, terreno e oggetti disegnati da codice
tools/       anteprima dei disegni
tests/       test di core e controlli sui dati
```

**Regola principale:** `core/` non importa Phaser. Le battaglie si possono così testare e simulare senza grafica.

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

`localStorage`, uno spazio, con numero di versione. Si salva dal menu, e in automatico dalla guaritrice e a ogni sigillo.
Esportazione e importazione tramite codice testuale, per passare da PC a telefono.

## Test

- Regole di battaglia: efficacia, critici, stati, KO, sconfitta.
- Dati: ogni mossa, creatura e zona citata esiste.
- Simulatore: migliaia di battaglie automatiche per tarare i numeri.
- Prologo: completabile con ognuno dei quattro eroi.
- Mappa: ogni zona è raggiungibile e la Serra solo con 3 sigilli.
