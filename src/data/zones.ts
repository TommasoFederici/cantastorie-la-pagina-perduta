import type { EncounterTable } from '../core/encounters';
import type { Cell } from '../core/grid';
import { WORLD } from '../core/save';
import { mapById } from './maps';
import { CAMP_OFFSET } from './world';

export interface Zone {
  id: string; name: string;
  /** Mappa in cui si trova; se manca, quella esterna. */
  map?: string;
  /** Rettangolo in caselle, estremi compresi. */
  area: readonly [x1: number, y1: number, x2: number, y2: number];
  levels: readonly [min: number, max: number];
  /** Assente dove l'erba è sicura. */
  encounters?: EncounterTable;
}

const { x: cx, y: cy } = CAMP_OFFSET;
// Vale la prima zona che contiene la casella. Le quote sono in docs/06-mappa.md: chi manca lascia la sua agli altri.
export const ZONES: readonly Zone[] = [
  { id: 'ortica', name: 'Casa di Nonna Ortica', area: [cx + 6, cy + 4, cx + 13, cy + 10], levels: [3, 3] },
  { id: 'campo', name: 'Campo della Congrega', area: [cx, cy + 17, cx + 39, cy + 49], levels: [1, 2], encounters: { arbusti: 100 } },
  { id: 'ponte', name: 'Ponte Rotto', area: [28, 43, 66, cy + 16], levels: [2, 3], encounters: { arbusti: 100 } },
  { id: 'cimitero', name: 'Cimitero a Terrazze', area: [0, 0, 31, 21], levels: [7, 8], encounters: { arbusti: 50, nonMorti: 40 } },
  { id: 'frutteto', name: 'Frutteto Storto', area: [0, 22, 30, 49], levels: [4, 5], encounters: { arbusti: 80, ragni: 20 } },
  { id: 'piazza', name: 'Piazza del Pozzo', area: [31, 11, 66, 42], levels: [3, 4], encounters: { arbusti: 50, nonMorti: 40, ragni: 10 } },
  { id: 'tintorie', name: 'Filanda', area: [67, 0, 95, 30], levels: [5, 6], encounters: { arbusti: 100 } },
  { id: 'mulino', name: 'Mulino Sommerso', area: [67, 31, 95, 49], levels: [6, 7], encounters: { nonMorti: 100 } },
  { id: 'torre', name: 'Torre di Bandecus', area: [31, 0, 66, 10], levels: [10, 12], encounters: { arbusti: 50, nonMorti: 40, ragni: 10 } },
];

export const zoneAt = ({ x, y }: Cell, map: string = WORLD): Zone | undefined =>
  ZONES.find(({ map: where = WORLD, area: [x1, y1, x2, y2] }) => where === map && x >= x1 && x <= x2 && y >= y1 && y <= y2);
/** Nome del luogo per il giocatore: la zona, altrimenti la mappa. */
export const placeName = (map: string, cell: Cell): string => zoneAt(cell, map)?.name ?? mapById(map)?.name ?? 'Rovoscuro';
