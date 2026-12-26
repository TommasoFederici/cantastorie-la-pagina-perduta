import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { heroTexture } from '../src/art/fighters';
import { KO_FRAME, WALKER_IDS } from '../src/art/walkers';
import { capture, LOOSE, recover } from '../src/core/captivity';
import { Grid, type Cell } from '../src/core/grid';
import { arm } from '../src/core/heroState';
import { decodeSave, encodeSave } from '../src/core/save';
import { createSession, freeCaptive, type Session } from '../src/core/session';
import { CAVE, ENTRY, FIGHTS, PASTOPERLUPI_ROUND, SHARP_ROCK, WAKE, WAKE_COMPANIONS } from '../src/data/cave';
import * as lines from '../src/data/caveLines';
import type { HeroId } from '../src/data/heroes';
import { HEROES } from '../src/data/heroes';
import { mapById } from '../src/data/maps';
import { CANAL_BED, CAVE_WAY, FALLEN_TREES, GATEWAY, LANDSLIDE, SOUTH_BANK } from '../src/data/village';
import { START } from '../src/data/world';
import { warpAt } from '../src/engine/maps';
import { controls } from '../src/input/controls';
import { captivity, CAVE_FOLK, caveStep, GOZZO_CLUE, LAST_PAGE, lieDown, SPENT_RING, STUFF } from '../src/scenes/map/cave';
import type { MapContext } from '../src/scenes/map/context';
import { canResume } from '../src/scenes/map/doors';
import { gridsOf, placeKey, walk } from './walk';

/** Chi preferisce meno movimento. */
let calm = false;
beforeEach(() => { calm = false; vi.stubGlobal('window', { matchMedia: () => ({ matches: calm }) }); });
afterAll(() => { vi.unstubAllGlobals(); });

const party = (): Session => { const s = createSession('axel'); for (const id of [...s.captives]) freeCaptive(s, id); s.bag.coins = 200; return s; };
/** La mappa senza schermo: ogni scelta e ogni scontro hanno già una risposta. */
function stageFor(session: Session, answers: { pick?: (options: readonly { value: unknown; label: string }[]) => unknown; result?: 'won' | 'lost'; rng?: () => number } = {}) {
  const said: string[] = []; const fights: string[] = [];
  const sprite = (key = '') => ({ key, x: 0, y: 0, setFrame() { return this; }, setDepth() { return this; }, setTexture(next: string) { this.key = next; return this; }, setPosition(x: number, y: number) { Object.assign(this, { x, y }); return this; }, destroy() {} });
  const steps: Cell[] = [];
  const members = session.party.map((hero) => ({ id: hero.id, sprite: sprite(heroTexture('walk', hero)), from: ENTRY.cell, to: ENTRY.cell, facing: 'up' }));
  const context = {
    session, map: CAVE, grid: new Grid(CAVE.rows), members, met: new Set(), rng: answers.rng ?? (() => 0.99), jailer: { cell: { x: 8, y: 16 }, sprite: sprite() },
    goblins: FIGHTS.flatMap(({ id: fight, guards }) => guards.map((g) => ({ ...g, fight, sprite: sprite() }))),
    director: { pause: () => new Promise((done) => { setTimeout(done, 0); }), fadeIn: async () => {}, fadeOut: async () => {}, sweep: async () => {}, shake() {}, flash() {}, hideParty() {}, hop: async () => {} },
    talk: async (texts: readonly (readonly [string, string])[]) => { said.push(...texts.map(([, text]) => text)); },
    ask: async (options: readonly { value: unknown; label: string }[]) => (answers.pick ?? ((o) => o[0]!.value))(options),
    showRoll: async ({ success }: { success: boolean }) => success,
    fight: async (id: string) => { fights.push(id); return answers.result ?? 'won'; },
    defeat: async () => { fights.push('sconfitta'); }, restoreAll() {}, save: () => true,
    tween: async (_target: unknown, { x, y }: { x?: number; y?: number }) => { if (x !== undefined && y !== undefined) steps.push({ x: x / 16 - 0.5, y: y / 16 - 1 }); },
    arrive: (_map: string, cell: { x: number; y: number }) => { for (const m of members) { m.from = cell; m.to = cell; } },
  };
  return { context: context as unknown as MapContext, said, fights, steps, looks: () => members.map((member) => member.sprite.key) };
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
    expect(context.members.map(({ to }) => to)).toEqual([WAKE, ...WAKE_COMPANIONS]);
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
    expect(fights).toEqual(['goblin-1', 'goblin-2']);
    // Il cunicolo prima del fiume è libero.
    expect(caveStep({ x: 29, y: 14 }, context)).toBeUndefined();
    expect(context.goblins.every(({ fight }) => fight === 'gozzo')).toBe(true);
    await caveStep({ x: 36, y: 10 }, context)!();
    expect(fights).toEqual(['goblin-1', 'goblin-2', 'gozzo']);
  });
  it('sulla mappa gli oggetti personali spariscono con la piena e tornano dalle casse, anche con la tutina', async () => {
    const session = party();
    for (const id of ['ludo', 'esau'] as const) arm(session.party.find((hero) => hero.id === id)!);
    session.party.find(({ id }) => id === 'esau')!.outfit = 'fantino';
    const looks = (armed: boolean) => session.party.map(({ id }) => `walk-${id}${id === 'esau' ? '-fantino' : ''}${armed && (id === 'ludo' || id === 'esau') ? '-armed' : ''}`);
    const stage = stageFor(session);
    expect(stage.looks()).toEqual(looks(true));
    await caveStep({ x: 37, y: 21 }, stage.context)!();
    expect(stage.looks()).toEqual(looks(false));
    // Chi ricarica a mani vuote e poi apre le casse.
    const again = stageFor(session);
    expect(again.looks()).toEqual(looks(false));
    await STUFF.run({ x: 18, y: 12 }, again.context);
    expect(again.looks()).toEqual(looks(true));
  });
  it('legati si sta attorno alla roccia, con le spalle alla pietra, e Pastoperlupi non passa sopra a nessuno', () => {
    // Come chi aveva salvato da legato nel posto vecchio.
    const session = party(); capture(session);
    const { context } = stageFor(session);
    for (const member of context.members) member.to = { x: 6, y: 19 };
    lieDown(context);
    expect(context.members.map(({ to }) => to)).toEqual([WAKE, ...WAKE_COMPANIONS]);
    expect(context.members.map(({ facing }) => facing)).toEqual(['down', 'left', 'up', 'right']);
    for (const cell of [SHARP_ROCK, WAKE, ...WAKE_COMPANIONS]) expect(PASTOPERLUPI_ROUND).not.toContainEqual(cell);
  });
  it.each([[['goblin-1', 'goblin-2']], [['goblin-1', 'goblin-2', 'goblin-3']]])('un salvataggio con %s vinti continua fino a Gozzo', async (won) => {
    const saved = party(); capture(saved); recover(saved);
    for (const entry of [LOOSE, ...won]) saved.opened.add(entry);
    const { session } = decodeSave(encodeSave({ session: saved, map: CAVE.id, at: { x: 27, y: 10 }, facing: 'right', respawnMap: 'mondo', respawn: START, savedAt: 1 }))!;
    const { context, fights } = stageFor(session);
    expect(caveStep({ x: 29, y: 14 }, context)).toBeUndefined();
    await caveStep({ x: 36, y: 10 }, context)!();
    expect(fights).toEqual(['gozzo']);
  });
  describe('la camminata di Gozzo', () => {
    const LINE = FIGHTS.at(-1)!.cells;
    const surrenderAt = async (at: Cell) => {
      const session = party();
      for (const entry of ['piena', LOOSE, 'goblin-1', 'goblin-2']) session.opened.add(entry);
      const stage = stageFor(session);
      stage.context.members.forEach((member, i) => { member.to = member.from = { x: at.x, y: at.y + i }; });
      await caveStep(at, stage.context)!();
      return { ...stage, gozzo: stage.context.goblins.find(({ id }) => id === 'gozzo')! };
    };
    const near = (a: Cell, b: Cell) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
    it.each(LINE)('da $x,$y arriva accanto a chi guida, un passo alla volta e senza attraversare nessuno', async (at) => {
      const { context, gozzo, steps } = await surrenderAt(at);
      expect(near(gozzo.cell, at)).toBe(1);
      expect(steps.at(-1)).toEqual(gozzo.cell);
      expect(steps.length).toBeLessThanOrEqual(8);
      [{ x: 36, y: 6 }, ...steps].forEach((cell, i, all) => { if (i) expect(near(cell, all[i - 1]!)).toBe(1); });
      for (const cell of steps) {
        expect(context.grid.isWalkable(cell)).toBe(true);
        expect(context.members.map(({ to }) => to)).not.toContainEqual(cell);
      }
    });
    it('con le animazioni ridotte, o con A, è già arrivato: il posto è lo stesso', async () => {
      const at = { x: 36, y: 10 };
      const walked = await surrenderAt(at);
      calm = true;
      const still = await surrenderAt(at);
      calm = false;
      const take = vi.spyOn(controls, 'take').mockImplementation((action) => action === 'confirm');
      const skipped = await surrenderAt(at);
      take.mockRestore();
      for (const { gozzo, steps, said } of [still, skipped]) {
        expect([gozzo.cell, steps, said]).toEqual([walked.gozzo.cell, [], walked.said]);
        expect([gozzo.sprite.x, gozzo.sprite.y]).toEqual([(gozzo.cell.x + 0.5) * 16, (gozzo.cell.y + 1) * 16]);
      }
    });
  });
  it('perdere non fa avanzare', async () => {
    const session = party(); capture(session); session.opened.add(LOOSE);
    const { context, fights } = stageFor(session, { result: 'lost' });
    await caveStep({ x: 13, y: 17 }, context)!();
    expect([fights, session.opened.has('goblin-1')]).toEqual([['goblin-1', 'sconfitta'], false]);
  });
  it.each(HEROES.map(({ id }) => id))('dopo Gozzo: pagina, anello a %s, confessione', async (id: HeroId) => {
    const session = party();
    for (const entry of ['piena', LOOSE, 'goblin-1', 'goblin-2']) session.opened.add(entry);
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
    expect(context.goblins.map((goblin) => goblin.id)).toEqual(['sgherro', 'sgherro', 'corazzato', 'sgherro', 'sgherro', 'gozzo']);
    await CAVE_FOLK.run(context.goblins.at(-1)!.cell, context);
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
    expect(walk(gridsOf(), { map: 'torre', cell: { x: 17, y: 13 } }).has('sentiero:15,13')).toBe(true);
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
