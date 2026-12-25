import { describe, expect, it } from 'vitest';
import { CURIOS, LIGHT_ROW, TRAIL, TRAIL_ENTRY, TRAIL_PLACES, TRAIL_SIGNS, TRAIL_TOWER } from '../src/data/trail';
import { Grid, type Cell } from '../src/engine/grid';
import { warpAt } from '../src/engine/maps';

const grid = new Grid(TRAIL.rows);
const key = ({ x, y }: Cell): string => `${x},${y}`;
const around = ({ x, y }: Cell): Cell[] => [{ x: x + 1, y }, { x: x - 1, y }, { x, y: y + 1 }, { x, y: y - 1 }];
const cells: Cell[] = TRAIL.rows.flatMap((row, y) => [...row].map((_, x) => ({ x, y })));
const signs = Object.keys(TRAIL_SIGNS).map((id) => { const [x, y] = id.slice(id.indexOf(':') + 1).split(',').map(Number); return { x: x!, y: y! }; });
/** Gli oggetti occupano la loro casella. */
const taken = new Set(CURIOS.map(({ cell }) => key(cell)));
const open = (cell: Cell): boolean => grid.isWalkable(cell) && !taken.has(key(cell));
const symbol = ({ x, y }: Cell): string | undefined => TRAIL.rows[y]?.[x];

/** Passi dall'ingresso a ogni casella raggiungibile, senza entrare in quelle di `closed`. */
function walk(closed: (cell: Cell) => boolean = () => false): Map<string, number> {
  const steps = new Map([[key(TRAIL_ENTRY), 0]]);
  const queue: Cell[] = [TRAIL_ENTRY];
  for (const cell of queue) for (const next of around(cell)) {
    if (steps.has(key(next)) || !open(next) || closed(next)) continue;
    steps.set(key(next), steps.get(key(cell))! + 1); queue.push(next);
  }
  return steps;
}
const reached = walk();

describe('Mappa del sentiero', () => {
  it('ha righe regolari, circa 34 × 46', () => {
    expect([grid.width, grid.height]).toEqual([34, 46]);
  });

  it('dall\'ingresso alla porta ci sono tra 50 e 75 passi', () => {
    const steps = reached.get(key(TRAIL_TOWER.door))!;
    expect(steps).toBeGreaterThanOrEqual(50);
    expect(steps).toBeLessThanOrEqual(75);
  });

  it('parte da uno spiazzo dove i quattro stanno affiancati, lontano dai passaggi', () => {
    expect(TRAIL_PLACES[0]).toEqual(TRAIL_ENTRY);
    expect(new Set(TRAIL_PLACES.map(key)).size).toBe(4);
    const xs = TRAIL_PLACES.map(({ x }) => x).sort((a, b) => a - b);
    expect(xs).toEqual([0, 1, 2, 3].map((i) => xs[0]! + i));
    for (const place of TRAIL_PLACES) {
      expect(place.y).toBe(TRAIL_ENTRY.y);
      expect(open(place)).toBe(true);
      expect(warpAt(TRAIL, place)).toBeUndefined();
    }
  });

  it('torna solo davanti alla Porta di Pietra, da due caselle in fondo', () => {
    expect(TRAIL.warps.map(({ to }) => [to.map, to.cell])).toEqual([0, 1].map(() => ['mondo', { x: 47, y: 13 }]));
    for (const { at } of TRAIL.warps) { expect(at.y).toBe(grid.height - 1); expect(reached.has(key(at))).toBe(true); }
  });

  it('la torre occupa tutta la sua area, e ci si entra solo dalla porta a sud', () => {
    const [x1, y1, x2, y2] = TRAIL_TOWER.area;
    for (const cell of cells.filter(({ x, y }) => x >= x1 && x <= x2 && y >= y1 && y <= y2)) expect(symbol(cell)).toBe(key(cell) === key(TRAIL_TOWER.door) ? 'O' : 'A');
    expect(TRAIL_TOWER.door.y).toBe(y2);
    expect(TRAIL_TOWER.door.x).toBeLessThan(x1 + 5);
  });

  it('sale con almeno quattro tornanti, tra scarpate', () => {
    // Le file in cui la strada passa da un tratto al successivo: solo due caselle, le une sopra le altre.
    const links: number[] = [];
    for (let y = LIGHT_ROW - 1; y < TRAIL_ENTRY.y - 2; y += 1) {
      const row = cells.filter((cell) => cell.y === y && symbol(cell) === ',').map(({ x }) => x);
      if (row.length === 2 && row[1] === row[0]! + 1 && links.at(-1) !== row[0]) links.push(row[0]!);
    }
    const turns = links.slice(1).map((x, i) => Math.sign(x - links[i]!));
    expect(turns.filter((turn, i) => turn !== turns[i - 1]).length).toBeGreaterThanOrEqual(5);
    expect(cells.filter((cell) => symbol(cell) === 'R').length).toBeGreaterThan(200);
  });

  it('il percorso è uno solo: nessun anello e nessuna scorciatoia tra i tornanti', () => {
    // Senza anelli ogni casella chiusa è collegata, anche in diagonale, al bordo della mappa.
    const free = (cell: Cell): boolean => grid.isWalkable(cell);
    const inside = ({ x, y }: Cell): boolean => x >= 0 && y >= 0 && x < grid.width && y < grid.height;
    const queue = cells.filter((cell) => !free(cell) && (cell.x === 0 || cell.y === 0 || cell.x === grid.width - 1 || cell.y === grid.height - 1));
    const outer = new Set(queue.map(key));
    for (const { x, y } of queue) for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) {
      const next = { x: x + dx, y: y + dy };
      if (inside(next) && !free(next) && !outer.has(key(next))) { outer.add(key(next)); queue.push(next); }
    }
    // Le uniche isole sono cartelli e falò negli spiazzi.
    for (const cell of cells.filter((c) => !free(c) && !outer.has(key(c)))) expect(['!', 'f']).toContain(symbol(cell));
    // E ogni tratto orizzontale è separato dagli altri: chiusa una strozzatura, non si arriva in cima.
    for (let y = TRAIL_TOWER.door.y + 5; y < TRAIL_ENTRY.y - 1; y += 1) {
      expect(walk((cell) => cell.y === y).has(key(TRAIL_TOWER.door))).toBe(false);
    }
  });

  it('non ha rami lunghi: ogni casella è sulla strada o a un passo, spiazzi compresi', () => {
    const [, , , bottom] = TRAIL_TOWER.area;
    for (const cell of cells.filter((c) => symbol(c) === '.' && c.y > bottom + 4 && c.y < TRAIL_ENTRY.y - 1)) {
      expect(around(cell).some((next) => symbol(next) === ',')).toBe(true);
    }
  });

  it('da LIGHT_ROW passa per forza chi sale', () => {
    expect(LIGHT_ROW).toBeGreaterThan(TRAIL_TOWER.door.y);
    expect(LIGHT_ROW).toBeLessThan(TRAIL_TOWER.door.y + 10);
    expect(walk((cell) => cell.y === LIGHT_ROW).has(key(TRAIL_TOWER.door))).toBe(false);
  });

  it('ha i cinque oggetti dal basso, fuori dalla strada e raggiungibili', () => {
    expect(CURIOS.map(({ id }) => id)).toEqual(['mantello', 'insegna', 'lancia', 'amuleto', 'zampa']);
    const along = CURIOS.map(({ cell }) => {
      expect(symbol(cell)).toBe('.');
      const from = around(cell).filter((next) => symbol(next) === ',' && reached.has(key(next)));
      expect(from.length).toBeGreaterThan(0);
      return reached.get(key(from[0]!))!;
    });
    expect(along).toEqual([...along].sort((a, b) => a - b));
    // Uno per tratto: tra un oggetto e l'altro la strada gira.
    for (let i = 1; i < CURIOS.length; i += 1) expect(CURIOS[i - 1]!.cell.y - CURIOS[i]!.cell.y).toBeGreaterThanOrEqual(2);
  });

  it('ha due cartelli, in basso e accanto alla porta, fuori dalla strada', () => {
    expect(signs.length).toBe(2);
    expect(cells.filter((cell) => symbol(cell) === '!').map(key).sort()).toEqual(signs.map(key).sort());
    for (const sign of signs) expect(around(sign).some((next) => reached.has(key(next)))).toBe(true);
    expect(signs.some(({ y }) => y >= TRAIL_ENTRY.y - 2)).toBe(true);
    expect(signs.some(({ x, y }) => y === TRAIL_TOWER.door.y + 1 && Math.abs(x - TRAIL_TOWER.door.x) <= 3)).toBe(true);
  });

  it('ha il falò in cima, raggiungibile', () => {
    const fires = cells.filter((cell) => symbol(cell) === 'f');
    expect(fires.length).toBe(1);
    expect(fires[0]!.y).toBeLessThan(LIGHT_ROW);
    expect(around(fires[0]!).some((next) => reached.has(key(next)))).toBe(true);
  });
});
