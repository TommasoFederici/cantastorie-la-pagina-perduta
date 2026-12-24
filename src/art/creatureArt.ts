import type { CreatureId } from '../data/creatures';
import { IMPORTED } from './imported';
import { INK, noise, Pix, type Point } from './pixels';

/** Toni dallo scuro al chiaro. */
type Tones = readonly string[];
/** Punto di un tubo: x, y, raggio. */
type Knot = readonly [x: number, y: number, r: number];

const BARK: Tones = ['#33232f', '#563b3e', '#7d5847', '#a88058'];
const LEAVES: Tones = ['#1f3530', '#335a3c', '#568444', '#8fb452'];
const BONES: Tones = ['#6f675f', '#a89f8b', '#d3cab1', '#f3ecd6'];
const GLOW = '#c3e860';

const tone = (t: Tones, v: number): string => t[Math.max(0, Math.min(t.length - 1, Math.floor(v * t.length)))]!;
/** Luce da in alto a sinistra su una superficie curva; (nx, ny) è la normale vista di fronte. */
function lit(nx: number, ny: number): number {
  const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
  return (0.58 * nz - 0.52 * nx - 0.62 * ny + 0.3) / 1.32;
}
/** Volume tondo; grain aggiunge una grana ripetibile. */
function orb(p: Pix, t: Tones, cx: number, cy: number, rx: number, ry: number, grain = 0): void {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y += 1) for (let x = Math.floor(cx - rx); x <= cx + rx; x += 1) {
    const nx = (x - cx) / (rx + 0.3); const ny = (y - cy) / (ry + 0.3);
    if (nx * nx + ny * ny < 0.97) p.dot(tone(t, lit(nx, ny) + (noise(x, y, cx) - 0.5) * grain), x, y);
  }
}
/** Arto affusolato e continuo; ridge incide venature lungo la forma. */
function tube(p: Pix, t: Tones, knots: readonly Knot[], ridge = 0): void {
  for (let y = 0; y < p.h; y += 1) for (let x = 0; x < p.w; x += 1) {
    let best = 1; let nx = 0; let ny = 0; let side = 0; let along = 0;
    for (let i = 0; i + 1 < knots.length; i += 1) {
      const [x1, y1, r1] = knots[i]!; const [x2, y2, r2] = knots[i + 1]!;
      const dx = x2 - x1; const dy = y2 - y1; const len = dx * dx + dy * dy;
      const k = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / len));
      const r = r1 + (r2 - r1) * k; const ox = (x - x1 - dx * k) / r; const oy = (y - y1 - dy * k) / r; const d = Math.hypot(ox, oy);
      if (d < best) { best = d; nx = ox; ny = oy; side = (ox * dy - oy * dx) / Math.sqrt(len); along = i * 3 + k * 3; }
    }
    if (best < 1) p.dot(tone(t, lit(nx, ny) - (ridge && noise(Math.round(side * 3.4), Math.floor(along)) > 0.6 ? ridge : 0)), x, y);
  }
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

/** Occhio squadrato con angoli smussati, bordo scuro e pupilla. */
function eye(p: Pix, white: string, x: number, y: number, w: number, h: number, px: number, py: number): void {
  p.rect(INK, x, y - 1, w, h + 2).rect(INK, x - 1, y, w + 2, h).rect(white, x, y, w, h).rect(INK, px, py, 2, 3);
}

// Figure da battaglia 64x64, rivolte a destra, piedi intorno a y=60. I nemici vengono specchiati nella scena.
/** I disegni fatti da codice: di riserva, e base per rifarli fuori con tools/export-sprites.mjs. */
export const DRAWN_CREATURES: Record<CreatureId, () => Pix> = {
  spinello() {
    const p = new Pix(64, 64);
    const feet: Tones = BARK.slice(1); const red = '#c8402f';
    // Zampette in corsa.
    part(p, (l) => { tube(l, feet, [[27, 50, 2.6], [23, 56, 2.2], [17, 57, 2.4]]); tube(l, feet, [[38, 50, 2.6], [42, 56, 2.2], [42, 59, 2], [47, 59, 2]]); });
    // Spuntoni: pochi, corti e larghi alla base.
    const horn: Tones = ['#76803f', '#b9b965', '#eee9a8'];
    for (const [x, y, tx, ty] of [[47, 32, 54, 25], [39, 27, 42, 18], [29, 27, 26, 18], [21, 32, 13, 26], [18, 41, 9, 41], [22, 49, 14, 54]] as const) part(p, (l) => tube(l, horn, [[x, y, 4.6], [tx, ty, 0.9]]));
    part(p, (l) => orb(l, LEAVES, 33, 40, 16, 14, 0.12));
    for (const [x, y] of [[23, 34], [31, 30], [20, 42], [27, 49], [39, 51], [27, 41], [40, 30]] as const) {
      p.line(LEAVES[3]!, [[x - 3, y], [x, y - 2], [x + 2, y - 1]]).line(LEAVES[0]!, [[x - 2, y + 2], [x + 1, y + 2], [x + 3, y]]);
    }
    // Due spuntoni anche sul dorso.
    for (const [x, y] of [[23, 40], [32, 31]] as const) part(p, (l) => tube(l, horn, [[x, y, 2.8], [x - 3, y - 5, 0.8]]));
    // Occhi arrossati, a mezz'asta.
    for (const [x, w, px] of [[30, 8, 35], [42, 7, 46]] as const) {
      eye(p, '#f4b8a8', x, 35, w, 8, px, 39);
      p.rect(red, x, 42, w, 1).dot(red, x, 40).dot(red, x + 1, 41).dot(red, x + w - 1, 40);
      p.rect(LEAVES[2]!, x, 35, w, 3).rect(LEAVES[3]!, x, 35, w - 2, 1).rect(INK, x, 38, w, 1);
    }
    // Mezzo sorriso.
    p.line(INK, [[35, 47], [38, 49], [43, 49], [47, 46]]).dot(INK, 48, 45).line(LEAVES[3]!, [[38, 51], [43, 51]]);
    return p;
  },
  radicante() {
    const p = new Pix(64, 64);
    // Ramo posteriore alzato.
    part(p, (l) => { tube(l, BARK, [[24, 34, 3.6], [13, 31, 3], [9, 20, 2.4], [4, 13, 1]]); tube(l, BARK, [[9, 21, 2], [12, 13, 1.4], [11, 8, 0.8]]); tube(l, BARK, [[12, 29, 2], [5, 29, 1.4], [3, 25, 0.8]]); });
    // Radici.
    part(p, (l) => { tube(l, BARK, [[27, 49, 5], [17, 54, 3.4], [10, 53, 2.2], [4, 58, 1.2]], 0.2); tube(l, BARK, [[37, 49, 5], [47, 53, 3.4], [54, 52, 2.2], [60, 57, 1.2]], 0.2); });
    part(p, (l) => { tube(l, BARK, [[28, 50, 5], [22, 57, 3], [15, 60, 1.4]]); tube(l, BARK, [[34, 51, 5], [40, 57, 3], [48, 60, 1.4]]); tube(l, BARK, [[31, 51, 5], [31, 57, 3], [28, 60, 1.4]]); });
    // Tronco storto, spezzato in cima.
    part(p, (l) => {
      tube(l, BARK, [[32, 53, 9], [27, 44, 9], [33, 32, 10], [30, 19, 9]], 0.22);
      for (const [x, y, tx, ty] of [[24, 16, 20, 5], [31, 13, 33, 4], [36, 16, 42, 8]] as const) tube(l, BARK, [[x, y, 4], [tx, ty, 0.8]]);
    });
    // Ciuffi superstiti e muschio.
    for (const [x, y, dx, dy] of [[20, 7, -7, 3], [20, 6, -6, -3], [21, 6, 0, -4], [21, 7, 5, 4], [42, 9, 7, 3], [42, 8, 6, -3], [42, 8, 0, -5]] as const) {
      part(p, (l) => tube(l, LEAVES, [[x, y, 1.2], [x + dx * 0.55, y + dy * 0.55, 2.5], [x + dx, y + dy, 0.7]]));
    }
    for (const [x, y] of [[20, 44], [22, 41], [24, 46], [27, 53], [23, 50], [21, 47], [26, 49], [24, 36]] as const) p.rect(LEAVES[2]!, x, y, 3, 1).rect(LEAVES[1]!, x, y + 1, 2, 1);
    // Occhi nei nodi del legno, spaiati.
    p.ellipse(BARK[3]!, 30, 23, 5.2, 5.2).ellipse(INK, 30.4, 23.4, 4.2, 4.4).ellipse(BARK[2]!, 39, 22, 2.8, 3.8).ellipse(INK, 39, 22.4, 2.4, 3.2);
    p.rect(GLOW, 31, 22, 3, 3).rect(GLOW, 39, 22, 2, 2).rect('#6f9a3a', 31, 24, 3, 1);
    p.line(BARK[0]!, [[25, 18], [34, 20]], 2);
    // Bocca: una crepa con schegge.
    p.poly(INK, [[27, 32], [32, 34], [36, 32], [42, 31], [41, 37], [36, 41], [30, 39]]);
    for (const [x, y, h] of [[30, 33, 3], [35, 33, 2], [39, 32, 3], [33, 38, 2], [37, 38, 2]] as const) p.rect(BARK[3]!, x, y, 1, h);
    // Ramo anteriore teso, con dita di rametto.
    part(p, (l) => {
      tube(l, BARK, [[37, 42, 3.6], [47, 42, 3.2], [53, 33, 2.6]], 0.15);
      for (const [tx, ty, mx, my] of [[50, 19, 50, 27], [57, 18, 56, 26], [61, 26, 59, 30], [61, 35, 58, 35]] as const) tube(l, BARK, [[53, 33, 2.4], [mx, my, 1.7], [tx, ty, 0.9]]);
    });
    return p;
  },
  sporone() {
    const p = new Pix(64, 64);
    const cap: Tones = ['#3d2350', '#6b3a72', '#9c5a94', '#d391b8']; const flesh: Tones = ['#5e5470', '#948aa0', '#cbbfc0', '#f0e6d2'];
    const spore: Tones = ['#5d7a34', '#9cbe48', '#e2f08c'];
    // Braccio e gamba dietro.
    part(p, (l) => { tube(l, flesh.slice(0, 3), [[26, 35, 2.4], [15, 38, 2], [9, 33, 1.8]]); for (const [x, y] of [[3, 30], [5, 26], [10, 26]] as const) tube(l, flesh.slice(0, 3), [[9, 33, 1.6], [x, y, 0.7]]); });
    part(p, (l) => tube(l, flesh.slice(0, 3), [[27, 47, 3.4], [19, 51, 2.6], [14, 57, 2], [9, 58, 1.6]]));
    // Gamba davanti, piegata nello slancio.
    part(p, (l) => tube(l, flesh, [[34, 47, 3.6], [43, 49, 2.8], [42, 58, 2.2], [49, 59, 1.7]]));
    // Gambo magro, inclinato in avanti.
    part(p, (l) => tube(l, flesh, [[30, 48, 6], [32, 40, 5.4], [36, 30, 8.5], [37, 25, 9]], 0.14));
    // Volto: occhi accesi nell'ombra del cappello, ghigno storto.
    for (let y = 24; y < 35; y += 1) for (let x = 24; x < 50; x += 1) if (p.get(x, y) && p.get(x, y) !== INK) p.dot(flesh[0]!, x, y);
    p.poly(GLOW, [[30, 29], [37, 32], [37, 35], [31, 34]]).poly(GLOW, [[46, 29], [40, 32], [40, 35], [45, 34]]);
    p.rect(INK, 34, 32, 2, 2).rect(INK, 42, 32, 2, 2);
    p.poly(INK, [[30, 36], [37, 37], [45, 35], [43, 40], [37, 42], [32, 40]]);
    for (const x of [33, 36, 39, 42]) p.rect(flesh[3]!, x, 37, 1, 2);
    p.rect(flesh[3]!, 35, 40, 1, 1).rect(flesh[3]!, 39, 40, 1, 1);
    // Cappello: lamelle sotto, cupola storta sopra.
    part(p, (l) => {
      l.ellipse(cap[0]!, 35, 24, 24, 5);
      for (let k = -5; k <= 5; k += 1) l.line(k % 2 ? spore[0]! : cap[1]!, [[35 + k * 2.4, 22], [35 + k * 4.2, 28 - Math.abs(k) * 0.5]]);
    });
    part(p, (l) => {
      const dome = new Pix(64, 64); orb(dome, cap, 34, 24, 27, 21, 0.1);
      dome.each((c, x, y) => { if (y <= 23 + Math.round(((x - 34) / 27) ** 2 * 3)) l.dot(c, x, y); });
    });
    // Sacche di spore pronte a scoppiare.
    for (const [x, y, r] of [[22, 15, 4], [36, 9, 3.4], [48, 17, 3.6], [34, 19, 2], [12, 21, 2.2]] as const) part(p, (l) => orb(l, spore, x, y, r, r));
    // Braccio davanti, artigli aperti.
    part(p, (l) => {
      tube(l, flesh, [[36, 42, 2.8], [46, 44, 2.3], [53, 39, 2.2]]);
      for (const [x, y] of [[54, 31], [60, 33], [61, 40], [57, 45]] as const) tube(l, flesh, [[53, 39, 1.9], [x, y, 0.7]]);
    });
    // Spore nell'aria.
    for (const [x, y] of [[5, 15], [8, 9], [53, 7], [58, 12], [60, 22]] as const) p.rect(spore[2]!, x, y, 2, 2);
    for (const [x, y] of [[3, 20], [50, 3], [62, 17]] as const) p.dot(spore[1]!, x, y);
    return p;
  },
  minatore() {
    const p = new Pix(64, 64);
    const skin: Tones = ['#4c5f52', '#7f9878', '#bccb9f']; const beard: Tones = ['#6e2a2a', '#a8482e', '#d9783f'];
    const hide = BARK.slice(0, 3); const steel: Tones = ['#4f5a74', '#8390ab', '#cfdcf0'];
    const coat: Tones = [BARK[0]!, steel[0]!, steel[1]!];
    // Braccio dietro, pugno chiuso.
    part(p, (l) => tube(l, coat, [[18, 37, 4.4], [11, 43, 3.8], [12, 48, 3]]));
    part(p, (l) => orb(l, skin, 13, 51, 3.8, 3.6));
    // Gambe corte e stivaloni.
    for (const x of [21, 34]) { part(p, (l) => tube(l, steel.slice(0, 2), [[x + 1, 50, 4.6], [x, 56, 4]])); part(p, (l) => tube(l, hide, [[x - 1, 57, 3.6], [x + 5, 58, 3.2]])); }
    // Busto a botte, cintura.
    part(p, (l) => orb(l, coat, 28, 43, 14, 12, 0.1));
    // Cappotto strappato: sotto ci sono le costole.
    p.poly(INK, [[14, 40], [21, 38], [23, 48], [17, 49]]); for (const y of [41, 44, 47]) p.line(skin[2]!, [[16, y], [22, y - 1]]);
    p.line(INK, [[16, 50], [22, 53], [34, 53], [41, 50]], 3).rect('#f2a541', 27, 51, 4, 4).rect(INK, 28, 52, 2, 2);
    // Testa.
    part(p, (l) => { orb(l, skin, 21, 28, 3, 4); orb(l, skin, 31, 27, 11, 10); });
    // Barba lunga, a ciocche, sporca di polvere.
    part(p, (l) => {
      for (const [x, y, tx, ty] of [[23, 35, 20, 45], [27, 37, 25, 50], [35, 37, 36, 49], [38, 35, 40, 43], [31, 38, 31, 53]] as const) tube(l, beard, [[x, y, 4.2], [(x + tx) / 2, (y + ty) / 2, 4], [tx, ty, 0.9]]);
    });
    for (const [x, y] of [[25, 41], [30, 43], [34, 40], [33, 47], [22, 39], [37, 39]] as const) p.line(beard[0]!, [[x, y], [x, y + 4]]);
    for (const [x, y] of [[27, 43], [35, 45]] as const) p.dot(skin[2]!, x, y).dot(skin[2]!, x + 1, y + 1);
    // Orbite vuote con un lume in fondo, naso rosicchiato, denti.
    p.ellipse(INK, 28, 26, 3.6, 3.4).ellipse(INK, 37, 26, 3.2, 3.4).rect(GLOW, 28, 25, 3, 3).rect(GLOW, 37, 25, 2, 3);
    p.poly(INK, [[32, 28], [34, 28], [35, 31], [31, 31]]);
    p.rect(INK, 26, 33, 12, 4); for (const x of [27, 29, 32, 34, 36]) p.rect(skin[2]!, x, 33, 1, 2); p.rect(skin[2]!, 30, 36).rect(skin[2]!, 35, 36);
    // Elmetto ammaccato con la candela accesa.
    part(p, (l) => {
      const dome = new Pix(64, 64); orb(dome, steel, 31, 21, 12, 11);
      dome.each((c, x, y) => { if (y <= 19) l.dot(c, x, y); });
      l.rect(steel[1]!, 18, 19, 27, 2).rect(steel[2]!, 20, 19, 12, 1).rect(steel[0]!, 18, 21, 27, 1);
    });
    p.line(steel[0]!, [[24, 13], [26, 15], [25, 17]]);
    part(p, (l) => l.rect(skin[2]!, 33, 7, 4, 4).rect(skin[1]!, 36, 8, 1, 3));
    part(p, (l) => l.poly('#f2a541', [[35, 0], [38, 4], [36, 7], [34, 7], [32, 4]]).rect('#fbe9a0', 34, 4, 2, 3));
    // Piccone alzato.
    part(p, (l) => tube(l, hide, [[42, 50, 1.9], [54, 16, 1.9]]));
    part(p, (l) => tube(l, steel, [[43, 18, 0.8], [47, 13, 2.2], [54, 12, 3], [60, 17, 2.2], [63, 25, 0.8]]));
    // Braccio davanti che lo stringe.
    part(p, (l) => tube(l, coat, [[40, 41, 4], [47, 44, 3.4], [48, 41, 3]]));
    part(p, (l) => orb(l, skin, 47, 38, 3.8, 3.6));
    p.line(skin[0]!, [[46, 37], [49, 38]]).line(skin[0]!, [[46, 39], [48, 40]]);
    return p;
  },
  panettiere() {
    const p = new Pix(64, 64);
    const skin: Tones = ['#4d6f70', '#7fa79a', '#c0d8c0']; const linen: Tones = ['#8f8a94', '#d9d2c2', '#f7f2e2'];
    const crust: Tones = ['#7a4a2c', '#b97a3e', '#e3ad62', '#f5d595']; const [mold, scarf] = ['#6f9a3a', '#a8324a'];
    // Braccio dietro, mano sul fianco.
    part(p, (l) => tube(l, linen, [[17, 35, 4.6], [8, 42, 4], [13, 49, 3.2]]));
    part(p, (l) => orb(l, skin, 15, 50, 3.4, 3));
    // Gambe corte, zoccoli.
    for (const x of [21, 35]) { part(p, (l) => tube(l, skin, [[x, 52, 4], [x, 56, 3.4]])); part(p, (l) => tube(l, [BARK[0]!, crust[0]!], [[x - 2, 58, 3], [x + 4, 58, 2.8]])); }
    // Pancione, giacca a doppio petto.
    part(p, (l) => orb(l, linen, 28, 43, 17, 13));
    for (const y of [38, 43, 48]) p.rect(linen[0]!, 25, y, 2, 2).rect(linen[0]!, 35, y, 2, 2);
    p.line(linen[0]!, [[31, 35], [32, 45], [31, 54]]);
    // Strappo sul fianco: costole.
    p.poly(INK, [[13, 40], [19, 37], [24, 41], [23, 50], [17, 52], [13, 47]]); for (const y of [40, 44, 48]) p.line(skin[2]!, [[14, y + 1], [18, y], [22, y + 1]], 2).line(skin[1]!, [[15, y + 2], [21, y + 2]]);
    // Muffa e farina.
    for (const [x, y] of [[38, 51], [40, 50], [39, 52], [27, 52], [28, 53]] as const) p.rect(mold, x, y, 2, 1);
    // Testa, fazzoletto.
    part(p, (l) => { orb(l, skin, 21, 27, 3, 4); orb(l, skin, 31, 25, 11, 10); });
    part(p, (l) => l.poly(scarf, [[21, 33], [41, 33], [38, 37], [33, 37], [36, 42], [31, 40], [29, 37], [23, 37]]));
    // Orbite scavate, naso a patata, baffi a manubrio, denti scoperti.
    p.ellipse(INK, 27, 22, 3.4, 3).ellipse(INK, 37, 22, 3, 3).rect(GLOW, 27, 22, 3, 2).rect(GLOW, 37, 22, 2, 2);
    p.line(skin[0]!, [[23, 19], [30, 20]], 2).line(skin[0]!, [[34, 20], [40, 19]], 2);
    p.rect(INK, 27, 30, 11, 4); for (const x of [28, 30, 32, 34, 36]) p.rect(linen[2]!, x, 31, 1, 2);
    part(p, (l) => { tube(l, [BARK[0]!, crust[0]!], [[33, 28, 2.4], [26, 30, 2], [21, 26, 0.8]]); tube(l, [BARK[0]!, crust[0]!], [[33, 28, 2.4], [40, 30, 2], [45, 26, 0.8]]); });
    part(p, (l) => orb(l, skin, 33, 26, 3, 2.6));
    // Cappello alto, afflosciato da un lato.
    part(p, (l) => { for (const [x, y, r] of [[36, 8, 6], [29, 6, 6], [22, 9, 6.5], [16, 13, 4.5]] as const) orb(l, linen, x, y, r, r); l.rect(linen[1]!, 21, 12, 21, 5).rect(linen[2]!, 21, 12, 12, 5).rect(linen[0]!, 21, 16, 21, 1); });
    for (const x of [25, 30, 35]) p.rect(linen[0]!, x, 9, 1, 3);
    for (const [x, y] of [[15, 14], [17, 15], [14, 12]] as const) p.rect(mold, x, y, 2, 1);
    // Filone raffermo, lungo come una clava, con i tagli e la muffa.
    part(p, (l) => tube(l, crust, [[45, 50, 3.4], [50, 36, 4.8], [56, 18, 5], [59, 8, 3.2]]));
    for (const [x, y] of [[49, 33], [51, 26], [54, 19], [56, 12]] as const) p.line(crust[3]!, [[x - 1, y - 2], [x + 4, y + 1]], 2).line(crust[0]!, [[x - 1, y], [x + 4, y + 3]]);
    for (const [x, y] of [[56, 24], [57, 25], [51, 39], [58, 15]] as const) p.rect(mold, x, y, 2, 2);
    // Braccio davanti.
    part(p, (l) => tube(l, linen, [[40, 37, 4.6], [47, 46, 4]]));
    part(p, (l) => orb(l, skin, 48, 43, 4, 3.8));
    p.line(skin[0]!, [[47, 42], [50, 43]]).line(skin[0]!, [[47, 44], [50, 45]]);
    // Briciole.
    for (const [x, y] of [[53, 47], [57, 52], [50, 56]] as const) p.rect(crust[2]!, x, y, 2, 1);
    return p;
  },
  becchino() {
    const p = new Pix(64, 64);
    const coat: Tones = ['#1f1a2c', '#352e45', '#524865', '#756a88']; const wood: Tones = [coat[0]!, BARK[1]!, BARK[2]!, BARK[3]!]; const iron: Tones = [coat[2]!, '#8490a6', '#d5deea']; const paper = '#f3ecd6';
    // Badile piantato a terra.
    part(p, (l) => tube(l, wood, [[55, 20, 2], [55, 58, 2]]));
    part(p, (l) => cloth(l, iron, [[50, 8], [60, 8], [62, 11], [61, 19], [55, 25], [50, 19], [49, 11]]));
    p.line(iron[0]!, [[55, 14], [55, 22]]).rect(wood[1]!, 50, 8, 10, 2).rect(wood[1]!, 51, 10, 3, 1).rect(wood[1]!, 56, 10, 3, 1).dot(wood[1]!, 58, 11);
    for (const x of [25, 39]) part(p, (l) => { tube(l, BONES, [[x, 48, 2], [x, 56, 2]]); tube(l, wood, [[x, 57, 3], [x + 6, 58, 2.6]]); });
    // Cappotto sbrindellato, aperto sulle costole.
    part(p, (l) => cloth(l, coat, [[22, 26], [30, 23], [40, 23], [45, 27], [46, 40], [49, 54], [44, 51], [41, 55], [36, 51], [31, 56], [27, 51], [21, 55], [16, 53], [20, 40]], 0.22));
    p.poly(INK, [[31, 24], [40, 24], [40, 38], [36, 44], [32, 38]]);
    for (let y = 26; y < 38; y += 3) p.line(BONES[2]!, [[32, y + 1], [35, y], [39, y + 1]]);
    p.rect(BONES[1]!, 35, 24, 2, 17).line(coat[3]!, [[30, 24], [31, 38], [35, 45]]);
    // Teschio perplesso.
    part(p, (l) => { orb(l, BONES, 35, 15, 9, 8); orb(l, BONES, 38, 22, 6, 4); });
    p.rect(INK, 33, 14, 5, 6).rect(INK, 32, 15, 7, 4).rect(INK, 41, 14, 3, 6).rect(INK, 40, 15, 4, 4).rect(GLOW, 34, 17, 2, 2).rect(GLOW, 41, 17, 2, 2).rect(INK, 39, 20, 1, 2);
    p.rect(INK, 34, 24, 9, 1); for (const x of [35, 37, 39, 41]) p.rect(INK, x, 23, 1, 3);
    // Cappello vissuto, un po' di traverso.
    part(p, (l) => cloth(l, coat, [[26, 9], [26, 3], [29, 2], [33, 4], [39, 2], [41, 4], [42, 9]]));
    part(p, (l) => { tube(l, coat, [[21, 11, 1.6], [28, 9, 2], [40, 9, 2], [47, 7, 1.4]]); });
    p.line('#8a3a4a', [[27, 6], [34, 7], [41, 6]], 2);
    // Mano sul badile.
    part(p, (l) => tube(l, coat, [[43, 29, 4], [49, 38, 3.4], [52, 37, 2.8]])); part(p, (l) => orb(l, BONES, 55, 36, 3, 3)); p.line(BONES[0]!, [[54, 36], [57, 36]]);
    // Registro aperto, pagina sbagliata.
    part(p, (l) => tube(l, coat, [[24, 29, 4], [18, 38, 3.8], [21, 43, 3.2]]));
    part(p, (l) => l.poly('#8a3a4a', [[17, 34], [26, 37], [36, 34], [36, 46], [26, 49], [17, 46]]));
    p.poly(paper, [[18, 33], [25, 35], [25, 47], [18, 44]]).poly(paper, [[27, 35], [35, 33], [35, 44], [27, 47]]).rect(BONES[1]!, 25, 35, 2, 12);
    for (const y of [37, 39, 41]) p.line(BONES[0]!, [[20, y - 1], [23, y]]).line(BONES[0]!, [[28, y], [33, y - 1]]);
    p.line('#8a3a4a', [[29, 43], [32, 42]]);
    part(p, (l) => orb(l, BONES, 21, 47, 3, 2.4)); p.rect(BONES[0]!, 20, 47, 1, 2).rect(BONES[0]!, 22, 47, 1, 2);
    return p;
  },
  ragno() {
    const p = new Pix(64, 64);
    const fur: Tones = ['#241b35', '#3d2f55', '#5f4c7c', '#8b77a4']; const far: Tones = [fur[0]!, '#2e2340', '#43345c'];
    const legs = (t: Tones, all: readonly (readonly [number, number])[][], r: number): void => {
      for (const [a, b, c, d] of all) part(p, (l) => {
        tube(l, t, [[...a!, r], [...b!, r], [...c!, r * 0.8], [...d!, 0.9]]);
        for (const [q, s] of [[b!, c!], [c!, d!]] as const) for (const k of [0.25, 0.6]) l.dot(t[2]!, q[0] + (s[0] - q[0]) * k - r - 0.4, q[1] + (s[1] - q[1]) * k);
      });
    };
    legs(far, [
      [[34, 38], [22, 34], [14, 41], [12, 55]], [[37, 40], [32, 42], [30, 48], [30, 56]],
      [[45, 38], [51, 38], [54, 45], [53, 56]], [[46, 34], [50, 19], [57, 14], [62, 27]],
    ], 2);
    // Addome peloso.
    part(p, (l) => {
      for (let i = 0; i < 26; i += 1) { const a = (i / 26) * Math.PI * 2; const r = 17 + noise(i, 3) * 2; l.line(fur[i > 12 && i < 22 ? 2 : 0]!, [[19 + Math.cos(a) * 13, 22 + Math.sin(a) * 12], [Math.max(2, 19 + Math.cos(a) * r), 22 + Math.sin(a) * (r - 1.5)]]); }
      orb(l, fur, 19, 22, 15.5, 14.5, 0.16);
    });
    // Sul dorso, una macchia a forma di teschio.
    p.ellipse('#4f7a32', 19, 20, 7.6, 6.8).rect('#4f7a32', 15, 25, 9, 5).ellipse('#9cc84a', 18.6, 19.6, 6.6, 5.8).rect('#9cc84a', 15, 24, 8, 4).ellipse(GLOW, 16.5, 16.5, 3, 2);
    p.ellipse(INK, 16, 21, 2, 2.2).ellipse(INK, 22, 21, 2, 2.2).rect(INK, 19, 24, 1, 2); for (const x of [17, 19, 21]) p.rect(INK, x, 27, 1, 2);
    legs(fur, [
      [[35, 41], [19, 41], [9, 43], [4, 60]], [[37, 43], [26, 46], [21, 51], [20, 60]],
      [[43, 43], [44, 48], [42, 54], [42, 60]], [[46, 40], [56, 37], [60, 44], [61, 60]],
    ], 2.5);
    part(p, (l) => { orb(l, fur, 42, 34, 11, 10, 0.16); for (const [x, y] of [[34, 26], [37, 23], [41, 22], [45, 23]] as const) l.line(fur[2]!, [[x, y], [x + 1, y + 4]]); });
    // Zanne e otto occhi, tutti su di te.
    part(p, (l) => { tube(l, fur, [[43, 42, 3.6], [44, 46, 3]]); tube(l, fur, [[51, 41, 3.4], [52, 45, 2.8]]); });
    part(p, (l) => { tube(l, BONES.slice(1), [[44, 48, 2.4], [45, 53, 1.8], [48, 57, 0.7]]); tube(l, BONES.slice(1), [[53, 47, 2.3], [54, 52, 1.7], [51, 56, 0.7]]); });
    p.rect(GLOW, 48, 59, 2, 2).dot(GLOW, 48, 58);
    const red = '#d23c3c'; const spark = '#ffc2ae';
    for (const [x, y] of [[36, 28], [41, 26], [46, 26], [50, 29], [34, 33], [35, 39]] as const) p.rect(INK, x - 1, y, 5, 3).rect(INK, x, y - 1, 3, 5).rect(red, x, y, 3, 3).dot(spark, x, y).dot('#7c1c2c', x + 2, y + 2);
    for (const [x, y, w] of [[39, 32, 6], [47, 32, 5]] as const) eye(p, red, x, y, w, 6, x + w - 3, y + 2);
    for (const [x, y] of [[39, 32], [44, 32], [47, 32], [51, 32], [39, 37], [44, 37], [47, 37], [51, 37]] as const) p.dot(INK, x, y);
    p.rect(spark, 40, 33, 2, 2).rect(spark, 48, 33, 1, 2).rect('#7c1c2c', 40, 37, 4, 1).rect('#7c1c2c', 48, 37, 3, 1);
    return p;
  },
};

/** Gli sprite importati prendono il posto di quelli da codice. */
export const CREATURE_ART = Object.fromEntries(Object.entries(DRAWN_CREATURES).map(([id, draw]) => {
  const image = IMPORTED[id];
  return [id, image ? () => Pix.of(image) : draw];
})) as Record<CreatureId, () => Pix>;
