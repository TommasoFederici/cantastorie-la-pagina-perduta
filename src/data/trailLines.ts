import type { HeroState } from '../core/heroState';
import type { Line } from './dialogues';
import { HEROES, type HeroId } from './heroes';
import type { CurioId } from './trail';

// I testi del sentiero della torre. Chi è a terra non parla, e nessuno risponde a chi non ha parlato.

/** Il gruppo in fila, come sta in `session.party`: il primo guida. */
export type Walkers = readonly Pick<HeroState, 'id' | 'hp' | 'outfit'>[];
/** Una scena attorno a un gesto: ciò che si dice prima e ciò che si dice dopo. */
export interface Scene { before: readonly Line[]; after: readonly Line[] }

const nameOf = (id: HeroId): string => HEROES.find((hero) => hero.id === id)!.name;
const standing = (party: Walkers): ReadonlySet<HeroId> => new Set(party.filter(({ hp }) => hp > 0).map(({ id }) => id));
/** Toglie le battute degli eroi che non sono in piedi. Narratore, cartelli e voci restano. */
const heard = (lines: readonly Line[], party: Walkers): readonly Line[] => {
  const up = standing(party);
  return lines.filter(([who]) => HEROES.every((hero) => hero.name !== who || up.has(hero.id)));
};

/** La voce narrante, senza la pagina. Tra `before` e `after` i quattro saltellano; dalla seconda volta `before` è vuoto. */
export const voiceScene = (again: boolean): Scene => again
  ? { before: [], after: [['Cantastorie', 'Ancora voi. L\'ultima pagina. Nella caverna, sotto il canale.']] }
  : {
    before: [['Cantastorie', 'Ehi... sì, dico a voi.']],
    after: [['Cantastorie', 'Non potete andare da Bandecus senza l\'ultima pagina. Non è così che è stato pensato il gioco!']],
  };

/** La pagina alla luce, poco prima della cima. */
export function pageLines(party: Walkers): readonly Line[] {
  const up = standing(party);
  return heard([
    ['Cantastorie', 'In cima alla salita, dalle finestre della torre, scendeva abbastanza luce per leggere.'],
    ['Cantastorie', 'La pagina si aprì in quattro. Davanti era bianca. Dietro anche.'],
    ['Sigrid', 'L\'avevo detto.'],
    // Risponde a Sigrid.
    ...(up.has('sigrid') ? [['Ludo', 'Per una volta che leggi bene.'] as const] : []),
    ['Cantastorie', 'Ciò che era scritto nel Libro accadeva. Lì non era scritto niente: il finale lo avrebbe deciso chi lo scriveva.'],
    ['Axel', 'Allora lo scriviamo noi. Con garbo.'],
    ['Esau', 'Il drago non lo sa. Non è una bugia finché non lo chiede.'],
  ], party);
}

/** Gli oggetti che si guardano e basta. L'amuleto ha la sua scena: `amuletScene`. */
export function curioLines(id: Exclude<CurioId, 'amuleto'>, party: Walkers): readonly Line[] {
  const up = standing(party);
  const suited = up.has('esau') && party.some((hero) => hero.id === 'esau' && hero.outfit === 'fantino');
  const lines: Record<typeof id, () => readonly Line[]> = {
    mantello: () => [
      ['Cantastorie', 'C\'era un mantello rosso bordeaux. Era quello dei Marchi Rossi.'],
      ['Axel', 'Il proprietario avrà freddo.'],
      ...(up.has('axel') ? [['Ludo', 'Non più.'] as const] : []),
    ],
    insegna: () => [
      ['Cartello', 'IL GIGANTE ADDORMENTATO.'],
      ['Cantastorie', 'Era l\'insegna di una locanda, rovinata. La locanda non c\'era.'],
      // Sigrid non sa leggere il nome: lo dice Esau, o la sua battuta resta senza gigante.
      ...(party[0]?.id === 'sigrid' ? [['Esau', 'C\'è scritto «Il Gigante Addormentato».'] as const] : []),
      ['Esau', 'Forse si è svegliato.'],
    ],
    lancia: () => [
      ['Cantastorie', 'C\'era una lancia da giostra, da torneo a cavallo. Del cavallo nessuna traccia.'],
      ...(suited && up.has('ludo')
        ? [['Ludo', 'Manca solo il cavallo.'], ['Esau', 'Manca ancora.']] as const
        : [['Sigrid', 'La mia spada è più corta e ha vinto di più.']] as const),
    ],
    zampa: () => [
      ['Cantastorie', 'C\'era la zampa di un coboldo. Da sola.'],
      ['Esau', 'Deve essergli saltata mentre maneggiava polvere nera.'],
      ['Ludo', 'Gli serviva una mano.'],
    ],
  };
  return heard(lines[id](), party);
}

/** Che cosa vede chi guida. Decise dall'utente: si copiano tali e quali. */
export const VISIONS: Readonly<Record<HeroId, string>> = {
  axel: 'Piove. Una mano tiene accesa una fiamma. La fiamma si spegne.',
  esau: 'Una libreria in fiamme. Esau entra di corsa per salvare i libri. Il tetto crolla.',
  sigrid: 'Il villaggio di una tribù. La sua spada è a terra. Nessuno la raccoglie. Nemmeno lei.',
  ludo: 'Una voce alle spalle: «Finalmente ti abbiamo trovato, gnomo.» Poi una freccia, nella schiena.',
};

function replies(leader: HeroId, party: Walkers): readonly Line[] {
  switch (leader) {
    case 'axel': return [['Axel', 'Non era niente. Andiamo, vi prego.']];
    case 'esau': return [['Esau', 'Non so che cos\'era. Non lo voglio sapere.']];
    case 'sigrid': return [['Sigrid', 'Pesava.']];
    case 'ludo': return standing(party).has('axel')
      ? [['Ludo', 'Axel, da adesso cammini dietro di me.'], ['Axel', 'Ti ringrazio della fiducia.']]
      : [['Ludo', 'Quando Axel si rialza, cammina dietro di me.']];
  }
}

/**
 * L'amuleto, per chi guida: `before`, lampo e schermo scuro, `vision`, si torna, `after`.
 * La prima riga di `after` precede il gesto, la seconda è il gesto: l'amuleto sparisce con quella.
 */
export function amuletScene(party: Walkers): Scene & { vision: readonly Line[] } {
  const leader = party[0]!.id;
  const name = nameOf(leader);
  return {
    before: [['Cantastorie', `C'era un amuleto con un occhio al centro. L'occhio si muoveva. Guardava ${name}.`]],
    vision: [['', VISIONS[leader]]],
    after: heard([
      ['Cantastorie', `${name} non capì che cos'era. Aveva il fiato corto e le mani che tremavano.`],
      ['Cantastorie', `${name} gettò l'amuleto oltre la scarpata.`],
      ...replies(leader, party),
    ], party),
  };
}
