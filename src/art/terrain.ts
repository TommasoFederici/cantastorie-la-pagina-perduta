import type { TileKind } from '../engine/grid';
import type { MapLook } from '../engine/maps';
import { noise, type Pix } from './pixels';

// Strumenti comuni a chi disegna il terreno: `world.ts` e i file in `tiles/`.
export const TILE = 16;

/** Una casella da disegnare. Le coordinate a, b sono dentro la casella, px e py nella mappa intera. */
export interface Spot {
  p: Pix; x: number; y: number; kind: TileKind; look: MapLook;
  at(dx: number, dy: number): TileKind | undefined;
  r(color: string, a: number, b: number, w?: number, h?: number): void;
  each(visit: (px: number, py: number, a: number, b: number) => string): void;
  /** Distanza dal bordo della zona, con angoli tondi. */
  inset(zone: ReadonlySet<TileKind>, a: number, b: number): number;
}
/** Secondo giro, a terreno finito: ombre e luci che cadono sulle caselle vicine. */
export type ShadeSpot = Pick<Spot, 'p' | 'x' | 'y' | 'kind' | 'look' | 'at'>;

/** Un arredo in piedi. */
export interface PropArt {
  key: string;
  dx?: number;
  /** Quante varianti ci sono, scelte in base alla casella; con `animate` si alternano nel tempo. */
  frames?: number;
  /** Millisecondi per fotogramma. */
  animate?: number;
  /** Largo due caselle: un disegno solo, dalla casella di sinistra. */
  wide?: boolean;
  /** In fila diventa un pezzo solo: fotogrammi solo, sinistra, mezzo, destra. */
  joined?: boolean;
}
/** Fotogramma di un arredo in una casella; undefined se lo disegna già la vicina di sinistra. */
export function propFrame(prop: PropArt, kind: TileKind, x: number, y: number, at: (x: number, y: number) => TileKind | undefined): number | undefined {
  if (prop.wide) { let left = 0; while (at(x - left - 1, y) === kind) left += 1; if (left % 2) return undefined; }
  if (prop.joined) { const west = at(x - 1, y) === kind; const east = at(x + 1, y) === kind; return west ? (east ? 2 : 3) : east ? 1 : 0; }
  return prop.frames ? (x * 7 + y * 13) % prop.frames : 0;
}

/** I valori di una casella di rumore. I pixel vicini cadono quasi sempre nella stessa: per ogni `salt` si tiene l'ultima. */
interface Patch { gx: number; gy: number; values: number[] }
function patches(make: (gx: number, gy: number, salt: number) => number[]): (gx: number, gy: number, salt: number) => number[] {
  const last = new Map<number, Patch>();
  return (gx, gy, salt) => {
    const hit = last.get(salt);
    if (hit && hit.gx === gx && hit.gy === gy) return hit.values;
    const values = make(gx, gy, salt);
    if (hit) { hit.gx = gx; hit.gy = gy; hit.values = values; } else last.set(salt, { gx, gy, values });
    return values;
  };
}
const corners = patches((gx, gy, salt) => [noise(gx, gy, salt), noise(gx + 1, gy, salt), noise(gx, gy + 1, salt), noise(gx + 1, gy + 1, salt)]);
/** Nove caselle, tre valori l'una: x, y e identità della pietra. */
const sites = patches((gx, gy, salt) => [-1, 0, 1].flatMap((j) => [-1, 0, 1].flatMap((i) => [0, 1, 2].map((n) => noise(gx + i, gy + j, salt + n)))));

/** Rumore morbido: macchie larghe circa `size` pixel. */
export function blotch(x: number, y: number, size: number, salt: number): number {
  const gx = Math.floor(x / size); const gy = Math.floor(y / size);
  const fx = x / size - gx; const fy = y / size - gy;
  const u = fx * fx * (3 - 2 * fx); const v = fy * fy * (3 - 2 * fy);
  const near = corners(gx, gy, salt);
  const top = near[0]! * (1 - u) + near[1]! * u;
  const low = near[2]! * (1 - u) + near[3]! * u;
  return top * (1 - v) + low * v;
}
const mixes = new Map<string, Map<string, Map<number, string>>>();
/** Porta un colore verso un altro: serve per ombre e aloni piatti. */
export function mix(from: string, to: string, t: number): string {
  let targets = mixes.get(from);
  if (!targets) mixes.set(from, targets = new Map());
  let steps = targets.get(to);
  if (!steps) targets.set(to, steps = new Map());
  let out = steps.get(t);
  if (!out) {
    const channel = (c: string, i: number) => parseInt(c.slice(i, i + 2), 16);
    out = `#${[1, 3, 5].map((i) => Math.round(channel(from, i) * (1 - t) + channel(to, i) * t).toString(16).padStart(2, '0')).join('')}`;
    steps.set(t, out);
  }
  return out;
}
export function tint(p: Pix, to: string, t: number, cx: number, cy: number, rx: number, ry: number, inside: (x: number, y: number) => boolean = () => true): void {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y += 1) for (let x = Math.floor(cx - rx); x <= cx + rx; x += 1) {
    const c = p.get(x, y);
    if (c && ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 && inside(x, y)) p.dot(mix(c, to, t), x, y);
  }
}
/** Pietre irregolari: distanza dal bordo tra due pietre e identità della più vicina. */
export function stones(x: number, y: number, size: number, salt: number): { edge: number; id: number; dy: number } {
  const gx = Math.floor(x / size); const gy = Math.floor(y / size);
  let first = 99; let second = 99; let id = 0; let dy = 0; let n = 0;
  const near = sites(gx, gy, salt);
  for (let j = -1; j <= 1; j += 1) for (let i = -1; i <= 1; i += 1, n += 3) {
    const sx = (gx + i + 0.15 + near[n]! * 0.7) * size; const sy = (gy + j + 0.15 + near[n + 1]! * 0.7) * size;
    const d = Math.hypot(x - sx, y - sy);
    if (d < first) { second = first; first = d; id = near[n + 2]!; dy = y - sy; } else if (d < second) second = d;
  }
  return { edge: second - first, id, dy };
}
