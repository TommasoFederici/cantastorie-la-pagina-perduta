import type { Ramp } from '../pixels';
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
const ROCK: Ramp = ['#2a2438', '#3a3448', '#4a4458'];
const violet = ([a, b, c]: Ramp): Ramp => [mix(a, '#3d2b58', 0.45), mix(b, '#3d2b58', 0.45), mix(c, '#5e437c', 0.45)];
const TOP: OpenTones = { ...MEADOW, soil: violet(MEADOW.soil), grass: violet(MEADOW.grass), tuft: '#5c5a70', tuftShade: '#241d38' };

/**
 * Colori del pixel (px, py) della mappa, solo con `look.hill`. Vale per terra, sentiero, erba alta, e sotto gli arredi e la torre.
 * Si chiama per ogni pixel: restituire oggetti già pronti. Provvisorio: verde in basso, viola in alto, passaggio a retino.
 */
export function hillTones(px: number, py: number, { h }: MapSize): OpenTones {
  const high = 1 - py / h + ((px + py) % 2 ? 0.05 : -0.05) + (blotch(px, py, 24, 501) - 0.5) * 0.3;
  return high > 0.5 ? TOP : MEADOW;
}

/**
 * Primo giro. Vero se la casella è finita: `world.ts` non ci disegna altro. La scarpata va disegnata su ogni mappa;
 * con `look.hill` si può prendere anche `path`, `ground` e così via, o lasciarli a `world.ts`, che usa `hillTones`.
 * `spot.at(dx, dy)` dà i vicini, undefined fuori mappa. Caselle dell'edificio e porta non passano di qui.
 */
export function paintHill({ kind, at, each }: Spot, _size: MapSize): boolean {
  if (kind !== 'cliff') return false;
  const face = at(0, 1) !== 'cliff'; const rim = at(0, -1) !== 'cliff';
  each((px, py, _a, b) => {
    if (rim && b < 2) return b ? '#6f6a80' : '#a8a2ba';
    const s = stones(px, py, 8, 502);
    const c = s.edge < 1.2 ? ROCK[0] : s.dy < -1.5 ? ROCK[2] : ROCK[1];
    return face && b > 11 ? mix(c, NIGHT, 0.4) : c;
  });
  return true;
}

/** Secondo giro, a terreno finito: ombre e bordi che cadono sulle caselle vicine, in coordinate della mappa intera. Si chiama su ogni casella; vero se non serve l'ombra di sempre. */
export function shadeHill({ p, x, y, kind, at }: ShadeSpot, _size: MapSize): boolean {
  if (kind !== 'cliff') return false;
  if (at(0, 1) !== 'cliff') for (let a = 0; a < 16; a += 1) for (let b = 16; b < 19; b += 1) { const c = p.get(x * 16 + a, y * 16 + b); if (c) p.dot(mix(c, NIGHT, 0.4), x * 16 + a, y * 16 + b); }
  return true;
}
