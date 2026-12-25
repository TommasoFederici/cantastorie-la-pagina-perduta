import { describe, expect, it } from 'vitest';
import { darknessAt, DARKEST, FIRE_RINGS, LANTERN_RINGS, paintDarkness, type Light } from '../src/art/lantern';

const lantern: Light = { x: 120, y: 80, rings: LANTERN_RINGS };
/** Il buio a destra del centro, a distanza `d`. */
const east = (d: number): number => darknessAt(lantern.x + d, lantern.y, [lantern]);

describe('buio delle mappe buie', () => {
  it('in chiaro ci sono circa tre caselle e mezzo', () => {
    expect(east(0)).toBe(0);
    expect(east(55)).toBe(0);
    expect(east(57)).toBeGreaterThan(0);
  });

  it('poi il buio sale in tre gradini fino al 96%', () => {
    const steps = [...new Set(Array.from({ length: 120 }, (_, d) => east(d)))];
    expect(steps).toHaveLength(4);
    expect(steps).toEqual([...steps].sort((a, b) => a - b));
    expect(steps.at(-1)).toBe(DARKEST);
    expect(DARKEST).toBe(0.96);
  });

  it('un fuoco lontano illumina i suoi dintorni', () => {
    const fire: Light = { x: 300, y: 80, rings: FIRE_RINGS };
    expect(darknessAt(300, 80, [lantern])).toBe(DARKEST);
    expect(darknessAt(300, 80, [lantern, fire])).toBe(0);
    expect(darknessAt(320, 100, [lantern, fire])).toBe(0);
  });

  it('tra due luci vale il buio minore', () => {
    const fire: Light = { x: 200, y: 80, rings: FIRE_RINGS };
    for (let x = 100; x < 280; x += 1) {
      expect(darknessAt(x, 80, [lantern, fire])).toBe(Math.min(darknessAt(x, 80, [lantern]), darknessAt(x, 80, [fire])));
    }
  });

  it('l\'immagine dipinta coincide col calcolo, pixel per pixel', () => {
    const [width, height] = [240, 160];
    const painted = new Array<number>(width * height).fill(Number.NaN);
    const fill = (x: number, y: number, w: number, h: number, value: number) => {
      for (let j = Math.max(0, y); j < Math.min(height, y + h); j += 1) for (let i = Math.max(0, x); i < Math.min(width, x + w); i += 1) painted[j * width + i] = value;
    };
    const context = {
      fillStyle: '' as string,
      clearRect(x: number, y: number, w: number, h: number) { fill(x, y, w, h, 0); },
      fillRect(x: number, y: number, w: number, h: number) { fill(x, y, w, h, Number(/([\d.]+)\)$/.exec(this.fillStyle)![1])); },
    };
    const lights: Light[] = [{ x: 61, y: 73, rings: LANTERN_RINGS }, { x: 150, y: 40, rings: FIRE_RINGS }, { x: 250, y: 165, rings: FIRE_RINGS }];
    paintDarkness(context, width, height, lights);
    const expected = painted.map((_, i) => darknessAt(i % width, Math.floor(i / width), lights));
    expect(painted).toEqual(expected);
  });
});
