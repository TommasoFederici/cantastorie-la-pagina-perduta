import { describe, expect, it } from 'vitest';
import { Battle } from '../src/core/battle';
import { createHero } from '../src/core/heroState';
import { createRng } from '../src/core/rng';
import { createSession, freeCaptive } from '../src/core/session';
import { lineOfSight } from '../src/core/sight';
import { WORLD } from '../src/core/save';
import { BARRIERS, CAMP_MAP, CAMP_SIGNS, CULTIST_POSTS } from '../src/data/camp';
import { createFoe } from '../src/data/creatures';
import { RESCUES } from '../src/data/dialogues';
import { HEROES } from '../src/data/heroes';
import { BARRIERS as LOGS, CELLAR_DOOR, ORTICA, ORTICA_DOOR, ORTICA_MAP, POSTS, PRISONS, START } from '../src/data/world';
import { cellKey, gridsOf, near, walk } from './walk';

describe('prologo', () => {
  it('si completa in ordine: ogni zona si apre solo col compagno precedente', () => {
    const grids = gridsOf();
    const grid = grids.get(WORLD)!;
    const reach = () => walk(grids, { cell: START });
    const ortica = { map: ORTICA_MAP, cell: ORTICA };
    for (let i = 0; i < 3; i += 1) {
      const guard = POSTS.find((post) => post.id === PRISONS[i]!.guard)!;
      expect(near(reach(), guard), `guardia ${i}`).toBe(true);
      if (i === 1) { expect(near(reach(), PRISONS[1]!)).toBe(false); grid.set(CELLAR_DOOR, 'door'); }
      expect(near(reach(), PRISONS[i]!), `prigione ${i}`).toBe(true);
      const nextPrison = PRISONS[i + 1];
      if (nextPrison) expect(near(reach(), POSTS.find((p) => p.id === nextPrison.guard)!)).toBe(false);
      expect(near(reach(), ortica)).toBe(false);
      const barrier = LOGS[i]!;
      expect(barrier.heroes).toBe(i + 2);
      for (const x of barrier.xs) grid.set({ x, y: barrier.y }, 'path');
    }
    expect(near(reach(), ortica)).toBe(true);
  });
  it('posiziona tutti su caselle libere e ha un testo per ogni cartello', () => {
    const grids = gridsOf();
    const places = [{ cell: START }, { map: ORTICA_MAP, cell: ORTICA }, { map: ORTICA_MAP, cell: ORTICA_DOOR }, ...POSTS, ...PRISONS.flatMap((p) => [p, { ...p, cell: p.respawn }])];
    for (const { map = WORLD, cell } of places) expect(grids.get(map)!.isWalkable(cell), `${map} ${cellKey(cell)}`).toBe(true);
    expect(BARRIERS).toHaveLength(LOGS.length);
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
