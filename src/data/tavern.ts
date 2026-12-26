import type { Line } from './dialogues';
import type { Variant } from './finale';

// La cornice: qualcuno, in una locanda, racconta questa storia. Chi sia non si scopre mai, e ognuno ne dice una diversa.
// I quattro che ascoltano somigliano ai quattro eroi. Nessuno lo fa notare.

export const TELLER = 'Cantastorie';
export const NOTES = 'Ragazzino col quaderno';
export const SWORD = 'Ragazzina con la spada di legno';
export const SMALL = 'Il più piccolo';
export const POLITE = 'Ragazzino educato';

/** Con «Nuova partita», prima di scegliere l'eroe. Testi dell'utente. L'ultima frase resta a metà: la completa chi gioca, scegliendo l'eroe. */
export const OPENING: readonly Line[] = [
  ['', 'Una locanda, tardi. Fuori piove. Dentro anche, ma solo vicino alla porta.'],
  ['', 'A un tavolo c\'è qualcuno di spalle, col cappuccio. L\'oste non ricorda da quanto.'],
  [POLITE, 'Scusi il disturbo. È vero che lei era un bardo famoso?'],
  [SWORD, 'È un ubriacone. Me lo ha detto papà.'],
  [NOTES, 'Una cosa non esclude l\'altra. Ho letto in un libro che alcune sostanze possono...'],
  [TELLER, 'Sì, sì, come dici tu... Una di queste cose è vera. Non ricordo quale.'],
  [SMALL, 'Dai, raccontaci una storia allora.'],
  [TELLER, 'C\'erano una volta quattro eroi, un libro da completare e una giornata di m... una pessima giornata.'],
  [POLITE, 'Quattro come noi?'],
  [TELLER, 'Ora che ci penso sì, ma più alti. Tranne uno.'],
  [SMALL, 'Ehi.'],
  [TELLER, 'Comincia con un\'imboscata. I nostri eroi vengono catturati, tutti tranne...'],
];

/** Il commento di chi ascolta, secondo l'esito. */
export const COMMENTS: Record<Variant, Line> = {
  battaglia: [SWORD, 'Lo sapevo che finiva a botte! Papà dice che non risolvono niente. Papà non ha mai visto un drago.'],
  oro: [SMALL, 'Hanno dato tutto l\'oro al drago? E la locanda chi la paga?'],
  lettore: [POLITE, 'Povero drago, voleva solo compagnia. Possiamo invitarlo qui?'],
  racconto: [SMALL, 'Quindi anche tu paghi con le storie. Come loro col drago.'],
  parte: [SWORD, 'Il drago si è fatto scrivere più alto? Voglio essere più alta anch\'io. E con una spada vera.'],
  'finale-falso': [SMALL, 'Un drago enorme, e ci è cascato. Io non ci cascavo.'],
  rivelazione: [NOTES, 'Tre anni e non ha mai controllato l\'ultima pagina? Io la leggo sempre per prima. Poi mi arrabbio.'],
  registro: [NOTES, 'Lo hanno battuto con la contabilità! Ho letto in un libro che... no, questa la scrivo io.'],
};

/** Dopo il finale. Testi dell'utente. Con `gone` la sedia è già vuota. */
export const closing = (variant: Variant): { before: readonly Line[]; gone: readonly Line[] } => ({
  before: [
    ['', 'Fuori ha smesso di piovere, la luna illumina la notte.'],
    COMMENTS[variant],
    [POLITE, 'Grazie, è stata bellissima. Ma è successa davvero?'],
    [TELLER, 'Certo. Cioè... qualcuno l\'ha scritta. È quasi lo stesso.'],
    [NOTES, 'Non è lo stesso. Ho letto in un libro che...'],
    [TELLER, 'Ecco, appunto. In un libro.'],
    [SMALL, 'E tu chi eri, nella storia?'],
    [TELLER, 'Io? Io ero... oh, ma il camino va a fuoco.'],
  ],
  gone: [['', 'Si voltano verso il camino, un momento solo. Poi la sedia è vuota. Il conto è ancora lì.']],
});
