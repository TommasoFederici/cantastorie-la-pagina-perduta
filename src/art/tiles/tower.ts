import type { Cell } from '../../engine/grid';
import type { Roof } from '../../engine/maps';
import { INK, noise, Pix, type Ramp } from '../pixels';
import { LEAF } from '../shared';
import { blotch, mix } from '../terrain';

// La torre di Bandecus vista da fuori: serre dal tetto di vetro, mastio e torre sulla collina. Ogni corpo è un disegno solo, ritagliato poi a caselle.

const NIGHT = '#171128';
const HOLE = '#1b1430';
const IRON: Ramp = ['#262331', '#4a4350', '#857a80'];
/** Pietra della torre, come i muri interni. */
const KEEP = { gap: '#241d38', dark: '#3a3150', mid: '#4d4366', light: '#655a82', rim: '#8a7fa8' };
const SLATE: Ramp = ['#353b50', '#4a5268', '#5b6478'];
const WOOD: Ramp = ['#33242e', '#5f4648', '#876458'];
const PURPLE: Ramp = ['#3d2b58', '#5e437c', '#8a65a4'];
const MIASMA = '#7fb03a';

/** Un ciuffo di foglie che esce da un buco o si aggrappa a una sporgenza. */
function leaves(p: Pix, cx: number, cy: number, radius: number, salt: number): void {
  for (let i = 0; i < radius * 3; i += 1) {
    const turn = noise(i, salt, 401) * Math.PI * 2; const far = Math.sqrt(noise(i, salt, 402)) * radius;
    const x = Math.round(cx + Math.cos(turn) * far * 1.25); const y = Math.round(cy + Math.sin(turn) * far * 0.85);
    const tone = y < cy - radius * 0.2 && x < cx + 2 ? 2 : y > cy + radius * 0.3 ? 0 : 1;
    p.rect(LEAF[0], x - 1, y + 1, 4, 2).rect(LEAF[tone]!, x, y, 3, 2).dot(LEAF[Math.min(2, tone + 1) as 2], x, y);
  }
  if (noise(salt, 1, 403) > 0.55) p.dot(MIASMA, cx + 1, cy - 1).dot(MIASMA, cx + 2, cy - 1);
}
/** Un tralcio che pende. */
function vine(p: Pix, x: number, y: number, length: number, salt: number): void {
  for (let i = 0; i < length; i += 1) {
    const a = x + Math.round(Math.sin(i * 0.45 + salt) * 1.8);
    p.rect(LEAF[0], a, y + i, 2, 1);
    if (i % 4 === 1) p.rect(LEAF[1], a - 2, y + i, 2, 2).dot(LEAF[2], a - 2, y + i);
    if (i % 4 === 3) p.rect(LEAF[1], a + 2, y + i, 2, 2).dot(LEAF[2], a + 2, y + i);
  }
}

// ---- Serre ----

/** Vetro: fondo, velo, chiaro, riflesso. */
const GLASS = ['#1d3440', '#274648', '#33584f', '#5f8f86'] as const;

/** Il vetro in un punto: lastre larghe `cw`, ciascuna col suo stato. */
function pane(px: number, py: number, col: number, row: number, seed: number, shade: number): string {
  const fate = noise(col * 7 + seed, row, 411);
  const streak = ((px + py) % 34 + 34) % 34;
  let c: string;
  if (fate > 0.8) { // annerita dalla fuliggine
    c = blotch(px, py, 6, 412 + seed) > 0.55 ? HOLE : blotch(px, py, 4, 413) > 0.5 ? '#262331' : GLASS[0];
  } else {
    c = fate > 0.45 ? GLASS[2] : GLASS[1];
    if (streak < 4) c = GLASS[3]; else if (streak >= 7 && streak < 9) c = mix(c, GLASS[3], 0.5);
    if (blotch(px, py, 9, 414 + seed) > 0.68) c = mix(c, NIGHT, 0.4);
    // dentro, la vegetazione preme contro i vetri
    else if (blotch(px, py, 11, 415 + seed) > 0.66) c = mix(c, noise(px >> 1, py >> 1, 416) > 0.55 ? LEAF[2] : LEAF[1], 0.62);
  }
  return shade > 0 ? mix(c, NIGHT, shade) : shade < 0 ? mix(c, '#98a3b8', -shade) : c;
}

/** Una lastra sfondata: buio, foglie in fondo, schegge sul telaio. */
function breach(p: Pix, cx: number, cy: number, rx: number, ry: number, salt: number): void {
  for (let y = Math.floor(cy - ry - 2); y <= cy + ry + 2; y += 1) for (let x = Math.floor(cx - rx - 2); x <= cx + rx + 2; x += 1) {
    const d = Math.hypot((x - cx) / rx, (y - cy) / ry) + (noise(x >> 1, y >> 1, 421 + salt) - 0.5) * 0.7;
    if (d > 1.18) continue;
    if (d > 0.95) p.dot(y > cy && noise(x >> 1, salt, 423) > 0.62 ? '#98a3b8' : INK, x, y);
    else p.dot(noise(x >> 1, y >> 1, 422 + salt) > 0.82 && y > cy ? LEAF[0] : HOLE, x, y);
  }
}

function greenhouse(roof: Roof): Pix {
  const W = roof.w * 16; const H = roof.h * 16; const mid = W / 2; const seed = roof.x;
  const p = new Pix(W, H);
  /** Gronda, altezza del timpano e zoccolo. */
  const eave = H - 34; const peak = eave - 26; const plinth = H - 9;
  const pitch = (u: number) => Math.floor(Math.abs(u + 0.5 - mid) * 0.22);

  // le due falde: a sinistra in luce, a destra in ombra
  for (let v = 0; v < eave; v += 1) for (let u = 0; u < W; u += 1) {
    const left = u < mid; const d = Math.abs(u + 0.5 - mid);
    const along = v - pitch(u) + 200; const col = Math.floor(d / 17) + (left ? 0 : 9); const row = Math.floor(along / 19);
    let c = pane(u + seed * 16, v, col, row, seed, left ? -0.06 : 0.36);
    if (along % 19 === 0) c = left ? IRON[2] : IRON[1];
    else if (along % 19 === 1) c = IRON[0];
    const bar = Math.floor(d) % 17;
    if (bar === 0 && d > 4) c = left ? IRON[2] : IRON[1]; else if (bar === 1 && d > 4) c = IRON[0];
    // ruggine sui ferri
    if ((c === IRON[2] || c === IRON[1]) && blotch(u, v, 7, 417 + seed) > 0.68) c = '#80594a';
    p.dot(c, u, v);
  }

  // squarci
  const gaps = [0, 1, 2, 3, 4].map((i) => ({
    x: (i % 2 ? mid + 14 : 14) + noise(seed, i, 431) * (mid - 30), y: 20 + i * ((eave - 58) / 5) + noise(seed, i, 432) * 14,
    rx: 6 + noise(seed, i, 433) * 5, ry: 5 + noise(seed, i, 434) * 3,
  }));
  for (const [i, { x, y, rx, ry }] of gaps.entries()) breach(p, x, y, rx, ry, seed + i);

  // bordo a nord e grondaie di ferro sui fianchi
  p.rect(INK, 0, 0, W, 1).rect(IRON[2], 0, 1, W, 2).rect(IRON[0], 0, 3, W, 1);
  p.rect(INK, 0, 0, 1, H).rect(IRON[2], 1, 0, 2, eave).rect(IRON[1], 3, 0, 1, eave).rect(INK, 4, 0, 1, eave);
  p.rect(INK, W - 5, 0, 1, eave).rect(IRON[1], W - 4, 0, 1, eave).rect(IRON[0], W - 3, 0, 2, eave).rect(INK, W - 1, 0, 1, H);

  // colmo con la cresta di ferro battuto
  p.rect(INK, mid - 5, 3, 10, peak - 2).rect(IRON[2], mid - 4, 3, 3, peak - 3).rect(IRON[1], mid - 1, 3, 3, peak - 3).rect(IRON[0], mid + 2, 3, 2, peak - 3);
  for (let v = 8; v < peak - 6; v += 12) p.rect(INK, mid - 3, v, 6, 6).rect(IRON[2], mid - 2, v + 1, 3, 3).dot('#e2e8f2', mid - 2, v + 1);

  // facciata: telaio di vetro tra lo zoccolo e la gronda, col timpano sopra
  const top = (u: number) => Math.round(peak + (Math.abs(u + 0.5 - mid) / mid) * (eave - peak));
  for (let u = 1; u < W - 1; u += 1) {
    const from = top(u);
    for (let v = from; v < plinth; v += 1) {
      const d = Math.abs(u + 0.5 - mid);
      let c = pane(u + seed * 16, v * 2, Math.floor(d / 18) + 3, v < eave ? 7 : 8, seed + 5, u < mid ? 0.04 : 0.22);
      if (Math.floor(d) % 18 < 2) c = Math.floor(d) % 18 === 0 ? IRON[2] : IRON[0];
      if (v === eave || v === eave + 11) c = IRON[2]; else if (v === eave + 1 || v === eave + 12) c = IRON[0];
      p.dot(c, u, v);
    }
    // cornice spiovente del timpano
    p.dot(INK, u, from - 2).dot(IRON[2], u, from - 1).rect(u < mid ? IRON[2] : IRON[1], u, from, 1, 2).dot(IRON[0], u, from + 2).dot(INK, u, from + 3);
  }
  p.rect(IRON[1], 1, eave - 1, 4, plinth - eave + 1).rect(IRON[2], 1, eave - 1, 1, plinth - eave + 1).rect(IRON[0], W - 5, eave - 1, 4, plinth - eave + 1);
  // zoccolo di pietra
  p.rect(KEEP.rim, 1, plinth, W - 2, 1).rect(KEEP.gap, 1, plinth + 1, W - 2, 8);
  for (let row = 0; row < 2; row += 1) for (let a = 1 - row * 6; a < W - 1; a += 12) {
    const from = Math.max(1, a); const w = Math.min(W - 1, a + 11) - from;
    if (w > 0) p.rect(noise(a, row, 441) > 0.5 ? KEEP.mid : KEEP.dark, from, plinth + 1 + row * 4, w, 3).rect(KEEP.light, from, plinth + 1 + row * 4, w, 1);
  }
  p.rect(INK, 1, H - 1, W - 2, 1);
  // fregio a lancia in cima al timpano
  p.rect(INK, mid - 2, peak - 13, 4, 12).rect(IRON[2], mid - 1, peak - 12, 1, 11).rect(IRON[0], mid, peak - 12, 1, 11).poly(IRON[2], [[mid - 4, peak - 11], [mid, peak - 17], [mid + 4, peak - 11], [mid, peak - 8]]);

  // vetri rotti anche davanti
  breach(p, mid + (seed > 45 ? -30 : 31), eave + 6, 9, 6, seed + 11);
  breach(p, mid + (seed > 45 ? 10 : -12), peak + 17, 6, 4, seed + 12);

  // la vegetazione esce dagli squarci e ricade sul telaio
  for (const [i, { x, y, rx, ry }] of gaps.entries()) {
    if (i === 3) continue;
    leaves(p, Math.round(x - rx * 0.2), Math.round(y + ry * 0.5), Math.round(rx * 1.15), seed + i * 3);
    if (i % 2 === 0) vine(p, Math.round(x + rx * 0.5), Math.round(y + ry), 12 + Math.floor(noise(seed, i, 435) * 10), i + seed);
  }
  leaves(p, mid + (seed > 45 ? -34 : 35), eave + 11, 7, seed + 21);
  vine(p, mid + (seed > 45 ? -27 : 28), eave + 10, 14, seed);
  const inner = seed > 45 ? 3 : W - 8;
  leaves(p, inner + 2, eave - 30, 6, seed + 22); vine(p, inner, eave - 28, 38, seed + 1);
  leaves(p, W - inner - 4, 30, 5, seed + 23); vine(p, W - inner - 5, 32, 22, seed + 2);
  leaves(p, seed > 45 ? W - 14 : 13, plinth + 1, 7, seed + 24);
  return p;
}

// ---- Mastio ----

/** Muro a conci sfalsati. */
function masonry(p: Pix, x: number, y: number, w: number, h: number, shade = 0): void {
  const tone = (c: string) => (shade ? mix(c, NIGHT, shade) : c);
  p.rect(tone(KEEP.gap), x, y, w, h);
  for (let row = 0; row * 6 < h; row += 1) for (let a = x - (row % 2) * 6 - 2; a < x + w; a += 12) {
    const from = Math.max(x, a); const wide = Math.min(x + w, a + 11) - from; const tall = Math.min(5, h - row * 6);
    if (wide <= 0) continue;
    const id = noise(a, y + row, 451);
    p.rect(tone(id > 0.68 ? KEEP.mid : id > 0.2 ? mix(KEEP.mid, KEEP.dark, 0.55) : KEEP.dark), from, y + row * 6, wide, tall);
    p.rect(tone(id > 0.68 ? KEEP.light : KEEP.mid), from, y + row * 6, wide, 1);
  }
}
/** Un merlo visto un po' dall'alto: faccia in luce sopra, fronte sotto. */
function merlon(p: Pix, x: number, y: number, w: number, cap: number, front: number): void {
  p.rect(INK, x - 1, y - 1, w + 2, cap + front + 2).rect(KEEP.light, x, y, w, cap).rect(KEEP.rim, x, y, w, 1).rect(KEEP.rim, x, y, 1, cap)
    .rect(KEEP.mid, x, y + cap, w, front).rect(KEEP.dark, x + w - 2, y + cap, 2, front);
}
/** Feritoia, con o senza lume. */
function slit(p: Pix, x: number, y: number, h: number, lit = false): void {
  p.rect(KEEP.light, x - 2, y - 2, 7, h + 4).rect(KEEP.rim, x - 2, y - 2, 7, 1).rect(HOLE, x, y - 1, 3, h + 2).rect(HOLE, x - 1, y + 2, 5, 2).rect(KEEP.rim, x - 2, y + h + 1, 7, 1);
  if (lit) p.rect('#c8402f', x, y + 1, 3, h - 1).rect('#f2a541', x, y + 3, 3, h - 4).rect('#fbe9a0', x + 1, y + h - 4, 1, 2).rect(HOLE, x - 1, y + 2, 1, 2).rect(HOLE, x + 3, y + 2, 1, 2);
}
/** Cuspide d'ardesia: una piramide vista da davanti e un po' dall'alto. */
function spire(p: Pix, cx: number, apex: number, base: number, half: number, back: number): void {
  const left = [cx - half - 6, base - back] as const; const right = [cx + half + 6, base - back] as const;
  const front = [[cx - half, base], [cx + half, base]] as const; const tip = [cx, apex] as const;
  const faces = new Pix(p.w, p.h).poly(SLATE[2], [tip, left, front[0]]).poly(SLATE[1], [tip, front[0], front[1]]).poly(SLATE[0], [tip, front[1], right]);
  faces.each((c, x, y) => { // file di lastre sfalsate
    const row = Math.floor((y - apex) / 5); const v = y - apex - row * 5; const u = (x + row * 4 + Math.floor(noise(row, cx, 461) * 8)) % 8;
    const id = noise(Math.floor((x + row * 4) / 8), row, 462);
    let out = id > 0.82 ? mix(c, '#98a3b8', 0.22) : id < 0.18 ? mix(c, NIGHT, 0.2) : c;
    if (v === 4 || (u === 0 && v > 0)) out = mix(c, NIGHT, 0.42); else if (v === 0) out = mix(out, '#98a3b8', 0.3);
    if (blotch(x, y, 6, 463) > 0.73 && y > base - back - 4) out = id > 0.5 ? '#4d7a48' : '#35553f';
    p.dot(out, x, y);
  });
  p.line(INK, [tip, left, front[0], front[1], right, tip]);
  p.line('#98a3b8', [[tip[0], tip[1] + 1], front[0]]).line(SLATE[2], [[tip[0], tip[1] + 1], front[1]]).line(INK, [[tip[0] + 1, tip[1] + 3], [front[1][0] + 1, front[1][1] - 1]]);
  // orlo di gronda
  p.rect('#98a3b8', cx - half, base, half * 2, 1).rect(SLATE[0], cx - half, base + 1, half * 2, 2).rect(INK, cx - half, base + 3, half * 2, 1);
}
/** Puntale di ferro con la banderuola. */
function finial(p: Pix, cx: number, y: number, flag: boolean): void {
  p.rect(INK, cx - 1, y, 3, 8).rect(IRON[2], cx, y, 1, 7).rect(IRON[2], cx - 1, y + 3, 3, 2).dot('#e2e8f2', cx - 1, y + 3);
  if (flag) p.poly(PURPLE[1], [[cx + 1, y], [cx + 15, y + 2], [cx + 10, y + 4], [cx + 14, y + 7], [cx + 1, y + 5]]).line(PURPLE[2], [[cx + 1, y], [cx + 14, y + 2]]).line(PURPLE[0], [[cx + 1, y + 5], [cx + 13, y + 7]]);
}

function donjon(roof: Roof): Pix {
  const W = roof.w * 16; const H = roof.h * 16; const mid = W / 2;
  const p = new Pix(W, H);
  const walk = H - 42; // filo del parapeto davanti

  // camminamento: lastre viste dall'alto
  for (let v = 0; v < walk; v += 1) for (let u = 0; u < W; u += 1) {
    const row = Math.floor(v / 8); const x = u + (row % 2) * 7; const id = noise(Math.floor(x / 14), row, 471);
    let c = id > 0.6 ? '#5b556c' : id > 0.2 ? '#4c465c' : '#453f55';
    if (x % 14 === 0 || v % 8 === 7) c = blotch(u, v, 9, 472) > 0.68 ? '#35553f' : '#2c273a';
    p.dot(v < 16 ? mix(c, NIGHT, 0.3) : c, u, v);
  }
  // parapetto a nord
  masonry(p, 0, 10, W, 6, 0.25);
  p.rect(KEEP.light, 0, 8, W, 3).rect(KEEP.rim, 0, 8, W, 1);
  for (let u = 3; u < W - 8; u += 15) merlon(p, u, 2, 9, 4, 5);

  // cuspide maggiore, con la sua ombra sul camminamento
  p.poly(mix('#453f55', NIGHT, 0.5), [[mid + 32, walk - 22], [mid + 54, walk - 14], [mid + 46, walk - 6], [mid + 27, walk - 10]]);
  spire(p, mid, 3, walk - 14, 26, 8);
  finial(p, mid, 0, true);
  // abbaino
  p.poly(INK, [[mid - 9, walk - 25], [mid, walk - 36], [mid + 9, walk - 25]]).poly(SLATE[2], [[mid - 7, walk - 25], [mid, walk - 34], [mid, walk - 25]]).poly(SLATE[0], [[mid, walk - 34], [mid + 7, walk - 25], [mid, walk - 25]]);
  p.rect(INK, mid - 6, walk - 25, 13, 11).rect(KEEP.light, mid - 5, walk - 24, 11, 9).rect(HOLE, mid - 2, walk - 23, 5, 8).rect(HOLE, mid - 1, walk - 24, 3, 1).rect('#f2a541', mid - 1, walk - 20, 3, 4).dot('#fbe9a0', mid, walk - 18);

  // facciata
  masonry(p, 0, walk + 8, W, H - walk - 8);
  p.rect(KEEP.gap, 0, walk + 8, W, 3);
  // beccatelli sotto il parapetto
  for (let u = 4; u < W - 4; u += 10) p.rect(KEEP.light, u, walk + 8, 5, 2).rect(KEEP.mid, u + 1, walk + 10, 3, 2).dot(KEEP.dark, u + 2, walk + 12);
  // parapetto davanti
  p.rect(INK, 0, walk - 1, W, 10).rect(KEEP.light, 0, walk, W, 2).rect(KEEP.rim, 0, walk, W, 1).rect(KEEP.mid, 0, walk + 2, W, 5).rect(KEEP.dark, 0, walk + 7, W, 1);
  for (let a = 5; a < W; a += 13) p.rect(KEEP.gap, a, walk + 2, 1, 5);
  for (let u = 3; u < W / 2 - 6; u += 15) for (const x of [u + 32, W - u - 41]) if (x > 0 && x < W - 8) merlon(p, x, walk - 7, 9, 3, 5);
  // zoccolo sporgente
  p.rect(INK, 0, H - 7, W, 1).rect(KEEP.light, 0, H - 6, W, 2).rect(KEEP.dark, 0, H - 4, W, 4);
  for (let a = 3; a < W; a += 17) p.rect(KEEP.gap, a, H - 4, 1, 4);

  // feritoie
  for (const [x, lit] of [[49, true], [W - 52, false]] as const) slit(p, x, walk + 17, 13, lit);

  // le due torrette d'angolo, più alte del muro
  for (const [x, west] of [[0, true], [W - 34, false]] as const) {
    const top = 36;
    p.rect(INK, x, top, 34, H - top);
    masonry(p, x + 1, top + 12, 32, H - top - 12, west ? 0 : 0.16);
    p.rect(west ? KEEP.rim : KEEP.light, x + 1, top + 12, 2, H - top - 12).rect(KEEP.gap, x + 30, top + 12, 3, H - top - 12);
    p.rect(KEEP.gap, x + 1, top + 12, 32, 3);
    p.rect(INK, x, top, 34, 12).rect(KEEP.light, x + 1, top + 1, 32, 4).rect(KEEP.mid, x + 1, top + 5, 32, 5).rect(KEEP.rim, x + 1, top + 1, 32, 1).rect(KEEP.dark, x + 1, top + 10, 32, 1);
    for (const a of [1, 13, 25]) merlon(p, x + a, top - 5, 8, 3, 5);
    spire(p, x + 17, 4, top - 6, 10, 4);
    finial(p, x + 17, 0, false);
    slit(p, x + 15, top + 24, 13, !west);
    p.rect(INK, x, H - 7, 34, 1).rect(KEEP.light, x + 1, H - 6, 32, 2).rect(KEEP.dark, x + 1, H - 4, 32, 4);
    // spigolo verso il muro, in ombra
    p.rect(mix(KEEP.gap, NIGHT, 0.4), west ? x + 34 : x - 3, top + 13, 3, H - top - 20);
  }

  // portone doppio ad arco
  const cy = H - 22; const R = 16;
  for (let v = cy - R - 7; v < H; v += 1) for (let u = mid - R - 7; u < mid + R + 7; u += 1) {
    const du = u + 0.5 - mid; const dv = Math.min(0, v + 0.5 - cy);
    const d = Math.hypot(du, dv * 1.05);
    if (d > R + 6) continue;
    if (d > R + 5) p.dot(INK, u, v);
    else if (d > R) { // ghiera di conci chiari
      const turn = v < cy ? Math.floor((Math.atan2(dv, du) / Math.PI) * -9 + 20) : Math.floor(v / 7);
      const joint = v < cy ? Math.abs(((Math.atan2(dv, du) / Math.PI) * 9) % 1) < 0.12 : v % 7 === 0;
      p.dot(joint ? KEEP.dark : d > R + 3.5 ? KEEP.rim : turn % 2 ? '#7d778f' : KEEP.light, u, v);
    } else if (d > R - 2) p.dot(INK, u, v);
    else {
      const a = Math.floor(Math.abs(du));
      let c = a % 5 === 4 ? WOOD[0] : a % 5 === 0 ? WOOD[2] : WOOD[1];
      if (du > 0) c = mix(c, NIGHT, 0.18);
      if (v < cy - 9) c = mix(c, NIGHT, 0.3);
      p.dot(c, u, v);
    }
  }
  p.rect(INK, mid - 1, cy - R + 2, 2, H - cy + R - 2); // battente
  for (const b of [cy - 6, H - 9]) { // bandelle
    for (const [x, dir] of [[mid - R + 2, 1], [mid + R - 3, -1]] as const) for (let i = 0; i < 10; i += 1) p.rect(IRON[1], x + i * dir, b, 1, 2).dot(i % 3 === 1 ? '#e2e8f2' : IRON[2], x + i * dir, b);
  }
  for (const x of [mid - 6, mid + 3]) p.rect(INK, x, cy + 3, 4, 6).rect('#d0983f', x, cy + 4, 4, 1).rect('#d0983f', x, cy + 4, 1, 4).rect('#8a5a30', x + 3, cy + 5, 1, 3).rect('#8a5a30', x + 1, cy + 8, 2, 1);
  // chiave di volta col drago
  p.rect(INK, mid - 5, cy - R - 8, 10, 10).rect(KEEP.rim, mid - 4, cy - R - 7, 8, 8).rect(KEEP.light, mid - 4, cy - R - 1, 8, 2);
  p.dot(HOLE, mid - 2, cy - R - 4).dot(HOLE, mid + 1, cy - R - 4).rect(KEEP.dark, mid - 1, cy - R - 2, 2, 2).dot(INK, mid - 3, cy - R - 6).dot(INK, mid + 2, cy - R - 6);
  // stendardi ai lati
  for (const x of [mid - 33, mid + 25]) {
    p.rect(IRON[2], x - 1, walk + 14, 10, 1).rect(INK, x - 1, walk + 15, 10, 1);
    p.poly(INK, [[x - 1, walk + 16], [x + 9, walk + 16], [x + 9, H - 8], [x + 4, H - 13], [x - 1, H - 8]]).poly(PURPLE[1], [[x, walk + 16], [x + 8, walk + 16], [x + 8, H - 10], [x + 4, H - 14], [x, H - 10]]);
    p.rect(PURPLE[2], x, walk + 16, 2, H - walk - 27).rect(PURPLE[0], x + 6, walk + 16, 2, H - walk - 27);
    p.poly('#d0983f', [[x + 4, walk + 19], [x + 7, walk + 23], [x + 4, walk + 28], [x + 1, walk + 23]]).dot('#fbe9a0', x + 3, walk + 22);
  }

  // edera
  leaves(p, 37, walk - 3, 6, 31); vine(p, 36, walk - 1, 28, 2);
  leaves(p, W - 38, H - 9, 6, 32); leaves(p, W - 36, H - 17, 4, 33); vine(p, W - 39, walk + 9, 22, 5);
  leaves(p, 8, H - 9, 5, 34); vine(p, W - 9, 46, 24, 1);
  return p;
}

// ---- Torre sulla collina ----

// La torre dello sfondo di battaglia vista da vicino: fusto svasato, merli rotti dal lato del corpo basso, finestre verdi, miasma.

/** Vetro acceso delle finestre: ombra, base, luce. Gli stessi verdi dello sfondo e delle feritoie. */
const GREEN: Ramp = ['#4d7a48', '#8fae5a', '#c8e070'];
/** Lastre del tetto crollato. */
const ROOFING: Ramp = ['#231a38', '#3d2b58', '#5e437c'];

/** Sfumatura a retino di un colore attorno a un punto, solo sul muro già disegnato. */
function glow(p: Pix, cx: number, cy: number, rx: number, ry: number): void {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y += 1) for (let x = Math.floor(cx - rx); x <= cx + rx; x += 1) {
    const c = p.get(x, y); const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
    if (c && d <= 1 && (d < 0.5 || (x + y) % 2 === 0)) p.dot(mix(c, GREEN[1], d < 0.5 ? 0.3 : 0.2), x, y);
  }
}
/** Finestra ad arco accesa di verde, `w` pari, col davanzale. */
function greenWindow(p: Pix, cx: number, y: number, w: number, h: number): void {
  const half = w / 2; const x = cx - half;
  glow(p, cx, y + h / 2, w + 4, h * 0.9);
  p.rect(INK, x - 2, y, w + 4, h + 1).rect(INK, x - 1, y - 2, w + 2, 2).rect(INK, x + 1, y - 3, w - 2, 1);
  p.rect(KEEP.light, x - 1, y, 1, h).rect(KEEP.light, x + w, y, 1, h).rect(KEEP.rim, x, y - 2, w, 1);
  p.rect(GREEN[1], x, y, w, h).rect(GREEN[1], x + 1, y - 1, w - 2, 1).rect(GREEN[2], x, y, half, Math.ceil(h / 2)).rect(GREEN[0], x, y + h - 2, w, 2);
  p.rect(INK, cx, y - 1, 1, h + 1);
  if (h > 9) p.rect(INK, x, y + Math.floor(h / 2), w, 1);
  p.rect(KEEP.rim, x - 2, y + h + 1, w + 4, 1).rect(KEEP.dark, x - 2, y + h + 2, w + 4, 1);
}
/** La porta ad arco nella casella (`left`, `top`): stipiti chiari, un'anta chiusa e l'altra socchiusa sul lume. */
function towerDoor(p: Pix, left: number, top: number): void {
  const cx = left + 8;
  const arch = (c: string, half: number, from: number) => p.rect(c, cx - half, top + from + 4, half * 2, 12 - from).rect(c, cx - half + 1, top + from + 2, half * 2 - 2, 2)
    .rect(c, cx - half + 2, top + from + 1, half * 2 - 4, 1).rect(c, cx - half + 4, top + from, half * 2 - 8, 1);
  arch(INK, 10, -7); arch(KEEP.rim, 9, -6);
  for (const [x, y] of [[-9, 2], [-9, 8], [7, 2], [7, 8]] as const) p.rect(KEEP.light, cx + x, top + y, 2, 1);
  p.rect('#e6e0ee', cx - 2, top - 6, 4, 3).dot(INK, cx - 1, top - 5).dot(INK, cx, top - 5); // chiave di volta
  arch(INK, 7, -3);
  arch(HOLE, 6, -2);
  // anta chiusa a sinistra
  p.rect(WOOD[2], cx - 6, top + 2, 8, 14).rect(WOOD[2], cx - 4, top, 6, 2).rect('#a87c5e', cx - 6, top + 2, 1, 14);
  for (const a of [-3, 0]) p.rect(WOOD[1], cx + a, top + 1, 1, 15);
  p.rect(IRON[0], cx - 6, top + 4, 7, 1).rect(IRON[0], cx - 6, top + 12, 7, 1).rect('#e0ae48', cx - 1, top + 8, 2, 2).dot('#fbe9a0', cx - 1, top + 8);
  // lo spiraglio
  p.rect('#c8402f', cx + 3, top + 9, 3, 7).rect('#f2a541', cx + 3, top + 12, 3, 4).rect('#fbe9a0', cx + 3, top + 14, 2, 2);
}

/** Una vela di miasma: macchia piatta a retino, solo dove non c'è già la torre. */
function fumes(p: Pix, cx: number, cy: number, rx: number, ry: number): void {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y += 1) for (let x = Math.floor(cx - rx); x <= cx + rx; x += 1) {
    if (x < 1 || x > p.w - 2 || y < 0 || p.get(x, y)) continue;
    const d = 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2;
    if (d <= 0) continue;
    const m = (0.15 + blotch(x, y * 2.2, 9, 481)) * Math.min(1, d * 1.3);
    if (m > 0.78) p.dot((x + y) % 2 ? MIASMA : '#4d7a48', x, y);
    else if (m > 0.5 ? (x + y) % 2 === 0 : m > 0.24 && x % 2 === 0 && y % 2 === 0) p.dot(m > 0.62 ? MIASMA : '#4d7a48', x, y);
  }
}

/**
 * La torre sulla collina (`spire`), corpo basso compreso, su tutto l'ingombro: `roof.w * 16` × `roof.h * 16`, luce da in alto a sinistra.
 * `door` è la casella della porta contata dall'angolo in alto a sinistra dell'ingombro; la torre le sta sopra e il corpo basso
 * va dal lato con più posto. I pixel vuoti lasciano vedere il terreno.
 */
function hillTower(roof: Roof, door: Cell | undefined): Pix {
  const W = roof.w * 16; const H = roof.h * 16;
  const at = door ?? { x: Math.floor((roof.w - 1) / 2), y: roof.h - 1 };
  const left = at.x * 16; const cx = left + 8; const base = (at.y + 1) * 16;
  /** Verso del corpo basso: 1 a est, -1 a ovest. */
  const side = W - cx >= cx ? 1 : -1;
  const room = side > 0 ? W - cx : cx;
  /** Mezza larghezza della corona, la parte più larga. */
  const half = Math.max(14, Math.min(36, Math.min(cx, W - cx) - 1, room - 40));
  const shaft = half - 4;
  const top = Math.max(10, Math.min(22, Math.round(base * 0.15))); const tall = base - top;
  const crown = top + Math.max(9, Math.round(tall * 0.13));
  const p = new Pix(W, H);
  const stone = new Pix(W, H); masonry(stone, 0, 0, W, H);
  /** Copia un concio del muro, più in ombra o più in luce. */
  const wall = (x: number, y: number, shade = 0) => {
    const c = stone.get(x, y); if (c) p.dot(shade > 0 ? mix(c, NIGHT, shade) : shade < 0 ? mix(c, KEEP.rim, -shade) : c, x, y);
  };

  // il corpo basso, mezzo crollato: il tetto sale verso la torre
  const wide = Math.max(0, Math.min(72, room - half - 1));
  if (wide > 4) {
    const low = Math.max(20, Math.min(38, Math.round(base * 0.27))); const eave = base - low;
    const rise = Math.max(10, Math.min(30, Math.round(base * 0.22)));
    const reach = half - 6 + wide + 6; // distanza dal centro della torre all'estremità
    const x = (e: number) => (side > 0 ? cx + e : cx - 1 - e);
    for (let e = shaft - 2; e <= reach; e += 1) {
      const t = (e - shaft) / (reach - shaft); // 0 contro la torre, 1 in fondo
      // due falde spezzate, con il bordo mangiato
      let y = eave - Math.round(t < 0.45 ? rise * (1 - t * 0.55) : rise * 0.75 * (1 - (t - 0.45) / 0.55)) + Math.floor(noise(e >> 2, 1, 482) * 3);
      y = Math.min(y, eave - 1);
      if (e < reach) for (let v = y; v < eave + 3; v += 1) {
        const row = Math.floor((v + 200) / 5); const u = (e + row * 4) % 9;
        let c = ROOFING[side > 0 && t < 0.45 ? 1 : side < 0 ? 2 : 1];
        if (noise(Math.floor((e + row * 4) / 9), row, 483) > 0.75) c = mix(c, KEEP.mid, 0.5);
        if ((v + 200) % 5 === 4 || u === 0) c = ROOFING[0];
        if (v < y + 2) c = v === y ? KEEP.light : ROOFING[2];
        if (v >= eave) c = v === eave ? KEEP.rim : v === eave + 1 ? KEEP.mid : KEEP.gap; // gronda
        p.dot(c, x(e), v);
      }
      // muro; in fondo lo spigolo è sbrecciato
      if (e <= reach - 2) for (let v = eave + 3; v < base; v += 1) {
        if (e > reach - 6 && v < eave + 3 + (e - reach + 6) * 2 && noise(e, v >> 2, 484) > 0.3) continue;
        wall(x(e), v, v < eave + 6 || (side > 0 && e < half + 5) ? 0.4 : side > 0 ? 0.12 : -0.05);
      }
    }
    // lo squarcio nel tetto, con le travi
    const hx = x(Math.round(shaft + (reach - shaft) * 0.56)); const hy = eave - Math.round(rise * 0.34);
    const hr = Math.min(10, wide * 0.18);
    for (let v = -6; v <= 6; v += 1) for (let u = -12; u <= 12; u += 1) {
      const d = Math.hypot(u / hr, v / Math.min(6, rise * 0.25)) + (noise(u >> 1, v >> 1, 485) - 0.5) * 0.7;
      if (d < 1 && p.get(hx + u, hy + v)) p.dot(d > 0.78 ? ROOFING[0] : HOLE, hx + u, hy + v);
    }
    if (hr > 4) p.line(WOOD[1], [[hx - hr + 1, hy + 2], [hx + hr - 2, hy - 2]]).line(WOOD[2], [[hx - 1, hy - 4], [hx + 2, hy + 3]]);
    const mx = x(Math.round(shaft + (reach - shaft) * 0.55));
    greenWindow(p, mx, eave + Math.round(low * 0.3), 6, Math.max(6, Math.round(low * 0.28)));
    p.rect(KEEP.dark, Math.min(x(shaft), x(reach - 2)), base - 4, reach - 1 - shaft, 4).rect(KEEP.light, Math.min(x(shaft), x(reach - 2)), base - 5, reach - 1 - shaft, 1);
  }

  // il fusto e la corona: `d` cresce verso il lato rotto
  const flare = base - Math.round(tall * 0.2);
  const edge = (y: number) => (y < crown ? half : y < crown + 3 ? shaft + 1 : y < flare ? shaft : shaft + Math.round(((y - flare) / (base - flare)) * 4));
  /** Quota del muro davanti: intero da un lato, mangiato a scalini dall'altro. */
  const rim = (d: number) => {
    const from = half * 0.15;
    if (d <= from) return top + 7;
    return top + 7 + Math.min(Math.round(tall * 0.32), Math.floor((d - from) / 4) * 7 + Math.floor(noise(d >> 1, 2, 486) * 3));
  };
  for (let x = cx - half; x < cx + half; x += 1) {
    const d = side * (x + 0.5 - cx); const east = (x + 0.5 - cx) / half;
    const from = rim(d);
    // dietro lo squarcio si vede il muro di fondo, al buio
    if (d > half * 0.15 && d < half - 5) for (let y = Math.min(from, top + Math.round(tall * 0.15) + Math.floor(noise(x >> 2, 3, 487) * 9)); y < from; y += 1) wall(x, y, 0.55);
    for (let y = from; y < base; y += 1) {
      if (Math.abs(x + 0.5 - cx) > edge(y)) continue;
      const curve = (x + 0.5 - cx) / edge(y);
      wall(x, y, y >= crown && y < crown + 3 ? 0.45 : curve > 0.45 ? 0.34 : curve > 0.15 ? 0.14 : curve < -0.7 ? -0.3 : east < -0.3 ? -0.08 : 0);
    }
    p.dot(east < 0.3 ? KEEP.rim : KEEP.light, x, from);
  }
  // merli sul lato intero
  const step = half > 26 ? 14 : 11; const toothW = half > 26 ? 9 : 7;
  for (let d = -half; d + toothW <= half * 0.3 + 3; d += step) {
    const x = side > 0 ? cx + d : cx - d - toothW;
    p.rect(KEEP.mid, x, top, toothW, 8).rect(KEEP.light, x, top, toothW, 3).rect(KEEP.rim, x, top, toothW, 1).rect(KEEP.rim, x, top, 1, 7).rect(KEEP.dark, x + toothW - 2, top + 3, 2, 5);
  }
  // cornice della corona, spezzata dal lato del crollo, e beccatelli
  for (let d = -half; d < half; d += 1) {
    const x = side > 0 ? cx + d : cx - d - 1;
    if (rim(d + 0.5) > crown - 4) continue;
    p.dot(KEEP.rim, x, crown - 3).dot(KEEP.light, x, crown - 2).dot(KEEP.gap, x, crown - 1);
  }
  for (let x = cx - shaft + 2; x < cx + shaft - 4; x += 9) p.rect(KEEP.light, x, crown, 4, 2).rect(KEEP.mid, x + 1, crown + 2, 2, 2);
  // una trave spezzata sporge dal crollo
  const bx = cx + side * Math.round(half * 0.5); const by = rim(half * 0.5);
  p.line(WOOD[0], [[bx - side * 5, by + 1], [bx + side * 5, by - 8]], 2).line(WOOD[2], [[bx - side * 5, by], [bx + side * 5, by - 9]]);
  // conci sconnessi e una crepa
  for (let i = 0; i < 9; i += 1) {
    const x = cx - shaft + 3 + Math.floor(noise(i, 4, 488) * (shaft * 2 - 9)); const y = crown + 8 + Math.floor(noise(i, 5, 488) * (tall * 0.6));
    p.rect(KEEP.gap, x, y, 4, 2).rect(KEEP.light, x, y + 2, 4, 1);
  }
  const kx = cx + side * Math.round(shaft * 0.55); const ky = rim(shaft * 0.55) + 1;
  p.line(KEEP.gap, [[kx, ky], [kx - side * 3, ky + 7], [kx - side, ky + 12], [kx - side * 4, ky + 19]]);

  // le due finestre alte: una in mezzo, l'altra più in basso dal lato intero
  const doorTop = base - 23;
  const lancet = Math.max(7, Math.round(tall * 0.11));
  const first = crown + Math.max(7, Math.round(tall * 0.08));
  const second = Math.max(first + lancet + 6, top + Math.round(tall * 0.5));
  if (first + lancet < doorTop - 2) greenWindow(p, cx + side * 3, first, 6, lancet);
  if (second + lancet < doorTop + (shaft > 24 ? 4 : -3)) greenWindow(p, cx - side * Math.round(shaft * 0.52), second, 6, lancet);

  // zoccolo sporgente
  for (let x = cx - shaft - 4; x < cx + shaft + 4; x += 1) p.rect(x % 11 === 0 ? KEEP.gap : KEEP.dark, x, base - 4, 1, 4).dot(KEEP.light, x, base - 5);
  towerDoor(p, left, base - 16);
  // sassi caduti ai piedi
  for (const [d, w] of [[side * (shaft - 3), 7], [-side * (shaft - 1), 5], [side * (shaft + 6), 4]] as const) {
    const x = cx + d - Math.floor(w / 2);
    p.rect(INK, x - 1, base - 5, w + 2, 5).rect(KEEP.mid, x, base - 4, w, 3).rect(KEEP.rim, x, base - 4, w - 2, 1);
  }
  p.outline(INK);
  p.each((_c, x, y) => { if (y === base - 1) p.dot(INK, x, y); });

  // il miasma, sopra la cima e tra le rovine
  fumes(p, cx, top - 1, half + 12, top);
  fumes(p, cx + side * half * 0.6, top + 9, half * 0.5, 8);
  return p;
}

const built = new Map<string, Pix>();
/** Il disegno intero di un corpo della torre, fatto una volta sola. */
export function towerRoof(roof: Roof, door?: Cell): Pix {
  const key = `${roof.style}:${roof.x},${roof.y},${roof.w}x${roof.h}:${door?.x},${door?.y}`;
  let pix = built.get(key);
  if (!pix) { pix = roof.style === 'glass' ? greenhouse(roof) : roof.style === 'spire' ? hillTower(roof, door) : donjon(roof); built.set(key, pix); }
  return pix;
}
