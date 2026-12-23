import type * as Phaser from 'phaser';
import type { EndingId } from '../data/finale';
import { addTexture, INK, noise, Pix, type Point, type Ramp } from './pixels';

const W = 240; const H = 160;
const CANDLE = '#f2a541';
const GOLD: Ramp = ['#8a5a2c', '#d0923a', '#fbe08a'];

/** Rumore morbido: macchie larghe circa `size` pixel. */
function blotch(x: number, y: number, size: number, salt: number): number {
  const gx = Math.floor(x / size); const gy = Math.floor(y / size);
  const fx = x / size - gx; const fy = y / size - gy;
  const u = fx * fx * (3 - 2 * fx); const v = fy * fy * (3 - 2 * fy);
  const top = noise(gx, gy, salt) * (1 - u) + noise(gx + 1, gy, salt) * u;
  const low = noise(gx, gy + 1, salt) * (1 - u) + noise(gx + 1, gy + 1, salt) * u;
  return top * (1 - v) + low * v;
}
function mix(from: string, to: string, t: number): string {
  const channel = (c: string, i: number) => parseInt(c.slice(i, i + 2), 16);
  return `#${[1, 3, 5].map((i) => Math.round(channel(from, i) * (1 - t) + channel(to, i) * t).toString(16).padStart(2, '0')).join('')}`;
}
function tint(p: Pix, to: string, t: number, cx: number, cy: number, rx: number, ry: number): void {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y += 1) for (let x = Math.floor(cx - rx); x <= cx + rx; x += 1) {
    const c = p.get(x, y);
    if (c && ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) p.dot(mix(c, to, t), x, y);
  }
}
/** Fasce di colore con passaggio a retino. */
function bands(p: Pix, colors: readonly string[], from: number, to: number): void {
  const order = [0, 2, 3, 1];
  for (let y = from; y < to; y += 1) for (let x = 0; x < W; x += 1) {
    const level = ((y - from) / (to - from)) * (colors.length - 1); const base = Math.floor(level);
    p.dot(colors[Math.min(colors.length - 1, base + ((level - base) * 4 > order[(x % 2) + (y % 2) * 2]! + 0.5 ? 1 : 0))]!, x, y);
  }
}
function ridge(p: Pix, c: string, base: number, tall: number, size: number, salt: number, edge?: string): void {
  for (let x = 0; x < W; x += 1) {
    const y = Math.round(base - blotch(x, 0, size, salt) * tall);
    p.rect(c, x, y, 1, 120 - y);
    if (edge) p.dot(edge, x, y);
  }
}
function mist(p: Pix, c: string, from: number, to: number, salt: number, t = 0.4, floor = 0.5): void {
  for (let y = from; y < to; y += 1) for (let x = 0; x < W; x += 1) {
    const fade = Math.min(1, (y - from) / 6, (to - y) / 6);
    const m = blotch(x, y * 3, 36, salt) * fade;
    if (m > floor + 0.12 || (m > floor && (x + y) % 2 === 0)) p.dot(mix(p.get(x, y)!, c, t), x, y);
  }
}
function soil(p: Pix, tones: readonly string[], from: number, blade: string): void {
  for (let y = from; y < H; y += 1) for (let x = 0; x < W; x += 1) p.dot(tones[Math.max(0, Math.min(4, Math.floor((y - from) / 15 + blotch(x, y * 2.5, 22, 19) * 1.6 - 0.6)))]!, x, y);
  for (let x = 0; x < W; x += 1) { const h = Math.floor(noise(x >> 1, 9) * 3); p.rect(tones[0]!, x, from - h, 1, h + 1); }
  for (let i = 0; i < 110; i += 1) {
    const y = from + 4 + Math.floor(noise(i, 3) * (H - from - 8)); const x = Math.floor(noise(i, 4) * W); const c = p.get(x, y)!;
    p.rect(mix(c, i % 2 ? blade : '#171128', 0.2), x, y, 2 + Math.floor((y - from) / 16));
    if (i % 5 === 0) p.line(mix(c, blade, 0.45), [[x, y], [x - 1, y - 2]]).line(mix(c, blade, 0.45), [[x + 2, y], [x + 3, y - 3]]);
  }
}
/** Tratto pieno di due pixel. */
const thin = (p: Pix, c: string, pts: readonly Point[]): Pix => p.line(c, pts).line(c, pts.map(([x, y]) => [x, y + 1] as const)).line(c, pts.map(([x, y]) => [x + 1, y] as const));
const stamp = (p: Pix, s: Pix, x: number, y: number): void => s.each((c, i, j) => p.dot(c, x + i, y + j));
function moon(p: Pix, cx: number, cy: number, r: number, light: string, sea: string): void {
  p.ellipse(light, cx, cy, r - 0.4, r - 0.4).ellipse(sea, cx + r * 0.3, cy - r * 0.2, r * 0.3, r * 0.24).ellipse(sea, cx - r * 0.35, cy + r * 0.35, r * 0.22, r * 0.18).dot(sea, cx - r * 0.4, cy - r * 0.4);
}

interface HouseTones { wall: string; side: string; roof: string; edge: string; window: string }
function house(p: Pix, x: number, base: number, w: number, h: number, t: HouseTones): void {
  const y = base - h; const roof = Math.round(w * 0.45);
  p.rect(t.roof, x + w - 6, y - roof - 1, 3, roof);
  p.rect(t.wall, x, y, w, h).rect(t.side, x, y, Math.floor(w * 0.35), h);
  p.poly(t.roof, [[x - 2, y + 1], [x + w / 2, y - roof], [x + w + 2, y + 1]]).line(t.edge, [[x + w / 2, y - roof], [x + w + 1, y]]);
  p.rect(t.window, x + Math.floor(w * 0.5), y + 4, 3, 4).rect(t.roof, x + 3, base - 7, 4, 7);
}
interface TowerTones { wall: string; shade: string; light: string; line: string; window: string }
/** La torre di Bandecus vista da fuori: `cx, by` è il centro della base. La cupola magica che la chiude è invisibile. */
export function tower(p: Pix, cx: number, by: number, w: number, h: number, t: TowerTones): void {
  const half = Math.floor(w / 2); const left = cx - half; const top = by - h; const third = Math.max(2, Math.round(w * 0.3));
  // casa bassa addossata, mezza crollata
  const aw = Math.round(w * 0.9); const ah = Math.round(h * 0.24); const ax = left + w;
  p.rect(t.wall, ax, by - ah, aw, ah).poly(t.shade, [[ax - 1, by - ah + 1], [ax, by - ah - Math.round(w * 0.4)], [ax + aw * 0.45, by - ah - Math.round(w * 0.3)], [ax + aw + 2, by - ah + 1]]).rect(t.window, ax + Math.round(aw * 0.5), by - ah + 3, 2, 2);
  // fusto, con la base più larga
  p.poly(t.wall, [[left, top], [left + w, top], [left + w, by - h * 0.2], [left + w + 2, by], [left - 2, by], [left, by - h * 0.2]]);
  p.poly(t.shade, [[left, top], [left + third, top], [left + third, by], [left - 2, by], [left, by - h * 0.2]]).line(t.light, [[left + w - 1, top], [left + w - 1, by - h * 0.22], [left + w + 1, by - 1]]);
  // corona di merli, rotta su un lato
  const crown = Math.max(3, Math.round(h * 0.1));
  p.rect(t.wall, left - 2, top, w + 4, crown).rect(t.shade, left - 2, top, third + 2, crown).rect(t.line, left - 1, top + crown, w + 2, 1);
  for (let x = left - 2; x < left + w; x += 4) if (x < cx + half * 0.4) p.rect(x < left + third ? t.shade : t.wall, x, top - 3, 2, 3);
  for (let y = top - 1; y < top + crown; y += 1) for (let x = left + w - 1 + (y - top); x < left + w + 2; x += 1) if (y >= top) p.dot(p.get(x + 6, y) ?? t.line, x, y);
  // conci e feritoie
  for (let k = 0; k < h * 0.4; k += 1) { const x = left + 1 + Math.floor(noise(k, w, 91) * (w - 4)); const y = top + crown + 2 + Math.floor(noise(k, h, 92) * (h - crown - 4)); p.rect(t.line, x, y, 2); }
  const slit = Math.max(2, Math.round(h * 0.09));
  p.rect(t.window, cx, top + Math.round(h * 0.24), 2, slit).rect(t.window, cx + 1 - third, top + Math.round(h * 0.5), 1, slit).rect(t.line, cx - 1, by - slit - 2, 3, slit + 2);
}
/** Nebbia verde leggerissima, sfumata ai bordi. */
export function haze(p: Pix, c: string, cx: number, cy: number, rx: number, ry: number, t: number): void {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y += 1) for (let x = Math.floor(cx - rx); x <= cx + rx; x += 1) {
    const d = 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2; const under = p.get(x, y);
    if (!under || d <= 0) continue;
    const m = (0.35 + blotch(x, y * 2.6, 15, 93)) * Math.min(1, d * 1.3);
    if (m > 0.75 || (m > 0.4 && (x + y) % 2 === 0) || (m > 0.18 && x % 2 === 0 && y % 2 === 0)) p.dot(mix(under, c, t), x, y);
  }
}

/** I quattro di spalle, piedi sull'ultima riga. In ordine: Esau, Sigrid, Ludo, Axel. */
function heroesFromBehind(): Record<'esau' | 'sigrid' | 'ludo' | 'axel', Pix> {
  const make = (h: number) => new Pix(24, h);
  const esau = make(36);
  thin(thin(esau, '#5a50a8', [[8, 6], [5, 4], [5, 1]]), '#5a50a8', [[14, 6], [17, 4], [17, 1]]).rect('#2a2030', 7, 31, 4, 4).rect('#2a2030', 13, 31, 4, 4)
    .poly('#4a3344', [[6, 15], [18, 15], [20, 32], [4, 32]]).poly('#5f4354', [[7, 15], [12, 15], [11, 31], [6, 31]]).line('#33222f', [[12, 18], [12, 31]])
    .rect('#d0bc98', 4, 31, 16, 2).line('#4a3344', [[6, 17], [4, 25]], 4).line('#4a3344', [[18, 17], [20, 25]], 4)
    .rect('#d0bc98', 3, 25, 3, 2).rect('#d0bc98', 18, 25, 3, 2).rect('#6d5cd0', 3, 27, 3, 2).rect('#6d5cd0', 18, 27, 3, 2)
    .rect('#d0bc98', 7, 14, 10, 2).rect('#b8323a', 8, 13, 8, 2)
    .ellipse('#2f2a66', 12, 9, 4, 4.5).rect('#463e8a', 9, 6, 3, 3).dot('#6d5cd0', 7, 10).dot('#6d5cd0', 17, 10)
    .rect('#f2c04a', 16, 1, 3, 2)
    .dot('#2f2a66', 9, 3).dot('#2f2a66', 12, 3).dot('#2f2a66', 14, 3).dot('#2f2a66', 7, 7).dot('#2f2a66', 17, 8).rect('#2f2a66', 10, 13, 1, 1).dot('#2f2a66', 14, 13);
  const sigrid = make(35);
  sigrid.rect('#d89a7c', 7, 25, 4, 6).rect('#d89a7c', 13, 25, 4, 6).rect('#d8ccb0', 6, 28, 5, 2).rect('#d8ccb0', 13, 28, 5, 2).rect('#6a4630', 6, 30, 5, 4).rect('#6a4630', 13, 30, 5, 4)
    .rect('#d89a7c', 7, 12, 10, 11).rect('#7a5236', 7, 13, 10, 4).poly('#b8aa8e', [[6, 21], [18, 21], [19, 27], [15, 26], [12, 28], [9, 26], [5, 27]]).rect('#3c2a28', 7, 20, 10, 2)
    .line('#e0a386', [[5, 14], [3, 20], [4, 24]], 3).line('#e0a386', [[19, 14], [21, 20], [20, 24]], 3).rect('#6a4630', 2, 20, 4, 3).rect('#6a4630', 18, 20, 4, 3)
    .ball(['#9c8e78', '#d0c4a8', '#f1e8d6'], 5, 12, 3.6, 3).ball(['#9c8e78', '#d0c4a8', '#f1e8d6'], 19, 12, 3.6, 3)
    .ellipse('#2a2034', 12, 6, 5, 5.4).poly('#2a2034', [[7, 6], [17, 6], [18, 17], [15, 21], [13, 19], [10, 22], [6, 17]])
    .line('#54465e', [[9, 4], [8, 16]]).line('#54465e', [[13, 3], [13, 17]]).line('#3e3248', [[15, 6], [16, 16]]);
  const ludo = make(24);
  ludo.rect('#5a3c2c', 7, 19, 4, 4).rect('#5a3c2c', 13, 19, 4, 4).line('#8a5a3c', [[6, 13], [4, 18]], 3).line('#8a5a3c', [[18, 13], [20, 18]], 3)
    .poly('#2f2e3c', [[7, 10], [17, 10], [20, 19], [16, 21], [12, 19], [8, 21], [4, 19]]).line('#4a4b5c', [[9, 11], [7, 19]]).line('#191722', [[14, 12], [15, 19]]).rect('#5d7090', 7, 10, 10, 2)
    .poly('#d49a72', [[16, 6], [20, 3], [17, 9]]).ellipse('#a87840', 12, 6, 5, 4.6);
  for (const [x, y] of [[8, 4], [11, 2], [14, 4], [10, 6], [13, 7], [15, 7], [9, 8]] as const) ludo.rect('#d8ac62', x, y, 2, 1).dot('#7c5430', x + 1, y + 1);
  const axel = make(34);
  axel.rect('#1c1626', 8, 29, 4, 4).rect('#1c1626', 13, 29, 4, 4)
    .poly('#2c2438', [[7, 12], [17, 12], [18, 20], [22, 30], [15, 29], [12, 31], [9, 29], [2, 30], [6, 20]]).line('#4a3e58', [[8, 14], [6, 27]]).line('#1c1626', [[12, 18], [12, 29]])
    .line('#e0a83c', [[2, 30], [9, 29], [12, 31], [15, 29], [22, 30]]).line('#2c2438', [[6, 14], [4, 21]], 4).line('#2c2438', [[18, 14], [20, 21]], 4).rect('#e0a83c', 3, 20, 3, 1).rect('#e0a83c', 19, 20, 3, 1)
    .rect('#e8bc98', 3, 22, 3, 2).rect('#e8bc98', 19, 22, 3, 2).poly('#3a3048', [[2, 14], [6, 10], [18, 10], [22, 14]]).line('#e0a83c', [[2, 14], [6, 11]]).line('#e0a83c', [[22, 14], [18, 11]])
    .ellipse('#b83228', 12, 6, 4.8, 5).poly('#b83228', [[7, 6], [17, 6], [18, 16], [14, 20], [12, 18], [9, 20], [6, 16]])
    .line('#e8604a', [[9, 3], [8, 16]]).line('#e8604a', [[13, 3], [12, 15]]).line('#8a2228', [[15, 5], [16, 16]]);
  return { esau: esau.outline(), sigrid: sigrid.outline(), ludo: ludo.outline(), axel: axel.outline() };
}
function placeHeroes(p: Pix, xs: readonly [number, number, number, number], ys: readonly [number, number, number, number], shade: string, lean: number): void {
  const h = heroesFromBehind();
  (['esau', 'sigrid', 'ludo', 'axel'] as const).forEach((id, i) => {
    const x = xs[i]!; const y = ys[i]!;
    for (let k = 0; k < 14; k += 1) tint(p, shade, 0.16, x + lean * k * 1.2, y + k * 0.5, 7, 2);
    stamp(p, h[id], x - 12, y - h[id].h + 1);
  });
}

/** Bandecus in volo verso destra, con il libro sotto l'ala o con la lista tra gli artigli. */
function flyingDragon(cargo: 'libro' | 'lista'): Pix {
  const p = new Pix(116, 72);
  const skin: Ramp = ['#2c6a47', '#4b904d', '#93c060']; const belly = '#d8cc8c'; const horn = '#e8e0cc'; // gli stessi toni della battaglia
  const wing = (points: readonly Point[], wrist: Point, tips: readonly Point[], fill: string, lit: string, bone: string) => {
    p.poly(fill, points);
    tips.forEach((tip, i) => { const next = tips[i + 1]; if (next && i % 2 === 0) p.poly(lit, [wrist, [tip[0] + 2, tip[1] + 2], [(tip[0] + next[0]) / 2 + 5, (tip[1] + next[1]) / 2]]); });
    for (const tip of tips) p.line(bone, [wrist, tip]);
  };
  // ala lontana
  wing([[63, 34], [70, 10], [98, 3], [91, 12], [95, 20], [84, 21], [84, 29], [74, 34]], [70, 10], [[98, 3], [95, 20], [84, 29]], '#3a2145', '#492a50', '#1b463d');
  p.line('#1b463d', [[64, 34], [70, 10]], 3);
  // coda
  p.limb(skin, [[44, 41], [32, 46], [20, 45], [11, 39]], 6).limb(skin, [[20, 45], [11, 39], [5, 38]], 4).poly(skin[1], [[7, 36], [0, 31], [1, 39], [0, 45], [8, 41]]);
  // zampe posteriori raccolte
  p.limb([skin[0], '#3b7040', '#5c9048'], [[46, 44], [37, 50], [29, 50]], 5).line(horn, [[28, 49], [25, 50]]).line(horn, [[28, 51], [25, 53]]);
  // corpo e collo
  p.ball(skin, 55, 40, 17, 9).poly(belly, [[42, 46], [56, 47], [72, 42], [66, 48], [54, 50]]);
  for (let x = 46; x < 70; x += 4) p.line('#a0a458', [[x, 46], [x + 1, 49]]);
  p.limb(skin, [[67, 38], [78, 39], [86, 33], [92, 27]], 9); thin(p, belly, [[70, 42], [80, 42], [88, 36]]);
  // testa: muso lungo, corna all'indietro, occhio giallo
  p.ball(skin, 95, 25, 7, 5.6).poly(skin[1], [[96, 21], [110, 25], [112, 29], [96, 30]]).poly(skin[2], [[96, 21], [108, 24], [98, 24]])
    .poly(skin[0], [[95, 30], [109, 31], [106, 33], [95, 33]]).line(INK, [[99, 29], [111, 30]]).dot(INK, 109, 26);
  thin(p, '#b8a878', [[95, 19], [90, 13], [84, 11]]); thin(p, horn, [[92, 19], [86, 16], [79, 16]]);
  p.rect('#e0a63c', 85, 15, 2, 3).rect('#fbe08a', 98, 24, 3, 2).dot(INK, 100, 25).line(skin[0], [[97, 22], [102, 23]]).poly('#8a4a72', [[90, 29], [84, 30], [91, 33]]);
  for (const [x, y] of [[88, 26], [82, 32], [75, 33], [48, 31], [40, 36], [32, 41], [23, 40], [15, 38]] as const) p.poly('#8a4a72', [[x - 2, y + 2], [x - 2, y - 3], [x + 3, y + 2]]);
  if (cargo === 'libro') p.poly('#7e2430', [[45, 38], [62, 34], [65, 47], [48, 51]]).poly('#f1e8d6', [[48, 48], [64, 44], [65, 47], [49, 51]]).line('#7e2430', [[48, 51], [65, 48]]).line('#c8505a', [[46, 39], [61, 35]]).rect('#f2c04a', 53, 40, 4, 3);
  // ala vicina
  wing([[64, 37], [58, 9], [28, 2], [33, 12], [16, 16], [27, 23], [19, 31], [34, 31], [46, 38]], [58, 9], [[28, 2], [16, 16], [19, 31], [40, 35]], '#5e315c', '#7a4068', '#4b904d');
  p.line(skin[0], [[64, 37], [58, 9]], 4).line(skin[2], [[63, 35], [57, 9]], 1).line(horn, [[58, 9], [61, 4]], 2);
  if (cargo === 'libro') p.limb(skin, [[68, 43], [65, 49], [59, 48]], 4).line(horn, [[58, 46], [55, 46]]).line(horn, [[58, 49], [55, 50]]);
  else {
    // il registro aperto in lista: carta lunga che sventola
    const strip: Point[] = [[75, 48], [68, 52], [60, 52], [52, 56], [43, 55], [35, 59], [27, 57]];
    for (let i = 0; i + 1 < strip.length; i += 1) { const [a, b] = strip[i]!; const [c, d] = strip[i + 1]!; p.poly(i % 2 ? '#d8cba8' : '#f1e8d6', [[a, b], [c, d], [c, d + 6], [a, b + 6]]); for (let k = 0.2; k < 0.9; k += 0.3) { const x = a + (c - a) * k; const y = b + (d - b) * k; p.line('#8a7a68', [[x, y + 1], [x, y + 4]]); } }
    p.limb(skin, [[68, 43], [74, 46], [77, 50]], 4).line(horn, [[77, 51], [75, 54]]).line(horn, [[79, 50], [79, 53]]).rect('#7e2430', 74, 46, 4, 2);
  }
  return p.outline();
}

/** Cultista che scappa verso destra col sacco in spalla. */
function runner(step: number, sack: boolean): Pix {
  const p = new Pix(22, 21); const robe: Ramp = ['#36683e', '#549048', '#8cc05c'];
  const legs: Point[][] = step ? [[[10, 14], [6, 17], [3, 16]], [[12, 14], [15, 16], [14, 19]]] : [[[10, 14], [8, 18], [5, 19]], [[12, 14], [16, 15], [18, 18]]];
  for (const leg of legs) thin(p, '#7a5648', leg);
  p.poly(robe[1], [[9, 7], [14, 7], [15, 15], [11, 16], [4, 15], [7, 11]]).poly(robe[0], [[9, 8], [10, 8], [9, 15], [4, 15]]).line(robe[2], [[13, 8], [14, 14]]).rect('#c8a878', 9, 11, 6);
  p.poly(robe[1], [[7, 9], [6, 5], [3, 1], [11, 1], [17, 5], [16, 9]]).line(robe[2], [[7, 1], [11, 1], [15, 4]]).rect('#1a1428', 11, 4, 5, 4).rect('#fbe9a0', 14, 5, 1, 2).dot('#fbe9a0', 12, 5);
  if (sack) p.ball(['#6e5038', '#a47c50', '#d0aa70'], 5, 8, 4, 4).line('#6e5038', [[8, 5], [12, 10]]).dot(GOLD[2], 1, 11);
  else thin(thin(p, robe[2], [[13, 9], [17, 7], [18, 3]]), robe[1], [[9, 9], [4, 7], [3, 3]]).rect('#e8bc98', 18, 1, 2, 2).rect('#e8bc98', 3, 1, 2, 2);
  return p.outline();
}
/** Mucca sdraiata, muso verso destra: guarda e non si scompone. */
function cow(): Pix {
  const p = new Pix(42, 28); const hide: Ramp = ['#a89c94', '#dcd2c0', '#f6eedc'];
  p.ball(hide, 17, 17, 14, 8).rect(hide[0], 6, 22, 24, 3).ellipse('#4a3a44', 12, 14, 4.5, 4).ellipse('#4a3a44', 22, 18, 4, 3).ellipse('#4a3a44', 6, 20, 2, 2.4)
    .rect(hide[1], 25, 22, 9, 3).rect('#4a3340', 33, 22, 3, 3).rect(hide[1], 8, 23, 8, 2).rect('#4a3340', 15, 23, 3, 2)
    .line('#c8bca8', [[4, 16], [2, 21], [4, 24]]).rect('#4a3a44', 2, 23, 3, 3)
    .poly(hide[1], [[25, 13], [29, 7], [35, 7], [35, 17], [28, 20]]).rect(hide[2], 29, 6, 7, 9).rect('#4a3a44', 29, 6, 3, 5).rect('#e0a0a0', 28, 14, 9, 5).rect('#b87078', 30, 16, 1, 1).rect('#b87078', 34, 16, 1, 1).line('#b87078', [[30, 18], [34, 18]])
    .rect(INK, 30, 11, 2, 1).rect(INK, 34, 11, 2, 1).rect('#d0a0a0', 25, 7, 4, 2).rect('#d0a0a0', 36, 7, 4, 2).line('#e4d8ac', [[29, 5], [28, 2]]).line('#e4d8ac', [[35, 5], [36, 2]]).rect(GOLD[1], 28, 20, 3, 3).dot(GOLD[2], 28, 20);
  return p.outline();
}
function coin(p: Pix, x: number, y: number): void { p.rect(GOLD[1], x, y, 2, 2).dot(GOLD[2], x, y).dot(GOLD[0], x + 1, y + 1); }

/** Pianta carnivora: stelo curvo e testa a tagliola. */
function flytrap(p: Pix, root: Point, bend: Point, head: Point, r: number, dir: 1 | -1): void {
  const s = new Pix(W, H); const [x, y] = head;
  s.limb(['#24483a', '#386a42', '#5a8a4a'], [root, bend, [x - dir * r, y]], 4);
  const leaf = (at: Point, d: number) => s.poly('#386a42', [at, [at[0] + d * 7, at[1] - 6], [at[0] + d * 13, at[1] - 2], [at[0] + d * 6, at[1] + 1]]).line('#5a8a4a', [at, [at[0] + d * 11, at[1] - 3]]);
  leaf([(root[0] + bend[0]) / 2, (root[1] + bend[1]) / 2], dir); leaf([bend[0], bend[1] + 3], -dir);
  s.ball(['#2f5a3a', '#4a8046', '#7aa850'], x, y, r, r * 0.8).poly('#7a2c44', [[x - dir * r * 0.4, y], [x + dir * r * 1.2, y - r * 0.75], [x + dir * r * 1.2, y + r * 0.7]]);
  for (let i = 1; i <= 3; i += 1) { const tx = x + dir * r * (i * 0.32); const open = r * 0.18 * i; s.rect('#efe4c4', tx, y - open - 1, 1, 2).rect('#efe4c4', tx, y + open - 1, 1, 2); }
  s.dot('#b84a5a', x + 1, y - r + 2).dot('#b84a5a', x - dir * 3, y - 2);
  s.outline('#17222c').each((c, i, j) => p.dot(c, i, j));
}
/** Mucchio di offerte: monete, candelabro e libri. */
function hoard(p: Pix, cx: number, base: number, w: number, h: number, seed: number, dim: number): void {
  const s = new Pix(W, H); const c = (v: string) => mix(v, '#2c3a48', dim);
  for (let x = -w; x <= w; x += 1) { const top = Math.round(h * (1 - (x / w) ** 2) * (0.8 + noise(x >> 2, seed) * 0.25)); s.rect(c(GOLD[0]), cx + x, base - top, 1, top + 1); }
  for (let i = 0; i < w * h * 0.55; i += 1) { const x = (noise(i, seed, 1) * 2 - 1) * w; const top = h * (1 - (x / w) ** 2) * 0.88; const y = base - noise(i, seed, 2) * top; s.rect(c(GOLD[1]), cx + x, y, 3, 1); if (i % 3 === 0) s.dot(c(GOLD[2]), cx + x, y); }
  // libri
  const by = base - Math.round(h * 0.45); const bx = cx - Math.round(w * 0.75);
  for (const [k, cover] of ['#7e2f3e', '#3f5a86', '#6a4a7c'].entries()) s.rect(c(cover), bx + (k % 2), by - k * 3, 10, 3).rect(c('#e0d4b4'), bx + 7 + (k % 2), by - k * 3 + 1, 3, 1);
  // candelabro
  const kx = cx + Math.round(w * 0.3); const ky = base - Math.round(h * 0.7);
  s.rect(c(GOLD[1]), kx, ky - 9, 1, 10).line(c(GOLD[1]), [[kx - 4, ky - 9], [kx - 3, ky - 6], [kx + 3, ky - 6], [kx + 4, ky - 9]]);
  for (const d of [-4, 0, 4]) s.rect(c('#f1e8d6'), kx + d, ky - 12, 1, 3).rect(CANDLE, kx + d, ky - 14, 1, 2);
  s.outline('#1e2230').each((v, x, y) => p.dot(v, x, y));
  tint(p, CANDLE, 0.12, kx, ky - 12, 12, 9);
}

/** L'ultimo piano della torre: muro tondo, tetto sfondato da cui entra il drago. */
export function drawTowerBackdrop(): Pix {
  const p = new Pix(W, H);
  bands(p, ['#191430', '#221d42', '#2f2852', '#40356a'], 0, 60);
  for (let i = 0; i < 40; i += 1) p.dot(i % 4 ? '#8a86b4' : '#f1e8d6', 60 + noise(i, 31) * 120, noise(i, 32) * 40);
  tint(p, '#8c94b0', 0.14, 121, 17, 24, 20); moon(p, 121, 17, 10, '#efe2be', '#d2c39f');
  // muro curvo: corsi di conci, più scuri ai lati; in alto lo squarcio
  const gap = (x: number, y: number) => ((x - 120) / 54) ** 2 + ((y + 2) / 37) ** 2 + (blotch(x, y, 7, 41) - 0.5) * 0.45;
  for (let y = 0; y < 82; y += 1) for (let x = 0; x < W; x += 1) {
    const g = gap(x, y); if (g < 1) continue;
    const bend = ((x - 120) / 120) ** 2; const cy = y + 40 - bend * 9; const row = Math.floor(cy / 8); const v = cy - row * 8;
    const across = Math.asin(Math.max(-1, Math.min(1, (x - 120) / 126))) * 92 + 400 + (row % 2) * 9; const col = Math.floor(across / 18); const u = across - col * 18;
    const n = noise(col, row, 52);
    let tone = n > 0.6 ? '#454060' : n > 0.25 ? '#3e3958' : '#383350';
    if (v < 1) tone = '#565076'; if (v >= 7 || u < 1) tone = '#292440';
    if (blotch(x, y, 15, 54) > 0.68 && (x + y) % 2) tone = mix(tone, '#3f6a42', 0.45);
    p.dot(g < 1.1 ? '#6f6890' : mix(tone, '#171128', bend * 0.45), x, y);
  }
  // travi spezzate del tetto
  for (const [a, b] of [[[62, 6], [92, 16]], [[180, 3], [152, 13]], [[72, 24], [88, 27]], [[172, 22], [158, 27]]] as const) p.line('#2a1c2c', [a, b], 3).line('#6a4a48', [[a[0], a[1] - 1], [b[0], b[1] - 1]]);
  // feritoie alte, con la notte fuori
  for (const x of [38, 202]) { p.rect('#5d567c', x - 4, 27, 9, 30).rect('#241d38', x - 3, 28, 7, 29).rect('#3d4a68', x - 2, 30, 5, 26).rect('#5f7488', x - 1, 32, 2, 22).rect('#241d38', x - 3, 28, 2, 2).rect('#241d38', x + 2, 28, 2, 2); }
  // stendardi strappati della Congrega
  for (const [x, len] of [[84, 34], [156, 28]] as const) {
    p.rect('#7a5a40', x - 8, 38, 17, 2);
    for (let a = -6; a <= 6; a += 1) { const end = 40 + len - Math.floor(noise(a + 8, x, 56) * 9); for (let y = 40; y < end; y += 1) p.dot(a === -6 || a === 6 ? '#7d8a4a' : (a + 9) % 5 === 0 ? '#23422f' : '#2f5638', x + a, y); }
    p.ellipse('#8fae5a', x, 51, 3, 4).ellipse('#23422f', x, 51, 1.4, 2.4).line('#8fae5a', [[x, 55], [x, 60]]);
  }
  // luna che scende dallo squarcio
  for (let y = 30; y < 90; y += 1) { const half = 22 + (y - 30) * 0.5; for (let x = Math.floor(120 - half); x <= 120 + half; x += 1) { const c = p.get(x, y); if (c && (x + y) % 2) p.dot(mix(c, '#b8c4e0', 0.1), x, y); } }
  // zoccolo di pietra
  p.rect('#3b3654', 0, 80, W, 11).rect('#625b80', 0, 80, W, 1).rect('#262038', 0, 89, W, 2);
  for (let x = 6; x < W; x += 22) p.rect('#2b2540', x, 82, 1, 7);
  // rampicanti lungo i muri
  for (const [x, len, s] of [[60, 30, 1], [183, 38, 4], [6, 74, 5], [18, 58, 6], [228, 62, 7], [237, 78, 8]] as const) for (let y = 0; y < len; y += 1) {
    const vx = x + Math.round(Math.sin(y * 0.16 + s) * 2); p.dot('#27493c', vx, y);
    if (y % 5 === s % 5) p.rect('#35603f', vx + (y % 2 ? 1 : -2), y, 2, 2).dot('#4f8048', vx + (y % 2 ? 1 : -2), y);
  }
  // foschia verde, calma, dietro le figure
  mist(p, '#7f9f62', 42, 74, 61, 0.16, 0.42); mist(p, '#8aa866', 62, 91, 62, 0.28, 0.38);

  // pavimento di lastre in prospettiva
  const edges = [90, 94, 99, 105, 113, 123, 135, 149, 165];
  for (let y = 90; y < H; y += 1) {
    const row = edges.findIndex((e, i) => y >= e && y < edges[i + 1]!); const depth = (y - 48) / 42;
    for (let x = 0; x < W; x += 1) {
      const u = (x - 120) / (17 * depth) + 40.5; const col = Math.floor(u); const seam = y === edges[row] || (u - col) * 17 * depth < 1;
      const n = noise(col, row, 71); const dark = Math.min(0.5, (y - 90) / 130);
      let c = mix(n > 0.5 ? '#54506c' : '#5e5a76', '#1b2436', dark + n * 0.1);
      if (n > 0.9) c = mix('#33503f', '#1b2436', dark); // lastra mancante, muschio
      if (seam) c = mix(c, '#1b2436', 0.32);
      const moss = blotch(x, y * 2.4, 24, 73); if (moss > 0.66 || (moss > 0.58 && (x + y) % 2)) c = mix(c, '#3f6a42', 0.4);
      p.dot(c, x, y);
    }
  }
  // crepe e ciuffi tra le fughe
  for (let i = 0; i < 26; i += 1) {
    const x = noise(i, 81) * W; const y = 95 + noise(i, 82) * 60; const c = p.get(Math.floor(x), Math.floor(y))!;
    if (i % 2) p.line(mix(c, '#141a2a', 0.4), [[x, y], [x + 4, y + 2], [x + 6, y + 1], [x + 9, y + 4]]);
    else p.line('#4f7a4a', [[x, y], [x - 1, y - 3]]).line('#5f8c50', [[x + 1, y], [x + 2, y - 4]]);
  }
  // spiazzi: lastricato tondo, chiaro e consumato; più largo quello del drago
  for (const [cx, rx] of [[66, 46], [176, 56]] as const) {
    for (let y = 98; y <= 126; y += 1) for (let x = cx - rx - 6; x <= cx + rx + 6; x += 1) {
      const d = ((x - cx) / rx) ** 2 + ((y - 112) / 11) ** 2 + (blotch(x, y * 2, 6, 23) - 0.5) * 0.22; if (d >= 1) continue;
      const a = Math.floor((Math.atan2((y - 112) * 4, x - cx) / Math.PI) * 11 + 40);
      p.dot(d > 0.86 ? '#3f3c54' : d > 0.6 ? (a % 2 ? '#79758a' : '#8a8698') : d > 0.52 ? '#625e74' : (x + y) % 2 && d > 0.4 ? '#79758a' : '#868294', x, y);
    }
    for (let i = 0; i < 8; i += 1) p.rect(i % 2 ? '#625e74' : '#a29eae', cx - 34 + Math.floor(noise(i, cx) * 66), 106 + Math.floor(noise(i, cx, 2) * 11), 3);
    tint(p, '#141a2a', 0.4, cx, 114, cx === 66 ? 25 : 42, 4);
  }
  // offerte ai margini e nel vuoto tra i combattenti
  hoard(p, 121, 98, 15, 11, 3, 0.25); hoard(p, 14, 101, 15, 11, 5, 0.2); hoard(p, 231, 128, 13, 10, 7, 0.05);
  flytrap(p, [2, 104], [3, 74], [16, 60], 8, 1); flytrap(p, [238, 104], [239, 70], [227, 52], 8, -1); flytrap(p, [4, 142], [2, 126], [15, 119], 6, 1);
  // monete e calcinacci sparsi
  for (const [x, y] of [[112, 104], [130, 106], [122, 112], [30, 104], [214, 130], [206, 134], [121, 126], [26, 131]] as const) coin(p, x, y);
  for (const [x, y] of [[98, 130], [140, 128], [48, 134], [186, 138], [118, 142]] as const) p.poly('#3f3a58', [[x, y + 1], [x + 1, y - 2], [x + 5, y - 2], [x + 6, y + 2]]).rect('#8a86a0', x + 1, y - 2, 4, 1);
  // foglie scure in primo piano
  for (let i = 0; i < 30; i += 1) { const x = i * 8.2 + noise(i, 11) * 6; const h = 5 + noise(i, 12) * 9; p.line(i % 3 ? '#22413a' : '#3a6440', [[x, 159], [x + noise(i, 13) * 6 - 3, 159 - h]], i % 3 ? 2 : 1); }
  return p;
}

function drawFight(): Pix {
  const p = new Pix(W, H);
  bands(p, ['#5f7aa8', '#7e93b8', '#a8abc0', '#d8bcb4', '#f0c898', '#f8dca0'], 0, 86);
  // sole basso e raggi piatti
  tint(p, '#fff0c0', 0.2, 194, 58, 44, 36); tint(p, '#fff0c0', 0.3, 194, 58, 27, 23); p.ellipse('#fff4cc', 194, 58, 12, 12);
  for (const [x, y, w] of [[22, 38, 34], [34, 41, 40], [150, 40, 30], [142, 43, 28], [206, 34, 24], [70, 50, 18]] as const) p.rect('#e8ccc4', x, y, w, 1).rect('#f8e4cc', x + 4, y - 1, w - 10, 1);
  for (const [x, y] of [[150, 34], [158, 30], [166, 35]] as const) p.line('#5a5478', [[x - 3, y - 1], [x - 1, y - 2], [x, y], [x + 1, y - 2], [x + 3, y - 1]]);
  ridge(p, '#a49ab0', 78, 20, 54, 5, '#c8b4b4');
  p.poly('#7f8f88', [[66, 92], [94, 64], [104, 60], [138, 60], [148, 64], [182, 92]]).line('#d0c89c', [[138, 60], [148, 64], [176, 88]]);
  tower(p, 118, 64, 15, 44, { wall: '#a49c9c', shade: '#807a90', light: '#e4d4b8', line: '#686278', window: '#4e4a66' });
  ridge(p, '#6d8a70', 88, 14, 40, 8, '#a8b47c');
  mist(p, '#f4e4cc', 64, 90, 15, 0.45, 0.52);
  const tones: HouseTones = { wall: '#c8a88c', side: '#94788a', roof: '#6e4c64', edge: '#f0b888', window: '#5a4a6a' };
  for (const [x, w, h] of [[30, 17, 13], [178, 16, 12]] as const) house(p, x, 89, w, h, { wall: '#b4a09c', side: '#8c8094', roof: '#7a6680', edge: '#e0b8a0', window: '#645878' });
  for (const [x, w, h] of [[3, 23, 18], [50, 21, 16], [196, 21, 17], [222, 22, 15]] as const) house(p, x, 93, w, h, tones);
  // fumo di camino, finalmente quello della colazione
  for (let i = 0; i < 9; i += 1) p.ball(['#c4b4bc', '#e0d0cc', '#f4e8dc'], 67 + Math.sin(i * 0.9) * 2 - i * 0.8, 67 - i * 3.6, 1.5 + i * 0.3, 1.4 + i * 0.25);
  soil(p, ['#8aa266', '#789458', '#668450', '#54724a', '#446042'], 91, '#c8cc7c');
  // strada che scende dal villaggio
  for (let y = 88; y < H; y += 1) { const t = (y - 88) / 72; const cx = 120 + Math.sin(t * 2.6) * 7 - t * 4; const half = 20 + t * 58; for (let x = Math.floor(cx - half); x <= cx + half; x += 1) { const e = Math.abs(x - cx) / half + (blotch(x, y * 2, 7, 27) - 0.5) * 0.18; if (e < 1) p.dot(e > 0.9 ? '#8c8258' : mix(blotch(x, y * 3, 14, 28) > 0.55 ? '#c4a47c' : '#b89874', '#6e5a5c', t * 0.5), x, y); } }
  for (let i = 0; i < 30; i += 1) { const y = 98 + noise(i, 44) * 58; const x = 118 + (noise(i, 45) - 0.5) * (y - 84) * 1.5; p.rect(i % 2 ? '#8e7464' : '#d8bc90', x, y, 3); }
  mist(p, '#f4ecd0', 82, 98, 21, 0.4, 0.54);
  // staccionata
  for (const [a, b] of [[4, 62], [180, 236]] as const) { p.line('#6e4c50', [[a, 98], [b, 98]]).line('#b08870', [[a, 97], [b, 97]]); for (let x = a; x <= b; x += 11) p.rect('#7c5858', x, 94, 2, 9).rect('#d0a080', x + 1, 94, 1, 8); }
  placeHeroes(p, [87, 110, 132, 154], [104, 103, 105, 104], '#3e3a50', -1);
  return p;
}

function drawTreaty(): Pix {
  const p = new Pix(W, H);
  bands(p, ['#3a2a60', '#5a3a74', '#8a4c7c', '#c4646c', '#ee9058', '#f8c470'], 0, 92);
  tint(p, '#ffe09a', 0.18, 188, 74, 58, 44); tint(p, '#ffe09a', 0.24, 188, 74, 36, 28); p.ellipse('#ffe8a4', 188, 74, 17, 17);
  for (const [x, y, w] of [[8, 42, 46], [28, 45, 40], [66, 58, 34], [8, 66, 40], [206, 40, 30], [196, 43, 26], [150, 82, 70]] as const) p.rect('#a8566e', x, y, w, 1).rect('#f0a070', x + 5, y + 1, w - 12, 1);
  ridge(p, '#8a4a70', 90, 12, 46, 5, '#e08a68'); ridge(p, '#643a64', 97, 12, 34, 9, '#b8606a');
  // Rovoscuro laggiù, piccola, con la torre vuota
  tower(p, 217, 95, 8, 25, { wall: '#5c3a62', shade: '#472c54', light: '#b06a72', line: '#3c264a', window: '#33203f' });
  for (const [x, w, h] of [[132, 9, 6], [146, 10, 7], [160, 8, 5], [206, 10, 7], [220, 9, 6]] as const) { p.rect('#4a2f58', x, 97 - h, w, h).poly('#40284e', [[x - 1, 98 - h], [x + w / 2, 93 - h], [x + w + 1, 98 - h]]).line('#c86c68', [[x + w / 2, 93 - h], [x + w, 97 - h]]); p.rect('#f8c470', x + 3, 98 - h, 2, 2); }
  mist(p, '#d88878', 82, 100, 15, 0.35, 0.5);
  // il colle in primo piano, più alto a sinistra
  const top = (x: number) => Math.round(103 + Math.max(0, x - 96) * 0.1 + Math.max(0, x - 150) * 0.03 + blotch(x, 0, 18, 33) * 2);
  const tones = ['#5a5a50', '#4a4e4a', '#3e4244', '#32363e', '#282a38'];
  for (let x = 0; x < W; x += 1) { const y0 = top(x); for (let y = y0; y < H; y += 1) p.dot(tones[Math.max(0, Math.min(4, Math.floor((y - y0) / 12 + blotch(x, y * 2.5, 22, 19) * 1.6 - 0.6)))]!, x, y); p.dot('#c08a5c', x, y0); if (noise(x, 7) > 0.6) p.rect('#7c6a54', x, y0 - 2, 1, 2); }
  for (let i = 0; i < 80; i += 1) { const x = Math.floor(noise(i, 4) * W); const y = top(x) + 5 + Math.floor(noise(i, 3) * 48); if (y < H) p.rect(mix(p.get(x, y)!, i % 2 ? '#b08a60' : '#171128', 0.2), x, y, 3); }
  placeHeroes(p, [20, 43, 65, 87], [105, 105, 106, 105], '#1b1430', -1);
  stamp(p, flyingDragon('libro'), 104, 31);
  return p;
}

function drawTrick(): Pix {
  const p = new Pix(W, H);
  bands(p, ['#171330', '#211c44', '#2c2856', '#3c3868', '#50507a', '#5f6a80'], 0, 88);
  for (let i = 0; i < 44; i += 1) p.dot(i % 4 ? '#8a84b8' : '#f1e8d6', noise(i, 1) * W, noise(i, 2) * 62);
  tint(p, '#8f8cb8', 0.14, 34, 46, 27, 25); tint(p, '#8f8cb8', 0.18, 34, 46, 19, 18); moon(p, 34, 46, 12, '#efe0b4', '#d8c698');
  ridge(p, '#38365e', 84, 18, 50, 5, '#50507a');
  tower(p, 208, 77, 11, 34, { wall: '#3c3a60', shade: '#2f2c50', light: '#5c5f84', line: '#282444', window: '#8fae5a' });
  p.poly('#38365e', [[186, 90], [197, 77], [226, 77], [239, 90]]);
  ridge(p, '#2c2c4e', 90, 12, 34, 8);
  const tones: HouseTones = { wall: '#3c3858', side: '#302c4c', roof: '#28243f', edge: '#66648a', window: CANDLE };
  for (const [x, w, h] of [[4, 18, 13], [36, 15, 11], [66, 17, 12], [152, 16, 12], [192, 17, 11]] as const) house(p, x, 89, w, h, tones);
  mist(p, '#6f8a8c', 72, 92, 15, 0.35, 0.5);
  soil(p, ['#40645c', '#365650', '#2c4746', '#23393c', '#1b2c33'], 86, '#7fa070');
  // ombra del drago sul prato
  tint(p, '#101426', 0.3, 118, 94, 40, 4);
  // la Congrega in fuga: verso destra, verso sinistra, inciampando
  const run = (x: number, y: number, right: boolean, step: number, sack: boolean) => {
    tint(p, '#101426', 0.35, x + 11, y + 20, 9, 2);
    const r = runner(step, sack); stamp(p, right ? r : r.mirrored(), x, y);
    if (sack) for (let i = 0; i < 4; i += 1) coin(p, right ? x - 3 - i * 5 : x + 23 + i * 5, y + 12 + Math.round(6 * Math.min(1, i * 0.5)) - (i === 1 ? 4 : 0));
  };
  run(148, 80, true, 0, false); run(72, 80, false, 1, false);
  run(46, 84, false, 0, true); run(176, 84, true, 1, true); run(211, 82, true, 0, true); run(110, 86, true, 1, true);
  tint(p, '#101426', 0.35, 21, 104, 20, 3); stamp(p, cow(), 1, 79);
  stamp(p, flyingDragon('lista'), 62, 25);
  return p;
}

export function drawEndings(): Record<EndingId, Pix> {
  return { combattere: drawFight(), trattare: drawTreaty(), ingannare: drawTrick() };
}

export function createBackdrops(scene: Phaser.Scene): void {
  addTexture(scene, 'battle-bg-tower', [drawTowerBackdrop()]);
  for (const [id, pix] of Object.entries(drawEndings())) addTexture(scene, `ending-${id}`, [pix]);
}
