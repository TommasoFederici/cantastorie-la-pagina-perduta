import type * as Phaser from 'phaser';
import { addTexture, noise, Pix, type Point, type Ramp } from './pixels';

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
/** Fasce di colore con passaggio a retino. */
function bands(p: Pix, colors: readonly string[], from: number, to: number): void {
  const order = [0, 2, 3, 1];
  for (let y = from; y < to; y += 1) for (let x = 0; x < W; x += 1) {
    const level = ((y - from) / (to - from)) * (colors.length - 1); const base = Math.floor(level);
    p.dot(colors[Math.min(colors.length - 1, base + ((level - base) * 4 > order[(x % 2) + (y % 2) * 2]! + 0.5 ? 1 : 0))]!, x, y);
  }
}
function mist(p: Pix, c: string, from: number, to: number, salt: number, t = 0.4, floor = 0.5): void {
  for (let y = from; y < to; y += 1) for (let x = 0; x < W; x += 1) {
    const fade = Math.min(1, (y - from) / 6, (to - y) / 6);
    const m = blotch(x, y * 3, 36, salt) * fade;
    if (m > floor + 0.12 || (m > floor && (x + y) % 2 === 0)) p.dot(mix(p.get(x, y)!, c, t), x, y);
  }
}
function tint(p: Pix, to: string, t: number, cx: number, cy: number, rx: number, ry: number): void {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y += 1) for (let x = Math.floor(cx - rx); x <= cx + rx; x += 1) {
    const c = p.get(x, y);
    if (c && ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) p.dot(mix(c, to, t), x, y);
  }
}
function moon(p: Pix, cx: number, cy: number, r: number, light: string, sea: string): void {
  p.ellipse(light, cx, cy, r - 0.4, r - 0.4).ellipse(sea, cx + r * 0.3, cy - r * 0.2, r * 0.3, r * 0.24).ellipse(sea, cx - r * 0.35, cy + r * 0.35, r * 0.22, r * 0.18).dot(sea, cx - r * 0.4, cy - r * 0.4);
}

interface TowerTones { wall: string; shade: string; light: string; line: string; window: string }
/** La torre di Bandecus vista da fuori: `cx, by` è il centro della base. La cupola magica che la chiude è invisibile. */
export function tower(p: Pix, cx: number, by: number, w: number, h: number, t: TowerTones): void {
  const half = Math.floor(w / 2); const left = cx - half; const top = by - h; const third = Math.max(2, Math.round(w * 0.3));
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

export function createBackdrops(scene: Phaser.Scene): void {
  addTexture(scene, 'battle-bg-tower', [drawTowerBackdrop()]);
}
