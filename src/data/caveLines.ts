import type { Line } from './dialogues';
import type { GroupId } from './gangs';
import type { HeroId } from './heroes';

// Dialoghi in docs/12-dialoghi.md, "La caverna". Le righe di chi è a terra non si dicono.
// I goblin parlano un italiano storto: sillabe scambiate, una per frase al massimo, e un filo di napoletano. Si devono capire al primo colpo.

export const FLOOD_WARNING: readonly Line[] = [
  ['Cantastorie', 'Era buio. Alle spalle avevano il canale. Sotto i piedi, qualcosa che scricchiolava e che nessuno volle illuminare.'],
  ['Ludo', 'Prego, Axel. Prima i coraggiosi.'],
  ['Cantastorie', 'La terra tremò.'],
  ['Voce nel buio', 'Tira \'a vela! \'A leva! No, chell\'ata!'],
];
export const WAKING: readonly Line[] = [
  ['Cantastorie', 'Si svegliarono legati, fradici, in una grotta che aveva il pregio di essere asciutta. Le borse non c\'erano più.'],
  ['Axel', 'State tutti bene? Vi ringrazio di essere vivi.'],
  ['Sigrid', 'Chi mi ha legata?'],
  ['Esau', 'Un nodo doppio, fatto da qualcuno che ne conosce mezzo.'],
  ['Cantastorie', 'Un goblin magro andava avanti e indietro con una lancia più alta di lui. Al collo aveva un cartellino: PASTOPERLUPI.'],
];

export const ROPE = {
  label: 'Corda', detail: 'Sfregarla contro la roccia tagliente.',
  tries: [
    'La corda era nuova. Se ne vantavano perfino i nodi.', 'Un filo cedette. Gli altri fecero finta di niente.', 'La corda cominciò a sfilacciarsi.',
    'Restava mezza corda, e parecchio orgoglio.', 'La tenevano insieme due fili e l\'abitudine.',
  ],
  won: 'La corda si spezzò. Il rumore fu minuscolo, il sollievo no.',
  gaveUp: 'Nessuno tirò. La corda ci pensò un momento, poi cadde da sola.',
  after: [['Cantastorie', 'Pastoperlupi li trovò in piedi. Guardò loro, guardò la corda, guardò la lancia.'], ['Pastoperlupi', 'Io stavo in pasua.']] as readonly Line[],
};

export interface Phrase { id: string; label: string; detail: string; shift: number; said: Line; won: readonly Line[]; lost: readonly Line[]; /** Resta svenuto a terra. */ faints?: boolean }
export const PHRASES: readonly Phrase[] = [
  { id: 'elogia', label: 'Elogia', detail: '«Che bel nome, Pastoperlupi.»', shift: -3,
    said: ['Cantastorie', 'Uno di loro disse: «Che bel nome, Pastoperlupi.»'],
    won: [['Pastoperlupi', 'Bello? Me l\'ha dato mammà. Diceva ch\'era n\'auguiro.'], ['Cantastorie', 'Sciolse i nodi, uno per uno, tirando su col naso.'], ['Pastoperlupi', 'Si chiedono, state ancora lagati.']],
    lost: [['Pastoperlupi', '\'O dite a tutt\'e Pastoperlupi.']] },
  { id: 'oro', label: 'Prometti oro', detail: '«Ti paghiamo appena ci liberi.»', shift: -1,
    said: ['Cantastorie', 'Uno di loro disse: «Ti paghiamo appena ci liberi.»'],
    won: [['Pastoperlupi', 'Quanto? No, zitti: sceglo io. Tre. Anzi, ddoje.'], ['Cantastorie', 'Contò sulle dita, si perse, e sciolse i nodi sulla fiducia.'], ['Ludo', 'Poteva dire uno.']],
    lost: [['Pastoperlupi', 'L\'oro \'o tenimmo già. Era \'o vostro.']] },
  { id: 'inganna', label: 'Inganna', detail: '«Gozzo ha detto di scioglierci.»', shift: 1,
    said: ['Cantastorie', 'Uno di loro disse: «Gozzo ha detto di scioglierci.»'],
    won: [['Pastoperlupi', 'Gozzo dice sempe cose. E quanno \'e dice, \'e dice in tanti.'], ['Cantastorie', 'Sciolse i nodi con l\'aria di chi esegue un ordine e non ne vuole altri.']],
    lost: [['Pastoperlupi', 'Tutti e uno? Starno. Uno \'e loro nun era d\'accordo.']] },
  { id: 'minaccia', label: 'Minaccia', detail: '«I lupi li conosciamo di persona.»', shift: 3,
    said: ['Cantastorie', 'Uno di loro disse: «I lupi li conosciamo di persona.»'],
    won: [['Pastoperlupi', 'Di per...'], ['Cantastorie', 'Svenne. Il coltello che teneva alla cintura scivolò fino ai loro piedi, con molta educazione.'], ['Axel', 'Grazie. E ci scusi.']],
    lost: [['Pastoperlupi', 'Allora satulateli. Dicite ca ogge nun pozzo.']], faints: true },
];
export const TALK = { label: 'Pastoperlupi', detail: 'Provare a convincere la guardia.', burned: 'Già detto. Non ha funzionato.' };
export const JAILER_LATER: readonly Line[] = [['Pastoperlupi', 'Ve sto sovregliando. \'A qua se sovreglia benissimo.']];
export const JAILER_OUT: readonly Line[] = [['Cantastorie', 'Pastoperlupi russava. Nel sonno contrattava con un lupo.']];

/** Prima dello scontro, la prima volta. Se si riprova si taglia corto. */
export const CAVE_BEFORE: Partial<Record<GroupId, readonly Line[]>> = {
  'goblin-1': [['Corazzato', 'Fremi! Stavate legati!'], ['Esau', 'Sì. Prima.'], ['Sgherro', 'Tre contro quattro. Simmo \'e cchiù.']],
  'goblin-2': [['Sgherro', '\'A llà se dorme. Avite pernotato?'], ['Sigrid', 'Sì.'], ['Corazzato', 'Nun ce sta nisciuna Sì ncopp\'a lista.']],
  'goblin-3': [['Corazzato', '\'A qua nun se passa. Gozzo penza.'], ['Ludo', 'Da solo?'], ['Sgherro', 'Mai.']],
  gozzo: [
    ['Gozzo', 'Nuje simmo Gozzo, re d\'o sotto, padorne d\'a leva. \'E tutt\'e ddoje \'e leve.'],
    ['Esau', 'Quale delle due apre la diga?'],
    ['Gozzo', 'Ce stammo lavoranno.'],
    ['Axel', 'Vostra maestà, saremmo qui per una pagina. La ringraziamo fin d\'ora.'],
    ['Gozzo', '\'A paggina è nostra! Finché \'a tenimmo nuje nun finisce niente. E chi nun finisce nun more.'],
    ['Ludo', 'Con Axel che racconta, si muore lo stesso.'],
  ],
};
export const CAVE_AGAIN: Partial<Record<GroupId, readonly Line[]>> = {
  'goblin-1': [['Corazzato', 'N\'ata vota vuje! V\'avevamo rimesso a sopto!']], 'goblin-2': [['Sgherro', 'Chiano. Ce sta chi drome.']],
  'goblin-3': [['Corazzato', 'Gozzo penza ancora.']], gozzo: [['Gozzo', 'Ce site macanti. A dduje \'e nuje, armeno.']],
};
export const CAVE_WON: Partial<Record<GroupId, readonly Line[]>> = {
  'goblin-1': [['Cantastorie', 'I goblin si trascinarono via nel buio. Poco più avanti c\'era un fuoco, e due casse dall\'aria familiare.']],
  'goblin-2': [['Cantastorie', 'I goblin tornarono a dormire. Uno chiese se poteva avere la sua pentola.']],
  'goblin-3': [['Cantastorie', 'Il passaggio era libero. Si sentiva l\'acqua, trattenuta da qualcosa che non ne aveva voglia.']],
};
export const STUFF_FIRST: readonly Line[] = [['Cantastorie', 'Stavano per andarci a mani vuote. La loro roba era nelle casse accanto al fuoco, giù al deposito.']];
export const STUFF_BACK: readonly Line[] = [
  ['Cantastorie', 'Nelle casse c\'era tutta la loro roba. Qualcuno l\'aveva divisa in «brilla» e «non brilla».'],
  ['Esau', 'Ho contato. Non manca niente.'],
  ['Ludo', 'Dilettanti.'],
];
export const STUFF_GONE: readonly Line[] = [['Cantastorie', 'Le casse erano vuote. Restava un cartellino: NON BRILLA.']];
export const CAVE_DEFEAT: readonly Line[] = [
  ['Cantastorie', 'Si svegliarono nella grotta della prigione, interi e di cattivo umore.'], ['Pastoperlupi', 'V\'aggio rimesso qua. Legarvi no: po\' ve scogliete, e ce resto male.'],
];

/** Dopo Gozzo: la pagina, poi l'anello. */
export const PAGE_FOUND: readonly Line[] = [
  ['Gozzo', 'Basta! Ce arrennimmo. Tutti, tranne uno, ma \'o convincimmo.'],
  ['Cantastorie', 'Da sotto la corona tirò fuori un foglio piegato in quattro.'],
  ['', 'Ottieni: l\'ultima pagina.'],
  ['Cantastorie', 'Sigrid fu la prima ad aprirla. La guardò a lungo.'],
  ['Sigrid', 'Non c\'è scritto niente.'],
  ['Ludo', 'Certo, Sigrid.'],
  ['Axel', 'La leggeremo con calma, alla luce. Grazie, Sigrid.'],
];
export const RING_FOUND: readonly Line[] = [
  ['Cantastorie', 'Dall\'orecchio di Gozzo si staccò l\'orecchino. Rotolò fino ai loro piedi: era un anello.'],
  ['Gozzo', 'È nostro! Ce l\'ha ragalato \'o dito \'e quaccheduno.'],
  ['Gozzo', '\'O tessssoro mio!'],
  ['Esau', 'Quattro esse. Ne bastava una.'],
];
export const RING_ASK = { note: 'Infilare l\'anello. Che cosa può andare storto.', vanish: (name: string) => `${name} infilò l'anello. Poi, semplicemente, non c'era più.`, back: (name: string) => `${name} ricomparve nello stesso punto. L'anello aveva smesso di brillare.` };
/** Ciò che dicono gli altri mentre non lo si vede. */
export const RING_LINES: Record<HeroId, readonly Line[]> = {
  axel: [['Ludo', 'Finalmente Graele ti vede per quello che sei.'], ['Sigrid', 'Era qui. Sento ancora le scuse.']],
  ludo: [['Axel', 'Ludo? Dove sei? Rispondi, ti prego. Grazie.'], ['Esau', 'È dove era prima. Manca solo la parte visibile.'], ['Sigrid', 'Contate le monete.']],
  esau: [['Axel', 'Esau, ci senti?'], ['Sigrid', 'Esau?'], ['Cantastorie', 'Una voce, precisa, venne dal punto in cui stava: «Sì. Sono invisibile, non sordo.»']],
  sigrid: [['Ludo', 'Sigrid è sparita. Si vedono solo i lividi degli altri.'], ['Axel', 'Sigrid, ti prego, non fare niente di brusco.'], ['Cantastorie', 'Qualcosa di brusco rovesciò uno sgabello.']],
};
export const RING_NOTE = 'Un anello scarico. Prima faceva qualcosa.';
/** Dopo l'anello: dalla caverna si esce solo dal canale. */
export const WAY_OUT: Line = ['Cantastorie', 'Si usciva da dove erano entrati: giù lungo il letto del fiume, fino al canale.'];

export const CONFESSION: readonly Line[] = [
  ['Gozzo', 'L\'avimmo strappata nuje. Senza finale nun se more: ce pareva frubo.'],
  ['Esau', 'E ha funzionato?'],
  ['Gozzo', 'Nun murimmo. Ma è marteddì \'a tre anni.'],
  ['Gozzo', '\'O drago nun l\'ha mai capito. Crede \'e leggere chiano. E l\'anticipazioni \'e odia: ce n\'avimmo fatta una, e ha soffiato fino a sera.'],
];
export const GOZZO_LATER: readonly Line[] = [['Gozzo', 'Si scrivete \'a fine, mettetece pure a nuje. Tutti e uno.']];
