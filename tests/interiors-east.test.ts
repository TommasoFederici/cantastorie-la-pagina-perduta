import { describe, expect, it } from 'vitest';
import { BOSS_IDS, BOSSES } from '../src/data/bosses';
import { EAST } from '../src/data/interiors/east';
import { LOOT, RELIC_SPOTS, SHELVES } from '../src/data/village';
import { POSTS, WORLD_MAP } from '../src/data/world';
import { DELTA, Grid, neighbour, type Cell, type Direction, type TileKind } from '../src/engine/grid';
import { checkMaps } from '../src/engine/maps';

const DIRS = Object.keys(DELTA) as Direction[];
const key = ({ x, y }: Cell) => `${x},${y}`;
const cellOf = (k: string): Cell => { const [x, y] = k.split(',').map(Number); return { x: x!, y: y! }; };
const world = new Grid(WORLD_MAP);
const SIZES: Record<string, readonly [number, number]> = { tintoria: [13, 10], sartoria: [14, 11], 'casa-filatori': [10, 8], mulino: [15, 11], caserma: [13, 10], cripta: [13, 12] };
const BARE: ReadonlySet<TileKind> = new Set(['wall', 'floor', 'mat', 'rug']);

/** Le caselle dentro l'edificio sulla mappa esterna: dalla porta in su, fino ai muri. */
function footprint(door: Cell): Set<string> {
  const seen = new Set([key(neighbour(door, 'up'))]);
  for (const k of seen) for (const d of DIRS) {
    const next = neighbour(cellOf(k), d);
    if (world.at(next) !== 'wall' && key(next) !== key(door)) seen.add(key(next));
    expect(seen.size).toBeLessThan(80);
  }
  return seen;
}
/** Chi e cosa oggi sta sulla mappa esterna, per id. */
const today: readonly (readonly [string, Cell])[] = [
  ...BOSS_IDS.map((id) => [id, BOSSES[id].cell] as const),
  ...POSTS.map(({ id, cell }) => [id, cell] as const),
  ...Object.entries(RELIC_SPOTS).map(([id, { cell }]) => [id, cell] as const),
];
const tiles = (grid: Grid): (readonly [Cell, TileKind])[] => Array.from({ length: grid.width * grid.height }, (_, i) => {
  const cell = { x: i % grid.width, y: Math.floor(i / grid.width) };
  return [cell, grid.at(cell)!] as const;
});

describe('interni di Filanda, Mulino e Cimitero', () => {
  it('ci sono tutti, con le misure della tabella', () => {
    expect(EAST.map(({ map }) => map.id)).toEqual(Object.keys(SIZES));
    for (const { map } of EAST) {
      const grid = new Grid(map.rows);
      expect([grid.width, grid.height], map.id).toEqual(SIZES[map.id]);
      for (const [{ x, y }, kind] of tiles(grid)) if (x === 0 || y === 0 || x === grid.width - 1 || y === grid.height - 1) expect(['wall', 'mat'], `${map.id} ${x},${y}`).toContain(kind);
    }
  });
  it('porte, entrate e uscite combaciano', () => {
    for (const { map, door, entry, exit } of EAST) {
      const grid = new Grid(map.rows);
      const opening = world.at(door) === 'floor' && world.at(neighbour(door, 'left')) === 'wall' && world.at(neighbour(door, 'right')) === 'wall';
      expect(world.at(door) === 'lockedDoor' || opening, map.id).toBe(true);
      expect(world.isWalkable(neighbour(door, 'down')), map.id).toBe(true);
      expect(grid.at(exit)).toBe('mat');
      expect(entry).toEqual(neighbour(exit, 'up'));
      expect(map.warps).toEqual([{ at: exit, to: { map: 'mondo', cell: neighbour(door, 'down'), facing: 'down' } }]);
    }
    expect(checkMaps([{ id: 'mondo', name: 'Rovoscuro', rows: WORLD_MAP, warps: [] }, ...EAST.map(({ map }) => map)])).toEqual([]);
  });
  it('casse e scaffali sono quelli di oggi, tutti, più la tutina', () => {
    for (const { map, door, spots } of EAST) {
      const grid = new Grid(map.rows);
      const inside = footprint(door);
      const old = [...Object.keys(LOOT), ...Object.keys(SHELVES)].filter((k) => inside.has(k));
      expect(Object.values(spots).sort(), map.id).toEqual([...old, ...(map.id === 'tintoria' ? ['tutina'] : [])].sort());
      for (const [at, name] of Object.entries(spots)) expect(grid.at(cellOf(at)), `${map.id} ${name}`).toBe(name === 'tutina' ? 'crates' : world.at(cellOf(name)));
      // Ogni cassa o scaffale che si vede si può anche frugare.
      const shown = tiles(grid).filter(([, kind]) => kind === 'crates' || kind === 'shelf').map(([cell]) => key(cell));
      expect(shown.sort(), map.id).toEqual(Object.keys(spots).sort());
    }
  });
  it('persone e oggetti sono quelli di oggi', () => {
    for (const { map, door, people } of EAST) {
      const inside = footprint(door);
      expect(Object.keys(people).sort(), map.id).toEqual(today.filter(([, cell]) => inside.has(key(cell))).map(([id]) => id).sort());
      const grid = new Grid(map.rows);
      for (const [id, { cell }] of Object.entries(people)) expect(grid.isWalkable(cell), id).toBe(true);
    }
  });
  it('tutto si raggiunge dall\'entrata, anche con le persone in mezzo', () => {
    for (const { map, entry, spots, people } of EAST) {
      const grid = new Grid(map.rows);
      const taken = new Set(Object.values(people).map(({ cell }) => key(cell)));
      const seen = new Set([key(entry)]);
      for (const k of seen) for (const d of DIRS) {
        const next = neighbour(cellOf(k), d);
        if (grid.isWalkable(next) && !taken.has(key(next))) seen.add(key(next));
      }
      for (const [cell] of tiles(grid)) if (grid.isWalkable(cell) && !taken.has(key(cell))) expect(seen.has(key(cell)), `${map.id} ${key(cell)}`).toBe(true);
      for (const at of [...Object.keys(spots), ...taken]) expect(DIRS.some((d) => seen.has(key(neighbour(cellOf(at), d)))), `${map.id} ${at}`).toBe(true);
    }
  });
  it('davanti ai capi ci sono tre caselle libere', () => {
    for (const { map, people } of EAST) for (const id of BOSS_IDS) {
      const boss = people[id];
      if (!boss) continue;
      const grid = new Grid(map.rows);
      for (const step of [1, 2, 3]) {
        const cell = { x: boss.cell.x, y: boss.cell.y + step };
        expect(grid.isWalkable(cell), `${id} ${key(cell)}`).toBe(true);
        expect(Object.values(people).some((p) => key(p.cell) === key(cell))).toBe(false);
      }
    }
  });
  it('ogni stanza ha almeno 5 arredi diversi e una pianta sua', () => {
    for (const { map } of EAST) expect(new Set(tiles(new Grid(map.rows)).map(([, kind]) => kind).filter((kind) => !BARE.has(kind))).size, map.id).toBeGreaterThanOrEqual(5);
    expect(new Set(EAST.map(({ map }) => map.rows.join('\n'))).size).toBe(EAST.length);
  });
  it('gli arredi larghi stanno a coppie', () => {
    for (const { map } of EAST) for (const row of map.rows) for (const run of row.match(/E+|q+|S+/g) ?? []) expect(run.length % 2, `${map.id} ${row}`).toBe(0);
  });
});
