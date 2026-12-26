import type * as Phaser from 'phaser';
import { heroTexture } from '../art/fighters';
import { INK, noise, Pix, type Ramp } from '../art/pixels';
import type { FoeId } from '../data/creatures';
import type { HeroId } from '../data/heroes';
import { GROUND, HOME, type FxPack } from './stage';

/**
 * Ingresso in battaglia: l'inquadratura stringe sul gruppo, un sipario si chiude sulla mappa e si riapre sulla battaglia, dove riparte uguale a come si era fermato.
 * `grass`: file d'erba alta entrano dai due lati, alternate, fino a coprire tutto. `duel` e `boss`: due metà si scontrano al centro, con chi combatte già al suo posto.
 */
export type Entrance = 'grass' | 'duel' | 'boss';
export interface Rivals { hero: { id: HeroId; armed: boolean }; foe: FoeId }

const W = 240; const H = 160;
/** Il sipario esce un po' dal quadro: il tremolio non scopre i bordi. */
const MARGIN = 6;
/** File d'erba, dal fondo in avanti: la prima arriva da destra, la seconda da sinistra e così via. */
const ROWS = 5;
/** Sopra e ai lati di ogni fila spuntano i ciuffi: lì restano dei vuoti. */
const TIPS = 26; const FRINGE = 24;
/** Dove sta ogni fila quando copre il quadro. */
export const rowAt = (i: number): { x: number; y: number } => ({ x: -MARGIN - FRINGE, y: i * 36 - 8 - TIPS });
const AWAY = 150;
/** Quanto stringe sulla mappa, e da quanto vicino parte il campo di battaglia. */
const CLOSE = 3; const NEAR = 1.35;
const TIME = { rustle: 200, zoom: 620, settle: 520, row: 420, stagger: 70, still: 50, slam: 300, duel: 480, boss: 950, dark: 420, part: 340 };

type Tones = readonly [string, string, string, string];
const GRASS: readonly Tones[] = [
  ['#18281f', '#1f3428', '#28432f', '#315238'], ['#22382d', '#2c4a34', '#3a6040', '#4a7548'], ['#2f4a34', '#3f6640', '#56834c', '#8fb45c'],
];
function grass(row: number): Pix {
  const [dark, base, mid, light] = GRASS[Math.ceil(row / 2)]!;
  const w = W + (MARGIN + FRINGE) * 2; const h = TIPS + 46; const salt = 300 + row * 10;
  const p = new Pix(w, h).rect(base, FRINGE, TIPS, w - FRINGE * 2, h - TIPS);
  // Tre giri di ciuffi: quello in cima è la sagoma, gli altri riempiono. Alle estremità si piegano in fuori.
  for (let line = 0; line < 4; line += 1) for (let i = 0; i * 7 < w - 24; i += 1) {
    const x = 9 + i * 7 + (line % 2) * 3 + noise(i, line, salt) * 4;
    const end = x < FRINGE + 6 ? -1 : x > w - FRINGE - 12 ? 1 : 0;
    const foot = TIPS + 4 + line * 15; const tall = 13 + noise(i, line, salt + 1) * 15; const lean = (noise(i, line, salt + 2) - 0.5) * 11 + end * 9;
    const tip = [x + 3 + lean, foot - tall] as const;
    p.poly(line % 2 ? base : mid, [[x, foot], tip, [x + 7, foot]]).line(dark, [[x + 6, foot], tip]);
    if (noise(i, line, salt + 3) > 0.55) p.line(light, [[x + 2, foot - 5], [x + 3 + lean * 0.8, foot - tall * 0.8]]);
  }
  return p;
}
const leaf = (turned: boolean): Pix => new Pix(6, 6).poly('#56834c', turned ? [[1, 5], [2, 1], [5, 0], [4, 4]] : [[0, 3], [3, 1], [6, 3], [3, 5]]).line('#8fb45c', turned ? [[2, 4], [4, 1]] : [[1, 3], [4, 3]]);

/** Il taglio tra le due metà, obliquo e scheggiato. */
const seam = (y: number): number => MARGIN + 133 - (y * 24) / H + [0, 1, 2, 3, 4, 3, 2, 1][Math.floor(y / 2) % 8]!;
function half(side: 'hero' | 'foe', [dark, mid, light]: Ramp, [low, edge, shine]: Ramp): Pix {
  const p = new Pix(W + MARGIN * 2, H + MARGIN * 2);
  for (let y = 0; y < p.h; y += 1) for (let x = 0; x < p.w; x += 1) {
    const far = side === 'hero' ? seam(y) - x : x - seam(y);
    if (far < 0) continue;
    // Strisce di corsa, oblique come il taglio.
    const band = (x + Math.floor((y * 24) / H) + (side === 'hero' ? 0 : 9)) % 46;
    p.dot(far < 1 ? INK : far < 2 ? shine : far < 4 ? edge : far < 5 ? low : far < 6 ? INK : band < 5 ? dark : band > 24 && band < 26 ? light : mid, x, y);
  }
  return p;
}
function spark(): Pix {
  const p = new Pix(40, H + MARGIN * 2);
  for (let y = 0; y < p.h; y += 1) {
    const x = seam(y) - MARGIN - 101; const wide = 2 + Math.floor(noise(Math.floor(y / 5), 1, 81) * 5);
    p.rect('#fbd482', x - wide, y, wide * 2, 1).rect('#fffaf0', x - Math.ceil(wide / 2), y, wide, 1);
  }
  return p;
}
const GOLD: Ramp = ['#8a5a1c', '#e0a63c', '#fbe9a0'];
export const entrance: FxPack = {
  moves: {},
  sheets: {
    'entrance-grass': () => Array.from({ length: ROWS }, (_, i) => grass(i)),
    'entrance-leaf': () => [leaf(false), leaf(true)],
    'entrance-hero': () => [half('hero', ['#252a52', '#2f3766', '#46528a'], GOLD)],
    'entrance-foe': () => [half('foe', ['#26352e', '#30443a', '#4a6352'], ['#4a4350', '#857a80', '#c4bcc0']), half('foe', ['#21142e', '#2d1b3e', '#4a2c5e'], ['#3f6a24', '#7fb03a', '#d3ea8e'])],
    'entrance-spark': () => [spark()],
  },
};

type Image = Phaser.GameObjects.Image;
const add = (scene: Phaser.Scene, sheet: string, x: number, y: number, depth: number, frame = 0): Image => scene.add.image(x, y, `fx-entrance-${sheet}`, frame).setOrigin(0).setDepth(depth);
const move = (scene: Phaser.Scene, targets: object | object[], end: Record<string, unknown>, duration: number, ease = 'Linear', delay = 0): Promise<void> =>
  new Promise((done) => { scene.tweens.add({ targets, ...end, duration, ease, delay, onComplete: () => done() }); });
const wait = (scene: Phaser.Scene, ms: number): Promise<void> => new Promise((done) => { scene.time.delayedCall(ms, done); });

const rows = (scene: Phaser.Scene, depth: number): Image[] => Array.from({ length: ROWS }, (_, i) => add(scene, 'grass', rowAt(i).x, rowAt(i).y, depth + i, i));
/** Verso di marcia di una fila, e quanta strada fa per uscire dal quadro. */
const drift = (i: number): number => (i % 2 ? 1 : -1) * (W + (MARGIN + FRINGE) * 2);
const halves = (scene: Phaser.Scene, kind: Entrance, away: number, depth: number): [Image, Image] =>
  [add(scene, 'hero', -MARGIN - away, -MARGIN, depth), add(scene, 'foe', -MARGIN + away, -MARGIN, depth, kind === 'boss' ? 1 : 0)];

/** Chi preferisce poco movimento passa subito alla battaglia. */
export const plain = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Fa tremare lo schermo, ma non a chi preferisce poco movimento. */
export const jolt = (camera: Phaser.Cameras.Scene2D.Camera, ms: number, force: number): void => { if (!plain()) camera.shake(ms, force); };

type Prop = Phaser.GameObjects.GameObject;
/** Seconda inquadratura, ferma, sopra quella che zooma: mostra solo i pezzi che riceve. */
function overlay(scene: Phaser.Scene, props: Prop[]): { camera: Phaser.Cameras.Scene2D.Camera; show: (more: Prop[]) => void; close: () => void } {
  const { main } = scene.cameras;
  const shown: Prop[] = [];
  const camera = scene.cameras.add(0, 0, W, H);
  camera.ignore(scene.children.list.filter((child) => !props.includes(child)));
  const show = (more: Prop[]) => { shown.push(...more); main.ignore(more); };
  show(props);
  return { camera, show, close: () => { for (const prop of shown) prop.cameraFilter &= ~main.id; scene.cameras.remove(camera); } };
}

/** Chiude il sipario sulla mappa, stringendo su `x`, `y`: dov'è il gruppo. Tutto torna a posto quando la mappa si addormenta. */
export async function closeOn(scene: Phaser.Scene, kind: Entrance, { hero, foe }: Rivals, x: number, y: number): Promise<void> {
  const DEPTH = 2000;
  const { main } = scene.cameras;
  const props: Prop[] = [];
  // La mappa tiene già il gruppo al centro, a ogni fotogramma.
  const zoom = (to: number, ms: number, ease: string): Promise<void> => move(scene, main, { zoom: to }, ms, ease);
  if (kind === 'grass') for (let i = 0; i < 10; i += 1) {
    const leaf = add(scene, 'leaf', x - 3, y - 3, DEPTH, i % 2); props.push(leaf);
    const angle = Math.PI * (1.08 + (i / 9) * 0.84); const far = 18 + (i % 3) * 9;
    void move(scene, leaf, { x: x + Math.cos(angle) * far, y: y + Math.sin(angle) * far }, 520, 'Quad.easeOut');
  }
  const over = overlay(scene, []);
  const put = (...more: Prop[]) => { props.push(...more); over.show(more); };
  scene.events.once('sleep', () => {
    over.close();
    for (const prop of props) prop.destroy();
    main.setZoom(1);
  });
  if (kind === 'grass') {
    const zooming = zoom(CLOSE, TIME.zoom, 'Quad.easeIn');
    await wait(scene, TIME.rustle);
    const strips = rows(scene, DEPTH + 1); put(...strips);
    strips.forEach((strip, i) => { strip.x -= drift(i); });
    await Promise.all([zooming, ...strips.map((strip, i) => move(scene, strip, { x: rowAt(i).x }, TIME.row, 'Quad.easeOut', i * TIME.stagger))]);
    return wait(scene, TIME.still);
  }
  if (kind === 'boss') {
    const veil = scene.add.rectangle(-MARGIN, -MARGIN, W + MARGIN * 2, H + MARGIN * 2, 0x0b0818).setOrigin(0).setDepth(DEPTH).setAlpha(0);
    put(veil);
    main.shake(TIME.dark, 0.006);
    void move(scene, veil, { alpha: 0.6 }, TIME.dark);
    await zoom(1.6, TIME.dark, 'Sine.easeInOut');
  }
  void zoom(CLOSE, TIME.zoom, 'Quad.easeIn');
  await wait(scene, TIME.zoom - TIME.slam);
  const [left, right] = halves(scene, kind, AWAY, DEPTH + 1);
  const fighter = (key: string, at: number, away: number) => scene.add.image(at + away, GROUND, key).setOrigin(0.5, 1).setDepth(DEPTH + 2);
  const [us, them] = [fighter(heroTexture('fight', hero), HOME.hero, -AWAY), fighter(`fight-${foe}`, HOME.enemy, AWAY).setFlipX(true)];
  put(left, right, us, them);
  await Promise.all([move(scene, [left, us], { x: `+=${AWAY}` }, TIME.slam, 'Cubic.easeIn'), move(scene, [right, them], { x: `-=${AWAY}` }, TIME.slam, 'Cubic.easeIn')]);
  const flash = add(scene, 'spark', 101, -MARGIN, DEPTH + 1.5); put(flash);
  over.camera.shake(140, kind === 'boss' ? 0.014 : 0.008);
  void move(scene, flash, { alpha: 0 }, 260, 'Quad.easeIn');
  return wait(scene, kind === 'boss' ? TIME.boss : TIME.duel);
}

/** Riapre il sipario sul campo di battaglia, che parte ravvicinato e si assesta. Va chiamata mentre la scena si crea, così il primo fotogramma è già coperto. */
export async function openOn(scene: Phaser.Scene, kind: Entrance, hero: Image, foe: Image): Promise<void> {
  const { main } = scene.cameras;
  main.setZoom(NEAR);
  const settle = () => move(scene, main, { zoom: 1 }, TIME.settle, 'Sine.easeInOut');
  if (kind === 'grass') {
    const strips = rows(scene, 20);
    const over = overlay(scene, strips);
    await wait(scene, TIME.still);
    // Ogni fila prosegue nel suo verso. La creatura è già lì dietro, e salta fuori.
    await Promise.all([settle(), ...strips.map((strip, i) => move(scene, strip, { x: strip.x + drift(i) }, TIME.row, 'Quad.easeIn', i * TIME.stagger))]);
    over.close();
    for (const strip of strips) strip.destroy();
    return move(scene, foe, { y: foe.y - 8, yoyo: true }, 110, 'Quad.easeOut');
  }
  // I combattenti restano fermi dove li ha lasciati il sipario: si muove solo il campo dietro di loro.
  const [left, right] = halves(scene, kind, 0, 4);
  const over = overlay(scene, [left, right, hero, foe]);
  await wait(scene, 60);
  await Promise.all([settle(), move(scene, left, { x: `-=${AWAY}` }, TIME.part, 'Cubic.easeIn'), move(scene, right, { x: `+=${AWAY}` }, TIME.part, 'Cubic.easeIn')]);
  over.close();
  left.destroy(); right.destroy();
}
