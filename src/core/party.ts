import type { Cell } from './grid';

/** Il primo elemento avanza in `next`, ogni compagno prende il posto di chi lo precede. */
export function advanceParty(positions: readonly Cell[], next: Cell): Cell[] {
  return [next, ...positions.slice(0, -1)];
}

/** Mette in testa l'eroe scelto, gli altri restano nel loro ordine. */
export function partyOrder<T>(all: readonly T[], leader: T): T[] {
  return [leader, ...all.filter((member) => member !== leader)];
}
