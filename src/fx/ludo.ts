import { Pix, type Point } from '../art/pixels';
import type { FxPack, Stage } from './stage';

const [EDGE, BLADE, GLEAM] = ['#7f93b8', '#cfdcf0', '#ffffff'];
const [BRICK, MORTAR, TOP] = ['#6f6a80', '#3d3852', '#9a94a8'];

/** Mezzaluna del fendente, da `a` a `b` in giri, larga al centro. */
function crescent(a: number, b: number): Pix {
  const p = new Pix(44, 44);
  for (let i = 0; i <= 60; i += 1) {
    const t = i / 60; const angle = (a + (b - a) * t) * Math.PI * 2;
    const fat = Math.sin(t * Math.PI) * 3.4;
    const at = (r: number): Point => [22 + Math.cos(angle) * r, 22 + Math.sin(angle) * r];
    for (let k = -fat; k <= fat * 0.6; k += 0.5) p.dot(k < -fat * 0.4 ? EDGE! : k > 0 ? GLEAM! : BLADE!, ...at(17 + k));
  }
  return p;
}
const slash = (): Pix[] => [crescent(-0.3, -0.12), crescent(-0.3, 0.1), crescent(-0.08, 0.2)];
const upcut = (): Pix[] => [crescent(0.3, 0.16), crescent(0.3, -0.06), crescent(0.08, -0.2)];

/** Muretto a secco, 46 × 26. */
export function wall(): Pix {
  const p = new Pix(46, 26).rect(MORTAR!, 1, 3, 44, 23);
  for (let row = 0; row < 4; row += 1) for (let i = -1; i < 5; i += 1) {
    const x = Math.max(2, i * 11 + (row % 2) * 5 + 2); const right = Math.min(44, i * 11 + (row % 2) * 5 + 12);
    if (right > x) p.rect(BRICK!, x, 4 + row * 6, right - x, 5).rect(TOP!, x, 4 + row * 6, right - x, 1);
  }
  return p.rect(TOP!, 6, 1, 12, 3).rect(BRICK!, 6, 3, 12, 1).rect('#4f7a45', 30, 3, 7, 2).rect('#8fbf5c', 31, 2, 4, 1).outline();
}
const arrow = (): Pix[] => [new Pix(40, 7).rect('#4f8fd0', 0, 3, 34, 1).rect('#8fd0f8', 8, 2, 28, 3).rect('#ffffff', 14, 3, 24, 1).poly('#ffffff', [[34, 0], [40, 3.5], [34, 7]])];
function puff(): Pix[] {
  return [5, 8, 10].map((r, i) => {
    const p = new Pix(32, 32);
    for (let k = 0; k < 7; k += 1) { const a = (k / 7) * Math.PI * 2; p.ellipse(k % 2 ? '#6f6a80' : '#9a94a8', 16 + Math.cos(a) * r, 18 + Math.sin(a) * r * 0.7, 5 - i, 4 - i); }
    return p;
  });
}
const loot = (): Pix[] => [new Pix(14, 15).ellipse('#80594a', 7, 9, 5, 5).ellipse('#a87c5e', 6, 8, 3, 3).rect('#80594a', 5, 2, 4, 2).rect('#f2a541', 4, 4, 6, 1).rect('#f2a541', 6, 8, 2, 3).rect('#fbe9a0', 6, 8, 1, 1).outline()];

/** Fendente sul bersaglio: il contatto è al secondo fotogramma. */
async function cut(s: Stage, sheet: string, dy = 0): Promise<void> {
  const arc = s.put(sheet, s.to.x - s.way * (s.result === 'miss' ? 26 : 8), s.to.y + dy);
  await s.frames(arc, [0], 50);
  void s.frames(arc, [1, 2], 70, false);
  await s.wait(40);
}

export const ludo: FxPack = {
  sheets: { slash, upcut, wall: () => [wall()], arrow, puff, loot },
  moves: {
    'Lama Curva': { async play(s) { await s.dash(36, 130); await cut(s, 'slash'); } },
    'Freccia dal Nulla': { async play(s) {
      const shot = s.put('arrow', s.from.x + s.way * 26, s.from.y + 3);
      await s.move(shot, { x: s.to.x + (s.result === 'miss' ? s.way * 90 : -s.way * 6) }, s.result === 'miss' ? 260 : 170);
      void s.move(shot, { alpha: 0 }, 120);
    } },
    'Dietro il Muretto': { async play(s) {
      const stones = s.put('wall', s.from.x + s.way * 14, 128, { alpha: 0 });
      await s.move(stones, { y: 104, alpha: 1 }, 260, 'Back.easeOut');
      await s.move(s.user, { alpha: 0.5 }, 160);
    } },
    'Tasche Altrui': { async play(s) {
      await s.move(s.user, { x: s.to.x + s.way * 30 }, 230, 'Quad.easeIn');
      if (s.result === 'miss') return;
      s.user.toggleFlipX();
      const sack = s.put('loot', s.user.x, 44);
      void s.move(sack, { y: 34 }, 300, 'Quad.easeOut').then(() => s.wait(200)).then(() => s.move(sack, { alpha: 0 }, 150));
    } },
    'Colpo Basso': { async play(s) {
      void s.frames(s.put('puff', s.user.x, 92, { still: true }), [0, 1, 2], 80, false);
      await s.move(s.user, { alpha: 0 }, 90);
      await s.wait(160);
      s.user.x = s.to.x - s.way * 34;
      void s.frames(s.put('puff', s.user.x, 98, { still: true }), [0, 1, 2], 70, false);
      s.user.setAlpha(1);
      await cut(s, 'upcut', 10);
      await s.wait(90);
      await cut(s, 'upcut', -2);
    } },
    Contropiede: { async play(s) { await s.dash(40, 90); await cut(s, 'slash', 4); } },
  },
};
