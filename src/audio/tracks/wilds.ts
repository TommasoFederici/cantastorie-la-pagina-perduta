import type { TrackId } from '../ids';
import { DRAGON, TELLER } from '../motifs';
import type { Track } from '../score';

/** La stessa battuta per `n` volte. */
const times = (n: number, bar: string): string[] => Array.from({ length: n }, () => bar);

/**
 * Campo della Congrega. La minore, 4/4, tre sezioni da otto.
 * A in punta di piedi: Am Am Dm E, Am F Bb-E Am.
 * B l'inno del culto, solenne e un po' stonato, col liuto che ridacchia: F C G Am, F C Bb E.
 * C il basso scende a semitoni da la a mi, poi Bb ed E che riporta all'inizio.
 */
const tiptoe = (low: string, high: string): string => `${low}:2 r ${high} r ${low} r ${high} r`;
/** Accordi in levare. */
const stab = (chord: string): string => `r:4 ${chord}:2 r:6 ${chord}:2 r:2`;
const campo: Track = {
  bpm: 104, bar: 16, echo: [3, 0.16],
  voices: [
    { wave: 'pluck', gain: 0.6, pan: 0.15, decay: 0.3, notes: [
      'a4:2 r c5 r b4:1 c5 b4:2 a4 r', 'e4:2 r a4 r e4 d#4 e4 r', 'f4:2 r a4 r d5 c5 a4 r', 'g#4:2 r b4 r e4:4 r',
      'a4:2 r c5 r b4:1 c5 d5:2 e5 r', 'f5:2 e5:1 d5 c5:2 r a4 r c5 r', 'bb4:2 r d5 r b4 g#4 e4 r', 'a4:2 e4 a4 r r:8',
      'r:8 c5:1 a4 c5 a4 f4:2 r', 'r:8 e5:1 c5 e5 c5 g4:2 r', 'b4:2 r d5 r g5 r d5 r', 'r:4 e5:1 d5 c5 b4 a4:2 r e4 r',
      'r:8 c5:1 a4 c5 a4 f4:2 r', 'r:8 e5:1 c5 e5 c5 g4:2 r', 'bb4:2 r f4 r d5 r bb4 r', 'r:8 b4:2 d5 g#4 r',
      'a4:2 r e5 r c5 r a4 r', 'g#4:2 r e5 r c5 r g#4 r', 'g4:2 r e5 r c5 r g4 r', 'f#4:2 r d5 r a4 r f#4 r',
      'f4:2 a4 c5 f5 e5 d5 c5 a4', 'g4:2 c5 e5 g5 e5 r c5 r', 'd5:2 r bb4 r f5:4 d5:2 bb4', 'g#4:2 b4 d5 e5 r:8',
    ] },
    // Controcanto: risponde nei vuoti, poi canta l'inno.
    { wave: 'triangle', gain: 0.2, pan: -0.2, attack: 0.03, sustain: 0.75, release: 0.1, vibrato: [0.18, 5, 0.25], notes: [
      'r:16', 'r:8 c4:2 b3 a3 r', 'd4:8 f4', 'e4:6 d4:2 b3:4 g#3',
      'a3:8 c4', 'f4:4 e4:2 d4 c4:8', 'd4:8 e4:4 d4', 'c4:4 r:12',
      'a4:6 g4:2 f4:8', 'g4:6 f4:2 e4:8', 'd4:4 g4 b4 d5', 'c5:12 r:4',
      'c5:6 bb4:2 a4:8', 'g4:4 a4 g4:8', 'f4:4 d4 f4 bb4', 'b4:4 g#4 e4:8',
      'e4:16', 'e4:16', 'e4:8 d4:4 c4', 'd4:12 e4:4',
      'f4:8 a4', 'g4:8 e4', 'd4:8 f4', 'e4:4 r g#4:2 f4 e4 d4',
    ] },
    { wave: 'pluck', gain: 0.62, decay: 0.28, notes: [
      tiptoe('a2', 'e3'), tiptoe('a2', 'e2'), tiptoe('d3', 'a2'), tiptoe('e3', 'e2'),
      tiptoe('a2', 'e3'), tiptoe('f2', 'c3'), 'bb2:2 r f2 r e2 r g#2 r', 'a2:2 r e2 r a2 r:6',
      tiptoe('f2', 'c3'), tiptoe('c3', 'g2'), tiptoe('g2', 'd3'), tiptoe('a2', 'e3'),
      tiptoe('f2', 'c3'), tiptoe('c3', 'g2'), tiptoe('bb2', 'f2'), tiptoe('e2', 'b2'),
      tiptoe('a2', 'e3'), tiptoe('g#2', 'e3'), tiptoe('g2', 'e3'), tiptoe('f#2', 'd3'),
      tiptoe('f2', 'c3'), tiptoe('e2', 'c3'), tiptoe('bb2', 'f2'), 'e2:2 r e3 r e2 r:6',
    ] },
    { wave: 'pulse25', gain: 0.26, pan: 0.4, arp: true, notes: [
      ...times(8, 'r:16'),
      stab('a3+c4'), stab('g3+c4'), stab('g3+b3'), stab('a3+c4'), stab('a3+c4'), stab('g3+c4'), stab('bb3+d4'), stab('g#3+b3'),
      stab('a3+c4'), stab('g#3+c4'), stab('g3+c4'), stab('a3+d4'), stab('a3+c4'), stab('g3+c4'), stab('bb3+d4'), 'r:4 g#3+b3:2 r:10',
    ] },
    { wave: 'drums', gain: 0.4, notes: [
      ...times(3, 't,:8 r:4 c,:2 c,'), 't,:8 r:8', ...times(3, 't,:8 r:4 c,:2 c,'), 't,:4 t,:4 r:8',
      ...times(7, 't:4 h, t, h,'), 't:4 h, t,:2 t, t r',
      ...times(4, 't,:6 c,:2 r:4 c,'), ...times(3, 't,:4 h, t, h,'), 't:4 c,:2 c, r:8',
    ] },
  ],
};

/**
 * Mulino a Secco. Re minore, marcia in 7/8: al soldato manca mezzo passo.
 * A il sergente ordina e la truppa risponde: Dm Dm Gm A, Dm Bb Eb A-Dm.
 * B i tempi gloriosi in fa: F C Dm Bb, Gm Eb A, poi il sergente si inceppa con l'ingranaggio.
 * C la ruota è ferma: Dm Eb Dm Eb, Gm Dm Bb A. Quattro battute di A riportano al via.
 */
const limp = (low: string, high: string): string => `${low}:4 ${high} ${low} ${high}:2`;
/** Tre denti contro un passo zoppo: non tornano mai pari. */
const gear = (a: string, b: string, c: string): string => `${a}:2 ${b} ${c} ${a} ${b} ${c} r`;
const jam = (a: string, b: string): string => `${a}:2 ${b} r ${b}:1 ${b} ${b} ${b}:3 r:2`;
const GEAR = { dm: gear('a3', 'd4', 'f4'), gm: gear('g3', 'bb3', 'd4'), a: gear('g3', 'a3', 'c#4'), bb: gear('f3', 'bb3', 'd4'), eb: gear('g3', 'bb3', 'eb4'), f: gear('a3', 'c4', 'f4'), c: gear('g3', 'c4', 'e4') };
const mulino: Track = {
  bpm: 96, bar: 14,
  voices: [
    { wave: 'pulse25', gain: 0.36, pan: 0.1, gate: 0.8, sustain: 0.6, vibrato: [0.15, 5.5, 0.3], notes: [
      'd4:4 d4:2 f4 a4:4 r:2', 'a4:2 g4 f4 e4 d4:4 r:2', 'g4:4 g4:2 bb4 d5:4 r:2', 'c#5:2 d5 c#5 a4 e4:4 r:2',
      'd4:4 d4:2 f4 a4:4 d5:2', 'f5:4 e5:2 d5 bb4:4 r:2', 'eb5:4 d5:2 bb4 g4:4 f4:2', 'e4:4 c#4 d4:6',
      'c5:4 a4:2 c5 f5:6', 'e5:4 c5:2 d5 e5:4 g4:2', 'f5:4 e5:2 d5 a4:6', 'bb4:4 c5:2 d5 f4:6',
      'bb4:4 a4:2 g4 d5:6', 'eb5:4 d5:2 c5 bb4:6', 'a4:4 c#5 e5:6', 'a4!:2 a4 r a4:1 a4 a4 a4:3 r:2',
      'r:14', 'r:8 bb4,:4 a4,:2', 'f4,:8 r:6', 'r:8 g4,:4 bb4,:2', 'd5:8 bb4:4 g4:2', 'a4:8 f4:6', 'd4:4 f4 bb4:6', 'a4:4 g4:2 e4 c#4:6',
      'd4:4 d4:2 f4 a4:4 r:2', 'a4:2 g4 f4 e4 d4:4 r:2', 'g4:4 g4:2 bb4 d5:4 e5:2', 'c#5:2 e5 c#5 a4 e4:4 r:2',
    ] },
    // La truppa dei morti: trascina i piedi e la voce.
    { wave: 'saw', gain: 0.19, pan: -0.35, attack: 0.09, sustain: 0.8, release: 0.12, vibrato: [0.3, 4, 0.2], notes: [
      'r:14', 'f3:8 a3:6', 'bb3:14', 'a3:8 g3:6', 'f3:14', 'f3:8 bb3:6', 'bb3:14', 'g3:8 f3:6',
      'a3:8 c4:6', 'g3:8 c4:6', 'a3:8 f3:6', 'f3:8 bb3:6', 'g3:8 bb3:6', 'g3:14', 'e3:8 g3:6', 'a3:2 a3 r:10',
      'a3:14', 'g3:14', 'd3:8 f3:6', 'eb3:14', 'g3:8 bb3:6', 'a3:14', 'bb3:14', 'a3:8 g3:6',
      'f3:14', 'f3:8 a3:6', 'bb3:14', 'a3:8 g3:6',
    ] },
    { wave: 'pluck', gain: 0.4, pan: 0.4, decay: 0.22, notes: [
      GEAR.dm, GEAR.dm, GEAR.gm, GEAR.a, GEAR.dm, GEAR.bb, GEAR.eb, 'a3:2 c#4 r c#4:1 c#4 d4 d4:3 r:2',
      GEAR.f, GEAR.c, GEAR.dm, GEAR.bb, GEAR.gm, GEAR.eb, GEAR.a, jam('a3', 'c#4'),
      jam('a3', 'd4'), jam('bb3', 'eb4'), jam('a3', 'd4'), jam('bb3', 'eb4'), GEAR.gm, GEAR.dm, GEAR.bb, GEAR.a,
      GEAR.dm, GEAR.dm, GEAR.gm, GEAR.a,
    ] },
    { wave: 'triangle', gain: 0.42, gate: 0.6, notes: [
      limp('d2', 'a2'), limp('d2', 'a2'), limp('g2', 'd2'), limp('a2', 'e2'), limp('d2', 'a2'), limp('bb2', 'f2'), limp('eb2', 'bb2'), 'a2:4 a2 d2:4 r:2',
      limp('f2', 'c3'), limp('c3', 'g2'), limp('d3', 'a2'), limp('bb2', 'f2'), limp('g2', 'd2'), limp('eb2', 'bb2'), limp('a2', 'e2'), 'a2!:4 r:10',
      'd2:6 r:8', 'eb2:6 r:8', 'd2:6 r:8', 'eb2:6 r:8', 'g2:4 r d2 r:2', 'd2:4 r a2 r:2', 'bb2:4 r f2 r:2', limp('a2', 'e2'),
      limp('d2', 'a2'), limp('d2', 'a2'), limp('g2', 'd2'), limp('a2', 'e2'),
    ] },
    { wave: 'drums', gain: 0.32, notes: [
      ...times(7, 't:4 s, t c:2'), 't:4 s, t r:2',
      ...times(7, 't:4 s,:2 s, t:4 s,:2'), 't!:2 c r c:1 c c c:3 r:2',
      ...times(4, 't,:2 c, r c,:1 c, c, c,:3 r:2'), ...times(3, 't,:8 c,:2 c, r'), 't:4 s, t s,:2',
      ...times(3, 't:4 s, t c:2'), 't:4 s, s,:2 s, s,',
    ] },
  ],
};

/**
 * Cimitero Sveglio. Mi frigio, 4/4 lentissimo.
 * A il lamento: Em F G F, Em Am Dm E vuoto. B i morti si muovono: Am G F E, Am Dm F E.
 * Coda di quattro, quasi sola campana: Em F Em Dm, che ricade sul mi.
 */
const cimitero: Track = {
  bpm: 66, bar: 16, echo: [6, 0.3],
  voices: [
    { wave: 'triangle', gain: 0.4, pan: 0.1, attack: 0.08, sustain: 0.8, release: 0.25, vibrato: [0.25, 4.5, 0.4], notes: [
      'b4:8 a4:4 g4', 'a4:12 r:4', 'b4:6 a4:2 d5:8', 'c5:12 r:4', 'e5:8 d5:4 b4', 'c5:8 a4', 'f4:6 g4:2 a4:4 f4', 'e4:12 r:4',
      'a4:4 c5 e5:8', 'd5:6 e5:2 b4:8', 'c5:6 d5:2 a4:8', 'g#4:8 b4', 'c5:4 b4:2 a4 e5:8', 'f5:8 d5:4 a4', 'c5:6 a4:2 f4:8', 'e4:8 r',
      'r:16', 'r:8 a4,:4 c5,', 'b4,:12 r:4', 'a4:6 g4:2 f4:8',
    ] },
    { wave: 'sine', gain: 0.18, pan: -0.3, attack: 0.12, sustain: 0.85, release: 0.3, vibrato: [0.2, 4, 0.5], notes: [
      'r:16', 'r:8 f4:4 c4', 'r:8 g4', 'f4:8 g4:4 a4', 'g4:16', 'e4:16', 'd4:16', 'b3:8 r',
      'e4:16', 'g4:16', 'f4:8 c4', 'b3:8 e4', 'e4:8 a4:4 g4', 'a4:8 f4', 'c4:16', 'g#3:8 b3',
      'r:16', 'f4:8 r', 'g4:16', 'd4:16',
    ] },
    // Organo.
    { wave: 'pulse25', gain: 0.15, attack: 0.3, sustain: 0.85, release: 0.5, gate: 0.95, notes: [
      'e3+g3+b3:16', 'f3+a3+c4:16', 'g3+b3+d4:16', 'f3+a3+c4:16', 'e3+g3+b3:16', 'e3+a3+c4:16', 'd3+f3+a3:16', 'e3+b3:16',
      'e3+a3+c4:16', 'd3+g3+b3:16', 'f3+a3+c4:16', 'e3+g#3+b3:16', 'e3+a3+c4:16', 'd3+f3+a3:16', 'f3+a3+c4:16', 'e3+g#3+b3:16',
      'e3+b3:16', 'f3+c4:16', 'e3+g3+b3:16', 'd3+f3+a3:16',
    ] },
    { wave: 'triangle', gain: 0.36, attack: 0.03, sustain: 0.6, release: 0.3, notes: [
      ...['e2', 'f2', 'g2', 'f2', 'e2', 'a2', 'd2', 'e2'].map((n) => `${n}:12 r:4`),
      'a2:8 e2', 'g2:8 d2', 'f2:8 c3', 'e2:12 r:4', 'a2:8 c3', 'd3:8 d2', 'f2:12 r:4', 'e2:12 r:4',
      'e2:12 r:4', 'f2:12 r:4', 'e2:12 r:4', 'd2:12 r:4',
    ] },
    // Campana lontana.
    { wave: 'bell', gain: 0.5, pan: 0.55, decay: 2.2, notes: [
      'e5:16', 'r:16', 'g5:16', 'r:16', 'b5:16', 'r:16', 'a5:16', 'e5:8 b5',
      'r:16', 'r:16', 'f5:16', 'r:16', 'r:16', 'a5:16', 'r:16', 'e5:4 b5 e5:8',
      'e5:8 b5', 'f5:8 r', 'e5:8 g5', 'r:16',
    ] },
    { wave: 'drums', gain: 0.6, notes: [...times(8, 'r:16'), ...times(7, 't,:3 t,:13'), 'r:16', 't,:16', ...times(3, 'r:16')] },
  ],
};

/**
 * Tana dei Goblin. La minore col si bemolle, 4/4, quasi tutto eco.
 * A gocce sul buio: Am Am Bb Am, Dm Am Bb E. B qualcuno fischietta: Am Dm E Am, Dm Bb E Am.
 * C le gocce si mettono in fila: Am Bb Gm E, e l'ultimo fischio riapre il giro.
 */
const caverna: Track = {
  bpm: 80, bar: 16, echo: [3, 0.48],
  voices: [
    { wave: 'bell', gain: 0.42, pan: 0.45, decay: 0.7, notes: [
      'a5:6 r:4 e5:6', 'r:6 c5:4 r:6', 'r:2 f5:6 d5:8', 'r:10 e5:6', 'a5:4 r f5:2 d5:6', 'r:8 c5:3 e5:5', 'bb5:6 r:4 f5:6', 'r:4 g#5 e5:8',
      'r:12 a5:4', 'r:16', 'r:12 b4:4', 'r:16', 'r:14 a5:2', 'f5:2 r:14', 'r:12 g#5:4', 'r:6 e5:3 c5 a4:4',
      'a4:3 c5 e5 a5 e5:4', 'bb4:3 d5 f5 bb5 f5:4', 'g4:3 bb4 d5 g5 d5:4', 'e5:3 b4 g#4 r:7',
    ] },
    // Il fischiettio.
    { wave: 'sine', gain: 0.25, pan: -0.45, attack: 0.03, sustain: 0.85, gate: 0.8, vibrato: [0.35, 6.5, 0.12], notes: [
      ...times(3, 'r:16'), 'r:2 e5, a5,:1 g#5, a5,:2 r:8', ...times(4, 'r:16'),
      'e5:2 a5:1 g#5 a5:2 e5 c5:3 d5:1 e5:4', 'f5:2 e5:1 d5 a4:4 r:8', 'd5:2 e5:1 d5 b4:2 g#4 b4:3 c5:1 b4:4', 'a4:4 r:12',
      'a5:2 f5:1 e5 d5:2 f5 a5:3 g5:1 f5:4', 'd5:3 f5:1 bb4:4 r:8', 'e5:2 g#4 b4 d5 c5:3 b4:1 g#4:4', 'a4:2 r a4 r:10',
      ...times(3, 'r:16'), 'r:12 b4,:2 d5,',
    ] },
    { wave: 'triangle', gain: 0.2, pan: -0.1, attack: 0.15, sustain: 0.8, release: 0.3, vibrato: [0.2, 3.5, 0.5], notes: [
      'r:16', 'e3:8 f3:4 e3', 'd3:12 f3:4', 'e3:16', 'a3:8 f3', 'e3:12 c3:4', 'd3:8 f3', 'g#3:8 b3',
      'c4:8 a3', 'a3:8 f3', 'g#3:8 e3', 'c4:4 b3 a3:8', 'f3:8 a3', 'bb3:8 f3', 'e3:8 g#3', 'a3:16',
      'c4:8 a3', 'bb3:8 d4', 'd4:8 bb3', 'b3:8 g#3',
    ] },
    // Basso raro, in ottave perché si senta anche sul telefono.
    { wave: 'pluck', gain: 0.62, decay: 1.1, notes: [
      'a1+a2:12 r:4', 'r:16', 'bb1+bb2:12 r:4', 'a1+a2:12 r:4', 'd2+d3:12 r:4', 'r:16', 'bb1+bb2:12 r:4', 'e2+e3:12 r:4',
      'a1+a2:6 e2:10', 'd2+d3:16', 'e2+e3:16', 'a1+a2:6 e2:10', 'd2+d3:16', 'bb1+bb2:16', 'e2+e3:16', 'a1+a2:16',
      'a1+a2:16', 'bb1+bb2:16', 'g2:16', 'e2+e3:12 r:4',
    ] },
    // Aria che si muove da qualche parte.
    { wave: 'noise', gain: 0.4, pan: 0.2, attack: 1.2, decay: 1, sustain: 0.8, release: 1.2, notes: Array.from({ length: 20 }, (_, i) => (i % 4 === 1 ? 'a5:12 r:4' : i % 4 === 2 ? 'r:8 e5' : 'r:16')) },
    { wave: 'drums', gain: 0.4, notes: [
      ...times(2, 'r:16'), 'r:10 c,:1 c,:5', ...times(3, 'r:16'), 'r:6 c,:2 c,:8', 'r:16',
      ...times(3, 't,:6 c,:6 c,:4'), 't,:16', ...times(3, 't,:6 c,:6 c,:4'), 't,:4 c, r:8',
      ...times(3, 't,:6 t,:10'), 'r:16',
    ] },
  ],
};

/**
 * Sentiero della Torre. La minore, 3/4 lento: il tema del Cantastorie salendo.
 * A tema e liuto soli. A' entra il controcanto e, sotto la chiusa, per la prima volta il drago.
 * B lo sguardo si alza: F G C Am, Dm F E E. A'' il drago chiude tutte e due le frasi.
 * Coda: il drago resta padrone e il canto scende con lui, fino all'E che ricomincia.
 */
const lute = (a: string, b: string, c: string): string => `${a}:2 ${b} ${c} ${b} ${c} ${b}`;
const LUTE = { am: lute('a3', 'c4', 'e4'), g: lute('g3', 'd4', 'g4'), f: lute('a3', 'c4', 'f4'), c: lute('g3', 'c4', 'g4'), e: lute('g#3', 'b3', 'e4'), dm: lute('a3', 'd4', 'f4') };
const THEME_LUTE = [LUTE.am, LUTE.am, LUTE.g, LUTE.am, LUTE.f, LUTE.c, LUTE.e, LUTE.am];
/** Il liuto quando sotto passa il drago: prima la testa del motivo, poi Dm Bb Am. */
const OVER_HEAD = 'g3:2 b3 g4 b3 g4 g3'; const OVER_TAIL = 'a3:2 d4 f4 bb3 a3 c4';
/** Il motivo di Bandecus stretto in 3/4. */
const DRAGON_3 = ['e2:6 f2:2 e2 eb2', 'd2:6 bb2:2 a2:4'];
const DRAGON_PATH = [
  ...times(14, 'r:12'), ...DRAGON_3, ...times(8, 'r:12'),
  ...times(2, 'r:12'), ...DRAGON_3, ...times(2, 'r:12'), ...DRAGON_3,
  ...DRAGON_3, 'e2:6 f2:2 e2:4', 'e2:12',
];
const THEME_BASS = ['a2:8 e2:4', 'a2:8 c3:4', 'g2:8 d2:4', 'a2:12', 'f2:8 c3:4', 'c3:8 g2:4', 'e2:8 e3:4', 'a2:12'];
const sentiero: Track = {
  bpm: 84, bar: 12, echo: [4, 0.2],
  voices: [
    { wave: 'triangle', gain: 0.44, pan: 0.1, attack: 0.04, sustain: 0.8, release: 0.15, vibrato: [0.22, 5, 0.3], notes: [
      ...TELLER, ...TELLER,
      'c5:4 a5:6 g5:2', 'g5:4 d5:6 b4:2', 'e5:4 g5:6 f5:2', 'e5:12', 'd5:4 f5:6 e5:2', 'c5:4 a4 c5', 'b4:6 d5:2 b4:4', 'g#4:8 r:4',
      ...TELLER,
      'e5:10 eb5:2', 'd5:6 f5:2 e5:4', 'b4:12', 'g#4:6 b4:2 r:4',
    ] },
    // Controcanto: la ghironda dei compagni.
    { wave: 'pulse25', gain: 0.2, pan: -0.3, attack: 0.05, sustain: 0.8, release: 0.12, vibrato: [0.12, 5, 0.3], notes: [
      ...times(3, 'r:12'), 'r:4 c4 e4', 'f4:12', 'g4:8 e4:4', 'e4:12', 'c4:8 r:4',
      'e4:12', 'e4:4 d4 c4', 'd4:8 e4:4', 'c4:8 e4:4', 'f4:8 a4:4', 'g4:4 f4 e4', 'e4:4 d4 b3', 'f4:6 d4:2 c4:4',
      'f4:8 a4:4', 'g4:8 d4:4', 'g4:12', 'a4:4 g4 e4', 'f4:8 a4:4', 'a4:4 f4:8', 'e4:12', 'd4:8 r:4',
      'e4:4 a4:6 g4:2', 'e4:4 d4 c4', 'd4:8 c4:4', 'f4:6 d4:2 c4:4', 'f4:4 a4:8', 'g4:4 f4 e4', 'e4:4 d4 b3', 'f4:6 d4:2 c4:4',
      'a4:12', 'f4:6 d4:2 c4:4', 'e4:12', 'd4:6 r:6',
    ] },
    { wave: 'pluck', gain: 0.45, pan: 0.35, notes: [
      ...THEME_LUTE, ...THEME_LUTE.slice(0, 7), OVER_TAIL,
      LUTE.f, LUTE.g, LUTE.c, LUTE.am, LUTE.dm, LUTE.f, LUTE.e, 'g#3:2 b3 e4 b3 g#3 r',
      LUTE.am, LUTE.am, OVER_HEAD, OVER_TAIL, LUTE.f, LUTE.c, LUTE.e, OVER_TAIL,
      'a3:2 c4 e4 c4 a3 c4', OVER_TAIL, LUTE.e, 'g#3:2 b3 e4 b3 r:4',
    ] },
    // Il basso tace dove parla il drago.
    { wave: 'triangle', gain: 0.42, sustain: 0.6, release: 0.12, notes: [
      ...times(4, 'r:12'), ...THEME_BASS.slice(4), ...THEME_BASS.slice(0, 6), 'r:12', 'r:12',
      'f2:8 c3:4', 'g2:8 b2:4', 'c3:8 g2:4', 'a2:8 e2:4', 'd3:8 a2:4', 'f2:8 a2:4', 'e2:8 b2:4', 'e2:12',
      ...THEME_BASS.slice(0, 2), 'r:12', 'r:12', ...THEME_BASS.slice(4, 6), ...times(6, 'r:12'),
    ] },
    { wave: 'saw', gain: 0.34, attack: 0.04, sustain: 0.8, release: 0.15, notes: DRAGON_PATH },
    { wave: 'triangle', gain: 0.22, attack: 0.04, sustain: 0.8, release: 0.15, transpose: 12, notes: DRAGON_PATH },
    { wave: 'drums', gain: 0.4, notes: [
      ...times(8, 'r:12'), ...times(7, 't,:8 r:4'), 't,:8 t,:2 t,',
      ...times(7, 't:4 r t,:2 t,'), 't:4 t, t,', ...times(7, 't:4 t,:2 t, t,:4'), 't:4 r:8',
      't:12', 't,:12', 't,:12', 'r:12',
    ] },
  ],
};

/**
 * Torre di Bandecus. Mi frigio e la minore, 4/4.
 * A il motivo del drago, ripreso una quarta sopra; il clavicembalo annota e poi lo ricopia in bella.
 * B la lezione: giro di quinte impeccabile Dm G C F, Bb Bdim E, e la cadenza finisce male, su F.
 * C il drago torna in grande, poi Dm ed E: a metà capitolo, come sempre.
 */
/** Il motivo una quarta sopra. */
const DRAGON_UP = ['a2:6 bb2:2 a2:4 ab2', 'g2:6 eb3:2 d3:8'];
const DRAGON_TOWER = [
  ...DRAGON, ...DRAGON, ...DRAGON_UP, 'e2:16', 'd2:6 g2:2 a2:8',
  ...times(7, 'r:16'), 'f2:8 e2:4 eb2',
  ...DRAGON, ...DRAGON_UP, 'f2:8 d2', 'e2:12 r:4',
];
const MINOR_HEAD = 'g3+b3:6 a3+c4:2 g3+b3:4 f#3+b3'; const MAJOR_HEAD = 'g#3+b3:6 a3+c4:2 g#3+b3:4 f#3+b3';
const TAIL = 'f3+a3:6 f3+bb3:2 e3+a3:8'; const UP = ['c4+e4:6 d4+f4:2 c4+e4:4 b3+d4', 'bb3+d4:6 g3+bb3:2 a3+d4:8'];
const torre: Track = {
  bpm: 72, bar: 16, echo: [6, 0.32],
  voices: [
    { wave: 'saw', gain: 0.4, attack: 0.05, sustain: 0.85, release: 0.3, notes: DRAGON_TOWER },
    { wave: 'triangle', gain: 0.22, attack: 0.05, sustain: 0.85, release: 0.3, transpose: 12, notes: DRAGON_TOWER },
    // Clavicembalo.
    { wave: 'pulse12', gain: 0.55, pan: 0.3, attack: 0.002, decay: 0.55, sustain: 0.08, release: 0.1, notes: [
      'r:16', 'r:8 a4:1 b4 c5 d5 e5:2 r', 'b4:2 g#4 e4 f4 g#4 b4 a4 f#4', 'f4:2 a4 d5 bb4 a4 c5 e5 a4',
      'c5:2 a4 e4 bb4 a4 c5 d5 b4', 'bb4:2 d5 g5 eb5 d5 a4 f#4 r', 'e5:6 f5:2 e5:4 d#5', 'd5:6 bb4:2 a4:8',
      'a4:1 g4 f4 g4 a4:2 d5 f5 e5 d5 r', 'b4:1 a4 g4 a4 b4:2 d5 g5 f5 d5 r', 'g4:1 f4 e4 f4 g4:2 c5 e5 d5 c5 r', 'a4:1 g4 f4 g4 a4:2 c5 f5 e5 c5 r',
      'd5:1 c5 bb4 c5 d5:2 f5 bb4 a4 f4 r', 'f5:2 d5 b4 d5 f4 a4 b4 d5', 'b4:1 c5 b4 c5 b4 a4 g#4 a4 b4:4 g#4', 'a4!:4 r:12',
      'g4:2 b4 e5 c5 b4 g4 f#4 d#5', 'd5:2 a4 f4 bb4 a4 e4 c5 r', 'e5:2 c5 a4 d5 c5 a4 b4 d5', 'g5:2 d5 bb4 g4 f#4 a4 d5 r',
      'a4:2 d5 f5 a5 f5 d5 a4 f4', 'g#4:4 b4 e5:2 r:6',
    ] },
    // Coro: accordi attorno al drago, una voce sola durante la lezione.
    { wave: 'pulse50', gain: 0.15, pan: -0.25, attack: 0.18, sustain: 0.85, release: 0.35, vibrato: [0.1, 4, 0.5], notes: [
      MINOR_HEAD, TAIL, MAJOR_HEAD, TAIL, ...UP, MAJOR_HEAD, 'f3+a3:6 g3+bb3:2 e3+a3:8',
      'f4:8 d4', 'd4:8 f4', 'e4:8 g4', 'c4:8 a3', 'd4:8 f4', 'f4:8 d4', 'e4:8 d4', 'c4:8 r',
      MINOR_HEAD, TAIL, ...UP, 'f3+a3:8 a3+d4', 'g#3+b3:12 r:4',
    ] },
    // La mano sinistra della lezione.
    { wave: 'pluck', gain: 0.7, pan: 0.1, notes: [
      ...times(8, 'r:16'),
      'd2:4 f2 a2 d3', 'g2:4 b2 d3 g2', 'c3:4 e3 g2 c3', 'f2:4 a2 c3 f2', 'bb2:4 d3 f3 bb2', 'd3:4 b2 f2 d2', 'e2:8 e3:4 e2', 'r:16',
      ...times(6, 'r:16'),
    ] },
    { wave: 'bell', gain: 0.4, pan: -0.5, decay: 2, notes: ['e5:12 r:4', 'r:16', 'b4:16', ...times(5, 'r:16'), ...times(7, 'r:16'), 'r:8 a4', 'e5:12 r:4', 'r:16', 'a4:12 r:4', 'r:16', 'd5:16', 'r:8 e5'] },
    { wave: 'drums', gain: 0.45, notes: [
      ...times(3, 't,:16'), 't,:8 t,', ...times(4, 't,:16'),
      ...times(7, 'r:16'), 't:8 t,',
      ...times(4, 't:6 t,:2 t,:8'), 't,:16', 't,:16',
    ] },
  ],
};

export const WILDS: Partial<Record<TrackId, Track>> = { campo, mulino, cimitero, caverna, sentiero, torre };
