import { describe, expect, it, vi } from 'vitest';
import type { Phase } from '../src/core/battle';
import { Grid, neighbour, type Cell } from '../src/core/grid';
import { arm, growTo } from '../src/core/heroState';
import { createRng } from '../src/core/rng';
import { decodeSave, encodeSave, WORLD } from '../src/core/save';
import { createSession, freeCaptive, type Session } from '../src/core/session';
import { capture } from '../src/core/captivity';
import type { FoeId } from '../src/data/creatures';
import type { Line } from '../src/data/dialogues';
import { RELICS } from '../src/data/heroCombat';
import { HEROES, type HeroId } from '../src/data/heroes';
import { mapById } from '../src/data/maps';
import { GUARDIAN_EDGE, RELIC_SPOTS, WELL, WELL_NOTE, wellTalk } from '../src/data/village';
import { POSTS, START } from '../src/data/world';
import { TEXT_GLYPHS } from '../src/ui/glyphs';
import { RELIC, wellNote } from '../src/scenes/map/camp';
import { createCast } from '../src/scenes/map/cast';
import type { MapContext } from '../src/scenes/map/context';
import { GUARD } from '../src/scenes/map/guards';
import { DIRS, gridsOf, near, placeKey, walk } from './walk';

const IDS = HEROES.map(({ id }) => id);
/** Chi custodisce ogni oggetto. */
const KEEPERS: Record<HeroId, { foe: FoeId; post?: string }> = {
  ludo: { foe: 'ragno' }, sigrid: { foe: 'becchino' }, axel: { foe: 'zelota', post: 'tintorie-zelota' }, esau: { foe: 'avvelenatrice', post: 'mulino-avvelenatrice' },
};
const mapOf = (id: HeroId): string => RELIC_SPOTS[id].map ?? WORLD;
const nameOf = (id: HeroId): string => HEROES.find((hero) => hero.id === id)!.name;

/** Un'immagine che accetta tutto e non disegna niente. */
const image = (): unknown => { const self: unknown = new Proxy({ x: 0, y: 0 }, { get: (target, key) => (key in target ? Reflect.get(target, key) : key === 'then' ? undefined : () => self) }); return self; };
const scene = { add: { image } };

function party(level = 7): Session {
  const session = createSession('axel');
  for (const id of [...session.captives]) freeCaptive(session, id);
  for (const hero of session.party) growTo(hero, level);
  return session;
}
/** La mappa di un oggetto con il gruppo intero. `results` sono gli esiti degli scontri, nell'ordine; `during` ciò che ci succede. */
function visit(id: HeroId, session: Session, results: Phase[] = [], during: () => void = () => {}, from: Cell = START) {
  const map = mapById(mapOf(id))!;
  const fights: { foe: string; level: number }[] = [];
  const said: Line[] = [];
  const defeat = vi.fn(async () => {});
  const context = {
    session, map, grid: new Grid(map.rows), rng: createRng(1), graceSteps: 0, ...createCast(scene as never, session, map.id),
    members: session.party.map((hero) => ({ id: hero.id, to: from, from, facing: 'up', sprite: image() })),
    director: { pause: async () => {} }, place: image, tween: async () => {}, defeat,
    talk: async (lines: readonly Line[]) => { said.push(...lines); },
    fight: async (foe: string, level: number) => { fights.push({ foe, level }); during(); return results.shift()!; },
  } as unknown as MapContext;
  const armed = () => session.party.find((hero) => hero.id === id)!.armed;
  const { cell } = RELIC_SPOTS[id];
  const take = async () => { expect(RELIC.matches(cell, context.grid.at(cell), context)).toBe(true); await RELIC.run(cell, context); };
  return { context, fights, said, defeat, armed, take, shown: () => context.relics.some((relic) => relic.id === id) };
}

describe('chi custodisce gli oggetti personali', () => {
  it('ognuno ha il suo, uno solo', () => {
    for (const id of IDS) {
      const posts = POSTS.filter(({ relic }) => relic === id);
      const { guardian } = RELIC_SPOTS[id];
      expect([posts.map((post) => post.id), guardian?.foe ?? posts[0]?.foe, posts.length + +!!guardian], id).toEqual([KEEPERS[id].post ? [KEEPERS[id].post] : [], KEEPERS[id].foe, 1]);
      if (posts[0]) expect(posts[0].map).toBe(mapOf(id));
    }
  });
  describe.each(IDS)('oggetto di %s', (id) => {
    const { foe, post } = KEEPERS[id];
    it('toccarlo fa partire lo scontro, al livello del gruppo più 4; con la Fuga resta lì', async () => {
      const session = party(6);
      const { take, fights, armed, shown, said, context } = visit(id, session, ['fled', 'fled']);
      await take();
      expect(fights).toEqual([{ foe, level: 6 + GUARDIAN_EDGE }]);
      expect([armed(), shown(), session.defeated.size]).toEqual([false, true, 0]);
      expect(said.some(([, text]) => text.includes(RELICS[id].name))).toBe(false);
      if (post) expect([context.guards.map((guard) => guard.post.id).includes(post), context.graceSteps > 0]).toEqual([true, true]);
      // Il livello si calcola ogni volta che si comincia.
      for (const hero of session.party) growTo(hero, 8);
      await take();
      expect(fights[1]).toEqual({ foe, level: 8 + GUARDIAN_EDGE });
    });
    it('chi perde non lo prende, e si risveglia altrove', async () => {
      const { take, defeat, armed, shown } = visit(id, party(), ['lost']);
      await take();
      expect([defeat.mock.calls.length, armed(), shown()]).toEqual([1, false, true]);
    });
    it('chi vince lo prende, con uno scontro solo', async () => {
      const session = party();
      const { take, fights, armed, shown, said, context } = visit(id, session, ['won']);
      await take();
      expect([fights.length, armed(), shown()]).toEqual([1, true, false]);
      expect(said.slice(-RELIC_SPOTS[id].found.length - 2)).toEqual([['', `${nameOf(id)} ritrova: ${RELICS[id].name}!`], ...RELIC_SPOTS[id].found, ['', RELICS[id].effect]]);
      if (post) { expect(session.defeated.has(post)).toBe(true); expect(context.guards.some((guard) => guard.post.id === post)).toBe(false); }
      // Al ritorno non c'è più niente.
      expect(visit(id, session).shown()).toBe(false);
    });
    it('chi è caduto nello scontro non parla, e nessuno gli risponde', async () => {
      for (const down of IDS) {
        const session = party();
        const { take, said, armed } = visit(id, session, ['won'], () => { session.party.find((hero) => hero.id === down)!.hp = 0; });
        await take();
        expect(armed()).toBe(true);
        expect(said.some(([who]) => who === nameOf(down)), `${down} a terra`).toBe(false);
        const { found } = RELIC_SPOTS[id];
        const cut = found.findIndex(([who]) => who === nameOf(down));
        expect(said.filter((line) => found.includes(line))).toEqual(cut < 0 ? found : found.slice(0, cut));
      }
    });
    it('si raggiunge, su pavimento libero, anche con il guardiano in piedi', () => {
      const grids = gridsOf();
      const world = grids.get(WORLD)!;
      for (let y = 0; y < world.height; y += 1) for (let x = 0; x < world.width; x += 1) if (['barrier', 'lockedDoor'].includes(world.at({ x, y })!)) world.set({ x, y }, 'path');
      const place = { map: mapOf(id), cell: RELIC_SPOTS[id].cell };
      const guard = POSTS.find(({ relic }) => relic === id);
      const seen = walk(grids, { cell: START }, new Set([placeKey(place), ...(guard ? [placeKey(guard)] : [])]));
      expect(['floor', 'ground', 'path']).toContain(grids.get(place.map)!.at(place.cell));
      expect(near(seen, place)).toBe(true);
      if (!guard) return;
      expect(grids.get(guard.map!)!.at(guard.cell)).toBe('floor');
      // Anche da un lato in cui non guarda.
      expect(DIRS.some((d) => d !== guard.facing && seen.has(placeKey({ map: guard.map!, cell: neighbour(guard.cell, d) })))).toBe(true);
    });
  });
  it.each(['axel', 'esau'] as const)('battuta la guardia, l\'oggetto di %s si prende senza un altro scontro', async (id) => {
    const session = party(5);
    const cell = POSTS.find(({ relic }) => relic === id)!.cell;
    // Di fronte alla guardia: nessuna scelta per Ludo, si combatte.
    const { context, take, fights, armed } = visit(id, session, ['won'], undefined, neighbour(cell, 'left'));
    await GUARD.run(cell, context);
    expect([fights, armed()]).toEqual([[{ foe: KEEPERS[id].foe, level: 5 + GUARDIAN_EDGE }], false]);
    await take();
    expect([fights.length, armed()]).toEqual([1, true]);
  });
  it('dopo la Fuga si resta girati verso l\'oggetto, pronti a riprovare', async () => {
    const { context, take } = visit('esau', party(), ['fled'], undefined, neighbour(RELIC_SPOTS.esau.cell, 'down'));
    await take();
    expect(context.members[0]!.facing).toBe('up');
  });
  it('le altre guardie combattono al loro livello di sempre', async () => {
    const post = POSTS.find(({ id }) => id === 'porta-zelota')!;
    const { context, fights } = visit('sigrid', party(9), ['won'], undefined, neighbour(post.cell, post.facing));
    await GUARD.run(post.cell, context);
    expect(fights).toEqual([{ foe: post.foe, level: post.level }]);
  });
});

describe('partite salvate prima', () => {
  const reload = (session: Session): Session => decodeSave(encodeSave({ session, map: WORLD, at: START, facing: 'down', respawnMap: WORLD, respawn: START, savedAt: 1 }), [])!.session;
  it.each(['axel', 'esau'] as const)('chi ha già battuto il custode di %s prende l\'oggetto senza rifare lo scontro', async (id) => {
    const session = party();
    session.defeated.add(KEEPERS[id].post!);
    const { take, fights, armed, context } = visit(id, reload(session));
    expect(context.guards.some(({ post }) => post.relic === id)).toBe(false);
    await take();
    expect([fights, armed()]).toEqual([[], true]);
  });
  it.each(IDS)('chi ha già l\'oggetto di %s lo tiene, e non ne trova un altro', (id) => {
    const session = party();
    arm(session.party.find((hero) => hero.id === id)!);
    const { armed, shown } = visit(id, reload(session));
    expect([armed(), shown()]).toEqual([true, false]);
  });
  it('ciò che hanno preso i goblin non ricompare dove lo si era trovato', () => {
    const session = party();
    arm(session.party.find((hero) => hero.id === 'ludo')!);
    capture(session);
    expect([visit('ludo', session).shown(), visit('axel', session).shown()]).toEqual([false, true]);
  });
});

describe('il biglietto di Graele', () => {
  const DRAWN = new Set([...TEXT_GLYPHS.trim().split('\n').map((line) => line.trim().split(' ')[0]!), ...' àèéìòùÀÈÉÌÒÙ']);
  const names = HEROES.map(({ name }) => name);
  /** Tutti i gruppi possibili con almeno uno in piedi. */
  const groups = Array.from({ length: 15 }, (_, i) => names.filter((_name, bit) => (i + 1) & (1 << bit)));
  it('con tutti in piedi il testo è quello di sempre', () => { expect(wellTalk(names)).toEqual(WELL_NOTE); });
  it('chi è a terra tace, e ciò che c\'è scritto arriva comunque una volta sola', () => {
    for (const standing of groups) {
      const lines = wellTalk(standing);
      for (const [who, text] of lines) {
        expect(['Cantastorie', ...standing], standing.join()).toContain(who);
        expect(text.length, text).toBeLessThanOrEqual(150);
        expect([...text].filter((letter) => !DRAWN.has(letter)), text).toEqual([]);
      }
      const said = lines.map(([, text]) => text).join(' ');
      expect(said.match(/Sono al cimitero/g), standing.join()).toHaveLength(1);
      expect(said.match(/sbiadito/g)).toHaveLength(1);
      expect(lines.find(([, text]) => text.includes('Sono al cimitero'))![0]).toBe(standing.includes('Esau') ? 'Esau' : 'Cantastorie');
    }
  });
  it('non restano risposte a chi non ha parlato', () => {
    const replies: [reply: string, to: string][] = [['È quello che ho detto.', 'Dice: «Sono al'], ['È quello che ho detto.', 'Inutile come'], ['Il generale Graele', 'interesse generale'], ['Ludo, ti prego.', 'Il generale Graele']];
    for (const standing of groups) {
      const said = wellTalk(standing).map(([, text]) => text);
      for (const [reply, to] of replies) {
        const at = said.findIndex((text) => text.includes(reply));
        if (at >= 0) expect(said.slice(0, at).some((text) => text.includes(to)), `${standing.join()}: ${reply}`).toBe(true);
      }
    }
  });
  it('al pozzo si sente solo chi è in piedi, e una volta sola', () => {
    const session = party();
    for (const id of ['esau', 'ludo'] as const) session.party.find((hero) => hero.id === id)!.hp = 0;
    const context = { session, map: { id: WORLD } } as unknown as MapContext;
    expect(wellNote(WELL, context)).toEqual(wellTalk(['Sigrid', 'Axel']));
    expect(wellNote(WELL, context)).toBeUndefined();
  });
});
