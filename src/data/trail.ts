import type { Cell } from '../engine/grid';
import type { MapDef } from '../engine/maps';

// Il sentiero dalla Porta di Pietra alla torre. Si sale da sud a nord. Simboli in docs/09-tecnica.md.
// Mappa minima: non è ancora in `MAPS`.

const ROWS: readonly string[] = [
  'TTTTTTTTTTTTTT',
  'TRRAAAAAAAARRT',
  'TRRAAAAAAAARRT',
  'TRRAAAAAAAARRT',
  'TRRAAAOAAAARRT',
  'TRR.!.,,..f.RT',
  'TRR...,,....RT',
  'TRRRRR,,RRRRRT',
  'TRRR..,,..RRRT',
  'TRRR..,,..RRRT',
  'TRRR..,,..RRRT',
  'TRRR.,,,,.RRRT',
  'TRR.!,,,,..RRT',
  'TRR..,,,,..RRT',
  'TRR..,,,,..RRT',
  'TTTTTT,,TTTTTT',
];

/** Dove si arriva dalla Porta di Pietra. */
export const TRAIL_ENTRY: Cell = { x: 6, y: 13 };
/** I quattro affiancati; la prima è `TRAIL_ENTRY`. */
export const TRAIL_PLACES: readonly [Cell, Cell, Cell, Cell] = [TRAIL_ENTRY, { x: 7, y: 13 }, { x: 5, y: 13 }, { x: 8, y: 13 }];
/** La torre vista da fuori, corpo basso compreso: x1, y1, x2, y2, estremi compresi. */
export const TRAIL_TOWER: { area: readonly [number, number, number, number]; door: Cell } = { area: [3, 1, 10, 4], door: { x: 6, y: 4 } };
/** Da questa riga in su si guarda la pagina. */
export const LIGHT_ROW: number = 7;
/** 'sentiero:x,y' -> testo. */
export const TRAIL_SIGNS: Readonly<Record<string, string>> = {
  'sentiero:4,12': 'TORRE DI BANDECUS. Pericolo: dieci su dieci, undici nei festivi. Si prega di non dare da mangiare alle piante. Nemmeno voi stessi.',
  'sentiero:4,5': 'SI RICEVE SOLO CON L\'ULTIMA PAGINA. Gli altri lascino un\'offerta e se stessi.',
};
export type CurioId = 'mantello' | 'insegna' | 'lancia' | 'amuleto' | 'zampa';
/** Gli oggetti sul bordo della strada, dal basso. */
export const CURIOS: readonly { id: CurioId; cell: Cell }[] = [
  { id: 'mantello', cell: { x: 4, y: 10 } }, { id: 'insegna', cell: { x: 9, y: 10 } }, { id: 'lancia', cell: { x: 4, y: 9 } },
  { id: 'amuleto', cell: { x: 9, y: 8 } }, { id: 'zampa', cell: { x: 4, y: 6 } },
];

const [x, y, x2, y2] = TRAIL_TOWER.area;
/** Il passaggio alla torre non c'è ancora. */
export const TRAIL: MapDef = {
  id: 'sentiero', name: 'Sentiero della Torre', rows: ROWS,
  warps: [6, 7].map((at) => ({ at: { x: at, y: 15 }, to: { map: 'mondo', cell: { x: 47, y: 13 }, facing: 'down' as const } })),
  look: { hill: true, roofs: [{ style: 'spire', x, y, w: x2 - x + 1, h: y2 - y + 1 }] },
};
