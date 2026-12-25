import type { Cell } from '../engine/grid';
import type { MapDef } from '../engine/maps';

// Il sentiero dalla Porta di Pietra alla torre. Si sale da sud a nord. Simboli in docs/09-tecnica.md.
// La strada è larga due caselle e sale a tornanti tra le scarpate `R`: è l'unico percorso.

const ROWS: readonly string[] = [
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
  'TTTTTTTTTTTTRRRRRRRRRRRRTTTTTTTTTT',
  'TTTTTTTTTTRRRAAAAAAAAARRRTTTTTTTTT',
  'TTTTTTTTTTRRRAAAAAAAAARRRTTTTTTTTT',
  'TTTTTTTTTRRRRAAAAAAAAARRRTTTTTTTTT',
  'TTTTTTTTTRTRRAAAAAAAAARRRTTTTTTTTT',
  'TTTTTTTTTRRRRAAAAAAAAARRRTTTTTTTTT',
  'TTTTTTTTTRRRRAAAAAAAAARRRTTTTTTTTT',
  'TTTTTTTTRRRRRAAAAAAAAARTRRTTTTTTTT',
  'TTTTTTTTTRRRRAAOAAAAAARRRRTTTTTTTT',
  'TTTTTTTTRR...!.,,......RRRTTTTTTTT',
  'TTTTTTTTRR.....,,..f...RRRTTTTTTTT',
  'TTTTTTTTRR.....,,......RTRTTTTTTTT',
  'TTTTTTTTTR.....,,......RRRTTTTTTTT',
  'TTTTTTTTRRRRRRR,,RRRRRRRRRTTTTTTTT',
  'TTTTTTTTRRRRRRR,,RRRRRRRRRTTTTTTTT',
  'TTTTTTTTRR.,,,,,,RRRRRRTRRTTTTTTTT',
  'TTTTTTTTRRR,,,,,,RRRRRRRRRTTTTTTTT',
  'TTTTTTTTRRR,,RRRRRRTRRRRRRTTTTTTTT',
  'TTTTTTTTRRR,,RRRRRRRRRRRRTTTTTTTTT',
  'TTTTTTTTRTR,,RRRRRRRRRRRRRTTTTTTTT',
  'TTTTTTTTRRR,,,,,,,,,,,,RRRTTTTTTTT',
  'TTTTTTTTRRR,,,,,,,,,,,,RRRTTTTTTTT',
  'TTTTTTTRRRRRRRRR.RRRR,,RRRRTTTTTTT',
  'TTTTTTTRTRRRRRRRRRRRR,,RTRRTTTTTTT',
  'TTTTTTTRRRRRRRRRR.RRR,,RRRRTTTTTTT',
  'TTTTTTTRRR,,,,,,,,,,,,,RRRRTTTTTTT',
  'TTTTTTTRRR,,,,,,,,,,,,,RRRRTTTTTTT',
  'TTTTTTRRRR,,RRRRRRRRRRRRRRRTTTTTTT',
  'TTTTTTRTRR,,RRRRRRRRRRRRTRRTTTTTTT',
  'TTTTTTRRRR,,RRRRRRRRRRRRRRRTTTTTTT',
  'TTTTTTRRR.,,,,,,,,,,,,,,RRRTTTTTTT',
  'TTTTTTRRRR,,,,,,,,,,,,,,RRRTTTTTTT',
  'TTTTTTRRRRRRRRRRRRRRRR,,RRRRTTTTTT',
  'TTTTTTRRRRRRRRRRRRRRRR,,RTRRTTTTTT',
  'TTTTTTRRRRRRTRRRRRRRRR,,RRRRTTTTTT',
  'TTTTTTRRRTRRRRR,,,,,,,,,.RRRTTTTTT',
  'TTTTTTRRRRRRRRR,,,,,,,,,RRTRRTTTTT',
  'TTTTTTRRRRRRRRR,,RRRRRRRRRRRRTTTTT',
  'TTTTTTTTRRRRTRR,,RRRRRRRRRTTTTTTTT',
  'TTTTTTTTRRRRR!.,,..RRTRRRRTTTTTTTT',
  'TTTTTTTTTRRTR..,,..RRRRRTTTTTTTTTT',
  'TTTTTTTTTRRRR..,,..RTRRRTTTTTTTTTT',
  'TTTTTTTTTTTTTTT,,TTTTTTTTTTTTTTTTT',
  'TTTTTTTTTTTTTTT,,TTTTTTTTTTTTTTTTT',
  'TTTTTTTTTTTTTTT,,TTTTTTTTTTTTTTTTT',
];

/** Dove si arriva dalla Porta di Pietra. */
export const TRAIL_ENTRY: Cell = { x: 15, y: 41 };
/** I quattro affiancati; la prima è `TRAIL_ENTRY`. */
export const TRAIL_PLACES: readonly [Cell, Cell, Cell, Cell] = [TRAIL_ENTRY, { x: 16, y: 41 }, { x: 14, y: 41 }, { x: 17, y: 41 }];
/** La torre vista da fuori, corpo basso compreso: x1, y1, x2, y2, estremi compresi. */
export const TRAIL_TOWER: { area: readonly [number, number, number, number]; door: Cell } = { area: [13, 2, 21, 9], door: { x: 15, y: 9 } };
/** Da questa riga in su si guarda la pagina. */
export const LIGHT_ROW: number = 15;
/** 'sentiero:x,y' -> testo. */
export const TRAIL_SIGNS: Readonly<Record<string, string>> = {
  'sentiero:13,40': 'TORRE DI BANDECUS. Pericolo: dieci su dieci, undici nei festivi. Si prega di non dare da mangiare alle piante. Nemmeno voi stessi.',
  'sentiero:13,10': 'SI RICEVE SOLO CON L\'ULTIMA PAGINA. Gli altri lascino un\'offerta e se stessi.',
};
export type CurioId = 'mantello' | 'insegna' | 'lancia' | 'amuleto' | 'zampa';
/** Gli oggetti sul bordo della strada, dal basso. */
export const CURIOS: readonly { id: CurioId; cell: Cell }[] = [
  { id: 'mantello', cell: { x: 24, y: 36 } }, { id: 'insegna', cell: { x: 9, y: 31 } }, { id: 'lancia', cell: { x: 17, y: 25 } },
  { id: 'amuleto', cell: { x: 16, y: 23 } }, { id: 'zampa', cell: { x: 10, y: 16 } },
];

const [x, y, x2, y2] = TRAIL_TOWER.area;
/** Qui c'è solo il ritorno: il passaggio alla torre lo aggiunge `maps.ts`, insieme alle altre porte. */
export const TRAIL: MapDef = {
  id: 'sentiero', name: 'Sentiero della Torre', rows: ROWS,
  warps: [15, 16].map((at) => ({ at: { x: at, y: 45 }, to: { map: 'mondo', cell: { x: 47, y: 13 }, facing: 'down' as const } })),
  look: { hill: true, roofs: [{ style: 'spire', x, y, w: x2 - x + 1, h: y2 - y + 1 }] },
};
