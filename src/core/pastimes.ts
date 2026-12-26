import type { Bag } from './battle';
import type { Rng } from './rng';

/** Scommessa col pozzo: vince il dado più alto, il pari è suo. Quando perderebbe, a volte bara: di più se la posta è alta. */
export const STAKES = [5, 10, 20] as const;
/** Il pozzo tira un d20, ma quando bara dichiara questo. */
export const WELL_CHEAT = 21;
/** Quanto spesso bara, per posta: a lungo andare chi gioca perde circa il 14, 29 e 43% di ciò che punta. */
const CHEATS: Readonly<Record<number, number>> = { 5: 0.4, 10: 0.5, 20: 0.6 } satisfies Record<(typeof STAKES)[number], number>;
export function wager(bag: Bag, stake: number, rng: Rng): { mine: number; his: number; won: boolean } {
  const d20 = () => 1 + Math.floor(rng() * 20);
  const mine = d20();
  let his = d20();
  if (mine > his && rng() < CHEATS[stake]!) his = WELL_CHEAT;
  const won = mine > his;
  // Paga due volte la posta: barare gli serve per non fallire.
  bag.coins += won ? stake * 2 : -stake;
  return { mine, his, won };
}
