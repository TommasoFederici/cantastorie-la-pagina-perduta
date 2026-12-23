import type * as Phaser from 'phaser';
import type { Direction } from '../core/grid';
import type { BossId } from '../data/bosses';
import type { CultistId } from '../data/cultists';
import type { HeroId } from '../data/heroes';
import { addTexture, INK, Pix, type Ramp } from './pixels';

export type WalkerId = HeroId | CultistId | BossId | 'ortica';
type View = 'front' | 'side' | 'back';
/**
 * Testa disegnata a caratteri, 14 colonne per riga (la tela ne ha 16, col contorno).
 * s/S pelle, e occhi, i/h/H capelli o cappuccio chiaro, medio, scuro, p/o/O veste,
 * t bordo, X/g corna e anello, x dettaglio, b sopracciglia, m bocca, w bianco (bende, lenti, piuma).
 */
type Head = readonly string[];
interface Look {
  skin: Ramp; hair: Ramp; outfit: Ramp; trim: string;
  front: Head; side: Head; back: Head;
  eye?: string; detail?: string; pants?: Ramp; small?: boolean; robe?: boolean; belt?: string; fur?: Ramp; boots?: Ramp; cuffs?: string;
  /** Più stretto di un pixel per lato, e con le braccia ferme quando cammina. */
  slim?: boolean;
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
const APRON = ['#b9b47e', '#ece6bc'] as const;
const DYE = ['#4c7d1e', '#c4f03c'] as const;

/** Asta impugnata: davanti a destra, di spalle a sinistra, di profilo davanti al corpo. */
const poleX = (view: View): number => (view === 'front' ? 14 : view === 'back' ? 1 : 2);

const LOOKS: Record<WalkerId, Look> = {
  esau: {
    skin: ['#4f42a8', '#7566dc', '#9d90f4'], hair: ['#151022', '#2a2340', '#483c66'], outfit: ['#2a2033', '#493a50', '#6a5668'], trim: '#c23c40', eye: '#f6f0ff', robe: true, fur: ['#9a8c7c', '#cfc3b2', '#ece2d0'],
    front: ['.X..........g.', '.XX..hhhh..XX.', '..XXhiihhhXX..', '...hiihhhhhH..', '..hhhhhhhhhH..', '..hhsshhhhHH..', '...ssessesS...', '...ssessesS...', '...sssssssS...', '....sssSSS....'],
    side: ['.........XXg..', '....hhhhXX....', '..hhiihhXhhH..', '..hiihhhhhhH..', '..hhhhhhhhhH..', '...ssshhhhHH..', '...sesssshHH..', '..ssesssSSSs..', '...sssssSS....', '....ssssS.....'],
    back: ['.g..........X.', '.XX..hhhh..XX.', '..XXhiihhhXX..', '...hiihhhhhH..', '..hhihhhhhhH..', '..hhhhhhhhHH..', '..hhhhhihhHH..', '...hhhhhhHH...', '....hhhHHH....'],
    gear: (p, view, y) => { // il teschio delle maledizioni
      if (view === 'back') return;
      const x = view === 'side' ? 2 : 11;
      p.rect('#ece5d0', x, y + 4, 4, 2).rect('#ece5d0', x + 1, y + 6, 2, 1).dot('#7a3fd0', x + (view === 'side' ? 0 : 1), y + 5).dot('#7a3fd0', x + (view === 'side' ? 2 : 3), y + 5);
    },
  },
  sigrid: {
    skin: ['#8f563f', '#c08062', '#dfa582'], hair: ['#120e18', '#2b2230', '#54445a'], outfit: ['#4a3226', '#7a5540', '#a07554'], trim: '#e2dae2', pants: ['#8a5440', '#b9795a', '#d89a78'], belt: '#e2dae2', fur: ['#9a8c7c', '#cfc3b2', '#ece2d0'],
    front: ['....hhhhhh....', '...hiihhhhH...', '..hiihhhhhhH..', '..hhhhhhhhhH..', '..hhhshhhhhH..', '..hhsssshhHH..', '..hssessesSH..', '..hssessesSH..', '..hhsssssSHH..', '..hh.ssSS.HH..', '..h........H..', '..hh......HH..', '...h......H...'],
    side: ['.....hhhhh....', '....hiihhhH...', '...hiihhhhhH..', '...hhhhhhhhH..', '...hhhhhhhhHH.', '...ssshhhhhHH.', '...sesshhhhHH.', '..ssesshhhhHH.', '...ssssShhhHH.', '....sssShhhHH.', '........hhhHH.', '........hhHH..', '.........hH...'],
    back: ['....hhhhhh....', '...hiihhhhH...', '..hiihhhhhhH..', '..hihhhhhhhH..', '..hihhhhhhhH..', '..hhhhhhhhHH..', '..hhhhhihhHH..', '..hhhhhihhHH..', '..hihhhhhhHH..', '..hihhhhhHHH..', '..hhhhihhHHH..', '...hhhihhHH...', '....hhhHHH....', '.....hhH......'],
    gear: (p, view, y) => { // Artiglio, al fianco
      if (view === 'front') p.line(STEEL[0], [[13, y + 7], [14, y + 11]]).rect('#d9a441', 11, y + 6, 3, 1).dot(STEEL[1], 13, y + 8);
      else if (view === 'side') p.line(STEEL[1], [[10, y + 7], [13, y + 9]]).line(STEEL[0], [[10, y + 8], [13, y + 10]]).rect('#d9a441', 9, y + 6, 1, 3);
      else p.line(STEEL[0], [[3, y + 7], [1, y + 11]]).rect('#d9a441', 2, y + 6, 3, 1);
    },
  },
  ludo: {
    skin: ['#a8704f', '#dda680', '#f4c8a4'], hair: ['#7a5630', '#b88a50', '#e2bc78'], outfit: ['#232a38', '#3d4860', '#5e6e8c'], trim: '#8c98b0', small: true, belt: '#80594a', pants: ['#1d1828', '#2e2a3a', '#474258'],
    front: ['....h.hh.h....', '..hhihhihhhh..', '.hihhhhhihhhH.', '.hhhihhhhhihH.', '..hhhhihhhhH..', '..hhsshsshHH..', '.sHssessesSHS.', '..hssessesSH..', '..hHHHSSHHHH..', '...HhHHhHHH...', '....HHhHH.....'],
    side: ['.....h.hh.h...', '...hhihhihhh..', '..hihhhhihhhH.', '..hhhihhhhihH.', '...hhhhihhhHH.', '...ssshhhhhH..', '...sesshsshH..', '..ssessshSH...', '...SHHHHhH....', '...HhHHHH.....', '....HHH.......'],
    back: ['....h.hh.h....', '..hhihhihhhh..', '.hihhhhhihhhH.', '.hhhihhhhhihH.', '..hhhhihhhhH..', '..hihhhhihHH..', '.shhhihhhhHHS.', '..hhhhhhihHH..', '...hhHhhHH....'],
    gear: (p, view, y) => { // l'arco di Perin
      const wood = '#c98a4a'; const string = '#9aa6bc';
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
      p.rect(STICK, x, y - 2, 1, 14).rect('#f47a58', left, y - 7, 2, 5).rect('#f2a541', left, y - 5, 2, 3).rect('#fbe9a0', x, y - 4, 1, 2).dot('#f47a58', x, y - 8);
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
  indaco: {
    skin: ['#8fb83e', '#c0e060', '#e2f89c'], hair: ['#36541a', '#527c22', '#7ea834'], outfit: ['#66882e', '#8cb23e', '#b4d660'], trim: '#ece6bc', pants: ['#4a6a1c', '#66882e', '#8cb23e'], boots: ['#3a5418', '#5a7c26', '#8cb23e'], belt: APRON[0],
    front: ['..iiih........', '.iihhihhhh....', '.ihhHhhihhhH..', '.hhHihhhihhhH.', '..HHhihhhhHH..', '..HsHHssHSHH..', '..Hssessess...', '..HssessesS...', '..bsssbbsssb..', '...bbbssbbb...', '....sssSSS....'],
    side: ['.iiih.........', 'iihhihhhh.....', 'ihhHhhihhhhH..', '.hHihhhihhhhH.', '..HHhihhhhHH..', '...ssssshhH...', '...sesssShH...', '..ssesssSH....', '.bsbbbssSS....', '..bbsssS......', '....ssSS......'],
    back: ['.........iii..', '.....hhihhhii.', '...hhhihhHhhi.', '..hhhihhhihHh.', '..hihhhhihHH..', '..hihhhihhHH..', '...hhhhihHH...', '..shhhhhhHHS..', '...shhhhHHS...', '....sssSSS....'],
    gear: (p, view, y, step) => { // pertica zuppa di tinta, che gocciola a ogni passo
      const x = poleX(view); const inner = view === 'front' ? -1 : 1;
      p.rect(STICK, x, y - 4, 1, 16).rect(DYE[1], x, y - 9, 1, 6).rect(DYE[1], x + inner, y - 8, 1, 3 + step).rect(DYE[0], x, y - 5, 1, 2);
      p.dot(DYE[1], x, y - 1 + step).dot(DYE[1], x, y + 4 + step);
      if (view === 'front') p.dot(DYE[1], x + inner, y + 9 + step);
    },
  },
  contabile: {
    skin: ['#94706c', '#caa492', '#e8ccb8'], hair: ['#2c2c3a', '#4c4c5e', '#e8ccb8'], outfit: ['#22263a', '#3a4058', '#5a6280'], trim: '#e0ae48', detail: '#b8d4e4', pants: ['#181a28', '#2a2e42', '#3a4058'], slim: true, cuffs: '#f1e8d6',
    front: ['............w.', '.....ssss...w.', '....siissS.w..', '...sissssSSw..', '..hssssssSwH..', '..tttttttttt..', '..hhssssssHH..', '..hxexssxexH..', '...xxxSSxxx...', '....sssssS....', '.....sSSS.....'],
    side: ['...........w..', '.....ssss..w..', '....siissS.w..', '....issssSw...', '....sssshhwH..', '.tttttshwhH...', '....sssshhhH..', '...xexSShhH...', '..sxxxsShhH...', '....ssssSS....', '.....sSS......'],
    back: ['.w............', '.w...ssss.....', '..w.siissS....', '..wsisssSS....', '..hwssssSSH...', '..hhhhhhhHH...', '...hihhhhhH...', '...shhhhhHS...', '....hhhhHH....', '.....sSSS.....'],
    gear: (p, view, y) => { // registro di ferro sotto il braccio
      const x = view === 'front' ? 9 : view === 'back' ? 1 : 4;
      p.rect('#5c6680', x, y + 2, 6, 7).rect('#96a2ba', x, y + 2, 6, 1).rect('#96a2ba', x, y + 2, 1, 7).rect('#f1e8d6', x + 1, y + 8, 5, 1);
      p.rect('#e0ae48', x + 2, y + 4, 2, 2);
      if (view === 'front') p.rect('#f1e8d6', 11, y + 6, 2, 1).rect('#d6c6bc', 11, y + 7, 2, 1);
      if (view === 'side') p.rect('#3a4058', 8, y + 2, 2, 3).rect('#f1e8d6', 7, y + 5, 2, 1).rect('#d6c6bc', 6, y + 5, 1, 2);
    },
  },
  gramigna: {
    skin: PALE, hair: ['#15101f', '#2a2138', '#4a3e5c'], outfit: ['#15101f', '#2a2138', '#4a3e5c'], trim: '#6f8a3a', detail: '#d0405a', robe: true,
    front: ['..............', '..............', '....hhhhhh....', '...hiihhhhH...', '..txttxttxtt..', '..hwwwwwwwwH..', '..hwSSSSSSwH..', '..hwsesseswH..', '..hwsesseswH..', '..hwssmmsSwH..', '..hhwssSSwHH..', '..hh.wwww.HH..', '.hhh......HHH.', '.tx........xt.'],
    side: ['..............', '..............', '.....hhhhh....', '....hiihhhH...', '...txttxttxt..', '...wwwwhhhhH..', '...SSSwwhhhH..', '...seswwhhHH..', '..ssesswhhHHH.', '...mssSwhhHHH.', '....sSwwhhhHH.', '.....wwhhhhHH.', '........hhhHH.', '........xttxt.'],
    back: ['..............', '..............', '....hhhhhh....', '...hiihhhhH...', '..ttxttxttxt..', '..hihhhhhhHH..', '..hihhhhhhHH..', '..hihhhihhHH..', '..hhhhhihhHH..', '..hhhhhihhHH..', '..hihhhhhhHH..', '..hihhhhhHHH..', '.hhihhhhhHHHH.', '.txttxttxttxt.'],
    gear: (p, view, y) => { // falce: la lama fa un arco sopra il velo
      const x = poleX(view); const at = (n: number) => (view === 'front' ? x - n : x + n);
      p.rect(STICK, x, y - 8, 1, 20);
      p.line(STEEL[0], [[at(0), y - 8], [at(9), y - 8], [at(11), y - 7]]).line(STEEL[1], [[at(1), y - 9], [at(9), y - 9], [at(11), y - 8], [at(12), y - 7], [at(12), y - 5]]);
    },
  },
};

const DIRS: readonly Direction[] = ['down', 'left', 'right', 'up'];
/** 3 fotogrammi per direzione, poi uno da KO. */
export const KO_FRAME = 12;
export const walkerFrame = (direction: Direction, step: number): number => DIRS.indexOf(direction) * 3 + step;

const BOOTS: Ramp = ['#33222c', '#5c3f3c', '#7e5a4c'];
const HEAD = 9; // righe tra la cima della testa e le spalle

function head(p: Pix, look: Look, rows: Head, x0: number, y0: number, from = 0, to = rows.length): void {
  const inks: Record<string, string> = {
    s: look.skin[1], S: look.skin[0], e: look.eye ?? '#1b1430', i: look.hair[2], h: look.hair[1], H: look.hair[0],
    p: look.outfit[2], o: look.outfit[1], O: look.outfit[0], t: look.trim, X: HORN, g: '#e0ae48', x: look.detail ?? look.trim, b: look.hair[0], m: MOUTH, w: LINEN,
  };
  for (let y = from; y < Math.min(to, rows.length); y += 1) [...rows[y]!].forEach((c, x) => { if (inks[c]) p.dot(inks[c]!, x0 + x, y0 + y); });
}

function legs(p: Pix, look: Look, side: boolean, top: number, step: number): void {
  const [pd, pm] = look.pants ?? look.outfit;
  const [bd, bm, bl] = look.boots ?? BOOTS; const slim = look.slim ? 1 : 0;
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

function draw(look: Look, dir: Direction, step: number, armed: boolean): Pix {
  if (dir === 'right') return draw(look, 'left', step, armed).mirrored();
  const p = new Pix(16, 24);
  const view: View = dir === 'left' ? 'side' : dir === 'up' ? 'back' : 'front';
  const side = view === 'side';
  const top = (look.small ? 4 : 1) + (step ? 1 : 0);
  const y = top + HEAD;
  const [od, om, ol] = look.outfit;
  const [sd, sm] = look.skin;
  const slim = look.slim ? 1 : 0;
  const swing = slim ? 0 : step === 1 ? 1 : step === 2 ? -1 : 0;
  const waist = look.small ? 18 : 17;
  legs(p, look, side, waist, step);
  // busto
  const bx = side ? 5 : 4 + slim; const bw = side ? 6 - slim : 8 - slim * 2;
  p.rect(om, bx, y, bw, waist - y + 1).rect(od, bx + bw - 2, y, 2, waist - y + 1).rect(ol, bx, y + 1, 1, waist - y);
  if (look.robe) {
    // La gonna ondeggia dalla parte del passo.
    const sway = swing;
    p.rect(om, bx - 1, waist - 1, bw + 2, 3).rect(od, bx + bw - 2, waist - 1, 3, 3).rect(ol, bx - 1, waist, 1, 2);
    p.rect(om, bx - 1 + (sway < 0 ? 0 : -sway), waist + 2, bw + 2 + Math.abs(sway), 1).rect(look.trim, bx - 1 + (sway < 0 ? 0 : -sway), 20, bw + 2 + Math.abs(sway), 1);
    if (view === 'front') p.rect(od, 7, y + 2, 1, 20 - y - 2);
    p.rect(od, side ? 7 : 5, waist, 1, 3);
  }
  if (look === LOOKS.axel) {
    if (view === 'front') p.rect(look.trim, 7, y + 1, 1, 20 - y).rect(look.trim, 4, y, 2, 1).rect(look.trim, 10, y, 2, 1);
    if (side) p.rect(look.trim, 5, y + 2, 1, 20 - y - 2);
  }
  if (look === LOOKS.esau && view === 'front') p.rect(look.fur![1], 5, y + 2, 1, 9).rect(look.fur![0], 10, y + 2, 1, 9).rect('#2c4a78', 6, y + 2, 4, 5);
  if (look === LOOKS.indaco) { // grembiule con le prove di colore
    if (view === 'front') p.rect(APRON[1], 5, y + 1, 6, 19 - y).rect(APRON[0], 10, y + 1, 1, 19 - y).rect(DYE[1], 6, y + 4, 2, 1).rect(DYE[0], 8, y + 8, 2, 1).dot(DYE[1], 6, y + 8);
    else if (side) p.rect(APRON[1], 5, y + 1, 2, 19 - y).dot(DYE[1], 5, y + 8);
    else p.line(APRON[1], [[5, y], [10, y + 5]]).line(APRON[1], [[10, y], [5, y + 5]]);
  }
  if (look === LOOKS.gramigna) for (let x = bx - 1; x < bx + bw + 1; x += 3) p.dot(look.detail!, x, 20).dot(look.trim, x + 1, 19); // orlo di rovi
  if (look === LOOKS.contabile && view === 'front') p.rect(look.cuffs!, 7, y + 1, 2, 3).rect(INK, 7, y + 2, 1, 3);
  if (look.belt) p.rect(look.belt, bx, y + 6, bw, 1);
  if (look === LOOKS.novizio && view === 'front') p.rect(look.trim, 7, y + 2, 2, 2);
  const front = view === 'front'; const back = view === 'back';
  if (back && armed) look.gear(p, view, y, step);
  // braccia: una avanza mentre l'altra arretra
  if (side) {
    const ax = 7 - swing * 2;
    p.rect(ol, 7 - swing, y + 1, 2, 2).rect(om, ax, y + 2, 2, 3).rect(od, ax + 2, y + 2, 1, 3).rect(sm, ax, y + 5, 2, 1);
    if (look.cuffs) p.rect(look.cuffs, ax, y + 4, 2, 1);
  } else {
    const a = swing > 0 ? 1 : 0; const b = swing < 0 ? 1 : 0;
    p.rect(om, 2 + slim, y + 1, 2, 5 - a).rect(ol, 2 + slim, y + 1, 1, 3).rect(sm, 2 + slim, y + 6 - a, 2, 1);
    p.rect(od, 12 - slim, y + 1, 2, 5 - b).rect(back ? sm : sd, 12 - slim, y + 6 - b, 2, 1);
    if (look.cuffs) p.rect(look.cuffs, 2 + slim, y + 5, 2, 1).rect(look.cuffs, 12 - slim, y + 5, 2, 1);
  }
  if (look.fur) {
    const [fd, fm, fl] = look.fur;
    if (side) p.rect(fm, 5, y, 6, 2).rect(fl, 5, y, 3, 1).rect(fd, 9, y + 1, 3, 1);
    else p.rect(fm, 2, y, 12, 1).rect(fm, 1, y + 1, 4, 1).rect(fd, 11, y + 1, 4, 1).rect(fl, 2, y, 3, 1).rect(fd, 3, y + 2, 1, 1);
  }
  if (look === LOOKS.esau && !back) p.rect(look.trim, side ? 5 : 5, y, side ? 5 : 6, 1);
  if (look === LOOKS.ortica) look.gear(p, view, y, step);
  head(p, look, look[view], 1, top);
  if (!back && armed && look !== LOOKS.ortica) look.gear(p, view, y, step);
  if (front && p.get(4, top + 7) === sm) p.dot(look.skin[2], 5, top + 7);
  return p.outline();
}

/** Steso a terra su un fianco: la figura è ruotata, con la testa a destra. */
function drawKo(look: Look): Pix {
  const up = new Pix(14, 16);
  const [od, om, ol] = look.outfit;
  up.rect(om, 3, 9, 8, 5).rect(od, 9, 9, 2, 5).rect(ol, 3, 9, 1, 5);
  if (look.robe) up.rect(look.trim, 3, 12, 8, 1);
  const boots = look.boots ?? BOOTS;
  up.rect(boots[1], 4, 13, 2, 2).rect(boots[0], 8, 13, 2, 2);
  if (look.belt) up.rect(look.belt, 3, 11, 8, 1);
  if (look.fur) up.rect(look.fur[1], 2, 9, 10, 1);
  head(up, { ...look, eye: look.skin[0] === LOOKS.esau.skin[0] ? '#1b1430' : look.eye }, look.front, 0, 0, 1, look.front.length);
  const p = new Pix(16, 24);
  up.each((c, x, y) => p.dot(c, 15 - y, x + 9));
  // braccio abbandonato in avanti
  p.rect(om, 5, 20, 2, 2).rect(look.skin[1], 5, 22, 2, 1);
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
export function walkerFrames(id: WalkerId, armed = !HERO_IDS.has(id)): Pix[] {
  const look = LOOKS[id];
  return limitColors([...DIRS.flatMap((dir) => [0, 1, 2].map((step) => draw(look, dir, step, armed))), drawKo(look)]);
}
export const WALKER_IDS = Object.keys(LOOKS) as WalkerId[];

export function createWalkers(scene: Phaser.Scene): void {
  for (const id of WALKER_IDS) addTexture(scene, `walk-${id}`, walkerFrames(id));
  for (const id of HERO_IDS) addTexture(scene, `walk-${id}-armed`, walkerFrames(id, true));
}
