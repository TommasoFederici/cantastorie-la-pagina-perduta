import type { TrackId } from '../ids';
import { TELLER } from '../motifs';
import type { Track } from '../score';

/** Tante battute di silenzio quante ne servono. */
const rest = (bars: number, bar = 16): string[] => Array.from({ length: bars }, () => `r:${bar}`);

/** Arpeggi di liuto in 3/4, usati da titolo e casa di Nonna Ortica: il primo ottavo è del basso. */
const T = {
  am: 'r:2 e3 a3 c4 a3 e3', c: 'r:2 e3 g3 c4 g3 e3', c7: 'r:2 e3 g3 bb3 g3 e3', dm: 'r:2 f3 a3 d4 a3 f3',
  em: 'r:2 e3 g3 b3 g3 e3', e: 'r:2 e3 g#3 b3 g#3 e3', e7: 'r:2 e3 g#3 d4 g#3 e3', f: 'r:2 f3 a3 c4 a3 f3',
  g: 'r:2 d3 g3 b3 g3 d3', g7: 'r:2 f3 g3 b3 g3 f3', gm: 'r:2 d3 g3 bb3 g3 d3', bb: 'r:2 f3 bb3 d4 bb3 f3',
} as const;

/**
 * Titolo. Introduzione (2), A (8) il tema nudo, A' (8) con il flauto sotto, B (8) verso fa e do,
 * A'' (10) con cadenza d'inganno: mi - fa - re minore - mi7, che riporta all'inizio.
 */
const titolo: Track = {
  bpm: 84, bar: 12, loopFrom: 2, echo: [6, 0.25],
  voices: [
    { wave: 'bell', gain: 0.5, notes: [
      ...rest(2, 12),
      ...TELLER,
      ...TELLER,
      'c5:4 f5:6 e5:2', 'g5:6 e5:2 c5:4', 'd5:4 a4:6 d5:2', 'c5:8 b4:2 a4',
      'a4:4 c5:6 f5:2', 'e5:4 g5:6 e5:2', 'd5:6 c5:2 b4:4', 'b4:4 g#4:8',
      ...TELLER.slice(0, 7), 'a4:12', 'a4:4 d5:6 c5:2', 'b4:12',
    ] },
    { wave: 'triangle', gain: 0.17, pan: 0.3, attack: 0.06, release: 0.2, vibrato: [0.15, 5, 0.35], notes: [
      ...rest(10, 12),
      'c4:12', 'c4:8 f4:4', 'd4:12', 'c4:6 e4', 'f4:12', 'g4:12', 'e4:12', 'e4:4 d4 c4',
      'a4:12', 'g4:12', 'f4:12', 'e4:4 a4:8', 'f4:12', 'g4:12', 'f4:12', 'e4:8 d4:4',
      'e4:12', 'f4:8 a4:4', 'g4:4 e4:8', 'c4:6 e4', 'd4:12', 'e4:12', 'd4:12', 'c4:12', 'f4:12', 'e4:6 d4',
    ] },
    { wave: 'pluck', gain: 0.2, pan: -0.25, notes: [
      T.am, T.am,
      T.am, T.f, T.em, T.am, T.dm, T.c, T.e, T.am,
      T.am, T.f, T.g, T.am, T.f, T.c, T.e, T.am,
      T.f, T.c, T.dm, T.am, T.f, T.c, T.dm, T.e7,
      T.am, T.f, T.em, T.am, T.dm, T.c, T.e, T.f, T.dm, T.e7,
    ] },
    { wave: 'triangle', gain: 0.24, release: 0.15, notes: [
      'a1+a2:12', 'a1+a2:12',
      'a1+a2:12', 'f1+f2:12', 'e1+e2:12', 'a1+a2:8 e2:4', 'd2:8 a2:4', 'c2:8 g2:4', 'e1+e2:12', 'a1+a2:8 e2:4',
      'a1+a2:8 g2:4', 'f1+f2:12', 'g1+g2:8 b2:4', 'a1+a2:8 g2:4', 'f1+f2:8 a2:4', 'c2:8 g2:4', 'e2:8 g#2:4', 'a2:4 g2 e2',
      'f1+f2:12', 'c2:8 e2:4', 'd2:8 f2:4', 'a2:8 g2:4', 'f1+f2:8 a2:4', 'c2:8 c3:4', 'd2:8 d3:4', 'e1+e2:12',
      'a1+a2:8 g2:4', 'f1+f2:12', 'e1+e2:12', 'a1+a2:8 e2:4', 'd2:8 a2:4', 'c2:8 g2:4', 'e2:8 e2:4', 'f1+f2:12', 'd2:8 f2:4', 'e1+e2:12',
    ] },
  ],
};

/** Liuto della locanda: pizzicato in ottavi con un respiro a metà battuta. */
const L = {
  am: 'r:2 e3 a3 c4 r c4 a3 e3', c: 'r:2 e3 g3 c4 r c4 g3 e3', dm: 'r:2 f3 a3 d4 r d4 a3 f3', e: 'r:2 e3 g#3 b3 r b3 g#3 e3',
  f: 'r:2 f3 a3 c4 r c4 a3 f3', g: 'r:2 d3 g3 b3 r b3 g3 d3', dmE: 'r:2 f3 a3 d4 r b3 g#3 e3', amE: 'r:2 e3 a3 c4 r b3 g#3 e3',
} as const;
/** Il tema del Cantastorie allargato in 4/4, come lo ricorda chi ha bevuto. */
const TALE = ['a4:6 e5 d5:4', 'c5:6 b4:2 a4:8', 'g4:6 b4 c5:4', 'a4:12 r:4', 'a4:6 e5 f5:4', 'e5:6 d5:2 c5:8'] as const;

/**
 * Locanda. A (8) il liuto racconta, A' (8) passa al flauto e il liuto risponde, B (8) si scalda in do maggiore,
 * A'' (8) di nuovo il liuto. L'ultima battuta va da la minore a mi. In fondo, pianissimo, la pioggia.
 */
const locanda: Track = {
  bpm: 88, bar: 16, gain: 0.8, echo: [6, 0.15],
  voices: [
    { wave: 'pluck', gain: 0.42, pan: -0.1, decay: 0.8, notes: [
      ...TALE, 'b4:6 g#4 b4:4', 'a4:12 r:4',
      'r:16', 'r:10 c5:2 f4 a4', 'r:16', 'r:8 g4:2 c5 g4 e4', 'r:8 a4:2 f4 c4 f4', 'r:8 e4:2 g4 c5 e5', 'r:16', 'r:8 e4:2 a4 b4 c5',
      'c5:4 a4:2 c5 f5:6 e5:2', 'd5:6 b4:2 g4:8', 'e5:4 c5:2 e5 g5:6 f5:2', 'e5:12 r:4', 'f5:4 e5:2 c5 a4:8', 'd5:4 c5:2 b4 g4:8', 'b4:4 e5 d5:2 b4:6', 'g#4:12 r:4',
      ...TALE, 'f5:4 d5 b4 g#4', 'a4:8 r',
    ] },
    { wave: 'triangle', gain: 0.18, pan: 0.3, attack: 0.05, release: 0.18, vibrato: [0.15, 5, 0.3], notes: [
      ...rest(3), 'r:8 e5:4 c5', ...rest(3), 'r:8 c5:4 b4',
      'a4:6 e5 d5:2 e5', 'c5:6 b4:2 a4:8', 'g4:6 b4 c5:2 d5', 'e5:12 r:4', 'f5:6 e5:2 c5:8', 'e5:6 d5:2 g4:8', 'a4:8 g#4', 'a4:12 r:4',
      'f4:16', 'g4:8 d4', 'e4:8 g4', 'a4:8 c5:4 b4', 'a4:8 f4', 'g4:8 d4', 'e4:8 g#4', 'd4:8 e4',
      'e4:16', 'f4:8 c4', 'd4:16', 'c4:8 e4', 'f4:16', 'g4:16', 'f4:8 e4', 'e4:8 d4',
    ] },
    { wave: 'pluck', gain: 0.19, pan: -0.35, notes: [
      L.am, L.f, L.g, L.am, L.dm, L.c, L.e, L.am,
      L.am, L.f, L.g, L.c, L.f, L.c, L.dmE, L.am,
      L.f, L.g, L.c, L.am, L.f, L.g, L.e, L.e,
      L.am, L.f, L.g, L.am, L.dm, L.c, L.dmE, L.amE,
    ] },
    { wave: 'triangle', gain: 0.24, release: 0.12, notes: [
      'a2:8 g2', 'f2:8 c2', 'g2:8 d2', 'a2:8 e2', 'd2:8 a2', 'c2:8 g2', 'e2:8 b2', 'a2:8 e2',
      'a2:8 g2', 'f2:8 c2', 'g2:8 b2', 'c3:8 g2', 'f2:8 a2', 'c3:8 g2', 'd2:8 e2', 'a2:8 g2',
      'f2:8 a2', 'g2:8 d2', 'c2:8 g2', 'a2:8 g2', 'f2:8 a2', 'g2:8 b2', 'e2:8 g#2', 'e2:8 b2',
      'a2:8 g2', 'f2:8 c2', 'g2:8 d2', 'a2:8 e2', 'd2:8 a2', 'c2:8 g2', 'd2:8 e2', 'a2:8 e2',
    ] },
    // Pioggia: una nota sola di rumore, che al punto di ciclo si incrocia con sé stessa.
    { wave: 'noise', gain: 0.02, gate: 1, attack: 0.5, sustain: 1, release: 0.5, notes: ['c8:16', ...Array.from({ length: 31 }, () => '-:16')] },
  ],
};

/** Liuto del villaggio: il pollice fermo sotto, le note alte sui tempi deboli. */
const V = {
  am: 'r:2 e3 c4 e3 a3 e3 c4 e3', bb: 'r:2 f3 d4 f3 bb3 f3 d4 f3', c: 'r:2 e3 c4 e3 g3 e3 c4 e3', cG: 'r:2 e3 c4 e3 g3 d3 b3 d3',
  d: 'r:2 f#3 d4 f#3 a3 f#3 d4 f#3', dm: 'r:2 f3 d4 f3 a3 f3 d4 f3', e: 'r:2 e3 b3 e3 g#3 e3 b3 e3', em: 'r:2 e3 b3 e3 g3 e3 b3 e3',
  f: 'r:2 f3 c4 f3 a3 f3 c4 f3', g: 'r:2 d3 b3 d3 g3 d3 b3 d3',
} as const;
const STEP = 't,:6 c,:2 t,:4 c,'; const STEP_END = 't,:6 c,:2 t,:4 c,:2 c,';

/**
 * Scelta dell'eroe: la locanda, battuta per battuta, con altri strumenti. Il racconto diventa un carillon, il flauto viene avanti,
 * smette di piovere e un tamburo leggero si mette in cammino. Durata e velocità devono restare uguali: il cambio avviene a metà brano.
 */
const [TUNE, FLUTE, LUTE, BASS] = locanda.voices;
const scelta: Track = {
  ...locanda,
  voices: [
    { ...TUNE!, wave: 'bell', gain: 0.34, decay: 1 }, { ...FLUTE!, gain: 0.22 }, { ...LUTE!, gain: 0.24 }, BASS!,
    { wave: 'drums', gain: 0.3, notes: Array.from({ length: 32 }, (_, i) => (i % 4 === 3 ? STEP_END : STEP)) },
  ],
};

/**
 * Villaggio. Il tema in la dorico, a passo d'uomo: il fa diesis è l'aria buona che resta.
 * A (8) flauto, A' (8) sale fino al la con la ghironda sotto, B (8) la ghironda canta in fa e il flauto risponde,
 * senza tamburo, e scivola su si bemolle; A'' (8) si ferma su mi con le due note che riaprono il tema.
 */
const villaggio: Track = {
  bpm: 96, bar: 16, echo: [6, 0.2],
  voices: [
    { wave: 'triangle', gain: 0.4, pan: 0.1, attack: 0.03, release: 0.12, vibrato: [0.18, 5.2, 0.28], notes: [
      'a4:4 e5:6 d5:2 c5 b4', 'a4:6 f#4:2 a4:8', 'g4:4 b4:6 c5:2 b4:4', 'a4:12 r:4', 'a4:4 e5:6 f#5:2 g5:4', 'e5:4 d5:2 c5 b4:4 d5', 'b4:4 g#4:6 b4:2 d5:4', 'a4:12 r:4',
      'a4:2 b4 e5:6 d5:2 c5 b4', 'a4:6 f#4:2 d5:4 a4', 'c5:4 f5:6 e5:2 c5:4', 'd5:8 b4:4 g4', 'a4:4 e5:6 f#5:2 g5:4', 'a5:6 g5:2 f5:4 c5', 'b4:4 e5 d5:2 b4 g#4:4', 'a4:12 r:4',
      'r:16', 'r:8 c5:4 e5', 'f5:8 r', 'r:8 e5:4 c5', 'a4:4 c5 f5:6 e5:2', 'g5:8 e5:4 c5', 'd5:4 f5 bb4:8', 'b4:8 g#4:4 r',
      'a4:4 e5:6 d5:2 c5 b4', 'a4:6 f#4:2 a4:8', 'g4:4 b4:6 c5:2 b4:4', 'a4:8 c5:4 d5', 'c5:4 a4:2 c5 f5:8', 'e5:4 d5:2 c5 b4:4 d5', 'a4:12 r:4', 'r:8 g#4:4 b4',
    ] },
    { wave: 'pulse25', gain: 0.13, pan: 0.35, attack: 0.04, release: 0.1, vibrato: [0.1, 5.5, 0.4], notes: [
      ...rest(3), 'r:4 c4 d4 e4', 'e4:16', 'e4:8 d4', 'd4:8 e4', 'c4:8 e4:4 d4',
      'c4:8 e4', 'd4:8 f#4', 'f4:12 a4:4', 'g4:8 d4', 'e4:8 c4:4 e4', 'f4:8 c5:4 a4', 'g#4:8 e4', 'e4:4 c4 d4 e4',
      'c5:6 a4:2 f4:8', 'e4:4 g4:8 r:4', 'f4:4 a4 d5:8', 'c5:4 b4:2 a4 e4:8', 'f4:16', 'e4:8 g4', 'f4:8 d4', 'e4:8 d4',
      'c4:8 e4', 'd4:16', 'b3:8 g4:4 e4', 'c4:4 d4 e4:8', 'f4:8 a4', 'g4:8 d4', 'c4:8 e4:4 d4', 'b3:8 d4',
    ] },
    { wave: 'pluck', gain: 0.2, pan: -0.3, notes: [
      V.am, V.d, V.em, V.am, V.am, V.cG, V.e, V.am,
      V.am, V.d, V.f, V.g, V.am, V.f, V.e, V.am,
      V.f, V.c, V.dm, V.am, V.f, V.c, V.bb, V.e,
      V.am, V.d, V.em, V.am, V.f, V.cG, V.am, V.e,
    ] },
    { wave: 'triangle', gain: 0.27, gate: 0.85, notes: [
      'a2:4 e2 a2 g2', 'f#2:4 a2 d2 f#2', 'e2:4 g2 b2 d3', 'a2:4 e2 a2 c3', 'a2:4 g2 f#2 e2', 'c2:4 e2 g2 b2', 'e2:4 b2 e2 g#2', 'a2:4 e2 a2 e2',
      'a2:4 e2 a2 g2', 'f#2:4 a2 d2 e2', 'f2:4 c2 f2 a2', 'g2:4 d2 g2 b2', 'a2:4 g2 f#2 e2', 'f2:4 a2 c3 a2', 'e2:4 b2 e2 g#2', 'a2:4 e2 a2 g2',
      'f2:8 c2', 'c2:8 e2', 'd2:8 a2', 'a2:8 e2', 'f2:8 a2', 'c3:8 g2', 'bb1+bb2:16', 'e2:8 e2:4 g#2',
      'a2:4 e2 a2 g2', 'f#2:4 a2 d2 f#2', 'e2:4 g2 b2 d3', 'a2:4 e2 a2 g2', 'f2:4 a2 c3 a2', 'c2:4 e2 g2 b2', 'a2:4 e2 c3 a2', 'e2:4 b2 e2 g#2',
    ] },
    { wave: 'drums', gain: 0.16, notes: [
      ...rest(4), STEP, STEP, STEP, STEP_END,
      STEP, STEP, STEP, STEP_END, STEP, STEP, STEP, STEP_END,
      ...rest(8),
      STEP, STEP, STEP, STEP_END, STEP, STEP, 't,:16', 'r:16',
    ] },
  ],
};

/** Accompagnamento del frutteto: due colpetti dopo ogni appoggio. */
const hop = (chord: string): string => `r:2 ${chord} ${chord} r ${chord} ${chord}`;
/** Lo stesso in tre invece che in due: l'accento inciampa. */
const trip = (chord: string): string => `r:2 ${chord} r ${chord} r ${chord}`;
const F_A = ['a4:2 r e5 d#5 e5 r', 'c5:2 b4 a4 e4:4 r:2', 'd5:2 r f5 e5 f5 r', 'e5:4 c5:2 a4:4 r:2', 'f5:2 r d5 a4 d5 r', 'e5:2 c5 e5 a5:4 r:2'] as const;
const F_CHORDS = [hop('c4+e4'), hop('c4+e4'), hop('d4+f4'), hop('c4+e4'), hop('a3+f4'), hop('c4+e4')] as const;
const F_BASS = ['a2:4 r:2 e2:4 r:2', 'a2:4 r:2 e2:4 r:2', 'bb2:4 r:2 f2:4 r:2', 'a2:4 r:2 e2:4 r:2', 'd2:4 r:2 a2:4 r:2', 'a2:4 r:2 c3:4 r:2'] as const;
const F_WEBS = ['r:12', 'r:6 e5:2 d#5 e5', 'r:12', 'r:8 e5:2 a5', 'r:12', 'r:12', 'r:12', 'r:6 a5:2 g#5 a5'] as const;
const LIMP = 'k,:6 c,:4 c,:2';

/**
 * Frutteto. 6/8 sbilenco in la, con si bemolle al posto del si e una battuta ogni otto contata in tre.
 * A (8), A' (8) la stessa melodia che arriva un ottavo in ritardo, B (8) legato e scuro da re minore a mi bemolle,
 * con i ragni (campanelle e zampette) nei vuoti, A'' (8) che chiude su mi.
 */
const frutteto: Track = {
  bpm: 100, bar: 12, echo: [4, 0.15],
  voices: [
    { wave: 'pulse25', gain: 0.26, gate: 0.6, notes: [
      ...F_A, 'g#4:4 b4 d5', 'c5:2 b4 a4:4 r',
      'r:2 a4 e5 r d#5 e5', 'r:2 c5 b4 a4:4 r:2', 'r:2 d5 f5 r e5 f5', 'e5:4 c5:2 a4:4 r:2', 'a5:2 r f5 c5 f5 r', 'e5:2 g5 e5 c5:4 r:2', 'd5:4 b4 g#4', 'a4:4 r:2 a4 r:4',
      'r:12', 'r:6 g5,:2 f#5, g5,', 'r:12', 'r:6 g4,:2 a4, r', 'r:12', 'r:6 d5,:2 c#5, d5,', 'r:12', 'r:6 e5,:2 f5, e5,',
      ...F_A, 'f5:4 d5 b4', 'g#4:4 r:2 e4 r b4',
    ] },
    { wave: 'triangle', gain: 0.24, pan: 0.25, attack: 0.03, release: 0.12, vibrato: [0.25, 5.5, 0.2], notes: [
      ...rest(8, 12),
      'c4:6 e4', 'e4:6 c4', 'd4:6 f4', 'e4:12', 'c5:6 a4', 'g4:12', 'e4:4 d4 b3', 'c4:6 e4:4 r:2',
      'f4:6 a4:4 d5:2', 'eb5:8 bb4:4', 'd5:6 a4:4 f4:2', 'e4:6 c#5:4 e5:2', 'd5:6 bb4:4 g4:2', 'a4:8 f4:4', 'f4:4 bb4 d5', 'b4:6 g#4:4 r:2',
      'c4:12', 'e4:6 a4', 'f4:6 d4', 'c4:6 e4', 'd4:6 f4', 'e4:12', 'd4:4 f4 d4', 'e4:6 d4',
    ] },
    { wave: 'bell', gain: 0.14, pan: 0.5, decay: 0.4, notes: [
      ...F_WEBS,
      ...rest(8, 12),
      'r:12', 'r:12', 'r:8 a5,:2 r', 'r:12', 'r:12', 'r:12', 'r:4 f5, d5,', 'r:12',
      ...F_WEBS.slice(0, 6), 'r:12', 'r:12',
    ] },
    { wave: 'pluck', gain: 0.17, pan: -0.35, decay: 0.2, notes: [
      ...F_CHORDS, trip('g#3+d4'), hop('c4+e4'),
      hop('a3+c4'), hop('a3+c4'), hop('d4+f4'), hop('a3+c4'), hop('a3+c4'), hop('g3+e4'), trip('g#3+d4'), hop('a3+c4'),
      hop('a3+d4'), hop('g3+bb3'), hop('a3+d4'), hop('g3+c#4'), hop('g3+bb3'), hop('a3+d4'), trip('f3+d4'), hop('g#3+d4'),
      ...F_CHORDS, trip('a3+f4'), hop('g#3+d4'),
    ] },
    { wave: 'triangle', gain: 0.3, gate: 0.7, notes: [
      ...F_BASS, 'e2:4 b2 e2', 'a2:4 r:2 a2 g2 e2',
      'a2:4 r:2 e2:4 r:2', 'a2:4 r:2 e2:4 r:2', 'bb2:4 r:2 f2:4 r:2', 'a2:4 r:2 g2:4 r:2', 'f2:4 r:2 c2:4 r:2', 'c2:4 r:2 g2:4 r:2', 'e2:4 b2 e2', 'a2:4 r:2 a2 g2 e2',
      'd2:6 a2', 'eb2:6 bb2', 'd2:6 a2', 'a2:6 e2', 'g2:6 d2', 'd2:6 a2', 'bb2:4 f2 d2', 'e2:4 r:2 e2 f#2 g#2',
      ...F_BASS, 'd2:4 a2 d2', 'e2:4 r:2 e2 f#2 g#2',
    ] },
    { wave: 'drums', gain: 0.15, notes: [
      LIMP, LIMP, LIMP, LIMP, LIMP, LIMP, 'k,:4 c, c,', LIMP,
      LIMP, LIMP, LIMP, LIMP, LIMP, LIMP, 'k,:4 c, c,', 'k,:6 r',
      'r:12', 'r:8 c,:2 c,', 'r:12', 'r:12', 'r:12', 'r:8 c,:2 c,', 'r:12', 'k,:6 c,:2 c, c,',
      LIMP, LIMP, LIMP, LIMP, LIMP, LIMP, 'k,:4 c, c,', LIMP,
    ] },
  ],
};

/** Il telaio: la spola va e torna in ottavi, e a metà battuta tocca sempre la nota estranea all'accordo. */
const O = {
  am: 'a3:2 e4 c4 e4 b3 e4 c4 e4', c: 'g3:2 e4 c4 e4 b3 e4 c4 e4', dm: 'a3:2 f4 d4 f4 b3 f4 d4 f4', e: 'g#3:2 e4 b3 e4 d4 e4 b3 e4',
  em: 'g3:2 e4 b3 e4 d4 e4 b3 e4', f: 'a3:2 f4 c4 f4 b3 f4 c4 f4', g: 'g3:2 d4 b3 d4 a3 d4 b3 d4',
} as const;
const W_BASS = {
  am: 'a2:4 e3 a2 e2', c: 'c2:4 g2 c3 g2', dm: 'd2:4 a2 d3 a2', e: 'e2:4 b2 e2 g#2', em: 'e2:4 b2 g2 e2', f: 'f2:4 c3 f2 a2', g: 'g2:4 d3 g2 b2',
} as const;
const W_FORM = ['am', 'e', 'am', 'f', 'dm', 'am', 'e', 'am', 'am', 'e', 'am', 'f', 'dm', 'c', 'e', 'am', 'c', 'g', 'am', 'em', 'f', 'c', 'dm', 'e', 'am', 'e', 'am', 'f', 'dm', 'am', 'dm', 'e'] as const;
const W_A = ['e5:4 e5:2 d#5 e5:4 a4', 'b4:4 b4:2 a#4 b4:4 g#4', 'c5:4 e5:2 c5 a4:4 c5:2 e5', 'f5:4 e5:2 c5 a4:8', 'd5:4 f5:2 e5 d5:4 a4', 'c5:4 e5:2 d#5 e5:8'] as const;
const LOOM = 'k,:4 h,:2 h, c,:4 h,:2 h,';

/**
 * Filanda. Una gavotta sopra il telaio, in la minore armonico: le note sbagliate di mezzo tono (re diesis, la diesis)
 * si correggono subito, con un inchino. A (8), A' (8) più in alto con la controvoce,
 * B (8) la sarta si ammira in do maggiore, A'' (8) che resta su mi.
 */
const filanda: Track = {
  bpm: 108, bar: 16, echo: [3, 0.12],
  voices: [
    { wave: 'pulse25', gain: 0.27, pan: 0.1, gate: 0.75, decay: 0.25, sustain: 0.45, notes: [
      ...W_A, 'd5:4 b4:2 g#4 f4:4 e4', 'a4:4 c5:2 b4 a4:4 r',
      W_A[0], W_A[1], 'c5:4 e5:2 g5 a5:4 g5', 'f5:4 a5:2 f5 a4:8', 'd5:4 f5:2 a5 f5:4 d5', 'e5:4 g5:2 f#5 g5:8', 'e5:4 d5:2 b4 g#4:4 b4', 'a4:4 e4:2 g#4 a4:4 r',
      'r:16', 'r:8 g5,:2 f#5, g5,:4', 'r:8 e5,:2 d#5, e5,:4', 'r:4 b4,:2 a#4, b4,:4 r', 'r:16', 'r:8 g5,:2 f#5, g5,:4', 'r:16', 'r:8 e5,:4 r',
      ...W_A, 'f5:4 d5:2 b4 a4:4 c5', 'b4:4 d5:2 g#4 e4:4 r',
    ] },
    { wave: 'triangle', gain: 0.27, pan: 0.3, attack: 0.04, release: 0.15, vibrato: [0.3, 5.8, 0.18], notes: [
      ...rest(8),
      'c4:8 a4', 'g#4:8 e4', 'a4:8 e4', 'c5:8 f4', 'a4:8 f4', 'c5:8 e5', 'g#4:8 e4', 'c4:8 e4',
      'g4:6 c5:2 e5:8', 'd5:6 e5:2 d5:4 b4', 'c5:6 b4:2 a4:8', 'g4:12 r:4', 'a4:6 c5:2 f5:6 e5:2', 'e5:6 g5:2 e5:4 c5', 'd5:4 c5:2 a4 f4:4 a4', 'g#4:8 b4:4 d5',
      'c4:8 e4', 'g#4:4 e4 d4:8', 'a4:8 e4', 'c5:8 f4', 'a4:8 f4', 'a4:8 e4', 'a4:8 f4', 'e4:8 d4',
    ] },
    { wave: 'pulse12', gain: 0.12, pan: -0.35, gate: 0.5, notes: W_FORM.map((chord) => O[chord]) },
    { wave: 'triangle', gain: 0.27, gate: 0.6, notes: W_FORM.map((chord) => W_BASS[chord]) },
    { wave: 'drums', gain: 0.14, notes: [
      ...Array.from({ length: 15 }, () => LOOM), 'k,:4 h,:2 h, c,:2 c, c, r',
      ...Array.from({ length: 7 }, () => 'h,:4 h, h, h,'), 'h,:4 h, c,:2 c, c, c,',
      ...Array.from({ length: 8 }, () => LOOM),
    ] },
  ],
};

const N_A = ['a4:4 c5:6 a4:2', 'g4:4 bb4:6 g4:2', 'f4:4 a4 c5', 'd5:8 bb4:4', 'c5:4 f5:6 c5:2', 'd5:4 bb4:6 g4:2'] as const;
const N_BASS = { f: 'f2:8 c3:4', c7: 'c2:8 g2:4', bb: 'bb2:8 f2:4', gm: 'g2:8 d2:4', dm: 'd2:8 a2:4', am: 'a2:8 e2:4', g7: 'g2:8 b2:4' } as const;
const N_FORM = ['f', 'c7', 'f', 'bb', 'f', 'gm', 'c7', 'f', 'f', 'c7', 'dm', 'bb', 'f', 'gm', 'c7', 'f', 'dm', 'am', 'bb', 'f', 'gm', 'dm', 'g7', 'c7', 'f', 'c7', 'f', 'bb', 'f', 'gm', 'c7'] as const;

/**
 * Casa di Nonna Ortica. Ninna nanna in fa maggiore che dondola come la prima frase del Cantastorie.
 * A (8), A' (8) passando da re minore, B (8) il rimprovero, da re minore a sol7 e do7, A'' (8) che si chiude
 * e riparte da do7. In fondo alle frasi lei borbotta, bassa.
 */
const ortica: Track = {
  bpm: 84, bar: 12, echo: [6, 0.18],
  voices: [
    { wave: 'triangle', gain: 0.4, attack: 0.04, release: 0.18, vibrato: [0.15, 4.8, 0.3], notes: [
      ...N_A, 'e4:4 g4 bb4', 'a4:8 r:4',
      'a4:4 c5:6 d5:2', 'e5:4 c5:6 bb4:2', 'a4:4 d5 f5', 'f5:4 d5:8', 'c5:4 a4:6 c5:2', 'bb4:4 d5 g4', 'c5:4 bb4:2 g4 e4:4', 'f4:8 r:4',
      'd5:4 f5:6 e5:2', 'c5:4 e5:8', 'd5:4 bb4:6 d5:2', 'c5:8 a4:4', 'bb4:4 d5:6 g5:2', 'f5:4 d5 a4', 'b4:4 d5 f5', 'e5:4 c5 bb4',
      ...N_A, 'bb4:4 g4 e4', 'f4:8 g4:4',
    ] },
    { wave: 'bell', gain: 0.17, pan: 0.35, notes: [
      ...rest(3, 12), 'r:4 f5 d5', ...rest(3, 12), 'r:4 c5 f5',
      'f4:12', 'g4:12', 'f4:12', 'bb4:4 f4:8', 'f4:12', 'g4:4 bb4:8', 'e4:8 c4:4', 'a4:4 c5 a4',
      'f4:12', 'e4:12', 'f4:12', 'f4:4 a4 c5', 'g4:12', 'f4:8 d4:4', 'd4:12', 'g4:8 e4:4',
      'f4:12', 'e4:12', 'c4:12', 'f4:12', 'a4:12', 'g4:6 bb4', 'g4:4 e4 c4', 'c4:8 e4:4',
    ] },
    { wave: 'pluck', gain: 0.22, pan: -0.3, decay: 0.6, notes: [...N_FORM.map((chord) => T[chord]), 'r:2 f3 a3 c4 bb3 g3'] },
    { wave: 'triangle', gain: 0.25, release: 0.15, notes: [...N_FORM.map((chord) => N_BASS[chord]), 'f2:8 c2:4'] },
    // Il borbottio.
    { wave: 'pulse25', gain: 0.1, pan: -0.1, gate: 0.55, notes: [
      ...rest(7, 12), 'r:4 c3:2 c3 f3:4', ...rest(7, 12), 'r:4 c3:2 c3 f3:4', ...rest(7, 12), 'r:4 c3:2 c3 bb2:4', ...rest(8, 12),
    ] },
  ],
};

/**
 * Interno. Del tema restano i primi due suoni, poi nessuno continua. A (4) la minore e fa, A' (4) re minore e mi,
 * B (4) fa e il si bemolle frigio, A'' (2) mi sospeso. Le battute vuote della campanella sono volute.
 */
const interno: Track = {
  bpm: 66, bar: 16, gain: 0.65, echo: [6, 0.35],
  voices: [
    { wave: 'bell', gain: 0.4, pan: 0.15, decay: 1.8, notes: [
      'a4:4 e5:12', 'r:16', 'r:4 d5 c5:8', 'r:16',
      'a4:4 e5:8 f5:4', 'r:16', 'r:4 e5 b4:8', 'r:16',
      'r:8 c5', 'r:16', 'r:8 bb4', 'a4:16',
      'r:4 g#4:12', 'r:16',
    ] },
    { wave: 'pluck', gain: 0.24, pan: -0.35, decay: 0.9, notes: [
      'r:16', 'r:8 c4:4 e4', 'r:16', 'r:4 a3 f4:8',
      'r:16', 'r:8 a3:4 d4', 'r:16', 'r:4 g3 b3 e4',
      'r:16', 'f3:4 a3 c4:8', 'r:16', 'r:8 d4:4 c4',
      'r:16', 'r:4 b3 e4:8',
    ] },
    { wave: 'sine', gain: 0.15, pan: 0.4, attack: 0.25, release: 0.5, vibrato: [0.12, 4.5, 0.5], notes: [
      ...rest(3), 'r:8 a4',
      'r:16', 'r:4 a4:12', 'r:16', 'r:8 g4',
      'f4:16', 'a4:8 g4', 'd4:16', 'e4:16',
      'r:16', 'd4:8 r',
    ] },
    { wave: 'triangle', gain: 0.24, attack: 0.05, decay: 2.5, sustain: 0.2, release: 0.6, notes: [
      'a1+a2:16', 'r:16', 'f1+f2:16', 'r:16',
      'd2+d3:16', 'r:16', 'e1+e2:16', 'r:16',
      'f1+f2:16', 'r:16', 'bb1+bb2:16', 'a1+a2:16',
      'e1+e2:16', 'r:16',
    ] },
  ],
};

export const VILLAGE: Partial<Record<TrackId, Track>> = { titolo, locanda, scelta, villaggio, frutteto, filanda, ortica, interno };
