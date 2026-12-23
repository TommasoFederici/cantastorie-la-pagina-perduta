import { describe, expect, it } from 'vitest';
import { Battle } from '../src/core/battle';
import { Grid, neighbour, type Cell, type Direction } from '../src/core/grid';
import { createHero } from '../src/core/heroState';
import { createRng } from '../src/core/rng';
import { createSession, freeCaptive } from '../src/core/session';
import { lineOfSight } from '../src/core/sight';
import { BARRIERS, CAMP_MAP, CAMP_SIGNS, CAMP_START, CELLAR_DOOR, CULTIST_POSTS, ORTICA, PRISONS } from '../src/data/camp';
import { createFoe } from '../src/data/creatures';
import { RESCUES } from '../src/data/dialogues';
import { HEROES } from '../src/data/heroes';

const DIRS: Direction[] = ['up', 'down', 'left', 'right'];
const key = (c: Cell) => `${c.x},${c.y}`;
function reach(grid: Grid): Set<string> {
  const seen = new Set([key(CAMP_START)]);
  const queue: Cell[] = [CAMP_START];
  for (let cell = queue.pop(); cell; cell = queue.pop()) for (const d of DIRS) {
    const next = neighbour(cell, d);
    if (grid.isWalkable(next) && !seen.has(key(next))) { seen.add(key(next)); queue.push(next); }
  }
  return seen;
}
const near = (seen: Set<string>, cell: Cell) => DIRS.some((d) => seen.has(key(neighbour(cell, d))));

describe('prologo', () => {
  it('si completa in ordine: ogni zona si apre solo col compagno precedente', () => {
    const grid = new Grid(CAMP_MAP);
    for (let i = 0; i < 3; i += 1) {
      const guard = CULTIST_POSTS.find((post) => post.id === PRISONS[i]!.guard)!;
      expect(near(reach(grid), guard.cell), `guardia ${i}`).toBe(true);
      if (i === 1) { expect(near(reach(grid), PRISONS[1]!.cell)).toBe(false); grid.set(CELLAR_DOOR, 'floor'); }
      expect(near(reach(grid), PRISONS[i]!.cell), `prigione ${i}`).toBe(true);
      const nextPrison = PRISONS[i + 1];
      if (nextPrison) expect(near(reach(grid), CULTIST_POSTS.find((p) => p.id === nextPrison.guard)!.cell)).toBe(false);
      const barrier = BARRIERS[i]!;
      expect(barrier.heroes).toBe(i + 2);
      for (const x of barrier.xs) grid.set({ x, y: barrier.y }, 'path');
    }
    expect(near(reach(grid), ORTICA)).toBe(true);
  });
  it('posiziona tutti su caselle libere e ha un testo per ogni cartello', () => {
    const grid = new Grid(CAMP_MAP);
    for (const cell of [CAMP_START, ORTICA, ...CULTIST_POSTS.map((p) => p.cell), ...PRISONS.flatMap((p) => [p.cell, p.respawn])]) {
      expect(grid.isWalkable(cell), key(cell)).toBe(true);
    }
    const signs: string[] = [];
    CAMP_MAP.forEach((row, y) => [...row].forEach((s, x) => { if (s === '!') signs.push(`${x},${y}`); }));
    expect(signs.sort()).toEqual(Object.keys(CAMP_SIGNS).sort());
  });
  it('ogni eroe può liberare gli altri tre, con un dialogo proprio', () => {
    for (const { id } of HEROES) {
      const session = createSession(id);
      expect(session.captives).toHaveLength(3);
      for (const captive of [...session.captives]) {
        expect(RESCUES[captive][id]!.length).toBeGreaterThan(1);
        freeCaptive(session, captive);
      }
      expect(session.party.map((h) => h.id).sort()).toEqual(HEROES.map((h) => h.id).sort());
      expect(session.party[0]!.id).toBe(id);
    }
  });
  it('la vista si ferma agli ostacoli e alla distanza', () => {
    const at = { x: 0, y: 0 };
    expect(lineOfSight(at, 'right', { x: 3, y: 0 }, () => true)).toHaveLength(2);
    expect(lineOfSight(at, 'right', { x: 5, y: 0 }, () => true)).toBeUndefined();
    expect(lineOfSight(at, 'right', { x: 3, y: 0 }, (c) => c.x !== 1)).toBeUndefined();
    expect(lineOfSight(at, 'left', { x: 3, y: 0 }, () => true)).toBeUndefined();
  });
  it('gli scontri obbligati sono alla portata di ogni eroe', () => {
    const rng = createRng(3);
    const order = ['novizio', 'balestriere', 'predicatore'] as const;
    const report: string[] = [];
    for (const { id } of HEROES) order.forEach((foe, companions) => {
      const session = createSession(id);
      const ids = [id, ...session.captives.slice(0, companions)];
      const level = CULTIST_POSTS.find((p) => p.id === foe)!.level;
      let won = 0;
      for (let i = 0; i < 1000; i += 1) {
        const battle = new Battle(ids.map((h) => createHero(h)), createFoe(foe, level), { coins: 0, items: { infuso: 0, miele: 0 } }, rng);
        while (battle.phase === 'choose' || battle.phase === 'replace') {
          battle.act(battle.phase === 'choose' ? { type: 'move', index: 0 } : { type: 'switch', index: battle.party.findIndex((h) => h.hp > 0) });
        }
        won += +(battle.phase === 'won');
      }
      report.push(`${id}/${foe} ${won / 10}%`);
      expect(won / 1000, `${id} contro ${foe}`).toBeGreaterThan(0.85);
    });
    console.log(report.join('  '));
  });
  it('dal Predicatore non si fugge', () => {
    const battle = new Battle([createHero('ludo')], createFoe('predicatore', 3), { coins: 0, items: { infuso: 0, miele: 0 } }, createRng(1));
    expect(battle.refusal({ type: 'flee' })).toBeDefined();
  });
});
