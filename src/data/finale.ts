import type { Line } from './dialogues';
import type { HeroId } from './heroes';

export type EndingId = 'combattere' | 'trattare' | 'ingannare';

/** Dialoghi in docs/12-dialoghi.md. */
export const DRAGON_LINES = {
  before: [
    ['', 'Su un letto di offerte, un drago verde tiene aperto un libro con un\'unghia. Non alza gli occhi.'],
    ['Bandecus', 'Siete entrati dalla porta. I miei fedeli, in tre anni, non sono mai riusciti ad aprirla.'],
    ['Bandecus', 'Fatemi indovinare. Siete qui per il villaggio, per la gloria, o perché vi hanno detto di non venire.'],
    ['Esau', 'Per il villaggio. Che ci avessero detto di non venire è vero, ma non è il motivo.'],
    ['Bandecus', 'Una risposta precisa. Non ne ricevevo una da decenni. Dunque: che cosa volete fare?'],
  ],
  again: [['Bandecus', 'Ancora voi. Ero a metà capitolo. Sono sempre a metà capitolo.']],
  leave: [['Bandecus', 'Chiudete la porta. Entra il villaggio.']],
  fight: [['Sigrid', 'Finalmente.'], ['Bandecus', 'Che scelta tradizionale. Attenti alle pietre: sono antiche.']],
  won: [
    ['Bandecus', 'Finale prevedibile. Lo avrei scritto meglio.'],
    ['', 'Il drago chiude gli occhi. Il miasma sale dal tetto sfondato come un sospiro e si disperde.'],
  ],
  treat: [
    ['Axel', 'Abbiamo risparmiato chi la serviva, quando abbiamo potuto. Le chiediamo la stessa cortesia per Rovoscuro.'],
    ['Bandecus', 'Li avete lasciati vivi. Quelli. Di proposito.'],
  ],
  treatWon: [
    ['Bandecus', 'Siete noiosi in un modo che non conoscevo. Mi piace. Me ne vado.'],
    ['Bandecus', 'In cambio, ogni primo giorno d\'autunno verrete a raccontarmi com\'è andato l\'anno. Con i dettagli.'],
    ['Esau', 'Quanti dettagli?'],
    ['Bandecus', 'Tutti.'],
    ['Esau', 'Allora per me va bene. Ne ho molti.'],
  ],
  treatLost: [['Bandecus', 'Un discorso commovente. Ho sbadigliato solo due volte.'], ['Bandecus', 'La risposta è no.']],
  trick: [
    ['Ludo', 'Revisori.'],
    ['Axel', 'Ehm. Precisamente. Siamo qui per il controllo annuale dei conti.'],
    ['Bandecus', 'Non ricordo di avere dei revisori.'],
    ['Esau', 'Pagina quaranta. Mancano quattromiladuecentododici monete. Sono alla voce «varie». Questo è vero.'],
  ],
  trickWon: [
    ['Bandecus', 'Varie. VARIE.'],
    ['Bandecus', 'Tre candelabri. Una mucca. Mi avevano detto che era morta di gioia.'],
    ['Sigrid', 'Ci dispiace per la mucca.'],
    ['Bandecus', 'Con permesso. Devo parlare con il mio personale.'],
  ],
  trickLost: [['Bandecus', 'Revisori. Con quelle facce.'], ['Bandecus', 'Il registro lo leggerò dopo. Con calma. Da solo.']],
} satisfies Record<string, readonly Line[]>;

export interface Ending { title: string; lines: readonly string[]; last: Record<HeroId, string> }
export const ENDINGS: Record<EndingId, Ending> = {
  combattere: {
    title: 'La fine del drago',
    lines: [
      'Il mattino dopo c\'è il sole. A Rovoscuro nessuno sa bene dove metterselo.',
      'I morti tornano a letto. Gli arbusti smettono di mordere. Quasi tutti.',
      'Nonna Ortica ha lavato il tappeto. Poi vi vede arrivare.',
    ],
    last: {
      axel: '«È stato un onore. Vi ringrazio, uno per uno. Anche il drago, per il tempo concesso.»',
      esau: '«Le assi del ponte sono ancora ventisei. Domani possiamo aggiustarlo. Ho già le misure.»',
      sigrid: '«Ce l\'avrei fatta anche da sola. Ma così è stato meglio.»',
      ludo: '«Fatto.»',
    },
  },
  trattare: {
    title: 'Il primo giorno d\'autunno',
    lines: [
      'Bandecus se ne va al tramonto, con il libro sotto un\'ala e senza salutare nessuno.',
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
  ingannare: {
    title: 'Alla voce «varie»',
    lines: [
      'Quella notte la Congrega della Linfa Nera corre molto forte, in molte direzioni. Bandecus vola piano: ha la lista.',
      'Il drago non torna. Ha scoperto che il recupero crediti lo diverte più della letteratura.',
      'A Rovoscuro resta la quiete, un registro pieno di verde e una mucca, trovata viva e molto riposata.',
    ],
    last: {
      axel: '«Ho detto una bugia a un drago. Vi prego di non dirlo a mia madre.»',
      esau: '«Io ho detto solo cose vere. Le ho dette nell\'ordine più utile.»',
      sigrid: '«Lo abbiamo battuto con l\'aritmetica. Non so come sentirmi.»',
      ludo: '«Tre candelabri. Io ne ho contati quattro.»',
    },
  },
};
