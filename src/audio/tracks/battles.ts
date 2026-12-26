import type { TrackId } from '../ids';
import { DRAGON } from '../motifs';
import type { Track } from '../score';

/** Basso al galoppo: ottave in 4/4. `last` è l'ultimo quarto, per camminare verso l'accordo dopo. */
const gallop = (low: string, high: string, last = `${low}:2 ${high}:1 ${high}`): string => `${`${low}:2 ${high}:1 ${high} `.repeat(3)}${last}`;
/** Accordo in levare, 4/4. */
const offbeat = (chord: string): string => `r:2 ${chord} r ${chord} r ${chord} r ${chord}`;

// Duello: la minore, 4/4. Introduzione 2, A 8, A' 8, B 8 (respira, verso fa e do), C 8 (dorico, botta e risposta).
const HOOK = [
  'a4!:2 a4:1 b4 c5:2 b4 a4:4 e5', 'd5:2 c5 b4 c5 a4:8',
  'g4!:2 g4:1 a4 b4:2 a4 g4:4 d5', 'c5:2 b4 a4 b4 g4:8',
  'f4:2 f4:1 g4 a4:2 c5 f5:4 e5',
];
const HOOK_CHORDS = [offbeat('a3+c4+e4'), offbeat('a3+c4+e4'), offbeat('g3+b3+d4'), offbeat('g3+b3+e4'), offbeat('a3+c4+f4'), offbeat('g3+b3+d4')];
const HOOK_BASS = [gallop('a1', 'a2'), gallop('a1', 'a2', 'a2:2 a2'), gallop('g2', 'g3'), gallop('e2', 'e3'), gallop('f2', 'f3', 'f2:2 f#2'), gallop('g2', 'g3', 'g2:2 g#2')];
const BEAT = 'k!:2 h s h k k s h';
const BEAT_2 = 'k:2 h s h k h:1 k s:2 o';
const FILL = 'k:2 h s h t:1 t t:2 s:1 s s!:2';
const BREATH = 'k:4 h:2 c h:4 c';
const BREATH_2 = 'k:4 h:2 c k:2 k c:4';
const ROLL = 's,:1 s, s, s, s s s s s:2 s t! t!';

const duello: Track = {
  bpm: 150, bar: 16, loopFrom: 2, echo: [3, 0.16],
  voices: [
    { wave: 'pulse25', gain: 0.4, pan: -0.1, gate: 0.85, vibrato: [0.2, 5.5, 0.2], notes: [
      'e5!:2 r e5 r d#5 e5 f5 e5', 'd5:2 c5 b4 a4 g#4 b4 e4:4',
      ...HOOK, 'd5:2 e5 d5 b4 g4:4 b4', 'c5:3 b4:1 a4:4 e5:6 d5:2', 'b4:4 g#4 e4 g#4',
      ...HOOK, 'd5:2 e5 f5 d5 g5:4 f5', 'e5:2 d5 c5 b4 g#4:4 b4', 'a4:6 e4:2 a4:8',
      'a4:6 c5:2 f5:8', 'e5:6 d5:2 c5:4 g4', 'd5:6 c5:2 b4:4 d5', 'c5:12 b4:2 c5',
      'd5:6 e5:2 f5:4 a5', 'e5:6 d5:2 c5:4 a4', 'd5:4 f5 bb4:8', 'g#4:4 b4 e5:8',
      'e5!:3 a4 e5:2 d5:4 c5', 'e5:3 g4 e5:2 g5:8', 'd5!:3 g4 d5:2 c5:4 b4', 'd5:3 a4 d5:2 f#5:8',
      'e5!:3 a4 e5:2 a5:4 g5', 'e5:2 f5 e5 d5 c5:4 g4', 'a4:2 c5 f5 e5 d5:4 c5', 'b4:2 c5 b4 g#4 e4:4 g#4',
    ] },
    // La controvoce prima risponde nei vuoti, poi raddoppia sotto, poi canta larga.
    { wave: 'triangle', gain: 0.34, pan: 0.3, notes: [
      'e4:2 r e4 r c4:4 a3', 'r:16',
      'r:16', 'r:8 e5:2 c5 a4 e4', 'r:16', 'r:8 b4:2 d5 e5 b4', 'c5:8 a4', 'b4:8 d4', 'a4:8 c5', 'e5:8 d5',
      'e4:2 e4:1 g4 a4:2 g4 e4:4 c5', 'b4:2 a4 g4 a4 e4:8', 'd4:2 d4:1 f#4 g4:2 f#4 d4:4 b4', 'a4:2 g4 f#4 g4 e4:8',
      'c4:2 c4:1 e4 f4:2 a4 a4:4 c5', 'b4:2 c5 d5 b4 b4:4 d5', 'g#4:2 b4 a4 g#4 e4:4 g#4', 'c4:4 e4 a4:2 b4 c5 d5',
      'f4:8 a4', 'g4:8 e4', 'g4:8 g4:4 b4', 'a4:4 e4 a4:2 g4 e4 a4', 'f4:8 a4:4 f5', 'c5:8 e4', 'f4:8 d4:4 f4', 'e4:4 g#4 b4 d5',
      'c5:8 a4', 'c5:8 e5:2 d5 c5 g4', 'b4:8 g4', 'a4:8 d5:2 a4 f#4 a4', 'c5:8 c5:4 e5', 'g4:8 e4', 'f4:8 f4:4 a4', 'e4:8 b3',
    ] },
    { wave: 'pulse12', gain: 0.2, pan: -0.4, arp: true, notes: [
      offbeat('a3+c4+e4'), offbeat('g#3+b3+d4'),
      ...HOOK_CHORDS, offbeat('a3+c4+e4'), offbeat('g#3+b3+d4'),
      ...HOOK_CHORDS, offbeat('g#3+b3+d4'), offbeat('a3+c4+e4'),
      'a3+c4+f4:8 a3+c4+f4', 'g3+c4+e4:8 g3+c4+e4', 'g3+b3+d4:8 g3+b3+d4', 'a3+c4+e4:8 a3+c4+e4',
      'a3+d4+f4:8 a3+d4+f4', 'a3+c4+e4:8 a3+c4+e4', 'bb3+d4+f4:8 bb3+d4+f4', 'g#3+b3+d4:8 g#3+b3+d4',
      ...['a3+c4+e4', 'g3+c4+e4', 'g3+b3+d4', 'a3+d4+f#4', 'a3+c4+e4', 'g3+c4+e4', 'a3+c4+f4', 'g#3+b3+d4'].map(offbeat),
    ] },
    { wave: 'triangle', gain: 0.62, gate: 0.8, notes: [
      gallop('a1', 'a2'), gallop('e2', 'e3', 'e2:2 g#2'),
      ...HOOK_BASS, gallop('a1', 'a2', 'a2:2 c3'), gallop('e2', 'e3', 'e2:2 g#2'),
      ...HOOK_BASS, gallop('e2', 'e3', 'e2:2 g#2'), gallop('a1', 'a2', 'a2:2 g2'),
      'f2:6 c3:2 f2:4 a2', 'c3:6 g2:2 c3:4 c3', 'b2:6 g2:2 b2:4 g2', 'a2:6 e2:2 a2:4 c3',
      'd3:6 a2:2 d2:4 d3', 'c3:6 a2:2 e2:4 a2', 'bb2:6 f2:2 bb1:4 bb2', 'e2:4 e2 e2:2 e2 f#2 g#2',
      gallop('a1', 'a2', 'a2:2 b2'), gallop('c2', 'c3', 'c3:2 a2'), gallop('g2', 'g3', 'g2:2 e2'), gallop('d2', 'd3', 'd3:2 b2'),
      gallop('a1', 'a2', 'a2:2 b2'), gallop('c2', 'c3', 'c3:2 g2'), gallop('f2', 'f3'), gallop('e2', 'e3', 'e2:2 g#2'),
    ] },
    { wave: 'drums', gain: 0.5, notes: [
      'k!:4 s k:2 k s:1 s s s', FILL,
      BEAT, BEAT_2, BEAT, BEAT_2, BEAT, BEAT_2, BEAT, FILL,
      BEAT, BEAT_2, BEAT, BEAT_2, BEAT, BEAT_2, BEAT, 'k!:2 s:1 s k:4 o!:8',
      BREATH, BREATH_2, BREATH, BREATH_2, BREATH, BREATH_2, 'k:4 c:2 c t:4 t', ROLL,
      BEAT, BEAT_2, BEAT, BEAT_2, BEAT, BEAT_2, BEAT, FILL,
    ] },
  ],
};

// Capo: re minore, marcia puntata. Introduzione 2, A 8, A' 8 con i fronzoli, B 8 (fa maggiore, vanitosa), C 8 (il basso scende a semitoni).
const POMP = [
  'd4!:6 f4:2 a4:6 g#4:2', 'a4:4 f4 d4:8', 'bb4:6 a4:2 g4:6 f4:2', 'e4:4 c#4 a3:8',
  'g4!:6 bb4:2 d5:6 c#5:2', 'd5:4 a4 f4:8', 'g4:6 f4:2 eb4:4 g4', 'e4:4 a4 c#5:8',
];
const march = (low: string, fifth: string): string => `${low}!:6 ${low}:2 ${fifth}:4 ${low}`;
const dotted = (chord: string): string => `${chord}:6 ${chord}:2 ${chord}:4 ${chord}`;
const rock = (a: string, b: string, c: string): string => `${`${a}:2 ${b} ${c} ${b} `.repeat(2)}`;
/** Re minore, re minore, si bemolle, la, sol minore, re minore, mi bemolle (napoletana), la. */
const POMP_CHORDS = ['d3+f3+a3', 'd3+f3+a3', 'd3+f3+bb3', 'c#3+e3+a3', 'd3+g3+bb3', 'd3+f3+a3', 'eb3+g3+bb3', 'c#3+e3+a3'].map(dotted);
const POMP_BASS = [march('d2', 'a2'), 'd2:6 d2:2 c2:4 c2', march('bb1', 'f2'), march('a1', 'e2'), march('g2', 'd2'), march('d2', 'a2'), march('eb2', 'bb2'), 'a1:6 a1:2 a2:4 c#2'];
const STRUT = 'k!:6 k:2 s:4 k:2 s:1 s';
const CURTSY = 'k:4 h:2 h s:4 h:2 h';
const GALLOWS = 'k:2 t t s t k s t';
const POMP_FILL = 's:1 s s s t:2 t k:4 s!';

const capo: Track = {
  bpm: 116, bar: 16, loopFrom: 2, echo: [4, 0.16],
  voices: [
    { wave: 'pulse50', gain: 0.36, gate: 0.88, vibrato: [0.25, 5, 0.25], notes: [
      'd4!:4 r:2 d4:1 d4 d4:4 r', 'eb4!:4 r:2 eb4:1 eb4 e4:4 a4',
      ...POMP, ...POMP,
      'c5:2 r c5:1 d5 c5:2 a4:4 f4', 'g4:2 r g4:1 a4 g4:2 e4:4 c5', 'd5:2 r d5:1 e5 d5:2 a4:4 f4', 'e4:2 f4 e4 c#4 a4:8',
      'bb4:2 r bb4:1 c5 bb4:2 d5:4 f5', 'a4:2 r a4:1 bb4 a4:2 c5:4 f5', 'd5:2 c5 bb4 a4 g4:4 bb4', 'a4:4 g4:2 f4 e4:8',
      'f5!:12 e5:2 d5', 'e5:8 a4:4 c#5', 'd5!:8 a4:4 d5', 'b4:6 d5:2 g5:8',
      'f5!:6 d5:2 bb4:8', 'g4:4 bb4 d5:6 e5:2', 'e5:4 c#5 a4 g4', 'a4:8 r:4 a3:2 c#4',
    ] },
    { wave: 'pulse12', gain: 0.27, pan: 0.35, notes: [
      'r:16', 'r:16',
      'r:16', 'r:8 d5:1 e5 f5:2 e5 d5', 'd4:8 bb3', 'r:8 c#5:1 d5 e5:2 c#5 a4',
      'bb3:8 g4', 'r:8 a4:1 bb4 a4:2 f4 d4', 'bb4:8 bb3', 'c#4:4 e4 g4:8',
      'a4:2 f4 d4 f4 d5 c#5 d5 b4', 'd5:2 c5 a4 f4 a4:4 d5', 'f5:2 d5 bb4 c5 d5 eb5 d5 bb4', 'c#5:2 e5 a5 e5 c#5 e5 a4 g4',
      'd5:2 bb4 g4 d5 g5 f5 g5 e5', 'f5:2 d5 a4 d5 f5 e5 d5 a4', 'eb5:2 bb4 g4 bb4 g4:4 bb4', 'c#5:2 a4 e4 a4 e5 g5 e5 c#5',
      'f4:8 c5', 'e4:8 g4', 'f4:8 f4:4 a4', 'c#4:8 e4:4 g4', 'd4:8 bb4', 'f4:8 a4', 'g4:8 d4', 'c#4:8 c#4:4 e4',
      rock('d4', 'a4', 'f4'), rock('c#4', 'a4', 'e4'), rock('d4', 'a4', 'f4'), rock('d4', 'b4', 'g4'),
      rock('d4', 'bb4', 'f4'), rock('d4', 'bb4', 'g4'), rock('c#4', 'a4', 'e4'), 'c#4:2 a4 e4 a4 e4:4 r',
    ] },
    { wave: 'saw', gain: 0.24, pan: -0.3, gate: 0.7, notes: [
      'd3+f3+a3:4 r:2 d3+f3+a3:1 d3+f3+a3 d3+f3+a3:4 r', 'eb3+g3+bb3:4 r:2 eb3+g3+bb3:1 eb3+g3+bb3 c#3+e3+a3:8',
      ...POMP_CHORDS, ...POMP_CHORDS,
      ...['c3+f3+a3', 'c3+e3+g3', 'd3+f3+a3', 'c#3+e3+a3', 'd3+f3+bb3', 'c3+f3+a3', 'd3+g3+bb3', 'c#3+e3+a3'].map((chord) => `r:4 ${chord}:2 r r:4 ${chord}:2 r`),
      ...['d3+f3+a3', 'c#3+e3+a3', 'd3+f3+a3', 'd3+g3+b3', 'd3+f3+bb3', 'd3+g3+bb3', 'c#3+e3+a3', 'c#3+e3+g3'].map(dotted),
    ] },
    { wave: 'triangle', gain: 0.66, notes: [
      'd2!:4 r:2 d2:1 d2 d2:4 a2', 'eb2!:4 r:2 eb2:1 eb2 a1:8',
      ...POMP_BASS, ...POMP_BASS,
      'f2:4 r c2 r', 'c3:4 r g2 r', 'd3:4 r a2 r', 'a2:4 r e2 c#2', 'bb1:4 r f2 r', 'f2:4 r a2 r', 'g2:4 r d2 g2', 'a2:4 g2 e2 a1',
      'd2:4 d3 d2 d3', 'c#2:4 c#3 c#2 c#3', 'c2:4 c3 c2 c3', 'b1:4 b2 b1 b2', 'bb1:4 bb2 bb1 bb2', 'g2:4 d2 g2 bb2', 'a2:4 a1 a2 a1', 'a1:4 a2 a1:2 a1 b1 c#2',
    ] },
    { wave: 'drums', gain: 0.52, notes: [
      'k!:4 r:2 s:1 s k:4 t', 'k!:4 r:2 s:1 s t:2 t s:1 s s s',
      STRUT, STRUT, STRUT, 'k:6 k:2 s:4 t:2 t', STRUT, STRUT, STRUT, POMP_FILL,
      STRUT, STRUT, STRUT, 'k:6 k:2 s:4 t:2 t', STRUT, STRUT, STRUT, POMP_FILL,
      CURTSY, CURTSY, CURTSY, 'k:4 h:2 h s:2 r c c', CURTSY, CURTSY, CURTSY, POMP_FILL,
      GALLOWS, GALLOWS, GALLOWS, GALLOWS, GALLOWS, GALLOWS, GALLOWS, 'k!:8 t:2 t s:1 s s s',
    ] },
  ],
};

// Goblin: la minore zoppa, 7/8 contati 3+2+2. Introduzione 2, A 8, A' 8 (il goblin grosso ripete sotto, i piccoli strillano),
// B 8 (do maggiore: l'incoronazione di Gozzo), C 8 (si sale a semitoni finché crolla tutto).
const oompah = (chord: string): string => `r:2 ${chord} ${chord} r ${chord} r ${chord}`;
const tuba = (a: string, b: string, c = a): string => `${a}!:6 ${b}:4 ${c}`;
const LIMP_CHORDS = ['e3+a3+c4', 'e3+a3+c4', 'f3+bb3+d4', 'e3+a3+c4', 'e3+a3+c4', 'f3+a3+c4', 'f3+bb3+d4', 'e3+g#3+d4'].map(oompah);
const LIMP_BASS = [tuba('a1', 'e2'), tuba('a1', 'e2', 'a2'), tuba('bb1', 'f2'), tuba('a1', 'e2'), tuba('a1', 'e2', 'g2'), tuba('f2', 'c2', 'f2'), tuba('bb1', 'f2', 'd2'), tuba('e2', 'b1', 'g#2')];
const LIMP = 'k!:2 h h s h s h';
const LIMP_2 = 'k:2 c c:1 c s:2 h:1 h s:2 c';
const LIMP_FILL = 't:1 t t t s:2 t t s:1 s s s';
const PARADE = 'k:4 s:1 s k:4 s';

const goblin: Track = {
  bpm: 160, bar: 14, loopFrom: 2, echo: [3, 0.12],
  voices: [
    { wave: 'pulse25', gain: 0.38, pan: -0.15, gate: 0.7, notes: [
      'r:14', 'r:6 e5:1 r e5 r g#4:2 b4',
      'a4!:2 c5 eb5 d5:4 c5:2 a4', 'e4:2 a4 r a4:4 r:2 e4', 'bb4!:2 d5 f5 e5:4 d5:2 bb4', 'a4:2 e4 r a4:4 r',
      'a4!:2 c5 eb5 d5:4 c5:2 a4', 'f5:2 r f5 e5:4 d5:2 c5', 'd5:2 c5 bb4 a4:4 g4:2 f4', 'e4:2 g#4 b4 e5:4 r',
      'r:6 e5:1 r e5 r c5:2 e5', 'e5:1 f5 e5 d#5 e5:2 c5:4 a4', 'r:6 f5:1 r f5 r d5:2 f5', 'e5:1 f5 e5 d5 c5:2 b4:4 a4',
      'r:6 e5:1 r e5 r c5:2 e5', 'f5:1 g5 f5 e5 f5:2 a5:4 f5', 'd5:2 f5 d5 c5:4 d5', 'b4:2 g#4 e4 e5:4 r',
      'c5!:4 c5:1 c5 g4:4 c5', 'e5:4 d5:1 c5 g4:4 r', 'f5!:4 f5:1 e5 c5:4 a4', 'b4:4 c5:1 d5 g4:4 r',
      'c5!:4 c5:1 c5 g4:4 c5', 'e5:4 d5:1 c5 a5:4 e5', 'f#5!:4 e5:1 d5 a4:4 d5', 'g#5:2 r e5 b4:4 r',
      'a4:1 r a4 r c5:2 a4:4 e4', 'bb4:1 r bb4 r d5:2 bb4:4 f4', 'c5:1 r c5 r e5:2 c5:4 g4', 'c#5:1 r c#5 r e5:2 g5:4 e5',
      'd5:1 r d5 r f5:2 a5:4 f5', 'f5:2 d5 b4 f5:4 d5:2 b4', 'e5:2 f5 e5 d5:4 c5:2 b4', 'g#4:2 b4 d5 e5!:4 r',
    ] },
    { wave: 'pulse50', gain: 0.28, pan: 0.3, gate: 0.65, notes: [
      'r:14', 'r:14',
      'r:14', 'r:10 e5:1 d#5 e5 r', 'r:14', 'r:10 c5:1 b4 a4 r', 'e4:6 a4:4 e4', 'a4:6 c5:4 f4', 'f4:6 f4:4 d4', 'g#3:6 b3:4 d4:2 b3',
      'a3!:2 c4 eb4 d4:4 c4:2 a3', 'e3:2 a3 r a3:4 r:2 e3', 'bb3!:2 d4 f4 e4:4 d4:2 bb3', 'a3:2 e3 r a3:4 r',
      'a3!:2 c4 eb4 d4:4 c4:2 a3', 'f4:2 r f4 e4:4 d4:2 c4', 'd4:2 c4 bb3 a3:4 g3:2 f3', 'e3:2 g#3 b3 e4:4 r',
      'e4:6 e4:4 g4', 'g4:6 c5:1 r c5 r g4:4', 'a4:6 f4:4 c5', 'g4:6 b4:1 r b4 r d5:4',
      'e4:6 e4:4 g4', 'a4:6 c5:4 a4', 'a4:6 f#4:4 a4', 'b4:6 g#4:4 d4:2 b3',
      'r:6 e5:2 c5 a4 c5', 'r:6 f5:2 d5 bb4 d5', 'r:6 g5:2 e5 c5 e5', 'r:6 e5:2 c#5 a4 c#5',
      'r:6 f5:2 d5 a4 d5', 'd4:6 f4:4 g#4', 'g#4:6 b4:4 g#4', 'b3:2 d4 g#4 b4!:4 r',
    ] },
    { wave: 'pluck', gain: 0.34, pan: -0.35, gate: 0.6, notes: [
      oompah('e3+a3+c4'), oompah('e3+g#3+d4'), ...LIMP_CHORDS, ...LIMP_CHORDS,
      ...['e3+g3+c4', 'e3+g3+c4', 'f3+a3+c4', 'd3+g3+b3', 'e3+g3+c4', 'e3+a3+c4', 'd3+f#3+a3', 'e3+g#3+d4'].map(oompah),
      ...['e3+a3+c4', 'f3+bb3+d4', 'e3+g3+c4', 'e3+g3+c#4', 'f3+a3+d4', 'f3+g#3+b3', 'e3+g#3+d4'].map(oompah), 'e3+g#3+d4:2 r r e3+g#3+d4!:4 r',
    ] },
    { wave: 'pulse50', gain: 0.4, gate: 0.55, notes: [
      tuba('a1', 'e2'), tuba('e2', 'b1', 'g#2'), ...LIMP_BASS, ...LIMP_BASS,
      tuba('c2', 'g2', 'e2'), tuba('c2', 'g2'), tuba('f2', 'c2', 'a2'), tuba('g2', 'd2', 'b1'), tuba('c2', 'g2', 'e2'), tuba('a1', 'e2', 'a2'), tuba('d2', 'a2', 'f#2'), tuba('e2', 'b1', 'g#2'),
      tuba('a1', 'e2', 'a2'), tuba('bb1', 'f2', 'bb2'), tuba('c2', 'g2', 'c3'), tuba('c#2', 'a2', 'c#3'), tuba('d2', 'a2', 'd3'), tuba('b1', 'f2', 'b2'), tuba('e2', 'b1', 'e2'), 'e2:2 r r e2!:4 r',
    ] },
    { wave: 'drums', gain: 0.5, notes: [
      LIMP_2, LIMP_FILL,
      LIMP, LIMP_2, LIMP, LIMP_2, LIMP, LIMP_2, LIMP, LIMP_FILL,
      LIMP, LIMP_2, LIMP, LIMP_2, LIMP, LIMP_2, LIMP, LIMP_FILL,
      PARADE, PARADE, PARADE, 'k:4 s:1 s c:1 c c r s:4', PARADE, PARADE, PARADE, LIMP_FILL,
      LIMP, LIMP, LIMP, LIMP, LIMP, LIMP, LIMP_FILL, 'k:2 s s o!:4 r',
    ] },
  ],
};

// Bandecus: il suo motivo sta al basso e nella sega, che raddoppia un'ottava sopra; il flauto è il Cantastorie.
// Introduzione 2, A 8 e A' 8 (frigio di mi: il drago scrive), B 8 (la minore: il Cantastorie risponde),
// C 8 (due battute a testa), D 8 (i due temi insieme). Si chiude su mi, che riapre A.
/** Il motivo una quarta sopra. */
const DRAGON_A = ['a1:6 bb1:2 a1:4 ab1', 'g1:6 eb2:2 d2:8'];
const DEEP = ['e2!:2 e2:1 e2 e2:2 f2 e2 e3 eb2:4', 'd2!:2 d2:1 d2 d2:2 bb2 a2 a2:1 a2 a1:4'];
const DEEP_A = ['a1!:2 a1:1 a1 a1:2 bb1 a1 a2 ab2:4', 'g2!:2 g2:1 g2 g2:2 eb2 d2 d2:1 d2 d3:4'];
const DEEP_END = 'd2!:2 d2:1 d2 d2:2 bb2 e2 e2:1 e2 e2:4';
/** Il motivo che finisce sulla dominante. */
const DRAGON_END = 'd2:6 bb2:2 e2:8';
const CLAW = ['r:2 g#3+b3+e4 r g#3+b3+e4 r g#3+b3+e4 b3+f#4:4', 'r:2 a3+d4+f4 r:4 r:2 a3+c4+e4 r a3+c4+e4'];
const CLAW_A = ['r:2 a3+c4+e4 r:6 a3+c4+e4:2 b3+e4:4', 'r:2 g3+bb3+d4 r:4 r:2 a3+d4+f4 r a3+d4+f4'];
const CLAW_END = 'r:2 a3+d4+f4 r:4 r:2 g#3+b3+e4 r g#3+b3+e4';
const RAGE = 'k!:2 h s h k:1 k h:2 s h';
const RAGE_2 = 'k:2 k s h k k:1 k s:2 o';
const RAGE_FILL = 'k:2 s:1 s t:2 t s:1 s s s t!:2 t!';
const PAGE = 'k:4 h h h:2 h';
const WAR = 'k!:1 k h:2 s k k:1 k h:2 s o';
const STORY = ['a4:4 e5:8 d5:4', 'c5:6 b4:2 a4:8', 'g4:4 b4:8 c5:4', 'a4:16', 'a4:4 e5:8 f5:4', 'e5:4 d5 c5:8', 'b4:4 g#4:8 b4:4'];
const REST_8 = Array<string>(8).fill('r:16');

const bandecus: Track = {
  bpm: 140, bar: 16, loopFrom: 2, echo: [3, 0.16],
  voices: [
    { wave: 'pulse25', gain: 0.32, pan: -0.2, gate: 0.85, vibrato: [0.2, 5.5, 0.2], notes: [
      'r:16', 'r:8 b4:1 c5 d5 e5 f5 e5 d#5 b4',
      'e5!:4 r:2 e5:1 f5 e5:2 d5 b4:4', 'a4:2 d5 f5 d5 c5:4 a4', 'e5!:4 r:2 e5:1 f5 g#5:2 f5 d#5:4', 'f5:2 e5 d5 f5 e5:8',
      'a4!:4 r:2 a4:1 bb4 a4:2 c5 e5:4', 'd5:2 bb4 g4 bb4 a4:4 d5', 'g#4:2 b4 e5 f5 e5:4 d#5', 'f5:2 d5 a4 d5 b4:4 g#4',
      'e5!:1 f5 e5 d5 e5:2 b4 e5 g#5 f#5:4', 'f5:2 e5 d5 f5 e5:4 c5', 'e5!:1 f5 e5 d5 e5:2 b4 g#4 b4 d#5:4', 'd5:1 e5 d5 c5 d5:2 f5 a5:4 e5',
      'a4!:1 bb4 a4 g4 a4:2 e5 c5:4 e5', 'd5:1 eb5 d5 c5 bb4:2 g4 f5:4 d5', 'b4:2 e5 g#5 f5 e5:4 d#5', 'd5:2 f5 a5 f5 g#5:4 b4',
      // Sotto il Cantastorie.
      'r:16', 'r:8 c5,:2 a4, f4, a4,', 'd4:8 d4:4 e4', 'r:4 e5,:2 c5, e5, g5, e5, c5,', 'f4:8 d5', 'g4:8 e4', 'e4:8 d5', 'r:4 c5,:2 e5, a5, e5, c5 e5',
      // Botta e risposta.
      'e5!:1 f5 e5 d5 e5:2 f5 g#5 f5 d#5:4', 'f5:2 e5 d5 f5 e5:4 a4', 'r:4 c5:8 b4:4', 'a4:6 g4:2 f4:8',
      'a4!:1 bb4 a4 g4 a4:2 d5 c5 a4 e5:4', 'd5:2 bb4 g4 bb4 a4:4 f4', 'r:4 f5:8 d5:4', 'd5:6 c5:2 bb4:8',
      // Tutti e due insieme.
      'c5:2 a4 e4 a4 c5 a4 b4 g#4', 'e5:2 g5 e5 g4 f4 a4 d5 f5', 'b4:2 e5 g5 f5 e5 g5 eb5:4', 'f5:2 d5 f5 d5 e5 c5 e5 a5',
      'c5:2 a4 c5 d5 c5 a4 ab4:4', 'g4:2 b4 g4 bb4 a4 f#4 a4 d5', 'e5:2 g#5 e5 d5 b4 e5 f#5:4', 'f5:2 d5 f5 d5 e5 d5 b4:4',
    ] },
    { wave: 'triangle', gain: 0.62, pan: 0.15, vibrato: [0.3, 5, 0.25], notes: [
      'r:16', 'r:16', ...REST_8,
      'b4:8 g#4:4 b4', 'a4:8 a4', 'b4:8 e5:4 f#5', 'f4:8 c5', 'e5:8 a4:4 b4', 'bb4:8 a4', 'g#4:8 b4:4 f#4', 'a4:8 e5:4 d5',
      ...STORY, 'a4:16',
      'r:16', 'r:16', STORY[0]!, STORY[1]!, 'r:16', 'r:16', 'd5:4 a5:8 g5:4', 'f5:6 e5:2 d5:8',
      ...STORY, 'a4:8 g#4',
    ] },
    { wave: 'saw', gain: 0.34, pan: -0.05, transpose: 12, notes: [
      ...DRAGON,
      ...DRAGON, ...DRAGON, ...DRAGON_A, DRAGON[0], DRAGON_END,
      ...DRAGON, ...DRAGON, ...DRAGON_A, DRAGON[0], DRAGON_END,
      // Nella B brontola solo quando l'altro prende fiato.
      'r:16', 'r:16', 'r:16', DRAGON_A[0]!, 'r:16', 'r:16', 'r:16', DRAGON_A[0]!,
      ...DRAGON, 'r:16', 'r:16', ...DRAGON_A, 'r:16', 'r:16',
      ...DRAGON_A, ...DRAGON, ...DRAGON_A, DRAGON[0], DRAGON_END,
    ] },
    { wave: 'pulse12', gain: 0.17, pan: 0.4, arp: true, notes: [
      'r:16', 'r:16',
      ...CLAW, ...CLAW, ...CLAW_A, CLAW[0]!, CLAW_END,
      ...CLAW, ...CLAW, ...CLAW_A, CLAW[0]!, CLAW_END,
      'a3+c4+e4:8 a3+c4+e4', 'a3+c4+f4:8 a3+c4+f4', 'g3+b3+d4:8 g3+b3+d4:4 g3+c4+e4', 'a3+c4+e4:12 r:4',
      'a3+d4+f4:8 a3+d4+f4', 'g3+c4+e4:8 g3+c4+e4', 'g#3+b3+e4:8 g#3+b3+d4', 'a3+c4+e4:12 r:4',
      ...CLAW, 'a3+c4+e4:12 g3+b3+d4:4', 'a3+c4+f4:8 a3+c4+f4', ...CLAW_A, 'a3+d4+f4:8 a3+d4+f4', 'bb3+d4+f4:8 bb3+d4+f4',
      CLAW_A[0]!, 'r:2 g3+c4+e4 r:4 r:2 a3+d4+f4 r a3+d4+f4', 'r:2 g3+b3+e4 r:6 g3+b3+e4:2 a3+c4:4', CLAW[1]!,
      'r:2 a3+c4+e4 r:6 a3+c4+e4:2 ab3+c4+f4:4', 'r:2 g3+b3+e4 r:4 r:2 a3+c4+f#4 r a3+c4+f#4', CLAW[0]!, CLAW_END,
    ] },
    { wave: 'triangle', gain: 0.62, gate: 0.85, notes: [
      ...DRAGON,
      ...DEEP, ...DEEP, ...DEEP_A, DEEP[0]!, DEEP_END,
      ...DEEP, ...DEEP, ...DEEP_A, DEEP[0]!, DEEP_END,
      'a1:6 e2:2 a2:8', 'f2:6 c3:2 f2:8', 'g2:6 d2:2 g2:4 c3', 'a1:4 r:8 e2:4', 'd2:6 a2:2 d3:8', 'c3:6 g2:2 c2:8', 'e2:6 b2:2 e2:4 g#2', 'a1:4 r:8 e2:4',
      ...DEEP, 'a1:6 e2:2 a2:4 g2', 'f2:6 c3:2 f2:8', ...DEEP_A, 'd2:6 a2:2 d3:4 c3', 'bb1:6 f2:2 bb2:4 f2',
      ...DEEP_A, ...DEEP, ...DEEP_A, DEEP[0]!, DEEP_END,
    ] },
    { wave: 'drums', gain: 0.5, notes: [
      'k!:8 t:4 t', 'k!:4 t:2 t s:1 s s s s! s! s! s!',
      RAGE, RAGE_2, RAGE, RAGE_2, RAGE, RAGE_2, RAGE, RAGE_FILL,
      RAGE, RAGE_2, RAGE, RAGE_2, RAGE, RAGE_2, RAGE, RAGE_FILL,
      PAGE, PAGE, PAGE, 'k:4 t:2 t t:4 t', PAGE, PAGE, PAGE, 'k:4 t:2 t s:1 s s s t:2 t',
      RAGE, RAGE_2, PAGE, PAGE, RAGE, RAGE_2, PAGE, 'k:4 s:2 s s:1 s s s t!:2 t!',
      WAR, RAGE_2, WAR, RAGE_2, WAR, RAGE_2, WAR, RAGE_FILL,
    ] },
  ],
};

// Trattativa: il motivo del drago in punta di piedi e un orologio di legnetto. A 8 (mi frigio), B 8 (il Cantastorie prova
// una frase, il drago la interrompe). Finisce su mi settima, senza risolvere.
const TICK = 'c:4 c, c, c,';
const TICK_SLOW = 'c,:8 c,';

const trattativa: Track = {
  bpm: 76, bar: 16, echo: [6, 0.28], gain: 0.7,
  voices: [
    { wave: 'triangle', gain: 0.4, pan: 0.15, attack: 0.03, release: 0.2, vibrato: [0.2, 4.5, 0.4], notes: [
      'r:16', 'r:8 e4:2 a4 c5:4', 'b4:12 r:4', 'r:16', 'r:16', 'r:8 f4:2 a4 d5:4', 'c5:6 b4:2 a4:4 b4', 'g#4:12 r:4',
      'a4:4 e5:8 d5:4', 'c5:6 b4:2 a4:8', 'r:16', 'r:16', 'g4:4 b4:8 c5:4', 'a4:12 r:4', 'f4:8 a4', 'g#4:4 b4 d5:8',
    ] },
    { wave: 'bell', gain: 0.2, pan: -0.4, notes: [
      'r:16', 'r:16', 'r:16', 'r:8 b4,:4 e5,', 'r:16', 'r:16', 'r:16', 'r:12 e5,:4',
      'r:16', 'r:12 e5,:4', 'r:16', 'r:12 e5,:4', 'r:16', 'r:4 c5,:4 e5, a5,', 'r:16', 'r:16',
    ] },
    { wave: 'pluck', gain: 0.6, transpose: 12, gate: 0.5, decay: 0.6, notes: [
      ...DRAGON, 'e2:4 r:8 b2:4', 'e2:4 r:12', ...DRAGON_A, 'f2:6 e2:2 d2:4 b2', 'e2:4 r:12',
      'a1:4 r e2 r', 'f1:4 r c2 r', ...DRAGON, 'e2:4 r b1 r', 'a1:4 r e2 r', 'bb1:4 r f2 r', 'b1:4 r e2 r',
    ] },
    { wave: 'triangle', gain: 0.2, pan: 0.3, attack: 0.15, release: 0.3, notes: [
      'g3+b3:16', 'f3+d4:8 e3+c4', 'g3+b3:16', 'f#3+b3:16', 'c4+e4:16', 'bb3+g4:8 a3+f4', 'a3+c4:8 f3+a3', 'g#3+d4:16',
      'c4+e4:16', 'a3+c4:16', 'g3+b3:16', 'f3+d4:8 e3+c4', 'g3+b3:12 g3+c4:4', 'c4+e4:16', 'd4+f4:16', 'g#3+d4:8 g#3+b3',
    ] },
    { wave: 'drums', gain: 0.22, pan: -0.2, notes: [
      TICK, TICK, TICK, TICK, TICK, TICK, TICK, 'c:4 c, r:8',
      TICK_SLOW, TICK_SLOW, TICK, TICK, TICK_SLOW, TICK_SLOW, TICK, 'c:4 c, c c:2 c,',
    ] },
  ],
};

export const BATTLES: Partial<Record<TrackId, Track>> = { duello, capo, goblin, bandecus, trattativa };
