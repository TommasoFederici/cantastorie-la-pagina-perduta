import { describe, expect, it } from 'vitest';
import { TOWER } from '../src/data/interiors/tower';
import { DRAGON, DRAGON_MAP } from '../src/data/village';
import { zoneAt } from '../src/data/zones';
import { Grid, type Cell, type TileKind } from '../src/engine/grid';

const { map, entry, exit, spots } = TOWER[0]!;
const grid = new Grid(map.rows);
const cells: Cell[] = map.rows.flatMap((row, y) => [...row].map((_, x) => ({ x, y })));
const of = (kind: TileKind) => cells.filter((cell) => grid.at(cell) === kind);

describe('interno della torre', () => {
  it('36 x 16, chiuso tutto attorno, con la stuoia in basso al centro', () => {
    expect([map.id, grid.width, grid.height]).toEqual(['torre', 36, 16]);
    for (const cell of cells) if (cell.x === 0 || cell.y === 0 || cell.x === grid.width - 1 || cell.y === grid.height - 1) expect(['keep', 'mat']).toContain(grid.at(cell));
    expect(grid.at(exit)).toBe('mat');
    expect([entry, exit.y]).toEqual([{ x: exit.x, y: exit.y - 1 }, grid.height - 1]);
    expect(Math.abs(exit.x - (grid.width - 1) / 2)).toBeLessThan(1);
  });
  it('le casse sono le due di oggi, una per ala', () => {
    expect(Object.values(spots).sort()).toEqual(['34,2', '61,2']);
    expect(of('crates').map(({ x, y }) => `${x},${y}`)).toEqual(Object.keys(spots));
  });
  it('Bandecus è un blocco 4 per 2 con tre file libere davanti', () => {
    expect(DRAGON_MAP).toBe(map.id);
    expect(of('dragon')).toEqual([DRAGON.y - 1, DRAGON.y].flatMap((y) => [0, 1, 2, 3].map((side) => ({ x: DRAGON.x + side, y }))));
    for (let step = 1; step <= 3; step += 1) for (let side = 0; side < 4; side += 1) expect(grid.isWalkable({ x: DRAGON.x + side, y: DRAGON.y + step })).toBe(true);
  });
  it('nessuna strettoia: ogni casella libera sta in un quadrato 2 per 2 libero, stuoia a parte', () => {
    const free = (x: number, y: number) => grid.isWalkable({ x, y });
    for (const { x, y } of cells) {
      if (!free(x, y) || grid.at({ x, y }) === 'mat') continue;
      expect([-1, 1].some((dx) => [-1, 1].some((dy) => free(x + dx, y) && free(x, y + dy) && free(x + dx, y + dy))), `${x},${y}`).toBe(true);
    }
  });
  it('c\'è erba alta nelle due ali, con gli incontri di livello 10-12', () => {
    expect(of('tallGrass').some(({ x }) => x < 11)).toBe(true);
    expect(of('tallGrass').some(({ x }) => x > 24)).toBe(true);
    for (const cell of of('tallGrass')) expect(zoneAt(cell, map.id)).toMatchObject({ id: 'torre', levels: [10, 12], encounters: { arbusti: 50, nonMorti: 40, ragni: 10 } });
  });
});
