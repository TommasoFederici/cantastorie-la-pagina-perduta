import type { Cell, Direction } from '../core/grid';
import type { ItemId } from '../core/battle';
import type { CultistPost } from './camp';
import type { BrewId } from '../core/brews';
import type { Line } from './dialogues';
import type { HeroId } from './heroes';

// Rovoscuro, a nord del prologo. Simboli del campo (vedi camp.ts), più:
// w pozzo  G Porta di Pietra  v tino  c panni stesi  g lapide  d lapide doppia  o albero da frutto
// * rovi  N fango  - ponte in orizzontale  W ruota del mulino
// r pietra runica  A tetto  O porta che dà su un interno, D se è chiusa
// Della torre qui si vedono i tetti (mastio e serre) e il cortile; l'interno è in interiors/tower.ts.
export const VILLAGE_MAP: readonly string[] = [
  'TTTTTTTTTTTTTTAAAAAAATTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
  'TTTTTTTTTTTTTTAAAAAAATTTTTTTTTTTTAAAAAAAAAAAAAAAAAAAAAAAAAAAAAATTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
  'TT.g.dd.g..g..AAAAAAAT.g..g..g.TTAAAAAAAAAAAAAAAAAAAAAAAAAAAAAATTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
  'TT............AAADAAA..........TTAAAAAAAAAAAAAAAAAAAAAAAAAAAAAATTTTTTTTT....TT....TTTTTT....TTTT',
  'TT...,,,,,,,,,,,,,,,,,,,,,,,,.TTTAAAAAAAAAAAAAAAAAAAAAAAAAAAAAATTTTTT...........AAAAAAAAA.....TT',
  'TT...,,.".""".........."""....TTTAAAAAAAAAAAAAAAAAAAAAAAAAAAAAATTTTTT.AAAAAAA...AAAAAAAAA"""".TT',
  'TT###,,########################TTAAAAAAAAAAAAAAOOAAAAAAAAAAAAAATTTTT..AAAAAAA...AAAAAAAAA"""..TT',
  'TTT..,,..g."g""g."g""g".g......TTAAAAAAAAA.....,,.....AAAAAAAAATTTTT..AAAAAAA...AAAAAAAAA"""".TT',
  'TTT..,,,,,,,,,,,,,,,,,,,,,,,...TTAAAAAAAAA,,,,,,,,,,,,AAAAAAAAATTTTTT.AAAAAAA...AAAAAAAAA."""TTT',
  'TTT......"g".g.."g""g""...,,...TTAAAAAAAAA...!.,,...f.AAAAAAAAATTTTTT.AAAAAAA...AAAADAAAA""""TTT',
  'TT########################,,###TTAAAAAAAAA.....,,.....AAAAAAAAATTTTT..AAAOAAA.......,....""""TTT',
  'TT..."".g""......g."g""g..,,...##############GGGGGG################T....,,,,........,....."""TTT',
  'TT."g""""""g".,,,,,,,,,,,,,,...##############GGGGGG################T.""..,,,,,,,,,,,,.....""..TT',
  'TT.."".""."...,,..g"""."""."".rTTTTTTT.........,,...........TT..TTTT.""..,,.......!...........TT',
  'TT############,,###############T.........T....!,,......T..........TTTv...,,..v.v.v.v...AAAAAAATT',
  'TTT..."g".""..,,.""""g"".""g.,,,*,AAAAAAA..""..,,.......AAAAAAAA..TTT....,,............AAAAAAATT',
  'TTT"g"""""g"".,,."g"""""g"""....*.AAAAAAA."""..,,.......AAAAAAAA..TT.....,,..ccc.ccc...AAAAAAATT',
  'TTTT".TT""""TT,,TT."TTTT."."TT..*.AAAAAAA."""".,,.."."..AAAAAAAA..TT.v...,,............AAAAAAATT',
  'TTTTTTTTTTTTTT,,TTTTTTTTTTTTTTTT..AAAAAAA."""".,,.."""".AAAAAAAA..TT.....,,..v.v.v.v...AAADAAATT',
  '~~~~~~~~~~~~~~==~~~~~~~~~~~~~~~T..AAAAAAA..""".,,.""""".AAAAAAAA..TT.....,,...............,..TTT',
  '~~~~~~~~~~~~~~==~~~~~~~~~~~~~~~T..AAADAAA."""".,,.""""".AAAAAAAA..TT.ccc.,,...............,...TT',
  '~~~~~~~~~~~~~~==~~~~~~~~~~~~~~~T.....,.....""..,,.""""".AAAOAAAA..TT.....,,,,,,,,,,,,,,,,,,...TT',
  'TTTTTTTTTTTTTT,,TTTTTTTTTTTT~~~TT."".,......"..,,..""".....,......TTT""".,,.........."..."""".TT',
  'TTTT......TT.!,,TT..""""TT.T~~~TT."".,.........,,..""".."".,..."..TTT"""",,.."""..."""""""""""TT',
  'TTTAAAAAAAo...,,o.""""o""oTT~~~TT.""",.........,,......"""",."""".TT""""",,."""...""."""""""".TT',
  'TTTAAAAAAA....,,."""""""""TT~~~TT.""",....,,,,,,,,,,,,.""".,."""""TT""""",,.""""..""""""""""""TT',
  'TTTAAAAAAA....,,."""""""""TT~~~TT.""",...,,,,,,,,,,,,,,."".,."""""TTT""".,,..."..."""""""""""TTT',
  'TTTAAAAAAA.o..,,.o""o"""""TT~~~TT."".,...,,,,,,,,,,,,,,....,..".".!TT....,,........""""""""""TTT',
  'TT.AAADAAA....,,.."""."."".T~~~T.!...,...,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,..."""b""".TTT',
  'TT.r..........,,,,,,,,,,,,,,---,,,,,,,,,,,,,,,,ww,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,...f.......TTT',
  'TT..o..o..o..o,,,,,,,,,,,,,,---,,,,,,,,,,,,,,,,,,,,,,,,.......r.TTTT..TTTTTT..TT,,........TT..TT',
  'TT."""."""""..,,...........T~~~TTT...f...,,,,,,,,,,,,,,..........TTTTTTTTTTTTTT!,,TTTTTTTTTTTTTT',
  'TTT"""""""""".,,.""""""""..T~~~TT........,,,,,,,,,,,,,,..AAAAAAAA.TTTTTTTTTTTTTT,,TTTTTTTTTTTTTT',
  'TTT"""""o"""".,,"o""o""o""oT~~~TT.AAAAAAA.,,,,,,,,,,,,...AAAAAAAA.TTTTTT....TT..,,."""""."""..TT',
  'TT""""""""""..,,."""""""""TT~~~TT.AAAAAAA..."".,,..""""..AAAAAAAATTT,,,,,,,,,,,,,,."""""""""".TT',
  'TT."""""""""..,,""""""""""TT~~~TT.AAAAAAA.."""",,."""""".AAAAAAAATTT,,."""""""....."."."""""..TT',
  'TTT"o."o""o".o,,o""o""o".o.T~~~T..AAAAAAA.""""",,."""""".AAAAAAAATTT,,..."".AAAAAAAAA.....r..TTT',
  'TTT....,,,,,,,,,.....f.....T~~~T..AAAOAAA..."..,,.."."...AAADAAAATTT,,..NNNNAAAAAAAAANAAAAAA.TTT',
  'TTT....,,,,,,,,,,AAAAAAAAA.T~~~T.....,,,,,,,,,,,,,,,,,,,,,,,,.....TT,,.NNNNNAAAAAAAAANAAAAAAN.TT',
  'TTT..o.,o..o..o..AAAAAAAAA.T~~~T...............,,.................TT,,.NNNNNAAAAAAAAANAAAAAAN.TT',
  'TT...".,...""..".AAAAAAAAA.T~~~~~~~~~~~~~~~~~~~==~~~~~~~~~~~~~~~~~~~==NNNNNNAAAAAAAAANAAAAAANTTT',
  'TT""""",.""""""".AAAAAAAAA.T~~~~~~~~~~~~~~~~~~~==~~~~~~~~~~~~~~~~~~~==NNNNNWAAAAAAAAANAAAAAANTTT',
  'TT."o".,."o""o""oAAAAAAAAA.T~~~~~~~~~~~~~~~~~~~==~~~~~~~~~~~~~~~~~~~==NNNNNNAAAAOAAAANAADAAANTTT',
  'TT.....,.""""""""AAAAOAAAA.TTTTTTTTTTTTTTTTTTTT,,TTT.TTTTTTTTTTTTTTT,,.NNNNNNNNpppppppppppNNNTTT',
  'TT.......""""""""....,.......*............TT..!,,TTTTT""""".TT..TTTT,,.NNNNNNNNpppppppppppNNN.TT',
  'TT......o""o""o""o...,,,,,,,,*,,,,,,,,,,,,,,,,,,,...""""..""""....*..,..NNNNNNNpppNNNNNNNNNN..TT',
  'TTT......""""""".............*......."..".""...,,,,,,,,,,,,,,,,,,,*,,,,,,,,,,,,,,,!""""""."...TT',
  'TTTT......TT."."TT..TT..TT...*......."""."""...,,...""""""."."....*..,,,,,,,,,,,,,""""""""""".TT',
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT..TT..TTTTTT...,,.TT".".TT""""....*..T."."........TTTT........TT',
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT,,TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
];

/** Angolo in basso a sinistra della Porta di Pietra, larga 6 caselle. */
export const GATE: Cell = { x: 45, y: 12 };
/** Le caselle tra i battenti: si liberano quando la porta si apre. */
export const GATEWAY: readonly Cell[] = [11, 12].flatMap((y) => [46, 47, 48, 49].map((x) => ({ x, y })));
/** Dove cede il muro nord del canale quando la Porta di Pietra si apre: passato il ponte, un tronco caduto porta giù dalla sponda sud e si entra verso nord. */
export const LANDSLIDE: Cell = { x: 52, y: 41 };
/** Il fondo del canale davanti al buco, e la sponda sud da cui ci si cala: è lì che si riesce. Finché gli alberi reggono, ce n'è uno anche lì. */
export const CANAL_BED: Cell = { x: 52, y: 42 };
export const SOUTH_BANK: Cell = { x: 52, y: 43 };
/** Gli alberi che la scossa butta giù, nell'ordine in cui cadono: l'ultimo diventa la passerella. */
export const FALLEN_TREES: readonly Cell[] = [[49, 44], [51, 43], [50, 44], [53, 44], [51, 44], [53, 43], [52, 44], [52, 43]].map(([x, y]) => ({ x: x!, y: y! }));
/** Ciò che si libera con la scossa: la radura, il tronco e il buco nel muro. */
export const CAVE_WAY: readonly Cell[] = [...FALLEN_TREES, CANAL_BED, LANDSLIDE];
/** Angolo in basso a sinistra di Bandecus, largo 4 caselle, nella mappa `DRAGON_MAP`. */
export const DRAGON: Cell = { x: 16, y: 3 };
export const DRAGON_MAP = 'torre';

/** Rovi che si aprono da un lato solo: `push` è la direzione in cui guarda chi li taglia. */
export interface Shortcut { id: string; cells: readonly Cell[]; push: Direction }
export const SHORTCUTS: readonly Shortcut[] = [
  { id: 'rovi-cimitero', cells: [{ x: 32, y: 15 }, { x: 32, y: 16 }, { x: 32, y: 17 }], push: 'right' },
  { id: 'rovi-frutteto', cells: [{ x: 29, y: 44 }, { x: 29, y: 45 }, { x: 29, y: 46 }, { x: 29, y: 47 }], push: 'right' },
  { id: 'rovi-mulino', cells: [{ x: 66, y: 45 }, { x: 66, y: 46 }, { x: 66, y: 47 }, { x: 66, y: 48 }], push: 'left' },
];

export const VILLAGE_POSTS: readonly CultistPost[] = [
  { id: 'piazza-novizio', foe: 'novizio', cell: { x: 49, y: 38 }, facing: 'left', level: 3,
    before: [['Novizio', "Alt! Parola d'ordine!"], ['Novizio', 'No, aspettate. La so io o la dovete sapere voi?']],
    after: [['Novizio', 'Era «linfa». È sempre «linfa».']] },
  { id: 'piazza-balestriere', foe: 'balestriere', cell: { x: 53, y: 27 }, facing: 'left', level: 4,
    before: [['Balestriere', 'Sorveglio il pozzo. Finora non è scappato.']],
    after: [['Balestriere', 'Se il pozzo scappa, la colpa è vostra.']] },
  { id: 'porta-zelota', foe: 'zelota', cell: { x: 49, y: 15 }, facing: 'left', level: 4,
    before: [['Zelota', 'NESSUNO APRE LA PORTA SENZA I SIGILLI! Nemmeno noi. Ci abbiamo provato.']],
    after: [['Zelota', 'comunque i sigilli li hanno i capi. Io non vi ho detto niente.']] },
  { id: 'tintorie-avvelenatrice', foe: 'avvelenatrice', cell: { x: 78, y: 24 }, facing: 'left', level: 5,
    before: [['Avvelenatrice', 'Questa fiala è veleno, questa è tinta verde. Le riconosco... quasi sempre.']],
    after: [['Avvelenatrice', 'Ecco perché il bucato moriva.']] },
  { id: 'tintorie-balestriere', foe: 'balestriere', cell: { x: 73, y: 15 }, facing: 'down', level: 5,
    before: [['Balestriere', 'Ho deciso di tingere i dardi per dargli un tocco personale. Adesso non li trovo più nell\'erba.']],
    after: [['Balestriere', 'Se ne vedete uno verde, è mio.']] },
  { id: 'tintorie-zelota', foe: 'zelota', cell: { x: 75, y: 11 }, facing: 'left', level: 6,
    before: [['Zelota', 'IL BASTONE NEL CAPANNONE NON È IMPORTANTE! NON GUARDATELO!']],
    after: [['Zelota', 'forse un po\' importante lo era.']] },
  { id: 'mulino-balestriere', foe: 'balestriere', cell: { x: 69, y: 37 }, facing: 'up', level: 6,
    before: [['Balestriere', 'Broumotto dice di mirare al cuore. Io miro, poi si vede.']],
    after: [['Balestriere', 'Mi farà fare dieci giri del mulino. Nel fango.']] },
  { id: 'mulino-zelota', foe: 'zelota', cell: { x: 76, y: 46 }, facing: 'left', level: 6,
    before: [['Zelota', 'IL MULINO È CHIUSO! ERA ANCHE SOTT\'ACQUA, MA SOPRATTUTTO È CHIUSO!']],
    after: [['Zelota', 'attenti al terzo asse. è quello che manca.']] },
  { id: 'mulino-avvelenatrice', foe: 'avvelenatrice', map: 'mulino', cell: { x: 5, y: 2 }, facing: 'left', level: 7,
    before: [['Avvelenatrice', 'Il teschio mi fissa da tre giorni. Portatelo via. Cioè: non potete averlo!']],
    after: [['Avvelenatrice', 'Prendetelo. Stanotte dormo.']] },
];

/** Dove sono finiti gli oggetti personali e chi li tiene. */
export interface RelicSpot { map?: string; cell: Cell; guardian?: { foe: 'ragno' | 'becchino'; level: number }; before: readonly Line[]; found: readonly Line[] }
export const RELIC_SPOTS: Record<HeroId, RelicSpot> = {
  ludo: { cell: { x: 4, y: 45 }, guardian: { foe: 'ragno', level: 5 },
    before: [['', "L'arco è appeso al centro di una ragnatela. La proprietaria è in casa."]],
    found: [['Ludo', 'Perin.'], ['Sigrid', 'Chi è Perin?'], ['Ludo', "Quello dell'arco."], ['Axel', 'Una storia commovente. Grazie di averla condivisa.']] },
  axel: { map: 'tintoria', cell: { x: 4, y: 3 }, before: [],
    found: [['Axel', 'Lo usavano per mescolare la tinta.'], ['Ludo', 'È verde. Ti dona.'], ['Axel', 'Passerà. Vi ringrazio tutti: senza di voi sarei ancora a mani vuote.'],
      ['Esau', 'La brace in cima non si è mai spenta. È un buon bastone.']] },
  esau: { map: 'mulino', cell: { x: 2, y: 2 }, before: [],
    found: [['Esau', "È lui. Ventidue denti, una crepa sopra l'occhio sinistro, nessun danno nuovo."], ['Axel', 'Ne sono lieto. Vuoi un momento?'],
      ['Esau', 'No. Vorrei raccontarvi le sue maledizioni. Sono quattordici.'], ['Sigrid', 'Quanto ci vuole?'], ['Esau', 'Undici minuti e trentatré secondi.'],
      ['Sigrid', 'Allora stai zitto.'], ['Ludo', 'Grazie Sigrid.']] },
  sigrid: { cell: { x: 28, y: 4 }, guardian: { foe: 'becchino', level: 7 },
    before: [['Becchino Smemorato', "Questa spada è morta. L'ho sepolta io. Oppure era un ombrello."]],
    found: [['Sigrid', 'Eccoti.'], ['Axel', 'Ti era mancata?'], ['Sigrid', 'Io ero mancata a lei.'],
      ['Esau', 'Era piantata per ventun centimetri. Estrarla con una mano sola è notevole.'], ['Sigrid', '...Sì. Grazie.']] },
};

/** Casse da frugare, una volta sola. Il nome è la casella che avevano sulla mappa unica: gli interni dicono dove stanno ora. */
export interface Loot { coins?: number; items?: Partial<Record<ItemId, number>>; text: string }
export const LOOT: Readonly<Record<string, Loot>> = {
  '35,16': { items: { infuso: 2 }, text: 'Sotto i sacchi ci sono degli infusi. Scaduti, ma le ortiche non lo sanno.' },
  '62,16': { coins: 12, text: 'Il fondo cassa del mercato. Il mercato non farà obiezioni.' },
  '35,34': { items: { miele: 1 }, text: 'Un vasetto di miele. Le api hanno lasciato un reclamo scritto.' },
  '63,33': { coins: 15, items: { miele: 1 }, text: 'Monete cucite in un cuscino. Dormivano scomodi, ma ricchi.' },
  '24,39': { items: { infuso: 2 }, text: 'Due infusi tra le mele marce. Hanno un retrogusto di mela marcia.' },
  '4,25': { coins: 18, items: { infuso: 1 }, text: 'Un salvadanaio a forma di drago. Romperlo dà una certa soddisfazione.' },
  '75,6': { items: { infuso: 1, miele: 1 }, text: 'La merenda dei filatori. Non è verde: quindi è avanzata.' },
  '92,15': { coins: 24, items: { miele: 1 }, text: 'Le paghe dei filatori, mai ritirate. Una busta dice «scusate».' },
  '88,28': { items: { miele: 2 }, text: 'Qualcuno ha nascosto del miele nell\'erba alta e poi ha avuto troppa paura di tornare.' },
  '83,37': { coins: 30, items: { miele: 1 }, text: 'Offerte per Bandecus, voce «varie». Nessuno se ne accorgerà. Succede spesso.' },
  '34,2': { items: { infuso: 2, miele: 1 }, text: 'Le provviste di un giardiniere. Il biglietto dice «torno appena la pianta mi lascia».' },
  '61,2': { items: { infuso: 1, miele: 2 }, text: 'Offerte respinte. Un cartellino di pugno del drago: «Miele. Di nuovo.»' },
};

/** Scaffali delle case da frugare come le casse, uno per edificio. */
export const SHELVES: Readonly<Record<string, Loot>> = {
  '39,16': { coins: 8, text: 'Dietro i barattoli vuoti c\'è un barattolo meno vuoto.' },
  '61,16': { items: { infuso: 1 }, text: 'Un infuso, tra due libri sulla pazienza.' },
  '37,34': { coins: 10, text: 'Un libro cavo, pieno di monete. Il titolo è «Non aprire».' },
  '58,33': { items: { miele: 1 }, text: 'Miele, etichettato «colla». Il trucco ha funzionato fino a oggi.' },
  '18,39': { coins: 12, text: 'Il ricavato dell\'ultimo raccolto. Le mele chiedono la loro parte.' },
  '71,6': { items: { miele: 1 }, text: 'Un vasetto nascosto dietro i rocchetti. Qualcuno lo ha anche ricamato.' },
  '88,15': { coins: 14, text: 'Il registro delle mance. Le mance ci sono ancora, il registro no.' },
  '79,37': { items: { infuso: 1 }, text: 'Un infuso. È l\'unica cosa ancora umida del mulino.' },
};

/** Case chiuse: si aprono con la chiave di una guardia, scassinando o a spallate. Non contengono nulla di necessario. */
export interface LockedHouse {
  id: string; name: string; door: Cell; target: number;
  /** `CultistPost.id` di chi ha la chiave. */
  keeper: string;
  /** Cassa che ci sta dentro, in `LOOT`. */
  crate: string; note: string;
}
export const HOUSES: readonly LockedHouse[] = [
  { id: 'casa-mercante', name: 'casa del mercante', door: { x: 37, y: 20 }, target: 13, keeper: 'piazza-balestriere', crate: '35,16', note: 'Chiusa. Un biglietto: «La chiave ce l\'ha il balestriere del pozzo. Non è un invito».' },
  { id: 'casa-cuscini', name: 'casa dei cuscini', door: { x: 60, y: 37 }, target: 13, keeper: 'piazza-novizio', crate: '63,33', note: 'Chiusa. Un biglietto: «Chiave al novizio della piazza. Ricordargli che ce l\'ha».' },
  { id: 'casa-frutteto', name: 'casa del frutteto', door: { x: 6, y: 28 }, target: 14, keeper: 'porta-zelota', crate: '4,25', note: 'Chiusa. Un biglietto: «LA CHIAVE È DALLO ZELOTA DELLA PORTA DI PIETRA». Si sente fin da qui.' },
  { id: 'casa-filatori', name: 'casa dei filatori', door: { x: 90, y: 18 }, target: 15, keeper: 'tintorie-avvelenatrice', crate: '92,15', note: 'Chiusa. Un biglietto: «Chiave all\'avvelenatrice della Filanda. Lavarsi le mani, dopo».' },
];

/** Pietre runiche: le decifra Axel, una prova sola per pietra. */
export interface Rune { target: number; coins?: number; brew?: BrewId; read: readonly Line[]; missed: readonly Line[] }
export const RUNES: Readonly<Record<string, Rune>> = {
  '62,30': { target: 13, coins: 15,
    read: [['Axel', 'Dice: «Scava qui». Una pietra di rara cortesia.'], ['Ludo', 'Hanno scritto dove. Dilettanti.']],
    missed: [['', 'La runa scoppia in una vampata, all\'altezza della faccia.'], ['Ludo', 'Stai meglio.'], ['Axel', 'Ti ringrazio. Non sento niente dall\'orecchio destro.']] },
  '3,29': { target: 13, coins: 20,
    read: [['Axel', '«Chi riposa sotto questo albero paghi venti monete». Le hanno pagate tutti.'], ['Esau', 'L\'albero non c\'è più. Quindi le monete sono in anticipo.']],
    missed: [['', 'La runa sputa scintille, poi si spegne con un sospiro.'], ['Sigrid', 'L\'hai offesa.'], ['Ludo', 'Fa questo effetto alle signore.']] },
  '30,13': { target: 15, brew: 'sorso',
    read: [['Axel', '«Bevi quando non resta altro». Sotto la pietra c\'è una fiaschetta.'], ['Ludo', 'Un consiglio da cimitero.']],
    missed: [['', 'La runa scoppia. Una lapide vicina si volta dall\'altra parte.'], ['Esau', 'L\'accento era sulla seconda runa, non sulla prima.'], ['Axel', 'Ti sono grato. Per la prossima.']] },
  '90,36': { target: 15, brew: 'potenziante',
    read: [['Axel', '«Forza a chi sa leggere». Che pensiero elegante.'], ['Sigrid', 'Ne avevo già.']],
    missed: [['', 'La runa scoppia, e gli stivali di Axel fumano.'], ['Ludo', 'Il mago del fuoco si è scottato.'], ['Axel', 'Stregone, prego.'], ['Ludo', 'Stregone cotto.']] },
};

export const VILLAGE_SIGNS: Readonly<Record<string, string>> = {
  '45,9': 'TORRE DI BANDECUS. Pericolo: dieci su dieci, undici nei festivi. Si prega di non dare da mangiare alle piante. Nemmeno voi stessi.',
  '46,44': 'PIAZZA DEL POZZO. Pericolo: tre spaventi su dieci. Il mercato del giovedì è sospeso, come il giovedì.',
  '46,14': 'PORTA DI PIETRA. Servono tre sigilli: Goccia, Ruota, Radice. Bussare non serve. Bussare forte nemmeno.',
  '33,28': 'FRUTTETO STORTO. Pericolo: quattro morsi su dieci. Quest\'anno la frutta raccoglie voi.',
  '66,27': 'FILANDA. Pericolo: cinque macchie su dieci. I capi lasciati oltre trenta giorni si sono alzati e sono usciti.',
  '79,31': 'MULINO SOMMERSO. Pericolo: sei annegati su dieci. Addestramento novizi al coperto. L\'acqua se n\'è andata, gli annegati no.',
  '82,46': 'PONTILE. Correre è vietato, scivolare è gratis. Per l\'acqua, ripassare.',
  '82,13': 'TINO 1: verde. TINO 2: verde. TINO 3: verde, ma con rammarico.',
  '13,23': 'CIMITERO A TERRAZZE. Pericolo: sette pale su dieci. I signori ospiti sono pregati di restare sdraiati.',
};

/** La lapide doppia vicino alla cripta. Esau non trae conclusioni. */
export const BORGIA_GRAVE: readonly Line[] = [
  ['Lapide', 'SIGNORE E SIGNORA BORGIA.'],
  ['Esau', 'Ah. Si chiamano proprio come i miei genitori.'],
  ['Axel', 'Esau... i tuoi genitori come stanno?'],
  ['Esau', 'Non scrivono da un po\'.'],
  ['Ludo', 'Bella domanda, Axel. Complimenti.'],
];

export const EPITAPHS: readonly string[] = [
  'QUI GIACE OSVALDO. Di solito.',
  'A TERESA, che lo aveva detto, di non mangiare quel fungo.',
  'FAMIGLIA BRUGNOLI. Posti esauriti.',
  'TORNO SUBITO.',
  'QUI RIPOSA IL MUGNAIO. Non ci riesce: è ancora scritto nel libro.',
  'ARTURO. Morto a metà capitolo. Attende il finale.',
  'Il nome è stato cancellato. Accanto, con altra grafia: «meglio così».',
];

export const GATE_LINES: Record<HeroId, readonly Line[]> = {
  axel: [['Axel', 'Buonasera. Vorremmo entrare.'], ['', 'La porta non risponde.'], ['Axel', 'Valeva la pena chiedere.']],
  esau: [['Esau', 'Tre incavi, larghi nove centimetri. Le forme sono una goccia, una ruota e una radice.'], ['Esau', 'Quindi servono i tre sigilli, tutti. Con due non si apre.']],
  sigrid: [['Sigrid', 'Spostatevi, la butto giù. Ci penso io.'], ['', 'La porta non si muove. Sigrid sostiene di averla vista esitare.']],
  ludo: [['Ludo', 'Niente serratura.'], ['Ludo', 'Peccato.']],
};

/** La frana che apre la caverna, quando si apre la Porta di Pietra. */
export const CANAL_FALLS: readonly Line[] = [
  ['', 'La terra trema. A sud della Piazza, sull\'altra sponda del canale, gli alberi cominciano a cadere.'],
  ['', 'Un pezzo di muro cede e scopre un buco nero. Un tronco caduto ci arriva proprio davanti.'],
];
/** Il cartello del portone della torre, senza l'ultima pagina. */
export const TOWER_NOTE: readonly Line[] = [['Cartello', 'SI RICEVE SOLO CON L\'ULTIMA PAGINA. Gli altri lascino un\'offerta e se stessi.']];

/** Il biglietto di Graele al pozzo: lo si legge una volta sola, avvicinandosi. */
export const WELL: Cell = { x: 47, y: 29 };
export const WELL_NOTE: readonly Line[] = [
  ['', 'Al pozzo è appeso un biglietto.'],
  ['Sigrid', 'Da\' qua, faccio io.'],
  ['Sigrid', 'Inutile come gli altri. Dice: SIGRID SIGRID, e poi ancora SIGRID SIGRID SIGRID.'],
  ['Esau', 'Dice: «Sono al cimitero, i morti hanno bisogno di pace. Torno per cena. Sorella Graele».'],
  ['Sigrid', 'È quello che ho detto.'],
  ['Esau', 'L\'inchiostro è sbiadito. La cena era settimane fa.'],
  ['Axel', 'Dovremmo cercarla. Per puro interesse generale.'],
  ['Ludo', 'Certo. Il generale Graele.'],
  ['Axel', 'Ludo, ti prego.'],
];

/** Dopo le battute dell'eroe, senza sigilli: la cupola magica che chiude la torre non si vede. */
export const DOME_HINT: Line = ['', 'Oltre la porta, un corvo vola verso la torre e si ferma a mezz\'aria, contro niente. Ci riprova. Niente è molto solido.'];
/** I tre sigilli aprono la porta e sciolgono la cupola. */
export const DOME_FALLS: readonly Line[] = [
  ['', 'Sopra la torre qualcosa di invisibile si incrina, da un capo all\'altro del cielo. La cupola si scioglie. Un corvo, finalmente, passa.'],
  ['', 'I battenti si ritirano nella roccia. Oltre, un sentiero e una nebbia verde: la torre di Bandecus.'],
];

/** Alla Porta di Pietra con uno o due sigilli. */
export const GATE_WAITING = (lit: number): readonly Line[] => [['', lit === 1 ? 'Un incavo è acceso. Gli altri due aspettano, con pazienza minerale.' : 'Due incavi sono accesi. Il terzo sembra quasi impaziente.']];
/** Con tutti e tre, mentre si apre. */
export const GATE_OPENING: Record<HeroId, readonly Line[]> = {
  axel: [['Axel', 'Buonasera. Siamo di nuovo noi.'], ['', 'Questa volta la porta risponde.']],
  esau: [['Esau', 'Goccia, ruota, radice. Tre su tre.'], ['Esau', 'Adesso si apre. Farà rumore: vi avviso.']],
  sigrid: [['Sigrid', 'Spostatevi. Ci penso io.'], ['', 'La porta si apre un istante prima che la tocchi. Sigrid ne prende il merito.']],
  ludo: [['Ludo', 'Tre chiavi, stavolta i miei arnesi non servivano.'], ['Ludo', 'Così sì.']],
};
