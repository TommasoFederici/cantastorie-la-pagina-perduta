import { describe, expect, it } from 'vitest';
import { Pix } from '../src/art/pixels';
import { hillShape, hillTones, MEADOW, paintHill, shadeHill } from '../src/art/tiles/hill';
import { drawGround, TILE } from '../src/art/world';
import { TRAIL, TRAIL_TOWER } from '../src/data/trail';
import { Grid, SYMBOLS, type TileKind } from '../src/core/grid';

const light = (c: string): number => { const n = parseInt(c.slice(1), 16); return 0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255); };
/** Luminanza media di una striscia di pixel. */
const strip = (p: Pix, x: number, y: number, w: number, h: number): number => {
  let sum = 0;
  for (let j = y; j < y + h; j += 1) for (let i = x; i < x + w; i += 1) sum += light(p.get(i, j)!);
  return sum / (w * h);
};

describe('grafica della collina', () => {
  it('senza `look.hill` non disegna niente, e le altre mappe restano coi loro colori', () => {
    const size = { w: 48, h: 48 };
    for (const kind of Object.values(SYMBOLS) as TileKind[]) {
      const p = new Pix(48, 48);
      const spot = {
        p, x: 1, y: 1, kind, look: {}, at: () => 'ground' as const, inset: () => 99,
        r: () => { throw new Error(`disegna su ${kind}`); }, each: () => { throw new Error(`disegna su ${kind}`); },
      };
      expect(paintHill(spot, size)).toBe(false);
      expect(shadeHill(spot, size)).toBe(false);
      let count = 0; p.each(() => { count += 1; });
      expect(count).toBe(0);
    }
    expect(MEADOW).toEqual({
      soil: ['#273a3c', '#304a44', '#3b5a4a'], tuft: '#4d7050', tuftShade: '#223336',
      pathEdge: '#4d434e', path: ['#695a60', '#7a6a69', '#8a7872'], pebble: ['#5e5058', '#8d8088', '#a89a9c'],
      grass: ['#23443a', '#2c5540', '#3a6a3e'],
    });
  });

  it('parte dai colori del villaggio, finisce in viola, e la strada stacca sempre dal terreno', () => {
    const size = { w: 544, h: 736 };
    expect(hillTones(100, size.h - 1, size)).toBe(MEADOW);
    const top = hillTones(100, 0, size);
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(top.soil[1].slice(i, i + 2), 16));
    expect(b).toBeGreaterThan(g!); expect(r).toBeGreaterThan(0x2c);
    for (let py = 0; py < size.h; py += 7) for (let px = 0; px < size.w; px += 11) {
      const { soil, path } = hillTones(px, py, size);
      expect(light(path[1])).toBeGreaterThan(light(soil[2]) + 15);
    }
  });

  it('la scarpata non si ripete da una casella all\'altra', () => {
    const rows = ['........', ...Array<string>(6).fill('.RRRRRR.'), '........'];
    const p = drawGround(new Grid(rows), { hill: true });
    const tiles = new Set<string>();
    for (let y = 1; y <= 6; y += 1) for (let x = 1; x <= 6; x += 1) {
      let out = '';
      for (let j = 0; j < TILE; j += 1) for (let i = 0; i < TILE; i += 1) out += p.get(x * TILE + i, y * TILE + j);
      tiles.add(out);
    }
    expect(tiles.size).toBe(36);
  });

  it('i gradini di una casella si leggono come curve, e il disegno resta fedele a dove si cammina', () => {
    const grid = new Grid(TRAIL.rows); const { slope } = hillShape(grid); const w = grid.width * TILE;
    const solid = (px: number, py: number): boolean => slope[py * w + px]! > 0.5;
    const tower = TRAIL_TOWER.area;
    for (let y = 0; y < grid.height; y += 1) for (let x = 0; x < grid.width; x += 1) {
      const [px, py] = [x * TILE + 8, y * TILE + 8];
      if (grid.isWalkable({ x, y })) expect(solid(px, py), `${x},${y}`).toBe(false);
      // Accanto alla torre il pendio si apre in un po' di prato, che però non arriva alla base.
      else if (['cliff', 'tree'].includes(grid.at({ x, y })!) && (y > tower[3] - 2 || x < tower[0] - 2 || x > tower[2] + 2)) expect(solid(px, py), `${x},${y}`).toBe(true);
    }
    // Lungo una diagonale di caselle il bordo non ha tratti dritti da un'intera casella.
    const steps = new Grid(Array.from({ length: 12 }, (_, y) => 'R'.repeat(y) + '.'.repeat(12 - y)));
    const field = hillShape(steps).slope; const size = 12 * TILE; const edge: number[] = [];
    for (let py = 3 * TILE; py < 9 * TILE; py += 1) { let px = 0; while (field[py * size + px]! > 0.5) px += 1; edge.push(px); }
    let run = 1; let longest = 1;
    for (let i = 1; i < edge.length; i += 1) { run = edge[i] === edge[i - 1] ? run + 1 : 1; longest = Math.max(longest, run); }
    expect(longest).toBeLessThan(TILE / 2);
  });

  it('il ciglio è più chiaro del piede, con ogni altezza di fascia e in ogni punto della salita', () => {
    const rows: string[] = ['......'];
    const bands: [number, number][] = [];
    for (const tall of [1, 2, 3, 4, 1, 2, 3, 4]) {
      bands.push([rows.length, tall]);
      rows.push(...Array<string>(tall).fill('RRRRRR'), '......', '......');
    }
    const p = drawGround(new Grid(rows), { hill: true });
    for (const [y, tall] of bands) {
      const rim = strip(p, 0, y * TILE, 6 * TILE, 3); const foot = strip(p, 0, (y + tall) * TILE - 3, 6 * TILE, 3);
      expect(rim).toBeGreaterThan(foot + 30);
      // Ai piedi l'ombra cade sul terreno.
      expect(strip(p, 0, (y + tall) * TILE, 6 * TILE, 3)).toBeLessThan(strip(p, 0, (y + tall) * TILE + 8, 6 * TILE, 3));
    }
  });
});
