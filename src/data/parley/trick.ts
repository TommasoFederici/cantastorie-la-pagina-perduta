import type { Answer, Parley, Question, Speech } from '../../engine/parley';

// Ingannare Bandecus (docs/archivio/ultima-pagina/ROADMAP.md, 4.F). Dialoghi in docs/12-dialoghi.md.
// Chi è KO tace: stesse regole di treat.ts.

export type TrickId = 'finale-falso' | 'rivelazione' | 'registro';
export interface Trick {
  label: string;
  detail: string;
  bonus: number;
  plea: readonly Speech[];
  parley: Parley;
  won: readonly Speech[];
  lost: readonly Speech[];
}

const answer = (shift: number, text: string, ...reply: Speech[]): Answer => ({ shift, text, reply });
const parley = (...questions: Question[]): Parley => ({ base: 25, min: 20, max: 28, questions });

export const TRICKS: Record<TrickId, Trick> = {
  'finale-falso': {
    label: 'Leggergli un finale falso',
    detail: 'L\'ultima pagina in mano, e una storia inventata sul momento.',
    bonus: 4,
    plea: [
      ['Cantastorie', 'L\'ultima pagina si alzò davanti agli occhi del drago, dal lato giusto per non fargliela vedere.'],
      ['Bandecus', 'Volete leggermela voi? Prima di ascoltare, permettetemi qualche domanda.'],
    ],
    parley: parley(
      {
        ask: [['Bandecus', 'Chi l\'ha scritta?']],
        answers: [
          answer(-2, 'Non è firmata. È il suo difetto',
            ['Bandecus', 'F.K. Cola firma solo le copertine. Le pagine le nega.'], ['Cantastorie', 'Il drago si sporse di un palmo.']),
          answer(0, 'Un monaco',
            ['Bandecus', 'Un monaco. Ne conosco. Scrivono molto e finiscono poco.']),
          answer(1, 'Io',
            ['Bandecus', 'Voi. Che fortuna. E io che cercavo un certo F.K. Cola.']),
          answer(2, 'Lei',
            ['Bandecus', 'Io. Me ne ricorderei. Ricordo tutto quello che non ho finito.']),
        ],
      },
      {
        ask: [['Bandecus', 'La carta sembra nuova.']],
        answers: [
          answer(-2, 'Era chiusa al buio, tra le ossa',
            ['Cantastorie', 'Il drago annusò l\'aria, e per un momento chiuse gli occhi.'], ['Bandecus', 'Continuate.']),
          answer(0, 'È carta buona',
            ['Bandecus', 'La carta buona ha questo difetto: si lascia scrivere da chiunque.']),
          answer(1, 'È nuova',
            ['Bandecus', 'Nuova. Che sincerità riposante.'], ['Esau', 'Invecchierà.']),
          answer(2, 'Quale carta?',
            ['Bandecus', 'Quella che avete in mano.'], ['Ludo', 'Ah. Quella.']),
        ],
      },
      {
        ask: [['Bandecus', 'E il drago, alla fine?']],
        answers: [
          answer(-2, 'Se ne va, e nessuno capisce perché',
            ['Cantastorie', 'Il drago restò immobile a lungo.'], ['Bandecus', 'Senza spiegazioni. I critici ne parlerebbero per secoli.']),
          answer(0, 'Dorme',
            ['Bandecus', 'Dorme. Un finale riposato. Certi autori ci campano.']),
          answer(1, 'È felice',
            ['Bandecus', 'Felice. Poveretto. E che cosa fa, tutto il giorno?'], ['Sigrid', 'Mangia.']),
          answer(2, 'Muore',
            ['Bandecus', 'Naturalmente. Mi stupisce solo che non ci sia un cavaliere.'], ['Sigrid', 'Ci sono io.']),
        ],
      },
    ),
    won: [
      ['Cantastorie', 'Il drago ascoltò fino all\'ultima riga, inventata come tutte le altre.'],
      ['Bandecus', 'C\'è un seguito. Si capisce benissimo. Devo trovarlo.'],
      ['Esau', 'Nessuno ha detto che esiste.'],
      ['Cantastorie', 'Il drago non sentiva più: stava già scegliendo quali libri portarsi.'],
      ['Cantastorie', 'Della pagina si era già dimenticato. Restò a loro.'],
    ],
    lost: [
      ['Bandecus', 'La pagina è bianca. La vedo da qui, in controluce. Allora il finale lo scrivo io.'],
      ['Cantastorie', 'Il drago chiuse il libro senza segnare il punto e si alzò. E fu battaglia.'],
    ],
  },
  rivelazione: {
    label: 'Rivelargli il finale',
    detail: 'Dirgli come va a finire, senza aspettare che ci arrivi.',
    bonus: 3,
    plea: [
      ['Cantastorie', 'Qualcuno annunciò di sapere come finiva il libro. Il drago alzò un\'unghia.'],
      ['Bandecus', 'Se state per dirmelo, vi consiglio di pensarci. A lungo.'],
    ],
    parley: parley(
      {
        ask: [['Bandecus', 'State bluffando. Come fareste a saperlo?']],
        answers: [
          answer(-2, 'L\'abbiamo letto. Non le piacerà',
            ['Cantastorie', 'Il drago si coprì gli occhi con un\'ala. Poi lasciò uno spiraglio.']),
          answer(0, 'La pagina era in una caverna',
            ['Bandecus', 'Una caverna. Gli editori peggiorano.']),
          answer(1, 'Ce l\'ha detto un goblin',
            ['Bandecus', 'Un goblin. La qualità delle fonti mi commuove.'], ['Ludo', 'Parlava al plurale. Vale doppio.']),
          answer(2, 'L\'abbiamo sognato',
            ['Bandecus', 'Un sogno. Il rifugio di chi non ha preso appunti.'], ['Esau', 'Io li prendo anche dopo i sogni.']),
        ],
      },
      {
        ask: [['Bandecus', 'Non ditemelo. Ditemi solo chi muore.']],
        answers: [
          answer(-2, 'Nessuno. Ed è questo il brutto',
            ['Bandecus', 'Nessuno. Avevo puntato tutto sul mugnaio.'], ['Cantastorie', 'Il libro si abbassò. Di poco, ma si abbassò.']),
          answer(0, 'Qualcuno, come sempre',
            ['Bandecus', 'Come sempre. Un genere solido, il come sempre.']),
          answer(1, 'Un personaggio minore',
            ['Bandecus', 'Non esistono personaggi minori. Esistono lettori distratti.']),
          answer(2, 'Il drago',
            ['Bandecus', 'Il drago. Ma pensate. Che sorpresa assoluta.'], ['Sigrid', 'Prego.']),
        ],
      },
      {
        ask: [['Bandecus', 'E l\'ultima frase? Non ditela. Ditemi soltanto com\'è.']],
        answers: [
          answer(-2, 'Così corta che l\'ha quasi già letta',
            ['Cantastorie', 'Il drago, senza volerlo, aveva smesso di respirare.'], ['Bandecus', 'Insolenti.']),
          answer(0, 'Scritta in piccolo',
            ['Bandecus', 'In piccolo. Ormai si risparmia su tutto.']),
          answer(1, 'Molto bella',
            ['Bandecus', 'Molto bella. Si dice così delle frasi che non si ricordano.']),
          answer(2, 'Lunga, con una morale',
            ['Bandecus', 'Con una morale. Allora non ho nessuna fretta.'], ['Axel', 'Posso riassumerla, se preferisce.']),
        ],
      },
    ),
    won: [
      ['Cantastorie', 'Qualcuno lo disse piano: «Finisce con una pagina bianca.»'],
      ['Bandecus', 'Bianca. Tre anni. Per una pagina bianca.'],
      ['Bandecus', 'Con F.K. Cola ho chiuso. Tenetevelo, il vostro libro: non ho più voglia neanche di scriverlo.'],
      ['Cantastorie', 'Il drago posò il libro a faccia in giù, cosa che non aveva mai fatto, e se ne andò.'],
    ],
    lost: [
      ['Cantastorie', 'La frase non fece in tempo a finire.'],
      ['Bandecus', 'Detesto le anticipazioni. Perfino quelle sbagliate.'],
      ['Cantastorie', 'Offeso, Bandecus trattenne il fiato. Le pietre tremarono. E fu battaglia.'],
    ],
  },
  registro: {
    label: 'Mostrargli i conti della Congrega',
    detail: 'Fingersi revisori. Serve il registro delle offerte.',
    bonus: 5,
    plea: [
      ['Cantastorie', 'Il registro si aprì sotto il naso del drago, con l\'aria di un controllo annuale.'],
      ['Ludo', 'Revisori.'],
      ['Axel', 'Ehm. Precisamente. Siamo qui per il controllo annuale dei conti.'],
      ['Bandecus', 'Non ricordo di avere dei revisori.'],
      ['Esau', 'Pagina quaranta. Mancano quattromiladuecentododici monete, alla voce «varie». Questo è vero.'],
    ],
    parley: parley(
      {
        ask: [['Bandecus', 'E da quando avrei dei revisori?']],
        answers: [
          answer(-2, 'Da quando mancano i soldi',
            ['Cantastorie', 'Il drago avvicinò il registro con un\'unghia. Il libro, per una volta, aspettò.']),
          answer(0, 'Da sempre. Lavoriamo in silenzio',
            ['Bandecus', 'In silenzio. Una dote rara, che avete appena perso.']),
          answer(1, 'Da lunedì',
            ['Bandecus', 'Da lunedì. Qui è martedì da tre anni. Siete in ritardo, o molto in anticipo.']),
          answer(2, 'Ci ha assunti lei',
            ['Bandecus', 'Io. E vi avrei scelti così. Dovevo essere molto distratto.']),
        ],
      },
      {
        ask: [['Bandecus', 'I miei fedeli sono devoti. Perché dovrebbero sbagliare i conti?']],
        answers: [
          answer(-2, 'Non sbagliano. Scelgono',
            ['Cantastorie', 'Il drago contò le offerte del suo letto, una per una, con gli occhi.']),
          answer(0, 'Le due colonne non tornano',
            ['Bandecus', 'Le colonne tornano di rado. Anche nei templi.']),
          answer(1, 'Sono cattive persone',
            ['Bandecus', 'Naturalmente. Le ho prese per questo.'], ['Sigrid', 'Si picchiano male.']),
          answer(2, 'La devozione non sa far di conto',
            ['Bandecus', 'Un aforisma. Ci avete lavorato, si sente.']),
        ],
      },
      {
        ask: [['Bandecus', 'E voi, da tutto questo, che cosa ci guadagnate?']],
        answers: [
          answer(-2, 'La parcella',
            ['Cantastorie', 'Il drago annuì lentamente, come tra colleghi.'], ['Bandecus', 'Quanto?']),
          answer(0, 'È il nostro lavoro',
            ['Bandecus', 'Il lavoro. Ne ho sentito parlare. Nei libri.']),
          answer(1, 'La soddisfazione',
            ['Bandecus', 'La soddisfazione. Non compare in nessuna colonna.']),
          answer(2, 'Vogliamo solo aiutarla',
            ['Bandecus', 'Che premura. L\'ultimo che me l\'ha detto vendeva tuniche.']),
        ],
      },
    ),
    won: [
      ['Cantastorie', 'Il drago tornò a pagina quaranta. Lesse la voce «varie» due volte.'],
      ['Bandecus', 'Varie. VARIE.'],
      ['Bandecus', 'Tre candelabri. Una mucca. Mi avevano detto che era morta di gioia.'],
      ['Sigrid', 'Ci dispiace per la mucca.'],
      ['Bandecus', 'Con permesso. Devo parlare con il mio personale.'],
      ['Cantastorie', 'Partì senza chiedere della pagina. Restò a loro.'],
    ],
    lost: [
      ['Bandecus', 'Revisori. Con quelle facce.'],
      ['Bandecus', 'Il registro lo leggerò dopo. Prima la pagina.'],
      ['Cantastorie', 'Il drago lo chiuse, lo mise da parte e si alzò. E fu battaglia.'],
    ],
  },
};
