import { WORLD } from '../../core/save';
import type { Cell } from '../../engine/grid';
import type { MapLook } from '../../engine/maps';
import type { Interior } from './interior';

// Interni di Piazza, Frutteto, Ortica e campo. Simboli in `engine/grid.ts`.
// `h` e `b` sono solo gli scaffali e le casse che oggi stanno nell'edificio: tutto il resto è arredo.

const COLD: MapLook = { ground: 'wood', cold: true };

/** La stuoia `U` dice da dove si esce; la porta è una casella del mondo. */
function room(id: string, name: string, look: MapLook, door: Cell, rows: readonly string[],
  spots: Interior['spots'] = {}, people: Interior['people'] = {}): Interior {
  const exit = { x: rows[rows.length - 1]!.indexOf('U'), y: rows.length - 1 };
  const out = { map: WORLD, cell: { x: door.x, y: door.y + 1 }, facing: 'down' as const };
  return { map: { id, name, rows, look, warps: [{ at: exit, to: out }] }, door, entry: { x: exit.x, y: exit.y - 1 }, exit, spots, people };
}

export const WEST: readonly Interior[] = [
  // Bancone con dietro il suo passaggio, merce impilata.
  room('casa-mercante', 'Bottega del Mercante', COLD, { x: 37, y: 20 }, [
    '###########',
    '#bh_LL_K_h#',
    '#________n#',
    '#llll____n#',
    '#_i_______#',
    '#___++____#',
    '#nn_++__aa#',
    '#nn______b#',
    '#####U#####',
  ], { '1,1': '35,16', '2,1': '36,16', '9,1': '39,16', '9,7': '39,19' }),
  // Libreria, scrittoio a lume di candela, camino spento.
  room('casa-libri', 'Casa dei libri', COLD, { x: 59, y: 21 }, [
    '############',
    '#LLL_K_LLhb#',
    '#__________#',
    '#LLL___aaF_#',
    '#_______i__#',
    '#__i++++___#',
    '#LL_++++_LL#',
    '#__________#',
    '#b________b#',
    '#####U######',
  ], { '9,1': '61,16', '10,1': '62,16', '1,8': '57,20', '10,8': '62,20' }),
  // Piccola, con scaffali fino al soffitto su tre lati.
  room('casa-segreti', 'Casa dei segreti', COLD, { x: 37, y: 37 }, [
    '##########',
    '#bLhLLLLL#',
    '#________#',
    '#L_aaF__L#',
    '#L_i_++_L#',
    '#L___++_L#',
    '#LL____nn#',
    '####U#####',
  ], { '1,1': '35,34', '3,1': '37,34' }),
  // Letti e cuscini ovunque. Il libro degli ospiti sta sul tavolino, accanto alla candela.
  room('casa-cuscini', 'Locanda dei Cuscini', COLD, { x: 60, y: 37 }, [
    '###########',
    '#h_EE_LaFb#',
    '#_________#',
    '#e_++_++_e#',
    '#__++_++__#',
    '#e_______e#',
    '#__++i++__#',
    '#EE_____EE#',
    '#####U#####',
  ], { '1,1': '58,33', '9,1': '63,33' }),
  // Ceste di mele, banco degli attrezzi, un giaciglio. Nell'angolo in basso a sinistra, l'arco di Ludo e la sua ragnatela.
  room('casa-frutteto', 'Casa del frutteto', COLD, { x: 6, y: 28 }, [
    '##########',
    '#bnn_K_aa#',
    '#______i_#',
    '#n_______#',
    '#n_aa___e#',
    '#________#',
    '#_______b#',
    '####U#####',
  ], { '1,1': '4,25', '8,6': '8,27' }, { ludo: { cell: { x: 1, y: 6 } } }),
  // Botti, torchio al centro, mucchi di mele marce.
  room('magazzino', 'Sidreria Storta', { ground: 'earth', cold: true }, { x: 21, y: 43 }, [
    '##############',
    '#hh__nnn_nn_b#',
    '#____________#',
    '#nn__qq____nn#',
    '#nn________nn#',
    '#______aaF___#',
    '#nn_nn____n_n#',
    '#nn_n_____nn_#',
    '#b___________#',
    '######U#######',
  ], { '1,1': '18,39', '2,1': '19,39', '12,1': '24,39', '1,8': '18,42' }),
  // La più calda: camino, erbe, calderone, tappeto grande e letto. Nonna Ortica ha posto davanti.
  room('ortica', 'Casa di Nonna Ortica', { ground: 'wood' }, { x: 38, y: 60 }, [
    '############',
    '#h_LC_LL_hh#',
    '#__________#',
    '#__k______b#',
    '#___++++_ai#',
    '#___++++_aF#',
    '#___++++___#',
    '#e_______aa#',
    '#n_________#',
    '######U#####',
  ], { '1,1': '35,55', '9,1': '39,55', '10,1': '40,55', '10,3': '40,56' }, { ortica: { cell: { x: 5, y: 3 }, facing: 'down' } }),
  // Prologo: chi è prigioniero si vede dalla porta, tra le sbarre. Il nome è la guardia di `PRISONS`.
  room('cantina', 'Cantina del campo', { ground: 'stone', cold: true }, { x: 36, y: 86 }, [
    '#########',
    '#nn|F|nn#',
    '#__|_|__#',
    '#_______#',
    '#n_____e#',
    '#n____ai#',
    '#nn___nn#',
    '####U####',
  ], {}, { balestriere: { cell: { x: 4, y: 2 }, facing: 'down' } }),
];
