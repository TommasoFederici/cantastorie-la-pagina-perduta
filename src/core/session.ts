import { HEROES, type HeroId } from '../data/heroes';
import type { BossFates } from '../data/bosses';
import type { Bag } from './battle';
import { createHero, type HeroState } from './heroState';

/** Ciò che i goblin portano via quando catturano il gruppo. */
export interface Stash { bag: Bag; /** Chi aveva con sé il suo oggetto personale. */ armed: HeroId[] }

/** Tutto ciò che resta tra una battaglia e l'altra. */
export interface Session {
  /** Il primo guida il gruppo. */
  party: HeroState[];
  /** La fila di partenza, solo finché chi guida è a terra e un altro ne fa le veci: vedi `regroup`. */
  line?: HeroId[];
  bag: Bag;
  /** Prigionieri nell'ordine in cui si incontrano; quelli liberati passano in `party`. */
  captives: HeroId[];
  /** Guardie sconfitte, per `CultistPost.id`. */
  defeated: Set<string>;
  /** Sbarramenti, rovi e porte aperti. */
  opened: Set<string>;
  /** Casse già frugate, come "x,y". */
  looted: Set<string>;
  metOrtica: boolean;
  /** Capi battuti e che ne è stato di loro. Ogni capo battuto vale un sigillo. */
  bosses: BossFates;
  /** Il registro delle offerte. */
  ledger: boolean;
  /** Chi ha vegliato all'ultimo falò: il suo vantaggio vale per la prossima battaglia. */
  boon?: HeroId;
  /** Assente se il gruppo ha con sé la sua roba. */
  stash?: Stash;
}

export const createSession = (leader: HeroId): Session => ({
  party: [createHero(leader)],
  bag: { coins: 10, items: { infuso: 2, miele: 1 } },
  captives: HEROES.map((hero) => hero.id).filter((id) => id !== leader),
  defeated: new Set(),
  opened: new Set(),
  looted: new Set(),
  metOrtica: false,
  bosses: {},
  ledger: false,
});

/** Il compagno si unisce in fondo alla fila, al livello di chi guida. */
export function freeCaptive(session: Session, id: HeroId): HeroState {
  session.captives = session.captives.filter((captive) => captive !== id);
  // Il livello è quello dell'eroe scelto, anche se per ora guida un altro.
  const leader = session.party.find((hero) => hero.id === session.line?.[0]) ?? session.party[0]!;
  const hero = createHero(id, leader.level);
  hero.xp = leader.xp;
  session.party.push(hero);
  return hero;
}

/** Mette in testa un eroe in piedi: la fila cambia davvero, e resta sua anche se poi cade e si rialza. */
export function lead(session: Session, id: HeroId): void {
  if (!session.party.some((hero) => hero.id === id && hero.hp > 0)) return;
  session.line = [id, ...(session.line ?? session.party.map((hero) => hero.id)).filter((other) => other !== id)];
  regroup(session);
}

/**
 * Chi guida ed è a terra passa in fondo, e guida il successivo ancora in piedi. Quando si rialza, la fila torna quella di partenza.
 * Va chiamata dopo ogni battaglia e ogni riposo. Con tutti a terra non cambia nulla.
 */
export function regroup(session: Session): void {
  const { party } = session;
  if (party.every(({ hp }) => hp <= 0)) return;
  const line = session.line ?? party.map(({ id }) => id);
  // Chi si è unito nel frattempo sta in coda.
  const order = [...line, ...party.map(({ id }) => id).filter((id) => !line.includes(id))];
  const place = new Map(order.map((id, index) => [id, index]));
  party.sort((a, b) => place.get(a.id)! - place.get(b.id)!);
  if (party[0]!.hp > 0) { delete session.line; return; }
  session.line = order;
  while (party[0]!.hp <= 0) party.push(party.shift()!);
}
