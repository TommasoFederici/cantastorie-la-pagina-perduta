import { sparedCount } from '../data/bosses';
import type { HeroState } from './heroState';
import type { Session } from './session';

export interface Check { die: number; bonus: number; target: number; success: boolean }

/** Le due strade senza armi. Ognuna si tenta una volta sola per partita. */
export type Approach = 'trattare' | 'ingannare';
/** Ciò che si può sapere del libro prima di arrivare in fondo: ogni indizio aiuta a ingannare. */
export const CLUES = ['indizio-ortica', 'indizio-gozzo'] as const;

export const hasTried = ({ opened }: Session, approach: Approach): boolean => opened.has(`tentato-${approach}`);
export const markTried = ({ opened }: Session, approach: Approach): void => { opened.add(`tentato-${approach}`); };

/** Trattare vale di più per ogni capo risparmiato, ingannare per ogni indizio sul libro. `base`: l'offerta o il trucco. */
export const treatBonus = ({ bosses }: Session, base: number): number => base + sparedCount(bosses);
export const trickBonus = ({ opened }: Session, base: number): number => base + CLUES.filter((clue) => opened.has(clue)).length;

/** Chi si può offrire come lettore: non chi guida, e solo chi è in piedi. */
export const readers = ({ party }: Session): HeroState[] => party.slice(1).filter(({ hp }) => hp > 0);
/** Il lettore bocciato non combatte. */
export function strikeDown({ party }: Session, id: HeroState['id']): void { party.find((hero) => hero.id === id)!.hp = 0; }
