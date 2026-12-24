import { drawDoor, drawRecruit } from '../art/bossArt';
import { Pix, type Point } from '../art/pixels';
import { DEPTH, GROUND, type FxPack, type MoveFx, type PutOptions, type Stage } from './stage';

const WHITE = '#ffffff';
/** Verdi del miasma, dal più scuro. */
const [MOSS, LEAF, LIME, PALE] = ['#2c5a2c', '#4e8c34', '#8cc63f', '#d2ee6a'];

/** Segno di taglio curvo: scoperto fino a `upto`, largo `fat` al centro. */
function streak(p: Pix, edge: string, [x1, y1]: Point, [x2, y2]: Point, bend: number, fat: number, upto: number): void {
  // Due passate: prima tutto il bordo, poi il filo bianco sopra.
  for (const [c, trim] of [[edge, -0.6], [WHITE, 0.8]] as const) for (let i = 0; i <= 80 * upto; i += 1) {
    const t = i / 80; const arc = Math.sin(t * Math.PI); const r = arc * fat - trim;
    if (r > 0) p.ellipse(c, x1 + (x2 - x1) * t + bend * arc, y1 + (y2 - y1) * t - bend * arc, r, r);
  }
}
/** `n` segni paralleli in un quadrato di lato `size`: si aprono, si completano, si assottigliano. */
const cuts = (n: number, size: number, fat: number, edge: string, bend: number) => (): Pix[] => [[0.55, 1], [1, 1], [1, 0.4]].map(([upto, thin]) => {
  const p = new Pix(size, size); const gap = size * 0.24;
  for (let i = 0; i < n; i += 1) {
    const d = (i - (n - 1) / 2) * gap; const m = n > 1 ? size * 0.2 : size * 0.12;
    streak(p, edge, [m + d * 0.7, m - d * 0.7], [size - m + d * 0.7, size - m - d * 0.7], bend, fat * thin!, upto!);
  }
  return p;
});

/** Stella d'impatto a otto punte, poi schegge. */
function star(): Pix[] {
  const burst = (r: number, inner: number): Point[] => Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2; const d = i % 2 ? inner : i % 4 ? r * 0.7 : r;
    return [20 + Math.cos(a) * d, 20 + Math.sin(a) * d] as const;
  });
  const first = new Pix(40, 40).poly('#f2a541', burst(12, 5)).poly('#fbe9a0', burst(8, 4)).ellipse(WHITE, 20, 20, 3, 3).outline();
  const full = new Pix(40, 40).poly('#f2a541', burst(18, 7)).poly('#fbe9a0', burst(13, 5)).ellipse(WHITE, 20, 20, 5, 5).outline();
  const bits = new Pix(40, 40);
  for (let i = 0; i < 8; i += 1) { const a = (i / 8) * Math.PI * 2; bits.line(i % 2 ? '#f2a541' : '#fbe9a0', [[20 + Math.cos(a) * 12, 20 + Math.sin(a) * 12], [20 + Math.cos(a) * 18, 20 + Math.sin(a) * 18]], 2); }
  return [first, full, bits];
}
/** Sbuffo tondo di grumi, per polvere e spore: tre fotogrammi che si allargano e si diradano. */
const puffs = (dark: string, mid: string, light: string) => (): Pix[] => [0, 1, 2].map((i) => {
  const p = new Pix(36, 30); const r = 4 + i * 4;
  for (let k = 0; k < 7; k += 1) { const a = (k / 7) * Math.PI * 2 + i * 0.4; p.ball([dark, mid, light], 18 + Math.cos(a) * r, 16 + Math.sin(a) * r * 0.6, 6 - i * 1.5, 5 - i * 1.3); }
  if (i < 2) p.ball([dark, mid, light], 18, 15, 7 - i * 2, 6 - i * 2);
  return p;
});
/** Forbici da sarta con le punte a destra: aperte, a metà, chiuse. */
const shears = (): Pix[] => [0.42, 0.22, 0.03].map((open) => {
  const p = new Pix(64, 52); const [cx, cy] = [26, 26];
  for (const [side, dark, light] of [[1, '#5b6478', '#98a3b8'], [-1, '#98a3b8', '#e2e8f2']] as const) {
    const layer = new Pix(64, 52); const [c, n] = [Math.cos(open * side), Math.sin(open * side)];
    const at = (along: number, off: number): Point => [cx + along * c - off * n, cy + along * n + off * c];
    layer.poly(dark, [at(-8, -2), at(4, -3.5), at(26, -2.5), at(35, side * 0.5), at(26, 2.5), at(4, 3.5), at(-8, 2)]).line(light, [at(-4, -side), at(30, -side)]);
    for (let i = 0; i <= 20; i += 1) { const a = (i / 10) * Math.PI; const [x, y] = at(-14 + Math.cos(a) * 6, -side * 5 + Math.sin(a) * 4); layer.ellipse(i > 10 ? light : dark, x, y, 1.6, 1.6); }
    layer.outline().each((ink, x, y) => p.dot(ink, x, y));
  }
  return p.ellipse('#e0a63c', cx, cy, 2, 2);
});
/** Ritagli di stoffa, uno per abito: verde, rosa, avorio. */
const scraps = (): Pix[] => ([['#4f8c34', '#b4e050'], ['#c4476a', '#ec8a9c'], ['#d3cab1', '#f3ecd6']] as const).map(([mid, light]) => new Pix(9, 9).poly(mid, [[1, 2], [7, 1], [6, 5], [8, 7], [3, 8]]).line(light, [[2, 3], [6, 2]]).outline());
/** Fischio: archi che si allargano verso destra. */
const whistle = (): Pix[] => [1, 2, 3].map((n) => {
  const p = new Pix(24, 24);
  for (let k = 0; k < n; k += 1) for (let a = -0.7; a <= 0.7; a += 0.08) p.dot(k === n - 1 ? WHITE : '#f6d674', 3 + Math.cos(a) * (6 + k * 5), 12 + Math.sin(a) * (6 + k * 5));
  return p.outline();
});
/** Tenda da camerino su un'asta, con le pieghe che si spostano. */
const curtain = (): Pix[] => [0, 1].map((sway) => {
  const p = new Pix(76, 82);
  for (let x = 5; x < 71; x += 1) {
    const wave = Math.sin(x * 0.55 + sway * 1.6); const c = wave > 0.45 ? '#8a4a72' : wave > -0.4 ? '#6a3560' : '#3a2145';
    p.rect(c, x, 5, 1, 72 + Math.round(wave * 1.4));
  }
  for (let x = 7; x < 70; x += 8) p.rect('#e0a63c', x, 5, 2, 2);
  p.rect('#e0a63c', 6, 70, 64, 1);
  p.outline();
  return p.rect('#563b3e', 1, 1, 74, 4).rect('#a88058', 1, 1, 74, 1).rect('#e0a63c', 1, 1, 2, 4).rect('#e0a63c', 73, 1, 2, 4);
});
const sheetOfPaper = (): Pix[] => [0, 1].map((i) => new Pix(11, 11).poly('#efe6cf', i ? [[2, 1], [10, 3], [8, 9], [1, 7]] : [[1, 3], [8, 1], [10, 8], [3, 10]])
  .line('#6f6a80', [[3, 4 + i], [8, 3 + i * 2]]).line('#6f6a80', [[3, 6 + i], [8, 5 + i * 2]]).outline());

/** Le due arcate di zanne: sopra e sotto. */
function jaws(): Pix[] {
  // Gengiva ad arco: i due canini lunghi ai lati, i denti corti in mezzo.
  const top = new Pix(34, 20);
  const arch = (x: number): number => 2 + ((x - 16.5) / 16) ** 2 * 6;
  for (const [x, len] of [[4, 11], [11, 4], [15, 4], [19, 4], [25, 11]] as const) top.poly('#efe6cf', [[x, arch(x) + 2], [x + 5, arch(x + 5) + 2], [x + 2.5, arch(x + 2.5) + 3 + len]]).line(WHITE, [[x + 1, arch(x) + 3], [x + 2, arch(x) + len]]);
  for (let x = 2; x <= 31; x += 1) top.rect('#a8324a', x, arch(x), 1, 3).dot('#e06070', x, arch(x));
  top.outline();
  const bottom = new Pix(34, 20);
  top.each((c, x, y) => bottom.dot(c, x, 19 - y));
  return [top, bottom];
}
/** Lo Spinello chiuso a palla: quattro fotogrammi, un quarto di passo tra una spina e l'altra. */
const roller = (): Pix[] => [0, 1, 2, 3].map((i) => {
  const p = new Pix(48, 48); const [spines, turn] = [7, (i / 4) * (Math.PI * 2 / 7)];
  for (let k = 0; k < spines; k += 1) {
    const a = (k / spines) * Math.PI * 2 + turn; const [c, n] = [Math.cos(a), Math.sin(a)];
    const at = (d: number, side = 0): Point => [24 + c * d - n * side, 24 + n * d + c * side];
    p.poly('#b9b965', [at(11, -5), at(21, -1), at(21, 1), at(11, 5)]).line('#eee9a8', [at(13, -1), at(18, -0.5)], 2);
  }
  p.ellipse('#1f3530', 24, 24, 14, 14).ball(['#335a3c', '#568444', '#8fb452'], 24, 24, 13, 13);
  for (let k = 0; k < 5; k += 1) { const a = (k / 5) * Math.PI * 2 + turn; const [x, y] = [24 + Math.cos(a) * 8, 24 + Math.sin(a) * 8]; p.line('#1f3530', [[x - 2, y], [x, y + 1], [x + 2, y]]); }
  return p.outline();
});
const rubble = (): Pix[] => [new Pix(8, 8).poly('#8d88a8', [[1, 3], [4, 1], [7, 4], [5, 7], [2, 6]]).dot('#d8d4e8', 3, 3).dot('#d8d4e8', 4, 2).outline()];
const bolt = (): Pix[] => [new Pix(22, 9).rect('#80594a', 3, 4, 14, 1).rect('#a87c5e', 3, 3, 14, 1).poly('#cfdcf0', [[15, 1], [21, 4], [15, 8]]).poly('#8fbf5c', [[1, 1], [7, 4], [1, 7]]).outline()];
const trail = (): Pix[] => [new Pix(46, 5).rect('#8fbf5c', 0, 2, 18, 1).rect('#d2ee6a', 14, 2, 18, 1).rect(WHITE, 28, 1, 18, 3)];

/** Radice che schiocca: la base è a sinistra, la punta si allunga fino a x 82. */
function whip(): Pix[] {
  // Arriccio, onda e schiocco: [lunghezza, ampiezza dell'onda, ricciolo].
  return [[30, 13, 1], [62, 10, 0.4], [80, 4, 0]].map(([len, wave, curl], i) => {
    const points: Point[] = Array.from({ length: 13 }, (_, k) => {
      const t = k / 12; const turn = curl! * t * t * 5;
      return [3 + len! * t - Math.sin(turn) * 8, 30 - Math.sin(t * Math.PI * 2) * wave! - (1 - Math.cos(turn)) * 7] as const;
    });
    const p = new Pix(96, 48); const tip = points[12]!;
    points.slice(1).forEach((point, k) => p.line('#6b4636', [points[k]!, point], Math.max(2, 6 - k * 0.4)));
    points.slice(1).forEach(([x, y], k) => p.line('#a87c5e', [[points[k]![0], points[k]![1] - 1], [x, y - 1]], Math.max(1, 3 - k * 0.3)));
    p.rect('#5c9440', 18, points[3]![1] + 2, 4, 2).rect('#8fbf5c', 19, points[3]![1] + 1, 3, 1).outline();
    if (i === 2) for (const [dx, dy] of [[5, -8], [10, 0], [5, 8]] as const) p.line(WHITE, [[tip[0] + dx * 0.4, tip[1] + dy * 0.4], [tip[0] + dx, tip[1] + dy]], 2);
    return p;
  });
}
const flask = (): Pix[] => {
  const up = new Pix(15, 15).ball([LEAF, LIME, PALE], 7, 9, 5, 4.6).rect('#cfdcf0', 6, 2, 3, 3).rect('#80594a', 5, 1, 5, 2).outline();
  // Quattro quarti di giro.
  return [0, 1, 2, 3].map((turns) => {
    const p = new Pix(15, 15);
    up.each((c, x, y) => { let [u, v] = [x, y]; for (let i = 0; i < turns; i += 1) [u, v] = [14 - v, u]; p.dot(c, u, v); });
    return p;
  });
};
const shards = (): Pix[] => [3, 7].map((r) => {
  const p = new Pix(26, 26);
  for (let i = 0; i < 7; i += 1) { const a = (i / 7) * Math.PI * 2; const [x, y] = [13 + Math.cos(a) * r, 13 + Math.sin(a) * r]; p.poly(i % 2 ? '#cfdcf0' : LIME, [[x - 2, y], [x + 1, y - 3], [x + 2, y + 2]]); }
  return p.outline();
});

/** Tralci che spuntano sotto i piedi e cingono: tre altezze. */
const vines = (dark: string, mid: string, light: string, thorn?: string) => (): Pix[] => [0, 1, 2].map((i) => {
  const p = new Pix(52, 52); const ramp = [dark, mid, light] as const;
  const stem = (points: readonly Point[], thick: number): void => {
    p.limb(ramp, points, thick);
    if (thorn) points.slice(1).forEach(([x, y], k) => { const [a, b] = points[k]!; const [mx, my] = [(a + x) / 2, (b + y) / 2]; p.poly(thorn, [[mx - 2, my - 1], [mx + (k % 2 ? 6 : -6), my - 5], [mx + 2, my + 2]]); });
  };
  for (const x of [8, 22, 36, 44]) p.ellipse('#54433a', x, 50, 5, 2);
  if (i === 0) for (const [x, lean] of [[9, -3], [22, 3], [36, -3], [44, 3]] as const) stem([[x, 50], [x + lean, 42], [x, 37]], 4);
  if (i === 1) for (const [x, lean] of [[9, -6], [22, 5], [36, -5], [44, 6]] as const) stem([[x, 50], [x + lean, 38], [x - lean * 0.5, 28], [x + lean * 0.3, 21]], 4.5);
  if (i === 2) {
    stem([[8, 50], [3, 34], [10, 20], [20, 14]], 4.5); stem([[44, 50], [49, 32], [42, 16], [33, 11]], 4.5);
    stem([[22, 50], [30, 42], [45, 37]], 4); stem([[5, 40], [18, 37], [34, 29], [47, 24]], 4); stem([[6, 22], [20, 27], [36, 20], [44, 18]], 3.5);
  }
  return p.outline();
});

const ball = (): Pix[] => [new Pix(13, 13).ball(['#8d88a8', '#d8d4e8', WHITE], 6, 6, 5, 5).line('#8d88a8', [[2, 5], [10, 9]]).line('#8d88a8', [[4, 10], [9, 2]]).outline()];
/** Ragnatela che si apre: raggi e due o tre giri di filo, con l'ombra sotto perché si legga. */
function web(): Pix[] {
  return [11, 18, 25].map((r) => {
    const p = new Pix(54, 54);
    const at = (i: number, d: number): Point => [27 + Math.cos((i / 8) * Math.PI * 2 + 0.2) * d, 27 + Math.sin((i / 8) * Math.PI * 2 + 0.2) * d];
    for (const [c, off] of [['#6f6a80', 1], [WHITE, 0]] as const) for (let i = 0; i < 8; i += 1) {
      p.line(c, [[27, 27 + off], [at(i, r)[0], at(i, r)[1] + off]]);
      for (const k of [0.45, 0.72, 0.95]) { const [ax, ay] = at(i, r * k); const [bx, by] = at(i + 1, r * k); const [mx, my] = at(i + 0.5, r * k * 0.8); p.line(c, [[ax, ay + off], [mx, my + off], [bx, by + off]]); }
    }
    return p;
  });
}
/** Prediche al volo: un «BLA» su un fumetto e una pagina fitta. */
function words(): Pix[] {
  const bla = new Pix(19, 11).ellipse('#efe6cf', 9, 5, 9, 5);
  ['##..#....#.', '#.#.#...#.#', '##..#...###', '#.#.#...#.#', '##..###.#.#'].forEach((row, y) => { [...row].forEach((c, x) => { if (c === '#') bla.dot('#140e20', 4 + x, 3 + y); }); });
  const page = new Pix(19, 11).rect('#efe6cf', 4, 1, 11, 9).rect('#b9ad90', 9, 1, 1, 9);
  for (const y of [3, 5, 7]) page.rect('#140e20', 5, y, 3, 1).rect('#140e20', 11, y, 3, 1);
  return [bla.outline(), page.outline()];
}
/** «LINFA!» a lettere grandi. */
function cry(): Pix[] {
  const p = new Pix(46, 16);
  ['#...#.#..#.###..#..#', '#...#.##.#.#...#.#.#', '#...#.#.##.##..###.#', '#...#.#..#.#...#.#..', '###.#.#..#.#...#.#.#']
    .forEach((row, y) => { [...row].forEach((c, x) => { if (c === '#') p.rect(y < 2 ? '#fbe9a0' : '#f2a541', 3 + x * 2, 3 + y * 2, 2, 2); }); });
  return [p.outline()];
}
/** Aureola storta: intera, più luminosa, in pezzi. */
function halo(): Pix[] {
  return [0, 1, 2].map((n) => {
    const p = new Pix(30, 16);
    for (let i = 0; i < 90; i += 1) {
      const a = (i / 90) * Math.PI * 2;
      // In pezzi: quattro archi che si allontanano dal centro.
      if (n === 2 && i % 22 > 12) continue;
      const r = n === 2 ? 1.15 : 1;
      p.rect(Math.sin(a) > 0 ? '#fbe9a0' : '#f2a541', 14 + Math.cos(a) * 11 * r, 7 + Math.sin(a) * 4 * r, 2, 2);
    }
    if (n === 1) p.rect(WHITE, 6, 9, 4, 1).rect(WHITE, 18, 10, 3, 1);
    return p.outline();
  });
}
/** Il soffio: nuvole di quattro verdi, sempre più grandi. */
function miasma(): Pix[] {
  return [6, 11, 17, 24].map((r, i) => {
    const p = new Pix(56, 56);
    const lumps: Point[] = Array.from({ length: 7 }, (_, k) => { const a = (k / 7) * Math.PI * 2 + i * 0.5; return [28 + Math.cos(a) * r * 0.68, 28 + Math.sin(a) * r * 0.6] as const; });
    for (const [x, y] of lumps) p.ellipse(MOSS, x, y, r * 0.42, r * 0.4);
    p.ellipse(MOSS, 28, 28, r * 0.75, r * 0.7);
    for (const [x, y] of lumps) p.ellipse(LEAF, x - 1, y - 1.5, r * 0.34, r * 0.32);
    p.ellipse(LEAF, 27, 27, r * 0.7, r * 0.62);
    // Luce d'insieme in alto a sinistra, con pochi riccioli.
    p.ellipse(LIME, 28 - r * 0.22, 28 - r * 0.28, r * 0.48, r * 0.34).ellipse(LIME, 28 + r * 0.3, 28 - r * 0.05, r * 0.24, r * 0.18);
    p.ellipse(PALE, 28 - r * 0.34, 28 - r * 0.42, r * 0.22, r * 0.13).ellipse(MOSS, 28 + r * 0.12, 28 + r * 0.3, r * 0.3, r * 0.1);
    return p;
  });
}

const missed = (s: Stage): boolean => s.result === 'miss';
/** Fa partire i fotogrammi e poi toglie il disegno, senza aspettare. */
function flash(s: Stage, sheet: string, x: number, y: number, list: readonly number[], ms: number, options?: PutOptions): void {
  void s.frames(s.put(sheet, x, y, options), list, ms, false);
}
/** Gocce o fogli che saltano via dal colpo. */
function scatter(s: Stage, sheet: string, x: number, y: number): void {
  for (const [dx, dy] of [[-20, -18], [-6, -28], [12, -24], [22, -8], [-24, 0]] as const) {
    const bit = s.put(sheet, x, y);
    void s.move(bit, { x: x + dx, y: y + dy }, 170, 'Quad.easeOut').then(() => s.move(bit, { y: y + dy + 22, alpha: 0 }, 180, 'Quad.easeIn'));
  }
}
/** Dove colpisce una mossa a contatto: sul bersaglio, o nel vuoto davanti a lui. */
const reach = (s: Stage): number => s.to.x - s.way * (missed(s) ? 30 : 6);

/** Chi manca si ferma prima, così il colpo cade nel vuoto e non addosso a lui. */
const lunge = (s: Stage, gap: number, ms: number): Promise<void> => s.dash(gap + (missed(s) ? 22 : 0), ms);

/** Scatto e taglio. `step`: chi è troppo grosso per correre fa solo un passo. */
const claw = (sheet: string, { gap = 40, step = 0, dy = 0 } = {}): MoveFx => ({ async play(s) {
  if (step) await s.move(s.user, { x: s.user.x + s.way * step }, 130, 'Back.easeIn'); else await lunge(s, gap, 130);
  const x = reach(s);
  const mark = s.put(sheet, x, s.to.y + dy);
  await s.frames(mark, [0], 60);
  void s.frames(mark, [1, 1, 2], 70, false);
  if (s.result === 'crit') void s.wait(70).then(() => flash(s, sheet, x + s.way * 7, s.to.y + dy + 7, [1, 2], 80));
  await s.wait(40);
} });

/** Scatto e botta: stella, polvere e, se serve, gocce o fogli. */
const bonk = ({ gap = 40, bits = '', dy = 0, lean = 0 } = {}): MoveFx => ({ async play(s) {
  // Il colpo cade dall'alto: piccolo caricamento e scatto.
  await s.move(s.user, { x: s.user.x - s.way * 6, y: s.user.y - 8 }, 90, 'Quad.easeOut');
  void s.move(s.user, { y: GROUND }, 120, 'Quad.easeIn');
  await lunge(s, gap, 120);
  // Chi ha un'arma lunga ci si piega sopra.
  if (lean) void s.move(s.user, { angle: lean * s.way }, 70, 'Quad.easeIn').then(() => s.wait(260)).then(() => s.move(s.user, { angle: 0 }, 140));
  if (missed(s)) { flash(s, 'foes-dust', reach(s), GROUND - 8, [0, 1, 2], 80, { still: true }); return; }
  const x = s.to.x - s.way * 6; const y = s.to.y + dy;
  const hit = s.put('foes-star', x, y, { still: true });
  if (s.result === 'crit') hit.setScale(1.3);
  await s.frames(hit, [0], 40);
  void s.frames(hit, [1, 1, 2], 60, false);
  flash(s, 'foes-dust', s.to.x, GROUND - 7, [0, 1, 2], 90, { still: true });
  if (bits) scatter(s, bits, x, y);
  await s.wait(20);
} });

/** Abiti di Madama Cocciniglia, nell'ordine in cui li cambia. */
const WARDROBE = ['fight-cocciniglia', 'fight-cocciniglia-rovo', 'fight-cocciniglia-ossa'];
/** Le forbici arrivano aperte e si chiudono sul bersaglio: volano ritagli dell'abito che indossa. */
const snip: MoveFx = { async play(s) {
  const y = s.to.y - 2;
  const blades = s.put('foes-shears', s.user.x - s.way * 20, y, { alpha: 0 });
  void s.move(blades, { alpha: 1 }, 70);
  void lunge(s, 54, 200);
  await s.move(blades, { x: reach(s) - s.way * 14 }, 200, 'Quad.easeIn');
  await s.frames(blades, [0, 1], 45);
  blades.setFrame(2);
  void s.wait(200).then(() => s.move(blades, { alpha: 0 }, 120));
  if (missed(s)) return;
  flash(s, 'foes-knife', reach(s), y, [0, 1, 2], 60);
  const dress = Math.max(0, WARDROBE.indexOf(s.user.texture.key));
  for (const [dx, up] of [[-20, 16], [-7, 26], [9, 22], [20, 12]] as const) {
    const scrap = s.put('foes-scraps', s.to.x, y, { frame: dress });
    void s.move(scrap, { x: s.to.x + dx, angle: dx * 9 }, 480, 'Sine.easeOut');
    void s.move(scrap, { y: y - up }, 190, 'Quad.easeOut').then(() => s.move(scrap, { y: GROUND - 4 }, 290, 'Quad.easeIn'));
  }
} };
/** La tenda scorre davanti a lei, vola qualche ritaglio e dietro compare l'abito nuovo. */
const change: MoveFx = { async play(s) {
  const [x, y] = [s.user.x, GROUND - 34];
  const drape = s.put('foes-curtain', x - s.way * 110, y, { still: true });
  await s.move(drape, { x }, 260, 'Quad.easeOut');
  const worn = Math.max(0, WARDROBE.indexOf(s.user.texture.key)); const next = (worn + 1) % WARDROBE.length;
  s.user.setTexture(WARDROBE[next]!);
  for (const [i, dx] of [-26, 14, -10, 28].entries()) void s.wait(i * 90).then(async () => {
    const scrap = s.put('foes-scraps', x + dx / 3, y - 30, { frame: i % 2 ? next : worn, back: true });
    void s.move(scrap, { x: x + dx, angle: dx * 10 }, 420);
    await s.move(scrap, { y: y - 50 }, 180, 'Quad.easeOut');
    await s.move(scrap, { y: y - 20, alpha: 0 }, 240, 'Quad.easeIn');
  });
  await s.frames(drape, [1, 0, 1, 0, 1], 95);
  await s.move(drape, { x: x - s.way * 110 }, 260, 'Quad.easeIn');
} };

/** Gli ordini di Broumotto cominciano tutti col fischietto. */
const whistled = (then: (s: Stage) => Promise<void>): MoveFx => ({ async play(s) {
  void s.move(s.user, { angle: -4 * s.way }, 90).then(() => s.move(s.user, { angle: 0 }, 160));
  flash(s, 'foes-whistle', s.user.x + s.way * 30, GROUND - 46, [0, 1, 2, 1, 2], 70);
  await s.wait(260);
  await then(s);
} });
/** Due novizi portano la porta in due, uno all'indietro, la piantano davanti a lui e scappano. */
const shieldUp: MoveFx = { async play(s) {
  const shielded = s.user.texture.key; const x = s.user.x;
  s.user.setTexture('fight-broumotto');
  await whistled(async () => {
    const away = x - s.way * 112; const spot = x + s.way * 22;
    const wood = s.put('foes-door', away, GROUND - 29);
    const crew = [20, -20].map((dx) => s.put('foes-recruit', away + s.way * dx, GROUND - 20));
    crew[0]!.toggleFlipX(); // il primo cammina all'indietro
    /** Corsa a saltelli. */
    const trot = async (who: typeof crew, goals: number[], hops: number, ms: number): Promise<void> => {
      const from = who.map(({ x: left, y }) => ({ x: left, y }));
      for (let hop = 1; hop <= hops; hop += 1) {
        await Promise.all(who.map((one, i) => {
          const { x: start, y } = from[i]!;
          void s.move(one, { y: y - 3 }, ms / 2).then(() => s.move(one, { y }, ms / 2 - 4));
          return s.move(one, { x: start + ((goals[i]! - start) * hop) / hops }, ms);
        }));
      }
    };
    await trot([wood, ...crew], [spot, spot + s.way * 20, spot - s.way * 20], 6, 90);
    await s.move(wood, { y: GROUND - 25 }, 70, 'Quad.easeIn');
    for (const dx of [-8, 8]) flash(s, 'foes-dust', spot + dx, GROUND - 5, [0, 1, 2], 80, { still: true });
    s.user.setTexture(shielded); wood.setVisible(false);
    await s.wait(140);
    crew[1]!.toggleFlipX();
    for (const one of crew) one.setDepth(DEPTH.back);
    await trot(crew, [away, away - s.way * 30], 6, 80);
  }).play(s);
} };
/** I tralci saltano via a pezzi; col fuoco i pezzi bruciano. */
const breakVines = (frame: 0 | 1): MoveFx => ({ async play(s) {
  const x = s.user.x;
  void s.move(s.user, { angle: -5 * s.way }, 80).then(() => s.move(s.user, { angle: 0 }, 200));
  for (const [dx, dy, out] of [[-14, 40, -26], [10, 44, 24], [-4, 52, -12], [18, 30, 30], [-20, 12, -30], [16, 8, 26], [2, 26, 8]] as const) {
    const bit = s.put('foes-twig', x + dx, GROUND - dy, { frame, angle: dx * 9 });
    void s.move(bit, { x: x + dx + out, y: GROUND - dy - 12, angle: dx * 9 + 120 }, 170, 'Quad.easeOut').then(async () => {
      await s.move(bit, { y: GROUND - 3, angle: dx * 9 + 240 }, 240, 'Quad.easeIn');
      await s.move(bit, { alpha: 0 }, 180);
    });
  }
  await s.wait(620);
} });
/** Canta: note e petali salgono, i tralci tornano su da terra. */
const rebloom: MoveFx = { async play(s) {
  const whole = s.user.texture.key; const x = s.user.x;
  s.user.setTexture('fight-gramigna-spoglia');
  await s.shade(0.35, 180);
  for (let i = 0; i < 4; i += 1) void s.wait(i * 130).then(async () => {
    const note = s.put('foes-note', x + s.way * 8, GROUND - 42, { still: true });
    await s.move(note, { x: x + s.way * (16 + i * 9), y: GROUND - 72 - (i % 2) * 12, alpha: 0.2 }, 620, 'Sine.easeOut');
    note.setVisible(false);
  });
  await s.wait(420);
  const wrap = s.put('foes-brambles', x, GROUND - 24);
  for (let i = 0; i < 10; i += 1) void s.wait(i * 45).then(async () => {
    const petal = s.put('foes-petal', x + ((i * 17) % 52) - 26, GROUND - 4, { still: true });
    await s.move(petal, { x: petal.x + (i % 2 ? 9 : -9), y: GROUND - 44 - (i % 4) * 8, angle: 200, alpha: 0 }, 620, 'Sine.easeOut');
  });
  await s.frames(wrap, [0, 1, 2], 140);
  s.user.setTexture(whole);
  await s.move(wrap, { alpha: 0 }, 260);
} };
/** La cura di fine turno: gocce di linfa risalgono lungo i rovi. */
const mend: MoveFx = { async play(s) {
  for (let i = 0; i < 5; i += 1) void s.wait(i * 50).then(async () => {
    const bead = s.put('foes-sap', s.user.x + [-18, 14, -8, 20, 2][i]!, GROUND - 6, { still: true }).setScale(0.7);
    await s.move(bead, { y: GROUND - 34 - (i % 3) * 7 }, 260, 'Quad.easeOut');
    await s.move(bead, { alpha: 0 }, 90);
  });
  await s.wait(430);
} };
/** Rincorsa e carica: le ruote alzano polvere e schegge fino al bersaglio. */
const charge: MoveFx = { async play(s) {
  await s.move(s.user, { x: s.user.x - s.way * 24, angle: -6 * s.way }, 260, 'Quad.easeOut');
  await s.wait(70);
  void s.move(s.user, { angle: 5 * s.way }, 120);
  const start = s.user.x;
  for (let i = 1; i < 6; i += 1) void s.wait(i * 45).then(() => flash(s, 'foes-dust', start + s.way * i * 17, GROUND - 6, [0, 1, 2], 90, { still: true }));
  await lunge(s, 42, 280);
  if (missed(s)) return;
  const x = s.to.x - s.way * 4; const y = s.to.y + 2;
  const hit = s.put('foes-star', x, y, { still: true }).setScale(s.result === 'crit' ? 2 : 1.6);
  void s.frames(hit, [0, 1, 1, 2], 60, false);
  scatter(s, 'foes-rubble', x, y + 8);
  await s.wait(30);
} };
/** Un sorso, con calma. */
const rest: MoveFx = { async play(s) {
  for (let i = 0; i < 2; i += 1) { await s.move(s.user, { angle: -5 * s.way }, 200, 'Sine.easeInOut'); await s.wait(140); await s.move(s.user, { angle: 0 }, 180, 'Sine.easeInOut'); }
} };

/** Lo Spinello si chiude a palla, rotola addosso al bersaglio e rimbalza indietro. */
const roll: MoveFx = { async play(s) {
  const start = s.user.x; const y = GROUND - 19;
  await s.move(s.user, { scaleY: 0.7, scaleX: 1.15 }, 110, 'Quad.easeOut');
  s.user.setAlpha(0);
  const ball = s.put('foes-roller', start, y, { still: true });
  // Gira nel verso in cui rotola: all'indietro i fotogrammi vanno al contrario.
  const spin = async (turns: number, ms: number, way: number): Promise<void> => {
    for (let i = 0; i < turns; i += 1) await s.frames(ball, [(((i * way) % 4) + 4) % 4], ms);
  };
  // Prende la rincorsa sul posto.
  void s.move(ball, { x: start - s.way * 8 }, 200, 'Quad.easeOut');
  void s.wait(60).then(() => flash(s, 'foes-dust', start - s.way * 18, GROUND - 6, [0, 1, 2], 70, { still: true }));
  await spin(5, 40, s.way);
  const end = missed(s) ? s.to.x - s.way * 34 : s.to.x - s.way * 16;
  void spin(9, 30, s.way);
  await s.move(ball, { x: end }, 270, 'Quad.easeIn');
  if (!missed(s)) {
    const hit = s.put('foes-star', s.to.x - s.way * 4, y - 4, { still: true });
    if (s.result === 'crit') hit.setScale(1.3);
    void s.frames(hit, [0, 1, 2], 60, false);
  }
  flash(s, 'foes-dust', end, GROUND - 6, [0, 1, 2], 80, { still: true });
  // Torna al suo posto rimbalzando, poi si riapre.
  const back = async (): Promise<void> => {
    void spin(9, 40, -s.way);
    void s.move(ball, { y: y - 16 }, 170, 'Quad.easeOut').then(() => s.move(ball, { y }, 170, 'Quad.easeIn'));
    await s.move(ball, { x: start }, 340);
    ball.setVisible(false);
    s.user.setScale(1).setAlpha(1);
  };
  void back();
  await s.wait(20);
} };

/** Salta e cala il piccone piegandosi in avanti: arco d'acciaio, scintille e sassi. */
const pick: MoveFx = { async play(s) {
  await s.move(s.user, { x: s.user.x - s.way * 6, angle: -14 * s.way }, 130, 'Quad.easeOut');
  void s.move(s.user, { y: GROUND - 18 }, 120, 'Quad.easeOut').then(() => s.move(s.user, { y: GROUND }, 90, 'Quad.easeIn'));
  await lunge(s, 48, 190);
  void s.move(s.user, { angle: 24 * s.way }, 80, 'Quad.easeIn').then(() => s.wait(260)).then(() => s.move(s.user, { angle: 0 }, 140));
  void s.frames(s.put('foes-sickle', reach(s), s.to.y - 2), [0, 1, 1, 2], 50, false);
  await s.wait(80);
  if (missed(s)) { flash(s, 'foes-dust', reach(s), GROUND - 8, [0, 1, 2], 80, { still: true }); scatter(s, 'foes-rubble', reach(s), GROUND - 8); return; }
  const hit = s.put('foes-star', s.to.x - s.way * 2, s.to.y + 4, { still: true });
  if (s.result === 'crit') hit.setScale(1.3);
  void s.frames(hit, [0, 1, 2], 60, false);
  scatter(s, 'foes-rubble', s.to.x - s.way * 4, s.to.y + 6);
  await s.wait(20);
} };

const bite: MoveFx = { async play(s) {
  await lunge(s, 46, 150);
  const x = reach(s);
  const top = s.put('foes-jaws', x, s.to.y - 24, { frame: 0, still: true });
  const bottom = s.put('foes-jaws', x, s.to.y + 24, { frame: 1, still: true });
  await s.wait(70);
  void s.move(top, { y: s.to.y - 8 }, 80, 'Quad.easeIn');
  await s.move(bottom, { y: s.to.y + 8 }, 80, 'Quad.easeIn');
  void s.wait(150).then(() => s.move([top, bottom], { alpha: 0 }, 120));
} };

const dart = (aimed: boolean): MoveFx => ({ async play(s) {
  const x = s.from.x + s.way * 22; const y = s.from.y + 6;
  if (aimed) {
    // Il luccichio di chi prende la mira.
    const glint = s.put('foes-star', x, y, { frame: 2, still: true }).setScale(0.6);
    await s.move(glint, { scaleX: 0.15, scaleY: 0.15 }, 130);
    glint.setVisible(false);
  }
  const end = missed(s) ? s.to.x + s.way * 90 : s.to.x - s.way * 8;
  const ms = (aimed ? 110 : 190) * (missed(s) ? 1.4 : 1);
  const shaft = s.put('foes-bolt', x, y);
  const tail = aimed ? s.put('foes-trail', x - s.way * 28, y, { alpha: 0.85 }) : undefined;
  if (tail) void s.move(tail, { x: end - s.way * 28 }, ms).then(() => s.move(tail, { alpha: 0 }, 120));
  await s.move(shaft, { x: end }, ms);
  void s.move(shaft, { alpha: 0 }, 140);
} });

/** Luccica la punta, poi il mirino scende sull'eroe e si stringe: da lì in poi lo tiene `auras.ts`. */
const takeAim: MoveFx = { async play(s) {
  const glint = s.put('foes-star', s.from.x + s.way * 22, s.from.y + 6, { frame: 2, still: true }).setScale(0.6);
  await s.move(glint, { scaleX: 0.15, scaleY: 0.15 }, 200);
  glint.setVisible(false);
  const sight = s.put('aura-aim', s.to.x + 34, s.to.y - 26, { alpha: 0, still: true }).setScale(1.7);
  void s.move(sight, { alpha: 1 }, 120);
  // Cerca, sbaglia di poco, si corregge.
  await s.move(sight, { x: s.to.x - 16, y: s.to.y + 10 }, 320, 'Sine.easeInOut');
  await s.move(sight, { x: s.to.x, y: s.to.y, scaleX: 1, scaleY: 1 }, 260, 'Back.easeOut');
  await s.frames(sight, [1, 0, 1, 0], 80);
} };

/** Si gonfia, trema e urla: la parola cresce e spinge indietro l'eroe. */
const fervour: MoveFx = { async play(s) {
  const [home, stand] = [s.user.x, s.target.x];
  await s.move(s.user, { scaleX: 1.1, scaleY: 1.12 }, 260, 'Quad.easeOut');
  const word = s.put('foes-cry', s.from.x + s.way * 20, s.from.y - 14, { still: true }).setScale(0.5);
  void s.move(word, { x: (s.from.x + s.to.x) / 2 + s.way * 13, y: s.from.y - 26, scaleX: 1.5, scaleY: 1.5 }, 420, 'Back.easeOut');
  void s.move(s.target, { x: stand + s.way * 9, angle: s.way * 5 }, 200, 'Quad.easeOut');
  for (let i = 0; i < 6; i += 1) {
    if (i % 2 === 0) { const ring = s.put('aura-shout', home - s.way * 2, GROUND - 46, { frame: 1, still: true }); void s.move(ring, { scaleX: 1.9, scaleY: 1.6, alpha: 0 }, 300); }
    await s.move(s.user, { x: home + (i % 2 ? -2 : 2) }, 80);
  }
  void s.move(word, { alpha: 0 }, 180);
  void s.move(s.target, { x: stand, angle: 0 }, 200);
  await s.move(s.user, { x: home, scaleX: 1, scaleY: 1 }, 200, 'Quad.easeIn');
} };
/** Resta solo uno sbuffo d'aria. */
const hoarse: MoveFx = { async play(s) {
  const puff = s.put('foes-dust', s.from.x + s.way * 14, GROUND - 40, { still: true });
  void s.move(puff, { x: s.from.x + s.way * 24, y: GROUND - 34 }, 420);
  await s.frames(puff, [0, 1, 2], 140, false);
} };

const lash: MoveFx = { async play(s) {
  // La punta del disegno sta 34 pixel a destra del centro.
  const lance = s.put('foes-whip', s.to.x - s.way * ((missed(s) ? 34 : 6) + 34), s.to.y + 2);
  await s.frames(lance, [0], 130);
  await s.frames(lance, [1], 70);
  lance.setFrame(2);
  await s.wait(40);
  void s.wait(130).then(() => s.move(lance, { alpha: 0 }, 110));
} };

const spores: MoveFx = { async play(s) {
  const x = s.from.x + s.way * 18; const end = s.to.x - s.way * (missed(s) ? 40 : 4);
  for (const [i, dy] of [-8, 7, -1].entries()) {
    const cloud = s.put('foes-spores', x, s.from.y, { still: true });
    void s.wait(i * 40).then(async () => {
      void s.move(cloud, { x: end, y: s.to.y + dy }, 220, 'Sine.easeOut');
      await s.frames(cloud, [0, 1], 110);
      await s.frames(cloud, [1, 2], 110);
      await s.move(cloud, { alpha: 0 }, 90);
    });
  }
  await s.wait(300);
} };

const vial: MoveFx = { async play(s) {
  const x = s.from.x + s.way * 16;
  const end = missed(s) ? s.to.x - s.way * 36 : s.to.x - s.way * 4;
  const floor = missed(s) ? GROUND - 8 : s.to.y - 4;
  const glass = s.put('foes-flask', x, s.from.y - 12);
  void s.frames(glass, [0, 1, 2, 3, 0, 1, 2, 3], 55);
  void s.move(glass, { x: end }, 420);
  await s.move(glass, { y: 30 }, 210, 'Quad.easeOut');
  await s.move(glass, { y: floor }, 210, 'Quad.easeIn');
  glass.setVisible(false);
  flash(s, 'foes-shards', end, floor, [0, 1], 80, { still: true });
  const fumes = s.put('foes-spores', end, floor, { still: true }).setScale(1.5);
  void s.frames(fumes, [0, 1, 1, 2], 80, false);
  await s.wait(60);
} };

/** Il veleno già in corpo ribolle: bolle viola che salgono addosso all'eroe. */
const surge: MoveFx = { async play(s) {
  [[-12, 14], [10, 6], [-4, -6], [12, -14]].forEach(([dx, dy], i) => { void s.wait(i * 90).then(async () => {
    const puff = s.put('foes-dose', s.to.x + dx!, s.to.y + dy!, { still: true });
    void s.move(puff, { y: s.to.y + dy! - 12 }, 330, 'Quad.easeOut');
    await s.frames(puff, [0, 1, 2], 110, false);
  }); });
  await s.wait(520);
} };

const roots = (sheet: string): MoveFx => ({ async play(s) {
  const x = missed(s) ? s.to.x - s.way * 40 : s.to.x;
  // Il terreno trema prima, poi i tralci salgono.
  flash(s, 'foes-dust', x, GROUND - 4, [0, 1, 0, 1], 70, { still: true });
  await s.wait(220);
  const wrap = s.put(sheet, x, GROUND - 24);
  await s.frames(wrap, [0], 100);
  await s.frames(wrap, [1], 100);
  wrap.setFrame(2);
  await s.wait(90);
  // Stretta.
  void s.move(wrap, { scaleX: 0.85 }, 90).then(() => s.wait(160)).then(() => s.move(wrap, { alpha: 0 }, 110));
  await s.wait(60);
} });

/** Le radici che già stringono il bersaglio si gonfiano e bevono: dopo il contatto le gocce tornano a chi attacca. */
const sip: MoveFx = { async play(s) {
  const x = s.to.x;
  const wrap = s.put('foes-roots', x, GROUND - 24, { frame: 1 });
  flash(s, 'foes-dust', x, GROUND - 4, [0, 1], 80, { still: true });
  await s.wait(120);
  if (missed(s)) { await s.move(wrap, { y: GROUND - 8, alpha: 0 }, 220); return; }
  wrap.setFrame(2);
  for (const size of [0.84, 1, 0.8]) await s.move(wrap, { scaleX: size }, 110, 'Sine.easeInOut');
  for (let i = 0; i < 8; i += 1) void s.wait(i * 55).then(async () => {
    const bead = s.put('foes-sap', x - s.way * 6, s.to.y + (i % 4) * 7 - 8, { still: true });
    const top = 44 + (i % 3) * 9;
    void s.move(bead, { y: top }, 190, 'Quad.easeOut').then(() => s.move(bead, { y: s.from.y + 4 }, 190, 'Quad.easeIn'));
    await s.move(bead, { x: s.from.x + s.way * 8 }, 380);
    bead.setVisible(false);
  });
  void s.wait(420).then(() => s.move(wrap, { alpha: 0 }, 140));
  await s.wait(30);
} };

const silk: MoveFx = { async play(s) {
  const end = missed(s) ? s.to.x + s.way * 90 : s.to.x;
  const yarn = s.put('foes-ball', s.from.x + s.way * 24, s.from.y + 6);
  void s.move(yarn, { y: s.to.y - 14 }, 160, 'Quad.easeOut').then(() => s.move(yarn, { y: s.to.y }, 160, 'Quad.easeIn'));
  await s.move(yarn, { x: end }, missed(s) ? 440 : 320);
  yarn.setVisible(false);
  if (missed(s)) return;
  const net = s.put('foes-web', s.to.x, s.to.y);
  await s.frames(net, [0, 1], 70);
  net.setFrame(2);
  await s.wait(70);
  void s.wait(200).then(() => s.move(net, { alpha: 0 }, 150));
} };

/** Più pagine, più parole; l'ultima fa anche buio. */
const sermon = (words: number, dark = false): MoveFx => ({ async play(s) {
  if (dark) void s.shade(0.5, 200);
  const x = s.from.x + s.way * 18; const y = s.from.y - 4;
  const flights = [-14, 8, -4, 14, -10, 2, 16, -18, 6, -8].slice(0, words).map(async (dy, i) => {
    await s.wait(i * 65);
    const word = s.put('foes-words', x, y, { frame: i % 3 === 1 ? 1 : 0, still: true });
    // Il «BLA» non va specchiato; le parole salgono e scendono mentre avanzano.
    void s.move(word, { y: y + dy * 1.6 }, 130, 'Sine.easeOut').then(() => s.move(word, { y: s.to.y + dy }, 130, 'Sine.easeInOut'));
    if (missed(s)) { void s.move(word, { x: s.to.x - s.way * 40 }, 260); await s.wait(170); await s.move(word, { alpha: 0 }, 90); }
    else { await s.move(word, { x: s.to.x - s.way * 6 }, 260, 'Sine.easeIn'); void s.move(word, { alpha: 0 }, 110); }
  });
  await Promise.all(flights);
} });
/** I fogli gli scivolano di mano, uno dopo l'altro. */
const dropped: MoveFx = { async play(s) {
  await Promise.all([-14, 4, 16, -4].map(async (dx, i) => {
    await s.wait(i * 110);
    const page = s.put('foes-paper', s.from.x + s.way * 6, s.from.y + 4, { frame: i % 2 });
    void s.move(page, { x: s.from.x + s.way * 6 + dx, angle: dx * 6 }, 420, 'Sine.easeOut');
    await s.move(page, { y: GROUND - 3 }, 420, 'Quad.easeIn');
  }));
  await s.wait(200);
} };
/** Una pagina torna indietro nel libro. */
const again: MoveFx = { async play(s) {
  const page = s.put('foes-paper', s.to.x - s.way * 20, s.to.y - 10, { alpha: 0 });
  void s.move(page, { alpha: 1 }, 100);
  void s.move(page, { x: s.from.x + s.way * 6, angle: 360 }, 480, 'Sine.easeInOut');
  await s.move(page, { y: 36 }, 240, 'Quad.easeOut');
  await s.move(page, { y: s.from.y + 6 }, 240, 'Quad.easeIn');
  page.setVisible(false);
} };

/** Alza il falcetto, le parole escono storte e compare un'aureola: cade in testa a lui o, se funziona, all'eroe. */
const prayer = (works: boolean): MoveFx => ({ async play(s) {
  const top = GROUND - 72;
  await s.move(s.user, { y: GROUND - 5, angle: -s.way * 4 }, 160, 'Quad.easeOut');
  [-16, 12, -6].forEach((dx, i) => { void s.wait(i * 110).then(async () => {
    const word = s.put('foes-words', s.from.x + s.way * 14, s.from.y - 6, { frame: i % 2, still: true, angle: dx * 2 });
    void s.move(word, { x: s.from.x + dx * 1.6, angle: -dx * 3 }, 420);
    await s.move(word, { y: top + 4 + i * 5 }, 300, 'Quad.easeOut');
    await s.move(word, { alpha: 0 }, 120);
  }); });
  await s.wait(330);
  const ring = s.put('foes-halo', s.from.x, top, { alpha: 0, angle: 14, still: true });
  await s.move(ring, { alpha: 1 }, 140);
  await s.frames(ring, [1, 0, 1, 0], 70);
  if (works) await s.move(ring, { x: s.to.x, y: top - 12 }, 260, 'Sine.easeInOut');
  void s.move(s.user, { y: GROUND, angle: 0 }, 160, 'Quad.easeIn');
  await s.move(ring, { y: GROUND - 54, angle: 0 }, 170, 'Quad.easeIn');
  void s.frames(ring, [2], 160, false);
  await s.wait(60);
} });

const breath: MoveFx = { async play(s) {
  // La bocca di Bandecus, rispetto ai suoi piedi.
  const mouth = { x: s.from.x + s.way * 44, y: GROUND - 58 };
  // Se manca, il getto passa alto, sopra la testa dell'eroe.
  const goal = missed(s) ? { x: s.to.x + s.way * 30, y: 18 } : { x: s.to.x, y: s.to.y + 6 };
  void s.shade(0.45, 200, 0x0c2410);
  // Inspira: un grumo che si gonfia tra i denti.
  const charge = s.put('foes-miasma', mouth.x, mouth.y, { still: true }).setScale(0.4);
  await s.move(charge, { scaleX: 1.6, scaleY: 1.6 }, 220, 'Quad.easeOut');
  charge.setVisible(false);
  void Array.from({ length: 16 }, async (_, i) => {
    await s.wait(i * 30);
    const cloud = s.put('foes-miasma', mouth.x, mouth.y, { still: true });
    const spread = [0, -12, 11, -5, 7, -16, 15, 2][i % 8]!;
    // Le ultime si fermano prima: il getto resta pieno dalla bocca all'eroe.
    const far = i < 8 ? 1 : 1 - (i - 7) * 0.085;
    void s.frames(cloud, far > 0.7 && !missed(s) ? [0, 1, 2, 3] : [0, 1, 2], 75);
    void s.move(cloud, { x: mouth.x + (goal.x - mouth.x) * far + (i % 3 - 1) * 6, y: mouth.y + (goal.y - mouth.y) * far + spread * far }, 340, 'Sine.easeOut');
    // Dopo il contatto il fumo si disfa.
    await s.wait(720 - i * 30);
    void s.move(cloud, { alpha: 0, y: cloud.y - 10 }, 320);
  });
  await s.wait(missed(s) ? 620 : 680);
} };

export const foes: FxPack = {
  sheets: {
    'foes-knife': cuts(1, 34, 2.4, '#8fd0f8', 2),
    'foes-sickle': cuts(1, 40, 3.6, '#7f93b8', 9),
    'foes-scythe': cuts(1, 60, 5.5, '#7f93b8', 14),
    'foes-talons': cuts(3, 56, 3.6, '#c23a4a', 6),
    'foes-star': star,
    'foes-dust': puffs('#6f6a80', '#9a94a8', '#cfc9da'),
    'foes-crumbs': (): Pix[] => [new Pix(8, 8).poly('#b97a3e', [[1, 3], [4, 1], [7, 4], [4, 7]]).dot('#f5d595', 3, 3).dot('#e3ad62', 4, 3).outline()],
    'foes-shears': shears,
    'foes-scraps': scraps,
    'foes-curtain': curtain,
    'foes-whistle': whistle,
    'foes-recruit': (): Pix[] => [drawRecruit()],
    'foes-door': (): Pix[] => [drawDoor()],
    // Pezzi di rovo: spezzati e in fiamme.
    'foes-twig': (): Pix[] => [[MOSS, LEAF, LIME], ['#8c3a24', '#e8803a', '#f6d674']].map(([dark, mid, light]) => new Pix(12, 9).line(dark!, [[2, 6], [5, 5], [9, 2]]).line(mid!, [[2, 5], [5, 4], [9, 1]]).dot(light!, 5, 3).dot(light!, 8, 4).outline()),
    'foes-petal': (): Pix[] => [new Pix(6, 6).rect('#b23a50', 1, 2, 3, 2).rect('#e0607a', 2, 1, 2, 1).outline()],
    'foes-note': (): Pix[] => [new Pix(9, 11).rect(PALE, 4, 1, 1, 7).rect(PALE, 5, 1, 2, 2).rect(PALE, 2, 7, 3, 2).outline()],
    'foes-paper': sheetOfPaper,
    'foes-jaws': jaws,
    'foes-rubble': rubble,
    'foes-roller': roller,
    'foes-bolt': bolt,
    'foes-trail': trail,
    'foes-whip': whip,
    'foes-spores': puffs(LEAF, LIME, PALE),
    'foes-flask': flask,
    'foes-dose': puffs('#43174f', '#7a2f8c', '#b45cc0'),
    'foes-shards': shards,
    'foes-roots': vines('#4a2f28', '#80594a', '#b08a68'),
    'foes-brambles': vines(MOSS, LEAF, LIME, '#efe6cf'),
    'foes-sap': (): Pix[] => [new Pix(9, 9).ball([LEAF, LIME, PALE], 4, 4, 3, 3).outline()],
    'foes-ball': ball,
    'foes-web': web,
    'foes-words': words,
    'foes-halo': halo,
    'foes-cry': cry,
    'foes-miasma': miasma,
  },
  moves: {
    Rotolata: roll,
    Falcetto: claw('foes-sickle'),
    Coltellino: claw('foes-knife', { gap: 34 }),
    Falce: claw('foes-scythe', { gap: 48, dy: -2 }),
    'Zampata Svogliata': claw('foes-talons', { step: 14 }),
    'Artigliata Offesa': claw('foes-talons', { step: 20 }),
    Picconata: pick,
    'Filone Raffermo': bonk({ gap: 48, bits: 'foes-crumbs', dy: -6, lean: 24 }),
    Badilata: bonk({ gap: 48, dy: -6, lean: 20 }),
    'Badilata Memorabile': bonk({ gap: 48, dy: -6, lean: 28, bits: 'foes-paper' }),
    'Mazza Chiodata': bonk({ dy: -4 }),
    Fervore: fervour,
    'Senza Voce': hoarse,
    Bastonata: bonk({ gap: 44 }),
    'Bastone di Comando': bonk({ gap: 48, dy: -10, lean: 14 }),
    Carica: charge,
    Riposo: rest,
    'Ordine: Scudo': shieldUp,
    'Rovi Spezzati': breakVines(0),
    'Rovi in Fiamme': breakVines(1),
    Rifiorisce: rebloom,
    'Rovi Vivi': mend,
    'Ordine: Carica': whistled(async (s) => {
      await s.move(s.user, { x: s.user.x - s.way * 16 }, 260, 'Quad.easeOut');
      flash(s, 'foes-dust', s.user.x + s.way * 14, GROUND - 5, [0, 1, 2], 90, { still: true });
      await s.wait(260);
    }),
    'Ordine: Riposo': whistled((s) => s.wait(260)),
    Forbicioni: snip,
    'Cambio d\'Abito': change,
    Morso: bite,
    'Mira con Calma': takeAim,
    Dardo: dart(false),
    'Dardo Mirato': dart(true),
    Frustata: lash,
    'Sorso di Linfa': { ...sip, holds: true },
    Sbuffo: spores,
    'Fiala Torbida': vial,
    'Doppia Dose': surge,
    'Morsa di Radici': { ...roots('foes-roots'), holds: true },
    'Abbraccio di Rovi': { ...roots('foes-brambles'), holds: true },
    'Tela Vischiosa': silk,
    'Preghiera Sbagliata': prayer(false),
    'Preghiera Riuscita': prayer(true),
    Sermone: sermon(4),
    'Sermone, pagina 2': sermon(6),
    'Sermone, la parte bella': sermon(10, true),
    'Filo Perso': dropped,
    'Da Capo': again,
    'Soffio di Miasma': breath,
  },
};
