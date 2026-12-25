import { describe, expect, it } from 'vitest';
import { Grid } from '../src/core/grid';
import { CAVE } from '../src/data/cave';
import { MAPS } from '../src/data/maps';
import { LOOK } from '../src/scenes/map/writings';
import type { MapContext } from '../src/scenes/map/context';

const cellsOf = (rows: readonly string[], kind: string) => {
  const grid = new Grid(rows);
  return rows.flatMap((row, y) => [...row].map((_, x) => ({ x, y }))).filter((cell) => grid.at(cell) === kind);
};

describe('mulino asciutto', () => {
  it('l\'acqua è rimasta solo nella caverna', () => {
    for (const map of MAPS) if (map.id !== CAVE.id) expect(cellsOf(map.rows, 'water'), map.id).toEqual([]);
    expect(cellsOf(CAVE.rows, 'water').length).toBeGreaterThan(0);
  });
  it('vasca e pozze sono fango, e guardandolo si legge il segno dell\'acqua', () => {
    for (const id of ['mondo', 'mulino']) {
      const map = MAPS.find((other) => other.id === id)!;
      const [cell] = cellsOf(map.rows, 'mud');
      const context = { map, grid: new Grid(map.rows), session: { party: [] } } as unknown as MapContext;
      expect(cell, id).toBeDefined();
      expect(LOOK.matches(cell!, 'mud', context), id).toBe(true);
    }
  });
});
