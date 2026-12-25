import type { TileKind } from '../../engine/grid';
import type { Roof, RoofStyle } from '../../engine/maps';
import { noise } from '../pixels';
import { mix, type ShadeSpot, type Spot } from '../terrain';

// Tetti e porte della mappa esterna. Il tetto copre tutto l'ingombro; la porta sta sul lato sud.

/** Ombra, base, luce, giunto. */
export const ROOFS: Record<RoofStyle, readonly [string, string, string, string]> = {
  straw: ['#7c6a48', '#b8a070', '#d8c494', '#4b3340'],
  tiles: ['#3d2b58', '#5e437c', '#8a65a4', '#231a38'],
  slate: ['#353b50', '#4a5268', '#5b6478', '#2a2438'],
};
const covered = (kind: TileKind | undefined): boolean => kind === 'roof' || kind === 'door';

/** L'edificio di questa casella: dai dati della mappa o, se mancano, contando le caselle vicine. */
export function roofOf({ x, y, look, at }: Pick<Spot, 'x' | 'y' | 'look' | 'at'>): Roof {
  const known = look.roofs?.find((roof) => x >= roof.x && y >= roof.y && x < roof.x + roof.w && y < roof.y + roof.h);
  if (known) return known;
  const run = (dx: number, dy: number) => { let n = 0; while (covered(at(dx * (n + 1), dy * (n + 1)))) n += 1; return n; };
  const [left, up] = [run(-1, 0), run(0, -1)];
  return { style: 'tiles', x: x - left, y: y - up, w: left + run(1, 0) + 1, h: up + run(0, 1) + 1 };
}

export function paintRoof(spot: Spot): boolean {
  const { kind, r, each } = spot;
  if (!covered(kind)) return false;
  const roof = roofOf(spot); const [dark, mid, light, gap] = ROOFS[roof.style];
  const bottom = (roof.y + roof.h) * 16;
  each((px, py) => {
    if (py >= bottom - 7) return py === bottom - 7 ? gap : noise(px >> 3, py >> 2, 6) > 0.5 ? '#625c73' : '#575168'; // facciata sotto la gronda
    const row = Math.floor((py - roof.y * 16) / 5); const v = (py - roof.y * 16) % 5; const u = (px + (row % 2) * 3) % 6;
    if (v === 4 || u === 5) return gap;
    const tone = noise(Math.floor((px + (row % 2) * 3) / 6), row, 7) > 0.6 ? dark : mid;
    return v === 0 ? light : tone;
  });
  if (kind === 'door') { r('#33242e', 2, 0, 12, 16); r('#80594a', 3, 1, 10, 15); r('#a87c5e', 3, 1, 10, 1); r('#4b3340', 8, 2, 1, 14); r('#e0ae48', 10, 9, 1, 2); }
  return true;
}
export function shadeRoof({ p, x, y, kind, at }: ShadeSpot): boolean {
  if (!covered(kind)) return false;
  if (!covered(at(0, 1))) for (let a = 0; a < 16; a += 1) for (let b = 0; b < 3; b += 1) { const c = p.get(x * 16 + a, y * 16 + 16 + b); if (c) p.dot(mix(c, '#171128', 0.4), x * 16 + a, y * 16 + 16 + b); }
  return true;
}
