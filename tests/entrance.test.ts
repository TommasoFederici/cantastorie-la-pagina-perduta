import { describe, expect, it } from 'vitest';
import { entrance, rowAt } from '../src/fx/entrance';

const draw = (name: string) => entrance.sheets[`entrance-${name}`]!();

describe('sipario di ingresso in battaglia', () => {
  it("le file d'erba al loro posto coprono tutto il quadro", () => {
    const rows = draw('grass');
    let holes = 0;
    for (let y = 0; y < 160; y += 1) for (let x = 0; x < 240; x += 1) if (!rows.some((row, i) => row.get(x - rowAt(i).x, y - rowAt(i).y))) holes += 1;
    expect(holes).toBe(0);
  });
  it('le due metà chiuse non lasciano fessure, né contro gli adepti né contro i capi', () => {
    const [hero] = draw('hero');
    for (const foe of draw('foe')) {
      let holes = 0;
      for (let y = 0; y < foe.h; y += 1) for (let x = 0; x < foe.w; x += 1) if (!hero!.get(x, y) && !foe.get(x, y)) holes += 1;
      expect(holes).toBe(0);
    }
  });
});
