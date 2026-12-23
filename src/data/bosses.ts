import type { Cell } from '../core/grid';
import type { Foe } from './creatures';
import type { Line } from './dialogues';

export type BossId = 'indaco' | 'contabile' | 'gramigna';
/** Cosa è successo dopo la vittoria. Un capo assente non è ancora stato battuto. */
export type BossFate = 'spared' | 'banished';
export type BossFates = Partial<Record<BossId, BossFate>>;
/** Nell'ordine degli incavi sulla Porta di Pietra: goccia, ruota, radice. */
export const BOSS_IDS: readonly BossId[] = ['indaco', 'contabile', 'gramigna'];

/** Livello del capo in base ai sigilli già ottenuti: ogni ordine funziona. */
const BOSS_LEVELS = [6, 8, 10] as const;
export const sealCount = (fates: BossFates): number => BOSS_IDS.filter((id) => fates[id]).length;
export const sparedCount = (fates: BossFates): number => BOSS_IDS.filter((id) => fates[id] === 'spared').length;
export const bossLevel = (fates: BossFates): number => BOSS_LEVELS[Math.min(sealCount(fates), 2)]!;
export const DRAGON_LEVEL = 12;

// Numeri fissati col simulatore in tests/bosses.test.ts.
export const BOSS_FOES: Record<BossId | 'bandecus', Foe> = {
  indaco: { name: 'Mastro Indaco', essence: 'miasma', speed: 5, hp: 4.6, noFlee: true, reward: 4, lesson: 6, trait: 'dye', dice: { 6: [2, 6], 8: [2, 8], 10: [3, 6] }, attack: 'Pertica Gocciolante',
    intro: 'Cola verde da ogni parte. Lo considera un successo.' },
  contabile: { name: 'Il Contabile', essence: 'ossa', speed: 3, hp: 4.4, noFlee: true, reward: 4, lesson: 6, trait: 'bill', dice: { 6: [2, 6], 8: [2, 8], 10: [3, 6] }, attack: 'Registro di Ferro',
    intro: 'Apre una pagina nuova. In cima scrive i vostri nomi.' },
  gramigna: { name: 'Suor Gramigna', essence: 'rovo', speed: 4, hp: 4.8, noFlee: true, reward: 4, lesson: 6, trait: 'roots', dice: { 6: [2, 8], 8: [3, 6], 10: [3, 8] }, attack: 'Falce',
    special: { name: 'Abbraccio di Rovi', dice: [1, 6], inflicts: 'avvinghiato' }, intro: 'I rovi le si stringono addosso e richiudono ogni ferita.' },
  bandecus: { name: 'Bandecus', essence: 'miasma', speed: 6, hp: 5, noFlee: true, trait: 'dragon', dice: { 12: [3, 6] }, attack: 'Zampata Svogliata',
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
  indaco: {
    seal: 'Sigillo Indaco', door: { x: 84, y: 9 }, cell: { x: 84, y: 6 },
    doorLines: [['Cartello', 'MASTRO INDACO. Non disturbare: sto cercando il verde giusto.'], ['', 'Da dentro, un mescolio nervoso. La porta è socchiusa: la maniglia è ancora fresca di tinta.']],
    before: [
      ['Mastro Indaco', 'Fermi sulla soglia! Fate ombra al colore.'],
      ['Mastro Indaco', 'Ammirate. Verde Bandecus. Il suo verde, identico.'],
      ['Esau', 'I draghi verdi sono più scuri. Questo è verde pisello.'],
      ['Mastro Indaco', '...Pisello. Diciassette tentativi, e lui dice pisello.'],
    ],
    again: [['Mastro Indaco', 'Di nuovo voi. Facciamo in fretta, prima che mi asciughi.']],
    beaten: [
      ['Mastro Indaco', 'Basta! Mi state facendo colare.'],
      ['', 'Dal grembiule gli scivola una goccia di pietra blu.'],
      ['Mastro Indaco', 'Diciassette verdi. Lui non ne ha guardato nemmeno uno.'],
    ],
    spared: [['Ludo', 'Blu.'], ['Mastro Indaco', 'Come, scusi?'], ['Ludo', 'Ti chiami Indaco. Fai il blu.'], ['Mastro Indaco', '...Non ci avevo mai pensato.']],
    banished: [['Axel', 'La ringrazio per il sigillo. La strada è quella, e non passa più di qui.'], ['Mastro Indaco', 'Me ne vado. Ma il diciassettesimo era quasi giusto.'], ['', 'Se ne va lasciando impronte verdi fino al canale.']],
    later: [['Mastro Indaco', 'Sto provando il blu. Per ora viene verde.']],
    fate: { spared: 'Mastro Indaco ha riaperto le Tintorie. Fa solo il blu, e gli viene benissimo.', banished: 'Mastro Indaco vende tinte in un porto lontano. Le navi verdi sono opera sua. Affondano per la vergogna.' },
  },
  contabile: {
    seal: 'Sigillo della Ruota', door: { x: 88, y: 42 }, cell: { x: 88, y: 39 },
    doorLines: [['Cartello', 'CONTABILITÀ. Si riceve solo su appuntamento. Gli appuntamenti sono finiti.'], ['', 'Una penna gratta la carta senza fermarsi. La porta non è chiusa: la chiave è alla voce «spese inutili».']],
    before: [
      ['Il Contabile', 'Avete un appuntamento? No. Allora compilate il modulo per non averlo.'],
      ['Il Contabile', 'Quattro ingressi non autorizzati, una porta aperta, uno spiffero. Metto tutto in conto.'],
      ['Sigrid', 'Metti in conto anche questo.'],
    ],
    again: [['Il Contabile', 'Il vostro conto è ancora aperto. Nel frattempo sono maturati gli interessi.']],
    beaten: [
      ['Il Contabile', 'Fermi. Il totale... il totale non torna.'],
      ['Esau', 'La terza colonna è sommata due volte. E mancano più di quattromila monete.'],
      ['Il Contabile', 'La colonna è una svista. Le monete sono... un\'altra svista.'],
      ['', 'Si toglie dal collo una piccola ruota di pietra e la posa sul tavolo, ben allineata.'],
    ],
    spared: [['Axel', 'A Rovoscuro servirà qualcuno che tenga i conti. Quelli veri.'], ['Il Contabile', 'Conti che tornano? È irregolare. ...Mi interessa.']],
    banished: [['Il Contabile', 'Sfrattato. Lo registro alla voce «perdite».'], ['', 'Esce contando i passi. Al nono perde il conto e ricomincia.']],
    later: [['Il Contabile', 'Ho sommato due e due. Quattro. Ho ricontrollato tre volte: sempre quattro. Che sollievo.']],
    fate: { spared: 'Il Contabile tiene i libri del villaggio. Tornano sempre. Ogni tanto lo si sente ridere da solo.', banished: 'Il Contabile lavora per un altro culto. Hanno già finito i soldi.' },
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

/** Il registro completo del Contabile: serve per ingannare Bandecus. È nel terzo tino, quello «con rammarico». */
export const LEDGER_VAT: Cell = { x: 81, y: 14 };
export const LEDGER_LINES: readonly Line[] = [
  ['', 'Il terzo tino è meno profondo degli altri. Sul fondo c\'è un pacco di tela cerata, legato con molta cura.'],
  ['', 'Ottieni: Registro completo del Contabile.'],
  ['Esau', 'Qui ci sono tutte le offerte. Quelle arrivate a Bandecus sono segnate in nero. Quelle in verde no.'],
  ['Ludo', 'C\'è molto verde.'],
];
/** Cosa dice il Contabile dopo la sconfitta, prima e dopo aver trovato il registro. */
export const LEDGER_HINT: Record<'missing' | 'found', readonly Line[]> = {
  missing: [['Il Contabile', 'E il registro completo non esiste. Inutile cercarlo in fondo al terzo tino delle Tintorie.'], ['Ludo', 'Mh.']],
  found: [['Il Contabile', 'E il registro completo non esiste.'], ['Ludo', 'È nel mio zaino.'], ['Il Contabile', '...Allora esiste.']],
};
