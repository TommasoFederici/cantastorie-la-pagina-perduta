import type { TileKind } from '../../engine/grid';
import { noise } from '../pixels';
import { blotch, stones, type ShadeSpot, type Spot } from '../terrain';

// Il fango del mulino, fuori e dentro. `world.ts` chiama nell'ordine: `paintMud`, poi le sponde di pietra (le stesse di canale e acqua), poi le ombre, poi `shadeMud`.

/** Il fondo secco e crepato del canale. Coordinate nella mappa intera. Lo usa il canale: cambiarlo cambia tutto il villaggio. */
export function canalBed(px: number, py: number): string {
  const s = stones(px, py * 1.35, 9, 51);
  const damp = blotch(px, py, 26, 13);
  if (damp > 0.72) return damp > 0.79 ? (py % 4 === 1 && noise(px >> 2, py, 3) > 0.62 ? '#8fb848' : '#4d6a38') : '#3a4a38'; // pozze di linfa
  if (s.edge < 1.1) return '#2b2238';
  return s.dy < -2 ? '#6a5868' : s.id > 0.5 ? '#574860' : '#4d4057';
}

/** Una casella che poggia sul fango: il fango stesso, o la ruota che ne ha accanto. */
export const isMuddy = (kind: TileKind, at: Spot['at']): boolean => kind === 'mud'
  || (kind === 'wheel' && ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).some(([dx, dy]) => at(dx, dy) === 'mud'));

/** Riempie la casella, ruota compresa (`spot.kind`). `spot.look.ground` c'è solo negli interni. Provvisorio: è il fondo del canale. */
export function paintMud({ each }: Spot): void { each(canalBed); }

/** Secondo giro, a sponde e ombre finite: qui può andare il segno dell'acqua, anche sulle caselle vicine. Coordinate nella mappa intera: la casella comincia in `x * 16, y * 16`. */
export function shadeMud(_spot: ShadeSpot): void { /* Provvisorio: niente. */ }
