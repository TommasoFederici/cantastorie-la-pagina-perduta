import { noise, type Ramp } from '../pixels';
import { blotch, mix, stones, type ShadeSpot, type Spot } from '../terrain';

// La collina della torre: scarpate `R`, e i colori del terreno aperto quando la mappa ha `look.hill`.

/** Misure della mappa in pixel: servono a sapere quanto si è saliti. */
export interface MapSize { w: number; h: number }
/** Colori del terreno aperto. Le rampe vanno da scuro a chiaro. */
export interface OpenTones {
  soil: Ramp;
  /** Ciuffi, e la loro ombra. */
  tuft: string; tuftShade: string;
  /** Orlo del sentiero, terra battuta e ciottoli. */
  pathEdge: string; path: Ramp; pebble: Ramp;
  /** Fondo dell'erba alta. */
  grass: Ramp;
}
/** I colori di tutte le altre mappe: non cambiarli. */
export const MEADOW: OpenTones = {
  soil: ['#273a3c', '#304a44', '#3b5a4a'], tuft: '#4d7050', tuftShade: '#223336',
  pathEdge: '#4d434e', path: ['#695a60', '#7a6a69', '#8a7872'], pebble: ['#5e5058', '#8d8088', '#a89a9c'],
  grass: ['#23443a', '#2c5540', '#3a6a3e'],
};

const NIGHT = '#171128';
const MIASMA = '#7fb03a';

/** Scalini di colore dal villaggio (0) alla cima. */
const STEPS = 7;
const levels = <T>(make: (t: number) => T): T[] => Array.from({ length: STEPS }, (_, i) => make(i / (STEPS - 1)));
/** Due rampe fuse: in basso `low`, in cima `top`. */
const climb = (low: Ramp, top: Ramp, t: number): Ramp => [mix(low[0], top[0], t), mix(low[1], top[1], t), mix(low[2], top[2], t)];

const OPEN: OpenTones[] = levels((t) => (t === 0 ? MEADOW : {
  soil: climb(MEADOW.soil, ['#2b2142', '#3a2d55', '#4a3a68'], t),
  grass: climb(MEADOW.grass, ['#2b2142', '#3d2b58', '#55407a'], t),
  tuft: mix(MEADOW.tuft, '#76629e', t), tuftShade: mix(MEADOW.tuftShade, '#231a38', t),
  // La strada cambia poco: deve staccare dal terreno fino in cima.
  pathEdge: mix(MEADOW.pathEdge, '#4a3a5e', t),
  path: climb(MEADOW.path, ['#6e5c74', '#7f6c84', '#8f7c92'], t),
  pebble: climb(MEADOW.pebble, ['#5e5070', '#928aa8', '#aca4be'], t),
}));
/** Gli stessi, visti attraverso il miasma. */
const HAZY: OpenTones[] = OPEN.map((o) => {
  const veil = (c: string, k = 0.19) => mix(c, MIASMA, k);
  const ramp = ([a, b, c]: Ramp, k?: number): Ramp => [veil(a, k), veil(b, k), veil(c, k)];
  return { soil: ramp(o.soil), grass: ramp(o.grass), tuft: veil(o.tuft), tuftShade: veil(o.tuftShade), pathEdge: veil(o.pathEdge, 0.1), path: ramp(o.path, 0.07), pebble: ramp(o.pebble, 0.07) };
});

/** Pareti della scarpata: stessi scalini del terreno. */
const WALL = levels((t) => ({
  /** Ciglio erboso: ombra, base, filo di luce. */
  lip: climb(['#4d7a48', '#6f9a4c', '#a8c070'], ['#5e437c', '#8a65a4', '#c0b0d8'], t),
  rock: climb(['#2c2a3a', '#4a4452', '#655c66'], ['#271f3c', '#423660', '#5c4e7c'], t),
  earth: climb(['#3a2a36', '#5c4448', '#7a5a50'], ['#33223f', '#513a5e', '#6c507a'], t),
}));

/** Quanto si è saliti, a scalini: il passaggio da uno all'altro è a retino, con il confine mosso. */
function step(px: number, py: number, h: number): number {
  const v = (1 - py / h) * (STEPS - 1) + (blotch(px, py, 24, 501) - 0.5) * 0.9;
  const base = Math.floor(v);
  return Math.max(0, Math.min(STEPS - 1, base + (v - base > ((px + py) % 2 ? 0.65 : 0.35) ? 1 : 0)));
}
/** Banchi di miasma a retino: assenti in basso, sempre più larghi e fitti salendo. */
function hazy(px: number, py: number, h: number): boolean {
  const high = 1 - py / h;
  if (high < 0.2) return false;
  const m = blotch(px + py * 0.3, py * 2.4, 34, 503) * 0.75 + blotch(px, py * 2, 13, 504) * 0.25 + (high - 0.55) * 0.42;
  return m > 0.66 ? (px + py) % 2 === 0 : m > 0.57 && px % 2 === 0 && py % 2 === 0;
}

/**
 * Colori del pixel (px, py) della mappa, solo con `look.hill`. Vale per terra, sentiero, erba alta, e sotto gli arredi e la torre.
 * Si chiama per ogni pixel: restituisce oggetti già pronti. Verde del villaggio in basso, viola in cima.
 */
export function hillTones(px: number, py: number, { h }: MapSize): OpenTones {
  return (hazy(px, py, h) ? HAZY : OPEN)[step(px, py, h)]!;
}

/** Vero dove la scarpata finisce. Il fuori mappa la continua. */
const open = (at: Spot['at'], dx: number, dy: number): boolean => { const k = at(dx, dy); return k !== undefined && k !== 'cliff'; };

/**
 * Primo giro. Vero se la casella è finita: `world.ts` non ci disegna altro. Solo la scarpata: il resto usa `hillTones`.
 * In alto il ciglio erboso (se a nord non c'è scarpata), in mezzo roccia e terra, in basso il piede in ombra.
 */
export function paintHill({ kind, x, y, at, each }: Spot, size: MapSize): boolean {
  if (kind !== 'cliff') return false;
  const rim = open(at, 0, -1); const foot = open(at, 0, 1);
  const west = open(at, -1, 0); const east = open(at, 1, 0);
  each((px, py, a, b) => {
    // Spigoli tondi: fuori dalla curva si vede il terreno.
    const cornerA = west && a < 5 ? 5 - a : east && a > 10 ? a - 10 : 0;
    const cornerB = rim && b < 5 ? 5 - b : foot && b > 10 ? b - 10 : 0;
    if (cornerA && cornerB && Math.hypot(cornerA, cornerB) > 5.3) return hillTones(px, py, size).soil[1];

    const { lip, rock, earth } = WALL[step(px, py, size.h)]!;
    // Il bordo dell'erba pende in modo irregolare.
    const fringe = 3 + Math.floor(blotch(px, 0, 5, 505 + y) * 3) + (noise(px, y, 506) > 0.82 ? 2 : 0);
    if (rim && b <= fringe) {
      if (b === 0 || (b === 1 && noise(px >> 1, y, 507) > 0.6)) return lip[2];
      return b >= fringe - 1 || noise(px, py, 508) > 0.86 ? lip[0] : lip[1];
    }

    // Roccia a blocchi alti, con strati di terra che la attraversano.
    const warp = (blotch(px, py, 11, 509) - 0.5) * 5;
    const s = stones(px + warp, py * 0.6, 7, 502);
    const soft = blotch(px, py * 3.2 + warp * 3, 21, 510);
    let c: string;
    if (soft > 0.6) c = noise(px >> 2, py, 511) > 0.8 ? earth[0] : soft > 0.72 && noise(px, py, 512) > 0.9 ? earth[2] : earth[1];
    else c = s.edge < 1 ? rock[0] : s.dy < -1.1 ? rock[2] : s.id > 0.78 ? mix(rock[1], rock[0], 0.5) : rock[1];
    // Cenge: un filo d'erba che interrompe le pareti alte.
    const ledge = blotch(px, py * 4, 12, 513);
    if (ledge > 0.77 && b > 6) c = ledge > 0.82 ? lip[0] : lip[1];
    else if (ledge > 0.68 && b > 6 && blotch(px, (py - 2) * 4, 12, 513) > 0.77) c = rock[0];

    // Fianchi: in luce quello a ovest, in ombra quello a est.
    // Sul bordo della mappa gli alberi stanno in alto: da quella parte l'erba del ciglio, dall'altra il piede in ombra.
    const treeWest = at(-1, 0) === 'tree'; const treeEast = at(1, 0) === 'tree';
    const toTree = treeWest ? a : treeEast ? 15 - a : 99;
    const hang = 3 + Math.floor(blotch(py, 0, 5, 514 + x) * 3) + (noise(py, x, 515) > 0.82 ? 2 : 0);
    if (toTree <= hang) return toTree === 0 ? lip[2] : toTree >= hang - 1 || noise(px, py, 508) > 0.86 ? lip[0] : lip[1];
    if (toTree <= hang + 2) c = mix(c, NIGHT, toTree <= hang + 1 ? 0.55 : 0.25);
    const fromFoot = treeWest && east ? 15 - a : treeEast && west ? a : 99;
    if (fromFoot < 5) c = mix(c, NIGHT, fromFoot < 2 ? 0.55 : fromFoot < 4 || (px + py) % 2 ? 0.3 : 0.1);
    if (west && !treeWest && a < 3 && !treeEast) c = a === 0 ? mix(rock[0], NIGHT, 0.35) : mix(rock[2], '#a8a2ba', a === 1 ? 0.3 : 0);
    if (east && !treeEast && !treeWest && a > 11) c = a === 15 ? mix(rock[0], NIGHT, 0.6) : mix(c, NIGHT, a > 12 || (px + py) % 2 ? 0.4 : 0);
    // Ombra sotto il ciglio, e piede della parete.
    if (rim && b <= fringe + 2) c = mix(c, NIGHT, b <= fringe + 1 ? 0.55 : 0.25);
    if (foot && b >= 9) c = mix(c, NIGHT, b >= 13 ? 0.6 : b >= 11 ? 0.38 : (px + py) % 2 ? 0.3 : 0.1);
    return hazy(px, py, size.h) && b > 7 ? mix(c, MIASMA, 0.16) : c;
  });
  return true;
}

/** Secondo giro, a terreno finito: ombre e bordi che cadono sulle caselle vicine, in coordinate della mappa intera. Si chiama su ogni casella; vero se non serve l'ombra di sempre. */
export function shadeHill({ p, x, y, kind, at }: ShadeSpot, size: MapSize): boolean {
  if (kind !== 'cliff') return false;
  const ox = x * 16; const oy = y * 16;
  const shade = (px: number, py: number, t: number) => { const c = p.get(px, py); if (c) p.dot(mix(c, NIGHT, t), px, py); };
  if (open(at, 0, 1)) { // ombra ai piedi, e qualche sasso caduto
    for (let a = 0; a < 16; a += 1) for (let b = 16; b < 22; b += 1) if (b < 20 || (a + b) % 2) shade(ox + a, oy + b, b < 18 ? 0.45 : 0.28);
    if (at(0, 1) === 'ground' && noise(x, y, 520) > 0.55) {
      const a = 2 + Math.floor(noise(x, y, 521) * 10); const b = 18 + Math.floor(noise(x, y, 522) * 3);
      const { rock } = WALL[step(ox + a, oy + b, size.h)]!;
      p.rect(rock[1], ox + a, oy + b, 3, 2).rect(rock[2], ox + a, oy + b, 2, 1).rect(rock[0], ox + a, oy + b + 2, 4, 1).dot(rock[2], ox + a + 5, oy + b + 1);
    }
  }
  if (open(at, 1, 0)) for (let b = 4; b < 16; b += 1) for (let a = 16; a < 20; a += 1) if (a < 18 || (a + b) % 2) shade(ox + a, oy + b, 0.35);
  if (at(0, -1) === 'ground' || at(0, -1) === 'tallGrass') for (let a = 1; a < 15; a += 1) { // fili d'erba oltre il ciglio
    if (noise(ox + a, y, 523) < 0.7) continue;
    const { lip } = WALL[step(ox + a, oy, size.h)]!;
    p.rect(noise(ox + a, y, 524) > 0.5 ? lip[1] : lip[0], ox + a, oy - (noise(ox + a, y, 525) > 0.6 ? 2 : 1), 1, 2);
  }
  return true;
}
