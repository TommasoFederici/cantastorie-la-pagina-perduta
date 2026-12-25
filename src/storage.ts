import { decodeSave, encodeSave, type SavedGame } from './core/save';
import { FOOTPRINTS } from './data/maps';

const KEY = 'rovoscuro.salvataggio';

/** Falso se il browser non permette di salvare, per esempio in navigazione privata o a spazio esaurito. */
export function writeSave(game: SavedGame): boolean {
  try { localStorage.setItem(KEY, encodeSave(game)); return true; } catch { return false; }
}

/** `none`: mai salvato. `broken`: c'è qualcosa, ma non si può leggere. */
export function readSave(): SavedGame | 'none' | 'broken' {
  let text: string | null;
  try { text = localStorage.getItem(KEY); } catch { return 'none'; }
  return text === null ? 'none' : decodeSave(text, FOOTPRINTS) ?? 'broken';
}
