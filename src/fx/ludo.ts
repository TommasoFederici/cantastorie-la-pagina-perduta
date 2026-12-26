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
/** Punto debole: un luccichio che cresce, poi la ferita. */
function sore(): Pix[] {
  const [DEEP, RED, PALE] = ['#8a1c24', '#d8402f', '#fbe9a0'];
  const glint = [4, 8].map((r) => new Pix(30, 30).poly(PALE!, [[15, 15 - r], [16.5, 13.5], [15 + r, 15], [16.5, 16.5], [15, 15 + r], [13.5, 16.5], [15 - r, 15], [13.5, 13.5]]).rect(GLEAM!, 14, 14, 2, 2).outline());
  const wound = new Pix(30, 30);
  for (let i = 0; i < 8; i += 1) { const a = (i / 8) * Math.PI * 2 + 0.2; const far = i % 2 ? 9 : 14; wound.line(i % 2 ? DEEP! : RED!, [[15 + Math.cos(a) * 5, 15 + Math.sin(a) * 5], [15 + Math.cos(a) * far, 15 + Math.sin(a) * far]], 2); }
  return [...glint, wound.ellipse(PALE!, 15, 15, 3, 3).ellipse(GLEAM!, 15, 15, 1.5, 1.5)];
}
/** Stoccata: la lama tesa e la scia dritta. */
const thrust = (): Pix[] => [18, 38].map((far) => new Pix(40, 9).poly(EDGE!, [[0, 4.5], [far - 8, 1.5], [far, 4.5], [far - 8, 7.5]]).rect(BLADE!, Math.max(0, far - 26), 3, 22, 3).rect(GLEAM!, far - 18, 4, 17, 1));

/** Fendente sul bersaglio: il contatto è al secondo fotogramma. */
async function cut(s: Stage, sheet: string, dy = 0): Promise<void> {
  const arc = s.put(sheet, s.to.x - s.way * (s.result === 'miss' ? 26 : 8), s.to.y + dy);
  await s.frames(arc, [0], 50);
  void s.frames(arc, [1, 2], 70, false);
  await s.wait(40);
}

export const ludo: FxPack = {
  sheets: { slash, upcut, wall: () => [wall()], arrow, puff, sore, thrust },
  moves: {
    'Lama Curva': { async play(s) { await s.dash(36, 130); await cut(s, 'slash'); } },
    'Freccia dal Nulla': { async play(s) {
      // Parte da quella incoccata nel disegno, e sale verso il petto.
      const shot = s.put('arrow', s.from.x + s.way * 14, s.from.y + 9);
      void s.move(shot, { y: s.to.y + 3 }, 150);
      await s.move(shot, { x: s.to.x + (s.result === 'miss' ? s.way * 90 : -s.way * 6) }, s.result === 'miss' ? 260 : 170);
      void s.move(shot, { alpha: 0 }, 120);
    } },
    'Dietro il Muretto': { async play(s) {
      const stones = s.put('wall', s.from.x + s.way * 14, 128, { alpha: 0 });
      await s.move(stones, { y: 104, alpha: 1 }, 260, 'Back.easeOut');
      await s.move(s.user, { alpha: 0.5 }, 160);
    } },
    // Prima guarda dove, poi colpisce lì e basta.
    'Dove Fa Male': { async play(s) {
      const missed = s.result === 'miss';
      const spot = s.put('sore', s.to.x, s.to.y + 4, { still: true });
      await s.frames(spot, [0, 1, 0, 1], 70);
      await s.dash(46, 120);
      const blade = s.put('thrust', s.to.x - s.way * 26, s.to.y + 8); // all'altezza del pugno
      if (missed) spot.setVisible(false);
      void s.move(blade, { x: s.to.x - s.way * 16, y: s.to.y + 5 }, 50);
      await s.dash(36, 50);
      void s.frames(blade, [1], 110, false);
      if (!missed) { spot.setFrame(2); void s.wait(260).then(() => s.move(spot, { alpha: 0 }, 160)); }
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
