import { describe, expect, it } from 'vitest';
import { towerRoof } from '../src/art/tiles/tower';

/** Gli ingombri possibili: la porta in basso, in varie colonne. */
const CASES = [8, 9, 10].flatMap((w) => [7, 8, 9].flatMap((h) => [1, 2, 3, 4, 5, 6].filter((x) => x < w - 1).map((x) => ({ w, h, door: { x, y: h - 1 } }))));
const draw = ({ w, h, door }: (typeof CASES)[number]) => towerRoof({ style: 'spire', x: 3, y: 1, w, h }, door);
const GREEN = '#8fae5a';

/** Pixel di un colore, divisi tra ovest ed est di `from`. */
function count(pix: ReturnType<typeof draw>, color: string, from = 0): [number, number] {
  const out: [number, number] = [0, 0];
  pix.each((c, x) => { if (c === color) out[x < from ? 0 : 1] += 1; });
  return out;
}

describe('torre sulla collina', () => {
  it('copre tutto l\'ingombro e lascia vedere il terreno', () => {
    for (const roof of CASES) {
      const pix = draw(roof);
      expect([pix.w, pix.h]).toEqual([roof.w * 16, roof.h * 16]);
      expect(pix.get(0, 0)).toBeUndefined();
      expect(pix.get(pix.w - 1, 0)).toBeUndefined();
    }
  });

  it('ha la porta nella casella chiesta, chiara attorno e piena fino a terra', () => {
    for (const roof of CASES) {
      const pix = draw(roof); const left = roof.door.x * 16; const bottom = roof.h * 16 - 1;
      for (let x = left; x < left + 16; x += 1) expect(pix.get(x, bottom)).toBeDefined();
      expect(pix.get(left, bottom - 6)).toBeDefined();
      expect(pix.get(left + 6, bottom - 8)).toBe('#876458'); // legno dell'anta
    }
  });

  it('ha finestre verdi e il miasma sopra la cima', () => {
    for (const roof of CASES) {
      const pix = draw(roof);
      expect(count(pix, GREEN)[1]).toBeGreaterThan(40);
      let fumes = 0;
      pix.each((c, _x, y) => { if (c === '#7fb03a' && y < 24) fumes += 1; });
      expect(fumes).toBeGreaterThan(10);
    }
  });

  it('mette il corpo basso dal lato della porta con più posto', () => {
    const solid = (door: number) => {
      const pix = draw({ w: 9, h: 8, door: { x: door, y: 7 } });
      // l'ultima striscia di muro in basso, a ovest e a est della porta
      let west = 0; let east = 0;
      for (let x = 0; x < pix.w; x += 1) if (pix.get(x, pix.h - 8)) { if (x < door * 16) west += 1; else if (x >= door * 16 + 16) east += 1; }
      return { west, east };
    };
    expect(solid(2).east).toBeGreaterThan(solid(2).west + 32);
    expect(solid(6).west).toBeGreaterThan(solid(6).east + 32);
  });

  it('regge anche un ingombro basso e senza porta', () => {
    expect(() => towerRoof({ style: 'spire', x: 0, y: 0, w: 8, h: 4 }, { x: 3, y: 3 })).not.toThrow();
    expect(() => towerRoof({ style: 'spire', x: 0, y: 0, w: 10, h: 9 })).not.toThrow();
  });
});
