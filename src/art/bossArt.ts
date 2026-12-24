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

// ---------------------------------------------------------------- Madama Cocciniglia

const TAPE = ['#a8702c', '#f0cf5a'] as const;
/** Per ogni abito: busto, gonna, orlo. */
const DRESSES: Record<'miasma' | 'rovo' | 'ossa', { top: Tones; skirt: Tones; hem: Tones }> = {
  miasma: { top: ['#1c3a22', '#2f5f2c', '#4f8c34', '#7fb83e'], skirt: ['#1c3a22', '#2f5f2c', '#4f8c34', '#7fb83e'], hem: ['#a8702c', '#e0a63c', '#f6d674'] },
  rovo: { top: ['#0f261d', '#1b4330', '#2c6440', '#47854c'], skirt: ['#5a1a38', '#8f2a4c', '#c4476a', '#ec8a9c'], hem: ['#2a4f43', '#5f8c38', '#a5c850'] },
  ossa: { top: BONES, skirt: ['#1f1a2c', '#352e45', '#524865', '#756a88'], hem: BONES },
};

/** Viso, posa e forbici restano uguali: cambia solo l'abito. */
function cocciniglia(look?: 'rovo' | 'ossa'): Pix {
  const p = new Pix(64, 64);
  const { top, skirt, hem } = DRESSES[look ?? 'miasma'];
  const skin: Tones = ['#9c6058', '#d49c84', '#f0c8aa', '#fbe6d2'];
  const hair: Tones = ['#3e0f22', '#6e1a30', '#a02a3c', '#cf4c4c'];
  const key = skinKey(skin);
  // Forbici alte quanto lei, piantate a terra per gli anelli.
  part(p, (l) => { for (const x of [47.5, 57]) tube(l, IRON, Array.from({ length: 17 }, (_, i): Knot => [x + Math.cos((i / 8) * Math.PI) * 3.4, 55 + Math.sin((i / 8) * Math.PI) * 4.4, 1.3])); l.poly(IRON[1]!, [[53, 32], [56, 34], [50, 51], [46, 51]]).poly(IRON[2]!, [[49, 34], [52, 32], [59, 51], [55, 51]]); });
  part(p, (l) => l.poly(IRON[1]!, [[50, 35], [54, 35], [62, 3], [57, 8]]).line(IRON[0]!, [[54, 34], [61, 5]]));
  part(p, (l) => l.poly(IRON[2]!, [[50, 35], [55, 35], [51, 8], [46, 1]]).line(IRON[3]!, [[47, 3], [51, 33]], 2));
  part(p, (l) => l.ellipse(GOLD, 52.5, 34, 2, 2));
  // Braccio dietro, mano sul fianco.
  part(p, (l) => tube(l, top, curve([[24, 28, 3.8], [15, 34, 3.6], [21, 41, 2.8]])));
  // Gonna ampia fino a terra.
  part(p, (l) => cloth(l, skirt, [[25, 40], [37, 40], [42, 48], [46, 61], [14, 61], [18, 48]], 0.24));
  // Busto stretto, spalle dritte.
  part(p, (l) => cloth(l, top, [[23, 25], [39, 25], [40, 30], [36, 41], [26, 41], [22, 30]], look ? 0 : 0.12));
  if (!look) { // tunica della Congrega: orlo dorato, stola e Linfa sul petto
    on(p, skirt, (l) => l.poly(hem[1]!, [[13, 58], [46, 58], [47, 60], [13, 60]]).line(hem[0]!, [[13, 60], [47, 60]]).rect(hem[1]!, 30, 41, 1, 17).rect(hem[1]!, 34, 41, 1, 17));
    part(p, (l) => l.rect(hem[1]!, 25, 40, 13, 2).rect(hem[2]!, 25, 40, 7, 1));
  }
  if (look === 'rovo') { // petali sovrapposti, tralcio in vita e rosa sulla spalla
    for (const y of [59, 53, 47]) for (let i = 0; i < 4; i += 1) { const half = 8 + (y - 42) * 0.42; on(p, skirt, (l) => { const cx = 31 - half + ((i + 0.5) / 4) * half * 2; l.ellipse(skirt[0]!, cx, y + 0.8, half / 3.4, 4.4).ellipse(skirt[i < 2 ? 2 : 1]!, cx, y, half / 3.6, 4).ellipse(skirt[i < 2 ? 3 : 2]!, cx - 0.8, y + 1.6, half / 6, 1.2); }); }
    part(p, (l) => tube(l, hem, curve([[24, 42, 1.2], [31, 43.5, 1.3], [38, 41, 1.2]])));
    part(p, (l) => tube(l, hem, curve([[37, 41, 1.2], [31, 36, 1.2], [27, 31, 1.1], [23, 27, 0.9]])));
    for (const [x, y] of [[34, 36], [28, 35], [31, 41], [24, 31]] as const) p.dot(BONES[3]!, x, y).dot(BONES[3]!, x, y - 1);
    part(p, (l) => stamp(l, 20, 22, { d: skirt[0]!, m: skirt[1]!, l: skirt[2]!, h: skirt[3]! }, ['..hhl..', '.hllmm.', 'hldddml', 'hldhdmm', 'lmdddmd', '.lmmmd.', '..mdd..']));
  }
  if (look === 'ossa') { // corsetto a costole, laccio e balza d'osso
    for (const y of [29, 32, 35, 38]) p.line(BONES[0]!, [[24 + (y - 29) / 3, y], [28, y + 1.4]]).line(BONES[0]!, [[34, y + 1.4], [38 - (y - 29) / 3, y]]);
    p.rect(skirt[0]!, 30, 27, 2, 13); for (const y of [28, 31, 34, 37]) p.rect(BONES[3]!, 29, y, 4, 1);
    for (let i = 0; i < 6; i += 1) part(p, (l) => tube(l, BONES, [[25 + i * 2.4, 42, 1.3], [22 + i * 3.6, 47, 0.9]]));
    on(p, skirt, (l) => { for (let x = 13; x < 48; x += 5) l.poly(BONES[2]!, [[x, 61], [x + 2.5, 55], [x + 5, 61]]); });
  }
  part(p, (l) => orb(l, skin, 22, 41, 2.6, 2.4));
  // Metro da sarta al collo, con le tacche.
  part(p, (l) => l.poly(TAPE[1], [[27, 24], [30, 25], [28, 44], [25, 44]]).poly(TAPE[1], [[35, 24], [38, 24], [39, 37], [36, 37]]));
  for (let y = 27; y < 44; y += 3) { p.rect(TAPE[0], 27, y, 2, 1); if (y < 36) p.rect(TAPE[0], 37, y, 2, 1); }
  // Braccio davanti, appoggiato alle forbici.
  part(p, (l) => tube(l, top, curve([[39, 28, 3.8], [43, 37, 3.4], [49, 40, 2.8]])));
  part(p, (l) => stamp(l, 48, 37, key, FIST));
  // Puntaspilli al polso.
  part(p, (l) => orb(l, hair, 45.5, 36.5, 2.4, 2.2)); p.dot(IRON[3]!, 45, 33).dot(GOLD, 47, 33);
  // Collo lungo e colletto.
  part(p, (l) => cloth(l, skin, [[30, 19], [36, 19], [36, 26], [30, 26]]));
  part(p, (l) => l.poly(hem[1]!, [[27, 24], [33, 27], [39, 24], [38, 28], [33, 29.4], [28, 28]]).line(hem.at(-1)!, [[28, 25], [32, 27]]));
  // Chignon trafitto dagli spilloni.
  for (const [x1, y1, x2, y2, c] of [[31, 13, 11, 3, GOLD], [22, 16, 28, 0, '#8fd0f8']] as const) { part(p, (l) => l.line(IRON[3]!, [[x1, y1], [x2, y2]])); part(p, (l) => l.ellipse(c, x2, y2 + 0.6, 1.4, 1.4)); }
  part(p, (l) => orb(l, hair, 22, 9.5, 8, 7.6));
  on(p, hair, (l) => l.line(hair[0]!, [[16, 12], [20, 15], [26, 14], [28, 9]]).line(hair[0]!, [[18, 8], [22, 11], [26, 8], [23, 4]]).line('#e9dcd6', [[16, 7], [19, 4], [23, 3]]));
  for (const [x1, y1, x2, y2] of [[31, 13, 28, 11.5], [15, 5, 11, 3]] as const) p.line(IRON[3]!, [[x1, y1], [x2, y2]]);
  // Viso affilato, mento alto.
  part(p, (l) => orb(l, skin, 28, 16.5, 1.8, 2.4));
  part(p, (l) => { orb(l, skin, 34, 14, 6.6, 7.6); orb(l, skin, 36, 19, 4, 4.2); });
  stamp(p, 31, 10, { ...key, v: '#6f8a3a', r: '#b02a3c', s: IRON[3]!, D: skin[0]! }, [
    'kk......kk', '.kkk..kkk.', '..........', '.kkkk.kkkk', '.wkkw.wkkw', '.....h....', '.....hh...', '.....hhD..', '..........', '...rrrrsss', '....rr....', '.k........']);
  // Capelli tirati, ciocca bianca.
  part(p, (l) => l.poly(hair[1]!, [[26, 15], [27, 8], [33, 5], [39, 6], [41, 10], [37, 8.6], [32, 9.6], [29, 14], [28, 18]]).line(hair[3]!, [[28, 9], [33, 6], [38, 7]]).line('#e9dcd6', [[29, 11], [34, 7], [37, 7]]));
  part(p, (l) => l.ellipse(GOLD, 28, 21, 1.2, 1.4));
  return p;
}

// ---------------------------------------------------------------- Broumotto

/** Panno marrone quasi nero, con inserti verdi. */
const COAT: Tones = ['#140e12', '#261b1c', '#3b2b28', '#58433a'];
const GREEN: Tones = ['#24493a', '#356a4c', '#5a9466', '#86bd7c'];
const OAK: Tones = ['#4a2f28', '#7a5038', '#a67648', '#cc9c62'];

/** La vecchia porta del mulino: assi, traverse di ferro, fascia verde. */
function door(p: Pix, x: number, y: number): void {
  part(p, (l) => cloth(l, OAK, [[x, y + 4], [x + 10, y], [x + 20, y + 4], [x + 20, y + 33], [x + 10, y + 38], [x, y + 33]]));
  for (const dx of [5, 10, 15]) p.line(OAK[0]!, [[x + dx, y + (dx === 10 ? 1 : 3)], [x + dx, y + (dx === 10 ? 37 : 35)]]);
  p.poly(GREEN[1]!, [[x + 1, y + 16], [x + 20, y + 16], [x + 20, y + 22], [x + 1, y + 22]]).rect(GREEN[2]!, x + 1, y + 16, 19, 2).ellipse('#b4e050', x + 10, y + 19, 2, 2);
  for (const dy of [8, 29]) { p.rect(IRON[1]!, x + 1, y + dy, 19, 3).rect(IRON[2]!, x + 1, y + dy, 19, 1); for (const dx of [2, 10, 17]) p.dot(IRON[3]!, x + dx, y + dy + 1); }
}
export function drawDoor(): Pix { const p = new Pix(24, 42); door(p, 2, 2); return p; }
/** Novizio con le braccia tese in avanti, per portare qualcosa in due. */
export function drawRecruit(): Pix {
  const p = new Pix(30, 40);
  const robe: Tones = ['#1b352c', '#2f5744', '#4d7c58', '#6f9c6c'];
  part(p, (l) => { for (const x of [9, 15]) l.rect('#5c3f3c', x, 35, 5, 3).rect('#33222c', x, 37, 6, 1); });
  part(p, (l) => cloth(l, robe, [[8, 17], [18, 17], [20, 36], [6, 36]], 0.2));
  part(p, (l) => { orb(l, robe, 13, 11, 7, 8); l.poly(robe[1]!, [[7, 7], [12, 1], [15, 4]]); });
  p.ellipse(INK, 16, 12, 3.6, 4.4).ellipse('#d8a98c', 16.4, 13, 2.6, 3).rect(INK, 15, 12, 1, 2).rect(INK, 18, 12, 1, 2).rect('#a9775f', 16, 15, 2, 1);
  part(p, (l) => tube(l, robe, [[13, 21, 2.8], [23, 24, 2.4]]));
  part(p, (l) => l.rect('#d8a98c', 24, 22, 4, 4).rect('#a9775f', 24, 25, 4, 1));
  return p;
}

/** Senza ordini di difesa o riposo è pronto a caricare. Il centro della tela è il suo posto in campo. */
function broumotto(look?: 'scudo' | 'riposo'): Pix {
  const p = new Pix(104, 64);
  const skin: Tones = ['#8f5a50', '#c98a72', '#e8b698', '#f8d8bc'];
  const beard: Tones = ['#8f8aa0', '#c4bfd0', '#e6e2ec', '#ffffff'];
  const key = skinKey(skin);
  const wheel = (x: number, y: number, r: number): void => {
    // Ruota da carro: cerchio di legno, raggi e mozzo.
    const spokes = r > 8 ? 8 : 4;
    part(p, (l) => {
      for (let i = 0; i < spokes; i += 1) { const a = (i / spokes) * Math.PI * 2 + 0.39; l.line(OAK[i % 2 ? 1 : 2]!, [[x, y], [x + Math.cos(a) * (r - 1), y + Math.sin(a) * (r - 1)]]); }
      tube(l, OAK, Array.from({ length: 33 }, (_, i) => [x + Math.cos((i / 16) * Math.PI) * (r - 1.6), y + Math.sin((i / 16) * Math.PI) * (r - 1.6), r > 8 ? 1.7 : 1.1] as const));
    });
    part(p, (l) => orb(l, OAK, x, y, r * 0.24, r * 0.24)); p.dot(GOLD, x, y);
  };
  // Schienale di quercia, con le maniglie.
  part(p, (l) => tube(l, OAK, [[33, 21, 2], [26, 19, 1.6]]));
  part(p, (l) => cloth(l, OAK, [[31, 17], [37, 17], [38, 44], [32, 44]]));
  for (const y of [21, 30, 39]) p.rect(IRON[2]!, 33, y, 2, 2);
  // Ruota davanti e pedana.
  part(p, (l) => tube(l, OAK, [[48, 42, 2.4], [66, 46, 2], [72, 54, 2]]));
  part(p, (l) => cloth(l, OAK, [[66, 51], [80, 51], [82, 47], [84, 47], [82, 55], [66, 55]]));
  wheel(70, 57, 5.4);
  // Gambe piegate, stivali lucidi sulla pedana.
  part(p, (l) => tube(l, COAT.slice(0, 3), curve([[46, 38, 5], [62, 37, 4.8], [66, 46, 3.6]])));
  part(p, (l) => { tube(l, ['#0f0b0f', '#1e1719', '#332a2b'], [[66, 43, 3.4], [68, 49, 3]]); l.poly('#1e1719', [[65, 47], [71, 46], [77, 49], [77, 51], [65, 51]]).line('#6b5a50', [[69, 47], [74, 49]]); });
  // Busto largo, cappotto da ufficiale.
  part(p, (l) => cloth(l, COAT, [[37, 21], [57, 21], [60, 28], [57, 42], [38, 42], [35, 30]], 0.1));
  p.line(GREEN[1]!, [[49, 23], [50, 41]]).line(GREEN[2]!, [[50, 23], [51, 41]]); for (const y of [27, 32, 37]) p.rect(GOLD, 53, y, 2, 2);
  part(p, (l) => l.rect(GREEN[1]!, 37, 38, 21, 3).rect(GOLD, 49, 38, 4, 3));
  for (const [x, c] of [[40, '#b23a50'], [44, '#8fd0f8']] as const) p.rect(c, x, 28, 3, 2).ellipse(GOLD, x + 1, 32, 1.4, 1.4);
  // Sedile, ruota grande e braccio sul cerchione.
  part(p, (l) => cloth(l, OAK, [[34, 41], [62, 41], [62, 45], [34, 45]]));
  wheel(44, 48, 13.4);
  part(p, (l) => tube(l, COAT, curve([[39, 25, 4.8], [33, 34, 4.4], [41, 39, 3.6]])));
  p.line(GREEN[2]!, [[37, 36], [36, 40]]).line(GREEN[1]!, [[38, 36], [37, 41]]);
  part(p, (l) => orb(l, skin, 43, 39.5, 3, 2.6));
  part(p, (l) => l.rect(GREEN[1]!, 35, 20, 9, 3).rect(GREEN[3]!, 35, 20, 9, 1)); for (const x of [35, 38, 41]) p.rect(GREEN[2]!, x, 23, 1, 2);
  // Collo, fischietto.
  part(p, (l) => cloth(l, skin, [[46, 17], [55, 17], [56, 23], [46, 23]]));
  part(p, (l) => l.poly(GREEN[1]!, [[44, 21], [51, 25], [58, 21], [58, 25], [51, 28], [44, 25]]).line(GREEN[3]!, [[45, 22], [50, 25]]));
  p.line(BONES[3]!, [[46, 24], [48, 32]]); part(p, (l) => l.rect(IRON[3]!, 46, 32, 5, 3).rect(IRON[1]!, 49, 32, 1, 1));
  // Testa quadrata, un occhio strizzato, baffoni.
  part(p, (l) => orb(l, skin, 44, 14, 2, 2.8));
  part(p, (l) => { orb(l, skin, 51, 12.5, 7.6, 8); l.poly(skin[2]!, [[47, 14], [58, 13], [58, 20], [54, 22], [47, 20]]).line(skin[1]!, [[47, 20], [54, 21]]); });
  p.rect(beard[1]!, 44, 9, 3, 6).rect(beard[2]!, 44, 9, 1, 5);
  stamp(p, 47, 9, { ...key, g: beard[1]!, G: beard[3]!, D: skin[0]! }, ['GGGG..GGGG', '.ggg...ggg', '......wwkk', 'kkkk..wwkk', '.DD.......']);
  part(p, (l) => l.poly(skin[2]!, [[56, 14], [59, 13], [62, 16], [60, 18], [55, 18]]).line(skin[3]!, [[57, 14], [59, 15]]));
  part(p, (l) => { tube(l, beard.slice(1), curve([[56, 17.6, 2], [50, 19, 2.4], [45, 18, 1.8], [42, 14.6, 0.8]])); tube(l, beard.slice(1), curve([[57, 17.6, 2], [61, 19, 1.8], [64, 16, 0.8]])); });
  p.rect(skin[0]!, 53, 21, 4, 1);
  // Berretto con la Linfa.
  part(p, (l) => l.poly(COAT[2]!, [[42, 6], [45, 1], [58, 0], [63, 4], [60, 7], [43, 8]]).poly(COAT[3]!, [[46, 2], [57, 1], [59, 3], [46, 4]]).rect(GREEN[2]!, 43, 5, 18, 2));
  part(p, (l) => l.poly('#1f1a2c', [[52, 7], [62, 5], [67, 7], [57, 9]]).line('#756a88', [[55, 7], [62, 6]]));
  p.ellipse('#b4e050', 55, 3.5, 1.6, 1.6);
  // Braccio davanti: il bastone di comando, la tazza o lo scudo.
  const cuff = (x: number, y: number): void => { p.line(GREEN[1]!, [[x, y - 3], [x + 2, y + 2]]).line(GREEN[2]!, [[x + 1, y - 3], [x + 3, y + 2]]); };
  if (look === 'riposo') {
    part(p, (l) => tube(l, OAK, [[60, 40, 1.4], [84, 34, 1.4]]));
    part(p, (l) => tube(l, COAT, curve([[56, 26, 4.6], [62, 34, 4.2], [68, 28, 3.4]]))); cuff(65, 30);
    part(p, (l) => { l.rect(IRON[2]!, 69, 19, 7, 8).rect(IRON[3]!, 69, 19, 2, 8).rect(IRON[1]!, 74, 19, 2, 8).line(IRON[2]!, [[77, 21], [79, 22], [79, 24], [76, 25]]); });
    p.rect('#7d5847', 70, 19, 5, 1); part(p, (l) => orb(l, skin, 70, 26, 2.8, 2.6));
    for (const x of [70, 74]) p.line('#e6e2ec', [[x, 16], [x + 1, 14], [x, 12], [x + 1, 10]]);
  } else {
    part(p, (l) => tube(l, OAK, [[62, 35, 1.8], [82, 9, 1.8]]));
    for (const [x, y] of [[62, 35], [82, 9]] as const) part(p, (l) => orb(l, ['#a8702c', GOLD, '#f6d674'], x, y, 2.8, 2.8));
    part(p, (l) => tube(l, COAT, curve([[56, 26, 4.6], [62, 34, 4.2], [68, 29, 3.4]]))); cuff(65, 31);
    part(p, (l) => orb(l, skin, 69.5, 26.5, 3.2, 3)); p.line(skin[0]!, [[68, 27], [71, 28]]);
  }
  if (look === 'scudo') door(p, 64, 20);
  // Tela stretta, stesso centro.
  const out = new Pix(68, 64); p.each((c, x, y) => out.dot(c, x - 18, y));
  return out;
}

// ---------------------------------------------------------------- Suor Gramigna

/** `spoglia`: con i rovi spezzati, grigi e a pezzi. */
function gramigna(look?: 'spoglia'): Pix {
  const p = new Pix(64, 64);
  const habit: Tones = ['#17132a', '#1a3430', '#2a4f43', '#417058'];
  const veil: Tones = ['#17132a', '#272040', '#3d335a', '#5c4f7c'];
  const skin: Tones = ['#5c4f7c', '#c3b6b2', '#e6dbd0', BONES[3]!];
  const vine: Tones = look ? ['#2b2632', '#5a5059', '#8c8182'] : ['#2a4f43', '#5f8c38', '#a5c850'];
  const key = skinKey(skin);
  /** Rovo vivo con le spine alternate. */
  const bramble = (knots: readonly Knot[]): void => part(p, (l) => {
    const path = curve(knots); const gap = [Math.floor(path.length * 0.42), Math.floor(path.length * 0.66)] as const;
    if (look) { tube(l, vine, path.slice(0, gap[0])); tube(l, vine, path.slice(gap[1])); } else tube(l, vine, path);
    for (let i = 4; i + 2 < path.length; i += 6) {
      if (look && i >= gap[0] - 1 && i <= gap[1]) continue;
      const [x, y, q] = path[i]!; const [x2, y2] = path[i + 1]!; const n = Math.hypot(x2 - x, y2 - y) || 1; const way = i % 12 === 4 ? 1 : -1;
      const [ox, oy] = [(-(y2 - y) / n) * way, ((x2 - x) / n) * way];
      l.dot(skin[3]!, x + ox * (q + 0.6), y + oy * (q + 0.6)).dot(skin[3]!, x + ox * (q + 1.4), y + oy * (q + 1.4));
    }
  });
  const rose = (x: number, y: number): void => part(p, (l) => stamp(l, x, y, look ? { d: '#33222c', m: '#6b5248', l: '#6b5248' } : { d: '#563b3e', m: '#b23a50', l: '#b23a50' }, ['.lm.', 'lmdm', 'mdmd', '.md.']));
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
  stamp(p, 32, 18, { ...key, g: '#a5c850', D: skin[0]!, v: veil[3]! }, [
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
  cocciniglia: (look?: 'rovo' | 'ossa') => Pix;
  broumotto: (look?: 'scudo' | 'riposo') => Pix;
  gramigna: (look?: 'spoglia') => Pix;
  bandecus: (look?: 'offeso') => Pix;
} = { cocciniglia, broumotto, gramigna, bandecus };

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
