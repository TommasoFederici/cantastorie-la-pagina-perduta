import type { EffectKind } from '../core/battle';
import type { Essence } from '../core/fighter';
import { INK, noise, Pix, type Point, type Ramp } from './pixels';

// L'interfaccia è fatta delle stesse cose di Rovoscuro: assi, ferro, pergamena, cera. Scuro, medio, chiaro.
const OAK: Ramp = ['#2c1d2b', '#45303a', '#5f434a'];
const PLANK_EDGE: Ramp = ['#4b3340', '#80594a', '#a87c5e'];
const IRON: Ramp = ['#262331', '#4a4350', '#857a80'];
const STONE: Ramp = ['#3d3852', '#6f6a80', '#9a94a8'];
const PAPER = { ink: INK, burnt: '#7d5f45', worn: '#c3aa80', base: '#e6d8b6', light: '#f1e8d6', stain: '#d9c79f' };
const FADED = { ink: INK, burnt: '#5f4d47', worn: '#8f8070', base: '#a89a86', light: '#b3a691', stain: '#9d8f7c' };
const WAX: Ramp = ['#7a2230', '#b8362f', '#dd6148'];

/** Disegno scritto a lettere: ogni lettera è un colore, il punto è trasparente. */
function sketch(rows: readonly string[], colors: Record<string, string>): Pix {
  const p = new Pix(Math.max(...rows.map((row) => row.length)), rows.length);
  rows.forEach((row, y) => [...row].forEach((c, x) => { const color = colors[c]; if (color) p.dot(color, x, y); }));
  return p;
}

/** Pergamena dai bordi mangiati: cornice da 6 pixel, il centro si ripete. */
export function parchment(w = 60, h = 40, colors = PAPER, bite = 2): Pix {
  const p = new Pix(w, h);
  const wear = (along: number, side: number) => Math.floor(noise(Math.floor(along / 3), side, 5) * (bite + 0.6)) + (noise(along, side, 9) > (bite > 1 ? 0.86 : 0.95) ? 1 : 0);
  for (let y = 1; y < h - 1; y += 1) for (let x = 1; x < w - 1; x += 1) {
    const depth = Math.min(x - 1 - wear(y, 1), w - 2 - x - wear(y, 2), y - 1 - wear(x, 3), h - 2 - y - wear(x, 4));
    if (depth < 0) continue;
    const grain = noise(x, y, 21);
    p.dot(depth === 0 ? colors.burnt : depth === 1 && bite >= 1 ? (grain > 0.3 ? colors.worn : colors.stain) : grain > 0.975 ? colors.stain : grain < 0.02 ? colors.light : colors.base, x, y);
  }
  return p.outline(colors.ink);
}

/** Asse di quercia bordata, con borchie di ferro agli angoli. Cornice da 6. */
export function plank(w = 60, h = 36): Pix {
  const p = new Pix(w, h).rect(INK, 0, 0, w, h).rect(PLANK_EDGE[1], 1, 1, w - 2, h - 2);
  p.rect(PLANK_EDGE[2], 1, 1, w - 2, 1).rect(PLANK_EDGE[0], 1, h - 2, w - 2, 1).rect(PLANK_EDGE[0], w - 2, 2, 1, h - 3);
  p.rect(OAK[0], 3, 3, w - 6, h - 6);
  for (let y = 4; y < h - 4; y += 1) for (let x = 4; x < w - 4; x += 1) {
    // Venature lunghe e poche; una fessura tra un'asse e l'altra.
    const vein = noise(Math.floor((x + y * 7) / 11), y, 31);
    p.dot((y - 6) % 12 === 11 ? OAK[0] : vein > 0.86 ? OAK[2] : vein < 0.13 ? '#38262f' : OAK[1], x, y);
  }
  for (const x of [1, w - 6]) for (const y of [1, h - 6]) p.rect(INK, x, y, 5, 5).rect(IRON[1], x + 1, y + 1, 3, 3).dot(IRON[2], x + 1, y + 1).dot(IRON[2], x + 2, y + 1).dot(IRON[0], x + 3, y + 3);
  return p;
}

/** Riquadro di chi combatte: la stessa pergamena per tutti. Angoli d'ottone per gli eroi, di ferro con le spine per i nemici. Cornice da 8. */
export function cardFrame(side: 'hero' | 'enemy', w = 40, h = 32): Pix {
  const p = new Pix(w, h).rect(INK, 1, 0, w - 2, h).rect(INK, 0, 1, w, h - 2).rect(PAPER.burnt, 1, 1, w - 2, h - 2).rect(PAPER.base, 2, 2, w - 4, h - 4);
  for (let y = 2; y < h - 2; y += 1) for (let x = 2; x < w - 2; x += 1) {
    const grain = noise(x, y, 21);
    if (Math.min(x, y, w - 1 - x, h - 1 - y) === 2 ? grain > 0.45 : grain > 0.975) p.dot(PAPER.worn, x, y);
  }
  const [dark, mid, light] = side === 'hero' ? ['#8a5a1c', '#e0a63c', '#fbe9a0'] : IRON;
  for (const right of [false, true]) for (const low of [false, true]) {
    const dot = (color: string, x: number, y: number) => p.dot(color, right ? w - 1 - x : x, low ? h - 1 - y : y);
    for (let i = 3; i < 8; i += 1) { dot(INK, i, 3); dot(INK, 3, i); }
    for (const i of [1, 2]) { dot(INK, 7, i); dot(INK, i, 7); }
    for (let i = 1; i < 7; i += 1) { dot(low ? mid : light, i, 1); dot(dark, i, 2); dot(right ? mid : light, 1, i); dot(dark, 2, i); }
    dot(mid, 2, 2);
    // Spina verso l'interno, oppure un ribattino.
    if (side === 'enemy') { dot(INK, 4, 4); dot(INK, 5, 5); } else dot(INK, 4, 4);
  }
  return p;
}

/** Barra dei PF, dal verde al rosso man mano che `life` scende da 1 a 0. */
const LIFE: readonly [number, Ramp][] = [
  [0.75, ['#3f6a24', '#6fa83a', '#a8d468']], [0.5, ['#6f7424', '#a8a83a', '#dcd86a']], [0.35, ['#94631c', '#dc9c34', '#fbd482']],
  [0.2, ['#8f3f1c', '#d9682c', '#f7a35c']], [0, ['#6a1a24', '#b8322f', '#ea6a50']],
];
export const BAR = 125;
export function lifeBar(life: number): Pix {
  const h = 13;
  const p = new Pix(BAR, h).rect(INK, 1, 0, BAR - 2, h).rect(INK, 0, 1, BAR, h - 2).rect('#3a2a38', 1, 1, BAR - 2, h - 2).rect('#2c1d2b', 1, 1, BAR - 2, 2);
  const [dark, mid, light] = LIFE.find(([least]) => life > least)?.[1] ?? LIFE.at(-1)![1];
  const long = life <= 0 ? 0 : Math.max(1, Math.round(life * (BAR - 2)));
  if (long) p.rect(mid, 1, 1, long, h - 2).rect(light, 1, 1, long, 2).rect(dark, 1, h - 4, long, 3).rect(light, long, 1, 1, h - 2);
  return p;
}
/** Fatica: una tacca per punto, accese quelle già spese. */
export function fatigueBar(spent: number, most: number, w: number): Pix {
  const h = 9; const p = new Pix(w, h);
  for (let i = 0; i < most; i += 1) {
    const x = Math.round((i * (w + 1)) / most); const wide = Math.round(((i + 1) * (w + 1)) / most) - 1 - x;
    p.rect(INK, x, 0, wide, h);
    if (i < spent) p.rect('#3f74c0', x + 1, 1, wide - 2, h - 2).rect('#8fc4f0', x + 1, 1, wide - 2, 2).rect('#2a4a86', x + 1, h - 3, wide - 2, 2);
    else p.rect('#3a2a38', x + 1, 1, wide - 2, h - 2).rect('#2c1d2b', x + 1, 1, wide - 2, 2);
  }
  return p;
}

/** Incavo nel legno: il posto di una scelta. Cornice da 3. */
export function groove(): Pix {
  const p = new Pix(20, 16).rect('#35232d', 1, 1, 18, 14);
  p.rect('#22151f', 1, 0, 18, 1).rect('#22151f', 0, 1, 1, 14).rect('#6b4b4c', 1, 15, 18, 1).rect('#543a42', 19, 1, 1, 14);
  for (let x = 3; x < 17; x += 1) if (noise(x, 3, 51) > 0.7) p.dot('#3f2b34', x, 5 + Math.floor(noise(x, 4, 52) * 7));
  return p;
}

/** Segnalibro di cuoio che punta a sinistra: "Indietro". Cornice da 8 ai lati, 4 sopra e sotto. */
export function bookmark(): Pix {
  const p = new Pix(28, 17);
  const shape: Point[] = [[1, 8.5], [8, 1], [27, 1], [27, 16], [8, 16]];
  p.poly('#7a3a34', shape).line('#a45a45', [[8, 1], [26, 1]]).line('#4f2430', [[8, 15], [26, 15]]);
  for (let x = 9; x < 26; x += 4) p.rect('#d9a56b', x, 3, 2, 1).rect('#d9a56b', x, 13, 2, 1);
  return p.outline().rect('#d9a56b', 5, 8, 2, 1);
}

/** Nastro per i nomi, con le code piegate. Cornice da 9 ai lati, 4 sopra e sotto. */
export function ribbon(): Pix {
  const p = new Pix(36, 18);
  for (const x of [0, 27]) p.rect('#5a1a2a', x + 1, 5, 7, 11);
  p.dot(INK, 1, 10);
  for (let i = 0; i < 3; i += 1) for (let y = 9 + i; y <= 11 - i; y += 1) { p.rect(INK, 1 + i, y, 1, 1); p.rect(INK, 34 - i, y, 1, 1); }
  p.rect('#8f2a33', 5, 1, 26, 13).rect('#b8453f', 5, 2, 26, 1).rect('#6d1f2e', 5, 12, 26, 1);
  p.rect(INK, 4, 1, 1, 13).rect(INK, 31, 1, 1, 13).rect(INK, 5, 0, 26, 1).rect(INK, 5, 14, 26, 1);
  p.rect(INK, 1, 4, 3, 1).rect(INK, 32, 4, 3, 1).rect(INK, 1, 16, 6, 1).rect(INK, 29, 16, 6, 1).rect(INK, 7, 15, 1, 1).rect(INK, 28, 15, 1, 1);
  return p;
}

/** Due anelli di catena, da ripetere in verticale. */
export function chain(): Pix {
  return sketch(['.iii.', 'iMLMi', 'iMiDi', 'iMiDi', 'iMiDi', 'iMMDi', '.iLi.', '.iMi.', '.iMi.', '.iDi.'], { i: INK, L: IRON[2], M: '#6a6170', D: IRON[1] });
}

/** Manicula: la mano che gli amanuensi disegnavano a margine. */
export function manicule(): Pix {
  return sketch([
    '......iii.......',
    'iiii.ihhhi......',
    'irRiihhhhhiiiiii',
    'irRihhhhhhhhhhhi',
    'irRihhshhhsssssi',
    'irRihhhshhhhiii.',
    'irRihhhhsssshi..',
    'irRihhhhhhhi....',
    'irRiihhhssshi...',
    'iiii.iihhhhi....',
    '.......iiii.....',
  ], { i: INK, h: '#efcdb0', s: '#b98a72', r: '#4a2c6d', R: '#6d4a94' });
}

const EMBLEMS: Record<Essence, [readonly string[], Record<string, string>]> = {
  brace: [['....r....', '...rr....', '...rrr.r.', '.r.roorr.', '.rrooorr.', 'rroyyoorr', 'rooyyyorr', '.royyyor.', '..rryrr..'], { r: '#c8402f', o: '#f2a541', y: '#fbe9a0' }],
  acciaio: [['.......LL', '......LMd', '.....LMd.', '....LMd..', 'g..LMd...', '.gLMd....', '..gd.....', '.b.g.....', 'b...g....'], { L: '#e2e8f2', M: '#98a3b8', d: '#5b6478', g: '#f2a541', b: '#80594a' }],
  astro: [['....w....', '....w....', '...bwb...', '..bwwwb..', 'wwwwwwwww', '..bwwwb..', '...bwb...', '....w....', '....w....'], { w: '#dff0f8', b: '#7fa8d0' }],
  ombra: [['...ppp...', '.ppPPPpp.', 'pPPwwwPPp', 'PPwwkwwPP', 'PwwkkkwwP', 'PPwwkwwPP', 'pPPwwwPPp', '.ppPPPpp.', '...ppp...'], { p: '#4a2c6d', P: '#8a5fc0', w: '#e8dcf4', k: '#1b1430' }],
  rovo: [['......LL.', '..t.LLMd.', '...LMMdd.', '..LMMdM..', 't.LMdMM..', '.tLdMMd..', '..dMMd..t', '.d.dd..t.', 'd....t...'], { L: '#8fbf5c', M: '#4f7a45', d: '#2f4a34', t: '#a87c5e' }],
  ossa: [['.bbbbbbb.', 'bbbbbbbbb', 'bkkbbbkkb', 'bkkbbbkkb', 'bbbbkbbbb', '.bbbbbbb.', '..bkbkb..', '..bkbkb..', '..bbbbb..'], { b: '#ece5d0', k: '#3a3048' }],
  miasma: [['...gg....', '..gLgg...', '..gggg.g.', '.g.gg.gLg', 'gLg....g.', 'ggg.gg...', '.g.gLgg..', '...gggg..', '....gg...'], { g: '#7fb03a', L: '#d3ea8e' }],
};
/** I sette emblemi delle essenze, 9 × 9 più il contorno. */
export function emblem(essence: Essence): Pix {
  const [rows, colors] = EMBLEMS[essence];
  return place(sketch(rows, colors), 11, 11, 1, 1).outline();
}
function place(source: Pix, w: number, h: number, dx: number, dy: number): Pix {
  const p = new Pix(w, h);
  source.each((c, x, y) => p.dot(c, x + dx, y + dy));
  return p;
}

/** Simboli delle condizioni, sotto al riquadro: 11 × 11 più il contorno. `nota` è l'avviso di un capo, `passiva` la passiva che scatta. */
export type SymbolKind = EffectKind | 'nota' | 'passiva';
const SYMBOLS: Record<SymbolKind, readonly [rows: readonly string[], colors: Record<string, string>]> = {
  avvelenato: [['.....p.....', '.....p.....', '....pMp....', '....pMp....', '...pMMMp...', '..pMLMMMp..', '..MLMMMMp..', '..MLMMMMp..', '..MMMMMpp..', '...MMMpp...', '....ppp....'], { p: '#5a2f86', M: '#9a56d0', L: '#e2bcff' }],
  inFiamme: [['.....r.....', '....rr.....', '....rOr..r.', '.r..rOOr.r.', '.rr.rOOrrr.', '.rOrOOOOOr.', 'rOOOOYYOOr.', 'rOOYYYYOOr.', 'rOOYWWYYOr.', '.rOYWWYOr..', '..rrOOrr...'], { r: '#b8362f', O: '#f07a2c', Y: '#fbc94a', W: '#fff3bf' }],
  spaventato: [['...wwwww...', '..wwwwwww..', '.wwwwwwwww.', '.wkkwwwkkw.', '.wkkwwwkkw.', '.wwwwwwwww.', '.wwwkkkwws.', '.wwwkkkwws.', '.wwwkkkwws.', '.wwwwwwsss.', '.ws.wss.ss.'], { w: '#d8d0ee', k: '#3a2458', s: '#9a86c4' }],
  avvinghiato: [['..gg...g...', '.gLLg.gLg..', '.g..gg.g...', '....gLg....', '..ggg.gg...', '.gL.....g..', '.g..ggg.Lg.', '.gL.g.L..g.', '..g..g..gg.', '..ggg..gLg.', '....gggg...'], { g: '#3f7a3a', L: '#8fc45c' }],
  nascosto: [['.........k.', '........kk.', '...wwwwkk..', '.wwwwwkkww.', 'wwwbbkkbwww', 'wwwbkkbbwww', '.wwkkbbwww.', '..kkwwwww..', '.kk........', 'kk.........', 'k..........'], { w: '#e4dcc8', b: '#3f5a8a', k: '#a02c2c' }],
  furia: [['.....r.....', '..r..R..r..', '..Rr.R.rR..', '...RRRRR...', '.rRRYYYRRr.', 'rRRRYWYRRRr', '.rRRYYYRRr.', '...RRRRR...', '..Rr.R.rR..', '..r..R..r..', '.....r.....'], { r: '#8a1c24', R: '#d8402f', Y: '#fbc94a', W: '#fff3bf' }],
  potere: [['ss.......bb', 'sLs......bb', '.sLs.....bb', '..sLs....bb', '...sLs.b.bb', '....sLsbbbb', '..h..sLsbb.', '..hh.sshh..', '...hhhh....', '..ghh.hh...', '.gg........'], { s: '#6f7488', L: '#e4e8f4', h: '#b8862c', g: '#6a4322', b: '#4a6fc0' }],
  difesa: [['bbbbb.bbbbb', 'bLLLb.bMMMb', 'bLMMMb.bMMb', 'bLMMb.bMMMb', 'bLMMMb.bMMb', 'bLMMb.bMMMb', '.bMMMb.bMb.', '.bMMb.bMMb.', '..bMMb.bb..', '...bb.bb...', '....b.b....'], { b: '#2f4470', M: '#6f8fc8', L: '#c0d4f4' }],
  mira: [['.....r.....', '...rrrrr...', '..r..r..r..', '.r...r...r.', '.r.......r.', 'rrrr.R.rrrr', '.r.......r.', '.r...r...r.', '..r..r..r..', '...rrrrr...', '.....r.....'], { r: '#b8322f', R: '#e8503a' }],
  bloccato: [['...sssss...', '..ss...ss..', '..s.....s..', '..s.....s..', '.ggggggggg.', '.gLLLLLLLd.', '.gLLkkkLLd.', '.gLLLkLLLd.', '.gLLLkLLLd.', '.gLLLLLLLd.', '.ddddddddd.'], { s: '#7a7488', g: '#e0a63c', L: '#c8882c', d: '#7a4a1c', k: '#2a1a26' }],
  guardia: [['.ggggggggg.', 'gLLLLgMMMMg', 'gLLLLgMMMMg', 'gLLLLgMMMMg', 'gggggggggGg', 'gMMMMgDDDDg', 'gMMMMgDDDDg', '.gMMMgDDDg.', '..gMMgDDg..', '...gMgDg...', '....ggg....'], { g: '#e0a63c', G: '#e0a63c', L: '#c0d4f4', M: '#6f8fc8', D: '#3f5a94' }],
  pozione: [['...kkkkk...', '....www....', '....www....', '....www....', '...wwLww...', '..wwLwwww..', '.wGGGGGGGw.', '.wGLGGGYGw.', '.wGGGYGGGw.', '..wGGGGGw..', '...wwwww...'], { k: '#8a5a2c', w: '#a8c4d8', L: '#eef8ff', G: '#4fae5a', Y: '#d8f08a' }],
  nota: [['....rrr....', '...rRRRr...', '...rRRRr...', '...rRRRr...', '...rRRRr...', '....rRr....', '....rRr....', '.....r.....', '....rrr....', '...rRRRr...', '....rrr....'], { r: '#8a1c24', R: '#d8402f' }],
  passiva: [['.....g.....', '.....g.....', '....gYg....', '....gYg....', 'ggggYYYgggg', '.gYYYWYYYg.', '..gYYYYYg..', '..gYYYYYg..', '.gYYYgYYYg.', '.gYgg.ggYg.', '.gg.....gg.'], { g: '#a86a1c', Y: '#f0b83c', W: '#fff3bf' }],
};
export const SYMBOL_KINDS = Object.keys(SYMBOLS) as SymbolKind[];
export const symbol = (kind: SymbolKind): Pix => place(sketch(...SYMBOLS[kind]), 13, 13, 1, 1).outline();

/** Candela accesa accanto all'eroe scelto: 16 × 32. `tick` fa tremare la fiamma. */
export function candle(tick: number): Pix {
  const p = new Pix(16, 32);
  // Bugia di ferro, con il manico.
  p.rect(IRON[1], 1, 28, 13, 2).rect(IRON[2], 1, 28, 12, 1).rect(IRON[1], 4, 30, 7, 1).rect(IRON[0], 4, 27, 8, 1).rect(IRON[1], 13, 26, 2, 1).dot(IRON[1], 14, 27);
  p.rect('#ece0c4', 5, 9, 6, 18).rect('#b8a584', 10, 9, 1, 18).rect('#fffaf0', 6, 10, 1, 16).rect('#ece0c4', 4, 10, 1, 2).dot('#fffaf0', 4, 11).dot('#b8a584', 11, 10);
  p.dot(INK, 7, 8).dot(INK, 7, 7);
  const sway = [0, 0, 1, 0, -1, 0][tick % 6]!;
  p.rect('#e0702f', 6, 4, 4, 3).rect('#e0702f', 7, 2, 2, 2).dot('#e0702f', 7 + (sway > 0 ? 1 : 0), 1).rect('#f2a541', 7, 4, 2, 3).dot('#f2a541', 7 + (sway < 0 ? 0 : 1), 3).rect('#fff3bf', 7, 6, 2, 1);
  return p.outline();
}

export type DieLook = 'spin' | 'tumble' | 'hit' | 'crit' | 'miss' | 'fumble';
// Dalla faccia più in ombra a quella verso la luce.
const DIE: Record<DieLook, readonly [string, string, string, string, string]> = {
  spin: ['#7d725f', '#a89c82', '#c4bba4', '#dcd3ba', '#ece5d0'], tumble: ['#7d725f', '#a89c82', '#c4bba4', '#dcd3ba', '#ece5d0'], hit: ['#7d725f', '#a89c82', '#c4bba4', '#dcd3ba', '#ece5d0'],
  crit: ['#8f4f24', '#c47a2c', '#e0983a', '#f2b95a', '#fbdf8e'], miss: ['#3d3852', '#565068', '#6f6a80', '#8a849a', '#a49eb2'], fumble: ['#4f1626', '#7a2230', '#9a2c30', '#b8362f', '#cf4a3a'],
};
/** Il d20, 52 × 52 nelle prove, 36 × 36 in battaglia e 28 × 28 quando porta il totale: osso inciso; oro per il critico, pietra per il mancato, sangue rappreso per l'1. */
export function die(look: DieLook, size: 52 | 36 | 28 = 52): Pix {
  const p = new Pix(size, size);
  const k = size / 52; const o = size / 2;
  const [deep, dark, mid, light, front] = DIE[look];
  const tilt = look === 'tumble' ? 0.52 : look === 'spin' ? -0.2 : 0;
  const at = (x: number, y: number): Point => [o + (x * Math.cos(tilt) - y * Math.sin(tilt)) * k, o + (x * Math.sin(tilt) + y * Math.cos(tilt)) * k];
  const hex = [at(0, -18.5), at(16, -9), at(16, 9), at(0, 18.5), at(-16, 9), at(-16, -9)] as const;
  const [a, b, c] = [at(0, -13.5), at(12.5, 7.5), at(-12.5, 7.5)];
  if (look === 'crit') for (let i = 0; i < 12; i += 1) {
    const angle = (i * Math.PI) / 6 + 0.26; const far = i % 2 ? 24 : 22;
    p.line(i % 2 ? '#f2a541' : '#fbdf8e', [[o + Math.cos(angle) * 20 * k, o + Math.sin(angle) * 20 * k], [o + Math.cos(angle) * far * k, o + Math.sin(angle) * far * k]]);
  }
  p.poly(INK, hex.map(([x, y]) => [o + (x - o) * 1.07, o + (y - o) * 1.06] as const));
  const faces: [string, Point, Point, Point][] = [
    [light, hex[0], a, hex[5]], [mid, hex[0], hex[1], a], [mid, hex[1], b, a], [front, hex[5], a, c], [dark, hex[1], hex[2], b],
    [mid, hex[5], c, hex[4]], [deep, hex[2], hex[3], b], [deep, hex[3], c, b], [dark, hex[4], c, hex[3]], [front, a, b, c],
  ];
  for (const [color, ...points] of faces) p.poly(color, points);
  // Spigoli incisi: scuri verso l'ombra, chiari verso la luce.
  p.line(deep, [a, b, c, a]).line(light, [hex[5], a]).line(dark, [a, hex[0]]).line(dark, [a, hex[1], b, hex[2]]).line(INK, [b, hex[3], c]).line(dark, [c, hex[4]]).line(dark, [c, hex[5]]);
  if (look === 'fumble') p.line(INK, [at(7, -17), at(5, -12), at(8, -9), at(6, -5)]).line(INK, [at(-10, 14), at(-7, 10), at(-9, 7)]);
  if (look !== 'crit' && look !== 'fumble') for (let i = 0; i < 9; i += 1) { const x = (14 + noise(i, 1, 61) * 24) * k; const y = (12 + noise(i, 2, 61) * 28) * k; if (p.get(Math.round(x), Math.round(y)) === front) p.dot(light, x, y); }
  return p;
}

/** Dadi danno, 18 × 18 oppure 12 × 12 se sono tanti: ogni tipo ha la sua sagoma. */
export type DamageDie = 4 | 6 | 8 | 10;
const DAMAGE_SHAPE: Record<DamageDie, readonly Point[]> = {
  4: [[9, 1], [17, 16], [1, 16]], 6: [[2, 2], [16, 2], [16, 16], [2, 16]],
  8: [[9, 0], [18, 9], [9, 18], [0, 9]], 10: [[9, 1], [17, 7], [17, 11], [9, 17], [1, 11], [1, 7]],
};
export function damageDie(sides: DamageDie, crit: boolean, size: 18 | 12 = 18): Pix {
  const o = size / 2;
  const [, dark, , light, front] = DIE[crit ? 'crit' : 'hit'];
  const shape = DAMAGE_SHAPE[sides];
  const shrink = (by: number, dx = 0, dy = 0): Point[] => shape.map(([x, y]) => [o + (x - 9) * by * (size / 18) + dx, o + (y - 9) * by * (size / 18) + dy] as const);
  return new Pix(size, size).poly(INK, shrink(1)).poly(dark, shrink(0.86)).poly(light, shrink(0.8, -0.5, -0.5)).poly(front, shrink(0.62, -0.5, -0.5));
}

/** Fregio del titolo: un rovo con i tre sigilli. */
export function bramble(): Pix {
  const p = new Pix(168, 19);
  const vine = (x: number) => 9 + Math.sin(x / 9) * 3.4;
  const points: Point[] = []; for (let x = 4; x <= 163; x += 1) points.push([x, vine(x)]);
  p.line('#80594a', points, 2);
  for (let x = 8, i = 0; x < 162; x += 7, i += 1) {
    const y = vine(x); const up = i % 2 ? -1 : 1;
    if (i % 3 === 0) p.line('#a87c5e', [[x, y], [x + 1, y + 3 * up]]);
    else p.ellipse('#3f6640', x + 2, y + 4 * up, 2.4, 1.5).dot('#8fbf5c', x + 1, y + 4 * up).dot('#6f9a4c', x + 3, y + 4 * up).dot('#80594a', x, y + 2 * up);
  }
  p.ball(['#5f434a', '#a87c5e', '#d9a56b'], 3, vine(4), 2, 2).ball(['#5f434a', '#a87c5e', '#d9a56b'], 164, vine(163), 2, 2);
  const out = p.outline();
  ([[48, ['#2f3f7a', '#4a62b0', '#8fa6e0']], [84, WAX], [120, ['#3c5a24', '#6f9a3a', '#b5d870']]] as [number, Ramp][]).forEach(([x, wax]) => {
    place(waxBlob(wax, 17), 168, 19, x - 8, 1).each((color, px, py) => out.dot(color, px, py));
    out.ellipse(wax[0], x, 9, 3, 3).ellipse(wax[2], x, 9, 1.5, 1.5);
  });
  return out;
}

/** Ceralacca schiacciata, dal bordo irregolare. */
function waxBlob([dark, mid, light]: Ramp, size: number): Pix {
  const p = new Pix(size, size); const c = (size - 1) / 2;
  const reach = (angle: number) => c - 1.2 + Math.sin(angle * 3 + 1) * size * 0.026 + Math.sin(angle * 5) * size * 0.022;
  for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) {
    const d = Math.hypot(x - c, y - c); const r = reach(Math.atan2(y - c, x - c)); const lit = (x - c) + (y - c) < 0;
    if (d > r) continue;
    const rim = d > r - size * 0.075; const step = d > r * 0.72 && d < r * 0.72 + size * 0.05;
    p.dot(rim ? (lit ? light : dark) : step ? (lit ? dark : light) : mid, x, y);
  }
  return p.outline();
}
export const waxButton = (kind: 'red' | 'violet'): Pix => waxBlob(kind === 'red' ? WAX : ['#3a2458', '#5d3b88', '#8f6cc0'], 36);

/** Una pietra della croce direzionale, con la freccia scolpita; quella al centro è tenuta da un chiodo di ferro. */
export function stoneKey(direction: 'up' | 'down' | 'left' | 'right' | 'hub', pressed: boolean): Pix {
  const p = new Pix(26, 26);
  const [dark, mid, light] = pressed ? ['#2a2640', '#565068', '#6f6a80'] as const : STONE;
  p.rect(INK, 1, 0, 24, 26).rect(INK, 0, 1, 26, 24).rect(mid, 1, 1, 24, 24);
  p.rect(pressed ? dark : light, 1, 1, 24, 2).rect(pressed ? dark : light, 1, 1, 1, 23).rect(pressed ? light : dark, 1, 23, 24, 2).rect(pressed ? light : dark, 24, 2, 1, 23);
  for (let i = 0; i < 22; i += 1) p.dot(noise(i, 1, 71) > 0.5 ? dark : light, 3 + noise(i, 2, 71) * 19, 4 + noise(i, 3, 71) * 17);
  p.line(dark, [[3, 19], [6, 17], [7, 20]]).line(dark, [[20, 3], [19, 6], [21, 7]]);
  if (direction === 'hub') return p.ellipse(INK, 12.5, 12.5, 6, 6).ball(IRON, 12.5, 12.5, 4.6, 4.6);
  const arrow = new Pix(26, 26);
  for (let i = 0; i < 6; i += 1) arrow.rect(pressed ? '#f2a541' : '#1b1430', 12 - i, 8 + i, 2 + i * 2, 1);
  arrow.rect(pressed ? '#f2a541' : '#1b1430', 11, 14, 4, 4);
  arrow.each((c, x, y) => {
    const [tx, ty] = direction === 'up' ? [x, y] : direction === 'down' ? [x, 25 - y] : direction === 'left' ? [y, x] : [25 - y, x];
    p.dot(c, tx, ty);
  });
  return p;
}

/** Muro in ombra attorno al quadro di gioco. */
export function wall(): Pix {
  const p = new Pix(48, 32).rect('#130e22', 0, 0, 48, 32);
  for (let row = 0; row < 4; row += 1) for (let i = -1; i < 3; i += 1) {
    const x = i * 24 + (row % 2) * 12; const y = row * 8; const tone = noise(((i + 2) % 2) + (row % 2) * 2, row, 81);
    const cell = (c: string, cx: number, cy: number, w: number, h: number) => { for (let b = 0; b < h; b += 1) for (let a = 0; a < w; a += 1) p.dot(c, (cx + a + 48) % 48, cy + b); };
    cell(tone > 0.5 ? '#1b1530' : '#181229', x + 1, y + 1, 22, 6); cell('#211a39', x + 1, y + 1, 22, 1);
  }
  return p;
}

/** Strisce di carta per le etichette: bordo sottile, cornice da 3. */
export const fadedParchment = (): Pix => parchment(40, 24, FADED, 0.6);
export const slip = (): Pix => parchment(40, 24, PAPER, 0.6);
