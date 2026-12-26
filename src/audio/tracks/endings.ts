import type { TrackId } from '../ids';
import { DRAGON, TELLER } from '../motifs';
import type { Track } from '../score';

/** Basso di valzer: fondamentale lunga e un passo. */
const step = (a: string, b: string): string => `${a}:8 ${b}:4`;

// Combattere: il tema del Cantastorie in la maggiore, 3/4. A 8, A' 8 a due voci, B 8 (dal re, fino alla dominante), A'' 8 con il discanto.
const HOME = [
  'a4:4 e5:6 d5:2', 'c#5:4 b4 a4', 'g#4:4 b4:6 c#5:2', 'a4:12',
  'a4:4 e5:6 f#5:2', 'e5:4 d5 c#5', 'b4:4 g#4:6 b4:2', 'a4:12',
];
const lute = (a: string, b: string, c: string): string => `${a}:2 ${c} ${b} ${c} ${b} ${c}`;
/** La, fa# minore, mi, la, re, la, mi, la che torna verso mi. */
const HOME_LUTE = [
  lute('a3', 'c#4', 'e4'), lute('a3', 'c#4', 'f#4'), lute('g#3', 'b3', 'e4'), lute('a3', 'c#4', 'e4'),
  lute('a3', 'd4', 'f#4'), 'a3:2 e4 d4 f#4 c#4 e4', lute('g#3', 'b3', 'e4'), 'a3:2 e4 c#4 e4 d4 e4',
];
const HOME_BASS = [step('a2', 'e2'), step('f#2', 'c#2'), step('e2', 'b2'), step('a2', 'c#3'), step('d3', 'a2'), step('a2', 'c#3'), step('e2', 'g#2'), step('a2', 'e2')];
const SKIP = 'k:4 h h';
const SKIP_2 = 'k:4 h:2 h s:4';

const combattere: Track = {
  bpm: 116, bar: 12, echo: [4, 0.2],
  voices: [
    { wave: 'triangle', gain: 0.62, pan: -0.1, vibrato: [0.25, 5, 0.25], notes: [
      ...HOME, ...HOME,
      'f#5:6 e5:2 d5:4', 'e5:8 c#5:4', 'd5:6 c#5:2 b4:4', 'c#5:8 a4:4', 'f#5:6 g#5:2 a5:4', 'e5:6 d5:2 c#5:4', 'd#5:4 f#5 b4', 'e5:8 d5:4',
      ...HOME,
    ] },
    { wave: 'pulse25', gain: 0.22, pan: 0.3, vibrato: [0.15, 5, 0.3], notes: [
      'e4:12', 'f#4:12', 'e4:12', 'r:4 c#5:2 e5 a5:4', 'f#4:12', 'e4:12', 'd4:12', 'r:4 e5:2 c#5 b4:4',
      'e4:4 c#5:6 b4:2', 'a4:4 g#4 f#4', 'e4:4 g#4:6 a4:2', 'r:4 c#5:2 e5 a5:4', 'f#4:4 c#5:6 d5:2', 'c#5:4 b4 a4', 'g#4:4 e4:6 g#4:2', 'r:4 e5:2 c#5 e5:4',
      'd5:6 c#5:2 a4:4', 'c#5:8 a4:4', 'b4:6 a4:2 f#4:4', 'a4:8 f#4:4', 'd5:8 f#5:4', 'c#5:6 b4:2 a4:4', 'a4:4 d#5 f#4', 'g#4:8 b4:4',
      'e5:4 a5:6 g#5:2', 'a5:4 g#5 f#5', 'e5:4 g#5:6 a5:2', 'a5:2 e5 c#5 e5 a5:4', 'f#5:4 a5:8', 'a5:4 f#5 e5', 'g#5:4 e5:6 d5:2', 'c#5:4 e5 d5',
    ] },
    { wave: 'pluck', gain: 0.4, pan: -0.35, notes: [
      ...HOME_LUTE, ...HOME_LUTE,
      lute('a3', 'd4', 'f#4'), lute('a3', 'c#4', 'e4'), lute('b3', 'd4', 'f#4'), lute('a3', 'c#4', 'f#4'),
      lute('a3', 'd4', 'f#4'), lute('a3', 'c#4', 'e4'), lute('a3', 'd#4', 'f#4'), lute('g#3', 'd4', 'e4'),
      ...HOME_LUTE,
    ] },
    { wave: 'triangle', gain: 0.55, notes: [
      ...HOME_BASS, ...HOME_BASS,
      step('d3', 'a2'), step('c#3', 'a2'), step('b2', 'f#2'), step('f#2', 'a2'), step('d3', 'd2'), step('c#3', 'a2'), step('b2', 'f#2'), step('e2', 'g#2'),
      ...HOME_BASS,
    ] },
    { wave: 'drums', gain: 0.26, notes: [
      ...Array<string>(7).fill('k,:4 h, h,'), 'k,:4 h, s,:2 s,',
      ...[SKIP, SKIP, SKIP, SKIP_2, SKIP, SKIP, SKIP, SKIP_2],
      ...[SKIP, SKIP, SKIP, SKIP, SKIP, SKIP, SKIP_2, 'k:4 s:2 s s:1 s s s'],
      ...[SKIP_2, SKIP_2, SKIP_2, SKIP_2, SKIP_2, SKIP_2, SKIP_2, 'k:4 h h,'],
    ] },
  ],
};

// Trattare: 3/4 lento, senza batteria. A 8 (fa, sol, mi minore, la minore: non si decide), B 8 (il motivo del drago,
// addolcito, sui campanelli), A' 8 (il tema del Cantastorie lo congeda).
const harp = (a: string, b: string, c: string): string => `${a}:2 ${b} ${c} ${b} ${c} ${b}`;
const F = harp('a3', 'c4', 'f4');
const C = harp('g3', 'c4', 'e4');
const AM = harp('a3', 'c4', 'e4');
const EM = harp('e3', 'g3', 'b3');
const E7 = harp('g#3', 'b3', 'e4');

const trattare: Track = {
  bpm: 84, bar: 12, echo: [6, 0.28], gain: 0.9,
  voices: [
    { wave: 'triangle', gain: 0.55, pan: -0.1, attack: 0.02, vibrato: [0.25, 4.5, 0.3], notes: [
      'a4:4 c5 e5', 'd5:8 b4:4', 'g4:4 b4 d5', 'c5:12', 'a4:4 c5 f5', 'e5:8 d5:4', 'd5:4 c5 a4', 'b4:8 g#4:4',
      'c5:12', 'c5:8 a4:4', 'f4:12', 'e4:4 c4 e4', 'a4:12', 'g4:12', 'f4:12', 'g#4:4 e4 d4',
      ...TELLER,
    ] },
    { wave: 'bell', gain: 0.32, pan: 0.3, notes: [
      'r:12', 'r:12', 'r:12', 'r:4 e5,:4 a5,', 'r:12', 'r:12', 'r:12', 'r:8 e5,:4',
      'e5:6 f5:2 e5:4', 'eb5:12', 'd5:8 bb4:4', 'a4:12', 'd5:6 e5:2 f5:4', 'e5:8 c5:4', 'a4:4 c5 d5', 'b4:12',
      'r:12', 'r:12', 'r:12', 'r:4 e5,:4 a5,', 'r:12', 'r:12', 'r:12', 'r:4 e5,:4 c5,',
    ] },
    { wave: 'sine', gain: 0.24, pan: 0.15, attack: 0.05, release: 0.15, notes: [
      'f4:12', 'g4:12', 'e4:12', 'e4:4 a4 g4', 'f4:12', 'g4:12', 'f4:8 a4:4', 'g#4:8 b4:4',
      ...Array<string>(8).fill('r:12'),
      'f4:4 c5:6 f4:2', 'a4:4 g4 f4', 'e4:12', 'r:4 c5:2 b4 a4 e4', 'f4:4 a4:6 c5:2', 'g4:12', 'e4:8 d4:4', 'c4:4 e4 g4',
    ] },
    { wave: 'pluck', gain: 0.42, pan: -0.3, notes: [
      F, harp('g3', 'b3', 'd4'), EM, AM, F, C, harp('a3', 'd4', 'f4'), E7,
      AM, harp('a3', 'c4', 'eb4'), harp('bb3', 'd4', 'f4'), AM, harp('a3', 'd4', 'f4'), C, F, E7,
      F, F, EM, AM, F, C, E7, AM,
    ] },
    { wave: 'triangle', gain: 0.5, notes: [
      'f2:12', 'g2:12', 'e2:12', 'a2:12', 'f2:12', 'c3:12', 'd3:12', 'e2:8 g#2:4',
      'a2:12', 'f2:12', 'bb2:12', 'a2:12', 'd3:12', 'c3:12', 'f2:12', 'e2:8 g#2:4',
      'f2:12', 'f2:12', 'e2:12', 'a2:12', 'f2:12', 'c3:12', 'e2:12', 'a2:8 g2:4',
    ] },
  ],
};

// Ingannare: la minore dorico, in punta di piedi. A 8, B 8 (il drago passa tronfio al basso e gli altri ridacchiano), A' 8 (il tema del Cantastorie a saltelli).
const polka = (chord: string): string => `r:4 ${chord}:2 r r:4 ${chord}:2 r`;
const hop = (a: string, b: string): string => `${a}:4 r ${b} r`;
const TIPTOE = 'c:4 h:2 h c:4 h';
const TIPTOE_2 = 'c:4 h:2 h c:2 c h:4';

const ingannare: Track = {
  bpm: 126, bar: 16, echo: [3, 0.18],
  voices: [
    { wave: 'pulse25', gain: 0.34, pan: -0.1, gate: 0.7, notes: [
      'a4:2 r e5 r d5 c5 r a4', 'f#4:2 r a4 r d5 r:6', 'a4:2 r e5 r f5 e5 r c5', 'b4:2 r g#4 r e4 r:6',
      'a4:2 r e5 r d5 c5 r a4', 'f#4:2 a4 d5 f#5 r a5:4 f#5:2', 'f5:2 r c5 r a4 c5 f5 e5', 'd5:2 b4 g#4 b4 e4 r:6',
      'r:4 b4,:1 r:3 r:4 b4,:1 r:3', 'r:4 a4,:1 r:3 r:4 c5,:1 r:3', 'e5:1 r e5 r c5:2 e5 g5 r e5 r', 'd5:1 r d5 r b4:2 d5 g4 r:6',
      'r:4 b4,:1 r:3 r:4 b4,:1 r:3', 'r:4 a4,:1 r:3 r:4 c5,:1 r:3', 'c5:1 r c5 r a4:2 c5 f5 r d5 r', 'b4:1 r b4 r g#4:2 b4 e5 r:6',
      'a4:2 r e5:4 r:2 d5 c5 b4', 'g4:2 r b4:4 r:2 c5 b4 g4', 'a4:2 r e5:4 r:2 f5 e5 d5', 'e5:2 d5 c5 b4 g#4:4 b4',
      'a4:2 r e5:4 r:2 g5 f#5 e5', 'f#5:2 d5 a4 d5 f#5 r a5 r', 'g#5:2 e5 b4 d5 g#4 b4 d5 e5', 'a4:4 r a4!:2 r:6',
    ] },
    { wave: 'triangle', gain: 0.4, pan: 0.3, gate: 0.8, notes: [
      'r:16', 'r:10 f#4:2 a4 d5', 'r:16', 'r:10 g#4:2 b4 d5', 'c4:4 e4 f#4 e4', 'd4:4 f#4 a4:8', 'f4:4 a4 c5:8', 'r:10 d5:2 c5 b4',
      'r:16', 'r:16', 'g4:8 c5:4 g4', 'b4:8 r:2 b4 d5 b4', 'r:16', 'r:16', 'f4:8 a4', 'e4:8 r:2 g#4 b4 d5',
      'c5:4 c5 r:2 b4 a4 g4', 'b3:4 d4 r:2 a4 g4 d4', 'f4:4 a4 r:2 a4 c5 a4', 'g#4:4 e4 e4:8',
      'c5:4 c5 r:2 e5 d5 c5', 'a4:4 f#4 d5:8', 'b4:4 g#4 e4:8', 'r:10 e5:2 c5 b4',
    ] },
    { wave: 'pluck', gain: 0.32, pan: -0.35, gate: 0.6, notes: [
      ...['a3+c4+e4', 'a3+d4+f#4', 'a3+c4+e4', 'g#3+b3+e4', 'a3+c4+e4', 'a3+d4+f#4', 'a3+c4+f4', 'g#3+b3+e4'].map(polka),
      'r:16', 'r:16', polka('g3+c4+e4'), polka('g3+b3+d4'), 'r:16', 'r:16', polka('a3+c4+f4'), polka('g#3+b3+e4'),
      ...['a3+c4+e4', 'g3+b3+d4', 'a3+c4+f4', 'g#3+b3+e4', 'a3+c4+e4', 'a3+d4+f#4', 'g#3+b3+e4'].map(polka), 'r:4 a3+c4+e4:2 r a3+c4+e4!:2 r:6',
    ] },
    { wave: 'triangle', gain: 0.6, gate: 0.7, notes: [
      hop('a2', 'e2'), hop('d3', 'a2'), hop('a2', 'e2'), hop('e2', 'b2'), hop('a2', 'e2'), hop('d3', 'a2'), hop('f2', 'c3'), 'e2:4 r e2 g#2',
      ...DRAGON, hop('c3', 'g2'), hop('g2', 'd3'), ...DRAGON, hop('f2', 'c3'), 'e2:4 r e2 g#2',
      hop('a2', 'e2'), hop('g2', 'd3'), hop('f2', 'c3'), hop('e2', 'b2'), hop('a2', 'e2'), hop('d3', 'a2'), hop('e2', 'b2'), 'a2:4 r a2:2 r e2:4',
    ] },
    { wave: 'drums', gain: 0.24, notes: [
      TIPTOE, TIPTOE, TIPTOE, TIPTOE_2, TIPTOE, TIPTOE, TIPTOE, TIPTOE_2,
      't:8 t:4 t', 't:8 t:4 c:2 c', TIPTOE, TIPTOE_2, 't:8 t:4 t', 't:8 t:4 c:2 c', TIPTOE, TIPTOE_2,
      TIPTOE, TIPTOE, TIPTOE, TIPTOE_2, TIPTOE, TIPTOE, TIPTOE_2, 'c:4 h c:2 r:6',
    ] },
  ],
};

// Fanfare: attaccano sul primo sedicesimo e finiscono ferme.

/** La maggiore: chiamata, re e mi di corsa, la. */
const vittoria: Track = {
  bpm: 150, bar: 16, once: true, echo: [3, 0.18],
  voices: [
    { wave: 'pulse25', gain: 0.4, pan: -0.1, vibrato: [0.25, 5.5, 0.25], notes: ['a4!:2 a4:1 a4 a4:2 c#5 e5:4 f#5:2 g#5', 'a5!:12 r:4'] },
    { wave: 'triangle', gain: 0.42, pan: 0.25, notes: ['e4:2 e4:1 e4 e4:2 a4 c#5:4 d5:2 e5', 'e5:2 c#5 e5:8 r:4'] },
    { wave: 'pulse12', gain: 0.18, arp: true, notes: ['a3+c#4+e4:8 a3+c#4+f#4:4 a3+d4+f#4:2 g#3+b3+e4', 'a3+c#4+e4:12 r:4'] },
    { wave: 'triangle', gain: 0.6, notes: ['a2:4 a2 f#2 d2:2 e2', 'a2:2 e2 a1+a2:8 r:4'] },
    { wave: 'drums', gain: 0.45, notes: ['k!:2 s:1 s k:2 s k:4 s:2 s', 'k!:2 s:1 s k!:2 o:10'] },
  ],
};

/** La minore, scende a semitoni; dopo la pausa, due note mogie che non se la prendono. */
const sconfitta: Track = {
  bpm: 108, bar: 16, once: true, echo: [4, 0.2],
  voices: [
    { wave: 'pulse25', gain: 0.38, vibrato: [0.35, 5, 0.2], notes: ['e5!:4 d5:2 c5 b4:4 bb4', 'a4:6 r:2 e4:2 r a3:4'] },
    { wave: 'triangle', gain: 0.4, pan: 0.25, notes: ['c5:4 b4:2 a4 g#4:4 g4', 'e4:6 r:2 c4:2 r c4:4'] },
    { wave: 'triangle', gain: 0.6, notes: ['a2:4 g2 f2 e2', 'a2:6 r:2 e2:2 r a1+a2:4'] },
    { wave: 'drums', gain: 0.35, notes: ['k:8 t:4 t', 'k:6 r:2 c:2 r k!:4'] },
  ],
};

/** Do, poi la maggiore: uno scalino più su di dove si credeva. */
const livello: Track = {
  bpm: 126, bar: 16, once: true, echo: [2, 0.2],
  voices: [
    { wave: 'pulse25', gain: 0.36, notes: ['c5!:1 e5 g5 e5 a4 c#5 e5 a5!:9'] },
    { wave: 'bell', gain: 0.36, pan: 0.3, notes: ['e4:4 c#5:3 e5:9'] },
    { wave: 'triangle', gain: 0.5, notes: ['c3:4 a2:3 a1+a2:9'] },
  ],
};

/** La minore, fa, sol, la maggiore: il corale si apre e i campanelli salgono. */
const sigillo: Track = {
  bpm: 104, bar: 16, once: true, echo: [4, 0.25],
  voices: [
    { wave: 'pulse50', gain: 0.32, vibrato: [0.2, 5, 0.3], notes: ['e5!:6 d5:2 c5:4 d5', 'e5!:16'] },
    { wave: 'saw', gain: 0.24, pan: -0.25, notes: ['a3+c4+e4:8 a3+c4+f4:4 b3+d4+g4', 'a3+c#4+e4:16'] },
    { wave: 'bell', gain: 0.4, pan: 0.3, notes: ['r:16', 'a4:2 c#5 e5 a5:10'] },
    { wave: 'triangle', gain: 0.6, notes: ['a2:8 f2:4 g2', 'a1+a2:16'] },
    { wave: 'drums', gain: 0.4, notes: ['t!:8 t:4 t:2 t', 'k!:4 r:12'] },
  ],
};

/** L'attacco del Cantastorie in maggiore; alla seconda nota entra un'altra voce, e restano insieme. */
const compagno: Track = {
  bpm: 124, bar: 12, once: true, echo: [4, 0.18],
  voices: [
    { wave: 'triangle', gain: 0.6, pan: -0.2, vibrato: [0.25, 5, 0.25], notes: ['a4:4 e5:6 d5:2', 'c#5:2 b4 a4:8'] },
    { wave: 'pulse25', gain: 0.27, pan: 0.25, notes: ['r:4 c#5:6 b4:2', 'a4:2 g#4 e4:8'] },
    { wave: 'pluck', gain: 0.4, notes: ['a3+c#4+e4:4 a3+c#4+e4 g#3+b3+e4', 'a3:2 e4 a3+c#4+e4:8'] },
    { wave: 'triangle', gain: 0.5, notes: ['a2:8 e2:4', 'f#2:2 e2 a1+a2:8'] },
    { wave: 'drums', gain: 0.3, notes: ['k:4 h s:2 s', 'k:2 s k:8'] },
  ],
};

/** Re e poi la: una cadenza di casa, sui campanelli. */
const ritrovato: Track = {
  bpm: 156, bar: 16, once: true, echo: [3, 0.25],
  voices: [
    { wave: 'bell', gain: 0.5, notes: ['e4:2 a4 b4 e5 f#5:4 d5', 'e5:2 a5:14'] },
    { wave: 'pluck', gain: 0.4, pan: -0.25, notes: ['a3+c#4+e4:8 a3+d4+f#4', 'a3:2 c#4 e4 a4:10'] },
    { wave: 'triangle', gain: 0.5, notes: ['a2:8 d3', 'a2:16'] },
  ],
};

/** Ninna nanna del falò: la, mi settima, la. */
const riposo: Track = {
  bpm: 80, bar: 12, once: true, echo: [4, 0.25], gain: 0.8,
  voices: [
    { wave: 'triangle', gain: 0.5, attack: 0.02, vibrato: [0.2, 4.5, 0.3], notes: ['e5:4 c#5 d5:2 b4', 'a4:12'] },
    { wave: 'sine', gain: 0.28, pan: 0.25, attack: 0.03, notes: ['c#5:4 a4 g#4', 'e4:12'] },
    { wave: 'pluck', gain: 0.45, pan: -0.25, notes: ['a3:2 e4 c#4 e4 g#3 e4', 'a3:2 c#4 e4 a4:6'] },
    { wave: 'triangle', gain: 0.45, notes: ['a2:8 e2:4', 'a2:12'] },
  ],
};

export const ENDINGS: Partial<Record<TrackId, Track>> = {
  'finale-combattere': combattere, 'finale-trattare': trattare, 'finale-ingannare': ingannare,
  vittoria, sconfitta, livello, sigillo, compagno, ritrovato, riposo,
};
