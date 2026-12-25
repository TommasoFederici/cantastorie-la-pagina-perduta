import type { TileKind } from '../../engine/grid';
import { noise, Pix } from '../pixels';
import { blotch, mix, stones, type PropArt, type ShadeSpot, type Spot } from '../terrain';

// Terreno della caverna: roccia, terra, letto del fiume, acqua, diga, uscite.
// Al buio conta il valore: la roccia è scura, i passaggi più chiari, il bordo tra i due ha un filo di luce.

const OWN: ReadonlySet<TileKind> = new Set(['rock', 'cave', 'riverbed', 'dam', 'sharpRock', 'exit', 'cot']);
const NIGHT = '#171128';

export const CAVE_PROPS: Partial<Record<TileKind, PropArt>> = { sharpRock: { key: 'sharp-rock' }, cot: { key: 'cot' } };
export function drawCaveProps(): Record<string, Pix[]> { return { 'sharp-rock': [sharpRock()], cot: [cot()] }; }

/** Brandina da goblin: due pali, una tela sfondata e una coperta tirata a metà. */
function cot(): Pix {
  const p = new Pix(16, 21);
  p.rect('#33242e', 2, 17, 2, 3).rect('#33242e', 12, 17, 2, 3);
  p.rect('#7c6a48', 3, 2, 10, 15).rect('#b8a070', 3, 2, 10, 14).rect('#d8c494', 4, 3, 8, 4).rect('#7c6a48', 4, 6, 8, 1);
  p.poly('#5e437c', [[3, 9], [8, 8], [12, 10], [12, 16], [3, 16]]).line('#8a65a4', [[3, 9], [8, 8], [12, 10]]).rect('#3d2b58', 3, 15, 10, 1);
  p.rect('#a87c5e', 6, 11, 3, 3).dot('#4b3340', 6, 11).dot('#4b3340', 8, 13);
  p.rect('#80594a', 1, 1, 2, 17).rect('#a87c5e', 1, 1, 1, 17).rect('#80594a', 13, 1, 2, 17).rect('#a87c5e', 13, 1, 1, 17);
  return p.outline();
}

/** Lama di pietra in piedi, col filo quasi bianco: ci si taglia una corda. */
function sharpRock(): Pix {
  const p = new Pix(16, 22);
  p.poly('#7d778f', [[1, 21], [3, 14], [5, 16], [5, 21]]).line('#a8a2ba', [[1, 20], [3, 14]]).poly('#4f495f', [[3, 15], [5, 16], [5, 21], [3, 21]]);
  p.poly('#7d778f', [[4, 21], [6, 9], [11, 1], [10, 9], [12, 12], [11, 21]]).poly('#4f495f', [[9, 6], [10, 9], [12, 12], [11, 21], [8, 21], [9, 12]]);
  p.line('#a8a2ba', [[4, 20], [6, 9], [11, 1]]).line('#e2e8f2', [[7, 8], [11, 1]]).line('#a8a2ba', [[9, 6], [8, 21]]).line('#4f495f', [[6, 14], [8, 12]]);
  p.poly('#7d778f', [[10, 21], [13, 11], [15, 9], [14, 21]]).poly('#4f495f', [[14, 13], [15, 9], [14, 21], [12, 21]]).line('#a8a2ba', [[10, 20], [13, 11], [15, 9]]).dot('#e2e8f2', 14, 10);
  return p.outline().dot('#e2e8f2', 10, 2).dot('#e2e8f2', 5, 13);
}

/** Ciò che chiude il passaggio: oltre il bordo della mappa è tutta roccia. */
const solid = (k: TileKind | undefined): boolean => k === undefined || k === 'rock' || k === 'dam';

/** Terra battuta: chiazze, ghiaia, sassi e qualche raro osso. */
function earth(px: number, py: number): string {
  const patch = blotch(px, py, 27, 7) + (blotch(px, py, 7, 8) - 0.5) * 0.35;
  const stone = stones(px, py * 1.25, 8, 211);
  if (stone.id > 0.91 && stone.edge > 2.2) return stone.dy < -1.2 ? '#8a7872' : '#7a6a69';
  if (stone.id > 0.91 && stone.edge > 0.8 && stone.dy > 0) return '#4d434e';
  const grain = noise(px, py, 214);
  if (patch > 0.64) return grain > 0.93 ? '#7a6a69' : '#695a60';
  if (patch < 0.34) return grain > 0.95 ? '#5e5058' : '#4d434e';
  if (patch > 0.58 && (px + py) % 2) return '#695a60';
  if (patch < 0.4 && (px + py) % 2) return '#4d434e';
  return grain > 0.965 ? '#4d434e' : grain < 0.025 ? '#695a60' : '#5e5058';
}

/** Fango secco del fiume: placche larghe, crepe sottili che si perdono. */
function mud(px: number, py: number): string {
  const wx = px + Math.round((blotch(px, py, 6, 52) - 0.5) * 6); const wy = py * 1.3 + Math.round((blotch(px, py, 6, 53) - 0.5) * 6);
  const s = stones(wx, wy, 12, 51);
  const open = blotch(px, py, 17, 54);
  if (s.edge < 0.9 && open > 0.34) return '#2b2238';
  if (s.edge < 2 && s.dy < -2 && open > 0.34) return '#6a5868';
  const damp = blotch(px, py, 23, 55) + ((px + py) % 2 ? 0.03 : -0.03);
  return damp < 0.42 ? '#4d4057' : damp > 0.74 && noise(px, py, 56) > 0.7 ? '#6a5868' : '#574860';
}

/** Acqua ferma sotto la volta: come al mulino, ma quasi nera. */
function water(px: number, py: number): string {
  const deep = blotch(px, py * 1.6, 22, 41);
  const ripple = (py + Math.round(Math.sin(px / 5 + py) * 1.2)) % 7 === 0 && noise(px >> 3, py, 44) > 0.66;
  if (ripple) return deep > 0.55 ? '#5f8f86' : '#33584f';
  return deep > 0.7 ? '#274648' : deep < 0.4 ? '#16262f' : '#1d3440';
}

/** Cima della massa rocciosa: scura, a lastroni rotti. Vicino ai passaggi si schiarisce. */
function mass(px: number, py: number, near: number): string {
  const wx = px + Math.round((blotch(px, py, 8, 202) - 0.5) * 11); const wy = py * 1.3 + Math.round((blotch(px, py, 8, 216) - 0.5) * 11);
  const s = stones(wx, wy, 17, 201);
  const seam = blotch(px, py, 14, 206);
  if (near < 6 + blotch(px, py, 6, 203) * 5) return s.edge < 1.1 ? '#221d30' : s.dy < -4 && s.id > 0.4 ? '#3a3448' : '#2a2438';
  if (s.edge < 1 && seam > 0.42) return '#1b1430';
  if (s.dy < -5 && s.edge < 3 && seam > 0.5) return '#2a2438';
  return noise(px, py, 217) > 0.97 ? '#2a2438' : '#221d30';
}

/** Una casella di roccia: cima, bordi frastagliati e, a sud di un passaggio, la parete di fronte. */
function paintRock({ at, each }: Spot): void {
  const open: [number, number][] = [];
  for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) if (!solid(at(dx, dy))) open.push([dx, dy]);
  const front = !solid(at(0, 1));
  const under = (k: TileKind | undefined) => (k === 'water' ? '#16262f' : k === 'riverbed' ? '#352a42' : '#4d434e');
  each((px, py, a, b) => {
    let d = 99; let side: [number, number] = [0, 0];
    for (const [dx, dy] of open) {
      if (front && dy > 0) continue; // il lato sud è la parete
      const q = Math.hypot(dx < 0 ? a : dx > 0 ? 15 - a : 0, dy < 0 ? b : dy > 0 ? 15 - b : 0);
      if (q < d) { d = q; side = [dx, dy]; }
    }
    const bite = blotch(px, py, 5, 204) * 4.6 - 0.9 + (noise(px >> 1, py >> 1, 209) - 0.5);
    if (d < bite) return under(at(side[0], side[1]));
    const rim = d - Math.max(0, bite);
    if (front) {
      // Il ciglio della parete sale e scende, a denti.
      const crest = Math.round(blotch(px, 0.5, 6, 205) * 3 + noise(px >> 1, 3, 208));
      if (b >= crest) {
        if (rim < 1) return '#6f6a80';
        if (b >= 14) return b === 15 || noise(px >> 1, py, 212) > 0.6 ? NIGHT : '#2a2438';
        if (b === crest) return '#a8a2ba';
        if (b === crest + 1) return noise(px >> 1, 5, 213) > 0.3 ? '#8a8499' : '#5b556c';
        // speroni alti e storti: fianco sinistro in luce, spaccature nere, piede in ombra
        const warp = px + Math.round((blotch(px, py, 5, 210) - 0.5) * 6) + (blotch(px, 0.5, 23, 221) > 0.5 ? b >> 2 : -(b >> 3));
        const s = stones(warp, py * 0.4, 7, 207);
        if (s.edge < 0.8) return '#1b1430';
        if (b > 11) return s.id > 0.5 ? '#3a3448' : '#2a2438';
        if (stones(warp - 1.6, py * 0.4, 7, 207).edge < 0.8) return s.id > 0.3 ? '#7d778f' : '#6f6a80';
        if (stones(warp + 1.6, py * 0.4, 7, 207).edge < 0.8 || s.dy > 1.6) return '#3a3448';
        return s.id > 0.6 ? '#5b556c' : '#4a4458';
      }
      if (b >= crest - 1) return '#1b1430';
    }
    if (rim < 1.1) return side[0] > 0 ? '#625c73' : '#6f6a80';
    if (rim < 2.6) return '#4a4458';
    return mass(px, py, d);
  });
}

/** La diga dei goblin, tutta in una volta dalla casella più a sinistra: sporge sull'acqua di mezza casella. */
function paintDam({ p, x, y, at }: Spot): void {
  if (at(-1, 0) === 'dam') return;
  let tiles = 1; while (at(tiles, 0) === 'dam') tiles += 1;
  const w = tiles * 16; const left = x * 16; const top = y * 16;
  const d = new Pix(w, 25);
  d.rect('#33242e', 0, 9, w, 16);
  // tronchi storti, a file di lunghezze diverse, con le teste tagliate in vista
  for (let row = 0; row < 4; row += 1) {
    let from = -Math.floor(noise(row, tiles, 301) * 14);
    for (let k = 0; from < w; k += 1) {
      const len = 20 + Math.floor(noise(k, row, 302) * 26); const lift = Math.round((noise(k, row, 303) - 0.5) * 5);
      const base = 7 + row * 5; const thick = noise(k, row, 304) > 0.6 ? 6 : 5;
      for (let a = 0; a < len; a += 1) {
        const b = base + Math.round((a / len - 0.5) * lift); const h = thick;
        d.rect('#80594a', from + a, b, 1, h).dot('#a87c5e', from + a, b).rect('#4b3340', from + a, b + h - 2, 1, 2);
        if (noise((from + a) >> 2, b + 2, 305) > 0.7) d.dot('#4b3340', from + a, b + 2);
        d.dot('#1b1430', from + a, b - 1);
      }
      const end = base + Math.round(lift / 2) + 2;
      d.ellipse('#4b3340', from + len - 2, end, 2.4, 2.6).ellipse('#c49670', from + len - 2.4, end - 0.3, 1.4, 1.6).dot('#4b3340', from + len - 2, end);
      from += len + 1;
    }
  }
  // pali piantati di sghimbescio, legati con la corda
  for (let k = 0, a = 7; a < w - 4; k += 1, a += 27 + Math.floor(noise(k, tiles, 306) * 9)) {
    const lean = Math.round((noise(k, tiles, 307) - 0.5) * 8); const tip = 2 + Math.floor(noise(k, tiles, 308) * 4);
    d.line('#33242e', [[a, 24], [a + lean, tip]], 5).line('#80594a', [[a - 0.6, 24], [a + lean - 0.6, tip]], 2.6).line('#a87c5e', [[a - 2, 24], [a + lean - 2, tip + 1]]);
    d.rect('#c49670', a + lean - 1, tip - 1, 3).rect('#80594a', a + lean - 1, tip, 3);
    for (const b of [10, 19]) {
      const c = a + Math.round((lean * (24 - b)) / (24 - tip));
      d.line('#b8a070', [[c - 3, b], [c + 3, b + 2]]).line('#d8c494', [[c - 3, b - 1], [c + 3, b + 1]]).line('#7c6a48', [[c - 3, b + 2], [c + 3, b - 1]]);
    }
  }
  // toppe: un sacco inchiodato e un'asse di traverso
  const sack = Math.round(w * 0.19);
  d.poly('#1b1430', [[sack - 1, 10], [sack + 12, 9], [sack + 11, 21], [sack + 1, 22]]).poly('#b8a070', [[sack, 11], [sack + 11, 10], [sack + 10, 20], [sack + 2, 21]])
    .line('#d8c494', [[sack, 11], [sack + 10, 10]]).line('#7c6a48', [[sack + 4, 12], [sack + 3, 20]]).line('#7c6a48', [[sack + 8, 11], [sack + 8, 19]]).dot('#262331', sack + 1, 12).dot('#262331', sack + 10, 11).dot('#262331', sack + 3, 19);
  const board = Math.round(w * 0.74);
  d.line('#1b1430', [[board, 20], [board + 18, 12]], 6).line('#80594a', [[board, 20], [board + 18, 12]], 4).line('#a87c5e', [[board, 18], [board + 17, 10.5]]).dot('#857a80', board + 2, 19).dot('#857a80', board + 16, 13);
  // la porta storta, con due fasce di ferro e l'anello
  const door = Math.round(w / 2) - 8;
  d.poly('#1b1430', [[door - 2, 5], [door + 15, 2], [door + 18, 23], [door + 1, 25]]).poly('#5f4648', [[door, 6], [door + 14, 4], [door + 16, 22], [door + 2, 23]]);
  for (let k = 0; k < 4; k += 1) d.line('#33242e', [[door + 3 + k * 3.5, 6 - k * 0.5], [door + 5 + k * 3.5, 22]]).line('#876458', [[door + 1 + k * 3.5, 7 - k * 0.5], [door + 3 + k * 3.5, 21]]);
  for (const b of [8, 18]) d.line('#262331', [[door, b + 1], [door + 16, b - 1]], 2).line('#857a80', [[door, b], [door + 15, b - 2]]).dot('#857a80', door + 2, b + 1);
  d.ellipse('#857a80', door + 12, 13, 1.8, 1.8).dot('#33242e', door + 12, 13);
  d.each((c, a, b) => p.dot(c, left + a, top - 9 + b));
  // acqua che preme contro il filo, filtra tra i tronchi e bagna la base
  for (let a = 0; a < w; a += 1) {
    let first = 0; while (first < 25 && !d.get(a, first)) first += 1;
    if (noise(a >> 1, 1, 310) > 0.45) p.dot(noise(a, 2, 311) > 0.8 ? '#98a3b8' : '#5f8f86', left + a, top - 10 + first);
    if (noise(a, tiles, 312) > 0.93) {
      const from = 6 + Math.floor(noise(a, 4, 313) * 10);
      for (let b = from; b < 16; b += 1) if ((b - from) % 5 !== 3) p.dot(b === from ? '#98a3b8' : '#5f8f86', left + a, top + b);
    }
    if (noise(a >> 2, 6, 314) > 0.5) p.dot('#33242e', left + a, top + 15);
  }
}

/** Disegna le caselle di caverna, e tutte le altre se la mappa è una caverna. */
export function paintCave(spot: Spot): boolean {
  const { kind, look, at, r, each } = spot;
  if (!OWN.has(kind) && look.ground !== 'cave') return false;
  if (kind === 'rock') { paintRock(spot); return true; }
  if (kind === 'dam') { paintDam(spot); return true; }
  if (kind === 'water') { each(water); return true; }
  const bed = kind === 'riverbed' || (kind === 'exit' && at(0, -1) === 'riverbed');
  if (!bed) {
    each(earth);
    const find = noise(spot.x, spot.y, 215);
    const a = 2 + Math.floor(noise(spot.x, spot.y, 216) * 9); const b = 5 + Math.floor(noise(spot.x, spot.y, 217) * 8);
    if (kind === 'cave' && find > 0.965) { r('#4d434e', a, b + 1, 6); r('#c4bba4', a, b, 5); r('#ece5d0', a, b - 1); r('#ece5d0', a + 4, b - 1); r('#8c8474', a + 4, b + 1); } // un osso
    else if (kind === 'cave' && find < 0.02) { r('#4d434e', a, b + 2, 5); r('#c4bba4', a, b - 2, 5, 4); r('#ece5d0', a, b - 2, 4); r('#2b2238', a + 1, b); r('#2b2238', a + 3, b); r('#8c8474', a + 1, b + 2, 3); } // un teschio
    return true;
  }
  // letto del fiume: sponde mosse verso la terra, col ciglio chiaro e il salto in ombra
  const banks = ([[-1, 0], [1, 0], [0, -1], [0, 1]] as const).filter(([dx, dy]) => { const k = at(dx, dy); return k === 'cave' || k === 'sharpRock' || k === 'fire' || k === 'crates'; });
  each((px, py, a, b) => {
    for (const [dx, dy] of banks) {
      const d = (dx < 0 ? a : dx > 0 ? 15 - a : dy < 0 ? b : 15 - b) - (blotch(px, py, 6, 218) * 4 - 1);
      if (d < 1.5) return earth(px, py);
      if (d < 2.5) return dx > 0 || dy > 0 ? '#7a6a69' : '#695a60';
      if (d < (dx > 0 || dy > 0 ? 3.5 : 5)) return '#2b2238';
    }
    return mud(px, py);
  });
  if (kind === 'riverbed' && !banks.length && noise(spot.x, spot.y, 219) > 0.94) { r('#2b2238', 4, 9, 7); r('#c4bba4', 5, 8, 5); r('#ece5d0', 4, 7, 2); r('#8c8474', 9, 9, 2); }
  return true;
}

/** Da che parte sta l'uscita dentro la sua casella: verso la roccia. */
function mouth(at: ShadeSpot['at']): [number, number] {
  const side = (dx: number, dy: number) => (solid(at(dx, dy)) ? 1 : 0);
  return [8 + (side(1, 0) - side(-1, 0)) * 5, 8 + (side(0, 1) - side(0, -1)) * 4];
}

/** Il fuoco resta a `world.ts`: qui solo ciò che è proprio della caverna. */
export function shadeCave({ p, x, y, kind, look, at }: ShadeSpot): boolean {
  const mine = OWN.has(kind) || (look.ground === 'cave' && kind !== 'fire' && kind !== 'crates');
  if (!mine && look.ground !== 'cave') return false;
  const ox = x * 16; const oy = y * 16;
  const paint = (to: string, t: number, a: number, b: number) => { const c = p.get(ox + a, oy + b); if (c) p.dot(mix(c, to, t), ox + a, oy + b); };
  if (kind !== 'rock' && kind !== 'dam') { // ombra ai piedi delle pareti e della diga
    for (let a = 0; a < 16; a += 1) for (let b = 0; b < 16; b += 1) {
      const wall = at(0, -1);
      if (solid(wall) && b < 5 && (b < 3 || (a + b) % 2 === 0)) paint(NIGHT, b < 2 ? 0.55 : 0.32, a, b);
      else if (solid(at(-1, 0)) && a < 4 && (a < 3 || b % 2 === 0)) paint(NIGHT, 0.3, a, b);
      else if (solid(at(1, 0)) && a > 13) paint(NIGHT, 0.2, a, b);
    }
  }
  if (at(0, -1) === 'dam') { // gocce e pozze sotto la diga, dove capita
    if (noise(x, y, 320) > 0.35) {
      const a = 3 + Math.floor(noise(x, y, 321) * 9); const b = 5 + Math.floor(noise(x, y, 330) * 8); const w = 1.5 + noise(x, y, 340) * 3.5;
      p.ellipse('#274648', ox + a, oy + b, w, 1.6).ellipse('#274648', ox + a + w * 0.7, oy + b + 1, w * 0.6, 1).rect('#5f8f86', ox + a - 1, oy + b - 1, 2);
    }
    for (let i = 0; i < 2; i += 1) if (noise(x, i, 322) > 0.4) p.rect('#98a3b8', ox + 1 + Math.floor(noise(x, i, 323) * 14), oy + 1 + Math.floor(noise(x, i, 324) * 9), 1, 2);
  }
  if (kind === 'sharpRock') for (let a = 1; a < 16; a += 1) for (let b = 12; b < 16; b += 1) if (((a - 9) / 8) ** 2 + ((b - 14) / 2.6) ** 2 <= 1) paint(NIGHT, 0.5, a, b);
  if (kind === 'exit') { // chiarore che invita, a cerchi di retino
    const [mx, my] = mouth(at); const cx = ox + mx; const cy = oy + my;
    for (let py = cy - 22; py <= cy + 22; py += 1) for (let px = cx - 26; px <= cx + 26; px += 1) {
      const c = p.get(px, py); const k = at(Math.floor(px / 16) - x, Math.floor(py / 16) - y);
      if (!c || k === undefined) continue;
      const d = Math.hypot(px - cx, (py - cy) * 1.2) + (blotch(px, py, 4, 350) - 0.5) * 3;
      const glow = d < 3.5 ? '#f1e8d6' : d < 6 ? '#c4bbd8' : d < 9 || (d < 12 && (px + py) % 2 === 0) ? '#8a7fa8' : undefined;
      if (glow && k !== 'rock') p.dot(glow, px, py);
      else if (d < 17 && (px + py) % 2 === 0) p.dot(mix(c, '#8a7fa8', 0.55), px, py);
      else if (d < 24 && px % 2 === 0 && py % 2 === 0) p.dot(mix(c, '#8a7fa8', 0.45), px, py);
    }
  }
  return mine;
}
