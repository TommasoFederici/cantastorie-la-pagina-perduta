import type { HeroId } from '../data/heroes';
import { INK, Pix, type Point, type Ramp } from './pixels';
import { STEEL } from './shared';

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
function fire(p: Pix, x: number, y: number): void {
  const [red, orange, yellow] = ['#c8402f', '#f2a541', '#fbe9a0'];
  p.poly(red, [[x - 5, y - 2], [x - 6, y - 8], [x - 3, y - 6], [x - 1, y - 15], [x + 2, y - 8], [x + 4, y - 11], [x + 5, y - 3], [x + 2, y + 1], [x - 3, y + 1]]);
  p.poly(orange, [[x - 4, y - 2], [x - 3, y - 5], [x - 1, y - 10], [x + 1, y - 5], [x + 3, y - 7], [x + 4, y - 2], [x + 1, y + 1], [x - 2, y + 1]]);
  p.poly(yellow, [[x - 2, y - 2], [x, y - 6], [x + 2, y - 2], [x + 1, y], [x - 1, y]]);
}
function bolt(p: Pix, outer: string, inner: string, points: readonly Point[]): void { p.line(outer, points, 2.4).line(inner, points); }

// Figure da battaglia 64x64, rivolte a destra, piedi intorno a y=60. I nemici vengono specchiati nella scena.
/** `armed`: con l'oggetto personale ritrovato. */
export const HERO_ART: Record<HeroId, (armed?: boolean) => Pix> = {
  esau(armed = false) {
    const p = new Pix(64, 64);
    const coat: Ramp = ['#2b1f2b', '#46333f', '#6d5260']; const hair = ['#1f1b38', '#332d58'] as const;
    const skin: Ramp = ['#43368f', '#6a5acd', '#9a8cf2']; const wool = ['#a89680', '#e2d5bd'] as const;
    const pants: Ramp = [hair[0], hair[1], hair[1]]; const fleece: Ramp = [coat[2], wool[0], wool[1]];
    const violet = '#7a4cff'; const glow = '#ecdcff'; const gold = '#e0ae48';
    // Interno del cappotto, gambe, busto
    part(p, (q) => q.poly(coat[0], [[23, 26], [42, 26], [47, 54], [17, 54]]));
    part(p, (q) => { tube(q, pants, [[29, 41, 4.5], [25, 49, 3.6], [23, 54, 3.2]]); boot(q, coat, 20, 50); });
    part(p, (q) => { tube(q, pants, [[35, 41, 4.5], [39, 48, 3.8], [39, 54, 3.2]]); boot(q, coat, 36, 50); });
    part(p, (q) => q.poly(hair[1], [[26, 22], [40, 22], [39, 43], [27, 43]]).poly(hair[0], [[36, 22], [40, 22], [39, 43], [35, 43]])
      .rect(coat[2], 27, 39, 12, 2).rect(gold, 32, 39, 3, 2));
    // Falde del cappotto con il bordo di pelo
    part(p, (q) => {
      q.poly(coat[1], [[21, 23], [28, 22], [27, 40], [23, 57], [14, 55], [19, 38]]).line(coat[2], [[21, 27], [20, 38], [16, 53]]).line(coat[0], [[24, 30], [23, 42], [20, 55]]);
      q.line(wool[0], [[28, 24], [27, 40], [23, 56]], 3.2);
      for (let y = 25; y < 57; y += 2) q.dot(wool[1], 27 - Math.max(0, y - 40) * 0.25 - (y % 4 === 1 ? 1 : 0), y);
    });
    part(p, (q) => {
      q.poly(coat[1], [[39, 22], [44, 23], [45, 38], [51, 55], [43, 57], [40, 40]]).poly(coat[0], [[43, 24], [44, 23], [45, 38], [51, 55], [47, 56], [43, 40]]);
      q.line(wool[0], [[39, 24], [40, 40], [43, 56]], 3.2);
      for (let y = 25; y < 57; y += 2) q.dot(wool[1], 39 + Math.max(0, y - 40) * 0.22 - (y % 4 === 1 ? 1 : 0), y);
    });
    // Braccia: una alta che lancia, una bassa con il palmo in su
    part(p, (q) => tube(q, coat, [[43, 26, 4], [50, 31, 3.6], [53, 24, 3.4]]));
    part(p, (q) => tube(q, skin, [[53, 20, 2], [53, 17, 2.4]]));
    part(p, (q) => { tube(q, fleece, [[51, 22, 2.6], [55, 22, 2.6]]); });
    p.line(skin[1], [[51, 16], [49, 13]]).line(skin[2], [[53, 15], [53, 11]]).line(skin[1], [[55, 16], [57, 13]]);
    part(p, (q) => tube(q, coat, [[22, 26, 4], [15, 34, 3.8], [15, 40, 3.2]]));
    part(p, (q) => tube(q, skin, [[14, 43, 2], [13, 46, 2.4]]));
    part(p, (q) => tube(q, fleece, [[13, 41, 2.6], [17, 41, 2.6]]));
    p.line(skin[1], [[12, 47], [10, 50]]).line(skin[2], [[14, 48], [14, 51]]).line(skin[1], [[16, 47], [18, 49]]);
    // Collo di pelo e foulard
    part(p, (q) => tube(q, fleece, [[24, 24, 3], [33, 21, 3], [42, 24, 3]]));
    part(p, (q) => q.poly('#8c2a2e', [[27, 18], [40, 18], [41, 22], [35, 30], [28, 23]]).line('#c8484a', [[28, 20], [33, 22], [39, 20]]).line('#c8484a', [[30, 24], [34, 26]]));
    // Corna, poi testa
    part(p, (q) => q.line(hair[1], [[28, 9], [24, 6], [23, 3]], 2.6).dot(hair[1], 24, 1).line(skin[0], [[25, 6], [23, 3]]));
    part(p, (q) => q.line(hair[1], [[38, 9], [42, 7]], 2.8).line(gold, [[42, 6], [43, 3]], 2).dot(wool[1], 42, 4).dot(gold, 43, 1));
    part(p, (q) => stamp(q, 25, 5, { a: skin[0], b: skin[1], c: skin[2], h: hair[0], H: hair[1], j: skin[0], k: INK, e: glow }, [
      '......HHHH......',
      '....HHjjHHHH....',
      '...HjjHHHHHHH...',
      '..HHjHHHHHhHHh..',
      '..HHHHHhHHhhHh..',
      '..HHhHbHhbbHbh..',
      '..HhbccbbhbbHb..',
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
    if (armed) { // il teschio delle maledizioni, sospeso sotto la mano
      part(p, (q) => stamp(q, 5, 48, { a: '#8c8474', b: '#c4bba4', c: '#ece5d0', k: '#1b1430', v: '#b48cff' }, [
        '...cccccb...', '..cccccccbb.', '.ccccccccbb.', '.ccccaccccbb', '.ckkkcckkkbb', '.ckvkcckvkba', '.ckkkcckkkba', '..ccckkccba.', '..bcccccba..', '..babababa..', '...cbcbcb...', '...a.a.a....']));
      p.line(violet, [[4, 50], [3, 46], [5, 43]]).line(violet, [[19, 52], [20, 49]]).dot(glow, 3, 45).dot(glow, 20, 48).dot(violet, 3, 57).dot(violet, 19, 58);
    } else bolt(p, violet, glow, [[9, 51], [6, 54], [10, 56], [7, 60]]);
    p.dot(violet, 8, 45).dot(violet, 48, 6);
    return p;
  },
  sigrid(armed = false) {
    const p = new Pix(64, 64);
    const skin: Ramp = ['#874e3a', '#c08060', '#e2aa84']; const hair: Ramp = ['#1c1622', '#33283a', '#5c4a60'];
    const hide: Ramp = ['#3d291f', '#654632', '#94704e']; const pelt: Ramp = ['#8c7c6a', '#c4b5a0', '#ece2d0'];
    const paint = '#f4f0fa';
    // Chioma lunga mossa dal vento
    part(p, (q) => {
      q.poly(hair[1], [[27, 5], [38, 8], [33, 30], [24, 34], [18, 28], [15, 31], [13, 27], [6, 30], [9, 25], [2, 24], [9, 19], [5, 16], [14, 14], [19, 8]]);
      q.poly(hair[1], [[24, 30], [21, 38], [16, 38], [18, 28]]);
      q.line(hair[0], [[27, 11], [18, 19], [8, 25]]).line(hair[0], [[26, 16], [20, 23], [14, 28]]);
      q.line(hair[2], [[24, 8], [17, 14], [8, 17]]).line(hair[2], [[24, 13], [17, 20], [6, 24]]).line(hair[2], [[26, 20], [18, 26]]);
    });
    // Gambe piantate
    part(p, (q) => { tube(q, skin, [[28, 42, 5], [22, 48, 4.4], [21, 54, 3.4]]); boot(q, hide, 17, 52); });
    part(p, (q) => { tube(q, skin, [[37, 42, 5], [43, 48, 4.4], [43, 54, 3.6]]); boot(q, hide, 40, 52); });
    for (const x of [17, 40]) part(p, (q) => { q.rect(pelt[1], x - 1, 53, 9, 2).rect(pelt[0], x + 5, 53, 3, 2); for (let i = 0; i < 4; i += 1) q.dot(pelt[2], x + i * 2 - 1, 53).dot(pelt[0], x + i * 2, 55); });
    // Tunica di cuoio e gonna di pelliccia
    part(p, (q) => {
      q.poly(hide[1], [[22, 23], [44, 23], [42, 33], [40, 42], [26, 42], [24, 33]]).poly(hide[0], [[38, 23], [44, 23], [42, 33], [40, 42], [36, 42], [38, 33]]);
      q.line(hide[2], [[24, 24], [26, 33], [27, 39]]).line(hide[0], [[33, 25], [33, 38]]);
      for (const y of [28, 32, 36]) q.line(hide[2], [[31, y], [35, y + 1]]);
    });
    part(p, (q) => {
      q.poly(pelt[1], [[25, 41], [41, 41], [44, 46], [42, 49], [39, 46], [37, 50], [34, 47], [31, 52], [29, 48], [26, 51], [24, 47], [21, 49], [21, 46]]);
      q.poly(pelt[0], [[37, 41], [41, 41], [44, 46], [42, 49], [39, 46]]);
      for (const [a, b] of [[[28, 43], [26, 49]], [[32, 43], [31, 50]], [[35, 43], [37, 48]]] as const) q.line(pelt[0], [a, b]);
      for (const [a, b] of [[[26, 43], [23, 47]], [[30, 43], [29, 47]], [[34, 43], [34, 46]]] as const) q.line(pelt[2], [a, b]);
      q.rect(hide[0], 25, 39, 16, 3).rect(pelt[2], 32, 39, 3, 3).line(hide[2], [[26, 39], [30, 39]]);
    });
    // Braccio avanti, pugno in guardia
    part(p, (q) => { tube(q, skin, [[43, 27, 5], [49, 34, 4.6], [53, 28, 3.6]]); q.line(paint, [[44, 32], [48, 28]]).line(paint, [[46, 34], [50, 30]]); });
    part(p, (q) => { tube(q, hide, [[52, 30, 3.8], [55, 24, 3.4]]); q.line(hide[2], [[50, 28], [55, 30]]).line(hide[2], [[52, 25], [57, 27]]); });
    // Braccio indietro, caricato
    part(p, (q) => { tube(q, skin, [[22, 27, 5], [13, 33, 4.8], [15, 40, 3.8]]); q.line(paint, [[14, 28], [18, 34]]).line(paint, [[11, 30], [15, 36]]); });
    part(p, (q) => { tube(q, hide, [[14, 39, 3.8], [21, 43, 3.4]]); q.line(hide[2], [[16, 37], [14, 42]]).line(hide[2], [[20, 39], [18, 44]]); });
    if (armed) part(p, (q) => { // Artiglio: lama larga e ricurva, tenuta bassa davanti a sé
      q.poly(STEEL[1], [[28, 43], [36, 42], [47, 44], [56, 40], [62, 32], [62, 42], [57, 50], [47, 54], [35, 51], [28, 48]]);
      q.poly(STEEL[0], [[28, 47], [36, 50], [47, 53], [57, 49], [62, 41], [57, 45], [47, 49], [36, 47]]).line(STEEL[2], [[29, 43], [37, 43], [47, 45], [57, 40], [61, 34]]).line(STEEL[2], [[34, 45], [46, 47]]);
      q.rect('#d9a441', 26, 39, 3, 12).rect('#f2d9a0', 26, 39, 1, 11).line(pelt[0], [[15, 43], [25, 45]], 3).line(pelt[2], [[15, 42], [24, 44]]).ellipse('#d9a441', 14, 42.5, 2, 2);
    });
    for (const [x, y] of [[53, 16], [21, 39]] as const) part(p, (q) => stamp(q, x, y, { a: skin[0], b: skin[1], c: skin[2] }, ['.ccbbb.', 'cbabab.', 'cbabaab', 'bbbbbba', 'bbaaaba', '.bbbba.', '..aaa..']));
    // Collo e spallacci di pelliccia
    part(p, (q) => q.poly(skin[1], [[29, 17], [37, 17], [38, 24], [33, 27], [28, 24]]).poly(skin[0], [[30, 18], [37, 18], [38, 24], [35, 23]]));
    for (const [x, w] of [[15, 1], [39, 0]] as const) part(p, (q) => {
      q.poly(pelt[1], [[x + 1, 25], [x + 4, 21], [x + 10, 21], [x + 13, 25], [x + 12, 29], [x + 10, 27], [x + 8, 31], [x + 6, 28], [x + 3, 31], [x + 2, 28], [x - w, 29]]);
      q.line(pelt[2], [[x + 4, 22], [x + 2, 26]]).line(pelt[2], [[x + 7, 22], [x + 6, 26]]).line(pelt[0], [[x + 11, 23], [x + 11, 27]]).line(pelt[0], [[x + 9, 25], [x + 8, 29]]).line(pelt[0], [[x + 4, 26], [x + 4, 29]]);
    });
    part(p, (q) => stamp(q, 25, 4, { a: skin[0], b: skin[1], c: skin[2], h: hair[0], H: hair[1], j: hair[2], k: INK, w: paint, g: hair[0] }, [
      '......HHHHHH....',
      '....HHHjjHHHh...',
      '...HHjjHHHHHhh..',
      '..HHjHHHHHhhbh..',
      '..HjHHHhhbccbb..',
      '.hHjHhbbbbcbbb..',
      '.hHHhbbbbbcbbb..',
      '.hHhbbkkkbbkkk..',
      '.hHhabbwgbbwg...',
      '.hHHabwcbbcwbb..',
      '.hHHabbwbbcaa...',
      '.hHHabbbbbbbb...',
      '..hHhabbkkkb....',
      '..hHhaabbbb.....',
      '..hHh.aaaa......',
      '..HHh...........',
      '..hHh...........',
      '...hh...........',
    ]));
    return p;
  },
  ludo(armed = false) {
    const p = new Pix(64, 64);
    const skin: Ramp = ['#a06a4a', '#d9a07a', '#f5c8a2']; const hair: Ramp = ['#6b4a2c', '#a67a48', '#dcb076'];
    const cloth: Ramp = ['#1e2430', '#343d4e', '#56637a']; const leather: Ramp = ['#38231d', '#644434', '#906a50'];
    // Coda della sciarpa al vento
    part(p, (q) => q.poly(cloth[1], [[27, 31], [26, 37], [18, 39], [13, 44], [11, 40], [5, 41], [11, 34], [19, 31]]).line(cloth[2], [[25, 32], [18, 33], [11, 38]]).line(cloth[0], [[25, 36], [18, 37], [14, 41]]));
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
    part(top, (q) => q.poly(skin[1], [[28, 24], [28, 32], [23, 30], [16, 21], [22, 24]]).line(skin[0], [[20, 24], [26, 30]]).line(skin[2], [[18, 22], [25, 25]]));
    // Sciarpa e testa
    part(top, (q) => q.poly(cloth[1], [[26, 33], [42, 33], [44, 37], [38, 41], [29, 41], [24, 37]]).line(cloth[2], [[26, 36], [32, 38], [41, 36]]).line(cloth[0], [[28, 39], [34, 40], [41, 38]]));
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
    // Capelli lunghi al vento
    part(p, (q) => {
      q.poly(hair[1], [[28, 4], [34, 8], [30, 20], [22, 23], [15, 28], [15, 23], [6, 26], [9, 20], [2, 20], [10, 14], [6, 11], [15, 10], [21, 6]]);
      q.line(hair[0], [[27, 11], [18, 16], [8, 19]]).line(hair[0], [[28, 16], [20, 20], [13, 24]]);
      q.line(hair[2], [[25, 7], [18, 11], [10, 12]]).line(hair[2], [[26, 13], [18, 18], [9, 23]]).line(hair[2], [[25, 19], [18, 24]]);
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
    // Spilla a drago
    stamp(p, 40, 25, { g: gold, l: skin[2] }, ['g..gg', 'gggl.', '.ggg.', 'g.g..', '.g...']);
    part(p, (q) => stamp(q, 25, 4, { a: skin[0], b: skin[1], c: skin[2], h: hair[0], H: hair[1], j: hair[2], k: INK, r: hair[1], E: '#c8402f', Y: '#fbe9a0' }, [
      '.....HHjjHH.....',
      '...HHjjHHjHHH...',
      '..HHjHHjHHHHhH..',
      '.HHjHHHHHHhcbbH.',
      '.HjHHHhhbccccbb.',
      '.HHHhhbbrccrbbb.',
      '.HHhbbbrcccbbbb.',
      '.HHhkkkbccbkkk..',
      '.hHaabYEbbYEb...',
      '.hHbabrccbcabb..',
      '.hHaabbrbbcaa...',
      '..Hhabbbrbbbb...',
      '...h.abbaaab....',
      '.....aabbbb.....',
      '......aaaa......',
    ]));
    // Mani aperte sotto il fuoco
    fire(p, 7, 39);
    if (armed) { // bastone annerito, con la brace viva in cima
      part(p, (q) => q.limb(['#1b1420', '#4a3640', '#80626a'], [[57, 61], [56, 40], [58, 22]], 3.4).line('#4a3640', [[58, 22], [53, 17], [54, 12]], 2).line('#4a3640', [[58, 22], [62, 17], [61, 12]], 2));
      fire(p, 57, 18);
    } else fire(p, 57, 34);
    for (const [x, y] of [[53, 35], [4, 40]] as const) part(p, (q) => stamp(q, x, y, { m: coat[1], l: coat[2], d: coat[0] }, ['l.....l', 'lmlmlmd', '.mmmdd.', '..mdd..']));
    return p;
  },
};
