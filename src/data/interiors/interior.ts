import type { Cell, Direction } from '../../engine/grid';
import type { MapDef } from '../../engine/maps';

/** Un interno e ciò che ci si trova dentro. `T15` collega porte e passaggi. */
export interface Interior {
  map: MapDef;
  /** Porta dell'edificio sulla mappa esterna. */
  door: Cell;
  /** Seconda casella di un portone doppio: porta nello stesso posto. */
  alsoDoor?: Cell;
  /** Voce di `session.opened` senza cui non si entra. */
  needs?: string;
  /** Dove si arriva entrando: la casella sopra la stuoia, rivolti in su. */
  entry: Cell;
  /** Stuoia d'uscita. */
  exit: Cell;
  /** Casse e scaffali: casella interna 'x,y' -> nome salvato di oggi, cioè la casella 'x,y' sulla mappa esterna. */
  spots: Readonly<Record<string, string>>;
  /** Persone, guardie e oggetti: nome -> casella e direzione. */
  people: Readonly<Record<string, { cell: Cell; facing?: Direction }>>;
}
