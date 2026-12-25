import { neighbour, type Cell, type Direction } from './grid';

export const SIGHT_RANGE = 4;

/** Caselle libere tra chi guarda e il bersaglio, oppure undefined se non lo vede. */
export function lineOfSight(from: Cell, facing: Direction, target: Cell, isFree: (cell: Cell) => boolean): Cell[] | undefined {
  const between: Cell[] = [];
  let cell = from;
  for (let i = 0; i < SIGHT_RANGE; i += 1) {
    cell = neighbour(cell, facing);
    if (cell.x === target.x && cell.y === target.y) return between;
    if (!isFree(cell)) return undefined;
    between.push(cell);
  }
  return undefined;
}
