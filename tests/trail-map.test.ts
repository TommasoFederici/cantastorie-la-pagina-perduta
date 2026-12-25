import { describe, expect, it } from 'vitest';
import { CURIOS, LIGHT_ROW, TRAIL, TRAIL_ENTRY, TRAIL_PLACES, TRAIL_SIGNS, TRAIL_TOWER } from '../src/data/trail';
import { spotName } from '../src/data/maps';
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
    expect(TRAIL_TOWER.door.x).toBe((x1 + x2) / 2);
  });

  /** Le file della salita vera e propria, tra lo spiazzo di partenza e il prato in cima. */
  const climb = Array.from({ length: TRAIL_ENTRY.y - LIGHT_ROW - 1 }, (_, i) => LIGHT_ROW + i);

  it('è larga almeno due caselle ovunque: in fila si passa senza strozzature', () => {
    // Un quadrato di 2 × 2 va dall'ingresso alla porta senza uscire dal calpestabile, e copre tutta la strada.
    const fits = ({ x, y }: Cell): boolean => [[0, 0], [1, 0], [0, 1], [1, 1]].every(([dx, dy]) => open({ x: x + dx!, y: y + dy! }));
    const seen = new Set([key(TRAIL_ENTRY)]); const queue: Cell[] = [TRAIL_ENTRY];
    expect(fits(TRAIL_ENTRY)).toBe(true);
    for (const cell of queue) for (const next of around(cell)) if (fits(next) && !seen.has(key(next))) { seen.add(key(next)); queue.push(next); }
    expect(seen.has(key({ x: TRAIL_TOWER.door.x, y: TRAIL_TOWER.door.y + 1 }))).toBe(true);
    const covered = new Set(queue.flatMap(({ x, y }) => [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]].map(([a, b]) => `${a},${b}`)));
    expect(cells.filter((cell) => symbol(cell) === ',' && !covered.has(key(cell)))).toEqual([]);
  });

  it('la larghezza varia, con qualche slargo', () => {
    // Il lato del quadrato più grande che contiene la casella.
    const width = (cell: Cell): number => {
      for (let side = 6; side > 1; side -= 1) for (let dy = 0; dy < side; dy += 1) for (let dx = 0; dx < side; dx += 1) {
        const all = Array.from({ length: side * side }, (_, i) => ({ x: cell.x - dx + (i % side), y: cell.y - dy + Math.floor(i / side) }));
        if (all.every((c) => climb.includes(c.y) && open(c))) return side;
      }
      return 1;
    };
    const widths = cells.filter((cell) => climb.includes(cell.y) && symbol(cell) === ',').map(width);
    const share = (test: (side: number) => boolean) => widths.filter(test).length / widths.length;
    expect(share((side) => side === 2)).toBeGreaterThan(0.1);
    expect(share((side) => side === 3)).toBeGreaterThan(0.2);
    expect(share((side) => side >= 4)).toBeGreaterThan(0.05);
  });

  it('i bordi vanno a gradini: nessun tratto dritto lungo', () => {
    const runs: number[] = [];
    const follow = (lines: number, length: number, border: (line: number, i: number) => boolean) => {
      for (let line = 0; line < lines; line += 1) {
        let run = 0;
        for (let i = 0; i <= length; i += 1) { if (i < length && border(line, i)) run += 1; else { if (run) runs.push(run); run = 0; } }
      }
    };
    const on = (cell: Cell): boolean => climb.includes(cell.y) && grid.isWalkable(cell);
    const off = (cell: Cell): boolean => climb.includes(cell.y) && !grid.isWalkable(cell);
    for (const side of [-1, 1]) {
      follow(grid.height, grid.width, (y, x) => on({ x, y }) && off({ x, y: y + side }));
      follow(grid.width, grid.height, (x, y) => on({ x, y }) && off({ x: x + side, y }));
    }
    expect(Math.max(...runs)).toBeLessThanOrEqual(7);
    expect(runs.reduce((sum, run) => sum + run, 0) / runs.length).toBeLessThan(2.5);
  });

  it('cambia verso almeno tre volte, con tratti di lunghezza e pendenza diverse', () => {
    // Il cammino più breve al centro della strada, letto come spostamenti a destra e a sinistra.
    const middle = [...reached].filter(([k]) => symbol({ x: Number(k.split(',')[0]), y: Number(k.split(',')[1]) }) === ',');
    const at = Array.from({ length: Math.max(...middle.map(([, steps]) => steps)) + 1 }, (_, steps) => middle.filter(([, s]) => s === steps).map(([k]) => k.split(',').map(Number)))
      .filter((group) => group.length).map((group) => [0, 1].map((axis) => group.reduce((sum, cell) => sum + cell[axis]!, 0) / group.length) as [number, number]);
    const legs: { across: number; up: number }[] = []; let from = at[0]!; let far = at[0]!;
    for (const now of at) {
      const way = Math.sign(far[0] - from[0]);
      if (!way || (now[0] - far[0]) * way >= 0) { if (way || Math.abs(now[0] - from[0]) >= 1) far = now; continue; }
      if (Math.abs(now[0] - far[0]) >= 3) { legs.push({ across: Math.abs(far[0] - from[0]), up: from[1] - far[1] }); from = far; far = now; }
    }
    legs.push({ across: Math.abs(far[0] - from[0]), up: from[1] - far[1] });
    expect(legs.length).toBeGreaterThanOrEqual(4);
    const lengths = legs.map(({ across }) => across); const slopes = legs.map(({ across, up }) => up / across);
    expect(Math.max(...lengths) - Math.min(...lengths)).toBeGreaterThan(3);
    expect(Math.max(...slopes)).toBeGreaterThan(Math.min(...slopes) * 1.4);
    expect(cells.filter((cell) => symbol(cell) === 'R').length).toBeGreaterThan(200);
  });

  it('gli alberi non coprono la strada', () => {
    // La chioma sale di due caselle: dove la strada passa dietro un albero non si vedrebbe chi cammina.
    for (const { x, y } of cells.filter((cell) => symbol(cell) === 'T' && cell.y < TRAIL_ENTRY.y + 2)) {
      for (const up of [1, 2]) expect(grid.isWalkable({ x, y: y - up }), `${x},${y}`).toBe(false);
    }
  });

  it('nessuna casella calpestabile resta isolata', () => {
    expect(cells.filter((cell) => open(cell) && !reached.has(key(cell)))).toEqual([]);
  });

  it('il percorso è uno solo: nessun anello e nessuna scorciatoia tra le curve', () => {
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
    // E ogni fila si attraversa per forza: chiusa quella, non si arriva in cima.
    for (let y = TRAIL_TOWER.door.y + 5; y < TRAIL_ENTRY.y - 1; y += 1) {
      expect(walk((cell) => cell.y === y).has(key(TRAIL_TOWER.door))).toBe(false);
    }
  });

  it('non ha rami lunghi: ogni casella è sulla strada o a un passo, spiazzi compresi', () => {
    for (const cell of cells.filter((c) => symbol(c) === '.' && climb.includes(c.y) && c.y < TRAIL_ENTRY.y - 2)) {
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
    // L'alone non arriva a tingere il muro della torre.
    expect(fires[0]!.x - TRAIL_TOWER.area[2]).toBeGreaterThanOrEqual(3);
    // Una veglia già fatta resta fatta.
    expect(spotName(TRAIL.id, fires[0]!)).toBe('51,9');
  });
});
