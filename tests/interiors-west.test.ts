import { describe, expect, it } from 'vitest';
import { WEST } from '../src/data/interiors/west';
import { MAPS } from '../src/data/maps';
import { WORLD_MAP } from '../src/data/world';
import { DELTA, Grid, neighbour, type Cell, type Direction, type TileKind } from '../src/engine/grid';
import { checkMaps } from '../src/engine/maps';

const DIRS = Object.keys(DELTA) as Direction[];
const key = ({ x, y }: Cell) => `${x},${y}`;
const cellOf = (k: string): Cell => { const [x, y] = k.split(',').map(Number); return { x: x!, y: y! }; };
const world = new Grid(WORLD_MAP);

/** Misure da docs/archivio/ultima-pagina/ROADMAP.md, 4.C e muri dell'edificio sulla mappa esterna: x0, y0, x1, y1. */
/** Casse e scaffali che stavano in ogni edificio quando la mappa era una sola: i nomi con cui si salvano non cambiano. */
const NAMES: Record<string, { crates: string[]; shelf: string[] }> = {
  'casa-mercante': { crates: ['35,16', '39,19'], shelf: ['36,16', '39,16'] },
  'casa-libri': { crates: ['62,16', '57,20', '62,20'], shelf: ['61,16'] },
  'casa-segreti': { crates: ['35,34'], shelf: ['37,34'] },
  'casa-cuscini': { crates: ['63,33'], shelf: ['58,33'] },
  'casa-frutteto': { crates: ['4,25', '8,27'], shelf: [] },
  magazzino: { crates: ['24,39', '18,42'], shelf: ['18,39', '19,39'] },
  ortica: { crates: ['40,56'], shelf: ['35,55', '39,55', '40,55'] },
  cantina: { crates: [], shelf: [] },
};
const PLAN: Record<string, { size: [number, number]; walls: [number, number, number, number] }> = {
  'casa-mercante': { size: [11, 9], walls: [34, 15, 40, 20] },
  'casa-libri': { size: [12, 10], walls: [56, 15, 63, 21] },
  'casa-segreti': { size: [10, 8], walls: [34, 33, 40, 37] },
  'casa-cuscini': { size: [11, 9], walls: [57, 32, 64, 37] },
  'casa-frutteto': { size: [10, 8], walls: [3, 24, 9, 28] },
  magazzino: { size: [14, 10], walls: [17, 38, 25, 43] },
  ortica: { size: [12, 10], walls: [34, 54, 41, 60] },
  cantina: { size: [9, 8], walls: [33, 81, 39, 86] },
};

function cells(grid: Grid): Cell[] {
  return Array.from({ length: grid.height }, (_, y) => Array.from({ length: grid.width }, (_, x) => ({ x, y }))).flat();
}

describe('interni ovest', () => {
  it('sono le otto mappe, con passaggi validi verso il mondo', () => {
    expect(WEST.map(({ map }) => map.id)).toEqual(Object.keys(PLAN));
    expect(checkMaps(MAPS)).toEqual([]);
  });
  it('hanno piante diverse tra loro', () => {
    expect(new Set(WEST.map(({ map }) => map.rows.join('\n').replace(/[^#_U+]/g, 'o'))).size).toBe(WEST.length);
  });

  describe.each(WEST.map((interior) => [interior.map.id, interior] as const))('%s', (id, { map, door, entry, exit, spots, people }) => {
    const grid = new Grid(map.rows);
    const [x0, y0, x1, y1] = PLAN[id]!.walls;

    it('ha le misure della tabella, i muri attorno e la stuoia in basso', () => {
      expect([grid.width, grid.height]).toEqual(PLAN[id]!.size);
      for (const cell of cells(grid)) {
        const border = cell.x === 0 || cell.y === 0 || cell.x === grid.width - 1 || cell.y === grid.height - 1;
        if (border) expect(grid.at(cell), key(cell)).toBe(key(cell) === key(exit) ? 'mat' : 'wall');
      }
      expect(exit.y).toBe(grid.height - 1);
      expect(entry).toEqual({ x: exit.x, y: exit.y - 1 });
      expect(grid.isWalkable(entry)).toBe(true);
    });
    it('esce sotto la porta di quell\'edificio', () => {
      expect([door.y, door.x > x0 && door.x < x1]).toEqual([y1, true]);
      expect(['door', 'lockedDoor']).toContain(world.at(door));
      for (const dx of [-1, 1]) expect(world.at({ x: door.x + dx, y: door.y })).toBe('roof');
      expect(world.isWalkable(neighbour(door, 'down'))).toBe(true);
      expect(map.warps).toEqual([{ at: exit, to: { map: 'mondo', cell: neighbour(door, 'down'), facing: 'down' } }]);
    });
    it('conserva tutte le casse e gli scaffali di oggi, e nessun altro', () => {
      const { crates, shelf } = NAMES[id]!;
      expect(Object.values(spots).sort()).toEqual([...crates, ...shelf].sort());
      for (const name of Object.values(spots)) { const c = cellOf(name); expect(c.x > x0 && c.x < x1 && c.y > y0 && c.y < y1, name).toBe(true); }
      for (const [inside, name] of Object.entries(spots)) expect(grid.at(cellOf(inside)), name).toBe(crates.includes(name) ? 'crates' : 'shelf');
      const here = cells(grid).filter((c) => ['crates', 'shelf'].includes(grid.at(c)!));
      expect(here.map(key).sort()).toEqual(Object.keys(spots).sort());
    });
    it('si raggiunge tutto dall\'ingresso', () => {
      const taken = new Set(Object.values(people).map(({ cell }) => key(cell)));
      for (const { cell } of Object.values(people)) expect(grid.isWalkable(cell)).toBe(true);
      const seen = new Set([key(entry)]);
      const queue = [entry];
      for (let cell = queue.pop(); cell; cell = queue.pop()) for (const d of DIRS) {
        const next = neighbour(cell, d);
        if (!grid.isWalkable(next) || seen.has(key(next)) || taken.has(key(next))) continue;
        seen.add(key(next));
        queue.push(next);
      }
      expect(taken.has(key(entry))).toBe(false);
      for (const cell of cells(grid)) if (grid.isWalkable(cell) && !taken.has(key(cell))) expect(seen.has(key(cell)), key(cell)).toBe(true);
      for (const cell of [...Object.keys(spots).map(cellOf), ...Object.values(people).map((p) => p.cell)])
        expect(DIRS.some((d) => seen.has(key(neighbour(cell, d)))), key(cell)).toBe(true);
    });
    it('ha almeno cinque arredi diversi, e quelli larghi a coppie', () => {
      const plain: (TileKind | undefined)[] = ['wall', 'floor', 'mat', 'rug'];
      expect(new Set(cells(grid).map((c) => grid.at(c)).filter((kind) => !plain.includes(kind))).size).toBeGreaterThanOrEqual(5);
      for (const row of map.rows) for (const run of row.match(/E+|q+|S+/g) ?? []) expect(run.length % 2, row).toBe(0);
      expect(cells(grid).filter((c) => grid.at(c) === 'candle').length).toBeLessThanOrEqual(2);
    });
  });

  it('tiene dentro chi oggi sta in quegli edifici, e l\'arco di Ludo', () => {
    expect(WEST.flatMap(({ people }) => Object.keys(people))).toEqual(['ludo', 'ortica', 'balestriere']);
  });
});
