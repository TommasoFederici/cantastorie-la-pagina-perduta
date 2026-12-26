import type { TileKind } from '../../engine/grid';
import { INK, noise, Pix, type Ramp } from '../pixels';
import { BONE, STEEL, WOOD } from '../shared';
import { blotch, mix, stones, tint, type PropArt, type ShadeSpot, type Spot } from '../terrain';

// Interni degli edifici: pavimenti, pareti, tappeti e mobili.

/** Caselle che esistono solo dentro casa: si disegnano anche se la mappa non dice che pavimento ha. */
const OWN: ReadonlySet<TileKind> = new Set(['table', 'chair', 'hearth', 'coldHearth', 'barrel', 'bookcase', 'rug', 'doubleBed', 'counter', 'mannequin', 'spinningWheel', 'millstone', 'sarcophagus', 'candle', 'mirror', 'mat']);
/** Caselle che tengono il disegno di sempre anche in un interno. */
const OUTDOOR: ReadonlySet<TileKind> = new Set(['water', 'mud', 'wheel', 'tree', 'tallGrass', 'planks', 'keep', 'tile', 'planter', 'hoard', 'dragon']);

/** Giunto o ombra, tono, tono chiaro, filo di luce. */
const FLOORS = {
  wood: { warm: ['#523a40', '#7d584a', '#8a6250', '#a87c5e'], cold: ['#352a42', '#4d4057', '#574860', '#6a5868'] },
  stone: { warm: ['#4d434e', '#695a60', '#7a6a69', '#8a7872'], cold: ['#2c273a', '#453f55', '#4c465c', '#5b556c'] },
  earth: { warm: ['#4d434e', '#5e5058', '#695a60', '#7a6a69'], cold: ['#3a3448', '#4d434e', '#5e5058', '#695a60'] },
} as const;
type Floor = readonly [string, string, string, string];
const VOID = '#1b1430';
const IRON: Ramp = ['#262331', '#4a4350', '#857a80'];
const STONE: Ramp = ['#4f495f', '#7d778f', '#a8a2ba'];
const DARK: Ramp = ['#33242e', '#5f4648', '#876458'];
const LINEN: Ramp = ['#c4b498', '#d8cfc0', '#f8f2e4'];
const GOLD: Ramp = ['#8a5a30', '#d0983f', '#fbe9a0'];

const plankFloor = ([gap, mid, light, edge]: Floor, cold: boolean) => (px: number, py: number): string => {
  const row = Math.floor(py / 4); const v = py & 3;
  const sx = px + Math.floor(noise(row, 1, 221) * 29); const n = Math.floor(sx / 29); const u = sx - n * 29;
  const split = noise(n, row, 222) > 0.55; const piece = n * 2 + (split && u >= 13 ? 1 : 0);
  if (v === 3 || u === 0 || (split && u === 13)) return gap;
  const tone = noise(piece, row, 224);
  const base = tone > 0.66 ? light : tone > 0.3 ? mid : mix(mid, gap, 0.22);
  if (cold && blotch(px, py, 11, 230) > 0.76 && (px + py) % 2) return '#35553f';
  if (cold && v === 1 && (u === 2 || (split && u === 15))) return '#1b1430'; // chiodo
  if (noise(px >> 2, py, 223) > 0.84) return mix(base, gap, 0.35); // venatura
  return v === 0 ? mix(base, edge, 0.28) : base;
};
const slabFloor = ([gap, mid, light, edge]: Floor, cold: boolean) => (px: number, py: number): string => {
  const row = py >> 3; const v = py & 7;
  const sx = px + (row % 2) * 6 + Math.floor(noise(row, 3, 231) * 5); let n = Math.floor(sx / 12); const u = sx - n * 12;
  const joined = (i: number) => noise(i, row, 232) > 0.72; // due lastre in una
  const seam = u === 0 && !joined(n);
  if (joined(n)) n -= 1;
  const tone = noise(n, row, 233);
  let c: string = tone > 0.68 ? light : tone > 0.28 ? mid : mix(mid, gap, 0.18);
  if (v === 7 || seam) return mix(gap, c, 0.2);
  if (stones(px, py, 13, 113).edge < 0.8 && blotch(px, py, 17, 234) > 0.62) return mix(gap, c, 0.35); // crepa
  if (v === 0 || (u === 1 && !joined(Math.floor(sx / 12)))) c = mix(c, edge, 0.45);
  else if (noise(px, py, 235) > 0.93) c = mix(c, noise(px, py, 236) > 0.5 ? edge : gap, 0.4);
  if (cold) {
    const wet = blotch(px, py, 19, 237);
    if (wet > 0.7) c = wet > 0.82 && v === 2 && noise(px >> 2, py, 238) > 0.6 ? '#6f6a80' : mix(c, '#353b50', 0.55);
    else if (blotch(px, py, 9, 239) > 0.8 && noise(px, py, 240) > 0.45) c = '#35553f';
  }
  return c;
};
const earthFloor = ([gap, mid, light, edge]: Floor) => (px: number, py: number): string => {
  const patch = blotch(px, py, 15, 241) + (blotch(px, py, 4, 242) - 0.5) * 0.35;
  const c = patch > 0.66 ? light : patch < 0.3 ? mix(mid, gap, 0.55) : mid;
  const grit = noise(px, py, 243);
  return grit > 0.95 ? edge : grit < 0.05 ? gap : c;
};

/** Dettagli rari del pavimento, a posto casuale nella casella. */
function floorFinds({ x, y, r }: Spot, material: string, [gap, , , edge]: Floor, cold: boolean): void {
  const find = noise(x, y, 251); const a = 2 + Math.floor(noise(x, y, 252) * 10); const b = 3 + Math.floor(noise(x, y, 253) * 9);
  if (material === 'wood') {
    if (find > 0.95 && cold) { r(VOID, a, b, 4, 3); r(VOID, a + 1, b - 1, 2, 5); r(edge, a, b - 1); r(edge, a + 3, b + 3); r('#2b2238', a + 4, b + 1, 2, 1); } // asse sfondata
    else if (find > 0.91) { r(gap, a, b, 2, 2); r(edge, a, b - 1, 2, 1); } // nodo
  } else if (material === 'stone') {
    if (find > 0.95) { r(gap, a, b + 1, 4, 2); r(edge, a, b, 3, 2); r(gap, a + 5, b + 3, 2, 1); r(edge, a + 5, b + 2, 2, 1); } // schegge
  } else {
    if (find > 0.92) { r(gap, a, b + 2, 4, 1); r('#7a6a69', a, b, 3, 2); r('#8a7872', a, b, 2, 1); } // sasso
    if (noise(x, y, 254) < (cold ? 0.3 : 0.55)) for (let i = 0; i < 5; i += 1) { // paglia
      const sa = Math.floor(noise(x, y, 255 + i) * 12); const sb = 1 + Math.floor(noise(x, y, 265 + i) * 13); const tilt = noise(x, y, 275 + i) > 0.5 ? 1 : -1;
      const straw = i % 2 ? '#a8905a' : '#80704e'; const c = cold ? mix(straw, '#3a3448', 0.3) : straw;
      r(c, sa, sb, 2); r(c, sa + 2, sb + tilt, 2);
    }
  }
}

/** Una parete vista di fronte ha il pavimento sotto; delle altre si vede solo la sommità. */
const isFace = (at: Spot['at'], dx: number, dy: number): boolean => at(dx, dy) === 'wall' && at(dx, dy + 1) !== undefined && at(dx, dy + 1) !== 'wall';
const isOpen = (at: Spot['at'], dx: number, dy: number): boolean => at(dx, dy) !== undefined && (at(dx, dy) !== 'wall' || isFace(at, dx, dy));

function wallTop({ x, y, look, at, r }: Spot): void {
  const [dark, mid, light] = look.cold ? ['#4a4458', '#625c73', '#7a748b'] : ['#5c4048', '#8a6a5c', '#9c7a66'];
  r(VOID, 0, 0, 16, 16);
  const cap = (a: number, b: number, w: number, h: number) => { r(mid!, a, b, w, h); r(light!, a, b, w, 1); r(light!, a, b, 1, h); };
  const n = isOpen(at, 0, -1); const s = isOpen(at, 0, 1); const we = isOpen(at, -1, 0); const e = isOpen(at, 1, 0);
  if (n) { cap(0, 0, 16, 5); r(dark!, 0, 4, 16, 1); r(INK, 0, 0, 16, 1); }
  if (s) { cap(0, 11, 16, 5); r(INK, 0, 15, 16, 1); }
  if (we) { cap(0, 0, 5, 16); r(INK, 0, 0, 1, 16); r(dark!, 4, 0, 1, 16); }
  if (e) { cap(11, 0, 5, 16); r(INK, 15, 0, 1, 16); r(dark!, 11, 0, 1, 16); }
  for (const [dx, dy, a, b] of [[-1, -1, 0, 0], [1, -1, 11, 0], [-1, 1, 0, 11], [1, 1, 11, 11]] as const) {
    if (isOpen(at, dx, dy) && !isOpen(at, dx, 0) && !isOpen(at, 0, dy)) cap(a, b, 5, 5);
  }
  // Giunti tra i conci, sfalsati.
  if (we) r(dark!, 1, 3 + Math.floor(noise(x, y, 261) * 9), 3, 1);
  if (e) r(dark!, 12, 3 + Math.floor(noise(x, y, 262) * 9), 3, 1);
  if (s && !we && !e) r(dark!, 3 + Math.floor(noise(x, y, 263) * 9), 12, 1, 3);
  if (n && !we && !e) r(dark!, 3 + Math.floor(noise(x, y, 264) * 9), 1, 1, 3);
}

function warmFace({ x, y, at, r, each }: Spot): void {
  each((px, py, _a, b) => {
    const patch = blotch(px, py, 9, 271);
    const c = patch > 0.6 ? '#9c7a66' : patch < 0.25 ? mix('#8a6a5c', '#5c4048', 0.35) : '#8a6a5c';
    return noise(px, py, 272) > 0.96 ? mix(c, '#5c4048', 0.5) : b > 11 ? mix(c, '#5c4048', 0.3) : c;
  });
  // trave in alto e zoccolo di legno
  r(WOOD[0], 0, 3, 16, 3); r(WOOD[1], 0, 3, 16, 2); r(WOOD[2], 0, 3, 16, 1); r('#5c4048', 0, 6, 16, 1);
  r(WOOD[0], 0, 13, 16, 3); r(WOOD[1], 0, 13, 16, 1); r('#33242e', 0, 15, 16, 1);
  const post = (x % 3) === 0;
  if (post) { r(WOOD[0], 0, 6, 3, 7); r(WOOD[1], 0, 6, 2, 7); r(WOOD[2], 0, 6, 1, 7); r(IRON[0], 1, 4); }
  const find = noise(x, y, 273);
  if (find > 0.82 && at(0, -1) === undefined) { // finestra con la sera fuori
    r(WOOD[0], 4, 5, 10, 9); r('#4a2c6d', 5, 6, 8, 6); r('#5a3f7c', 5, 9, 8, 3); r('#f1e8d6', 11, 7); r(WOOD[1], 8, 6, 2, 6); r(WOOD[1], 5, 8, 8, 1); r(WOOD[2], 3, 12, 12, 1); r(WOOD[0], 3, 13, 12, 1);
  } else if (find > 0.66) { // erbe a seccare
    for (const [a, c, len] of [[5, '#6f9a4c', 4], [8, '#76629e', 3], [11, '#a8905a', 4]] as const) { r(IRON[0], a + 1, 6, 1, 1); r(c, a, 7, 3, len - 1); r(mix(c, VOID, 0.35), a + 1, 6 + len, 2, 1); r(mix(c, '#f1e8d6', 0.3), a, 7); }
  } else if (find > 0.5) { // mensola con vasetti
    r(WOOD[2], 4, 11, 10, 1); r(WOOD[0], 4, 12, 10, 1); r(WOOD[0], 5, 13); r(WOOD[0], 12, 13);
    r('#3f8a80', 5, 8, 2, 3); r('#7cc8b0', 5, 8, 1, 2); r('#b04450', 8, 9, 3, 2); r('#c8585a', 8, 9, 1, 1); r('#d8cfc0', 12, 7, 1, 4); r('#c4b498', 12, 7, 1, 1);
  } else if (find < 0.1) { // intonaco caduto
    r('#5c4048', 6, 7, 5, 4); r('#5c4048', 7, 11, 3, 1); r('#80594a', 6, 8, 3, 1); r('#80594a', 8, 10, 3, 1); r('#9c7a66', 6, 6, 4, 1);
  }
}

function coldFace({ x, y, look, r, each }: Spot): void {
  const planks = !look.ground || look.ground === 'wood';
  if (planks) {
    each((px, _py, _a, b) => { // assi verticali sconnesse
      const n = Math.floor(px / 5); const u = px - n * 5;
      if (u === 0) return '#2c273a';
      const tone = noise(n, y, 281);
      const c = tone > 0.66 ? '#625c73' : tone > 0.33 ? '#575168' : '#4d4057';
      if (noise(n, y, 282) > 0.9 && b > 4 + Math.floor(noise(px, y, 283) * 4) && b < 13) return VOID; // asse rotta
      return u === 1 ? mix(c, '#7a748b', 0.4) : noise(px, b >> 2, 284) > 0.85 ? '#4a4458' : c;
    });
    r('#4a4458', 0, 6, 16, 2); r('#625c73', 0, 6, 16, 1); r(VOID, 2 + Math.floor(noise(x, y, 285) * 11), 7);
  } else {
    r('#2c273a', 0, 0, 16, 16);
    each((px, py) => { // mattoni sfalsati
      const row = Math.floor(py / 4); const sx = px + (row % 2) * 4; const n = Math.floor(sx / 8); const u = sx - n * 8; const v = py & 3;
      if (u === 7 || v === 3) return '#3a3448';
      if (noise(n, row, 286) > 0.94) return VOID;
      const c = noise(n, row, 287) > 0.5 ? '#625c73' : '#575168';
      return v === 0 ? '#7a748b' : c;
    });
  }
  r('#4a4458', 0, 3, 16, 1); r('#2c273a', 0, 14, 16, 2); r('#4a4458', 0, 14, 16, 1);
  const find = noise(x, y, 288);
  if (find > 0.85) { // finestra sbarrata
    r('#33242e', 3, 5, 10, 9); r(VOID, 4, 6, 8, 7); r('#5a3f7c', 4, 6, 3, 3); r('#80594a', 3, 8, 10, 2); r('#4b3340', 3, 10, 10, 1); r('#5f4648', 5, 11, 8, 2); r(IRON[2], 4, 8); r(IRON[2], 11, 8);
  } else if (find > 0.68) { // crepa
    let a = 4 + Math.floor(noise(x, y, 289) * 8);
    for (let b = 4; b < 14; b += 1) { r(VOID, a, b); r('#7a748b', a + 1, b); if (b % 2) a += noise(a, b, 290) > 0.5 ? 1 : -1; }
  } else if (find > 0.56) { // ragnatela
    for (let i = 0; i < 6; i += 1) { r('#a8a2ba', i, 4 + i); r('#89839c', 0, 4 + i); r('#89839c', i, 4); }
    r('#89839c', 1, 7, 2, 1); r('#89839c', 3, 5, 1, 2);
  } else if (find < 0.12) { // muffa e colature
    for (let i = 0; i < 9; i += 1) { r('#35553f', 3 + Math.floor(noise(x, i, 291) * 8), 4 + i, 2, 1); if (i < 4) r('#4d7a48', 5 + i, 4 + (i % 2), 2, 1); }
  } else if (find < 0.2) { // anello e catena
    r(IRON[2], 7, 6, 3, 1); r(IRON[2], 7, 9, 3, 1); r(IRON[2], 6, 7, 1, 2); r(IRON[2], 10, 7, 1, 2); r(IRON[1], 8, 10, 1, 4); r(IRON[2], 8, 11);
  }
}

function paintWall(spot: Spot): void {
  const { look, at, r } = spot;
  if (!isFace(at, 0, 0)) { wallTop(spot); return; }
  if (look.cold) coldFace(spot); else warmFace(spot);
  // lo spessore del muro visto da sopra
  const [mid, light] = look.cold ? ['#625c73', '#7a748b'] : ['#8a6a5c', '#9c7a66'];
  r(INK, 0, 0, 16, 1); r(light!, 0, 1, 16, 1); r(mid!, 0, 2, 16, 1); r(INK, 0, 3, 16, 1);
  if (!isOpen(at, -1, 0)) r(INK, 0, 0, 1, 16);
  if (!isOpen(at, 1, 0)) r(INK, 15, 0, 1, 16);
}

/** Tappeto: orlo doppio attorno a tutta la zona, rombi che continuano da una casella all'altra. */
function paintRug({ at, r, each }: Spot): void {
  const open = (dx: number, dy: number) => at(dx, dy) !== 'rug';
  each((px, py, a, b) => {
    const d = Math.min(open(-1, 0) ? a - 1 : 99, open(1, 0) ? 14 - a : 99, open(0, -1) ? b : 99, open(0, 1) ? 14 - b : 99,
      ...([[-1, -1], [1, -1], [-1, 1], [1, 1]] as const).map(([dx, dy]) => open(dx, dy) && !open(dx, 0) && !open(0, dy) ? Math.max(dx < 0 ? a : 15 - a, dy < 0 ? b : 15 - b) : 99));
    if (d <= 0) return '#5a2438';
    if (d === 1) return '#d0983f';
    if (d === 2) return '#5a2438';
    if (d === 3) return (px + py) % 4 < 2 ? '#c4b498' : '#84303f';
    const u = Math.abs((px % 14) - 7); const v = Math.abs((py % 14) - 7); const m = u + v;
    if (m < 2) return '#d0983f';
    if (m === 4) return '#a8464a';
    if (m === 7) return '#5a2438';
    return noise(px, py, 295) > 0.9 ? '#a8464a' : '#84303f';
  });
  for (const [side, a] of [[-1, 0], [1, 15]] as const) if (open(side, 0)) { // frange
    for (let b = 0; b < 16; b += 1) r(b % 2 ? '#c4b498' : '#523a40', a, b);
  }
}

/** La soglia: stipiti, gradino, stuoia e la luce che entra da fuori. */
function paintMat({ look, r, each, at }: Spot): void {
  const glow = look.cold ? ['#8a7fa8', '#b4aec4', '#e6e0ee'] : ['#c49670', '#f2d9a0', '#fbe9a0'];
  each((px, py, a, b) => {
    if (b > 12) return b === 13 ? glow[1]! : glow[2]!;
    if (b > 8 && (b > 10 || (px + py) % 2 === 0)) return glow[0]!;
    return a % 8 === 7 ? '#4b3340' : '#5f4648';
  });
  // stuoia intrecciata
  r('#4b3340', 2, 1, 12, 10); r('#7c6a48', 3, 2, 10, 8);
  for (let b = 2; b < 10; b += 1) for (let a = 3; a < 13; a += 1) if (((a >> 1) + b) % 2) r('#b8a070', a, b);
  r('#d8c494', 3, 2, 10, 1); r('#4b3340', 4, 4, 8, 1); r('#4b3340', 4, 7, 8, 1);
  for (let a = 3; a < 13; a += 2) { r('#b8a070', a, 11); r('#b8a070', a, 0); }
  // stipiti
  for (const [dx, a] of [[-1, 0], [1, 14]] as const) if (at(dx, 0) === 'wall' || at(dx, 0) === undefined) { r(INK, a, 0, 2, 16); r(dx < 0 ? WOOD[2] : WOOD[1], dx < 0 ? 0 : 14, 0, 1, 16); r(WOOD[0], dx < 0 ? 1 : 15, 0, 1, 16); }
}

/** Disegna le caselle d'interno, e quasi tutte le altre se la mappa è una stanza. */
export function paintInterior(spot: Spot): boolean {
  const { kind, look, at, r, each } = spot;
  const inside = look.ground && look.ground !== 'cave';
  if (!OWN.has(kind) && (!inside || OUTDOOR.has(kind))) return false;
  // Nella torre casse e candele poggiano sulle lastre, che le disegna `world.ts`.
  if ((kind === 'crates' || kind === 'candle') && ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).some(([dx, dy]) => at(dx, dy) === 'tile')) return false;
  if (kind === 'wall') { paintWall(spot); return true; }
  const cold = !!look.cold;
  const material = look.ground === 'stone' || look.ground === 'earth' ? look.ground : 'wood';
  const tones = FLOORS[material][cold ? 'cold' : 'warm'];
  each(material === 'wood' ? plankFloor(tones, cold) : material === 'stone' ? slabFloor(tones, cold) : earthFloor(tones));
  if (kind === 'floor' || kind === 'chair') floorFinds(spot, material, tones, cold);
  if (kind === 'rug') paintRug(spot);
  if (kind === 'mat') paintMat(spot);
  const shadow = cold ? '#241f32' : '#4a323c';
  if (at(0, -1) === 'wall') r(shadow, 0, 0, 16, 2);
  if (at(-1, 0) === 'wall' && kind !== 'mat') r(shadow, 0, 0, 2, 16);
  if (kind === 'block' && at(0, -1) === 'bed') { // la coperta scende dal letto
    r(INK, 0, 0, 16, 13); r('#8c2a3a', 2, 0, 12, 9); r('#b04450', 2, 0, 1, 9); r('#e0ae48', 2, 6, 12, 1); r(WOOD[1], 1, 9, 14, 3); r(WOOD[2], 1, 9, 14, 1);
  }
  return true;
}

const NIGHT = '#171128';
/** Mobili che poggiano su tutta la larghezza della casella. */
const BROAD: ReadonlySet<TileKind> = new Set(['table', 'counter', 'doubleBed', 'millstone', 'sarcophagus', 'hearth', 'coldHearth', 'bookcase', 'shelf', 'bed']);
const ROUND: ReadonlySet<TileKind> = new Set(['chair', 'barrel', 'mannequin', 'spinningWheel', 'candle', 'mirror', 'cauldron']);

export function shadeInterior({ p, x, y, kind, look, at }: ShadeSpot): boolean {
  const ox = x * 16; const oy = y * 16;
  const inside = !!look.ground && look.ground !== 'cave';
  if (!OWN.has(kind) && !(inside && (kind === 'wall' || kind === 'floor' || kind === 'shelf' || kind === 'bed' || kind === 'cauldron'))) return false;
  /** La luce arriva solo dove si vede in linea retta: non passa i muri né tinge il buio oltre. */
  const lit = (px: number, py: number): boolean => {
    const dx = Math.floor(px / 16) - x; const dy = Math.floor(py / 16) - y; const n = Math.max(Math.abs(dx), Math.abs(dy));
    for (let i = 1; i <= n; i += 1) {
      const tx = Math.round((dx * i) / n); const ty = Math.round((dy * i) / n); const k = at(tx, ty);
      if (k === undefined) return false;
      if (k === 'wall') return i === n && ty <= 0 && isFace(at, tx, ty) && py % 16 > 3;
    }
    return true;
  };
  if (BROAD.has(kind)) for (let a = 0; a < 16; a += 1) for (let b = 13; b < 16; b += 1) { const c = p.get(ox + a, oy + b); if (c && (b > 13 || (a + b) % 2)) p.dot(mix(c, NIGHT, 0.4), ox + a, oy + b); }
  if (ROUND.has(kind)) tint(p, NIGHT, 0.4, ox + 9, oy + 14, 7.5, 3);
  if (kind === 'hearth') {
    tint(p, '#f2a541', 0.12, ox + 8, oy + 20, 34, 24, (a, b) => (a + b) % 2 === 0 && lit(a, b));
    tint(p, '#f2a541', 0.12, ox + 8, oy + 18, 24, 17, lit);
    tint(p, '#f2a541', 0.14, ox + 8, oy + 16, 14, 9, lit);
  }
  if (kind === 'candle') {
    tint(p, '#f2a541', 0.12, ox + 8, oy + 10, 24, 18, (a, b) => (a + b) % 2 === 0 && lit(a, b));
    tint(p, '#f2a541', 0.12, ox + 8, oy + 11, 14, 10, lit);
  }
  if (kind === 'mat') for (let b = 1; b <= 12; b += 1) { // lama di luce che si stringe entrando
    const half = 7 - Math.floor(b / 4);
    for (let a = 8 - half; a < 8 + half; a += 1) { const c = p.get(ox + a, oy - b); if (c && lit(ox + a, oy - b) && (b < 5 || (a + b) % 2 === 0)) p.dot(mix(c, look.cold ? '#8a7fa8' : '#f2d9a0', b < 5 ? 0.22 : 0.16), ox + a, oy - b); }
  }
  return true;
}

export const INTERIOR_PROPS: Partial<Record<TileKind, PropArt>> = {
  table: { key: 'table', joined: true }, chair: { key: 'chair' }, hearth: { key: 'hearth', frames: 2, animate: 220 }, coldHearth: { key: 'cold-hearth' },
  barrel: { key: 'barrel' }, bookcase: { key: 'bookcase', frames: 3 }, doubleBed: { key: 'double-bed', wide: true }, counter: { key: 'counter', joined: true },
  mannequin: { key: 'mannequin' }, spinningWheel: { key: 'spinning-wheel' }, millstone: { key: 'millstone', wide: true }, sarcophagus: { key: 'sarcophagus', wide: true },
  candle: { key: 'candle', frames: 2, animate: 260 }, mirror: { key: 'mirror' },
};

/** Gli stessi mobili con sopra le carte da leggere (`data/books.ts`). Il bancone non c'è: il suo registro si vede già. */
export const WITH_PAPERS: Partial<Record<TileKind, string>> = { table: 'table-papers', bookcase: 'bookcase-papers' };

/** Mobile componibile: solo, sinistra, mezzo, destra. Dove si unisce al vicino il disegno esce dalla tela, così non ha bordo. */
const joined = (h: number, draw: (p: Pix, l: number, w: number, frame: number) => void): Pix[] => [[false, false], [false, true], [true, true], [true, false]].map(([west, east], frame) => {
  const big = new Pix(18, h);
  const l = west ? 0 : 2; const r = east ? 18 : 16;
  draw(big, l, r - l, frame);
  big.outline();
  const out = new Pix(16, h);
  big.each((c, x, y) => out.dot(c, x - 1, y));
  return out;
});

const tableTop = (p: Pix, l: number, w: number, frame: number): void => {
  const r = l + w;
  // gambe, solo alle estremità
  for (const [end, x] of [[frame < 2, l + 1], [frame === 0 || frame === 3, r - 3]] as const) if (end) p.rect(WOOD[1], x, 15, 2, 6).rect(WOOD[0], x + 1, 15, 1, 6);
  p.rect(WOOD[1], l, 7, w, 6).rect(WOOD[2], l, 7, w, 1).rect('#c49670', l, 13, w, 1).rect(WOOD[0], l, 14, w, 2);
  p.rect(mix(WOOD[1], WOOD[0], 0.5), l, 10, w, 1).rect(WOOD[2], l, 8, 3, 1).rect(WOOD[2], l + 7, 11, 4, 1);
};
/** Due fogli scritti, uno sotto l'altro di traverso. */
const papers = (p: Pix, l: number, w: number, frame: number): void => {
  tableTop(p, l, w, frame);
  p.poly(WOOD[0], [[4, 8], [13, 7], [15, 12], [5, 13]]);
  p.poly(PAPER[0], [[7, 5], [14, 6], [13, 11], [6, 10]]);
  p.poly(PAPER[1], [[4, 6], [11, 5], [12, 11], [5, 12]]).line(PAPER[2], [[4, 6], [11, 5]]);
  p.line(PAPER[3], [[6, 7], [10, 7]]).line(PAPER[3], [[6, 9], [10, 9]]).line(PAPER[3], [[7, 11], [9, 11]]);
};
const table = (p: Pix, l: number, w: number, frame: number): void => {
  tableTop(p, l, w, frame);
  if (frame === 0) { // piatto e boccale
    p.ellipse('#d8cfc0', 7, 10, 3.4, 2).ellipse('#c4b498', 7, 10, 2, 1).rect('#d0983f', 6, 9, 2, 1);
    p.rect(STEEL[1], 11, 5, 3, 5).rect(STEEL[2], 11, 5, 1, 4).rect('#f1e8d6', 11, 4, 3, 1).rect(STEEL[0], 14, 6, 1, 3);
  } else if (frame === 1) { // pagnotta e coltello
    p.ellipse('#8a5a30', 9, 9.5, 4, 2.6).ellipse('#d0983f', 8.5, 9, 3.2, 1.8).rect('#f2d9a0', 7, 8, 2, 1).line('#8a5a30', [[9, 7], [11, 9]]).line(STEEL[2], [[13, 12], [16, 9]]);
  } else if (frame === 3) { // brocca
    p.ball(['#22585a', '#3f8a80', '#7cc8b0'], 8, 8, 3.4, 3.6).rect('#3f8a80', 7, 3, 3, 2).rect('#7cc8b0', 6, 2, 4, 1).line('#22585a', [[11, 5], [13, 7], [11, 9]]);
  }
};
const counter = (p: Pix, l: number, w: number, frame: number): void => {
  p.rect(DARK[1], l, 11, w, 12).rect(DARK[0], l, 20, w, 3).rect(DARK[2], l, 7, w, 3).rect('#a87c5e', l, 7, w, 1).rect('#c49670', l, 10, w, 1).rect(DARK[0], l, 11, w, 1);
  p.rect(DARK[0], 4, 13, 10, 6).rect(DARK[1], 5, 14, 9, 5).rect(DARK[2], 4, 19, 10, 1).rect(DARK[2], 14, 14, 1, 5); // pannello
  if (frame < 2) { // bilancia
    p.rect(GOLD[0], 6, 8, 5, 1).rect(GOLD[1], 8, 2, 1, 6).rect(GOLD[1], 4, 2, 9, 1).dot(GOLD[2], 8, 1);
    for (const x of [4, 12]) p.line(GOLD[0], [[x, 3], [x, 4]]).rect(GOLD[1], x - 2, 5, 5, 1).rect(GOLD[0], x - 1, 6, 3, 1);
  } else if (frame === 3) { // registro e monete
    p.rect('#2f5744', 3, 5, 7, 4).rect('#e8dcc0', 4, 5, 5, 3).rect('#4a4350', 5, 6, 3, 1).rect('#1b352c', 3, 9, 7, 1);
    p.rect(GOLD[1], 12, 6, 3, 3).rect(GOLD[2], 12, 6, 2, 1).rect(GOLD[0], 12, 8, 3, 1);
  }
};

/** Carta in ombra, carta, filo di luce, inchiostro. */
const PAPER = ['#c4b498', '#e8dcc0', '#f8f2e4', '#4a4350'] as const;

const chair = (): Pix => {
  const p = new Pix(14, 22);
  p.rect(WOOD[1], 2, 2, 2, 12).rect(WOOD[1], 10, 2, 2, 12).rect(WOOD[2], 2, 2, 1, 12).rect(WOOD[0], 11, 2, 1, 12);
  p.rect(WOOD[1], 4, 3, 6, 3).rect(WOOD[2], 4, 3, 6, 1).rect(WOOD[0], 4, 5, 6, 1).rect(WOOD[1], 6, 6, 2, 6).rect(WOOD[0], 7, 6, 1, 6);
  p.rect(WOOD[2], 2, 11, 10, 3).rect('#c49670', 2, 11, 10, 1).rect('#b04450', 3, 12, 8, 2).rect('#c8585a', 3, 12, 5, 1).rect(WOOD[0], 1, 14, 12, 2).rect(WOOD[1], 1, 14, 10, 1);
  for (const x of [2, 10]) p.rect(WOOD[1], x, 16, 2, 5).rect(WOOD[0], x + 1, 16, 1, 5);
  return p.outline();
};

/** Camino: cappa di pietra, mensola, bocca ad arco e focolare. Senza `flame` è spento. */
const hearth = (flame: number | undefined): Pix => {
  const p = new Pix(16, 30);
  p.poly(STONE[1], [[4, 1], [12, 1], [14, 10], [2, 10]]).rect(STONE[2], 4, 1, 8, 1).line(STONE[2], [[4, 2], [2, 9]]).line(STONE[0], [[12, 2], [13, 9]], 2);
  p.rect(STONE[0], 5, 5, 6, 1).rect(STONE[0], 7, 2, 1, 3).rect(STONE[0], 9, 6, 1, 4);
  p.rect(STONE[1], 1, 13, 14, 14).rect(STONE[2], 1, 13, 1, 14).rect(STONE[0], 13, 13, 2, 14);
  for (const y of [17, 22]) p.rect(STONE[0], 1, y, 3, 1).rect(STONE[0], 12, y, 3, 1);
  p.rect(WOOD[1], 1, 10, 14, 3).rect(WOOD[2], 1, 10, 14, 1).rect(WOOD[0], 1, 12, 14, 1);
  p.rect(VOID, 4, 15, 8, 12).rect(VOID, 3, 17, 10, 10);
  p.rect(STONE[2], 1, 26, 14, 2).rect(STONE[0], 1, 28, 14, 1).rect(STONE[0], 6, 26, 1, 2).rect(STONE[0], 11, 26, 1, 2);
  if (flame === undefined) {
    p.ellipse(IRON[1], 8, 25, 4.6, 1.8).rect(IRON[2], 5, 24, 3, 1).rect(IRON[2], 9, 25, 2, 1).line('#33242e', [[5, 23], [11, 25]], 2).line('#4b3340', [[6, 22], [8, 23]]);
    p.line('#89839c', [[3, 17], [6, 16]]).line('#89839c', [[3, 17], [5, 19]]).dot('#89839c', 4, 18);
    p.rect(STONE[0], 3, 3, 1, 1).line(STONE[0], [[12, 14], [13, 18]]).rect('#4d7a48', 1, 25, 2, 1).rect('#d8cfc0', 11, 9, 2, 1);
  } else {
    const f = flame;
    p.line('#33242e', [[4, 25], [11, 23]], 2).line('#4b3340', [[5, 23], [11, 25]], 2);
    p.poly('#c8402f', [[3, 25], [4, 20 - f], [6, 22], [7 + f, 16 + f], [9, 21], [11 - f, 18], [13, 25]]);
    p.poly('#f2a541', [[5, 25], [6, 21 + f], [7, 23], [8 + f, 19], [10, 22 - f], [11, 25]]).rect('#fbe9a0', 7, 23 - f, 2, 2 + f).rect('#c8402f', 5, 25, 6, 1);
    p.dot('#f2a541', f ? 10 : 5, f ? 16 : 17).dot('#f2a541', 3, 24).dot('#f2a541', 12, 24);
    p.rect('#d0983f', 2, 7, 1, 3).rect('#f1e8d6', 2, 6, 1, 1); // candela spenta sulla mensola
  }
  p.rect('#3f8a80', 12, 7, 2, 3).rect('#7cc8b0', 12, 7, 1, 2);
  return p.outline();
};

const barrel = (): Pix => {
  const p = new Pix(16, 21);
  const half = [5, 5.5, 6, 6.5, 6.5, 7, 7, 7, 7, 7, 6.5, 6.5, 6, 5.5, 5];
  half.forEach((h, i) => {
    const a = Math.round(8 - h); const w = Math.round(h * 2);
    p.rect(WOOD[1], a, 4 + i, w, 1).rect(WOOD[2], a + 1, 4 + i, 2, 1).rect(WOOD[0], a + w - 3, 4 + i, 3, 1).dot(WOOD[0], 6, 4 + i).dot(WOOD[0], 10, 4 + i);
    if (i === 3 || i === 11) p.rect(IRON[1], a, 4 + i, w, 2).rect(IRON[2], a + 1, 4 + i, 3, 1).rect(IRON[0], a + w - 3, 4 + i, 3, 2);
  });
  p.ellipse(WOOD[2], 7.5, 4, 5.4, 2.6).ellipse(WOOD[0], 7.5, 4, 4, 1.7).ellipse(WOOD[1], 7.5, 4.4, 3.4, 1.2).rect(WOOD[0], 8, 3, 1, 3);
  p.rect('#d8cfc0', 7, 11, 2, 2).rect(GOLD[1], 7, 13, 1, 1);
  return p.outline();
};

const bookcase = (kind: number): Pix => {
  const p = new Pix(16, 30).rect(WOOD[1], 1, 1, 14, 28).rect(WOOD[2], 1, 1, 14, 1).rect(WOOD[2], 1, 1, 1, 27).rect(WOOD[0], 14, 2, 1, 27).rect('#33242e', 2, 4, 12, 22).rect(WOOD[0], 1, 27, 14, 2);
  p.rect(WOOD[0], 1, 3, 14, 1);
  const spines = [['#b04450', '#c8585a'], ['#4a3a68', '#76629e'], ['#2f5744', '#4d7c58'], ['#c4b498', '#f8f2e4'], ['#8a5a30', '#d0983f'], ['#3f8a80', '#7cc8b0']] as const;
  for (let row = 0; row < 3; row += 1) {
    const base = 10 + row * 8;
    p.rect(WOOD[2], 2, base, 12, 1).rect(WOOD[0], 2, base + 1, 12, 1);
    for (let x = 2; x < 14;) {
      const roll = noise(x, row, 301 + kind); const w = roll > 0.72 ? 2 : 1; const h = 4 + Math.floor(noise(x, row, 311 + kind) * 3);
      if (roll < 0.1 && x < 12) { p.line(spines[row]![0], [[x, base - 1], [x + 2, base - 4]]); x += 3; continue; }
      const [c, l] = spines[Math.floor(noise(x, row, 321 + kind) * spines.length)]!;
      p.rect(c, x, base - h, Math.min(w, 14 - x), h).rect(l, x, base - h, 1, h).dot('#d0983f', x, base - h + 2);
      x += w;
    }
  }
  if (kind === 1) p.rect('#33242e', 7, 12, 7, 6).ellipse(BONE[1], 10.5, 14.5, 2.6, 2.4).rect(BONE[1], 9, 16, 4, 2).rect(BONE[2], 9, 13, 2, 1).dot(VOID, 9, 15).dot(VOID, 12, 15); // teschio
  if (kind === 2) p.rect('#33242e', 2, 20, 6, 6).ball(['#22585a', '#3f8a80', '#7cc8b0'], 4.5, 23.5, 2.4, 2.4).rect('#c4b498', 4, 20, 2, 1); // ampolla
  return p.outline();
};

const doubleBed = (): Pix => {
  const p = new Pix(32, 28);
  // testiera
  p.rect(WOOD[1], 2, 3, 28, 9).rect(WOOD[2], 2, 3, 28, 1).rect(WOOD[0], 2, 10, 28, 2);
  for (const x of [1, 28]) p.rect(WOOD[1], x, 1, 3, 25).rect(WOOD[2], x, 1, 1, 25).rect(WOOD[0], x + 2, 2, 1, 24).rect('#c49670', x, 1, 3, 1);
  for (const x of [8, 15, 22]) p.rect(WOOD[0], x, 5, 1, 5);
  // materasso e cuscini
  p.rect(LINEN[1], 3, 9, 26, 6).rect(LINEN[0], 3, 14, 26, 1);
  for (const x of [5, 18]) p.rect(LINEN[2], x, 8, 9, 5).rect(LINEN[2], x + 1, 7, 7, 7).rect(LINEN[1], x + 2, 12, 7, 1).rect(LINEN[0], x + 1, 13, 8, 1).rect(LINEN[0], x + 8, 9, 1, 4);
  // coperta con risvolto
  p.rect('#b04450', 2, 15, 28, 9).rect(LINEN[2], 2, 15, 28, 2).rect(LINEN[0], 2, 17, 28, 1).rect('#c8585a', 2, 18, 14, 1).rect('#c8585a', 3, 19, 1, 4).rect('#8c2a3a', 25, 18, 5, 6).rect('#8c2a3a', 2, 23, 28, 1);
  p.line('#8c2a3a', [[10, 19], [13, 23]]).line('#8c2a3a', [[21, 18], [19, 22]]);
  for (const x of [7, 16, 23]) p.dot('#e0ae48', x, 21).dot('#e0ae48', x - 1, 20).dot('#e0ae48', x + 1, 20).dot('#e0ae48', x, 19);
  // pediera
  p.rect(WOOD[1], 4, 24, 24, 2).rect(WOOD[2], 4, 24, 24, 1).rect(WOOD[0], 4, 26, 24, 1);
  for (const x of [1, 28]) p.rect(WOOD[1], x, 22, 3, 5).rect('#c49670', x, 22, 3, 1).rect(WOOD[0], x + 2, 23, 1, 4);
  return p.outline();
};

const mannequin = (): Pix => {
  const p = new Pix(16, 28);
  // treppiede e asta bene in vista sotto il busto
  p.line(DARK[1], [[7, 22], [3, 26]], 2).line(DARK[0], [[8, 22], [12, 26]], 2).rect(DARK[2], 7, 16, 1, 10).rect(DARK[0], 8, 16, 1, 10);
  p.poly(LINEN[1], [[5, 6], [11, 6], [14, 8], [13, 11], [11, 13], [11, 14], [12, 17], [4, 17], [5, 14], [5, 13], [3, 11], [2, 8]]);
  p.line(LINEN[2], [[3, 8], [6, 7]]).line(LINEN[2], [[4, 9], [5, 11], [6, 14], [5, 16]]).poly(LINEN[0], [[11, 7], [13, 9], [10, 13], [10, 14], [11, 17], [9, 17], [9, 12]]).rect(LINEN[0], 8, 7, 1, 10);
  p.rect(WOOD[1], 6, 4, 4, 2).rect(WOOD[2], 6, 4, 2, 1).rect(WOOD[1], 7, 2, 2, 2).rect(WOOD[2], 7, 2, 1, 1);
  // metro da sarta al collo e spilli
  p.line('#d0983f', [[6, 6], [6, 13]]).line('#d0983f', [[10, 6], [11, 10]]).dot('#4a3a68', 6, 9).dot('#4a3a68', 6, 12).dot('#c8402f', 9, 9).dot('#c8402f', 4, 10);
  p.rect('#4a3a68', 5, 14, 6, 1).rect('#76629e', 5, 14, 3, 1);
  return p.outline();
};

const spinningWheel = (): Pix => {
  const p = new Pix(18, 24);
  p.line(DARK[1], [[5, 18], [3, 22]], 2).line(DARK[0], [[13, 18], [15, 22]], 2).line(DARK[1], [[6, 14], [6, 18]], 2);
  p.poly(WOOD[1], [[2, 18], [16, 17], [16, 20], [2, 21]]).line(WOOD[2], [[2, 18], [15, 17]]).line(WOOD[0], [[2, 20], [15, 19]]);
  // fuso e conocchia di lana
  p.rect(WOOD[1], 14, 7, 2, 11).rect(WOOD[2], 14, 7, 1, 10).ball(LINEN, 14, 5, 2.6, 3.4).rect('#b04450', 13, 7, 3, 1).rect(IRON[2], 13, 12, 3, 2);
  p.outline();
  // La ruota va dopo il contorno: tra i raggi deve vedersi il pavimento.
  const ring = (c: (a: number) => string, rx: number, ry: number) => { for (let i = 0; i < 120; i += 1) { const a = (i / 120) * Math.PI * 2; p.dot(c(a), 7 + Math.cos(a) * rx, 9 + Math.sin(a) * ry); } };
  for (let i = 0; i < 6; i += 1) { const a = (i / 6) * Math.PI * 2 + 0.3; p.line(WOOD[2], [[7, 9], [7 + Math.cos(a) * 5, 9 + Math.sin(a) * 6]]); }
  ring(() => INK, 6.6, 8); ring((a) => (Math.sin(a) + Math.cos(a) < -0.3 ? '#c49670' : WOOD[2]), 5.6, 7); ring((a) => (Math.sin(a) + Math.cos(a) < 0.3 ? WOOD[1] : WOOD[0]), 4.7, 6); ring(() => INK, 3.9, 5.2);
  p.rect(IRON[2], 6, 8, 3, 3).rect(IRON[0], 7, 9, 2, 2);
  p.line('#f1e8d6', [[7, 2], [13, 7]]).line('#f1e8d6', [[9, 15], [13, 12]]);
  return p;
};

/** Cilindro di pietra visto un po' dall'alto. */
const drum = (p: Pix, cx: number, top: number, rx: number, ry: number, h: number): Pix => {
  p.ellipse(STONE[0], cx, top + h, rx, ry).rect(STONE[1], cx - rx, top, rx * 2 + 1, h).rect(STONE[0], cx + rx * 0.4, top, rx * 0.6 + 1, h).rect(STONE[2], cx - rx, top, 1, h);
  return p.ellipse(STONE[2], cx, top, rx, ry).ellipse(STONE[1], cx + 1, top + 0.5, rx - 1.5, ry - 0.8);
};
const millstone = (): Pix => {
  const p = new Pix(32, 28);
  drum(p, 15.5, 17, 14, 5, 5);
  for (const x of [6, 13, 21]) p.rect(STONE[0], x, 21, 1, 5);
  p.ellipse(VOID, 15.5, 16, 11.5, 4);
  drum(p, 15.5, 11, 10, 4, 5);
  for (let i = 0; i < 6; i += 1) { const a = (i / 6) * Math.PI * 2 + 0.4; p.line(STONE[0], [[15.5, 11], [15.5 + Math.cos(a) * 8, 11 + Math.sin(a) * 3]]); }
  p.ellipse(VOID, 15.5, 11, 2.6, 1.4);
  // albero e stanga
  p.rect(WOOD[1], 14, 1, 3, 10).rect(WOOD[2], 14, 1, 1, 10).rect(WOOD[0], 16, 1, 1, 10).rect(IRON[1], 14, 4, 3, 2).line(WOOD[1], [[17, 3], [29, 7]], 2).line(WOOD[2], [[17, 2], [28, 6]]);
  // farina caduta
  p.ellipse(LINEN[1], 5, 25, 4.4, 1.8).ellipse(LINEN[2], 4.5, 24.4, 2.6, 1).rect(LINEN[1], 10, 20, 3, 1).dot(LINEN[2], 24, 19);
  return p.outline();
};

const sarcophagus = (): Pix => {
  const p = new Pix(32, 26);
  p.rect(STONE[1], 3, 12, 26, 10).rect(STONE[2], 3, 12, 1, 10).rect(STONE[0], 25, 12, 4, 10);
  for (const x of [6, 13, 20]) p.rect(STONE[0], x, 15, 5, 5).rect(STONE[1], x + 1, 16, 4, 4).rect(STONE[2], x, 20, 5, 1).rect(STONE[2], x + 2, 16, 1, 3).rect(STONE[2], x + 1, 17, 3, 1);
  p.rect(STONE[1], 1, 21, 30, 4).rect(STONE[2], 1, 21, 30, 1).rect(STONE[0], 1, 23, 30, 2);
  // coperchio sporgente con la figura distesa
  p.rect(STONE[2], 1, 4, 30, 6).rect('#b4aec4', 2, 4, 28, 1).rect(STONE[1], 1, 10, 30, 2).rect(STONE[0], 1, 12, 30, 1);
  p.ball(['#77708c', '#b4aec4', '#e6e0ee'], 7, 6, 3, 3.2).poly('#b4aec4', [[10, 4], [19, 3], [26, 5], [27, 8], [19, 9], [10, 9]]).line('#e6e0ee', [[11, 4], [19, 3], [25, 5]]).line('#77708c', [[11, 9], [19, 9], [27, 8]]);
  p.rect('#77708c', 13, 5, 3, 3).rect('#e6e0ee', 13, 5, 2, 2).line('#77708c', [[18, 6], [26, 6]]).rect('#b4aec4', 26, 3, 2, 3).dot('#77708c', 6, 6).dot('#77708c', 8, 6);
  p.line(STONE[0], [[24, 13], [23, 16], [25, 19]]).rect('#35553f', 2, 22, 5, 2).rect('#4d7a48', 2, 21, 3, 2).rect('#4d7a48', 27, 10, 3, 2).rect('#6f9a4c', 28, 10, 1, 1);
  return p.outline();
};

const candle = (f: number): Pix => {
  const p = new Pix(14, 28);
  p.line(IRON[1], [[6, 23], [3, 26]], 2).line(IRON[0], [[7, 23], [10, 26]], 2).rect(IRON[1], 6, 12, 2, 14).rect(IRON[2], 6, 12, 1, 13).rect(IRON[2], 5, 18, 4, 2);
  p.line(IRON[1], [[2, 11], [3, 14], [6, 15], [10, 14], [11, 11]]).rect(IRON[2], 1, 11, 4, 1).rect(IRON[2], 9, 11, 4, 1).rect(IRON[2], 5, 11, 4, 1);
  for (const [x, top, s] of [[2, 8, f], [6, 6, 1 - f], [10, 9, f]] as const) {
    p.rect('#f1e8d6', x, top, 2, 11 - top).rect('#c4b498', x + 1, top + 1, 1, 10 - top);
    p.rect('#f2a541', x, top - 3 + s, 2, 3 - s).dot('#f2a541', x + (s ? 1 : 0), top - 4 + s).dot('#fbe9a0', x + s, top - 1);
  }
  p.dot('#f1e8d6', 3, 10);
  return p.outline();
};

const mirror = (): Pix => {
  const p = new Pix(16, 28);
  p.line(WOOD[1], [[4, 22], [3, 26]], 2).line(WOOD[0], [[12, 22], [13, 26]], 2).rect(WOOD[1], 3, 22, 10, 2).rect(WOOD[2], 3, 22, 10, 1);
  p.rect(WOOD[1], 1, 10, 2, 14).rect(WOOD[0], 13, 10, 2, 14).rect(WOOD[2], 1, 10, 1, 13);
  p.ellipse(GOLD[0], 7.5, 11.5, 6, 10.5).ellipse(GOLD[1], 7.2, 11.2, 5.6, 10).ellipse(GOLD[0], 7.5, 11.5, 4.4, 8.6).ellipse(STEEL[1], 7.5, 11.5, 3.8, 8);
  p.poly(STEEL[0], [[11, 9], [11, 16], [8, 19], [5, 18]]).line(STEEL[2], [[5, 10], [9, 5]]).line(STEEL[2], [[5, 13], [7, 11]]).dot(GOLD[2], 4, 5).dot(GOLD[2], 3, 9).rect(GOLD[2], 7, 1, 2, 1).rect(GOLD[1], 1, 11, 2, 2).rect(GOLD[1], 13, 11, 2, 2);
  return p.outline();
};

/** Una lettera appoggiata ai libri del ripiano in alto. */
const shelvedLetter = (kind: number): Pix => {
  const p = bookcase(kind);
  p.rect('#33242e', 4, 2, 9, 9).rect(PAPER[1], 5, 2, 7, 8).rect(PAPER[2], 5, 2, 7, 1).rect(PAPER[0], 11, 3, 1, 7);
  for (const [y, w] of [[4, 5], [6, 4], [8, 3]] as const) p.rect(PAPER[3], 6, y, w, 1);
  return p;
};

export function drawInteriorProps(): Record<string, Pix[]> {
  return {
    table: joined(22, table), counter: joined(24, counter), 'table-papers': joined(22, papers),
    chair: [chair()],
    hearth: [hearth(0), hearth(1)], 'cold-hearth': [hearth(undefined)],
    barrel: [barrel()],
    bookcase: [bookcase(0), bookcase(1), bookcase(2)], 'bookcase-papers': [shelvedLetter(0), shelvedLetter(1), shelvedLetter(2)],
    'double-bed': [doubleBed()],
    mannequin: [mannequin()],
    'spinning-wheel': [spinningWheel()],
    millstone: [millstone()],
    sarcophagus: [sarcophagus()],
    candle: [candle(0), candle(1)],
    mirror: [mirror()],
  };
}
