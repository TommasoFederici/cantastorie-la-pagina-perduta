import type { Pix } from '../art/pixels';
import { bookmark, bramble, cardFrame, chain, damageDie, die, emblem, fadedParchment, groove, manicule, parchment, plank, ribbon, slip, stoneKey, symbol, SYMBOL_KINDS, wall, waxButton, type DieLook } from '../art/uiArt';
import { installFonts } from './font';

const colors = new Map<string, number>();
export function paint(canvas: HTMLCanvasElement, pix: Pix): void {
  if (canvas.width !== pix.w || canvas.height !== pix.h) { canvas.width = pix.w; canvas.height = pix.h; }
  // Tele piccole e rilette subito: tenerle fuori dalla scheda grafica dimezza l'avvio.
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  const image = context.createImageData(pix.w, pix.h);
  pix.each((color, x, y) => {
    let value = colors.get(color);
    if (value === undefined) { value = parseInt(color.slice(1), 16); colors.set(color, value); }
    const at = (y * pix.w + x) * 4;
    image.data[at] = value >> 16; image.data[at + 1] = (value >> 8) & 255; image.data[at + 2] = value & 255; image.data[at + 3] = 255;
  });
  context.putImageData(image, 0, 0);
}
const toUrl = (pix: Pix): string => { const canvas = document.createElement('canvas'); paint(canvas, pix); return `url(${canvas.toDataURL()})`; };

const root = document.documentElement;
const set = (name: string, value: string): void => root.style.setProperty(name, value);

/** I disegni diventano variabili CSS (--art-…): style.css le usa come cornici e sfondi. */
function installArt(): void {
  const art: Record<string, Pix> = {
    wall: wall(), parchment: parchment(), plank: plank(), 'card-hero': cardFrame('hero'), 'card-enemy': cardFrame('enemy'), groove: groove(), slip: slip(), faded: fadedParchment(),
    bookmark: bookmark(), ribbon: ribbon(), chain: chain(), manicule: manicule(), bramble: bramble(), 'wax-red': waxButton('red'), 'wax-violet': waxButton('violet'), hub: stoneKey('hub', false),
  };
  for (const direction of ['up', 'down', 'left', 'right'] as const) { art[direction] = stoneKey(direction, false); art[`${direction}-on`] = stoneKey(direction, true); }
  for (const look of ['spin', 'tumble', 'hit', 'crit', 'miss', 'fumble'] satisfies DieLook[]) { art[`die-${look}`] = die(look); art[`die-small-${look}`] = die(look, 36); art[`die-total-${look}`] = die(look, 28); }
  for (const sides of [4, 6, 8, 10] as const) { art[`d${sides}`] = damageDie(sides, false); art[`d${sides}-crit`] = damageDie(sides, true); art[`d${sides}-tiny`] = damageDie(sides, false, 12); art[`d${sides}-crit-tiny`] = damageDie(sides, true, 12); }
  for (const essence of ['brace', 'acciaio', 'astro', 'ombra', 'rovo', 'ossa', 'miasma'] as const) art[`essence-${essence}`] = emblem(essence);
  for (const kind of SYMBOL_KINDS) art[`status-${kind}`] = symbol(kind);
  for (const [name, pix] of Object.entries(art)) set(`--art-${name}`, toUrl(pix));
}

/**
 * Misure dell'interfaccia, in pixel CSS ma sempre multiple dei pixel fisici, così il disegno resta netto.
 * --u: un pixel del gioco. --t: un pixel del testo da leggere. --h: un pixel del testo delle schede di battaglia.
 */
function measure(stage: HTMLElement, frame: HTMLElement): void {
  const width = frame.clientWidth;
  if (!width) return;
  const dpr = window.devicePixelRatio || 1;
  const crisp = (px: number, least: number) => Math.max(Math.round(px * dpr), Math.ceil(least * dpr - 0.01)) / dpr;
  const unit = width / 240;
  // Con molto spazio sopra il quadro (telefono in verticale) le schede escono dal quadro e si ingrandiscono.
  const roomy = (stage.clientHeight - frame.clientHeight) / 2 > 96;
  stage.classList.toggle('roomy', roomy);
  set('--u', `${unit}px`);
  set('--t', `${crisp(unit * 0.42, 1.5)}px`);
  // Fuori dal quadro due schede (137 pixel l'una) stanno affiancate.
  set('--h', `${roomy ? Math.max(1, Math.floor(Math.min(1.5, (width / 2 - unit * 3) / 137) * dpr) / dpr) : crisp(unit * 0.5, 1)}px`);
}

let installed = false;
export function installSkin(): void {
  if (installed) return;
  installed = true;
  installFonts();
  installArt();
  const stage = document.querySelector<HTMLElement>('#stage')!; const frame = document.querySelector<HTMLElement>('#frame')!;
  const observer = new ResizeObserver(() => measure(stage, frame));
  observer.observe(stage); observer.observe(frame);
}
