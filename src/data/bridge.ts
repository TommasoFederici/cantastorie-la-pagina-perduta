import type { Line } from './dialogues';
import { TELLER } from './tavern';
import { CAMP_OFFSET } from './world';

// Il ponte a sud del campo: chi lo attraversa per andarsene se lo ritrova davanti. Resta così per tutta la partita.
// Da non confondere con il Ponte Rotto, più a nord.

/** La prima riga oltre il ponte: chi ci mette piede torna indietro. La strada che prosegue si vede e basta. */
export const BRIDGE_END = CAMP_OFFSET.y + 52;

/** Una battuta per volta, le prime tre. `alone`: finché l'eroe è da solo. */
export const CROSSINGS: readonly { alone: Line; group: Line }[] = [
  { alone: [TELLER, 'Attraversò il ponte. Dall\'altra parte c\'era il ponte.'],
    group: [TELLER, 'Attraversarono il ponte. Dall\'altra parte c\'era il ponte.'] },
  { alone: [TELLER, 'Ci riprovò, più in fretta. Il ponte aspettava.'],
    group: [TELLER, 'Ci riprovarono, più in fretta. Il ponte li aspettava.'] },
  { alone: [TELLER, 'Alla terza il ponte cominciò a offendersi.'],
    group: [TELLER, 'Alla terza il ponte cominciò a offendersi.'] },
];
