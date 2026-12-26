import type { Cell, Direction } from '../core/grid';
import type { CultistId } from './cultists';
import type { Line } from './dialogues';
import type { HeroId } from './heroes';

// Prologo: Campo della Congrega (sud), Ponte Rotto e casa di Nonna Ortica (nord). In fondo il ponte da cui si è arrivati: vedi `bridge.ts`.
// . terra  , sentiero  " erba alta  T albero  # muro  _ interno  ~ canale  = ponte  ! cartello
// | palizzata  / sbarramento  D porta chiusa  t tenda  f fuoco  b casse  p assi  k calderone
// h scaffale  e letto  % ingombro  A tetto  O porta che dà su un interno
export const CAMP_MAP: readonly string[] = [
  'TTTTTTTTTTTTTTTTTTT,,TTTTTTTTTTTTTTTTTTT',
  'T..................,,..................T',
  'T||||||||||||||||||//||||||||||||||||||T',
  'T..................,,..................T',
  'T.....AAAAAAAA....!,,..."""""""""""....T',
  'T.....AAAAAAAA.....,,.T.""""""""""".T..T',
  'T.....AAAAAAAA..T..,,..."""""""""""....T',
  'T.....AAAAAAAA.....,,..."""""""""""....T',
  'T..T..AAAAAAAA.....,,..."""""""""""....T',
  'T.....AAAAAAAA.....,,..."""""""""""....T',
  'T.....AAAAOAAA.....,,..."""""""""""....T',
  'T.........,,,,,,,,,,,..................T',
  'T...T..........T...,,..T............T..T',
  'T.................!,,..................T',
  'T~~~~~~~~~~~~~~~~~~==~~~~~~~~~~~~~~~~~~T',
  'T~~~~~~~~~~~~~~~~~~==~~~~~~~~~~~~~~~~~~T',
  'T~~~~~~~~~~~~~~~~~~==~~~~~~~~~~~~~~~~~~T',
  'T||||||||||||||||||//||||||||||||||||||T',
  'T..................,,..................T',
  'T.......T..........,,.T................T',
  'T.........ppppppp..,,....""""""""".....T',
  'T...t%....ppppppp..,,....""""""""".....T',
  'T.........ppppppp.b,,...."""""""""..T..T',
  'T.........ppppppp..,,.T..""""""""".....T',
  'T..""""".b.........,,....""""""""".....T',
  'T..""""".....,,,,,,,,....""""""""".....T',
  'T.."""""...........,,..............T...T',
  'T..................,,..................T',
  'T||||||||||||||||||//||||||||||||||||||T',
  'T..................,,..................T',
  'T..T..........T....,,..""""""""""......T',
  'T....AAAAAAAb......,,..""""""""""..T...T',
  'T....AAAAAAA.......,,..""""""""""......T',
  'T....AAAAAAA....T..,,..""""""""""......T',
  'T....AAAAAAA.T.....,,..""""""""""......T',
  'T....AAAAAAA.......,,..""""""""""...T..T',
  'T....AAADAAA.......,,..""""""""""......T',
  'T.......,,,,,,,,,,,,,..f...............T',
  'T................!.,,....b.t%....t%....T',
  'T..................,,..................T',
  'T||||||||||||||||||//||||||||||||||||||T',
  'T..................,,..................T',
  'T.............t%...,,..."""""""""......T',
  'T....t%....b.....b.,,..."""""""""..T...T',
  'T..................,,..."""""""""......T',
  'T.........,,,,,,,,,,,..."""""""""......T',
  'T..T...b..........!,,..."""""""""......T',
  'T...........T......,,...............T..T',
  'T...............T..==.T................T',
  'T~~~~~~~~~~~~~~~~~~==~~~~~~~~~~~~~~~~~~T',
  'T~~~~~~~~~~~~~~~~~~==~~~~~~~~~~~~~~~~~~T',
  'T~~~~~~~~~~~~~~~~~~==~~~~~~~~~~~~~~~~~~T',
  'TTTTTTTTTTTTTTTTTT.,,.TTTTTTTTTTTTTTTTTT',
  'TTTTTTTTTTTTTTTTTT.,,.TTTTTTTTTTTTTTTTTT',
  'TTTTTTTTTTTTTTTTTTT,,TTTTTTTTTTTTTTTTTTT',
  'TTTTTTTTTTTTTTTTTTT,,TTTTTTTTTTTTTTTTTTT',
  'TTTTTTTTTTTTTTTTTTT,,TTTTTTTTTTTTTTTTTTT',
  'TTTTTTTTTTTTTTTTTTT,,TTTTTTTTTTTTTTTTTTT',
];

export const CAMP_START: Cell = { x: 19, y: 45 };
export const CELLAR_DOOR: Cell = { x: 8, y: 36 };
/** Nel suo interno. */
export const ORTICA: Cell = { x: 5, y: 3 };
/** Punto di ritorno dopo una sconfitta, una volta conosciuta Nonna Ortica: la casella davanti a lei. */
export const ORTICA_DOOR: Cell = { x: 5, y: 4 };

/** Sbarramenti sul sentiero: servono abbastanza eroi per spostarli. */
export interface Barrier { id: string; y: number; xs: readonly [number, number]; heroes: number }
export const BARRIERS: readonly Barrier[] = [
  { id: 'tronchi-campo', y: 40, xs: [19, 20], heroes: 2 },
  { id: 'tronchi-palco', y: 28, xs: [19, 20], heroes: 3 },
  { id: 'tronchi-ponte', y: 17, xs: [19, 20], heroes: 4 },
  { id: 'tronchi-villaggio', y: 2, xs: [19, 20], heroes: 4 },
];

/** Le tre prigioni, nell'ordine in cui si raggiungono. */
export interface Prison { map?: string; cell: Cell; guard: string; respawn: Cell; caged: boolean }
export const PRISONS: readonly Prison[] = [
  { cell: { x: 10, y: 44 }, guard: 'novizio', respawn: { x: 10, y: 45 }, caged: true },
  { map: 'cantina', cell: { x: 4, y: 2 }, guard: 'balestriere', respawn: { x: 4, y: 3 }, caged: false },
  { cell: { x: 13, y: 20 }, guard: 'predicatore', respawn: { x: 13, y: 21 }, caged: false },
];

export interface CultistPost {
  /** Unico sulla mappa: chi è sconfitto non torna. */
  id: string; foe: CultistId; map?: string; cell: Cell; facing: Direction; level: number; asleep?: boolean;
  before: readonly Line[]; after: readonly Line[]; hint?: string;
  /** Custodisce l'oggetto personale di questo eroe: combatte al livello del gruppo più 4, calcolato all'inizio dello scontro. */
  relic?: HeroId;
}
export const CULTIST_POSTS: readonly CultistPost[] = [
  { id: 'novizio', foe: 'novizio', cell: { x: 10, y: 45 }, facing: 'down', level: 1, asleep: true,
    before: [['Novizio', 'Zzz... linfa nera... zzz... Eh? Chi va là?'], ['Novizio', 'Non stavo dormendo! Pregavo con gli occhi chiusi!']],
    after: [['Novizio', 'Dirò che eravate in venti.']],
    hint: 'Scegli Mossa per attaccare. Il d20 più la Mira deve raggiungere la Difesa del nemico.' },
  { id: 'avvelenatrice', foe: 'avvelenatrice', cell: { x: 14, y: 35 }, facing: 'down', level: 2,
    before: [['Avvelenatrice', 'Fermi! Questa è una fiala molto pericolosa. O forse è il pranzo.']],
    after: [['Avvelenatrice', 'Era il pranzo.']],
    hint: "Il veleno resta anche dopo la battaglia. L'Infuso d'ortica lo cura." },
  { id: 'balestriere', foe: 'balestriere', cell: { x: 30, y: 33 }, facing: 'left', level: 2,
    before: [['Balestriere', 'La chiave della cantina? Quale chiave? Questa? No.']],
    after: [['Balestriere', 'Va bene, era la chiave della cantina.']],
    hint: 'Mira a chi è in campo. Se con Cambio mandi avanti un altro, il colpo doppio va sprecato.' },
  { id: 'zelota', foe: 'zelota', cell: { x: 17, y: 24 }, facing: 'right', level: 3,
    before: [['Zelota', 'LA LINFA SCORRE! LA LINFA... scusate, è il volume che ho.']],
    after: [['Zelota', 'la linfa scorre un po\' meno.']] },
  { id: 'predicatore', foe: 'predicatore', cell: { x: 13, y: 22 }, facing: 'down', level: 3,
    before: [['Predicatore', 'Fratelli, sorelle, prigioniero in prima fila...'], ['Predicatore', 'Interrompere un sermone? Bandecus sentirà parlare di voi. Da me. A lungo.']],
    after: [['Predicatore', 'E non ero nemmeno arrivato alla parte bella.']],
    hint: 'Il Sermone spaventa, e ogni pagina fa più male. Se cambi eroe, ricomincia da capo.' },
];

export const CAMP_SIGNS: Readonly<Record<string, string>> = {
  '18,46': 'CAMPO DELLA CONGREGA. Vietato entrare. Vietato uscire. Vietato leggere i cartelli.',
  '17,38': 'CANTINA: chiedere la chiave al balestriere. Non dirgli che lo abbiamo scritto qui.',
  '18,13': 'PONTE ROTTO. Peso massimo: quattro persone e un cattivo presentimento.',
  '18,4': 'ROVOSCURO. Il villaggio è chiuso per lutto, muffa e drago.',
};
