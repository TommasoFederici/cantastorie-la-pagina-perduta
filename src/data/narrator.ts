import type { Line } from './dialogues';
import type { HeroId } from './heroes';
import { NOTES, POLITE, SMALL, SWORD, TELLER } from './tavern';

// Il Cantastorie durante il gioco: racconta ai quattro ragazzini della locanda, che lo interrompono. Gli eroi non sentono.
// Non dice mai difficoltà, soglie o conseguenze delle scelte.

/** Luoghi: la prima volta che ci si cammina. La chiave è l'id della zona o della mappa. */
export const PLACE_TALES = {
  ponte: [
    [TELLER, 'Arrivarono al ponte. Un bel ponte, solido, con le... no, aspettate. Quello era un altro.'],
    [NOTES, 'Si chiama Ponte Rotto.'],
    [TELLER, 'Ah. Ecco perché.'],
  ],
  piazza: [
    [TELLER, 'La piazza era deserta. In mezzo c\'era un pozzo, e il pozzo parlava.'],
    [NOTES, 'I pozzi non parlano. È l\'eco. Ho letto...'],
    [TELLER, 'Il tuo eco gioca a dadi? questo sì.'],
  ],
  frutteto: [
    [TELLER, 'Poi c\'era un frutteto. Tutto storto.'],
    [SWORD, 'Perché storto?'],
    [TELLER, 'Chi l\'ha scritto aveva un tavolo che balla.'],
  ],
  tintorie: [
    [TELLER, 'La filanda. Telai, stoffe, spilli dappertutto.'],
    [SWORD, 'Che noia. E le botte?'],
    [TELLER, 'Aspetta di vedere chi cuce.'],
  ],
  mulino: [
    [TELLER, 'Il mulino stava in mezzo all\'acqua. Una meraviglia.'],
    [NOTES, 'Quale acqua?'],
    [TELLER, 'Eh, bella domanda. Qualcuno se l\'era presa.'],
  ],
  cimitero: [
    [TELLER, 'E arrivarono al cimitero.'],
    [SMALL, 'Con i fantasmi?'],
    [TELLER, 'No, no, niente fantasmi. Cioè... scheletri.'],
    [SMALL, 'Meglio.'],
  ],
  caverna: [
    [TELLER, 'Sotto il canale c\'era una caverna. Buia, umida, e con un odore...'],
    [POLITE, 'Odore di cosa, scusi?'],
    [TELLER, 'Di goblin.'],
    [POLITE, 'E i goblin di cosa sanno?'],
    [TELLER, 'Di caverna.'],
  ],
  sentiero: [
    [TELLER, 'E salirono verso la torre. La strada era lunga, il fiato poco.'],
    [SWORD, 'Io la farei di corsa.'],
    [TELLER, 'Sì, sì. Lo diceva anche una di loro.'],
  ],
  torre: [
    [TELLER, 'E dentro la torre...'],
    [SMALL, 'Il drago!'],
    [TELLER, 'Con calma. Sta lì da tre anni, non scappa.'],
  ],
} satisfies Record<string, readonly Line[]>;

/** Momenti: una volta sola, quando succedono. */
export const EVENT_TALES = {
  compagno: [
    [TELLER, 'E così erano in due. Che è già un gruppo, se nessuno litiga.'],
    [SWORD, 'E litigano?'],
    [TELLER, 'Certo.'],
  ],
  ortica: [
    [POLITE, 'Che signora gentile.'],
    [SMALL, 'Li ha sgridati.'],
    [TELLER, 'Sgrida solo chi le piace. O chi ha gli stivali sporchi.'],
  ],
  'sigillo-1': [
    [NOTES, 'Primo sigillo. Me lo segno.'],
    [TELLER, 'Bravo, segna. Che io poi perdo il conto.'],
  ],
  'sigillo-2': [
    [TELLER, 'E con questo i sigilli erano quattro.'],
    [NOTES, 'Due.'],
    [TELLER, 'Due. Visto che serviva segnare?'],
  ],
  'sigillo-3': [
    [NOTES, 'Tre. Sono tutti.'],
    [TELLER, 'Ecco, qui di solito la gente applaude.'],
    [SMALL, 'Dopo.'],
  ],
  porta: [
    [SWORD, 'E adesso vanno dal drago!'],
    [TELLER, 'E adesso vanno... no. Manca ancora una cosa.'],
    [NOTES, 'L\'ultima pagina.'],
    [TELLER, 'La racconti tu o la racconto io?'],
  ],
  pagina: [
    [POLITE, 'Ma nella pagina cosa c\'era scritto?'],
    [TELLER, 'Eh. Se te lo dico adesso, che racconto a fare?'],
  ],
  // Prima della prima prova fuori dalla battaglia: chi la fa, e chi lo sostituisce. Vedi `doer` in core/checks.ts.
  prova: [
    [TELLER, 'Per certe cose ci vuole la persona giusta. Chi sta in testa non importa.'],
    [NOTES, 'E chi fa cosa?'],
    [TELLER, 'Esau fruga. Axel legge le rune. Sigrid spezza e abbatte. Ludo si occupa di serrature e di tasche altrui.'],
    [POLITE, 'E se la persona giusta non c\'è, o è a terra?'],
    [TELLER, 'Allora ci prova chi sta in testa, senza bonus. Con molto coraggio.'],
  ],
} satisfies Record<string, readonly Line[]>;

/** Dopo «compagno»: da quel momento si può cambiare chi sta in testa. */
export const leaderTale = (name: string): readonly Line[] => [
  [TELLER, `In testa c'era ${name}.`],
  [POLITE, 'E se preferissimo un altro?'],
  [TELLER, 'Lo cambiate dal menu. Io riscrivo la storia, tanto non se ne accorge nessuno.'],
];

/** Gli eroi, nella loro scheda del menu. */
export const HERO_TALES: Record<HeroId, string> = {
  esau: 'Conta tutto: passi, guardie, nemici. Sente anche una voce, ma quella non l\'ha contata.',
  sigrid: 'Non ha mai chiesto aiuto a nessuno. Il suo primo pugno lo ha dato a una pietra. La pietra si è scusata.',
  ludo: 'Parla poco e ruba molto. Se non lo vedi è dietro il muretto. Se lo vedi, controlla le tasche.',
  axel: 'Educatissimo. Ringrazia anche i nemici, poi gli dà fuoco. Scrive lettere a Graele. Non le spedisce.',
};

export type EventTale = keyof typeof EVENT_TALES;

// --- Dopo una sconfitta ---

/** A schermo nero, a rotazione: chi perde spesso non rilegge sempre la stessa. */
export const FALLS: readonly (readonly Line[])[] = [
  [
    [TELLER, 'E morirono tutti. Fine.'],
    [SMALL, 'Ma no!'],
    [TELLER, 'No, infatti. Torniamo indietro, devo essermi confuso.'],
  ],
  [
    [TELLER, 'E qui caddero.'],
    [NOTES, 'Nel libro c\'è scritto così?'],
    [TELLER, 'Forse c\'era scritto, non ricordo. Cambiamolo.'],
  ],
  [
    [SWORD, 'Hanno perso?!'],
    [TELLER, 'Macché perso. È che... questa parte la racconto meglio da capo.'],
  ],
  [
    [POLITE, 'Scusi, ma la storia se la ricorda?'],
    [TELLER, 'Sì, ma è molto contorta. Soprattutto quando chi gioca è una pippa.'],
  ],
];
/** La prima sconfitta prima di conoscere Nonna Ortica. */
export const EARLY_FALL: readonly Line[] = [
  [TELLER, 'E finì subito.'],
  [SWORD, 'Subito subito?'],
  [TELLER, 'Troppo subito. Ricominciamo da poco prima.'],
];
/** La prima sconfitta nella caverna. */
export const CAVE_FALL: readonly Line[] = [
  [TELLER, 'E si risvegliarono in prigione.'],
  [NOTES, 'Un\'altra volta?'],
  [TELLER, 'Il goblin ci teneva.'],
];

/** Al risveglio, a rotazione. */
export const ORTICA_WAKES: readonly Line[] = [
  ['Nonna Ortica', 'Di nuovo. Vi ho ricuciti. Le macchie sul tappeto restano vostre.'],
  ['Nonna Ortica', 'Fermi. Ho finito il filo buono, questo è quello delle tende.'],
  ['Nonna Ortica', 'Avevo detto «quando», non «se». Bevete, e non chiedete che cos\'è.'],
  ['Nonna Ortica', 'Quattro letti, quattro eroi, zero lenzuola pulite. Alzatevi.'],
];
export const OUTDOOR_WAKE: readonly Line[] = [['Cantastorie', 'Il risveglio arrivò poco lontano: molte ammaccature, pochi danni. I cultisti non avevano guardato bene.']];

/** Un compagno liberato si unisce: con `count` 2, prima c'era un eroe solo e «a loro» non torna. */
export const joinTale = (name: string, count: number): string =>
  count === 2 ? `E ${name} si unì al viaggio. Ripresero fiato insieme.` : `E ${name} si unì a loro. Tutti ripresero fiato.`;
