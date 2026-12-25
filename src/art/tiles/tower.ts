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

// La torre dello sfondo di battaglia vista da vicino, da sola: fusto tondo a due ordini, base a scarpa con contrafforti, corona su mensole
// sfondata a est, torretta col tetto spezzato, finestre verdi, miasma. Le misure sono pensate per 112 × 192 e si adattano all'ingombro.

/** Vetro acceso delle finestre: ombra, base, luce. Gli stessi verdi dello sfondo e delle feritoie. */
const GREEN: Ramp = ['#4d7a48', '#8fae5a', '#c8e070'];
/** Pietra dal buio alla luce: i toni di `KEEP` con i passaggi intermedi. */
const TONES = [NIGHT, KEEP.gap, KEEP.dark, mix(KEEP.dark, KEEP.mid, 0.5), KEEP.mid, mix(KEEP.mid, KEEP.light, 0.5), KEEP.light, mix(KEEP.light, KEEP.rim, 0.5), KEEP.rim, '#b4aec4'] as const;
const tone = (level: number): string => TONES[Math.max(0, Math.min(TONES.length - 1, Math.round(level)))]!;
/** Luce su un muro tondo: `u` va da -1 (ovest) a 1 (est). Il massimo è a sinistra del centro, a destra torna un filo di riflesso. */
const roundLight = (u: number): number => 1.5 + 5.9 * Math.max(0, 0.84 * Math.sqrt(Math.max(0, 1 - u * u)) - 0.54 * u) + (u > 0.9 ? 0.7 : 0);
/** Scurisce ciò che è già disegnato. */
function dim(p: Pix, x: number, y: number, t: number): void { const c = p.get(x, y); if (c) p.dot(mix(c, NIGHT, t), x, y); }

interface Drum {
  cx: number;
  /** Mezza larghezza a ogni quota. */
  half: (y: number) => number;
  /** Quanto le file di conci scendono al centro. */
  sag: number;
  from: (u: number, x: number) => number;
  to: (u: number) => number;
  /** Luce in più o in meno. */
  light?: (u: number, x: number, y: number) => number;
}
/** Muro tondo a conci: più stretti verso i fianchi, un tono per concio. */
function drum(p: Pix, { cx, half, sag, from, to, light }: Drum): void {
  const ref = half(0); const joint = 11;
  const at = (x: number, y: number) => {
    const u = (x + 0.5 - cx) / half(y); if (Math.abs(u) >= 1) return undefined;
    const v = y - Math.round(sag * Math.sqrt(1 - u * u)) + 600; const row = Math.floor(v / 6);
    const shift = (row % 2) * 5.5 + noise(row, 7, 490) * 3;
    return { u, v: v % 6, row, shift, col: Math.floor((Math.asin(u) * ref + shift) / joint) };
  };
  for (let y = 0; y < p.h; y += 1) for (let x = Math.floor(cx - half(y)); x <= cx + half(y); x += 1) {
    const s = at(x, y);
    if (!s || y < from(s.u, x) || y >= to(s.u)) continue;
    const { u, v, row, col } = s; const id = noise(col, row, 491);
    // la luce si prende al centro del concio: facce piatte, non sfumature
    const mid = Math.max(-0.97, Math.min(0.97, Math.sin(Math.max(-1.5, Math.min(1.5, ((col + 0.5) * joint - s.shift) / ref)))));
    let level = roundLight(Math.abs(u) > 0.93 ? u : mid) + (id > 0.8 ? 0.9 : id < 0.2 ? -0.9 : 0) + (light?.(u, x, y) ?? 0);
    const seam = v === 5 || (Math.abs(u) < 0.93 && at(x - 1, y)?.col !== col);
    if (id > 0.965 && Math.abs(u) < 0.85) level = v === 5 ? level + 1 : v === 0 ? 0 : 0.8; // concio caduto
    else if (seam) level = Math.min(level - 2, 4); else if (v === 0) level += 1;
    p.dot(tone(level), x, y);
  }
}
/** Cornice tonda sporgente, con l'ombra che getta sul muro sotto. */
function molding(p: Pix, cx: number, half: number, y: number, sag: number, tall: number, keep: (x: number) => boolean = () => true): void {
  for (let x = Math.floor(cx - half); x < cx + half; x += 1) {
    const u = (x + 0.5 - cx) / half; if (Math.abs(u) >= 1 || !keep(x)) continue;
    const top = y + Math.round(sag * Math.sqrt(1 - u * u)); const l = roundLight(u);
    for (let i = 0; i < tall; i += 1) p.dot(tone(i === 0 ? l + 2.6 : i === tall - 1 ? l - 2.4 : l + 0.6), x, top + i);
    for (let i = 0; i < 5; i += 1) dim(p, x, top + tall + i, i < 2 ? 0.55 : i < 4 ? 0.32 : 0.15);
  }
}
/** Contrafforte a gradoni: `steps` dall'alto, quota e mezza larghezza. `face` è la luce della fronte. */
function buttress(p: Pix, cx: number, steps: readonly (readonly [y: number, half: number])[], base: number, face: number): void {
  steps.forEach(([top, half], i) => {
    const end = steps[i + 1]?.[0] ?? base;
    for (let y = top; y < end; y += 1) for (let x = cx - half; x < cx + half; x += 1) {
      const e = x - cx + half; const cap = y - top; const row = Math.floor((y - top) / 6);
      let l = face + (noise(row, cx + i, 492) - 0.5) * 1.6;
      if (cap < 5) l = cap === 4 ? face - 2.5 : face + 2.4 - cap * 0.5; // spiovente
      else if ((y - top) % 6 === 4 || (half > 3 && e === (row % 2 ? half + 2 : half - 2))) l = face - 1.8;
      else if (cap < 8) l -= 1.2;
      if (e >= half * 2 - 3) l = Math.min(l, face) - 2.2; else if (e === 0) l += 1.6;
      p.dot(tone(l), x, y);
    }
    // ombra portata a destra
    for (let y = top + 3; y < end; y += 1) for (let i2 = 0; i2 < 4; i2 += 1) dim(p, cx + half + i2, y, i2 < 2 ? 0.5 : 0.28);
  });
}

/** Chiarore a retino attorno a un punto, solo sul muro già disegnato. */
function glow(p: Pix, cx: number, cy: number, r: number, color: string): void {
  for (let y = Math.floor(cy - r); y <= cy + r; y += 1) for (let x = Math.floor(cx - r); x <= cx + r; x += 1) {
    const c = p.get(x, y); const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / r;
    if (c && d <= 1 && (d < 0.7 || (x + y) % 2 === 0)) p.dot(mix(c, color, d < 0.7 ? 0.24 : 0.16), x, y);
  }
}
type Shape = (dx: number, dy: number) => boolean;
/** Arco a sesto acuto alto `h` e largo `w`, con i piedi a 0. */
const lancet = (w: number, h: number): Shape => (dx, dy) => {
  if (dy >= 0 || dy < -h) return false;
  const rise = Math.min(h, w * 0.9); const over = -h + rise - dy; // quanto sopra l'imposta
  return Math.abs(dx) < (over <= 0 ? w / 2 : (w / 2) * Math.sqrt(Math.max(0, 1 - (over / rise) ** 1.7)));
};
/** Finestra accesa di verde: vetro, piombi, cornice di conci chiari, chiarore attorno. */
function glazed(p: Pix, cx: number, y: number, reach: number, shape: Shape, lead: Shape, frame = 2): void {
  const near = (dx: number, dy: number, r: number) => {
    for (let j = -r; j <= r; j += 1) for (let i = -r; i <= r; i += 1) if (i * i + j * j <= r * r + 0.5 && shape(dx + i, dy + j)) return true;
    return false;
  };
  let top = 0; let low = -reach * 2;
  for (let v = -reach * 2; v <= reach; v += 1) for (let u = -reach; u <= reach; u += 1) if (shape(u + 0.5, v + 0.5)) { top = Math.min(top, v); low = Math.max(low, v); }
  glow(p, cx, y + (top + low) / 2, (low - top) * 0.5 + 6, MIASMA);
  for (let v = top - 4; v <= low + 4; v += 1) for (let u = -reach - 4; u < reach + 4; u += 1) {
    const dx = u + 0.5; const dy = v + 0.5; const x = cx + u; const py = y + v;
    if (shape(dx, dy)) {
      const t = (v - top) / Math.max(1, low - top);
      p.dot(lead(dx, dy) ? INK : t < 0.45 && dx < 1 ? GREEN[2] : t > 0.8 ? GREEN[0] : GREEN[1], x, py);
    } else if (near(dx, dy, 1)) p.dot(INK, x, py);
    else if (near(dx, dy, 1 + frame)) p.dot((v + u * 3) % 5 === 0 ? KEEP.mid : dx < 0 || dy < top + 2 ? KEEP.rim : KEEP.light, x, py);
  }
}
/** Feritoia sul fianco: stretta, accesa. */
function loophole(p: Pix, x: number, y: number, h: number): void {
  glow(p, x + 1, y + h / 2, h * 0.7, MIASMA);
  p.rect(KEEP.light, x - 2, y - 2, 6, h + 4).rect(KEEP.rim, x - 2, y - 2, 6, 1).rect(KEEP.rim, x - 3, y + h + 1, 8, 1).rect(INK, x - 1, y - 1, 4, h + 2);
  p.rect(GREEN[1], x, y, 2, h).rect(GREEN[2], x, y, 1, Math.ceil(h * 0.6));
}
/** Lanterna di ferro appesa, col suo alone. */
function lantern(p: Pix, x: number, y: number): void {
  glow(p, x + 0.5, y + 4, 9, '#f2a541');
  p.rect(IRON[2], x - 1, y - 2, 3, 1).dot(IRON[1], x, y - 1).rect(INK, x - 2, y, 5, 8).rect(IRON[2], x - 1, y, 3, 1);
  p.rect('#f2a541', x - 1, y + 2, 3, 4).rect('#fbe9a0', x, y + 3, 1, 2).dot('#c8402f', x - 1, y + 5).dot('#c8402f', x + 1, y + 5);
}

/** Il portale: due ghiere rientranti, un'anta chiusa e l'altra socchiusa sul lume, due gradini. `cx` è il centro della casella della porta. */
function portal(p: Pix, cx: number, base: number): void {
  const spring = base - 21; const sill = base - 4;
  for (let y = spring - 18; y < sill; y += 1) for (let x = cx - 18; x < cx + 18; x += 1) {
    const dx = x + 0.5 - cx; const dy = Math.min(0, y + 0.5 - spring); const d = Math.hypot(dx, dy);
    if (d > 17) continue;
    const turn = dy < 0 ? Math.atan2(-dy, dx) / Math.PI : 0;
    const wedge = (n: number, tall: number) => (dy < 0 ? Math.floor(turn * n * 6) % 6 === 0 : (y - spring) % tall === tall - 1);
    const sun = dx < 0 ? 0 : 1.6;
    if (d > 16) p.dot(INK, x, y);
    else if (d > 12) p.dot(tone(wedge(9, 6) ? 3 : d > 15 ? 9 - sun : 7.4 - sun), x, y); // ghiera esterna
    else if (d > 11) p.dot(INK, x, y);
    else if (d > 8.5) p.dot(tone(wedge(7, 5) ? 2 : dx < 0 ? 4 : 5.4), x, y); // ghiera interna: la luce batte sul lato opposto
    else if (d > 7.5) p.dot(INK, x, y);
    else {
      const a = x - cx;
      let c: string;
      if (a <= 1) c = a === 1 ? INK : (a + 9) % 3 === 0 ? WOOD[1] : a < -5 ? '#a87c5e' : WOOD[2];
      else { const f = sill - y + Math.abs(a - 3) * 1.5; c = f < 5 ? '#fbe9a0' : f < 11 ? '#f2a541' : f < 13 ? ((x + y) % 2 ? '#f2a541' : '#8a5a30') : f < 17 ? '#8a5a30' : f < 20 && (x + y) % 2 ? '#4b3340' : HOLE; }
      if (y < spring - 3 && a <= 1) c = mix(c, NIGHT, 0.35);
      p.dot(c, x, y);
    }
  }
  for (const y of [sill - 4, sill - 14]) p.rect(IRON[0], cx - 7, y, 7, 2).rect(IRON[2], cx - 6, y, 1, 1).rect(IRON[2], cx - 3, y, 1, 1);
  p.rect('#e0ae48', cx - 1, sill - 9, 1, 3).dot('#fbe9a0', cx - 1, sill - 9);
  // capitelli all'imposta
  for (const [x, l] of [[cx - 17, 8], [cx + 12, 6]] as const) p.rect(INK, x - 1, spring - 1, 7, 4).rect(tone(l + 1), x - 1, spring - 1, 7, 1).rect(tone(l - 1), x, spring, 5, 2);
  // chiave di volta
  p.rect(INK, cx - 3, spring - 18, 6, 8).rect(KEEP.rim, cx - 2, spring - 17, 4, 6).rect('#b4aec4', cx - 2, spring - 17, 4, 1).dot(HOLE, cx - 2, spring - 14).dot(HOLE, cx + 1, spring - 14);
  // gradini, con la luce che esce
  p.rect(INK, cx - 15, sill - 1, 30, 1).rect(KEEP.rim, cx - 14, sill, 28, 1).rect(KEEP.mid, cx - 14, sill + 1, 28, 1).rect(INK, cx - 17, sill + 1, 3, 1).rect(INK, cx + 14, sill + 1, 3, 1);
  p.rect(KEEP.rim, cx - 17, sill + 2, 34, 1).rect(KEEP.dark, cx - 17, sill + 3, 34, 1);
  p.rect('#f2a541', cx + 2, sill, 3, 1).rect('#a8743a', cx + 2, sill + 2, 5, 1);
}
/** Lo stemma: un occhio di drago d'oro su viola, `y` è il bordo alto. */
function crest(p: Pix, cx: number, y: number): void {
  p.poly(INK, [[cx - 8, y - 1], [cx + 8, y - 1], [cx + 8, y + 8], [cx, y + 16], [cx - 8, y + 8]]);
  p.poly('#d0983f', [[cx - 7, y], [cx + 7, y], [cx + 7, y + 8], [cx, y + 15], [cx - 7, y + 8]]);
  p.poly(PURPLE[0], [[cx - 6, y + 1], [cx + 6, y + 1], [cx + 6, y + 7], [cx, y + 14], [cx - 6, y + 7]]);
  p.poly(PURPLE[1], [[cx - 6, y + 1], [cx, y + 1], [cx, y + 13], [cx - 6, y + 7]]);
  // l'occhio del drago
  p.poly('#8a5a30', [[cx - 6, y + 6], [cx, y + 2], [cx + 6, y + 6], [cx, y + 11]]).poly('#e0ae48', [[cx - 5, y + 6], [cx, y + 3], [cx + 5, y + 6], [cx, y + 10]]);
  p.rect('#fbe9a0', cx - 3, y + 5, 2, 1).rect(INK, cx - 1, y + 3, 2, 7);
}

/** Un rovo che si arrampica: fusto con spine e foglie, solo dove c'è già muro. */
function bramble(p: Pix, points: readonly (readonly [number, number])[], thick: number, salt: number): void {
  const mask = new Pix(p.w, p.h).limb(WOOD, points, thick);
  mask.each((c, x, y) => {
    if (!p.get(x, y)) return;
    p.dot(c, x, y);
    if (!mask.get(x, y + 1)) { dim(p, x, y + 1, 0.55); dim(p, x + 1, y + 2, 0.35); }
  });
  for (let i = 0; i + 1 < points.length; i += 1) {
    const [x1, y1] = points[i]!; const [x2, y2] = points[i + 1]!; const long = Math.hypot(x2 - x1, y2 - y1);
    for (let s = 2; s < long; s += 3) {
      const thickness = blotch(x1 + s, y1, 11, salt + 493); if (thickness < 0.36) continue; // a chiazze
      const x = Math.round(x1 + ((x2 - x1) * s) / long + (noise(s + i * 9, salt, 494) - 0.5) * 9); const y = Math.round(y1 + ((y2 - y1) * s) / long + (noise(s + i * 9, salt, 496) - 0.5) * 7);
      if (!p.get(x - 1, y) || !p.get(x + 3, y)) continue;
      const l = noise(i, s + salt, 495) > 0.5 ? 2 : 1;
      p.rect(LEAF[0], x - 1, y, 4, 2).dot(LEAF[0], x, y + 2).rect(LEAF[1], x - 1, y - 1, 3, 2).dot(LEAF[l], x - 1, y - 1).dot(LEAF[l], x, y - 1);
    }
  }
}
/** Ciuffo d'edera a grappolo, solo sul muro. */
function ivy(p: Pix, cx: number, cy: number, rx: number, ry: number, salt: number): void {
  const mask = new Pix(p.w, p.h);
  for (let i = 0; i < rx * ry * 0.45; i += 1) {
    const turn = noise(i, salt, 497) * Math.PI * 2; const far = noise(i, salt, 498) ** 0.6;
    const x = Math.round(cx + Math.cos(turn) * far * rx); const y = Math.round(cy + Math.sin(turn) * far * ry);
    const l = y < cy + ry * 0.1 && x < cx + rx * 0.3 ? 1 : 0;
    mask.rect(LEAF[0], x - 1, y + 1, 4, 1).rect(LEAF[l], x - 1, y, 3, 1).dot(LEAF[l + 1 as 1 | 2], x - 1, y - 1).dot(LEAF[l + 1 as 1 | 2], x, y - 1);
  }
  mask.each((_c, x, y) => { if (!mask.get(x + 1, y + 2)) dim(p, x + 1, y + 2, 0.5); });
  mask.each((c, x, y) => { if (p.get(x, y)) p.dot(c, x, y); });
}
/** Crepa: solco scuro col bordo chiaro a est. */
function crack(p: Pix, points: readonly (readonly [number, number])[]): void {
  p.line(KEEP.light, points.map(([x, y]) => [x + 1, y] as const)).line(HOLE, points);
}

/** Il miasma: una colonna a retino che sale da (`x0`, `y0`) piegando a est e si allarga. Sta dietro la torre. */
function plume(p: Pix, x0: number, y0: number, spread: number): void {
  for (let y = 0; y < y0; y += 1) for (let x = 2; x < p.w - 2; x += 1) {
    if (p.get(x, y)) continue;
    const up = (y0 - y) / y0; // 0 alla bocca, 1 in cima
    const mid = x0 + Math.sin(up * 5) * spread * 0.22; const wide = spread * (0.45 + up * 0.55);
    const d = 1 - Math.abs(x - mid) / wide; if (d <= 0) continue;
    const m = d * 0.75 + (blotch(x + y * 0.5, y, 9, 481) - 0.5) * 1.1 - up * 0.4 - (y < 3 ? 0.2 : 0);
    if (m > 0.56) p.dot((x + y) % 2 ? MIASMA : '#4d7a48', x, y);
    else if (m > 0.36) { if ((x + y) % 2 === 0) p.dot(MIASMA, x, y); } else if (m > 0.2) { if ((x + y) % 2 === 0) p.dot('#4d7a48', x, y); }
    else if (m > 0.06 && x % 2 === 0 && y % 2 === 0) p.dot('#4d7a48', x, y);
  }
}

/**
 * La torre sulla collina (`spire`), da sola su tutto l'ingombro: `roof.w * 16` × `roof.h * 16`, luce da in alto a sinistra.
 * `door` è la casella della porta contata dall'angolo in alto a sinistra dell'ingombro; la torre le sta centrata sopra.
 * I pixel vuoti lasciano vedere il terreno.
 */
function hillTower(roof: Roof, door: Cell | undefined): Pix {
  const W = roof.w * 16; const H = roof.h * 16;
  const at = door ?? { x: Math.floor((roof.w - 1) / 2), y: roof.h - 1 };
  const cx = at.x * 16 + 8; const base = (at.y + 1) * 16;
  const ky = base / 192; const kx = Math.min(cx, W - cx, 56, Math.max(30, base * 0.36)) / 56;
  const X = (n: number) => Math.round(n * kx); const Y = (n: number) => Math.round(n * ky);
  const p = new Pix(W, H);
  const sag = 4;
  const lower = X(37); const upper = X(32); const crown = X(41);
  const ledge = Y(110); const slope = Y(158); const rim = Y(47); const corbel = Y(64);

  // torretta dietro la corona, col tetto a cono spezzato
  const tx = cx - X(13); const th = X(14); const eave = Y(26);
  drum(p, { cx: tx, half: () => th, sag: 3, from: () => eave, to: () => rim + 8 });
  for (let y = 0; y <= eave + 2; y += 1) for (let x = tx - th - 4; x < tx + th + 4; x += 1) {
    const reach = ((y + 6) / (eave + 8)) * (th + 4); const u = (x + 0.5 - tx) / reach;
    if (Math.abs(u) >= 1) continue;
    const low = eave - 1 + Math.round(3 * Math.sqrt(1 - u * u));
    const torn = Y(4) + Math.max(0, Math.floor((x - tx + 5) / 3)) * 5 + noise(x >> 1, 3, 482) * 3;
    if (y > low || y < torn) continue;
    const row = Math.floor((y - 3 * Math.sqrt(1 - u * u) + 60) / 4); const v = (y - Math.round(3 * Math.sqrt(1 - u * u)) + 60) % 4;
    const col = Math.floor(Math.asin(u) * 5 + (row % 2) * 0.5); const id = noise(col, row, 483);
    const c = u < -0.35 ? PURPLE[2] : u < 0.35 ? PURPLE[1] : PURPLE[0];
    p.dot(y >= low - 1 ? (y === low ? INK : KEEP.light) : v === 3 ? mix(c, NIGHT, 0.45) : id < 0.15 ? mix(c, NIGHT, 0.3) : v === 0 ? mix(c, '#c0b0d8', 0.25) : c, x, y);
  }
  // le travi rimaste scoperte
  for (const [d, c] of [[th * 0.3, WOOD[0]], [th * 0.75, WOOD[1]], [th + 2, WOOD[1]]] as const) p.line(c, [[tx + 1, Y(3)], [tx + d, eave]]);
  p.line(WOOD[2], [[tx, Y(3)], [tx + th + 1, eave]]).line(WOOD[0], [[tx + 2, eave - Y(9)], [tx + th - 3, eave - Y(9)]]).rect(WOOD[1], tx - 1, Y(3) - 2, 2, 5);
  for (let x = tx - th; x < tx + th; x += 1) for (let i = 1; i < 5; i += 1) dim(p, x, eave + 2 + i, i < 3 ? 0.5 : 0.25);
  loophole(p, tx - 2, eave + Y(9), Math.max(6, Y(9)));

  // il muro di fondo della corona, visto dallo squarcio, rischiarato dal miasma
  const cos = (x: number, half: number) => Math.sqrt(Math.max(0, 1 - ((x + 0.5 - cx) / half) ** 2));
  /** Quota del parapetto davanti: a est è crollato a scalini, fin sotto le mensole. */
  const lip = (x: number): number => {
    const u = (x + 0.5 - cx) / crown; const top = rim + Math.round(sag * cos(x, crown));
    if (u < 0.2) return top;
    const deep = u < 0.27 ? 6 : u < 0.36 ? 13 : u < 0.42 ? 19 : u < 0.52 ? 31 : u < 0.66 ? 37 : u < 0.74 ? 31 : 25;
    return top + Math.round((deep + noise(x >> 1, 5, 486) * 3) * ky);
  };
  const inner = crown - 2;
  /** Orlo del muro di fondo, anche lui sbocconcellato. */
  const far = (x: number) => rim - Math.round(sag * cos(x, inner)) + (x > cx + X(12) ? Math.round((Math.floor(noise(Math.floor(x / 5), 8, 486) * 3) * 3 + (x > cx + X(30) ? 5 : 0)) * ky) : 0);
  const back = new Pix(W, H);
  drum(back, { cx, half: () => inner, sag: -sag, from: (_u, x) => far(x), to: () => H, light: () => -2.6 });
  back.each((c, x, y) => {
    if ((p.get(x, y) && y < rim + 2) || y > lip(x) || (y > corbel + 2 && Math.abs(x + 0.5 - cx) > upper - 1)) return;
    const top = y - far(x);
    // il miasma ristagna in fondo e si dirada salendo
    const near = rim + sag + Math.round(38 * ky) - y + (blotch(x, y, 7, 487) - 0.5) * 9;
    if (top < 2) p.dot(top ? KEEP.mid : KEEP.light, x, y);
    else if (x <= cx) p.dot(c, x, y);
    else p.dot(near < 7 ? MIASMA : near < 11 ? ((x + y) % 2 ? MIASMA : '#4d7a48') : near < 16 ? '#4d7a48' : near < 20 ? ((x + y) % 2 ? '#4d7a48' : '#35553f') : near < 26 ? mix(c, '#35553f', 0.7) : near < 30 && (x + y) % 2 ? mix(c, '#35553f', 0.7) : c, x, y);
  });

  // fusto: ordine basso con la scarpa, ordine alto
  drum(p, { cx, half: (y) => (y < slope ? lower : lower + ((y - slope) / (base - slope)) * X(11)), sag, from: () => ledge, to: () => base, light: (_u, _x, y) => (y > base - 8 ? -0.8 : 0) });
  drum(p, { cx, half: () => upper, sag, from: (_u, x) => Math.max(corbel, lip(x)), to: () => ledge + 6 });
  molding(p, cx, lower + 2, ledge, sag, 4);
  molding(p, cx, lower + 1, slope, sag, 3);

  // corona su mensole
  const whole = (x: number) => lip(x) < corbel - 5;
  drum(p, { cx, half: () => crown, sag, from: (_u, x) => lip(x), to: () => corbel });
  for (let x = cx - crown; x < cx + crown; x += 1) { // archetti tra le mensole
    const u = (x + 0.5 - cx) / crown; const y = corbel + Math.round(sag * cos(x, crown)); if (!whole(x)) continue;
    const a = Math.asin(u) * crown + 200; const m = a % 9; const l = roundLight(u); const out = Math.abs(x + 0.5 - cx) - upper;
    const drop = out > 0 ? Math.max(1, 9 - Math.round(out * 1.1)) : m < 3.6 ? 8 : m < 4.6 || m > 8 ? 3 : 1; // di profilo la mensola è a scarpa
    for (let i = -4; i < drop; i += 1) p.dot(tone(out > 0 ? l - (i > drop - 3 ? 1.5 : 0) : m < 3.6 ? (i === drop - 1 ? l - 2 : m < 1.2 ? l + 1.6 : l) : l), x, y + i);
    if (Math.abs(x + 0.5 - cx) < upper) for (let i = drop; i < 13; i += 1) dim(p, x, y + i, i < 9 ? 0.6 : 0.3);
  }
  molding(p, cx, crown + 1, corbel - 5, sag, 3, whole);
  // merli, qualcuno mozzo
  for (const [a, h] of [[-1.3, 8], [-0.8, 9], [-0.36, 9], [0.06, 5]] as const) {
    const w = Math.max(3, Math.round(X(11) * Math.cos(a))); const x0 = cx + Math.round(Math.sin(a) * crown) - Math.floor(w / 2);
    for (let x = x0; x < x0 + w; x += 1) {
      if (Math.abs(x + 0.5 - cx) > crown) continue;
      const y = lip(x); const l = roundLight((x + 0.5 - cx) / crown); const tall = h - (h < 8 ? Math.floor(noise(Math.floor((x - x0) / 3), 6, 486) * 5) : 0);
      for (let i = 1; i <= tall; i += 1) p.dot(tone(i === tall ? l + 2.6 : i > tall - 3 ? l + 1.4 : x === x0 ? l + 1.6 : x >= x0 + w - 2 ? l - 2 : l), x, y - i);
      if (p.get(x, y - tall - 1)) p.dot(INK, x, y - tall - 1);
    }
    for (let i = 0; i <= h; i += 1) for (const [x, y] of [[x0 - 1, lip(x0) - i], [x0 + w, lip(x0 + w - 1) - i]] as const) if (p.get(x, y)) p.dot(INK, x, y);
  }
  for (let x = cx - crown; x < cx + crown; x += 1) { const c = p.get(x, lip(x) - 1); if ((c && c !== INK && x < cx + X(8)) || (lip(x) > corbel && Math.abs(x + 0.5 - cx) > upper)) continue; p.dot(tone(roundLight((x + 0.5 - cx) / crown) + 2.6), x, lip(x)); }
  for (let x = cx + X(8); x < cx + upper; x += 1) for (let y = lip(x - 1); y < lip(x); y += 1) p.dot(INK, x, y); // spigoli dello squarcio

  // contrafforti: due sui fianchi, due ai lati del portale
  buttress(p, cx - X(43), [[Y(124), X(5)], [Y(146), X(8)], [Y(170), X(11)]], base, 6.4);
  buttress(p, cx + X(43), [[Y(124), X(5)], [Y(146), X(8)], [Y(170), X(11)]], base, 2.8);
  if (X(28) - X(6) > 17) {
    buttress(p, cx - X(28), [[Y(130), X(4)], [Y(152), X(5)], [Y(174), X(6)]], base, 7.8);
    buttress(p, cx + X(28), [[Y(130), X(4)], [Y(152), X(5)], [Y(174), X(6)]], base, 5.2);
  }

  // finestre: la bifora in alto, l'occhio sopra lo stemma, feritoie lungo la scala
  const shield = base - 54;
  const tallWindow = Math.max(17, Y(24)); const foot = Math.min(ledge - 3, corbel + 13 + tallWindow + 2);
  if (foot - tallWindow > corbel + 3) {
    const w = Math.max(10, X(15)); const one = lancet(w / 2 - 1, tallWindow * 0.68); const eye = -tallWindow * 0.8;
    const pair: Shape = (dx, dy) => one(Math.abs(dx) - w / 4 - 0.5, dy) || Math.hypot(dx, dy - eye) < w * 0.17;
    glazed(p, cx, foot, w, pair, (_dx, dy) => Math.abs(dy + tallWindow * 0.3) < 0.6);
  }
  const r = X(8); const eyeY = ledge + 9 + r;
  if (eyeY + r + 3 <= shield) glazed(p, cx, eyeY, r + 1, (dx, dy) => Math.hypot(dx, dy) < r, (dx, dy) => Math.abs(dx) < 0.6 || Math.abs(dy) < 0.6 || Math.abs(Math.hypot(dx, dy) - r * 0.5) < 0.5);
  loophole(p, cx - X(23), Y(88), Math.max(7, Y(10)));
  loophole(p, cx + X(20), Y(117), Math.max(7, Y(10)));

  // crepe
  crack(p, [[cx + X(25), lip(cx + X(25)) + 1], [cx + X(27), Y(95)], [cx + X(23), Y(100)], [cx + X(24), Y(106)]]);
  crack(p, [[cx - X(18), Y(116)], [cx - X(15), Y(122)], [cx - X(17), Y(127)], [cx - X(13), Y(134)]]);

  // rovi
  bramble(p, [[cx + X(40), base - 1], [cx + X(38), Y(168)], [cx + X(41), Y(150)], [cx + X(34), Y(132)], [cx + X(33), Y(114)], [cx + X(20), Y(103)], [cx + X(2), Y(106)], [cx - X(16), Y(101)], [cx - X(33), Y(90)]], 3, 1);
  bramble(p, [[cx - X(48), base - 1], [cx - X(44), Y(176)], [cx - X(47), Y(160)], [cx - X(40), Y(146)], [cx - X(37), Y(130)]], 2.4, 3);

  ivy(p, cx + X(34), Y(128), X(7), Y(12), 1); ivy(p, cx + X(27), Y(111), X(8), Y(5), 2);
  ivy(p, cx - X(45), Y(178), X(8), Y(10), 3); ivy(p, cx + X(46), Y(182), X(8), Y(8), 4); ivy(p, cx - X(28), Y(96), X(5), Y(5), 5);

  if (foot < shield) crest(p, cx, shield);
  portal(p, cx, base);
  if (X(28) - X(6) > 17) for (const x of [cx - X(28), cx + X(28)]) lantern(p, x, base - 34);
  // conci caduti
  for (const [d, w] of [[-21, 6], [20, 4], [35, 8], [-38, 5]] as const) {
    const x = cx + X(d) - Math.floor(w / 2);
    p.rect(INK, x - 1, base - 6, w + 2, 6).rect(KEEP.mid, x, base - 5, w, 4).rect(KEEP.rim, x, base - 5, w - 1, 1).rect(KEEP.dark, x + w - 1, base - 4, 1, 3);
  }
  p.outline(INK);
  p.each((_c, x, y) => { if (y === base - 1 && (x < cx - 17 || x >= cx + 17)) p.dot(INK, x, y); });

  // il miasma esce dallo squarcio e sale
  plume(p, cx + X(22), rim + 8, X(30));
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
