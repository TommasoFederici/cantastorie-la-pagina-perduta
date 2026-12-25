import { describe, expect, it } from 'vitest';
import { propFrame } from '../src/art/terrain';
import { drawGround, drawProps, PROPS } from '../src/art/world';
import { MAPS } from '../src/data/maps';
import { CURIOS, TRAIL, TRAIL_PLACES, TRAIL_TOWER } from '../src/data/trail';
import { Grid, SYMBOLS } from '../src/engine/grid';
import { checkMaps } from '../src/engine/maps';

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
    for (const look of [{}, { ground: 'wood' }, { ground: 'stone', cold: true }, { ground: 'earth' }, { ground: 'cave' }, { hill: true }] as const) {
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
  it('la ruota poggia su ciò che ha accanto, e il fango si vede anche in casa', () => {
    const corner = (rows: string[], look = {}) => { const p = drawGround(new Grid(rows), look); let out = ''; for (let y = 20; y < 26; y += 1) for (let x = 20; x < 28; x += 1) out += p.get(x, y); return out; };
    const [wet, dry] = [corner(['^^^', '^W^', '^^^']), corner(['NNN', 'NWN', 'NNN'])];
    expect(wet).toBe(corner(['^^^', '^^^', '^^^']));
    expect(dry).not.toBe(wet);
    const cellar = { ground: 'stone', cold: true };
    expect(corner(['___', '_N_', '___'], cellar)).not.toBe(corner(['___', '___', '___'], cellar));
  });
  it('fango e scarpata fermano il passo', () => {
    const grid = new Grid(['NR']);
    expect([0, 1].map((x) => grid.isWalkable({ x, y: 0 }))).toEqual([false, false]);
  });
  it('il sentiero è una mappa valida e la torre si disegna tutta', () => {
    expect(checkMaps([...MAPS.filter(({ id }) => id !== TRAIL.id), TRAIL])).toEqual([]);
    const grid = new Grid(TRAIL.rows);
    for (const cell of [...TRAIL_PLACES, TRAIL_TOWER.door]) expect(grid.isWalkable(cell)).toBe(true);
    expect(new Set(CURIOS.map(({ id }) => id)).size).toBe(5);
    const [x1, y1, x2, y2] = TRAIL_TOWER.area;
    const tower = drawGround(grid, TRAIL.look); const bare = drawGround(grid, { hill: true });
    let changed = 0;
    for (let y = y1 * 16; y < (y2 + 1) * 16; y += 1) for (let x = x1 * 16; x < (x2 + 1) * 16; x += 1) { expect(tower.get(x, y)).toBeDefined(); if (tower.get(x, y) !== bare.get(x, y)) changed += 1; }
    expect(changed).toBeGreaterThan(1000);
  });
});
