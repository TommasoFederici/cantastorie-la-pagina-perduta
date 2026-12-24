import { describe, expect, it } from 'vitest';
import { DELTA, Grid, neighbour, type Cell, type Direction, type TileKind } from '../src/core/grid';
import { createRng } from '../src/core/rng';
import { BOSS_IDS, BOSSES, LEDGER_VAT } from '../src/data/bosses';
import type { FoeId } from '../src/data/creatures';
import { DRAGON, GATE, GATEWAY, HOUSES, LOOT, RELIC_SPOTS, RUNES, SHELVES, SHORTCUTS, VILLAGE_MAP, VILLAGE_POSTS, WELL } from '../src/data/village';
import { BARRIERS, CELLAR_DOOR, ORTICA, ORTICA_DOOR, POSTS, PRISONS, SIGNS, START, WORLD_MAP } from '../src/data/world';
import { ZONES, zoneAt } from '../src/data/zones';
import { plain, winRate } from './simulator';

const DIRS: Direction[] = ['up', 'down', 'left', 'right'];
const OPPOSITE: Record<Direction, Direction> = { up: 'down', down: 'up', left: 'right', right: 'left' };
const key = (c: Cell) => `${c.x},${c.y}`;
const cellOf = (k: string): Cell => { const [x, y] = k.split(',').map(Number); return { x: x!, y: y! }; };
const relics = Object.entries(RELIC_SPOTS);
const doors = BOSS_IDS.map((id) => BOSSES[id].door);
const inTower = (cell: Cell) => zoneAt(cell)?.id === 'torre';

/** Il mondo con prologo finito: tronchi e cantina aperti, rovi chiusi. A richiesta, anche le stanze dei capi e la Porta di Pietra; oppure con le case chiuse. */
function openWorld({ bosses = false, gate = false, houses = true } = {}): Grid {
  const grid = new Grid(WORLD_MAP);
  for (const { xs, y } of BARRIERS) for (const x of xs) grid.set({ x, y }, 'path');
  grid.set(CELLAR_DOOR, 'floor');
  if (bosses) for (const door of doors) grid.set(door, 'floor');
  if (houses) for (const { door } of HOUSES) grid.set(door, 'floor');
  if (gate) for (const cell of GATEWAY) grid.set(cell, 'path');
  return grid;
}
function reach(grid: Grid, blocked: ReadonlySet<string> = new Set()): Set<string> {
  const seen = new Set([key(START)]);
  const queue: Cell[] = [START];
  for (let cell = queue.pop(); cell; cell = queue.pop()) for (const d of DIRS) {
    const next = neighbour(cell, d);
    if (!grid.isWalkable(next) || seen.has(key(next)) || blocked.has(key(next))) continue;
    seen.add(key(next));
    queue.push(next);
  }
  return seen;
}
const near = (seen: Set<string>, cell: Cell) => DIRS.some((d) => seen.has(key(neighbour(cell, d))));
function cellsOf(kind: TileKind, inVillage = false): string[] {
  const grid = new Grid(WORLD_MAP);
  const out: string[] = [];
  for (let y = 0; y < (inVillage ? VILLAGE_MAP.length : grid.height); y += 1) for (let x = 0; x < grid.width; x += 1) if (grid.at({ x, y }) === kind) out.push(`${x},${y}`);
  return out.sort();
}

describe('villaggio', () => {
  // Nonna Ortica e gli oggetti non ancora presi occupano la loro casella per sempre: niente deve dipendere da loro.
  const fixed = new Set([key(ORTICA), ...relics.map(([, spot]) => key(spot.cell))]);
  const seen = reach(openWorld(), fixed);

  it('è chiuso finché i tronchi a nord non si spostano', () => {
    const grid = openWorld();
    const north = BARRIERS.find(({ id }) => id === 'tronchi-villaggio')!;
    for (const x of north.xs) grid.set({ x, y: north.y }, 'barrier');
    expect([...reach(grid)].every((k) => cellOf(k).y > north.y)).toBe(true);
    expect(near(reach(grid), { x: north.xs[0], y: north.y })).toBe(true);
  });
  it('ogni zona tranne la Torre si raggiunge senza tagliare i rovi', () => {
    const visited = new Set([...seen].map((k) => zoneAt(cellOf(k))?.id));
    for (const { id } of ZONES) expect(visited.has(id), id).toBe(id !== 'torre');
  });
  it('si raggiungono oggetti personali, casse, cartelli, porte dei capi e Nonna Ortica', () => {
    const goals = [...relics.map(([, spot]) => spot.cell), ORTICA, LEDGER_VAT, ...doors, ...cellsOf('fire', true).map(cellOf).filter((cell) => !inTower(cell)), ...[LOOT, RUNES, SHELVES, SIGNS].flatMap((table) => Object.keys(table).map(cellOf)).filter((cell) => !inTower(cell))];
    for (const goal of goals) expect(near(seen, goal), key(goal)).toBe(true);
    expect(seen.has(key(ORTICA_DOOR))).toBe(true);
  });
  it('le guardie si possono affrontare una a una, senza vicoli ciechi', () => {
    const grid = openWorld();
    const left = new Set(POSTS.map((post) => key(post.cell)));
    for (let found = true; found;) {
      found = false;
      const now = reach(grid, new Set([...fixed, ...left]));
      for (const cell of [...left]) if (near(now, cellOf(cell))) { left.delete(cell); found = true; }
    }
    expect([...left]).toEqual([]);
  });
  it('la Porta di Pietra si vede e si tocca da sud, ma non si passa', () => {
    const gates = cellsOf('gate');
    expect(gates).toHaveLength(12);
    expect(gates).toContain(key(GATE));
    expect(near(seen, { x: GATE.x + 2, y: GATE.y })).toBe(true);
    const cleared = openWorld({ bosses: true });
    for (const { cells } of SHORTCUTS) for (const cell of cells) cleared.set(cell, 'path');
    for (const k of reach(cleared)) expect(inTower(cellOf(k)), k).toBe(false);
  });
  it('dietro ogni porta c\'è il suo capo, e solo aprendola lo si raggiunge', () => {
    const grid = openWorld({ bosses: true });
    const open = reach(grid, fixed);
    for (const id of BOSS_IDS) {
      const { door, cell } = BOSSES[id];
      expect(grid.isWalkable(cell), id).toBe(true);
      expect(near(seen, cell), `${id}, porta chiusa`).toBe(false);
      expect(near(open, cell), `${id}, porta aperta`).toBe(true);
      const only = openWorld();
      only.set(door, 'floor');
      expect(near(reach(only, fixed), cell), `${id}, solo la sua porta`).toBe(true);
    }
  });
  it('con la Porta di Pietra aperta si raggiunge tutta la Torre, fino a Bandecus', () => {
    const grid = openWorld({ gate: true });
    const open = reach(grid, fixed);
    const left = cellsOf('gate').filter((k) => grid.at(cellOf(k)) === 'gate');
    expect(left).toHaveLength(4);
    for (const k of left) expect(open.has(k), k).toBe(false);
    for (const cell of GATEWAY) expect(open.has(key(cell)), key(cell)).toBe(true);
    const chests = Object.keys(LOOT).map(cellOf).filter(inTower);
    const fires = cellsOf('fire', true).map(cellOf).filter(inTower);
    const signs = Object.keys(SIGNS).map(cellOf).filter(inTower);
    expect([chests.length, fires.length, signs.length]).toEqual([2, 1, 1]);
    for (const cell of [...chests, ...fires, ...signs]) expect(near(open, cell), key(cell)).toBe(true);
    // Nessun angolo della Torre resta isolato.
    for (let y = 0; y <= 10; y += 1) for (let x = 31; x <= 66; x += 1) if (grid.isWalkable({ x, y }) && inTower({ x, y })) expect(open.has(key({ x, y })), key({ x, y })).toBe(true);
    const body = [0, 1].flatMap((up) => [0, 1, 2, 3].map((side) => `${DRAGON.x + side},${DRAGON.y - up}`));
    expect(cellsOf('dragon')).toEqual(body.sort());
    for (let side = 0; side < 4; side += 1) expect(open.has(`${DRAGON.x + side},${DRAGON.y + 1}`)).toBe(true);
  });
  it('il registro è nel terzo tino della fila, vicino al cartello', () => {
    const row = cellsOf('vat').map(cellOf).filter(({ x, y }) => y === LEDGER_VAT.y && x > 75).sort((a, b) => a.x - b.x);
    expect(row[2]).toEqual(LEDGER_VAT);
    expect(new Grid(WORLD_MAP).at(WELL)).toBe('well');
    expect(cellsOf('doubleGrave'), 'una sola lapide doppia, di due caselle').toEqual(['5,2', '6,2']);
  });
  it('ogni scorciatoia unisce due luoghi già raggiungibili e si taglia dal lato giusto', () => {
    expect(SHORTCUTS.flatMap(({ cells }) => cells.map(key)).sort()).toEqual(cellsOf('bramble'));
    for (const { id, cells, push } of SHORTCUTS) {
      const from = cells.filter((cell) => seen.has(key(neighbour(cell, OPPOSITE[push]))));
      const beyond = cells.filter((cell) => seen.has(key(neighbour(cell, push))));
      expect(from.length, `${id}, lato da cui si taglia`).toBeGreaterThan(0);
      expect(beyond.length, `${id}, lato opposto`).toBeGreaterThan(0);
      // Una fila sola, perpendicolare alla spinta: si attraversa in un passo.
      const axis = DELTA[push].x ? 'x' : 'y';
      expect(new Set(cells.map((cell) => cell[axis])).size, id).toBe(1);
    }
  });
  it('cartelli, casse e porte dei capi coincidono con la mappa', () => {
    const grid = new Grid(WORLD_MAP);
    expect(Object.keys(SIGNS).sort()).toEqual(cellsOf('sign'));
    expect([...doors, ...HOUSES.map(({ door }) => door)].map(key).sort()).toEqual(cellsOf('lockedDoor', true));
    expect(Object.keys(RUNES).sort()).toEqual(cellsOf('rune'));
    expect(cellsOf('fire', true)).toHaveLength(4);
    for (const k of Object.keys(SHELVES)) expect(grid.at(cellOf(k)), k).toBe('shelf');
    for (const k of Object.keys(LOOT)) expect(grid.at(cellOf(k)), k).toBe('crates');
  });
  it('ogni guardia si raggiunge da un lato in cui non guarda', () => {
    const now = reach(openWorld(), new Set([...fixed, ...POSTS.map((post) => key(post.cell))]));
    for (const { id, cell, facing } of VILLAGE_POSTS) expect(DIRS.some((d) => d !== facing && now.has(key(neighbour(cell, d)))), id).toBe(true);
  });
  it('le case chiuse nascondono solo la loro cassa, e la chiave sta fuori', () => {
    const shut = openWorld({ houses: false });
    const outside = reach(shut, fixed);
    expect(new Set(HOUSES.map(({ keeper }) => keeper)).size).toBe(HOUSES.length);
    for (const { id, door, crate, keeper } of HOUSES) {
      expect(near(outside, cellOf(crate)), id).toBe(false);
      expect(near(outside, door), id).toBe(true);
      expect(near(outside, POSTS.find((post) => post.id === keeper)!.cell), keeper).toBe(true);
      expect(zoneAt(door)!.encounters, id).toBeDefined();
    }
    // Niente di necessario resta dentro.
    for (const goal of [...relics.map(([, spot]) => spot.cell), LEDGER_VAT, ...doors]) expect(near(outside, goal), key(goal)).toBe(true);
  });
  it('guardie: nomi unici, caselle libere e nessuna sovrapposizione', () => {
    const grid = openWorld();
    expect(new Set(POSTS.map(({ id }) => id)).size).toBe(POSTS.length);
    for (const prison of PRISONS) expect(POSTS.some(({ id }) => id === prison.guard)).toBe(true);
    const cells = [START, ORTICA, ...POSTS.map((p) => p.cell), ...PRISONS.map((p) => p.cell), ...relics.map(([, spot]) => spot.cell)];
    for (const cell of cells) expect(grid.isWalkable(cell), key(cell)).toBe(true);
    expect(new Set(cells.map(key)).size).toBe(cells.length);
    for (const { id, cell, facing } of VILLAGE_POSTS) expect(grid.isWalkable(neighbour(cell, facing)), `${id} guarda un muro`).toBe(true);
  });
  it('le zone rispettano docs/06: livelli, incontri e guardie', () => {
    const levels = Object.fromEntries(ZONES.map((zone) => [zone.id, zone.levels]));
    expect(levels).toMatchObject({ piazza: [3, 4], frutteto: [4, 5], tintorie: [5, 6], mulino: [6, 7], cimitero: [7, 8], torre: [10, 12] });
    for (const k of cellsOf('tallGrass')) expect(zoneAt(cellOf(k))?.encounters, k).toBeDefined();
    for (const { id, cell, level } of VILLAGE_POSTS) {
      const [min, max] = zoneAt(cell)!.levels;
      expect(level >= min && level <= max, id).toBe(true);
    }
    const groups = (id: string) => Object.keys(ZONES.find((zone) => zone.id === id)!.encounters!).sort();
    expect(groups('campo')).toEqual(['arbusti']);
    expect(groups('frutteto')).toEqual(['arbusti', 'ragni']);
    expect(groups('mulino')).toEqual(['nonMorti']);
    expect(groups('cimitero')).toEqual(['arbusti', 'nonMorti']);
    expect(groups('torre')).toEqual(['arbusti', 'nonMorti', 'ragni']);
    expect(cellsOf('tallGrass').some((k) => inTower(cellOf(k)))).toBe(true);
    expect(['ludo', 'axel', 'esau', 'sigrid'].map((id) => zoneAt(RELIC_SPOTS[id as 'ludo'].cell)!.id)).toEqual(['frutteto', 'tintorie', 'mulino', 'cimitero']);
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
