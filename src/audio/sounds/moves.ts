import type { SoundId } from '../ids';
import type { Layer, Sound } from '../synth';

/** Una voce senza parole: ronzio di gola che cambia altezza, più un'ottava sopra e un filo d'aria. */
const voice = (at: number, ms: number, hz: readonly number[], gain = 1): Layer[] => [
  { wave: 'saw', at, ms, hz, gain: gain * 0.7, attack: 14, curve: 0.8, vibrato: [0.35, 7] },
  { wave: 'triangle', at, ms, hz: hz.map((f) => f * 2), gain: gain * 0.5, attack: 14, curve: 1 },
  { wave: 'noise', at, ms: ms * 0.7, hz: 1800, gain: gain * 0.12, attack: 20 },
];
/** Rumori secchi in fila: rametti, ossa, foglie. */
const crackle = (times: readonly number[], ms: number, hz: number, gain: number): Layer[] =>
  times.map((at, i) => ({ wave: 'noise', at, ms, hz: hz * (1 + ((i * 3) % 5) * 0.14), gain: gain * (1 - ((i * 2) % 3) * 0.18), curve: 2.6 }));

export const MOVE_SOUND_LIST: Partial<Record<SoundId, Sound>> = {
  // Armi
  lama: { gain: 0.34, vary: 0.08, layers: [
    { wave: 'noise', ms: 170, hz: [1400, 6500, 2200], attack: 35, curve: 1.6 },
    { wave: 'triangle', at: 35, ms: 190, hz: [1900, 1500], gain: 0.22, curve: 2.4 },
    { wave: 'sine', at: 35, ms: 210, hz: 2650, gain: 0.1, curve: 2.4 },
  ] },
  fendente: { gain: 0.4, vary: 0.07, layers: [
    { wave: 'noise', ms: 260, hz: [500, 3600, 700], attack: 70, curve: 1.3 },
    { wave: 'saw', ms: 220, hz: [260, 110], gain: 0.28, attack: 50, curve: 1.8 },
    { wave: 'triangle', at: 90, ms: 180, hz: [1250, 980], gain: 0.18, curve: 2.4 },
  ] },
  arco: { gain: 0.36, vary: 0.05, layers: [
    { wave: 'noise', ms: 18, hz: 5000, gain: 0.5, curve: 2.5 },
    { wave: 'pluck', ms: 230, hz: [330, 196, 185], gain: 0.8, curve: 2.2, vibrato: [0.8, 32] },
    { wave: 'sine', ms: 110, hz: [180, 90], gain: 0.5, curve: 2 },
  ] },
  freccia: { gain: 0.28, vary: 0.08, layers: [
    { wave: 'noise', ms: 210, hz: [6500, 2800, 1400], attack: 18, curve: 1.4, tremolo: [0.4, 48] },
    { wave: 'sine', ms: 180, hz: [1500, 850], gain: 0.16, attack: 12, curve: 1.6 },
  ] },
  balestra: { gain: 0.42, vary: 0.05, layers: [
    { wave: 'pulse50', ms: 28, hz: [720, 420], gain: 0.5, curve: 2.5 },
    { wave: 'noise', at: 12, ms: 60, hz: [5000, 1500], gain: 0.7, curve: 2.4 },
    { wave: 'pluck', at: 12, ms: 170, hz: [210, 105], gain: 0.9, curve: 2.4 },
  ] },
  bastone: { gain: 0.38, vary: 0.08, layers: [
    { wave: 'noise', ms: 200, hz: [350, 1900, 450], attack: 80, curve: 1.2 },
    { wave: 'triangle', ms: 190, hz: [170, 290, 130], gain: 0.4, attack: 60, curve: 1.4 },
  ] },
  pugno: { gain: 0.42, vary: 0.07, layers: [
    { wave: 'noise', ms: 180, hz: [300, 1500, 260], attack: 55, curve: 1.3 },
    { wave: 'triangle', ms: 200, hz: [120, 210, 85], gain: 0.7, attack: 30, curve: 1.6 },
    ...crackle([50, 85, 130], 32, 1500, 0.4), // Schegge di pietra
  ] },
  spallata: { gain: 0.48, vary: 0.06, layers: [
    { wave: 'noise', ms: 300, hz: [180, 1000, 220], attack: 130, curve: 1.1 },
    { wave: 'triangle', ms: 300, hz: [80, 170, 70], gain: 0.8, attack: 90, curve: 1.3 },
    { wave: 'saw', ms: 260, hz: [90, 150, 75], gain: 0.25, attack: 90, curve: 1.6 },
  ] },
  forbici: { gain: 0.36, vary: 0.06, layers: [
    { wave: 'noise', ms: 90, hz: [2200, 5500], gain: 0.45, attack: 60, curve: 0.8 },
    { wave: 'noise', at: 90, ms: 45, hz: 8000, gain: 0.9, curve: 2.5 },
    { wave: 'pulse25', at: 90, ms: 70, hz: [1700, 1150], gain: 0.4, curve: 2.6 },
    { wave: 'triangle', at: 92, ms: 200, hz: 2100, gain: 0.25, curve: 2.6 },
  ] },
  pentola: { gain: 0.42, vary: 0.09, layers: [
    { wave: 'noise', ms: 25, hz: 5000, gain: 0.6, curve: 2.5 },
    // Tre altezze che non vanno d'accordo: latta.
    { wave: 'triangle', ms: 480, hz: [415, 405], gain: 0.8, curve: 2.4, tremolo: [0.35, 19] },
    { wave: 'sine', ms: 400, hz: 1093, gain: 0.45, curve: 2.6 },
    { wave: 'sine', ms: 280, hz: 1747, gain: 0.25, curve: 2.8 },
  ] },

  // Voci e creature
  grido: { gain: 0.5, vary: 0.05, layers: [
    { wave: 'saw', ms: 580, hz: [300, 560, 620, 430], attack: 25, curve: 0.8, vibrato: [0.5, 8] },
    { wave: 'pulse25', ms: 560, hz: [303, 566, 626, 434], gain: 0.4, attack: 30, curve: 0.9, vibrato: [0.6, 7] },
    { wave: 'noise', ms: 480, hz: [900, 3000, 1500], gain: 0.4, attack: 40, curve: 1.1 },
  ] },
  ruggito: { gain: 0.62, vary: 0.06, layers: [
    { wave: 'saw', ms: 800, hz: [95, 180, 150, 70], attack: 60, curve: 0.9, tremolo: [0.55, 29], vibrato: [0.7, 13] },
    { wave: 'pulse25', ms: 760, hz: [143, 268, 222, 104], gain: 0.4, attack: 70, curve: 1, tremolo: [0.5, 23] },
    { wave: 'noise', ms: 800, hz: [350, 1700, 900, 250], gain: 0.75, attack: 70, curve: 1.1, tremolo: [0.4, 29] },
  ] },
  sussurro: { gain: 0.32, vary: 0.08, layers: [
    ...[0, 85, 150, 250, 330].map((at, i): Layer => ({ wave: 'noise', at, ms: 105, hz: [[2600, 1500], [4200, 2400], [1700, 3000]][i % 3]!, gain: 0.9 - i * 0.1, attack: 25, curve: 1.2 })),
    { wave: 'sine', ms: 460, hz: [233, 220, 247, 208], gain: 0.28, attack: 80, vibrato: [0.6, 9] },
  ] },
  lamento: { gain: 0.36, vary: 0.05, layers: [
    ...voice(0, 620, [350, 400, 310, 240]),
    { wave: 'sine', at: 40, ms: 600, hz: [355, 405, 314, 236], gain: 0.5, attack: 80, vibrato: [0.6, 5] },
  ] },
  risata: { gain: 0.38, vary: 0.07, layers: [0, 95, 190, 285, 395].flatMap((at, i) => voice(at, i === 4 ? 150 : 80, [[520, 430], [560, 450], [520, 410], [470, 370], [430, 290]][i]!, 1 - i * 0.1)) },
  // Fischietto con la pallina, poi due sillabe che non ammettono repliche.
  ordine: { gain: 0.36, vary: 0.04, layers: [
    { wave: 'triangle', ms: 260, hz: [1750, 2050, 2000], gain: 0.6, attack: 12, curve: 0.6, vibrato: [1, 28], tremolo: [0.4, 28] },
    { wave: 'noise', ms: 240, hz: 3500, gain: 0.14, attack: 12 },
    ...voice(300, 90, [210, 190], 0.9), ...voice(410, 170, [260, 165]),
  ] },
  // Borbottio sempre sulla stessa nota, che cade alla fine: va bene per chi prega e per chi predica.
  preghiera: { gain: 0.34, vary: 0.05, layers: [[0, 80, 196], [90, 65, 196], [165, 80, 220], [255, 65, 196], [330, 180, 175]].flatMap(([at, ms, hz]) => voice(at!, ms!, [hz!, hz! * 0.94])) },
  morso: { gain: 0.46, vary: 0.08, layers: [
    { wave: 'saw', ms: 80, hz: [140, 230], gain: 0.35, attack: 20, curve: 0.7, tremolo: [0.5, 40] },
    { wave: 'noise', at: 75, ms: 60, hz: [4500, 1200], curve: 2.4 },
    { wave: 'triangle', at: 75, ms: 110, hz: [260, 85], gain: 0.9, curve: 2 },
    ...crackle([115, 145], 28, 2200, 0.4),
  ] },
  respiro: { gain: 0.3, vary: 0.06, layers: [
    { wave: 'noise', ms: 380, hz: [350, 900, 2400], attack: 240, curve: 0.6 },
    { wave: 'triangle', ms: 340, hz: [75, 120], gain: 0.3, attack: 200, curve: 0.8 },
  ] },
  soffio: { gain: 0.62, vary: 0.05, layers: [
    { wave: 'noise', ms: 1150, hz: [600, 2600, 1700, 900, 350], attack: 70, curve: 0.9, tremolo: [0.3, 17] },
    { wave: 'noise', ms: 1100, hz: [200, 420, 180], gain: 0.6, attack: 110, curve: 0.9 },
    { wave: 'saw', ms: 1000, hz: [70, 115, 90, 55], gain: 0.45, attack: 80, curve: 1, tremolo: [0.5, 24] },
    // Il miasma ribolle.
    ...[180, 330, 450, 620, 760].map((at, i): Layer => ({ wave: 'sine', at, ms: 90, hz: [210 + i * 25, 430 + i * 30], gain: 0.28, attack: 10 })),
  ] },
  ali: { gain: 0.52, vary: 0.08, layers: [
    { wave: 'noise', ms: 380, hz: [220, 1300, 300], attack: 90, curve: 1.3 },
    { wave: 'triangle', ms: 280, hz: [115, 60], gain: 0.7, attack: 50, curve: 1.6 },
    { wave: 'noise', at: 60, ms: 50, hz: 2600, gain: 0.35, curve: 2.2 },
  ] },
  coda: { gain: 0.52, vary: 0.06, layers: [
    { wave: 'noise', ms: 420, hz: [250, 1600, 350], attack: 150, curve: 1.1 },
    { wave: 'saw', ms: 380, hz: [70, 135, 60], gain: 0.35, attack: 120, curve: 1.3 },
    { wave: 'noise', at: 40, ms: 360, hz: 260, gain: 0.5, attack: 60, tremolo: [0.7, 26] }, // Scaglie sul terreno
  ] },

  // Fuoco e magia
  fiamma: { gain: 0.42, vary: 0.08, layers: [
    { wave: 'noise', ms: 420, hz: [500, 2800, 1300, 500], attack: 35, curve: 1.2, tremolo: [0.35, 21] },
    { wave: 'triangle', ms: 300, hz: [95, 190, 90], gain: 0.5, attack: 25, curve: 1.5 },
    ...crackle([110, 170, 260, 330], 18, 6000, 0.4),
  ] },
  esplosione: { gain: 0.62, vary: 0.07, layers: [
    { wave: 'noise', ms: 60, hz: 9000, gain: 0.8, curve: 2.2 },
    { wave: 'noise', ms: 680, hz: [3200, 700, 220], curve: 1.9 },
    { wave: 'sine', ms: 420, hz: [190, 75, 48], curve: 1.6 },
    { wave: 'triangle', ms: 260, hz: [240, 95], gain: 0.5, curve: 2 },
  ] },
  ombra: { gain: 0.42, vary: 0.05, layers: [
    { wave: 'saw', ms: 650, hz: [150, 104, 78], gain: 0.5, attack: 160, curve: 0.9, vibrato: [0.4, 5] },
    { wave: 'triangle', ms: 680, hz: [212, 147, 110], gain: 0.6, attack: 180, curve: 0.9, vibrato: [0.4, 4] }, // Quarta eccedente: inquieta
    { wave: 'noise', ms: 620, hz: [250, 600, 200], gain: 0.4, attack: 220, curve: 0.9 },
  ] },
  magia: { gain: 0.32, vary: 0.04, layers: [
    ...[440, 659, 880, 1319].map((hz, i): Layer => ({ wave: 'bell', at: i * 60, ms: 420, hz, gain: 0.8 - i * 0.12, curve: 1.8 })),
    { wave: 'triangle', ms: 480, hz: [220, 330], gain: 0.3, attack: 90, vibrato: [0.3, 7] },
    { wave: 'noise', ms: 380, hz: [1500, 4500], gain: 0.12, attack: 120 },
  ] },

  // Piante, terra e veleni
  radici: { gain: 0.44, vary: 0.07, layers: [
    { wave: 'noise', ms: 420, hz: [220, 700, 260], gain: 0.7, attack: 40, tremolo: [0.5, 18] },
    { wave: 'saw', ms: 400, hz: [65, 95, 130], gain: 0.4, attack: 40, curve: 0.9, tremolo: [0.8, 31] }, // Legno che geme
    ...crackle([40, 130, 210, 300], 38, 1300, 0.7),
  ] },
  spine: { gain: 0.38, vary: 0.08, layers: [
    ...crackle([0, 45, 80, 140, 185, 250, 310], 30, 3000, 0.9),
    { wave: 'saw', ms: 330, hz: [120, 170, 145], gain: 0.25, attack: 30, tremolo: [0.8, 34] },
  ] },
  foglie: { gain: 0.28, vary: 0.09, layers: [
    { wave: 'noise', ms: 340, hz: [2200, 4200, 2400], attack: 60, curve: 1.2, tremolo: [0.75, 23] },
    ...crackle([60, 150, 230], 45, 3200, 0.35),
  ] },
  linfa: { gain: 0.36, vary: 0.07, layers: [
    ...[0, 85, 160, 250].map((at, i): Layer => ({ wave: 'sine', at, ms: 110, hz: [190 + i * 45, 420 + i * 60], gain: 0.9, attack: 10, curve: 1.6 })),
    { wave: 'noise', ms: 340, hz: [500, 900], gain: 0.2, attack: 50, tremolo: [0.8, 12] },
  ] },
  terra: { gain: 0.46, vary: 0.07, layers: [
    { wave: 'noise', ms: 430, hz: [260, 420, 200], attack: 35, curve: 1.2, tremolo: [0.55, 20] },
    { wave: 'triangle', ms: 400, hz: [85, 110, 70], gain: 0.7, attack: 25, curve: 1.3, tremolo: [0.4, 20] },
    ...crackle([60, 160, 270], 35, 1500, 0.4),
  ] },
  spore: { gain: 0.34, vary: 0.08, layers: [
    { wave: 'noise', ms: 330, hz: [2600, 1300, 600], attack: 22, curve: 1.5 },
    { wave: 'sine', ms: 130, hz: [260, 130], gain: 0.55, attack: 6, curve: 1.8 },
  ] },
  fiala: { gain: 0.38, vary: 0.07, layers: [
    { wave: 'noise', ms: 50, hz: 9000, gain: 0.8, curve: 2.4 },
    ...[1980, 2640, 1560, 2230].map((hz, i): Layer => ({ wave: 'bell', at: i * 26, ms: 130, hz, gain: 0.35, curve: 2.6 })),
    { wave: 'noise', at: 50, ms: 340, hz: [2400, 900], gain: 0.4, attack: 50, curve: 1.4 }, // Fumo che sfrigola
    { wave: 'sine', at: 130, ms: 100, hz: [220, 400], gain: 0.3, attack: 10 },
  ] },
  ragnatela: { gain: 0.34, vary: 0.07, layers: [
    { wave: 'noise', ms: 150, hz: [3800, 1000], attack: 12, curve: 1.8 },
    { wave: 'triangle', at: 30, ms: 260, hz: [620, 260, 380, 210], gain: 0.5, attack: 10, vibrato: [1.2, 22] }, // Elastica
    { wave: 'noise', at: 110, ms: 170, hz: 900, gain: 0.45, attack: 20, tremolo: [0.8, 36] },
  ] },

  // Gesti e oggetti
  scatto: { gain: 0.28, vary: 0.1, layers: [
    { wave: 'noise', ms: 160, hz: [500, 2300, 900], attack: 45, curve: 1.4 },
    { wave: 'triangle', ms: 90, hz: [150, 80], gain: 0.5, curve: 2 },
  ] },
  furto: { gain: 0.34, vary: 0.06, layers: [
    { wave: 'noise', ms: 90, hz: [1800, 3600], gain: 0.5, attack: 25 },
    { wave: 'triangle', ms: 110, hz: [380, 820], gain: 0.5, attack: 8, curve: 1.2 },
    ...[1480, 1980, 1760].map((hz, i): Layer => ({ wave: 'bell', at: 90 + i * 48, ms: 170, hz, gain: 0.5, curve: 2.4 })), // Monete
  ] },
  nascosto: { gain: 0.3, vary: 0.07, layers: [
    { wave: 'noise', ms: 280, hz: [2400, 700, 300], attack: 25, curve: 1.3 },
    { wave: 'triangle', ms: 240, hz: [520, 300, 170], gain: 0.4, attack: 15, curve: 1.4 },
  ] },
  ossa: { gain: 0.38, vary: 0.08, layers: [0, 60, 105, 180, 225, 310].flatMap((at, i): Layer[] => [
    { wave: 'triangle', at, ms: 60, hz: [[760, 700], [980, 900], [640, 590]][i % 3]!, gain: 0.9 - i * 0.08, curve: 2.6 },
    { wave: 'noise', at, ms: 14, hz: 3500, gain: 0.4, curve: 2 },
  ]) },
  stoffa: { gain: 0.3, vary: 0.08, layers: [
    { wave: 'noise', ms: 280, hz: [900, 3000, 1300], attack: 90, curve: 1.2, tremolo: [0.3, 15] },
    { wave: 'noise', at: 170, ms: 70, hz: 1300, gain: 0.7, curve: 2 },
  ] },
  pipa: { gain: 0.26, vary: 0.08, layers: [
    { wave: 'noise', ms: 180, hz: [700, 1700], gain: 0.45, attack: 110, curve: 0.7 },
    ...crackle([60, 110, 150], 16, 4000, 0.35),
    { wave: 'noise', at: 230, ms: 330, hz: [1300, 450], gain: 0.7, attack: 50, curve: 1.4 },
    { wave: 'sine', at: 225, ms: 60, hz: [190, 320], gain: 0.4, curve: 2 }, // Le labbra lasciano il bocchino
  ] },
  libro: { gain: 0.55, vary: 0.05, layers: [
    { wave: 'noise', ms: 45, hz: 5000, gain: 0.8, curve: 2.4 },
    { wave: 'noise', ms: 260, hz: [1300, 300], gain: 0.8, curve: 2.2 },
    { wave: 'triangle', ms: 280, hz: [210, 85, 62], curve: 1.8 },
    { wave: 'noise', at: 110, ms: 300, hz: [2600, 1500], gain: 0.22, attack: 40, tremolo: [0.7, 22] }, // Pagine che ricadono
  ] },
};

/** Cosa si sente durante ogni mossa: millisecondi dall'inizio dell'animazione e suono. Il colpo a segno non c'è: lo mette la battaglia al contatto. */
export const MOVE_CUES: Readonly<Record<string, readonly (readonly [ms: number, sound: SoundId])[]>> = {
  // Ludo
  'Lama Curva': [[0, 'scatto'], [120, 'lama']],
  'Freccia dal Nulla': [[0, 'arco'], [30, 'freccia']],
  'Dietro il Muretto': [[0, 'terra'], [260, 'nascosto']],
  'Dove Fa Male': [[0, 'nascosto'], [260, 'scatto'], [380, 'freccia']],
  'Colpo Basso': [[0, 'nascosto'], [240, 'lama'], [420, 'lama']],
  Contropiede: [[0, 'scatto'], [80, 'lama']],
  // Sigrid
  'Pugno di Pietra': [[0, 'scatto'], [120, 'pugno']],
  "Colpo d'Artiglio": [[0, 'scatto'], [140, 'fendente']],
  'Grido alle Stelle': [[0, 'grido'], [410, 'magia']],
  'Spallata del Menhir': [[0, 'terra'], [250, 'spallata']],
  // La madre, il padre, la vecchia.
  'Il Sangue Chiama': [[0, 'sussurro'], [240, 'fendente'], [600, 'spallata'], [930, 'magia']],
  // Axel
  'Dardo Infuocato': [[0, 'fiamma']],
  'Vortice di Brace': [[0, 'fiamma'], [220, 'fiamma']],
  'Urlo Rovente': [[0, 'ombra'], [160, 'ruggito']],
  'Sangue di Drago': [[0, 'fiamma'], [200, 'ali'], [520, 'ali'], [620, 'ruggito']],
  // Esau
  'Sussurro Viola': [[0, 'sussurro']],
  "Mano dall'Altrove": [[0, 'terra'], [110, 'ombra']],
  'Patto Scomodo': [[0, 'magia'], [380, 'arco']],
  'Quello Dietro di Me': [[0, 'ombra'], [440, 'respiro'], [800, 'sussurro']],
  // Cultisti, bestie e gente del paese
  Rotolata: [[90, 'scatto'], [280, 'terra']],
  Falcetto: [[0, 'scatto'], [110, 'lama']],
  Coltellino: [[120, 'lama']],
  Falce: [[40, 'fendente']],
  'Zampata Svogliata': [[70, 'fendente']],
  'Artigliata Offesa': [[0, 'scatto'], [80, 'fendente']],
  Picconata: [[120, 'scatto'], [290, 'fendente']],
  'Filone Raffermo': [[80, 'bastone']],
  Badilata: [[80, 'bastone']],
  'Badilata Memorabile': [[80, 'bastone'], [190, 'pagina']],
  'Mazza Chiodata': [[50, 'spallata']],
  Fervore: [[0, 'respiro'], [260, 'grido']],
  'Senza Voce': [[0, 'respiro']],
  Bastonata: [[80, 'bastone']],
  'Bastone di Comando': [[80, 'bastone']],
  Carica: [[0, 'scatto'], [320, 'terra'], [400, 'spallata']],
  Riposo: [[0, 'pipa'], [520, 'pipa']],
  'Ordine: Guardia': [[0, 'ordine'], [340, 'guardia']],
  'Ordine: Carica': [[0, 'ordine'], [510, 'scatto']],
  'Ordine: Riposo': [[0, 'ordine']],
  'Rovi Spezzati': [[0, 'spine'], [200, 'foglie']],
  'Rovi in Fiamme': [[0, 'fiamma'], [60, 'spine']],
  Rifiorisce: [[180, 'magia'], [590, 'radici'], [760, 'foglie']],
  'Rovi Vivi': [[0, 'linfa']],
  Forbicioni: [[0, 'scatto'], [200, 'forbici']],
  "Cambio d'Abito": [[0, 'stoffa'], [380, 'forbici'], [730, 'stoffa']],
  Morso: [[0, 'scatto'], [210, 'morso']],
  'Mira con Calma': [[0, 'respiro'], [780, 'cursore']],
  Dardo: [[0, 'balestra'], [20, 'freccia']],
  'Dardo Mirato': [[130, 'balestra'], [145, 'freccia']],
  Frustata: [[0, 'foglie'], [130, 'lama']],
  'Sorso di Linfa': [[0, 'radici'], [120, 'linfa']],
  Sbuffo: [[0, 'spore']],
  'Fiala Torbida': [[0, 'scatto'], [420, 'fiala']],
  'Doppia Dose': [[0, 'veleno'], [180, 'linfa']],
  'Morsa di Radici': [[0, 'terra'], [220, 'radici']],
  'Abbraccio di Rovi': [[0, 'terra'], [220, 'spine'], [320, 'foglie']],
  'Tela Vischiosa': [[0, 'scatto'], [310, 'ragnatela']],
  // L'aureola compare, poi cade in testa a qualcuno.
  'Preghiera Sbagliata': [[0, 'preghiera'], [490, 'magia'], [1080, 'pentola']],
  'Preghiera Riuscita': [[0, 'preghiera'], [490, 'magia'], [1340, 'pentola']],
  Sermone: [[0, 'pagina'], [30, 'preghiera']],
  'Sermone, pagina 2': [[0, 'pagina'], [30, 'preghiera'], [400, 'pagina']],
  'Sermone, la parte bella': [[0, 'ombra'], [30, 'preghiera'], [440, 'pagina'], [540, 'preghiera']],
  'Filo Perso': [[0, 'pagina'], [220, 'pagina'], [400, 'lamento']],
  'Da Capo': [[0, 'magia'], [340, 'pagina']],
  // Goblin
  Mazzata: [[50, 'spallata']],
  Accettata: [[60, 'fendente']],
  'Pentola Caduta': [[0, 'pentola'], [540, 'pentola'], [720, 'pentola']],
  'Nun Ce Simmo': [[180, 'magia'], [450, 'nascosto'], [600, 'risata']],
  'Stammo Ccà': [[0, 'nascosto'], [240, 'risata']],
  // Bandecus
  'Colpo di Coda': [[0, 'respiro'], [230, 'coda']],
  "Colpo d'Ala": [[0, 'stoffa'], [290, 'ali'], [430, 'foglie']],
  'Soffio di Miasma': [[0, 'respiro'], [280, 'soffio']],
  'Chiude il Libro': [[0, 'respiro'], [415, 'libro']],
};
