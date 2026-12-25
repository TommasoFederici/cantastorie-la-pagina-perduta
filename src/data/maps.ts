import { WORLD } from '../core/save';
import type { Footprint } from '../core/save';
import { Grid, type Cell } from '../engine/grid';
import type { MapDef, Roof, RoofStyle, Warp } from '../engine/maps';
import { CAVE, ENTRY } from './cave';
import { EAST } from './interiors/east';
import type { Interior } from './interiors/interior';
import { TOWER } from './interiors/tower';
import { WEST } from './interiors/west';
import { TRAIL, TRAIL_ENTRY, TRAIL_TOWER } from './trail';
import { LANDSLIDE, TRAIL_WAY } from './village';
import { ORTICA_DOOR, ORTICA_MAP, WORLD_MAP } from './world';

export const INTERIORS: readonly Interior[] = [...WEST, ...EAST, ...TOWER];

/** Chi non dice dove sta è sulla mappa esterna. */
export const isOn = (map: string, thing: { map?: string }): boolean => (thing.map ?? WORLD) === map;

type Area = readonly [x1: number, y1: number, x2: number, y2: number];
/** Gli edifici visti da fuori: tetto e ingombro, estremi compresi. In `area` c'è la porta, `map` è la mappa in cui si vede, se non è quella esterna. */
export const BUILDINGS: Readonly<Record<string, { style: RoofStyle; area: Area; map?: string }>> = {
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
  torre: { style: 'spire', area: TRAIL_TOWER.area, map: TRAIL.id },
};
/** Le porte che si vedono su una mappa, e dove portano. */
const doorsOn = (where: string): Warp[] => INTERIORS.filter(({ map: { id } }) => isOn(where, BUILDINGS[id]!)).flatMap(({ map: { id }, door, alsoDoor, needs, entry }) => [door, ...(alsoDoor ? [alsoDoor] : [])]
  .map((at) => ({ at, to: { map: id, cell: entry, facing: 'up' as const }, ...(needs && { needs }) })));
const roofsOn = (where: string): Roof[] => Object.values(BUILDINGS).filter((building) => isOn(where, building))
  .map(({ style, area: [x, y, x2, y2] }) => ({ style, x, y, w: x2 - x + 1, h: y2 - y + 1 }));

/** Per i salvataggi: chi era dentro un edificio quando gli interni stavano sulla mappa esterna, e chi era alla torre quando stava lì anche lei. */
export const FOOTPRINTS: readonly Footprint[] = [
  ...INTERIORS.filter(({ map: { id } }) => isOn(WORLD, BUILDINGS[id]!)).map(({ map: { id }, door }) => ({
    area: BUILDINGS[id]!.area, out: { x: door.x, y: door.y + 1 }, ...(id === ORTICA_MAP && { rest: { map: ORTICA_MAP, cell: ORTICA_DOOR } }),
  })),
  // Il vecchio cortile, tetti compresi: ora è bosco. Si riparte da dove riporta il sentiero, davanti alla Porta di Pietra.
  { area: [31, 0, 66, 10], out: TRAIL.warps[0]!.to.cell, always: true },
];

/** Tutte le mappe del gioco. La prima è quella esterna. */
export const MAPS: MapDef[] = [
  { id: WORLD, name: 'Rovoscuro', rows: WORLD_MAP,
    warps: [
      ...doorsOn(WORLD),
      ...TRAIL_WAY.map((at) => ({ at, to: { map: TRAIL.id, cell: TRAIL_ENTRY, facing: 'up' as const } })),
      { at: LANDSLIDE, to: ENTRY, needs: 'porta-di-pietra' },
    ],
    look: { roofs: roofsOn(WORLD) } },
  ...INTERIORS.map(({ map }) => map),
  CAVE,
  { ...TRAIL, warps: [...TRAIL.warps, ...doorsOn(TRAIL.id)] },
];
export const mapById = (id: string): MapDef | undefined => MAPS.find((map) => map.id === id);
/** Una posizione salvata vale se la sua mappa esiste ancora e ci si può stare. */
export const canStand = (id: string, cell: Cell): boolean => { const map = mapById(id); return !!map && new Grid(map.rows).isWalkable(cell); };

/** Casse e scaffali degli interni: casella e nome con cui si salvano. Sulla mappa esterna il nome è la casella stessa. */
const SPOTS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  ...Object.fromEntries(INTERIORS.map(({ map, spots }) => [map.id, spots])),
  // Il falò è quello che stava nel cortile: una veglia già fatta resta fatta.
  [TRAIL.id]: { '19,11': '51,9' },
};
/** Il nome con cui i salvataggi ricordano una casella. */
export const spotName = (map: string, { x, y }: Cell): string => (map === WORLD ? `${x},${y}` : SPOTS[map]?.[`${x},${y}`] ?? `${map}:${x},${y}`);

