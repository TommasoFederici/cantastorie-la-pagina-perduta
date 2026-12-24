import { HEROES, type HeroId } from '../data/heroes';
import type { BossFates } from '../data/bosses';
import type { Bag } from './battle';
import { createHero, type HeroState } from './heroState';

/** Tutto ciò che resta tra una battaglia e l'altra. */
export interface Session {
  party: HeroState[];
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
  const leader = session.party[0]!;
  const hero = createHero(id, leader.level);
  hero.xp = leader.xp;
  session.party.push(hero);
  return hero;
}
