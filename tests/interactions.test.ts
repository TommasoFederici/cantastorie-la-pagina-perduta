import { describe, expect, it } from 'vitest';
import { Grid, type Cell } from '../src/core/grid';
import { createSession } from '../src/core/session';
import { BOSS_IDS, BOSSES, LEDGER_VAT } from '../src/data/bosses';
import { DRAGON, GATE, HOUSES, LOOT, RELIC_SPOTS, RUNES, SHELVES, SHORTCUTS, WELL } from '../src/data/village';
import { MAPS } from '../src/data/maps';
import { BARRIERS, CELLAR_DOOR, ORTICA, POSTS, PRISONS, SIGNS, WORLD_MAP } from '../src/data/world';
import type { MapContext } from '../src/scenes/map/context';
import { INTERACTIONS, interactionAt } from '../src/scenes/map/interactions';

const cellOf = (key: string): Cell => { const [x, y] = key.split(',').map(Number); return { x: x!, y: y! }; };
/** Una partita appena cominciata, senza immagini: chi risponde non deve averne bisogno. */
function start(): MapContext {
  const session = createSession('ludo');
  return {
    session, map: MAPS[0], grid: new Grid(WORLD_MAP),
    guards: POSTS.map((post) => ({ post, cell: post.cell })),
    captives: session.captives.map((id, i) => ({ id, prison: PRISONS[i] })),
    relics: Object.entries(RELIC_SPOTS).map(([id, { cell }]) => ({ id, cell })),
    chiefs: BOSS_IDS.map((id) => ({ id })),
  } as unknown as MapContext;
}
const at = (cell: Cell, context = start()) => interactionAt(cell, context.grid.at(cell), context)?.id;

describe('eventi della mappa', () => {
  it('hanno nomi unici', () => { expect(new Set(INTERACTIONS.map(({ id }) => id)).size).toBe(INTERACTIONS.length); });
  it('su ogni casella interattiva risponde quello giusto', () => {
    const expected: [string, readonly Cell[]][] = [
      ['guardia', POSTS.map(({ cell }) => cell)], ['prigioniero', PRISONS.map(({ cell }) => cell)], ['capo', BOSS_IDS.map((id) => BOSSES[id].cell)],
      ['oggetto-personale', Object.values(RELIC_SPOTS).map(({ cell }) => cell)], ['ortica', [ORTICA]],
      ['sbarramento', BARRIERS.flatMap(({ xs, y }) => xs.map((x) => ({ x, y })))], ['rovi', SHORTCUTS.flatMap(({ cells }) => cells)],
      ['cantina', [CELLAR_DOOR]], ['porta-capo', BOSS_IDS.map((id) => BOSSES[id].door)], ['casa-chiusa', HOUSES.map(({ door }) => door)],
      ['porta-di-pietra', [GATE]], ['bandecus', [DRAGON]], ['registro', [LEDGER_VAT]], ['pozzo', [WELL]],
      ['cassa', [...Object.keys(LOOT), ...Object.keys(SHELVES)].map(cellOf)], ['runa', Object.keys(RUNES).map(cellOf)], ['descrizione', Object.keys(SIGNS).map(cellOf)],
    ];
    const context = start();
    for (const [id, cells] of expected) for (const cell of cells) expect(at(cell, context), `${cell.x},${cell.y}`).toBe(id);
    const fires: Cell[] = [];
    for (let y = 0; y < context.grid.height; y += 1) for (let x = 0; x < context.grid.width; x += 1) if (context.grid.at({ x, y }) === 'fire') fires.push({ x, y });
    expect(fires.length).toBeGreaterThan(0);
    for (const cell of fires) expect(at(cell, context)).toBe('falo');
    expect(new Set([...expected.map(([id]) => id), 'falo'])).toEqual(new Set(INTERACTIONS.map(({ id }) => id)));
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
    context.grid.set(door, 'floor');
    expect(at(door, context)).toBeUndefined();
  });
});
