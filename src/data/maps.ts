import { WORLD } from '../core/save';
import type { Footprint } from '../core/save';
import { Grid, type Cell } from '../engine/grid';
import type { MapDef, RoofStyle } from '../engine/maps';
import { CAVE, ENTRY } from './cave';
import { EAST } from './interiors/east';
import type { Interior } from './interiors/interior';
import { TOWER } from './interiors/tower';
import { WEST } from './interiors/west';
import { LANDSLIDE } from './village';
import { ORTICA_DOOR, ORTICA_MAP, WORLD_MAP } from './world';

export const INTERIORS: readonly Interior[] = [...WEST, ...EAST, ...TOWER];

type Area = readonly [x1: number, y1: number, x2: number, y2: number];
export interface Wing { style: RoofStyle; area: Area }
/** Gli edifici visti da fuori: tetto e ingombro, estremi compresi. In `area` c'è la porta, `parts` sono altri corpi. */
export const BUILDINGS: Readonly<Record<string, Wing & { parts?: readonly Wing[] }>> = {
  'casa-mercante': { style: 'tiles', area: [34, 15, 40, 20] },
  'casa-libri': { style: 'tiles', area: [56, 15, 63, 21] },
  'casa-segreti': { style: 'tiles', area: [34, 33, 40, 37] },
  'casa-cuscini': { style: 'tiles', area: [57, 32, 64, 37] },
  'casa-frutteto': { style: 'straw', area: [3, 24, 9, 28] },
  magazzino: { style: 'straw', area: [17, 38, 25, 43] },
  tintoria: { style: 'tiles', area: [70, 5, 76, 10] },
  sartoria: { style: 'tiles', area: [80, 4, 88, 9] },
  'casa-filatori': { style: 'tiles', area: [87, 14, 93, 18] },
  mulino: { style: 'slate', area: [76, 36, 84, 42] },
  caserma: { style: 'slate', area: [86, 37, 91, 42] },
  cripta: { style: 'slate', area: [14, 0, 20, 3] },
  ortica: { style: 'straw', area: [34, 54, 41, 60] },
  cantina: { style: 'straw', area: [33, 81, 39, 86] },
  // Il mastio col portone e le due serre.
  torre: { style: 'keep', area: [42, 1, 53, 6], parts: [{ style: 'glass', area: [33, 1, 41, 10] }, { style: 'glass', area: [54, 1, 62, 10] }] },
};
/** Per i salvataggi di quando gli interni stavano sulla mappa esterna. */
const wings = (id: string): readonly Wing[] => [BUILDINGS[id]!, ...(BUILDINGS[id]!.parts ?? [])];
export const FOOTPRINTS: readonly Footprint[] = INTERIORS.flatMap(({ map: { id }, door }) => wings(id).map(({ area }) => ({
  area, out: { x: door.x, y: door.y + 1 }, ...(id === ORTICA_MAP && { rest: { map: ORTICA_MAP, cell: ORTICA_DOOR } }),
})));

/** Tutte le mappe del gioco. La prima è quella esterna. */
export const MAPS: MapDef[] = [
  { id: WORLD, name: 'Rovoscuro', rows: WORLD_MAP,
    warps: [
      ...INTERIORS.flatMap(({ map: { id }, door, alsoDoor, needs, entry }) => [door, ...(alsoDoor ? [alsoDoor] : [])]
        .map((at) => ({ at, to: { map: id, cell: entry, facing: 'up' as const }, ...(needs && { needs }) }))),
      { at: LANDSLIDE, to: ENTRY, needs: 'porta-di-pietra' },
    ],
    look: { roofs: Object.keys(BUILDINGS).flatMap(wings).map(({ style, area: [x, y, x2, y2] }) => ({ style, x, y, w: x2 - x + 1, h: y2 - y + 1 })) } },
  ...INTERIORS.map(({ map }) => map),
  CAVE,
];
export const mapById = (id: string): MapDef | undefined => MAPS.find((map) => map.id === id);
/** Una posizione salvata vale se la sua mappa esiste ancora e ci si può stare. */
export const canStand = (id: string, cell: Cell): boolean => { const map = mapById(id); return !!map && new Grid(map.rows).isWalkable(cell); };

/** Casse e scaffali degli interni: casella e nome con cui si salvano. Sulla mappa esterna il nome è la casella stessa. */
const SPOTS: Readonly<Record<string, Readonly<Record<string, string>>>> = Object.fromEntries(INTERIORS.map(({ map, spots }) => [map.id, spots]));
/** Il nome con cui i salvataggi ricordano una casella. */
export const spotName = (map: string, { x, y }: Cell): string => (map === WORLD ? `${x},${y}` : SPOTS[map]?.[`${x},${y}`] ?? `${map}:${x},${y}`);
/** Chi non dice dove sta è sulla mappa esterna. */
export const isOn = (map: string, thing: { map?: string }): boolean => (thing.map ?? WORLD) === map;
