import type { Line } from './dialogues';
import type { HeroId } from './heroes';

/** Chi "parla" quando si legge qualcosa. */
const WRITTEN: ReadonlySet<string> = new Set(['Cartello', 'Lapide']);

/** Sigrid non sa leggere, e non lo ammette: ogni parola diventa il suo nome. La punteggiatura resta. */
export const sigridReads = (text: string): string => text.replace(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu, 'SIGRID');

/** Cartelli e lapidi come li legge chi guida il gruppo. */
export const asRead = (leader: HeroId, [speaker, text]: Line): Line => [speaker, leader === 'sigrid' && WRITTEN.has(speaker) ? sigridReads(text) : text];

/** `with`: il compagno che deve essere già nel gruppo. */
interface Remark { with?: HeroId; lines: readonly Line[] }
export const SIGN_REMARKS: readonly Remark[] = [
  { lines: [['Sigrid', 'Un altro cartello su di me. Qui mi conoscono.']] },
  { lines: [['Sigrid', 'Breve e ben scritto.']] },
  { with: 'esau', lines: [['Esau', 'Non c\'è scritto questo.'], ['Sigrid', 'Ho riassunto.']] },
  { with: 'ludo', lines: [['Ludo', 'Tutto qui?'], ['Sigrid', 'Ti serve altro?']] },
  { with: 'axel', lines: [['Axel', 'Vuoi che lo rilegga io, per sicurezza?'], ['Sigrid', 'Perché? L\'ho appena letto.']] },
];
export const GRAVE_REMARKS: readonly Remark[] = [
  { lines: [['Sigrid', 'Un\'altra tomba mia. Devo essere morta parecchio.']] },
  { with: 'esau', lines: [['Esau', 'Non sei sepolta qui. Sei in piedi.'], ['Sigrid', 'Appunto. Ho vinto io.']] },
];

/** Il commento dopo la lettura, solo se guida Sigrid. `seed` lo tiene uguale per lo stesso cartello. */
export function readingRemark(remarks: readonly Remark[], party: readonly HeroId[], seed: number): readonly Line[] {
  if (party[0] !== 'sigrid') return [];
  const fit = remarks.filter((remark) => !remark.with || party.includes(remark.with));
  return fit[seed % fit.length]!.lines;
}
