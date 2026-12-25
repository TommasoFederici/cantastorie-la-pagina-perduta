import { Grid, neighbour, type Cell, type Direction, type TileKind } from '../src/engine/grid';
import { warpAt, type MapDef } from '../src/engine/maps';
import { WORLD } from '../src/core/save';
import { MAPS } from '../src/data/maps';

export const DIRS: readonly Direction[] = ['up', 'down', 'left', 'right'];
export interface Place { map?: string; cell: Cell }
/** Nome di una casella su una mappa qualsiasi. */
export const placeKey = ({ map = WORLD, cell }: Place): string => `${map}:${cell.x},${cell.y}`;
export const cellKey = ({ x, y }: Cell): string => `${x},${y}`;
export const cellOf = (key: string): Cell => { const [x, y] = key.split(':').pop()!.split(',').map(Number); return { x: x!, y: y! }; };
export const mapOf = (key: string): string => key.split(':')[0]!;

export type Grids = Map<string, Grid>;
export const gridsOf = (maps: readonly MapDef[] = MAPS): Grids => new Map(maps.map(({ id, rows }) => [id, new Grid(rows)]));

/** Tutte le caselle che si calpestano partendo da `from`, passaggi compresi. `opened`: voci che servono ai passaggi condizionati. */
export function walk(grids: Grids, from: Place, blocked: ReadonlySet<string> = new Set(), opened: ReadonlySet<string> = new Set(), maps: readonly MapDef[] = MAPS): Set<string> {
  const seen = new Set<string>();
  const queue: { map: string; cell: Cell }[] = [];
  const visit = (map: string, cell: Cell) => {
    const key = placeKey({ map, cell });
    if (seen.has(key) || blocked.has(key) || !grids.get(map)!.isWalkable(cell)) return;
    const def = maps.find(({ id }) => id === map)!;
    const warp = warpAt(def, cell);
    if (warp?.needs && !opened.has(warp.needs)) return;
    seen.add(key);
    if (warp) visit(warp.to.map, warp.to.cell); else queue.push({ map, cell });
  };
  visit(from.map ?? WORLD, from.cell);
  for (let place = queue.pop(); place; place = queue.pop()) for (const d of DIRS) visit(place.map, neighbour(place.cell, d));
  return seen;
}
/** Da una casella accanto ci si può parlare o frugare. I passaggi non contano: appena ci si sale si è altrove. */
export function near(seen: ReadonlySet<string>, { map = WORLD, cell }: Place, maps: readonly MapDef[] = MAPS): boolean {
  const def = maps.find(({ id }) => id === map)!;
  return DIRS.some((d) => { const next = neighbour(cell, d); return !warpAt(def, next) && seen.has(placeKey({ map, cell: next })); });
}
/** Le caselle di un tipo, su tutte le mappe o su una sola. */
export function placesOf(kind: TileKind, only?: string): { map: string; cell: Cell }[] {
  return MAPS.filter(({ id }) => !only || id === only).flatMap(({ id, rows }) => {
    const grid = new Grid(rows);
    return rows.flatMap((row, y) => [...row].flatMap((_, x) => (grid.at({ x, y }) === kind ? [{ map: id, cell: { x, y } }] : [])));
  });
}
