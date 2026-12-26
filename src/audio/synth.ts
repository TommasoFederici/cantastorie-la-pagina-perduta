import { frequency, lengthOf, parse, stepSeconds, type Envelope, type Track, type Wave } from './score';

/** Trasforma brani ed effetti in campioni. Solo numeri: gira nel browser, in un worker e nei test. */
export const RATE = 32000;

/** Uno strato di un effetto sonoro. */
export interface Layer {
  wave: Wave;
  /** Quando comincia e quanto dura, in millisecondi. */
  at?: number;
  ms: number;
  /** Frequenza, o le tappe che attraversa a distanze uguali. Con `noise` è quanto è scuro il rumore: 200 cupo, 12000 pieno. */
  hz: number | readonly number[];
  /** Da 0 a 1, rispetto agli altri strati. */
  gain?: number;
  /** Millisecondi per arrivare al massimo. */
  attack?: number;
  /** Come si spegne: 1 in linea retta, 3 secco, 0.4 tiene fino in fondo. */
  curve?: number;
  vibrato?: readonly [depth: number, rate: number];
  /** Tremolio del volume: profondità da 0 a 1 e giri al secondo. */
  tremolo?: readonly [depth: number, rate: number];
}
export interface Sound {
  layers: readonly Layer[];
  /** Picco finale, da 0 a 1. */
  gain: number;
  /** Quanto cambia l'altezza a ogni ascolto: 0.1 è il 10%. */
  vary?: number;
}
export interface Rendered { left: Float32Array; right: Float32Array; /** In secondi. Senza, il brano finisce. */ loop?: { start: number; end: number } }

/** Toglie lo spigolo dell'onda quadra, che da solo suona falso. */
function blep(t: number, dt: number): number {
  if (t < dt) { const x = t / dt; return x + x - x * x - 1; }
  if (t > 1 - dt) { const x = (t - 1) / dt; return x * x + x + x + 1; }
  return 0;
}
const DUTY: Partial<Record<Wave, number>> = { pulse12: 0.125, pulse25: 0.25, pulse50: 0.5, pluck: 0.25 };

/** Un oscillatore: rende il campione dopo, alla frequenza data. */
function oscillator(wave: Wave): (hz: number) => number {
  let phase = 0; let low = 0; let seed = 0x2f6e2b1; let age = 0;
  const duty = DUTY[wave];
  if (wave === 'noise') return (hz) => {
    seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
    low += (1 - Math.exp((-2 * Math.PI * hz) / RATE)) * ((seed | 0) / 0x80000000 - low);
    return low;
  };
  return (hz) => {
    const dt = Math.min(0.45, hz / RATE);
    phase += dt;
    if (phase >= 1) phase -= 1;
    age += 1;
    if (duty) {
      let edge = phase - duty; if (edge < 0) edge += 1;
      const value = (phase < duty ? 1 : -1) + blep(phase, dt) - blep(edge, dt) + 1 - 2 * duty;
      return value * 0.5;
    }
    if (wave === 'saw') return (2 * phase - 1 - blep(phase, dt)) * 0.6;
    if (wave === 'triangle') return 1 - 4 * Math.abs(phase - 0.5);
    const angle = 2 * Math.PI * phase;
    if (wave === 'sine') return Math.sin(angle);
    // Lamella di carillon: gli armonici alti si spengono prima.
    const t = age / RATE;
    return Math.sin(angle) * 0.75 + Math.sin(angle * 3) * 0.2 * Math.exp(-t * 7) + Math.sin(angle * 5) * 0.12 * Math.exp(-t * 16);
  };
}

const SHAPES: Partial<Record<Wave, Required<Envelope>>> = {
  bell: { attack: 0.002, decay: 1.1, sustain: 0, release: 0.5 },
  pluck: { attack: 0.003, decay: 0.45, sustain: 0, release: 0.12 },
};
const SHAPE: Required<Envelope> = { attack: 0.006, decay: 0.12, sustain: 0.7, release: 0.06 };
/** Un accordo in arpeggio cambia nota così spesso. */
const ARP = Math.round(RATE / 42);
const DRUMS: Record<string, readonly Layer[]> = {
  k: [{ wave: 'sine', ms: 170, hz: [150, 62, 44], curve: 2 }, { wave: 'noise', ms: 12, hz: 3000, gain: 0.35 }],
  s: [{ wave: 'noise', ms: 130, hz: [9000, 4500], gain: 0.75, curve: 2.4 }, { wave: 'triangle', ms: 80, hz: [230, 160], gain: 0.5, curve: 2 }],
  h: [{ wave: 'noise', ms: 38, hz: 15000, gain: 0.35, curve: 2.5 }],
  o: [{ wave: 'noise', ms: 210, hz: 15000, gain: 0.33, curve: 2 }],
  t: [{ wave: 'sine', ms: 260, hz: [165, 98, 84], gain: 0.9, curve: 1.8 }, { wave: 'noise', ms: 25, hz: 1500, gain: 0.3 }],
  c: [{ wave: 'pulse50', ms: 35, hz: [900, 820], gain: 0.35, curve: 2.5 }],
};

/** Somma uno strato a `out`, a partire dal campione `from`. */
function paint(out: Float32Array, from: number, { wave, at = 0, ms, hz, gain = 1, attack = 1, curve = 1.5, vibrato, tremolo }: Layer, force = 1): void {
  const start = from + Math.round((at / 1000) * RATE); const count = Math.round((ms / 1000) * RATE);
  const stops = typeof hz === 'number' ? [hz] : hz;
  const osc = oscillator(wave); const rise = Math.max(1, (attack / 1000) * RATE);
  // Più scuro è il rumore, più è debole: si compensa.
  for (let i = 0; i < count && start + i < out.length; i += 1) {
    const t = i / count; const leg = t * (stops.length - 1); const k = Math.min(stops.length - 2, Math.floor(leg));
    let f = stops.length < 2 ? stops[0]! : stops[k]! * (stops[k + 1]! / stops[k]!) ** (leg - k);
    const makeup = wave === 'noise' ? Math.min(4, Math.sqrt(9000 / f)) : 1;
    if (vibrato) f *= 2 ** ((vibrato[0] * Math.sin((2 * Math.PI * vibrato[1] * i) / RATE)) / 12);
    const shake = tremolo ? 1 - tremolo[0] * (0.5 + 0.5 * Math.sin((2 * Math.PI * tremolo[1] * i) / RATE)) : 1;
    // Gli ultimi campioni vanno a zero comunque, o si sente uno scatto.
    out[start + i]! += osc(f) * makeup * gain * force * shake * Math.min(1, i / rise) * (1 - t) ** curve * Math.min(1, (count - i) / 64);
  }
}

const peakOf = (...parts: readonly Float32Array[]): number => { let peak = 0; for (const part of parts) for (const v of part) { const a = Math.abs(v); if (a > peak) peak = a; } return peak; };

export function renderSound({ layers, gain }: Sound): Float32Array {
  const out = new Float32Array(Math.ceil((Math.max(...layers.map(({ at = 0, ms }) => at + ms)) / 1000) * RATE) + 32);
  for (const layer of layers) paint(out, 0, layer);
  const scale = gain / (peakOf(out) || 1);
  for (let i = 0; i < out.length; i += 1) out[i]! *= scale;
  return out;
}

/** Volume medio a cui si portano tutti i brani, e picco oltre il quale si schiaccia. */
const LOUDNESS = 0.11; const CEILING = 0.89;

export function renderTrack(track: Track): Rendered {
  const step = stepSeconds(track.bpm) * RATE;
  const body = Math.round(lengthOf(track) * step);
  // Alla fine le code si spengono; in un ciclo invece rientrano dove si ricomincia.
  const size = track.once ? body + Math.round(1.6 * RATE) : body;
  const back = track.once ? 0 : Math.round((track.loopFrom ?? 0) * track.bar * step);
  const left = new Float32Array(size); const right = new Float32Array(size);
  const wrap = (i: number): number => (i < size ? i : track.once ? -1 : back + ((i - back) % (size - back)));

  for (const voice of track.voices) {
    const { wave, gain, pan = 0, gate = 0.92, vibrato, arp } = voice;
    const toLeft = gain * Math.cos(((pan + 1) * Math.PI) / 4); const toRight = gain * Math.sin(((pan + 1) * Math.PI) / 4);
    const { notes } = parse(voice, track.bar);
    if (wave === 'drums') {
      const kit = new Map<string, Float32Array>();
      for (const { at, drum, force } of notes) {
        let hit = kit.get(drum!);
        if (!hit) { hit = new Float32Array(Math.ceil(RATE * 0.3)); for (const layer of DRUMS[drum!]!) paint(hit, 0, layer); kit.set(drum!, hit); }
        const from = Math.round(at * step);
        for (let i = 0; i < hit.length; i += 1) { const j = wrap(from + i); if (j < 0) break; left[j]! += hit[i]! * force * toLeft; right[j]! += hit[i]! * force * toRight; }
      }
      continue;
    }
    const shape = { ...(SHAPES[wave] ?? SHAPE), ...Object.fromEntries((['attack', 'decay', 'sustain', 'release'] as const).filter((key) => voice[key] !== undefined).map((key) => [key, voice[key]])) } as Required<Envelope>;
    for (const { at, length, pitches, force } of notes) {
      const from = Math.round(at * step); const held = Math.round(length * step * gate); const count = held + Math.round(shape.release * RATE);
      const parts = arp ? [pitches] : pitches.map((one) => [one]);
      // Un accordo non deve suonare più forte di una nota sola.
      const share = force / Math.sqrt(parts.length);
      for (const part of parts) {
        const osc = oscillator(wave); const tones = part.map(frequency); let hz = tones[0]!;
        for (let i = 0; i < count; i += 1) {
          const j = wrap(from + i);
          if (j < 0) break;
          const t = i / RATE;
          if (i % 32 === 0) {
            hz = tones[Math.floor(i / ARP) % tones.length]!;
            if (vibrato && t > vibrato[2]) hz *= 2 ** ((vibrato[0] * Math.min(1, (t - vibrato[2]) * 4) * Math.sin(2 * Math.PI * vibrato[1] * (t - vibrato[2]))) / 12);
          }
          const level = t < shape.attack ? t / shape.attack : shape.sustain + (1 - shape.sustain) * Math.exp((-4 * (t - shape.attack)) / Math.max(0.001, shape.decay));
          const fade = i < held ? 1 : 1 - (i - held) / (count - held);
          const value = osc(hz) * level * fade * share;
          left[j]! += value * toLeft; right[j]! += value * toRight;
        }
      }
    }
  }
  if (track.echo) {
    const [steps, strength] = track.echo;
    const delay = Math.round(steps * step);
    // Tre ripetizioni, che si scambiano di lato.
    const dry = [left.slice(), right.slice()] as const;
    for (let n = 1; n <= 3; n += 1) {
      const g = strength ** n; const [a, b] = n % 2 ? [dry[1], dry[0]] : dry;
      for (let i = 0; i < size; i += 1) { const j = wrap(i + delay * n); if (j < 0) break; left[j]! += a[i]! * g; right[j]! += b[i]! * g; }
    }
  }
  let sum = 0;
  for (let i = 0; i < size; i += 1) sum += left[i]! ** 2 + right[i]! ** 2;
  const scale = (LOUDNESS * (track.gain ?? 1)) / (Math.sqrt(sum / (size * 2)) || 1);
  for (const side of [left, right]) for (let i = 0; i < size; i += 1) {
    const v = side[i]! * scale; const a = Math.abs(v);
    side[i] = a < 0.6 ? v : Math.sign(v) * (0.6 + (CEILING - 0.6) * Math.tanh((a - 0.6) / (CEILING - 0.6)));
  }
  return { left, right, ...(!track.once && { loop: { start: back / RATE, end: size / RATE } }) };
}
