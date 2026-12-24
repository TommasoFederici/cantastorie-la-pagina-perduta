import { Pix, type Point } from '../art/pixels';
import { GROUND, type FxPack, type MoveFx, type PutOptions, type Stage } from './stage';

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
const drop = (dark: string, mid: string, light: string) => (): Pix[] => [new Pix(7, 9).poly(mid, [[3.5, 1], [6, 6], [1, 6]]).ellipse(mid, 3, 5.5, 2, 2).rect(light, 2, 4, 1, 2).outline(dark)];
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

const sermon: MoveFx = { async play(s) {
  const x = s.from.x + s.way * 18; const y = s.from.y - 4;
  const flights = [-14, 8, -4, 14, -10, 2].map(async (dy, i) => {
    await s.wait(i * 65);
    const word = s.put('foes-words', x, y, { frame: i % 3 === 1 ? 1 : 0, still: true });
    // Il «BLA» non va specchiato; le parole salgono e scendono mentre avanzano.
    void s.move(word, { y: y + dy * 1.6 }, 130, 'Sine.easeOut').then(() => s.move(word, { y: s.to.y + dy }, 130, 'Sine.easeInOut'));
    if (missed(s)) { void s.move(word, { x: s.to.x - s.way * 40 }, 260); await s.wait(170); await s.move(word, { alpha: 0 }, 90); }
    else { await s.move(word, { x: s.to.x - s.way * 6 }, 260, 'Sine.easeIn'); void s.move(word, { alpha: 0 }, 110); }
  });
  await Promise.all(flights);
} };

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
    'foes-paint': drop(MOSS, LIME, PALE),
    'foes-paper': sheetOfPaper,
    'foes-jaws': jaws,
    'foes-rubble': rubble,
    'foes-roller': roller,
    'foes-bolt': bolt,
    'foes-trail': trail,
    'foes-whip': whip,
    'foes-spores': puffs(LEAF, LIME, PALE),
    'foes-flask': flask,
    'foes-shards': shards,
    'foes-roots': vines('#4a2f28', '#80594a', '#b08a68'),
    'foes-brambles': vines(MOSS, LEAF, LIME, '#efe6cf'),
    'foes-sap': (): Pix[] => [new Pix(9, 9).ball([LEAF, LIME, PALE], 4, 4, 3, 3).outline()],
    'foes-ball': ball,
    'foes-web': web,
    'foes-words': words,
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
    Bastonata: bonk({ gap: 44 }),
    'Registro di Ferro': bonk({ bits: 'foes-paper' }),
    'Pertica Gocciolante': bonk({ gap: 48, bits: 'foes-paint', dy: -4 }),
    Morso: bite,
    Dardo: dart(false),
    'Dardo Mirato': dart(true),
    Frustata: lash,
    'Sorso di Linfa': { ...sip, holds: true },
    Sbuffo: spores,
    'Fiala Torbida': vial,
    'Morsa di Radici': { ...roots('foes-roots'), holds: true },
    'Abbraccio di Rovi': { ...roots('foes-brambles'), holds: true },
    'Tela Vischiosa': silk,
    Sermone: sermon,
    'Soffio di Miasma': breath,
  },
};
