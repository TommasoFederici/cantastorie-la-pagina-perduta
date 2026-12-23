import { sparedCount } from '../data/bosses';
import type { Rng } from './rng';
import type { Session } from './session';

export type Approach = 'trattare' | 'ingannare';
export interface Check { die: number; bonus: number; target: number; success: boolean }

const TARGET: Record<Approach, number> = { trattare: 14, ingannare: 13 };
const LEDGER_BONUS = 4;

/** Motivo per cui la strada è chiusa, oppure undefined. */
export function approachRefusal(approach: Approach, { bosses, ledger }: Session): string | undefined {
  if (approach === 'trattare') return sparedCount(bosses) >= 2 ? undefined : 'Servono almeno due capi risparmiati.';
  return ledger ? undefined : 'Serve il registro completo del Contabile.';
}
/** Trattare vale di più per ogni capo risparmiato, ingannare si appoggia ai numeri del registro. */
export const approachBonus = (approach: Approach, { bosses }: Session): number => (approach === 'trattare' ? 2 * sparedCount(bosses) : LEDGER_BONUS);
export const approachTarget = (approach: Approach): number => TARGET[approach];

/** Prova di d20: come in battaglia, 20 riesce sempre e 1 fallisce sempre. */
export function tryApproach(approach: Approach, session: Session, rng: Rng): Check {
  const die = 1 + Math.floor(rng() * 20);
  const bonus = approachBonus(approach, session);
  const target = TARGET[approach];
  return { die, bonus, target, success: die === 20 || (die !== 1 && die + bonus >= target) };
}
