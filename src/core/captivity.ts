import { attempt, bruise, type Attempt } from './checks';
import { restore } from './fighter';
import { arm, disarm } from './heroState';
import type { ItemId } from './battle';
import type { Rng } from './rng';
import type { Session } from './session';

/** La prigionia nella caverna. Tutto ciò che succede resta tra le voci di `opened`, quindi si può uscire e ricaricare a ogni passo. */
export const FLOOD = 'piena';
export const LOOSE = 'legami-sciolti';
const ROPE = 'corda-';
const BURNED = 'frase-';
/** Difficoltà della corda, e quanto si logora a ogni strappo. Dopo il quinto cede da sola. */
const ROPE_TARGET = 15;
const WEAR = 3;
const MAX_PULLS = 5;
/** Difficoltà e bonus per convincere il carceriere, prima di ciò che cambia la frase. */
const PLEA = { target: 13, bonus: 3 };

export const isCaptive = ({ opened }: Session): boolean => opened.has(FLOOD) && !opened.has(LOOSE);
export const pulls = ({ opened }: Session): number => Array.from({ length: MAX_PULLS }, (_, i) => opened.has(`${ROPE}${i + 1}`)).filter(Boolean).length;
export const ropeTarget = (session: Session): number => ROPE_TARGET - WEAR * pulls(session);

/** I goblin prendono borsa e oggetti personali. Il gruppo si risveglia con PF e Fatica a posto. */
export function capture(session: Session): void {
  session.opened.add(FLOOD);
  if (!session.stash) {
    session.stash = { bag: session.bag, armed: session.party.filter(({ armed }) => armed).map(({ id }) => id) };
    session.bag = { coins: 0, items: { infuso: 0, miele: 0 } };
    session.party.forEach(disarm);
  }
  session.party.forEach(restore);
}
/** Riprende la roba, insieme a ciò che si è guadagnato senza. */
export function recover(session: Session): void {
  const { stash, bag, party } = session;
  if (!stash) return;
  const items = { ...stash.bag.items };
  for (const [id, count] of Object.entries(bag.items) as [ItemId, number][]) items[id] = (items[id] ?? 0) + count;
  const brews = { ...stash.bag.brews };
  for (const [id, count] of Object.entries(bag.brews ?? {}) as [keyof typeof brews, number][]) brews[id] = (brews[id] ?? 0) + count;
  session.bag = { coins: stash.bag.coins + bag.coins, items, ...((stash.bag.brews ?? bag.brews) && { brews }) };
  for (const hero of party) if (stash.armed.includes(hero.id)) arm(hero);
  delete session.stash;
}

/** Uno strappo sulla roccia. Fallito, chi prova si graffia e la corda si logora. Senza tiro se la corda cede da sola. */
export function pull(session: Session, rng: Rng): { check?: Attempt; lost: number } {
  const done = pulls(session);
  if (done >= MAX_PULLS) { session.opened.add(LOOSE); return { lost: 0 }; }
  const check = attempt(session.party, 'abbattere', ropeTarget(session), rng);
  if (check.success) { session.opened.add(LOOSE); return { check, lost: 0 }; }
  session.opened.add(`${ROPE}${done + 1}`);
  return { check, lost: bruise(check.hero, rng, 'door') };
}

export const isBurned = ({ opened }: Session, phrase: string): boolean => opened.has(BURNED + phrase);
/** Una frase si dice una volta sola. */
export function plead(session: Session, phrase: { id: string; shift: number }, rng: Rng) {
  const die = 1 + Math.floor(rng() * 20);
  const target = PLEA.target + phrase.shift;
  const success = die === 20 || (die !== 1 && die + PLEA.bonus >= target);
  session.opened.add(success ? LOOSE : BURNED + phrase.id);
  return { die, bonus: PLEA.bonus, target, success };
}
