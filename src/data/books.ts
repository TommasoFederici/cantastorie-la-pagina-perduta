import type { Cell } from '../core/grid';
import type { ReadingId } from '../core/finale';
import type { HeroState } from '../core/heroState';
import type { Line } from './dialogues';
import { HEROES, type HeroId } from './heroes';

// Le letture nelle case. Anni prima di prendersi il libro, un certo B. mandava i suoi racconti agli abitanti, che li
// respingevano con cortesia. Nessun testo dice chi è e nessuno lo chiama drago: ci si arriva mettendoli insieme.

/** Chi può spiegare a Sigrid che cosa c'è scritto davvero. */
export type Companion = Exclude<HeroId, 'sigrid'>;
/** Quando guida lei: legge a modo suo, un compagno in piedi dice il contenuto, lei ha l'ultima parola. */
export interface SigridReading { reads: string; told: Readonly<Record<Companion, string>>; retort: string }
export interface Book {
  /** L'id della casa. Letta: `lettura-<id>` in `opened`. */
  id: ReadingId;
  /** L'id della mappa in cui sta, in `data/interiors`. */
  map: string;
  /** Dove stanno le carte: una casella dell'arredo che le porta. */
  at: Cell;
  title: string;
  read: readonly string[];
  bySigrid: SigridReading;
}
/** Il gruppo in fila, come sta in `session.party`: il primo guida. */
export type Readers = readonly Pick<HeroState, 'id' | 'hp'>[];

export const BOOKS: readonly Book[] = [
  {
    id: 'casa-mercante', map: 'casa-mercante', at: { x: 4, y: 3 }, title: 'Registro di bottega',
    read: [
      'Al signor B., fuori paese: inchiostro, un barile. Carta, quattro risme. Ritira di notte, dal tetto.',
      'Paga in monete di tre secoli fa. Ho controllato il peso. La storia non la tratto.',
      'Offre a saldo un suo racconto, «Il mercato del giovedì». Muoiono tutti, venditori e clienti. Una piazza poco promettente.',
      'Reso, con i miei complimenti per la rilegatura. Tegole rotte: undici. Messe in conto.',
    ],
    bySigrid: {
      reads: 'Un elenco di cose. SIGRID, SIGRID, e in fondo il totale: SIGRID.',
      told: {
        axel: 'Un certo B. ritirava l\'inchiostro dal tetto e offriva racconti in cambio. Muoiono tutti. Il mercante ha reso, con i complimenti.',
        esau: 'B. compra un barile d\'inchiostro e offre un racconto in cui muoiono tutti. Reso. Le tegole rotte sono undici.',
        ludo: 'Un certo B. passa dal tetto e paga in racconti. Muoiono tutti. Merce resa.',
      },
      retort: 'Il totale era giusto, però.',
    },
  },
  {
    id: 'casa-libri', map: 'casa-libri', at: { x: 8, y: 3 }, title: 'Lettera, brutta copia',
    read: [
      '«Gentile B., ho letto il suo racconto d\'un fiato.» Cancellato: «Volevo che finisse».',
      '«Dodici personaggi, e nessuno resta in sospeso.» Cancellato: «Muoiono tutti. Anche quello che passava».',
      '«Purtroppo lo scaffale delle tragedie è al completo.» Cancellato: «Da quando scrive lei».',
      '«Provi dai filatori. Hanno molta pazienza.» Questa non è cancellata. È sottolineata due volte.',
    ],
    bySigrid: {
      reads: 'Una lettera per me. «Gentile SIGRID.» Finalmente qualcuno educato.',
      told: {
        axel: 'È per un certo B., temo. Nel suo racconto muoiono tutti, e lo respingono con molta grazia. Le parole vere sono cancellate.',
        esau: 'È per B. Dodici personaggi, dodici morti. Racconto rifiutato. Le frasi sincere sono quelle cancellate.',
        ludo: 'È per un certo B. Nel suo racconto muoiono tutti. Gli dicono che lo scaffale è pieno. Guardati intorno.',
      },
      retort: 'Le parti cancellate le ho saltate. Per educazione.',
    },
  },
  {
    id: 'casa-segreti', map: 'casa-segreti', at: { x: 4, y: 3 }, title: 'Quaderno dei segreti',
    read: [
      'Segreto 12: il fornaio compra il pane. Non dirlo a nessuno.',
      'Segreto 13: l\'oste cuce le monete nei cuscini. Non dirlo a chi ci dorme.',
      'Segreto 14: i racconti di B. non piacciono a nessuno. Muoiono sempre tutti. Non dirlo a B.',
      'Segreto 15: a B. scriviamo che manca lo spazio sugli scaffali. C\'è chi non ha scaffali.',
      'Segreto 16: B. ha ringraziato. La lettera sapeva di palude e da allora dormo male. Questo dillo pure.',
    ],
    bySigrid: {
      reads: 'Un quaderno di segreti. Il primo è SIGRID. Il secondo non ve lo dico.',
      told: {
        axel: 'I racconti di un certo B. non piacevano a nessuno: morivano sempre tutti. A lui scrissero che mancava lo spazio. Che pena.',
        esau: 'Il segreto 14 dice che nei racconti di B. muoiono tutti e non piacciono. Il 15 dice che a lui hanno parlato di scaffali.',
        ludo: 'I racconti di B. non piacevano a nessuno. Muoiono sempre tutti. A lui hanno dato la colpa agli scaffali.',
      },
      retort: 'Ecco. Adesso non è più un segreto.',
    },
  },
  {
    id: 'casa-cuscini', map: 'casa-cuscini', at: { x: 7, y: 1 }, title: 'Libro degli ospiti',
    read: [
      'Stanza 1: «Cuscini ottimi. Il mio tintinna.»',
      'Stanza 2: «Sul comodino c\'era il racconto di un certo B. Alla fine dormono tutti. Poi ho capito che non dormivano.»',
      'Stanza 3: «Letto anch\'io. Ho passato la notte con la candela accesa. E con la stanza 2.»',
      'L\'oste: reso a B., con un cuscino in omaggio. Qui gli ospiti devono svegliarsi, almeno per pagare.',
    ],
    bySigrid: {
      reads: '«SIGRID, SIGRID, SIGRID.» Non ci ho mai dormito e già mi rimpiangono.',
      told: {
        axel: 'Parlano di un racconto di B. in cui muoiono tutti. L\'oste lo ha reso con un cuscino in omaggio. Un gesto squisito.',
        esau: 'Nel racconto di B. sembra che dormano. Sono tutti morti. L\'oste lo ha restituito, con un cuscino.',
        ludo: 'Un racconto di B., sul comodino. Muoiono tutti, e gli ospiti non dormono. Reso, con cuscino.',
      },
      retort: 'Un cuscino per un racconto. Ci sto.',
    },
  },
  {
    id: 'casa-frutteto', map: 'casa-frutteto', at: { x: 8, y: 1 }, title: 'Lunario del frutteto',
    read: [
      'Luna nuova. Piantati sei meli in fila. La fila non è d\'accordo.',
      'Mezza luna. B. manda un racconto su un melo. Il melo muore. Muoiono il contadino, la moglie e le pere, che non c\'entravano.',
      'Luna piena. Rimandato con una cesta di mele, per il disturbo. Ho scritto che di libri non me ne intendo.',
      'Luna calante. Mi è tornato il manico della cesta. Morsicato.',
    ],
    bySigrid: {
      reads: 'Qui ci sono disegnate le lune. Piena, mezza, SIGRID.',
      told: {
        axel: 'B. aveva dedicato un racconto a un melo. Muoiono tutti, pere comprese. Il contadino lo ha reso con una cesta di mele. Che signore.',
        esau: 'Nel racconto di B. muoiono tutti, anche le pere. Rimandato con una cesta di mele. È tornato solo il manico.',
        ludo: 'Un racconto di B. Muore anche la frutta. Lo rimandano con una cesta di mele. Lui si mangia la cesta.',
      },
      retort: 'Le lune, però, le ho lette bene.',
    },
  },
  {
    id: 'magazzino', map: 'magazzino', at: { x: 7, y: 5 }, title: 'Verbale della serata',
    read: [
      'Primo boccale. Si legge un racconto di B.: una cena tra vecchi amici. Promette bene.',
      'Terzo boccale. È morto il cuoco. Gli amici chiedono il bis.',
      'Quinto boccale. Sono morti tutti. Si brinda a ognuno, per nome. Al cane due volte.',
      'Settimo boccale. Si scrive a B. che è bellissimo, bellissimo, ma no. Firmano i presenti. Firma anche la botte.',
    ],
    bySigrid: {
      reads: 'La scrittura peggiora a ogni riga. In fondo dice SGIRID.',
      told: {
        axel: 'È il verbale di una lettura. Nel racconto di B. muoiono tutti. Lo hanno respinto con grande affetto, e poca mira.',
        esau: 'Sette boccali, un racconto di B., tutti morti. Nel racconto. L\'hanno rifiutato, e una firma è di una botte.',
        ludo: 'Hanno letto B. e hanno bevuto. Muoiono tutti. Gli hanno detto di no prima di cadere dalla sedia.',
      },
      retort: 'La firma più bella è quella tonda.',
    },
  },
  {
    id: 'tintoria', map: 'tintoria', at: { x: 10, y: 7 }, title: 'Ricettario dei colori',
    read: [
      'Rosso: robbia, tre bagni. Blu: guado, cinque bagni. Nero: come il blu, ma distratti.',
      'Verde: lo chiede B., per una copertina. Il campione è duro, lucido, grande come un piatto. Non è stoffa.',
      'Il racconto parla di noi. I tintori cadono nel tino uno dopo l\'altro. L\'ultimo, per educazione.',
      'Risposto: bella tinta, ma i libri non li trattiamo. Il campione l\'ho tenuto. Non stinge, e ferma la porta.',
    ],
    bySigrid: {
      reads: 'Ricette. Si prende SIGRID, si aggiunge acqua, e viene verde.',
      told: {
        axel: 'I tintori rifiutano un racconto di B. in cui muoiono tutti nel tino. Del suo campione di verde, però, sono molto grati.',
        esau: 'Nel racconto di B. i tintori muoiono tutti. Rifiutato. Il suo campione di verde è rigido e non è stoffa.',
        ludo: 'Un racconto di B. Tutti morti nel tino. No, grazie. Il campione verde se lo sono tenuto: ferma la porta.',
      },
      retort: 'SIGRID non stinge. Questo c\'è scritto di sicuro.',
    },
  },
  {
    id: 'casa-filatori', map: 'casa-filatori', at: { x: 7, y: 4 }, title: 'Biglietti tra i turni',
    read: [
      'Turno di giorno: altro racconto di B. Il filo è buono, ma lo taglia sempre nello stesso punto.',
      'Turno di notte: letto. Erano sei fratelli. Adesso no.',
      'Turno di giorno: rispondete voi, con tatto. Ditegli che siamo commossi e che abbiamo le mani occupate.',
      'Turno di notte: fatto. Per abitudine ho chiuso con «a presto». Scusate.',
    ],
    bySigrid: {
      reads: '«SIGRID?» «SIGRID!» Si scrivevano tra loro. Litigavano per me.',
      told: {
        axel: 'Cercavano il modo di dire no a B. senza ferirlo. Nei suoi racconti muoiono tutti. Hanno chiuso con «a presto». Capisco la fatica.',
        esau: 'Rifiutano un racconto di B. in cui muoiono tutti, e poi scrivono «a presto». Le due cose non vanno insieme.',
        ludo: 'Dovevano dire no a B. Muoiono sempre tutti. Hanno chiuso con «a presto». Sembra una lettera di Axel.',
      },
      retort: 'A me «a presto» non lo scrive mai nessuno. Hanno paura.',
    },
  },
  {
    id: 'mulino', map: 'mulino', at: { x: 8, y: 1 }, title: 'Lettera al mugnaio',
    read: [
      '«Egregio, lei mi loda la carta. Del finale non dice nulla. B.»',
      'Sotto, a matita: «Nel finale muore il mugnaio. Il mugnaio sono io.»',
      '«Muoiono tutti, è un classico. Ma al mulino, immagino, arriva soltanto il grano.»',
      'Sotto, a matita: «Arriva anche l\'acqua.»',
      'Più sotto: «Risposto che la carta è davvero ottima. Firma con un\'unghia: ha bucato il foglio.»',
    ],
    bySigrid: {
      reads: 'Due che si scrivono sullo stesso foglio. Uno è SIGRID. Anche l\'altro.',
      told: {
        axel: 'Un certo B. vuole un parere sul finale. Muoiono tutti, mugnaio compreso. Il mugnaio, da gran signore, gli loda la carta.',
        esau: 'B. firma con un\'unghia. Nel suo racconto muoiono tutti, anche il mugnaio. Il mugnaio risponde che la carta è ottima.',
        ludo: 'Nel racconto di B. muoiono tutti. Anche il mugnaio, che gli fa i complimenti per la carta.',
      },
      retort: 'La carta è ottima. L\'ho notato subito.',
    },
  },
];

const nameOf = (id: HeroId): string => HEROES.find((hero) => hero.id === id)!.name;
const standing = (party: Readers, id: HeroId): boolean => party.some((hero) => hero.id === id && hero.hp > 0);
/** I compagni in piedi, sempre nello stesso ordine: la fila del gruppo non cambia chi parla. */
const companions = (party: Readers): Companion[] => (['axel', 'esau', 'ludo'] as const).filter((id) => standing(party, id));

/** Vero se qualcuno capisce davvero che cosa c'è scritto. Sigrid da sola no: la lettura non conta. */
export const understood = (party: Readers): boolean => party[0]!.id !== 'sigrid' || companions(party).length > 0;

/** Ciò che si dice davanti a una lettura. Con Sigrid in testa i compagni in piedi si alternano di casa in casa. */
export function bookLines(book: Book, party: Readers): readonly Line[] {
  if (party[0]!.id !== 'sigrid') return book.read.map((text) => [book.title, text]);
  const { reads, told, retort } = book.bySigrid;
  const able = companions(party);
  const teller = able[BOOKS.indexOf(book) % able.length];
  return teller ? [['Sigrid', reads], [nameOf(teller), told[teller]], ['Sigrid', retort]] : [['Sigrid', reads]];
}

/** Dopo l'ultima lettura, una volta sola. Chi non è in piedi tace: quello che serve lo dice il narratore. */
export const booksSolved = (party: Readers): readonly Line[] => {
  const lines: readonly Line[] = [
    ['Cantastorie', 'Messe in fila, quelle carte avevano un autore solo. In cima alla collina, di B., ne conoscevano uno.'],
    ['Esau', 'Bandecus. Coincidono l\'unghia, il tetto e il finale.'],
    ['Ludo', 'Gli rifiutavano i racconti. Si è preso il libro.'],
    ['Axel', 'Sono stati tutti così gentili. Nessuno ha avuto il cuore di dirgli la verità.'],
    ['Sigrid', 'Se vuole un parere glielo do io. Ho letto tutto.'],
    ['Cantastorie', 'Con un drago non avrebbero saputo da dove cominciare. Con un autore sì: dai suoi racconti.'],
  ];
  return lines.filter(([who]) => HEROES.every(({ id, name }) => name !== who || standing(party, id)));
};

/** In Tratta, dopo l'offerta e prima del tiro, solo con tutte le letture. */
export const BOOKS_PLEA: readonly Line[] = [
  ['Cantastorie', 'Poi qualcuno nominò i racconti firmati «B.». Il drago dimenticò di sembrare annoiato.'],
  ['Bandecus', 'Mi risposero tutti con estrema cortesia. Che cosa non andasse, non me lo scrisse nessuno.'],
];
