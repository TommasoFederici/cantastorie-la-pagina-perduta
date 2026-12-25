import { describe, expect, it } from 'vitest';
import { drawCurios } from '../src/art/curios';
import { INK, type Pix } from '../src/art/pixels';
import { CURIOS } from '../src/data/trail';

const art = drawCurios();
const all = Object.entries(art).flatMap(([id, frames]) => frames.map((p, i) => [`${id} ${i}`, p] as const));
const pixels = (p: Pix): [string, number, number][] => { const out: [string, number, number][] = []; p.each((c, x, y) => out.push([c, x, y])); return out; };

describe('grafica degli oggetti del sentiero', () => {
  it('c\'è un disegno per ogni oggetto, e l\'amuleto ha tre fotogrammi', () => {
    expect(Object.keys(art).sort()).toEqual(CURIOS.map(({ id }) => id).sort());
    for (const [id, frames] of Object.entries(art)) expect(frames, id).toHaveLength(id === 'amuleto' ? 3 : 1);
  });

  it.each(all)('%s: larghezza di una casella, altezza e colori nei limiti', (_name, p) => {
    expect(p.w).toBe(16);
    expect(p.h).toBeLessThanOrEqual(32);
    expect(new Set(pixels(p).map(([c]) => c)).size).toBeLessThanOrEqual(16);
  });

  it.each(all)('%s: poggia in fondo alla tela', (_name, p) => {
    expect(pixels(p).some(([, , y]) => y === p.h - 1)).toBe(true);
  });

  // Sul bordo può stare solo il contorno: un colore pieno lì vorrebbe dire che il disegno continua fuori.
  it.each(all)('%s: il contorno non è tagliato', (_name, p) => {
    expect(pixels(p).filter(([c, x, y]) => c !== INK && (x === 0 || y === 0 || x === p.w - 1 || y === p.h - 1))).toEqual([]);
  });

  it('nell\'amuleto si muove solo l\'occhio', () => {
    const [centre, left, right] = art.amuleto as [Pix, Pix, Pix];
    const changed = (a: Pix, b: Pix): string[] => {
      const out: string[] = [];
      for (let y = 0; y < a.h; y += 1) for (let x = 0; x < a.w; x += 1) if (a.get(x, y) !== b.get(x, y)) out.push(`${x},${y}`);
      return out;
    };
    for (const [a, b] of [[centre, left], [centre, right], [left, right]] as const) {
      const diff = changed(a, b);
      expect(diff.length).toBeGreaterThan(0);
      for (const cell of diff) { const [x, y] = cell.split(',').map(Number) as [number, number]; expect(x >= 3 && x <= 12 && y >= 9 && y <= 12, cell).toBe(true); }
    }
  });

  it('il mantello non ha il rosso della tutina', () => {
    const red = ['#8c2a3a', '#c8402f', '#e0644a'];
    expect(pixels(art.mantello[0]!).filter(([c]) => red.includes(c))).toEqual([]);
  });
});
