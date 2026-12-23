import { describe, expect, it } from 'vitest';
import { DEFAULT_TABLE, EncounterTracker, pickGroup, SAFE_STEPS } from '../src/core/encounters';
import { Grid, directionBetween, neighbour, type Cell, type Direction } from '../src/core/grid';
import { advanceParty, partyOrder } from '../src/core/party';
import { createRng } from '../src/core/rng';
import { CAMP_MAP, CAMP_START } from '../src/data/camp';

const DIRS: Direction[] = ['up', 'down', 'left', 'right'];

describe('griglia', () => {
  const grid = new Grid(['TTT', 'T.T', 'T"T']);
  it('blocca ostacoli e bordi', () => {
    expect(grid.isWalkable({ x: 1, y: 1 })).toBe(true);
    expect(grid.isWalkable({ x: 1, y: 2 })).toBe(true);
    expect(grid.isWalkable({ x: 0, y: 1 })).toBe(false);
    expect(grid.isWalkable({ x: 1, y: 3 })).toBe(false);
    expect(grid.isWalkable({ x: -1, y: 1 })).toBe(false);
  });
  it('rifiuta righe irregolari e simboli sconosciuti', () => {
    expect(() => new Grid(['..', '.'])).toThrow();
    expect(() => new Grid(['?'])).toThrow();
  });
});

describe('gruppo', () => {
  it('segue i passi di chi sta davanti', () => {
    const start: Cell[] = [{ x: 3, y: 0 }, { x: 2, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 0 }];
    expect(advanceParty(start, { x: 3, y: 1 })).toEqual([{ x: 3, y: 1 }, { x: 3, y: 0 }, { x: 2, y: 0 }, { x: 1, y: 0 }]);
  });
  it('resta connesso in un percorso casuale', () => {
    const grid = new Grid(CAMP_MAP);
    const rng = createRng(7);
    let party: Cell[] = Array.from({ length: 4 }, () => CAMP_START);
    for (let i = 0; i < 2000; i += 1) {
      const next = neighbour(party[0]!, DIRS[Math.floor(rng() * 4)]!);
      if (!grid.isWalkable(next)) continue;
      party = advanceParty(party, next);
      party.forEach((cell, n) => {
        expect(grid.isWalkable(cell)).toBe(true);
        const ahead = party[n - 1];
        if (ahead) expect(Math.abs(ahead.x - cell.x) + Math.abs(ahead.y - cell.y)).toBeLessThanOrEqual(1);
      });
    }
  });
  it('mette in testa chi è stato scelto', () => {
    expect(partyOrder(['a', 'b', 'c', 'd'], 'c')).toEqual(['c', 'a', 'b', 'd']);
  });
  it('ricava la direzione', () => {
    expect(directionBetween({ x: 0, y: 0 }, { x: 0, y: -1 })).toBe('up');
    expect(directionBetween({ x: 0, y: 0 }, { x: 0, y: 0 })).toBeUndefined();
  });
});

describe('incontri', () => {
  it('mai fuori dall\'erba o nei primi passi', () => {
    const always = new EncounterTracker(() => 0);
    for (let i = 0; i < SAFE_STEPS; i += 1) expect(always.step(true)).toBeUndefined();
    expect(always.step(false)).toBeUndefined();
    expect(always.step(true)).toBe('arbusti');
    expect(always.step(true)).toBeUndefined();
  });
  it('rispetta le proporzioni, ragni più rari', () => {
    const rng = createRng(42);
    const count = { arbusti: 0, nonMorti: 0, ragni: 0 };
    for (let i = 0; i < 20000; i += 1) count[pickGroup(DEFAULT_TABLE, rng)!] += 1;
    expect(count.arbusti / 20000).toBeCloseTo(0.5, 1);
    expect(count.nonMorti / 20000).toBeCloseTo(0.4, 1);
    expect(count.ragni / 20000).toBeCloseTo(0.1, 1);
  });
  it('stesso seme, stessa sequenza', () => {
    const [a, b] = [createRng(5), createRng(5)];
    for (let i = 0; i < 20; i += 1) expect(a()).toBe(b());
  });
});
