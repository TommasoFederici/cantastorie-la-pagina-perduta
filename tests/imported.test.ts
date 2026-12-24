import { describe, expect, it } from 'vitest';
import { CREATURE_ART, DRAWN_CREATURES } from '../src/art/creatureArt';
import { IMPORTED } from '../src/art/imported';
import type { Pix } from '../src/art/pixels';

const bottom = (p: Pix) => { let low = 0; p.each((_, __, y) => { low = Math.max(low, y); }); return low; };

describe('Sprite importati', () => {
  it.each(Object.entries(IMPORTED))('%s è 64x64, con al massimo 24 colori tutti validi', (_, { colors, rows }) => {
    expect(rows.length).toBe(64);
    expect(rows.every((row) => /^[0-9a-z.]{64}$/.test(row))).toBe(true);
    expect(colors.length).toBeLessThanOrEqual(24);
    expect(colors.every((c) => /^#[0-9a-f]{6}$/.test(c))).toBe(true);
    for (const row of rows) for (const c of row) if (c !== '.') expect(colors[parseInt(c, 36)]).toBeDefined();
  });
  it.each(Object.keys(DRAWN_CREATURES) as (keyof typeof DRAWN_CREATURES)[])('%s poggia a terra dove poggiava il disegno da codice', (id) => {
    expect(Math.abs(bottom(CREATURE_ART[id]()) - bottom(DRAWN_CREATURES[id]()))).toBeLessThanOrEqual(1);
  });
  it('ogni immagine importata ha un personaggio', () => {
    expect(Object.keys(IMPORTED).filter((id) => !(id in DRAWN_CREATURES))).toEqual([]);
  });
});
