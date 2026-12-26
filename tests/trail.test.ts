import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Direction } from '../src/core/grid';
import { decodeSave, encodeSave, WORLD } from '../src/core/save';
import { createSession, freeCaptive, regroup, type Session } from '../src/core/session';
import { HEROES, type HeroId } from '../src/data/heroes';
import { canStand, FOOTPRINTS, mapById, spotName } from '../src/data/maps';
import { neighbour } from '../src/core/grid';
import { TOWER_ROW } from '../src/data/cutscenes';
import { CURIOS, LIGHT_ROW, TRAIL, TRAIL_ENTRY, TRAIL_PLACES } from '../src/data/trail';
import { START } from '../src/data/world';
import { amuletScene, curioLines, pageLines, VISIONS, voiceScene } from '../src/data/trailLines';
import type { Curio, MapContext } from '../src/scenes/map/context';
import { CURIO, onTrailWithoutPage, THROWN, trailStep, turnAway, watchLeader } from '../src/scenes/map/trail';

vi.mock('../src/scenes/MapProps', () => ({ placeImage: (_scene: unknown, texture: string) => ({ texture, destroy() {} }) }));
const { createCast } = await import('../src/scenes/map/cast');
const { canResume } = await import('../src/scenes/map/doors');

const IDS = HEROES.map(({ id }) => id);
const team = (leader: HeroId, page = true): Session => { const s = createSession(leader); for (const id of [...s.captives]) freeCaptive(s, id); if (page) s.opened.add('ultima-pagina'); return s; };
const text = (lines: readonly (readonly [string, string])[]) => lines.map(([, line]) => line);

/** Il sentiero senza schermo: annota nell'ordine ciò che succede. */
function stageFor(session: Session) {
  const log: string[] = [];
  const members = session.party.map(({ id }) => ({ id, from: TRAIL_ENTRY, to: TRAIL_ENTRY, facing: 'up' as Direction, sprite: { x: 0 } }));
  const note = (name: string) => async () => { log.push(name); };
  const curios = createCast(undefined as never, session, TRAIL.id).curios.map((curio) => ({ ...curio, sprite: { x: 0, y: 0, frame: 0, setFrame(f: number) { (this as { frame: number }).frame = f; return this; }, destroy() { log.push('tolto'); } } as unknown as Curio['sprite'] }));
  const context = {
    session, map: TRAIL, members, curios,
    director: { fadeIn: note('luce'), fadeOut: note('buio'), pause: async () => {}, flash: () => { log.push('lampo'); }, hop: async () => { log.push(`salto ${members.map(({ facing }) => facing).join()}`); } },
    talk: async (lines: readonly (readonly [string, string])[]) => { log.push(...text(lines)); },
    tween: note('volo'), film: note('torre'),
    travel: async ({ map, cell, facing }: { map: string; cell: { x: number; y: number }; facing: Direction }) => { log.push(`viaggio ${map}:${cell.x},${cell.y}`); for (const m of members) Object.assign(m, { from: cell, to: cell, facing }); },
  };
  return { context: context as unknown as MapContext, log, members };
}
const calm = (reduced: boolean) => vi.stubGlobal('window', { matchMedia: () => ({ matches: reduced }) });
beforeEach(() => { calm(false); });
afterEach(() => { vi.unstubAllGlobals(); });

describe('la voce sul sentiero', () => {
  it('riguarda solo chi arriva senza la pagina', () => {
    const [without, withPage] = [team('axel', false), team('axel')];
    expect([without, withPage].map((session) => onTrailWithoutPage({ map: TRAIL, session }))).toEqual([true, false]);
    for (const id of [WORLD, 'torre', 'caverna']) expect(onTrailWithoutPage({ map: mapById(id)!, session: without })).toBe(false);
  });
  it('la prima volta chiama, poi rimanda alla Porta di Pietra; la seconda taglia corto', async () => {
    const session = team('ludo', false);
    for (const again of [false, true]) {
      const { context, log, members } = stageFor(session);
      let places: string[] = [];
      const { talk } = context;
      context.talk = async (lines) => { places = members.map(({ to }) => `${to.x},${to.y}`); await talk(lines); };
      await turnAway(context);
      const { before, after } = voiceScene(again);
      expect(log.filter((entry) => !entry.startsWith('salto'))).toEqual(['luce', ...text(before), ...text(after), 'viaggio mondo:47,13']);
      const hops = log.filter((entry) => entry.startsWith('salto'));
      expect(hops.length).toBeGreaterThan(0);
      // Ognuno guarda da una parte diversa, e nessuno sta sopra un altro.
      for (const hop of hops) expect(new Set(hop.slice(6).split(',')).size).toBe(4);
      expect(places).toEqual(TRAIL_PLACES.map(({ x, y }) => `${x},${y}`));
      expect(session.opened.has('voce-sentiero')).toBe(true);
      expect(members.map(({ facing }) => facing)).toEqual(['down', 'down', 'down', 'down']);
    }
    expect(voiceScene(true).after).not.toEqual(voiceScene(false).after);
  });
  it('funziona con un eroe solo e con uno a terra', async () => {
    const alone = stageFor(createSession('esau'));
    await turnAway(alone.context);
    expect(alone.log.at(-1)).toBe('viaggio mondo:47,13');
    const session = team('axel', false);
    session.party[2]!.hp = 0;
    const hurt = stageFor(session);
    await turnAway(hurt.context);
    expect(hurt.log.at(-1)).toBe('viaggio mondo:47,13');
    expect(session.party[2]!.hp).toBe(0);
  });
});

describe('la pagina alla luce', () => {
  it('si guarda una volta sola, salendo', async () => {
    const session = team('sigrid');
    const { context, log, members } = stageFor(session);
    const at = { x: 15, y: LIGHT_ROW };
    members[0]!.facing = 'down';
    expect(trailStep(at, context)).toBeUndefined();
    members[0]!.facing = 'up';
    expect(trailStep({ x: 15, y: LIGHT_ROW + 1 }, context)).toBeUndefined();
    await trailStep(at, context)!();
    expect(log).toEqual(text(pageLines(session.party)));
    expect(trailStep(at, context)).toBeUndefined();
    const back = decodeSave(encodeSave({ session, map: TRAIL.id, at, facing: 'up', respawnMap: 'ortica', respawn: { x: 1, y: 1 }, savedAt: 0 }), FOOTPRINTS)!;
    expect([back.map, back.at]).toEqual([TRAIL.id, at]);
    expect(trailStep(at, stageFor(back.session).context)).toBeUndefined();
  });
  it('non altrove, e non a chi l\'ha già mostrata a Bandecus', () => {
    const { context } = stageFor(team('ludo'));
    expect(trailStep({ x: 15, y: LIGHT_ROW }, { ...context, map: mapById('torre')! } as MapContext)).toBeUndefined();
    const known = team('ludo');
    known.opened.add('pagina-rivelata');
    expect(trailStep({ x: 15, y: LIGHT_ROW }, stageFor(known).context)).toBeUndefined();
  });
});

describe('la torre vista da sotto', () => {
  it('si guarda una volta sola, salendo, anche dopo un salvataggio', async () => {
    const session = team('axel');
    const { context, log, members } = stageFor(session);
    const at = { x: 17, y: TOWER_ROW };
    members[0]!.facing = 'down';
    expect(trailStep(at, context)).toBeUndefined();
    members[0]!.facing = 'up';
    await trailStep(at, context)!();
    expect(log).toEqual(['torre']);
    expect(trailStep(at, context)).toBeUndefined();
    const back = decodeSave(encodeSave({ session, map: TRAIL.id, at, facing: 'up', respawnMap: 'ortica', respawn: { x: 1, y: 1 }, savedAt: 0 }), FOOTPRINTS)!;
    expect(trailStep(at, stageFor(back.session).context)).toBeUndefined();
  });
});

describe('gli oggetti del sentiero', () => {
  it('si guardano quante volte si vuole e restano dove sono', async () => {
    const session = team('esau');
    const { context, log } = stageFor(session);
    for (const { id, cell } of CURIOS) {
      if (id === 'amuleto') continue;
      for (let i = 0; i < 2; i += 1) { log.length = 0; await CURIO.run(cell, context); expect(log).toEqual(text(curioLines(id, session.party))); }
    }
    expect(context.curios).toHaveLength(5);
    expect(session.bag).toEqual(team('esau').bag);
  });
  it.each(IDS)('l\'amuleto con %s alla guida: la sua visione al buio, poi sparisce per sempre', async (id) => {
    const session = team(id);
    const { context, log } = stageFor(session);
    const { cell } = CURIOS.find((curio) => curio.id === 'amuleto')!;
    const { before, after } = amuletScene(session.party);
    await CURIO.run(cell, context);
    expect(log.slice(0, 5)).toEqual([...text(before), 'lampo', 'buio', VISIONS[id], 'luce']);
    expect(log.filter((entry) => text(after).includes(entry))).toEqual(text(after));
    expect(log.indexOf('tolto')).toBeGreaterThan(log.indexOf(text(after)[1]!));
    expect(session.opened.has(THROWN)).toBe(true);
    expect(CURIO.matches(cell, 'ground', context)).toBe(false);
    // Neanche dopo un salvataggio.
    const back = decodeSave(encodeSave({ session, map: TRAIL.id, at: TRAIL_ENTRY, facing: 'up', respawnMap: 'ortica', respawn: { x: 1, y: 1 }, savedAt: 0 }))!;
    expect(createCast(undefined as never, back.session, TRAIL.id).curios.map((curio) => curio.id)).toEqual(['mantello', 'insegna', 'lancia', 'zampa']);
  });
  it('se chi guida è a terra guarda chi ne fa le veci, e col movimento ridotto non lampeggia', async () => {
    calm(true);
    const session = team('axel');
    session.party[0]!.hp = 0;
    regroup(session);
    const second = session.party[0]!.id;
    expect(second).not.toBe('axel');
    const { context, log } = stageFor(session);
    await CURIO.run(CURIOS.find((curio) => curio.id === 'amuleto')!.cell, context);
    expect(log).toContain(VISIONS[second]);
    expect(log).not.toContain('lampo');
  });
  it('l\'occhio segue chi guida', () => {
    const { context, members } = stageFor(team('ludo'));
    const { sprite } = context.curios.find(({ id }) => id === 'amuleto')! as unknown as { sprite: { frame: number } };
    const seen = [-20, 0, 20].map((x) => { members[0]!.sprite.x = x; watchLeader(context); return sprite.frame; });
    expect(seen).toEqual([1, 0, 2]);
  });
  it('fuori dal sentiero non ce ne sono, e il falò in cima è quello del vecchio cortile', () => {
    expect(createCast(undefined as never, createSession('ludo'), 'torre').curios).toEqual([]);
    expect(spotName(TRAIL.id, { x: 21, y: 14 })).toBe('51,9');
    expect(TRAIL.rows[14]![21]).toBe('f');
  });
});

describe('chi aveva salvato sul sentiero quando la strada era un\'altra', () => {
  const saved = (at: { x: number; y: number }, respawn: { x: number; y: number }) =>
    decodeSave(encodeSave({ session: team('axel'), map: TRAIL.id, at, facing: 'up', respawnMap: TRAIL.id, respawn, savedAt: 0 }), FOOTPRINTS)!;
  /** Dove si riprende: lo stesso ordine di `MapScene.create`, senza schermo. */
  const resumed = ({ map, at, respawnMap, respawn }: ReturnType<typeof saved>) => {
    const rest = canStand(respawnMap, respawn) ? { map: respawnMap, cell: respawn } : { map: WORLD, cell: START };
    return canResume(map, at, new Set()) ? { map, cell: at } : rest;
  };
  /** Si può fare almeno un passo, senza finire addosso a un oggetto. */
  const free = (map: string, cell: { x: number; y: number }) => (['up', 'down', 'left', 'right'] as const).some((way) => {
    const next = neighbour(cell, way);
    return canStand(map, next) && !(map === TRAIL.id && CURIOS.some(({ cell: { x, y } }) => x === next.x && y === next.y));
  });
  it('riprende sempre da un punto da cui si cammina, in qualunque casella avesse salvato o riposato', () => {
    for (let y = 0; y < TRAIL.rows.length; y += 1) for (let x = 0; x < TRAIL.rows[0]!.length; x += 1) {
      const now = resumed(saved({ x, y }, { x, y }));
      expect(canStand(now.map, now.cell), `${x},${y}`).toBe(true);
      expect(free(now.map, now.cell), `${x},${y}`).toBe(true);
      expect(now.map, `${x},${y}`).toBe(canStand(TRAIL.id, { x, y }) ? TRAIL.id : WORLD);
    }
  });
  it('chi sta dove oggi c\'è un oggetto ne esce con un passo', () => {
    for (const { cell } of CURIOS) expect(free(TRAIL.id, cell)).toBe(true);
  });
});
