import { describe, expect, it } from 'vitest';
import { KO_FRAME, WALKER_IDS } from '../src/art/walkers';
import { capture, LOOSE } from '../src/core/captivity';
import { createSession, freeCaptive, type Session } from '../src/core/session';
import { CAVE, ENTRY, FIGHTS, WAKE } from '../src/data/cave';
import * as lines from '../src/data/caveLines';
import type { HeroId } from '../src/data/heroes';
import { HEROES } from '../src/data/heroes';
import { mapById } from '../src/data/maps';
import { CANAL_BED, CAVE_WAY, FALLEN_TREES, GATEWAY, LANDSLIDE, SOUTH_BANK } from '../src/data/village';
import { START } from '../src/data/world';
import { warpAt } from '../src/engine/maps';
import { captivity, CAVE_FOLK, caveStep, GOZZO_CLUE, LAST_PAGE, SPENT_RING, STUFF } from '../src/scenes/map/cave';
import type { MapContext } from '../src/scenes/map/context';
import { canResume } from '../src/scenes/map/doors';
import { gridsOf, placeKey, walk } from './walk';

const party = (): Session => { const s = createSession('axel'); for (const id of [...s.captives]) freeCaptive(s, id); s.bag.coins = 200; return s; };
/** La mappa senza schermo: ogni scelta e ogni scontro hanno già una risposta. */
function stageFor(session: Session, answers: { pick?: (options: readonly { value: unknown; label: string }[]) => unknown; result?: 'won' | 'lost'; rng?: () => number } = {}) {
  const said: string[] = []; const fights: string[] = [];
  const sprite = () => ({ setFrame() { return this; }, setDepth() { return this; }, setTexture() { return this; }, destroy() {} });
  const members = session.party.map(({ id }) => ({ id, sprite: sprite(), from: ENTRY.cell, to: ENTRY.cell, facing: 'up' }));
  const context = {
    session, map: CAVE, members, met: new Set(), rng: answers.rng ?? (() => 0.99), jailer: { cell: { x: 8, y: 16 }, sprite: sprite() },
    goblins: FIGHTS.flatMap(({ id: fight, guards }) => guards.map((g) => ({ ...g, fight, sprite: sprite() }))),
    director: { pause: () => new Promise((done) => { setTimeout(done, 0); }), fadeIn: async () => {}, fadeOut: async () => {}, sweep: async () => {}, shake() {}, flash() {}, hideParty() {}, hop: async () => {} },
    talk: async (texts: readonly (readonly [string, string])[]) => { said.push(...texts.map(([, text]) => text)); },
    ask: async (options: readonly { value: unknown; label: string }[]) => (answers.pick ?? ((o) => o[0]!.value))(options),
    showRoll: async ({ success }: { success: boolean }) => success,
    fight: async (id: string) => { fights.push(id); return answers.result ?? 'won'; },
    defeat: async () => { fights.push('sconfitta'); }, restoreAll() {}, save: () => true, tween: async () => {},
    arrive: (_map: string, cell: { x: number; y: number }) => { for (const m of members) { m.from = cell; m.to = cell; } },
  };
  return { context: context as unknown as MapContext, said, fights };
}

describe('caverna', () => {
  it('si scende dalla frana solo con la Porta di Pietra aperta', () => {
    const grids = gridsOf(); for (const cell of [...GATEWAY, ...CAVE_WAY]) grids.get('mondo')!.set(cell, 'path');
    const down = placeKey({ map: CAVE.id, cell: ENTRY.cell });
    expect(warpAt(mapById('mondo')!, LANDSLIDE)).toMatchObject({ needs: 'porta-di-pietra', to: ENTRY });
    const from = { cell: { x: 52, y: 39 } };
    // Dalla riva nord non si entra: si passa il ponte e si sale nel buco dal fondo del canale.
    const world = grids.get('mondo')!;
    expect(world.isWalkable({ x: LANDSLIDE.x, y: LANDSLIDE.y - 1 })).toBe(false);
    expect([CANAL_BED.x, CANAL_BED.y - 1]).toEqual([LANDSLIDE.x, LANDSLIDE.y]);
    expect([SOUTH_BANK.x, SOUTH_BANK.y - 1]).toEqual([CANAL_BED.x, CANAL_BED.y]);
    expect(world.isWalkable(SOUTH_BANK)).toBe(true);
    // Prima della scossa sulla sponda ci sono solo alberi, e uno copre la casella da cui si riesce.
    const before = gridsOf().get('mondo')!;
    expect(FALLEN_TREES.filter((cell) => before.at(cell) !== 'tree')).toEqual([SOUTH_BANK]);
    expect(([[-1, 0], [1, 0], [0, -1], [0, 1]] as const).filter(([x, y]) => before.isWalkable({ x: SOUTH_BANK.x + x, y: SOUTH_BANK.y + y }))).toEqual([]);
    // Un salvataggio fatto sui detriti vale solo a frana avvenuta.
    expect([[], ['porta-di-pietra']].map((opened) => canResume('mondo', CANAL_BED, new Set(opened)))).toEqual([false, true]);
    expect(CAVE.warps[0]!.to).toMatchObject({ cell: SOUTH_BANK, facing: 'down' });
    expect(START).toBeDefined();
    expect(walk(grids, from).has(down)).toBe(false);
    expect(walk(grids, from, new Set(), new Set(['porta-di-pietra'])).has(down)).toBe(true);
  });
  it('la piena arriva dopo pochi passi, una volta sola, e porta in prigione', async () => {
    const session = party();
    const { context, said } = stageFor(session);
    expect(caveStep(ENTRY.cell, context)).toBeUndefined();
    await caveStep({ x: 37, y: 21 }, context)!();
    expect(said).toContain(lines.FLOOD_WARNING[3]![1]);
    expect(session.stash?.bag.coins).toBe(200);
    expect(session.opened.has(LOOSE)).toBe(true);
    expect(context.members[0]!.to).toEqual(WAKE);
    expect(caveStep({ x: 37, y: 21 }, context)).toBeUndefined();
  });
  it('da legati ci si libera anche con tutti i dadi a 1, e si può uscire a metà', async () => {
    const session = party(); capture(session);
    await captivity(stageFor(session, { rng: () => 0 }).context);
    expect(session.opened.has(LOOSE)).toBe(true);
    const again = party(); capture(again);
    const { context } = stageFor(again, { pick: (options) => (options.find(({ label }) => label === 'Aspetta') ?? options.find(({ label }) => label === 'Sì, esci') ?? options.find(({ label }) => label === 'Esci'))!.value });
    (context as { toTitle: () => void }).toTitle = () => {};
    await captivity(context);
    expect(again.opened.has(LOOSE)).toBe(false);
  });
  it('il primo scontro si fa senza roba, i seguenti no', async () => {
    const session = party(); capture(session); session.opened.add(LOOSE);
    const { context, fights, said } = stageFor(session);
    await caveStep({ x: 13, y: 17 }, context)!();
    await caveStep({ x: 23, y: 12 }, context)!();
    expect([fights, said.includes(lines.STUFF_FIRST[0]![1])]).toEqual([['goblin-1'], true]);
    await STUFF.run({ x: 18, y: 12 }, context);
    expect([session.stash, session.bag.coins]).toEqual([undefined, 200]);
    await caveStep({ x: 23, y: 12 }, context)!();
    await caveStep({ x: 29, y: 14 }, context)!();
    expect(fights).toEqual(['goblin-1', 'goblin-2', 'goblin-3']);
  });
  it('perdere non fa avanzare', async () => {
    const session = party(); capture(session); session.opened.add(LOOSE);
    const { context, fights } = stageFor(session, { result: 'lost' });
    await caveStep({ x: 13, y: 17 }, context)!();
    expect([fights, session.opened.has('goblin-1')]).toEqual([['goblin-1', 'sconfitta'], false]);
  });
  it.each(HEROES.map(({ id }) => id))('dopo Gozzo: pagina, anello a %s, confessione', async (id: HeroId) => {
    const session = party();
    for (const entry of ['piena', LOOSE, 'goblin-1', 'goblin-2', 'goblin-3']) session.opened.add(entry);
    const { context, said, fights } = stageFor(session, { pick: () => id });
    expect(caveStep({ x: 36, y: 11 }, context)).toBeUndefined();
    await caveStep({ x: 36, y: 10 }, context)!();
    expect(fights).toEqual(['gozzo']);
    expect([LAST_PAGE, SPENT_RING, 'gozzo'].every((entry) => session.opened.has(entry))).toBe(true);
    expect(said).toContain(lines.RING_LINES[id][0]![1]);
    // Le due battute seguono subito la riga di Gozzo sull'anello; alla fine il narratore indica la strada.
    const ragalato = said.indexOf(lines.RING_FOUND[1]![1]);
    expect(said.slice(ragalato + 1, ragalato + 3)).toEqual(['\'O tessssoro mio!', 'Quattro esse. Ne bastava una.']);
    expect(said.indexOf(lines.WAY_OUT[1])).toBeGreaterThan(said.indexOf(lines.RING_ASK.back(session.party.find((hero) => hero.id === id)!.name)));
    expect(context.goblins.map((goblin) => goblin.id)).toEqual(['corazzato', 'sgherro', 'sgherro', 'corazzato', 'sgherro', 'sgherro', 'corazzato', 'sgherro', 'sgherro', 'gozzo']);
    await CAVE_FOLK.run({ x: 36, y: 6 }, context);
    expect(session.opened.has(GOZZO_CLUE)).toBe(true);
    expect(caveStep({ x: 36, y: 10 }, context)).toBeUndefined();
  });
  it('vinto Gozzo si esce a piedi dal canale, fino al ponte, e da nessuna parte si sale alla torre', () => {
    const grids = gridsOf(); for (const cell of CAVE_WAY) grids.get('mondo')!.set(cell, 'path');
    // Resta solo Gozzo, al suo posto: i suoi goblin se ne sono andati.
    const gozzo = FIGHTS.at(-1)!.guards.find(({ id }) => id === 'gozzo')!.cell;
    const seen = walk(grids, { map: CAVE.id, cell: { x: 36, y: 7 } }, new Set([placeKey({ map: CAVE.id, cell: gozzo })]), new Set(['porta-di-pietra', 'gozzo', LAST_PAGE]));
    expect(seen.has(placeKey({ cell: SOUTH_BANK }))).toBe(true);
    expect(seen.has(placeKey({ cell: { x: 52, y: 39 } }))).toBe(true);
    // La Porta di Pietra qui è chiusa: se il sentiero o la torre si raggiungessero, sarebbe per un passaggio dalla caverna.
    expect([...seen].filter((key) => key.startsWith('torre:') || key.startsWith('sentiero:'))).toEqual([]);
    expect(seen.has('mondo:47,10')).toBe(false);
    expect(CAVE.warps.map(({ to }) => to)).toEqual([{ map: 'mondo', cell: SOUTH_BANK, facing: 'down' }]);
    // Chi è dentro la torre esce sempre.
    expect(walk(gridsOf(), { map: 'torre', cell: { x: 17, y: 13 } }).has('sentiero:15,10')).toBe(true);
  });
  it('i testi stanno nel riquadro e i personaggi hanno un disegno', () => {
    const all: string[] = [];
    const gather = (value: unknown): void => {
      if (typeof value === 'string') all.push(value);
      else if (Array.isArray(value)) (value.length === 2 && value.every((v) => typeof v === 'string') ? [value[1]] : value).forEach(gather);
      else if (value && typeof value === 'object') Object.values(value).forEach(gather);
    };
    gather(lines);
    for (const text of all) expect(text.length, text).toBeLessThanOrEqual(150);
    expect(all.join(' ')).not.toMatch(/\bCD\b|difficoltà|probabilit/i);
    for (const id of ['sgherro', 'corazzato', 'gozzo', 'pastoperlupi'] as const) expect(WALKER_IDS).toContain(id);
    expect(KO_FRAME).toBeGreaterThan(0);
  });
});
