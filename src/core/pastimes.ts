import type { Bag } from './battle';
import type { Rng } from './rng';

/** Scommessa col pozzo: vince il dado più alto, il pari è suo. Quando perde, due volte su cinque bara. */
export const STAKES = [5, 10, 20] as const;
/** Il pozzo tira un d20, ma quando bara dichiara questo. */
export const WELL_CHEAT = 21;
/** Quanto spesso bara, quando perderebbe: a lungo andare chi gioca perde circa il 15% di ogni posta. */
const CHEATS = 2 / 5;
export function wager(bag: Bag, stake: number, rng: Rng): { mine: number; his: number; won: boolean } {
  const d20 = () => 1 + Math.floor(rng() * 20);
  const mine = d20();
  let his = d20();
  if (mine > his && rng() < CHEATS) his = WELL_CHEAT;
  const won = mine > his;
  // Paga due volte la posta: barare gli serve per non fallire.
  bag.coins += won ? stake * 2 : -stake;
  return { mine, his, won };
}
