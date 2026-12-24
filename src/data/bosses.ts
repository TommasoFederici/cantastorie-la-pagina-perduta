import type { Cell } from '../core/grid';
import type { Foe } from './creatures';
import type { Line } from './dialogues';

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

// Numeri fissati col simulatore in tests/bosses.test.ts.
export const BOSS_FOES: Record<BossId | 'bandecus', Foe> = {
  cocciniglia: { name: 'Madama Cocciniglia', essence: 'miasma', speed: 5, hp: 5, noFlee: true, reward: 4, lesson: 6, trait: 'dress', dice: { 6: [2, 6], 8: [2, 8], 10: [3, 6] }, attack: 'Forbicioni',
    intro: 'Vi prende le misure con lo sguardo. Scuote la testa.' },
  broumotto: { name: 'Broumotto', essence: 'ossa', speed: 3, hp: 5.2, noFlee: true, reward: 4, lesson: 6, trait: 'orders', dice: { 6: [2, 6], 8: [2, 8], 10: [3, 6] }, attack: 'Bastone di Comando',
    intro: 'Fa scrocchiare le nocche. Poi il collo. Poi le ruote.' },
  gramigna: { name: 'Suor Gramigna', essence: 'rovo', speed: 4, hp: 4.7, noFlee: true, reward: 4, lesson: 6, trait: 'roots', dice: { 6: [2, 8], 8: [3, 6], 10: [3, 8] }, attack: 'Falce',
    special: { name: 'Abbraccio di Rovi', dice: [1, 6], inflicts: 'avvinghiato' }, intro: 'I rovi le si stringono addosso e richiudono ogni ferita.' },
  bandecus: { name: 'Bandecus', essence: 'miasma', speed: 6, hp: 5.5, noFlee: true, trait: 'dragon', dice: { 12: [3, 6] }, attack: 'Zampata Svogliata',
    remarks: {
      move: 'Attaccate. Ma certo. Nessuno apre mai con una domanda.', item: 'Uno spuntino. Fate pure, io aspetto. Aspetto sempre.',
      switch: 'Un cambio di cast a metà scena. Audace.', hide: 'Vi vedo. No, un momento. Non vi vedo.',
      crit: 'Questo l\'ho sentito. Annoterò la data.', fumble: 'Lo rifareste più lentamente? Vorrei descriverlo bene.',
    },
    intro: 'Mette un segnalibro. Non sembra preoccupato.' },
};

export interface Boss {
  seal: string; door: Cell; cell: Cell; doorLines: readonly Line[];
  before: readonly Line[]; again: readonly Line[]; beaten: readonly Line[];
  spared: readonly Line[]; banished: readonly Line[];
  /** Se resta al suo posto e gli si parla di nuovo. */
  later: readonly Line[];
  fate: Record<BossFate, string>;
}

/** Dialoghi in docs/12-dialoghi.md. */
export const BOSSES: Record<BossId, Boss> = {
  cocciniglia: {
    seal: 'Sigillo della Goccia', door: { x: 84, y: 9 }, cell: { x: 84, y: 6 },
    doorLines: [['Cartello', 'SARTORIA COCCINIGLIA. Non si fa credito. Non più.'], ['', 'Da dentro, uno scatto di forbici. La porta è accostata: dalla fessura esce un filo verde.']],
    before: [
      ['Madama Cocciniglia', 'Pulitevi i piedi. Siete qui per pagare?'],
      ['Sigrid', 'No.'],
      ['Madama Cocciniglia', 'Quaranta tuniche, e nessuno è mai qui per pagare.'],
    ],
    again: [['Madama Cocciniglia', 'Ancora voi. E ancora con quegli orli.']],
    beaten: [
      ['Madama Cocciniglia', 'Basta così. Mi si scuce tutto.'],
      ['', 'Si sfila dal collo una goccia di pietra blu.'],
      ['Madama Cocciniglia', 'Lo tenevo in pegno. Vale meno di una manica.'],
    ],
    spared: [['Ludo', 'Ho il mantello strappato.'], ['Madama Cocciniglia', 'Lo so. Soffro da quando siete entrati.'], ['Ludo', 'Quanto viene?'], ['Madama Cocciniglia', '...Lei paga?']],
    banished: [['Axel', 'La ringrazio per il sigillo. La strada è quella.'], ['Madama Cocciniglia', 'Vado. Ma il conto resta aperto.']],
    later: [['Madama Cocciniglia', 'Il mantello è pronto. No, non lo tocchi: lo rovina.']],
    fate: { spared: 'Madama Cocciniglia ha riaperto la sartoria. Quaranta tuniche verdi sono diventate ottime tende.', banished: 'Madama Cocciniglia cuce in una città lontana. Ogni mese spedisce il conto a Rovoscuro. Ogni mese è più alto.' },
  },
  broumotto: {
    seal: 'Sigillo della Ruota', door: { x: 88, y: 42 }, cell: { x: 88, y: 39 },
    doorLines: [['Cartello', 'CASERMA. Si entra puliti, si esce stanchi. Il contrario è diserzione.'], ['', 'Da dentro, un fischietto. Poi passi di corsa, poi un tonfo. Poi di nuovo il fischietto.']],
    before: [
      ['Broumotto', 'In ritardo. Schiena dritta, mento su.'],
      ['Axel', 'Chiedo scusa, signore. Non siamo reclute.'],
      ['Broumotto', 'Si vede. Le reclute bussano.'],
    ],
    again: [['Broumotto', 'Di nuovo in piedi. Bene. Ricominciamo.']],
    beaten: [
      ['Broumotto', 'Alt. Basta così.'],
      ['', 'Sfila dal mozzo una piccola ruota di pietra.'],
      ['Broumotto', 'Trent\'anni che lo spiego: prima si ascolta l\'ordine. Voi lo avete fatto.'],
    ],
    spared: [['Sigrid', 'Il villaggio non ha più guardie.'], ['Broumotto', 'Il villaggio non ne ha mai avute. Aveva me.'], ['Sigrid', 'Appunto.']],
    banished: [['Broumotto', 'Ordine ricevuto.'], ['', 'Esce a schiena dritta. I novizi lo salutano con la mano sbagliata.']],
    later: [['Broumotto', 'Oggi uno ha parato. Per sbaglio, ma ha parato.']],
    fate: { spared: 'Broumotto comanda la guardia di Rovoscuro. I novizi ora tengono il falcetto dal verso giusto. Quasi tutti.', banished: 'Broumotto addestra le guardie di un\'altra valle. Da quelle parti nessuno arriva più in ritardo.' },
  },
  gramigna: {
    seal: 'Sigillo della Radice', door: { x: 17, y: 3 }, cell: { x: 17, y: 1 },
    doorLines: [['', 'Dietro la porta della cripta qualcuno canta piano. È intonata, ed è la cosa peggiore.'], ['', 'La porta si apre da sola. I cardini sono oliati con cura.']],
    before: [
      ['', 'Suor Gramigna finisce la strofa. Solo dopo si volta.'],
      ['Suor Gramigna', 'Avete camminato su duecento morti per venire a dirmi che ho torto.'],
      ['Esau', 'Centottantasei. Ho contato le lapidi.'],
      ['Suor Gramigna', 'Centottantasei. Grazie. È importante che qualcuno li conti.'],
      ['Suor Gramigna', 'Rovoscuro deve marcire fino in fondo. Solo allora rifiorisce. Voi siete arrivati troppo presto.'],
    ],
    again: [['Suor Gramigna', 'Vi siete rialzati. Anche voi, dunque, avete radici.']],
    beaten: [
      ['Suor Gramigna', 'Le radici si seccano. Ho fatto tutto ciò che voleva.'],
      ['Axel', 'Perdoni la domanda, signora. Bandecus glielo ha mai chiesto?'],
      ['Suor Gramigna', '...No. Non mi ha mai rivolto la parola.'],
      ['', 'Apre la mano. Dentro c\'è una radice di pietra, ancora tiepida.'],
    ],
    spared: [['Sigrid', 'Là fuori ci sono morti da rimettere a letto. Qualcuno deve farlo.'], ['Suor Gramigna', 'Conosco i loro nomi. Tutti.'], ['Esau', 'Allora sei la persona più adatta.']],
    banished: [['Suor Gramigna', 'Andrò dove nessuno ha ancora pregato. Qualcosa fiorirà.'], ['', 'Se ne va senza voltarsi. Il canto si sente ancora per un pezzo.']],
    later: [['Suor Gramigna', 'Centottantasei nomi. Ne ho cantati quaranta. Gli altri aspettano: sono pazienti.']],
    fate: { spared: 'Suor Gramigna cura il cimitero. I morti restano sdraiati: nessuno osa contraddirla.', banished: 'Di Suor Gramigna non si sa più nulla. In una valle a nord, però, d\'inverno fioriscono i rovi.' },
  },
};

/** Il registro delle offerte della Congrega: serve per ingannare Bandecus. È nel terzo tino, quello «con rammarico». */
export const LEDGER_VAT: Cell = { x: 81, y: 14 };
export const LEDGER_LINES: readonly Line[] = [
  ['', 'Il terzo tino è meno profondo degli altri. Sul fondo c\'è un pacco di tela cerata, legato con molta cura.'],
  ['', 'Ottieni: Registro delle offerte.'],
  ['Esau', 'Qui ci sono tutte le offerte. Quelle arrivate a Bandecus sono segnate in nero. Quelle in verde no.'],
  ['Esau', '«Tuniche, quaranta: pagate.» In verde.'],
  ['Ludo', 'C\'è molto verde.'],
];
/** Cosa dice Broumotto dopo la sconfitta, prima e dopo aver trovato il registro. */
export const LEDGER_HINT: Record<'missing' | 'found', readonly Line[]> = {
  missing: [['Broumotto', 'Qualcuno ruba sulle paghe dei miei ragazzi. Il registro vero è nel terzo tino delle Tintorie. Io non ho detto niente.'], ['Ludo', 'Mh.']],
  found: [['Broumotto', 'Il registro delle offerte lo avete voi? Bene. Fatene buon uso.']],
};
