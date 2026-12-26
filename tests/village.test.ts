import { BARRACKS, TRAINEES } from '../src/data/barracks';
import { describe, expect, it } from 'vitest';
import { DELTA, Grid, neighbour, type Cell, type Direction, type TileKind } from '../src/core/grid';
import { WORLD } from '../src/core/save';
import { createRng } from '../src/core/rng';
import { BOSS_IDS, BOSSES } from '../src/data/bosses';
import type { FoeId } from '../src/data/creatures';
import { BUILDINGS, INTERIORS, MAPS, spotName } from '../src/data/maps';
import { DRAGON, DRAGON_MAP, GATE, GATEWAY, GUARDIAN_EDGE, HOUSES, LOOT, RELIC_SPOTS, RUNES, SHELVES, SHORTCUTS, TRAIL_WAY, VILLAGE_MAP, VILLAGE_POSTS, WELL, epitaphAt, LEDGER_EPITAPH, LEDGER_GRAVE } from '../src/data/village';
import { TRAIL, TRAIL_ENTRY, TRAIL_SIGNS, TRAIL_TOWER } from '../src/data/trail';
import { BARRIERS, CELLAR_DOOR, ORTICA, ORTICA_DOOR, ORTICA_MAP, POSTS, PRISONS, SIGNS, START, WORLD_MAP } from '../src/data/world';
import { ZONES, zoneAt } from '../src/data/zones';
import { checkMaps } from '../src/engine/maps';
import { plain, winRate } from './simulator';
import { cellKey, cellOf, DIRS, gridsOf, mapOf, near, placeKey, placesOf, walk, type Grids, type Place } from './walk';

const OPPOSITE: Record<Direction, Direction> = { up: 'down', down: 'up', left: 'right', right: 'left' };
const relics = Object.entries(RELIC_SPOTS);
const doors = BOSS_IDS.map((id) => BOSSES[id].door);
/** La torre: il sentiero che ci porta e l'interno. */
const inTower = (map: string = WORLD) => map === 'torre' || map === TRAIL.id;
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
    const closed = ['torre', TRAIL.id, ...BOSS_IDS.map((id) => BOSSES[id].map)];
    for (const { id } of ZONES) expect(visited.has(id), id).toBe(!closed.includes(id));
  });
  it('si raggiungono oggetti personali, casse, cartelli, porte dei capi e Nonna Ortica', () => {
    const goals = [...relics.map(([, spot]) => spot), ortica, ...[LOOT, SHELVES].flatMap((table) => Object.keys(table).map(holderOf)),
      ...[LEDGER_GRAVE, ...doors, ...cellsOf('fire', true).map(cellOf), ...[RUNES, SIGNS].flatMap((table) => Object.keys(table).map(cellOf))].map((cell): Place => ({ cell }))]
      .filter(({ map }) => !inTower(map));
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
    for (const k of reach(cleared)) expect(inTower(mapOf(k)), k).toBe(false);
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
    // Chi non ha la pagina lo ferma la voce sul sentiero, non una porta: vedi trail.test.ts.
    const open = reach(grids, fixed);
    expect(open.has(placeKey({ map: 'torre', cell: { x: 17, y: 14 } }))).toBe(true);
    const left = cellsOf('gate').filter((k) => grid.at(cellOf(k)) === 'gate');
    expect(left).toHaveLength(4);
    for (const k of left) expect(open.has(out(cellOf(k))), k).toBe(false);
    for (const cell of GATEWAY) expect(open.has(out(cell)), cellKey(cell)).toBe(true);
    const chests = ['34,2', '61,2'].map(holderOf);
    const fires = placesOf('fire', TRAIL.id);
    const signs = placesOf('sign', TRAIL.id);
    expect([chests.map(({ map }) => map), fires.length, signs.map(placeKey).sort()]).toEqual([['torre', 'torre'], 1, Object.keys(TRAIL_SIGNS).sort()]);
    for (const goal of [...chests, ...fires, ...signs]) expect(near(open, goal), placeKey(goal)).toBe(true);
    // Nessun angolo resta isolato, né sul sentiero né dentro la Torre.
    for (const map of [TRAIL.id, 'torre']) {
      const inside = grids.get(map)!;
      for (let y = 0; y < inside.height; y += 1) for (let x = 0; x < inside.width; x += 1) if (inside.isWalkable({ x, y })) expect(open.has(placeKey({ map, cell: { x, y } })), `${map} ${x},${y}`).toBe(true);
    }
    const body = [0, 1].flatMap((up) => [0, 1, 2, 3].map((side) => `${DRAGON.x + side},${DRAGON.y - up}`));
    expect(placesOf('dragon').map(({ map, cell }) => `${map}:${cellKey(cell)}`).sort()).toEqual(body.map((k) => `${DRAGON_MAP}:${k}`).sort());
    for (let side = 0; side < 4; side += 1) expect(open.has(placeKey({ map: DRAGON_MAP, cell: { x: DRAGON.x + side, y: DRAGON.y + 1 } }))).toBe(true);
  });
  it('oltre la Porta di Pietra c\'è solo bosco e la strada, e alla torre si passa solo dal sentiero', () => {
    const grid = new Grid(WORLD_MAP);
    const beyond: Cell[] = [];
    for (let y = 0; y <= 10; y += 1) for (let x = 31; x <= 66; x += 1) {
      expect(['tree', 'path', 'ground'], `${x},${y}`).toContain(grid.at({ x, y }));
      if (grid.isWalkable({ x, y })) beyond.push({ x, y });
    }
    // Solo la strada: la torre, le serre e il cortile non hanno lasciato spiazzi.
    expect(beyond.length).toBeLessThan(25);
    for (const { x } of beyond) expect(x >= 46 && x <= 50).toBe(true);
    // Chi varca la porta non può aggirare il passaggio, e nessuno resta fermo tra i due.
    const open = reach(openWorld({ gate: true }));
    const [way] = TRAIL_WAY;
    for (const cell of beyond) if (cell.y >= way!.y) expect(open.has(out(cell)), cellKey(cell)).toBe(true); else expect(open.has(out(cell)), cellKey(cell)).toBe(false);
    const into = (id: string) => MAPS.flatMap(({ id: from, warps }) => warps.filter(({ to }) => to.map === id).map(({ at, to, needs }) => ({ from, at, to: to.cell, needs })));
    expect(into(TRAIL.id)).toEqual([{ from: 'torre', at: { x: 17, y: 15 }, to: { x: 15, y: 13 }, needs: undefined }, ...TRAIL_WAY.map((at) => ({ from: WORLD, at, to: TRAIL_ENTRY, needs: undefined }))].sort((a, b) => (a.from === WORLD ? 0 : 1) - (b.from === WORLD ? 0 : 1)));
    expect(into('torre')).toEqual([{ from: TRAIL.id, at: TRAIL_TOWER.door, to: { x: 17, y: 14 }, needs: undefined }]);
    // E dalla torre si torna fino alla Porta di Pietra.
    expect(walk(openWorld({ gate: true }), { map: 'torre', cell: { x: 17, y: 14 } }).has(out({ x: 47, y: 13 }))).toBe(true);
  });
  it('il registro è sotto la lapide in cima al cimitero, l\'unica «TORNO SUBITO»', () => {
    const graves = cellsOf('grave').map(cellOf);
    expect(graves.filter((cell) => epitaphAt(cell) === LEDGER_EPITAPH)).toEqual([LEDGER_GRAVE]);
    expect(graves.every((cell) => cell.y >= LEDGER_GRAVE.y)).toBe(true);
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
    expect([cellsOf('fire', true), placesOf('fire', TRAIL.id)].map(({ length }) => length)).toEqual([3, 1]);
    // Ognuna ha un posto solo, del tipo giusto.
    const names = (kind: TileKind) => placesOf(kind).map(({ map, cell }) => spotName(map, cell));
    for (const k of Object.keys(SHELVES)) expect(names('shelf').filter((name) => name === k), k).toHaveLength(1);
    for (const k of Object.keys(LOOT)) expect(names('crates').filter((name) => name === k), k).toHaveLength(1);
  });
  it('ogni guardia si raggiunge da un lato in cui non guarda', () => {
    const now = reach(openWorld(), new Set([...fixed, ...POSTS.map(placeKey)]));
    for (const { id, map, cell, facing } of VILLAGE_POSTS) expect(DIRS.some((d) => d !== facing && now.has(placeKey({ map, cell: neighbour(cell, d) }))), id).toBe(true);
  });
  it('le case chiuse nascondono solo la loro cassa e l\'arco di Ludo, e la chiave sta fuori', () => {
    const shut = openWorld({ houses: false });
    const outside = reach(shut, fixed);
    expect(new Set(HOUSES.map(({ keeper }) => keeper)).size).toBe(HOUSES.length);
    for (const { id, door, crate, keeper } of HOUSES) {
      expect(near(outside, holderOf(crate)), id).toBe(false);
      expect(near(outside, { cell: door }), id).toBe(true);
      expect(near(outside, POSTS.find((post) => post.id === keeper)!), keeper).toBe(true);
      expect(zoneAt(door)!.encounters, id).toBeDefined();
    }
    expect(HOUSES.map(({ id }) => id)).toContain(RELIC_SPOTS.ludo.map);
    expect(near(outside, RELIC_SPOTS.ludo), 'arco').toBe(false);
    // Nient'altro di necessario resta dentro.
    for (const goal of [...relics.filter(([id]) => id !== 'ludo').map(([, spot]) => spot), ...[LEDGER_GRAVE, ...doors].map((cell): Place => ({ cell }))]) expect(near(outside, goal), placeKey(goal)).toBe(true);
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
    for (const cell of [TRAIL_ENTRY, { x: 15, y: 10 }]) {
      expect(zoneAt(cell, TRAIL.id)).toMatchObject({ id: 'sentiero', name: 'Sentiero della Torre', levels: [10, 12] });
      expect(zoneAt(cell, TRAIL.id)!.encounters).toBeUndefined();
    }
    expect(placesOf('tallGrass', TRAIL.id)).toEqual([]);
    expect(zoneAt({ x: 47, y: 9 })).toMatchObject({ id: 'piazza' });
    expect(['ludo', 'axel', 'esau', 'sigrid'].map((id) => zoneAt(RELIC_SPOTS[id as 'ludo'].cell, RELIC_SPOTS[id as 'ludo'].map)!.id)).toEqual(['casa-frutteto', 'tintoria', 'mulino', 'cimitero']);
  });
});

describe('edifici', () => {
  it('le mappe e i passaggi sono a posto, e ogni interno riporta davanti alla sua porta', () => {
    expect(checkMaps(MAPS)).toEqual([]);
    expect(INTERIORS.map(({ map }) => map.id).sort()).toEqual(Object.keys(BUILDINGS).sort());
    for (const { map, door, entry, exit } of INTERIORS) {
      const where = map.id === 'torre' ? TRAIL.id : WORLD;
      expect(MAPS.find(({ id }) => id === where)!.warps, map.id).toContainEqual({ at: door, to: { map: map.id, cell: entry, facing: 'up' } });
      expect(map.warps, map.id).toEqual([{ at: exit, to: { map: where, cell: { x: door.x, y: door.y + 1 }, facing: 'down' } }]);
    }
  });
  it('da fuori si vede solo il tetto, con una porta sul lato sud', () => {
    const covered = new Set<string>();
    for (const { map, door } of INTERIORS) {
      const { area, map: where = WORLD } = BUILDINGS[map.id]!;
      const seen = MAPS.find(({ id }) => id === where)!;
      const grid = new Grid(seen.rows);
      expect([door.y, door.x > area[0] && door.x < area[2]], map.id).toEqual([area[3], true]);
      const [x1, y1, x2, y2] = area;
      const size = (x2 - x1 + 1) * (y2 - y1 + 1);
      expect(seen.look!.roofs, map.id).toContainEqual({ style: BUILDINGS[map.id]!.style, x: x1, y: y1, w: x2 - x1 + 1, h: y2 - y1 + 1 });
      for (let y = y1; y <= y2; y += 1) for (let x = x1; x <= x2; x += 1) {
        covered.add(placeKey({ map: where, cell: { x, y } }));
        const isDoor = door.x === x && door.y === y;
        expect(isDoor ? ['door', 'lockedDoor'] : ['roof'], `${map.id} ${x},${y}`).toContain(grid.at({ x, y }));
      }
      expect(map.rows.length * map.rows[0]!.length, `${map.id} è più grande dentro`).toBeGreaterThan(size);
    }
    for (const kind of ['roof', 'door', 'lockedDoor'] as const) for (const place of placesOf(kind).filter(({ map }) => map === WORLD || map === TRAIL.id)) expect(covered.has(placeKey(place)), placeKey(place)).toBe(true);
    for (const { look } of [MAPS[0]!, TRAIL]) expect(look!.roofs).toHaveLength(Object.values(BUILDINGS).filter(({ map }) => (map === TRAIL.id) === !!look!.hill).length);
    // Nessuna stanza resta a cielo aperto.
    for (const kind of ['floor', 'shelf', 'bed', 'tile', 'planter', 'hoard', 'dragon'] as const) expect(cellsOf(kind), kind).toEqual([]);
  });
  it('persone, capi e oggetti stanno dove li mettono gli interni', () => {
    const people = Object.fromEntries(INTERIORS.flatMap(({ map, people }) => Object.entries(people).map(([name, { cell }]) => [name, { map: map.id, cell }])));
    const placed: [string, Place][] = [['ortica', ortica], ...PRISONS.map((p): [string, Place] => [p.guard, p]), ...relics, ...BOSS_IDS.map((id): [string, Place] => [id, BOSSES[id]]), ...POSTS.map((p): [string, Place] => [p.id, p]), ...TRAINEES.map(({ id, round }): [string, Place] => [id, { map: BARRACKS, cell: round[0]! }])];
    const inside = placed.filter(([, { map = WORLD }]) => map !== WORLD).map(([name, { map, cell }]) => [name, { map, cell }]);
    expect(Object.fromEntries(inside)).toEqual(people);
  });
});

describe('scontri del villaggio', () => {
  it('quattro eroi riposati e senza oggetti personali vincono quasi sempre: a pari livello, e contro i custodi 4 livelli sopra', () => {
    const rng = createRng(4);
    const fights: { name: string; foe: FoeId; level: number; party: number }[] = VILLAGE_POSTS.filter(({ relic }) => !relic).map(({ id, foe, level }) => ({ name: id, foe, level, party: level }));
    // Chi custodisce un oggetto ha sempre 4 livelli in più, a qualunque livello ci si arrivi.
    const keepers: [string, FoeId][] = [...VILLAGE_POSTS.flatMap(({ relic, foe }): [string, FoeId][] => (relic ? [[relic, foe]] : [])), ...relics.flatMap(([id, { guardian }]): [string, FoeId][] => (guardian ? [[id, guardian.foe]] : []))];
    expect(keepers.map(([id]) => id).sort()).toEqual(relics.map(([id]) => id).sort());
    for (const [id, foe] of keepers) for (const party of [5, 7, 9]) fights.push({ name: `oggetto di ${id}`, foe, level: party + GUARDIAN_EDGE, party });
    const report: string[] = [];
    for (const { name, foe, level, party } of fights) {
      const { rate, standing } = winRate(foe, level, party, false, plain, rng, 1000);
      report.push(`${name} liv.${level} contro ${party}: ${(rate * 100).toFixed(1)}%, in piedi ${standing.toFixed(2)}`);
      expect(rate, name).toBeGreaterThan(0.95);
    }
    console.log(report.join('\n'));
  }, 60000);
});
