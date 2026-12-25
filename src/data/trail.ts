import type { Cell } from '../engine/grid';
import type { MapDef } from '../engine/maps';

// Il sentiero dalla Porta di Pietra alla torre. Si sale da sud a nord. Simboli in docs/09-tecnica.md.
// La strada sale a curve tra le scarpate `R`, larga da due a cinque caselle: è l'unico percorso.

const ROWS: readonly string[] = [
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
  'TTTTTTTTTTTRAAAAAAARTTTTTTTTTTTTTT',
  'TTTTTTTTTTRRAAAAAAARRTTTTTTTTTTTTT',
  'TTTTTTTTTTRRAAAAAAARTTTTTTTTTTTTTT',
  'TTTTTTTTTTRRAAAAAAARTTTTTTTTTTTTTT',
  'TTTTTTTTTTRRAAAAAAARRTTTTTTTTTTTTT',
  'TTTTTTTTTTRRAAAAAAARTTTTTTTTTTTTTT',
  'TTTTTTTTTTRRAAAAAAARRTTTTTTTTTTTTT',
  'TTTTTTTTTTRRAAAAAAARRTTTTTTTTTTTTT',
  'TTTTTTTTTTRRAAAAAAARRTTTTTTTTTTTTT',
  'TTTTTTTTTTRRAAAAAAARTTTTTTTTTTTTTT',
  'TTTTTTTTTRRRAAAAAAARRRRTTTTTTTTTTT',
  'TTTTTTTTRRRRAAAOAAARRRRRRTTTTTTTTT',
  'TTTTTTRRRR...!.,,......RRRRTTTTTTT',
  'TTTTTRRR.......,,....f..RRRTTTTTTT',
  'TTTTTRRRR.....,,,,,...RRRRRTTTTTTT',
  'TTTTTRRTRRR....,,,,,,,RRRTRTTTTTTT',
  'TTTTTTRRRRRRRRRRR,,,,,,.RRRTTTTTTT',
  'TTTTTTTTRRRRRRRRRRRR,,,RRRTTTTTTTT',
  'TTTTTTTTTRRRRR,,,RRRR,,RRRTTTTTTTT',
  'TTTTTTTTTRRR,,,,,,,,,,,,RRTTTTTTTT',
  'TTTTTTTTTRR.,,,,,,,,,,,,RRTTTTTTTT',
  'TTTTTTTTRRR,,,R.R,,,,,RRRTTTTTTTTT',
  'TTTTRRRRR,,,,RRRRRRRRRRRRTTTTTTTTT',
  'TTTTRRRR,,,,,RRRRRRRRRRRTTTTTTTTTT',
  'TTTTRR.,,,,RRRRRRTRRRRRTTTTTTTTTTT',
  'TTTTRRR,,,,RRTRRRRRTTTTTTTTTTTTTTT',
  'TTTTRRR,,,,.RRRRRRRTTTTTTTTTTTTTTT',
  'TTTTRR.,,,,,..RRRRRRRTRRRTTTTTTTTT',
  'TTTTRRRRR,,,,,,,,,RRRRRRRRTTTTTTTT',
  'TTTTTRRRRRR,,,,,,,,,RTRRTRTTTTTTTT',
  'TTTTTRRRRRRRRRRR,,,,,,,,RRTTTTTTTT',
  'TTTTTTTTRRRRRRRRRR,,,,,,,RRRTTTTTT',
  'TTTTTTTTTTRRTRRRRRRRRR,,,,RRRTTTTT',
  'TTTTTTTTTTTTTTTRRRRRRR,,,,.RRTTTTT',
  'TTTTTTTTTTTTTTTRRRTRR.,,,,.RRTTTTT',
  'TTTTTTTTTTTTTTTRRRRR,,,,,,RRRTTTTT',
  'TTTTTTTTTTTTTRRRR,,,,,,,RRRRTTTTTT',
  'TTTTTTTTTTTRRRRR,,,,,,RRRRRRTTTTTT',
  'TTTTTTTTTTTRR..,,,,RRRRRRRRTTTTTTT',
  'TTTTTTTTTTRRR!.,,,.RRRRRRTTTTTTTTT',
  'TTTTTTTTTRRR...,,..RRRRRTTTTTTTTTT',
  'TTTTTTTTTRRRR..,,..RRRRTTTTTTTTTTT',
  'TTTTTTTTTTTTTTT,,TTTTTTTTTTTTTTTTT',
  'TTTTTTTTTTTTTTT,,TTTTTTTTTTTTTTTTT',
  'TTTTTTTTTTTTTTT,,TTTTTTTTTTTTTTTTT',
];

/** Dove si arriva dalla Porta di Pietra. */
export const TRAIL_ENTRY: Cell = { x: 15, y: 41 };
/** I quattro affiancati; la prima è `TRAIL_ENTRY`. */
export const TRAIL_PLACES: readonly [Cell, Cell, Cell, Cell] = [TRAIL_ENTRY, { x: 16, y: 41 }, { x: 14, y: 41 }, { x: 17, y: 41 }];
/** La torre vista da fuori: x1, y1, x2, y2, estremi compresi. */
export const TRAIL_TOWER: { area: readonly [number, number, number, number]; door: Cell } = { area: [12, 1, 18, 12], door: { x: 15, y: 12 } };
/** Da questa riga in su si guarda la pagina. */
export const LIGHT_ROW: number = 18;
/** 'sentiero:x,y' -> testo. */
export const TRAIL_SIGNS: Readonly<Record<string, string>> = {
  'sentiero:13,40': 'TORRE DI BANDECUS. Pericolo: dieci su dieci, undici nei festivi. Si prega di non dare da mangiare alle piante. Nemmeno voi stessi.',
  'sentiero:13,13': 'SI RICEVE SOLO CON L\'ULTIMA PAGINA. Gli altri lascino un\'offerta e se stessi.',
};
export type CurioId = 'mantello' | 'insegna' | 'lancia' | 'amuleto' | 'zampa';
/** Gli oggetti sul bordo della strada, dal basso. */
export const CURIOS: readonly { id: CurioId; cell: Cell }[] = [
  { id: 'mantello', cell: { x: 26, y: 35 } }, { id: 'insegna', cell: { x: 13, y: 28 } }, { id: 'lancia', cell: { x: 6, y: 25 } },
  { id: 'amuleto', cell: { x: 15, y: 22 } }, { id: 'zampa', cell: { x: 23, y: 17 } },
];

const [x, y, x2, y2] = TRAIL_TOWER.area;
/** Qui c'è solo il ritorno: il passaggio alla torre lo aggiunge `maps.ts`, insieme alle altre porte. */
export const TRAIL: MapDef = {
  id: 'sentiero', name: 'Sentiero della Torre', rows: ROWS,
  warps: [15, 16].map((at) => ({ at: { x: at, y: 45 }, to: { map: 'mondo', cell: { x: 47, y: 13 }, facing: 'down' as const } })),
  look: { hill: true, roofs: [{ style: 'spire', x, y, w: x2 - x + 1, h: y2 - y + 1 }] },
};
