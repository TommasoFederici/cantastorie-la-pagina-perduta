import type * as Phaser from 'phaser';
import { Pix, type Point, type Ramp } from '../art/pixels';
import { GROUND, type FxPack, type Stage } from './stage';

type Image = Phaser.GameObjects.Image;
/** Azzurri degli spiriti: contorno, scuro, medio, chiaro, luce. */
const [EDGE, DARK, MID, PALE, LIGHT] = ['#1d3a70', '#3a6fb4', '#67aee4', '#b4e2fa', '#ffffff'];
const STAR = '#9fd0f0';
const STONE: Ramp = ['#5c5868', '#8f8b9a', '#c9c5cf'];
const [SHADOW, STEEL] = ['#5f7096', '#cfdcf0'];

/** Una parte del disegno con il suo contorno, sopra a ciò che c'è già. */
function part(p: Pix, edge: string, draw: (q: Pix) => void): void {
  const q = new Pix(p.w, p.h);
  draw(q);
  q.outline(edge).each((c, x, y) => p.dot(c, x, y));
}

/** Pugno di roccia con la scia. */
function fist(): Pix[] {
  const p = new Pix(44, 22);
  for (const [x, y, w] of [[2, 5, 20], [8, 10, 14], [0, 15, 22]] as const) p.rect(STEEL!, x, y, w, 2).rect('#ffffff', x + w / 2, y, w / 2, 1);
  part(p, '#140e20', (q) => {
    q.poly(STONE[1], [[20, 5], [29, 4], [29, 18], [20, 17]]).poly(STONE[0], [[20, 13], [29, 14], [29, 18], [20, 17]]); // Polso
    q.rect(STONE[1], 28, 2, 9, 18).rect(STONE[0], 28, 17, 9, 3).line(STONE[2], [[28, 2], [36, 2]]);
    for (const y of [2, 7, 12, 16]) q.rect(STONE[0], 36, y, 6, 4).rect(STONE[1], 36, y, 5, 3).rect(STONE[2], 37, y, 3, 1); // Nocche
    q.rect(STONE[0], 28, 11, 9, 4).rect(STONE[2], 28, 10, 8, 3); // Pollice
  });
  return [p];
}
/** Schegge che si allargano dal centro. */
const shards = (): Pix[] => [0, 1, 2, 3].map((n) => {
  const p = new Pix(64, 64);
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI * 2 + (i % 2) * 0.5; const far = 3 + (i % 3) * 3 + n * (5 + ((i * 2) % 5)); const r = 3.4 - n * 0.6 - (i % 3) * 0.5;
    const [x, y] = [32 + Math.cos(a) * far, 30 + Math.sin(a) * far + n * n];
    p.poly(STONE[0], [[x - r, y + r], [x - r * 0.4, y - r], [x + r, y - r * 0.3], [x + r * 0.6, y + r]]).rect(STONE[i % 2 ? 1 : 2], x - r * 0.4, y - r * 0.5, Math.max(1, r), Math.max(1, r * 0.8));
  }
  return p.outline();
});
/** Tre graffi paralleli, sempre più lunghi e poi sottili. */
const claws = (): Pix[] => ([[0, 0.45, 1], [0, 1, 1], [0.45, 1, 0.6]] as const).map(([from, to, fat]) => {
  const p = new Pix(60, 60);
  for (const [dx, dy] of [[-15, -5], [0, 0], [15, 5]] as const) for (let t = from; t <= to; t += 0.008) {
    const x = 38 + dx - t * 18 + Math.sin(t * Math.PI) * 7; const y = 8 + dy + t * 44; const r = Math.sin(t * Math.PI) * 3.4 * fat;
    p.rect(SHADOW!, x - r - 1, y, r * 2 + 2, 1).rect(STEEL!, x - r, y, r * 2, 1).rect('#ffffff', x, y, Math.max(1, r), 1);
  }
  return p;
});

/** Stella a quattro punte che si accende. */
const star = (): Pix[] => [1, 3, 5].map((r) => {
  const p = new Pix(13, 13).line(STAR, [[6 - r, 6], [6 + r, 6]]).line(STAR, [[6, 6 - r], [6, 6 + r]]);
  if (r > 1) p.ellipse(STAR, 6, 6, r / 3 + 0.5, r / 3 + 0.5).rect('#ffffff', 6 - r + 2, 6, r * 2 - 3, 1).rect('#ffffff', 6, 6 - r + 2, 1, r * 2 - 3);
  return p.dot('#ffffff', 6, 6);
});
/** Onde del grido, dalla bocca in avanti. */
const shout = (): Pix[] => [0, 1, 2].map((n) => {
  const p = new Pix(40, 48);
  for (let k = 0; k <= n; k += 1) for (let a = -0.75; a <= 0.75; a += 0.02) {
    const r = 9 + k * 9; p.rect(k === n ? '#ffffff' : STAR, 4 + Math.cos(a) * r, 24 + Math.sin(a) * r, 2, 1);
  }
  return p;
});

/** Menhir: pietra eretta con una runa accesa. */
function menhir(): Pix[] {
  const p = new Pix(44, 72);
  p.poly(MID!, [[9, 70], [7, 40], [11, 14], [19, 4], [28, 3], [35, 13], [38, 42], [37, 70]]);
  p.poly(DARK!, [[28, 3], [35, 13], [38, 42], [37, 70], [30, 70], [31, 40], [29, 14]]).line(PALE!, [[10, 66], [9, 40], [13, 15], [20, 6], [26, 5]], 2);
  p.line(DARK!, [[12, 55], [17, 58], [16, 63]]).line(DARK!, [[14, 20], [18, 18]]);
  p.rect(LIGHT!, 20, 22, 2, 29).line(LIGHT!, [[21, 23], [28, 29], [21, 35]], 2).line(LIGHT!, [[21, 40], [15, 34]], 2);
  return [p.outline(EDGE)];
}
/** Lampo di luce per i colpi degli spiriti e del menhir. */
const spark = (): Pix[] => [0, 1, 2].map((n) => {
  const p = new Pix(56, 56);
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + 0.2; const [near, far] = [n * 8, 11 + n * 7 - (i % 2) * 5];
    p.line(n === 2 ? MID! : PALE!, [[28 + Math.cos(a) * near, 28 + Math.sin(a) * near], [28 + Math.cos(a) * far, 28 + Math.sin(a) * far]], 3 - n);
  }
  return n ? p : p.ellipse(LIGHT!, 28, 28, 6, 6);
});

const BODY: Ramp = [DARK!, MID!, PALE!];
/** Volto di profilo, occhi di luce. */
const face = (q: Pix, x: number, y: number, way = 1): Pix => q.ellipse(PALE!, x, y, 4, 5).rect(PALE!, x + way * 4, y, 1, 2).rect(EDGE!, x + way, y - 1, 1, 2).rect(EDGE!, x + way * 3, y - 1, 1, 2);

/** La madre: snella, capelli lunghissimi, lama. */
const mother = (): Pix[] => [false, true].map((hit) => {
  const p = new Pix(76, 60); const d = hit ? 5 : 0; // Nell'attacco il busto va avanti
  part(p, EDGE!, (q) => q.limb(BODY, [[33, 38], [hit ? 22 : 29, 56]], 5).rect(MID!, hit ? 21 : 28, 55, 6, 3));
  part(p, EDGE!, (q) => q.limb(BODY, [[38, 38], [hit ? 46 : 41, 56]], 5).rect(MID!, hit ? 45 : 40, 55, 6, 3));
  part(p, EDGE!, (q) => { // Capelli al vento, a ciocche separate
    const locks: Point[][] = hit ? [[[36, 6], [24, 8], [12, 6], [3, 9]], [[36, 9], [24, 14], [12, 14], [2, 19]], [[36, 13], [26, 20], [15, 22], [6, 28]]]
      : [[[32, 6], [23, 11], [17, 20], [9, 25]], [[32, 9], [25, 19], [20, 30], [12, 36]], [[33, 12], [29, 24], [26, 35], [20, 45]]];
    for (const l of locks) q.line(DARK!, l.slice(0, 3), 6).line(DARK!, l.slice(1), 3);
    for (const l of locks) q.line(MID!, l.slice(0, 3).map(([x, y]) => [x, y - 1] as const));
  });
  part(p, EDGE!, (q) => q.poly(MID!, [[30 + d, 18], [40 + d, 18], [38 + d, 28], [45, 45], [40, 43], [36, 47], [32, 43], [26, 46], [31 + d / 2, 28]])
    .line(PALE!, [[33 + d, 20], [33 + d / 2, 29], [30, 41]]).line(DARK!, [[38 + d, 29], [40, 41]]).rect(LIGHT!, 31 + d / 2, 28, 8, 2));
  part(p, EDGE!, (q) => face(q, 36 + d, 10));
  p.poly(DARK!, [[30 + d, 12], [30 + d, 6], [33 + d, 3], [38 + d, 3], [41 + d, 7], [37 + d, 6], [34 + d, 9], [33 + d, 14], [31 + d, 18]]).line(PALE!, [[32 + d, 6], [35 + d, 4], [37 + d, 4]]);
  part(p, EDGE!, (q) => { // Lama larga e ricurva, come quella della figlia
    if (hit) q.poly(PALE!, [[53, 22], [62, 23], [69, 20], [74, 13], [74, 22], [68, 28], [60, 29], [53, 27]]).line(LIGHT!, [[54, 23], [63, 24], [70, 20], [73, 15]]).rect(MID!, 51, 20, 2, 9);
    else q.poly(PALE!, [[49, 14], [54, 14], [55, 7], [51, 0], [59, 4], [61, 11], [57, 17], [50, 18]].map(([x, y]) => [x! - 2, y!] as const)).line(LIGHT!, [[54, 14], [57, 9], [54, 3]]).line(MID!, [[46, 13], [49, 19]], 2);
  });
  part(p, EDGE!, (q) => q.limb(BODY, hit ? [[43, 21], [50, 25]] : [[38, 21], [43, 24], [46, 17]], 4));
  return p;
});
/** Il padre: enorme, barba e pelliccia ispida sulle spalle. */
const father = (): Pix[] => [false, true].map((hit) => {
  const p = new Pix(76, 60); const [dx, dy] = hit ? [9, 6] : [0, 0];
  part(p, EDGE!, (q) => q.limb(BODY, hit ? [[32, 40], [20, 47], [14, 55]] : [[31, 40], [27, 55]], 8).rect(DARK!, hit ? 11 : 23, 54, 9, 4));
  part(p, EDGE!, (q) => q.limb(BODY, hit ? [[42, 40], [51, 47], [49, 55]] : [[43, 40], [46, 55]], 8).rect(DARK!, hit ? 46 : 43, 54, 10, 4));
  part(p, EDGE!, (q) => q.poly(MID!, [[24 + dx, 18 + dy], [50 + dx, 18 + dy], [49 + dx / 2, 32], [48, 45], [27, 45], [26 + dx / 2, 32]]).poly(DARK!, [[43 + dx, 20 + dy], [50 + dx, 18 + dy], [48, 45], [41, 45]])
    .rect(PALE!, 27, 37, 21, 3).rect(LIGHT!, 36, 36, 4, 5));
  if (!hit) part(p, EDGE!, (q) => q.limb(BODY, [[54, 24], [58, 33], [54, 41]], 8).ellipse(PALE!, 54, 43, 4, 4));
  part(p, EDGE!, (q) => q.limb(BODY, hit ? [[26, 26], [17, 32], [21, 40]] : [[20, 24], [16, 33], [19, 41]], 8).ellipse(PALE!, hit ? 22 : 20, hit ? 41 : 43, 4, 4));
  part(p, EDGE!, (q) => { // Pelliccia a ciuffi; nell'attacco la spalla è avanti e in basso
    const fur: Point[] = hit ? [[22, 24], [26, 14], [36, 11], [50, 12], [62, 16], [70, 24], [71, 33], [67, 31], [65, 38], [60, 33], [56, 38], [51, 32], [46, 36], [41, 30], [35, 34], [31, 28], [25, 32]]
      : [[11, 27], [13, 18], [22, 12], [37, 10], [52, 12], [62, 18], [64, 27], [60, 25], [58, 31], [53, 26], [48, 31], [43, 26], [37, 32], [31, 26], [26, 31], [21, 26], [16, 31], [15, 25]];
    q.poly(PALE!, fur);
    for (let i = 0; i < 6; i += 1) { const x = (hit ? 28 : 18) + i * 7.4; const y = (hit ? 17 + i * 1.4 : 17 + Math.abs(i - 2.5)); q.line(MID!, [[x, y], [x - 1, y + 7]]).line(LIGHT!, [[x + 3, y - 1], [x + 2, y + 3]]); }
  });
  const [hx, hy] = hit ? [50, 11] : [38, 9];
  part(p, EDGE!, (q) => face(q, hx, hy).poly(DARK!, [[hx - 6, hy + 1], [hx - 5, hy - 6], [hx + 2, hy - 8], [hx + 5, hy - 4], [hx - 1, hy - 3], [hx - 3, hy + 2]])
    .poly(DARK!, [[hx - 5, hy + 1], [hx - 2, hy + 3], [hx + 6, hy + 2], [hx + 5, hy + 8], [hx + 1, hy + 13], [hx - 4, hy + 8]]).line(MID!, [[hx, hy + 5], [hx + 1, hy + 10]]));
  return p;
});
/** La vecchia maga: curva, bastone e collana di ossa. Fotogrammi: riposo, bastone al cielo, testa girata. */
const crone = (): Pix[] => [0, 1, 2].map((n) => {
  const p = new Pix(76, 60); const up = n === 1;
  const staff = up ? [[53, 38], [53, 7]] as const : [[56, 58], [55, 20]] as const; const [sx, sy] = staff[1];
  part(p, EDGE!, (q) => q.line(PALE!, staff, 2).line(PALE!, [[sx, sy], [sx - 5, sy - 4], [sx - 3, sy - 8], [sx + 2, sy - 7]].map(([x, y]) => [x!, Math.max(1, y!)] as const), 2));
  if (up) p.ellipse(LIGHT!, sx + 2, 4, 3, 3); else p.ellipse(LIGHT!, sx + 1, sy - 3, 1.5, 1.5);
  part(p, EDGE!, (q) => { // Mantello sulla gobba
    q.poly(MID!, [[22, 35], [23, 26], [30, 20], [40, 21], [45, 29], [45, 42], [49, 58], [42, 56], [37, 59], [31, 56], [25, 59], [17, 57], [20, 46]]);
    q.poly(DARK!, [[22, 35], [23, 28], [27, 31], [26, 44], [25, 58], [17, 57], [20, 46]]).line(PALE!, [[25, 25], [30, 21], [37, 21]]).line(DARK!, [[33, 41], [32, 55]]).line(DARK!, [[40, 42], [42, 54]]);
  });
  const [hx, hy] = up ? [43, 20] : [44, 24]; const way = n === 2 ? -1 : 1;
  part(p, EDGE!, (q) => { // Crocchia, ciocche e naso adunco
    face(q, hx, hy, way).rect(PALE!, hx + way * 5, hy + 1, 2, 2).ellipse(LIGHT!, hx - way * 6, hy - 5, 3, 3);
    q.poly(LIGHT!, [[hx - 5, hy + 5], [hx - 5, hy - 3], [hx - 1, hy - 6], [hx + 3, hy - 5], [hx + 5, hy - 3], [hx, hy - 2], [hx - 2, hy + 1], [hx - 3, hy + 7]].map(([x, y]) => [hx + (x! - hx) * way, y!] as const));
  });
  for (const [x, y] of [[35, 31], [38, 34], [42, 35], [46, 33]] as const) part(p, EDGE!, (q) => q.rect(LIGHT!, x, y, 2, 4)); // Ossa
  part(p, EDGE!, (q) => q.limb(BODY, up ? [[37, 32], [46, 32], [52, 25]] : [[37, 37], [45, 42], [54, 38]], 5).ellipse(PALE!, up ? 53 : 55, up ? 24 : 37, 2, 2));
  return p;
});
/** Fendente della madre. */
const arc = (): Pix[] => ([[-0.3, -0.05], [-0.25, 0.16], [0, 0.22]] as const).map(([a, b]) => {
  const p = new Pix(56, 56);
  for (let i = 0; i <= 90; i += 1) {
    const t = i / 90; const angle = (a + (b - a) * t) * Math.PI * 2; const fat = Math.sin(t * Math.PI) * 4.5;
    for (let k = -fat; k <= fat; k += 0.5) p.dot(k < -fat * 0.3 ? MID! : k > fat * 0.4 ? LIGHT! : PALE!, 28 + Math.cos(angle) * (21 + k), 28 + Math.sin(angle) * (21 + k));
  }
  return p;
});
/** Colonna di luce dal cielo a terra: filo, piena, in chiusura. */
const beam = (): Pix[] => [3, 14, 8].map((r) => {
  const p = new Pix(56, 122); const layer = (c: string, k: number): Pix => p.rect(c, 28 - Math.round(r * k), 0, Math.round(r * k) * 2, 116).ellipse(c, 28, 116, r * k * 1.5, Math.max(1, r * k * 0.3));
  layer(MID!, 1); layer(PALE!, 0.72); layer(LIGHT!, 0.42);
  return p;
});

/** Lampo che si allarga e sparisce; non va atteso. */
function flash(s: Stage, sheet: string, x: number, y: number, list = [0, 1, 2], ms = 60, alpha = 1): void {
  void s.frames(s.put(sheet, x, y, { alpha }), list, ms, false);
}
/** Uno spirito emerge da terra. */
function rise(s: Stage, sheet: string, x: number, alpha: number): Image {
  const spirit = s.put(sheet, x, GROUND - 20, { alpha: 0 });
  void s.move(spirit, { y: GROUND - 30, alpha }, 170, 'Quad.easeOut');
  return spirit;
}

export const sigrid: FxPack = {
  sheets: {
    'sigrid-fist': fist, 'sigrid-shards': shards, 'sigrid-claws': claws, 'sigrid-star': star, 'sigrid-shout': shout, 'sigrid-menhir': menhir,
    'sigrid-spark': spark, 'sigrid-mother': mother, 'sigrid-father': father, 'sigrid-crone': crone, 'sigrid-arc': arc, 'sigrid-beam': beam,
  },
  moves: {
    'Pugno di Pietra': { async play(s) {
      const miss = s.result === 'miss';
      await s.dash(48, 150);
      // Dal pugno alzato, giù verso il petto.
      const punch = s.put('sigrid-fist', s.user.x + s.way * 11, s.from.y - 16);
      await s.move(punch, { x: s.to.x + s.way * (miss ? 16 : -14), y: s.to.y - 2 }, 90, 'Quad.easeIn');
      void s.move(punch, { alpha: 0 }, 160);
      if (!miss) flash(s, 'sigrid-shards', s.to.x - s.way * 4, s.to.y, [0, 1, 2, 3], 70);
    } },
    "Colpo d'Artiglio": { async play(s) {
      await s.dash(42, 160);
      const marks = s.put('sigrid-claws', s.to.x - s.way * (s.result === 'miss' ? 16 : 4), s.to.y);
      await s.frames(marks, [0], 60);
      void s.frames(marks, [1, 1, 2], 70, false);
      await s.wait(40);
    } },
    'Grido alle Stelle': { async play(s) {
      void s.shade(0.45, 200);
      flash(s, 'sigrid-shout', s.from.x + s.way * 20, 63, [0, 1, 2, 1, 2, 1, 2], 80);
      const stars = await Promise.all(Array.from({ length: 10 }, async (_, i) => {
        const a = (i / 10) * Math.PI * 2 + 0.3;
        await s.wait(((i * 3) % 10) * 34);
        const light = s.put('sigrid-star', s.from.x + Math.cos(a) * 54, 68 + Math.sin(a) * 42, { still: true });
        await s.frames(light, [0, 1, 2], 45);
        return { light, a };
      }));
      // Si stringono sull'anello della Furia, poi salgono
      await Promise.all(stars.map(({ light, a }) => s.move(light, { x: s.from.x + Math.cos(a + 0.7) * 33, y: 80 + Math.sin(a + 0.7) * 33 }, 270, 'Quad.easeIn')));
      for (const { light } of stars) void s.move(light, { y: light.y - 26, alpha: 0 }, 300);
    } },
    'Spallata del Menhir': { async play(s) {
      const miss = s.result === 'miss';
      const stone = s.put('sigrid-menhir', s.from.x + s.way * 26, GROUND - 14, { alpha: 0 });
      await s.move(stone, { y: GROUND - 35, alpha: 0.75 }, 200, 'Back.easeOut');
      await s.wait(60);
      await Promise.all([s.dash(54, 220), s.move(stone, { x: s.to.x - s.way * 28 }, 220, 'Quad.easeIn')]);
      void s.move(stone, { alpha: 0 }, miss ? 120 : 260);
      if (!miss) flash(s, 'sigrid-spark', s.to.x - s.way * 10, s.to.y);
    } },
    'Il Sangue Chiama': { fumbles: true, async play(s) {
      const faint = s.result === 'half'; const alpha = faint ? 0.35 : 0.85; const start = s.from.x + s.way * 40;
      void s.shade(0.5, 200);
      if (s.result === 'fumble') {
        const old = rise(s, 'sigrid-crone', start, 0.8);
        await s.wait(300);
        await s.frames(old, [2, 0, 2, 0], 130);
        return s.move(old, { alpha: 0, y: GROUND - 40 }, 240);
      }
      const strike = async (sheet: string, gap: number): Promise<Image> => {
        const spirit = rise(s, sheet, start, alpha);
        await s.wait(250);
        spirit.setFrame(1);
        await s.move(spirit, { x: s.to.x - s.way * gap }, 120, 'Quad.easeIn');
        void s.move(spirit, { x: s.to.x + s.way * 24, alpha: 0 }, 260, 'Quad.easeOut');
        return spirit;
      };
      await strike('sigrid-mother', 40);
      flash(s, 'sigrid-arc', s.to.x - s.way * 10, s.to.y, [0, 1, 2], 60, alpha);
      await strike('sigrid-father', 34);
      flash(s, 'sigrid-spark', s.to.x - s.way * 6, s.to.y, [0, 1, 2], 60, alpha);
      const old = rise(s, 'sigrid-crone', start, alpha);
      await s.wait(250);
      old.setFrame(1);
      const light = s.put('sigrid-beam', s.to.x, 61, { alpha: faint ? 0.6 : 0.9, still: true });
      await s.wait(130);
      if (!faint) light.setFrame(1);
      await s.wait(60);
      void s.wait(140).then(() => { if (!faint) light.setFrame(2); return s.move([light, old], { alpha: 0 }, 200); });
    } },
  },
};
