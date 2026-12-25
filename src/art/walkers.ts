import type * as Phaser from 'phaser';
import type { Direction } from '../core/grid';
import type { OutfitId } from '../core/heroState';
import type { BossId } from '../data/bosses';
import type { CultistId } from '../data/cultists';
import type { HeroId } from '../data/heroes';
import { addTexture, INK, Pix, type Ramp } from './pixels';

export type WalkerId = HeroId | CultistId | BossId | 'ortica' | 'graele' | 'sgherro' | 'corazzato' | 'gozzo' | 'pastoperlupi';
type View = 'front' | 'side' | 'back';
/**
 * Testa disegnata a caratteri, 14 colonne per riga (la tela ne ha 16, col contorno).
 * s/S pelle, e occhi, i/h/H capelli o cappuccio chiaro, medio, scuro, p/o/O veste,
 * t bordo, X/g corna e anello, l luce della pelle, x dettaglio, b sopracciglia, m bocca, w bianco (bende, lenti, piuma).
 */
type Head = readonly string[];
interface Look {
  skin: Ramp; hair: Ramp; outfit: Ramp; trim: string;
  front: Head; side: Head; back: Head;
  /** Testa di profilo verso destra, se non è lo specchio di quella verso sinistra: Ludo ha solo l'orecchio destro. */
  sideRight?: Head;
  eye?: string; detail?: string; pants?: Ramp; small?: boolean; robe?: boolean; /** Seduto: niente gambe, le ruote le disegna `gear`. */ chair?: boolean; belt?: string; fur?: Ramp; boots?: Ramp; cuffs?: string;
  /** Più stretto di un pixel per lato, e con le braccia ferme quando cammina. */
  slim?: boolean;
  /** Riga da cui parte la testa, per chi è più basso degli eroi (i goblin). */
  top?: number;
  /** Più largo di un pixel per lato, con le braccia ferme: il corazzato. */
  wide?: boolean;
  /** Righe della testa che stanno davanti al corpo (barba, ciocche). */
  gear: (p: Pix, view: View, y: number, step: number) => void;
}
const ROBE: Ramp = ['#1b352c', '#2f5744', '#4d7c58'];
const PALE: Ramp = ['#a9775f', '#d8a98c', '#f0cdb0'];
const STEEL = ['#7d88a0', '#dfe6f0'] as const;
const STICK = '#94694c';
const HORN = '#7a6c92';
const MOUTH = '#43202c';
const LINEN = '#ece6ee';

// Graele: gli stessi colori dello sprite di battaglia.
const ASHEN: Ramp = ['#a9aeb6', '#dde2d6', '#f4f6ee'];
const PLUM: Ramp = ['#2c213d', '#4d3b67', '#735a94'];
/** Capelli lunghi con la rosa. `band` è ciò che cinge la fronte: rovi o capelli. */
function graeleHead(band: 't' | 'h'): Pick<Look, 'front' | 'side' | 'back'> {
  const rows = (...lines: string[]): Head => ['..............', '..............', ...lines.map((line) => line.replaceAll('t', band))];
  return {
    front: rows('....hhhhhh....', '...hiihhhhH...', '..tttttttxxt..', '.hhhsssssxxHH.', '.hihssssssHHH.', '.hihsbssbsHH..', '.hhhsessesHHH.', '.hihssssSSHHH.', '..hhhsiiSHHH..', '.hhh..sS..HHH.', '.hih......HHH.', '..hh.......HH.'),
    side: rows('.....hhhhh....', '....hiihhhH...', '...tttttxxtH..', '...ssshhxxhHH.', '...ssssshhhHH.', '...sbsshihhHH.', '..ssessshhhHHH', '...ssssShihHH.', '...issSShhhHH.', '....sSS.hihHHH', '........hhhHH.', '.........hhHH.'),
    back: rows('....hhhhhh....', '...hiihhhhH...', '..txxttttttt..', '.hhxxhhhhhHHH.', '.hihhhhihhHHH.', '.hihhihihhHH..', '.hhhhihhhhHHH.', '.hihhihhihHHH.', '..hhhhhhihHH..', '.hhihhihhhHHH.', '.hihhihhhhHHH.', '..hhh.hhhhHH..', '...h...hh.H...'),
  };
}

/** Asta impugnata: davanti a destra, di spalle a sinistra, di profilo davanti al corpo. */
const poleX = (view: View): number => (view === 'front' ? 14 : view === 'back' ? 1 : 2);

// Goblin: gli stessi colori dello sprite di battaglia. Bassi, a piedi nudi e con le orecchie larghe.
const GOBLIN: Ramp = ['#45422a', '#6b6636', '#948c50'];
const SACK: Ramp = ['#7c6a48', '#b8a070', '#d8c494'];
const IRON: Ramp = ['#262331', '#4a4350', '#857a80'];
const AMBER = '#f2a541';
const BRASS = '#e0ae48';

const LOOKS: Record<WalkerId, Look> = {
  esau: {
    skin: ['#4f42a8', '#7566dc', '#9d90f4'], hair: ['#151022', '#2a2340', '#483c66'], outfit: ['#2a2033', '#493a50', '#6a5668'], trim: '#c23c40', eye: '#f6f0ff', robe: true, fur: ['#9a8c7c', '#cfc3b2', '#ece2d0'],
    front: ['.X...h.....g..', 'XX..hhh.hh.gg.', 'XXX.hihhhhhhXX', '.XXhiihhhhhXX.', '..hhihhhhhhH..', '..hhsshhhhHH..', '...ssessesS...', '...ssessesS...', '...sssssssS...', '....sssSSS....'],
    side: ['.....h.h..g...', '...hhhhh.Xg...', '..hhiihhXXhH..', '..hiihhhXhhHH.', '.hhihhhhhhhH..', '..hhhshhhhHHH.', '...sesssshHH..', '..ssesssSSSs..', '...sssssSS....', '....ssssS.....'],
    back: ['..g.....h...X.', '.gg.hh.hhh..XX', 'XXhhhhhhih.XXX', '.XXhiihhhhhXX.', '..hiihhhhhhH..', '..hihhhhihhHH.', '.hhhhhihhhHH..', '..hhhihhhHHH..', '...hHhhHhH....'],
    gear: (p, view, y) => { // il teschio delle maledizioni
      if (view === 'back') return;
      const x = view === 'side' ? 2 : 11;
      p.rect('#ece5d0', x, y + 4, 4, 2).rect('#ece5d0', x + 1, y + 6, 2, 1).dot('#7a3fd0', x + (view === 'side' ? 0 : 1), y + 5).dot('#7a3fd0', x + (view === 'side' ? 2 : 3), y + 5);
    },
  },
  sigrid: {
    skin: ['#b06f58', '#e0a386', '#f8cfb2'], hair: ['#17121f', '#2b2338', '#575082'], outfit: ['#3a2622', '#64443a', '#92705a'], trim: '#e2e8f2', pants: ['#b06f58', '#e0a386', '#f8cfb2'], fur: ['#92705a', '#ab9a92', '#ddd2ca'],
    front: ['....hhhhhh....', '...hiihhhhH...', '..hiihhhhhhH..', '..hihhhhhhhH..', '..hhhshhhhhH..', '..hhssshshHH..', '..hssessesSH..', '.hhssessesSHH.', '.hhsssssSSHH..', '..hh.ssSS.HHH.', '.hh........HH.', '..hh......HH..', '.hh........HH.', '..h.......H...'],
    side: ['.....hhhhh....', '....hiihhhH...', '...hiihhhhhH..', '...hhhihhhhH..', '...hhhhihhhHH.', '...ssshhihhHH.', '...sesshhihhHH', '..ssesshhhihH.', '...ssssShhhHH.', '....sssShhihHH', '.......hhhhiH.', '........hhhHHH', '.......hhhHHH.', '........hhH.H.', '.........hH...'],
    back: ['....hhhhhh....', '...hiihhhhH...', '..hiihhhhhhH..', '..hihhhhihhH..', '..hihhhhihhH..', '..hhihhhhiHH..', '.hhhihhihhHHH.', '..hihhhihhHH..', '.hhihhhhihhHH.', '..hhihhhihHHH.', '.hhhihhihhHH..', '..hhhihihHHHH.', '..hH.hhihH.HH.', '...h.hhhHH.H..', '.....hH.H.....'],
    gear: (p, view, y) => { // Artiglio, al fianco
      if (view === 'front') p.line(STEEL[0], [[13, y + 7], [14, y + 11]]).rect('#d9a441', 11, y + 6, 3, 1).dot(STEEL[1], 13, y + 8);
      else if (view === 'side') p.line(STEEL[1], [[10, y + 7], [13, y + 9]]).line(STEEL[0], [[10, y + 8], [13, y + 10]]).rect('#d9a441', 9, y + 6, 1, 3);
      else p.line(STEEL[0], [[3, y + 7], [1, y + 11]]).rect('#d9a441', 2, y + 6, 3, 1);
    },
  },
  ludo: {
    skin: ['#a06a4a', '#d9a07a', '#f5c8a2'], hair: ['#6b4a2c', '#a67a48', '#dcb076'], outfit: ['#191722', '#2f2e3c', '#4a4b5c'], trim: '#5d7090', small: true, belt: '#7c5742', pants: ['#191722', '#2a2936', '#434454'],
    front: ['....hihhih....', '...ihhihhihH..', '..hhihhihhhH..', '..hihhihhihH..', '.s.HhshhshH...', '.ssHssssssHH..', '..sHsessesHH..', '...ssessesS...', '...HssssssH...', '...HHHSSHHH...', '....HHHHHH....'],
    side: ['.....hihhi....', '....ihhihhH...', '...hhihhihhH..', '...hihhihhhH..', '...shhshhhHH..', '...ssssHhhhH..', '...sesssHhHH..', '..ssessssHH...', '...ssssHHH....', '...HHHHHH.....', '....HHHH......'],
    sideRight: ['.....hihhi....', '....ihhihhH...', '...hhihhihhH..', '...hihhihhhH..', '...shhshhhHs..', '...ssssHHssH..', '...sesssHsSH..', '..ssessssSH...', '...ssssHHH....', '...HHHHHH.....', '....HHHH......'],
    back: ['....hihhih....', '...ihhihhihH..', '..hhihhihhhH..', '..hihhihhihH..', '...HhihhihH.s.', '..hHhhihhHHSs.', '..hHHhhhHHHS..', '...HHHHHHHH...', '....sssSSS....'],
    gear: (p, view, y) => { // l'arco di Perin
      const wood = '#8a5a40'; const string = '#9aa6bc';
      if (view === 'back') p.line(string, [[4, y], [11, y + 6]]).line(wood, [[4, y], [9, y], [11, y + 2], [11, y + 6]]);
      else if (view === 'front') p.line(string, [[12, y - 1], [12, y + 7]]).line(wood, [[12, y - 2], [14, y], [14, y + 6], [12, y + 8]]);
      else p.line(string, [[4, y], [4, y + 7]]).line(wood, [[4, y - 1], [2, y + 1], [2, y + 6], [4, y + 8]]);
    },
  },
  axel: {
    skin: ['#c08a6c', '#eebd9c', '#fbdcc2'], hair: ['#8a1f20', '#d03c30', '#f47a58'], outfit: ['#171220', '#2e2638', '#4c4058'], trim: '#e0ae48', robe: true,
    front: ['....hhhhhh....', '...hiihhhhH...', '..hiihhhhhhH..', '..hhhhhhhhHH..', '..hhsssssshH..', '..hsssssssSH..', '..hssessesSH..', '..hssessesSH..', '..hhsssssSHH..', '..hh.shHS.HH..', '..hh......HH..', '...h......H...'],
    side: ['.....hhhhh....', '....hiihhhH...', '...hiihhhhhH..', '...hhhhhhhhH..', '...ssshhhhhHH.', '...ssssshhhHH.', '...sesssShhHH.', '..ssesssShhHH.', '...sssssShhHH.', '....hhssShhHH.', '........hhhHH.', '.........hhHH.', '..........hH..'],
    back: ['....hhhhhh....', '...hiihhhhH...', '..hiihhhhhhH..', '..hihhhhhhHH..', '..hihhhhhhhH..', '..hhhhhihhHH..', '..hhhhhihhHH..', '..hihhhihhHH..', '..hihhhhhHHH..', '...hhhhhhHH...', '....hhihHH....', '.....hhHH.....', '......hH......'],
    gear: (p, view, y) => { // bastone con la brace in cima
      const x = poleX(view);
      const left = view === 'front' ? x - 1 : x;
      p.rect('#5e4a54', x, y - 2, 1, 14).rect('#f47a58', left, y - 7, 2, 5).rect('#f2a541', left, y - 5, 2, 3).rect('#fbe9a0', x, y - 4, 1, 2).dot('#f47a58', x, y - 8);
    },
  },
  novizio: {
    skin: PALE, hair: ROBE, outfit: ROBE, trim: '#8fc040', robe: true,
    front: ['.....hhh......', '....hihhhH....', '...hihhhhhH...', '..hihhhhhhhH..', '..hhhHHHHhhH..', '..hhHssssHHH..', '..hhsessesHH..', '..hhsessesHH..', '..hhssssssHH..', '...hhssSSHH...'],
    side: ['.........hh...', '......hhhhH...', '....hihhhhhH..', '...hihhhhhhH..', '...hhhHhhhhhH.', '...HssHhhhhhH.', '...sessHhhhhH.', '..ssessHhhhhH.', '...ssssHhhhhH.', '....ssSHhhhH..'],
    back: ['......hhh.....', '....hihhhH....', '...hihhhhhH...', '..hihhhhhhhH..', '..hihhhhhhhH..', '..hihhhhhhHH..', '..hhhhhhhhHH..', '..hhhhhhhHHH..', '..hhhhHhhHHH..', '...hhhHhHHH...'],
    gear: (p, view, y) => { // falcetto
      if (view === 'back') return;
      const x = view === 'side' ? 2 : 13;
      p.rect(STICK, x, y + 3, 1, 4).line(STEEL[1], view === 'side' ? [[2, y + 2], [3, y], [5, y]] : [[13, y + 2], [14, y + 1], [14, y - 1], [12, y - 2]]);
    },
  },
  balestriere: {
    skin: PALE, hair: ['#3a2a22', '#694c38', '#8c6c50'], outfit: ['#3a4a2c', '#5c7244', '#86a05c'], trim: '#80594a', detail: '#e04a38', belt: '#94694c', pants: ['#33261f', '#54402f', '#73593f'],
    front: ['..........xx..', '....oooo.xx...', '...opoooOx....', '...oppoooO....', '.pooooooooOOO.', '...hssssssH...', '...hsessesH...', '...hsessesH...', '...hssssSSH...', '....sssSSS....'],
    side: ['..........xx..', '.....ooooxx...', '....opoooOx...', '....oppoooO...', '.pooooooooOOO.', '...ssshhhhH...', '...sesshhhH...', '..ssessshhH...', '...ssssSSH....', '....sssS......'],
    back: ['..xx..........', '...xxoooo.....', '....xpoooO....', '...oppoooO....', '.pooooooooOOO.', '...hihhhhhH...', '...hihhhhhH...', '...hhhhhhHH...', '....hhhhHH....'],
    gear: (p, view, y) => { // balestra
      if (view === 'back') p.line(STICK, [[4, y + 2], [11, y + 2]]).rect('#4b3340', 7, y + 1, 2, 6).dot(STEEL[1], 4, y + 3).dot(STEEL[1], 11, y + 3);
      else if (view === 'front') p.rect('#4b3340', 7, y + 2, 2, 5).line(STICK, [[3, y + 4], [5, y + 3], [10, y + 3], [12, y + 4]]).dot(STEEL[1], 7, y + 2);
      else p.rect('#4b3340', 2, y + 4, 6, 1).line(STICK, [[4, y + 1], [3, y + 2], [3, y + 6], [4, y + 7]]).dot(STEEL[1], 1, y + 4);
    },
  },
  avvelenatrice: {
    skin: PALE, hair: ['#3b1f58', '#6c3f98', '#a070c8'], outfit: ['#2c2448', '#4c3f74', '#7566a0'], trim: '#b4e050', detail: '#7a2f6c', robe: true, belt: '#b4e050',
    front: ['....hhhhhh....', '...hiihhhhH...', '..hiiihhhhhH..', '..hiihhhhhhH..', '..hhhhhhhhhH..', '..hhhhsssshH..', '..hhsessesHH..', '..hhsessesHH..', '..hhssxxssHH..', '..hhhssSShHH..', '..hh......HH..', '.hhh......HHH.', '..h........H..'],
    side: ['.....hhhhh....', '....hiihhhH...', '...hiiihhhhH..', '...hiihhhhhH..', '...hhhhhhhhHH.', '...hsshhhhhHH.', '...sesshhhhHH.', '..ssesshhhhHH.', '...xssShhhhHH.', '....ssShhhhHH.', '.......hhhhHH.', '........hhhhHH', '.........hhhH.'],
    back: ['....hhhhhh....', '...hiihhhhH...', '..hiiihhhhhH..', '..hiihhhhhhH..', '..hihhhhhhhH..', '..hihhhhhhHH..', '..hhhhihhhHH..', '..hhhhihhhHH..', '..hhhhihhhHH..', '..hhihhhhhHH..', '..hhihhhhHHH..', '.hhhhhhihhHHH.', '.hhh.hhHH.HHH.', '..h...H....H..'],
    gear: (p, view, y) => { // fiala in mano e boccette alla cintura
      if (view !== 'side') for (const [x, c] of [[5, '#e04a38'], [8, '#b4e050'], [10, '#5b9ad0']] as const) p.rect(c, x, y + 7, 1, 2);
      if (view === 'back') return;
      const x = view === 'side' ? 2 : 12;
      p.rect('#b4e050', x, y + 3, 3, 3).dot('#f1f8c8', x, y + 3).rect('#f1e8d6', x + 1, y + 1, 1, 2);
    },
  },
  zelota: {
    skin: PALE, hair: ['#5a1a22', '#96343a', '#c85a50'], outfit: ['#44191f', '#742c32', '#a04640'], trim: '#8fc040', belt: '#8fc040', pants: ['#1d1520', '#33242e', '#4b3642'],
    front: ['......hh......', '.....hihh.....', '....hihhhH....', '...hihhhhhH...', '..hhhHHHHhhH..', '..hhbssssbHH..', '..hhsbssbsHH..', '..hhsessesHH..', '..hhssmmssHH..', '...hhsmmSHH...'],
    side: ['.........hh...', '.......hhhH...', '.....hihhhH...', '...hihhhhhhH..', '...hhhHhhhhhH.', '...sbbHhhhhhH.', '...bsssHhhhhH.', '..ssessHhhhhH.', '...mmssHhhhhH.', '...ssSSHhhhH..'],
    back: ['......hh......', '.....hihh.....', '....hihhhH....', '...hihhhhhH...', '..hihhhhhhhH..', '..hihhhhhhHH..', '..hhhhhhhhHH..', '..hhhhHhhHHH..', '..hhhhHhhHHH..', '...hhhHhHHH...'],
    gear: (p, view, y) => { // mazza chiodata
      const x = view === 'front' ? 13 : 2;
      p.rect(STICK, x, y + 1, 1, 6).rect(STEEL[0], x - 1, y - 2, 3, 3).dot(STEEL[1], x - 1, y - 2).dot(STEEL[1], x, y - 3);
      if (view === 'front') p.dot(STEEL[1], x - 2, y - 1); else p.dot(STEEL[1], x + 2, y - 1);
    },
  },
  predicatore: {
    skin: PALE, hair: ['#8f8aa0', '#c4bfd0', '#f0ecf4'], outfit: ROBE, trim: '#f2a541', robe: true,
    front: ['...o.oooo.O...', '...opooooOO...', '...opooooOO...', '...tttttttt...', '..hhssssssHH..', '..hssessesSH..', '..hssessesSH..', '..hhsssssSHH..', '...hhhSShhH...', '...hihhhhHH...', '....hihhhH....', '.....hhhH.....', '......hH......'],
    side: ['....o.ooo.O...', '....opoooOO...', '....opoooOO...', '....ttttttt...', '...ssshhhhHH..', '...sesshhhHH..', '..ssessshhHH..', '...sssssShHH..', '..hhhhSShHH...', '..hihhhhHH....', '..hihhhH......', '...hhhH.......', '...hhH........'],
    back: ['...o.oooo.O...', '...opooooOO...', '...opooooOO...', '...tttttttt...', '..hihhhhhhHH..', '..hihhhhhhHH..', '..hhhhihhhHH..', '..hhhhihhHHH..', '...hhhhhHHH...'],
    gear: (p, view, y) => { // bastone con la gemma verde, e il sermone
      const x = poleX(view);
      p.rect(STICK, x, y - 2, 1, 14).rect('#4d7c58', x - (view === 'front' ? 1 : 0), y - 5, 2, 3).dot('#b4e050', x, y - 4);
      if (view === 'front') p.rect('#f1e8d6', 2, y + 4, 3, 3).dot('#94694c', 3, y + 5);
    },
  },
  ortica: {
    skin: ['#a87055', '#d6a082', '#efc4a4'], hair: ['#9a94ac', '#d4cfdc', '#f8f5fa'], outfit: ['#46542e', '#6c8242', '#98ac5c'], trim: '#c8484a', detail: '#d87a6c', robe: true, small: true,
    front: ['.....hihh.....', '...thihhhHt...', '.....hhHH.....', '...hhihhhHH...', '..hihhhhhhHH..', '..hhssssssHH..', '..hssessesSH..', '..hssessesSH..', '...sxssssxS...', '....ssSSSS....'],
    side: ['........hihh..', '.......thihhH.', '....hhhhhhHH..', '...hihhhhhhH..', '...hhhhhhhhH..', '...ssshhhhHH..', '...sesshhhH...', '..ssesssSH....', '..ssxsssS.....', '...ssSSS......'],
    back: ['.....hihh.....', '...thihhhHt...', '....hhhHHH....', '...hhHHHHHH...', '..hihhhhhhHH..', '..hihhhhhhHH..', '..hhhhhhhhHH..', '...hhhhhhHH...', '....hhHHHH....'],
    gear: (p, view, y) => { // scialle a punta e bastone storto
      const shawl = '#8c2a3a'; const light = '#c8484a'; const gold = '#e0ae48';
      if (view === 'front') p.rect(light, 3, y, 10, 2).rect(shawl, 2, y + 1, 2, 3).rect(shawl, 12, y + 1, 2, 3).rect(light, 5, y + 2, 6, 1).rect(shawl, 6, y + 3, 4, 1).rect(gold, 7, y + 1, 2, 2);
      else if (view === 'back') p.rect(light, 2, y, 12, 2).rect(shawl, 3, y + 2, 10, 2).rect(shawl, 5, y + 4, 6, 1).rect(gold, 7, y + 5, 2, 1);
      else p.rect(light, 5, y, 7, 2).rect(shawl, 6, y + 2, 6, 2).rect(shawl, 8, y + 4, 3, 1);
      const x = poleX(view);
      if (view !== 'back') p.rect(STICK, x, y + 3, 1, 8).dot(STICK, x + (view === 'front' ? -1 : 1), y + 2);
    },
  },
  cocciniglia: {
    skin: PALE, hair: ['#5a1428', '#a02a3c', '#d4585a'], outfit: ['#2f5f2c', '#4f8c34', '#7fb83e'], trim: '#e0ae48', robe: true, slim: true,
    front: ['.w..hhhh...g..', '..whiihhhHg...', '..hiihhhhhH...', '..hhhhhhhhH...', '...HhihhhH....', '..hhihhhhhHH..', '..hhssssssHH..', '..Hssessesh...', '...ssesses....', '....sbbSS.....', '.....sSS......'],
    side: ['......hhhhh..w', '.....hiihhhHw.', '.....hihhhhH..', '.....hhhhhhH..', '....hhhhhHH...', '...hhihhhhH...', '...ssshhhhH...', '...sesshhHg...', '..ssesssSH....', '...bbssSS.....', '....ssSS......'],
    back: ['..g...hhhh..w.', '...ghiihhhHw..', '...hiihhhhhH..', '...hihhhhhhH..', '...hhhhhhhHH..', '..hhHHHHHHhH..', '..hihhhhhhHH..', '..hhihhhhHHH..', '...hhhhhhHH...', '....shhHHS....', '.....sSSS.....'],
    gear: (p, view, y) => { // forbici alte quanto lei
      const x = poleX(view); const w = view === 'front' ? -1 : 1;
      p.line(STEEL[1], [[x + w, y + 3], [x, y - 5]]).line(STEEL[0], [[x + w, y + 3], [x + w * 2, y - 5]]).dot('#e0ae48', x + w, y + 3);
      p.line(STEEL[0], [[x + w, y + 4], [x, y + 6], [x, y + 8]]).line(STEEL[0], [[x + w, y + 4], [x + w * 2, y + 6], [x + w * 2, y + 8]]).rect(STEEL[0], x + w * 2, y + 9, 1, 1).dot(STEEL[0], x, y + 9);
    },
  },
  broumotto: {
    skin: PALE, hair: ['#8f8aa0', '#c4bfd0', '#ffffff'], outfit: ['#261b1c', '#3b2b28', '#58433a'], trim: '#5a9466', cuffs: '#5a9466', chair: true,
    front: ['...oppppooO...', '..oppooooooO..', '..tttttttttt..', '...OOOOOOOO...', '..hssssssssH..', '..hsHHssHHsH..', '..Hssesssss...', '...ssesseeS...', '...iiihhiii...', '..iii.SS.iii..', '......SS......'],
    side: ['....oppooO....', '...oppoooOO...', '...tttttttt...', '.OOOOOooohH...', '...sssshhhH...', '...HHsssshH...', '...sessssh....', '..ssesssSh....', '..iiiisSS.....', '.iiihssSS.....', '....ssSS......'],
    back: ['...oppppooO...', '..oppooooooO..', '..tttttttttt..', '..oooooooooO..', '..hihhhhhhHH..', '..hihhhhhhHH..', '..hhhhhhhhHH..', '...hhhhhhHH...', '....ssssSS....', '.....sSSS.....'],
    gear: (p, view, y, step) => { // la sedia, tutta di legno
      const [dark, mid, light] = ['#4a2f28', '#a67648', '#cc9c62'] as const; const turn = step % 2;
      if (view === 'side') {
        p.rect('#7a5038', 11, y + 1, 1, 7).rect('#7a5038', 5, y + 7, 7, 1).rect('#3b2b28', 4, y + 6, 4, 2).rect('#1f1a2c', 3, y + 8, 2, 3).rect(mid, 2, y + 11, 4, 1);
        p.ellipse(dark, 9, y + 9, 3.6, 3.6).ellipse(mid, 9, y + 9, 2.8, 2.8).rect(light, 7, y + 7, 2, 1).rect(dark, turn ? 8 : 9, y + 7, 1, 5).rect(dark, 7, turn ? y + 8 : y + 9, 5, 1).dot('#e0ae48', 9, y + 9);
        return;
      }
      if (view === 'front') p.rect('#5a9466', 7, y + 1, 2, 5).rect('#3b2b28', 4, y + 6, 8, 3).rect('#261b1c', 7, y + 6, 2, 3).rect('#1f1a2c', 4, y + 9, 3, 3).rect('#1f1a2c', 9, y + 9, 3, 3).rect(mid, 4, y + 12, 8, 1);
      else p.rect('#7a5038', 4, y + 1, 8, 9).rect(dark, 4, y + 4, 8, 1).rect(dark, 4, y + 7, 8, 1);
      for (const x of [2, 12]) p.rect(mid, x, y + 5, 2, 8).rect(light, x, y + 6, 1, 3).rect(dark, x, y + 6 + turn * 2, 2, 1).rect(dark, x, y + 10 + turn, 2, 1);
    },
  },
  gramigna: {
    skin: ASHEN, hair: PLUM, outfit: ['#24392f', '#3b6147', '#558561'], trim: '#90a941', detail: '#d8343e', eye: '#4cc42c', robe: true, ...graeleHead('t'),
    gear: (p, view, y) => { // falce: la lama fa un arco sopra la testa, col filo verso il basso
      const x = poleX(view); const at = (n: number) => (view === 'front' ? x - n : x + n);
      p.rect('#8a5638', x, y - 9, 1, 21).dot('#5f3a28', x, y - 7).dot('#5f3a28', x, y + 3);
      p.line('#8d90a0', [[at(1), y - 9], [at(9), y - 9], [at(12), y - 7]]).line('#e4e9e2', [[at(1), y - 8], [at(9), y - 8], [at(11), y - 7], [at(12), y - 6], [at(12), y - 5]]);
    },
  },
  // Graele libera, senza rovi né falce: resta la rosa.
  graele: {
    skin: ASHEN, hair: PLUM, outfit: ['#4b4752', '#77737c', '#9d999f'], trim: '#c0b7a4', detail: '#d8343e', eye: '#3f8fdc', robe: true, ...graeleHead('h'),
    gear: () => {},
  },
  sgherro: {
    skin: GOBLIN, hair: ['#151022', '#2a2340', '#483c66'], outfit: SACK, pants: GOBLIN, boots: GOBLIN, trim: '#523629', belt: '#523629', eye: AMBER, top: 6,
    front: ['.....h..h.....', '.....llss.....', 'l...llssss...s', 'lS.llsssssss.S', '.lSsbbssbbsSs.', '..SsseSSesSS..', '...slsSSsss...', '...smwmmwms...', '....sSSSSs....'],
    side: ['......h.h.....', '.....llsss....', '....llsssss..s', '...lssssssssSs', '...bbsssssSSs.', '...sesssssSs..', 'llsssssSs.....', '.SSmwmsssS....', '....ssSSS.....'],
    back: ['.....h..h.....', '.....llss.....', 'l...llssss...s', 'lS.llsssssss.S', '.lSsssssssssSs', '..SssssssssS..', '...sssssssS...', '...sssssSSS...', '....SSSSSS....'],
    gear: (p, view, y) => { // la gamba di tavolo coi chiodi
      const x = poleX(view); const hand = view === 'side' ? y + 2 : y; // di profilo più in basso, per non coprire il muso
      p.rect(STICK, x, hand, 1, view === 'side' ? 5 : 7).rect(STICK, x - (view === 'front' ? 0 : 1), hand - 3, 2, 4).dot(STEEL[1], x + (view === 'front' ? 1 : -2), hand - 2).dot(STEEL[1], x + (view === 'front' ? -1 : 1), hand - 1);
    },
  },
  corazzato: {
    skin: GOBLIN, hair: IRON, outfit: IRON, pants: GOBLIN, boots: ['#2e1d18', '#523629', '#7c5742'], trim: '#a8743a', belt: '#523629', eye: AMBER, top: 5, wide: true,
    front: ['....ihhhhH....', '...ihhhhhhH...', '.HhihhhhhhHHH.', '.H.ihhhhhhH.H.', '.iiiiiiiiiiih.', 'l.lssesssseS.s', 'lsllsssSSsssSs', '.sSswmmmmwsSs.', '...sssssssS...', '....SSSSSS....'],
    side: ['....ihhhhH....', '...ihhhhhhH...', '...hihhhhhHHH.', '...hihhhhhH.H.', '.iiiiiiiiiih..', '..sessssssS..s', '.ssssssssSsSs.', '..swmmsssSSs..', '...ssssSSS....', '....SSSSS.....'],
    back: ['....ihhhhH....', '...ihhhhhhH...', '.HhihhhhhhHHH.', '.H.ihhhhhhH.H.', '.iiiiiiiiiiih.', 's.sssssssssS.s', 'sssssssssssSss', '.sSsssssssSSs.', '...sssssSSS...', '....SSSSSS....'],
    gear: (p, view, y) => { // il fondo di botte che fa da scudo
      const x = view === 'front' ? 11 : view === 'back' ? 0 : 2;
      p.rect(IRON[2], x + 1, y - 1, 3, 1).rect(IRON[2], x, y, 5, 4).rect(IRON[1], x + 1, y + 4, 3, 1).rect('#80594a', x + 1, y, 3, 4).rect('#4b3340', x + 3, y, 1, 4).dot(STEEL[1], x + 2, y + 1);
    },
  },
  // Gozzo: la testa porta con sé corona e gozzo, che pende sul mantello. `hair` è la pelle tesa.
  gozzo: {
    skin: GOBLIN, hair: GOBLIN, outfit: PLUM, pants: PLUM, boots: GOBLIN, trim: BRASS, belt: BRASS, eye: AMBER, robe: true, top: 4,
    front: ['....g.gg.g....', '....gggggg....', '...llssssss...', '..wwwsssswww..', '.lssesssseSss.', 'lSsssssSSssSSs', 'lS.sSmmmmSs.Ss', 'S..smssssmS..S', '...hillliiH...', '..hilliiihhH..', '..hiiiihhhHH..', '...HHhhhHHH...'],
    side: ['....g.g.g.....', '....ggggg.....', '....llsssss...', '...wwwssssss..', '...seSsssssss.', '.lsssssssssSss', '..sSsssSSs.sSs', '...mmmsssS..S.', '..hillihH.....', '.hilliihhH....', '.hiiiihhHH....', '..HHhhHHH.....'],
    back: ['....g.gg.g....', '....gggggg....', '...ssssssss...', '..ssssssssss..', '.sssssssssSss.', 'sSsssssssSsSSs', 'sS.sssssSSs.Ss', 'S..ssssSSSs..S', '....SSSSSS....'],
    gear: (p, view, y) => { // bastone col pomello, e la pagina infilata alla cintura
      const x = poleX(view);
      p.rect(STICK, x, y, 1, 9).rect(BRASS, x - (view === 'front' ? 1 : 0), y - 2, 2, 2).dot('#fbe9a0', x - (view === 'front' ? 1 : 0), y - 2);
      if (view !== 'back') p.line(LINEN, [[view === 'side' ? 5 : 4, y + 7], [view === 'side' ? 7 : 6, y + 4]]);
    },
  },
  pastoperlupi: {
    skin: GOBLIN, hair: ['#151022', '#2a2340', '#483c66'], outfit: ['#2e1d18', '#523629', '#7c5742'], pants: GOBLIN, boots: GOBLIN, trim: SACK[1], belt: SACK[1], eye: AMBER, slim: true, top: 6,
    front: ['......h.......', '.....llss.....', '....llssss....', '...lssbbsss...', '.sssbbssbbsss.', 'lSSsseSSesSSSs', 'lS.slsSSss..Ss', 'S...smmmms...S', '....mSSSSm....'],
    side: ['.......h......', '.....llsss....', '....llsssss...', '...lsbssssss..', '...bbsssssssss', '.SseSsssSsSSSs', 'llsssssSS..Ss.', '.SSmmssSS....S', '..mssSSS......'],
    back: ['......h.......', '.....llss.....', '....llssss....', '...lssssssss..', '.llsssssssSss.', 'lSSsssssssSSSs', 'lS.sssssSS..Ss', 'S...sssSSS...S', '....SSSSSS....'],
    gear: (p, view, y) => { // il mazzo di chiavi alla cintura
      const x = view === 'front' ? 9 : view === 'back' ? 4 : 6;
      p.rect(STEEL[0], x, y + 3, 3, 1).dot(STEEL[1], x + 1, y + 2).rect(BRASS, x, y + 4, 1, 3).rect(STEEL[1], x + 2, y + 4, 1, 2).dot(BRASS, x + 1, y + 6).dot(STEEL[1], x + 3, y + 5);
    },
  },
};

/** La tutina da fantino di Esau: testa e teschio restano suoi, il resto è rosso in tinta unita. */
const RED: Ramp = ['#8c2a3a', '#c8402f', '#e0644a'];
const { fur: _fur, robe: _robe, ...ESAU_BARE } = LOOKS.esau;
const ESAU_FANTINO: Look = { ...ESAU_BARE, outfit: RED, pants: RED, trim: RED[1] };
const OUTFIT_LOOKS: Partial<Record<`${WalkerId}-${OutfitId}`, Look>> = { 'esau-fantino': ESAU_FANTINO };

/** Busto attillato: spalle larghe, torace e vita stretti, braccia staccate dal corpo. */
function suit(p: Pix, look: Look, view: View, y: number, waist: number): void {
  const [od, om, ol] = look.outfit;
  if (view === 'side') {
    p.rect(om, 6, y, 4, waist - y + 1).rect(od, 9, y + 1, 1, waist - y).rect(om, 5, y + 1, 1, 3).rect(ol, 5, y + 2, 1, 1).rect(od, 6, y + 4, 1, 1).rect(om, 10, waist - 1, 1, 2);
    return;
  }
  p.rect(om, 3, y, 10, 2).rect(od, 11, y, 2, 2).rect(om, 5, y + 2, 6, waist - y - 1).rect(od, 10, y + 2, 1, waist - y - 1);
  p.rect(INK, 5, waist - 2, 1, 2).rect(INK, 10, waist - 2, 1, 2); // la vita che rientra
  if (view === 'front') p.rect(ol, 5, y + 2, 2, 2).rect(od, 7, y + 3, 1, 3);
  else p.rect(od, 7, y + 2, 1, waist - y - 3).dot(ol, 5, y + 2);
}

const DIRS: readonly Direction[] = ['down', 'left', 'right', 'up'];
/** 3 fotogrammi per direzione, poi uno da KO. */
export const KO_FRAME = 12;
export const walkerFrame = (direction: Direction, step: number): number => DIRS.indexOf(direction) * 3 + step;

const BOOTS: Ramp = ['#33222c', '#5c3f3c', '#7e5a4c'];
const HEAD = 9; // righe tra la cima della testa e le spalle

function head(p: Pix, look: Look, rows: Head, x0: number, y0: number, from = 0, to = rows.length): void {
  const inks: Record<string, string> = {
    s: look.skin[1], S: look.skin[0], e: look.eye ?? '#1b1430', i: look.hair[2], h: look.hair[1], H: look.hair[0],
    p: look.outfit[2], o: look.outfit[1], O: look.outfit[0], t: look.trim, X: HORN, g: '#e0ae48', x: look.detail ?? look.trim, b: look.hair[0], m: MOUTH, w: LINEN, l: look.skin[2],
  };
  for (let y = from; y < Math.min(to, rows.length); y += 1) [...rows[y]!].forEach((c, x) => { if (inks[c]) p.dot(inks[c]!, x0 + x, y0 + y); });
}

function legs(p: Pix, look: Look, side: boolean, top: number, step: number): void {
  const [pd, pm] = look.pants ?? look.outfit;
  const [bd, bm, bl] = look.boots ?? BOOTS; const slim = look.wide ? -1 : look.slim ? 1 : 0;
  const leg = (near: boolean, x: number, bottom: number, toe: number) => {
    if (!look.robe) p.rect(near ? pm : pd, x, top, 3, Math.max(0, bottom - 2 - top));
    p.rect(near ? bm : bd, x, bottom - 2, 3, 3);
    if (toe) p.rect(near ? bm : bd, x + toe, bottom, 1, 1);
    if (near) p.dot(bl, x, bottom - 1);
  };
  if (!side) { leg(false, 9 - slim, step === 1 ? 20 : 22, 0); leg(true, 4 + slim, step === 2 ? 20 : 22, 0); if (!step) p.rect(INK, 7, top + 1, 2, 22 - top); return; }
  if (!step) { leg(false, 8, 22, 0); leg(true, 6, 22, -1); return; }
  // Passo lungo: un piede appoggiato davanti, l'altro che si stacca dietro.
  leg(step === 2, 10, 21, 0); leg(step === 1, 4, 22, -1);
}

function draw(look: Look, dir: Direction, step: number, armed: boolean, flipped = false): Pix {
  if (dir === 'right') return draw(look, 'left', step, armed, true).mirrored();
  const p = new Pix(16, 24);
  const view: View = dir === 'left' ? 'side' : dir === 'up' ? 'back' : 'front';
  const side = view === 'side';
  const top = (look.top ?? (look.small ? 4 : 1)) + (step ? 1 : 0);
  const y = top + HEAD;
  const [od, om, ol] = look.outfit;
  const [sd, sm] = look.skin;
  const slim = look.wide ? -1 : look.slim ? 1 : 0;
  const swing = slim ? 0 : step === 1 ? 1 : step === 2 ? -1 : 0;
  const waist = look.small || look.top ? 18 : 17;
  if (!look.chair) legs(p, look, side, waist, step);
  // busto
  const bx = side ? 5 : 4 + slim; const bw = side ? 6 - slim : 8 - slim * 2;
  if (look === ESAU_FANTINO) suit(p, look, view, y, waist);
  else p.rect(om, bx, y, bw, waist - y + 1).rect(od, bx + bw - 2, y, 2, waist - y + 1).rect(ol, bx, y + 1, 1, waist - y);
  if (look.robe) {
    // La gonna ondeggia dalla parte del passo.
    const sway = swing;
    p.rect(om, bx - 1, waist - 1, bw + 2, 3).rect(od, bx + bw - 2, waist - 1, 3, 3).rect(ol, bx - 1, waist, 1, 2);
    p.rect(om, bx - 1 + (sway < 0 ? 0 : -sway), waist + 2, bw + 2 + Math.abs(sway), 1).rect(look === LOOKS.esau ? look.fur![1] : look.trim, bx - 1 + (sway < 0 ? 0 : -sway), 20, bw + 2 + Math.abs(sway), 1);
    if (view === 'front') p.rect(od, 7, y + 2, 1, 20 - y - 2);
    p.rect(od, side ? 7 : 5, waist, 1, 3);
  }
  if (look === LOOKS.axel) {
    if (view === 'front') p.rect(look.trim, 7, y + 1, 1, 20 - y).rect(look.trim, 4, y, 2, 1).rect(look.trim, 10, y, 2, 1);
    if (side) p.rect(look.trim, 5, y + 2, 1, 20 - y - 2);
  }
  if (look === LOOKS.sigrid) { // addome scoperto, cintura borchiata e gonna corta di pelliccia
    const [fd, fm, fl] = look.fur!;
    p.rect(look.skin[1], bx, y + 4, bw, 1).rect(look.skin[0], bx + bw - 2, y + 4, 2, 1).rect(od, bx, y + 5, bw, 1).rect('#d9a441', side ? 6 : 7, y + 5, side ? 1 : 2, 1);
    p.rect(fm, bx, y + 6, bw, 2).rect(fd, bx + bw - 2, y + 6, 2, 2).rect(fl, bx, y + 6, 2, 1);
    for (let x = bx + 1; x < bx + bw; x += 3) p.dot(fd, x, y + 7);
    if (side) p.rect(om, 4, y + 2, 1, 2); // la figura prosperosa si legge anche di profilo
    else if (view === 'front') p.rect(ol, 5, y + 2, 2, 1).rect(ol, 8, y + 2, 2, 1).rect(od, 5, y + 3, 6, 1);
  }
  if (look === LOOKS.esau && view === 'front') p.rect(look.fur![1], 5, y + 2, 1, 9).rect(look.fur![0], 10, y + 2, 1, 9).rect('#2d5c70', 6, y + 2, 4, 5).rect(look.fur![0], 6, y + 6, 4, 1);
  if (look === LOOKS.cocciniglia) { // metro da sarta al collo
    if (view === 'front') p.rect('#f0cf5a', 5, y, 1, 7).rect('#f0cf5a', 10, y, 1, 5).dot('#a8702c', 5, y + 2).dot('#a8702c', 5, y + 5).dot('#a8702c', 10, y + 3);
    else if (side) p.rect('#f0cf5a', 6, y, 1, 6).dot('#a8702c', 6, y + 2).dot('#a8702c', 6, y + 4);
    else p.rect('#f0cf5a', 5, y, 6, 1);
  }
  if (look === LOOKS.gramigna || look === LOOKS.graele) { // il cappotto aperto sull'abito viola
    const [dark, mid, light] = PLUM;
    if (view === 'front') p.rect(mid, 6, y + 1, 4, 19 - y).rect(dark, 9, y + 2, 1, 18 - y).rect(light, 6, y + 2, 2, 2).rect(ol, 5, y + 2, 1, 18 - y);
    else if (side) p.rect(mid, bx, y + 2, 1, 18 - y).rect(dark, bx, waist, 1, 3);
  }
  if (look === LOOKS.gramigna) for (let x = bx - 2; x < bx + bw + 2; x += 3) p.dot('#eed08f', x, 20).dot(look.trim, x + 1, 19); // orlo di rovi
  if (look.belt) p.rect(look.belt, bx, y + 6, bw, 1);
  if (look === LOOKS.novizio && view === 'front') p.rect(look.trim, 7, y + 2, 2, 2);
  const front = view === 'front'; const back = view === 'back';
  if (back && armed && !look.chair) look.gear(p, view, y, step);
  // braccia: una avanza mentre l'altra arretra
  if (side) {
    const ax = 7 - swing * 2;
    if (look === ESAU_FANTINO) p.rect(INK, ax - 1, y + 3, 1, 3).rect(INK, ax + 3, y + 2, 1, 3); // il braccio si stacca dal busto
    p.rect(ol, 7 - swing, y + 1, 2, 2).rect(om, ax, y + 2, 2, 3).rect(od, ax + 2, y + 2, 1, 3).rect(sm, ax, y + 5, 2, 1);
    if (look.cuffs) p.rect(look.cuffs, ax, y + 4, 2, 1);
  } else {
    const a = swing > 0 ? 1 : 0; const b = swing < 0 ? 1 : 0;
    p.rect(om, 2 + slim, y + 1, 2, 5 - a).rect(ol, 2 + slim, y + 1, 1, 3).rect(sm, 2 + slim, y + 6 - a, 2, 1);
    p.rect(od, 12 - slim, y + 1, 2, 5 - b).rect(back ? sm : sd, 12 - slim, y + 6 - b, 2, 1);
    if (look.cuffs) p.rect(look.cuffs, 2 + slim, y + 5, 2, 1).rect(look.cuffs, 12 - slim, y + 5, 2, 1);
  }
  if (look === LOOKS.gramigna) { // rovi attorno alle maniche
    if (side) p.dot(look.trim, 7 - swing, y + 2).dot(look.trim, 8 - swing * 2, y + 3).dot(look.trim, 7 - swing * 2, y + 4);
    else for (const [x, w] of [[2, 1], [13, -1]] as const) p.dot(look.trim, x, y + 2).dot(look.trim, x + w, y + 3).dot(look.trim, x, y + 4);
  }
  if (look === LOOKS.sigrid) { // braccia nude con i segni bianchi, bracciali di cuoio
    if (side) { const ax = 7 - swing * 2; p.rect(sm, 7 - swing, y + 1, 2, 2).rect(sm, ax, y + 2, 2, 2).rect(sd, ax + 2, y + 2, 1, 1).rect(look.trim, ax, y + 3, 2, 1).rect(om, ax, y + 4, 2, 1); }
    else for (const [x, c, up] of [[2, sm, swing > 0 ? 1 : 0], [12, sd, swing < 0 ? 1 : 0]] as const) p.rect(c, x, y + 1, 2, 2).rect(look.trim, x, y + 3 - up, 2, 1).rect(c, x, y + 4 - up, 2, 1).rect(om, x, y + 5 - up, 2, 1);
  }
  if (look === LOOKS.axel) { // guanti neri
    if (side) p.rect(ol, 7 - swing * 2, y + 5, 2, 1);
    else p.rect(ol, 2, y + 6 - (swing > 0 ? 1 : 0), 2, 1).rect(om, 12, y + 6 - (swing < 0 ? 1 : 0), 2, 1);
  }
  if (look.fur) {
    const [fd, fm, fl] = look.fur;
    if (side) p.rect(fm, 5, y, 6, 2).rect(fl, 5, y, 3, 1).rect(fd, 9, y + 1, 3, 1);
    else p.rect(fm, 2, y, 12, 1).rect(fm, 1, y + 1, 4, 1).rect(fd, 11, y + 1, 4, 1).rect(fl, 2, y, 3, 1).rect(fd, 3, y + 2, 1, 1);
  }
  if (look === LOOKS.ortica) look.gear(p, view, y, step);
  const collar = (): void => { // il bavero alto di Axel, bordato d'oro
    if (front) for (const [x, d] of [[3, 1], [12, -1]] as const) p.rect(om, x, y - 1, 1, 2).rect(om, x + d, y, 1, 2).dot(look.trim, x, y - 2).dot(look.trim, x + d, y - 1).dot(look.trim, x + d * 2, y).dot(look.trim, x + d * 3, y + 1);
    else if (side) p.rect(om, 7, y, 3, 2).rect(om, 9, y - 1, 1, 1).dot(look.trim, 9, y - 2).dot(look.trim, 8, y - 1).dot(look.trim, 7, y).dot(look.trim, 6, y + 1);
    else p.rect(look.trim, 2, y + 1, 2, 1).rect(look.trim, 12, y + 1, 2, 1);
  };
  if (look === LOOKS.axel && back) collar();
  if (look === LOOKS.ludo) { // la sciarpa, con la coda sulla schiena
    p.rect(look.trim, side ? 5 : 4, y, side ? 6 : 8, 2).rect('#7d8fa9', side ? 5 : 4, y + 1, 3, 1);
    if (side) p.rect(look.trim, 10, y + 1, 2, 3);
    if (back) p.rect(look.trim, 9, y + 2, 2, 3);
    if (front) p.rect(look.trim, 6, y + 2, 4, 1);
  }
  head(p, look, flipped && look.sideRight ? look.sideRight : look[view], 1, top);
  if (look === LOOKS.axel && !back) collar();
  if (look === LOOKS.esau) { // il foulard rosso, davanti al bavero
    if (front) p.rect(look.trim, 5, y + 1, 6, 1).rect(look.trim, 6, y + 2, 4, 1).rect(look.trim, 7, y + 3, 2, 1);
    else if (side) p.rect(look.trim, 5, y + 1, 4, 1).rect(look.trim, 5, y + 2, 2, 1);
  }
  if ((!back || look.chair) && armed && look !== LOOKS.ortica) look.gear(p, view, y, step);
  if (front && p.get(4, top + 7) === sm) p.dot(look.skin[2], 5, top + 7);
  return p.outline();
}

/** Steso a terra su un fianco: la figura è ruotata, con la testa a destra. */
function drawKo(look: Look): Pix {
  const up = new Pix(14, 16);
  const [od, om, ol] = look.outfit;
  // La tutina ha la vita stretta e le gambe separate.
  if (look === ESAU_FANTINO) up.rect(om, 3, 9, 8, 2).rect(od, 9, 9, 2, 2).rect(om, 4, 11, 6, 2).rect(od, 8, 11, 2, 2).rect(INK, 6, 12, 2, 1);
  else up.rect(om, 3, 9, 8, 5).rect(od, 9, 9, 2, 5).rect(ol, 3, 9, 1, 5);
  if (look.robe) up.rect(look === LOOKS.esau ? look.fur![1] : look.trim, 3, 12, 8, 1);
  const boots = look.boots ?? BOOTS;
  up.rect(boots[1], 4, 13, 2, 2).rect(boots[0], 8, 13, 2, 2);
  if (look === LOOKS.sigrid) up.rect(look.skin[1], 3, 11, 8, 1).rect(look.fur![1], 3, 12, 8, 2);
  if (look.belt) up.rect(look.belt, 3, 11, 8, 1);
  if (look.fur) up.rect(look.fur[1], 2, 9, 10, 1);
  if (look === LOOKS.ludo) up.rect(look.trim, 3, 9, 8, 2);
  if (look === LOOKS.esau) up.rect(look.trim, 4, 10, 6, 1).rect(look.trim, 6, 11, 2, 1);
  head(up, { ...look, eye: look.skin[0] === LOOKS.esau.skin[0] ? '#1b1430' : look.eye }, look.front, 0, 0, 1, look.front.length);
  const p = new Pix(16, 24);
  up.each((c, x, y) => p.dot(c, 15 - y, x + 9));
  // braccio abbandonato in avanti
  if (look === ESAU_FANTINO) p.rect(INK, 5, 19, 2, 1).rect(INK, 7, 20, 1, 2);
  p.rect(look === LOOKS.sigrid ? look.skin[1] : om, 5, 20, 2, 2).rect(look === LOOKS.axel ? ol : look.skin[1], 5, 22, 2, 1);
  return p.outline();
}

const channels = (c: string): number[] => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
/** Rispetta il limite di 16 colori per sprite: fonde per prime le tinte più simili e meno usate. */
function limitColors(frames: readonly Pix[], max = 16): Pix[] {
  const uses = new Map<string, number>();
  for (const frame of frames) frame.each((c) => uses.set(c, (uses.get(c) ?? 0) + 1));
  const swap = new Map<string, string>();
  while (uses.size > max) {
    let best: [cost: number, from: string, to: string] = [Infinity, '', ''];
    for (const [a, countA] of uses) for (const [b, countB] of uses) {
      if (a === b || countA > countB) continue;
      const other = channels(b);
      const distance = channels(a).reduce((sum, v, i) => sum + (v - other[i]!) ** 2, 0);
      if (distance * Math.sqrt(countA) < best[0]) best = [distance * Math.sqrt(countA), a, b];
    }
    const [, from, to] = best;
    uses.set(to, uses.get(to)! + uses.get(from)!);
    uses.delete(from);
    for (const [c, target] of swap) if (target === from) swap.set(c, to);
    swap.set(from, to);
  }
  return frames.map((frame) => { const out = new Pix(frame.w, frame.h); frame.each((c, x, y) => out.dot(swap.get(c) ?? c, x, y)); return out; });
}

const HERO_IDS: ReadonlySet<WalkerId> = new Set<HeroId>(['esau', 'sigrid', 'ludo', 'axel']);

/** `armed`: con l'oggetto in mano. Gli eroi lo ritrovano nel villaggio, quindi partono senza. */
export function walkerFrames(id: WalkerId, armed = !HERO_IDS.has(id), outfit?: OutfitId): Pix[] {
  const look = (outfit && OUTFIT_LOOKS[`${id}-${outfit}`]) || LOOKS[id];
  return limitColors([...DIRS.flatMap((dir) => [0, 1, 2].map((step) => draw(look, dir, step, armed))), drawKo(look)]);
}
export const WALKER_IDS = Object.keys(LOOKS) as WalkerId[];

export function createWalkers(scene: Phaser.Scene): void {
  for (const id of WALKER_IDS) addTexture(scene, `walk-${id}`, walkerFrames(id));
  for (const id of HERO_IDS) addTexture(scene, `walk-${id}-armed`, walkerFrames(id, true));
  for (const armed of [false, true]) addTexture(scene, `walk-esau-fantino${armed ? '-armed' : ''}`, walkerFrames('esau', armed, 'fantino'));
}
