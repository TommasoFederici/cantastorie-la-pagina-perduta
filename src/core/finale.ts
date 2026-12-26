import { sparedCount } from '../data/bosses';
import type { HeroState } from './heroState';
import { decodeSave, type SavedGame } from './save';
import type { Session } from './session';

export interface Check { die: number; bonus: number; target: number; success: boolean }

/** Le due strade senza armi. Ognuna si tenta una volta sola per partita. */
export type Approach = 'trattare' | 'ingannare';
/** Ciò che si può sapere del libro prima di arrivare in fondo: ogni indizio aiuta a ingannare. */
export const CLUES = ['indizio-ortica', 'indizio-gozzo'] as const;

export const hasTried = ({ opened }: Session, approach: Approach): boolean => opened.has(`tentato-${approach}`);
export const markTried = ({ opened }: Session, approach: Approach): void => { opened.add(`tentato-${approach}`); };

const REVEALED = 'pagina-rivelata';
const HANDED = 'pagina-consegnata';
/** Bandecus sa che l'ultima pagina è bianca: non si può più fingere che ci sia scritto qualcosa. */
export const knowsBlank = ({ opened }: Session): boolean => opened.has(REVEALED);
export const revealBlank = ({ opened }: Session): void => { opened.add(REVEALED); };
/** La pagina si consegna una volta sola, e solo finché lui non sa com'è. */
export const canHandOver = (session: Session): boolean => !knowsBlank(session) && !session.opened.has(HANDED);
export const markHandedOver = (session: Session): void => { session.opened.add(HANDED); revealBlank(session); };

/**
 * La partita da cui provare un altro finale. `arrival`: com'era davanti a Bandecus prima di ogni scelta, scritta da `encodeSave`:
 * così non condivide niente con quella che intanto è andata avanti. Le strade tentate si riaprono, e lui della pagina non sa più nulla.
 */
export function retell(arrival: string, savedAt: number): SavedGame | undefined {
  const game = decodeSave(arrival);
  if (!game) return undefined;
  for (const key of ['tentato-trattare', 'tentato-ingannare', REVEALED, HANDED]) game.session.opened.delete(key);
  return { ...game, savedAt, finished: true };
}

/** Trattare vale di più per ogni capo risparmiato, ingannare per ogni indizio sul libro. `base`: l'offerta o il trucco. */
export const treatBonus = ({ bosses }: Session, base: number): number => base + sparedCount(bosses);
export const trickBonus = ({ opened }: Session, base: number): number => base + CLUES.filter((clue) => opened.has(clue)).length;

/** Chi si può offrire come lettore: non chi guida, e solo chi è in piedi. */
export const readers = ({ party }: Session): HeroState[] => party.slice(1).filter(({ hp }) => hp > 0);
/** Il lettore bocciato non combatte. */
export function strikeDown({ party }: Session, id: HeroState['id']): void { party.find((hero) => hero.id === id)!.hp = 0; }
