import type { EncounterTable } from '../core/encounters';
import type { Cell } from '../core/grid';
import { WORLD } from '../core/save';
import { CAMP_MAP } from './camp';
import { BUILDINGS, INTERIORS, isOn, mapById } from './maps';
import { TRAIL } from './trail';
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
const OUTSIDE: readonly Zone[] = [
  { id: 'campo', name: 'Campo della Congrega', area: [cx, cy + 17, cx + 39, cy + CAMP_MAP.length - 1], levels: [1, 2], encounters: { arbusti: 100 } },
  { id: 'ponte', name: 'Ponte Rotto', area: [28, 43, 66, cy + 16], levels: [2, 3], encounters: { arbusti: 100 } },
  { id: 'cimitero', name: 'Cimitero Sveglio', area: [0, 0, 31, 21], levels: [7, 8], encounters: { arbusti: 50, nonMorti: 40 } },
  { id: 'frutteto', name: 'Frutteto Storto', area: [0, 22, 30, 49], levels: [4, 5], encounters: { arbusti: 80, ragni: 20 } },
  // Comprende il tratto di bosco oltre la Porta di Pietra.
  { id: 'piazza', name: 'Piazza del Pozzo', area: [31, 0, 66, 42], levels: [3, 4], encounters: { arbusti: 50, nonMorti: 40, ragni: 10 } },
  { id: 'tintorie', name: 'Filanda Scucita', area: [67, 0, 95, 30], levels: [5, 6], encounters: { arbusti: 100 } },
  { id: 'mulino', name: 'Mulino a Secco', area: [67, 31, 95, 49], levels: [6, 7], encounters: { nonMorti: 100 } },
  { id: TRAIL.id, name: TRAIL.name, map: TRAIL.id, area: [0, 0, TRAIL.rows[0]!.length - 1, TRAIL.rows.length - 1], levels: [10, 12] },
];
const holds = ({ x, y }: Cell) => ({ area: [x1, y1, x2, y2] }: Zone): boolean => x >= x1 && x <= x2 && y >= y1 && y <= y2;
/** Interni con erba alta, e chi ci si nasconde. */
const WILD: Readonly<Record<string, EncounterTable>> = { torre: { arbusti: 50, nonMorti: 40, ragni: 10 } };
/** Un interno è una zona sola, di norma senza erba, con i livelli del luogo in cui sta la sua porta. */
const INSIDE: readonly Zone[] = INTERIORS.map(({ map: { id, name, rows }, door }) => ({
  id, name, map: id, area: [0, 0, rows[0]!.length - 1, rows.length - 1], levels: OUTSIDE.find((zone) => isOn(BUILDINGS[id]!.map ?? WORLD, zone) && holds(door)(zone))!.levels, ...(WILD[id] && { encounters: WILD[id] }),
}));
export const ZONES: readonly Zone[] = [...OUTSIDE, ...INSIDE];

export const zoneAt = (cell: Cell, map: string = WORLD): Zone | undefined => ZONES.find((zone) => (zone.map ?? WORLD) === map && holds(cell)(zone));
/** Nome del luogo per il giocatore: la zona, altrimenti la mappa. */
export const placeName = (map: string, cell: Cell): string => zoneAt(cell, map)?.name ?? mapById(map)?.name ?? 'Rovoscuro';
