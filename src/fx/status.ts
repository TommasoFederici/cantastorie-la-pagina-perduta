import { Pix } from '../art/pixels';
import type { FxPack } from './stage';

const [RED, ORANGE, YELLOW] = ['#c8402f', '#f2a541', '#fbe9a0'];

function flames(): Pix[] {
  return [0, 1, 2].map((n) => {
    const p = new Pix(48, 40);
    [6, 15, 25, 34, 42].forEach((x, i) => {
      const h = 9 + ((i * 5 + n * 4) % 9); const lean = ((i + n) % 3) - 1;
      p.poly(RED!, [[x - 4, 38], [x - 3, 38 - h * 0.6], [x + lean * 2, 38 - h], [x + 3, 38 - h * 0.5], [x + 4, 38]]);
      p.poly(ORANGE!, [[x - 2, 38], [x - 2, 38 - h * 0.4], [x + lean, 38 - h * 0.65], [x + 2, 38 - h * 0.3], [x + 3, 38]]);
      p.rect(YELLOW!, x - 1, 38 - Math.round(h * 0.25), 2, Math.round(h * 0.25));
    });
    return p.dot(ORANGE!, 10 + n * 9, 14 - n * 3).dot(YELLOW!, 36 - n * 7, 9 + n * 4);
  });
}
function bubbles(): Pix[] {
  return [0, 1, 2, 3].map((n) => {
    const p = new Pix(44, 44);
    [[8, 0, 2], [34, 2, 3], [20, 1, 1.6], [40, 3, 1.6]].forEach(([x, late, r]) => {
      const step = (n + late!) % 4; const y = 38 - step * 10;
      if (step < 3) p.ellipse('#4f7a2c', x!, y, r! + 0.6, r! + 0.6).ellipse('#8fbf3c', x!, y, r! - 0.4, r! - 0.4).dot('#e4f3a8', x! - 1, y - 1);
      else p.dot('#8fbf3c', x! - 2, y).dot('#8fbf3c', x! + 2, y).dot('#8fbf3c', x!, y - 2);
    });
    return p;
  });
}
function vines(): Pix[] {
  return [0, 1].map((n) => {
    const p = new Pix(54, 32);
    for (const [y, dip] of [[8, 5], [17, 6], [26, 4]] as const) {
      const at = (x: number): number => y + Math.sin((x / 54) * Math.PI) * (dip + n) - 2;
      for (let x = 3; x < 51; x += 1) p.rect('#2f4a2c', x, at(x), 1, 4).rect('#5f8f42', x, at(x), 1, 2);
      for (let x = 8 + (y % 5); x < 48; x += 11) p.rect('#d3cab1', x, at(x) - 2, 1, 2).rect('#8fbf5c', x + 4, at(x) + 3, 3, 2);
    }
    return p.outline();
  });
}
function sweat(): Pix[] {
  return [0, 1, 2].map((n) => {
    const p = new Pix(30, 16);
    for (const [x, way] of [[5, -1], [15, 0], [25, 1]] as const) {
      const [cx, cy] = [x + way * n, 11 - n * 2 - (way ? 0 : 3)];
      p.line('#8a6fd0', [[cx, cy], [cx + way * 2, cy - 4]], 2).dot('#d9c8ff', cx + way, cy - 2);
    }
    return p;
  });
}
function stars(): Pix[] {
  return [0, 1, 2, 3].map((n) => {
    const p = new Pix(76, 76);
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8 + n / 32) * Math.PI * 2; const [x, y] = [38 + Math.cos(a) * 33, 38 + Math.sin(a) * 33];
      const r = (i + n) % 4 === 0 ? 3 : (i + n) % 2 ? 1 : 2;
      p.line('#9fd0f0', [[x - r, y], [x + r, y]]).line('#9fd0f0', [[x, y - r], [x, y + r]]).dot('#ffffff', x, y);
    }
    return p;
  });
}

export const status: FxPack = {
  sheets: { 'aura-fire': flames, 'aura-poison': bubbles, 'aura-vines': vines, 'aura-fear': sweat, 'aura-fury': stars },
  moves: {},
};
