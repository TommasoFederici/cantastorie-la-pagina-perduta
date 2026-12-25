import type * as Phaser from 'phaser';
import { addTexture, INK, noise, Pix, type Point, type Ramp } from './pixels';
import { blotch, mix, stones, tint } from './terrain';

// Caverna: lo sfondo della battaglia davanti alla diga dei goblin, e la piena che travolge il gruppo.

const W = 240; const H = 160;
const CANDLE = '#f2a541';
const NIGHT = '#171128';
const WOOD: Ramp = ['#4b3340', '#80594a', '#a87c5e'];
const IRON: Ramp = ['#262331', '#4a4350', '#857a80'];

const each = (p: Pix, from: number, to: number, visit: (x: number, y: number) => string | undefined): void => {
  for (let y = from; y < to; y += 1) for (let x = 0; x < p.w; x += 1) { const c = visit(x, y); if (c) p.dot(c, x, y); }
};

/** Parete di fondo: speroni di roccia, più scuri in alto e ai lati. */
function wall(p: Pix): void {
  each(p, 0, 96, (x, y) => {
    const wx = x + Math.round((blotch(x, y, 11, 401) - 0.5) * 12);
    const s = stones(wx, y * 0.5, 15, 402);
    const near = 1 - Math.hypot((x - 120) / 135, (y - 66) / 58) + (blotch(x, y, 17, 403) - 0.5) * 0.3 + ((x + y) % 2 ? 0.03 : -0.03);
    const [crack, shade, base, light] = near > 0.42 ? ['#2a2438', '#3a3448', '#4a4458', '#5b556c'] as const
      : near > 0.08 ? ['#221d30', '#2a2438', '#3a3448', '#4a4458'] as const : ['#171128', '#1b1430', '#2a2438', '#3a3448'] as const;
    if (s.edge < 1.1) return crack;
    if (stones(wx - 2, y * 0.5, 15, 402).edge < 1.1) return light;
    return s.dy > 2 ? shade : s.id > 0.35 ? base : shade;
  });
}

/** Acqua ferma della caverna, a righe corte. */
function pool(x: number, y: number): string {
  const deep = blotch(x, y * 2.4, 21, 411);
  if ((y + Math.round(Math.sin(x / 7 + y) * 1.3)) % 4 === 0 && noise(x >> 3, y, 412) > 0.62) return deep > 0.5 ? '#5f8f86' : '#33584f';
  return deep > 0.66 ? '#274648' : deep < 0.4 ? '#16262f' : '#1d3440';
}

/** La diga: tronchi storti, pali legati, toppe e la porta messa per traverso. */
function dam(p: Pix): void {
  const d = new Pix(W, H);
  d.poly('#33242e', [[46, 55], [90, 53], [150, 56], [196, 54], [198, 92], [44, 92]]);
  for (let row = 0; row < 5; row += 1) {
    for (let k = 0, from = 40 - Math.floor(noise(row, 1, 421) * 20); from < 200; k += 1) {
      const len = 34 + Math.floor(noise(k, row, 422) * 38); const lean = (noise(k, row, 423) - 0.5) * 6; const y = 58 + row * 7;
      const a = Math.max(45, from); const b = Math.min(196, from + len);
      if (b - a > 6) {
        d.line('#1b1430', [[a, y - lean / 2], [b, y + lean / 2]], 8).line(WOOD[0], [[a, y - lean / 2], [b, y + lean / 2]], 6)
          .line(WOOD[1], [[a, y - lean / 2 - 1], [b, y + lean / 2 - 1]], 3.4).line(WOOD[2], [[a + 1, y - lean / 2 - 2], [b - 2, y + lean / 2 - 2]]);
        for (let i = 0; i < 5; i += 1) { const x = a + noise(k * 7 + i, row, 424) * (b - a - 5); d.rect(WOOD[0], x, y - 1 + Math.round(lean * ((x - a) / (b - a) - 0.5)), 3 + (i % 3)); }
        d.ellipse(WOOD[0], b - 2, y + lean / 2, 2.8, 3.2).ellipse('#c49670', b - 2.4, y + lean / 2 - 0.4, 1.6, 2).dot(WOOD[0], b - 2, y + lean / 2);
      }
      from += len + 2;
    }
  }
  for (const [x, lean, top] of [[50, -3, 46], [79, 4, 50], [151, -4, 48], [191, 3, 45]] as const) {
    d.line('#1b1430', [[x, 92], [x + lean, top]], 8).line(WOOD[0], [[x, 92], [x + lean, top]], 6).line(WOOD[1], [[x - 1, 92], [x + lean - 1, top + 1]], 3).line(WOOD[2], [[x - 2, 92], [x + lean - 2, top + 2]]);
    d.ellipse(WOOD[0], x + lean, top, 3, 1.8).ellipse('#c49670', x + lean - 0.5, top - 0.5, 1.8, 1);
    for (const y of [61, 76]) {
      const c = x + Math.round((lean * (92 - y)) / (92 - top));
      for (const [from, to, ink] of [[0, 3, '#b8a070'], [-1, 2, '#d8c494'], [4, -2, '#7c6a48']] as const) d.line(ink, [[c - 4, y + from], [c + 4, y + to]]);
    }
  }
  // toppe: sacco inchiodato e due assi in croce
  d.poly('#1b1430', [[59, 63], [74, 61], [73, 80], [61, 82]]).poly('#b8a070', [[60, 64], [73, 62], [72, 79], [62, 81]]).line('#d8c494', [[60, 64], [72, 62]])
    .line('#7c6a48', [[64, 65], [63, 80]]).line('#7c6a48', [[69, 64], [69, 78]]);
  for (const [x, y] of [[61, 65], [71, 63], [63, 79], [70, 77]] as const) d.dot(IRON[0], x, y);
  for (const [a, b] of [[[164, 81], [185, 65]], [[166, 66], [183, 80]]] as const) d.line('#1b1430', [a, b], 6).line(WOOD[1], [a, b], 4).line(WOOD[2], [[a[0], a[1] - 1.5], [b[0], b[1] - 1.5]]);
  // la porta storta, con le fasce di ferro
  d.poly('#1b1430', [[104, 56], [135, 51], [139, 89], [108, 91]]).poly('#5f4648', [[106, 57], [133, 53], [137, 87], [110, 89]]);
  for (let k = 0; k < 4; k += 1) d.line('#33242e', [[112 + k * 7, 57 - k], [116 + k * 7, 88]]).line('#876458', [[108 + k * 7, 58 - k], [112 + k * 7, 87]]);
  for (const y of [63, 80]) { d.line(IRON[0], [[107, y + 1], [137, y - 3]], 3).line(IRON[2], [[107, y], [136, y - 4]]); for (const x of [111, 122, 132]) d.dot(IRON[2], x, y + 1 - Math.round((x - 107) / 8)); }
  d.ellipse(IRON[2], 128, 72, 3, 3).ellipse('#33242e', 128, 72, 1.6, 1.6);
  // velata: sta sullo sfondo, dietro ai combattenti
  d.each((c, x, y) => p.dot(mix(c, '#2a2438', 0.28), x, y));
  // fili d'acqua tra le fessure
  for (const [x, y, len] of [[68, 82, 9], [94, 66, 24], [98, 72, 12], [143, 61, 28], [159, 75, 17], [178, 83, 9], [117, 90, 4]] as const) {
    for (let i = 0; i < len; i += 1) if (i % 6 !== 4) p.dot(i < 2 ? '#98a3b8' : '#5f8f86', x + (i > len / 2 ? 1 : 0), y + i);
  }
}

/** Sperone di roccia a punta: stalattite se la punta è in basso, stalagmite se è in alto. */
function spike(p: Pix, x: number, base: number, tip: number, half: number, far = false): void {
  const lean = (noise(x, base, 431) - 0.5) * half; const mid = base + (tip - base) * 0.45;
  const points: Point[] = [[x - half, base], [x + half, base], [x + half * 0.45 + lean / 2, mid], [x + lean, tip], [x - half * 0.4 + lean / 2, mid]];
  p.poly(far ? '#221d30' : '#1b1430', points).poly(far ? '#2a2438' : '#2a2438', [[x - half, base], [x - half * 0.15, base], [x + lean, tip], [x - half * 0.4 + lean / 2, mid]]);
  p.line(far ? '#3a3448' : '#4a4458', [[x - half, base], [x - half * 0.4 + lean / 2, mid], [x + lean, tip]]);
}

/** Torcia infilata nella roccia, con l'alone sulla parete. */
function torch(p: Pix, x: number, y: number): void {
  tint(p, CANDLE, 0.12, x, y - 6, 26, 24, (a, b) => (a + b) % 2 === 0); tint(p, CANDLE, 0.12, x, y - 6, 19, 17); tint(p, CANDLE, 0.16, x, y - 6, 11, 10);
  const t = new Pix(W, H);
  t.line(WOOD[1], [[x, y], [x, y + 13]], 3).line(WOOD[2], [[x - 1, y], [x - 1, y + 12]]).rect(IRON[1], x - 3, y - 1, 7, 3).rect(IRON[2], x - 3, y - 1, 7).rect(IRON[1], x - 4, y + 8, 9, 2);
  t.poly('#c8402f', [[x - 4, y - 2], [x - 4, y - 7], [x - 2, y - 6], [x, y - 14], [x + 2, y - 8], [x + 4, y - 9], [x + 4, y - 2]]).poly(CANDLE, [[x - 2, y - 2], [x - 2, y - 5], [x, y - 10], [x + 3, y - 5], [x + 2, y - 2]]).rect('#fbe9a0', x - 1, y - 4, 2, 3);
  t.outline().each((c, a, b) => p.dot(c, a, b));
  p.dot(CANDLE, x + 3, y - 17).dot('#f47a58', x - 4, y - 14);
}

/** Terra battuta, sempre più scura verso il bordo basso, con i due spiazzi dei combattenti. */
function floor(p: Pix): void {
  const tones = ['#5e5058', '#564955', '#4d434e', '#413847', '#342d3e'];
  each(p, 92, H, (x, y) => {
    const edge = 93 + Math.round(blotch(x, 0.5, 9, 441) * 5);
    if (y < edge) return undefined;
    if (y === edge) return '#7a6a69';
    const level = Math.floor((y - 94) / 14 + blotch(x, y * 2.5, 22, 442) * 1.7 - 0.7);
    const s = stones(x, y * 2.2, 13, 443);
    const c = tones[Math.max(0, Math.min(4, level))]!;
    return s.edge < 0.8 && blotch(x, y * 2, 19, 444) > 0.55 ? mix(c, NIGHT, 0.35) : c;
  });
  for (let i = 0; i < 90; i += 1) { // ghiaia, più grossa in primo piano
    const y = 100 + Math.floor(noise(i, 3, 445) * 58); const x = Math.floor(noise(i, 4, 445) * W); const w = 1 + Math.floor((y - 92) / 18);
    p.rect(mix(p.get(x, y)!, NIGHT, 0.35), x, y + 1, w + 1).rect(mix(p.get(x, y)!, '#a89a9c', 0.3), x, y, w);
  }
  for (const cx of [66, 176]) {
    each(p, 99, 125, (x, y) => {
      const d = ((x - cx) / 46) ** 2 + ((y - 112) / 10.5) ** 2 + (blotch(x, y * 2, 6, 446) - 0.5) * 0.35;
      return d >= 1 ? undefined : d > 0.84 ? '#5e5058' : d > 0.5 ? '#7a6a69' : (x + y) % 2 && d > 0.36 ? '#7a6a69' : '#8a7872';
    });
    for (let i = 0; i < 8; i += 1) p.rect(i % 2 ? '#695a60' : '#a09088', cx - 34 + Math.floor(noise(i, cx, 447) * 66), 107 + Math.floor(noise(i, cx, 448) * 10), 3);
    tint(p, NIGHT, 0.4, cx, 113, 25, 4);
  }
}

export function drawCaveBackdrop(): Pix {
  const p = new Pix(W, H);
  wall(p);
  // l'invaso: acqua alta dietro la diga, sotto un arco di roccia nera
  each(p, 36, 62, (x, y) => {
    const arch = ((x - 121) / 80) ** 2 + ((y - 62) / 24) ** 2 + (blotch(x, y, 8, 451) - 0.5) * 0.3;
    if (arch > 1) return arch < 1.14 ? '#5b556c' : undefined;
    if (y < 47) return arch > 0.8 || (arch > 0.64 && (x + y) % 2 === 0) ? '#1b1430' : NIGHT;
    return y === 47 ? '#5f8f86' : pool(x, y);
  });
  dam(p);
  // la pozza ai piedi della diga
  each(p, 87, 100, pool);
  for (let x = 44; x < 198; x += 1) if (noise(x >> 1, 2, 452) > 0.4) p.dot(noise(x, 3, 452) > 0.7 ? '#98a3b8' : '#5f8f86', x, 92 - (noise(x >> 2, 4, 452) > 0.6 ? 1 : 0));
  floor(p);
  // foschia umida proprio dietro le figure
  each(p, 70, 100, (x, y) => {
    const m = blotch(x, y * 3, 34, 453) - Math.abs(y - 87) * 0.022;
    return m > 0.55 || (m > 0.38 && (x + y) % 2 === 0) ? mix(p.get(x, y)!, '#625c73', 0.32) : undefined;
  });
  // fianchi della volta, in primo piano, e le torce
  each(p, 0, 104, (x, y) => {
    const reach = 25 + Math.sin(y / 17) * 4 + blotch(x, y, 9, 454) * 12 - (y > 80 ? (y - 80) * 0.5 : 0);
    const d = reach - Math.min(x, W - 1 - x);
    if (d < 0) return undefined;
    const s = stones(x, y * 0.6, 13, 455);
    if (d < 1.5) return x < W / 2 ? '#3a3448' : '#5b556c';
    return s.edge < 1 ? '#171128' : s.dy < -2.5 && d < 18 ? '#3a3448' : d < 14 ? '#2a2438' : '#221d30';
  });
  torch(p, 22, 58); torch(p, 218, 58);
  // volta e stalattiti
  each(p, 0, 26, (x, y) => {
    const low = 6 + blotch(x, 0.5, 19, 456) * 11 + noise(x >> 2, 1, 456) * 3;
    if (y > low) return undefined;
    const s = stones(x, y * 1.2, 11, 457);
    return y > low - 1.5 ? '#4a4458' : s.edge < 1 ? '#171128' : s.dy < -2 ? '#2a2438' : '#1b1430';
  });
  for (const [x, tip, half] of [[47, 27, 4], [91, 22, 3], [129, 17, 3], [156, 26, 4], [199, 21, 3]] as const) spike(p, x, 8, tip, half, true);
  for (const [x, tip, half] of [[8, 47, 8], [34, 36, 7], [62, 21, 4], [78, 33, 6], [112, 24, 5], [146, 34, 6], [177, 23, 5], [208, 39, 7], [232, 50, 9]] as const) spike(p, x, 6, tip, half);
  // stalagmiti, sassi e ossa negli angoli
  for (const [x, tip, half] of [[4, 126, 9], [17, 143, 7], [236, 122, 10], [220, 141, 7], [204, 151, 5]] as const) spike(p, x, H, tip, half);
  for (const [x, y] of [[36, 152], [121, 101], [133, 146], [192, 134]] as const) {
    p.ellipse(mix(p.get(x, y)!, NIGHT, 0.45), x + 1, y + 2, 7, 2.4).ball(['#3a3448', '#5b556c', '#7d778f'], x, y, 5, 3);
  }
  p.line('#c4bba4', [[88, 147], [101, 143]], 2).rect('#ece5d0', 86, 146, 3, 3).rect('#ece5d0', 100, 141, 3, 3).ellipse('#c4bba4', 152, 154, 4, 3.4).rect('#2a2438', 150, 154, 2, 2).rect('#2a2438', 154, 154, 2, 2);
  return p;
}

const FW = 288; const FH = 176;
/** Corpo sempre pieno da qui a lì: più largo dello schermo, così quando passa lo copre tutto. */
const TAIL = 18; const HEAD = 262;

/** Tronco travolto, di traverso. */
function log(p: Pix, x: number, y: number, len: number, lean: number): void {
  const t = new Pix(FW, FH);
  t.line(WOOD[0], [[x, y], [x + len, y + lean]], 10).line(WOOD[1], [[x, y - 1], [x + len, y + lean - 1]], 7).line(WOOD[2], [[x + 2, y - 3], [x + len - 4, y + lean - 3]], 2);
  for (let i = 1; i < 6; i += 1) { const a = (len * i) / 6; t.rect(WOOD[0], x + a, y + (lean * i) / 6 - 1 + (i % 3), 5); }
  t.line(WOOD[1], [[x + len * 0.3, y + lean * 0.3 - 3], [x + len * 0.3 + 6, y + lean * 0.3 - 11]], 4);
  t.ellipse('#c49670', x + len, y + lean, 3.6, 5).ellipse(WOOD[1], x + len, y + lean, 2, 3).dot(WOOD[0], x + len, y + lean);
  t.outline().each((c, a, b) => p.dot(c, a, b));
}

/** Il secchio di chissà chi. */
function bucket(p: Pix, x: number, y: number, turn: number): void {
  const t = new Pix(FW, FH);
  const at = (a: number, b: number): Point => [x + a * Math.cos(turn) - b * Math.sin(turn), y + a * Math.sin(turn) + b * Math.cos(turn)];
  t.line(IRON[2], [at(-8, -8), at(-6, -15), at(0, -18), at(6, -15), at(8, -8)])
    .poly(WOOD[1], [at(-9, -8), at(9, -8), at(6, 9), at(-6, 9)]).poly(WOOD[2], [at(-9, -8), at(-4, -8), at(-3, 9), at(-6, 9)]).poly(WOOD[0], [at(4, -8), at(9, -8), at(6, 9), at(3, 9)])
    .line(IRON[1], [at(-8, -4), at(8, -4)], 2).line(IRON[1], [at(-7, 5), at(7, 5)], 2).line('#1b1430', [at(-7, -8), at(7, -8)], 3).line('#c49670', [at(-9, -10), at(9, -10)]);
  t.outline().each((c, a, b) => p.dot(c, a, b));
}

/** Un fotogramma della piena: muro d'acqua torbida che avanza verso destra. */
function wave(f: number): Pix {
  const p = new Pix(FW, FH);
  const shift = f * 17; const turn = (f / 3) * Math.PI * 2;
  // il fronte: gobbe tonde che ribollono, la cresta sporta in alto e il piede in avanti; la coda è frastagliata
  const lobe = (y: number, size: number, phase: number) => Math.abs(Math.sin((y + phase) / size));
  const front = (y: number) => Math.min(FW - 3, HEAD + lobe(y, 13, shift) * 9 + lobe(y, 5, -shift * 1.7) * 3
    + Math.max(0, 1 - Math.abs(y - 34) / 34) * 13 + Math.max(0, (y - 132) / 44) * 14 + (blotch(y, f, 5, 461) - 0.5) * 6);
  const back = (y: number) => TAIL - 9 - Math.sin(y / 15 + turn) * 5 - blotch(y, f, 7, 462) * 4;
  each(p, 0, FH, (x, y) => {
    const d = front(y) - x; const e = x - back(y);
    if (d < 0 || e < 0) return undefined;
    const bend = Math.sin((x - shift) / 31) * 11 + blotch(x - shift, y, 23, 464) * 34;
    const swirl = Math.sin((y - x * 0.25 + bend) / 7);
    let c = swirl > 0.7 ? '#33584f' : swirl < -0.55 ? '#1d3440' : '#274648';
    const mud = blotch((x - shift * 2) * 0.3 + bend * 0.2, (y - x * 0.25 + bend) * 1.3, 11, 463); // fango trascinato, a strisce
    if (mud > 0.66) c = mud > 0.76 ? '#574860' : mud > 0.7 || (x + y) % 2 ? '#4d4057' : c;
    if (swirl > 0.94 && noise((x - shift) >> 4, y, 465) > 0.4) c = '#5f8f86';
    // schiuma: folta sul fronte, poca ai margini
    const churn = blotch(x - shift, y - f * 5, 7, 466); const big = blotch(x - shift, y, 19, 471);
    const froth = Math.max(1 - d / (30 + big * 34), 0.8 - y / 40, (y - 154) / 30, 0.75 - e / 18) + (churn - 0.5) * 1.1;
    if (d < 2.5) return '#e2e8f2';
    if (froth > 0.84) return churn > 0.6 ? '#f1e8d6' : '#e2e8f2';
    if (froth > 0.64) return '#98a3b8';
    if (froth > 0.48) return (x + y) % 2 ? '#98a3b8' : '#5f8f86';
    if (froth > 0.34) return (x + y) % 2 ? '#5f8f86' : c;
    return c;
  });
  // cavalloni: archi di schiuma dentro il corpo, col ventre in ombra
  for (let i = 0; i < 9; i += 1) {
    const x = TAIL + 6 + ((noise(i, 1, 467) * 200 + shift * 3) % 200); const y = 26 + ((i * 41) % 130); const r = 10 + noise(i, 3, 467) * 11;
    for (let a = -1.9; a < 0.7; a += 0.04) {
      const cx = x + Math.cos(a) * r * 1.5; const cy = y + Math.sin(a) * r * 0.8; const thick = Math.round(Math.max(1, 4 - Math.abs(a + 0.2) * 2.4));
      p.rect('#16262f', cx - 2, cy + thick, 2, 2).rect(a > -0.9 && a < 0.3 ? '#98a3b8' : '#5f8f86', cx, cy, 2, thick);
      if (thick > 2 && noise(i, Math.round(a * 25), 472) > 0.6) p.rect('#e2e8f2', cx, cy - 1, 2, 1);
    }
  }
  log(p, 40 + shift, 46 + Math.round(Math.sin(turn) * 4), 62, 14);
  log(p, 150 + shift, 118 - Math.round(Math.sin(turn) * 5), 74, -18 + f * 3);
  log(p, 54 + shift, 144, 34, -6);
  bucket(p, 138 + shift, 78 + Math.round(Math.cos(turn) * 6), 0.6 + f * 0.7);
  // spruzzi oltre il fronte
  for (let i = 0; i < 40; i += 1) {
    const y = Math.floor(noise(i, f, 468) * FH); const x = front(y) + 1 + noise(i, f, 469) * 10; const big = noise(i, f, 470) > 0.6;
    p.rect(i % 3 ? '#98a3b8' : '#e2e8f2', x, y, big ? 2 : 1, big ? 2 : 1);
  }
  // un filo d'ombra stacca la schiuma da ciò che travolge
  for (let y = 0; y < FH; y += 1) for (let x = FW - 1; x > HEAD - 12; x -= 1) if (p.get(x, y)) { if (x + 1 < FW) p.dot(INK, x + 1, y); break; }
  return p;
}

export const drawFlood = (): Pix[] => [0, 1, 2].map(wave);

/** Il muro nord del canale crollato, 32x46: in alto il buco nero tra i massi, sotto i detriti che dalla sponda sud fanno da scala. */
export function drawLandslide(): Pix {
  const p = new Pix(32, 46);
  p.poly('#171128', [[7, 29], [8, 13], [12, 7], [20, 6], [25, 13], [26, 29]]).poly('#0e0a1a', [[10, 27], [11, 15], [14, 10], [19, 10], [22, 15], [23, 27]]);
  // La scala di terra battuta e lastre cadute.
  p.poly('#4d4057', [[7, 28], [26, 28], [25, 45], [7, 45]]).poly('#5f5168', [[10, 29], [23, 29], [22, 45], [10, 45]]);
  for (const [x, y, w] of [[10, 43, 12], [11, 38, 11], [10, 33, 12], [12, 28, 9]] as const) p.rect('#9a94ae', x, y, w, 1).rect('#7d778f', x, y + 1, w, 1).rect('#3a3448', x, y + 2, w, 1);
  p.rect('#8a8499', 8, 36, 2, 1).rect('#8a8499', 23, 41, 2, 1).rect('#3a3448', 8, 37, 2, 1).rect('#3a3448', 23, 42, 2, 1);
  const rock = (x: number, y: number, rx: number, ry: number) => { p.ellipse(INK, x, y, rx + 1, ry + 1).ellipse('#3a3448', x, y, rx, ry).ellipse('#5b556c', x - 0.6, y - 0.8, rx - 1, ry - 1).ellipse('#8a8499', x - 1.2, y - 1.4, Math.max(0.6, rx - 2.2), Math.max(0.6, ry - 2.2)); };
  for (const [x, y, rx, ry] of [[5, 13, 4, 3.4], [9, 7, 4.4, 3.6], [16, 4.5, 5, 3.2], [23, 7.5, 4.2, 3.6], [27, 14, 3.8, 3.6], [4.5, 20, 4, 3.6], [27.5, 21.5, 3.6, 3.4], [5.4, 26.5, 3.6, 3], [26.6, 28, 3.2, 2.6], [4.6, 34, 2.6, 2.2], [27.4, 36, 2.8, 2.4], [5.4, 41.5, 3, 2.6], [26.6, 43, 2.4, 2]] as const) rock(x, y, rx, ry);
  return p;
}

/** Il tronco caduto che fa da passerella, 64x50: le radici sulla sponda sud, la cima nel canale davanti al buco. Attorno, rami e foglie degli altri. */
export function drawFallenTrunk(): Pix {
  const p = new Pix(64, 50);
  const [dark, mid, light] = ['#3a2733', '#6a4a44', '#90694f'];
  // La terra strappata sotto le radici.
  p.ellipse('#2b2238', 32, 44, 13, 5.4).ellipse('#3b2f3c', 32, 44, 11, 4);
  for (const path of [[[30, 38], [23, 42], [19, 47]], [[34, 38], [41, 42], [46, 46]], [[31, 40], [28, 48]], [[33, 40], [37, 48]], [[29, 37], [20, 38]], [[35, 37], [44, 38]]] as [number, number][][]) p.line(INK, path, 4).line(mid, path, 2);
  p.poly(INK, [[25, 42], [26, 3], [29, 0], [36, 0], [38, 3], [39, 42]]).poly(dark, [[26, 42], [27, 3], [37, 3], [38, 42]]).poly(mid, [[27, 41], [28, 2], [35, 2], [36, 41]]).poly(light, [[28, 40], [29, 3], [32, 3], [32, 40]]);
  // Nodi, crepe nella corteccia e muschio.
  for (const [x, y, h] of [[33, 6, 6], [30, 14, 5], [34, 19, 7], [31, 27, 5], [34, 33, 5]] as const) p.rect(dark, x, y, 1, h);
  p.ellipse(dark, 32, 24, 2.2, 1.6).ellipse(light, 32, 24, 1, 0.8).rect('#54864a', 27, 9, 3, 2).rect('#7ba648', 27, 9, 2, 1).rect('#54864a', 34, 29, 3, 3).rect('#7ba648', 35, 29, 2, 1);
  // Un ramo spezzato per lato, e le foglie cadute.
  p.line(INK, [[38, 13], [46, 9]], 4).line(mid, [[38, 13], [45, 9]], 2).line(INK, [[26, 21], [19, 18]], 4).line(mid, [[26, 21], [20, 18]], 2);
  for (const [x, y] of [[46, 8], [18, 17], [9, 27], [53, 25], [6, 41], [55, 40], [14, 34], [49, 33]] as const) p.ellipse('#2c5540', x, y, 4, 2.6).ellipse('#3a6a3e', x, y - 0.6, 3, 1.8).rect('#54864a', x - 1, y - 2, 2, 1);
  for (const [x, y] of [[4, 32], [12, 45], [22, 30], [43, 28], [58, 32], [50, 47], [16, 24], [60, 45]] as const) p.rect('#54864a', x, y, 2, 1).rect('#2c5540', x + 1, y + 1, 1, 1);
  return p;
}

/** Registra `battle-bg-cave`, `flood`, `landslide` e `fallen-trunk`. */
export function createCaveArt(scene: Phaser.Scene): void {
  addTexture(scene, 'battle-bg-cave', [drawCaveBackdrop()]);
  addTexture(scene, 'flood', drawFlood());
  addTexture(scene, 'landslide', [drawLandslide()]);
  addTexture(scene, 'fallen-trunk', [drawFallenTrunk()]);
}
