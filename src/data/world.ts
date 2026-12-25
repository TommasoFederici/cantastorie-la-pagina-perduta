import type { Cell } from '../core/grid';
import { WORLD } from '../core/save';
import * as camp from './camp';
import { VILLAGE_MAP, VILLAGE_POSTS, VILLAGE_SIGNS } from './village';

// La mappa è una sola: il villaggio in alto, il campo del prologo in basso al centro.
// Le coordinate del villaggio sono già quelle del mondo, quelle del campo vanno spostate.
export const CAMP_OFFSET: Cell = { x: 28, y: VILLAGE_MAP.length };
const move = (cell: Cell): Cell => ({ x: cell.x + CAMP_OFFSET.x, y: cell.y + CAMP_OFFSET.y });

const width = VILLAGE_MAP[0]!.length;
export const WORLD_MAP: readonly string[] = [...VILLAGE_MAP, ...camp.CAMP_MAP.map((row) => {
  // Il canale prosegue fino ai bordi, il resto è bosco.
  const canal = row[1] === '~';
  const inner = canal ? row.replace(/T/g, '~') : row;
  return (canal ? '~' : 'T').repeat(CAMP_OFFSET.x) + inner + (canal ? '~' : 'T').repeat(width - CAMP_OFFSET.x - row.length);
})];

export const START = move(camp.CAMP_START);
export const CELLAR_DOOR = move(camp.CELLAR_DOOR);
export const ORTICA_MAP: string = WORLD;
export const ORTICA = move(camp.ORTICA);
export const ORTICA_DOOR = move(camp.ORTICA_DOOR);
export const BARRIERS: readonly camp.Barrier[] = camp.BARRIERS.map((b) => ({ ...b, y: b.y + CAMP_OFFSET.y, xs: [b.xs[0] + CAMP_OFFSET.x, b.xs[1] + CAMP_OFFSET.x] }));
export const PRISONS: readonly camp.Prison[] = camp.PRISONS.map((p) => ({ ...p, cell: move(p.cell), respawn: move(p.respawn) }));
export const POSTS: readonly camp.CultistPost[] = [...camp.CULTIST_POSTS.map((p) => ({ ...p, cell: move(p.cell) })), ...VILLAGE_POSTS];
export const SIGNS: Readonly<Record<string, string>> = {
  ...VILLAGE_SIGNS,
  ...Object.fromEntries(Object.entries(camp.CAMP_SIGNS).map(([key, text]) => {
    const [x, y] = key.split(',').map(Number);
    return [`${x! + CAMP_OFFSET.x},${y! + CAMP_OFFSET.y}`, text];
  })),
};
