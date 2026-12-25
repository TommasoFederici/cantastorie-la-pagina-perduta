import type { Answer, Parley, Speech } from '../../engine/parley';
import type { HeroId } from '../heroes';

// Trattare con Bandecus (docs/archivio/ultima-pagina/ROADMAP.md, 4.F). Dialoghi in docs/12-dialoghi.md.
// Chi è KO tace: l'integrazione toglie le sue righe. Per questo ogni blocco ha anche una riga del narratore o di
// Bandecus, nessuno risponde a un eroe in modo da restare appeso, e ogni domanda finisce con Bandecus.

export type OfferId = 'oro' | 'lettore' | 'racconto' | 'parte';
export interface Scene { plea: readonly Speech[]; won: readonly Speech[]; lost: readonly Speech[] }
export interface Offer extends Scene { label: string; detail: string }
/** Il lettore ha una scena per ogni eroe offerto. */
export interface ReaderOffer { label: string; detail: string; readers: Record<HeroId, Scene> }

const answer = (shift: number, text: string, ...reply: Speech[]): Answer => ({ shift, text, reply });

export const TREAT: Parley = {
  base: 25, min: 20, max: 28,
  questions: [
    {
      ask: [['Bandecus', 'Volete parlare. Lo fanno in molti, di solito quando hanno già perso il filo.'], ['Bandecus', 'Perché dovrei ascoltarvi?']],
      answers: [
        answer(-2, 'Perché vuole sapere come finisce',
          ['', 'Il drago si ferma con la pagina a mezz\'aria.'], ['Bandecus', 'Che insinuazione volgare. Proseguite.']),
        answer(0, 'Perché è tardi, e siamo tutti stanchi',
          ['Bandecus', 'È tardi da tre anni. Io mi sono organizzato.'], ['Ludo', 'Si vede dal cuscino.']),
        answer(1, 'Perché glielo chiediamo per favore',
          ['Bandecus', 'Per favore. Lo leggo spesso, di solito poco prima di un incendio.'], ['Axel', 'Il mio era sincero.']),
        answer(2, 'Perché siamo in quattro',
          ['Bandecus', 'Quattro. Ho letto elenchi più lunghi. Alcuni avevano perfino una trama.'], ['Sigrid', 'Io conto per tre.']),
      ],
    },
    {
      ask: [['Bandecus', 'E del villaggio che cosa mi importa?']],
      answers: [
        answer(-2, 'Niente. Ma i personaggi fermi annoiano',
          ['Bandecus', 'Il mugnaio muore nello stesso modo da tre anni.'], ['', 'Il drago resta sulla pagina, senza leggerla.']),
        answer(0, 'Ci abita della gente',
          ['Bandecus', 'Della gente. Sì. Compare spesso, soprattutto nei capitoli di mezzo.'], ['Esau', 'Compare anche a colazione. L\'ho vista.']),
        answer(1, 'Nonna Ortica si arrabbia',
          ['Bandecus', 'La signora del tappeto. Le sue sfuriate occupano mezzo libro.'], ['', 'Il drago controlla, per scrupolo, che la porta sia chiusa.']),
        answer(2, 'È nostro',
          ['Bandecus', 'Vostro. Che parola comoda. La usano anche i miei fedeli, per le cose altrui.'], ['Ludo', 'Anch\'io.']),
      ],
    },
    {
      ask: [['Bandecus', 'Che finale mi proponete?']],
      answers: [
        answer(-2, 'Uno che non ha previsto',
          ['Bandecus', 'Li ho previsti tutti.'], ['', 'Poi tace. Conta qualcosa sulle unghie, e ricomincia da capo.']),
        answer(0, 'Uno breve',
          ['Bandecus', 'Breve. Almeno avete rispetto per l\'ora.']),
        answer(1, 'Uno lieto',
          ['Bandecus', 'Lieto. Con le nozze, immagino, e qualcuno che porta una torta.'], ['Axel', 'La torta si può organizzare.']),
        answer(2, 'Quello in cui lei perde',
          ['Bandecus', 'Coraggioso. È il finale di tutte le prime stesure.'], ['Sigrid', 'Perché è buono.']),
      ],
    },
  ],
};

/** Il colpo di coda che toglie di mezzo il lettore bocciato. */
const tail = (name: string): Speech => ['', `Un colpo di coda, senza alzarsi, ${name === 'Esau' ? 'ed' : 'e'} ${name} non si rialza. Si combatte in tre.`];

export const OFFERS: Record<Exclude<OfferId, 'lettore'>, Offer> & { lettore: ReaderOffer } = {
  oro: {
    label: 'Offrire tutto l\'oro',
    detail: 'Ogni moneta del gruppo, fino all\'ultima.',
    plea: [
      ['', 'Le monete finiscono tra le offerte, tutte insieme. Fanno un rumore breve.'],
      ['Ludo', 'Le conti dopo. Così non vedo.'],
      ['Bandecus', 'State cercando di comprarmi. Almeno è un genere che conosco.'],
    ],
    won: [
      ['Bandecus', 'Con questo si paga un autore. Troverò F.K. Cola, e gli farò scrivere altre storie.'],
      ['', 'Il drago raccoglie le monete nel risvolto di un\'ala. Non ne dimentica una.'],
      ['Ludo', 'Nemmeno una.'],
    ],
    lost: [
      ['Bandecus', 'Ho già dell\'oro. Ci dormo sopra, ed è scomodo.'],
      ['', 'Il drago spinge via le monete con la coda, chiude il libro e si alza. Si combatte.'],
    ],
  },
  lettore: {
    label: 'Offrire un lettore',
    detail: 'Uno di voi resta a leggergli ad alta voce per una stagione.',
    readers: {
      esau: {
        plea: [
          ['Esau', 'Resto io. Leggo tutto, anche le note. Mi servono gli orari dei pasti.'],
          ['Bandecus', 'Anche le note. Nessuno legge le note.'],
        ],
        won: [
          ['Bandecus', 'Una stagione. In autunno ve lo restituisco, annotato.'],
          ['Esau', 'Preferisco tornare senza annotazioni.'],
          ['', 'Esau si siede accanto al libro, alla distanza concordata, e comincia.'],
        ],
        lost: [
          ['', 'Esau apre il libro e legge con cura anche la dedica. Non era per il drago.'],
          ['Bandecus', 'Quella pagina si salta. Si è sempre saltata.'],
          tail('Esau'),
        ],
      },
      sigrid: {
        plea: [
          ['Sigrid', 'Resto io. Leggo benissimo. Soprattutto ad alta voce.'],
          ['Bandecus', 'Una barbara lettrice. Non ne avevo ancora catalogate.'],
        ],
        won: [
          ['', 'Sigrid apre il libro al contrario e attacca con una caccia al cinghiale.'],
          ['Bandecus', 'Non è quello che c\'è scritto. È meglio. Resta per una stagione.'],
          ['Sigrid', 'Io leggo sempre così.'],
        ],
        lost: [
          ['', 'Sigrid apre il libro e legge con grande sicurezza: «SIGRID SIGRID SIGRID.»'],
          ['Bandecus', 'Il capitolo, così, perde qualcosa.'],
          tail('Sigrid'),
        ],
      },
      ludo: {
        plea: [
          ['Ludo', 'Resto io. Leggo piano e poco.'],
          ['Bandecus', 'Un lettore conciso. Una contraddizione. Mi incuriosisce.'],
        ],
        won: [
          ['Bandecus', 'Salta le descrizioni e arriva ai fatti. Non ci avevo mai pensato. Rimane.'],
          ['Ludo', 'Una stagione. Non un giorno di più.'],
          ['', 'Il drago annuisce e gli fa posto sul letto di offerte.'],
        ],
        lost: [
          ['', 'Il primo capitolo, letto da Ludo, dura una frase: «Succedono cose.»'],
          ['Bandecus', 'Avete tagliato ottanta pagine di paesaggio. Le mie preferite.'],
          tail('Ludo'),
        ],
      },
      axel: {
        plea: [
          ['Axel', 'Sarei onorato di restare. La ringrazio per l\'occasione.'],
          ['Bandecus', 'Mi ringraziate in anticipo. Nessuno mi ringrazia, neanche dopo.'],
        ],
        won: [
          ['Bandecus', 'Buona dizione, nessuna fretta, chiede scusa alle virgole. Una stagione.'],
          ['Axel', 'Grazie. Qualcuno avvisi Graele che farò tardi. Anzi, no. Sì.'],
          ['', 'Axel si schiarisce la voce, con molto garbo, e comincia.'],
        ],
        lost: [
          ['', 'Axel legge con sentimento. Al terzo sospiro gli scappa una scintilla sul margine.'],
          ['Bandecus', 'Era una prima edizione.'],
          tail('Axel'),
        ],
      },
    },
  },
  racconto: {
    label: 'Un racconto ogni autunno',
    detail: 'Tornare ogni anno a raccontargli com\'è andata.',
    plea: [
      ['', 'La proposta è semplice: ogni autunno, un anno di notizie raccontate a voce.'],
      ['Axel', 'Porteremmo anche i biscotti.'],
      ['Bandecus', 'Un seguito a puntate. Avete idea di quanto poco succeda, in un anno?'],
    ],
    won: [
      ['Bandecus', 'Siete noiosi in un modo che non conoscevo. Mi piace. Me ne vado.'],
      ['Bandecus', 'Ogni primo giorno d\'autunno verrete a raccontarmi l\'anno. Con i dettagli. Tutti.'],
      ['Esau', 'Allora per me va bene. Ne ho molti.'],
    ],
    lost: [
      ['Bandecus', 'Un discorso commovente. Ho sbadigliato solo due volte.'],
      ['Bandecus', 'La risposta è no.'],
      ['', 'Il drago mette un segnalibro e si alza. Si combatte.'],
    ],
  },
  parte: {
    label: 'La parte migliore nel libro',
    detail: 'Scrivere il finale e dare a lui il ruolo più bello.',
    plea: [
      ['', 'La proposta: nel finale, la parte migliore tocca al drago.'],
      ['Axel', 'Scritta con ogni riguardo.'],
      ['Bandecus', 'Di solito mi tocca il mostro: poche battute e un punto debole tra le scaglie.'],
    ],
    won: [
      ['Bandecus', 'Con un monologo. Senza interruzioni. E nessuna scaglia mancante.'],
      ['Sigrid', 'Una scaglia piccola.'],
      ['Bandecus', 'Nessuna. Accetto, e me ne vado prima che scegliate gli aggettivi.'],
    ],
    lost: [
      ['Bandecus', 'La parte migliore ce l\'ho già: sto seduto e leggo.'],
      ['', 'Il drago si alza lo stesso, per la prima volta controvoglia. Si combatte.'],
    ],
  },
};

/** L'oro dà di più quanto più è: soglie e bonus non si mostrano. */
export const goldBonus = (coins: number): number => (coins >= 650 ? 4 : coins >= 450 ? 3 : coins >= 250 ? 2 : coins >= 100 ? 1 : 0);
export const OFFER_BONUS: Record<Exclude<OfferId, 'oro'>, number> = { lettore: 4, racconto: 1, parte: 2 };
