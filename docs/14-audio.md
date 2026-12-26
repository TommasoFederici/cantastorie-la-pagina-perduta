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

`node tools/render-audio.mjs <nome,nome|tutto> [cartella]` stampa durata, volume, estensione e urti di semitono, e con una cartella salva i WAV. La cartella va tenuta fuori dal repo.

## Stile

Chiptune da ballata medievale: liuto (`pluck`), flauto (`triangle`, `sine`, con vibrato), ghironda (`pulse25`, `saw` piano), campanelle (`bell`), tamburo. Malinconica ma con ironia, come i testi.

- Tonalità di casa: **la minore**, con modi dorico e frigio. Chi se ne allontana ha un motivo.
- Il tema del Cantastorie torna in titolo, locanda, villaggio e finali. Quello di Bandecus in torre, trattativa e battaglia con lui, e se ne sente un'ombra sul sentiero.
- La melodia sta tra `a3` e `a5`: più su stanca. Il basso tra `e1` e `e3`: sotto `a1` molti altoparlanti di telefono tacciono, quindi si raddoppia all'ottava.
- Un brano di luogo si sente per minuti: 40-90 secondi, almeno due sezioni diverse, silenzi, poca batteria.
- Un ciclo finisce su un accordo che porta all'inizio.
- Gli urti di semitono segnalati dallo strumento devono essere voluti.
