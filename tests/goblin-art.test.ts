import { describe, expect, it } from 'vitest';
import { GOBLIN_ART } from '../src/art/goblinArt';
import type { Pix } from '../src/art/pixels';
import { KO_FRAME, WALKER_IDS, walkerFrames } from '../src/art/walkers';

/** Verdi riservati a miasma e linfa (docs/13-stile.md). */
const MIASMA = ['#7fb03a', '#8fc040', '#b4e050', '#d8f090', '#d3ea8e', '#c8e070'];
const WALKERS = ['sgherro', 'corazzato', 'gozzo', 'pastoperlupi'] as const;

const pixels = (p: Pix): string[] => { const out: string[] = []; p.each((c, x, y) => out.push(`${x},${y},${c}`)); return out; };
const colors = (p: Pix): Set<string> => { const used = new Set<string>(); p.each((c) => used.add(c)); return used; };
const top = (p: Pix): number => { let high = p.h; p.each((_, __, y) => { high = Math.min(high, y); }); return high; };

describe('Goblin in battaglia', () => {
  it('ci sono le cinque figure, 64x64 e coi piedi in fondo', () => {
    expect(Object.keys(GOBLIN_ART)).toEqual(['sgherro', 'corazzato', 'corazzato-spentolato', 'gozzo', 'gozzo-svanito']);
    for (const draw of Object.values(GOBLIN_ART)) {
      const p = draw();
      expect([p.w, p.h]).toEqual([64, 64]);
      let low = 0;
      p.each((_, __, y) => { low = Math.max(low, y); });
      expect(low).toBeGreaterThanOrEqual(60);
    }
  });
  it('sono tutte diverse tra loro', () => {
    expect(new Set(Object.values(GOBLIN_ART).map((draw) => pixels(draw()).join(';'))).size).toBe(5);
  });
  it('Gozzo svanito è molto più vuoto, ma gli occhi restano', () => {
    const svanito = GOBLIN_ART['gozzo-svanito']();
    expect(pixels(svanito).length).toBeLessThan(pixels(GOBLIN_ART.gozzo()).length / 3);
    expect(colors(svanito)).toContain('#f2a541');
  });
  it('non usano i verdi del miasma', () => {
    for (const draw of Object.values(GOBLIN_ART)) for (const c of MIASMA) expect(colors(draw())).not.toContain(c);
  });
});

describe.each(WALKERS)('%s sulla mappa', (id) => {
  const frames = walkerFrames(id);
  it('ha i fotogrammi delle altre figure, senza i verdi del miasma', () => {
    expect(WALKER_IDS).toContain(id);
    expect(frames).toHaveLength(KO_FRAME + 1);
    for (const frame of frames) {
      expect([frame.w, frame.h]).toEqual([16, 24]);
      for (const c of MIASMA) expect(colors(frame)).not.toContain(c);
    }
  });
  it('è più basso di un eroe', () => {
    expect(top(frames[0]!)).toBeGreaterThan(top(walkerFrames('sigrid')[0]!));
  });
});
