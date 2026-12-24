import { Pix, type Point } from '../art/pixels';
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
/** Ragnatela stesa sulle gambe e fissata a terra: raggi e giri di filo che cedono verso il centro, con l'ombra sotto perché si legga. */
function cobweb(): Pix[] {
  const ends: Point[] = [[1, 43], [3, 25], [11, 10], [24, 3], [40, 2], [53, 9], [62, 23], [64, 43], [46, 44], [32, 45], [18, 44]];
  return [0, 1].map((n) => {
    const p = new Pix(66, 47); const [cx, cy] = [32, 25 + n];
    const at = (i: number, k: number): Point => { const [x, y] = ends[i % ends.length]!; return [cx + (x - cx) * k, cy + (y - cy) * k]; };
    for (const [c, off] of [['#5d5872', 1], ['#f4f1ff', 0]] as const) ends.forEach((_, i) => {
      const down = ([x, y]: Point): Point => [x, y + off];
      p.line(c, [down([cx, cy]), down(at(i, 1))]);
      for (const k of [0.28, 0.55, 0.82]) {
        const [a, b] = [at(i, k), at(i + 1, k)]; const [mx, my] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        p.line(c, [down(a), down([mx + (cx - mx) * 0.16, my + (cy - my) * 0.16]), down(b)]);
      }
    });
    return p;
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

/** Mirino: cerchio, quattro tacche e un punto; nel secondo fotogramma si stringe. */
function reticle(): Pix[] {
  return [13, 11].map((r) => {
    const p = new Pix(38, 38);
    for (let i = 0; i < 120; i += 1) { const a = (i / 120) * Math.PI * 2; p.rect(RED!, 18 + Math.cos(a) * r, 18 + Math.sin(a) * r, 2, 2); }
    for (const [x, y] of [[0, -1], [0, 1], [-1, 0], [1, 0]] as const) p.rect(RED!, 18 + x * r - Math.abs(x) * 3, 18 + y * r - Math.abs(y) * 3, 2 + Math.abs(x) * 6, 2 + Math.abs(y) * 6);
    return p.rect(ORANGE!, 18, 18, 2, 2).outline();
  });
}

/** Onde sonore ai due lati della testa, che si allontanano. */
function waves(): Pix[] {
  return [[18], [18, 23], [23, 28]].map((radii) => {
    const p = new Pix(66, 40);
    for (const r of radii) for (let i = -10; i <= 10; i += 1) {
      const a = (i / 10) * 0.6; const [dx, dy] = [Math.cos(a) * r, Math.sin(a) * r];
      p.rect('#efe6cf', 32 + dx, 19 + dy, 2, 2).rect('#efe6cf', 32 - dx, 19 + dy, 2, 2);
    }
    return p.outline();
  });
}

export const status: FxPack = {
  sheets: { 'aura-fire': flames, 'aura-poison': bubbles, 'aura-vines': vines, 'aura-web': cobweb, 'aura-fear': sweat, 'aura-fury': stars, 'aura-aim': reticle, 'aura-shout': waves },
  moves: {},
};
