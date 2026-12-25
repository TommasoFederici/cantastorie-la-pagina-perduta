import type { TileKind } from '../../engine/grid';
import type { Roof, RoofStyle } from '../../engine/maps';
import { noise, type Pix, type Ramp } from '../pixels';
import { blotch, mix, stones, type ShadeSpot, type Spot } from '../terrain';
import { towerRoof } from './tower';

// Tetti e porte della mappa esterna. Il tetto copre tutto l'ingombro; la porta sta sul lato sud.

/** Ombra, base, luce, giunto. */
/** I tetti a falde; quelli della torre stanno in `tower.ts`. */
type Pitched = Exclude<RoofStyle, 'glass' | 'keep' | 'spire'>;
export const ROOFS: Record<Pitched, readonly [string, string, string, string]> = {
  straw: ['#7c6a48', '#b8a070', '#d8c494', '#4b3340'],
  tiles: ['#3d2b58', '#5e437c', '#8a65a4', '#231a38'],
  slate: ['#353b50', '#4a5268', '#5b6478', '#2a2438'],
};
const isDoor = (kind: TileKind | undefined): boolean => kind === 'door' || kind === 'lockedDoor';
const covered = (kind: TileKind | undefined): boolean => kind === 'roof' || isDoor(kind);

/** L'edificio di questa casella: dai dati della mappa o, se mancano, contando le caselle vicine. */
export function roofOf({ x, y, look, at }: Pick<Spot, 'x' | 'y' | 'look' | 'at'>): Roof {
  const known = look.roofs?.find((roof) => x >= roof.x && y >= roof.y && x < roof.x + roof.w && y < roof.y + roof.h);
  if (known) return known;
  const run = (dx: number, dy: number) => { let n = 0; while (covered(at(dx * (n + 1), dy * (n + 1)))) n += 1; return n; };
  const [left, up] = [run(-1, 0), run(0, -1)];
  return { style: 'tiles', x: x - left, y: y - up, w: left + run(1, 0) + 1, h: up + run(0, 1) + 1 };
}

/** La torre sulla collina, con la porta cercata nell'ingombro. Può avere pixel vuoti. */
function hillTower({ x, y, at }: Pick<Spot, 'x' | 'y' | 'at'>, roof: Roof): Pix {
  for (let v = 0; v < roof.h; v += 1) for (let u = 0; u < roof.w; u += 1) if (isDoor(at(roof.x + u - x, roof.y + v - y))) return towerRoof(roof, { x: u, y: v });
  return towerRoof(roof);
}

const NIGHT = '#171128';
const HOLE = '#1b1430';
const WOOD: Ramp = ['#4b3340', '#80594a', '#a87c5e'];
const STONE: Ramp = ['#4f495f', '#7d778f', '#a8a2ba'];
const PLASTER: Ramp = ['#5c4048', '#8a6a5c', '#9c7a66'];
const MOSS: Ramp = ['#35553f', '#4d7a48', '#6f9a4c'];
/** Altezza della facciata sotto la gronda. */
const FRONT = 10;

/** Ciò che cambia da un edificio all'altro, sempre uguale per lo stesso ingombro. Misure dall'angolo del tetto. */
function plan(roof: Roof) {
  const roll = (salt: number) => noise(roof.x * 31 + roof.w, roof.y * 31 + roof.h, salt);
  const W = roof.w * 16; const eave = roof.h * 16 - FRONT; const ridge = Math.round(eave * (0.27 + roll(201) * 0.08));
  const twin = roof.w > 6 && roll(202) > 0.45; const west = roll(203) > 0.5;
  const chimneys = (twin ? [true, false] : [west]).map((left, i) => ({
    x: Math.round(W * ((left ? 0.2 : 0.66) + roll(204 + i) * 0.1)), y: Math.max(3, ridge - 9 - Math.floor(roll(206 + i) * 4)),
  }));
  // I buchi stanno sulla falda davanti, lontano dai lati; il secondo solo sui tetti grandi.
  const holes = [0, 1].filter((i) => roll(210 + i) > (i ? 0.6 : 0.4) && (!i || roof.w * roof.h >= 40)).map((i) => ({
    x: W * ((i ? (west ? 0.24 : 0.62) : west ? 0.62 : 0.24) + roll(212 + i) * 0.14), y: ridge + (eave - ridge) * (0.3 + roll(214 + i) * 0.34),
    rx: 6 + roll(216 + i) * 3, ry: 4 + roll(218 + i) * 2,
  }));
  return { W, eave, ridge, chimneys, holes, moss: roll(220) * 0.1, hip: roof.style !== 'tiles', inset: Math.min(Math.round(W * 0.22), Math.round(eave * 0.4)) };
}
type Plan = ReturnType<typeof plan>;

/** Il manto: a corre lungo la fila, b scende lungo la falda. */
function cover(style: Pitched, a: number, b: number): string {
  const [dark, mid, light, gap] = ROOFS[style];
  b += Math.round((blotch(a, b, 19, 231) - 0.5) * 2.6); // file un po' imbarcate
  if (style === 'straw') { // fasci: fili verticali e orlo sfrangiato
    const lower = b + Math.floor(noise(a >> 1, 0, 232) * 3) + (noise(a, 1, 233) > 0.6 ? 1 : 0);
    const row = Math.floor(lower / 9); const v = lower - row * 9;
    const x = a + Math.floor(noise(row, 0, 234) * 11) + ((b >> 2) % 2);
    const tie = (x + Math.floor(noise(x >> 3, row, 235) * 5)) % 9 === 0;
    if (v === 8) return noise(a, row, 236) > 0.35 ? gap : dark;
    if (v === 7) return tie ? gap : noise(x, row, 237) > 0.5 ? light : mid;
    if (v === 0 || (tie && v < 3)) return dark;
    const strand = noise(x, (b + (x % 3) * 2) >> 2, 238);
    return tie ? dark : strand > 0.74 ? light : strand < 0.2 ? dark : mid;
  }
  if (style === 'tiles') { // coppi: tondi, col fondo a mezzaluna
    const bent = b - ([0, 3].includes(((a + Math.floor(b / 6) * 3) % 7 + 7) % 7) ? 0 : 1);
    const row = Math.floor(bent / 6); const v = bent - row * 6; const x = a + row * 3 + (row >> 2); const u = ((x % 7) + 7) % 7;
    const fate = noise(Math.floor(x / 7), row, 239);
    const tone = fate > 0.86 ? mix(mid, light, 0.45) : fate < 0.16 ? dark : fate < 0.24 ? mix(mid, '#80594a', 0.45) : mid;
    if (v === 5 || u === 0) return gap;
    if (v === 4) return u < 3 ? tone : dark;
    if (u === 1 || (u === 2 && v < 2)) return mix(tone, light, 0.75);
    return u > 4 ? mix(tone, gap, 0.4) : tone;
  }
  // lastre: larghe e di misure diverse
  const row = Math.floor(b / 6); const x = a + Math.floor(noise(row, 1, 240) * 40);
  const cell = Math.floor(x / 9); const cut = Math.floor(noise(cell, row, 241) * 4); const u = x - cell * 9;
  const id = noise(cell * 2 + (u > cut ? 1 : 0), row, 242);
  const v = b - row * 6 - (id > 0.72 ? 1 : 0); // qualche lastra scivolata
  if (v >= 5 || u === cut) return gap;
  const tone = id > 0.8 ? light : id > 0.45 ? mid : id > 0.16 ? mix(mid, dark, 0.5) : mix(mid, '#4d7a48', 0.22);
  if (v === 4) return mix(tone, gap, 0.45);
  return v <= 0 || u === cut + 1 ? mix(tone, '#98a3b8', 0.28) : tone;
}

/** Un punto del tetto visto da sopra: falde, colmo, bordi, muschio. */
function slope(style: Pitched, house: Plan, u: number, v: number, px: number, py: number): string {
  const [dark, mid, light, gap] = ROOFS[style]; const { W, eave, ridge, hip, inset } = house;
  const back = v < ridge; const dither = (px + py) % 2 ? 0.04 : -0.04;
  // Sui tetti a padiglione le falde laterali sono due triangoli che finiscono sul colmo.
  const reach = hip ? inset * (back ? v / ridge : (eave - v) / (eave - ridge)) : 0;
  const side = u < reach ? -1 : W - 1 - u < reach ? 1 : 0;
  let c = side ? cover(style, py + (side > 0 ? 17 : 0), side < 0 ? px : -px) : cover(style, px, py);
  if (side < 0) c = mix(c, light, 0.24);
  else if (side > 0) c = mix(c, NIGHT, 0.34);
  else if (back) c = mix(c, light, 0.3);
  else {
    const low = (v - ridge) / (eave - ridge) + dither + (blotch(px, py, 13, 243) - 0.5) * 0.16;
    if (low > 0.74) c = mix(c, NIGHT, 0.2);
    else if (u + (blotch(px, py, 11, 244) - 0.5) * 18 < W * 0.3) c = mix(c, light, 0.14);
    else if (u + (blotch(px, py, 11, 244) - 0.5) * 18 > W * 0.72) c = mix(c, NIGHT, 0.14);
  }
  // chiazze sbiadite e macchie d'umido
  const stain = blotch(px, py, 21, 245) + dither;
  if (stain > 0.72) c = mix(c, dark, 0.28); else if (stain < 0.24) c = mix(c, light, 0.16);
  const down = back ? 0 : (v - ridge) / (eave - ridge);
  const growth = blotch(px, py, 9, 246) * 0.72 + blotch(px, py, 4, 247) * 0.28 + down * down * 0.24 + house.moss - 0.12;
  if (growth > 0.72 && noise(px, py, 248) > 0.2) c = growth > 0.8 ? (noise(px, py >> 1, 249) > 0.85 ? MOSS[2] : MOSS[1]) : MOSS[0];

  // costoloni tra le falde
  if (hip) {
    const edge = Math.min(Math.abs(u - reach), Math.abs(W - 1 - u - reach));
    if (edge < 1.3) return u < W / 2 ? light : mid;
    if (edge < 2.6) return gap;
  }
  // colmo: coppi o fasci a cavallo delle due falde
  const from = hip ? inset : 0;
  if (u >= from - 1 && u <= W - from) {
    const d = v - ridge; const k = ((px % 8) + 8) % 8;
    if (style === 'straw') {
      if (d >= -4 && d <= 3) return d === -4 ? light : d === 3 ? (k % 4 < 2 ? mid : gap) : (k === d + 4 || k === 4 - d) && d < 2 ? WOOD[0] : d < 0 ? light : mid;
      if (d === 4) return noise(px, 2, 250) > 0.5 ? gap : dark;
    } else {
      if (d >= -2 && d <= 1) return k === 0 ? gap : d === -2 || (d === -1 && k < 4) ? light : d === 1 ? dark : mid;
      if (d === 2 || d === -3) return gap;
    }
  }
  // bordo a nord
  if (v === 0) return gap;
  if (v === 1) return light;
  // bordi laterali: assi di legno sul tetto a due falde, orlo ispessito sugli altri
  const rim = Math.min(u, W - 1 - u); const left = u < W / 2;
  if (!hip && rim < 4) return rim === 0 ? gap : rim === 3 ? mix(c, NIGHT, left ? 0.45 : 0.2) : (v + (left ? 0 : 7)) % 19 === 0 ? WOOD[0] : left ? (rim === 1 ? WOOD[2] : WOOD[1]) : rim === 2 ? WOOD[1] : WOOD[0];
  if (hip && rim < 2) return rim === 0 ? gap : left ? light : dark;
  return c;
}

/** Il bordo basso del tetto, spesso, e l'ombra che getta sulla facciata. */
function eaveEdge(style: Pitched, d: number, px: number): string | undefined {
  const [dark, mid, light, gap] = ROOFS[style];
  if (style === 'straw') {
    const hang = Math.floor(noise(px, 3, 251) * 3) - 1; // fili che pendono
    if (d < -4 || d > hang) return undefined;
    if (d === -4) return light;
    return d === hang ? gap : noise(px, 4, 252) > 0.6 ? light : noise(px, 5, 253) > 0.4 ? mid : dark;
  }
  if (style === 'tiles') {
    const k = ((px % 6) + 6) % 6;
    if (d < -4 || d > 0) return undefined;
    if (d === -4) return gap;
    if (d === 0) return k === 2 || k === 3 ? gap : undefined;
    return k === 0 ? gap : d === -3 ? light : k === 2 && d === -1 ? HOLE : k > 3 ? dark : mid;
  }
  const k = (((px + 4) % 11) + 11) % 11;
  if (d < -3 || d > 0) return undefined;
  return d === -3 ? '#98a3b8' : d === 0 ? gap : k === 0 ? gap : d === -2 ? light : dark;
}

function chimney(house: Plan, u: number, v: number): string | undefined {
  for (const { x, y } of house.chimneys) {
    const a = u - x; const b = v - y;
    if (a >= 0 && a < 11 && b >= 0 && b < 4) { // cappello
      if (b === 1 && a > 1 && a < 9) return HOLE;
      if (b === 2 && a > 2 && a < 8) return HOLE;
      return a === 0 || b === 0 ? STONE[2] : a === 10 || b === 3 ? STONE[0] : STONE[1];
    }
    if (a >= 1 && a < 10 && b >= 4 && b < 15) {
      if (b === 4 || b === 14 || a === 9) return HOLE;
      const row = (b - 5) % 4;
      if (row === 3 || (a + (b > 8 && b < 13 ? 4 : 0)) % 7 === 4) return STONE[0];
      return a === 1 || (row === 0 && a < 6) ? STONE[2] : a > 6 ? STONE[0] : STONE[1];
    }
  }
  return undefined;
}
const shadowed = (house: Plan, u: number, v: number): boolean => house.chimneys.some(({ x, y }) => u - x >= 9 && u - x < 16 - Math.max(0, y + 11 - v) && v >= y + 7 && v < y + 18);

/** Uno squarcio con le travi sotto. */
function hole(style: Pitched, house: Plan, u: number, v: number, px: number, py: number): string | undefined {
  const [dark, , light, gap] = ROOFS[style];
  for (const spot of house.holes) {
    const d = Math.hypot((u - spot.x) / spot.rx, (v - spot.y) / spot.ry) + (blotch(px, py, 4, 254) - 0.5) * 0.9 + (noise(px >> 1, py >> 1, 255) - 0.5) * 0.25;
    if (d > 1.3) continue;
    if (d > 1.05) return v < spot.y ? gap : light; // bordo spezzato: ombra sopra, luce sotto
    if (d > 0.92) return v < spot.y ? dark : gap;
    const beam = (((py + (px >> 3)) % 6) + 6) % 6; const rafter = (((px - (py >> 2)) % 9) + 9) % 9;
    if (v - spot.y > -spot.ry * 0.45) { if (beam === 0) return WOOD[1]; if (beam === 1) return WOOD[0]; if (rafter === 0) return WOOD[0]; }
    return HOLE;
  }
  return undefined;
}

/** La striscia di muro sotto la gronda: b va da 0 (sotto il tetto) a FRONT - 1. */
function facade(roof: Roof, u: number, b: number, px: number, py: number): string {
  const W = roof.w * 16; const col = Math.floor(u / 16); const a = u % 16;
  const lit = noise(roof.x + col, roof.y + roof.h, 260) > 0.74;
  const edge = Math.min(u, W - 1 - u);
  if (roof.style === 'slate') {
    if (lit && a >= 5 && a <= 10 && b >= 2) {
      if (a === 5 || a === 10 || b === 2 || b === 9) return b === 9 ? STONE[2] : HOLE;
      return a === 8 ? HOLE : b < 5 ? '#c8402f' : b > 6 ? '#fbe9a0' : '#f2a541';
    }
    if (edge === 0) return HOLE;
    const s = stones(px, py * 1.5, 7, 261);
    let c = s.edge < 1.2 ? '#423c52' : s.dy < -1.5 ? '#89839c' : s.id > 0.5 ? '#6f6a80' : '#645e76';
    if (edge < 4) c = b % 4 === 3 ? '#423c52' : b % 4 === 0 ? STONE[2] : STONE[1]; // cantonali
    return b < 3 ? mix(c, NIGHT, 0.45) : b === 9 ? '#423c52' : u > W * 0.7 ? mix(c, NIGHT, 0.14) : c;
  }
  if (lit && a >= 4 && a <= 11 && b >= 2 && b <= 8) { // finestrella
    if (b === 8) return WOOD[2];
    if (a === 4 || a === 11 || b === 2) return WOOD[0];
    return a === 7 || b === 5 ? WOOD[1] : b > 5 ? '#f2a541' : '#fbe9a0';
  }
  let c = blotch(px, py, 7, 262) > 0.64 ? PLASTER[1] : PLASTER[2];
  if (noise(px, py, 263) > 0.93) c = PLASTER[1];
  if (edge === 0) return HOLE;
  // montanti alle estremità e ogni tanto in mezzo, con un puntone storto
  const post = edge < 4 || (a < 3 && noise(roof.x + col, roof.y, 264) > 0.3);
  const lean = noise(roof.x + col, roof.y, 265);
  const brace = !lit && lean > 0.5 && Math.abs(a - 3 - (lean > 0.75 ? b : 9 - b)) < 1.5;
  if (post) c = (edge < 4 ? edge === 1 : a === 0) ? WOOD[1] : WOOD[0];
  else if (brace || b === 3) c = WOOD[0]; // puntoni e trave alta
  if (b >= 8) c = b === 8 ? STONE[1] : (px + 3) % 7 === 0 ? HOLE : STONE[0]; // zoccolo di pietra
  return b < 3 ? mix(c, NIGHT, 0.45) : u > W * 0.7 ? mix(c, NIGHT, 0.14) : c;
}

/** La tettoia a capanna sopra la porta: comincia nella casella di sopra e interrompe la gronda. b = 0 è l'orlo della casella della porta. */
function porch({ r }: Spot, style: Pitched, top: number): void {
  const [dark, mid, light, gap] = ROOFS[style];
  const wall = style === 'slate' ? STONE : PLASTER;
  for (let i = 0; i < 8; i += 1) { // dal colmo in giù, una falda in luce e una in ombra
    const b = i - 6;
    for (const [a, lit] of [[7 - i, true], [8 + i, false]] as const) {
      const px = (color: string, y: number, h = 1) => { const from = Math.max(y, top); const to = Math.min(y + h, top + 16); if (to > from) r(color, a, from - top, 1, to - from); };
      px(gap, b - 1); px(lit ? light : mid, b, 2); px(lit ? mid : dark, b + 2, 2); px(gap, b + 4);
      if (i % 3 === 1) px(lit ? dark : gap, b + 1, 3); // file di copertura
      if (b + 5 < 4) { px(HOLE, b + 5); px(i === 0 ? WOOD[0] : wall[1], b + 6, 3 - b - 5); } // timpano
    }
  }
}

/** La porta, con stipiti chiari, architrave e soglia. */
function doorway(spot: Spot, style: Pitched): void {
  const { r } = spot;
  const frame: Ramp = style === 'slate' ? STONE : WOOD;
  r(HOLE, 1, 3, 14, 13);
  r(frame[2], 2, 3, 12, 2); r(frame[1], 2, 5, 2, 10); r(frame[2], 2, 5, 1, 10); r(frame[1], 12, 5, 2, 10); r(frame[0], 13, 5, 1, 10); // architrave e stipiti
  r(HOLE, 4, 5, 8, 10);
  r('#a87c5e', 4, 6, 8, 9); r('#c49670', 4, 6, 1, 9); // ante
  for (const a of [6, 9]) r('#80594a', a, 6, 1, 9);
  r('#80594a', 11, 6, 1, 9);
  r('#262331', 4, 7, 5, 1); r('#262331', 4, 12, 5, 1); // bandelle di ferro
  r('#e0ae48', 9, 9, 2, 2); r('#fbe9a0', 9, 9);
  r(STONE[2], 2, 15, 12, 1); // soglia
  porch(spot, style, 0);
}

export function paintRoof(spot: Spot): boolean {
  const { kind, x, y, each } = spot;
  if (!covered(kind)) return false;
  const roof = roofOf(spot); const style = roof.style;
  if (style === 'spire') return false; // prima il terreno, poi `shadeRoof` ci posa la torre
  const ox = x * 16 - roof.x * 16; const oy = y * 16 - roof.y * 16;
  if (style === 'glass' || style === 'keep') { // disegno intero, portone compreso
    const whole = towerRoof(roof);
    each((_px, _py, a, b) => whole.get(ox + a, oy + b)!);
    return true;
  }
  const house = plan(roof);
  each((px, py, a, b) => {
    const u = ox + a; const v = oy + b;
    const stack = chimney(house, u, v);
    if (stack) return stack;
    const edge = eaveEdge(style, v - house.eave, px);
    if (edge) return u === 0 || u === house.W - 1 ? HOLE : edge;
    if (v >= house.eave) return facade(roof, u, v - house.eave, px, py);
    const c = hole(style, house, u, v, px, py) ?? slope(style, house, u, v, px, py);
    return shadowed(house, u, v) ? mix(c, NIGHT, 0.4) : c;
  });
  if (isDoor(kind)) doorway(spot, style);
  else if (isDoor(spot.at(0, 1))) porch(spot, style, -16);
  return true;
}
/** Ombra a terra sotto la facciata e sul fianco a est; davanti alla porta, il gradino. */
export function shadeRoof(spot: ShadeSpot): boolean {
  const { p, x, y, kind, at } = spot;
  if (!covered(kind)) return false;
  const roof = roofOf(spot);
  const whole = roof.style === 'spire' ? hillTower(spot, roof) : undefined;
  /** Pixel della casella coperto dall'edificio: solo la torre sulla collina ha vuoti. */
  const stone = (a: number, b: number): string | undefined => whole?.get((x - roof.x) * 16 + a, (y - roof.y) * 16 + b);
  const solid = (a: number, b: number): boolean => !whole || !!stone(a, b);
  if (whole) for (let b = 0; b < 16; b += 1) for (let a = 0; a < 16; a += 1) { const c = stone(a, b); if (c) p.dot(c, x * 16 + a, y * 16 + b); }
  const shade = (px: number, py: number, t: number) => { const c = p.get(px, py); if (c) p.dot(mix(c, NIGHT, t), px, py); };
  const south = !covered(at(0, 1));
  if (south) for (let a = 0; a < 16; a += 1) if (solid(a, 15)) for (let b = 0; b < 3; b += 1) shade(x * 16 + a, y * 16 + 16 + b, b < 2 ? 0.45 : 0.25);
  if (!covered(at(1, 0))) for (let b = covered(at(0, -1)) ? 0 : 5; b < (south ? 19 : 16); b += 1) if (solid(15, Math.min(b, 15))) for (let a = 0; a < 3; a += 1) shade(x * 16 + 16 + a, y * 16 + b, a < 2 ? 0.4 : 0.22);
  if (isDoor(kind) && south && at(0, 1) !== undefined) {
    const top = y * 16 + 16; const left = x * 16;
    // In un portone doppio il gradino è uno solo.
    const from = left + (isDoor(at(-1, 0)) ? 0 : 2); const w = left + (isDoor(at(1, 0)) ? 16 : 14) - from;
    p.rect(STONE[2], from, top, w, 1); p.rect(STONE[1], from, top + 1, w, 1); p.rect(STONE[0], from, top + 2, w, 1);
  }
  return true;
}
