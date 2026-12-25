import type { Grid, TileKind } from '../../engine/grid';
import { noise, type Pix, type Ramp } from '../pixels';
import { blotch, mix, stones, TILE, type ShadeSpot, type Spot } from '../terrain';

// La collina della torre: scarpate `R`, e i colori del terreno aperto quando la mappa ha `look.hill`.

/** Misure della mappa in pixel: servono a sapere quanto si è saliti. `shape` c'è solo con `look.hill`. */
export interface MapSize { w: number; h: number; shape?: HillShape }
/** Colori del terreno aperto. Le rampe vanno da scuro a chiaro. */
export interface OpenTones {
  soil: Ramp;
  /** Ciuffi, e la loro ombra. */
  tuft: string; tuftShade: string;
  /** Orlo del sentiero, terra battuta e ciottoli. */
  pathEdge: string; path: Ramp; pebble: Ramp;
  /** Fondo dell'erba alta. */
  grass: Ramp;
}
/** I colori di tutte le altre mappe: non cambiarli. */
export const MEADOW: OpenTones = {
  soil: ['#273a3c', '#304a44', '#3b5a4a'], tuft: '#4d7050', tuftShade: '#223336',
  pathEdge: '#4d434e', path: ['#695a60', '#7a6a69', '#8a7872'], pebble: ['#5e5058', '#8d8088', '#a89a9c'],
  grass: ['#23443a', '#2c5540', '#3a6a3e'],
};

const NIGHT = '#171128';
const MIASMA = '#7fb03a';

/** Scalini di colore dal villaggio (0) alla cima. */
const STEPS = 7;
const levels = <T>(make: (t: number) => T): T[] => Array.from({ length: STEPS }, (_, i) => make(i / (STEPS - 1)));
/** Due rampe fuse: in basso `low`, in cima `top`. */
const climb = (low: Ramp, top: Ramp, t: number): Ramp => [mix(low[0], top[0], t), mix(low[1], top[1], t), mix(low[2], top[2], t)];

const OPEN: OpenTones[] = levels((t) => (t === 0 ? MEADOW : {
  soil: climb(MEADOW.soil, ['#2b2142', '#3a2d55', '#4a3a68'], t),
  grass: climb(MEADOW.grass, ['#2b2142', '#3d2b58', '#55407a'], t),
  tuft: mix(MEADOW.tuft, '#76629e', t), tuftShade: mix(MEADOW.tuftShade, '#231a38', t),
  // La strada cambia poco: deve staccare dal terreno fino in cima.
  pathEdge: mix(MEADOW.pathEdge, '#4a3a5e', t),
  path: climb(MEADOW.path, ['#6e5c74', '#7f6c84', '#8f7c92'], t),
  pebble: climb(MEADOW.pebble, ['#5e5070', '#928aa8', '#aca4be'], t),
}));
/** Gli stessi, visti attraverso il miasma. */
const HAZY: OpenTones[] = OPEN.map((o) => {
  const veil = (c: string, k = 0.19) => mix(c, MIASMA, k);
  const ramp = ([a, b, c]: Ramp, k?: number): Ramp => [veil(a, k), veil(b, k), veil(c, k)];
  return { soil: ramp(o.soil), grass: ramp(o.grass), tuft: veil(o.tuft), tuftShade: veil(o.tuftShade), pathEdge: veil(o.pathEdge, 0.1), path: ramp(o.path, 0.07), pebble: ramp(o.pebble, 0.07) };
});

/** Pareti della scarpata: stessi scalini del terreno. */
const WALL = levels((t) => ({
  /** Ciglio erboso: ombra, base, filo di luce. */
  lip: climb(['#4d7a48', '#6f9a4c', '#a8c070'], ['#5e437c', '#8a65a4', '#c0b0d8'], t),
  rock: climb(['#2c2a3a', '#4a4452', '#655c66'], ['#271f3c', '#423660', '#5c4e7c'], t),
  earth: climb(['#3a2a36', '#5c4448', '#7a5a50'], ['#33223f', '#513a5e', '#6c507a'], t),
}));

/** Quanto si è saliti, a scalini: il passaggio da uno all'altro è a retino, con il confine mosso. */
function step(px: number, py: number, h: number): number {
  const v = (1 - py / h) * (STEPS - 1) + (blotch(px, py, 24, 501) - 0.5) * 0.9;
  const base = Math.floor(v);
  return Math.max(0, Math.min(STEPS - 1, base + (v - base > ((px + py) % 2 ? 0.65 : 0.35) ? 1 : 0)));
}
/** Banchi di miasma a retino: assenti in basso, sempre più larghi e fitti salendo. */
function hazy(px: number, py: number, h: number): boolean {
  const high = 1 - py / h;
  if (high < 0.2) return false;
  const m = blotch(px + py * 0.3, py * 2.4, 34, 503) * 0.75 + blotch(px, py * 2, 13, 504) * 0.25 + (high - 0.55) * 0.42;
  return m > 0.66 ? (px + py) % 2 === 0 : m > 0.57 && px % 2 === 0 && py % 2 === 0;
}

/**
 * Colori del pixel (px, py) della mappa, solo con `look.hill`. Vale per terra, sentiero, erba alta, e sotto gli arredi e la torre.
 * Si chiama per ogni pixel: restituisce oggetti già pronti. Verde del villaggio in basso, viola in cima.
 */
export function hillTones(px: number, py: number, { h }: Pick<MapSize, 'h'>): OpenTones {
  return (hazy(px, py, h) ? HAZY : OPEN)[step(px, py, h)]!;
}

// --- La forma ---

/** I contorni di scarpate e strada, pixel per pixel: le caselle danno la traccia, qui i gradini diventano curve. */
export interface HillShape {
  /** Oltre 0.5 è pendio, sotto ci si cammina. */
  slope: Float32Array;
  /** Oltre 0.5 è strada battuta. */
  road: Float32Array;
  /** Oltre 0.5 è bosco: il pendio non mostra roccia. */
  wood: Float32Array;
  /** Pixel dalla parte alta della torre: lì accanto il pendio sfuma nel prato, senza ciglio né roccia. */
  tower: Float32Array;
  /** Pixel dal bordo del pendio, da dentro e da fuori: vale zero dall'altra parte. */
  inside: Float32Array; outside: Float32Array;
}

/** Le caselle sfumate l'una nell'altra: a metà tra due valori diversi passa una curva, senza spigoli. */
function soften(grid: Grid, value: (kind: TileKind) => number): Float32Array {
  const { width, height } = grid; const w = width * TILE; const h = height * TILE;
  const cells = Array.from({ length: width * height }, (_, i) => value(grid.at({ x: i % width, y: Math.floor(i / width) })!));
  const out = new Float32Array(w * h);
  const weigh = (p: number): readonly [number, readonly [number, number, number]] => {
    const u = (p + 0.5) / TILE - 0.5; const i = Math.round(u); const f = u - i;
    return [i, [0.5 * (0.5 - f) ** 2, 0.75 - f * f, 0.5 * (0.5 + f) ** 2]];
  };
  const inX = Array.from({ length: w }, (_, px) => weigh(px)); const clamp = (v: number, max: number) => Math.max(0, Math.min(max, v));
  for (let py = 0; py < h; py += 1) {
    const [j, down] = weigh(py);
    for (let px = 0; px < w; px += 1) {
      const [i, across] = inX[px]!;
      let sum = 0;
      for (let b = 0; b < 3; b += 1) for (let a = 0; a < 3; a += 1) sum += down[b]! * across[a]! * cells[clamp(j + b - 1, height - 1) * width + clamp(i + a - 1, width - 1)]!;
      out[py * w + px] = sum;
    }
  }
  return out;
}
/** Distanza di ogni pixel dal più vicino in cui `far` è falso. */
function distances(w: number, h: number, far: (i: number) => boolean): Float32Array {
  const d = Float32Array.from({ length: w * h }, (_, i) => (far(i) ? 999 : 0));
  const pass = (py: number, px: number, way: number) => {
    const i = py * w + px;
    if (!d[i]) return;
    const row = py + way >= 0 && py + way < h ? i + way * w : -1; const left = px > 0; const right = px < w - 1;
    if (way < 0 ? left : right) d[i] = Math.min(d[i]!, d[i + way]! + 1);
    if (row >= 0) d[i] = Math.min(d[i]!, d[row]! + 1, left ? d[row - 1]! + 1.4 : 999, right ? d[row + 1]! + 1.4 : 999);
  };
  for (let py = 0; py < h; py += 1) for (let px = 0; px < w; px += 1) pass(py, px, -1);
  for (let py = h - 1; py >= 0; py -= 1) for (let px = w - 1; px >= 0; px -= 1) pass(py, px, 1);
  return d;
}

const SLOPING: ReadonlySet<TileKind> = new Set(['cliff', 'tree']);
/** Si calcola una volta per mappa. */
export function hillShape(grid: Grid): HillShape {
  const w = grid.width * TILE; const h = grid.height * TILE;
  const slope = soften(grid, (kind) => (SLOPING.has(kind) ? 1 : 0));
  // Senza le tre file in basso: lì il pendio arriva alla base, o sembrerebbe di poterci girare attorno.
  const tower = distances(w, h, (i) => { const x = Math.floor((i % w) / TILE); const y = Math.floor(i / w / TILE); return grid.at({ x, y }) !== 'roof' || grid.at({ x, y: y + 3 }) !== 'roof'; });
  for (let i = 0; i < slope.length; i += 1) {
    const px = i % w; const py = Math.floor(i / w);
    slope[i]! += (blotch(px, py, 11, 530) - 0.5) * 0.24 + (blotch(px, py, 4, 531) - 0.5) * 0.1;
    // Attorno alla torre resta un po' di prato, più o meno largo: il pendio non segue il profilo squadrato dell'area.
    slope[i] = Math.min(slope[i]!, 0.5 + (tower[i]! - 1 - blotch(px, py, 21, 529) * 26) * 0.04);
  }
  return {
    slope, tower, wood: soften(grid, (kind) => (kind === 'tree' ? 1 : 0)),
    road: soften(grid, (kind) => (kind === 'path' || kind === 'door' ? 1 : SLOPING.has(kind) ? 0.5 : 0)),
    inside: distances(w, h, (i) => slope[i]! > 0.5), outside: distances(w, h, (i) => slope[i]! <= 0.5),
  };
}

// --- Il terreno ---

/** Caselle che qui si disegnano per intero, prima degli arredi in piedi. */
const TERRAIN: ReadonlySet<TileKind> = new Set(['cliff', 'tree', 'ground', 'path', 'sign', 'fire']);

/** Primo giro. Vero se la casella è finita: `world.ts` non ci disegna altro. Senza `look.hill` non fa niente. */
export function paintHill({ kind, x, y, each, r }: Spot, size: MapSize): boolean {
  const { shape } = size;
  if (!shape || !TERRAIN.has(kind)) return false;
  const { slope, road, wood, tower, inside, outside } = shape; const { w, h } = size;
  const at = (px: number, py: number) => slope[Math.max(0, Math.min(h - 1, py)) * w + Math.max(0, Math.min(w - 1, px))]!;
  each((px, py) => {
    const i = py * w + px; const level = step(px, py, h); const tones = hillTones(px, py, size);
    // Da che parte sale il pendio: `up` positivo se è a sud, cioè se qui si guarda giù dal ciglio.
    const gx = at(px + 3, py) - at(px - 3, py); const gy = at(px, py + 3) - at(px, py - 3); const steep = Math.hypot(gx, gy) || 1;
    const across = gx / steep; const up = gy / steep;
    const [dark, mid, light] = tones.soil;

    if (slope[i]! <= 0.5) { // dove si cammina: prato e strada
      const d = outside[i]!;
      const patch = blotch(px, py, 24, 7) + ((px + py) % 2 ? 0.035 : -0.035);
      let c = patch > 0.64 ? light : patch < 0.34 ? dark : mid;
      const verge = d - 1 - blotch(px, py, 13, 532) * 5; const worn = (road[i]! - 0.5) * 21 + (blotch(px, py, 5, 3) - 0.5) * 5;
      const edge = Math.min(verge, worn);
      if (edge > 1.4) {
        const s = stones(px, py * 1.2, 8, 61); const wear = blotch(px, py, 13, 17);
        c = s.id > 0.84 && s.edge > 2.4 ? (s.dy < -1 ? tones.pebble[2] : tones.pebble[1]) : s.id > 0.84 && s.edge > 1 ? tones.pebble[0]
          : wear > 0.62 ? tones.path[2] : wear < 0.3 ? tones.path[0] : tones.path[1];
      } else if (edge > 0) c = tones.pathEdge;
      // Ai piedi della parete cade l'ombra, più larga dove la parete sta a nord.
      const cast = up < -0.3 ? 6 : across < -0.5 ? 3.5 : 1.6;
      if (wood[i]! < 0.4 && d < cast && (d < cast - 2 || (px + py) % 2)) c = mix(c, NIGHT, d < cast - 3.5 ? 0.45 : 0.28);
      return c;
    }

    const d = inside[i]!; const { lip, rock, earth } = WALL[level]!; const woody = Math.max(wood[i]!, Math.min(1, (46 - tower[i]!) / 16));
    // Il ciglio: folto dove si guarda in giù, un filo sui fianchi, niente ai piedi.
    const fringe = up > -0.1 ? 1 + 3.2 * Math.max(0, up) + blotch(px, py >> 2, 5, 505) * 1.8 * Math.max(0.3, up) + (up > 0.4 && noise(px, py >> 3, 506) > 0.84 ? 2 : 0) : 0;
    // Dove è consumato l'erba si dirada e il filo di luce si spegne.
    const worn = blotch(px, py, 17, 539) + (noise(px >> 1, py >> 1, 528) - 0.5) * 0.25;
    if (worn > 0.3 && d <= fringe * Math.min(1.25, 0.4 + worn) && woody < 0.45) return up > 0.2 && d <= 1.5 && worn > 0.42 ? lip[2] : d >= fringe - 1.2 || noise(px, py, 508) > 0.86 ? lip[0] : lip[1];

    // Il pendio: cespugli bassi ed erba scura, roccia nuda vicino ai bordi.
    const bare = (6 + blotch(px, py, 27, 533) * 26 + (up < -0.3 ? 6 : 0) + (blotch(px, py, 6, 534) - 0.5) * 9) * (1 - Math.min(1, woody * 1.7));
    let c: string;
    if (d < bare) {
      const warp = (blotch(px, py, 11, 509) - 0.5) * 5; const s = stones(px + warp, py * 0.75, 8, 502);
      const soft = blotch(px, py * 2.6 + warp * 3, 21, 510);
      if (soft > 0.62) c = noise(px >> 2, py, 511) > 0.8 ? earth[0] : earth[1];
      else c = s.edge < 1 ? rock[0] : s.dy < -1.6 ? rock[2] : s.id > 0.72 ? mix(rock[1], rock[0], 0.5) : rock[1];
      if (d > bare - 3) c = mix(c, tones.grass[0], 0.6);
      if (up < -0.35) c = mix(c, NIGHT, d < 3 ? 0.6 : d < 5 ? 0.38 : d < 8 && (px + py) % 2 ? 0.3 : 0);
      else if (across > 0.5 && d < 4) c = d < 1.5 ? mix(rock[0], NIGHT, 0.35) : mix(rock[2], '#a8a2ba', 0.12);
      else if (across < -0.5 && d < 5) c = mix(c, NIGHT, d < 1.5 ? 0.6 : 0.35);
    } else {
      const leaf = blotch(px, py * 1.5, 6, 535) * 0.6 + blotch(px, py, 19, 536) * 0.4 + (noise(px >> 1, py, 537) - 0.5) * 0.24;
      c = leaf > 0.66 ? tones.grass[2] : leaf > 0.53 ? tones.grass[1] : leaf > 0.38 ? tones.grass[0] : tones.tuftShade;
      c = mix(c, NIGHT, 0.18);
    }
    if (fringe && d <= fringe + 3) c = mix(c, NIGHT, d <= fringe + 1.5 ? 0.5 : 0.22);
    return c;
  });
  if (kind !== 'ground' && kind !== 'tree') return true;
  for (let i = 0; i < 3; i += 1) { // ciuffi
    if (noise(x, y, i + 70) < 0.5) continue;
    const a = 1 + Math.floor(noise(x, y, i + 80) * 12); const b = 2 + Math.floor(noise(x, y, i + 90) * 12);
    const { tuft, tuftShade } = hillTones(x * TILE + a, y * TILE + b, size);
    r(tuft, a, b - 1); r(tuft, a + 2, b - 2, 1, 2); r(tuftShade, a, b, 3); r(tuft, a + 1, b);
  }
  return true;
}

// --- Ciò che ci cresce sopra ---

/** Secondo giro, a terreno finito: arbusti, rovi e massi sul pendio, ghiaia, erba e radici lungo la strada. Vero se non serve l'ombra di sempre. */
export function shadeHill({ p, x, y, kind }: ShadeSpot, size: MapSize): boolean {
  const { shape } = size;
  if (!shape || (kind !== 'cliff' && kind !== 'path' && kind !== 'ground')) return false;
  const { w, h } = size; const luck = (salt: number) => noise(x, y, salt);
  const cx = x * TILE + 2 + Math.floor(luck(540) * 12); const cy = y * TILE + 3 + Math.floor(luck(541) * 12); const i = cy * w + cx;
  const tones = hillTones(cx, cy, size); const { lip, rock } = WALL[step(cx, cy, h)]!;
  if (kind === 'cliff') {
    const room = shape.inside[i]!; const kindOf = luck(542);
    if (room < 5) return true;
    const big = room > 9;
    if (kindOf < 0.3) shrub(p, cx, cy, big ? 5 + luck(543) * 3 : 4, [tones.tuftShade, tones.grass[1], lip[0], lip[1]], x + y * 40);
    else if (kindOf < 0.46) boulder(p, cx, cy, big ? 4 + luck(543) * 3 : 3, rock, lip[0], x + y * 40);
    else if (kindOf < 0.62 && big) brier(p, cx, cy, luck(543) > 0.5 ? 1 : -1, tones.tuftShade, lip[0], luck(544) > 0.5 ? '#8e2c4c' : lip[1]);
    else if (kindOf < 0.8) tussock(p, cx, cy, tones.tuftShade, lip[0], lip[1]);
    return true;
  }
  // Dove si cammina solo cose basse, senza contorno né ombra: non devono sembrare ostacoli.
  const edge = shape.outside[i]!; const find = luck(545);
  if (edge < 2) return false;
  if (kind === 'path') {
    if (find > 0.72) for (let n = 0; n < 5; n += 1) { // ghiaia
      const a = cx + Math.floor((noise(x, y, 550 + n) - 0.5) * 11); const b = cy + Math.floor((noise(x, y, 560 + n) - 0.5) * 7);
      if (shape.outside[b * w + a]! > 3) p.dot(tones.pebble[n % 3 ? 1 : 2], a, b).dot(tones.pebble[0], a, b + 1);
    } else if (find < 0.2 && edge < 9) for (let n = 0; n < 3; n += 1) p.dot(tones.tuft, cx + n * 2 - 2, cy - (n % 2)).dot(tones.tuftShade, cx + n * 2 - 2, cy + 1); // erba che invade
    else if (find < 0.34 && edge < 7) { // una radice che affiora dalla scarpata
      const way = luck(551) > 0.5 ? 1 : -1; const { earth } = WALL[step(cx, cy, h)]!;
      for (let n = 0; n < 9; n += 1) {
        const a = cx + way * (n - 4); const b = cy + Math.round(Math.sin(n * 0.8 + luck(552) * 6) * 1.2);
        if (shape.outside[b * w + a]! > 1) p.dot(earth[n < 6 ? 1 : 0], a, b).dot(tones.path[0], a, b + 1);
      }
    }
    return false;
  }
  if (find > 0.93) p.rect('#d8b4e4', cx - 1, cy, 3, 1).rect('#d8b4e4', cx, cy - 1, 1, 3).dot('#f2d9a0', cx, cy).dot(tones.tuftShade, cx, cy + 2);
  else if (find > 0.6) tussock(p, cx, cy, tones.tuftShade, tones.tuft, tones.grass[2]);
  return false;
}

/** Un arbusto a ciuffi, più chiaro in alto a sinistra, con la sua ombra. */
function shrub(p: Pix, cx: number, cy: number, radius: number, [shade, dark, mid, lit]: readonly [string, string, string, string], salt: number): void {
  for (let a = Math.floor(-radius); a <= radius + 1; a += 1) dim(p, cx + a, cy + Math.round(radius * 0.7), 0.4);
  for (let b = Math.floor(-radius); b <= radius; b += 1) for (let a = Math.floor(-radius * 1.3); a <= radius * 1.3; a += 1) {
    const leaf = noise((cx + a) >> 1, cy + b, salt); const e = (a / (radius * 1.25)) ** 2 + (b / (radius * 0.85)) ** 2 + (leaf - 0.5) * 0.4;
    if (e > 1) continue;
    const light = -a / radius * 0.4 - b / radius * 0.65 + (leaf - 0.5) * 0.9;
    p.dot(e > 0.8 && light < 0.3 ? shade : light > 0.55 ? lit : light > 0.05 ? mid : dark, cx + a, cy + b);
  }
}
/** Un masso che affiora, con un po' di muschio. */
function boulder(p: Pix, cx: number, cy: number, radius: number, rock: Ramp, moss: string, salt: number): void {
  for (let a = Math.floor(-radius - 1); a <= radius + 2; a += 1) for (let b = 0; b < 2; b += 1) dim(p, cx + a, cy + Math.round(radius * 0.7) + b, 0.45);
  for (let b = Math.floor(-radius); b <= radius; b += 1) for (let a = Math.floor(-radius * 1.3); a <= radius * 1.3; a += 1) {
    const e = Math.abs(a / (radius * 1.25)) ** 2.4 + Math.abs(b / (radius * 0.8)) ** 2.4 + (noise(Math.round(Math.atan2(b, a) * 1.6), salt, 546) - 0.5) * 0.45;
    if (e > 1) continue;
    const light = -a * 0.45 - b;
    p.dot(e > 0.78 && light < 1 ? mix(rock[0], NIGHT, 0.3) : light > radius * 0.45 ? mix(rock[2], '#a8a2ba', 0.3) : light > -radius * 0.25 ? rock[2] : rock[1], cx + a, cy + b);
  }
  if (salt % 3) p.rect(moss, cx - 2, cy - Math.floor(radius * 0.7), 3, 1).dot(moss, cx - 3, cy - Math.floor(radius * 0.7) + 1);
}
/** Un rovo: due archi con le foglie. */
function brier(p: Pix, cx: number, cy: number, way: number, shade: string, stem: string, leaf: string): void {
  for (const [span, high] of [[8, 6], [5, 4]] as const) for (let t = 0; t <= span; t += 1) {
    const a = cx + way * (t - 4); const b = cy + 3 - Math.round(Math.sin((t / span) * 2.6) * high);
    p.dot(shade, a, b + 1).dot(stem, a, b);
    if (t % 3 === 1) p.dot(leaf, a, b - 1);
  }
}
/** Un ciuffo d'erba lunga. */
function tussock(p: Pix, cx: number, cy: number, shade: string, mid: string, lit: string): void {
  p.rect(shade, cx - 2, cy + 1, 5, 1);
  for (const [a, high] of [[-2, 2], [-1, 4], [0, 3], [1, 5], [2, 2]] as const) p.rect(mid, cx + a, cy + 1 - high, 1, high).dot(lit, cx + a + (a > 0 ? 1 : a < 0 ? -1 : 0), cy + 1 - high);
}
function dim(p: Pix, px: number, py: number, t: number): void { const c = p.get(px, py); if (c) p.dot(mix(c, NIGHT, t), px, py); }
