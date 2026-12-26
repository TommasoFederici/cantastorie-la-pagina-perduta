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
    ['Cantastorie', 'Su un letto di offerte, un drago verde teneva aperto un libro con un\'unghia. Non alzò gli occhi.'],
    ['Bandecus', 'Siete entrati dalla porta. I miei fedeli, in tre anni, non sono mai riusciti ad aprirla.'],
    ['Bandecus', 'E avete portato la mia ultima pagina. La sento da qui: sa di goblin.'],
    ['Esau', '«Mia» non è esatto.'],
    ['Bandecus', 'Una precisazione. Non ne ricevevo una da decenni. Datemela.'],
  ],
  // Se Esau è a terra: nessuno precisa, e Bandecus non può rispondergli.
  beforeWithoutEsau: [
    ['Cantastorie', 'Su un letto di offerte, un drago verde teneva aperto un libro con un\'unghia. Non alzò gli occhi.'],
    ['Bandecus', 'Siete entrati dalla porta. I miei fedeli, in tre anni, non sono mai riusciti ad aprirla.'],
    ['Bandecus', 'E avete portato la mia ultima pagina. La sento da qui: sa di goblin.'],
    ['Bandecus', 'Nessuna obiezione? Datemela.'],
  ],
  again: [['Bandecus', 'Ancora voi. Ero a metà capitolo. Sono sempre a metà capitolo.']],
  leave: [['Bandecus', 'Chiudete la porta. Entra il villaggio.']],
  fight: [
    ['Cantastorie', 'La pagina si aprì davanti al drago. Era bianca.'],
    ['Sigrid', 'Il finale lo scriviamo noi.'],
    ['Bandecus', 'Bianca. Allora lo scrivo io. Ne ho uno pronto: muoiono tutti. È un classico.'],
    ['Ludo', 'Noi compresi?'],
    ['Bandecus', 'Voi soprattutto.'],
    ['Cantastorie', 'Il drago posò il libro. Per la prima volta in tre anni sembrava sveglio.'],
  ],
  /** Quando sa già che la pagina è bianca. */
  fightKnown: [['Bandecus', 'La pagina. E la penna, già che ci siete.'], ['Sigrid', 'Vieni a prenderle.']],
  won: [
    ['Bandecus', 'Finale prevedibile. Lo avrei scritto meglio.'],
    ['Cantastorie', 'Il drago chiuse gli occhi. Il miasma salì dal tetto sfondato come un sospiro e si disperse.'],
  ],
} satisfies Record<string, readonly Line[]>;

/** «Dategli la pagina». Tra `before` e `fallen` cadono tutti, solo per scena: pausa e buio. `fallen` si sente al buio, e intanto si rialzano. Con `after` torna la luce. */
export const HAND_OVER = {
  before: [
    ['Cantastorie', 'La pagina passò dalle loro mani ai suoi artigli. La girò. La rigirò. La annusò.'],
    ['Bandecus', 'È bianca. Meglio: ho sempre voluto scrivere.'],
    ['Cantastorie', 'Intinse un\'unghia nell\'inchiostro.'],
    ['Bandecus', '«Morirono tutti.» Punto.'],
  ],
  fallen: [
    ['Bandecus', 'No. Frettoloso.'],
    ['Cantastorie', 'Qualcosa venne cancellato con cura. Si rialzarono.'],
  ],
  after: [
    ['Esau', 'Siamo morti per nove secondi.'],
    ['Ludo', 'Questa la riprendo io.'],
    ['Cantastorie', 'La pagina tornò nel loro zaino prima che il drago se ne accorgesse.'],
    ['Bandecus', 'Restituitela. Ci stavo prendendo gusto.'],
  ],
} satisfies Record<string, readonly Line[]>;

export const TITLES: Record<EndingId, string> = { combattere: 'L\'ultima pagina', trattare: 'Un finale d\'autore', ingannare: 'Un\'altra storia' };

export interface Tale { ending: EndingId; lines: readonly string[]; /** L'ultima frase, di chi guida. */ last: Record<HeroId, string> }
export const TALES: Record<Variant, Tale> = {
  battaglia: {
    ending: 'combattere',
    lines: [
      'All\'alba il libro era ancora aperto. L\'ultima pagina tornò al suo posto, e combaciava. Era ancora bianca, e la penna era loro.',
      'Il finale lo scrive chi ce l\'ha in mano, no?',
      'Esau dettò i fatti, Axel aggiunse i ringraziamenti, Ludo tolse le parole di troppo. Sigrid controllò la calligrafia, tenendo il foglio al contrario.',
      'I morti tornarono a letto. La strada, oltre il ponte, portava di nuovo da qualche parte.',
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
      'Bandecus partì al tramonto con il loro oro. Andò a cercare F.K. Cola, l\'autore, per fargli scrivere altre storie.',
      'Lo trovò tre mesi dopo, in ritardo con tutte le consegne. Rovoscuro, Cola lo chiuse in una riga. Il villaggio si svegliò lo stesso.',
      'Il villaggio era libero. Il gruppo era al verde. Nonna Ortica fece credito, e lo fece pesare.',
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
      'Bandecus se ne andò al tramonto, con il libro sotto un\'ala, senza l\'ultima pagina e senza salutare nessuno.',
      'Il miasma ci mise una settimana ad andarsene. Anche lui senza salutare.',
      'Sul calendario di Nonna Ortica comparve un cerchio rosso, in autunno. Accanto aveva scritto: «portare i dettagli».',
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
      'Il libro finì bene. Soprattutto per il drago, che nelle ultime sei pagine non perdeva una battuta.',
      'Nel testo Bandecus era saggio, temuto e alto il doppio. I critici della valle parlarono di un personaggio memorabile.',
      'Lui partì con una copia sotto l\'ala. L\'aveva già sottolineata.',
      'Rovoscuro si svegliò a pagina nuova. Gli abitanti cercarono il proprio nome e lo trovarono, in piccolo.',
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
      'Bandecus partì la notte stessa, verso la prima biblioteca della lista. Cercava il seguito.',
      'Il seguito non esisteva. I bibliotecari, che sono gente prudente, gli dissero che era in prestito.',
      'A Rovoscuro il libro restò sul leggio, con una pagina bianca in fondo. Nessuno di loro aveva fretta di riempirla.',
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
      'Bandecus abbandonò il libro a faccia in giù, che per un lettore è un insulto molto preciso.',
      'Scrisse a F.K. Cola una lettera di quaranta pagine. Cola rispose con una cartolina: «Lo so.»',
      'Il drago andò a cercarsi un\'altra storia, possibilmente già finita. Quella di Rovoscuro, intanto, ricominciò.',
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
      'Quella notte la Congrega della Linfa Nera corse molto forte, in molte direzioni. Bandecus volava piano: aveva la lista.',
      'Il drago non tornò. Aveva scoperto che il recupero crediti lo divertiva più della letteratura.',
      'A Rovoscuro restarono la quiete, un registro pieno di verde e una mucca, trovata viva e molto riposata.',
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
    'Esau restò alla torre per una stagione. Lesse tutto, anche le note, anche i numeri di pagina.',
    'Bandecus imparò a fare domande brevi. Le risposte non lo erano, e scoprì che non gli dispiaceva.',
    'Il primo giorno d\'autunno Esau tornò in orario, con centosei pagine di osservazioni. Il drago se ne andò con la copia.',
  ],
  sigrid: [
    'Sigrid restò alla torre per una stagione. Teneva il libro aperto davanti a sé, sempre alla stessa pagina.',
    'Ne uscirono quarantuno storie. In tutte c\'era un cinghiale. Bandecus non chiese mai a che capitolo fossero.',
    'In autunno Sigrid tornò con una zanna di drago in prestito. Il drago partì in cerca di F.K. Cola. Voleva sapere che fine avessero fatto i cinghiali.',
  ],
  ludo: [
    'Ludo restò alla torre per una stagione. Finì il libro in due giorni. Poi giocarono a carte.',
    'Bandecus perse per la prima volta in quattro secoli. Chiese la rivincita. Anche la rivincita andò così.',
    'In autunno Ludo tornò con un candelabro in più. Il drago volò via leggero, e non solo di umore.',
  ],
  axel: [
    'Axel restò alla torre per una stagione. Leggeva con sentimento, e si fermava a chiedere se andava tutto bene.',
    'Al capitolo dodici Bandecus si commosse, e diede la colpa alla polvere. Axel spolverò, per cortesia.',
    'In autunno Axel tornò con una lettera di ringraziamento firmata da un drago. Graele era al cancello da un po\'. Passava di lì.',
  ],
};
export const taleLines = ({ variant, reader }: Outcome): readonly string[] => (variant === 'lettore' && reader ? READERS[reader] : TALES[variant].lines);
