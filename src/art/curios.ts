import type * as Phaser from 'phaser';
import type { CurioId } from '../data/trail';
import { addTexture, Pix, type Ramp } from './pixels';
import { BONE, STEEL, WOOD } from './shared';

// I cinque oggetti sul bordo del sentiero. Stanno su una casella con `placeImage`: la base è in fondo alla tela.

/** Il mantello dei Marchi Rossi: vino scuro che vira al viola, lontano dal rosso vivo della tutina. */
const BORDEAUX: Ramp = ['#3c1230', '#66183a', '#8e2c4c'];
/** La pelle a scaglie di un coboldo. */
const SCALES: Ramp = ['#6e4a34', '#a8743a', '#c89858'];
const CHAR = '#2b2238';

/** Un ramo secco con il mantello rimasto appeso, l'orlo strappato. */
function mantello(): Pix {
  const p = new Pix(16, 26);
  // Il ramo: un tronco storto a sinistra e il braccio che regge la stoffa.
  p.line(WOOD[0], [[3, 23], [2, 16], [4, 8], [3, 2]], 2).line(WOOD[1], [[2, 22], [1.5, 16], [3.5, 8], [2.5, 2]])
    .line(WOOD[1], [[3, 7], [8, 5], [14, 2]]).line(WOOD[0], [[3, 8], [8, 6], [14, 3]])
    .line(WOOD[1], [[2, 14], [1, 11]]).rect(WOOD[0], 2, 23, 4, 1).rect(WOOD[0], 1, 24, 6, 1);
  p.outline();
  const cloak = new Pix(16, 26);
  cloak.poly(BORDEAUX[1], [[7, 5], [11, 4], [13, 6], [14, 13], [15, 21], [13, 20], [12, 23], [10, 19], [8, 22], [7, 18], [5, 19], [6, 11]])
    // Pieghe: in luce a sinistra, in ombra a destra.
    .line(BORDEAUX[2], [[7, 6], [7, 11], [6, 17]]).line(BORDEAUX[2], [[10, 8], [10, 15], [9, 18]])
    .line(BORDEAUX[0], [[9, 9], [8, 16], [8, 20]]).line(BORDEAUX[0], [[11, 8], [12, 15], [12, 21]])
    .line(BORDEAUX[0], [[13, 9], [14, 19]])
    // Il colletto arrotolato sul ramo, con il fermaglio.
    .line(BORDEAUX[2], [[7, 5], [11, 4]]).rect(BORDEAUX[0], 8, 6, 5, 1).rect('#e0ae48', 7, 6);
  cloak.outline().each((c, x, y) => p.dot(c, x, y));
  // La punta del ramo che lo ha preso.
  return p.line(WOOD[2], [[11, 3], [14, 1]]).dot('#140e20', 14, 0);
}

/** L'insegna caduta dal palo spezzato: un gigante che dorme, e il suo sonno. */
function insegna(): Pix {
  const p = new Pix(16, 25);
  const post = new Pix(16, 25);
  // Il palo, scheggiato in cima, con quel che resta del braccio e la catena che penzola.
  post.rect(WOOD[1], 2, 5, 2, 18).rect(WOOD[0], 3, 6, 1, 17).dot(WOOD[2], 2, 3).rect(WOOD[2], 2, 4).dot(WOOD[1], 3, 4)
    .rect(WOOD[1], 4, 6, 5, 2).rect(WOOD[2], 4, 6, 4, 1).dot(WOOD[0], 9, 7).rect(WOOD[0], 1, 23, 4, 1);
  post.dot(STEEL[1], 7, 8).dot(STEEL[0], 7, 9).dot(STEEL[1], 7, 10);
  post.outline().each((c, x, y) => p.dot(c, x, y));
  const board = new Pix(16, 25);
  // Cornice di legno, storta, con l'angolo in alto a destra saltato.
  board.poly(WOOD[1], [[1, 13], [10, 12], [11, 15], [13, 14], [15, 13], [15, 22], [1, 23]])
    .line(WOOD[2], [[1, 13], [9, 12]]).line(WOOD[2], [[1, 13], [1, 22]]).line(WOOD[0], [[2, 22], [14, 21]])
    // Il fondo dipinto.
    .poly('#353b50', [[2, 14], [10, 13], [11, 16], [14, 15], [14, 21], [2, 22]])
    // Il gigante: pancia come una collina, testa sul fianco, occhio chiuso, naso.
    .ellipse('#5b6478', 9.5, 20, 4.6, 3.6).rect('#353b50', 2, 22, 13, 1).line('#98a3b8', [[7, 18], [9, 17]])
    .ellipse('#d3a88c', 4.5, 19, 2.3, 2.3).rect(WOOD[0], 3, 16, 4, 1).rect(WOOD[0], 2, 17, 2, 1).rect(WOOD[0], 3, 21, 4, 1).rect('#140e20', 3, 18, 2, 1).dot('#a07a64', 2, 19)
    // Le zeta del sonno.
    .rect(BONE[2], 6, 14, 3, 1).dot(BONE[2], 7, 15).rect(BONE[2], 6, 16, 3, 1).dot(BONE[2], 11, 17);
  board.line(WOOD[0], [[1, 22], [14, 21]]);
  board.outline().each((c, x, y) => p.dot(c, x, y));
  return p;
}

/** Una lancia da giostra piantata storta: calcio nella terra, guardia a cono, asta a strisce che si assottiglia. */
function lancia(): Pix {
  const p = new Pix(16, 32);
  const soil = new Pix(16, 32);
  soil.ellipse('#4d434e', 5, 29.5, 4, 1).rect('#695a60', 3, 29, 3, 1).dot('#7a6a69', 2, 30);
  soil.outline().each((c, x, y) => p.dot(c, x, y));
  const shaft = new Pix(16, 32);
  const at = (y: number): number => Math.round(4 + ((29 - y) * 9) / 28);
  for (let y = 2; y <= 22; y += 1) {
    const wide = y < 7 ? 1 : y < 14 ? 2 : 3; const x = at(y) - (wide >> 1);
    // Le strisce girano in diagonale attorno all'asta.
    for (let i = 0; i < wide; i += 1) {
      const red = Math.floor((y + i) / 3) % 2 === 0; const shade = i > 0 && i === wide - 1;
      shaft.dot(red ? (shade ? '#84303f' : '#a8464a') : shade ? BONE[1] : '#f1e8d6', x + i, y);
    }
  }
  // La punta a corona del torneo, poi impugnatura e calcio sotto la guardia.
  shaft.rect(STEEL[2], at(1), 1).rect(STEEL[1], at(1) + 1, 1);
  for (let y = 23; y <= 29; y += 1) shaft.dot(WOOD[y > 27 ? 2 : 1], at(y) - 1, y).dot(WOOD[0], at(y), y);
  shaft.outline().each((c, x, y) => p.dot(c, x, y));
  const guard = new Pix(16, 32);
  const g = at(22);
  guard.poly(STEEL[1], [[g - 1, 18], [g + 1, 18], [g + 5, 24], [g - 5, 24]])
    .line(STEEL[2], [[g - 1, 19], [g - 4, 23]]).line(STEEL[0], [[g + 1, 19], [g + 4, 23]]).rect(STEEL[0], g - 4, 23, 9, 1).rect(STEEL[2], g - 4, 23, 3, 1);
  guard.outline().each((c, x, y) => p.dot(c, x, y));
  return p;
}

/** L'amuleto con la catena, appoggiato a un sasso. `look`: -1 a sinistra, 0 al centro, 1 a destra. */
function amuleto(look: -1 | 0 | 1): Pix {
  const p = new Pix(16, 19);
  const rock = new Pix(16, 19);
  rock.ellipse('#4f495f', 8, 15.6, 6.6, 2).ellipse('#7d778f', 7, 15.4, 4.6, 1.4).rect('#a8a2ba', 4, 15, 3, 1);
  rock.outline().each((c, x, y) => p.dot(c, x, y));
  // La catena, a maglie d'acciaio: un'ansa molle che ricade a sinistra.
  const chain = new Pix(16, 19);
  ([[9, 5], [10, 4], [11, 3], [11, 2], [10, 1], [9, 1], [8, 2], [7, 3], [6, 3], [5, 2], [4, 2], [3, 3], [2, 4], [2, 5], [1, 6], [1, 7], [2, 8]] as const)
    .forEach(([x, y], i) => chain.dot(i % 2 ? STEEL[0] : STEEL[2], x, y));
  chain.outline().each((c, x, y) => p.dot(c, x, y));
  const medal = new Pix(16, 19);
  // Il ciondolo è a mandorla come un occhio, con tre punte d'oro.
  medal.poly('#8a5a30', [[1, 11], [5, 7], [11, 7], [15, 11], [11, 15], [5, 15]]).poly('#d0983f', [[1, 10], [5, 7], [11, 7], [14, 10], [11, 14], [5, 14]])
    .rect('#d0983f', 7, 5, 2, 2).dot('#fbe9a0', 7, 5).line('#fbe9a0', [[2, 10], [5, 7], [8, 7]]).rect('#d0983f', 7, 15, 2, 1);
  medal.outline().each((c, x, y) => p.dot(c, x, y));
  // L'occhio: mandorla chiara, iride e pupilla che si spostano.
  p.rect('#140e20', 4, 9, 8, 4).rect('#140e20', 5, 8, 6, 6).rect('#140e20', 3, 10, 10, 2);
  p.rect('#f4efe6', 3, 10, 10, 2).rect('#f4efe6', 5, 9, 6, 4);
  const x = 7 + look * 2;
  return p.rect('#c8402f', x - 1, 9, 4, 4).rect('#140e20', x, 10, 2, 2).dot('#fbe9a0', x, 9);
}

/** La zampa di un coboldo, sola: tre dita artigliate e il polso carbonizzato, con una brace ancora viva. */
function zampa(): Pix {
  const [dark, mid, light] = SCALES;
  const p = Pix.of({
    colors: [dark, mid, light, BONE[1], BONE[2], CHAR, '#140e20', '#c8402f'],
    rows: [
      '................',
      '................',
      '...222..........',
      '.43111..........',
      '.3...11.2222....',
      '.....1112111556.',
      '.4322211111155..',
      '.3....111101575.',
      '.....110100555..',
      '...11100...556..',
      '.4310...........',
      '.3..............',
      '................',
    ],
  });
  p.outline();
  // Un filo di fumo e un po' di fuliggine, senza contorno.
  return p.dot('#857a80', 13, 3).dot('#857a80', 14, 2).dot('#857a80', 13, 1).dot(CHAR, 14, 10).dot(CHAR, 9, 11);
}

/** I fotogrammi di ogni oggetto. L'amuleto ne ha tre: occhio al centro, a sinistra, a destra. */
export function drawCurios(): Record<CurioId, Pix[]> {
  return {
    mantello: [mantello()], insegna: [insegna()], lancia: [lancia()],
    amuleto: [amuleto(0), amuleto(-1), amuleto(1)], zampa: [zampa()],
  };
}

export function createCurios(scene: Phaser.Scene): void {
  for (const [id, frames] of Object.entries(drawCurios())) addTexture(scene, `curio-${id}`, frames);
}
