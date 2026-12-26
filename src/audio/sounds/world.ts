import type { SoundId } from '../ids';
import type { Layer, Sound } from '../synth';

/** Le note della casa: la minore. */
const A2 = 110; const C3 = 130.8; const D3 = 146.8; const E3 = 164.8; const G3 = 196; const A3 = 220; const C4 = 261.6; const D4 = 293.7; const E4 = 329.6; const G4 = 392; const A4 = 440;
const C5 = 523.3; const D5 = 587.3; const E5 = 659.3; const G5 = 784; const A5 = 880; const C6 = 1046.5; const E6 = 1318.5;

/** Lo stesso mattone ripetuto agli istanti dati. */
const each = (times: readonly number[], brick: (at: number, i: number) => readonly Layer[]): Layer[] => times.flatMap((at, i) => brick(at, i));
/** Note in fila, una ogni `gap` millisecondi. */
const run = (notes: readonly number[], gap: number, layer: Omit<Layer, 'hz' | 'at'>, from = 0): Layer[] => notes.map((hz, i) => ({ ...layer, hz, at: from + i * gap }));
/** Botta sorda. Il triangolo la fa sentire anche dove i bassi mancano. */
const thud = (at: number, hz: number, ms: number, gain = 1): Layer[] => [
  { wave: 'sine', at, ms, hz: [hz * 2, hz, hz * 0.7], gain, curve: 1.8 },
  { wave: 'triangle', at, ms: ms * 0.5, hz: [hz * 3, hz * 1.6], gain: gain * 0.45, curve: 2 },
  { wave: 'noise', at, ms: Math.min(70, ms * 0.3), hz: [2200, 500], gain: gain * 0.25, curve: 2.5 },
];
/** Un pezzo d'osso che tocca il legno. */
const knock = (at: number, hz: number, gain: number): Layer[] => [
  { wave: 'triangle', at, ms: 38, hz: [hz, hz * 0.72], gain, curve: 2.6 },
  { wave: 'sine', at, ms: 50, hz: [210, 150], gain: gain * 0.6, curve: 2 },
  { wave: 'noise', at, ms: 9, hz: 3500, gain: gain * 0.35, curve: 2 },
];
/** Un dado che tocca il tavolo: lo schiocco dello spigolo, l'osso che risuona appena, il legno sotto. `hz`: il piano del tavolo. */
const tap = (at: number, hz: number, gain: number): Layer[] => [
  { wave: 'noise', at, ms: 7, hz: 9000, gain: gain * 0.7, curve: 3 },
  { wave: 'sine', at, ms: 13, hz: [hz * 9.5, hz * 8.7], gain: gain * 0.32, curve: 3 },
  { wave: 'triangle', at, ms: 34, hz: [hz * 1.9, hz * 1.5], gain: gain * 0.4, curve: 3 },
  { wave: 'sine', at, ms: 60, hz: [hz, hz * 0.8], gain: gain * 0.85, curve: 2.6 },
];
/** Un rimbalzo: tocca di spigolo, poi di faccia. */
const bounce = (at: number, hz: number, gain: number): Layer[] => [...tap(at, hz, gain), ...tap(at + 15, hz * 1.13, gain * 0.45)];
/** Rotola: tocchi fitti e irregolari, sempre più piano. Ogni voce è [quando, forza]. */
const tumble = (hits: readonly (readonly [number, number])[], hz: number): Layer[] => hits.flatMap(([at, gain], i) => tap(at, hz * [1, 1.18, 0.92, 1.09, 0.97][i % 5]!, gain));
/** Legno che si spezza. */
const crack = (at: number, hz: number, gain: number): Layer[] => [
  { wave: 'noise', at, ms: 34, hz: [3600, 1100], gain, curve: 3 },
  { wave: 'pulse25', at, ms: 24, hz: [hz, hz * 0.5], gain: gain * 0.35, curve: 2.5 },
];

export const WORLD_SOUNDS: Partial<Record<SoundId, Sound>> = {
  // Interfaccia
  cursore: { gain: 0.1, vary: 0.04, layers: [{ wave: 'triangle', ms: 34, hz: [A5, G5], attack: 2, curve: 2 }] },
  conferma: { gain: 0.18, layers: [{ wave: 'pulse25', ms: 60, hz: E5, gain: 0.5, attack: 2 }, { wave: 'pulse25', at: 55, ms: 130, hz: A5, gain: 0.5, attack: 2, curve: 2 }, { wave: 'bell', at: 55, ms: 180, hz: A5, gain: 0.6, curve: 2 }] },
  indietro: { gain: 0.15, layers: [{ wave: 'pulse25', ms: 55, hz: E5, gain: 0.5, attack: 2 }, { wave: 'triangle', at: 50, ms: 110, hz: [A4, A4 * 0.97], attack: 2, curve: 1.8 }] },
  vietato: { gain: 0.16, layers: each([0, 90], (at) => [{ wave: 'pulse50', at, ms: 70, hz: [E3, D3], gain: 0.7, attack: 3, curve: 1 }, { wave: 'triangle', at, ms: 70, hz: [E4, D4], gain: 0.3, attack: 3 }]) },
  pagina: { gain: 0.12, vary: 0.1, layers: [{ wave: 'noise', ms: 90, hz: [1200, 3800], gain: 0.7, attack: 45, curve: 1.2 }, { wave: 'noise', at: 70, ms: 70, hz: [3000, 1100], attack: 8, curve: 2 }] },
  salvato: { gain: 0.2, layers: [
    ...each([0, 75, 135, 225, 285], (at, i) => [{ wave: 'noise', at, ms: i % 2 ? 48 : 62, hz: i % 2 ? [3400, 2000] : [1900, 3600], gain: 0.38, attack: 14, curve: 1 }]),
    { wave: 'bell', at: 400, ms: 850, hz: A5, curve: 1.8 }, { wave: 'bell', at: 400, ms: 650, hz: E5, gain: 0.5, curve: 2 }, { wave: 'sine', at: 400, ms: 500, hz: A4, gain: 0.3, curve: 2 },
  ] },

  // Passi
  passo: { gain: 0.07, vary: 0.12, layers: [{ wave: 'noise', ms: 60, hz: [650, 280], gain: 0.7, attack: 7, curve: 1.8 }, { wave: 'sine', ms: 45, hz: [130, 80], gain: 0.7, curve: 2 }] },
  'passo-pietra': { gain: 0.08, vary: 0.08, layers: [{ wave: 'noise', ms: 22, hz: [2800, 1200], gain: 0.8, curve: 2.5 }, { wave: 'triangle', ms: 48, hz: [340, 230], gain: 0.8, curve: 2.4 }] },
  'passo-legno': { gain: 0.09, vary: 0.08, layers: [{ wave: 'triangle', ms: 65, hz: [215, 150], curve: 2 }, { wave: 'sine', ms: 55, hz: [430, 330], gain: 0.35, curve: 3 }, { wave: 'noise', ms: 12, hz: 1500, gain: 0.5, curve: 2 }] },

  // Mappa
  porta: { gain: 0.3, vary: 0.05, layers: [
    ...crack(0, 700, 0.35), { wave: 'saw', at: 40, ms: 260, hz: [150, 235, 190, 260], gain: 0.6, attack: 40, curve: 0.8, tremolo: [0.8, 34] },
    { wave: 'noise', at: 40, ms: 240, hz: [500, 900], gain: 0.25, attack: 60 }, ...thud(290, 85, 150, 0.9),
  ] },
  'porta-chiusa': { gain: 0.3, vary: 0.05, layers: each([0, 110, 190], (at, i) => [
    { wave: 'triangle', at, ms: 75, hz: [170, 115], gain: i ? 0.8 : 1, curve: 1.8 }, { wave: 'noise', at, ms: 28, hz: [1800, 700], gain: 0.6, curve: 2 }, { wave: 'pulse12', at: at + 14, ms: 45, hz: [1240, 1180], gain: 0.22, curve: 2 },
  ]) },
  sfondata: { gain: 0.45, vary: 0.05, layers: [
    ...thud(0, 75, 320), { wave: 'noise', ms: 260, hz: [6000, 900, 400], gain: 0.8, curve: 2 },
    ...each([45, 95, 170, 260], (at, i) => crack(at, 900 - i * 130, 0.55 - i * 0.1)), ...thud(400, 62, 280, 0.65), { wave: 'noise', at: 400, ms: 330, hz: [900, 300], gain: 0.35, attack: 10, curve: 2 },
  ] },
  tronchi: { gain: 0.38, vary: 0.05, layers: [
    { wave: 'noise', ms: 620, hz: [260, 420, 300], gain: 0.6, attack: 90, curve: 0.9, tremolo: [0.7, 11] }, { wave: 'saw', ms: 280, hz: [85, 118, 95], gain: 0.22, attack: 60, tremolo: [0.8, 27] },
    ...each([190, 350, 470, 640], (at, i) => [{ wave: 'triangle', at, ms: 120, hz: [[230, 150], [190, 125], [255, 165], [160, 95]][i]!, gain: 0.6 + i * 0.1, curve: 2 }, { wave: 'noise', at, ms: 25, hz: 1400, gain: 0.4, curve: 2 }]),
  ] },
  rovi: { gain: 0.32, vary: 0.08, layers: [
    { wave: 'noise', ms: 430, hz: [1700, 800, 1500, 600], gain: 0.3, attack: 30, tremolo: [0.8, 19] }, ...each([0, 55, 150, 195, 300, 390], (at, i) => crack(at, [1100, 800, 1300, 900, 1050, 600][i]!, [0.8, 0.6, 1, 0.6, 0.8, 0.7][i]!)),
  ] },
  frugare: { gain: 0.27, vary: 0.06, layers: [
    { wave: 'saw', ms: 170, hz: [140, 210, 260], gain: 0.4, attack: 30, tremolo: [0.8, 38] }, ...thud(170, 120, 90, 0.5),
    ...each([260, 370, 455, 580], (at, i) => [{ wave: 'noise', at, ms: 90, hz: i % 2 ? [2400, 1000] : [900, 2100], gain: 0.75, attack: 22, curve: 1.2 }]), ...knock(420, 620, 0.5), ...knock(560, 780, 0.45),
  ] },
  oggetto: { gain: 0.34, layers: [
    ...run([G4, C5, E5], 85, { wave: 'pulse25', ms: 130, gain: 0.3, attack: 2, curve: 1.6 }), ...run([G5, C6], 85, { wave: 'bell', ms: 260, gain: 0.35, curve: 2 }),
    { wave: 'bell', at: 170, ms: 520, hz: E6, gain: 0.35, curve: 2 }, { wave: 'triangle', at: 170, ms: 420, hz: C5, gain: 0.6, curve: 1.6 },
  ] },
  monete: { gain: 0.27, vary: 0.05, layers: each([0, 70, 125, 215, 330], (at, i) => [
    { wave: 'bell', at, ms: 170, hz: [C6, E6, D5 * 2, E6, C6][i]!, gain: 0.8 - i * 0.1, curve: 2.4 }, { wave: 'sine', at, ms: 70, hz: [2350, 2500, 2200, 2450, 2300][i]!, gain: 0.25, curve: 3 }, { wave: 'noise', at, ms: 8, hz: 5000, gain: 0.35, curve: 2 },
  ]) },
  pozione: { gain: 0.32, vary: 0.04, layers: [
    { wave: 'sine', ms: 55, hz: [380, 900], gain: 0.8, curve: 2 }, { wave: 'noise', ms: 16, hz: 2500, gain: 0.4 },
    ...each([130, 270, 410], (at, i) => [{ wave: 'sine', at, ms: 95, hz: [230 + i * 30, 170, 420 + i * 70], attack: 12, curve: 0.9 }, { wave: 'noise', at, ms: 60, hz: [500, 900], gain: 0.25, attack: 20 }]),
    ...run([A4, C5, E5], 60, { wave: 'bell', ms: 300, gain: 0.35, curve: 2 }, 540),
  ] },
  allarme: { gain: 0.42, layers: [
    { wave: 'noise', ms: 30, hz: 4000, gain: 0.4, curve: 2 }, { wave: 'pulse25', ms: 70, hz: [E4, A5], gain: 0.7, attack: 2, curve: 0.4 },
    { wave: 'pulse25', at: 70, ms: 330, hz: A5, gain: 0.7, curve: 1.3, vibrato: [0.35, 13] }, { wave: 'pulse50', at: 70, ms: 330, hz: E5, gain: 0.45, curve: 1.3, vibrato: [0.35, 13] }, { wave: 'triangle', at: 70, ms: 260, hz: A3, gain: 0.7 },
  ] },
  // Cinque file d'erba, una ogni 70 ms, che si alternano di lato.
  erba: { gain: 0.38, vary: 0.05, layers: [
    ...each([0, 70, 140, 210, 280], (at, i) => [{ wave: 'noise', at, ms: 300, hz: i % 2 ? [900, 3600, 1300] : [700, 2800, 1000], gain: 0.4 + i * 0.1, attack: 110, curve: 1.3, tremolo: [0.45, 23 + i * 4] }]),
    { wave: 'triangle', at: 60, ms: 520, hz: [A2, E3, A3], gain: 0.4, attack: 330, curve: 0.6, tremolo: [0.5, 16] }, { wave: 'noise', at: 560, ms: 100, hz: [1800, 500], gain: 0.8, attack: 4, curve: 2 },
  ] },
  // Lo scontro è a 360 ms.
  sipario: { gain: 0.5, layers: [
    { wave: 'noise', ms: 365, hz: [350, 900, 3000], gain: 0.9, attack: 340, curve: 0.2 }, { wave: 'saw', ms: 365, hz: [A2, E3, A3], gain: 0.5, attack: 340, curve: 0.2 },
    ...thud(360, 80, 200, 1.1), { wave: 'noise', at: 360, ms: 90, hz: [6000, 1500], gain: 0.6, curve: 2.5 }, { wave: 'pulse25', at: 360, ms: 160, hz: [A3, A3 * 0.98], gain: 0.35, curve: 2 }, { wave: 'pulse25', at: 360, ms: 160, hz: E4, gain: 0.25, curve: 2 },
  ] },
  // Lo scontro è a 640 ms.
  'sipario-capo': { gain: 0.6, layers: [
    { wave: 'saw', ms: 645, hz: [55, 58.3, 110], gain: 0.6, attack: 500, curve: 0.2, tremolo: [0.5, 14] }, { wave: 'triangle', ms: 645, hz: [A2, 116.5, A3], gain: 0.6, attack: 500, curve: 0.2 },
    { wave: 'noise', at: 240, ms: 405, hz: [250, 700, 2600], gain: 0.8, attack: 390, curve: 0.2 },
    ...thud(640, 55, 340, 1.2), { wave: 'noise', at: 640, ms: 260, hz: [5500, 700, 300], gain: 0.6, curve: 2.2 }, { wave: 'saw', at: 640, ms: 330, hz: A2, gain: 0.35, curve: 1.6 }, { wave: 'saw', at: 640, ms: 330, hz: 116.5, gain: 0.25, curve: 1.6 },
  ] },
  runa: { gain: 0.38, layers: [
    { wave: 'sine', ms: 1100, hz: A2, gain: 0.5, attack: 160, vibrato: [0.2, 4] }, { wave: 'triangle', ms: 1000, hz: [E3, A3], gain: 0.35, attack: 260, tremolo: [0.6, 9] },
    ...run([A4, E5, D5, A5], 130, { wave: 'bell', ms: 650, gain: 0.45, curve: 1.8 }, 90), { wave: 'noise', ms: 700, hz: [300, 1600, 500], gain: 0.16, attack: 320 },
  ] },
  terremoto: { gain: 0.45, layers: [
    { wave: 'noise', ms: 2500, hz: [120, 260, 180, 230, 110], attack: 500, curve: 0.8, tremolo: [0.45, 13] }, { wave: 'noise', ms: 2400, hz: [400, 700, 350], gain: 0.3, attack: 700, tremolo: [0.8, 7.3] },
    { wave: 'triangle', ms: 2500, hz: [70, 92, 64, 84, 55], gain: 0.55, attack: 350, curve: 0.8, tremolo: [0.6, 17] },
    ...each([420, 900, 1250, 1720, 2050], (at, i) => [{ wave: 'triangle', at, ms: 130, hz: [260 - i * 20, 110], gain: 0.4, curve: 2 }, { wave: 'noise', at, ms: 70, hz: [2200, 600], gain: 0.3, curve: 2.2 }]),
  ] },
  'porta-di-pietra': { gain: 0.42, layers: [
    ...thud(0, 90, 130, 0.5), { wave: 'noise', at: 40, ms: 1000, hz: [380, 620, 480, 560], gain: 0.6, attack: 120, curve: 0.4, tremolo: [0.6, 21] }, { wave: 'saw', at: 40, ms: 980, hz: [62, 74, 66], gain: 0.3, attack: 150, curve: 0.4, tremolo: [0.7, 29] },
    ...thud(1000, 60, 260, 1.1),
  ] },
  incavo: { gain: 0.4, layers: [
    ...thud(0, 110, 120, 0.4), { wave: 'triangle', ms: 40, hz: [900, 640], gain: 0.25, curve: 2.5 }, { wave: 'noise', at: 60, ms: 420, hz: [400, 2600], gain: 0.16, attack: 330 },
    { wave: 'triangle', at: 60, ms: 460, hz: [A3, A4], gain: 0.4, attack: 330, curve: 0.8 }, { wave: 'bell', at: 400, ms: 800, hz: A5, gain: 0.55, curve: 1.8 }, { wave: 'bell', at: 400, ms: 800, hz: E5, gain: 0.45, curve: 1.8 }, { wave: 'sine', at: 400, ms: 700, hz: A4, gain: 0.45, vibrato: [0.15, 5] },
  ] },
  albero: { gain: 0.45, layers: [
    ...each([0, 130, 330, 420, 480], (at, i) => crack(at, 700 - i * 70, 0.45 + i * 0.1)), { wave: 'saw', at: 60, ms: 480, hz: [190, 150, 95], gain: 0.5, attack: 80, curve: 0.6, tremolo: [0.8, 31] },
    { wave: 'noise', at: 420, ms: 480, hz: [500, 2600], gain: 0.4, attack: 420, curve: 0.3 }, ...thud(880, 58, 400, 1.2), { wave: 'noise', at: 880, ms: 500, hz: [3000, 700], gain: 0.55, attack: 6, curve: 2, tremolo: [0.4, 24] },
  ] },
  piena: { gain: 0.45, layers: [
    { wave: 'noise', ms: 1900, hz: [350, 1700, 2600, 1400, 300], attack: 950, curve: 0.8 }, { wave: 'noise', ms: 1900, hz: [150, 280, 140], gain: 0.8, attack: 900, curve: 0.8, tremolo: [0.4, 6] },
    { wave: 'triangle', ms: 1800, hz: [70, 125, 60], gain: 0.4, attack: 900, tremolo: [0.5, 11] },
    ...each([1080, 1240, 1370, 1520, 1640], (at, i) => [{ wave: 'sine', at, ms: 80, hz: [260 + i * 40, 520 + i * 60], gain: 0.22, attack: 15 }]),
  ] },
  svanire: { gain: 0.32, layers: [
    ...run([A5, E5, C5, A4], 75, { wave: 'bell', ms: 380, gain: 0.45, curve: 1.8 }), { wave: 'sine', ms: 650, hz: [A4, C6 * 1.5], gain: 0.3, attack: 90, curve: 1.6, vibrato: [0.5, 11] }, { wave: 'noise', ms: 600, hz: [900, 3200], gain: 0.28, attack: 160, curve: 1.6 },
  ] },
  // La seconda minore sotto, la palpebra che si apre sopra.
  visione: { gain: 0.42, layers: [
    { wave: 'saw', ms: 900, hz: [A2, 104], gain: 0.35, attack: 180, tremolo: [0.4, 6] }, { wave: 'saw', ms: 900, hz: [116.5, 108], gain: 0.3, attack: 180 }, { wave: 'triangle', at: 60, ms: 800, hz: [A3, 311, 233], gain: 0.55, attack: 220, vibrato: [0.6, 5.5] },
    { wave: 'sine', at: 120, ms: 700, hz: [622, A5, 622], gain: 0.2, attack: 300, vibrato: [0.7, 7] }, { wave: 'noise', ms: 800, hz: [250, 1300, 300], gain: 0.3, attack: 380 }, ...thud(0, 65, 260, 0.35),
  ] },
  salto: { gain: 0.27, vary: 0.05, layers: [{ wave: 'pulse25', ms: 130, hz: [E4, A4, A5], gain: 0.5, attack: 3, curve: 1.2 }, { wave: 'triangle', ms: 130, hz: [E4, A4, A5], gain: 0.6, attack: 3, curve: 1.2 }, { wave: 'noise', ms: 40, hz: 900, gain: 0.25, curve: 2 }] },
  caduta: { gain: 0.38, vary: 0.05, layers: [{ wave: 'triangle', ms: 190, hz: [A4, D4, A3], gain: 0.4, attack: 10, curve: 0.8 }, ...thud(180, 72, 220), { wave: 'noise', at: 180, ms: 200, hz: [1300, 350], gain: 0.4, curve: 2 }, ...thud(330, 95, 110, 0.4)] },

  // Dado e battaglia
  // Cade, rimbalza tre volte sempre più basso, poi rotola e rallenta.
  dado: { gain: 0.45, vary: 0.05, layers: [
    ...bounce(0, 205, 1), ...bounce(148, 225, 0.8), ...bounce(256, 212, 0.62), ...bounce(334, 235, 0.5),
    ...tumble([[392, 0.42], [436, 0.3], [474, 0.4], [521, 0.26], [562, 0.35], [612, 0.24], [660, 0.3], [719, 0.2], [782, 0.24], [852, 0.15]], 220),
    { wave: 'noise', at: 330, ms: 540, hz: [420, 260], gain: 0.1, attack: 50, curve: 0.9 },
  ] },
  // L'ultimo giro su uno spigolo: dondola sempre più fitto e si posa.
  'dado-fermo': { gain: 0.42, vary: 0.04, layers: [...bounce(0, 200, 1), ...tumble([[70, 0.42], [118, 0.32], [152, 0.24], [176, 0.17], [193, 0.11]], 230)] },
  critico: { gain: 0.65, layers: [
    { wave: 'noise', ms: 50, hz: 5000, gain: 0.35, curve: 2.5 }, ...run([A4, C5, E5, A5], 60, { wave: 'pulse25', ms: 110, gain: 0.45, attack: 2 }), ...run([A5, C6, E6, C6, E6], 75, { wave: 'bell', ms: 420, gain: 0.28, curve: 2 }, 180),
    ...[A3, E4, A4, C5].map((hz): Layer => ({ wave: 'triangle', at: 240, ms: 620, hz, gain: 0.4, curve: 1.3 })), { wave: 'pulse25', at: 240, ms: 560, hz: A5, gain: 0.35, curve: 1.5, vibrato: [0.2, 7] },
  ] },
  fallimento: { gain: 0.5, layers: [
    ...each([0, 150, 300], (at, i) => { const hz = [E4, D4, C4][i]!; return [{ wave: 'pulse25', at, ms: 135, hz: [hz, hz * 0.96], gain: 0.6, attack: 8, curve: 0.8 }, { wave: 'triangle', at, ms: 135, hz: hz / 2, gain: 0.5, attack: 8, curve: 0.8 }]; }),
    { wave: 'pulse25', at: 450, ms: 480, hz: [A3 * 1.06, A3, C3], gain: 0.65, attack: 10, curve: 0.8, vibrato: [0.8, 7] }, { wave: 'triangle', at: 450, ms: 480, hz: [A2 * 1.06, A2, 65.4], gain: 0.6, attack: 10, vibrato: [0.8, 7] }, ...thud(930, 100, 110, 0.55),
  ] },
  // Più dadi, più piccoli: arrivano insieme e si sparpagliano.
  'dadi-danno': { gain: 0.4, vary: 0.08, layers: [
    ...bounce(0, 265, 1), ...bounce(31, 310, 0.8), ...bounce(108, 280, 0.65), ...bounce(147, 325, 0.55),
    ...tumble([[196, 0.5], [221, 0.36], [259, 0.44], [287, 0.3], [326, 0.36], [352, 0.24], [394, 0.28], [437, 0.2], [488, 0.16], [545, 0.1]], 290),
  ] },
  colpo: { gain: 0.48, vary: 0.08, layers: [{ wave: 'noise', ms: 100, hz: [6000, 900], gain: 0.8, curve: 2.4 }, { wave: 'pulse50', ms: 90, hz: [300, 90], gain: 0.4, curve: 1.8 }, { wave: 'sine', ms: 150, hz: [230, 95, 65], curve: 1.6 }] },
  'colpo-critico': { gain: 0.7, vary: 0.04, layers: [
    ...thud(0, 70, 420, 1.2), { wave: 'noise', ms: 340, hz: [8000, 1600, 400], gain: 0.9, curve: 2.2 }, { wave: 'pulse50', ms: 240, hz: [520, 120, 60], gain: 0.5, curve: 1.6 }, { wave: 'noise', at: 70, ms: 150, hz: [4500, 700], gain: 0.6, curve: 2 },
    { wave: 'bell', ms: 480, hz: A5, gain: 0.22, curve: 2 }, { wave: 'bell', ms: 480, hz: E5 * 1.03, gain: 0.18, curve: 2 },
  ] },
  mancato: { gain: 0.35, vary: 0.1, layers: [{ wave: 'noise', ms: 210, hz: [700, 3600, 900], attack: 85, curve: 1.3 }, { wave: 'sine', ms: 190, hz: [420, 700, 330], gain: 0.18, attack: 80 }] },
  cura: { gain: 0.4, layers: [
    ...run([C5, E5, G5, C6], 95, { wave: 'bell', ms: 560, gain: 0.45, curve: 1.8 }), { wave: 'triangle', ms: 800, hz: C4, gain: 0.4, attack: 120, vibrato: [0.12, 5] }, { wave: 'triangle', at: 90, ms: 700, hz: G4, gain: 0.3, attack: 120, vibrato: [0.12, 5] }, { wave: 'noise', ms: 500, hz: [600, 2400], gain: 0.08, attack: 250 },
  ] },
  stato: { gain: 0.42, vary: 0.04, layers: [
    { wave: 'pulse25', ms: 420, hz: [E4, 311, D4, 233, A3], gain: 0.4, attack: 10, curve: 0.9, vibrato: [0.7, 12] }, { wave: 'triangle', ms: 460, hz: [E3, 155.6, D3, 116.5, A2], gain: 0.7, attack: 10, curve: 0.9 }, { wave: 'noise', ms: 380, hz: [1500, 400], gain: 0.25, attack: 40, tremolo: [0.7, 18] },
  ] },
  potenziato: { gain: 0.42, layers: [
    ...run([A3, D4, E4, A4, E5], 65, { wave: 'pulse25', ms: 130, gain: 0.4, attack: 3, curve: 1.2 }), { wave: 'triangle', ms: 340, hz: [A2, A3], gain: 0.5, attack: 60, curve: 0.7 },
    { wave: 'triangle', at: 325, ms: 320, hz: A4, gain: 0.6 }, { wave: 'bell', at: 325, ms: 420, hz: A5, gain: 0.35, curve: 2 },
  ] },
  guardia: { gain: 0.45, vary: 0.05, layers: [
    { wave: 'noise', ms: 90, hz: [500, 1800], gain: 0.35, attack: 75, curve: 0.6 }, ...thud(85, 120, 180, 0.9), { wave: 'bell', at: 85, ms: 330, hz: D5, gain: 0.35, curve: 2 }, { wave: 'pulse12', at: 85, ms: 200, hz: D5 * 1.48, gain: 0.18, curve: 2.4 },
  ] },
  veleno: { gain: 0.4, vary: 0.08, layers: [
    { wave: 'noise', ms: 400, hz: [2600, 1100], gain: 0.45, attack: 30, curve: 1.6, tremolo: [0.6, 27] }, ...each([0, 85, 150, 240], (at, i) => [{ wave: 'sine', at, ms: 75, hz: [[190, 390], [250, 480], [170, 340], [220, 420]][i]!, gain: 0.7 - i * 0.1, attack: 8 }]), { wave: 'triangle', ms: 260, hz: [G3, 138], gain: 0.5, curve: 1.8 },
  ] },
  ko: { gain: 0.52, layers: [
    ...run([A4, G4, E4, C4], 120, { wave: 'pulse25', ms: 150, gain: 0.55, attack: 4, curve: 1 }), ...run([A3, G3, E3, C3], 120, { wave: 'triangle', ms: 150, gain: 0.7, attack: 4, curve: 1 }),
    { wave: 'triangle', at: 480, ms: 560, hz: [A3, A3 * 0.97], gain: 0.6, vibrato: [0.25, 5] }, { wave: 'pulse25', at: 480, ms: 480, hz: A2, gain: 0.35 }, ...thud(480, 65, 300, 0.6),
  ] },
  'nemico-ko': { gain: 0.52, vary: 0.04, layers: [
    { wave: 'pulse50', ms: 320, hz: [A4, A3, A2, 60], gain: 0.5, curve: 1, vibrato: [0.5, 16] }, { wave: 'noise', ms: 330, hz: [5000, 1500, 400], gain: 0.6, curve: 1.6 }, ...thud(280, 70, 260, 0.9), { wave: 'noise', at: 280, ms: 280, hz: [1500, 500], gain: 0.35, curve: 2 },
  ] },
  cambio: { gain: 0.38, vary: 0.04, layers: [
    { wave: 'noise', ms: 170, hz: [600, 2600, 900], gain: 0.5, attack: 80 }, ...thud(150, 125, 90, 0.6), ...run([E4, A4], 80, { wave: 'pulse25', ms: 140, gain: 0.4, attack: 3 }, 150), { wave: 'triangle', at: 230, ms: 190, hz: A4, gain: 0.5 },
  ] },
  // Passi che si allontanano.
  fuga: { gain: 0.4, vary: 0.05, layers: each([0, 95, 185, 270, 350, 425, 495], (at, i) => [
    { wave: 'noise', at, ms: 60, hz: [1800 - i * 130, 450], gain: 0.9 - i * 0.11, attack: 4, curve: 2 }, { wave: 'triangle', at, ms: 60, hz: i % 2 ? [230, 130] : [200, 110], gain: 0.8 - i * 0.1, curve: 2 },
  ]) },
};
