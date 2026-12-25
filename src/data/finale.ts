import type { Line } from './dialogues';
import type { HeroId } from './heroes';
import type { OfferId } from './parley/treat';
import type { TrickId } from './parley/trick';

export type EndingId = 'combattere' | 'trattare' | 'ingannare';
/** Come ci si è arrivati: ogni esito ha il suo racconto. */
export type Variant = 'battaglia' | OfferId | TrickId;
export interface Outcome { ending: EndingId; variant: Variant; /** Chi resta a leggere, solo con `lettore`. */ reader?: HeroId }

/** Dialoghi in docs/12-dialoghi.md. */
export const DRAGON_LINES = {
  before: [
    ['', 'Su un letto di offerte, un drago verde tiene aperto un libro con un\'unghia. Non alza gli occhi.'],
    ['Bandecus', 'Siete entrati dalla porta. I miei fedeli, in tre anni, non sono mai riusciti ad aprirla.'],
    ['Bandecus', 'E avete portato la mia ultima pagina. La sento da qui: sa di goblin.'],
    ['Esau', '«Mia» non è esatto.'],
    ['Bandecus', 'Una precisazione. Non ne ricevevo una da decenni. Datemela.'],
  ],
  // Se Esau è a terra: nessuno precisa, e Bandecus non può rispondergli.
  beforeWithoutEsau: [
    ['', 'Su un letto di offerte, un drago verde tiene aperto un libro con un\'unghia. Non alza gli occhi.'],
    ['Bandecus', 'Siete entrati dalla porta. I miei fedeli, in tre anni, non sono mai riusciti ad aprirla.'],
    ['Bandecus', 'E avete portato la mia ultima pagina. La sento da qui: sa di goblin.'],
    ['Bandecus', 'Nessuna obiezione? Datemela.'],
  ],
  again: [['Bandecus', 'Ancora voi. Ero a metà capitolo. Sono sempre a metà capitolo.']],
  leave: [['Bandecus', 'Chiudete la porta. Entra il villaggio.']],
  fight: [
    ['', 'La pagina si apre davanti al drago. È bianca.'],
    ['Sigrid', 'Il finale lo scriviamo noi.'],
    ['Bandecus', 'Bianca. Allora lo scrivo io. Ne ho uno pronto: muoiono tutti. È un classico.'],
    ['Ludo', 'Noi compresi?'],
    ['Bandecus', 'Voi soprattutto.'],
    ['', 'Il drago posa il libro. Per la prima volta in tre anni sembra sveglio.'],
  ],
  /** Quando sa già che la pagina è bianca. */
  fightKnown: [['Bandecus', 'La pagina. E la penna, già che ci siete.'], ['Sigrid', 'Vieni a prenderle.']],
  won: [
    ['Bandecus', 'Finale prevedibile. Lo avrei scritto meglio.'],
    ['', 'Il drago chiude gli occhi. Il miasma sale dal tetto sfondato come un sospiro e si disperde.'],
  ],
} satisfies Record<string, readonly Line[]>;

/** «Dategli la pagina». Tra `before` e `fallen` cadono tutti, solo per scena: pausa e buio. Con `after` torna la luce. */
export const HAND_OVER = {
  before: [
    ['', 'La pagina passa dalle vostre mani ai suoi artigli. La gira. La rigira. La annusa.'],
    ['Bandecus', 'È bianca. Meglio: ho sempre voluto scrivere.'],
    ['', 'Intinge un\'unghia nell\'inchiostro.'],
    ['Bandecus', '«Morirono tutti.» Punto.'],
  ],
  fallen: [['Bandecus', 'No. Frettoloso.']],
  after: [
    ['', 'Qualcosa viene cancellato con cura. Vi rialzate.'],
    ['Esau', 'Siamo morti per nove secondi.'],
    ['Ludo', 'Questa la riprendo io.'],
    ['', 'La pagina torna nel vostro zaino prima che il drago se ne accorga.'],
    ['Bandecus', 'Restituitela. Ci stavo prendendo gusto.'],
  ],
} satisfies Record<string, readonly Line[]>;

export const TITLES: Record<EndingId, string> = { combattere: 'L\'ultima pagina', trattare: 'Un finale d\'autore', ingannare: 'Un\'altra storia' };

export interface Tale { ending: EndingId; lines: readonly string[]; /** L'ultima frase, di chi guida. */ last: Record<HeroId, string> }
export const TALES: Record<Variant, Tale> = {
  battaglia: {
    ending: 'combattere',
    lines: [
      'All\'alba il libro è ancora aperto. L\'ultima pagina torna al suo posto, e combacia. È ancora bianca, e la penna è vostra.',
      'Il finale lo scrive chi ce l\'ha in mano.',
      'Esau detta i fatti, Axel aggiunge i ringraziamenti, Ludo toglie le parole di troppo. Sigrid controlla la calligrafia, tenendo il foglio al contrario.',
      'I morti tornano a letto. La strada, oltre il ponte, porta di nuovo da qualche parte.',
    ],
    last: {
      axel: '«Ho chiesto di aggiungere "grazie" in fondo. Me ne hanno concesso uno.»',
      esau: '«Le assi del ponte sono ancora ventisei. Domani possiamo aggiustarlo. L\'ho scritto anche nel libro, in nota.»',
      sigrid: '«L\'ho riletto tutto. È buono. Soprattutto la parte in alto.»',
      ludo: '«Fine.»',
    },
  },
  oro: {
    ending: 'trattare',
    lines: [
      'Bandecus parte al tramonto con il vostro oro. Va a cercare F.K. Cola, l\'autore, per fargli scrivere altre storie.',
      'Lo trova tre mesi dopo, in ritardo con tutte le consegne. Rovoscuro, Cola lo chiude in una riga. Il villaggio si sveglia lo stesso.',
      'Il villaggio è libero. Il gruppo è al verde. Nonna Ortica fa credito, e lo fa pesare.',
    ],
    last: {
      axel: '«L\'oro va e viene. Il nostro è andato. Ringrazio comunque chi lo ha portato.»',
      esau: '«Ci sono rimaste zero monete. È un conto facile.»',
      sigrid: '«Tutto quell\'oro per far scrivere qualcuno. Bastava chiedere a me.»',
      ludo: '«Non parlatemi.»',
    },
  },
  lettore: { // Le righe cambiano con chi resta: vedi READERS.
    ending: 'trattare', lines: [],
    last: {
      axel: '«Gli abbiamo preparato una torta di bentornato. Poi una seconda. La prima l\'ha assaggiata Sigrid.»',
      esau: '«Una stagione dura novantuno giorni. Il ritorno è stato il novantunesimo. Ho apprezzato.»',
      sigrid: '«Senza uno di noi il campo era troppo grande. Ma non l\'ho detto a nessuno. Neanche adesso.»',
      ludo: '«In quattro si mangia peggio. Va bene così.»',
    },
  },
  racconto: {
    ending: 'trattare',
    lines: [
      'Bandecus se ne va al tramonto, con il libro sotto un\'ala, senza l\'ultima pagina e senza salutare nessuno.',
      'Il miasma ci mette una settimana ad andarsene. Anche lui senza salutare.',
      'Sul calendario di Nonna Ortica c\'è un cerchio rosso, in autunno. Accanto ha scritto: «portare i dettagli».',
    ],
    last: {
      axel: '«Una promessa è una promessa. Porterò io i biscotti. Graele si è offerta di aiutarmi. Ho risposto "buonasera".»',
      esau: '«Ho cominciato a prendere appunti. Sono a pagina nove e non siamo ancora usciti dalla torre.»',
      sigrid: '«Lo abbiamo convinto a parole. Non raccontatelo in giro.»',
      ludo: '«Parlate voi.»',
    },
  },
  parte: {
    ending: 'trattare',
    lines: [
      'Il libro finisce bene. Soprattutto per il drago, che nelle ultime sei pagine non perde una battuta.',
      'Nel testo Bandecus è saggio, temuto e alto il doppio. I critici della valle parlano di un personaggio memorabile.',
      'Lui parte con una copia sotto l\'ala. L\'ha già sottolineata.',
      'Rovoscuro si sveglia a pagina nuova. Gli abitanti cercano il proprio nome e lo trovano, in piccolo.',
    ],
    last: {
      axel: '«Ci ha fatto dedicare mezza riga. La trovo una mezza riga molto generosa.»',
      esau: '«Il monologo dura undici minuti. Ne avevamo concordati dieci.»',
      sigrid: '«Io nel libro ci sono. L\'ho visto subito.»',
      ludo: '«Mi ha chiamato "il quarto uomo". Siamo in quattro. Fa niente.»',
    },
  },
  'finale-falso': {
    ending: 'ingannare',
    lines: [
      'Bandecus parte la notte stessa, verso la prima biblioteca della lista. Cerca il seguito.',
      'Il seguito non esiste. I bibliotecari, che sono gente prudente, gli dicono che è in prestito.',
      'A Rovoscuro il libro resta sul leggio, con una pagina bianca in fondo. Nessuno di voi ha fretta di riempirla.',
    ],
    last: {
      axel: '«Ho detto una bugia a un drago. Vi prego di non dirlo a mia madre.»',
      esau: '«Tecnicamente un seguito potrebbe esistere. Basta che F.K. Cola lo scriva prima che il drago lo trovi.»',
      sigrid: '«L\'ho letta io, la pagina. Con la voce giusta si legge qualunque cosa.»',
      ludo: '«Se torna, siamo fuori.»',
    },
  },
  rivelazione: {
    ending: 'ingannare',
    lines: [
      'Bandecus abbandona il libro a faccia in giù, che per un lettore è un insulto molto preciso.',
      'Scrive a F.K. Cola una lettera di quaranta pagine. Cola risponde con una cartolina: «Lo so.»',
      'Il drago cerca un\'altra storia, possibilmente già finita. Quella di Rovoscuro, intanto, ricomincia.',
    ],
    last: {
      axel: '«Mi è dispiaciuto rovinargli il finale. Gli ho mandato un biglietto. Senza anticipazioni.»',
      esau: '«Gli abbiamo detto la verità. Di solito va peggio.»',
      sigrid: '«Bianca. L\'avevo detto subito, io, che non c\'era scritto niente.»',
      ludo: '«Tre anni. Bastava girare pagina.»',
    },
  },
  registro: {
    ending: 'ingannare',
    lines: [
      'Quella notte la Congrega della Linfa Nera corre molto forte, in molte direzioni. Bandecus vola piano: ha la lista.',
      'Il drago non torna. Ha scoperto che il recupero crediti lo diverte più della letteratura.',
      'A Rovoscuro resta la quiete, un registro pieno di verde e una mucca, trovata viva e molto riposata.',
    ],
    last: {
      axel: '«Sono stato un revisore per undici minuti. Mi è piaciuto più di quanto dovrei ammettere.»',
      esau: '«Io ho detto solo cose vere. Le ho dette nell\'ordine più utile.»',
      sigrid: '«Lo abbiamo battuto con l\'aritmetica. Non so come sentirmi.»',
      ludo: '«Tre candelabri. Io ne ho contati quattro.»',
    },
  },
};

/** La stagione di chi è rimasto a leggere. Torna in autunno. */
export const READERS: Record<HeroId, readonly string[]> = {
  esau: [
    'Esau resta alla torre per una stagione. Legge tutto, anche le note, anche i numeri di pagina.',
    'Bandecus impara a fare domande brevi. Le risposte non lo sono, e scopre che non gli dispiace.',
    'Il primo giorno d\'autunno Esau torna in orario, con centosei pagine di osservazioni. Il drago se n\'è andato con la copia.',
  ],
  sigrid: [
    'Sigrid resta alla torre per una stagione. Tiene il libro aperto davanti a sé, sempre alla stessa pagina.',
    'Ne escono quarantuno storie. In tutte c\'è un cinghiale. Bandecus non ha mai chiesto a che capitolo fossero.',
    'In autunno Sigrid torna con una zanna di drago in prestito. Il drago parte in cerca di F.K. Cola. Vuole sapere che fine hanno fatto i cinghiali.',
  ],
  ludo: [
    'Ludo resta alla torre per una stagione. Finisce il libro in due giorni. Poi giocano a carte.',
    'Bandecus perde per la prima volta in quattro secoli. Chiede la rivincita. Anche la rivincita va così.',
    'In autunno Ludo torna con un candelabro in più. Il drago vola via leggero, e non solo di umore.',
  ],
  axel: [
    'Axel resta alla torre per una stagione. Legge con sentimento, e si ferma a chiedere se va tutto bene.',
    'Al capitolo dodici Bandecus si commuove, e dà la colpa alla polvere. Axel spolvera, per cortesia.',
    'In autunno Axel torna con una lettera di ringraziamento firmata da un drago. Graele era al cancello da un po\'. Passava di lì.',
  ],
};
export const taleLines = ({ variant, reader }: Outcome): readonly string[] => (variant === 'lettore' && reader ? READERS[reader] : TALES[variant].lines);
