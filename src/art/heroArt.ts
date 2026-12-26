import type { OutfitId } from '../core/heroState';
import type { HeroId } from '../data/heroes';
import { INK, Pix, type Point, type Ramp } from './pixels';
import { STEEL } from './shared';
import { heroesWithImported } from './withImported';

type Joint = readonly [x: number, y: number, radius: number];

/** Disegna una parte su una tela a sé, la contorna e la posa sulla figura: così le parti sovrapposte restano staccate. */
function part(p: Pix, draw: (q: Pix) => void): void {
  const q = new Pix(p.w, p.h);
  draw(q);
  q.outline().each((c, x, y) => p.dot(c, x, y));
}
/** Arto che cambia spessore da un giunto all'altro, con luce da in alto a sinistra. */
function tube(p: Pix, [dark, mid, light]: Ramp, joints: readonly Joint[]): void {
  const pass = (c: string, shift: number, size: (r: number) => number): void => {
    for (let i = 0; i + 1 < joints.length; i += 1) {
      const [x1, y1, r1] = joints[i]!; const [x2, y2, r2] = joints[i + 1]!;
      const steps = Math.ceil(Math.hypot(x2 - x1, y2 - y1) * 2);
      for (let s = 0; s <= steps; s += 1) {
        const t = s / steps; const r = r1 + (r2 - r1) * t;
        p.ellipse(c, x1 + (x2 - x1) * t - r * shift, y1 + (y2 - y1) * t - r * shift, size(r), size(r));
      }
    }
  };
  pass(dark, 0, (r) => r); pass(mid, 0.22, (r) => r * 0.78); pass(light, 0.5, (r) => Math.max(0.5, r * 0.28));
}
/** Posa un disegno scritto a caratteri: ogni lettera è un colore, il punto è vuoto. */
function stamp(p: Pix, x: number, y: number, colors: Readonly<Record<string, string>>, rows: readonly string[]): void {
  rows.forEach((row, j) => [...row].forEach((ch, i) => { const c = colors[ch]; if (c) p.dot(c, x + i, y + j); }));
}
/** Stivale con la punta verso destra; `x` è il tallone. */
function boot(p: Pix, [dark, mid, light]: Ramp, x: number, top: number): void {
  p.poly(mid, [[x, top], [x + 7, top], [x + 6, 55], [x + 9, 57], [x + 11, 59], [x + 11, 61], [x, 61], [x + 1, 56]]);
  p.poly(dark, [[x + 5, top], [x + 7, top], [x + 6, 55], [x + 9, 57], [x + 11, 59], [x + 11, 60], [x + 7, 60], [x + 4, 56]]);
  p.line(light, [[x + 1, top + 1], [x + 1, 55]]).line(light, [[x + 5, 57], [x + 7, 58]]).rect(dark, x, 60, 11, 1);
}
/** Fuoco a lingue: `x`,`y` è il palmo che lo regge. */
/** Vortice di fuoco che gira sopra la mano; `turn` 1 o -1 è il verso. */
function vortex(p: Pix, x: number, y: number, r: number, turn: 1 | -1): void {
  const [red, orange, yellow] = ['#c8402f', '#f2a541', '#fbe9a0'];
  const spiral = (from: number, to: number, grow: number): Point[] => Array.from({ length: 25 }, (_, i) => {
    const t = from + ((to - from) * i) / 24; const a = -Math.PI / 2 + turn * t * Math.PI * 2; const k = (r + grow) * (1 - t * 0.55);
    return [x + Math.cos(a) * k * 1.1, y + Math.sin(a) * k] as const;
  });
  // Lingue che si staccano verso l'alto, scie, cuore
  p.poly(red, [[x - turn * r, y], [x - turn * (r + 2), y - r - 4], [x - turn * (r - 2), y - r - 1], [x - turn, y - r - 7], [x + turn * 3, y - r + 1], [x, y]]);
  p.line(orange, [[x - turn * (r - 1), y - r + 1], [x - turn, y - r - 3]], 1.6);
  p.ellipse(red, x, y, r, r - 0.5);
  p.line(red, spiral(0, 1.1, 1), 3.4).line(orange, spiral(0.05, 1.4, 0), 2.2).line(yellow, spiral(0.3, 1.5, -0.4));
}
/** Brace stretta in cima al bastone. */
function ember(p: Pix, x: number, y: number): void {
  p.poly('#c8402f', [[x - 2, y], [x - 1, y - 6], [x + 2, y - 2], [x + 3, y], [x + 1, y + 3], [x - 1, y + 3]]).ellipse('#f2a541', x, y, 1.6, 2).rect('#fbe9a0', x, y, 1, 2);
}
function bolt(p: Pix, outer: string, inner: string, points: readonly Point[]): void { p.line(outer, points, 2.4).line(inner, points); }

/** La tutina da fantino di Esau: rosso in tinta unita, attillato, nella posa del disegno col cappotto. */
function jockeyBody(p: Pix, skin: Ramp): void {
  const red: Ramp = ['#8c2a3a', '#c8402f', '#e0644a'];
  const boots: Ramp = ['#33222c', '#5c3f3c', '#7e5a4c'];
  const [dark, mid, light] = red;
  // Gambe aderenti: coscia piena, ginocchio e caviglia stretti
  part(p, (q) => { tube(q, red, [[30, 40, 4.6], [26, 47, 3.2], [24.5, 50, 3.4], [23.5, 55, 2.2]]); boot(q, boots, 20, 53); });
  part(p, (q) => { tube(q, red, [[35, 40, 4.6], [39, 47, 3.2], [40, 50, 3.4], [39.5, 55, 2.2]]); boot(q, boots, 36, 53); });
  // Collo nudo
  part(p, (q) => q.poly(skin[1], [[29, 17], [37, 17], [36, 24], [30, 24]]).poly(skin[0], [[34, 19], [37, 17], [36, 24], [34, 24]]));
  // Busto: spalle larghe che scendono a V sui fianchi stretti
  part(p, (q) => {
    q.poly(mid, [[29, 21], [33, 23], [37, 21], [43, 23], [45, 27], [41, 30], [39, 36], [39, 42], [36, 44], [33, 42], [30, 44], [27, 42], [27, 36], [25, 30], [21, 27], [23, 23]]);
    q.poly(dark, [[43, 23], [45, 27], [41, 30], [39, 36], [39, 42], [36, 44], [37, 36], [39, 30]]);
    q.line(light, [[28, 22], [24, 24], [23, 26]]).line(light, [[26, 27], [30, 27]]).line(light, [[28, 32], [29, 40]]);
    q.line(dark, [[27, 30], [31, 30]]).line(dark, [[35, 30], [39, 30]]).line(dark, [[33, 26], [33, 35]]);
  });
  // Braccio alto che lancia e braccio basso con il palmo in su, maniche fino al polso
  part(p, (q) => tube(q, red, [[42, 25, 3.6], [46, 28, 2.8], [50, 31, 2.6], [52, 26, 2.8], [53, 21, 1.8]]));
  part(p, (q) => tube(q, skin, [[53, 20, 2], [53, 17, 2.4]]));
  p.line(skin[1], [[51, 16], [49, 13]]).line(skin[2], [[53, 15], [53, 11]]).line(skin[1], [[55, 16], [57, 13]]);
  part(p, (q) => tube(q, red, [[23, 25, 3.6], [19, 29, 2.8], [15, 34, 2.6], [15, 38, 2.8], [14.5, 42, 1.8]]));
  part(p, (q) => tube(q, skin, [[14, 43, 2], [13, 46, 2.4]]));
  p.line(skin[1], [[12, 47], [10, 50]]).line(skin[2], [[14, 48], [14, 51]]).line(skin[1], [[16, 47], [18, 49]]);
  // Colletto della tutina
  part(p, (q) => q.line(mid, [[29, 22], [33, 24], [37, 22]], 2));
}

/** `fantino`: la tutina rossa al posto di cappotto e foulard. Posa, mani, testa e magia sono le stesse. */
function drawEsau(armed: boolean, outfit?: OutfitId): Pix {
  const p = new Pix(64, 64);
  const coat: Ramp = ['#2b1f2b', '#46333f', '#6d5260']; const hair = ['#1f1b38', '#332d58'] as const;
  const skin: Ramp = ['#43368f', '#6a5acd', '#9a8cf2']; const wool = ['#a89680', '#e2d5bd'] as const;
  const pants: Ramp = [hair[0], hair[1], hair[1]];
  const violet = '#7a4cff'; const glow = '#ecdcff'; const gold = '#e0ae48';
  const shirt = ['#1b3a4c', '#2d5c70'] as const; const horn: Ramp = [hair[0], '#5b5078', '#9285b2']; const metal = STEEL[1];
  // Pelo: una fascia liscia con pochi ciuffi chiari
  const curls = (q: Pix, from: Point, to: Point, n: number): void => {
    q.line(wool[0], [from, to], 3.6);
    for (let k = 0.5; k < n; k += 2) q.rect(wool[1], from[0] + ((to[0] - from[0]) * k) / n - 1, from[1] + ((to[1] - from[1]) * k) / n - 1, 2, 1);
  };
  if (outfit) jockeyBody(p, skin);
  else {
    // Interno del cappotto, gambe, busto
    part(p, (q) => q.poly(coat[0], [[23, 26], [42, 26], [47, 54], [17, 54]]));
    part(p, (q) => { tube(q, pants, [[29, 41, 4.5], [25, 48, 3.8]]); boot(q, coat, 20, 47); });
    part(p, (q) => { tube(q, pants, [[35, 41, 4.5], [39, 48, 3.8]]); boot(q, coat, 36, 47); });
    for (const x of [20, 36]) { // risvolto e lacci degli stivali alti
      p.rect(coat[2], x, 47, 7, 1);
      for (const y of [50, 53]) p.dot(wool[0], x + 2, y).dot(wool[0], x + 3, y + 1).dot(wool[0], x + 4, y);
    }
    part(p, (q) => {
      q.poly(shirt[1], [[26, 22], [40, 22], [39, 43], [27, 43]]).poly(shirt[0], [[36, 22], [40, 22], [39, 43], [35, 43]]);
      q.rect(coat[2], 27, 38, 12, 2).rect(metal, 32, 37, 3, 4).rect(coat[0], 33, 38, 1, 2);
    });
    // Falde del cappotto, mosse, con il bordo di pelo riccio
    part(p, (q) => {
      q.poly(coat[1], [[21, 23], [28, 22], [27, 40], [23, 57], [19, 55], [16, 57], [11, 54], [16, 47], [19, 38]]).line(coat[2], [[21, 27], [20, 38], [16, 48], [13, 53]]).line(coat[0], [[24, 30], [23, 42], [19, 54]]).line(coat[0], [[20, 42], [16, 54]]);
      curls(q, [27, 25], [26, 40], 7); curls(q, [26, 42], [22, 56], 6);
    });
    part(p, (q) => {
      q.poly(coat[1], [[39, 22], [44, 23], [45, 38], [49, 47], [54, 54], [49, 57], [46, 55], [43, 57], [40, 40]]).poly(coat[0], [[43, 24], [44, 23], [45, 38], [49, 47], [54, 54], [49, 57], [46, 48], [43, 40]]).line(coat[2], [[46, 46], [49, 54]]);
      curls(q, [39, 25], [40, 40], 7); curls(q, [40, 42], [44, 56], 6);
      for (const [x, y] of [[43, 33], [44, 40], [46, 47]] as const) q.dot(metal, x, y - 1).dot(metal, x - 1, y).dot(metal, x + 1, y).dot(metal, x, y + 1).dot(coat[0], x, y);
    });
    // Braccia: una alta che lancia, una bassa con il palmo in su
    part(p, (q) => tube(q, coat, [[43, 26, 4], [50, 31, 3.6], [53, 24, 3.4]]));
    part(p, (q) => tube(q, skin, [[53, 20, 2], [53, 17, 2.4]]));
    part(p, (q) => { curls(q, [50, 22], [56, 22], 3); });
    p.line(skin[1], [[51, 16], [49, 13]]).line(skin[2], [[53, 15], [53, 11]]).line(skin[1], [[55, 16], [57, 13]]);
    part(p, (q) => tube(q, coat, [[22, 26, 4], [15, 34, 3.8], [15, 40, 3.2]]));
    part(p, (q) => tube(q, skin, [[14, 43, 2], [13, 46, 2.4]]));
    part(p, (q) => curls(q, [12, 41], [18, 41], 3));
    p.line(skin[1], [[12, 47], [10, 50]]).line(skin[2], [[14, 48], [14, 51]]).line(skin[1], [[16, 47], [18, 49]]);
    // Collo di pelo e foulard
    part(p, (q) => { q.line(wool[0], [[24, 27], [28, 24]], 3).line(wool[0], [[38, 24], [42, 27]], 3); curls(q, [22, 25], [29, 21], 4); curls(q, [37, 21], [44, 25], 4); curls(q, [23, 28], [27, 26], 2); curls(q, [39, 26], [43, 28], 2); });
    part(p, (q) => q.poly('#8c2a2e', [[27, 18], [40, 18], [41, 22], [35, 30], [28, 23]]).line('#c8484a', [[28, 20], [33, 22], [39, 20]]).line('#c8484a', [[30, 24], [34, 26]]));
    p.dot(gold, 35, 31).rect('#c8484a', 35, 32, 1, 2); // ciondolo
  }
  // Corna grandi e ricurve, con gli anelli; la destra ha la punta d'oro lavorata. Poi la testa
  part(p, (q) => {
    tube(q, horn, [[29, 10, 2.6], [23, 9, 2.4], [20, 5, 1.8], [21, 1, 0.7]]);
    for (const l of [[[26, 8], [26, 12]], [[23, 8], [22, 11]], [[21, 6], [19, 8]], [[21, 4], [18, 4]]] as const) q.line(horn[0], l);
  });
  part(p, (q) => {
    tube(q, horn, [[37, 10, 2.6], [43, 9, 2.4], [46, 6, 2]]);
    for (const l of [[[40, 8], [40, 12]], [[43, 8], [44, 11]]] as const) q.line(horn[0], l);
    tube(q, ['#a8762c', gold, wool[1]], [[46, 6, 2.1], [46, 3, 1.5], [44, 0, 0.7]]);
    q.line('#a8762c', [[44, 6], [48, 7]]).dot('#a8762c', 46, 4);
  });
  part(p, (q) => stamp(q, 25, 2, { a: skin[0], b: skin[1], c: skin[2], h: hair[0], H: hair[1], j: skin[0], k: INK, e: glow }, [
    '.......H........',
    '...H..HH..HH....',
    '...HH.HHHHHH.H..',
    '....HHHjjHHHHH..',
    '.HHHHjjHHHHHHHH.',
    '..HjHHHHjjHHHhh.',
    '.HHHHHjjHHHHHHh.',
    'HHHHHjHHHHHhHHhh',
    '.HHhHHHHHhhbbHhh',
    '..HhHHHhbbccbHh.',
    'a.hbcckkbbbkkb..',
    'baahbbeeebbeee..',
    '.baabcbeebcbea..',
    '..aabccbbbcaab..',
    '...abbbbbbbbb...',
    '...aabbaaab.....',
    '....aabbbbb.....',
    '.....aaaaa......',
  ]));
  // Magia, senza contorno
  bolt(p, violet, glow, [[53, 13], [50, 9], [54, 6], [52, 2]]); bolt(p, violet, glow, [[57, 13], [59, 9], [58, 6]]);
  if (armed) { // il teschio delle maledizioni, piccolo e sospeso accanto alla mano
    part(p, (q) => stamp(q, 1, 45, { a: '#8c8474', b: wool[0], c: wool[1], k: '#1b1430', v: '#b48cff' }, [
      '..cccc..', '.cccccb.', 'cccccccb', 'ckkcckkb', 'ckvccvkb', 'cckcckca', '.cckkcb.', '..cbcb..', '..a.a...']));
    p.line(violet, [[11, 51], [9, 55], [5, 56], [2, 58]]).line(violet, [[10, 45], [8, 42], [4, 42]]).dot(glow, 9, 55).dot(glow, 4, 57).dot(glow, 8, 42).dot(violet, 7, 59);
  } else bolt(p, violet, glow, [[9, 51], [6, 54], [10, 56], [7, 60]]);
  if (!armed) p.dot(violet, 8, 45);
  return p;
}

// Figure da battaglia 64x64, rivolte a destra, piedi intorno a y=60. I nemici vengono specchiati nella scena.
/** Disegni da codice, da cui si esportano i PNG. `armed`: con l'oggetto personale ritrovato. */
export const DRAWN_HEROES: Record<HeroId, (armed?: boolean) => Pix> = {
  esau: (armed = false) => drawEsau(armed),
  sigrid(armed = false) {
    const p = new Pix(64, 64);
    const skin: Ramp = ['#b06f58', '#e0a386', '#f8cfb2']; const hair: Ramp = ['#17121f', '#2b2338', '#575082'];
    const hide: Ramp = ['#3a2622', '#64443a', '#92705a']; const pelt: Ramp = [hide[2], '#ab9a92', '#ddd2ca'];
    const paint = STEEL[2]; const gold = '#d9a441';
    // Chioma lunga e mossa, a ciocche, con riflessi di cielo notturno
    part(p, (q) => {
      const lock: Ramp = [hair[0], hair[1], hair[1]];
      q.poly(hair[1], [[27, 5], [36, 6], [32, 24], [25, 36], [17, 36], [12, 28], [14, 13]]);
      tube(q, lock, [[27, 24, 3.6], [21, 31, 3.6], [20, 38, 2.8], [16, 43, 1.8], [16, 48, 0.6]]);
      tube(q, lock, [[24, 24, 3.6], [17, 30, 3.2], [13, 36, 2.4], [9, 38, 1.6], [7, 43, 0.6]]);
      tube(q, lock, [[26, 18, 4], [17, 23, 3.8], [12, 29, 3], [7, 31, 2], [4, 36, 0.6]]);
      tube(q, lock, [[27, 12, 4], [18, 16, 4], [12, 22, 3.4], [6, 22, 2], [2, 26, 0.6]]);
      tube(q, lock, [[29, 7, 3.8], [20, 9, 3.6], [13, 14, 3], [8, 13, 1.8], [4, 16, 0.6]]);
      for (const l of [[[25, 14], [18, 19], [13, 25], [7, 25]], [[25, 21], [18, 26], [14, 32]], [[23, 29], [19, 34], [17, 41]]] as const) q.line(hair[0], l);
      for (const l of [[[26, 6], [20, 8], [15, 11]], [[13, 13], [8, 13]], [[23, 12], [17, 15], [12, 20]], [[9, 21], [5, 22]], [[22, 19], [16, 22], [12, 27]], [[8, 30], [5, 33]], [[19, 30], [18, 34]], [[17, 39], [15, 43]]] as const) q.line(hair[2], l);
    });
    // Gambe lunghe e forti, ben piantate
    part(p, (q) => { tube(q, skin, [[28, 41, 4.8], [23, 47, 4.2], [22, 54, 3]]); boot(q, hide, 18, 51); });
    part(p, (q) => { tube(q, skin, [[37, 41, 4.8], [42, 47, 4.2], [43, 54, 3]]); boot(q, hide, 40, 51); });
    for (const x of [18, 40]) part(p, (q) => {
      q.rect(pelt[1], x - 1, 51, 9, 2).rect(pelt[0], x + 5, 51, 3, 2);
      for (let i = 0; i < 4; i += 1) q.dot(pelt[2], x + i * 2 - 1, 51).dot(pelt[0], x + i * 2, 53);
    });
    // Addome scoperto, tonico
    part(p, (q) => {
      q.poly(skin[1], [[25, 20], [42, 20], [40, 30], [41, 38], [25, 38], [27, 30]]).poly(skin[0], [[38, 28], [40, 30], [41, 38], [37, 38]]);
      q.line(skin[2], [[28, 30], [27, 36]]).line(skin[0], [[33, 30], [33, 33]]).dot(skin[0], 33, 35).line(skin[2], [[30, 31], [30, 34]]).dot(skin[0], 36, 32).dot(skin[0], 30, 36);
    });
    // Top di cuoio con cuciture e allacciatura: Sigrid ha una corporatura prosperosa
    part(p, (q) => {
      q.poly(hide[1], [[25, 19], [29, 21], [33, 23], [38, 21], [42, 19], [46, 24], [47, 28], [45, 32], [40, 34], [36, 33], [34, 31], [31, 33], [27, 34], [23, 32], [21, 28], [22, 24]]);
      q.poly(hide[0], [[43, 21], [46, 24], [47, 28], [45, 32], [40, 34], [36, 33], [41, 31], [44, 27]]).line(hide[0], [[23, 31], [27, 33], [31, 32], [33, 29], [33, 24]]);
      q.line(hide[2], [[25, 20], [29, 22], [33, 24], [38, 22], [41, 20]]).line(hide[2], [[24, 26], [26, 24], [29, 24]]).line(hide[2], [[37, 26], [39, 25], [41, 25]]).dot(pelt[1], 32, 26).dot(pelt[1], 34, 27).dot(pelt[1], 32, 28).dot(pelt[1], 34, 29);
    });
    // Gonna corta di pelliccia e cuoio, cintura borchiata
    part(p, (q) => {
      q.poly(pelt[1], [[25, 38], [41, 38], [45, 43], [43, 47], [41, 44], [39, 48], [36, 45], [34, 49], [31, 45], [28, 48], [26, 45], [23, 47], [21, 44]]);
      q.poly(hide[1], [[30, 38], [37, 38], [37, 43], [34, 47], [30, 43]]).line(hide[0], [[36, 40], [36, 43], [34, 46]]).line(hide[2], [[31, 40], [31, 43]]);
      for (const [a, b] of [[[27, 41], [25, 45]], [[29, 42], [28, 47]], [[38, 41], [39, 47]], [[41, 41], [43, 46]], [[43, 41], [44, 43]]] as const) q.line(pelt[0], [a, b]);
      for (const [a, b] of [[[26, 40], [23, 44]], [[28, 41], [27, 44]], [[39, 40], [41, 43]]] as const) q.line(pelt[2], [a, b]);
      q.rect(hide[0], 25, 36, 17, 3).line(hide[2], [[25, 36], [40, 36]]).rect(gold, 32, 36, 3, 3);
      for (const x of [27, 29, 37, 39]) q.dot(gold, x, 37);
    });
    // Braccio avanti, pugno in guardia
    part(p, (q) => { tube(q, skin, [[43, 24, 4.6], [49, 31, 4.2], [53, 26, 3.2]]); q.line(paint, [[45, 30], [49, 26]]).line(paint, [[47, 32], [51, 28]]); });
    part(p, (q) => { tube(q, hide, [[52, 27, 3.4], [55, 20, 2.8]]); q.line(pelt[1], [[50, 25], [55, 27]]).line(pelt[1], [[56, 23], [51, 26]]).line(pelt[1], [[53, 20], [57, 23]]); });
    // Braccio indietro, caricato
    part(p, (q) => { tube(q, skin, [[22, 24, 4.6], [14, 30, 4.4], [15, 37, 3.3]]); q.line(paint, [[14, 26], [18, 31]]).line(paint, [[11, 28], [15, 33]]); });
    part(p, (q) => { tube(q, hide, [[15, 36, 3.4], [20, 41, 2.8]]); q.line(pelt[1], [[17, 34], [13, 37]]).line(pelt[1], [[13, 37], [18, 39]]).line(pelt[1], [[19, 37], [16, 41]]); });
    if (armed) part(p, (q) => { // Artiglio: lama larga e ricurva, elsa fasciata di pelliccia
      q.line(pelt[1], [[14, 45], [27, 40]], 3).line(pelt[2], [[14, 44], [26, 39]]).ellipse(gold, 13, 45, 1.6, 1.6);
      q.poly(STEEL[1], [[29, 37], [38, 36], [47, 36], [54, 32], [60, 25], [60, 32], [55, 39], [48, 43], [38, 43], [30, 42]]);
      q.poly(STEEL[0], [[30, 40], [38, 40], [48, 40], [55, 35], [60, 29], [60, 32], [55, 39], [48, 43], [38, 43], [30, 42]]).line(STEEL[2], [[30, 37], [38, 36], [47, 36], [54, 32], [59, 26]]);
      q.line(gold, [[27, 35], [30, 44]], 2);
    });
    for (const [x, y] of [[53, 13], [20, 38]] as const) part(p, (q) => stamp(q, x, y, { a: skin[0], b: skin[1], c: skin[2] }, ['.ccbb.', 'cbabab', 'cbabab', 'bbbbba', 'bbaaba', '.bbba.']));
    // Collo e spallacci di pelliccia ispida
    part(p, (q) => q.poly(skin[1], [[30, 14], [37, 14], [38, 20], [34, 23], [28, 20]]).poly(skin[0], [[31, 15], [37, 15], [37, 18], [34, 18]]));
    for (const x of [15, 38]) part(p, (q) => {
      q.poly(pelt[1], [[x + 1, 24], [x, 21], [x + 3, 21], [x + 3, 18], [x + 6, 19], [x + 9, 17], [x + 10, 19], [x + 13, 20], [x + 12, 23], [x + 14, 26], [x + 11, 25], [x + 10, 29], [x + 8, 25], [x + 6, 29], [x + 4, 25], [x + 1, 28]]);
      for (const [a, b, c, d] of [[3, 24, 2, 26], [6, 23, 6, 27], [10, 22, 10, 27], [12, 21, 11, 24], [8, 21, 8, 24]] as const) q.line(pelt[0], [[x + a, b], [x + c, d]]);
      for (const [a, b, c, d] of [[4, 20, 2, 23], [7, 20, 5, 24], [10, 19, 9, 21]] as const) q.line(pelt[2], [[x + a, b], [x + c, d]]);
    });
    // Testa alta, sguardo fiero
    part(p, (q) => {
      tube(q, hair, [[28, 11, 2.2], [26, 17, 2.2], [28, 22, 1.8], [25, 28, 0.8]]);
      stamp(q, 26, 2, { a: skin[0], b: skin[1], c: skin[2], h: hair[0], H: hair[1], j: hair[2], k: INK, w: paint }, [
        '....HHHHHH....',
        '..HHHjjjHHHH..',
        '.HHjjHHHHHHHh.',
        '.HjHHHHHhhbhh.',
        'HHjHHhhbbbcch.',
        'HHHHhbbbbbccb.',
        'HjHhbkkkbbkkk.',
        'HHHhbbwkbbwk..',
        'hHhabwbbbbcbb.',
        'hHhabbwbbbcab.',
        '.Hhabbbbbbbb..',
        '.hHaabbbkkb...',
        '..hhaabbbbb...',
        '......aaaa....',
      ]);
    });
    return p;
  },
  ludo(armed = false) {
    const p = new Pix(64, 64);
    const skin: Ramp = ['#a06a4a', '#d9a07a', '#f5c8a2']; const hair: Ramp = ['#6b4a2c', '#a67a48', '#dcb076'];
    const cloth: Ramp = ['#191722', '#2a2936', '#434454']; const leather: Ramp = ['#2e1d18', '#523629', '#7c5742'];
    const scarf: Ramp = [cloth[2], '#53637c', '#7d8fa9'];
    // Coda della sciarpa al vento
    part(p, (q) => q.poly(scarf[1], [[27, 31], [26, 37], [18, 39], [13, 44], [11, 40], [5, 41], [11, 34], [19, 31]]).line(scarf[2], [[25, 32], [18, 33], [11, 38]]).line(scarf[0], [[25, 36], [18, 37], [14, 41]]));
    // Gambe corte, piegate
    part(p, (q) => { tube(q, cloth, [[29, 46, 4.2], [23, 50, 3.6], [22, 55, 2.8]]); boot(q, leather, 19, 53); });
    part(p, (q) => { tube(q, cloth, [[36, 46, 4.2], [43, 49, 3.8], [42, 55, 2.8]]); boot(q, leather, 39, 53); });
    // Dal busto in su, su una tela a parte per alzarlo sulle gambe
    const top = new Pix(64, 64);
    // Farsetto, tracolla, cintura
    part(top, (q) => {
      q.poly(cloth[1], [[24, 36], [42, 36], [41, 47], [43, 53], [36, 51], [33, 53], [29, 51], [23, 53], [25, 47]]).poly(cloth[0], [[37, 36], [42, 36], [41, 47], [43, 53], [37, 51]]);
      q.line(leather[1], [[26, 38], [39, 47]], 2.4).line(leather[2], [[27, 38], [38, 46]]).rect(leather[1], 25, 46, 16, 2).rect(leather[0], 36, 46, 5, 2).rect(STEEL[1], 32, 46, 2, 2);
      q.rect(leather[2], 27, 47, 3, 3).rect(leather[0], 27, 50, 3, 1);
    });
    // L'arco di Perin con la freccia di luce, oppure la lama curva; poi il braccio che li impugna
    if (armed) {
      part(top, (q) => q.line('#5a3a2c', [[44, 24], [51, 27], [55, 35], [54, 44], [55, 52], [51, 60], [44, 63]], 3).line('#a87048', [[45, 23], [51, 26], [54, 34], [53, 44], [54, 52], [50, 59]]).line('#e0ae48', [[52, 40], [52, 48]], 2));
      top.line('#a9c8e0', [[44, 25], [40, 44], [44, 62]]);
    } else part(top, (q) => {
      q.poly(STEEL[1], [[49, 40], [53, 38], [56, 33], [56, 27], [53, 21], [59, 25], [61, 31], [60, 37], [55, 42], [51, 43]]);
      q.line(STEEL[2], [[54, 22], [58, 26], [60, 31], [59, 36], [55, 41]]).line(STEEL[0], [[52, 39], [55, 35], [56, 31], [55, 26]]);
    });
    if (!armed) part(top, (q) => q.line(leather[1], [[46, 47], [50, 42]], 2.4).line(STEEL[0], [[48, 39], [53, 44]], 1));
    part(top, (q) => { tube(q, cloth, [[41, 39, 3.6], [43, 46, 3.2], [47, 46, 2.8]]); });
    part(top, (q) => { tube(q, leather, [[47, 45, 2.8], [49, 44, 2.6]]); q.rect(skin[1], 50, 43, 2, 1).rect(skin[1], 50, 45, 1, 1); });
    part(top, (q) => tube(q, cloth, [[25, 39, 3.6], [19, 43, 3.2], [21, 48, 2.8]]));
    part(top, (q) => { tube(q, leather, [[20, 47, 3], [23, 50, 2.8]]); q.line(leather[2], [[18, 49], [22, 46]]).rect(skin[1], 24, 51, 2, 1); });
    for (const x of [24, 42]) part(top, (q) => { q.ball(leather, x, 38, 4.4, 3.4).line(leather[0], [[x - 3, 39], [x + 3, 39]]); });
    part(top, (q) => q.poly(skin[1], [[28, 24], [28, 31], [24, 30], [20, 22], [24, 23]]).line(skin[0], [[23, 25], [26, 29]]).line(skin[2], [[21, 22], [26, 24]]));
    // Sciarpa e testa
    part(top, (q) => q.poly(scarf[1], [[26, 33], [42, 33], [44, 37], [38, 41], [29, 41], [24, 37]]).line(scarf[2], [[26, 36], [32, 38], [41, 36]]).line(scarf[0], [[28, 39], [34, 40], [41, 38]]));
    part(top, (q) => stamp(q, 24, 18, { a: skin[0], b: skin[1], c: skin[2], h: hair[0], H: hair[1], j: hair[2], k: INK, w: STEEL[2], i: cloth[0] }, [
      '.....hHHhHHHh....',
      '...HHjHHjHhHjHh..',
      '..HjjHhHjjHHjHhH.',
      '..HHhHjHhHhHHhHHh',
      '.HjHHjjhHjjHhjHh.',
      '.HHhHHHhHHHhHHhh.',
      '..hHhhbhhbbhhbh..',
      '...hhbccbbbbbbb..',
      '...ahckkkbbkkkb..',
      '..baabcwibbwib...',
      '..ababccbbcabb...',
      '..aahbbbbbcaab...',
      '...hHHbbbbbbbb...',
      '...hHjHbHHHHbh...',
      '....hHHHkkkHh....',
      '....hHHjHHHHh....',
      '.....hhHHHhh.....',
    ]));
    if (armed) top.line('#5b9ad0', [[36, 44], [61, 44]], 2.4).line('#eafaff', [[36, 44], [62, 44]]).line('#eafaff', [[59, 42], [62, 44], [59, 46]]);
    top.each((c, x, y) => p.dot(c, x, y - 3));
    return p;
  },
  axel(armed = false) {
    const p = new Pix(64, 64);
    const skin: Ramp = ['#b07a60', '#e6b594', '#fbdcc2']; const hair: Ramp = ['#7a1a1c', '#c4342b', '#f06a4e'];
    const coat: Ramp = ['#17131f', '#2b2436', '#4c4260']; const gold = '#d9a441';
    // Capelli lunghi e sciolti: la massa cade sulla schiena, appena mossa
    part(p, (q) => {
      q.poly(hair[1], [[29, 4], [22, 6], [18, 10], [16, 16], [14, 21], [12, 25], [16, 24], [18, 30], [25, 32], [32, 20]]);
      q.line(hair[0], [[20, 14], [18, 19], [16, 23]]).line(hair[2], [[21, 8], [18, 13], [15, 21]]);
    });
    // Falda posteriore, gambe, falde anteriori
    part(p, (q) => q.poly(coat[0], [[24, 36], [42, 36], [50, 56], [14, 56]]));
    part(p, (q) => { tube(q, coat, [[30, 42, 4], [27, 50, 3.4], [26, 55, 3]]); boot(q, coat, 23, 52); });
    part(p, (q) => { tube(q, coat, [[35, 42, 4], [39, 49, 3.6], [39, 55, 3]]); boot(q, coat, 36, 52); });
    part(p, (q) => q.poly(coat[1], [[24, 23], [42, 23], [40, 42], [26, 42]]).poly(coat[0], [[31, 23], [37, 23], [35, 42], [32, 42]]).line(gold, [[30, 25], [33, 34], [33, 42]]).line(gold, [[38, 25], [34, 34]]));
    part(p, (q) => q.poly(coat[1], [[25, 40], [32, 40], [28, 57], [21, 55], [9, 59], [18, 48]]).line(coat[2], [[25, 43], [20, 49], [13, 56]]).line(coat[0], [[28, 43], [24, 54]]).line(gold, [[31, 41], [28, 56], [21, 55], [10, 58]]));
    part(p, (q) => q.poly(coat[1], [[35, 40], [41, 40], [47, 48], [55, 58], [46, 55], [41, 57]]).poly(coat[0], [[40, 41], [47, 48], [55, 58], [46, 55]]).line(gold, [[35, 41], [40, 56], [46, 55], [54, 58]]));
    part(p, (q) => q.rect(coat[2], 25, 38, 16, 3).rect(coat[0], 25, 40, 16, 1).poly(gold, [[33, 36], [36, 39], [33, 43], [30, 39]]).dot(skin[2], 32, 39));
    // Braccia aperte
    part(p, (q) => { tube(q, coat, [[43, 27, 4], [49, 34, 3.6], [54, 36, 2.8]]); q.line(gold, [[52, 33], [51, 38]]); });
    part(p, (q) => { tube(q, coat, [[23, 27, 4], [15, 34, 3.6], [11, 40, 2.8]]); q.line(gold, [[10, 36], [15, 39]]); });
    // Spallacci e bavero alto
    part(p, (q) => q.poly(coat[1], [[28, 22], [16, 22], [14, 30], [19, 32], [27, 30]]).line(coat[2], [[26, 23], [18, 23]]).line(gold, [[16, 22], [14, 29], [19, 31], [26, 29]]));
    part(p, (q) => q.poly(coat[1], [[39, 22], [49, 22], [51, 30], [46, 32], [40, 30]]).line(coat[2], [[40, 23], [47, 23]]).line(gold, [[49, 22], [50, 29], [46, 31], [40, 29]]));
    part(p, (q) => q.poly(skin[0], [[30, 17], [37, 17], [37, 23], [34, 26], [30, 23]]));
    part(p, (q) => q.poly(coat[1], [[22, 14], [28, 19], [33, 27], [30, 32], [24, 25]]).line(gold, [[22, 14], [24, 25], [30, 31]]).line(coat[2], [[24, 17], [28, 23]]));
    part(p, (q) => q.poly(coat[1], [[44, 15], [39, 19], [35, 27], [37, 32], [42, 25]]).line(gold, [[43, 16], [42, 24], [37, 31]]));
    // Ciocche davanti alla spalla
    part(p, (q) => {
      q.poly(hair[1], [[25, 8], [21, 11], [19, 18], [18, 25], [18, 31], [20, 30], [21, 35], [23, 31], [25, 33], [25, 25], [27, 17]]);
      q.line(hair[0], [[24, 13], [21, 21], [21, 32]]).line(hair[0], [[26, 16], [24, 24], [24, 30]]).line(hair[2], [[23, 11], [20, 18], [19, 25], [19, 28]]).line(hair[2], [[24, 17], [23, 23], [22, 29]]);
    });
    // Spilla a drago
    part(p, (q) => stamp(q, 38, 23, { g: gold, l: skin[2], d: '#94621f' }, ['..g...g.', '.ggg.ggg', 'glg.ggdg', '..ggggd.', '.g.ggd..', '..gg.g..', '.....gg.']));
    part(p, (q) => stamp(q, 25, 4, { a: skin[0], b: skin[1], c: skin[2], h: hair[0], H: hair[1], j: hair[2], k: INK, r: '#d8705a', E: '#c8402f', Y: '#fbe9a0' }, [
      '.....HHjjHH.....',
      '...HHjjHHjHHH...',
      '..HHjHHjHHHHhH..',
      '.HHjHHHHHHhcbbH.',
      '.HjHHHhbbrrcbbb.',
      '.HHHhbbrbccrbbb.',
      '.HHhbbrkkkbbkkk.',
      '.HHhabrYEbbYEb..',
      '.hHbabrbbbbcabb.',
      '.hHaabbrrbbca...',
      '..Hhabbbbbbaa...',
      '..Hhabbbkkkb....',
      '...h.abbbbbb....',
      '.....aabbbb.....',
      '......aaaa......',
    ]));
    // Nessuno stacco tra la testa e le ciocche: i capelli sono sciolti
    p.line(hair[1], [[27, 5], [25, 7], [25, 13]]).line(hair[0], [[25, 11], [25, 15]]).dot(hair[1], 26, 6).dot(hair[1], 24, 8).dot(hair[1], 24, 9).dot(hair[0], 26, 15);
    // Mani aperte sotto il fuoco
    vortex(p, 7, 34, 5.5, 1);
    if (armed) { // bastone annerito, con la brace viva in cima
      part(p, (q) => q.limb(['#1b1420', '#4a3640', '#80626a'], [[57, 61], [56, 40], [58, 22]], 3.4).line('#4a3640', [[58, 22], [54, 18], [56, 11]], 2).line('#4a3640', [[58, 22], [62, 18], [61, 12]], 2));
      ember(p, 58, 16);
    } else vortex(p, 56, 30, 4.5, -1);
    for (const [x, y] of [[53, 35], [4, 40]] as const) part(p, (q) => stamp(q, x, y, { m: coat[1], l: coat[2], d: coat[0] }, ['l.....l', 'lmlmlmd', '.mmmdd.', '..mdd..']));
    return p;
  },
};

/** Disegni da codice con un vestito diverso, per nome di texture: `fight-<nome>` e `fight-<nome>-armed`. */
export const DRAWN_OUTFITS: Record<'esau-fantino', (armed?: boolean) => Pix> = {
  'esau-fantino': (armed = false) => drawEsau(armed, 'fantino'),
};

/** Quelli del gioco: le immagini importate, se ci sono, preparate da tools/derive-heroes.py. */
export const HERO_ART = heroesWithImported(DRAWN_HEROES);
export const OUTFIT_ART = heroesWithImported(DRAWN_OUTFITS);
