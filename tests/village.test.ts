import { describe, expect, it } from 'vitest';
import { Battle, type Action } from '../src/core/battle';
import { effectiveness } from '../src/core/fighter';
import { DELTA, Grid, neighbour, type Cell, type Direction, type TileKind } from '../src/core/grid';
import { createHero } from '../src/core/heroState';
import { createRng } from '../src/core/rng';
import { createFoe, type FoeId } from '../src/data/creatures';
import { HEROES } from '../src/data/heroes';
import { BOSS_DOORS, GATE, LOOT, RELIC_SPOTS, SHORTCUTS, VILLAGE_MAP, VILLAGE_POSTS } from '../src/data/village';
import { BARRIERS, CELLAR_DOOR, ORTICA, ORTICA_DOOR, POSTS, PRISONS, SIGNS, START, WORLD_MAP } from '../src/data/world';
import { ZONES, zoneAt } from '../src/data/zones';

const DIRS: Direction[] = ['up', 'down', 'left', 'right'];
const OPPOSITE: Record<Direction, Direction> = { up: 'down', down: 'up', left: 'right', right: 'left' };
const key = (c: Cell) => `${c.x},${c.y}`;
const cellOf = (k: string): Cell => { const [x, y] = k.split(',').map(Number); return { x: x!, y: y! }; };
const relics = Object.entries(RELIC_SPOTS);

/** Il mondo con prologo finito: tronchi e cantina aperti, rovi chiusi. */
function openWorld(): Grid {
  const grid = new Grid(WORLD_MAP);
  for (const { xs, y } of BARRIERS) for (const x of xs) grid.set({ x, y }, 'path');
  grid.set(CELLAR_DOOR, 'floor');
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
  it('ogni zona tranne la Serra si raggiunge senza tagliare i rovi', () => {
    const visited = new Set([...seen].map((k) => zoneAt(cellOf(k))?.id));
    for (const { id } of ZONES) expect(visited.has(id), id).toBe(id !== 'serra');
  });
  it('si raggiungono oggetti personali, casse, cartelli, porte dei capi e Nonna Ortica', () => {
    const goals = [...relics.map(([, spot]) => spot.cell), ORTICA, ...[LOOT, SIGNS, BOSS_DOORS].flatMap((table) => Object.keys(table).map(cellOf))];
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
    const cleared = openWorld();
    for (const { cells } of SHORTCUTS) for (const cell of cells) cleared.set(cell, 'path');
    for (const k of reach(cleared)) expect(zoneAt(cellOf(k))?.id, k).not.toBe('serra');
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
    expect(Object.keys(BOSS_DOORS).sort()).toEqual(cellsOf('lockedDoor', true));
    for (const k of Object.keys(LOOT)) expect(grid.at(cellOf(k)), k).toBe('crates');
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
    expect(levels).toMatchObject({ piazza: [3, 4], frutteto: [4, 5], tintorie: [5, 6], mulino: [6, 7], cimitero: [7, 8], serra: [10, 12] });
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
    expect(['ludo', 'axel', 'esau', 'sigrid'].map((id) => zoneAt(RELIC_SPOTS[id as 'ludo'].cell)!.id)).toEqual(['frutteto', 'tintorie', 'mulino', 'cimitero']);
  });
});

describe('scontri del villaggio', () => {
  /** La mossa col danno atteso più alto; dopo un KO entra il primo in piedi. */
  function choose(battle: Battle): Action {
    if (battle.phase === 'replace') return { type: 'switch', index: battle.party.findIndex((h) => h.hp > 0) };
    let best = 0; let score = -1;
    battle.hero.moves.forEach((move, index) => {
      if (!move.dice || move.cost > battle.hero.breath) return;
      const value = (move.dice[0] * (move.dice[1] + 1) / 2 + battle.hero.power) * effectiveness(move.essence, battle.enemy.essence);
      if (value > score) { score = value; best = index; }
    });
    return { type: 'move', index: best };
  }
  it('quattro eroi di pari livello, senza oggetti personali, vincono quasi sempre', () => {
    const rng = createRng(4);
    const fights: { name: string; foe: FoeId; level: number }[] = [
      ...VILLAGE_POSTS.map(({ id, foe, level }) => ({ name: id, foe, level })),
      ...relics.flatMap(([id, { guardian }]) => (guardian ? [{ name: `oggetto di ${id}`, ...guardian }] : [])),
    ];
    const report: string[] = [];
    for (const { name, foe, level } of fights) {
      let won = 0; let standing = 0;
      for (let i = 0; i < 1000; i += 1) {
        const lead = HEROES[i % HEROES.length]!;
        const party = [lead, ...HEROES.filter((hero) => hero !== lead)].map(({ id }) => createHero(id, level));
        const battle = new Battle(party, createFoe(foe, level), { coins: 0, items: { infuso: 0, miele: 0 } }, rng);
        for (let turn = 0; battle.phase === 'choose' || battle.phase === 'replace'; turn += 1) {
          if (turn > 500) throw new Error('Battaglia infinita');
          battle.act(choose(battle));
        }
        won += +(battle.phase === 'won');
        standing += party.filter((hero) => hero.hp > 0).length;
      }
      report.push(`${name} liv.${level}: ${won / 10}%, in piedi ${(standing / 1000).toFixed(2)}`);
      expect(won / 1000, name).toBeGreaterThan(0.95);
    }
    console.log(report.join('\n'));
  }, 60000);
});
