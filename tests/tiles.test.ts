import { describe, expect, it } from 'vitest';
import { propFrame } from '../src/art/terrain';
import { drawGround, drawProps, PROPS } from '../src/art/world';
import { Grid, SYMBOLS } from '../src/engine/grid';

const props = drawProps();
/** Disegnati a parte dalla scena, perché occupano più caselle. */
const APART = ['well', 'gate', 'doubleGrave', 'dragon'];
const pixels = (rows: string[]): string => { let out = ''; drawGround(new Grid(rows)).each((c) => { out += c; }); return out; };

describe('Disegno delle caselle', () => {
  const plain = pixels(['...', '...', '...']);
  it.each(Object.entries(SYMBOLS).filter(([, kind]) => kind !== 'ground'))('%s (%s) ha un disegno', (symbol, kind) => {
    const art = PROPS[kind];
    if (art) {
      const frames = props[art.key];
      expect(frames?.length).toBeGreaterThanOrEqual(art.joined ? 4 : art.frames ?? 1);
      if (art.wide) expect(frames![0]!.w).toBe(32);
      for (const { w, h } of frames!) expect([w, h]).toEqual([frames![0]!.w, frames![0]!.h]);
    } else if (!APART.includes(kind)) expect(pixels(['...', `.${symbol}.`, '...'])).not.toBe(plain);
  });
  it('riempie ogni pixel, in ogni tipo di mappa', () => {
    const all = Object.keys(SYMBOLS).filter((symbol) => symbol !== 'T' && symbol !== 'M').join('');
    for (const look of [{}, { ground: 'wood' }, { ground: 'stone', cold: true }, { ground: 'earth' }, { ground: 'cave' }] as const) {
      let count = 0; drawGround(new Grid([all]), look).each(() => { count += 1; });
      expect(count).toBe(all.length * 256);
    }
  });
  it('unisce i mobili in fila e disegna una volta sola quelli larghi', () => {
    const row = (rows: string, art: Parameters<typeof propFrame>[0]) => { const grid = new Grid([rows]); return [...rows].map((_, x) => propFrame(art, grid.at({ x, y: 0 })!, x, 0, (a, b) => grid.at({ x: a, y: b }))); };
    expect(row('lll', PROPS.counter!)).toEqual([1, 2, 3]);
    expect(row('l', PROPS.counter!)).toEqual([0]);
    expect(row('EEEE', PROPS.doubleBed!)).toEqual([0, undefined, 0, undefined]);
  });
});
