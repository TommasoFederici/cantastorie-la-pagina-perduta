import { describe, expect, it } from 'vitest';
import { drawCaveBackdrop, drawFlood } from '../src/art/caveBackdrop';
import type { Pix } from '../src/art/pixels';
import { drawCaveProps } from '../src/art/tiles/cave';
import { drawGround, TILE } from '../src/art/world';
import { Grid } from '../src/core/grid';

const MIASMA = ['#7fb03a', '#8fc040', '#b4e050', '#d8f090', '#d3ea8e', '#c8e070'];
const colors = (p: Pix): string[] => { const out: string[] = []; p.each((c) => out.push(c)); return out; };
const ground = drawGround(new Grid(['MMMMMM', 'M;;u^M', 'MHH;sM', 'M;;;xM', 'MMMMMM', 'MMMMMM']), { ground: 'cave' });
/** Luminanza media di una casella. */
const light = (tx: number, ty: number): number => {
  let sum = 0;
  for (let y = ty * TILE; y < (ty + 1) * TILE; y += 1) for (let x = tx * TILE; x < (tx + 1) * TILE; x += 1) {
    const n = parseInt(ground.get(x, y)!.slice(1), 16);
    sum += 0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255);
  }
  return sum / TILE ** 2;
};

describe('grafica della caverna', () => {
  it('la roccia è più scura della terra, anche dove mostra la parete', () => {
    expect(light(0, 5)).toBeLessThan(light(2, 3) - 25);
    expect(light(1, 0)).toBeLessThan(light(2, 3)); // parete vista di fronte
  });

  it('lo sfondo è pieno, di misura giusta', () => {
    const p = drawCaveBackdrop();
    expect([p.w, p.h]).toEqual([240, 160]);
    expect(colors(p)).toHaveLength(240 * 160);
  });

  it('la piena ha tre fotogrammi uguali di misura che coprono lo schermo', () => {
    const frames = drawFlood();
    expect(frames.map((f) => [f.w, f.h])).toEqual([[264, 224], [264, 224], [264, 224]]);
    // una fascia piena alta quanto lo schermo, larga più dello schermo
    for (const f of frames) for (let y = 25; y < 25 + 160; y += 1) for (let x = 0; x < f.w; x += 1) expect(f.get(x, y) ? '' : `${x},${y}`).toBe('');
  });

  it('niente verdi del miasma', () => {
    const all = [ground, drawCaveBackdrop(), ...drawFlood(), ...Object.values(drawCaveProps()).flat()];
    expect(all.flatMap(colors).filter((c) => MIASMA.includes(c))).toEqual([]);
  });
});
