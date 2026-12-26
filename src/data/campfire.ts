import type { Line } from './dialogues';
import type { HeroId } from './heroes';

/** Una volta per eroe, al falò: una scena e un vantaggio per la battaglia dopo. Effetti in core/battle.ts, `bless`. */
/** `opening`: il Cantastorie la ricorda all'inizio di quella battaglia. */
export interface Vigil { label: string; detail: string; lines: readonly Line[]; boon: string; opening: string }
export const VIGILS: Record<HeroId, Vigil> = {
  esau: { label: 'Esau racconta', detail: 'Una maledizione, dall\'inizio alla fine.', boon: 'Nella prossima battaglia la Difesa del nemico si vede subito.',
    opening: 'Esau ripassò l\'elenco della terza maledizione. Le difese le aveva già contate.',
    lines: [['Esau', 'Vi racconto la terza maledizione che ho imparato. Dura quattro minuti.'], ['Sigrid', 'Fa paura?'],
      ['Esau', 'A chi la riceve, sì. Contiene un elenco dei punti in cui una persona si rompe.'], ['Axel', 'È la favola della buonanotte più utile che abbia mai sentito.'],
      ['Esau', 'Grazie. La quarta è più lunga.'], ['Ludo', 'Buonanotte, Esau.']] },
  sigrid: { label: 'Sigrid allena tutti', detail: 'Non ha chiesto chi fosse d\'accordo.', boon: 'Nella prossima battaglia tutti hanno +1 a colpire e ai danni.',
    opening: 'Al falò Sigrid li aveva allenati tutti. I colpi venivano meglio, e nessuno osò lamentarsi.',
    lines: [['Sigrid', 'In piedi. Ci si allena.'], ['Axel', 'Adesso? Ti ringrazio, ma ho appena tolto gli stivali.'], ['Sigrid', 'I nemici non aspettano gli stivali.'],
      ['Esau', 'Axel ha mancato il tronco sei volte su nove.'], ['Ludo', 'Il tronco si è affezionato.'], ['Sigrid', 'Meglio. Domani colpirete anche voi. Io colpisco già.']] },
  ludo: { label: 'Ludo conta le monete', detail: 'Quelle degli altri.', boon: 'La prossima battaglia vinta dà il doppio delle monete.',
    opening: 'Al falò Ludo aveva contato le monete. Da quello scontro ne voleva il doppio.',
    lines: [['Ludo', 'Axel, hai un buco nella borsa.'], ['Axel', 'Davvero? Da quando?'], ['Ludo', 'Da quando siedi vicino a me.'],
      ['Esau', 'I bordi sono tagliati. Con una lama curva.'], ['Axel', 'Ludo, ti sarei grato se me le restituissi.'], ['Ludo', 'Le sto investendo. Al prossimo scontro mi ringrazi.']] },
  axel: { label: 'Axel cura il fuoco', detail: 'Con più garbo del necessario.', boon: 'Nella prossima battaglia il nemico comincia in fiamme.',
    opening: 'Axel lanciò la brace che si era portato dal falò.',
    lines: [['Axel', 'Se permettete, porto via una brace. Potrebbe servirci.'], ['Sigrid', 'In mano?'], ['Axel', 'Non scotta, se la si tratta con gentilezza. È quasi affettuosa.'],
      ['Ludo', 'Almeno una.'], ['Axel', 'Ludo.'], ['Esau', 'La brace è a seicento gradi. Consiglio comunque i guanti.']] },
};
