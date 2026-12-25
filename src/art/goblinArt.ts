import { IMPORTED } from './imported';
import { INK, noise, Pix, type Point, type Ramp } from './pixels';
import { WOOD } from './shared';
import { withImported } from './withImported';

// Figure da battaglia 64x64 dei goblin, rivolte a destra, piedi intorno a y=60: la scena li specchia.
// Come i cultisti: una pila di strati con il proprio contorno. Colori nella guida di stile.
const SKIN: Ramp = ['#45422a', '#6b6636', '#948c50'];
const SACK: Ramp = ['#7c6a48', '#b8a070', '#d8c494'];
const LEATHER: Ramp = ['#2e1d18', '#523629', '#7c5742'];
const IRON: Ramp = ['#262331', '#4a4350', '#857a80'];
const PLUM: Ramp = ['#2c213d', '#4d3b67', '#735a94'];
const GOLD: Ramp = ['#8a5a30', '#d0983f', '#fbe9a0'];
const PAPER: Ramp = ['#c4b498', '#f1e8d6', '#f8f2e4'];
const RUST = '#a8743a';
const TOOTH = '#ece5d0';
const EYE = '#f2a541';
const PUPIL = '#1b1430';

/** Disegna una parte su una tela a sé, la contorna e la posa sulla figura. */
function layer(p: Pix, draw: (t: Pix) => void): void {
  const t = new Pix(p.w, p.h);
  draw(t);
  t.outline().each((c, x, y) => p.dot(c, x, y));
}
/** Dipinge solo sopra i colori indicati: pieghe, toppe e ruggine non escono dalla sagoma. */
function on(p: Pix, under: readonly string[], draw: (t: Pix) => void): void {
  const t = new Pix(p.w, p.h);
  draw(t);
  t.each((c, x, y) => { if (under.includes(p.get(x, y) ?? '')) p.dot(c, x, y); });
}
/** Grana ripetibile: macchia con `c` una parte dei pixel di una rampa. */
function grain(p: Pix, under: readonly string[], c: string, amount: number, salt: number): void {
  for (let y = 0; y < p.h; y += 1) for (let x = 0; x < p.w; x += 1) if (under.includes(p.get(x, y) ?? '') && noise(x, y, salt) < amount) p.dot(c, x, y);
}

/** Orecchio largo e appuntito, col padiglione scuro. */
function ear(p: Pix, base: Point, tip: Point, low: Point): void {
  layer(p, (t) => {
    const mid: Point = [(base[0] + tip[0] + low[0]) / 3, (base[1] + tip[1] + low[1]) / 3];
    const inner = (q: Point): Point => [mid[0] + (q[0] - mid[0]) * 0.55, mid[1] + (q[1] - mid[1]) * 0.55];
    t.poly(SKIN[1], [base, tip, low]).line(SKIN[2], [base, tip]).poly(SKIN[0], [inner(base), inner(tip), inner(low)]);
  });
}
/** Occhio giallo di 4x3 con la pupilla rivolta in avanti. */
const eye = (p: Pix, x: number, y: number): void => { p.rect(INK, x - 1, y - 1, 6, 5).rect(EYE, x, y, 4, 3).rect(PUPIL, x + 2, y, 1, 3); };
/** Mano a tre dita con le unghie, chiusa attorno a qualcosa. */
function fist(p: Pix, x: number, y: number): void {
  layer(p, (t) => {
    t.ball(SKIN, x, y, 3.6, 3.6);
    for (const dy of [-1, 1]) t.line(SKIN[0], [[x - 1, y + dy], [x + 3, y + dy]]);
  });
}
/** Piede nudo, lungo, puntato a destra. */
function foot(p: Pix, x: number): void {
  layer(p, (t) => {
    t.poly(SKIN[1], [[x - 3, 57], [x + 2, 57], [x + 8, 59], [x + 8, 61], [x - 3, 61]]).line(SKIN[2], [[x - 2, 58], [x + 3, 58]]).rect(SKIN[0], x - 3, 61, 12, 1);
    t.dot(TOOTH, x + 8, 60).dot(SKIN[0], x + 5, 60);
  });
}

function sgherro(): Pix {
  const p = new Pix(64, 64);
  // Gambe secche, piegate: sta per scattare.
  layer(p, (t) => t.limb(SKIN, [[28, 45], [21, 52], [20, 58]], 5));
  foot(p, 19);
  layer(p, (t) => t.limb(SKIN, [[35, 45], [43, 52], [40, 58]], 5));
  foot(p, 40);
  // Braccio dietro, teso con gli artigli aperti.
  layer(p, (t) => t.limb(SKIN, [[27, 37], [17, 40], [13, 46]], 5));
  layer(p, (t) => {
    t.ball(SKIN, 12, 47, 3.4, 3.2);
    for (const [x, y] of [[7, 49], [9, 52], [13, 53]] as const) t.line(SKIN[1], [[12, 47], [x, y]], 2).dot(TOOTH, x, y);
  });
  // Sacco con l'orlo strappato, corda in vita e una toppa.
  layer(p, (t) => {
    t.poly(SACK[1], [[27, 32], [39, 32], [42, 40], [44, 51], [39, 48], [36, 53], [32, 49], [27, 53], [24, 48], [19, 51], [23, 39]]);
    on(t, SACK, (s) => s.poly(SACK[0], [[36, 32], [43, 32], [46, 54], [38, 54]]).line(SACK[2], [[26, 35], [23, 43], [22, 49]], 2).line(SACK[0], [[29, 45], [27, 51]]));
    grain(t, [SACK[1]], SACK[0], 0.12, 3);
    on(t, SACK, (s) => s.rect(LEATHER[1], 18, 42, 28, 2).rect(LEATHER[2], 18, 42, 12, 1));
    t.rect(LEATHER[2], 26, 35, 6, 5);
    for (const [x, y] of [[25, 36], [32, 36], [27, 34], [30, 40]] as const) t.dot(LEATHER[0], x, y);
  });
  layer(p, (t) => t.line(SACK[2], [[31, 43], [29, 47], [30, 49]]).line(SACK[2], [[31, 43], [33, 48]]).rect(SACK[0], 30, 42, 3, 2));
  // Orecchie enormi: una tira indietro, l'altra in su.
  ear(p, [43, 20], [58, 9], [45, 29]);
  ear(p, [29, 18], [6, 11], [27, 30]);
  layer(p, (t) => {
    t.ball(SKIN, 36, 23, 11, 10).poly(SKIN[1], [[27, 26], [46, 26], [43, 33], [37, 35], [30, 31]]);
    on(t, SKIN, (s) => s.line(SKIN[0], [[31, 31], [37, 34], [42, 33]], 2));
    // Ghigno storto, pieno di denti.
    t.poly(INK, [[34, 28], [40, 29], [47, 27], [44, 32], [38, 32]]);
    for (const [x, y] of [[36, 29], [39, 30], [43, 29]] as const) t.rect(TOOTH, x, y, 2, 2);
    eye(t, 34, 20);
    eye(t, 42, 20);
    // Sopracciglia calate.
    t.line(INK, [[32, 16], [39, 18]], 2).line(INK, [[42, 18], [47, 16]], 2);
    t.line(SKIN[2], [[31, 16], [35, 14], [39, 15]]);
  });
  // Naso a punta.
  layer(p, (t) => t.poly(SKIN[1], [[40, 23], [45, 23], [53, 28], [52, 29], [43, 28]]).line(SKIN[2], [[41, 23], [45, 23], [51, 27]]).line(SKIN[0], [[44, 28], [51, 28]]));
  layer(p, (t) => t.line(INK, [[33, 14], [30, 8]], 1).line(INK, [[36, 13], [37, 8]]).line(INK, [[34, 13], [34, 10]]));
  // Gamba di tavolo con tre chiodi piegati.
  layer(p, (t) => {
    t.line(WOOD[0], [[48, 50], [53, 39]], 3).line(WOOD[1], [[47.6, 50], [52.6, 39]], 2);
    t.limb(WOOD, [[53, 40], [57, 28]], 7);
    for (const [a, b] of [[[55, 30], [50, 27]], [[59, 32], [62, 31]], [[54, 36], [50, 35]]] as const) t.line(IRON[2], [a, b]);
    t.line(LEATHER[1], [[50, 44], [52, 45]], 2).line(LEATHER[1], [[51, 41], [54, 43]]);
  });
  layer(p, (t) => t.limb(SKIN, [[37, 36], [43, 44], [49, 44]], 5));
  layer(p, (t) => t.ball(SACK, 37, 36, 4.5, 4));
  fist(p, 50, 44);
  return p;
}

/** Testa del corazzato, sotto la pentola o senza. */
function thugHead(p: Pix, bare: boolean): void {
  ear(p, [42, 23], [57, 17], [43, 32]);
  ear(p, [24, 23], [9, 23], [25, 33]);
  layer(p, (t) => {
    t.ball(SKIN, 34, 24, 11, 10).poly(SKIN[1], [[23, 26], [45, 26], [46, 32], [41, 36], [28, 36], [23, 31]]);
    on(t, SKIN, (s) => s.line(SKIN[0], [[25, 33], [30, 35], [41, 35]], 2));
    // Mascella sporgente con le zanne in su.
    t.line(INK, [[29, 31], [34, 30], [44, 31]]);
    for (const x of [31, 41]) t.poly(TOOTH, [[x, 31], [x + 1, 27], [x + 2.5, 31]]);
    eye(t, 31, 23);
    eye(t, 40, 23);
    t.ball(SKIN, 40, 28, 3.6, 2.8).dot(INK, 39, 29).dot(INK, 42, 29);
    if (bare) {
      // Il bernoccolo, tre capelli e la faccia di chi ha perso il cappello.
      t.line(SKIN[2], [[28, 18], [32, 15], [36, 15]], 2).line(SKIN[0], [[30, 20], [34, 21]]).line(SKIN[0], [[39, 21], [44, 20]]);
    }
  });
  if (!bare) return;
  layer(p, (t) => t.ball(SKIN, 29, 14, 3.6, 3.4).rect(SKIN[2], 27, 12, 2, 2));
  layer(p, (t) => t.line(INK, [[36, 14], [35, 8]]).line(INK, [[39, 15], [41, 10]]).line(INK, [[42, 17], [46, 13]]));
}
/** La pentola: calata fin sopra gli occhi, coi manici che sporgono. */
function pot(p: Pix): void {
  layer(p, (t) => {
    t.line(IRON[1], [[24, 10], [17, 10], [17, 15], [24, 15]], 3).line(IRON[2], [[23, 9], [17, 9]]);
    t.line(IRON[1], [[44, 10], [50, 10], [50, 15], [44, 15]], 3).line(IRON[0], [[49, 16], [45, 16]]);
  });
  layer(p, (t) => {
    t.poly(IRON[1], [[23, 6], [27, 3], [42, 3], [46, 6], [47, 19], [21, 19]]);
    on(t, IRON, (s) => s.poly(IRON[0], [[40, 3], [48, 3], [48, 20], [41, 20]]).line(IRON[2], [[26, 6], [25, 18]], 3).line(IRON[2], [[28, 4], [37, 4]]));
    t.rect('#e2e8f2', 26, 8, 1, 4);
    on(t, IRON, (s) => s.ellipse(RUST, 37, 8, 2.4, 1.6).rect(RUST, 36, 10, 1, 4).ellipse(RUST, 44, 16, 2, 2).rect(RUST, 30, 16, 2, 1));
    t.rect(IRON[1], 19, 19, 31, 3).rect(IRON[2], 19, 19, 21, 1).rect(IRON[0], 19, 21, 31, 1);
  });
}

function corazzato(potted: boolean): Pix {
  const p = new Pix(64, 64);
  // Gambe corte e larghe, stivali spaiati.
  layer(p, (t) => t.limb(SKIN, [[23, 48], [20, 55]], 9).limb(SKIN, [[39, 48], [43, 55]], 9));
  layer(p, (t) => t.poly(LEATHER[1], [[15, 53], [25, 53], [25, 57], [29, 58], [29, 61], [15, 61]]).line(LEATHER[2], [[16, 54], [23, 54]]).rect(LEATHER[0], 15, 60, 15, 2));
  layer(p, (t) => t.poly(IRON[1], [[38, 53], [48, 53], [48, 57], [53, 58], [53, 61], [38, 61]]).line(IRON[2], [[39, 54], [46, 54]]).rect(IRON[0], 38, 60, 16, 2).dot(RUST, 44, 57).dot(RUST, 45, 57));
  // Mestolo di ferro nella mano dietro.
  layer(p, (t) => {
    t.line(IRON[2], [[12, 49], [8, 16]], 3).line(IRON[1], [[13, 49], [9, 16]]);
    t.ellipse(IRON[2], 8, 12, 7, 7).ellipse(IRON[1], 9, 13, 6, 6).ellipse(IRON[0], 8, 11, 5, 4).line(IRON[2], [[5, 13], [8, 14], [11, 13]]);
    t.dot('#e2e8f2', 3, 9).dot('#e2e8f2', 4, 8).dot(RUST, 12, 16).dot(RUST, 11, 17).dot(RUST, 12, 17);
  });
  // Corazza di rottami: piastre di provenienza diversa, inchiodate fra loro.
  layer(p, (t) => {
    t.poly(LEATHER[1], [[18, 31], [46, 31], [51, 42], [47, 52], [17, 52], [13, 42]]);
    on(t, LEATHER, (s) => s.poly(LEATHER[0], [[42, 31], [52, 31], [52, 53], [40, 53]]));
  });
  layer(p, (t) => {
    t.poly(IRON[1], [[18, 33], [32, 33], [33, 48], [17, 46]]);
    on(t, IRON, (s) => s.line(IRON[2], [[19, 34], [30, 34]]).line(IRON[2], [[19, 34], [18, 44]], 2).line(IRON[0], [[31, 36], [31, 47]], 2).ellipse(RUST, 24, 43, 3, 2).dot(RUST, 27, 45).dot(RUST, 21, 40));
    for (const [x, y] of [[21, 36], [29, 36], [29, 44]] as const) t.dot('#e2e8f2', x, y).dot(IRON[0], x + 1, y + 1);
  });
  layer(p, (t) => {
    // Metà di un'insegna di ottone, ancora con la sua stella.
    t.poly(GOLD[0], [[33, 35], [46, 34], [47, 47], [34, 49]]).poly(GOLD[1], [[33, 35], [43, 34], [43, 44], [34, 46]]);
    t.line(GOLD[2], [[34, 36], [41, 35]]).line(GOLD[0], [[39, 37], [39, 45]]).line(GOLD[0], [[35, 41], [43, 41]]).line(GOLD[0], [[36, 38], [42, 44]]);
  });
  layer(p, (t) => {
    t.rect(LEATHER[1], 16, 48, 32, 3).rect(LEATHER[2], 16, 48, 20, 1).rect(GOLD[1], 30, 47, 5, 5).rect(LEATHER[0], 31, 48, 3, 3);
    for (const x of [17, 24, 38]) t.poly(IRON[1], [[x, 51], [x + 7, 51], [x + 6, 55], [x + 1, 55]]).rect(IRON[2], x + 1, 51, 4, 1);
  });
  thugHead(p, !potted);
  if (potted) pot(p);
  // Spallaccio dietro: un coperchio ammaccato. Poi il braccio col mestolo.
  layer(p, (t) => t.limb(SKIN, [[19, 36], [13, 41], [11, 45]], 8));
  layer(p, (t) => {
    t.poly(IRON[1], [[11, 36], [14, 31], [22, 30], [26, 33], [24, 39], [14, 41]]).line(IRON[2], [[12, 35], [15, 32], [22, 31]]).line(IRON[0], [[15, 40], [23, 38], [25, 34]], 2);
    t.dot('#e2e8f2', 15, 34).dot('#e2e8f2', 22, 33).rect(RUST, 18, 36, 3, 2).dot(RUST, 21, 37);
  });
  fist(p, 11, 45);
  // Scudo: il fondo di una botte, cerchiato di ferro.
  layer(p, (t) => {
    t.ellipse(IRON[1], 50, 43, 10, 12).ellipse(WOOD[1], 50, 43, 8, 10);
    on(t, [WOOD[1]], (s) => { s.rect(WOOD[0], 53, 30, 8, 28).rect(WOOD[2], 44, 32, 3, 24); for (const x of [47, 53]) s.rect(WOOD[0], x, 30, 1, 28); });
    on(t, [IRON[1]], (s) => s.line(IRON[2], [[41, 41], [43, 34], [49, 31]], 3).line(IRON[0], [[59, 46], [55, 53], [49, 55]], 3));
    t.ball(IRON, 50, 43, 3, 3).dot('#e2e8f2', 49, 42);
  });
  return p;
}

function gozzo(): Pix {
  const p = new Pix(64, 64);
  // Bavero enorme dietro la testa.
  layer(p, (t) => {
    t.poly(PLUM[0], [[15, 34], [12, 13], [22, 20], [33, 17], [45, 20], [55, 11], [52, 34]]);
    t.line(GOLD[1], [[12, 13], [22, 20]], 2).line(GOLD[1], [[55, 11], [45, 20]], 2).line(GOLD[2], [[12, 13], [17, 16]]).line(GOLD[2], [[55, 11], [50, 15]]);
  });
  // Bastone col pomello di una testiera da letto.
  layer(p, (t) => t.line(WOOD[0], [[7, 17], [9, 60]], 3).line(WOOD[1], [[6.6, 17], [8.6, 60]], 2).rect(GOLD[1], 4, 15, 7, 2).ball(GOLD, 7, 10, 5, 5).rect(GOLD[2], 5, 8, 2, 2));
  // Mantello di tre misure più grande, che striscia per terra.
  layer(p, (t) => {
    t.poly(PLUM[1], [[19, 30], [47, 30], [52, 42], [55, 53], [62, 59], [60, 61], [6, 61], [3, 59], [13, 52], [15, 40]]);
    on(t, PLUM, (s) => s.poly(PLUM[0], [[43, 30], [53, 30], [64, 62], [48, 62]]).line(PLUM[2], [[18, 34], [16, 48], [9, 58]], 3)
      .line(PLUM[0], [[20, 46], [17, 60]], 2).line(PLUM[2], [[23, 52], [22, 59]]).line(PLUM[0], [[47, 46], [49, 58]]));
    // Fodera scura, veste di sacco e orlo d'oro.
    t.poly(LEATHER[0], [[25, 38], [42, 38], [47, 59], [23, 59]]).poly(LEATHER[1], [[26, 38], [39, 38], [42, 58], [25, 58]]).line(LEATHER[2], [[28, 40], [27, 56]]);
    t.line(GOLD[1], [[25, 38], [22, 60]], 2).line(GOLD[1], [[42, 38], [47, 60]], 2);
    on(t, PLUM, (s) => { s.rect(GOLD[0], 0, 58, 64, 2); for (let x = 6; x < 62; x += 5) s.rect(GOLD[1], x, 58, 2, 1).dot(GOLD[2], x, 58); });
  });
  layer(p, (t) => t.poly(SKIN[1], [[26, 58], [32, 58], [36, 61], [26, 61]]).line(SKIN[2], [[27, 59], [31, 59]]));
  layer(p, (t) => t.poly(SKIN[1], [[37, 58], [43, 58], [48, 61], [37, 61]]).line(SKIN[2], [[38, 59], [42, 59]]));
  // Cintura d'oro con la pagina arrotolata infilata dentro.
  layer(p, (t) => t.rect(GOLD[0], 23, 48, 22, 4).rect(GOLD[1], 23, 48, 22, 2).rect(GOLD[2], 25, 48, 8, 1));
  layer(p, (t) => {
    t.line(PAPER[0], [[22, 57], [33, 43]], 6).line(PAPER[1], [[21.4, 56.4], [32.4, 42.4]], 4).line(PAPER[2], [[20.6, 55], [30, 43]]);
    t.ellipse(PAPER[1], 33, 43, 2.6, 2.6).ellipse(PAPER[0], 33, 43, 1.2, 1.2);
    for (const [x, y] of [[23, 53], [25, 51], [29, 49], [30, 46]] as const) t.dot(LEATHER[1], x, y).dot(LEATHER[1], x + 1, y);
  });
  layer(p, (t) => t.rect(GOLD[1], 26, 48, 3, 4).rect(GOLD[2], 26, 48, 1, 4));
  // Orecchie flosce da vecchio, con gli anelli.
  ear(p, [42, 14], [59, 25], [42, 23]);
  ear(p, [24, 14], [11, 27], [25, 24]);
  layer(p, (t) => t.line(GOLD[1], [[13, 27], [12, 31], [15, 32], [16, 28]]).line(GOLD[1], [[56, 26], [56, 30], [59, 30], [59, 26]]));
  // Il gozzo: un pallone teso e più chiaro, che pende dal mento sul petto.
  layer(p, (t) => {
    t.ellipse(SKIN[0], 35, 35, 14, 10.5).ellipse(SKIN[1], 34, 34, 13, 9.6).ellipse(SKIN[2], 32, 33, 9.5, 7);
    t.ellipse(TOOTH, 27, 30, 2, 1.4).dot(TOOTH, 26, 33);
    // Vene e pieghe: si vede che è roba sua.
    t.line(SKIN[1], [[31, 31], [33, 35], [31, 39]]).line(SKIN[1], [[33, 35], [36, 37]]).line(SKIN[0], [[43, 31], [43, 36], [46, 39]]).line(SKIN[0], [[43, 36], [40, 39]]);
  });
  layer(p, (t) => {
    t.ball(SKIN, 34, 17, 11, 9.5).poly(SKIN[1], [[24, 18], [45, 18], [46, 25], [40, 28], [29, 28], [24, 24]]);
    on(t, SKIN, (s) => s.line(SKIN[0], [[29, 10], [37, 10]]).line(SKIN[0], [[26, 19], [29, 23]]));
    eye(t, 29, 14);
    eye(t, 40, 14);
    // Palpebre pesanti: ci guarda dall'alto.
    t.rect(SKIN[0], 29, 14, 4, 1).rect(SKIN[0], 40, 14, 4, 1);
    t.line(PAPER[0], [[24, 14], [28, 11], [33, 12]], 2).line(PAPER[1], [[26, 11], [30, 11]]).line(PAPER[0], [[39, 12], [43, 10], [47, 13]], 2).line(PAPER[1], [[41, 10], [45, 11]]);
    // Bocca larga all'ingiù, con due denti superstiti.
    t.line(INK, [[29, 26], [32, 23], [42, 23], [45, 26]]).rect(TOOTH, 33, 24, 2, 2).rect(TOOTH, 41, 24, 1, 2);
  });
  layer(p, (t) => t.ball(SKIN, 37, 19, 3.8, 3).dot(INK, 36, 21).dot(INK, 39, 21).rect(SKIN[2], 35, 17, 2, 1));
  // Coroncina di latta dorata, di traverso.
  layer(p, (t) => {
    t.poly(GOLD[1], [[25, 9], [23, 1], [28, 4], [31, 1], [35, 4], [40, 1], [39, 9]]);
    on(t, GOLD, (s) => s.poly(GOLD[0], [[35, 2], [41, 2], [40, 10], [34, 10]]).line(GOLD[2], [[24, 3], [26, 8]]));
    t.rect(GOLD[0], 25, 8, 15, 2).dot('#c8402f', 31, 6).dot('#c8402f', 31, 5);
  });
  // Braccio sul bastone.
  layer(p, (t) => t.limb(PLUM, [[20, 35], [14, 44], [10, 41]], 9).line(GOLD[1], [[12, 37], [15, 44]], 2));
  fist(p, 9, 39);
  // L'altra mano alza il dito: stiamo per dire una cosa importante.
  layer(p, (t) => t.limb(PLUM, [[46, 35], [52, 46], [56, 40]], 9).line(GOLD[1], [[52, 39], [59, 43]], 2));
  layer(p, (t) => t.line(SKIN[1], [[56, 36], [56, 26]], 3).line(SKIN[2], [[55, 33], [55, 27]]).ball(SKIN, 56, 37, 3.4, 3.2).line(SKIN[0], [[55, 38], [58, 38]]).dot(TOOTH, 56, 25));
  return p;
}

/** Il corazzato importato senza la pentola: stessa figura, col cranio pelato al suo posto. */
function potless(): Pix {
  const from = IMPORTED.corazzato!; const p = Pix.of(from);
  const [ink, light, mid, dark] = [0, 9, 6, 18].map((i) => from.colors[i]!) as [string, string, string, string];
  const skin = new Set([light, mid]);
  const out = new Pix(p.w, p.h);
  // Via la pentola: restano la mazza a sinistra e la punta dell'orecchio a destra.
  p.each((c, x, y) => { if (y >= 22 || x < 15 || (x > 50 && y > 15) || (x > 48 && y > 18 && skin.has(c))) out.dot(c, x, y); });
  out.ellipse(ink, 36, 22, 14, 13).ellipse(mid, 36, 22.5, 12.8, 12.3).ellipse(light, 32, 17, 6.5, 5).ellipse(mid, 34, 19.5, 6.5, 4.6);
  p.each((c, x, y) => { if (y >= 23) out.dot(c, x, y); });
  for (let y = 12; y < 24; y += 1) for (let x = 44; x < 50; x += 1) if (out.get(x, y) === mid && x > 45 + (y - 12) * -0.25 + 2) out.dot(dark, x, y);
  // Il segno del bordo, un bernoccolo e tre peli.
  out.line(dark, [[25, 21], [47, 21]]).ellipse(ink, 39, 9.5, 3.6, 3.2).ellipse('#ae7a5a', 39, 10, 2.4, 2.4).dot('#d0b7a0', 38, 9);
  return out.line(ink, [[31, 10], [29, 6]]).line(ink, [[33, 9], [33, 5]]).line(ink, [[28, 12], [25, 9]]);
}

/** Gozzo sparito: resta il contorno, a retino, e gli occhi. Niente trasparenze parziali. */
function vanished(figure: Pix, eyes?: (x: number, y: number) => boolean): Pix {
  const p = new Pix(figure.w, figure.h);
  const outside = (x: number, y: number): boolean => !figure.get(x, y);
  const near = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] as const;
  figure.each((c, x, y) => {
    // Bordo spesso 2 px: così il retino regge anche sulle diagonali.
    const edge = near.some(([dx, dy]) => near.some(([ex, ey]) => outside(x + dx + ex, y + dy + ey)));
    if (eyes?.(x, y)) p.dot(DIM.has(c) ? PUPIL : EYE, x, y);
    else if (c === EYE) p.dot(EYE, x, y);
    else if (c === PUPIL) p.dot(PUPIL, x, y);
    else if (edge && (x + y) % 2 === 0) p.dot(PLUM[2], x, y);
  });
  return p;
}

/** Disegni da codice, da cui si esportano i PNG. Le varianti hanno un nome loro. */
export const DRAWN_GOBLINS = {
  sgherro,
  corazzato: () => corazzato(true),
  'corazzato-spentolato': () => corazzato(false),
  gozzo,
} satisfies Record<string, () => Pix>;
const used = withImported(DRAWN_GOBLINS);
if (IMPORTED.corazzato && !IMPORTED['corazzato-spentolato']) used['corazzato-spentolato'] = potless;
/** Occhi di Gozzo nell'immagine importata, e i suoi colori scuri. */
const importedEyes = (x: number, y: number): boolean => y > 16 && y < 20 && ((x > 21 && x < 27) || (x > 30 && x < 36));
const DIM: ReadonlySet<string> = new Set([0, 8, 19].map((i) => IMPORTED.gozzo?.colors[i] ?? INK));
/** Quelli del gioco: l'immagine importata, se c'è. Gozzo svanito nasce sempre da Gozzo. */
export const GOBLIN_ART = { ...used, 'gozzo-svanito': () => vanished(used.gozzo(), IMPORTED.gozzo && importedEyes) } satisfies Record<string, () => Pix>;
