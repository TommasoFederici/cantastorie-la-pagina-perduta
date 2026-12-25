import { describe, expect, it } from 'vitest';
import { Grid, type Cell } from '../src/core/grid';
import { createSession } from '../src/core/session';
import { WORLD } from '../src/core/save';
import { BOSS_IDS, BOSSES, LEDGER_VAT } from '../src/data/bosses';
import { CAVE, FIGHTS, PASTOPERLUPI_ROUND, STASH } from '../src/data/cave';
import { DRAGON, DRAGON_MAP, GATE, HOUSES, LOOT, RELIC_SPOTS, RUNES, SHELVES, SHORTCUTS, WELL } from '../src/data/village';
import { MAPS, spotName } from '../src/data/maps';
import { SUIT } from '../src/data/outfits';
import { BARRIERS, CELLAR_DOOR, ORTICA, ORTICA_MAP, POSTS, PRISONS, SIGNS } from '../src/data/world';
import type { MapContext } from '../src/scenes/map/context';
import { INTERACTIONS, interactionAt } from '../src/scenes/map/interactions';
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
      ['guardia', POSTS], ['prigioniero', PRISONS], ['capo', BOSS_IDS.map((id) => BOSSES[id])],
      ['oggetto-personale', Object.values(RELIC_SPOTS)], ['ortica', [{ map: ORTICA_MAP, cell: ORTICA }]],
      ['sbarramento', outside(BARRIERS.flatMap(({ xs, y }) => xs.map((x) => ({ x, y }))))], ['rovi', outside(SHORTCUTS.flatMap(({ cells }) => cells))],
      ['cantina', outside([CELLAR_DOOR])], ['porta-capo', outside(BOSS_IDS.map((id) => BOSSES[id].door))], ['casa-chiusa', outside(HOUSES.map(({ door }) => door))],
      ['porta-di-pietra', outside([GATE])], ['bandecus', [{ map: DRAGON_MAP, cell: DRAGON }]], ['registro', outside([LEDGER_VAT])], ['pozzo', outside([WELL])],
      ['goblin', FIGHTS.flatMap(({ guards }) => guards.map(({ cell }) => ({ map: CAVE.id, cell })))], ['carceriere', [{ map: CAVE.id, cell: PASTOPERLUPI_ROUND[0]! }]],
      ['roba', STASH.map((cell) => ({ map: CAVE.id, cell }))], ['portone', outside([{ x: 47, y: 6 }, { x: 48, y: 6 }])],
      ['tutina', placesOf('crates').filter(({ map, cell }) => spotName(map, cell) === SUIT.crate)], ['cassa', looted], ['runa', outside(Object.keys(RUNES).map(cellOf))], ['descrizione', outside(Object.keys(SIGNS).map(cellOf))],
    ];
    const context = start();
    const contexts = new Map(MAPS.map(({ id }) => [id, start(id)]));
    for (const [id, places] of expected) for (const place of places) expect(at(place.cell, contexts.get(place.map ?? WORLD)), placeKey(place)).toBe(id);
    const fires: Cell[] = [];
    for (let y = 0; y < context.grid.height; y += 1) for (let x = 0; x < context.grid.width; x += 1) if (context.grid.at({ x, y }) === 'fire') fires.push({ x, y });
    expect(fires.length).toBeGreaterThan(0);
    for (const cell of fires) expect(at(cell, context)).toBe('falo');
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
    expect(at(LEDGER_VAT, context)).toBe('descrizione');
    context.guards = [];
    expect(at(POSTS[0]!.cell, context)).toBeUndefined();
    const door = HOUSES[0]!.door;
    context.grid.set(door, 'door');
    expect(at(door, context)).toBeUndefined();
  });
});
