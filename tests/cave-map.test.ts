import { describe, expect, it } from 'vitest';
import {
  CAVE, CAVE_ROWS, ENTRY, FIGHTS, PASTOPERLUPI_ROUND, SHARP_ROCK, STASH, WAKE, WAKE_COMPANIONS,
} from '../src/data/cave';
import { GROUPS } from '../src/data/gangs';
import { MAPS } from '../src/data/maps';
import { VILLAGE_POSTS, VILLAGE_SIGNS } from '../src/data/village';
import { WORLD_MAP } from '../src/data/world';
import { Grid, neighbour, type Cell } from '../src/engine/grid';
import { checkMaps } from '../src/engine/maps';

const grid = new Grid(CAVE_ROWS);
const key = ({ x, y }: Cell): string => `${x},${y}`;
const adjacent = (a: Cell, b: Cell): boolean => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;
const cellsOf = (kind: string): Cell[] => CAVE_ROWS.flatMap((row, y) => [...row].map((_, x) => ({ x, y }))).filter((cell) => grid.at(cell) === kind);
const FIRES = cellsOf('fire');
const all = CAVE_ROWS.flatMap((row, y) => [...row].map((_, x) => ({ x, y }))).filter((cell) => grid.isWalkable(cell));

/** Caselle raggiungibili con i primi `won` scontri vinti: degli altri bloccano sia le caselle sia i goblin. */
function reach(from: Cell, won: number): Set<string> {
  const blocked = new Set(FIGHTS.slice(won).flatMap(({ cells, guards }) => [...cells, ...guards.map((g) => g.cell)]).map(key));
  const seen = new Set([key(from)]);
  const queue = [from];
  for (const cell of queue) {
    for (const direction of ['up', 'down', 'left', 'right'] as const) {
      const next = neighbour(cell, direction);
      if (!grid.isWalkable(next) || blocked.has(key(next)) || seen.has(key(next))) continue;
      seen.add(key(next));
      queue.push(next);
    }
  }
  return seen;
}
/** Si può attaccare lo scontro `i`, o usare la cosa, arrivandoci di fianco. */
const beside = (seen: Set<string>, cells: readonly Cell[]): boolean =>
  cells.some((cell) => (['up', 'down', 'left', 'right'] as const).some((d) => seen.has(key(neighbour(cell, d)))));

describe('mappa della caverna', () => {
  it('è 44 per 27, con righe regolari', () => {
    expect(CAVE_ROWS).toHaveLength(27);
    for (const row of CAVE_ROWS) expect(row).toHaveLength(44);
  });

  it('passaggi a posto, con la riva sopra il canale e il cortile della torre', () => {
    expect(checkMaps([...MAPS.filter(({ id }) => id !== CAVE.id), CAVE])).toEqual([]);
    const world = new Grid(WORLD_MAP);
    expect(world.at({ x: 52, y: 40 })).toBe('canal');
    const [canal, stairs] = CAVE.warps;
    expect(canal?.to.cell).toEqual({ x: 52, y: 39 });
    expect(stairs?.needs).toBe('gozzo');
    const yard = stairs!.to.cell;
    expect(world.isWalkable(yard)).toBe(true);
    expect(world.at({ x: 52, y: 9 })).toBe('fire');
    expect(adjacent(yard, { x: 52, y: 9 })).toBe(true);
    expect(VILLAGE_POSTS.map(({ cell }) => key(cell))).not.toContain(key(yard));
    expect(VILLAGE_SIGNS[key(yard)]).toBeUndefined();
  });

  it('le posizioni stanno sulle caselle giuste', () => {
    expect([SHARP_ROCK, ...STASH].map((cell) => grid.at(cell))).toEqual(['sharpRock', 'crates', 'crates']);
    expect(CAVE.warps.map(({ at }) => grid.at(at))).toEqual(['exit', 'exit']);
    for (const cell of [ENTRY.cell, WAKE, ...WAKE_COMPANIONS, ...PASTOPERLUPI_ROUND]) expect(grid.isWalkable(cell), key(cell)).toBe(true);
    expect(ENTRY.cell).toEqual({ x: 37, y: 24 });
    for (const cell of WAKE_COMPANIONS) expect(Math.abs(cell.x - WAKE.x) + Math.abs(cell.y - WAKE.y)).toBe(1);
    expect(new Set([WAKE, ...WAKE_COMPANIONS].map(key)).size).toBe(4);
  });

  it('il giro di Pastoperlupi è chiuso, nella prigione e lontano dal risveglio', () => {
    const round = PASTOPERLUPI_ROUND;
    expect(round.length).toBeGreaterThanOrEqual(4);
    expect(round.length).toBeLessThanOrEqual(6);
    const room = reach(WAKE, 0);
    round.forEach((cell, i) => {
      expect(adjacent(cell, round[(i + 1) % round.length]!), key(cell)).toBe(true);
      expect(room.has(key(cell))).toBe(true);
      expect([WAKE, ...WAKE_COMPANIONS].map(key)).not.toContain(key(cell));
    });
  });

  it('gli scontri esistono e i goblin stanno sul pavimento, uno sul varco', () => {
    expect(FIGHTS.map(({ id }) => id)).toEqual(['goblin-1', 'goblin-2', 'goblin-3', 'gozzo']);
    for (const { id, cells, guards } of FIGHTS) {
      expect(GROUPS[id]).toBeDefined();
      for (const cell of [...cells, ...guards.map((g) => g.cell)]) expect(grid.isWalkable(cell), `${id} ${key(cell)}`).toBe(true);
      expect(guards).toHaveLength(id === 'gozzo' ? 4 : 3);
    }
    for (const { cells, guards } of FIGHTS.slice(0, 3)) expect(guards.map((g) => key(g.cell))).toContain(key(cells[0]!));
    expect(FIGHTS[3]!.guards[0]!.cell).toEqual({ x: 36, y: 6 });
  });

  it('sono grotte, non stanze: pareti irregolari e quasi niente dentro', () => {
    // I margini di ogni grotta cambiano quasi a ogni riga.
    const caves = { prigione: [2, 11, 15, 22], deposito: [15, 22, 12, 20], dormitorio: [13, 28, 3, 10], diga: [31, 42, 5, 24] } as const;
    const inside = ([x1, x2, y1, y2]: readonly [number, number, number, number]) => Array.from({ length: y2 - y1 + 1 }, (_, i) => CAVE_ROWS[y1 + i]!.slice(x1, x2 + 1));
    for (const [name, box] of Object.entries(caves)) {
      const edges = inside(box).map((row) => `${row.search(/[^M]/)}-${row.replace(/M+$/, '').length}`);
      const same = edges.filter((edge, i) => edge === edges[i - 1]).length;
      expect(same / edges.length, name).toBeLessThan(0.25);
    }
    expect(inside(caves.prigione).join('').replace(/[M;s]/g, ''), 'la prigione è spoglia').toBe('');
    expect([FIRES.length, cellsOf('crates').length, cellsOf('cot').length]).toEqual([3, 5, 7]);
    expect(CAVE_ROWS.join('').replace(/[M;u^Hxsfbz]/g, '')).toBe('');
  });

  it('dal risveglio gli scontri si fanno uno alla volta e in ordine', () => {
    for (let won = 0; won < FIGHTS.length; won++) {
      const seen = reach(WAKE, won);
      expect(FIGHTS.map(({ cells }) => beside(seen, cells)).lastIndexOf(true), `vinti ${won}`).toBe(won);
    }
  });

  it('ogni vittoria apre solo la zona che segue', () => {
    const [room, rooms, corridor, river] = [0, 1, 2, 3].map((won) => reach(WAKE, won));
    expect([beside(room!, STASH), beside(rooms!, STASH)]).toEqual([false, true]);
    // Un fuoco dopo la prima vittoria, uno nel dormitorio dopo la seconda, uno alla diga.
    const fires = [FIRES[2]!, FIRES[0]!, FIRES[1]!];
    expect([0, 1, 2, 3, 4].map((won) => fires.filter((cell) => beside(reach(WAKE, won), [cell])).length)).toEqual([0, 1, 2, 2, 3]);
    expect(beside(room!, [SHARP_ROCK])).toBe(true);
    expect([rooms!.has('20,8'), corridor!.has('20,8'), corridor!.has('34,16'), river!.has('34,16')]).toEqual([false, true, false, true]);
    expect([corridor!.has(key(ENTRY.cell)), river!.has(key(ENTRY.cell))]).toEqual([false, true]);
    // La scala e la diga restano dietro Gozzo.
    expect(CAVE.warps.map(({ at }) => river!.has(key(at)))).toEqual([true, false]);
  });

  it('vinti tutti si raggiunge ogni casella camminabile', () => {
    expect(reach(WAKE, FIGHTS.length).size).toBe(all.length);
  });

  it('rientrando dal canale non si arriva né al risveglio né alle scale', () => {
    const seen = reach(ENTRY.cell, 0);
    expect([seen.has(key(WAKE)), seen.has('42,5')]).toEqual([false, false]);
  });
});
