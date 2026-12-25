import { describe, expect, it } from 'vitest';
import { Pix } from '../src/art/pixels';
import { hillTones, MEADOW, paintHill, shadeHill } from '../src/art/tiles/hill';
import { drawGround, TILE } from '../src/art/world';
import { Grid, SYMBOLS, type TileKind } from '../src/core/grid';

const light = (c: string): number => { const n = parseInt(c.slice(1), 16); return 0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255); };
/** Luminanza media di una striscia di pixel. */
const strip = (p: Pix, x: number, y: number, w: number, h: number): number => {
  let sum = 0;
  for (let j = y; j < y + h; j += 1) for (let i = x; i < x + w; i += 1) sum += light(p.get(i, j)!);
  return sum / (w * h);
};

describe('grafica della collina', () => {
  it('fuori dalla scarpata non disegna niente, e le altre mappe restano coi loro colori', () => {
    const size = { w: 48, h: 48 };
    for (const kind of Object.values(SYMBOLS).filter((k): k is TileKind => k !== 'cliff')) {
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
