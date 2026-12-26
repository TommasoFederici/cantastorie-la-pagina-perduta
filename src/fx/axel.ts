import { noise, Pix, type Point } from '../art/pixels';
import type { FxPack, Stage } from './stage';

const [DARK, RED, ORANGE, YELLOW] = ['#6e2230', '#c8402f', '#f2a541', '#fbe9a0'] as const;
const SHADOW = '#1c1024';

/** Colora una sagoma come fuoco: rossa sul bordo, gialla dove è più spessa. */
function burn(p: Pix, orange = 2, yellow = 4): Pix {
  const deep = (x: number, y: number): number => {
    for (let d = 1; d < yellow; d += 1) if (!p.get(x - d, y) || !p.get(x + d, y) || !p.get(x, y - d) || !p.get(x, y + d)) return d;
    return yellow;
  };
  const out = new Pix(p.w, p.h);
  p.each((_, x, y) => { const d = deep(x, y); out.dot(d >= yellow ? YELLOW : d >= orange ? ORANGE : RED, x, y); });
  return out;
}
const stamp = (on: Pix, from: Pix): Pix => { from.each((c, x, y) => on.dot(c, x, y)); return on; };
/** Curva morbida per tre punti, con lo spessore che cambia da `a` a `b`. */
function taper(p: Pix, [x1, y1]: Point, [x2, y2]: Point, [x3, y3]: Point, a: number, b: number): Pix {
  for (let i = 0; i <= 80; i += 1) {
    const t = i / 80; const u = 1 - t; const r = (a + (b - a) * t) / 2;
    p.ellipse(RED, u * u * x1 + 2 * u * t * x2 + t * t * x3, u * u * y1 + 2 * u * t * y2 + t * t * y3, r, r);
  }
  return p;
}

const dart = (): Pix[] => [0, 1, 2].map((n) => {
  const p = new Pix(36, 14).ellipse(RED, 27, 7, 7, 5).poly(RED, [[28, 1], [16, 3], [2 + n * 3, 4 + n], [13, 7], [5 - n * 2, 10 - n], [18, 12], [28, 13]]);
  return burn(p).dot(ORANGE, 1 + n * 2, 9 - n * 2).dot(RED, 8 - n * 2, 2 + n);
});
const burst = (): Pix[] => [11, 20, 23].map((r, n) => {
  const p = new Pix(48, 48);
  const star: Point[] = [...Array(20).keys()].map((i) => { const a = (i / 20) * Math.PI * 2 + n * 0.2; const k = i % 2 ? r * 0.55 : r * (0.85 + noise(i, n) * 0.3); return [24 + Math.cos(a) * k, 24 + Math.sin(a) * k]; });
  const fire = burn(p.poly(RED, star), 3, 7);
  // Nell'ultimo fotogramma lo scoppio è vuoto: restano solo le lingue esterne.
  if (n < 2) return fire;
  const ring = new Pix(48, 48);
  fire.each((c, x, y) => { if (Math.hypot(x - 24, y - 24) > 11 + noise(x >> 1, y >> 1) * 3) ring.dot(c === YELLOW ? ORANGE : c, x, y); });
  return ring;
});

/** Spirale attorno al bersaglio: metà davanti, metà dietro. Sale nei primi tre fotogrammi, poi gira. */
const swirl = (front: boolean) => (): Pix[] => [0, 1, 2, 3, 4, 5].map((n) => {
  const p = new Pix(64, 78); const top = [0.36, 0.7, 1][n] ?? 1;
  for (let i = 0; i <= 420; i += 1) {
    const t = i / 420; if (t > top) break;
    const a = t * Math.PI * 5 - n * 1.3; if (Math.sin(a) > 0 !== front) continue;
    const fat = Math.max(0.8, (front ? 4 : 2.6) * Math.min(1, (top - t) * 5 + 0.25) * Math.abs(Math.sin(a)) ** 0.6);
    const [x, y] = [32 + Math.cos(a) * (25 - t * 9), 68 - t * 58 + Math.sin(a) * 5];
    p.ellipse(RED, x, y, fat * 0.7, fat);
    if (front && i % 14 === 0) p.poly(RED, [[x - 3, y], [x - 4 - (i % 3), y - fat - 5], [x + 3, y]]);
  }
  const fire = front ? burn(p, 2, 4) : p;
  for (let i = 0; i < 5; i += 1) fire.dot(i % 2 ? ORANGE : YELLOW, 6 + noise(i, 1) * 52, 70 - ((noise(i, 2) * 60 + n * 9) % 66));
  return fire;
});

const wave = (): Pix[] => [13, 19, 25].map((r) => {
  const p = new Pix(24, 56);
  for (let i = -50; i <= 50; i += 1) {
    const a = (i / 50) * 1.05; const fat = Math.cos(a * 1.4) * 2.8;
    for (let k = -fat; k <= fat; k += 0.5) p.dot(k > fat * 0.3 ? YELLOW : k > -fat * 0.4 ? ORANGE : RED, 19 - r + Math.cos(a) * (r + k), 28 + Math.sin(a) * (r + k));
  }
  return p;
});

/** Testa di drago d'ombra, prima chiusa e poi ruggente. */
const shade = (): Pix[] => [0, 1].map((n) => {
  const p = new Pix(96, 84); const up = n * 4; const jaw = n * 11;
  p.poly(SHADOW, [[0, 74], [4, 56], [20, 34 - up], [44, 30 - up], [50, 56], [46, 72], [38, 62], [32, 82], [25, 66], [15, 84], [11, 66]]);
  p.poly(SHADOW, [[28, 34 - up], [38, 22 - up], [52, 19 - up], [66, 26 - up], [84, 27 - up], [92, 33 - up], [91, 41 - up], [72, 43 - up], [48, 50], [28, 52]]);
  p.poly(SHADOW, [[34, 44], [50, 45], [66, 45 + jaw], [84, 44 + jaw], [82, 51 + jaw], [62, 55 + jaw], [38, 60]]);
  p.poly(SHADOW, [[44, 24 - up], [26, 14 - up], [10, 2], [16, 18 - up], [32, 34 - up]]).poly(SHADOW, [[30, 34 - up], [14, 30 - up], [2, 22], [10, 38 - up], [30, 46]]);
  for (const x of [66, 74, 82]) p.poly(SHADOW, [[x, 41 - up], [x + 6, 41 - up], [x + 4, 47 - up]]);
  for (const x of [68, 76]) p.poly(SHADOW, [[x, 47 + jaw], [x + 5, 47 + jaw], [x + 3, 41 + jaw]]);
  p.line(DARK, [[40, 24 - up], [52, 21 - up], [66, 28 - up], [84, 29 - up], [90, 34 - up]], 2).line(DARK, [[14, 8], [26, 17 - up], [40, 25 - up]], 2);
  return p.poly(RED, [[52, 29 - up], [64, 33 - up], [54, 35 - up]]).rect(YELLOW, 56, 31 - up, 3, 3);
});

/** Punte delle dita dell'ala per ogni battito: polso, poi dita dall'esterno all'interno. */
const WINGS: readonly (readonly Point[])[] = [
  [[64, 15], [42, 1], [24, 6], [18, 21], [30, 35]],
  [[54, 25], [26, 12], [9, 23], [11, 37], [30, 44]],
  [[50, 58], [34, 80], [22, 72], [19, 60], [32, 50]],
];
function wing(p: Pix, n: number, dx: number, far: boolean): void {
  const root: Point = [72 + dx, 44]; const [wrist, ...tips] = WINGS[n]!.map(([x, y]): Point => [x + dx, y]);
  // Il bordo tra due dita rientra verso il polso.
  const edge = tips.flatMap((tip, i): Point[] => { const next = tips[i + 1]; return next ? [tip, [(tip[0] + next[0]) * 0.4 + wrist![0] * 0.2, (tip[1] + next[1]) * 0.4 + wrist![1] * 0.2]] : [tip]; });
  p.poly(far ? DARK : RED, [root, wrist!, ...edge, [52 + dx, 50]]);
  for (const tip of tips) p.line(far ? RED : ORANGE, [wrist!, tip]);
  p.line(far ? RED : YELLOW, [root, wrist!, tips[0]!], far ? 2 : 3);
}
function dragonBody(n: number): Pix {
  const p = new Pix(144, 84); const sway = [-3, 0, 3][n]!;
  // Coda e corpo che sfuma in lingue di fuoco.
  taper(p, [52, 52], [26, 62 + sway], [2, 44 - sway], 15, 1);
  for (const [x, y, len] of [[52, 45, 34], [46, 56, 36], [62, 57, 30], [26, 54, 22]] as const) p.poly(RED, [[x, y - 4], [x - len * 0.5, y + sway], [x - len - sway, y + (y > 50 ? 9 : -7) + sway], [x - len * 0.4, y + 5], [x, y + 5]]);
  p.ellipse(RED, 62, 51, 19, 11);
  // Zampe tese in avanti.
  taper(p, [70, 58], [76, 68], [88, 66], 7, 3).poly(RED, [[86, 63], [95, 64], [89, 67], [94, 70], [85, 69]]);
  // Collo a esse e creste.
  taper(p, [66, 50], [92, 62], [104, 35], 21, 15);
  for (const [x, y] of [[80, 45], [88, 41], [94, 34]] as const) p.poly(RED, [[x + 5, y + 3], [x - 7, y - 6 + sway * 0.5], [x - 4, y + 5]]);
  // Testa: cranio e muso, poi mandibola spalancata.
  p.poly(RED, [[95, 32], [101, 22], [110, 18], [119, 22], [130, 22], [137, 26], [138, 32], [124, 34], [113, 40], [100, 44]]);
  p.poly(RED, [[98, 38], [110, 39], [118, 46], [131, 49], [127, 54], [113, 53], [98, 47]]);
  return p;
}
function dragon(n: number): Pix {
  const p = new Pix(144, 84); wing(p, n, 14, true);
  stamp(p, burn(dragonBody(n), 2, 6));
  for (const x of [121, 128, 134]) p.poly(YELLOW, [[x, 32], [x + 4, 32], [x + 2, 38]]);
  for (const x of [119, 125]) p.poly(YELLOW, [[x, 49], [x + 4, 49], [x + 3, 43]]);
  // Corna, sopracciglio, occhio, narice.
  p.poly(YELLOW, [[108, 19], [98, 12], [84, 9], [94, 18], [103, 26]]).line(ORANGE, [[88, 12], [96, 17], [104, 24]]).poly(ORANGE, [[100, 26], [90, 22], [80, 23], [90, 28], [98, 32]]);
  p.poly(DARK, [[111, 24], [120, 28], [113, 29]]).dot(YELLOW, 115, 27).dot(DARK, 134, 26).line(DARK, [[100, 40], [108, 38], [114, 40]]);
  wing(p, n, 0, false);
  return p;
}
/** Tre battiti d'ala, poi due fotogrammi in cui il drago si disfa in braci. */
const dragons = (): Pix[] => [0, 1, 2, 3, 4].map((n) => {
  const whole = dragon(n < 3 ? n : n === 3 ? 1 : 0); if (n < 3) return whole;
  const p = new Pix(144, 84);
  whole.each((c, x, y) => { if (noise(x >> 1, y >> 1, n) > (n === 3 ? 0.35 : 0.72) + (72 - x) / 400) p.dot(c, x - (n - 2) * 2, y); });
  return p;
});
/** Colonna di fuoco con la base in fondo al disegno. */
const pillar = (): Pix[] => [30, 62, 70, 40].map((h, n) => {
  const p = new Pix(56, 76);
  [10, 19, 28, 37, 46].forEach((x, i) => { const tall = h * (1 - Math.abs(i - 2) * 0.2) * (0.85 + noise(i, n) * 0.2); const lean = ((i + n) % 3) * 3 - 3; p.poly(RED, [[x - 5, 74 - Math.abs(i - 2)], [x - 7, 75 - tall * 0.4], [x + lean, 75 - tall], [x + 6, 75 - tall * 0.45], [x + 5, 74 - Math.abs(i - 2)]]); });
  return burn(p.ellipse(RED, 28, 70, 22, 5), 3, 9);
});
const smoke = (): Pix[] => [3, 5, 6].map((r, n) => new Pix(24, 20).ellipse('#6f6a80', 9 + n, 12 - n * 2, r, r * 0.8).ellipse('#9a94a8', 14 + n, 9 - n, r * 0.8, r * 0.7));

/** Batte le ali finché non arriva `ms`. */
async function flap(s: Stage, image: ReturnType<Stage['put']>, ms: number): Promise<void> {
  for (let t = 0, i = 0; t < ms; t += 80, i += 1) { image.setFrame([0, 1, 2, 1][i % 4]!); await s.wait(80); }
}
/** Il drago si forma a metà, tossisce e ricade addosso ad Axel. */
async function flop(s: Stage): Promise<void> {
  const small = s.put('axel-dragon', s.from.x - s.way * 14, 58, { frame: 4, alpha: 0 }).setScale(0.5);
  void s.shade(0.35, 200);
  void s.move(small, { y: 34, alpha: 1 }, 260, 'Quad.easeOut');
  await s.frames(small, [4, 3, 0, 1], 80);
  for (let i = 0; i < 2; i += 1) {
    const cough = s.put('axel-smoke', small.x + s.way * 38, 30);
    void s.frames(cough, [0, 1, 2], 90, false);
    void s.move(cough, { x: cough.x + s.way * 12, y: 22 }, 270);
    await s.move(small, { x: small.x + s.way * 4 }, 50); await s.move(small, { x: small.x - s.way * 4 }, 90);
  }
  small.setFrame(3);
  await s.move(small, { y: 78, x: s.from.x, alpha: 0.7, angle: 25 * s.way }, 170, 'Quad.easeIn');
  small.setVisible(false);
  void s.frames(s.put('axel-pillar', s.from.x, 78, { still: true }), [0, 1, 2, 3], 80, false);
  await s.wait(80);
}

export const axel: FxPack = {
  sheets: {
    'axel-dart': dart, 'axel-burst': burst, 'axel-swirl': swirl(true), 'axel-swirl-back': swirl(false), 'axel-wave': wave,
    'axel-shade': shade, 'axel-dragon': dragons, 'axel-pillar': pillar, 'axel-smoke': smoke,
  },
  moves: {
    'Dardo Infuocato': { async play(s) {
      const miss = s.result === 'miss';
      // Dal fuoco nella mano, o dalla brace in cima al bastone.
      const staff = s.user.texture.key.endsWith('-armed');
      const flame = s.put('axel-dart', s.from.x + s.way * (staff ? 23 : 17), s.from.y - (staff ? 16 : 1));
      void s.move(flame, { y: s.to.y }, 200, 'Quad.easeIn');
      void s.frames(flame, [0, 1, 2, 0, 1, 2, 0, 1, 2], 45);
      await s.move(flame, { x: s.to.x + s.way * (miss ? 34 : -14) }, miss ? 330 : 240, 'Quad.easeIn');
      if (miss) { void s.move(flame, { x: s.to.x + s.way * 64, alpha: 0 }, 160); return; }
      flame.setVisible(false);
      void s.frames(s.put('axel-burst', s.to.x - s.way * 4, s.to.y), s.result === 'crit' ? [0, 1, 1, 2] : [0, 1, 2], 70, false);
      await s.wait(50);
    } },
    'Vortice di Brace': { async play(s) {
      const parts = [s.put('axel-swirl-back', s.to.x, 78, { back: true }), s.put('axel-swirl', s.to.x, 78)];
      const spin = (list: readonly number[], last = true): Promise<unknown> => Promise.all(parts.map((part) => s.frames(part, list, 75, last)));
      await spin([0, 1, 2, 3, 4, 5]);
      void spin([3, 4, 5, 3], false); void s.move(parts, { alpha: 0 }, 300, 'Quad.easeIn');
      if (s.result === 'crit') void s.frames(s.put('axel-pillar', s.to.x, 78), [1, 2, 3], 80, false);
    } },
    'Urlo Rovente': { tall: true, async play(s) {
      const ghost = s.put('axel-shade', s.from.x - s.way * 6, 50, { back: true, alpha: 0 });
      void s.shade(0.15, 160);
      await s.move(ghost, { alpha: 0.9 }, 170);
      ghost.setFrame(1);
      const waves = [0, 1, 2].map(async (i) => {
        await s.wait(i * 90);
        const arc = s.put('axel-wave', s.from.x + s.way * 16, 66);
        void s.frames(arc, [0, 1, 2], 90);
        await s.move(arc, { x: s.to.x - s.way * 12, y: 76 }, 300);
        void s.move(arc, { x: s.to.x + s.way * 14, alpha: 0 }, 130);
      });
      await waves[0];
      void s.wait(150).then(() => s.move(ghost, { alpha: 0 }, 200));
    } },
    'Sangue di Drago': { fumbles: true, tall: true, async play(s) {
      if (s.result === 'fumble') return flop(s);
      const miss = s.result === 'miss';
      const depth = s.user.depth;
      void s.shade(0.5, 250);
      void s.frames(s.put('axel-pillar', s.from.x, 78, { back: true, still: true }), [0, 1, 2, 3], 90, false);
      await s.wait(200);
      // Passa alle spalle di Axel, che resta davanti fino al contatto.
      const beast = s.put('axel-dragon', s.from.x - s.way * 138, 40);
      s.user.setDepth(beast.depth + 1);
      void flap(s, beast, 800);
      void s.move(beast, { y: miss ? 34 : 86 }, 800, 'Quad.easeIn');
      await s.move(beast, { x: s.to.x - s.way * 56 }, 800, 'Quad.easeIn');
      s.user.setDepth(depth);
      void s.move(beast, { x: s.to.x + s.way * 70 }, 360);
      void s.frames(beast, miss ? [0, 1, 3, 4] : [1, 3, 3, 4], 90, false);
      if (miss) return;
      void s.frames(s.put('axel-burst', s.to.x, s.to.y), [0, 1, 2], 90, false);
      if (s.result === 'crit') void s.frames(s.put('axel-pillar', s.to.x, 78, { still: true }), [0, 1, 2, 2, 3], 80, false);
    } },
  },
};
