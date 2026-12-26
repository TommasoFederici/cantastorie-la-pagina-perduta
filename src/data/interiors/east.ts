import { TRAINEES } from '../barracks';
import type { Cell } from '../../engine/grid';
import type { MapLook } from '../../engine/maps';
import type { Interior } from './interior';

// Interni di Filanda, Mulino e Cimitero. La stuoia U sta nel muro in basso; simboli in docs/09-tecnica.md.

interface Plan { id: string; name: string; door: Cell; look: MapLook; rows: readonly string[]; spots?: Interior['spots']; people?: Interior['people'] }

/** La stuoia dice dove si entra e si esce; fuori si arriva sotto la porta. */
function interior({ id, name, door, look, rows, spots = {}, people = {} }: Plan): Interior {
  const y = rows.length - 1;
  const exit = { x: rows[y]!.indexOf('U'), y };
  const warps = [{ at: exit, to: { map: 'mondo', cell: { x: door.x, y: door.y + 1 }, facing: 'down' as const } }];
  return { map: { id, name, rows, warps, look }, door, entry: { x: exit.x, y: y - 1 }, exit, spots, people };
}

export const EAST: readonly Interior[] = [
  // Tini in mezzo, panni stesi; tra i tini il bastone, con lo zelota accanto; la cassa della tutina sta nel ripostiglio in fondo.
  interior({
    id: 'tintoria', name: 'Tintoria', door: { x: 73, y: 10 }, look: { ground: 'stone' },
    rows: [
      '#############',
      '#hnn_____#_b#',
      '#________#__#',
      '#_vv_vv__#__#',
      '#___________#',
      '#_vv_vv__ccc#',
      '#___________#',
      '#cc_cc____aa#',
      '#b__________#',
      '######U######',
    ],
    spots: { '1,1': '71,6', '1,8': '75,6', '11,1': 'tutina' },
    people: { axel: { cell: { x: 4, y: 3 } }, 'tintorie-zelota': { cell: { x: 4, y: 2 }, facing: 'left' } },
  }),
  // Ancora in uso: la passatoia porta dritta da Madama Cocciniglia.
  interior({
    id: 'sartoria', name: 'Sartoria Cocciniglia', door: { x: 84, y: 9 }, look: { ground: 'wood' },
    rows: [
      '##############',
      '#XLL_____cccc#',
      '#j__________j#',
      '#____+++_____#',
      '#j___+++____j#',
      '#____+++_____#',
      '#lll_+++__aa_#',
      '#________i___#',
      '#cc_y______jj#',
      '#cc_________F#',
      '######U#######',
    ],
    people: { cocciniglia: { cell: { x: 6, y: 2 }, facing: 'down' } },
  }),
  // Due vani: i filatoi a sinistra, il tavolo lasciato a metà a destra.
  interior({
    id: 'casa-filatori', name: 'Casa dei filatori', door: { x: 90, y: 18 }, look: { ground: 'wood', cold: true },
    rows: [
      '##########',
      '#h_K__Lnb#',
      '#________#',
      '#y_y_#___#',
      '#i_i_#_aa#',
      '#____#i__#',
      '#y______e#',
      '####U#####',
    ],
    spots: { '1,1': '88,15', '8,1': '92,15' },
  }),
  // Il teschio nella stanza di sinistra, con l'avvelenatrice che lo guarda; a destra l'acqua era entrata: è rimasto il fango. La lettera è in cima alla libreria, dove l'acqua non arrivava.
  interior({
    id: 'mulino', name: 'Mulino a Secco', door: { x: 80, y: 42 }, look: { ground: 'stone', cold: true },
    rows: [
      '###############',
      '#h__nn#_L____b#',
      '#_____#__NN___#',
      '#_____#__NNN__#',
      '#y_qq_#_______#',
      '#n__________NN#',
      '#NN____#______#',
      '#NNN___#_qq_n_#',
      '#nN____#____yy#',
      '#nn_________cc#',
      '#######U#######',
    ],
    spots: { '1,1': '79,37', '13,1': '83,37' },
    people: { esau: { cell: { x: 2, y: 2 } }, 'mulino-avvelenatrice': { cell: { x: 5, y: 2 }, facing: 'left' } },
  }),
  // Brande in fila a sinistra, manichini d'allenamento a destra, in mezzo si marcia.
  interior({
    id: 'caserma', name: 'Caserma', door: { x: 88, y: 42 }, look: { ground: 'stone' },
    rows: [
      '#############',
      '#C_LL___nn__#',
      '#___________#',
      '#e_e_____j_j#',
      '#___________#',
      '#e_e_____j_j#',
      '#___________#',
      '#e_e_____aai#',
      '#___________#',
      '######U######',
    ],
    people: { broumotto: { cell: { x: 6, y: 2 }, facing: 'down' }, ...Object.fromEntries(TRAINEES.map(({ id, round }) => [id, { cell: round[0]! }])) },
  }),
  // Abside stretta con l'altare, navata coi sarcofagi ai lati.
  interior({
    id: 'cripta', name: 'Cripta dei Rovi', door: { x: 17, y: 3 }, look: { ground: 'stone', cold: true },
    rows: [
      '#############',
      '###F_aaa_F###',
      '###_______###',
      '#F_________F#',
      '#SS_#___#_SS#',
      '#___________#',
      '#SS_F___F_SS#',
      '#___________#',
      '#SS_#___#_SS#',
      '#___________#',
      '#L_F_____F_n#',
      '######U######',
    ],
    people: { gramigna: { cell: { x: 6, y: 2 }, facing: 'down' } },
  }),
];
