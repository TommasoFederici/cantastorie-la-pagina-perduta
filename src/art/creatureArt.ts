import type { CreatureId } from '../data/creatures';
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
/** Goccia appesa. */
function drip(p: Pix, body: string, shine: string, x: number, y: number): void { p.rect(body, x, y, 1, 3).rect(body, x - 1, y + 1, 2, 2).dot(shine, x - 1, y + 1); }

/** Occhio squadrato con angoli smussati, bordo scuro e pupilla. */
function eye(p: Pix, white: string, x: number, y: number, w: number, h: number, px: number, py: number): void {
  p.rect(INK, x, y - 1, w, h + 2).rect(INK, x - 1, y, w + 2, h).rect(white, x, y, w, h).rect(INK, px, py, 2, 3);
}

// Figure da battaglia 64x64, rivolte a destra, piedi intorno a y=60. I nemici vengono specchiati nella scena.
export const CREATURE_ART: Record<CreatureId, () => Pix> = {
  spinello() {
    const p = new Pix(64, 64);
    // Zampette in corsa.
    part(p, (l) => { tube(l, BARK, [[27, 50, 2.4], [23, 56, 2], [17, 57, 2.2]]); tube(l, BARK, [[38, 50, 2.4], [42, 56, 2], [42, 59, 1.8], [47, 59, 1.8]]); });
    // Spine pettinate all'indietro dalla fretta.
    part(p, (l) => {
      for (const [x, y, tx, ty] of [[44, 29, 47, 20], [37, 27, 35, 14], [28, 28, 21, 15], [22, 33, 10, 23], [19, 39, 5, 35], [20, 45, 7, 46], [24, 50, 13, 53], [47, 34, 55, 28], [48, 46, 55, 49]] as const) {
        tube(l, ['#76803f', '#b9b965', '#eee9a8'], [[x, y, 3.2], [(x + tx) / 2, (y + ty) / 2, 2], [tx, ty, 0.7]]);
      }
    });
    part(p, (l) => orb(l, LEAVES, 33, 40, 16, 14, 0.12));
    for (const [x, y] of [[23, 34], [31, 30], [20, 42], [27, 48], [39, 50], [28, 40]] as const) {
      p.line(LEAVES[3]!, [[x - 3, y], [x, y - 2], [x + 2, y - 1]]).line(LEAVES[0]!, [[x - 2, y + 2], [x + 1, y + 2], [x + 3, y]]);
    }
    // Broncio: occhioni di traverso, guancia gonfia.
    eye(p, '#f7cf6a', 31, 37, 7, 7, 35, 39); eye(p, '#f7cf6a', 42, 37, 6, 7, 45, 39);
    p.dot('#fff6d8', 35, 39).dot('#fff6d8', 45, 39);
    p.poly(LEAVES[1]!, [[29, 33], [39, 37], [39, 40], [29, 37]]).poly(LEAVES[1]!, [[49, 34], [41, 37], [41, 40], [49, 37]]);
    p.line(INK, [[29, 36], [39, 40]], 2).line(INK, [[41, 40], [48, 37]], 2);
    p.line(INK, [[36, 49], [38, 47], [42, 46], [45, 48]]).line(LEAVES[3]!, [[38, 49], [42, 48]]);
    // Un braccino sul fianco.
    part(p, (l) => tube(l, BARK, [[24, 43, 1.8], [17, 47, 1.6], [24, 51, 1.8]]));
    // Bacca e foglioline.
    part(p, (l) => { tube(l, LEAVES, [[33, 27, 2], [40, 24, 2.2], [45, 25, 0.8]]); orb(l, ['#7a2338', '#c23e50', '#f0909a'], 31, 24, 4, 4); });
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
    const hide: Tones = ['#4a3358', '#775379', '#a98098', '#d9b6b4']; const puff: Tones = ['#5d7a34', '#9cbe48', '#e2f08c'];
    const feet: Tones = [hide[0]!, BARK[2]!, BARK[3]!];
    part(p, (l) => { tube(l, feet, [[24, 53, 3], [21, 59, 2.4], [26, 60, 1.8]]); tube(l, feet, [[41, 53, 3], [42, 59, 2.4], [47, 60, 1.8]]); });
    // Camini delle spore, tappati a fatica.
    part(p, (l) => { tube(l, hide, [[20, 22, 5], [15, 11, 3.4]]); tube(l, hide, [[34, 18, 5], [35, 6, 3.6]]); tube(l, hide, [[48, 23, 4], [54, 14, 2.8]]); });
    part(p, (l) => { orb(l, puff, 14, 9, 4, 3); orb(l, puff, 35, 5, 4, 3); orb(l, puff, 55, 12, 3, 3); });
    part(p, (l) => orb(l, hide, 32, 35, 24, 20, 0.1));
    for (const [x, y, r] of [[18, 27, 3], [24, 20, 2.4], [13, 37, 2.4], [21, 37, 2], [39, 18, 1.8], [8, 33, 1.4]] as const) { p.ellipse(hide[0]!, x + 0.5, y + 0.5, r + 0.6, r + 0.4); orb(p, puff, x, y, r, r - 0.4); }
    // Gonna di foglie.
    part(p, (l) => { for (const [x, y] of [[12, 48], [51, 48], [18, 51], [46, 51], [25, 53], [39, 53], [32, 54]] as const) orb(l, LEAVES, x, y, 5.5, 4.4, 0.2); });
    for (const x of [16, 23, 30, 37, 44]) p.line(LEAVES[0]!, [[x, 48], [x + 1, 51], [x, 54]]);
    // Guance piene, bocca serrata, occhi che implorano.
    part(p, (l) => orb(l, hide, 29, 41, 7, 6)); part(p, (l) => orb(l, hide, 49, 41, 6, 6));
    p.rect('#e58f8f', 26, 40, 5, 2).rect('#e58f8f', 48, 40, 4, 2);
    p.rect(INK, 36, 40, 7, 4).rect(hide[2]!, 37, 40, 5, 1).rect(hide[1]!, 37, 43, 5, 1).rect(hide[0]!, 39, 40, 1, 1);
    p.ellipse(INK, 33, 30, 4.6, 5).ellipse(INK, 45, 30, 4.2, 5).ellipse('#f3ecd6', 33, 30, 3.4, 4).ellipse('#f3ecd6', 45, 30, 3, 4);
    p.rect(INK, 34, 29, 2, 3).rect(INK, 46, 29, 2, 3).line(hide[0]!, [[28, 25], [34, 22]], 2).line(hide[0]!, [[44, 22], [49, 25]], 2);
    for (const [x, y, s] of [[5, 17, 2], [24, 8, 2], [46, 6, 2], [59, 27, 2], [4, 30, 1], [44, 11, 1], [60, 6, 1], [26, 3, 1]] as const) p.rect(s > 1 ? puff[2]! : puff[1]!, x, y, s, s);
    return p;
  },
  tintore() {
    const p = new Pix(64, 64);
    const pale: Tones = ['#66647c', '#9896aa', '#c3c2cd', '#e6e4e6']; const dye: Tones = ['#1f3372', '#3459ad', '#5d90dc'];
    const rag: Tones = ['#3a3648', '#59546a', '#7f7a8e'];
    // Braccio dietro, molle, con la mano gocciolante.
    part(p, (l) => { tube(l, rag, [[23, 27, 4], [16, 34, 3.4]]); tube(l, pale, [[16, 34, 2.4], [13, 42, 2.4]]); tube(l, dye, [[13, 42, 2.8], [12, 48, 3.2], [10, 54, 1.2]]); tube(l, dye, [[13, 48, 2], [15, 54, 1.2]]); });
    // Gambe magre.
    part(p, (l) => { tube(l, rag, [[27, 44, 4], [24, 52, 3]]); tube(l, pale, [[24, 53, 2.2], [23, 58, 2.2], [28, 59, 2]]); });
    part(p, (l) => { tube(l, rag, [[35, 44, 4], [38, 52, 3]]); tube(l, pale, [[38, 53, 2.2], [38, 58, 2.2], [44, 59, 2]]); });
    part(p, (l) => cloth(l, rag, [[22, 24], [34, 21], [43, 26], [41, 46], [38, 50], [35, 46], [31, 51], [27, 47], [22, 50]], 0.25));
    // Grembiule con le macchie di una carriera.
    part(p, (l) => cloth(l, [pale[1]!, '#c2baa4', '#e8e1ca'], [[30, 25], [40, 26], [44, 48], [36, 51], [28, 48]]));
    p.ellipse('#a83e78', 34, 34, 3.4, 2.6).rect('#a83e78', 33, 36, 1, 4).ellipse('#dca437', 39, 41, 3, 2.4).rect('#dca437', 40, 43, 1, 3).ellipse(dye[1]!, 32, 44, 2.6, 2.4).rect(dye[1]!, 37, 29, 2, 2).dot('#a83e78', 37, 37).dot('#dca437', 35, 46);
    // Testa china in avanti.
    part(p, (l) => { tube(l, pale, [[34, 24, 3], [38, 18, 3]]); orb(l, pale, 39, 14, 8, 9); orb(l, pale, 42, 21, 5, 4); });
    // Occhi spenti sotto palpebre pesanti, naso lungo, bocca storta.
    eye(p, pale[3]!, 35, 13, 5, 5, 38, 15); eye(p, pale[3]!, 43, 13, 3, 5, 44, 15);
    p.rect(dye[2]!, 38, 15, 2, 2).rect(dye[2]!, 44, 15, 2, 2).rect(pale[1]!, 35, 12, 5, 3).rect(pale[1]!, 43, 12, 3, 3).rect(INK, 34, 14, 7, 1).rect(INK, 42, 14, 5, 1);
    p.rect(pale[3]!, 40, 16, 2, 4).rect(pale[0]!, 40, 20, 3, 1).ellipse(INK, 41, 23.4, 3.4, 1.8).rect(pale[3]!, 39, 22, 1, 1).rect(pale[3]!, 42, 22, 1, 2);
    // Capelli fradici di tinta.
    part(p, (l) => { for (const pts of [[[38, 5, 2.4], [31, 9, 2.6], [29, 17, 1.8], [30, 25, 0.8]], [[36, 5, 2.2], [27, 10, 1.8], [25, 20, 0.8]], [[38, 5, 2.4], [44, 6, 1.8], [48, 11, 0.8]], [[36, 5, 2], [33, 2, 0.8]]] as const) tube(l, [dye[0]!, '#35467c', dye[2]!], pts); });
    // Manata in arrivo.
    part(p, (l) => {
      tube(l, rag, [[30, 28, 4], [38, 33, 3.6]]); tube(l, pale, [[39, 33, 2.6], [46, 34, 2.4]]); tube(l, dye, [[46, 34, 2.8], [53, 31, 3.8]]);
      for (const [x, y] of [[53, 22], [58, 23], [60, 28], [59, 34]] as const) tube(l, dye, [[54, 31, 2], [x, y, 1.4]]);
    });
    drip(p, dye[1]!, dye[2]!, 11, 57); drip(p, dye[1]!, dye[2]!, 52, 38); drip(p, dye[1]!, dye[2]!, 55, 45);
    return p;
  },
  mugnaio() {
    const p = new Pix(64, 64);
    const skin: Tones = ['#38545c', '#5f8583', '#8fb3a2', '#c6dcc0']; const shirt: Tones = ['#2c3340', '#46505c', '#66737a'];
    const linen: Tones = [shirt[2]!, '#b3ae9b', '#ddd7c0', '#f7f3e2']; const sack: Tones = ['#584838', '#8a7252', '#b89c70']; const wet = '#5b94c8'; const shine = linen[3]!;
    // Pozza personale.
    p.ellipse(skin[0]!, 32, 59, 27, 3).line(wet, [[10, 58], [20, 57]]).line(wet, [[46, 60], [55, 59]]);
    // Sacco fradicio sulla spalla.
    part(p, (l) => { orb(l, sack, 13, 26, 11, 13, 0.14); tube(l, sack, [[19, 15, 4], [24, 11, 2.4]]); });
    p.line(sack[0]!, [[6, 22], [10, 25], [9, 32]]).line(sack[0]!, [[13, 29], [18, 34]]);
    part(p, (l) => { tube(l, shirt, [[24, 48, 5], [23, 55, 4]]); tube(l, sack, [[22, 57, 3.4], [28, 58, 2.6]]); });
    part(p, (l) => { tube(l, shirt, [[41, 48, 5], [42, 55, 4]]); tube(l, sack, [[42, 57, 3.4], [48, 58, 2.6]]); });
    part(p, (l) => { orb(l, shirt, 33, 38, 18, 16); orb(l, shirt, 33, 28, 13, 8); });
    part(p, (l) => cloth(l, linen, [[31, 27], [43, 27], [50, 36], [51, 45], [47, 53], [30, 54], [25, 45], [27, 34]], 0.16));
    p.line(linen[1]!, [[31, 44], [46, 44]]).line(linen[0]!, [[31, 45], [32, 50], [44, 50], [46, 45]]).ellipse('#6b8b48', 40, 33, 2.6, 1.8).dot('#6b8b48', 43, 35).dot('#6b8b48', 37, 36);
    // Testa larga, doppio mento, aria di rimprovero.
    part(p, (l) => { orb(l, skin, 38, 23, 10, 6); orb(l, skin, 38, 15, 9, 9); });
    eye(p, linen[3]!, 35, 13, 5, 5, 38, 14); eye(p, linen[3]!, 43, 13, 4, 5, 45, 14);
    p.rect(skin[1]!, 35, 12, 5, 2).rect(skin[1]!, 43, 12, 4, 2).line(INK, [[33, 11], [40, 14]]).line(INK, [[42, 14], [47, 11]]);
    p.rect(skin[3]!, 40, 17, 3, 3).rect(skin[0]!, 40, 20, 4, 1).rect(skin[1]!, 43, 19, 1, 1).line(INK, [[36, 24], [38, 22], [43, 22], [46, 24]]).line(skin[0]!, [[32, 26], [39, 28], [45, 26]]);
    // Berretto floscio e un'alga che non se n'è accorta.
    part(p, (l) => { tube(l, linen, [[38, 6, 4.5], [30, 6, 4.5], [25, 13, 3]]); tube(l, linen, [[31, 9, 2.2], [46, 8, 2.2]]); });
    p.line('#6b8b48', [[32, 5], [30, 10], [31, 15], [29, 20]], 2).dot(skin[0]!, 30, 12).dot(skin[0]!, 30, 17);
    // Un braccio regge il sacco, l'altro sul fianco.
    part(p, (l) => { tube(l, shirt, [[24, 28, 5], [20, 33, 4]]); tube(l, skin, [[20, 33, 3.2], [17, 25, 3], [21, 17, 3.2]]); });
    part(p, (l) => { tube(l, shirt, [[45, 30, 5], [53, 35, 4]]); tube(l, skin, [[54, 36, 3.2], [55, 42, 3], [48, 45, 3.2]]); });
    for (const [x, y] of [[7, 42], [15, 44], [57, 50], [20, 39], [34, 55]] as const) drip(p, wet, shine, x, y);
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
      [[45, 38], [51, 38], [54, 45], [53, 56]], [[46, 34], [50, 22], [55, 15], [61, 7]],
    ], 2);
    // Addome peloso.
    part(p, (l) => {
      for (let i = 0; i < 26; i += 1) { const a = (i / 26) * Math.PI * 2; const r = 17 + noise(i, 3) * 2; l.line(fur[i > 12 && i < 22 ? 2 : 0]!, [[19 + Math.cos(a) * 13, 22 + Math.sin(a) * 12], [Math.max(2, 19 + Math.cos(a) * r), 22 + Math.sin(a) * (r - 1.5)]]); }
      orb(l, fur, 19, 22, 15.5, 14.5, 0.16);
    });
    // Segno verde: un sigillo storto.
    p.ellipse('#4f7a32', 19, 21, 7, 7).ellipse(fur[1]!, 19, 21, 4.6, 4.6).line(GLOW, [[13, 19], [15, 16], [18, 15]], 2).line('#9cc84a', [[19, 11], [18, 21], [22, 24], [20, 31]], 2);
    legs(fur, [
      [[35, 41], [19, 41], [9, 43], [4, 60]], [[37, 43], [26, 46], [21, 51], [20, 60]],
      [[43, 43], [44, 48], [42, 54], [42, 60]], [[46, 40], [56, 37], [60, 44], [61, 60]],
    ], 2.5);
    part(p, (l) => { orb(l, fur, 42, 34, 11, 10, 0.16); for (const [x, y] of [[34, 26], [37, 23], [41, 22], [45, 23]] as const) l.line(fur[2]!, [[x, y], [x + 1, y + 4]]); });
    // Zanne e otto occhi, tutti su di te.
    part(p, (l) => { tube(l, fur, [[43, 43, 2.8], [44, 46, 2]]); tube(l, fur, [[50, 42, 2.6], [51, 45, 2]]); });
    part(p, (l) => { tube(l, BONES.slice(1), [[44, 48, 1.6], [46, 53, 0.8]]); tube(l, BONES.slice(1), [[51, 47, 1.6], [51, 52, 0.8]]); });
    const red = '#d23c3c'; const spark = '#ffc2ae';
    for (const [x, y] of [[36, 28], [41, 26], [46, 26], [50, 29], [34, 33], [35, 39]] as const) p.rect(INK, x - 1, y, 5, 3).rect(INK, x, y - 1, 3, 5).rect(red, x, y, 3, 3).dot(spark, x, y).dot('#7c1c2c', x + 2, y + 2);
    for (const [x, y, w] of [[39, 32, 6], [47, 32, 5]] as const) eye(p, red, x, y, w, 6, x + w - 3, y + 2);
    for (const [x, y] of [[39, 32], [44, 32], [47, 32], [51, 32], [39, 37], [44, 37], [47, 37], [51, 37]] as const) p.dot(INK, x, y);
    p.rect(spark, 40, 33, 2, 2).rect(spark, 48, 33, 1, 2).rect('#7c1c2c', 40, 37, 4, 1).rect('#7c1c2c', 48, 37, 3, 1);
    return p;
  },
};
