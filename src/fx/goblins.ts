import { Pix } from '../art/pixels';
import { bonk, flash, lunge, scatter } from './foes';
import { GROUND, type FxPack, type MoveFx } from './stage';

/** La pentola del Corazzato: gira in quattro quarti. */
const pot = (): Pix[] => {
  const up = new Pix(23, 23).ellipse('#4a4350', 11, 7, 8, 5).rect('#4a4350', 3, 7, 17, 8).rect('#857a80', 5, 5, 2, 8).rect('#262331', 16, 6, 4, 9).rect('#857a80', 1, 15, 21, 2).rect('#a8743a', 9, 10, 3, 2)
    .rect('#4a4350', 1, 8, 2, 4).rect('#4a4350', 20, 8, 2, 4).outline();
  return [0, 1, 2, 3].map((turns) => {
    const p = new Pix(23, 23);
    up.each((c, x, y) => { let [u, v] = [x, y]; for (let i = 0; i < turns; i += 1) [u, v] = [22 - v, u]; p.dot(c, u, v); });
    return p;
  });
};
const splinter = (): Pix[] => [new Pix(9, 5).rect('#80594a', 1, 2, 7, 1).rect('#a87c5e', 1, 1, 5, 1).outline()];
const spark = (): Pix[] => [new Pix(7, 7).rect('#d0983f', 3, 1, 1, 5).rect('#d0983f', 1, 3, 5, 1).dot('#fbe9a0', 3, 3).outline()];
/** L'anello, abbastanza grande da vedersi. */
const ring = (): Pix[] => [0, 1].map((shine) => {
  const p = new Pix(15, 17).ellipse('#8a5a30', 7, 10, 6, 6).ellipse('#d0983f', 7, 9.5, 5.5, 5.5);
  const hole = new Pix(15, 17).ellipse('#ffffff', 7, 10, 3, 3);
  const out = new Pix(15, 17);
  p.each((c, x, y) => { if (!hole.get(x, y)) out.dot(c, x, y); });
  out.rect('#fbe9a0', 3, 6, 2, 2);
  if (shine) out.rect('#ffffff', 7, 1, 1, 5).rect('#ffffff', 5, 3, 5, 1);
  return out.outline();
});

/** La pentola parte verso l'alto, gira e finisce a terra dietro di lui. */
const potOff: MoveFx = { async play(s) {
  const x = s.user.x;
  const lid = s.put('goblin-pot', x, GROUND - 52);
  s.user.setTexture('fight-corazzato-spentolato');
  void s.frames(lid, [1, 2, 3, 0, 1, 2], 90);
  void s.move(lid, { x: x - s.way * 34 }, 540);
  await s.move(lid, { y: GROUND - 84 }, 220, 'Quad.easeOut');
  await s.move(lid, { y: GROUND - 10 }, 320, 'Quad.easeIn');
  flash(s, 'foes-dust', lid.x, GROUND - 7, [0, 1, 2], 80, { still: true });
  await s.move(lid, { y: GROUND - 18 }, 90, 'Quad.easeOut');
  await s.move(lid, { y: GROUND - 10 }, 90, 'Quad.easeIn');
  await s.wait(160);
} };
/** Mostra l'anello, se lo infila, resta il contorno. */
const vanish: MoveFx = { async play(s) {
  const gem = s.put('goblin-ring', s.user.x + s.way * 22, GROUND - 58, { still: true });
  await s.move(gem, { y: GROUND - 66 }, 180, 'Quad.easeOut');
  await s.frames(gem, [1, 0, 1], 90);
  void s.move(gem, { x: s.user.x + s.way * 14, y: GROUND - 34, alpha: 0 }, 200, 'Quad.easeIn');
  await s.move(s.user, { alpha: 0 }, 260);
  s.user.setTexture('fight-gozzo-svanito');
  await s.move(s.user, { alpha: 1 }, 200);
} };
/** Ricompare già addosso al bersaglio. */
const surprise: MoveFx = { async play(s) {
  await s.move(s.user, { alpha: 0 }, 120);
  await lunge(s, 40, 60);
  await s.wait(120);
  s.user.setTexture('fight-gozzo');
  await s.move(s.user, { alpha: 1, y: GROUND - 14 }, 90, 'Quad.easeOut');
  await s.move(s.user, { y: GROUND }, 90, 'Quad.easeIn');
  if (s.result === 'miss') { flash(s, 'foes-dust', s.user.x + s.way * 20, GROUND - 8, [0, 1, 2], 80, { still: true }); return; }
  const x = s.to.x - s.way * 6;
  flash(s, 'foes-star', x, s.to.y, [0, 1, 1, 2], 55, { still: true });
  scatter(s, 'goblin-spark', x, s.to.y);
} };

export const goblins: FxPack = {
  sheets: { 'goblin-pot': pot, 'goblin-splinter': splinter, 'goblin-spark': spark, 'goblin-ring': ring },
  moves: {
    'Gamba di Tavolo': bonk({ bits: 'goblin-splinter' }), Mestolata: bonk({ gap: 44, dy: -8, lean: 8 }), Scettrata: bonk({ gap: 42, bits: 'goblin-spark', dy: -10, lean: 6 }),
    'Pentola Caduta': potOff, 'Non Ci Siamo': vanish, Eccoci: surprise,
  },
};
