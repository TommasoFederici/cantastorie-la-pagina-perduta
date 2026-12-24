import type { Line } from './dialogues';
import type { HeroId } from './heroes';

/** Chi "parla" quando si legge qualcosa. */
const WRITTEN: ReadonlySet<string> = new Set(['Cartello', 'Lapide']);

/** Sigrid non sa leggere, e non lo ammette: ogni parola diventa il suo nome. La punteggiatura resta. */
export const sigridReads = (text: string): string => text.replace(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu, 'SIGRID');

/** Cartelli e lapidi come li legge chi guida il gruppo. */
export const asRead = (leader: HeroId, [speaker, text]: Line): Line => [speaker, leader === 'sigrid' && WRITTEN.has(speaker) ? sigridReads(text) : text];

/** Un 20 naturale: una parola è quella vera, tutto il resto è SIGRID. `pick`, da 0 a 1, sceglie quale. */
export function luckyWord(text: string, pick: number): { word: string; text: string } | undefined {
  const words = [...text.matchAll(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu)].filter(([word]) => word.length > 3);
  const lucky = words[Math.floor(pick * words.length)];
  if (!lucky) return undefined;
  const [word] = lucky;
  return { word, text: `${sigridReads(text.slice(0, lucky.index))}${word}${sigridReads(text.slice(lucky.index + word.length))}` };
}
/** Nessuno le crede. */
export function luckyRemark(word: string, party: readonly HeroId[]): readonly Line[] {
  const lines: Line[] = [['Sigrid', `Qui c'è scritto «${word}».`]];
  if (party.includes('esau')) lines.push(['Esau', 'È giusto. Le altre parole no.']);
  if (party.includes('axel')) lines.push(['Axel', 'Sigrid, ma allora...']);
  if (party.includes('ludo')) lines.push(['Ludo', 'Ha tirato a indovinare.']);
  lines.push(['Sigrid', party.length > 1 ? 'Ve l\'avevo detto che so leggere.' : 'Lo sapevo.']);
  return lines;
}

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
