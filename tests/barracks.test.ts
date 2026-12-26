import { describe, expect, it, vi } from 'vitest';
import { createSession } from '../src/core/session';
import { directionBetween, neighbour, type Cell } from '../src/engine/grid';
import { BARRACKS, TRAINEES } from '../src/data/barracks';
import { BOSSES } from '../src/data/bosses';
import { INTERIORS } from '../src/data/maps';
import { barracksTest } from './barracksStand';
import { walk, gridsOf, near } from './walk';
import { TRAINEE } from '../src/scenes/map/barracks';

const { entry, exit, map } = INTERIORS.find(({ map: { id } }) => id === BARRACKS)!;
const key = ({ x, y }: Cell) => `${x},${y}`;

describe('novizi della caserma', () => {
  it('ogni giro si chiude, su caselle libere, e nessuno incrocia gli altri', () => {
    const grid = gridsOf().get(map.id)!;
    for (const { id, round } of TRAINEES) round.forEach((cell, i) => {
      expect(grid.isWalkable(cell), `${id} ${key(cell)}`).toBe(true);
      expect(directionBetween(cell, round[(i + 1) % round.length]!), `${id} ${key(cell)}`).toBeDefined();
    });
    const rounds = TRAINEES.map(({ round }) => new Set(round.map(key)));
    expect(new Set(rounds.flatMap((round) => [...round])).size).toBe(rounds.reduce((sum, { size }) => sum + size, 0));
  });
  it('ovunque siano, porta e Broumotto restano raggiungibili', () => {
    const { cell } = BOSSES.broumotto;
    const taken = [cell, ...TRAINEES.flatMap(({ round }) => round)].map((at) => `${BARRACKS}:${key(at)}`);
    const seen = walk(gridsOf(), { map: BARRACKS, cell: entry }, new Set(taken));
    expect(seen).toContain(`${BARRACKS}:${key(exit)}`);
    expect(near(seen, { map: BARRACKS, cell })).toBe(true);
  });
  it('camminano una casella alla volta e fanno tutto il giro', () => {
    const { context, tick } = barracksTest();
    const seen = context.trainees.map(() => new Set<string>());
    for (let i = 0; i < 1000; i += 1) {
      const before = context.trainees.map(({ cell }) => cell);
      tick();
      context.trainees.forEach(({ cell }, n) => { seen[n]!.add(key(cell)); if (cell !== before[n]) expect(directionBetween(before[n]!, cell)).toBeDefined(); });
    }
    expect(seen).toEqual(TRAINEES.map(({ round }) => new Set(round.map(key))));
  });
  it('non salgono mai su qualcuno: aspettano', () => {
    const { context, tick, members } = barracksTest();
    const next = TRAINEES[0]!.round[1]!;
    Object.assign(members[0]!, { from: next, to: next });
    tick(200);
    expect(context.trainees[0]!.cell).toEqual(TRAINEES[0]!.round[0]);
    Object.assign(members[0]!, { from: entry, to: entry });
    tick(10);
    expect(context.trainees[0]!.cell).toEqual(next);
  });
  it('durante una scena finiscono il passo e si fermano', () => {
    const { context, tick } = barracksTest();
    while (context.trainees[0]!.step === undefined) tick();
    tick(100, true);
    const cells = context.trainees.map(({ cell }) => cell);
    expect(context.trainees.every(({ step }) => step === undefined)).toBe(true);
    tick(100, true);
    expect(context.trainees.map(({ cell }) => cell)).toEqual(cells);
  });
  it('risparmiato Broumotto continuano, cacciato si fermano', () => {
    for (const [fate, moves] of [['spared', true], ['banished', false]] as const) {
      const session = createSession('axel'); session.bosses.broumotto = fate;
      const { context, tick } = barracksTest(session);
      tick(200);
      expect(context.trainees.some(({ cell }, i) => key(cell) !== key(TRAINEES[i]!.round[0]!)), fate).toBe(moves);
    }
  });
  it('interrogati si voltano, dicono una battuta sola e nessuno combatte', async () => {
    for (const fate of [undefined, 'spared', 'banished'] as const) for (const { id, round, lines } of TRAINEES) {
      const session = createSession('axel'); if (fate) session.bosses.broumotto = fate;
      const { context, members } = barracksTest(session);
      const below = neighbour(round[0]!, 'down');
      Object.assign(members[0]!, { from: below, to: below });
      expect(TRAINEE.matches(round[0]!, 'floor', context)).toBe(true);
      await TRAINEE.run(round[0]!, context);
      expect(context.talk).toHaveBeenCalledExactlyOnceWith(lines[fate ?? 'training']);
      expect(vi.mocked(context.fight)).not.toHaveBeenCalled();
      expect(context.trainees.find((trainee) => trainee.id === id)!.facing).toBe('down');
    }
  });
});
