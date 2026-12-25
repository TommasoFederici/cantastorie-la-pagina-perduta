import type { TileKind } from '../../engine/grid';
import { noise } from '../pixels';
import { blotch, mix, stones, type ShadeSpot, type Spot } from '../terrain';

// Il fango del mulino, fuori e dentro. `world.ts` chiama nell'ordine: `paintMud`, poi le sponde di pietra (le stesse di canale e acqua), poi le ombre, poi `shadeMud`.

/** Il fondo crepato; sopra `limit` restano le pozze di linfa. */
function bed(px: number, py: number, limit: number): string {
  const s = stones(px, py * 1.35, 9, 51);
  const damp = blotch(px, py, 26, 13);
  if (damp > limit) return damp > limit + 0.07 ? (py % 4 === 1 && noise(px >> 2, py, 3) > 0.62 ? '#8fb848' : '#4d6a38') : '#3a4a38'; // pozze di linfa
  if (s.edge < 1.1) return '#2b2238';
  return s.dy < -2 ? '#6a5868' : s.id > 0.5 ? '#574860' : '#4d4057';
}

/** Il fondo secco e crepato del canale. Coordinate nella mappa intera. Lo usa il canale: cambiarlo cambia tutto il villaggio. */
export const canalBed = (px: number, py: number): string => bed(px, py, 0.72);

/** Una casella che poggia sul fango: il fango stesso, o la ruota che ne ha accanto. */
export const isMuddy = (kind: TileKind, at: Spot['at']): boolean => kind === 'mud'
  || (kind === 'wheel' && ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).some(([dx, dy]) => at(dx, dy) === 'mud'));

/** Caselle del canale: verso di loro la vasca non ha sponde. */
const CHANNEL: ReadonlySet<TileKind> = new Set(['canal', 'bridge', 'bridgeAcross', 'water', 'mud', 'wheel']);
const WOOD = ['#4b3340', '#80594a', '#a87c5e'] as const;
/** Dentro il mulino: terra più calda delle lastre, per staccare. */
const POOL = { crack: '#2b2238', dark: '#5e5058', mid: '#695a60', light: '#7a6a69', crust: '#a8a2ba' };

/** Un'asse abbandonata, un poco storta, con la sua ombra. */
function plank(p: Spot['p'], x: number, y: number, length: number, slope: number): void {
  for (let i = 0; i < length; i += 1) {
    const top = y + Math.round(i * slope);
    p.rect(WOOD[2], x + i, top).rect(WOOD[1], x + i, top + 1, 1, 2).rect(WOOD[0], x + i, top + 3).rect('#2b2238', x + i + 1, top + 4);
    if (i === 0 || i === length - 1) p.rect(WOOD[0], x + i, top, 1, 3);
    else if (i === 2 || i === length - 3) p.rect('#262331', x + i, top + 1);
  }
}

/** Riempie la casella, ruota compresa (`spot.kind`). `spot.look.ground` c'è solo negli interni. */
export function paintMud({ each, at }: Spot): void {
  const channel = (dx: number, dy: number): boolean => { const k = at(dx, dy); return k === 'canal' || k === 'bridge' || k === 'bridgeAcross'; };
  const [west, east] = [channel(-1, 0), channel(1, 0)];
  each((px, py, a) => {
    // Le pozze di linfa del canale si spengono entro la prima casella, senza salti.
    const reach = Math.min(west ? a : 16, east ? 15 - a : 16);
    let color = bed(px, py, reach < 16 ? 0.72 + reach / 60 : 2);
    // Fango, non lastricato: le crepe si interrompono e tra l'una e l'altra resta liscio.
    if (color === '#2b2238' && reach >= 16 && blotch(px, py, 11, 241) < 0.55) color = '#4d4057';
    if (color !== '#4d4057' && color !== '#574860') return color;
    const crust = blotch(px, py, 17, 201);
    return crust > 0.62 ? (color === '#574860' ? '#6a5868' : '#574860') : crust < 0.36 ? '#4d4057' : color;
  });
}

/** La pozza asciutta di un interno: orlo di pietra stretto, fango crepato, segno dell'acqua e un'asse. */
function dryPool({ p, x, y, at }: ShadeSpot): void {
  const ox = x * 16; const oy = y * 16;
  const open = (dx: number, dy: number): boolean => { const k = at(dx, dy); return k !== 'mud' && k !== 'wheel'; };
  const [north, south, west, east] = [open(0, -1), open(0, 1), open(-1, 0), open(1, 0)];
  const r = (c: string, a: number, b: number, w = 1, h = 1) => p.rect(c, ox + a, oy + b, w, h);
  for (let b = 0; b < 16; b += 1) for (let a = 0; a < 16; a += 1) {
    const px = ox + a; const py = oy + b;
    const s = stones(px, py * 1.25, 8, 203);
    let c = s.edge < 1.1 ? POOL.crack : s.dy < -2 ? POOL.light : s.id > 0.5 ? POOL.mid : POOL.dark;
    // Il segno dell'acqua: una riga scura e sotto la crosta chiara, a qualche pixel dall'orlo.
    const d = Math.min(north ? b - 6 : 99, south ? 13 - b : 99, west ? a - 2 : 99, east ? 13 - a : 99) + Math.round(blotch(px, py, 4, 207) * 2) - 1;
    if (d === 1) c = '#3a3448';
    else if (d === 2 && noise(px >> 1, py >> 1, 208) > 0.25) c = '#8a7872';
    p.dot(c, px, py);
  }
  if (west) { r('#7d778f', 0, 0, 1, 16); r(POOL.crack, 1, 0, 1, 16); }
  if (east) { r('#7d778f', 14, 0, 1, 16); r('#9a94ae', 15, 0, 1, 16); }
  if (south) { r('#9a94ae', 0, 14, 16, 1); r('#4a4458', 0, 15, 16, 1); }
  if (north) { // la parete della pozza, con la crosta a metà altezza
    r('#9a94ae', 0, 0, 16, 1); r('#4c465c', 0, 1, 16, 4); r(POOL.crack, 0, 5, 16, 1);
    for (let a = 0; a < 16; a += 1) {
      if ((ox + a) % 8 === 3) r('#3a3448', a, 1, 1, 4);
      if (noise((ox + a) >> 1, y, 209) > 0.2) r(POOL.crust, a, 2);
      r('#352a42', a, 3, 1, 2);
    }
    if (west) r('#7d778f', 0, 1, 1, 5);
    if (east) r('#9a94ae', 15, 1, 1, 5);
  }
  for (const [dx, dy, a, b] of [[-1, -1, 0, 0], [1, -1, 14, 0], [-1, 1, 0, 14], [1, 1, 14, 14]] as const) {
    if (open(dx, dy) && !open(dx, 0) && !open(0, dy)) r('#7d778f', a, b, 2, 2); // angolo rientrante
  }
  // Un'asse sola per pozza: la disegna la seconda casella dell'angolo in basso a sinistra, a cavallo della prima.
  if (!west && open(-2, 0) && open(-1, 1)) plank(p, ox - 11, oy + 6, 20, 0.18);
}

/** Il segno dell'acqua sulle sponde della vasca, le assi e il fango attorno alla ruota. */
function tideMark({ p, x, y, kind, at }: ShadeSpot): void {
  const ox = x * 16; const oy = y * 16;
  const k = (dx: number, dy: number): boolean => { const other = at(dx, dy); return other !== undefined && !CHANNEL.has(other) && other !== 'planks'; };
  const [north, south, west, east] = [k(0, -1), k(0, 1), k(-1, 0), k(1, 0)];
  const shade = (px: number, py: number, to: string, t: number) => { const c = p.get(px, py); if (c) p.dot(mix(c, to, t), px, py); };
  const wave = (along: number, salt: number): number => (blotch(along, 0, 6, salt) > 0.55 ? 1 : 0);
  for (let i = 0; i < 16; i += 1) {
    if (west) { const a = 5 + wave(oy + i, 221); shade(ox + a - 1, oy + i, '#1b1430', 0.6); shade(ox + a, oy + i, '#c4bba4', 0.55); }
    if (east) { const a = 10 - wave(oy + i, 222); shade(ox + a + 1, oy + i, '#1b1430', 0.6); shade(ox + a, oy + i, '#c4bba4', 0.55); }
    if (south) { const b = 8 - wave(ox + i, 223); shade(ox + i, oy + b + 1, '#1b1430', 0.6); shade(ox + i, oy + b, '#c4bba4', 0.55); }
    if (north) { // sul muro: crosta chiara, e sotto la pietra resta scura
      const top = 4 + wave(ox + i, 224);
      for (let b = top + 1; b < 12; b += 1) shade(ox + i, oy + b, '#22382d', 0.42);
      if (noise((ox + i) >> 1, y, 225) > 0.15) p.dot('#c4bba4', ox + i, oy + top);
      p.dot('#2b2238', ox + i, oy + top + 1);
    }
  }
  if (kind === 'wheel') { // la ruota è piantata nel fango: una conca scura con il labbro sollevato
    const below = at(0, 1) === 'mud';
    for (let b = 8; b < (below ? 21 : 16); b += 1) for (let a = at(-1, 0) === 'mud' ? -12 : 0; a < 16; a += 1) {
      const d = ((a - 5) / 16) ** 2 + ((b - 14) / 6) ** 2 + (blotch(ox + a, oy + b, 4, 227) - 0.5) * 0.3;
      if (d < 0.55) p.dot('#2b2238', ox + a, oy + b);
      else if (d < 0.75) p.dot('#3a3448', ox + a, oy + b);
      else if (d < 1) p.dot(b < 14 ? '#8a7872' : '#6a5868', ox + a, oy + b);
    }
  } else if (!north && noise(x, y, 231) > 0.86) {
    plank(p, ox + Math.floor(noise(x, y, 232) * 2), oy + 4 + Math.floor(noise(x, y, 233) * 4), 13 + Math.floor(noise(x, y, 234) * 3), noise(x, y, 235) * 0.7 - 0.35);
  }
}

/** Secondo giro, a sponde e ombre finite: il segno dell'acqua. Coordinate nella mappa intera: la casella comincia in `x * 16, y * 16`. */
export function shadeMud(spot: ShadeSpot): void {
  if (spot.look.ground) dryPool(spot);
  else tideMark(spot);
}
