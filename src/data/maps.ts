import { WORLD } from '../core/save';
import { Grid, type Cell } from '../engine/grid';
import type { MapDef } from '../engine/maps';
import { WORLD_MAP } from './world';

/** Tutte le mappe del gioco. La prima è quella esterna. */
export const MAPS: MapDef[] = [
  { id: WORLD, name: 'Rovoscuro', rows: WORLD_MAP, warps: [] },
];
export const mapById = (id: string): MapDef | undefined => MAPS.find((map) => map.id === id);
/** Una posizione salvata vale se la sua mappa esiste ancora e ci si può stare. */
export const canStand = (id: string, cell: Cell): boolean => { const map = mapById(id); return !!map && new Grid(map.rows).isWalkable(cell); };

/** Casse e scaffali degli interni: casella e nome con cui si salvano. Sulla mappa esterna il nome è la casella stessa. */
export const SPOTS: Record<string, Readonly<Record<string, string>>> = {};
/** Il nome con cui i salvataggi ricordano una casella. */
export const spotName = (map: string, { x, y }: Cell): string => (map === WORLD ? `${x},${y}` : SPOTS[map]?.[`${x},${y}`] ?? `${map}:${x},${y}`);
/** Chi non dice dove sta è sulla mappa esterna. */
export const isOn = (map: string, thing: { map?: string }): boolean => (thing.map ?? WORLD) === map;
