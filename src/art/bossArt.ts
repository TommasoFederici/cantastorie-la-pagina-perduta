import { INK, Pix, type Point } from './pixels';

/** Toni dallo scuro al chiaro. */
type Tones = readonly string[];
/** Punto di un tubo: x, y, raggio. */
type Knot = readonly [x: number, y: number, r: number];
type Key = Readonly<Record<string, string>>;

const BARK: Tones = ['#33232f', '#563b3e', '#7d5847', '#a88058'];
const BONES: Tones = ['#6f675f', '#a89f8b', '#d3cab1', '#f3ecd6'];
const IRON: Tones = ['#3b4256', '#5b6478', '#98a3b8', '#e2e8f2'];
const GOLD = '#e0a63c';
const GLOW = '#c3e860';

const tone = (t: Tones, v: number): string => t[Math.max(0, Math.min(t.length - 1, Math.floor(v * t.length)))]!;
/** Luce da in alto a sinistra; (nx, ny) è la normale vista di fronte. */
function lit(nx: number, ny: number): number {
  const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
  return (0.58 * nz - 0.52 * nx - 0.62 * ny + 0.3) / 1.32;
}
/** Volume tondo. */
function orb(p: Pix, t: Tones, cx: number, cy: number, rx: number, ry: number): void {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y += 1) for (let x = Math.floor(cx - rx); x <= cx + rx; x += 1) {
    const nx = (x - cx) / (rx + 0.3); const ny = (y - cy) / (ry + 0.3);
    if (nx * nx + ny * ny < 0.97) p.dot(tone(t, lit(nx, ny)), x, y);
  }
}
/** Colore di un punto del tubo: side va da -1 (destra di chi cammina) a 1, along è la distanza percorsa. */
type Shade = (light: number, side: number, along: number) => string;
/** Arto affusolato e continuo. */
function tube(p: Pix, t: Tones | Shade, knots: readonly Knot[]): void {
  const shade: Shade = typeof t === 'function' ? t : (light) => tone(t, light);
  const big = Math.max(...knots.map((k) => k[2]));
  const [x0, x9] = [Math.min(...knots.map((k) => k[0])) - big, Math.max(...knots.map((k) => k[0])) + big];
  const [y0, y9] = [Math.min(...knots.map((k) => k[1])) - big, Math.max(...knots.map((k) => k[1])) + big];
  for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(p.h - 1, y9); y += 1) for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(p.w - 1, x9); x += 1) {
    let best = 1; let nx = 0; let ny = 0; let side = 0; let along = 0; let run = 0;
    for (let i = 0; i + 1 < knots.length; i += 1) {
      const [x1, y1, r1] = knots[i]!; const [x2, y2, r2] = knots[i + 1]!;
      const dx = x2 - x1; const dy = y2 - y1; const len = Math.hypot(dx, dy) || 1;
      const k = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (len * len)));
      const r = r1 + (r2 - r1) * k; const ox = (x - x1 - dx * k) / r; const oy = (y - y1 - dy * k) / r; const d = Math.hypot(ox, oy);
      if (d < best) { best = d; nx = ox; ny = oy; side = (ox * dy - oy * dx) / len; along = run + k * len; }
      run += len;
    }
    if (best < 1) p.dot(shade(lit(nx, ny), side, along), x, y);
  }
}
/** Curva morbida che passa per tutti i punti. */
function curve(knots: readonly Knot[], steps = 7): Knot[] {
  const out: Knot[] = [];
  const at = (i: number) => knots[Math.max(0, Math.min(knots.length - 1, i))]!;
  for (let i = 0; i + 1 < knots.length; i += 1) for (let s = 0; s < steps; s += 1) {
    const k = s / steps; const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const f = (n: 0 | 1 | 2) => 0.5 * (2 * b[n] + (c[n] - a[n]) * k + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * k * k + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * k ** 3);
    out.push([f(0), f(1), Math.max(0.5, b[2] + (c[2] - b[2]) * k)]);
  }
  return [...out, knots.at(-1)!];
}
/** Stoffa: poligono ombreggiato come un cilindro, con pieghe verticali facoltative. */
function cloth(p: Pix, t: Tones, points: readonly Point[], folds = 0): void {
  const mask = new Pix(p.w, p.h).poly('#fff', points);
  for (let y = 0; y < p.h; y += 1) {
    let a = -1; let b = -1;
    for (let x = 0; x < p.w; x += 1) if (mask.get(x, y)) { if (a < 0) a = x; b = x; }
    for (let x = a; a >= 0 && x <= b; x += 1) {
      const s = b > a ? (x - a) / (b - a) : 0;
      if (mask.get(x, y)) p.dot(tone(t, lit(s * 1.7 - 0.85, -0.1) - (Math.sin(s * 15 + y * 0.05) > 0.72 ? folds : 0)), x, y);
    }
  }
}
/** Disegna una parte con il proprio contorno e la posa sulla figura. */
function part(p: Pix, draw: (layer: Pix) => void): void {
  const layer = new Pix(p.w, p.h);
  draw(layer);
  layer.outline().each((c, x, y) => p.dot(c, x, y));
}
/** Dipinge solo sopra i colori indicati. */
function on(p: Pix, under: Tones, draw: (t: Pix) => void): void {
  const t = new Pix(p.w, p.h);
  draw(t);
  t.each((c, x, y) => { if (under.includes(p.get(x, y) ?? '')) p.dot(c, x, y); });
}
/** Disegno a caratteri: '.' è trasparente. */
function stamp(p: Pix, x: number, y: number, key: Key, rows: readonly string[]): void {
  rows.forEach((row, j) => [...row].forEach((ch, i) => { const c = key[ch]; if (c) p.dot(c, x + i, y + j); }));
}
/** Pugno attorno a un manico verticale (6x7). */
const FIST = ['.llmm.', 'lmmmmd', 'mddddd', 'lmmmmd', 'mddddd', 'lmmmmd', '.dddd.'];
const skinKey = (t: Tones): Key => ({ d: t[0]!, m: t[1]!, l: t[2]!, h: t[3] ?? t[2]!, k: INK, w: BONES[3]! });
/** Goccia con luce. */
function drop(p: Pix, t: Tones, x: number, y: number): void { p.rect(t[2]!, x, y, 1, 3).rect(t[2]!, x - 1, y + 1, 2, 2).dot(t[4] ?? t[3]!, x - 1, y + 1); }

// ---------------------------------------------------------------- Mastro Indaco

const DYES: Record<'miasma' | 'rovo' | 'ossa', Tones> = {
  miasma: ['#3f5212', '#6d8a1c', '#9fbc2a', '#cbe048', '#eff796'],
  rovo: ['#0f261d', '#1b4330', '#2c6440', '#47854c', '#80b066'],
  ossa: ['#5f5a68', '#948d90', '#c0b8a8', '#e0d9c4', '#fbf7ea'],
};

function indaco(look?: 'rovo' | 'ossa'): Pix {
  const p = new Pix(64, 64);
  const t = DYES[look ?? 'miasma'];
  const skin = t.slice(1); const coat = t.slice(0, 3); const apron = t.slice(2); const key = { ...skinKey(skin), w: '#fffdf0' };
  // Pozza della sua stessa tinta.
  p.ellipse(t[1]!, 30, 60, 25, 2.6).line(t[3]!, [[9, 60], [16, 59]]).line(t[3]!, [[46, 61], [51, 60]]);
  // Gambe tozze e scarpe a punta.
  for (const x of [24, 37]) part(p, (l) => { tube(l, coat, [[x, 47, 4.6], [x, 56, 3.6]]); tube(l, coat, [[x, 58, 3], [x + 6, 58.6, 2.4], [x + 9, 56.5, 1]]); });
  // Braccio dietro con il secchio.
  part(p, (l) => tube(l, coat, curve([[21, 29, 4.6], [13, 34, 4], [10, 41, 3.4]])));
  part(p, (l) => { l.line(IRON[2]!, [[4, 48], [5, 44], [9, 42], [13, 44], [14, 48]]); });
  part(p, (l) => cloth(l, IRON, [[3, 48], [16, 48], [14, 59], [5, 59]]));
  p.rect(IRON[0]!, 5, 55, 9, 1);
  part(p, (l) => l.ellipse(t[1]!, 9, 48, 6, 1.6).ellipse(t[3]!, 8.6, 47.8, 4.6, 1));
  p.rect(t[2]!, 5, 50, 2, 5).rect(t[3]!, 5, 50, 1, 4).rect(t[2]!, 11, 50, 1, 3);
  part(p, (l) => orb(l, skin, 9.5, 42, 2.8, 2.8));
  // Giacca a pancia in fuori.
  part(p, (l) => cloth(l, coat, [[22, 25], [38, 25], [43, 31], [45, 41], [43, 51], [18, 51], [17, 41], [18, 31]], 0.2));
  // Grembiule con i tentativi precedenti.
  part(p, (l) => cloth(l, apron, [[25, 29], [38, 29], [42, 38], [43, 46], [41, 54], [23, 54], [21, 46], [22, 38]], 0.12));
  on(p, apron, (l) => {
    l.ellipse(t[1]!, 28, 36, 2.8, 2.3).rect(t[1]!, 27, 37, 1, 5).ellipse(t[0]!, 37, 41, 3, 2.4).rect(t[0]!, 38, 42, 1, 5).rect(t[0]!, 36, 43, 1, 2)
      .ellipse(t[1]!, 28, 48, 2.4, 1.8).dot(t[1]!, 32, 45).dot(t[0]!, 33, 50).rect(t[1]!, 34, 34, 2, 1);
  });
  // Pertica con il panno appena tirato su dal tino.
  part(p, (l) => tube(l, BARK, [[55, 5, 1.9], [51, 60, 1.9]]));
  part(p, (l) => tube(l, BARK, [[52, 7.6, 1.6], [61, 6.5, 1.6]]));
  part(p, (l) => cloth(l, t.slice(1), [[56, 6], [62, 6], [63, 16], [62, 27], [60, 24], [58, 29], [56, 22]], 0.2));
  drop(p, t, 60, 32);
  // Braccio davanti.
  part(p, (l) => tube(l, coat, curve([[39, 30, 4.8], [44, 39, 4.4], [50, 36, 3.6]])));
  part(p, (l) => stamp(l, 50, 31, key, FIST));
  // Fiocco da artista.
  part(p, (l) => { l.poly(t[2]!, [[24, 24], [31, 27], [24, 31]]).poly(t[1]!, [[39, 24], [32, 27], [39, 31]]).rect(t[3]!, 30, 26, 3, 3).line(t[3]!, [[24, 25], [28, 27]]); });
  // Testa all'indietro, mento in fuori, baffi incerati.
  part(p, (l) => orb(l, skin, 24, 16, 2.4, 3));
  part(p, (l) => { orb(l, skin, 32, 15, 8, 9); orb(l, skin, 35.5, 22, 5.4, 4.6); });
  stamp(p, 29, 9, { ...key, D: t[0]! }, ['.DDD...DDD', 'D...D.D...', '.kkkk.kkkk', '.mmmm.mmmm', '.wwkk.wwkk', '.wwkk.wwkk', '....hh....', '....hhhm..']);
  // I baffi si contornano solo dove escono dal viso.
  const whiskers = new Pix(64, 64);
  tube(whiskers, [t[0]!, t[0]!, t[1]!], curve([[35, 18, 1.4], [30, 19.6, 1.7], [24, 18.6, 1.3], [21, 14, 0.9]]));
  tube(whiskers, [t[0]!, t[0]!, t[1]!], curve([[37, 18, 1.4], [41, 19.6, 1.6], [45, 17.6, 1.2], [46, 13, 0.9]]));
  whiskers.outline().each((c, x, y) => { if (c !== INK || !p.get(x, y)) p.dot(c, x, y); });
  p.rect(INK, 34, 22, 4, 1).rect(skin[0]!, 35, 25, 3, 1);
  // Ciuffo monumentale, gocciolante.
  part(p, (l) => {
    tube(l, t.slice(0, 4), curve([[25, 15, 2], [24, 9, 3.6], [30, 5, 4.4], [38, 5, 4], [42, 9, 1.4]]));
    l.line(t[0]!, [[25, 11], [31, 6], [38, 6]]).line(t[4]!, [[27, 4], [32, 2], [36, 2]]);
  });
  return p;
}

// ---------------------------------------------------------------- Il Contabile

function contabile(): Pix {
  const p = new Pix(64, 64);
  const ink: Tones = ['#1f1a2c', '#352e45', '#524865', '#756a88'];
  const skin: Tones = BONES;
  const shirt: Tones = [ink[3]!, BONES[2]!, BONES[3]!, BONES[3]!];
  const key = skinKey(skin);
  // Gambe a compasso, scarpe lucide.
  for (const x of [23, 31]) part(p, (l) => { tube(l, ink, [[x, 42, 3], [x, 56, 2.6]]); tube(l, ink.slice(0, 3), [[x, 58.6, 2.2], [x + 6, 59, 1.8]]); l.rect(ink[3]!, x + 1, 57, 2, 1); });
  // Braccio dietro: camicia, elastico, mezza manica nera.
  part(p, (l) => { tube(l, shirt, [[20, 26, 3.4], [15, 34, 3.2]]); });
  // Panciotto stretto stretto.
  part(p, (l) => cloth(l, shirt, [[20, 23], [34, 23], [36, 27], [34, 45], [21, 45], [18, 27]]));
  part(p, (l) => cloth(l, ink, [[20, 24], [25, 24], [28, 32], [31, 24], [35, 24], [35, 46], [28, 48], [20, 46]]));
  for (const y of [35, 39, 43]) p.dot(GOLD, 28, y);
  p.line(GOLD, [[22, 38], [24, 40], [27, 39]]);
  part(p, (l) => l.poly('#8a3a4a', [[27, 24], [30, 24], [30, 31], [28.5, 33], [27, 31]]));
  // Registro di ferro: taglio delle pagine a sinistra, piatto borchiato.
  part(p, (l) => l.poly(BONES[2]!, [[32, 24], [36, 20], [61, 20], [61, 48], [36, 52], [32, 49]]));
  part(p, (l) => {
    l.poly(BONES[2]!, [[34, 25], [37, 22], [37, 50], [34, 48]]);
    for (const y of [27, 30, 33, 36, 39, 42, 45]) l.line(BONES[0]!, [[34, y], [36, y]]);
    l.rect(IRON[1]!, 38, 20, 24, 32).rect(IRON[2]!, 38, 20, 24, 2).rect(IRON[2]!, 38, 20, 2, 32).rect(IRON[0]!, 60, 20, 2, 32).rect(IRON[0]!, 38, 50, 24, 2);
  });
  for (const y of [25, 44]) p.rect(IRON[0]!, 40, y, 20, 4).rect(IRON[2]!, 40, y, 20, 1);
  for (const y of [26, 45]) for (const x of [42, 48, 54]) p.rect(IRON[3]!, x, y, 2, 2).dot(IRON[1]!, x + 1, y + 1);
  for (const [x, y] of [[39, 21], [59, 21], [39, 49], [59, 49]] as const) p.rect(GOLD, x, y, 2, 2);
  part(p, (l) => { l.line(IRON[3]!, [[47, 36], [47, 33], [49, 31], [51, 31], [53, 33], [53, 36]]).rect(GOLD, 46, 36, 9, 7).rect('#a8702c', 46, 41, 9, 2).rect(BONES[3]!, 46, 36, 3, 1); });
  p.rect(INK, 50, 38, 1, 3).dot(INK, 49, 38).dot(INK, 51, 38);
  part(p, (l) => { tube(l, ink, [[15, 35, 3.2], [20, 43, 3], [28, 46, 2.6]]); });
  // Mani macchiate sul bordo.
  part(p, (l) => { tube(l, shirt, [[34, 27, 3.2], [35, 34, 3]]); });
  part(p, (l) => { tube(l, ink, [[34, 35, 3], [38, 40, 2.6]]); });
  part(p, (l) => stamp(l, 37, 36, key, ['.lll..', 'lmmmll', 'mddddd', 'lmmmkk', 'mddddk', '.mmm..']));
  part(p, (l) => stamp(l, 29, 43, key, ['.lllll', 'lmmkmm', 'mddddd', 'lmmmmm', '.ddddd']));
  // Testa lunga e secca su un collo rigido.
  part(p, (l) => l.rect(shirt[3]!, 24, 20, 9, 4).rect(shirt[1]!, 30, 20, 3, 4));
  part(p, (l) => { orb(l, skin, 29, 10, 7, 9); orb(l, skin, 31, 17, 4.6, 5); });
  p.rect(skin[1]!, 28, 16, 7, 5).rect(skin[2]!, 28, 16, 5, 4);
  // Capelli ai lati, orecchio e penna d'oca.
  p.rect(ink[1]!, 22, 9, 3, 6).rect(ink[2]!, 22, 9, 1, 5);
  part(p, (l) => {
    l.poly(shirt[2]!, [[24, 13], [20, 11], [13, 6], [9, 0], [15, 1], [20, 5], [25, 12]]).line(shirt[3]!, [[10, 0], [15, 5], [20, 10]]).line(shirt[0]!, [[13, 6], [17, 9]]);
  });
  part(p, (l) => orb(l, skin, 25, 13.5, 1.6, 2.2));
  // Occhialini tondi, naso affilato, labbra strette.
  for (const [x, w] of [[28, 5], [34, 4]] as const) p.rect(INK, x, 10, w, 6).rect(INK, x - 1, 11, w + 2, 4).rect(IRON[3]!, x, 11, w, 4).rect(INK, x + 2, 12, 1, 2);
  p.line(INK, [[25, 11], [27, 12]]);
  p.rect(skin[3]!, 33, 14, 1, 2).rect(skin[3]!, 33, 16, 3, 1).rect(skin[0]!, 33, 17, 3, 1).rect(INK, 30, 19, 5, 1).dot(skin[0]!, 29, 20).dot(skin[0]!, 35, 20);
  p.rect(ink[2]!, 27, 17, 2, 1).dot(ink[2]!, 28, 18);
  part(p, (l) => l.poly(skin[2]!, [[33, 14], [35, 14], [39, 17], [38, 18.6], [33, 18.6]]).line(skin[3]!, [[34, 14], [37, 16]]).line(skin[0]!, [[34, 18], [37, 18]]));
  // Visiera verde da impiegato.
  part(p, (l) => l.rect(ink[2]!, 22, 6, 14, 2).poly('#3f7a3a', [[27, 7], [36, 6], [43, 9], [43, 10], [28, 9.6]]).line('#8cc04c', [[29, 7], [35, 7], [41, 9]]));
  return p;
}

// ---------------------------------------------------------------- Suor Gramigna

function gramigna(): Pix {
  const p = new Pix(64, 64);
  const habit: Tones = ['#17132a', '#1a3430', '#2a4f43', '#417058'];
  const veil: Tones = ['#17132a', '#272040', '#3d335a', '#5c4f7c'];
  const skin: Tones = ['#5c4f7c', '#c3b6b2', '#e6dbd0', BONES[3]!];
  const vine: Tones = ['#2a4f43', '#5f8c38', '#a5c850'];
  const key = skinKey(skin);
  /** Rovo vivo con le spine alternate. */
  const bramble = (knots: readonly Knot[]): void => part(p, (l) => {
    const path = curve(knots); tube(l, vine, path);
    for (let i = 4; i + 2 < path.length; i += 6) {
      const [x, y, q] = path[i]!; const [x2, y2] = path[i + 1]!; const n = Math.hypot(x2 - x, y2 - y) || 1; const way = i % 12 === 4 ? 1 : -1;
      const [ox, oy] = [(-(y2 - y) / n) * way, ((x2 - x) / n) * way];
      l.dot(skin[3]!, x + ox * (q + 0.6), y + oy * (q + 0.6)).dot(skin[3]!, x + ox * (q + 1.4), y + oy * (q + 1.4));
    }
  });
  const rose = (x: number, y: number): void => part(p, (l) => stamp(l, x, y, { d: '#563b3e', m: '#b23a50', l: '#b23a50' }, ['.lm.', 'lmdm', 'mdmd', '.md.']));
  // Falce: la lama le passa sopra la testa.
  part(p, (l) => tube(l, BARK.slice(0, 3), [[14, 3, 1.8], [11, 61, 1.8]]));
  part(p, (l) => {
    const back: Point[] = [[11, 2], [22, 0], [34, 0], [46, 3], [55, 10], [61, 24]];
    l.poly(IRON[2]!, [...back, [52, 15], [43, 9], [32, 6], [22, 7], [12, 9]]);
    l.line(IRON[1]!, back);
    l.line(IRON[3]!, [[13, 8], [22, 6], [32, 6], [43, 8], [52, 14], [60, 23]]);
  });
  p.rect(BARK[1]!, 11, 3, 5, 6).rect(BARK[2]!, 11, 3, 1, 6).rect(INK, 11, 9, 5, 1);
  // Velo lungo sulla schiena.
  part(p, (l) => cloth(l, veil, [[28, 13], [40, 13], [44, 24], [42, 34], [30, 44], [24, 57], [17, 57], [19, 42], [23, 28]], 0.2));
  // Abito dritto fino a terra.
  part(p, (l) => cloth(l, habit, [[27, 30], [41, 30], [44, 36], [42, 44], [46, 54], [51, 61], [19, 61], [23, 53], [26, 43], [24, 35]], 0.24));
  // Radici che escono dall'orlo.
  bramble([[24, 60, 1.6], [18, 57, 1.5], [13, 60, 1.3], [5, 58, 0.8]]);
  bramble([[44, 60, 1.6], [51, 56, 1.5], [55, 60, 1.3], [61, 56, 0.8]]);
  // Braccio dietro, saldo sulla falce.
  part(p, (l) => tube(l, habit, curve([[28, 34, 4.4], [20, 42, 4.4], [16, 39, 4]])));
  part(p, (l) => stamp(l, 10, 34, key, FIST));
  bramble([[28, 31, 1.3], [23, 35, 1.4], [23, 43, 1.4], [17, 44, 1.3], [16, 36, 1.2], [12, 33, 0.8]]);
  // Scapolare e soggolo.
  part(p, (l) => cloth(l, veil.slice(1), [[31, 34], [39, 34], [41, 58], [31, 58]]));
  part(p, (l) => cloth(l, skin.slice(1), [[28, 25], [41, 25], [43, 32], [38, 37], [34, 38], [27, 34]]));
  // Braccio teso: il rovo le nasce dal palmo.
  part(p, (l) => { tube(l, habit, curve([[41, 34, 4.4], [47, 41, 4.6], [54, 38, 4.4]])); l.poly(habit[1]!, [[47, 42], [57, 40], [55, 49], [50, 48]]).line(habit[0]!, [[57, 40], [55, 48]]); });
  part(p, (l) => stamp(l, 54, 33, key, ['.....h.', 'l...hl.', 'll.hlm.', '.lllmm.', '.llmmd.', '..mmd..']));
  bramble([[41, 31, 1.2], [46, 35, 1.4], [44, 42, 1.4], [50, 44, 1.4], [51, 36, 1.3], [55, 33, 1.2], [57, 27, 1]]);
  // Volto pallido, incorniciato.
  part(p, (l) => orb(l, skin, 35, 22, 8.4, 9.6));
  part(p, (l) => { orb(l, skin, 36.4, 22, 6.4, 7.6); orb(l, skin, 37.5, 26.4, 4, 4); });
  stamp(p, 32, 18, { ...key, g: vine[2]!, D: skin[0]!, v: veil[3]! }, [
    'kk......kk', '.kkk..kkk.', 'v.kkk.kk.v', 'vkggk.kggk', 'v.ggk..ggv', '.vvv...vv.', '....hh....', '....hD....', '..........', '...kkkk...', '..D....D..']);
  // Velo sulla fronte e corona di rovi.
  part(p, (l) => {
    cloth(l, veil, [[30, 11], [36, 9], [43, 12], [46, 19], [45, 27], [43, 27], [42, 18], [38, 14], [32, 15], [28, 20], [28, 32], [23, 34], [22, 24], [25, 15]]);
  });
  bramble([[26, 21, 1], [29, 16, 1.4], [36, 13.5, 1.5], [42, 15, 1.4], [46, 20, 1]]);
  rose(26, 15);
  return p;
}

// ---------------------------------------------------------------- Bandecus

const HIDE: Tones = ['#102a2c', '#1b463d', '#2c6a47', '#4b904d', '#93c060'];
const FAR: Tones = ['#102a2c', '#15383a', '#1b463d'];
const BELLY: Tones = ['#7d7a48', '#bdb26c', '#e9dfa0'];
const WEB: Tones = ['#3a2145', '#5e315c', '#8a4a72'];
const HORN: Tones = BONES;
const COVER = '#a33a48';

/** Pelle a scaglie con le piastre chiare sul davanti. */
const scaled = (edge: number, step = 4): Shade => (light, side, along) => {
  if (side < edge) {
    if (along % step < 1) return BELLY[0]!;
    return tone(BELLY, light + 0.28);
  }
  return tone(HIDE, light);
};
const claws = (p: Pix, x: number, y: number, gap = 4): void => {
  for (const i of [0, 1, 2]) part(p, (l) => tube(l, HIDE, [[x + i * gap - 3, y - 2, 2.4], [x + i * gap, y, 2.2]]));
  for (const i of [0, 1, 2]) p.rect(HORN[3]!, x + i * gap + 1, y + 1, 2, 1).dot(HORN[2]!, x + i * gap + 2, y + 2);
};
/** Ala: braccio, dita e membrana a festoni. */
function wing(p: Pix, arm: readonly [Point, Point, Point], tips: readonly Point[], end: Point, far = false): void {
  const [s, e, w] = arm; const web = far ? WEB.slice(0, 2) : WEB; const bone = far ? FAR : HIDE;
  const stops = [...tips, end];
  part(p, (l) => {
    for (let i = 0; i + 1 < stops.length; i += 1) {
      const a = stops[i]!; const b = stops[i + 1]!;
      const mid: Point = [(a[0] + b[0]) / 2 + (w[0] - (a[0] + b[0]) / 2) * 0.28, (a[1] + b[1]) / 2 + (w[1] - (a[1] + b[1]) / 2) * 0.28];
      const rim: Point[] = [];
      for (let k = 0; k <= 8; k += 1) { const q = k / 8; rim.push([a[0] * (1 - q) ** 2 + 2 * mid[0] * q * (1 - q) + b[0] * q * q, a[1] * (1 - q) ** 2 + 2 * mid[1] * q * (1 - q) + b[1] * q * q]); }
      const root: Point[] = i === stops.length - 2 ? [s, e, w] : [w];
      l.poly(web[1]!, [...rim, ...root]);
      // Ogni pannello: ombra sotto il dito, luce verso il dito seguente.
      l.poly(web[0]!, [w, rim[0]!, rim[1]!, rim[2]!]);
      if (web[2]) l.poly(web[2], [[w[0] + (rim[6]![0] - w[0]) * 0.35, w[1] + (rim[6]![1] - w[1]) * 0.35], rim[5]!, rim[7]!]);
    }
  });
  for (const [x, y] of tips) part(p, (l) => tube(l, bone, [[w[0], w[1], 1.7], [(w[0] + x) / 2 + (y > w[1] ? -1 : 0), (w[1] + y) / 2 - 1.5, 1.4], [x, y, 0.9]]));
  part(p, (l) => tube(l, bone, [[...s, 5], [...e, 3.4], [...w, 2.6]]));
  part(p, (l) => tube(l, far ? HORN.slice(0, 2) : HORN, [[w[0], w[1] - 1, 1.6], [w[0] + 3, w[1] - 6, 0.7]]));
}

/** Testa di profilo; (x, y) è il centro del cranio. */
function dragonHead(p: Pix, x: number, y: number, angry: boolean): void {
  const at = (knots: readonly Knot[]): Knot[] => curve(knots.map(([a, b, r]) => [a + x, b + y, r] as const));
  part(p, (l) => tube(l, HORN.slice(0, 3), at([[0, -5, 2.4], [-7, -13, 2], [-17, -17, 0.8]])));
  // Fauci: interno, mandibola, barbetta curata.
  if (angry) p.poly('#2f4a22', [[x + 1, y + 4], [x + 23, y + 7], [x + 18, y + 18], [x + 3, y + 13]]).poly('#6f9a30', [[x + 6, y + 6], [x + 22, y + 7], [x + 18, y + 16], [x + 9, y + 12]]).poly(GLOW, [[x + 12, y + 8], [x + 22, y + 8], [x + 18, y + 14]]);
  part(p, (l) => tube(l, WEB, angry ? [[x + 14, y + 19, 2], [x + 12, y + 25, 0.7]] : [[x + 16, y + 10, 2.2], [x + 14, y + 17, 0.7]]));
  part(p, (l) => tube(l, WEB, angry ? [[x + 10, y + 17, 1.6], [x + 8, y + 21, 0.6]] : [[x + 11, y + 10, 1.8], [x + 9, y + 15, 0.6]]));
  const jaw: Knot[] = angry ? [[-1, 6, 4.6], [6, 13, 3.8], [16, 18, 2.8]] : [[0, 6, 4.6], [9, 8.4, 3.8], [19, 8.4, 2.8]];
  part(p, (l) => tube(l, HIDE, at(jaw)));
  // Ventaglio dietro la guancia.
  for (const [a, b] of [[-14, 1], [-15, 8], [-9, 14]] as const) part(p, (l) => tube(l, [HIDE[0]!, WEB[1]!, WEB[2]!], [[x - 2, y + 4, 3.4], [x + (a - 2) / 2, y + (b + 4) / 2, 2.8], [x + a, y + b, 0.8]]));
  part(p, (l) => tube(l, HIDE, at([[-2, 0, 7.6], [5, 1, 6.6], [13, 3, 4.6], [21, 4.5, 4]])));
  on(p, HIDE, (l) => {
    l.rect(INK, x + 22, y + 2, 2, 2).line(HIDE[1]!, [[x + 19, y + 1], [x + 21, y + 4], [x + 24, y + 5]]);
    // Bocca: un sospiro da una parte, i denti dall'altra.
    if (!angry) l.line(INK, [[x + 24, y + 7], [x + 14, y + 7], [x + 6, y + 6], [x + 3, y + 4]]);
    for (const [a, b] of [[-4, 4], [-1, 8], [1, 5]] as const) l.line(HIDE[1]!, [[x + a, y + b], [x + a + 1, y + b + 1], [x + a + 2, y + b]]);
  });
  // Arcata e occhio.
  if (angry) {
    stamp(p, x + 1, y - 5, { k: INK, y: '#ffd84a', w: HORN[3]!, o: '#c07a2a' }, ['..kkkkkk.', '.kwyyyykk', 'kwyykkyyk', 'kyyykkyok', 'kyyykkyok', '.kyookok.', '..kkkkk..']);
    part(p, (l) => tube(l, HIDE, [[x - 4, y - 8, 2], [x + 4, y - 7, 2.4], [x + 12, y - 1, 1.4]]));
  } else {
    stamp(p, x + 1, y - 3, { k: INK, y: GOLD, o: '#c07a2a', m: HIDE[2]!, l: HIDE[4]!, n: HIDE[3]! }, [
      '.kkkkkkkk.', 'knlllllnnk', 'knnnnnnnmk', 'kkkkkkkkkk', '.kyyyykyk.', '..kooykk..', '...kkkk...']);
    part(p, (l) => tube(l, HIDE, [[x - 3, y - 7, 2], [x + 5, y - 7, 2], [x + 12, y - 4, 1.2]]));
  }
  // Zanne in vista.
  const teeth = angry ? [[23, 8, 3], [19, 8, 2], [15, 7, 3], [11, 7, 2]] as const : [[20, 7, 2], [14, 7, 1]] as const;
  for (const [a, b, h] of teeth) p.rect(HORN[3]!, x + a, y + b, 2, h - 1).dot(HORN[3]!, x + a, y + b + h - 1);
  if (angry) for (const [a, b] of [[17, 14], [13, 12], [9, 10]] as const) p.rect(HORN[3]!, x + a, y + b, 1, 2);
  // Corno vicino, con un anello d'oro.
  part(p, (l) => tube(l, HORN, at([[-4, -5, 3.2], [-12, -10, 2.8], [-20, -9, 2], [-26, -3, 0.7]])));
  part(p, (l) => l.line(GOLD, [[x - 12, y - 13], [x - 10, y - 7]], 2).dot(HORN[3]!, x - 12, y - 12));
  // Miasma che filtra tra i denti e dalle narici.
  if (angry) {
    const fume: Tones = ['#6f9a30', '#6f9a30', GLOW];
    part(p, (l) => tube(l, fume, curve([[x + 19, y + 12, 1.4], [x + 24, y + 14, 2.4], [x + 23, y + 19, 2.2], [x + 27, y + 23, 1]])));
    for (const [a, b, h] of [[13, 10, 3], [17, 10, 4], [21, 11, 3]] as const) p.rect(GLOW, x + a, y + b, 1, h);
    p.line(GLOW, [[x + 24, y], [x + 26, y - 2], [x + 25, y - 4], [x + 27, y - 6]]);
  }
}
/** Piccole scaglie a mezzaluna, un tono sotto la pelle. */
function scales(p: Pix, spots: readonly Point[]): void {
  for (const [x, y] of spots) for (const [a, b] of [[0, 0], [1, 1], [2, 1], [3, 0]] as const) {
    const i = HIDE.indexOf(p.get(x + a, y + b) ?? ''); if (i > 0) p.dot(HIDE[i - 1]!, x + a, y + b);
  }
}

function bandecus(look?: 'offeso'): Pix {
  const p = new Pix(104, 92);
  const angry = look === 'offeso';
  const [hx, hy] = angry ? [74, 28] : [75, 20];
  if (angry) wing(p, [[56, 54], [58, 30], [72, 7]], [[101, 3], [102, 18], [92, 32]], [66, 46], true);
  else wing(p, [[56, 54], [46, 38], [52, 22]], [[26, 34], [32, 48]], [40, 56], true);
  // Zampa anteriore lontana.
  part(p, (l) => tube(l, FAR, curve([[64, 66, 7], [68, 78, 5], [70, 86, 4.4]])));
  // Cresta: foglie viola lungo la schiena e il collo.
  const spine = curve([[24, 70, 14], [40, 66, 17], [56, 64, 16], [66, 50, 11], [62, 36, 8], [hx - 6, hy + 5, 7], [hx, hy + 1, 7]]);
  for (const i of [21, 24, 27, 30, 33]) {
    const [x, y, q] = spine[i]!; const [x2, y2] = spine[i + 1]!; const n = Math.hypot(x2 - x, y2 - y);
    const [dx, dy] = [(x2 - x) / n, (y2 - y) / n];
    part(p, (l) => tube(l, WEB, [[x + dy * q * 0.8, y - dx * q * 0.8, 3], [x + dy * (q + 5) - dx * 3, y - dx * (q + 5) - dy * 3, 0.6]]));
  }
  // Coda, tronco e collo.
  part(p, (l) => tube(l, HIDE, curve([[20, 72, 13], [8, 80, 6], [14, 87, 4]])));
  part(p, (l) => tube(l, scaled(-0.42), spine));
  // Coscia e piede.
  part(p, (l) => tube(l, HIDE, [[30, 81, 4.4], [42, 82, 3.6]]));
  claws(p, 43, 82);
  part(p, (l) => tube(l, HIDE, curve([[19, 69, 14], [25, 72, 13], [34, 77, 8]])));
  scales(p, [[14, 64], [20, 62], [17, 69], [24, 67], [11, 71], [21, 74], [29, 72], [27, 79], [15, 77]]);
  // Coda avvolta davanti, con la punta a foglia.
  part(p, (l) => tube(l, WEB, curve([[56, 87.6, 1.4], [61, 86.6, 3], [70, 85, 0.7]])));
  part(p, (l) => tube(l, HIDE, curve([[7, 81, 5], [13, 87, 3.8], [28, 88, 3], [44, 88, 2.2], [58, 87.4, 1.2]])));
  if (angry) wing(p, [[52, 56], [38, 40], [40, 8]], [[4, 5], [2, 28], [10, 48]], [30, 62]);
  else wing(p, [[52, 56], [34, 46], [42, 20]], [[4, 48], [12, 62], [24, 70]], [38, 68]);
  scales(p, [[60, 45], [58, 40], [62, 51], [60, 33], [57, 47]]);
  // Libro sotto la zampa.
  part(p, (l) => l.rect(COVER, 72, 80, 28, 10).rect(HORN[2]!, 74, 82, 26, 6));
  p.line(HORN[1]!, [[75, 84], [99, 84]]).line(HORN[1]!, [[75, 86], [99, 86]]).rect(COVER, 72, 80, 3, 10).rect(WEB[2]!, 73, 80, 26, 1);
  p.rect(GOLD, 91, 82, 2, 8);
  part(p, (l) => tube(l, HIDE, curve([[57, 66, 9], [56, 78, 6], [68, 79, 4.6], [78, 77, 4.4]])));
  scales(p, [[52, 63], [57, 60], [55, 69], [60, 66], [53, 76], [66, 78]]);
  claws(p, 80, 78);
  dragonHead(p, hx, hy, angry);
  return p;
}

// ---------------------------------------------------------------- Esportazioni

export const BOSS_ART: {
  indaco: (look?: 'rovo' | 'ossa') => Pix;
  contabile: () => Pix;
  gramigna: () => Pix;
  bandecus: (look?: 'offeso') => Pix;
} = { indaco, contabile, gramigna, bandecus };

/** Bandecus nella tana, visto di fronte mentre legge: due fotogrammi di respiro. */
export function drawMapDragon(): Pix[] { return [mapDragon(0), mapDragon(1)]; }

function mapDragon(breath: 0 | 1): Pix {
  const p = new Pix(72, 56); const up = -breath;
  // Ali ripiegate ai lati.
  for (const m of [1, -1]) {
    const X = (x: number) => 36 + (x - 36) * m;
    part(p, (l) => {
      l.poly(WEB[1]!, [[X(12), 9 + up], [X(3), 36], [X(8), 35], [X(11), 42], [X(17), 38], [X(26), 40], [X(28), 24]]);
      l.poly(WEB[0]!, [[X(12), 9 + up], [X(8), 35], [X(11), 42], [X(14), 40]]).poly(WEB[2]!, [[X(14), 18], [X(18), 37], [X(22), 38]]);
    });
    for (const [a, b] of [[3, 36], [11, 42]] as const) part(p, (l) => tube(l, HIDE, [[X(12), 10 + up, 1.6], [X(a), b, 0.9]]));
    part(p, (l) => tube(l, HIDE, [[X(28), 26, 4], [X(19), 20 + up, 3], [X(12), 10 + up, 2.2]]));
    part(p, (l) => tube(l, HORN, [[X(12), 9 + up, 1.4], [X(13), 4 + up, 0.7]]));
  }
  // Coda che gira intorno.
  part(p, (l) => tube(l, HIDE, curve([[52, 40, 8], [63, 44, 5.4], [64, 51, 3.4], [54, 53, 2.2]])));
  part(p, (l) => orb(l, HIDE, 36, 36 + up * 0.5, 21, 14 + breath * 0.5));
  // Petto a piastre e collo.
  part(p, (l) => tube(l, (light, side, along) => (Math.abs(side) > 0.62 ? tone(HIDE, light) : along % 4 < 1 ? BELLY[0]! : tone(BELLY, light + 0.2)), [[36, 26 + up, 8], [36, 42, 11]]));
  // Libro aperto.
  part(p, (l) => l.poly(COVER, [[21, 44], [51, 44], [53, 54], [19, 54]]));
  p.poly(HORN[3]!, [[23, 43], [35, 44], [35, 53], [21, 52]]).poly(HORN[2]!, [[37, 44], [49, 43], [51, 52], [37, 53]]).rect(HORN[0]!, 35, 44, 2, 10);
  for (const y of [46, 48, 50]) p.line(HORN[1]!, [[25, y - 0.4], [33, y]]).line(HORN[1]!, [[39, y], [y > 49 ? 44 : 48, y - 0.4]]);
  // Zampe ai lati del libro.
  for (const m of [1, -1]) {
    const X = (x: number) => 36 + (x - 36) * m;
    part(p, (l) => tube(l, HIDE, curve([[X(20), 36, 6], [X(15), 44, 4.8], [X(20), 49, 4]])));
    for (const [a, b] of [[17, 52], [20, 52], [23, 51]] as const) { part(p, (l) => orb(l, HIDE, X(a), b, 1.8, 1.8)); p.dot(HORN[3]!, X(a), b + 1); }
  }
  // Testa china: corna, ventagli, muso.
  const y = 21 + up;
  for (const m of [1, -1]) {
    const X = (x: number) => 36 + (x - 36) * m;
    part(p, (l) => tube(l, HORN, curve([[X(31), y - 6, 2.6], [X(25), y - 12, 2.2], [X(25), y - 19, 0.7]])));
    for (const [a, b] of [[20, y - 2], [21, y + 5]] as const) part(p, (l) => tube(l, [HIDE[0]!, WEB[1]!, WEB[2]!], [[X(30), y + 1, 3], [X(a), b, 0.8]]));
  }
  part(p, (l) => { orb(l, HIDE, 36, y, 9.4, 8); tube(l, HIDE, [[36, y + 2, 7.4], [36, y + 9, 5.6]]); });
  stamp(p, 27, y - 2, { k: INK, y: GOLD, o: '#c07a2a', l: HIDE[4]! }, [
    'kk...............kk', '.kkkk.........kkkk.', '.lllkk.......kklll.', '.kkkkkk.....kkkkkk.', '.kyykyk.....kykyyk.', '..kook.......kook..']);
  p.rect(INK, 33, y + 9, 2, 1).rect(INK, 38, y + 9, 2, 1).line(INK, [[32, y + 12], [35, y + 13], [38, y + 13], [40, y + 12]]);
  on(p, HORN, (l) => l.line(GOLD, [[21, y - 13], [30, y - 11]], 2));
  scales(p, [[33, y - 5], [38, y - 5], [35, y - 2], [17, 34], [14, 38], [20, 38], [52, 37], [62, 45], [61, 40]]);
  return p;
}
