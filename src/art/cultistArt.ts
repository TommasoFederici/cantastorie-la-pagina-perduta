import type { CultistId } from '../data/cultists';
import { INK, Pix, type Point, type Ramp } from './pixels';
import { ROBE, SKIN, STEEL, WOOD } from './shared';
import { withImported } from './withImported';

// Figure da battaglia 64x64, rivolte a destra, piedi intorno a y=60. I nemici vengono specchiati nella scena.
// Ogni figura è una pila di strati con il proprio contorno, così braccia e armi si staccano dalla veste.
const SAP: Ramp = ['#4f7a24', '#8fc040', '#d8f090'];
const WHITE = STEEL[2];
type Key = Readonly<Record<string, string>>;

/** Disegna una parte su una tela a sé, la contorna e la posa sulla figura. */
function layer(p: Pix, draw: (t: Pix) => void): void {
  const t = new Pix(p.w, p.h);
  draw(t);
  t.outline().each((c, x, y) => p.dot(c, x, y));
}
/** Dipinge solo sopra i colori della stoffa indicata: pieghe e ombre non escono dalla sagoma. */
function on(p: Pix, cloth: readonly string[], draw: (t: Pix) => void): void {
  const t = new Pix(p.w, p.h);
  draw(t);
  t.each((c, x, y) => { if (cloth.includes(p.get(x, y) ?? '')) p.dot(c, x, y); });
}
/** Disegno a caratteri: '.' è trasparente. */
function stamp(p: Pix, x: number, y: number, key: Key, rows: readonly string[]): void {
  rows.forEach((row, j) => [...row].forEach((ch, i) => { const c = key[ch]; if (c) p.dot(c, x + i, y + j); }));
}
const FACE: Key = { d: SKIN[0], m: SKIN[1], l: SKIN[2], k: INK, w: WHITE };

function sleeve(p: Pix, ramp: Ramp, points: readonly Point[], thick: number, cuff?: string): void {
  layer(p, (t) => {
    t.limb(ramp, points, thick);
    if (cuff) t.ellipse(cuff, ...points.at(-1)!, thick / 2, thick / 2);
  });
}
/** Pugno chiuso attorno a un manico verticale (x, y: angolo in alto a sinistra, 6x7). */
const fist = (p: Pix, x: number, y: number) => layer(p, (t) => stamp(t, x, y, FACE, ['.llmm.', 'lmmmmd', 'mddddd', 'lmmmmd', 'mddddd', 'lmmmmd', '.dddd.']));
/** Mano che stringe un manico orizzontale (7x6). */
const grip = (p: Pix, x: number, y: number) => layer(p, (t) => stamp(t, x, y, FACE, ['.l.l.l.', 'lmdmdmd', 'lmdmdmd', 'mmdmdmd', 'mmmmmdd', '.ddddd.']));
/** Goccia di linfa nera su placca verde. */
const emblem = (p: Pix, x: number, y: number, [d, g, l]: Ramp = SAP) => stamp(p, x, y, { g, l, d, k: INK },
  ['..lgg..', '.lgkgg.', 'lggkggd', 'ggkkkgd', 'ggkkkgd', '.ggkgd.', '..ddd..']);

export const DRAWN_CULTISTS: Record<CultistId, () => Pix> = {
  novizio: () => {
    const p = new Pix(64, 64);
    // Veste troppo lunga, che si ammucchia a terra.
    layer(p, (t) => {
      t.poly(ROBE[1], [[22, 28], [38, 28], [40, 44], [46, 57], [45, 61], [14, 61], [13, 57], [19, 44]]);
      on(t, ROBE, (s) => s.poly(ROBE[0], [[33, 28], [39, 28], [47, 61], [36, 61]]).poly(ROBE[2], [[21, 30], [24, 30], [20, 57], [15, 57]])
        .line(ROBE[0], [[27, 45], [24, 60]]).line(ROBE[1], [[39, 48], [42, 60]]).rect(SAP[0], 12, 58, 36, 1));
      on(t, ROBE, (s) => s.rect(SAP[0], 12, 42, 36, 2));
      emblem(t, 28, 40);
    });
    sleeve(p, ROBE, [[23, 33], [18, 41], [18, 48]], 9);
    // Falcetto impugnato al contrario: la punta guarda lui.
    layer(p, (t) => {
      crescent(t, 52, 18, 9.4, 49.4, 18.6, 7.8);
      t.rect(WOOD[0], 49, 27, 3, 19).rect(WOOD[1], 49, 27, 2, 18).rect(WOOD[2], 49, 28, 1, 16);
    });
    sleeve(p, ROBE, [[37, 33], [41, 40], [45, 39]], 9);
    fist(p, 47, 35);
    layer(p, (t) => {
      t.poly(ROBE[1], [[44, 17], [42, 9], [36, 4], [29, 2], [20, 5], [12, 11], [7, 20], [8, 24], [15, 18], [16, 27], [21, 33], [37, 33], [43, 28]]);
      on(t, ROBE, (s) => s.poly(ROBE[2], [[31, 3], [21, 6], [12, 13], [17, 13], [23, 9], [33, 6]]).line(ROBE[2], [[18, 16], [18, 26]], 3)
        .poly(ROBE[0], [[42, 8], [46, 17], [45, 33], [30, 33], [40, 29]]).line(ROBE[0], [[14, 17], [20, 13]]).line(ROBE[0], [[21, 31], [25, 27]]));
      t.ellipse(SAP[0], 34, 19, 8.6, 9.6).ellipse(INK, 35, 19, 7.6, 8.6);
      stamp(t, 29, 16, FACE, [
        '.dddddddddddd', 'dddddddddddd.', 'mmddddmmddddd', 'mmddddmmddddd', 'mmkkkkmmkkwkd', 'mlldddllmdddd', 'mllllllllmmdd', 'mmlmmkkkmmmd.', '.mmmmkkkmmd..', '..dmmdddmd...', '...ddddd.....']);
    });
    return p;
  },

  balestriere: () => {
    const p = new Pix(64, 64);
    const coat: Ramp = ['#2b3823', '#4d603a', '#758b54'];
    layer(p, (t) => {
      t.limb(WOOD, [[25, 44], [19, 57]], 7).limb(WOOD, [[34, 44], [39, 57]], 7);
      for (const x of [15, 36]) t.rect(WOOD[0], x, 54, 6, 7).rect(WOOD[0], x + 6, 58, 3, 3).rect(WOOD[1], x, 53, 6, 2).rect(WOOD[1], x, 55, 2, 3);
    });
    layer(p, (t) => {
      t.poly(coat[1], [[21, 26], [37, 26], [39, 38], [43, 50], [16, 50], [20, 38]]);
      on(t, coat, (s) => s.poly(coat[0], [[33, 26], [40, 26], [45, 51], [35, 51]]).line(coat[2], [[22, 28], [21, 38], [18, 48]], 3).line(coat[0], [[28, 41], [27, 50]]));
      on(t, coat, (s) => s.rect(WOOD[0], 14, 40, 32, 2));
    });
    head(p, ['dddddddddddd.', 'dddddddkkkkd.', 'mkkkmmmmmmmm.', 'mmmmkmmmmmmm.', 'mkkkkmmkkkkm.', 'mmmmmmmwwwkm.', 'mmddmmmwkkkmm', 'mlllllmwkkkmmd', 'mlllllllmmddd.', '.mmmmmmkkkmd.', '.dmmkkkmmmd..', '..ddmmmmdd...'], 25, 14, WOOD, coat[0]);
    layer(p, (t) => {
      t.poly(coat[1], [[21, 11], [23, 4], [30, 2], [37, 4], [40, 11]]).ellipse(coat[1], 30, 12, 17, 3);
      on(t, coat, (s) => s.rect(coat[0], 12, 13, 38, 4).poly(coat[0], [[35, 2], [41, 2], [42, 12], [37, 11]]).line(coat[2], [[24, 5], [23, 9]], 2).line(coat[2], [[15, 11], [22, 11]]));
      t.rect(WOOD[0], 22, 9, 18, 2);
      emblem(t, 31, 4);
    });
    layer(p, (t) => stamp(t, 8, 1, { w: WHITE, m: STEEL[1], d: STEEL[0] }, [
      '..wwwwww.........', '.wwwwwwwww.......', 'wwmmwwwwwww......', 'wm..mmmwwwwww....', 'm....m.mmmwwww...', '.......m..mmdww..', '..........m.mddw.', '.............mddw', '...............dd']));
    // Balestra di profilo: teniere, arco, corda tesa e dardo.
    layer(p, (t) => t.line(STEEL[0], [[48, 18], [54, 22], [57, 29], [57, 36], [54, 43], [48, 47]], 3).line(STEEL[1], [[48, 18], [54, 22], [56, 29], [56, 36], [53, 43]]));
    p.line(WHITE, [[48, 19], [42, 32], [48, 46]]);
    layer(p, (t) => t.poly(WOOD[0], [[24, 32], [59, 32], [59, 36], [36, 36], [25, 42]]).poly(WOOD[1], [[24, 32], [58, 32], [58, 35], [36, 35], [25, 40]]).line(WOOD[2], [[25, 32], [57, 32]]));
    layer(p, (t) => t.rect(STEEL[1], 42, 30, 16, 1).poly(WHITE, [[57, 28], [62, 30.5], [57, 33]]));
    sleeve(p, coat, [[36, 30], [41, 41], [45, 40]], 7); grip(p, 44, 34);
    sleeve(p, coat, [[23, 30], [20, 40], [29, 41]], 8); grip(p, 30, 35);
    return p;
  },

  avvelenatrice: () => {
    const p = new Pix(64, 64);
    const v: Ramp = ['#2b2142', '#4a3a68', '#76629e'];
    const hair: Ramp = ['#43174f', '#7a2f8c', '#b45cc0'];
    layer(p, (t) => { t.poly(hair[0], [[22, 8], [36, 8], [36, 30], [27, 46], [19, 49], [12, 45], [16, 36], [17, 20]]); locks(t, hair); });
    layer(p, (t) => {
      t.poly(v[1], [[27, 25], [36, 25], [39, 29], [37, 40], [42, 52], [46, 61], [18, 61], [22, 51], [26, 40], [24, 29]]);
      on(t, v, (s) => s.poly(v[0], [[34, 25], [40, 25], [38, 40], [48, 61], [37, 61], [33, 41]]).line(v[2], [[26, 29], [27, 39], [21, 58]], 2)
        .line(v[0], [[30, 44], [27, 60]]).line(v[1], [[38, 46], [42, 60]]));
      on(t, v, (s) => s.rect(SAP[0], 17, 58, 30, 1).rect(WOOD[1], 24, 40, 16, 2));
      emblem(t, 29, 31);
    });
    for (const [x, c] of [[27, '#c8402f'], [32, SAP[1]], [37, hair[2]]] as const) layer(p, (t) => t.rect(WOOD[1], x + 1, 42, 1, 1).rect(WHITE, x, 43, 3, 2).rect(c, x, 45, 3, 4).rect(WHITE, x, 45, 1, 2));
    head(p, ['mmmmmmmmmmmm.', 'mmkkmmmmmkkm.', 'mmmmkkmkkmmm.', 'mmmmmmmmmmmm.', 'mkkkkkmkkkkm.', 'mmwSSkmwSkmm.', 'mmwSkmmwkkmmd', 'mlllllllmmmdd', 'mllllllmmmkd.', '.mmkmmmmkkm..', '.dmmkkkkmd...', '..ddmmmmd....'], 25, 12, hair, v[0]);
    layer(p, (t) => {
      t.poly(hair[1], [[20, 24], [18, 14], [21, 6], [29, 2], [37, 5], [40, 12], [39, 15], [34, 10], [27, 15], [25, 24], [22, 30]]);
      on(t, hair, (s) => s.line(hair[2], [[22, 12], [25, 7], [30, 5]], 3).line(hair[0], [[23, 26], [24, 15], [31, 9]]).poly(hair[0], [[37, 5], [42, 16], [36, 11], [33, 8]]));
    });
    // Coltellino nella mano sul fianco, punta in giù.
    layer(p, (t) => t.poly(STEEL[1], [[20, 44], [24, 46], [15, 56], [13, 57]]).line(WHITE, [[20, 45], [14, 55]]).rect(WOOD[1], 25, 39, 3, 3));
    sleeve(p, v, [[26, 31], [19, 38], [23, 43]], 7); layer(p, (t) => stamp(t, 22, 41, FACE, ['.lmm.', 'lmmmd', 'mdmdd', '.ddd.']));
    // Fiala tonda con tappo, tenuta per la pancia: una goccia cola.
    sleeve(p, v, [[38, 31], [46, 37], [51, 30]], 7);
    layer(p, (t) => {
      t.rect(WOOD[1], 51, 7, 5, 3).rect(WHITE, 52, 10, 3, 4).ball(SAP, 53, 19, 5.7, 5.7).line(WHITE, [[49, 18], [51, 15]]).rect(SAP[2], 54, 21, 2, 2).dot(SAP[2], 56, 18);
    });
    layer(p, (t) => stamp(t, 48, 22, FACE, ['l......m', 'ml.ll.md', 'mmlmmdmd', '.mmmmdd.', '.mmmmd..', '..mmd...']));
    layer(p, (t) => t.rect(SAP[1], 59, 27, 2, 3).dot(SAP[2], 59, 28));
    return p;
  },

  zelota: () => {
    const p = new Pix(64, 64);
    const r: Ramp = ['#3d141c', '#742f33', '#a8524a'];
    layer(p, (t) => {
      t.poly(r[1], [[15, 26], [44, 26], [49, 34], [47, 46], [52, 61], [9, 61], [13, 46], [10, 34]]);
      on(t, r, (s) => s.poly(r[0], [[38, 26], [50, 26], [54, 61], [40, 61]]).line(r[2], [[14, 44], [12, 58]], 3).line(r[0], [[23, 47], [20, 60]], 2).line(r[0], [[33, 47], [34, 60]]).line(r[1], [[43, 48], [47, 60]]));
      on(t, r, (s) => s.rect(SAP[0], 8, 58, 48, 1).rect(WOOD[0], 8, 44, 48, 3).rect(WOOD[1], 8, 44, 30, 1));
      emblem(t, 27, 42);
    });
    // Mazza chiodata.
    layer(p, (t) => {
      t.line(WOOD[0], [[50, 45], [53, 18]], 3).line(WOOD[1], [[49.4, 45], [52.4, 18]], 2);
      for (const [x, y, a, b] of [[0, -1, 1, 0], [0.8, -0.65, 0.65, 0.8], [0.8, 0, 0, 1], [0.7, 0.75, -0.75, 0.7], [-0.7, 0.75, 0.75, 0.7], [-1, 0, 0, 1], [-0.8, -0.65, 0.65, -0.8]] as const) {
        t.poly(WHITE, [[53.5 + x * 10, 12.5 + y * 10], [53.5 + x * 5 + a * 2.2, 12.5 + y * 5 + b * 2.2], [53.5 + x * 5 - a * 2.2, 12.5 + y * 5 - b * 2.2]]);
      }
      t.ball(STEEL, 53, 12, 5.7, 5.7);
    });
    sleeve(p, r, [[43, 32], [48, 41], [49, 37]], 11); fist(p, 48, 29);
    sleeve(p, r, [[15, 32], [9, 41], [13, 47]], 11); fist(p, 11, 45);
    layer(p, (t) => {
      t.poly(r[1], [[28, 1], [22, 5], [17, 13], [15, 24], [17, 32], [24, 36], [36, 36], [43, 31], [44, 20], [40, 9], [34, 3]]);
      on(t, r, (s) => s.poly(r[0], [[34, 2], [46, 12], [46, 36], [30, 36], [39, 30]]).line(r[2], [[26, 4], [20, 12], [18, 23]], 3).line(r[0], [[20, 30], [24, 34]]));
      t.poly(INK, [[29, 8], [35, 8], [41, 15], [42, 26], [37, 33], [26, 33], [22, 27], [22, 15]]);
      stamp(t, 24, 12, { ...FACE, r: '#c8402f' }, [
        '..ddddddddddd...', '.kkkmmmmmmmkkkk.', '.mmkkkmmmkkkmmm.', 'mmmwwkkmkkwwmmm.', 'mmmwwkmmmwkwmmm.', 'mlmmmmllmmmmmmd.', 'mllllllllmmmmdd.', 'mlkkkkkkkkkkkmd.', 'mmkwwwwwwwwwkmd.', 'mmkkkkkkkkkkkmd.', '.mkkkkkkkkkkkd..', '.mkkkkrrrrkkkd..', '.mmkkrrrrrrkmd..', '..mkkwwwwwkkd...', '..dmkkkkkkmd....', '...ddmmmmdd.....', '....dddddd......']);
    });
    return p;
  },

  predicatore: () => {
    const p = new Pix(64, 64);
    const grey: Ramp = ['#8f8aa0', '#c3becd', '#f1ede2'];
    const gold = '#d99a3c';
    layer(p, (t) => {
      t.poly(ROBE[1], [[19, 27], [36, 26], [42, 30], [43, 44], [47, 61], [13, 61], [15, 44], [14, 33]]);
      on(t, ROBE, (s) => s.poly(ROBE[0], [[37, 26], [46, 26], [50, 61], [38, 61]]).line(ROBE[2], [[17, 32], [17, 44], [15, 58]], 3).line(ROBE[0], [[23, 46], [21, 60]]).line(ROBE[1], [[42, 48], [44, 60]]));
      on(t, ROBE, (s) => s.rect(gold, 12, 58, 40, 1).poly(gold, [[27, 28], [31, 28], [32, 56], [27, 56]]).poly(gold, [[36, 28], [39, 28], [41, 56], [37, 56]]));
    });
    // Bastone di radice che stringe una goccia di linfa.
    layer(p, (t) => {
      t.rect(WOOD[0], 53, 16, 3, 45).rect(WOOD[1], 53, 16, 2, 44).rect(WOOD[2], 53, 18, 1, 40).rect(WOOD[0], 53, 29, 2, 1).rect(WOOD[0], 53, 49, 2, 1);
      t.line(WOOD[1], [[54, 17], [49, 13], [48, 7], [51, 3]], 3).line(WOOD[0], [[54, 17], [59, 13], [60, 8], [58, 4]], 3).line(WOOD[2], [[48, 12], [47, 7], [50, 3]]);
    });
    layer(p, (t) => t.poly(SAP[1], [[54, 2], [57, 9], [56, 13], [52, 13], [51, 9]]).rect(SAP[2], 52, 9, 1, 3));
    sleeve(p, ROBE, [[40, 32], [45, 41], [49, 38]], 8); fist(p, 51, 33);
    head(p, ['mmmmmmmmmmmm.', 'mGGGGmmGGGGm.', 'GGGGmmmmGGGG.', 'mdkkkmmdkkkm.', 'mmwkmmmmwkmm.', 'mmddmlmmddmmd', 'mlllmllmmmmmdd', 'mllGGGmmGGGdd.', 'mGGGGGGGGGGGm', 'GGGGGGGGGGGG.', 'GGGGGGGGGGG..', 'GGGGGGGGGG...'], 26, 12, grey, ROBE[0], grey[2]);
    layer(p, (t) => {
      t.poly(grey[1], [[25, 22], [29, 20], [37, 20], [39, 24], [38, 32], [34, 41], [29, 34], [25, 28]]);
      on(t, grey, (s) => s.line(grey[2], [[28, 23], [30, 32], [33, 38]], 2).line(grey[0], [[37, 24], [36, 32], [34, 38]]).line(grey[0], [[33, 27], [33, 34]]));
      stamp(t, 29, 20, { k: INK, w: grey[2] }, ['wwwwwwwww', 'wwwwwwwww', 'ww.kkk.ww', 'w..kkk..w']);
    });
    // Copricapo alto e floscio.
    layer(p, (t) => {
      t.poly(ROBE[1], [[23, 12], [21, 5], [18, 3], [24, 1], [34, 1], [38, 5], [39, 12]]);
      on(t, ROBE, (s) => s.poly(ROBE[0], [[34, 1], [40, 1], [40, 13], [35, 13]]).line(ROBE[2], [[22, 3], [25, 9]], 2));
      t.rect(gold, 22, 10, 19, 2);
      emblem(t, 30, 2, [SAP[1], SAP[1], SAP[1]]);
    });
    // Libro aperto in mano, verso chi ascolta suo malgrado.
    sleeve(p, ROBE, [[18, 32], [13, 42], [22, 47]], 9);
    layer(p, (t) => {
      t.poly(WOOD[1], [[15, 35], [28, 38], [41, 35], [41, 47], [28, 50], [15, 47]]);
      t.poly(grey[2], [[16, 34], [22, 34], [28, 37], [28, 48], [22, 45], [16, 45]]).poly(grey[1], [[28, 37], [34, 34], [40, 34], [40, 45], [34, 45], [28, 48]]).line(grey[0], [[28, 37], [28, 47]]);
      for (const y of [37, 40, 43]) t.line(grey[0], [[18, y], [22, y], [26, y + 2]]).line(grey[0], [[30, y + 2], [34, y], [38, y]]);
    });
    grip(p, 24, 46);
    return p;
  },
};

/** Falce di luna: disco esterno meno disco interno, filo chiaro verso l'interno. */
function crescent(p: Pix, ox: number, oy: number, or: number, ix: number, iy: number, ir: number): void {
  for (let y = oy - or; y <= oy + or; y += 1) for (let x = ox - or; x <= ox + or; x += 1) {
    const inner = Math.hypot(x - ix, y - iy);
    const outer = Math.hypot(x - ox, y - oy);
    if (outer <= or && inner > ir) p.dot(inner < ir + 1.2 ? STEEL[2] : outer > or - 1.2 ? STEEL[0] : STEEL[1], x, y);
  }
}
/** Volto a caratteri; 'G' usa il colore chiaro dei capelli, 'S' l'iride verde. */
function head(p: Pix, rows: readonly string[], x: number, y: number, hair: Ramp, collar: string, white = WHITE): void {
  layer(p, (t) => { t.rect(collar, x + 2, y + 10, 7, 6).poly(hair[0], [[x - 3, y - 3], [x + 4, y - 3], [x + 2, y + 9], [x - 3, y + 10]]).line(hair[1], [[x - 2, y], [x - 2, y + 8]], 2); });
  layer(p, (t) => stamp(t, x, y, { ...FACE, w: white, G: hair[2], S: SAP[0] }, rows));
}
/** Ciocche lunghe sulla schiena. */
function locks(p: Pix, hair: Ramp): void {
  on(p, hair, (s) => s.line(hair[1], [[20, 12], [19, 32], [15, 45]], 4).line(hair[2], [[18, 20], [18, 32], [14, 43]]).line(hair[1], [[26, 20], [24, 36], [20, 47]], 2));
}

/** Gli sprite importati prendono il posto di quelli da codice. */
export const CULTIST_ART = withImported(DRAWN_CULTISTS);
