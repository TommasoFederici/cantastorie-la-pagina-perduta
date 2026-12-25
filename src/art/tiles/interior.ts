import type { TileKind } from '../../engine/grid';
import { noise, Pix, type Ramp } from '../pixels';
import { STEEL, WOOD } from '../shared';
import { mix, tint, type PropArt, type ShadeSpot, type Spot } from '../terrain';

// Interni degli edifici: pavimenti, pareti, tappeti e mobili.

/** Caselle che esistono solo dentro casa: si disegnano anche se la mappa non dice che pavimento ha. */
const OWN: ReadonlySet<TileKind> = new Set(['table', 'chair', 'hearth', 'coldHearth', 'barrel', 'bookcase', 'rug', 'doubleBed', 'counter', 'mannequin', 'spinningWheel', 'millstone', 'sarcophagus', 'candle', 'mirror', 'mat']);
/** Caselle che tengono il disegno di sempre anche in un interno. */
const OUTDOOR: ReadonlySet<TileKind> = new Set(['water', 'wheel', 'tree', 'planks', 'keep', 'tile', 'planter', 'hoard', 'dragon']);

/** Giunto o ombra, tono, tono chiaro, filo di luce. */
const FLOORS = {
  wood: { warm: ['#523a40', '#7d584a', '#8a6250', '#a87c5e'], cold: ['#352a42', '#4d4057', '#574860', '#6a5868'] },
  stone: { warm: ['#4d434e', '#695a60', '#7a6a69', '#8a7872'], cold: ['#2c273a', '#453f55', '#4c465c', '#5b556c'] },
  earth: { warm: ['#4d434e', '#5e5058', '#695a60', '#7a6a69'], cold: ['#3a3448', '#4d434e', '#5e5058', '#695a60'] },
} as const;

/** Disegna le caselle d'interno, e quasi tutte le altre se la mappa è una stanza. */
export function paintInterior({ kind, look, x, y, at, r, each }: Spot): boolean {
  const inside = look.ground && look.ground !== 'cave';
  if (!OWN.has(kind) && (!inside || OUTDOOR.has(kind))) return false;
  const mood = look.cold ? 'cold' : 'warm';
  if (kind === 'wall') {
    if (at(0, 1) === 'wall' || at(0, 1) === undefined) { each((_, __, a, b) => (a === 0 && at(-1, 0) !== 'wall') || (b === 0 && at(0, -1) !== 'wall') ? '#4a4458' : '#241f32'); return true; }
    const [dark, mid, light] = look.cold ? ['#4a4458', '#575168', '#625c73'] : ['#5c4048', '#8a6a5c', '#9c7a66'];
    r('#8f89a2', 0, 0, 16, 2); r(mid!, 0, 2, 16, 11); r(light!, 0, 2, 16, 2); r(dark!, 0, 13, 16, 3);
    return true;
  }
  const [gap, mid, light, edge] = FLOORS[look.ground === 'stone' || look.ground === 'earth' ? look.ground : 'wood'][mood];
  each((px, py) => {
    const row = Math.floor(py / 4); const v = py % 4;
    if (v === 3 || (px + (row % 3) * 11) % 32 === 0) return gap;
    return v === 0 ? edge : noise(Math.floor((px + (row % 3) * 11) / 32), row, 221) > 0.5 ? light : mid;
  });
  if (at(0, -1) === 'wall') r(look.cold ? '#241f32' : '#4a323c', 0, 0, 16, 2);
  if (kind === 'rug') {
    r('#84303f', 0, 0, 16, 16);
    for (const [dx, dy, a, b, w, h] of [[-1, 0, 1, 0, 1, 16], [1, 0, 14, 0, 1, 16], [0, -1, 0, 1, 16, 1], [0, 1, 0, 14, 16, 1]] as const) if (at(dx, dy) !== 'rug') r('#d0983f', a, b, w, h);
    if ((x + y) % 2) r('#a8464a', 6, 6, 4, 4);
  }
  if (kind === 'mat') { r('#7c6a48', 1, 3, 14, 11); r('#b8a070', 1, 3, 14, 10); for (let i = 0; i < 5; i += 1) r('#7c6a48', 2 + i * 3, 4, 1, 8); }
  return true;
}
export function shadeInterior({ p, x, y, kind, look }: ShadeSpot): boolean {
  const cx = x * 16 + 8; const cy = y * 16 + 14;
  if (kind === 'hearth') { tint(p, '#f2a541', 0.12, cx, cy + 8, 30, 20, (a, b) => (a + b) % 2 === 0); tint(p, '#f2a541', 0.14, cx, cy + 5, 17, 12); return true; }
  if (kind === 'candle') { tint(p, '#f2a541', 0.12, cx, cy, 20, 13); return true; }
  if (kind === 'rug' || kind === 'mat') return true;
  if (OWN.has(kind)) { for (let a = 1; a < 17; a += 1) { const c = p.get(x * 16 + a, y * 16 + 15); if (c) p.dot(mix(c, '#171128', 0.4), x * 16 + a, y * 16 + 15); } return true; }
  return !!look.ground && look.ground !== 'cave' && (kind === 'wall' || kind === 'floor');
}

export const INTERIOR_PROPS: Partial<Record<TileKind, PropArt>> = {
  table: { key: 'table', joined: true }, chair: { key: 'chair' }, hearth: { key: 'hearth', frames: 2, animate: 220 }, coldHearth: { key: 'cold-hearth' },
  barrel: { key: 'barrel' }, bookcase: { key: 'bookcase', frames: 3 }, doubleBed: { key: 'double-bed', wide: true }, counter: { key: 'counter', joined: true },
  mannequin: { key: 'mannequin' }, spinningWheel: { key: 'spinning-wheel' }, millstone: { key: 'millstone', wide: true }, sarcophagus: { key: 'sarcophagus', wide: true },
  candle: { key: 'candle', frames: 2, animate: 260 }, mirror: { key: 'mirror' },
};

const box = (w: number, h: number, [dark, mid, light]: Ramp, top = 4): Pix => new Pix(w, h).rect(mid, 1, 1, w - 2, h - 2).rect(light, 1, 1, w - 2, top).rect(dark, 1, h - 3, w - 2, 2);
/** Mobile componibile: solo, sinistra, mezzo, destra. */
const joined = (h: number, ramp: Ramp): Pix[] => [[true, true], [true, false], [false, false], [false, true]].map(([west, east]) => {
  const p = new Pix(16, h).rect(ramp[1], 0, 1, 16, h - 2).rect(ramp[2], 0, 1, 16, 5).rect(ramp[0], 0, 6, 16, 2).rect('#140e20', 0, 0, 16, 1).rect('#140e20', 0, h - 1, 16, 1);
  if (west) p.rect('#140e20', 0, 0, 1, h);
  if (east) p.rect('#140e20', 15, 0, 1, h);
  return p;
});
const hearth = (flame: number | undefined): Pix => {
  const p = box(16, 24, ['#4f495f', '#7d778f', '#a8a2ba']).rect('#1b1430', 4, 11, 8, 11);
  if (flame === undefined) p.rect('#4a4350', 5, 20, 6, 2).rect('#857a80', 6, 20, 2, 1);
  else p.poly('#c8402f', [[4, 22], [6 + flame, 13], [9, 16], [11 - flame, 14], [12, 22]]).rect('#f2a541', 6, 18, 4, 4).rect('#fbe9a0', 7, 20, 2, 2);
  return p.outline();
};
export function drawInteriorProps(): Record<string, Pix[]> {
  return {
    table: joined(16, WOOD), counter: joined(18, ['#33242e', '#5f4648', '#876458']),
    chair: [box(12, 16, WOOD, 7).outline()],
    hearth: [hearth(0), hearth(1)], 'cold-hearth': [hearth(undefined)],
    barrel: [new Pix(14, 18).ball(WOOD, 7, 9, 6, 8).rect('#4a4350', 1, 5, 12, 1).rect('#4a4350', 1, 12, 12, 1).outline()],
    bookcase: [0, 1, 2].map((n) => { const p = box(16, 28, WOOD, 2); for (let row = 0; row < 3; row += 1) for (let i = 0; i < 5; i += 1) p.rect(['#84303f', '#4a3a68', '#2f5744', '#d8cfc0'][Math.floor(noise(i, row, n) * 4)]!, 3 + i * 2, 4 + row * 7, 2, 5); return p.outline(); }),
    'double-bed': [box(32, 26, ['#8c2a3a', '#b04450', '#c8585a']).rect('#d8cfc0', 4, 3, 10, 6).rect('#d8cfc0', 18, 3, 10, 6).outline()],
    mannequin: [new Pix(14, 24).rect('#80594a', 6, 14, 2, 8).rect('#4b3340', 3, 21, 8, 2).ball(['#c4b498', '#d8cfc0', '#f8f2e4'], 7, 10, 5, 6).ellipse('#d8cfc0', 7, 3, 2, 2).outline()],
    'spinning-wheel': [new Pix(16, 20).ellipse('#80594a', 7, 9, 6, 6).ellipse('#4b3340', 7, 9, 4, 4).line('#a87c5e', [[1, 9], [13, 9]]).line('#a87c5e', [[7, 3], [7, 15]]).rect('#80594a', 2, 16, 12, 2).outline()],
    millstone: [new Pix(32, 22).ball(['#4f495f', '#7d778f', '#a8a2ba'], 16, 12, 14, 8).ellipse('#1b1430', 16, 10, 3, 2).outline()],
    sarcophagus: [box(32, 20, ['#4f495f', '#7d778f', '#a8a2ba'], 9).rect('#4f495f', 4, 5, 24, 1).outline()],
    candle: [0, 1].map((f) => new Pix(10, 16).rect('#f1e8d6', 3, 7, 4, 7).rect('#c4b498', 6, 8, 1, 6).rect('#f2a541', 4, 4 - f, 2, 3).dot('#fbe9a0', 4, 5).outline()),
    mirror: [new Pix(14, 24).ellipse('#d0983f', 7, 10, 6, 9).ellipse(STEEL[1], 7, 10, 4, 7).line(STEEL[2], [[5, 8], [8, 5]]).rect('#80594a', 3, 20, 8, 2).outline()],
  };
}
