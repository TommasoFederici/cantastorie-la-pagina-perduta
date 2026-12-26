# Grafica e audio

## Limiti tecnici

| | |
|---|---|
| Risoluzione interna | 240 × 160, ingrandita per multipli interi. Sugli schermi piccoli riempie lo spazio |
| Tile | 16 × 16 |
| Personaggi sulla mappa | 16 × 24, 4 direzioni, 3 fotogrammi |
| Sprite in battaglia | 64 × 64, Bandecus 104 × 92 |
| Colori | Massimo 16 per sprite disegnato da codice, 24 per quelli importati |

Sono limiti d'epoca, non uno stile da copiare. Sprite, tileset, riquadri, caratteri e disposizione della battaglia sono disegnati da zero.

## Identità visiva

Crepuscolo perenne, luce di candela contro nebbia verde. L'eroe in testa porta una lanterna che illumina il gruppo.

| Uso | Colore |
|---|---|
| Notte, ombre | `#1b1430` |
| Viola del cielo | `#4a2c6d` |
| Pietra | `#6f6a80` |
| Miasma | `#7fb03a` |
| Vegetazione | `#2f4a34` |
| Candela | `#f2a541` |
| Brace, pericolo | `#c8402f` |
| Testo | `#f1e8d6` |

L'interfaccia richiama cera e pergamena: in battaglia eroi e nemici hanno lo stesso riquadro di pergamena, con angoli d'ottone o di ferro e spine. La barra dei PF va dal verde al rosso, la Fatica è a tacche blu. In battaglia il d20 e i dadi danno rotolano ai piedi di chi attacca; nelle prove con Bandecus il d20 è grande, al centro.

## Asset da produrre

- 4 eroi: mappa (anche prigionieri e KO) e battaglia
- 4 oggetti personali: da raccogliere sulla mappa, in mano agli eroi sulla mappa e in battaglia
- 5 cultisti e 3 capi: mappa e battaglia
- 7 creature e Bandecus: battaglia
- Nonna Ortica: mappa
- Porta di Pietra: 8 combinazioni di incavi accesi, più quella aperta
- Tileset: terreno, erba alta, canale, rovine, vegetazione, interni, torre
- Interfaccia: riquadri, carattere con accenti italiani, d20, icone, controlli a schermo

Fatti nella tappa 3: eroi, cultisti, creature, Nonna Ortica, terreno del prologo e sfondo di battaglia.

Fatti nella tappa 4: i 4 oggetti personali, da raccogliere e in mano agli eroi, la Porta di Pietra, e gli arredi del villaggio: pozzo, tini, panni stesi, lapidi (una doppia, dei signori Borgia), alberi da frutto, rovi, acqua, ponte in orizzontale, ruota del mulino.

Fatti nella tappa 5:

- 3 capi, sulla mappa e in battaglia, con le varianti Rovo e Ossa di Madama Cocciniglia e la posa Riposo di Broumotto e Suor Gramigna con i rovi spezzati. Graele libera, senza rovi né falce, solo sulla mappa
- Bandecus in battaglia, annoiato e offeso, e sulla mappa con il respiro
- Torre di Bandecus: muri con feritoie, lastricato, aiuole, offerte, e il suo sfondo di battaglia. Ha sostituito la Serra Grande
- Porta di Pietra: 8 combinazioni di incavi e la versione aperta
- 3 sigilli
- 3 immagini dei finali
- Interfaccia medievale: pergamena per i testi, quercia per i menu, riquadri di battaglia con angoli d'ottone o di ferro, ceralacca per i pulsanti, simboli per le condizioni, d20 d'osso, emblemi delle essenze
- Due caratteri originali con gli accenti: uno tondo per i testi, uno gotico per titoli e nomi

Fatti con la revisione del combattimento: dadi danno, animazioni di tutte le mosse di eroi e nemici, stati visibili addosso, transizioni di ingresso in battaglia.

Fatti con «Due autori, una pagina»:

- il fango del mulino asciutto
- la collina del sentiero: scarpate, colori dal verde al viola, miasma
- la torre sulla collina, vista da fuori
- i cinque oggetti del sentiero

Gli sprite sono disegnati da codice in `src/art/` (quelli delle mosse in `src/fx/`) all'avvio del gioco, senza file immagine. Fanno eccezione, in battaglia, le immagini convertite in `src/art/imported.ts` (64×64, 24 colori; Bandecus 104×92): creature, cultisti, capi, goblin e Bandecus, con le loro varianti, ridisegnati con Gemini a partire dai nostri sprite; e i quattro eroi, con e senza oggetto personale e con Esau in tutina, dai disegni dell'utente. Le varianti degli eroi che mancavano sono ricavate con `tools/derive-heroes.py`. I disegni da codice restano di riserva. `node tools/preview-art.mjs heroes anteprima.png` li esporta per guardarli; con `world` esporta la mappa intera. Le altre voci sono in [09-tecnica](09-tecnica.md). I ritratti in `img/img_ref/` guidano colori e dettagli degli eroi.

## Audio

Chiptune originale, sintetizzata da codice: un brano per ogni zona, scontro e finale, sette fanfare, effetti per mappa, menu, dadi e ogni mossa. Elenco, stile e regole in [14-audio](14-audio.md).
