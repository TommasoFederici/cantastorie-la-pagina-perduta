import type { Cell } from '../core/grid';
import { TRAIL_TOWER } from './trail';
import { DRAGON, GATE } from './village';
import { PRISONS } from './world';

// Le brevi scene senza parole. Si saltano tutte con A o B.

/** Un'inquadratura: dove arriva, in quanto tempo, e quanto ci resta. */
export interface Shot {
  /** Casella al centro, anche a metà tra due; senza, il gruppo. */
  to?: Cell;
  zoom?: number;
  /** Durata del movimento, in millisecondi; 0 è uno stacco. */
  ms: number;
  hold?: number;
  /** Dal nero o verso il nero, durante il movimento. */
  fade?: 'in' | 'out';
}

const [cage, , stage] = PRISONS;
/** Inizio della partita: dal palco si scende lungo il campo fino alla gabbia, poi all'eroe. */
export const OPENING: readonly Shot[] = [
  { to: stage!.cell, ms: 0 },
  { to: stage!.cell, ms: 700, fade: 'in' },
  { to: cage!.cell, ms: 2400, hold: 700 },
  { ms: 900 },
];

/** Da vicino su un capo, prima che parli. */
export const closeUp = (cell: Cell): readonly Shot[] => [{ to: cell, zoom: 2, ms: 600, hold: 250 }];
/** Di nuovo sul gruppo. */
export const BACK: readonly Shot[] = [{ ms: 400 }];

/** Gli incavi della Porta di Pietra da vicino: si arriva e si va via al buio, e l'inquadratura non si muove. */
const SOCKETS = { to: { x: GATE.x + 2.5, y: GATE.y - 2.4 }, zoom: 2 } as const;
export const GATE_LIGHTS: readonly Shot[] = [{ ...SOCKETS, ms: 0 }, { ...SOCKETS, ms: 300, hold: 1900, fade: 'in' }];
/** Dopo quanto si accende l'incavo. */
export const GATE_LIT_MS = 1000;

/** Da questa riga in su, sul sentiero, la torre si vede per la prima volta. */
export const TOWER_ROW = 15;
const [x1, top, x2] = TRAIL_TOWER.area;
/** Su lungo la torre, poi di nuovo sul gruppo. */
export const TOWER_VIEW: readonly Shot[] = [{ to: { x: (x1 + x2) / 2, y: top + 3 }, ms: 1900, hold: 700 }, { ms: 900 }];

/** Bandecus è largo quattro caselle: il centro cade tra due. */
const LAIR: Cell = { x: DRAGON.x + 1.5, y: DRAGON.y - 0.5 };
/** Prima dell'ultima pagina: lui da vicino, poi il nero. */
export const FAREWELL: readonly Shot[] = [{ to: LAIR, zoom: 2, ms: 1100, hold: 500 }, { to: LAIR, zoom: 2, ms: 1200, fade: 'out' }];
