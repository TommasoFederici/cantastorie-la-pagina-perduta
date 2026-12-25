export type Direction = 'down' | 'left' | 'right' | 'up';
export interface Cell { readonly x: number; readonly y: number }

export const DELTA: Record<Direction, Cell> = {
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  up: { x: 0, y: -1 },
};

export type TileKind = 'ground' | 'path' | 'tallGrass' | 'tree' | 'wall' | 'canal' | 'bridge' | 'floor' | 'sign'
  | 'palisade' | 'barrier' | 'lockedDoor' | 'tent' | 'fire' | 'crates' | 'planks' | 'cauldron' | 'shelf' | 'bed' | 'block'
  | 'well' | 'gate' | 'vat' | 'cloth' | 'grave' | 'doubleGrave' | 'fruitTree' | 'bramble' | 'water' | 'bridgeAcross' | 'wheel'
  | 'keep' | 'tile' | 'planter' | 'hoard' | 'dragon' | 'rune'
  | 'roof' | 'door' | 'rock' | 'cave' | 'riverbed' | 'dam' | 'sharpRock' | 'exit' | 'cot'
  | 'table' | 'chair' | 'hearth' | 'coldHearth' | 'barrel' | 'bookcase' | 'rug' | 'doubleBed' | 'counter' | 'mannequin' | 'spinningWheel' | 'millstone'
  | 'sarcophagus' | 'candle' | 'mirror' | 'mat'
  | 'mud' | 'cliff';

export const SYMBOLS: Readonly<Record<string, TileKind>> = {
  '.': 'ground', ',': 'path', '"': 'tallGrass', T: 'tree', '#': 'wall',
  '~': 'canal', '=': 'bridge', _: 'floor', '!': 'sign', 
  '|': 'palisade', '/': 'barrier', D: 'lockedDoor', t: 'tent', f: 'fire', b: 'crates', p: 'planks',
  k: 'cauldron', h: 'shelf', e: 'bed', '%': 'block',
  w: 'well', G: 'gate', v: 'vat', c: 'cloth', g: 'grave', d: 'doubleGrave', o: 'fruitTree', '*': 'bramble', '^': 'water', '-': 'bridgeAcross', W: 'wheel',
  V: 'keep', ':': 'tile', P: 'planter', m: 'hoard', B: 'dragon', r: 'rune',
  A: 'roof', O: 'door', M: 'rock', ';': 'cave', u: 'riverbed', H: 'dam', s: 'sharpRock', x: 'exit', z: 'cot',
  a: 'table', i: 'chair', C: 'hearth', K: 'coldHearth', n: 'barrel', L: 'bookcase', '+': 'rug', E: 'doubleBed', l: 'counter', j: 'mannequin', y: 'spinningWheel',
  q: 'millstone', S: 'sarcophagus', F: 'candle', X: 'mirror', U: 'mat',
  N: 'mud', R: 'cliff',
};
const WALKABLE: ReadonlySet<TileKind> = new Set(['ground', 'path', 'tallGrass', 'bridge', 'bridgeAcross', 'floor', 'planks', 'tile',
  'door', 'cave', 'riverbed', 'exit', 'rug', 'mat']);

export class Grid {
  readonly width: number;
  readonly height: number;
  private readonly tiles: TileKind[][];

  constructor(rows: readonly string[]) {
    this.height = rows.length;
    this.width = rows[0]?.length ?? 0;
    this.tiles = rows.map((row, y) => {
      if (row.length !== this.width) throw new Error(`Riga ${y}: larghezza ${row.length}, attesa ${this.width}`);
      return [...row].map((symbol, x) => {
        const kind = SYMBOLS[symbol];
        if (!kind) throw new Error(`Simbolo sconosciuto "${symbol}" in ${x},${y}`);
        return kind;
      });
    });
  }

  /** undefined fuori dalla mappa. */
  at(cell: Cell): TileKind | undefined {
    return this.tiles[cell.y]?.[cell.x];
  }

  /** Cambia una casella, per esempio quando si apre una porta. */
  set(cell: Cell, kind: TileKind): void {
    const row = this.tiles[cell.y];
    if (row && cell.x in row) row[cell.x] = kind;
  }

  isWalkable(cell: Cell): boolean {
    const kind = this.at(cell);
    return kind !== undefined && WALKABLE.has(kind);
  }
}

export function neighbour(cell: Cell, direction: Direction): Cell {
  const d = DELTA[direction];
  return { x: cell.x + d.x, y: cell.y + d.y };
}

/** Direzione tra due celle adiacenti; undefined se coincidono. */
export function directionBetween(from: Cell, to: Cell): Direction | undefined {
  if (to.x > from.x) return 'right';
  if (to.x < from.x) return 'left';
  if (to.y > from.y) return 'down';
  if (to.y < from.y) return 'up';
  return undefined;
}
