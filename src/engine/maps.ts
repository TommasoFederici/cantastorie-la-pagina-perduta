import { Grid, type Cell, type Direction } from './grid';

/** Una casella che porta altrove appena ci si mette piede. */
export interface Warp {
  at: Cell;
  to: { map: string; cell: Cell; facing: Direction };
  /** Voce di `session.opened` necessaria per passare. */
  needs?: string;
}
export type RoofStyle = 'straw' | 'tiles' | 'slate' | 'glass' | 'keep' | 'spire';
/** Ingombro di un edificio visto da fuori: le caselle di tetto e la porta. */
export interface Roof { style: RoofStyle; x: number; y: number; w: number; h: number }
/** Ciò che i simboli non dicono: materiali e atmosfera. */
export interface MapLook {
  /** Pavimento di un interno, o fondo di caverna. Se manca, si è all'aperto. */
  ground?: 'wood' | 'stone' | 'earth' | 'cave';
  /** Stanza abbandonata: colori freddi. */
  cold?: boolean;
  /** Collina della torre: i colori dell'aperto salgono dal verde al viola. */
  hill?: boolean;
  roofs?: readonly Roof[];
}
export interface MapDef {
  id: string;
  name: string;
  rows: readonly string[];
  warps: readonly Warp[];
  /** Visibilità ridotta attorno a chi guida. */
  dark?: boolean;
  look?: MapLook;
}

const same = (a: Cell, b: Cell): boolean => a.x === b.x && a.y === b.y;
export const warpAt = ({ warps }: MapDef, cell: Cell): Warp | undefined => warps.find(({ at }) => same(at, cell));

/** Errore se un passaggio porta fuori mappa, su un muro o a una mappa che non esiste. */
export function checkMaps(maps: readonly MapDef[]): string[] {
  const errors: string[] = [];
  const grids = new Map<string, Grid>();
  for (const { id, rows } of maps) {
    if (grids.has(id)) errors.push(`${id}: nome usato due volte`);
    try { grids.set(id, new Grid(rows)); } catch (error) { errors.push(`${id}: ${(error as Error).message}`); }
  }
  for (const map of maps) {
    const grid = grids.get(map.id);
    if (!grid) continue;
    for (const [i, { at, to, needs }] of map.warps.entries()) {
      const name = `${map.id} ${at.x},${at.y}`;
      if (map.warps.findIndex((other) => same(other.at, at)) !== i) errors.push(`${name}: due passaggi sulla stessa casella`);
      // Una porta chiusa si aprirà, e un passaggio con `needs` può liberarsi insieme alla sua condizione.
      if (!grid.isWalkable(at) && grid.at(at) !== 'lockedDoor' && !needs) errors.push(`${name}: non ci si può mettere piede`);
      const target = maps.find(({ id }) => id === to.map);
      if (!target) { errors.push(`${name}: porta a una mappa che non esiste, ${to.map}`); continue; }
      const where = `${name}: arriva in ${to.map} ${to.cell.x},${to.cell.y}`;
      const kind = grids.get(to.map)?.at(to.cell);
      if (!kind) errors.push(`${where}, fuori dalla mappa`);
      else if (!grids.get(to.map)!.isWalkable(to.cell)) errors.push(`${where}, che non è camminabile`);
      else if (warpAt(target, to.cell)) errors.push(`${where}, che è un altro passaggio`);
    }
  }
  return errors;
}
