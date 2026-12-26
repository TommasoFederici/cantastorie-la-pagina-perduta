import { describe, expect, it } from 'vitest';
import { Battle, ITEM_IDS } from '../src/core/battle';
import { createHero } from '../src/core/heroState';
import { createRng } from '../src/core/rng';
import { restore } from '../src/core/fighter';
import { createSession, freeCaptive } from '../src/core/session';
import { lineOfSight } from '../src/core/sight';
import { WORLD } from '../src/core/save';
import { BARRIERS, CAMP_MAP, CAMP_SIGNS, CULTIST_POSTS } from '../src/data/camp';
import { createFoe } from '../src/data/creatures';
import { orticaWelcome, RESCUES } from '../src/data/dialogues';
import { joinTale } from '../src/data/narrator';
import { HEROES } from '../src/data/heroes';
import { BARRIERS as LOGS, CELLAR_DOOR, ORTICA, ORTICA_DOOR, ORTICA_MAP, POSTS, PRISONS, START } from '../src/data/world';
import { ORTICA_VISIT } from '../src/scenes/map/camp';
import type { MapContext } from '../src/scenes/map/context';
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
  it('chi si unisce a un eroe solo non si unisce «a loro»', () => {
    expect(joinTale('Esau', 2)).toBe('E Esau si unì al viaggio. Ripresero fiato insieme.');
    for (const count of [3, 4]) expect(joinTale('Esau', count)).toContain('si unì a loro');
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

interface Shown { label: string; detail: string; value: string; disabled?: string }
/** Una visita: `picks` sono le scelte, una per menu; finite quelle, «Indietro». */
async function visit(size: number, metOrtica: boolean, picks: (string | undefined)[], prepare: (session: ReturnType<typeof createSession>) => void = () => {}) {
  const session = createSession('ludo');
  for (const id of session.captives.slice(0, size - 1)) freeCaptive(session, id);
  session.metOrtica = metOrtica;
  prepare(session);
  const menus: Shown[][] = []; const steps: string[] = []; const said: (readonly [string, string])[] = [];
  const context = {
    session, map: { id: ORTICA_MAP }, respawn: START, respawnMap: WORLD,
    talk: async (lines: readonly (readonly [string, string])[]) => { said.push(...lines); },
    ask: async (options: Shown[]) => { menus.push(options); steps.push('menu'); return picks.shift(); },
    restoreAll: () => { steps.push('cura'); session.party.forEach(restore); },
    save: () => { steps.push('salva'); return true; },
  };
  await ORTICA_VISIT.run(ORTICA, context as unknown as MapContext);
  return { session, menus, steps, said, context };
}
const labels = (menu: Shown[]) => menu.map(({ label }) => label);

describe('Nonna Ortica', () => {
  it('dopo il saluto offre riposo e negozio; il libro solo in quattro', async () => {
    for (const size of [1, 2, 3]) expect(labels((await visit(size, true, [])).menus[0]!)).toEqual(['Riposa', 'Acquista']);
    expect(labels((await visit(4, true, [])).menus[0]!)).toEqual(['Riposa', 'Acquista', 'Chiedi del libro']);
  });
  it('da chi la conosce non cura e non salva finché non si sceglie Riposa', async () => {
    const wounded = (session: ReturnType<typeof createSession>) => { session.party[0]!.fatigue = 3; session.party[1]!.hp = 0; };
    const none = await visit(4, true, [], wounded);
    expect(none.steps).toEqual(['menu']);
    expect(none.session.party[1]!.hp).toBe(0);
    const rested = await visit(4, true, ['riposa'], wounded);
    expect(rested.steps).toEqual(['menu', 'cura', 'salva', 'menu']);
    expect(rested.session.party.every(({ hp, maxHp, fatigue }) => hp === maxHp && !fatigue)).toBe(true);
  });
  it('la prima volta cura e salva da sola, poi apre il menu, e da lì in poi ci si risveglia da lei', async () => {
    const { steps, said, session, context } = await visit(4, false, []);
    expect(steps).toEqual(['cura', 'salva', 'menu']);
    const welcome = orticaWelcome(HEROES.map(({ id }) => id));
    expect(said.slice(0, welcome.length)).toEqual(welcome);
    expect(session.metOrtica).toBe(true);
    expect([context.respawnMap, context.respawn]).toEqual([ORTICA_MAP, ORTICA_DOOR]);
  });
  it('nel negozio le monete si leggono una volta sola e scendono comprando; «Indietro» torna al menu', async () => {
    const { menus, session } = await visit(2, true, ['acquista', 'infuso', undefined], ({ bag }) => { bag.coins = 20; bag.items.infuso = 0; });
    expect(menus).toHaveLength(4);
    const [first, shop, after, back] = menus as [Shown[], Shown[], Shown[], Shown[]];
    expect(labels(back)).toEqual(labels(first));
    for (const [menu, coins] of [[shop, 20], [after, 12]] as const) {
      expect(menu).toHaveLength(ITEM_IDS.length + 1);
      expect(menu.filter(({ label, detail }) => /Monete: /.test(label + detail)).map(({ label }) => label)).toEqual([`Monete: ${coins}`]);
      // Il conto si guarda e basta.
      expect(menu.at(-1)!.disabled).toBeTruthy();
    }
    expect([session.bag.coins, session.bag.items.infuso]).toEqual([12, 1]);
    expect(after.find(({ value }) => value === 'nonna')!.disabled).toBeTruthy();
  });
  it('del libro si chiede dal primo menu, e poi si torna lì', async () => {
    const { menus, session } = await visit(4, true, ['libro']);
    expect(session.opened.has('indizio-ortica')).toBe(true);
    expect(labels(menus[1]!)).toEqual(labels(menus[0]!));
  });
});
