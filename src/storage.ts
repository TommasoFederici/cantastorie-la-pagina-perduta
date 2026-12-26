import { decodeSave, encodeSave, type SavedGame } from './core/save';
import { fromCode } from './core/saveCode';
import { FOOTPRINTS } from './data/maps';
import { ORTICA_DOOR, ORTICA_MAP } from './data/world';

const KEY = 'rovoscuro.salvataggio';

/** Falso se il browser non permette di salvare, per esempio in navigazione privata o a spazio esaurito. */
export function writeSave(game: SavedGame): boolean {
  try { localStorage.setItem(KEY, encodeSave(game)); return true; } catch { return false; }
}

/** Da Nonna Ortica ci si risveglia in un punto solo: chi ha salvato quando era vicino alla porta prende quello di oggi. */
export const wakeNow = (game: SavedGame): SavedGame => (game.respawnMap === ORTICA_MAP ? { ...game, respawn: ORTICA_DOOR } : game);

/** `none`: mai salvato. `broken`: c'è qualcosa, ma non si può leggere. */
export function readSave(): SavedGame | 'none' | 'broken' {
  let text: string | null;
  try { text = localStorage.getItem(KEY); } catch { return 'none'; }
  if (text === null) return 'none';
  const game = decodeSave(text, FOOTPRINTS);
  return game ? wakeNow(game) : 'broken';
}

/** La partita scritta in un codice, aggiornata come quelle salvate qui. undefined se il codice non si può leggere. */
export function readCode(code: string): SavedGame | undefined {
  const game = fromCode(code, FOOTPRINTS);
  return game && wakeNow(game);
}
