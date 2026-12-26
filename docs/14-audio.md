# Audio

Per chi compone. Completa [08-grafica-audio](08-grafica-audio.md). Tutto è scritto come testo e trasformato in suono dal codice: nessun file audio, niente di preso da altri.

## Dove sta cosa

| File in `src/audio/` | Contenuto |
|---|---|
| `ids.ts` | I nomi di tutti i brani e di tutti gli effetti |
| `score.ts` | Come si scrive la musica (la notazione è in cima al file) |
| `synth.ts` | Da note a campioni, senza browser |
| `motifs.ts` | I temi del Cantastorie e di Bandecus |
| `tracks/` | I brani |
| `sounds/` | Gli effetti, e cosa si sente durante ogni mossa |
| `library.ts` | Raccoglie tutto |
| `cues.ts` | Quale suono per cosa: zone, scontri, passi, righe di testo, eventi di battaglia |
| `player.ts` | Suona: passaggi tra i brani, fanfare, volumi |
| `worker.ts` | Calcola i suoni senza fermare il gioco |
| `settings.ts` | Volumi e silenzio, salvati a parte dalla partita (`rovoscuro.audio`) |

`node tools/render-audio.mjs <nome,nome|tutto> [cartella]` stampa durata, volume, estensione e urti di semitono, e con una cartella salva i WAV. La cartella va tenuta fuori dal repo.

Per ascoltare tutto, un pulsante per suono: `npm run dev`, poi `http://localhost:5173/tools/ascolto.html`. Non finisce nel sito pubblicato.

## Come funziona

- Gli effetti si calcolano tutti all'avvio, i brani quando servono. Ne restano in memoria pochi per volta.
- I browser fanno partire l'audio solo dopo un tasto o un tocco: la musica del titolo comincia lì.
- Un brano di luogo riprende da dove si era interrotto.
- `scelta` è `locanda` con altri strumenti: si passa dall'una all'altra senza perdere il segno, quindi devono durare uguale (`TWINS` in `player.ts`).
- Durante una fanfara la musica tace. A battaglia finita suona `vittoria` o `sconfitta`, poi torna il brano del luogo.
- Il gioco chiama `audio.music`, `audio.jingle` e `audio.play`. Le righe senza nome («Ottieni: …», «… perde 3 PF») hanno il loro suono da sole.
- I suoni di una mossa sono in `MOVE_CUES`, in millisecondi dall'inizio dell'animazione. Se la mossa si accelera, accelerano anche loro.

## Aggiungere qualcosa

1. Il nome in `ids.ts`.
2. Il brano in `tracks/` o l'effetto in `sounds/`.
3. Chi lo suona: `cues.ts` se dipende da una regola, altrimenti una riga nella scena.

`tests/audio.test.ts` e `tests/audio-tracks.test.ts` controllano che non manchi niente, comprese le mosse.

## Stile

Chiptune da ballata medievale: liuto (`pluck`), flauto (`triangle`, `sine`, con vibrato), ghironda (`pulse25`, `saw` piano), campanelle (`bell`), tamburo. Malinconica ma con ironia, come i testi.

- Tonalità di casa: **la minore**, con modi dorico e frigio. Chi se ne allontana ha un motivo.
- Il tema del Cantastorie torna in titolo, locanda, villaggio e finali. Quello di Bandecus in torre, trattativa e battaglia con lui, e se ne sente un'ombra sul sentiero.
- La melodia sta tra `a3` e `a5`: più su stanca. Il basso tra `e1` e `e3`: sotto `a1` molti altoparlanti di telefono tacciono, quindi si raddoppia all'ottava.
- Un brano di luogo si sente per minuti: 40-90 secondi, almeno due sezioni diverse, silenzi, poca batteria.
- Un ciclo finisce su un accordo che porta all'inizio.
- Gli urti di semitono segnalati dallo strumento devono essere voluti.
