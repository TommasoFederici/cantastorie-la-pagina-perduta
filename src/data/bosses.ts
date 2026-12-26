import type { Cell } from '../core/grid';
import type { Foe } from './creatures';
import { HEROES } from './heroes';
import type { Line } from './dialogues';
import { LEDGER_EPITAPH } from './village';

export type BossId = 'cocciniglia' | 'broumotto' | 'gramigna';
/** Cosa è successo dopo la vittoria. Un capo assente non è ancora stato battuto. */
export type BossFate = 'spared' | 'banished';
export type BossFates = Partial<Record<BossId, BossFate>>;
/** Nell'ordine degli incavi sulla Porta di Pietra: goccia, ruota, radice. */
export const BOSS_IDS: readonly BossId[] = ['cocciniglia', 'broumotto', 'gramigna'];

/** Livello del capo in base ai sigilli già ottenuti: ogni ordine funziona. */
const BOSS_LEVELS = [6, 8, 10] as const;
export const sealCount = (fates: BossFates): number => BOSS_IDS.filter((id) => fates[id]).length;
export const sparedCount = (fates: BossFates): number => BOSS_IDS.filter((id) => fates[id] === 'spared').length;
export const bossLevel = (fates: BossFates): number => BOSS_LEVELS[Math.min(sealCount(fates), 2)]!;
export const DRAGON_LEVEL = 12;

// Numeri fissati col simulatore in tests/bosses.test.ts. Quelli di Bandecus, solo contro quattro, in tests/dragon.test.ts.
export const BOSS_FOES: Record<BossId | 'bandecus', Foe> = {
  cocciniglia: { name: 'Madama Cocciniglia', essence: 'miasma', speed: 5, hp: 5, noFlee: true, reward: 4, lesson: 8, trait: 'dress', dice: { 6: [2, 6], 8: [3, 6], 10: [3, 6] }, attack: 'Forbicioni',
    intro: 'Vi prende le misure con lo sguardo. Scuote la testa.' },
  broumotto: { name: 'Broumotto', essence: 'ossa', speed: 3, hp: 5.2, noFlee: true, reward: 4, lesson: 8, trait: 'orders', dice: { 6: [2, 6], 8: [3, 6], 10: [3, 6] }, attack: 'Bastone di Comando',
    intro: 'Fa scrocchiare le nocche. Poi il collo. Poi le ruote.' },
  gramigna: { name: 'Suor Gramigna', essence: 'rovo', speed: 4, hp: 4.7, noFlee: true, reward: 4, lesson: 8, trait: 'roots', dice: { 6: [2, 8], 8: [3, 6], 10: [3, 8] }, attack: 'Falce',
    special: { name: 'Abbraccio di Rovi', dice: [1, 6], inflicts: 'avvinghiato' }, intro: 'I rovi le si stringono addosso e richiudono ogni ferita.' },
  bandecus: { name: 'Bandecus', essence: 'miasma', speed: 6, hp: 7.9, power: 2, noFlee: true, trait: 'dragon', dice: { 12: [3, 6] }, attack: 'Zampata Svogliata',
    remarks: {
      move: 'Attaccate. Ma certo. Nessuno apre mai con una domanda.', item: 'Uno spuntino. Fate pure, io aspetto. Aspetto sempre.',
      guard: 'Vi difendete. Una pagina d\'attesa. Di solito le salto.', hide: 'Vi vedo. No, un momento. Non vi vedo.',
      crit: 'Questo l\'ho sentito. Annoterò la data.', fumble: 'Lo rifareste più lentamente? Vorrei descriverlo bene.',
    },
    intro: 'Mette un segnalibro. Non sembra preoccupato.' },
};

export interface Boss {
  seal: string; /** Sulla mappa esterna. */ door: Cell; /** Mappa di `cell`. */ map?: string; cell: Cell; doorLines: readonly Line[];
  before: readonly Line[]; again: readonly Line[]; beaten: readonly Line[];
  spared: readonly Line[]; banished: readonly Line[];
  /** Se resta al suo posto e gli si parla di nuovo. */
  later: readonly Line[];
  /** Lo stesso, ma con il registro delle offerte nello zaino. */
  laterWithLedger?: readonly Line[];
  /** Chi era posseduto: dopo la vittoria torna sé stesso e resta sempre, qualunque sia la scelta. */
  freed?: 'graele';
  /** I gregari che si vedono arrivare prima dello scontro. `door`: entrano da lì; senza, spuntano dal pavimento. I posti sono più del necessario: quelli del gruppo si saltano. */
  crew?: { door?: Cell; spots: readonly Cell[] };
  /** La scelta dopo la vittoria, se non riguarda il capo. */
  choice?: Record<BossFate, { label: string; detail: string }>;
  fate: Record<BossFate, string>;
}

const cells = (...list: [number, number][]): Cell[] => list.map(([x, y]) => ({ x, y }));

/** Dialoghi in docs/12-dialoghi.md. */
export const BOSSES: Record<BossId, Boss> = {
  cocciniglia: {
    seal: 'Sigillo della Goccia', door: { x: 84, y: 9 }, map: 'sartoria', cell: { x: 6, y: 2 },
    crew: { door: { x: 6, y: 10 }, spots: cells([4, 3], [8, 3], [9, 2], [3, 2], [3, 4], [9, 4], [10, 3]) },
    doorLines: [['Cartello', 'SARTORIA COCCINIGLIA. Non si fa credito. Non più.'], ['Cantastorie', 'Da dentro venne uno scatto di forbici. La porta era accostata, e dalla fessura usciva un filo verde.']],
    before: [
      ['Madama Cocciniglia', 'Pulitevi i piedi. Siete qui per pagare?'],
      ['Sigrid', 'No.'],
      ['Madama Cocciniglia', 'Quaranta tuniche, e nessuno è mai qui per pagare.'],
    ],
    again: [['Madama Cocciniglia', 'Ancora voi. E ancora con quegli orli.']],
    beaten: [
      ['Madama Cocciniglia', 'Basta così. Mi si scuce tutto.'],
      ['Cantastorie', 'Si sfilò dal collo una goccia di pietra blu.'],
      ['Madama Cocciniglia', 'Lo tenevo in pegno. Vale meno di una manica.'],
    ],
    spared: [['Ludo', 'Ho il mantello strappato.'], ['Madama Cocciniglia', 'Lo so. Soffro da quando siete entrati.'], ['Ludo', 'Quanto viene?'], ['Madama Cocciniglia', '...Lei paga?']],
    banished: [['Axel', 'La ringrazio per il sigillo. La strada è quella.'], ['Madama Cocciniglia', 'Vado. Ma il conto resta aperto.']],
    later: [['Madama Cocciniglia', 'Il mantello è pronto. No, non lo tocchi: lo rovina.']],
    laterWithLedger: [
      ['Esau', 'Nel registro le quaranta tuniche risultano pagate.'],
      ['Madama Cocciniglia', 'Pagate. E dov\'era, questo registro?'],
      ['Esau', 'Al cimitero. Sotto la lapide «Torno subito».'],
      ['Madama Cocciniglia', '...Mi passi le forbici.'],
    ],
    fate: { spared: 'Madama Cocciniglia riaprì la sartoria. Quaranta tuniche verdi diventarono ottime tende.', banished: 'Madama Cocciniglia andò a cucire in una città lontana. Ogni mese spediva il conto a Rovoscuro. Ogni mese era più alto.' },
  },
  broumotto: {
    seal: 'Sigillo della Ruota', door: { x: 88, y: 42 }, map: 'caserma', cell: { x: 6, y: 2 },
    doorLines: [['Cartello', 'CASERMA. Si entra puliti, si esce stanchi. Il contrario è diserzione.'], ['Cantastorie', 'Da dentro, un fischietto. Poi passi di corsa, poi un tonfo. Poi di nuovo il fischietto. Così, per ore.']],
    before: [
      ['Broumotto', 'In ritardo. Schiena dritta, mento su.'],
      ['Axel', 'Chiedo scusa, signore. Non siamo reclute.'],
      ['Broumotto', 'Si vede. Le reclute bussano.'],
    ],
    again: [['Broumotto', 'Di nuovo in piedi. Bene. Ricominciamo.']],
    beaten: [
      ['Broumotto', 'Alt. Basta così.'],
      ['Cantastorie', 'Sfilò dal mozzo una piccola ruota di pietra.'],
      ['Broumotto', 'Sono anni che lo spiego: prima si ascolta l\'ordine. Voi lo avete fatto.'],
    ],
    spared: [['Sigrid', 'Il villaggio non ha più guardie.'], ['Broumotto', 'Il villaggio non ne ha mai avute. Aveva me.'], ['Sigrid', 'Appunto.']],
    banished: [['Broumotto', 'Ordine ricevuto.'], ['Cantastorie', 'Uscì a schiena dritta. I novizi lo salutarono con la mano sbagliata.']],
    later: [['Broumotto', 'Oggi uno ha parato. Per sbaglio, ma ha parato.']],
    fate: { spared: 'Broumotto prese il comando della guardia di Rovoscuro. I novizi impararono a tenere il falcetto dal verso giusto. Quasi tutti.', banished: 'Broumotto andò ad addestrare le guardie di un\'altra valle. Da quelle parti nessuno arrivò più in ritardo.' },
  },
  gramigna: {
    seal: 'Sigillo della Radice', door: { x: 17, y: 3 }, map: 'cripta', cell: { x: 6, y: 2 },
    crew: { spots: cells([3, 5], [9, 5], [9, 7], [3, 7], [2, 5], [10, 5], [10, 7]) },
    doorLines: [
      ['Cantastorie', 'Dietro la porta della cripta qualcuno cantava piano. Era intonata, ed era la cosa peggiore.'],
      ['Axel', 'È Graele.'],
      ['Sigrid', 'La riconosci dal canto?'],
      ['Axel', 'La riconoscerebbe chiunque.'],
      ['Ludo', 'No.'],
      ['Cantastorie', 'La porta si aprì da sola. Sui cardini crescevano rovi.'],
    ],
    before: [
      ['Cantastorie', 'Suor Gramigna finì la strofa. Solo dopo si voltò.'],
      ['Axel', 'Graele! Stai... sei... buonasera.'],
      ['Suor Gramigna', 'Graele dorme. Io sono ciò che le è cresciuto addosso.'],
      ['Suor Gramigna', 'Lei sa cosa non le dici, Axel.'],
      ['Axel', 'Potremmo combattere, per favore?'],
    ],
    again: [['Suor Gramigna', 'Vi siete rialzati. Anche voi, dunque, avete radici.']],
    beaten: [
      ['Cantastorie', 'I rovi caddero. Graele aprì gli occhi, e poi la mano: dentro c\'era una radice di pietra, ancora tiepida.'],
      ['Graele', 'Ero venuta a cantare per loro. Duecento morti, e mi sono addormentata.'],
      ['Esau', 'Centottantasei. Ho contato le lapidi.'],
      ['Graele', 'Centottantasei. Grazie. È importante che qualcuno li conti.'],
      ['Axel', 'Graele, devo dirti una cosa. Io ti... ecco, io... ti volevo dire che... hai una foglia tra i capelli.'],
      ['Graele', 'Grazie, Axel.'],
      ['Ludo', 'Rimarrai vergine a vita.'],
      ['Esau', 'Si dice illibato.'],
      ['Cantastorie', 'A terra un ultimo rovo si muoveva ancora.'],
    ],
    freed: 'graele',
    choice: {
      spared: { label: 'Risparmia il rovo', detail: 'Graele lo ripianta al cimitero.' },
      banished: { label: 'Brucia il rovo', detail: 'Ci pensa Axel. Dei rovi non resta nulla.' },
    },
    spared: [['Graele', 'Lasciatelo a me. Piantato bene, terrà i morti a letto.'], ['Sigrid', 'E se ci riprova?'], ['Graele', 'Adesso so potare.']],
    banished: [['Axel', 'Con permesso.'], ['Cantastorie', 'Il rovo bruciò in un istante. Axel continuò ancora per un po\'.'], ['Graele', 'Axel. È cenere.'], ['Axel', 'Volevo essere accurato.']],
    later: [['Graele', 'Centottantasei nomi. Ne ho cantati quaranta. Gli altri aspettano: sono pazienti.'], ['Graele', 'Anch\'io, Axel.'], ['Axel', 'Una dote ammirevole. Buonasera.']],
    fate: { spared: 'I rovi tenevano i morti a letto e Graele li potava ogni mattina. Axel passava spesso a controllare. I rovi, diceva.', banished: 'Graele vegliava i morti senza bisogno di rovi. Axel le reggeva la lanterna. Prima o poi avrebbe detto qualcosa.' },
  },
};

/** La prima volta che i rovi si spezzano Graele torna in sé per un attimo. Gli eroi a terra non parlano. */
export const GRAELE_WAKES: readonly Line[] = [['Graele', 'Axel?'], ['Axel', 'Graele, tutto ok?'], ['Ludo', 'Tutto ok? Davvero?']];

/** Il registro delle offerte della Congrega: serve per ingannare Bandecus. È al cimitero, sotto `LEDGER_GRAVE` (vedi village.ts). */
export const LEDGER_LINES: readonly Line[] = [
  ['Lapide', LEDGER_EPITAPH],
  // Il Cantastorie ripete l'epitaffio: se guida Sigrid la riga sopra non si capisce.
  ['Cantastorie', 'Sotto quel «Torno subito» la terra era smossa. Di solito, lì, la smuovono da sotto. Stavolta no.'],
  ['Cantastorie', 'Scavarono poco. C\'era un pacco di tela cerata, legato con molta cura.'],
  ['', 'Ottieni: Registro delle offerte.'],
  ['Esau', 'Qui ci sono tutte le offerte. Quelle arrivate a Bandecus sono segnate in nero. Quelle in verde no.'],
  ['Esau', '«Tuniche, quaranta: pagate.» In verde.'],
  ['Ludo', 'C\'è molto verde.'],
  ['Sigrid', 'E ci sono io. A ogni riga.'],
];
/** Se Esau non può leggerlo, che cosa c'è scritto lo dice il Cantastorie. */
export const LEDGER_TOLD: Line = ['Cantastorie', 'Erano tutte le offerte della Congrega: in nero quelle arrivate a Bandecus, in verde le altre. Di verde ce n\'era parecchio.'];
/** Il ritrovamento con le voci di chi è in piedi (`standing`, i nomi): chi è a terra o non c'è tace. */
export function ledgerTalk(standing: readonly string[]): readonly Line[] {
  const esau = LEDGER_LINES.findIndex(([who]) => who === 'Esau');
  return LEDGER_LINES.flatMap((line, i): readonly Line[] => {
    const [who] = line;
    if (standing.includes(who) || !HEROES.some(({ name }) => name === who)) return [line];
    return i === esau ? [LEDGER_TOLD] : [];
  });
}
/** Cosa dice Broumotto dopo la sconfitta, prima e dopo aver trovato il registro. */
export const LEDGER_HINT: Record<'missing' | 'found', readonly Line[]> = {
  missing: [
    ['Broumotto', 'Qualcuno ruba sulle paghe dei miei ragazzi. Il contabile è uscito col registro.'],
    ['Broumotto', 'Ha lasciato scritto che tornava subito. Tre anni fa.'],
    ['Ludo', 'Uno di parola.'],
  ],
  found: [['Broumotto', 'Il registro delle offerte lo avete voi? Bene. Fatene buon uso.']],
};
