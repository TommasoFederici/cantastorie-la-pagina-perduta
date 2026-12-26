import type { OutfitId } from '../core/heroState';
import type { Line } from './dialogues';
import type { HeroId } from './heroes';

/** Un vestito da trovare. Cambia solo l'aspetto. `crate`: nome salvato della cassa che lo contiene. */
export interface Outfit { id: OutfitId; crate: string; hero: HeroId; name: string; note: string; found: readonly Line[]; wear: string; keep: string }

/** Dialoghi in docs/12-dialoghi.md. Chi è a terra non parla. */
export const SUIT: Outfit = {
  id: 'fantino', crate: 'tutina', hero: 'esau', name: 'Tutina da fantino', note: 'Rossa, in tinta unita, attillata.',
  found: [
    ['Cantastorie', 'Sotto i sacchi c\'era una tutina rossa da fantino, piegata con cura. In tinta unita. Attillata.'],
    ['Esau', 'È della mia misura. È anche aerodinamica.'],
    ['Sigrid', 'Si vede tutto.'],
    ['Esau', 'Sì. È aderente.'],
    ['Ludo', 'Il cavallo dov\'è?'],
  ],
  wear: 'Esau la indossò.', keep: 'Esau la piegò e la mise nello zaino, senza grinze.',
};
