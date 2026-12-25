import type { EndingId } from '../data/finale';
import { DRAWN_BOSSES } from './bossArt';
import { INK, noise, Pix, type Point, type Ramp } from './pixels';
import { blotch, mix, stones, tint } from './terrain';

// Le tre immagini dei finali, 240x160. La parte bassa sta sotto il riquadro di testo, il titolo copre la cima.

const W = 240; const H = 160;
const CANDLE = '#f2a541';
const PAPER = '#f1e8d6';
const GOLD: Ramp = ['#8a5a2c', '#d0923a', '#fbe08a'];
const WOOD: Ramp = ['#4b3340', '#80594a', '#a87c5e'];
const STONE: Ramp = ['#4f495f', '#7d778f', '#a8a2ba'];
const STEEL: Ramp = ['#5b6478', '#98a3b8', '#e2e8f2'];

/** Fasce di colore con passaggio a retino. */
export function bands(p: Pix, colors: readonly string[], from: number, to: number): void {
  const order = [0, 2, 3, 1];
  for (let y = from; y < to; y += 1) for (let x = 0; x < W; x += 1) {
    const level = ((y - from) / (to - from)) * (colors.length - 1); const base = Math.floor(level);
    p.dot(colors[Math.min(colors.length - 1, base + ((level - base) * 4 > order[(x % 2) + (y % 2) * 2]! + 0.5 ? 1 : 0))]!, x, y);
  }
}
export function mist(p: Pix, c: string, from: number, to: number, salt: number, t = 0.4, floor = 0.5): void {
  for (let y = from; y < to; y += 1) for (let x = 0; x < W; x += 1) {
    const fade = Math.min(1, (y - from) / 6, (to - y) / 6);
    const m = blotch(x, y * 3, 36, salt) * fade;
    if (m > floor + 0.12 || (m > floor && (x + y) % 2 === 0)) p.dot(mix(p.get(x, y)!, c, t), x, y);
  }
}

/** Una parte su una tela a sé, contornata e posata: le parti sovrapposte restano staccate. */
function part(p: Pix, draw: (q: Pix) => void, ink = INK): void {
  const q = new Pix(p.w, p.h);
  draw(q);
  q.outline(ink).each((c, x, y) => p.dot(c, x, y));
}
function stamp(p: Pix, art: Pix, x: number, y: number): void { art.each((c, i, j) => p.dot(c, x + i, y + j)); }
function sketch(p: Pix, x: number, y: number, key: Readonly<Record<string, string>>, rows: readonly string[]): void {
  rows.forEach((row, j) => [...row].forEach((ch, i) => { const c = key[ch]; if (c) p.dot(c, x + i, y + j); }));
}
/** Cresta di colli, con il filo di luce sul profilo. */
function ridge(p: Pix, c: string, base: number, tall: number, size: number, salt: number, edge?: string): void {
  for (let x = 0; x < W; x += 1) {
    const y = Math.round(base - blotch(x, 0.5, size, salt) * tall - blotch(x, 0.5, 9, salt + 1) * tall * 0.2);
    p.rect(c, x, y, 1, H - y);
    if (edge) p.dot(edge, x, y);
  }
}
/** Alone piatto a cerchi: tre gradini, il più largo a retino. */
function glow(p: Pix, c: string, cx: number, cy: number, rx: number, ry: number, t = 0.16): void {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y += 1) for (let x = Math.floor(cx - rx); x <= cx + rx; x += 1) {
    const d = Math.hypot((x - cx) / rx, (y - cy) / ry); const under = p.get(x, y);
    if (!under || d >= 1) continue;
    const steps = d < 0.4 ? 3 : d < 0.7 ? 2 : (x + y) % 2 ? 1 : 0;
    if (steps) p.dot(mix(under, c, t * steps), x, y);
  }
}
/** Luce di taglio: schiarisce il bordo della figura dal lato della sorgente. */
function rim(p: Pix, dir: 1 | -1, c: string, t: number): Pix {
  const lit: [string, number, number][] = [];
  p.each((v, x, y) => { if (v !== INK && p.get(x + dir, y) === INK && !p.get(x + dir * 2, y)) lit.push([mix(v, c, t), x, y]); });
  for (const [v, x, y] of lit) p.dot(v, x, y);
  return p;
}

// ---------------------------------------------------------------- Gli eroi di tre quarti, di spalle, voltati a destra

type Face = Readonly<Record<string, string>>;

function esau(): Pix {
  const p = new Pix(38, 54);
  const coat: Ramp = ['#2b1f2b', '#46333f', '#6d5260']; const skin: Ramp = ['#43368f', '#6a5acd', '#9a8cf2']; const hair: Ramp = ['#1f1b38', '#332d58', '#544a86'];
  const horn: Ramp = ['#2a2440', '#5b5078', '#9285b2']; const wool: Ramp = ['#a89680', '#d4c6ac', '#ece2d0'];
  // coda da tiefling
  part(p, (q) => q.line(skin[1], [[12, 41], [6, 44], [3, 41], [3, 36]], 2).line(skin[2], [[6, 43], [4, 41]]).poly(skin[1], [[3, 31], [6, 36], [1, 36]]));
  part(p, (q) => q.rect(coat[0], 14, 46, 5, 7).rect(coat[0], 22, 46, 5, 7).rect(coat[1], 14, 51, 6, 2).rect(coat[1], 22, 51, 6, 2));
  // cappotto lungo
  part(p, (q) => {
    q.poly(coat[1], [[13, 21], [27, 21], [30, 27], [29, 36], [33, 49], [26, 47], [21, 50], [16, 47], [8, 49], [12, 36], [11, 27]]);
    q.poly(coat[0], [[13, 22], [16, 24], [14, 36], [12, 47], [8, 49], [12, 36], [11, 27]]).poly(coat[0], [[21, 33], [23, 49], [21, 50], [19, 49]]);
    q.line(coat[2], [[27, 23], [28, 29], [27, 36], [30, 45]]).line(coat[2], [[16, 34], [25, 34]]).line(coat[0], [[16, 35], [25, 35]]);
    q.line(wool[1], [[8, 48], [16, 46], [21, 49], [26, 46], [33, 48]]).line(wool[0], [[8, 49], [16, 47], [21, 50], [26, 47], [33, 49]]);
    for (const x of [17, 23]) q.dot(STEEL[1], x, 34);
  });
  // braccio vicino al fianco, col polsino di pelo
  part(p, (q) => q.limb(coat, [[27, 25], [30, 32], [29, 38]], 5).rect(wool[1], 27, 37, 5, 2).rect(skin[1], 28, 39, 3, 3).dot(skin[2], 29, 39));
  // bavero di pelo e foulard
  part(p, (q) => q.poly(wool[1], [[12, 22], [15, 19], [21, 21], [28, 20], [29, 23], [21, 26], [14, 25]]).line(wool[0], [[13, 24], [21, 25], [28, 22]]).dot(wool[2], 16, 20).dot(wool[2], 19, 22).rect('#b8323a', 24, 20, 4, 3).dot('#e0645a', 25, 20));
  // corno lontano, testa di profilo, corno vicino con la punta d'oro
  part(p, (q) => q.limb(horn, [[17, 10], [11, 9], [8, 5], [10, 1]], 3.4));
  part(p, (q) => sketch(q, 13, 6, { h: hair[0], H: hair[1], j: hair[2], a: skin[0], b: skin[1], c: skin[2], e: '#ffffff', k: INK } satisfies Face, [
    '....HHjHHH......',
    '..HHjjHHHHHH....',
    '.HHjHHHHHHjHh...',
    '.HjHHHHHjjbcc...',
    'HHjHHHHHbbccccc.',
    'HHHHHHjhbbkkkcc.',
    'hHHjHcchbbeeccc.',
    'hHHHHbccbbekbccc',
    'hhHHHabbbbbbbccc',
    '.hhHHhabccbbbb..',
    '.hhhhhabbbbkkk..',
    '..hhh..abbbbbb..',
    '.......aabbbb...',
    '........aaa.....',
  ]));
  part(p, (q) => q.poly(skin[1], [[21, 13], [15, 11], [18, 15], [21, 17]]).line(skin[2], [[17, 12], [20, 14]]));
  part(p, (q) => {
    q.limb(horn, [[21, 8], [26, 5], [31, 4]], 3.6).limb(['#a8762c', '#e0ae48', PAPER], [[31, 4], [33, 2], [31, 0]], 2.4);
    q.line(horn[0], [[24, 5], [26, 9]]).line(horn[0], [[27, 3], [29, 7]]).line('#a8762c', [[29, 2], [33, 4]]);
  });
  return p;
}

function sigrid(): Pix {
  const p = new Pix(38, 59);
  const skin: Ramp = ['#b06f58', '#e0a386', '#f8cfb2']; const hair: Ramp = ['#17121f', '#2b2338', '#575082'];
  const hide: Ramp = ['#3a2622', '#64443a', '#92705a']; const pelt: Ramp = [hide[2], '#ab9a92', '#ddd2ca'];
  // gambe lunghe e stivali col risvolto di pelo
  part(p, (q) => q.limb(skin, [[16, 39], [14, 47], [14, 52]], 5.4).limb(skin, [[24, 39], [26, 47], [26, 52]], 5.4));
  part(p, (q) => {
    for (const x of [11, 23]) q.poly(hide[1], [[x, 49], [x + 6, 49], [x + 6, 54], [x + 9, 56], [x + 9, 58], [x, 58]]).line(hide[0], [[x, 57], [x + 9, 57]]).rect(pelt[1], x - 1, 49, 8, 2).rect(pelt[2], x, 49, 3, 1);
  });
  // gonna di pelle e pelliccia
  part(p, (q) => {
    q.poly(hide[1], [[13, 33], [27, 33], [30, 43], [26, 41], [23, 45], [20, 41], [16, 44], [14, 41], [10, 43]]).poly(hide[0], [[13, 34], [17, 35], [15, 41], [10, 43]]);
    q.line(pelt[1], [[13, 37], [12, 41]]).line(pelt[2], [[25, 36], [27, 42]]).line(pelt[1], [[21, 36], [22, 42]]).rect(hide[0], 13, 32, 15, 3).rect(GOLD[1], 25, 32, 3, 3);
  });
  part(p, (q) => q.poly(skin[1], [[14, 25], [27, 25], [26, 33], [15, 33]]).poly(skin[0], [[14, 25], [17, 27], [17, 33], [15, 33]]).line(skin[2], [[25, 27], [25, 31]]));
  // braccio vicino, forte, con la pittura e il bracciale
  part(p, (q) => q.limb(skin, [[28, 24], [32, 31], [31, 39]], 5.6).line(STEEL[2], [[29, 27], [33, 27]]).line(STEEL[2], [[30, 30], [34, 30]]).rect(hide[1], 29, 33, 5, 4).rect(pelt[1], 29, 33, 5, 1).rect(skin[1], 29, 39, 4, 4).dot(skin[0], 30, 42));
  part(p, (q) => q.poly(hide[1], [[13, 20], [27, 20], [28, 27], [13, 27]]).line(hide[0], [[14, 26], [27, 26]]));
  // chioma nera lunga fino alla vita
  part(p, (q) => {
    q.poly(hair[1], [[14, 8], [24, 6], [26, 12], [24, 22], [23, 30], [20, 34], [18, 31], [15, 37], [13, 32], [9, 35], [10, 26], [9, 16]]);
    for (const l of [[[15, 9], [12, 18], [12, 31]], [[18, 14], [17, 24], [15, 34]], [[22, 14], [21, 25], [20, 31]]] as const) q.line(hair[0], l);
    q.line(hair[2], [[18, 8], [14, 13], [12, 19]]).line(hair[2], [[22, 11], [20, 17], [19, 23]]).line(hair[2], [[11, 24], [11, 30]]);
  });
  // spallacci di pelliccia
  for (const [x, y, s] of [[10, 20, 0.8], [28, 21, 1]] as const) part(p, (q) => {
    const at = (a: number, b: number): Point => [x + a * s, y + b * s];
    q.poly(pelt[1], [at(-6, 1), at(-4, -3), at(-1, -2), at(1, -5), at(3, -2), at(6, -2), at(5, 1), at(7, 4), at(3, 3), at(2, 6), at(-1, 3), at(-3, 5), at(-4, 2)]);
    q.line(pelt[2], [at(-3, -1), at(0, -3), at(3, -1)]).line(pelt[0], [at(-3, 2), at(-2, 4)]).line(pelt[0], [at(2, 1), at(2, 4)]).line(pelt[0], [at(5, 0), at(5, 2)]);
  });
  // testa alta di tre quarti
  part(p, (q) => sketch(q, 14, 3, { h: hair[0], H: hair[1], j: hair[2], a: skin[0], b: skin[1], c: skin[2], k: INK, w: STEEL[2] } satisfies Face, [
    '....HHHHHH....',
    '..HHjjHHHHHH..',
    '.HHjHHHHHjjHh.',
    '.HjHHHHHjHHHH.',
    'HHjHHHHHHhbbc.',
    'HHHHHjHHhbccc.',
    'HHjHHHHhbbkkkb',
    'hHHHHHhbabwkcb',
    'hHHHHhHbbwbbbcc',
    '.hHHHhhabbbbbb',
    '.hhHHhhaabbkk.',
    '..hHh...aabbb.',
    '........aaa...',
  ]));
  return p;
}

function ludo(): Pix {
  const p = new Pix(30, 36);
  const skin: Ramp = ['#a06a4a', '#d9a07a', '#f5c8a2']; const hair: Ramp = ['#6b4a2c', '#b88a4c', '#ecc884'];
  const cape: Ramp = ['#23355c', '#38598c', '#6a90c4']; const leather: Ramp = ['#2e1d18', '#523629', '#7c5742'];
  part(p, (q) => q.rect('#2a2936', 11, 28, 4, 5).rect('#2a2936', 19, 28, 4, 5).rect(leather[1], 10, 32, 6, 3).rect(leather[1], 18, 32, 6, 3).rect(leather[2], 10, 32, 5, 1).rect(leather[2], 18, 32, 5, 1));
  // mantello blu
  part(p, (q) => {
    q.poly(cape[1], [[11, 17], [21, 17], [24, 21], [26, 29], [21, 27], [18, 30], [13, 28], [6, 30], [8, 22]]);
    q.poly(cape[0], [[11, 18], [13, 20], [11, 28], [6, 30], [8, 22]]).poly(cape[0], [[17, 21], [19, 29], [18, 30], [15, 28]]);
    q.line(cape[2], [[21, 19], [23, 23], [24, 29]]).line(cape[2], [[14, 21], [12, 28]]);
  });
  part(p, (q) => q.limb(leather, [[22, 21], [25, 26], [24, 28]], 4).rect(skin[1], 23, 28, 3, 3));
  part(p, (q) => q.poly(cape[2], [[11, 17], [15, 15], [23, 16], [22, 20], [16, 21], [11, 20]]).line(cape[1], [[12, 19], [21, 19]]));
  // testa bionda e riccia, orecchio a punta, barba
  part(p, (q) => sketch(q, 9, 2, { h: hair[0], H: hair[1], j: hair[2], a: skin[0], b: skin[1], c: skin[2], k: INK } satisfies Face, [
    '....HHjHHH.....',
    '..HHjHHjHjHH...',
    '.HjHHjHHHHjHh..',
    '.HHHjHHjHHHHjh.',
    'HjHHHHHHjHhbHh.',
    'HHHjHjHHhbbccb.',
    'hHHHHHHhbbbkkb.',
    'hHjHHHcchabbeb.',
    'hhHHHHbcaabbbcc',
    '.hhHjHhaaHhbbb.',
    '..hhHHhHHjHHkH.',
    '...hhh.hHHjHHh.',
    '........hhHHh..',
    '..........hh...',
  ]));
  part(p, (q) => q.poly(skin[1], [[14, 10], [8, 6], [11, 12], [14, 13]]).line(skin[2], [[9, 7], [13, 10]]));
  return p;
}

function axel(): Pix {
  const p = new Pix(38, 54);
  const skin: Ramp = ['#b07a60', '#e6b594', '#fbdcc2']; const hair: Ramp = ['#7a1a1c', '#c4342b', '#f06a4e'];
  const coat: Ramp = ['#17131f', '#2b2436', '#4c4260']; const gold = '#d9a441';
  // veste nera con l'orlo d'oro
  part(p, (q) => {
    q.poly(coat[1], [[13, 20], [26, 20], [30, 26], [28, 36], [35, 52], [27, 50], [21, 53], [14, 50], [5, 52], [11, 37], [9, 27]]);
    q.poly(coat[0], [[13, 21], [15, 26], [13, 38], [8, 51], [5, 52], [11, 37], [9, 27]]).poly(coat[0], [[21, 36], [25, 51], [21, 53], [18, 51]]);
    q.line(coat[2], [[27, 23], [28, 27], [26, 36], [31, 47]]).line(coat[2], [[16, 40], [13, 48]]);
    q.line(gold, [[5, 51], [14, 49], [21, 52], [27, 49], [35, 51]]).rect(coat[0], 13, 35, 15, 3).line(gold, [[13, 35], [27, 35]]);
  });
  part(p, (q) => q.limb(coat, [[27, 24], [31, 31], [31, 37]], 5.4).line(gold, [[28, 35], [34, 35]]).rect(skin[1], 30, 38, 3, 4).dot(skin[2], 30, 38));
  // spallacci e bavero alto
  part(p, (q) => q.poly(coat[1], [[8, 21], [15, 18], [28, 19], [34, 23], [28, 25], [13, 25]]).line(gold, [[8, 21], [13, 24], [28, 24], [34, 23]]).line(coat[2], [[12, 20], [18, 19]]));
  // capelli rossi, lunghi e sciolti
  part(p, (q) => {
    q.poly(hair[1], [[14, 7], [24, 6], [25, 14], [23, 24], [24, 33], [21, 39], [20, 35], [17, 41], [15, 36], [11, 38], [12, 28], [10, 18]]);
    for (const l of [[[14, 10], [13, 22], [13, 35]], [[18, 14], [18, 27], [17, 38]], [[22, 17], [21, 28], [22, 35]]] as const) q.line(hair[0], l);
    q.line(hair[2], [[17, 8], [13, 14], [12, 21]]).line(hair[2], [[21, 12], [20, 20], [20, 28]]).line(hair[2], [[15, 24], [15, 32]]);
  });
  part(p, (q) => sketch(q, 14, 3, { h: hair[0], H: hair[1], j: hair[2], a: skin[0], b: skin[1], c: skin[2], k: INK, E: '#c8402f' } satisfies Face, [
    '....HHjjHH....',
    '..HHjjHHHHHH..',
    '.HHjHHHHHHjHh.',
    '.HjHHHHHHjHHH.',
    'HHjHHHHHhhbcH.',
    'HHHHHHHhbbbccb',
    'HHjHHHHhbbkkkb',
    'hHHHHHhbaabEbb',
    'hHHHHHhhabbbbcc',
    '.hHHHHhaabbbbb',
    '.hhHHhh.aabkb.',
    '..hHHh...abbb.',
    '...hh...aa....',
  ]));
  return p;
}

/** I quattro, con la luce di taglio dal lato indicato. Chi sta a destra del libro si specchia. */
function hero(draw: () => Pix, mirror: boolean, light: 1 | -1, color: string, t = 0.55): Pix {
  const q = draw().outline();
  return rim(mirror ? q.mirrored() : q, light, color, t);
}
/** Posa una figura con i piedi in `base`, centrata su `x`, con la sua ombra. */
function place(p: Pix, art: Pix, x: number, base: number, shadow: string, lean = 0): void {
  for (let k = 0; k < 9; k += 1) tint(p, shadow, 0.14, x + lean * k * 1.6, base + k * 0.4, art.w * 0.3, 2.4);
  stamp(p, art, Math.round(x - art.w / 2), base - art.h + 1);
}

// ---------------------------------------------------------------- L'ultima pagina

/** Casetta a tre quarti: facciata, fianco in ombra, tetto e finestre. */
function cottage(p: Pix, x: number, base: number, w: number, h: number, tones: { wall: string; side: string; roof: string; edge: string; window: string }, smoke = false): void {
  const half = Math.floor(w / 2); const eaves = base - h; const peak = eaves - Math.round(w * 0.45);
  const q = new Pix(W, H);
  q.rect(tones.side, x + w - 1, eaves, Math.round(w * 0.35), h).rect(tones.wall, x, eaves, w, h);
  q.poly(mix(tones.roof, INK, 0.2), [[x + half, peak], [x + half + Math.round(w * 0.4), peak], [x + w + Math.round(w * 0.4) + 1, eaves + 1], [x + w, eaves + 1]]);
  q.poly(tones.wall, [[x, eaves], [x + half, peak + 1], [x + w, eaves]]).line(tones.roof, [[x - 1, eaves + 1], [x + half, peak], [x + w, eaves + 1]], 2).line(tones.edge, [[x - 1, eaves], [x + half, peak - 1], [x + half + Math.round(w * 0.4), peak - 1]]);
  q.rect(tones.side, x + half - 1, base - 5, 3, 5).rect(tones.window, x + 2, eaves + 2, 2, 3).rect(tones.window, x + w - 4, eaves + 2, 2, 3);
  q.rect(tones.side, x + w - 2, peak - 1, 2, 5);
  stamp(p, q.outline(mix(tones.roof, INK, 0.55)), 0, 0);
  if (smoke) for (let i = 0; i < 6; i += 1) p.ball(['#b8a0b4', '#d8c0c4', '#f0dcd0'], x + w - 1 + Math.sin(i) * 1.5 + i, peak - 4 - i * 3.2, 1.2 + i * 0.3, 1.1 + i * 0.24);
}

/** La torre vuota: tronco di pietra, merli rotti, finestre spente. */
function ruin(p: Pix, x: number, base: number, h: number, [shade, wall, lit]: Ramp, light: 1 | -1): void {
  const q = new Pix(W, H); const top = base - h;
  q.poly(wall, [[x - 7, top + 3], [x + 7, top + 3], [x + 9, base], [x - 9, base]]);
  q.poly(shade, [[x - light * 2, top + 3], [x - light * 7, top + 3], [x - light * 9, base], [x - light * 3, base]]).line(lit, [[x + light * 6, top + 4], [x + light * 8, base - 1]]);
  q.rect(wall, x - 9, top, 19, 4).rect(lit, x - 9, top, 19).rect(shade, x - 9, top + 3, 19);
  for (const [a, b] of [[-9, 4], [-3, 3], [6, 2]] as const) q.rect(wall, x + a, top - b, 4, b).rect(lit, x + a, top - b, 4);
  for (const [a, b] of [[-1, 9], [2, 20]] as const) q.rect(INK, x + a - 1, top + b, 3, 5).dot(lit, x + a, top + b - 1);
  for (let y = top + 8; y < base; y += 6) q.rect(shade, x - 5 + (y % 4), y, 3);
  stamp(p, q.outline(mix(shade, INK, 0.5)), 0, 0);
}

/** Bandecus che dorme acciambellato, da lontano: gobba verde, ala viola ripiegata, muso appoggiato. */
function sleeper(haze: string, t: number): Pix {
  const p = new Pix(46, 22);
  const hide: Ramp = ['#1b463d', '#2c6a47', '#4b904d'];
  part(p, (q) => q.limb(hide, [[36, 15], [43, 17], [38, 20], [24, 20], [15, 19]], 3.6).poly('#5e315c', [[13, 17], [16, 20], [11, 20]]));
  part(p, (q) => q.ball([hide[0], hide[1], '#6aa85c'], 27, 13, 13, 8));
  part(p, (q) => q.poly('#5e315c', [[21, 8], [31, 1], [33, 6], [38, 7], [39, 14], [34, 11], [30, 15], [26, 11]]).line('#8a4a72', [[23, 8], [31, 2]]).line(hide[2], [[31, 3], [37, 13]]).line(hide[2], [[31, 3], [30, 13]]));
  part(p, (q) => q.limb(hide, [[22, 13], [14, 14], [10, 17]], 6).ball(hide, 9, 16, 5, 4).poly(hide[1], [[9, 14], [1, 17], [2, 20], [10, 20]]).line(hide[2], [[2, 17], [8, 14]])
    .line(INK, [[6, 15], [8, 16], [10, 15]]).line('#e8e0cc', [[11, 12], [15, 9], [18, 9]]).dot(INK, 2, 18).line(hide[0], [[3, 19], [8, 19]]));
  const q = new Pix(p.w, p.h);
  p.each((c, x, y) => q.dot(mix(c, haze, t), x, y));
  return q;
}

/** Il leggio di pietra col libro aperto e la pagina bianca. */
function lectern(p: Pix): void {
  const s = new Pix(W, H);
  const block = (x: number, y: number, w: number, h: number) => part(s, (q) => q.rect(STONE[1], x, y, w, h).rect(STONE[2], x, y, w, 1).rect(STONE[0], x, y + h - 1, w, 1).rect(STONE[0], x + w - 3, y + 1, 3, h - 1));
  block(98, 101, 44, 6); block(104, 96, 32, 6);
  part(s, (q) => {
    q.poly(STONE[1], [[111, 80], [129, 80], [126, 85], [125, 92], [128, 96], [112, 96], [115, 92], [114, 85]]).poly(STONE[0], [[123, 81], [129, 80], [126, 85], [125, 92], [128, 96], [122, 96]]);
    q.line(STONE[2], [[113, 82], [116, 86], [117, 92], [114, 95]]).line(STONE[0], [[120, 84], [119, 89], [121, 92]]);
    q.ellipse('#e0ae48', 120, 89, 2.4, 2.4).ellipse(STONE[0], 120, 89, 1, 1);
  });
  block(102, 76, 36, 5);
  // copertina, taglio delle pagine e le due facciate bianche
  part(s, (q) => q.poly('#7e2430', [[95, 72], [101, 60], [119, 63], [121, 63], [139, 60], [145, 72], [144, 77], [122, 76], [120, 78], [118, 76], [96, 77]]).line('#c8505a', [[96, 75], [118, 74]]).line('#c8505a', [[122, 74], [143, 75]]).rect(GOLD[1], 96, 74, 3, 3).rect(GOLD[1], 141, 74, 3, 3));
  s.poly('#d8cba8', [[97, 72], [102, 61], [138, 61], [143, 72], [143, 74], [121, 73], [119, 73], [97, 74]]);
  s.poly(PAPER, [[98, 71], [102, 60], [109, 57], [115, 59], [119, 62], [119, 72], [110, 70]]).poly('#fffdf2', [[121, 62], [125, 59], [131, 57], [138, 60], [142, 71], [130, 70], [121, 72]]);
  s.line('#c8b890', [[119, 62], [119, 72]]).line('#d8cba8', [[120, 62], [120, 72]]).line('#fffdf2', [[103, 60], [109, 58], [115, 60]]).line('#e8dcc0', [[99, 71], [110, 69], [118, 71]]).line('#e8dcc0', [[122, 71], [130, 69], [141, 70]]);
  // segnalibro, calamaio e penna d'oca
  part(s, (q) => q.line('#c8402f', [[120, 74], [121, 82], [119, 87]], 1.6));
  part(s, (q) => q.poly('#262038', [[140, 70], [146, 70], [148, 76], [138, 76]]).rect('#53637c', 141, 68, 4, 3).dot(STEEL[2], 140, 72));
  part(s, (q) => {
    q.poly('#e2e8f2', [[144, 62], [145, 54], [150, 46], [157, 42], [156, 50], [152, 53], [154, 55], [149, 60]]).poly('#ffffff', [[145, 55], [150, 47], [156, 43], [151, 50]]);
    q.line('#98a3b8', [[143, 68], [147, 57], [155, 44]]).line('#98a3b8', [[149, 54], [153, 53]]);
  });
  stamp(p, s, 0, 0);
}

function drawLastPage(): Pix {
  const p = new Pix(W, H);
  bands(p, ['#232050', '#3a3470', '#5f4a86', '#94608c', '#cf7c80', '#f0a878', '#fbd490'], 0, 74);
  for (let i = 0; i < 26; i += 1) p.dot(i % 3 ? '#8a86b4' : PAPER, noise(i, 91) * W, noise(i, 92) * 24);
  // il sole che spunta, a sinistra
  glow(p, '#ffe8a4', 22, 66, 52, 36, 0.14); p.ellipse('#fff4cc', 22, 66, 11, 11);
  for (const [x, y, w] of [[6, 46, 40], [18, 49, 46], [52, 37, 24], [176, 30, 40], [190, 33, 44], [150, 47, 22], [62, 55, 26]] as const) p.rect('#b8688a', x, y, w, 1).rect('#f4b488', x + 3, y + 1, w - 8, 1);
  for (const [x, y] of [[62, 30], [72, 27], [80, 33]] as const) p.line('#3a3470', [[x - 3, y - 1], [x - 1, y - 2], [x, y], [x + 1, y - 2], [x + 3, y - 1]]);
  ridge(p, '#9c6c94', 72, 20, 46, 3, '#e8a090');
  // il colle della torre vuota, col drago che dorme ai suoi piedi
  p.poly('#705884', [[136, 86], [150, 74], [158, 63], [168, 55], [184, 52], [202, 53], [214, 50], [228, 52], [240, 58], [240, 86]]).line('#d89488', [[136, 86], [150, 74], [158, 63], [168, 55], [184, 52]]);
  p.poly('#5e4a78', [[186, 86], [198, 66], [214, 55], [240, 62], [240, 86]]).poly('#5e4a78', [[152, 86], [164, 70], [176, 64], [186, 86]]);
  ruin(p, 218, 54, 27, ['#5a4670', '#806890', '#e0a898'], -1);
  stamp(p, sleeper('#8a648c', 0.06), 161, 33);
  for (const [x, y, s] of [[163, 36, 3], [157, 30, 4], [162, 21, 5]] as const) p.line('#fbe4c0', [[x, y - s], [x + s, y - s], [x, y], [x + s, y]]);
  ridge(p, '#5c5478', 82, 9, 30, 11, '#c89084');
  mist(p, '#f4c4a8', 66, 86, 15, 0.4, 0.5);
  const tones = { wall: '#d0a488', side: '#8c6880', roof: '#74425c', edge: '#f8c088', window: '#ffd070' };
  for (const [x, w, h] of [[48, 11, 8], [66, 9, 6], [176, 10, 7]] as const) cottage(p, x, 84, w, h, { ...tones, wall: '#b08c90', side: '#7c6484', roof: '#665074' });
  for (const [x, w, h, s] of [[3, 17, 12, true], [27, 14, 10, false], [196, 16, 11, false], [220, 15, 13, true]] as const) cottage(p, x, 91, w, h, tones, s);
  // prato e lastricato tondo attorno al leggio
  const grass = ['#7e8a5c', '#687c56', '#546c50', '#425848', '#32443e'];
  for (let x = 0; x < W; x += 1) {
    const top = 89 + Math.round(blotch(x, 0.5, 14, 17) * 3);
    for (let y = top; y < H; y += 1) p.dot(y === top ? '#d8b878' : grass[Math.max(0, Math.min(4, Math.floor((y - top) / 14 + blotch(x, y * 2.5, 20, 19) * 1.6 - 0.6)))]!, x, y);
    if (noise(x, 9) > 0.55) p.rect('#8c9460', x, top - 1 - (noise(x, 10) > 0.8 ? 1 : 0), 1, 2);
  }
  for (let i = 0; i < 90; i += 1) { const y = 96 + Math.floor(noise(i, 3) * 60); const x = Math.floor(noise(i, 4) * W); p.line(i % 4 ? '#8c9460' : '#384c42', [[x, y], [x - 1, y - 2]]).line(i % 4 ? '#8c9460' : '#384c42', [[x + 2, y], [x + 3, y - 2]]); }
  for (let y = 93; y < 130; y += 1) for (let x = 28; x < 212; x += 1) {
    const d = ((x - 120) / 88) ** 2 + ((y - 110) / 17) ** 2 + (blotch(x, y * 2, 7, 23) - 0.5) * 0.2; if (d >= 1) continue;
    const s = stones(x, y * 2.3, 14, 25);
    p.dot(d > 0.88 || s.edge < 1 ? '#5c5066' : s.dy < -3 ? '#c4a49c' : s.id > 0.5 ? '#a89094' : '#988290', x, y);
  }
  // la luce che esce dal libro
  for (let y = 16; y < 68; y += 1) {
    const half = 19 + (68 - y) * 0.62;
    for (let x = Math.floor(120 - half); x <= 120 + half; x += 1) {
      const e = Math.abs(x - 120) / half; const ray = Math.abs(Math.sin(Math.atan2(x - 120, 100 - y) * 17)) > 0.55;
      const t = Math.min(1, (y - 10) / 40) * (ray ? 0.56 : 0.26) * (1 - e * 0.55);
      if (t > 0.04) p.dot(mix(p.get(x, y)!, '#fff0b0', Math.round(t * 16) / 16), x, y);
    }
  }
  glow(p, '#ffe4a0', 120, 70, 54, 36, 0.15);
  glow(p, '#ffe4a0', 120, 108, 56, 12, 0.14);
  lectern(p);
  // faville e fogli di luce che salgono
  for (let i = 0; i < 34; i += 1) {
    const y = 18 + noise(i, 71) * 40; const x = 120 + (noise(i, 72) - 0.5) * (30 + (60 - y));
    if (i % 7 === 0) p.line('#fbe08a', [[x - 2, y], [x + 2, y]]).line('#fbe08a', [[x, y - 2], [x, y + 2]]).dot('#ffffff', x, y);
    else p.rect(i % 2 ? '#fbe9a0' : '#fffdf2', x, y, 1, i % 3 ? 1 : 2);
  }
  place(p, hero(esau, false, 1, '#ffd98a'), 54, 110, '#2a2238', -1);
  place(p, hero(sigrid, false, 1, '#ffd98a'), 82, 108, '#2a2238', -1);
  place(p, hero(ludo, true, -1, '#ffd98a'), 159, 108, '#2a2238', 1);
  place(p, hero(axel, true, -1, '#ffd98a'), 187, 111, '#2a2238', 1);
  // erba alta in primo piano
  for (let i = 0; i < 70; i += 1) { const x = i * 3.5 + noise(i, 11) * 4; const h = 4 + noise(i, 12) * 12 * (Math.abs(x - 120) / 120); p.line(i % 3 ? '#233430' : '#384c42', [[x, 160], [x + noise(i, 13) * 6 - 3, 160 - h]], i % 3 ? 2 : 1); }
  return p;
}

// ---------------------------------------------------------------- Un finale d'autore

/** Bandecus in viaggio verso destra, col libro stretto sotto l'ala. */
function flyer(): Pix {
  const p = new Pix(122, 74);
  const hide: Ramp = ['#2c6a47', '#4b904d', '#93c060']; const belly: Ramp = ['#7d7a48', '#bdb26c', '#e9dfa0'];
  const horn: Ramp = ['#a89f8b', '#d3cab1', '#f3ecd6'];
  const wing = (at: readonly Point[], far: boolean) => {
    const [root, elbow, wrist, ...tips] = at as [Point, Point, Point, ...Point[]];
    part(p, (q) => {
      const stops = [...tips, root];
      for (let i = 0; i + 1 < stops.length; i += 1) {
        const a = stops[i]!; const b = stops[i + 1]!;
        const sag: Point = [(a[0] + b[0]) / 2 + (wrist[0] - (a[0] + b[0]) / 2) * 0.3, (a[1] + b[1]) / 2 + (wrist[1] - (a[1] + b[1]) / 2) * 0.3];
        q.poly(far ? '#3a2145' : '#5e315c', [wrist, a, sag, b]).poly(far ? '#492a50' : '#8a4a72', [wrist, [a[0] * 0.8 + wrist[0] * 0.2, a[1] * 0.8 + wrist[1] * 0.2], [(a[0] + sag[0]) / 2, (a[1] + sag[1]) / 2]]);
      }
      q.poly(far ? '#3a2145' : '#5e315c', [root, elbow, wrist]);
      for (const tip of tips) q.line(far ? '#1b463d' : hide[1], [wrist, [(wrist[0] + tip[0]) / 2, (wrist[1] + tip[1]) / 2 - 2], tip]);
      q.line(far ? '#1b463d' : hide[0], [root, elbow, wrist], 4).line(far ? '#2c6a47' : hide[2], [[root[0] - 1, root[1] - 1], [elbow[0] - 1, elbow[1] - 1], [wrist[0] - 1, wrist[1] - 1]]);
      q.line(horn[1], [wrist, [wrist[0] + 4, wrist[1] - 4]], 2);
    });
  };
  wing([[66, 38], [64, 22], [70, 7], [102, 1], [97, 12], [94, 22], [82, 31]], true);
  // coda lunga con la punta a foglia
  part(p, (q) => q.limb(hide, [[44, 43], [32, 49], [21, 49], [12, 44]], 6.4).limb(hide, [[21, 49], [12, 44], [7, 38]], 4).poly('#8a4a72', [[9, 40], [2, 39], [2, 30], [8, 33]]));
  // zampe posteriori raccolte
  part(p, (q) => q.limb(['#1b463d', hide[0], hide[1]], [[49, 45], [42, 53], [33, 53]], 5.4).line(horn[2], [[32, 52], [28, 54]]).line(horn[2], [[33, 55], [30, 57]]));
  // cresta, corpo, collo col petto a piastre
  part(p, (q) => { for (const [x, y] of [[84, 29], [78, 34], [72, 33], [62, 32], [54, 33], [46, 37], [36, 44]] as const) q.poly('#8a4a72', [[x - 3, y + 3], [x - 4, y - 3], [x + 3, y + 2]]); });
  part(p, (q) => q.ball(hide, 58, 43, 18, 10).limb(hide, [[68, 41], [79, 41], [87, 35], [93, 28]], 9.4));
  part(p, (q) => {
    q.poly(belly[1], [[45, 49], [58, 49], [72, 44], [81, 44], [90, 36], [92, 38], [83, 47], [72, 50], [58, 54], [48, 52]]);
    for (let x = 50; x < 80; x += 4) q.line(belly[0], [[x, 48], [x + 2, 53]]);
  }, hide[0]);
  for (const [x, y] of [[48, 40], [53, 44], [57, 38], [63, 43], [68, 37], [42, 44]] as const) p.line(hide[0], [[x, y], [x + 1, y + 1], [x + 2, y + 1], [x + 3, y]]);
  // testa: corna, muso lungo, occhio socchiuso e contento, barbetta
  part(p, (q) => q.limb(horn, [[93, 20], [86, 15], [78, 15]], 2.6));
  part(p, (q) => q.ball(hide, 96, 26, 7.6, 6.4).poly(hide[1], [[97, 22], [112, 26], [116, 29], [115, 32], [98, 33]]).line(hide[2], [[98, 23], [111, 26], [115, 29]]).poly(hide[0], [[97, 31], [113, 32], [108, 35], [98, 35]])
    .line(INK, [[101, 31], [113, 31]]).dot(INK, 113, 28).line(hide[0], [[98, 22], [104, 24]]).line('#fbe08a', [[99, 26], [101, 25], [103, 26]]).line(INK, [[99, 27], [101, 26], [103, 27]]));
  part(p, (q) => q.limb(horn, [[92, 22], [85, 20], [79, 22]], 2.8).line(GOLD[1], [[86, 18], [87, 23]], 2));
  part(p, (q) => q.poly('#8a4a72', [[92, 30], [83, 30], [86, 33], [82, 37], [93, 34]]).line('#5e315c', [[84, 32], [91, 32]]));
  // ala vicina alzata, poi il libro stretto contro il fianco
  wing([[66, 39], [56, 26], [57, 9], [27, 1], [18, 12], [25, 23], [41, 31]], false);
  part(p, (q) => q.poly('#7e2430', [[52, 44], [70, 40], [74, 54], [56, 58]]).poly('#a33a48', [[53, 44], [69, 41], [72, 52], [56, 55]]).poly(PAPER, [[56, 56], [72, 53], [74, 55], [57, 59]]).line('#7e2430', [[56, 59], [74, 55]]).rect(GOLD[1], 61, 47, 5, 4).dot(GOLD[2], 62, 48).line(GOLD[0], [[70, 42], [73, 52]]));
  part(p, (q) => q.limb(hide, [[72, 45], [73, 53], [66, 54]], 4.6).line(horn[2], [[65, 52], [62, 52]]).line(horn[2], [[65, 55], [62, 56]]));
  return p;
}

const LEAVES: readonly Ramp[] = [['#7a2c34', '#b4442c', '#e0742c'], ['#9c4a24', '#d0742c', '#f4a83c'], ['#a8702c', '#e0a63c', '#fbd468']];

/** Albero d'autunno: tronco nodoso e chioma a ciuffi, con la luce da destra. */
function autumnTree(p: Pix, x: number, base: number, size: number, salt: number): void {
  const s = new Pix(W, H); const top = base - size * 1.7;
  part(s, (q) => q.line(WOOD[0], [[x, base], [x - 1, top + size * 0.6]], size * 0.28).line(WOOD[0], [[x, top + size], [x - size * 0.6, top + size * 0.3]], size * 0.12).line(WOOD[0], [[x, top + size * 0.9], [x + size * 0.6, top + size * 0.2]], size * 0.12).line(WOOD[1], [[x + size * 0.1, base - 2], [x, top + size]]));
  const clumps: readonly Point[] = [[-0.7, 0.3], [0.6, 0.35], [0, -0.35], [-0.5, -0.1], [0.55, -0.12], [0.05, 0.25]];
  clumps.forEach(([a, b], i) => {
    const cx = x + a * size; const cy = top + b * size; const r = size * (0.5 + noise(i, salt) * 0.18); const tones = LEAVES[(i + salt) % LEAVES.length]!;
    part(s, (q) => {
      q.ellipse(tones[0], cx, cy, r, r * 0.8).ellipse(tones[1], cx + r * 0.18, cy - r * 0.16, r * 0.76, r * 0.58);
      for (let k = 0; k < r * 3; k += 1) {
        const ang = noise(k, i, salt) * Math.PI * 2; const d = noise(k, i, salt + 1);
        const lx = cx + Math.cos(ang) * r * d; const ly = cy + Math.sin(ang) * r * 0.8 * d;
        q.rect(ly < cy && lx > cx - r * 0.3 ? tones[2] : tones[1], lx, ly, 2, 1);
        const ex = cx + Math.cos(ang) * r; const ey = cy + Math.sin(ang) * r * 0.8;
        q.rect(tones[ang > Math.PI * 1.3 ? 1 : 0], ex, ey, 2, 2);
      }
    }, '#4a1c30');
  });
  stamp(p, s, 0, 0);
}
/** Una foglia che cade. */
function leaf(p: Pix, x: number, y: number, kind: number): void {
  const [dark, mid, light] = LEAVES[kind % LEAVES.length]!;
  if (kind % 2) p.rect(mid, x, y, 3, 2).dot(light, x + 1, y - 1).dot(dark, x, y + 2).dot(light, x, y);
  else p.rect(mid, x + 1, y, 2, 1).rect(light, x, y + 1, 3, 1).dot(dark, x + 3, y + 2);
}

function drawAuthor(): Pix {
  const p = new Pix(W, H);
  bands(p, ['#40306a', '#6a3c7a', '#a04c7a', '#d4685e', '#f09450', '#fbc460', '#fde490'], 0, 76);
  glow(p, '#ffe8a4', 206, 70, 70, 46, 0.13); p.ellipse('#fff0b8', 206, 70, 14, 14);
  for (const [x, y, w] of [[6, 32, 46], [26, 35, 36], [8, 58, 40], [86, 62, 30], [190, 40, 40], [182, 43, 30], [168, 61, 72]] as const) p.rect('#b4587c', x, y, w, 1).rect('#fbb468', x + 5, y + 1, w - 12, 1);
  // monti lontani, poi la valle col villaggio acceso
  ridge(p, '#94527c', 74, 17, 40, 25, '#f09468');
  ridge(p, '#6c406c', 80, 10, 28, 29, '#d87460');
  ridge(p, '#5a3860', 87, 6, 44, 33, '#a85c60');
  mist(p, '#e89478', 68, 88, 16, 0.38, 0.52);
  ridge(p, '#4a3454', 94, 5, 30, 37, '#8c5458');
  // boschetti tondi color rame
  for (let i = 0; i < 60; i += 1) { const x = noise(i, 51) * W; const y = 89 + noise(i, 52) * 12; if (x < 60 || x > 214) p.ball(LEAVES[i % 3]!.map((c) => mix(c, '#4a3454', 0.45)) as unknown as Ramp, x, y, 3.4, 2.8); }
  // strada che si perde verso il tramonto
  p.line('#b87c64', [[120, 134], [146, 116], [162, 108], [170, 100], [186, 93], [196, 88]], 3).line('#d89c70', [[146, 115], [161, 107], [170, 99], [186, 92]]);
  const tones = { wall: '#8c5c6c', side: '#54385a', roof: '#3c2848', edge: '#f09468', window: '#ffd468' };
  glow(p, CANDLE, 164, 94, 56, 16, 0.12);
  for (const [x, base, w, h] of [[124, 93, 8, 6], [138, 91, 7, 5], [182, 91, 8, 6], [196, 94, 9, 7], [130, 101, 12, 8], [182, 102, 13, 9], [160, 97, 9, 7], [146, 103, 10, 8], [201, 105, 11, 8]] as const) cottage(p, x, base, w, h, tones);
  ruin(p, 228, 92, 24, ['#3c2848', '#5c3c60', '#f09468'], -1);
  for (const [x, y] of [[141, 96], [172, 99], [158, 105], [194, 109], [120, 104]] as const) p.dot('#ffd468', x, y).dot(CANDLE, x, y + 1);
  // il colle in primo piano, a sinistra, che scende verso il villaggio
  const crest = (x: number) => Math.round(103 + Math.max(0, x - 92) * 0.32 + blotch(x, 0.5, 16, 41) * 3);
  const soil = ['#7c5448', '#644444', '#4e3640', '#3a2a3a', '#2a2034'];
  for (let x = 0; x < W; x += 1) {
    const y0 = crest(x);
    for (let y = y0; y < H; y += 1) p.dot(y === y0 ? '#e89c5c' : soil[Math.max(0, Math.min(4, Math.floor((y - y0) / 11 + blotch(x, y * 2.5, 20, 19) * 1.6 - 0.6)))]!, x, y);
    if (noise(x, 7) > 0.5) p.rect('#a8704c', x, y0 - 1 - (noise(x, 8) > 0.82 ? 2 : 0), 1, 3);
  }
  for (let i = 0; i < 120; i += 1) { const x = Math.floor(noise(i, 4) * W); const y = crest(x) + 3 + Math.floor(noise(i, 3) * 50); if (y < H) p.rect(mix(p.get(x, y)!, LEAVES[i % 3]![1], 0.55), x, y, 2 + (i % 2)); }
  autumnTree(p, -2, 106, 23, 1);
  autumnTree(p, 232, 158, 27, 2);
  const warm = '#ffb45c';
  place(p, hero(esau, false, 1, warm), 24, 113, '#1f1830', -1);
  place(p, hero(sigrid, false, 1, warm), 52, 114, '#1f1830', -1);
  place(p, hero(ludo, false, 1, warm), 75, 117, '#1f1830', -1);
  place(p, hero(axel, false, 1, warm), 97, 122, '#1f1830', -1);
  // Bandecus, in alto, con la scia di foglie
  glow(p, '#ffe09a', 156, 46, 62, 34, 0.07);
  stamp(p, rim(flyer(), 1, '#ffd070', 0.5), 98, 22);
  for (const [x, y, k] of [[92, 52, 1], [82, 44, 0], [54, 52, 2], [108, 74, 1], [44, 38, 0], [62, 30, 1], [32, 44, 2], [24, 62, 1], [214, 58, 0], [220, 76, 2], [201, 96, 1], [114, 82, 0], [95, 26, 2], [137, 103, 1], [70, 88, 2], [12, 80, 0]] as const) leaf(p, x, y, k);
  for (let i = 0; i < 26; i += 1) leaf(p, noise(i, 61) * W, 112 + noise(i, 62) * 44, i);
  return p;
}

// ---------------------------------------------------------------- Un'altra storia

const COVERS: readonly Ramp[] = [['#5a1e30', '#8c3040', '#b85058'], ['#25365c', '#3c5684', '#6080ac'], ['#243f34', '#3a6248', '#5c8a5c'], ['#5a3c20', '#8c6030', '#b88c48'], ['#3a2850', '#5c4278', '#8464a0']];
const coverOf = (i: number): Ramp => COVERS[Math.floor(noise(i, 5, 201) * COVERS.length)]!;

/** Scaffale di dorsi, con i vuoti di chi è già stato sfogliato. */
function shelves(p: Pix): void {
  p.rect('#1b1228', 0, 0, W, 112);
  for (let row = 0; row < 6; row += 1) {
    const base = 17 + row * 18;
    for (let x = 1, i = row * 100; x < W; i += 1) {
      const w = 2 + Math.floor(noise(i, 1, 203) * 4); const h = 9 + Math.floor(noise(i, 2, 203) * 6); const tones = coverOf(i).map((c) => mix(c, '#1b1228', 0.34));
      const roll = noise(i, 3, 203);
      if (roll > 0.93) { x += 6; continue; }
      if (roll > 0.86) p.line(tones[1]!, [[x + 1, base - 1], [x + 7, base - h + 2]], 3).line(tones[2]!, [[x, base - 2], [x + 6, base - h + 1]]);
      else {
        p.rect(tones[1]!, x, base - h, w, h).rect(tones[2]!, x, base - h, 1, h).rect(tones[0]!, x + w - 1, base - h, 1, h).rect(tones[0]!, x, base - h, w, 1);
        if (w > 2 && roll > 0.3) p.rect('#8a6c48', x, base - h + 3, w - 1).rect('#8a6c48', x, base - 4, w - 1);
      }
      x += roll > 0.86 && roll <= 0.93 ? 9 : w + (roll < 0.08 ? 2 : 0);
    }
    p.rect('#6a4640', 0, base, W, 1).rect('#4b3340', 0, base + 1, W, 2).rect('#24182c', 0, base + 3, W, 1);
  }
  for (const x of [0, 76, 164, 236]) p.rect('#24182c', x - 1, 0, 7, 112).rect('#4b3340', x, 0, 4, 112).rect('#80594a', x, 0, 1, 112);
}

/** Libro chiuso coricato: (x, y) è l'angolo in basso a sinistra. */
function tome(p: Pix, x: number, y: number, w: number, h: number, i: number): void {
  const [dark, mid, light] = coverOf(i);
  part(p, (q) => {
    q.rect(mid, x, y - h, w, h).rect(light, x, y - h, w, 1).rect(dark, x, y - 1, w, 1);
    if (noise(i, 6, 201) > 0.5) q.rect('#e0d4b4', x + w - 3, y - h + 1, 3, h - 2).rect('#b8a888', x + w - 3, y - Math.ceil(h / 2), 3);
    else q.rect(GOLD[1], x + 2, y - h, 1, h).rect(GOLD[1], x + w - 4, y - h, 1, h);
  });
}
function pile(p: Pix, x: number, base: number, n: number, seed: number): number {
  let y = base;
  for (let i = 0; i < n; i += 1) {
    const w = 15 + Math.floor(noise(i, seed, 205) * 9); const h = 4 + Math.floor(noise(i, seed, 206) * 2);
    tome(p, x - Math.floor(w / 2) + Math.round((noise(i, seed, 207) - 0.5) * 6), y, w, h, seed * 10 + i);
    y -= h;
  }
  return y;
}
/** Candela con il suo alone; `y` è la base della cera. */
function candle(p: Pix, x: number, y: number, h: number): void {
  glow(p, CANDLE, x, y - h - 3, 26, 23, 0.11);
  part(p, (q) => q.rect('#e0d4b4', x - 2, y - h, 4, h).rect(PAPER, x - 2, y - h, 2, h).rect('#e0d4b4', x - 3, y - h + 1, 1, 3).rect(GOLD[1], x - 4, y, 8, 2).rect(GOLD[2], x - 4, y, 4, 1));
  part(p, (q) => q.poly('#c8402f', [[x - 2, y - h - 2], [x, y - h - 7], [x + 2, y - h - 2], [x, y - h - 1]]).rect(CANDLE, x - 1, y - h - 4, 2, 3), '#7a3a28');
  p.rect('#fbe9a0', x - 1, y - h - 3, 2, 2);
}
/** Pagina volata via: un foglio di sbieco con qualche riga. */
function sheet(p: Pix, x: number, y: number, a: number, flat = 1): void {
  const at = (u: number, v: number): Point => [x + u * Math.cos(a) - v * Math.sin(a), y + (u * Math.sin(a) + v * Math.cos(a)) * flat];
  part(p, (q) => q.poly('#e8dcc0', [at(-5, -4), at(4, -4), at(5, 4), at(-4, 4)]).line('#f8f0dc', [at(-4, -3), at(3, -3)]).line('#9c8c78', [at(-3, -1), at(3, -1)]).line('#9c8c78', [at(-3, 1), at(2, 1)]), '#3c2c40');
}

function drawSequel(): Pix {
  const p = new Pix(W, H);
  shelves(p);
  // finestra tonda: fuori è notte fonda, e lui è ancora lì
  part(p, (q) => q.ellipse('#80594a', 40, 45, 17, 17).ellipse('#4b3340', 41, 46, 15, 15).ellipse('#252454', 40, 45, 13, 13));
  p.ellipse('#efe0b4', 36, 41, 5, 5).ellipse('#252454', 38.5, 39.5, 4.4, 4.4).dot(PAPER, 47, 39).dot(PAPER, 44, 53).dot('#8a84b8', 33, 52).rect('#4b3340', 39, 32, 2, 26).rect('#4b3340', 27, 44, 26, 2);
  // pavimento di assi
  for (let y = 108; y < H; y += 1) for (let x = 0; x < W; x += 1) {
    const row = Math.floor((y - 108) / 9); const seam = (y - 108) % 9 === 0 || (x + row * 37) % 61 === 0;
    p.dot(seam ? '#24182c' : mix(noise(Math.floor((x + row * 37) / 61), row, 211) > 0.5 ? '#6a4640' : '#5c3c3c', '#24182c', Math.min(0.55, (y - 108) / 80)), x, y);
  }
  p.rect('#24182c', 0, 106, W, 2);
  // tappeto consunto sotto il drago
  for (let y = 102; y < 130; y += 1) for (let x = 24; x < 190; x += 1) {
    const d = ((x - 106) / 80) ** 2 + ((y - 115) / 12) ** 2;
    if (d < 1) p.dot(d > 0.86 ? '#d0a060' : d > 0.68 ? '#6a2436' : d > 0.6 ? '#b88a50' : (x + y) % 2 && d > 0.45 ? '#6a2436' : '#8c3440', x, y);
  }
  // scala a pioli appoggiata a destra
  part(p, (q) => {
    q.line(WOOD[1], [[200, 118], [219, 4]], 3).line(WOOD[1], [[220, 118], [236, 4]], 3).line(WOOD[2], [[199, 117], [218, 4]]).line(WOOD[2], [[219, 117], [235, 4]]);
    for (let y = 108; y > 8; y -= 13) { const a = 200 + ((118 - y) * 19) / 114; const b = 220 + ((118 - y) * 16) / 114; q.line(WOOD[1], [[a, y], [b, y]], 2).line(WOOD[2], [[a + 1, y - 1], [b - 1, y - 1]]); }
  });
  // un libro in bilico sul piolo
  tome(p, 209, 69, 15, 5, 63);
  // pile di libri dietro e ai lati
  pile(p, 14, 112, 11, 2); pile(p, 34, 115, 5, 3);
  const tall = pile(p, 181, 112, 9, 4);
  candle(p, 181, tall, 9);
  candle(p, 14, 58, 7);
  tint(p, '#141028', 0.34, 100, 108, 56, 10);
  // Bandecus, con gli occhiali sul muso
  const dragon = DRAWN_BOSSES.bandecus();
  const at: Point = [34, 21];
  stamp(p, rim(dragon, 1, '#ffc86a', 0.4), at[0], at[1]);
  // il libro davanti al naso, aperto sul leggio: è il terzo volume di una storia finita
  // mezzelune da lettura in punta di naso
  const gx = at[0] + 89; const gy = at[1] + 26;
  p.line(GOLD[0], [[gx - 4, gy + 1], [gx - 13, gy + 1], [gx - 16, gy - 1]]);
  for (const x of [gx, gx + 9]) {
    part(p, (q) => q.ellipse(GOLD[1], x, gy + 1, 4.2, 3.6).rect(GOLD[2], x - 4, gy - 2, 9, 1));
    p.ellipse('#a8d0e0', x, gy + 1, 2.8, 2.2).rect('#e8f8ff', x - 2, gy, 2, 1).dot('#ffffff', x - 2, gy + 1);
  }
  p.rect(GOLD[2], gx + 4, gy - 1, 2, 1);
  part(p, (q) => q.line(WOOD[1], [[162, 84], [162, 116]], 4).line(WOOD[2], [[161, 85], [161, 115]]).poly(WOOD[1], [[153, 119], [162, 113], [171, 119]]).poly(WOOD[0], [[148, 80], [176, 71], [178, 76], [150, 86]]));
  part(p, (q) => q.poly('#3c5684', [[145, 68], [148, 79], [162, 78], [176, 71], [178, 58], [163, 68]]).poly(PAPER, [[146, 65], [154, 66], [161, 70], [161, 77], [148, 76]]).poly('#fffdf2', [[163, 70], [169, 63], [176, 57], [175, 70], [163, 77]]));
  for (const [a, b] of [[[149, 68], [158, 71]], [[149, 71], [158, 74]], [[165, 70], [173, 64]], [[165, 73], [173, 67]]] as const) p.line('#8a7a68', [a, b]);
  // punti interrogativi sopra la testa
  for (const [x, y, c] of [[158, 30, '#fbe9a0'], [171, 43, '#d0a860']] as const) part(p, (q) => sketch(q, x, y, { c }, ['.cccc.', 'cc..cc', '....cc', '...cc.', '..cc..', '..cc..', '......', '..cc..']));
  // pile in primo piano e pagine dappertutto
  pile(p, 208, 126, 3, 7); pile(p, 30, 128, 4, 8);
  for (const [x, y, a] of [[60, 118, 0.4], [86, 126, -0.3], [132, 121, 0.9], [150, 128, -0.6], [186, 122, 0.2], [112, 136, 1.4], [72, 142, -0.9], [170, 142, 0.6], [220, 138, -0.2], [14, 140, 0.8]] as const) sheet(p, x, y, a, 0.55);
  for (const [x, y, a] of [[62, 34, 0.5], [24, 30, -0.7], [196, 46, 0.8], [190, 86, -0.4], [24, 76, -0.5]] as const) sheet(p, x, y, a);
  // un libro scartato, aperto a faccia in giù, con le carte sparse attorno
  part(p, (q) => q.poly('#5c4278', [[118, 116], [128, 108], [131, 111], [141, 108], [146, 117], [136, 113], [131, 115], [126, 112]]).line('#8464a0', [[120, 115], [128, 109]]).line(PAPER, [[123, 116], [128, 114]]).line(PAPER, [[136, 115], [143, 118]]));
  // ragnatela nell'angolo: la ricerca dura da un po'
  for (const [x, y] of [[238, 26], [228, 30], [218, 24], [214, 12], [210, 0]] as const) p.line('#8a84a4', [[239, 0], [x, y]]);
  for (const k of [0.35, 0.65, 0.95]) p.line('#8a84a4', ([[238, 26], [228, 30], [218, 24], [214, 12], [210, 0]] as const).map(([x, y]) => [239 + (x - 239) * k, y * k] as const));
  // buio agli angoli
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
    const d = Math.hypot((x - 118) / 150, (y - 66) / 108);
    if (d > 0.72) p.dot(mix(p.get(x, y)!, '#0e0a1c', d > 0.95 || (d > 0.86 && (x + y) % 2) ? 0.45 : 0.22), x, y);
  }
  return p;
}

export function drawEndings(): Record<EndingId, Pix> {
  return { combattere: drawLastPage(), trattare: drawAuthor(), ingannare: drawSequel() };
}
