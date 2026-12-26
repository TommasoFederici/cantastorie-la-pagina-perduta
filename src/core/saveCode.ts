import { decodeSave, encodeSave, type Footprint, type SavedGame } from './save';

// Il codice per portare la partita altrove: una riga sola, «Cantastorie.controllo.testo».
// Solo lettere, cifre, punti, + e /: i programmi di messaggi cambiano trattini doppi, asterischi e simili.
const NAME = 'Cantastorie';
const SHAPE = new RegExp(`${NAME}\\.([0-9a-f]{8})\\.([A-Za-z0-9+/]+)`, 'i');
/** Spazi, a capo e caratteri invisibili che si aggiungono copiando e incollando. */
const NOISE = /[\s\u00ad\u200b-\u200f\u2060]+/g;

/** CRC-32: si accorge di un codice tagliato o con una lettera cambiata. */
function checksum(text: string): string {
  let crc = ~0;
  for (let i = 0; i < text.length; i += 1) {
    crc ^= text.charCodeAt(i);
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (~crc >>> 0).toString(16).padStart(8, '0');
}

/** `text`: un salvataggio com'è scritto nel browser, di qualsiasi versione. */
export function wrapSave(text: string): string {
  const body = btoa(String.fromCharCode(...new TextEncoder().encode(text))).replace(/=+$/, '');
  return `${NAME}.${checksum(body)}.${body}`;
}
export const toCode = (game: SavedGame): string => wrapSave(encodeSave(game));

/** undefined se il codice è rovinato, tagliato o di una versione che non si sa leggere. */
export function fromCode(code: string, buildings: readonly Footprint[] = []): SavedGame | undefined {
  const [, sum, body] = SHAPE.exec(code.replace(NOISE, '')) ?? [];
  if (!sum || !body || checksum(body) !== sum.toLowerCase()) return undefined;
  let text: string;
  try { text = new TextDecoder().decode(Uint8Array.from(atob(body), (char) => char.charCodeAt(0))); } catch { return undefined; }
  return decodeSave(text, buildings);
}
