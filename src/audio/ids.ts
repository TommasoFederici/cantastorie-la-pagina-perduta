/** Tutto ciò che si può suonare. Chi compone riempie questi nomi, chi scrive il gioco li chiama. */
export const PLACE_TRACKS = ['titolo', 'locanda', 'scelta', 'campo', 'villaggio', 'frutteto', 'filanda', 'mulino', 'cimitero', 'ortica', 'interno', 'caverna', 'sentiero', 'torre'] as const;
export const FIGHT_TRACKS = ['duello', 'capo', 'goblin', 'bandecus', 'trattativa'] as const;
export const ENDING_TRACKS = ['finale-combattere', 'finale-trattare', 'finale-ingannare'] as const;
/** Brani brevi: suonano una volta, la musica sotto tace e poi riprende. */
export const JINGLES = ['vittoria', 'sconfitta', 'livello', 'sigillo', 'compagno', 'ritrovato', 'riposo'] as const;
export type JingleId = (typeof JINGLES)[number];
export type TrackId = (typeof PLACE_TRACKS)[number] | (typeof FIGHT_TRACKS)[number] | (typeof ENDING_TRACKS)[number] | JingleId;

export const SOUNDS = [
  // Interfaccia
  'cursore', 'conferma', 'indietro', 'vietato', 'pagina', 'salvato',
  // Mappa
  'passo', 'passo-pietra', 'passo-legno', 'porta', 'porta-chiusa', 'sfondata', 'tronchi', 'rovi', 'frugare', 'oggetto', 'monete', 'pozione', 'allarme', 'erba', 'sipario', 'sipario-capo',
  'runa', 'terremoto', 'porta-di-pietra', 'incavo', 'albero', 'piena', 'svanire', 'visione', 'salto', 'caduta',
  // Dado e battaglia
  'dado', 'dado-fermo', 'critico', 'fallimento', 'dadi-danno', 'colpo', 'colpo-critico', 'mancato', 'cura', 'stato', 'potenziato', 'guardia', 'veleno', 'ko', 'nemico-ko', 'cambio', 'fuga',
] as const;
/** Ciò che si sente durante le mosse: i mattoni con cui si compone ogni mossa in `moves.ts`. */
export const MOVE_SOUNDS = [
  'lama', 'fendente', 'arco', 'freccia', 'balestra', 'bastone', 'pugno', 'spallata', 'grido', 'ruggito', 'fiamma', 'esplosione', 'sussurro', 'ombra', 'radici', 'spine', 'foglie', 'linfa',
  'scatto', 'furto', 'nascosto', 'fiala', 'spore', 'ragnatela', 'morso', 'ossa', 'lamento', 'forbici', 'stoffa', 'ordine', 'pipa', 'preghiera', 'pentola', 'risata', 'coda', 'ali', 'respiro', 'soffio', 'libro', 'magia', 'terra',
] as const;
export type SoundId = (typeof SOUNDS)[number] | (typeof MOVE_SOUNDS)[number];
