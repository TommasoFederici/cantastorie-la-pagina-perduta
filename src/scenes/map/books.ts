import { allRead, readKey } from '../../core/finale';
import type { Cell, Grid } from '../../core/grid';
import { bookLines, BOOKS, booksSolved, understood, type Book } from '../../data/books';
import type { Interaction, MapContext } from './context';

/** Voce di `opened`: messe in fila, si sa di chi sono. Lo scambio si è già sentito. */
export const SOLVED = 'letture-capite';

/** Un tavolo o un bancone sono un pezzo solo: si legge da ogni sua casella, non solo da quella con le carte. */
function onPiece({ x, y }: Cell, { at }: Book, grid: Grid): boolean {
  if (y !== at.y) return false;
  for (let i = Math.min(x, at.x); i <= Math.max(x, at.x); i += 1) if (grid.at({ x: i, y }) !== grid.at(at)) return false;
  return true;
}
const bookAt = (target: Cell, { map, grid }: MapContext): Book | undefined => BOOKS.find((book) => book.map === map.id && onPiece(target, book, grid));

/** Si rilegge quando si vuole. Se nessuno capisce che cosa c'è scritto, la lettura non conta. */
export const READING: Interaction = {
  id: 'lettura',
  matches: (target, _kind, context) => !!bookAt(target, context),
  run: async (target, context) => {
    const { session } = context;
    const { opened, party } = session;
    const book = bookAt(target, context)!;
    await context.talk(bookLines(book, party));
    if (!understood(party)) return;
    opened.add(readKey(book.id));
    if (!allRead(session) || opened.has(SOLVED)) return;
    opened.add(SOLVED);
    await context.talk(booksSolved(party));
  },
};
