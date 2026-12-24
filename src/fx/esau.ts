import type * as Phaser from 'phaser';
import { Pix, INK, type Point } from '../art/pixels';
import { GROUND, type FxPack, type Stage } from './stage';

const [DEEP, VIOLET, PALE, WHITE] = ['#4a2f7a', '#8a6fd0', '#d9c8ff', '#ffffff'];

/** Parole di una lingua che non esiste. */
const RUNES = [
  ['#...#', '.#.#.', '..#..', '..#..', '..###'],
  ['####.', '...#.', '.##..', '#....', '#####', '..#..'],
  ['..#..', '.###.', '#.#.#', '..#..', '.#...', '#....'],
  ['##.##', '.#.#.', '.#.#.', '.###.', '...#.', '...##'],
  ['.###.', '#...#', '..##.', '..#..', '.....', '..#..'],
  ['#....', '#.##.', '##..#', '#...#', '#..#.', '...#.'],
];
const runes = (): Pix[] => RUNES.map((rows) => {
  const p = new Pix(7, 8);
  rows.forEach((row, y) => [...row].forEach((c, x) => { if (c === '#') p.dot(y < 2 ? WHITE! : PALE!, x + 1, y + 1); }));
  return p.outline(DEEP);
});

/** Lo squarcio nel terreno: si apre in tre fotogrammi. */
const rift = (): Pix[] => [10, 19, 27].map((r) => new Pix(56, 14).ellipse(VIOLET!, 28, 7, r, r / 5 + 1).ellipse(DEEP!, 28, 7, r - 2, r / 5).ellipse(INK, 28, 7, r - 5, r / 7));

/** Un dito d'ombra, con il bordo e l'artiglio: si sovrappone agli altri senza confondersi. */
function finger(onto: Pix, points: readonly Point[], thick: number): void {
  const p = new Pix(onto.w, onto.h).line(DEEP!, points, thick).line(INK, points.map(([x, y]) => [x + 1, y + 1] as const), thick - 3);
  const [x1, y1] = points[points.length - 2]!; const [x2, y2] = points[points.length - 1]!;
  const d = Math.hypot(x2 - x1, y2 - y1); const [ux, uy] = [(x2 - x1) / d, (y2 - y1) / d];
  p.poly(PALE!, [[x2 - uy * 2.5, y2 + ux * 2.5], [x2 + ux * 6, y2 + uy * 6], [x2 + uy * 2.5, y2 - ux * 2.5]]);
  p.outline(VIOLET).each((c, x, y) => onto.dot(c, x, y));
}
/** La mano: aperta, semichiusa, chiusa a pugno. */
function hands(): Pix[] {
  const palm = (): Pix => new Pix(60, 64).poly(DEEP!, [[21, 46], [41, 46], [39, 58], [43, 64], [17, 64], [22, 56]])
    .ellipse(DEEP!, 31, 42, 15, 13).ellipse(INK, 32, 44, 11, 10).outline(VIOLET);
  const open = palm();
  finger(open, [[20, 38], [12, 24], [8, 10]], 7);
  finger(open, [[27, 34], [23, 19], [23, 7]], 7);
  finger(open, [[35, 34], [38, 19], [39, 7]], 7);
  finger(open, [[42, 38], [50, 27], [53, 14]], 6);
  finger(open, [[21, 49], [9, 42], [5, 30]], 8);
  const half = palm();
  finger(half, [[20, 38], [10, 22], [19, 14]], 8);
  finger(half, [[27, 34], [22, 13], [29, 10]], 8);
  finger(half, [[35, 34], [41, 13], [34, 11]], 8);
  finger(half, [[42, 38], [52, 24], [43, 18]], 7);
  finger(half, [[21, 49], [8, 40], [15, 31]], 9);
  const fist = palm();
  [15, 24, 33, 42].forEach((x, i) => finger(fist, [[x + 2, 40], [x + 1, i === 0 || i === 3 ? 22 : 18], [x + 3, 33]], 10));
  finger(fist, [[17, 51], [16, 41], [27, 39], [37, 42]], 9);
  return [open, half, fist];
}

/** Il filo del patto, dalla mano (in alto a sinistra) al petto del nemico: molle, annodato, teso e due vibrazioni. */
function thread(sag: number, knot: boolean): Pix {
  const points: Point[] = [];
  for (let i = 0; i <= 24; i += 1) { const t = i / 24; points.push([1 + t * 89, 14 + t * 16 + Math.sin(t * Math.PI) * sag]); }
  const p = new Pix(92, 44).line(DEEP!, points, 3).line(PALE!, points);
  if (knot) {
    const [x, y] = [45.5, 22 + sag];
    for (const [dx, dy, r] of [[-3, -1, 5], [3, 1, 5], [0, 0, 3]] as const) {
      const ring: Point[] = Array.from({ length: 13 }, (_, i) => [x + dx + Math.cos(i / 2) * r, y + dy + Math.sin(i / 2) * r * 0.8] as const);
      p.line(DEEP!, ring, 3).line(r === 3 ? WHITE! : VIOLET!, ring);
    }
  }
  return p;
}
const threads = (): Pix[] => [thread(12, false), thread(3, true), thread(0, true), thread(-7, true), thread(7, true)];
const spark = (): Pix[] => [5, 9].map((r) => {
  const p = new Pix(22, 22);
  for (let k = 0; k < 8; k += 1) { const a = (k / 8) * Math.PI * 2; const len = k % 2 ? r * 0.6 : r; p.line(k % 2 ? VIOLET! : PALE!, [[11 + Math.cos(a) * r * 0.3, 11 + Math.sin(a) * r * 0.3], [11 + Math.cos(a) * len, 11 + Math.sin(a) * len]]); }
  return p.ellipse(WHITE!, 11, 11, r / 3, r / 3);
});

/** Quello dietro: una testona con le corna, appena più chiara del buio. */
function lurker(): Pix {
  const c = '#2a1a4a';
  return new Pix(124, 156).ellipse(c, 62, 130, 60, 60).ellipse(c, 62, 42, 43, 36)
    .poly(c, [[24, 30], [8, 18], [6, 2], [18, 13], [40, 14]]).poly(c, [[100, 30], [116, 18], [118, 2], [106, 13], [84, 14]]);
}
type Lids = 'closed' | 'slit' | 'open' | 'narrow' | 'bored' | 'happy';
const LIDS: Lids[] = ['closed', 'slit', 'open', 'narrow', 'bored', 'happy'];
/** I due occhi insieme: gli angoli esterni salgono, le pupille guardano a destra. */
function eyePair(lids: Lids): Pix {
  const p = new Pix(90, 30);
  for (const [cx, outer] of [[22, -1], [68, 1]] as const) {
    const eye = new Pix(90, 30);
    for (let x = -17; x <= 17; x += 1) {
      const bulge = Math.max(0, 1 - (x / 17.5) ** 2) ** 0.7; const mid = 16 - (x * outer * 4) / 17;
      const top = mid - bulge * (lids === 'slit' ? 4 : lids === 'bored' ? 1 : 11);
      const bottom = mid + bulge * (lids === 'slit' ? 4 : 9);
      if (lids === 'closed') eye.rect(VIOLET!, cx + x, mid + bulge * 4, 1, 2);
      else if (lids === 'happy') eye.rect(PALE!, cx + x, mid + 3 - bulge * 8, 1, 3);
      else for (let y = Math.round(top); y <= bottom; y += 1) {
        const iris = ((x - 3) / 9) ** 2 + ((y - mid) / 10) ** 2 <= 1;
        const pupil = ((x - 3) / (lids === 'narrow' ? 1.5 : 3.5)) ** 2 + ((y - mid) / 9) ** 2 <= 1;
        eye.dot(pupil ? INK : iris ? VIOLET! : PALE!, cx + x, y);
      }
      if (lids === 'bored') eye.rect(VIOLET!, cx + x, top - 1, 1, 2);
    }
    if (lids === 'open' || lids === 'narrow') eye.rect(WHITE!, cx + 5, 12, 2, 3);
    eye.outline(DEEP).outline(DEEP).each((c, x, y) => p.dot(c, x, y));
  }
  return p;
}
const eyes = (): Pix[] => LIDS.map(eyePair);
const lids = (name: Lids): number => LIDS.indexOf(name);

/** Una runa vola dalla bocca di Esau alla testa del nemico, ondeggiando. */
async function word(s: Stage, i: number): Promise<void> {
  await s.wait(i * 28);
  const miss = s.result === 'miss';
  const x = s.user.x + s.way * 14; const end = miss ? x + (s.to.x - x) * 0.6 : s.to.x - s.way * 2; const y = 70;
  const rune = s.put('esau-runes', x, y, { frame: i % RUNES.length });
  void s.move(rune, { x: end }, 180);
  const side = i % 2 ? 1 : -1;
  for (const dy of [-8 * side, 6 * side, -3 * side]) await s.move(rune, { y: y + dy }, 60, 'Sine.easeInOut');
  // Entra nella testa rimpicciolendo, oppure si scioglie per strada.
  await s.move(rune, miss ? { alpha: 0, y: y + 14, scaleY: 2 } : { alpha: 0, scaleX: 0.2, scaleY: 0.2 }, miss ? 110 : 40);
}

export const esau: FxPack = {
  sheets: { 'esau-runes': runes, 'esau-rift': rift, 'esau-hand': hands, 'esau-thread': threads, 'esau-spark': spark, 'esau-lurker': () => [lurker()], 'esau-eyes': eyes },
  moves: {
    'Sussurro Viola': { async play(s) {
      void s.shade(0.3, 100);
      const count = s.result === 'crit' ? 9 : 6;
      for (let i = 0; i < count; i += 1) void word(s, i);
      await s.wait(310);
    } },
    "Mano dall'Altrove": { holds: true, async play(s) {
      void s.shade(0.4, 180);
      const x = s.to.x - s.way * (s.result === 'miss' ? 30 : 2);
      const hole = s.put('esau-rift', x, GROUND - 1);
      await s.frames(hole, [0, 1, 2], 40);
      const hand: Phaser.GameObjects.Image = s.put('esau-hand', x, GROUND, { alpha: 0.96 }).setOrigin(0.5, 1).setScale(1, 0.1);
      const size = s.result === 'crit' ? 1.15 : 1;
      await s.move(hand, { scaleX: size, scaleY: size }, 180, 'Back.easeOut');
      await s.wait(80);
      hand.setFrame(1);
      await s.wait(80);
      hand.setFrame(2);
      // Lo stringe.
      await s.move(hand, { scaleX: size * 0.9 }, 50);
      void s.wait(160).then(() => s.move(hand, { scaleY: 0, alpha: 0 }, 180, 'Quad.easeIn')).then(() => s.move(hole, { alpha: 0 }, 80));
    } },
    'Patto Scomodo': { async play(s) {
      void s.shade(0.35, 150);
      const miss = s.result === 'miss';
      const x = s.user.x + s.way * 22; const length = Math.abs(s.to.x - s.way * 6 - x); const size = length / 89;
      const reach = miss ? size * 0.65 : size;
      const cord = s.put('esau-thread', x, 74).setScale(0.01, 1);
      await s.move(cord, { scaleX: reach, x: x + s.way * reach * 45 }, 180, 'Quad.easeOut');
      if (miss) { await s.move(cord, { y: 92, alpha: 0 }, 250, 'Quad.easeIn'); return; }
      cord.setFrame(1);
      await s.wait(150);
      // Lo strappo: si tira e vibra.
      cord.setFrame(2);
      await s.wait(60);
      await s.frames(cord, [3, 4, 3, 4], 35);
      cord.setFrame(2);
      for (const at of [{ x, y: 66 }, { x: s.to.x - s.way * 6, y: 82 }]) void s.frames(s.put('esau-spark', at.x, at.y), [0, 1], 70, false);
      void s.frames(cord, [3, 4, 2], 40).then(() => s.move(cord, { alpha: 0 }, 180));
    } },
    'Quello Dietro di Me': { tall: true, async play(s) {
      const miss = s.result === 'miss';
      const x = s.user.x - s.way * 2; const y = 34;
      await s.shade(0.92, 250, 0x05030a);
      const shape = s.put('esau-lurker', x, GROUND - 30, { back: true, alpha: 0 });
      void s.move(shape, { alpha: 0.6 }, 500);
      const look = s.put('esau-eyes', x, y, { frame: lids('closed'), back: true, alpha: 0 });
      await s.move(look, { alpha: 1 }, 120);
      // Si aprono piano.
      await s.wait(80);
      look.setFrame(lids('slit'));
      await s.wait(150);
      look.setFrame(lids('open'));
      await s.wait(250);
      // Un battito di palpebre.
      await s.frames(look, [lids('slit'), lids('closed'), lids('slit'), lids('open')], 45);
      await s.wait(90);
      if (miss) {
        // Delusi: palpebre a mezz'asta, poi si richiudono.
        look.setFrame(lids('bored'));
        await s.wait(150);
        void s.move(shape, { alpha: 0 }, 250);
        void s.frames(look, [lids('slit'), lids('closed')], 90).then(() => s.move(look, { alpha: 0 }, 100));
        return;
      }
      look.setFrame(lids('narrow'));
      await s.move(look, { y: y + 3 }, 70, 'Quad.easeIn');
      // Soddisfatti: ^ ^
      void s.wait(150).then(() => { look.setFrame(lids('happy')); return s.wait(180); })
        .then(() => Promise.all([s.move(look, { alpha: 0 }, 100), s.move(shape, { alpha: 0 }, 100)]));
    } },
  },
};
