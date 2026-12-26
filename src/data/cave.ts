import type { Cell, Direction } from '../core/grid';
import { WORLD } from '../core/save';
import type { MapDef, Warp } from '../engine/maps';
import type { GroupId } from './gangs';
import { GOBLIN_LEVEL } from './goblins';
import { SOUTH_BANK } from './village';

// La caverna sotto il canale: grotte irregolari unite da cunicoli, quasi spoglie.
// A sinistra la prigione, in mezzo il deposito, in alto il dormitorio, a destra il fiume in secca e la sua diga.
export const CAVE_ROWS: readonly string[] = [
  'MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM',
  'MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM^^^^^^MMMM',
  'MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM^^^^^^^^^^MM',
  'MMMMMMMMMMMMMMMMM;z;z;MMMMMMMMMMM^^^^^^^^MMM',
  'MMMMMMMMMMMMMMM;z;;;;;;z;MMMMMMMMHHHHHHHHMMM',
  'MMMMMMMMMMMMMM;;;;;;;;;;;b;MMMMM;;;uuu;;;;MM',
  'MMMMMMMMMMMMM;;;;;;;f;;;;;;;MMMf;;;uuu;;;;MM',
  'MMMMMMMMMMMMM;z;;;;;;;;;;;;;MMMM;;;uuu;;;bMM',
  'MMMMMMMMMMMMMM;;;;;;;;;;;;;;;;MM;;uuu;;;;;MM',
  'MMMMMMMMMMMMMMMMz;;;;;;;;;b;M;MMM;;uuu;;;;MM',
  'MMMMMMMMMMMMMMMMMM;z;;;;;;;MM;;MM;;uuu;;;MMM',
  'MMMMMMMMMMMMMMMMMMMMMMM;MMMMMM;MM;;uuu;;MMMM',
  'MMMMMMMMMMMMMMMMM;bbMMM;MMMMM;;MM;;;uuu;;MMM',
  'MMMMMMMMMMMMMMMM;;;;;MM;MMMMM;M;;;;;uuu;;MMM',
  'MMMMMMMMMMMMMMM;;;;;;;M;MMMMM;;;;;;;uuu;;;MM',
  'MMMMM;;;;MMMMMM;;;;;;;;;MMMMMMM;;;;uuu;;;;MM',
  'MMMM;;;;;;;MMMM;;;;;;;MMMMMMMMMM;;;uuu;;;;;M',
  'MMMM;s;;;;;MM;;;;;;;;;;MMMMMMMMMM;;;uuu;;;MM',
  'MMM;;;;;;;;;;;M;;;;;f;;MMMMMMMMMM;;;uuu;;MMM',
  'MM;;;;;;;;;;MMMMM;;;;;MMMMMMMMMM;;;uuu;;;MMM',
  'MMM;;;;;;;;MMMMMMM;;;MMMMMMMMMMM;;;uuu;;;;MM',
  'MMMM;;;;;;MMMMMMMMMMMMMMMMMMMMMMM;;uuu;;;;MM',
  'MMMMM;;;MMMMMMMMMMMMMMMMMMMMMMMMMM;;uuu;;MMM',
  'MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM;uuu;MMMM',
  'MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMuuuMMMMM',
  'MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMxMMMMMM',
  'MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM',
];

export const CAVE: MapDef = {
  id: 'caverna', name: 'Tana dei Goblin', rows: CAVE_ROWS, dark: true, look: { ground: 'cave' },
  warps: [
    // L'unica uscita: si riesce sulla sponda sud del canale, in cima alla frana.
    { at: { x: 37, y: 25 }, to: { map: WORLD, cell: SOUTH_BANK, facing: 'down' } },
  ],
};

/** Dove si arriva scendendo dal canale. */
export const ENTRY: Warp['to'] = { map: CAVE.id, cell: { x: 37, y: 24 }, facing: 'up' };

/** Risalendo il letto del fiume, da questa riga in su arriva la piena. */
export const FLOOD_ROW = 21;

/** La roccia su cui logorare la corda: i quattro ci si risvegliano legati attorno, uno per lato. */
export const SHARP_ROCK: Cell = { x: 5, y: 17 };
/** Dove si risveglia chi guida, e dove torna il gruppo se perde. */
export const WAKE: Cell = { x: 5, y: 18 };
/** I tre compagni, girando attorno alla roccia: così, ai primi passi, nessuno ci passa sopra. */
export const WAKE_COMPANIONS: readonly [Cell, Cell, Cell] = [{ x: 4, y: 17 }, { x: 5, y: 16 }, { x: 6, y: 17 }];
/** Il giro di Pastoperlupi, un anello: dall'ultima casella torna alla prima. */
export const PASTOPERLUPI_ROUND: readonly Cell[] = [
  { x: 8, y: 16 }, { x: 9, y: 16 }, { x: 10, y: 16 }, { x: 10, y: 17 }, { x: 9, y: 17 }, { x: 8, y: 17 },
];
/** Le casse con la roba sequestrata. */
export const STASH: readonly Cell[] = [{ x: 18, y: 12 }, { x: 19, y: 12 }];

export interface CaveGuard { id: 'sgherro' | 'corazzato' | 'gozzo'; cell: Cell; facing: Direction }
export interface CaveFight {
  id: GroupId;
  /** Metterci piede fa partire lo scontro. */
  cells: readonly Cell[];
  level: number;
  /** I goblin che si vedono sulla mappa finché lo scontro non è vinto. */
  guards: readonly CaveGuard[];
}

const guard = (id: CaveGuard['id'], x: number, y: number, facing: Direction): CaveGuard => ({ id, cell: { x, y }, facing });
/** Gozzo non ha un varco da tappare: lo scontro parte attraversando la grotta della diga, da parete a parete. */
const DAM_LINE: readonly Cell[] = Array.from({ length: 8 }, (_, i) => ({ x: 33 + i, y: 10 }));

// Nell'ordine in cui si incontrano dal risveglio. Ogni varco è un cunicolo largo una casella.
// Nei salvataggi vecchi può esserci anche `goblin-3`, uno scontro tolto: non conta più.
export const FIGHTS: readonly CaveFight[] = [
  { id: 'goblin-1', level: GOBLIN_LEVEL, cells: [{ x: 14, y: 17 }],
    guards: [guard('sgherro', 14, 17, 'left'), guard('sgherro', 15, 16, 'left')] },
  { id: 'goblin-2', level: GOBLIN_LEVEL, cells: [{ x: 23, y: 11 }],
    guards: [guard('corazzato', 23, 11, 'down'), guard('sgherro', 22, 10, 'down'), guard('sgherro', 24, 10, 'down')] },
  { id: 'gozzo', level: GOBLIN_LEVEL, cells: DAM_LINE,
    guards: [guard('gozzo', 36, 6, 'down'), guard('sgherro', 35, 7, 'down'), guard('sgherro', 37, 7, 'down'), guard('corazzato', 36, 7, 'down')] },
];
