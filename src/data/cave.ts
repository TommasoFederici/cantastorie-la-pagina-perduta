import type { Cell, Direction } from '../core/grid';
import { WORLD } from '../core/save';
import type { MapDef, Warp } from '../engine/maps';
import type { GroupId } from './gangs';
import { GOBLIN_LEVEL } from './goblins';

// La caverna sotto il canale, da ROADMAP.md 4.D: il risveglio a sinistra, la diga in alto a destra.
export const CAVE_ROWS: readonly string[] = [
  'MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM',
  'MMMMMMMMMMMMMMMMMMMMMMMMMM^^^^^^^^MM',
  'MMMMMMMMMMMMMMMMMMMMMMMMMM^^^^^^^^MM',
  'MMMMMMMMMMMMMMMMMMMMMMMMMM^^^^^^^^MM',
  'MMMMMMMMMMMMMMMMMMMMMMMMMMHHHHHHHHMM',
  'MMMMMMMMMMMMMMMMMMMMMMMMM;;;uuu;;;xM',
  'MMMMMMMMMMMMMMMMMMMMMMMMM;;;uuu;;;;M',
  'MMMMMMMMMMMMMMMMMMMMMMMMM;;;uuu;;;;M',
  'MMMMMMMMMMMMMMMMMMMMMMMMM;;;uuu;;;;M',
  'MMMMMMMMMMMMMMMMMMMMMMMMM;;;uuu;;;;M',
  'MMMMMMMMMMMMMMMMMMMMMMMMMM;;uuu;;;MM',
  'MMMMMMMMMMMMMMMMMMMMMMMMMM;;uuu;;;MM',
  'MM;;;;;;M;bb;;;M;f;;;;MMMM;;uuu;;;MM',
  'MM;s;;;;M;;;;;;M;;;;;;MMMM;;uuu;;;MM',
  'MM;;;;;;M;;;;;;M;;;;;;MMMM;;uuu;;;MM',
  'MM;;;;;;;;;;;;;;;;;;;;;;;;;;uuu;;;MM',
  'MM;;;;;;M;;;;;;M;;;;;;MMMM;;uuu;;;MM',
  'MM;;;;;;M;;;;%;M;;;b;;MMMM;;uuu;;;MM',
  'MMMMMMMMMMMMMMMMMMMMMMMMMM;;uuu;;;MM',
  'MMMMMMMMMMMMMMMMMMMMMMMMMM;;uuu;;;MM',
  'MMMMMMMMMMMMMMMMMMMMMMMMMM;;uuu;;;MM',
  'MMMMMMMMMMMMMMMMMMMMMMMMMM;;uuu;;;MM',
  'MMMMMMMMMMMMMMMMMMMMMMMMMMMMMxMMMMMM',
  'MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM',
];

export const CAVE: MapDef = {
  id: 'caverna', name: 'Caverna sotto il canale', rows: CAVE_ROWS, dark: true, look: { ground: 'cave' },
  warps: [
    // Il canale: si risale sulla riva, sopra la frana.
    { at: { x: 29, y: 22 }, to: { map: WORLD, cell: { x: 52, y: 39 }, facing: 'up' } },
    // La scala sale nel cortile della torre, di fianco al falò.
    { at: { x: 34, y: 5 }, to: { map: WORLD, cell: { x: 51, y: 9 }, facing: 'down' }, needs: 'gozzo' },
  ],
};

/** Dove si arriva scendendo dal canale. */
export const ENTRY: Warp['to'] = { map: CAVE.id, cell: { x: 29, y: 21 }, facing: 'up' };

/** Dove il gruppo si risveglia legato, e dove torna se perde. */
export const WAKE: Cell = { x: 4, y: 15 };
/** I tre compagni, attorno a chi guida. */
export const WAKE_COMPANIONS: readonly [Cell, Cell, Cell] = [{ x: 3, y: 15 }, { x: 4, y: 14 }, { x: 4, y: 16 }];
/** La roccia su cui logorare la corda. */
export const SHARP_ROCK: Cell = { x: 3, y: 13 };
/** Il giro di Pastoperlupi, un anello: dall'ultima casella torna alla prima. */
export const PASTOPERLUPI_ROUND: readonly Cell[] = [
  { x: 5, y: 13 }, { x: 6, y: 13 }, { x: 7, y: 13 }, { x: 7, y: 14 }, { x: 6, y: 14 }, { x: 5, y: 14 },
];
/** Le casse con la roba sequestrata. */
export const STASH: readonly Cell[] = [{ x: 10, y: 12 }, { x: 11, y: 12 }];
/** Il braciere dove riposare. */
export const BRAZIER: Cell = { x: 17, y: 12 };
/** Un mucchio di reti: i goblin pescavano nel canale, prima di prosciugarlo. */
export const NETS: Cell = { x: 13, y: 17 };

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
/** Gozzo non ha un varco da tappare: lo scontro parte attraversando il letto del fiume, da sponda a sponda. */
const DAM_LINE: readonly Cell[] = Array.from({ length: 10 }, (_, i) => ({ x: 25 + i, y: 9 }));

// Nell'ordine in cui si incontrano dal risveglio.
export const FIGHTS: readonly CaveFight[] = [
  { id: 'goblin-1', level: GOBLIN_LEVEL, cells: [{ x: 8, y: 15 }],
    guards: [guard('corazzato', 8, 15, 'left'), guard('sgherro', 9, 14, 'left'), guard('sgherro', 9, 16, 'left')] },
  { id: 'goblin-2', level: GOBLIN_LEVEL, cells: [{ x: 21, y: 15 }],
    guards: [guard('corazzato', 21, 15, 'left'), guard('sgherro', 21, 14, 'left'), guard('sgherro', 21, 16, 'left')] },
  { id: 'goblin-3', level: GOBLIN_LEVEL, cells: [{ x: 25, y: 15 }],
    guards: [guard('corazzato', 25, 15, 'left'), guard('sgherro', 26, 14, 'left'), guard('sgherro', 26, 16, 'left')] },
  { id: 'gozzo', level: GOBLIN_LEVEL, cells: DAM_LINE,
    guards: [guard('gozzo', 29, 6, 'down'), guard('sgherro', 28, 7, 'down'), guard('sgherro', 30, 7, 'down'), guard('corazzato', 29, 7, 'down')] },
];
