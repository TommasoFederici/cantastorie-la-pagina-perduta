import { Pix, type Point } from '../art/pixels';
import { flash, scatter } from './foes';
import { plain } from './entrance';
import { GROUND, type Foot, type FxPack, type MoveFx, type Stage } from './stage';

/** Verdi del miasma, dal più scuro. */
const [MOSS, LEAF, LIME, PALE] = ['#2c5a2c', '#4e8c34', '#8cc63f', '#d2ee6a'];
/** Pelle e membrane, come nel disegno di Bandecus. */
const HIDE = ['#2c6a47', '#4b904d', '#93c060'] as const;
const WEB = ['#3a2145', '#5e315c', '#8a4a72'] as const;
const INK = '#140e20';
const PAPER = '#f1e8d6';

/** Raggi dei segmenti della coda, dalla base alla punta. */
const GIRTH = [9, 8, 7, 6, 5, 4, 3] as const;
/** Ombre e pelle sono due disegni: tutte le ombre sotto, così i segmenti sovrapposti fanno un tubo solo. */
const tailInk = (): Pix[] => GIRTH.map((r) => new Pix(22, 22).ellipse(INK, 11, 11, r + 1, r + 1));
const tailHide = (): Pix[] => GIRTH.map((r) => new Pix(22, 22).ellipse(HIDE[0], 11, 11, r, r).ellipse(HIDE[1], 10.5, 10, r - 1, r - 1.4).ellipse(HIDE[2], 10, 9, r * 0.45, r * 0.3));
/** La foglia in punta, rivolta a destra. */
const tailTip = (): Pix[] => [new Pix(22, 17).poly(WEB[1], [[1, 8], [8, 1], [13, 4], [21, 8], [13, 12], [8, 15]]).poly(WEB[2], [[3, 8], [8, 3], [12, 5], [19, 8]]).line(WEB[0], [[2, 8], [17, 8]]).outline()];

/** L'ala si apre: alzata indietro, tesa in avanti, abbassata. La spalla è in basso a sinistra, a (14, 50). */
const wing = (): Pix[] => ([
  [[14, 30], [20, 4], [[2, 8], [6, 24], [8, 38]]],
  [[30, 26], [52, 5], [[70, 14], [62, 30], [46, 34]]],
  [[34, 34], [62, 42], [[72, 60], [52, 62], [34, 58]]],
] as const).map(([elbow, wrist, tips]) => {
  const p = new Pix(76, 68); const shoulder: Point = [14, 50];
  p.poly(WEB[1], [shoulder, elbow, wrist, ...tips]);
  p.poly(WEB[2], [elbow, wrist, tips[0]!, tips[1]!]);
  for (const tip of tips) p.line(HIDE[1], [wrist, tip], 2);
  p.limb(HIDE, [shoulder, elbow, wrist], 6);
  return p.outline().poly('#d3cab1', [[wrist[0] - 2, wrist[1]], [wrist[0] + 1, wrist[1] - 5], [wrist[0] + 3, wrist[1] + 1]]);
});
/** Folata a mezzaluna, con la pancia in avanti. */
const gust = (): Pix[] => [13, 17].map((r) => {
  const p = new Pix(32, 44);
  for (let i = -40; i <= 40; i += 1) {
    const t = i / 40; const a = t * 1.15; const thick = Math.round((1 - t * t) * 4);
    const [x, y] = [8 + Math.cos(a) * r, 21 + Math.sin(a) * r];
    if (thick) p.rect('#9a94a8', x - thick - 1, y, thick + 2, 2).rect('#cfc9da', x - thick + 1, y, thick, 1).rect(PAPER, x, y, 2, 1);
  }
  return p;
});
const leaf = (): Pix[] => [
  new Pix(9, 9).poly(LEAF, [[1, 6], [3, 2], [7, 1], [6, 5]]).line(LIME, [[2, 5], [6, 2]]).outline(),
  new Pix(9, 9).poly(MOSS, [[1, 3], [6, 3], [7, 6], [3, 6]]).line(LEAF, [[2, 4], [6, 5]]).outline(),
];
/** Il soffio: nuvole di quattro verdi, sempre più grandi. */
function miasma(): Pix[] {
  return [6, 11, 17, 24].map((r, i) => {
    const p = new Pix(56, 56);
    const lumps: Point[] = Array.from({ length: 7 }, (_, k) => { const a = (k / 7) * Math.PI * 2 + i * 0.5; return [28 + Math.cos(a) * r * 0.68, 28 + Math.sin(a) * r * 0.6] as const; });
    for (const [x, y] of lumps) p.ellipse(MOSS, x, y, r * 0.42, r * 0.4);
    p.ellipse(MOSS, 28, 28, r * 0.75, r * 0.7);
    for (const [x, y] of lumps) p.ellipse(LEAF, x - 1, y - 1.5, r * 0.34, r * 0.32);
    p.ellipse(LEAF, 27, 27, r * 0.7, r * 0.62);
    // Luce d'insieme in alto a sinistra, con pochi riccioli.
    p.ellipse(LIME, 28 - r * 0.22, 28 - r * 0.28, r * 0.48, r * 0.34).ellipse(LIME, 28 + r * 0.3, 28 - r * 0.05, r * 0.24, r * 0.18);
    p.ellipse(PALE, 28 - r * 0.34, 28 - r * 0.42, r * 0.22, r * 0.13).ellipse(MOSS, 28 + r * 0.12, 28 + r * 0.3, r * 0.3, r * 0.1);
    return p;
  });
}
/** Volute scure dentro la nube. */
const curl = (): Pix[] => [1, -1].map((way) => {
  const p = new Pix(22, 22);
  for (let i = 0; i < 60; i += 1) { const t = i / 60; const a = way * t * 9; const r = 9 * (1 - t * 0.8); p.rect(t < 0.5 ? '#1f3530' : MOSS, 10 + Math.cos(a) * r, 10 + Math.sin(a) * r, 2, 2); }
  return p;
});
/** Brace di spore. */
const ember = (): Pix[] => [
  new Pix(7, 7).rect(LIME, 2, 1, 3, 5).rect(LIME, 1, 2, 5, 3).rect(PALE, 2, 2, 3, 3).dot(PAPER, 3, 3),
  new Pix(7, 7).rect(LIME, 3, 2, 1, 3).rect(LIME, 2, 3, 3, 1).dot(PALE, 3, 3),
];
/** Il riparo di chi è in guardia o nascosto: un arco chiaro davanti, verso il drago. */
const shield = (): Pix[] => [new Pix(14, 40).line('#9fd0f0', [[2, 2], [7, 7], [10, 14], [11, 20], [10, 26], [7, 33], [2, 38]], 2).line(PAPER, [[3, 3], [7, 8], [9, 14], [10, 20], [9, 26], [7, 31]])];
/** Trattiene il fiato: la gola pulsa a retino e le spire entrano nelle narici, a (42, 18). */
const inhale = (): Pix[] => [0, 1, 2, 3].map((n) => {
  const p = new Pix(64, 48); const r = [5, 7, 9, 7][n]!;
  for (let y = -r; y <= r; y += 1) for (let x = -r; x <= r; x += 1) {
    const d = Math.hypot(x, y * 1.2) / r;
    if (d > 1 || (x + y) % 2) continue;
    p.dot(d < 0.45 ? PALE : d < 0.75 ? LIME : LEAF, 18 + x, 28 + y);
  }
  for (const [i, angle] of [-0.9, 0.05, 0.95].entries()) for (let k = 0; k < 7; k += 1) {
    // Ogni spira è una scia che si accorcia verso la narice.
    const far = 17 - ((n * 3 + i * 4) % 12) - k;
    if (far < 2 || k > 4) continue;
    const a = angle + Math.sin(far * 0.55) * 0.35;
    p.rect(k < 2 ? PALE : LIME, 42 + Math.cos(a) * far, 18 + Math.sin(a) * far, k < 3 ? 2 : 1, k < 3 ? 2 : 1);
  }
  return p;
});

const missed = (s: Stage): boolean => s.result === 'miss';
const shake = (s: Stage, ms: number, force: number): void => { if (!plain()) s.scene.cameras.main.shake(ms, force); };
/** Dove arriva il colpo: chi è mancato resta un poco più in là. */
const marks = (s: Stage): readonly Foot[] => (missed(s) ? s.feet.map((foot) => ({ ...foot, x: foot.x + s.way * -30 })) : s.feet);
/** Un punto rispetto ai piedi di Bandecus: `ahead` è in avanti, `up` in alto. */
const at = (s: Stage, ahead: number, up: number): { x: number; y: number } => ({ x: s.den.x + s.way * ahead, y: s.den.y - up });

/** Coda: parte da dietro, spazza bassa e passa su ogni bersaglio, dal fondo del campo al davanti. */
const tail: MoveFx = { async play(s) {
  const base = at(s, -34, 10);
  const count = 34;
  const where = (i: number, tip: { x: number; y: number }, sag: number) => {
    const u = i / count;
    return { x: base.x + (tip.x - base.x) * u, y: Math.min(GROUND + 2, base.y + (tip.y - base.y) * u + Math.sin(u * Math.PI) * sag) };
  };
  const curled = at(s, -44, 34);
  const size = (i: number): number => Math.min(GIRTH.length - 1, Math.floor((i / count) * GIRTH.length));
  const parts = ['dragon-tail-ink', 'dragon-tail'].flatMap((sheet) => Array.from({ length: count }, (_, i) => {
    const { x, y } = where(i, at(s, -30, 4), 0);
    return { i, image: s.put(sheet, x, y, { frame: size(i), still: true }) };
  }));
  const tip = s.put('dragon-tail-tip', at(s, -30, 4).x, at(s, -30, 4).y);
  const swing = (to: { x: number; y: number }, sag: number, ms: number, ease: string): Promise<void> => {
    const lean = (Math.atan2(to.y - where(count - 4, to, sag).y, Math.abs(to.x - where(count - 4, to, sag).x)) * 180) / Math.PI;
    for (const { i, image } of parts) void s.move(image, where(i, to, sag), ms, ease);
    return s.move(tip, { ...where(count + 1, to, 0), angle: lean * s.way }, ms, ease);
  };
  // Carica: la coda si alza dietro la schiena.
  void s.move(s.user, { x: s.user.x - s.way * 4 }, 160, 'Quad.easeOut');
  await swing(curled, -26, 180, 'Quad.easeOut');
  await s.wait(70);
  void s.move(s.user, { x: s.user.x + s.way * 10 }, 180, 'Quad.easeIn');
  const goals = [...marks(s)].sort((a, b) => a.y - b.y);
  for (const [n, foot] of goals.entries()) {
    const from = n ? { x: goals[n - 1]!.x, y: goals[n - 1]!.y } : curled;
    // La polvere segna la strada.
    for (let k = 1; k < 4; k += 1) void s.wait(k * 40).then(() => flash(s, 'foes-dust', from.x + (foot.x - from.x) * (k / 4), Math.min(GROUND, from.y + (foot.y - from.y) * (k / 4) + 16), [0, 1, 2], 80, { still: true }));
    await swing({ x: foot.x - s.way * 6, y: foot.y - 9 }, 22, 160, 'Quad.easeIn');
    flash(s, 'foes-dust', foot.x, foot.y - 6, [0, 1, 2], 100, { still: true });
    if (!missed(s)) { flash(s, 'foes-star', foot.x, foot.y - 18, [0, 1, 2], 60, { still: true }); scatter(s, 'foes-rubble', foot.x, foot.y - 8); }
  }
  shake(s, 160, 0.008);
  // Torna a posto e sparisce dietro di lui.
  void s.wait(150).then(async () => {
    void s.move(s.user, { x: s.den.x }, 200);
    await swing(at(s, -30, 4), 6, 230, 'Quad.easeOut');
    for (const { image } of parts) image.setVisible(false);
    tip.setVisible(false);
  });
  await s.wait(40);
} };

/** Ala: si apre, batte, e le folate portano foglie e pagine addosso a tutti i bersagli. */
const gale: MoveFx = { async play(s) {
  const shoulder = at(s, 30, 50);
  const spread = s.put('dragon-wing', shoulder.x, shoulder.y, { frame: 0 });
  await s.move(s.user, { x: s.user.x - s.way * 6, angle: -s.way * 4 }, 190, 'Quad.easeOut');
  await s.wait(60);
  spread.setFrame(1);
  await s.wait(70);
  spread.setFrame(2);
  void s.move(s.user, { x: s.den.x + s.way * 6, angle: s.way * 3 }, 90, 'Quad.easeIn').then(() => s.wait(300)).then(() => s.move(s.user, { x: s.den.x, angle: 0 }, 180));
  void s.wait(200).then(() => s.move(spread, { alpha: 0 }, 160));
  shake(s, 140, 0.006);
  const mouth = at(s, 34, 40);
  const flights = marks(s).flatMap((foot, n) => {
    const goal = { x: foot.x + s.way * 4, y: foot.y - 30 };
    const lean = (Math.atan2(goal.y - mouth.y, Math.abs(goal.x - mouth.x)) * 180) / Math.PI;
    const gusts = [0, 1, 2].map(async (k) => {
      await s.wait(n * 40 + k * 90);
      const wave = s.put('dragon-gust', mouth.x, mouth.y + (k - 1) * 5, { frame: k % 2, angle: lean });
      await s.move(wave, { x: goal.x, y: goal.y + (k - 1) * 7 }, 300, 'Sine.easeIn');
      void s.move(wave, { x: goal.x + s.way * 16, alpha: 0 }, 130);
    });
    const litter = [0, 1, 2, 3, 4].map(async (k) => {
      await s.wait(n * 40 + k * 55);
      const paper = k % 2 === 1;
      const bit = s.put(paper ? 'foes-paper' : 'dragon-leaf', mouth.x, mouth.y + ((k * 11) % 23) - 8, { frame: paper ? k % 4 >> 1 : k >> 2 });
      void s.move(bit, { angle: s.way * (220 + k * 70) }, 560);
      await s.move(bit, { x: goal.x + ((k * 13) % 17) - 8, y: goal.y + ((k * 17) % 29) - 16 }, 330, 'Sine.easeIn');
      // Passano oltre e cadono.
      void s.move(bit, { x: bit.x + s.way * (10 + k * 4), y: foot.y - 3 }, 300, 'Quad.easeIn').then(() => s.move(bit, { alpha: 0 }, 120));
    });
    void s.wait(n * 40 + 340).then(() => flash(s, 'foes-dust', foot.x, foot.y - 6, [0, 1, 2], 100, { still: true }));
    return [...gusts, ...litter.slice(0, 3)];
  });
  await Promise.all(flights);
} };

/** Soffio: inspira, butta la testa in avanti e la nube riempie il lato degli eroi. */
const breath: MoveFx = { async play(s) {
  const mouth = at(s, 43, 64);
  void s.shade(0.45, 260, 0x0c2410);
  const charge = s.put('dragon-miasma', mouth.x, mouth.y, { still: true }).setScale(0.3);
  void s.move(s.user, { x: s.den.x - s.way * 6, angle: -s.way * 5 }, 240, 'Quad.easeOut');
  await s.move(charge, { scaleX: 1.5, scaleY: 1.5, x: mouth.x - s.way * 5 }, 280, 'Quad.easeOut');
  charge.setVisible(false);
  void s.move(s.user, { x: s.den.x + s.way * 12, angle: s.way * 5 }, 110, 'Quad.easeIn');
  shake(s, 520, 0.007);
  const goals = missed(s) ? s.feet.map((foot) => ({ ...foot, x: foot.x + s.way * 30, y: 46 })) : s.feet;
  /** Una nube che parte dalla bocca, si gonfia, resta e si disfa. */
  const cloud = async (x: number, y: number, delay: number, last: number): Promise<void> => {
    await s.wait(delay);
    // Un poco velate: gli eroi si intravedono dentro la nube.
    const puff = s.put('dragon-miasma', mouth.x, mouth.y, { alpha: 0.65, still: true });
    void s.frames(puff, [0, 1, 2, last], 75);
    await s.move(puff, { x, y }, 320, 'Sine.easeOut');
    await s.wait(560 - delay / 2);
    await s.move(puff, { x: x + s.way * 8, y: y - 12, alpha: 0 }, 340);
  };
  goals.forEach((foot, n) => {
    // Il getto: nubi lungo la strada, poi il grosso addosso.
    for (let k = 1; k <= 3; k += 1) void cloud(mouth.x + (foot.x - mouth.x) * (k / 4), mouth.y + (foot.y - 26 - mouth.y) * (k / 4) + ((k + n) % 2 ? 5 : -5), n * 25 + (3 - k) * 45, 2);
    for (const [dx, dy, last] of [[0, -24, 3], [-12, -10, 2], [13, -8, 2]] as const) void cloud(foot.x + dx, foot.y + dy, n * 30 + 40 + Math.abs(dx) * 4, last);
    void s.wait(n * 25 + 150).then(async () => {
      for (let k = 0; k < 2; k += 1) {
        const swirl = s.put('dragon-curl', mouth.x, mouth.y, { frame: k, still: true });
        const side = k ? 1 : -1;
        void s.move(swirl, { angle: side * 280 }, 900);
        void s.move(swirl, { x: foot.x + side * 11, y: foot.y - 24 - k * 12 }, 340, 'Sine.easeOut').then(() => s.wait(260)).then(() => s.move(swirl, { y: swirl.y - 14, alpha: 0 }, 300));
      }
      for (let k = 0; k < 6; k += 1) {
        await s.wait(55);
        const spark = s.put('dragon-ember', foot.x + ((k * 17) % 37) - 18, foot.y - 8 - ((k * 11) % 31), { frame: k % 2, still: true });
        void s.move(spark, { x: spark.x + (k % 2 ? 7 : -7), y: spark.y - 22 }, 520, 'Sine.easeOut').then(() => s.move(spark, { alpha: 0 }, 100));
      }
    });
    // Chi si è riparato sta dietro un arco chiaro.
    if (foot.sheltered && !missed(s)) void s.wait(330 + n * 25).then(async () => {
      const arc = s.put('dragon-shield', foot.x + 17, foot.y - 26, { alpha: 0, still: true });
      await s.move(arc, { alpha: 1 }, 90);
      await s.wait(520);
      await s.move(arc, { alpha: 0 }, 220);
    });
  });
  await s.wait(440);
  shake(s, 200, 0.012);
  void s.wait(420).then(() => s.move(s.user, { x: s.den.x, angle: 0 }, 260));
  await s.wait(180);
} };

/** Si offende: un respiro, il libro si chiude di colpo e saltano pagine e polvere. */
const slam: MoveFx = { async play(s) {
  const book = at(s, 35, 10);
  s.user.setTexture('fight-bandecus');
  await s.move(s.user, { y: s.den.y - 5, angle: -s.way * 3 }, 260, 'Quad.easeOut');
  await s.wait(90);
  await s.move(s.user, { y: s.den.y, angle: 0 }, 70, 'Quad.easeIn');
  s.user.setTexture('fight-bandecus-offeso');
  const bang = s.put('foes-star', book.x, book.y - 6, { still: true }).setScale(1.7);
  void s.frames(bang, [0, 1, 1, 2], 60, false);
  shake(s, 220, 0.012);
  for (const side of [-1, 1]) flash(s, 'foes-dust', book.x + side * 17, s.den.y - 6, [0, 1, 2], 120, { still: true });
  for (const [i, [dx, dy]] of ([[-30, -26], [-14, -40], [6, -34], [24, -20], [-36, -6]] as const).entries()) {
    const page = s.put('foes-paper', book.x, book.y - 4, { frame: i % 2, still: true });
    void s.move(page, { angle: dx * 9 }, 640);
    void s.move(page, { x: book.x + dx }, 640, 'Sine.easeOut');
    void s.move(page, { y: book.y + dy }, 270, 'Quad.easeOut').then(() => s.move(page, { y: s.den.y - 3 }, 370, 'Quad.easeIn')).then(() => s.move(page, { alpha: 0 }, 150));
  }
  await s.wait(420);
} };

export const dragon: FxPack = {
  sheets: {
    'dragon-tail-ink': tailInk,
    'dragon-tail': tailHide,
    'dragon-tail-tip': tailTip,
    'dragon-wing': wing,
    'dragon-gust': gust,
    'dragon-leaf': leaf,
    'dragon-miasma': miasma,
    'dragon-curl': curl,
    'dragon-ember': ember,
    'dragon-shield': shield,
    'aura-breath': inhale,
  },
  moves: {
    'Colpo di Coda': tail,
    'Colpo d\'Ala': gale,
    'Soffio di Miasma': breath,
    'Chiude il Libro': slam,
  },
};
