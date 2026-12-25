import { describe, expect, it } from 'vitest';
import { DELTA, Grid, neighbour, type Cell, type Direction, type TileKind } from '../src/core/grid';
import { WORLD } from '../src/core/save';
import { createRng } from '../src/core/rng';
import { BOSS_IDS, BOSSES, LEDGER_VAT } from '../src/data/bosses';
import type { FoeId } from '../src/data/creatures';
import { BUILDINGS, INTERIORS, MAPS, spotName } from '../src/data/maps';
import { DRAGON, DRAGON_MAP, GATE, GATEWAY, HOUSES, LOOT, RELIC_SPOTS, RUNES, SHELVES, SHORTCUTS, VILLAGE_MAP, VILLAGE_POSTS, WELL } from '../src/data/village';
import { BARRIERS, CELLAR_DOOR, ORTICA, ORTICA_DOOR, ORTICA_MAP, POSTS, PRISONS, SIGNS, START, WORLD_MAP } from '../src/data/world';
import { ZONES, zoneAt } from '../src/data/zones';
import { checkMaps } from '../src/engine/maps';
import { plain, winRate } from './simulator';
import { cellKey, cellOf, DIRS, gridsOf, mapOf, near, placeKey, placesOf, walk, type Grids, type Place } from './walk';

const OPPOSITE: Record<Direction, Direction> = { up: 'down', down: 'up', left: 'right', right: 'left' };
const relics = Object.entries(RELIC_SPOTS);
const doors = BOSS_IDS.map((id) => BOSSES[id].door);
/** La torre: fuori il cortile, dentro la sua mappa. */
const inTower = (cell: Cell, map: string = WORLD) => map === 'torre' || zoneAt(cell, map)?.id === 'cortile';
const out = (cell: Cell): string => placeKey({ cell });
/** Dove si fruga una cassa, dal nome con cui si salva: su ogni mappa. */
const holders = [...placesOf('crates'), ...placesOf('shelf')];
const holderOf = (name: string): Place => holders.find(({ map, cell }) => spotName(map, cell) === name)!;
const respawnOrtica: Place = { map: ORTICA_MAP, cell: ORTICA_DOOR };
const ortica: Place = { map: ORTICA_MAP, cell: ORTICA };

/** Il mondo con prologo finito: tronchi e cantina aperti, rovi chiusi. A richiesta, anche le stanze dei capi e la Porta di Pietra; oppure con le case chiuse. */
function openWorld({ bosses = false, gate = false, houses = true } = {}): Grids {
  const grids = gridsOf();
  const grid = grids.get(WORLD)!;
  for (const { xs, y } of BARRIERS) for (const x of xs) grid.set({ x, y }, 'path');
  grid.set(CELLAR_DOOR, 'door');
  if (bosses) for (const door of doors) grid.set(door, 'door');
  if (houses) for (const { door } of HOUSES) grid.set(door, 'door');
  if (gate) for (const cell of GATEWAY) grid.set(cell, 'path');
  return grids;
}
const reach = (grids: Grids, blocked?: ReadonlySet<string>) => walk(grids, { cell: START }, blocked);
const cellsOf = (kind: TileKind, inVillage = false): string[] => placesOf(kind, WORLD).map(({ cell }) => cell).filter(({ y }) => !inVillage || y < VILLAGE_MAP.length).map(cellKey).sort();

describe('villaggio', () => {
  // Nonna Ortica e gli oggetti non ancora presi occupano la loro casella per sempre: niente deve dipendere da loro.
  const fixed = new Set([placeKey(ortica), ...relics.map(([, spot]) => placeKey(spot))]);
  const seen = reach(openWorld(), fixed);

  it('è chiuso finché i tronchi a nord non si spostano', () => {
    const grids = openWorld();
    const north = BARRIERS.find(({ id }) => id === 'tronchi-villaggio')!;
    for (const x of north.xs) grids.get(WORLD)!.set({ x, y: north.y }, 'barrier');
    const south = reach(grids);
    expect([...south].filter((k) => mapOf(k) === WORLD).every((k) => cellOf(k).y > north.y)).toBe(true);
    expect([...new Set([...south].map(mapOf))].sort()).toEqual(['cantina', WORLD, ORTICA_MAP]);
    expect(near(south, { cell: { x: north.xs[0], y: north.y } })).toBe(true);
  });
  it('ogni zona tranne la Torre si raggiunge senza tagliare i rovi', () => {
    const visited = new Set([...seen].map((k) => zoneAt(cellOf(k), mapOf(k))?.id));
    const closed = ['torre', 'cortile', ...BOSS_IDS.map((id) => BOSSES[id].map)];
    for (const { id } of ZONES) expect(visited.has(id), id).toBe(!closed.includes(id));
  });
  it('si raggiungono oggetti personali, casse, cartelli, porte dei capi e Nonna Ortica', () => {
    const goals = [...relics.map(([, spot]) => spot), ortica, ...[LOOT, SHELVES].flatMap((table) => Object.keys(table).map(holderOf)),
      ...[LEDGER_VAT, ...doors, ...cellsOf('fire', true).map(cellOf), ...[RUNES, SIGNS].flatMap((table) => Object.keys(table).map(cellOf))].map((cell): Place => ({ cell }))]
      .filter(({ map, cell }) => !inTower(cell, map));
    for (const goal of goals) expect(near(seen, goal), placeKey(goal)).toBe(true);
    expect(seen.has(placeKey(respawnOrtica))).toBe(true);
  });
  it('le guardie si possono affrontare una a una, senza vicoli ciechi', () => {
    const grids = openWorld();
    const left = new Map(POSTS.map((post) => [placeKey(post), post]));
    for (let found = true; found;) {
      found = false;
      const now = reach(grids, new Set([...fixed, ...left.keys()]));
      for (const [key, post] of [...left]) if (near(now, post)) { left.delete(key); found = true; }
    }
    expect([...left.keys()]).toEqual([]);
  });
  it('la Porta di Pietra si vede e si tocca da sud, ma non si passa', () => {
    const gates = cellsOf('gate');
    expect(gates).toHaveLength(12);
    expect(gates).toContain(cellKey(GATE));
    expect(near(seen, { cell: { x: GATE.x + 2, y: GATE.y } })).toBe(true);
    const cleared = openWorld({ bosses: true });
    for (const { cells } of SHORTCUTS) for (const cell of cells) cleared.get(WORLD)!.set(cell, 'path');
    for (const k of reach(cleared)) expect(inTower(cellOf(k), mapOf(k)), k).toBe(false);
  });
  it('dietro ogni porta c\'è il suo capo, e solo aprendola lo si raggiunge', () => {
    const grids = openWorld({ bosses: true });
    const open = reach(grids, fixed);
    for (const id of BOSS_IDS) {
      const boss = BOSSES[id];
      expect(grids.get(boss.map!)!.isWalkable(boss.cell), id).toBe(true);
      expect(near(seen, boss), `${id}, porta chiusa`).toBe(false);
      expect(near(open, boss), `${id}, porta aperta`).toBe(true);
      const only = openWorld();
      only.get(WORLD)!.set(boss.door, 'door');
      expect(near(reach(only, fixed), boss), `${id}, solo la sua porta`).toBe(true);
    }
  });
  it('con la Porta di Pietra aperta si raggiunge tutta la Torre, fino a Bandecus', () => {
    const grids = openWorld({ gate: true });
    const grid = grids.get(WORLD)!;
    const open = walk(grids, { cell: START }, fixed, new Set(['ultima-pagina']));
    expect(reach(grids, fixed).has(placeKey({ map: 'torre', cell: { x: 17, y: 14 } })), 'senza l\'ultima pagina').toBe(false);
    const left = cellsOf('gate').filter((k) => grid.at(cellOf(k)) === 'gate');
    expect(left).toHaveLength(4);
    for (const k of left) expect(open.has(out(cellOf(k))), k).toBe(false);
    for (const cell of GATEWAY) expect(open.has(out(cell)), cellKey(cell)).toBe(true);
    const chests = ['34,2', '61,2'].map(holderOf);
    const fires = cellsOf('fire', true).map(cellOf).filter((cell) => inTower(cell));
    const signs = Object.keys(SIGNS).map(cellOf).filter((cell) => inTower(cell));
    expect([chests.map(({ map }) => map), fires.length, signs.length]).toEqual([['torre', 'torre'], 1, 1]);
    for (const goal of [...chests, ...[...fires, ...signs].map((cell): Place => ({ cell }))]) expect(near(open, goal), placeKey(goal)).toBe(true);
    // Nessun angolo della Torre resta isolato, né fuori né dentro.
    for (let y = 0; y <= 10; y += 1) for (let x = 31; x <= 66; x += 1) if (grid.isWalkable({ x, y }) && inTower({ x, y })) expect(open.has(out({ x, y })), `${x},${y}`).toBe(true);
    const inside = grids.get('torre')!;
    for (let y = 0; y < inside.height; y += 1) for (let x = 0; x < inside.width; x += 1) if (inside.isWalkable({ x, y })) expect(open.has(placeKey({ map: 'torre', cell: { x, y } })), `torre ${x},${y}`).toBe(true);
    const body = [0, 1].flatMap((up) => [0, 1, 2, 3].map((side) => `${DRAGON.x + side},${DRAGON.y - up}`));
    expect(placesOf('dragon').map(({ map, cell }) => `${map}:${cellKey(cell)}`).sort()).toEqual(body.map((k) => `${DRAGON_MAP}:${k}`).sort());
    for (let side = 0; side < 4; side += 1) expect(open.has(placeKey({ map: DRAGON_MAP, cell: { x: DRAGON.x + side, y: DRAGON.y + 1 } }))).toBe(true);
  });
  it('il registro è nel terzo tino della fila, vicino al cartello', () => {
    const row = cellsOf('vat').map(cellOf).filter(({ x, y }) => y === LEDGER_VAT.y && x > 75).sort((a, b) => a.x - b.x);
    expect(row[2]).toEqual(LEDGER_VAT);
    expect(new Grid(WORLD_MAP).at(WELL)).toBe('well');
    expect(cellsOf('doubleGrave'), 'una sola lapide doppia, di due caselle').toEqual(['5,2', '6,2']);
  });
  it('ogni scorciatoia unisce due luoghi già raggiungibili e si taglia dal lato giusto', () => {
    expect(SHORTCUTS.flatMap(({ cells }) => cells.map(cellKey)).sort()).toEqual(cellsOf('bramble'));
    for (const { id, cells, push } of SHORTCUTS) {
      const from = cells.filter((cell) => seen.has(out(neighbour(cell, OPPOSITE[push]))));
      const beyond = cells.filter((cell) => seen.has(out(neighbour(cell, push))));
      expect(from.length, `${id}, lato da cui si taglia`).toBeGreaterThan(0);
      expect(beyond.length, `${id}, lato opposto`).toBeGreaterThan(0);
      // Una fila sola, perpendicolare alla spinta: si attraversa in un passo.
      const axis = DELTA[push].x ? 'x' : 'y';
      expect(new Set(cells.map((cell) => cell[axis])).size, id).toBe(1);
    }
  });
  it('cartelli, casse e porte dei capi coincidono con la mappa', () => {
    expect(Object.keys(SIGNS).sort()).toEqual(cellsOf('sign'));
    expect([...doors, ...HOUSES.map(({ door }) => door)].map(cellKey).sort()).toEqual(cellsOf('lockedDoor', true));
    expect(Object.keys(RUNES).sort()).toEqual(cellsOf('rune'));
    expect(cellsOf('fire', true)).toHaveLength(4);
    // Ognuna ha un posto solo, del tipo giusto.
    const names = (kind: TileKind) => placesOf(kind).map(({ map, cell }) => spotName(map, cell));
    for (const k of Object.keys(SHELVES)) expect(names('shelf').filter((name) => name === k), k).toHaveLength(1);
    for (const k of Object.keys(LOOT)) expect(names('crates').filter((name) => name === k), k).toHaveLength(1);
  });
  it('ogni guardia si raggiunge da un lato in cui non guarda', () => {
    const now = reach(openWorld(), new Set([...fixed, ...POSTS.map(placeKey)]));
    for (const { id, map, cell, facing } of VILLAGE_POSTS) expect(DIRS.some((d) => d !== facing && now.has(placeKey({ map, cell: neighbour(cell, d) }))), id).toBe(true);
  });
  it('le case chiuse nascondono solo la loro cassa, e la chiave sta fuori', () => {
    const shut = openWorld({ houses: false });
    const outside = reach(shut, fixed);
    expect(new Set(HOUSES.map(({ keeper }) => keeper)).size).toBe(HOUSES.length);
    for (const { id, door, crate, keeper } of HOUSES) {
      expect(near(outside, holderOf(crate)), id).toBe(false);
      expect(near(outside, { cell: door }), id).toBe(true);
      expect(near(outside, POSTS.find((post) => post.id === keeper)!), keeper).toBe(true);
      expect(zoneAt(door)!.encounters, id).toBeDefined();
    }
    // Niente di necessario resta dentro.
    for (const goal of [...relics.map(([, spot]) => spot), ...[LEDGER_VAT, ...doors].map((cell): Place => ({ cell }))]) expect(near(outside, goal), placeKey(goal)).toBe(true);
  });
  it('guardie: nomi unici, caselle libere e nessuna sovrapposizione', () => {
    const grids = openWorld();
    const free = ({ map = WORLD, cell }: Place) => grids.get(map)!.isWalkable(cell);
    expect(new Set(POSTS.map(({ id }) => id)).size).toBe(POSTS.length);
    for (const prison of PRISONS) expect(POSTS.some(({ id }) => id === prison.guard)).toBe(true);
    const places: Place[] = [{ cell: START }, ortica, ...POSTS, ...PRISONS, ...relics.map(([, spot]) => spot), ...BOSS_IDS.map((id) => BOSSES[id])];
    for (const place of places) expect(free(place), placeKey(place)).toBe(true);
    expect(new Set(places.map(placeKey)).size).toBe(places.length);
    for (const { id, map, cell, facing } of VILLAGE_POSTS) expect(free({ map, cell: neighbour(cell, facing) }), `${id} guarda un muro`).toBe(true);
  });
  it('le zone rispettano docs/06: livelli, incontri e guardie', () => {
    const levels = Object.fromEntries(ZONES.map((zone) => [zone.id, zone.levels]));
    expect(levels).toMatchObject({ piazza: [3, 4], frutteto: [4, 5], tintorie: [5, 6], mulino: [6, 7], cimitero: [7, 8], torre: [10, 12] });
    for (const k of cellsOf('tallGrass')) expect(zoneAt(cellOf(k))?.encounters, k).toBeDefined();
    for (const { id, map, cell, level } of VILLAGE_POSTS) {
      const [min, max] = zoneAt(cell, map)!.levels;
      expect(level >= min && level <= max, id).toBe(true);
    }
    const groups = (id: string) => Object.keys(ZONES.find((zone) => zone.id === id)!.encounters!).sort();
    expect(groups('campo')).toEqual(['arbusti']);
    expect(groups('frutteto')).toEqual(['arbusti', 'ragni']);
    expect(groups('mulino')).toEqual(['nonMorti']);
    expect(groups('cimitero')).toEqual(['arbusti', 'nonMorti']);
    expect(groups('torre')).toEqual(['arbusti', 'nonMorti', 'ragni']);
    expect(placesOf('tallGrass', 'torre').length).toBeGreaterThan(0);
    for (const { map, cell } of placesOf('tallGrass', 'torre')) expect(zoneAt(cell, map)?.encounters).toBeDefined();
    expect(zoneAt({ x: 47, y: 8 })).toMatchObject({ id: 'cortile', name: 'Cortile della Torre' });
    expect(zoneAt({ x: 47, y: 8 })!.encounters).toBeUndefined();
    expect(['ludo', 'axel', 'esau', 'sigrid'].map((id) => zoneAt(RELIC_SPOTS[id as 'ludo'].cell, RELIC_SPOTS[id as 'ludo'].map)!.id)).toEqual(['frutteto', 'tintoria', 'mulino', 'cimitero']);
  });
});

describe('edifici', () => {
  const world = new Grid(WORLD_MAP);
  it('le mappe e i passaggi sono a posto, e ogni interno riporta davanti alla sua porta', () => {
    expect(checkMaps(MAPS)).toEqual([]);
    expect(INTERIORS.map(({ map }) => map.id).sort()).toEqual(Object.keys(BUILDINGS).sort());
    for (const { map, door, alsoDoor, needs, entry, exit } of INTERIORS) {
      expect(needs, map.id).toBe(map.id === 'torre' ? 'ultima-pagina' : undefined);
      for (const at of [door, ...(alsoDoor ? [alsoDoor] : [])]) expect(MAPS[0]!.warps, map.id).toContainEqual({ at, to: { map: map.id, cell: entry, facing: 'up' }, ...(needs && { needs }) });
      expect(map.warps, map.id).toEqual([{ at: exit, to: { map: WORLD, cell: { x: door.x, y: door.y + 1 }, facing: 'down' } }]);
    }
  });
  it('da fuori si vede solo il tetto, con una porta sul lato sud', () => {
    const covered = new Set<string>();
    for (const { map, door, alsoDoor } of INTERIORS) {
      const { area, parts = [] } = BUILDINGS[map.id]!;
      expect([door.y, door.x > area[0] && door.x < area[2]], map.id).toEqual([area[3], true]);
      if (alsoDoor) expect(alsoDoor, map.id).toEqual({ x: door.x + 1, y: door.y });
      let size = 0;
      for (const [x1, y1, x2, y2] of [area, ...parts.map((part) => part.area)]) {
        size += (x2 - x1 + 1) * (y2 - y1 + 1);
        for (let y = y1; y <= y2; y += 1) for (let x = x1; x <= x2; x += 1) {
          covered.add(`${x},${y}`);
          const isDoor = [door, alsoDoor].some((cell) => cell?.x === x && cell.y === y);
          expect(isDoor ? ['door', 'lockedDoor'] : ['roof'], `${map.id} ${x},${y}`).toContain(world.at({ x, y }));
        }
      }
      expect(map.rows.length * map.rows[0]!.length, `${map.id} è più grande dentro`).toBeGreaterThan(size);
    }
    for (const kind of ['roof', 'door', 'lockedDoor'] as const) for (const k of cellsOf(kind)) expect(covered.has(k), k).toBe(true);
    // Nessuna stanza resta a cielo aperto.
    for (const kind of ['floor', 'shelf', 'bed', 'tile', 'planter', 'hoard', 'dragon'] as const) expect(cellsOf(kind), kind).toEqual([]);
  });
  it('persone, capi e oggetti stanno dove li mettono gli interni', () => {
    const people = Object.fromEntries(INTERIORS.flatMap(({ map, people }) => Object.entries(people).map(([name, { cell }]) => [name, { map: map.id, cell }])));
    const placed: [string, Place][] = [['ortica', ortica], ...PRISONS.map((p): [string, Place] => [p.guard, p]), ...relics, ...BOSS_IDS.map((id): [string, Place] => [id, BOSSES[id]]), ...POSTS.map((p): [string, Place] => [p.id, p])];
    const inside = placed.filter(([, { map = WORLD }]) => map !== WORLD).map(([name, { map, cell }]) => [name, { map, cell }]);
    expect(Object.fromEntries(inside)).toEqual(people);
  });
});

describe('scontri del villaggio', () => {
  it('quattro eroi di pari livello, senza oggetti personali, vincono quasi sempre', () => {
    const rng = createRng(4);
    const fights: { name: string; foe: FoeId; level: number }[] = [
      ...VILLAGE_POSTS.map(({ id, foe, level }) => ({ name: id, foe, level })),
      ...relics.flatMap(([id, { guardian }]) => (guardian ? [{ name: `oggetto di ${id}`, ...guardian }] : [])),
    ];
    const report: string[] = [];
    for (const { name, foe, level } of fights) {
      const { rate, standing } = winRate(foe, level, level, false, plain, rng, 1000);
      report.push(`${name} liv.${level}: ${(rate * 100).toFixed(1)}%, in piedi ${standing.toFixed(2)}`);
      expect(rate, name).toBeGreaterThan(0.95);
    }
    console.log(report.join('\n'));
  }, 60000);
});
