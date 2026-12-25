import type { TileKind } from '../../engine/grid';
import { type Pix } from '../pixels';
import { blotch, stones, type PropArt, type ShadeSpot, type Spot } from '../terrain';

// Terreno della caverna: roccia, terra, letto del fiume, diga, uscite.

const ROCK: ReadonlySet<TileKind> = new Set(['rock']);
const OWN: ReadonlySet<TileKind> = new Set(['rock', 'cave', 'riverbed', 'dam', 'sharpRock', 'exit']);

export const CAVE_PROPS: Partial<Record<TileKind, PropArt>> = {};
export function drawCaveProps(): Record<string, Pix[]> { return {}; }

/** Disegna le caselle di caverna, e tutte le altre se la mappa è una caverna. */
export function paintCave({ kind, look, at, r, each }: Spot): boolean {
  if (!OWN.has(kind) && look.ground !== 'cave') return false;
  if (kind === 'water') { each((px, py) => (blotch(px, py * 1.6, 22, 41) > 0.6 ? '#33584f' : blotch(px, py * 1.6, 22, 41) < 0.32 ? '#1d3440' : '#274648')); return true; }
  if (kind === 'rock') {
    each((px, py) => { const s = stones(px, py, 9, 201); return s.edge < 1.2 ? '#2a2438' : s.dy < -2 ? '#4a4458' : '#3a3448'; });
    if (at(0, 1) !== undefined && !ROCK.has(at(0, 1)!)) { r('#6f6a80', 0, 4, 16, 1); r('#171128', 0, 12, 16, 4); }
    return true;
  }
  if (kind === 'dam') {
    for (let row = 0; row < 4; row += 1) { r('#4b3340', 0, row * 4, 16, 4); r('#80594a', 0, row * 4, 16, 3); r('#a87c5e', 0, row * 4, 16, 1); }
    r('#b8a070', 7, 0, 2, 16);
    return true;
  }
  const bed = kind === 'riverbed';
  each((px, py) => {
    const s = stones(px, py * 1.35, bed ? 9 : 11, bed ? 51 : 211);
    if (bed) return s.edge < 1.1 ? '#2b2238' : s.dy < -2 ? '#6a5868' : '#574860';
    const patch = blotch(px, py, 24, 7);
    return s.id > 0.85 && s.edge > 3 ? '#7a6a69' : patch > 0.64 ? '#695a60' : patch < 0.34 ? '#4d434e' : '#5e5058';
  });
  if (kind === 'sharpRock') for (const [a, h] of [[2, 8], [6, 12], [11, 9]] as const) { r('#4f495f', a, 15 - h, 4, h); r('#7d778f', a, 15 - h, 3, h); r('#a8a2ba', a, 15 - h, 1, h); r('#e2e8f2', a, 15 - h); }
  if (kind === 'exit') for (let b = 0; b < 16; b += 1) for (let a = b % 2; a < 16; a += 2) r('#8a7fa8', a, b);
  return true;
}
/** Il fuoco resta a `world.ts`: qui solo ciò che è proprio della caverna. */
export function shadeCave({ kind, look }: ShadeSpot): boolean { return OWN.has(kind) || (look.ground === 'cave' && kind !== 'fire' && kind !== 'crates'); }
