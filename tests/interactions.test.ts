import { afterEach, describe, expect, it, vi } from 'vitest';
import { KO_FRAME } from '../src/art/walkers';
import { Grid, type Cell } from '../src/core/grid';
import { createSession } from '../src/core/session';
import { WORLD } from '../src/core/save';
import { BARRACKS, TRAINEES } from '../src/data/barracks';
import { BOOKS } from '../src/data/books';
import { BOSS_IDS, BOSSES } from '../src/data/bosses';
import { CAVE, FIGHTS, PASTOPERLUPI_ROUND, STASH } from '../src/data/cave';
import { CURIOS, TRAIL, TRAIL_SIGNS } from '../src/data/trail';
import { DRAGON, DRAGON_MAP, GATE, HOUSES, LOOT, RELIC_SPOTS, RUNES, SHELVES, SHORTCUTS, WELL, LEDGER_GRAVE } from '../src/data/village';
import { MAPS, spotName } from '../src/data/maps';
import { SUIT } from '../src/data/outfits';
import { BARRIERS, CELLAR_DOOR, ORTICA, ORTICA_MAP, POSTS, PRISONS, SIGNS } from '../src/data/world';
import type { MapContext, Member } from '../src/scenes/map/context';
import { createDirector } from '../src/scenes/map/director';
import { INTERACTIONS, interactionAt } from '../src/scenes/map/interactions';
import { drawParty } from '../src/scenes/map/partyView';
import { placeKey, placesOf, type Place } from './walk';

const cellOf = (key: string): Cell => { const [x, y] = key.split(',').map(Number); return { x: x!, y: y! }; };
/** Una partita appena cominciata, senza immagini: chi risponde non deve averne bisogno. */
function start(id = WORLD): MapContext {
  const session = createSession('ludo');
  const map = MAPS.find((other) => other.id === id)!;
  const here = (thing: { map?: string }) => (thing.map ?? WORLD) === id;
  return {
    session, map, grid: new Grid(map.rows),
    guards: POSTS.filter(here).map((post) => ({ post, cell: post.cell })),
    captives: session.captives.map((id, i) => ({ id, prison: PRISONS[i]! })).filter(({ prison }) => here(prison)),
    relics: Object.entries(RELIC_SPOTS).filter(([, spot]) => here(spot)).map(([id, { cell }]) => ({ id, cell })),
    goblins: id === CAVE.id ? FIGHTS.flatMap(({ id: fight, guards }) => guards.map((guard) => ({ ...guard, fight }))) : [],
    jailer: id === CAVE.id ? { cell: PASTOPERLUPI_ROUND[0] } : undefined,
    curios: id === TRAIL.id ? CURIOS : [],
    trainees: id === BARRACKS ? TRAINEES.map(({ id, round }) => ({ id, cell: round[0]! })) : [],
    chiefs: BOSS_IDS.filter((id) => here(BOSSES[id])).map((id) => ({ id })),
  } as unknown as MapContext;
}
const at = (cell: Cell, context = start()) => interactionAt(cell, context.grid.at(cell), context)?.id;

describe('eventi della mappa', () => {
  it('hanno nomi unici', () => { expect(new Set(INTERACTIONS.map(({ id }) => id)).size).toBe(INTERACTIONS.length); });
  it('su ogni casella interattiva risponde quello giusto', () => {
    const outside = (cells: readonly Cell[]): Place[] => cells.map((cell) => ({ cell }));
    const looted = [...placesOf('crates'), ...placesOf('shelf')].filter(({ map, cell }) => { const name = spotName(map, cell); return name in LOOT || name in SHELVES; });
    expect(looted).toHaveLength(Object.keys(LOOT).length + Object.keys(SHELVES).length);
    const expected: [string, readonly Place[]][] = [
      ['guardia', POSTS], ['prigioniero', PRISONS], ['capo', BOSS_IDS.map((id) => BOSSES[id])], ['novizio', TRAINEES.map(({ round }) => ({ map: BARRACKS, cell: round[0]! }))],
      ['oggetto-personale', Object.values(RELIC_SPOTS)], ['ortica', [{ map: ORTICA_MAP, cell: ORTICA }]],
      ['sbarramento', outside(BARRIERS.flatMap(({ xs, y }) => xs.map((x) => ({ x, y }))))], ['rovi', outside(SHORTCUTS.flatMap(({ cells }) => cells))],
      ['cantina', outside([CELLAR_DOOR])], ['porta-capo', outside(BOSS_IDS.map((id) => BOSSES[id].door))], ['casa-chiusa', outside(HOUSES.map(({ door }) => door))],
      ['porta-di-pietra', outside([GATE])], ['bandecus', [{ map: DRAGON_MAP, cell: DRAGON }]], ['registro', outside([LEDGER_GRAVE])], ['pozzo', outside([WELL])],
      ['goblin', FIGHTS.flatMap(({ guards }) => guards.map(({ cell }) => ({ map: CAVE.id, cell })))], ['carceriere', [{ map: CAVE.id, cell: PASTOPERLUPI_ROUND[0]! }]],
      ['roba', STASH.map((cell) => ({ map: CAVE.id, cell }))], ['oggetto-del-sentiero', CURIOS.map(({ cell }) => ({ map: TRAIL.id, cell }))],
      ['tutina', placesOf('crates').filter(({ map, cell }) => spotName(map, cell) === SUIT.crate)], ['cassa', looted], ['runa', outside(Object.keys(RUNES).map(cellOf))], ['lettura', BOOKS.map(({ map, at: cell }) => ({ map, cell }))], ['descrizione', [...outside(Object.keys(SIGNS).map(cellOf)), ...Object.keys(TRAIL_SIGNS).map((key) => ({ map: TRAIL.id, cell: cellOf(key.split(':')[1]!) }))]],
    ];
    const contexts = new Map(MAPS.map(({ id }) => [id, start(id)]));
    for (const [id, places] of expected) for (const place of places) expect(at(place.cell, contexts.get(place.map ?? WORLD)), placeKey(place)).toBe(id);
    const fires = placesOf('fire').filter(({ map }) => map === WORLD || map === TRAIL.id);
    expect(new Set(fires.map(({ map }) => map)).size).toBe(2);
    for (const { map, cell } of fires) expect(at(cell, contexts.get(map))).toBe('falo');
    expect(new Set([...expected.map(([id]) => id), 'falo'])).toEqual(new Set(INTERACTIONS.map(({ id }) => id)));
  });
  it('dalla parete di una casa non si fruga ciò che sta dentro, e da Nonna Ortica gli scaffali non si toccano', () => {
    for (const name of [...Object.keys(LOOT), ...Object.keys(SHELVES)]) if (new Grid(MAPS[0]!.rows).at(cellOf(name)) === 'roof') expect(at(cellOf(name)), name).toBeUndefined();
    for (const { cell } of [...placesOf('shelf', ORTICA_MAP), ...placesOf('crates', ORTICA_MAP)]) expect(at(cell, start(ORTICA_MAP))).toBeUndefined();
  });
  it('terra, alberi e il fuori mappa non rispondono', () => {
    for (const cell of [{ x: 47, y: 24 }, { x: 0, y: 0 }, { x: -1, y: 5 }]) expect(at(cell)).toBeUndefined();
  });
  it('ciò che è già successo lascia il posto a ciò che c\'è sotto', () => {
    const context = start();
    context.session.ledger = true;
    expect(at(LEDGER_GRAVE, context)).toBe('descrizione');
    context.guards = [];
    expect(at(POSTS[0]!.cell, context)).toBeUndefined();
    const door = HOUSES[0]!.door;
    context.grid.set(door, 'door');
    expect(at(door, context)).toBeUndefined();
  });
});

describe('dissolvenza', () => {
  it('se è già buio non ricomincia: la mappa non deve riapparire', async () => {
    const fadeOut = vi.fn();
    const camera = { fadeOut, fadeEffect: { direction: false, isComplete: true, isRunning: false } };
    const scene = { cameras: { main: camera }, time: { delayedCall: (_ms: number, done: () => void) => { done(); } } };
    const director = createDirector(scene as never, () => [], () => true);
    await director.fadeOut();
    camera.fadeEffect.direction = true;
    await director.fadeOut();
    Object.assign(camera.fadeEffect, { isComplete: false, isRunning: true });
    await director.fadeOut();
    expect(fadeOut).toHaveBeenCalledTimes(1);
  });
});

describe('saltello e a terra per scena', () => {
  afterEach(() => { vi.unstubAllGlobals(); });
  const cell = { x: 2, y: 3 };
  const member = (extra: Partial<Member> = {}) => ({ id: 'ludo', from: cell, to: cell, facing: 'down', ...extra }) as Member;
  /** Le animazioni finiscono subito, dopo aver annotato chi parte e quando. */
  function hopping(members: Member[], calm: boolean) {
    vi.stubGlobal('window', { matchMedia: () => ({ matches: calm }) });
    const tweens: { targets: Member; delay: number; repeat: number; onComplete(): void }[] = []; const waits: number[] = [];
    const scene = { tweens: { add: (config: typeof tweens[number]) => { tweens.push(config); config.targets.lift = 3; config.onComplete(); } }, time: { delayedCall: (ms: number, done: () => void) => { waits.push(ms); done(); } } };
    return { director: createDirector(scene as never, () => members, ({ down }) => !down), tweens, waits };
  }
  it('salta solo chi è in piedi, uno dopo l\'altro, e torna a terra', async () => {
    const members = [member(), member({ down: true }), member()];
    const { director, tweens } = hopping(members, false);
    await director.hop(2);
    expect(tweens.map(({ targets }) => targets)).toEqual([members[0], members[2]]);
    expect(tweens[1]!.delay).toBeGreaterThan(tweens[0]!.delay);
    expect(tweens[0]!.repeat).toBe(1);
    expect(members.map(({ lift }) => lift ?? 0)).toEqual([0, 0, 0]);
  });
  it('col movimento ridotto resta solo la pausa, e senza nessuno in piedi non si aspetta', async () => {
    const calm = hopping([member()], true);
    await calm.director.hop();
    expect([calm.tweens.length, calm.waits.length]).toEqual([0, 1]);
    const none = hopping([member({ down: true })], false);
    await none.director.hop();
    expect([none.tweens.length, none.waits.length]).toEqual([0, 0]);
  });
  it('col movimento ridotto lo schermo non trema e non lampeggia', () => {
    for (const calm of [false, true]) {
      vi.stubGlobal('window', { matchMedia: () => ({ matches: calm }) });
      const shake = vi.fn(); const flash = vi.fn();
      const director = createDirector({ cameras: { main: { shake, flash } } } as never, () => [], () => true);
      director.shake(900);
      director.flash(700, 143, 174, 90);
      for (const effect of [shake, flash]) expect(effect).toHaveBeenCalledTimes(calm ? 0 : 1);
    }
  });
  it('`lift` alza il disegno e `down` lo stende, senza toccare i PF', () => {
    const seen: { y: number; frame: number }[] = [];
    const sprite = () => { const s = { y: 0, frame: 0 }; seen.push(s); const self = { setPosition(_x: number, y: number) { s.y = y; return self; }, setFrame(f: number) { s.frame = f; return self; }, setDepth() { return self; } }; return self as never; };
    const party = [{ hp: 9 }, { hp: 9 }] as never;
    drawParty([member({ sprite: sprite(), lift: 6 }), member({ sprite: sprite(), down: true })], party, undefined, 0);
    expect(seen[1]!.y - seen[0]!.y).toBe(6);
    expect([seen[0]!.frame === KO_FRAME, seen[1]!.frame === KO_FRAME]).toEqual([false, true]);
  });
});
