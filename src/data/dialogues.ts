import type { HeroId } from './heroes';
import { NOTES, SWORD, TELLER } from './tavern';

export type Line = readonly [speaker: string, text: string];

/** La partita nuova: `others` sono i tre prigionieri, nell'ordine in cui si liberano. */
export const prologue = (leader: string, others: readonly string[]): readonly Line[] => [
  [TELLER, "L'imboscata durò meno di un minuto. La Congrega della Linfa Nera li aspettava sul ponte, e sapeva già i loro nomi."],
  [NOTES, 'Come faceva a saperli?'],
  [TELLER, 'Eh. Ci arrivo. Se me lo ricordo.'],
  [TELLER, `${others[0]}, ${others[1]} e ${others[2]} finirono prigionieri nel campo. ${leader} no. Cercò aiuto, ma ogni strada tornava al ponte. Tre volte su tre.`],
  [SWORD, 'E allora li va a liberare!'],
  [TELLER, 'Per forza. Il primo era vicino: bastava seguire il sentiero a sinistra.'],
];

/** Il primo incontro con Nonna Ortica. Se Esau non è in piedi, la sua domanda la fa il narratore. */
export const orticaWelcome = (standing: readonly HeroId[]): readonly Line[] => [
  ['Nonna Ortica', 'Quattro eroi, otto stivali infangati. Il tappeto era pulito.'],
  ['Nonna Ortica', 'Siete nel Libro di Rovoscuro, di F.K. Cola. Il drago lo legge, e chi c\'è scritto non se ne va. Neanche da morto: chiedete al mugnaio.'],
  standing.includes('esau') ? ['Esau', 'Come finisce il libro?'] : ['Cantastorie', 'Restava da capire come finisse il libro.'],
  ['Nonna Ortica', 'Non finisce. Manca l\'ultima pagina.'],
  ['Nonna Ortica', 'Sedetevi. La Congrega ha preso le vostre cose e le ha sparse per Rovoscuro. Bandecus colleziona, loro perdono.'],
  ['Nonna Ortica', 'Quando cadrete, vi riporteranno qui. Ho detto quando.'],
];

/** Una battuta che si dice solo se `needs` sono tutti in piedi. */
interface Spoken { needs: readonly HeroId[]; line: Line }
const nonna = (text: string): Spoken => ({ needs: [], line: ['Nonna Ortica', text] });

const BOOK_CLOSED: readonly Spoken[] = [
  nonna('Il libro è la cronaca del villaggio. L\'ha scritto F.K. Cola. Il drago lo legge, su nella torre, e non arriva mai in fondo.'),
  nonna('L\'ultima pagina l\'ha strappata un goblin, Gozzo. Stava sotto il canale. Senza, il racconto non finisce e nessuno se ne va.'),
  nonna('Alla torre si va dalla Porta di Pietra. Servono tre sigilli: li hanno i tre capi.'),
  { needs: ['axel'], line: ['Axel', 'Vi ringrazio. Recupereremo la pagina con la massima cura.'] },
  { needs: ['axel', 'ludo'], line: ['Ludo', 'Tu la cura. La pagina la tengo io.'] },
];
const BOOK_GATE_OPEN: readonly Spoken[] = [
  nonna('La Porta è aperta: alla torre ci si arriva. Ma il drago legge, e senza l\'ultima pagina il racconto non finisce.'),
  nonna('E finché non finisce, nessuno se ne va. La pagina l\'ha strappata Gozzo, un goblin.'),
  nonna('Stava sotto il canale. Oltre il ponte sono caduti gli alberi, e il muro ha un buco. Cercatela laggiù.'),
  { needs: ['axel'], line: ['Axel', 'Scenderò per primo, se permettete. Grazie.'] },
  { needs: ['axel', 'ludo'], line: ['Ludo', 'Cadrai per primo.'] },
];
const BOOK_PAGE_FOUND: readonly Spoken[] = [
  nonna('Quella è la pagina di Gozzo. Non sventolatela in casa mia.'),
  nonna('Il drago legge ancora, nella torre oltre la Porta di Pietra. Finché la pagina non torna al suo posto, nessuno se ne va.'),
  nonna('Portatela lassù. Con il suo permesso o senza.'),
  { needs: ['axel'], line: ['Axel', 'La porto io, se permettete. È un onore.'] },
  { needs: ['axel', 'ludo'], line: ['Ludo', 'Ti trema la mano. Pensala come una lettera a Graele. Non la consegnerai mai.'] },
];

/** «Chiedi del libro»: la risposta segue i passaggi aperti (`session.opened`). */
export function bookTalk(opened: ReadonlySet<string>, standing: readonly HeroId[]): readonly Line[] {
  const talk = opened.has('ultima-pagina') ? BOOK_PAGE_FOUND : opened.has('porta-di-pietra') ? BOOK_GATE_OPEN : BOOK_CLOSED;
  return talk.filter(({ needs }) => needs.every((id) => standing.includes(id))).map(({ line }) => line);
}

/** Dialoghi approvati in docs/12-dialoghi.md: RESCUES[prigioniero][salvatore]. */
export const RESCUES: Record<HeroId, Partial<Record<HeroId, readonly Line[]>>> = {
  axel: {
    esau: [
      ['Axel', 'Esau, amico mio, ti sono debitore.'],
      ['Esau', 'Non mi devi niente. La serratura era difettosa.'],
      ['Axel', 'Allora ringrazio te e la serratura. Andiamo, gli altri ci aspettano.'],
    ],
    sigrid: [
      ['Axel', 'Sigrid! Ti ringrazio di cuore.'],
      ['Sigrid', 'Ringraziami camminando.'],
      ['Axel', 'Con piacere. Fai strada.'],
    ],
    ludo: [
      ['Axel', 'Ludo, sei stato bravissimo!'],
      ['Ludo', 'Grazie, me lo dice sempre anche Graele!'],
      ['Axel', 'Cosa? Come? Smettila!'],
    ],
  },
  esau: {
    axel: [
      ['Axel', 'Esau! Stai bene? Posso aiutarti ad alzarti?'],
      ['Esau', 'Sì alla prima. No alla seconda, ma grazie di averlo chiesto.'],
      ['Esau', 'Le guardie cambiano ogni quaranta minuti. Ne restano undici.'],
    ],
    sigrid: [
      ['Sigrid', 'Pensavi che ti avremmo lasciato qui?'],
      ['Esau', 'No. Ho calcolato che saresti arrivata prima di sera. È quasi sera.'],
      ['Sigrid', '...È un complimento?'],
      ['Esau', 'È un orario. Però sono contento.'],
    ],
    ludo: [
      ['Ludo', 'Andiamo.'],
      ['Esau', 'Sì. Hanno preso il mio teschio. È il terzo in ordine di importanza, ma il primo per maledizioni.'],
      ['Ludo', 'Lo troviamo.'],
      ['Esau', 'Bene. Mi piace quando le frasi sono corte.'],
    ],
  },
  sigrid: {
    axel: [
      ['Axel', 'Sigrid, sono lieto di trovarti illesa.'],
      ['Sigrid', 'Mi stavo per liberare da sola.'],
      ['Axel', 'Non ne dubito. Ho solo anticipato l\'inevitabile.'],
    ],
    esau: [
      ['Sigrid', 'Mi stavo per liberare da sola.'],
      ['Esau', 'La corda ha quattro nodi. Ne avevi sciolto mezzo.'],
      ['Sigrid', 'Era il mezzo più difficile.'],
      ['Esau', 'Questo è possibile.'],
    ],
    ludo: [
      ['Sigrid', 'Mi stavo per liberare da sola.'],
      ['Ludo', 'Vedo. Torno più tardi?'],
      ['Sigrid', '...Slegami.'],
      ['Ludo', 'Si dice per favore.'],
    ],
  },
  ludo: {
    axel: [
      ['Axel', 'Ludo! Che gioia rivederti sano e salvo.'],
      ['Ludo', 'Grazie.'],
      ['Axel', 'Tutto qui?'],
      ['Ludo', 'Grazie mille?'],
    ],
    esau: [
      ['Ludo', 'Grazie.'],
      ['Esau', 'Prego. Sei rimasto zitto per tutta la prigionia?'],
      ['Ludo', 'Sì.'],
      ['Esau', 'Strategia efficace. Il predicatore ne è molto offeso.'],
    ],
    sigrid: [
      ['Sigrid', 'Farti catturare. Tu, che sei sempre nascosto.'],
      ['Ludo', 'Capita. Grazie.'],
      ['Sigrid', 'Io mi sarei liberata da sola.'],
      ['Ludo', 'Certo.'],
    ],
  },
};
