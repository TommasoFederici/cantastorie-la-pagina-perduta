/**
 * Come si scrive la musica: testo, una riga per battuta. Senza Phaser e senza browser.
 *
 * Una nota è `nome ottava`, con `#` o `b`: `a4`, `f#3`, `bb2`. `r` è una pausa, `-` prolunga la nota prima.
 * `:n` dà la durata in sedicesimi e vale finché non se ne scrive un'altra: `a4:4 c5 e5:8`.
 * `a3+c4+e4` è un accordo. In fondo alla nota `!` la accentua e `,` la fa piano: `a4!:4`.
 * `|` separa le battute: ognuna deve durare quanto dice `bar`, altrimenti è un errore.
 * Con `wave: 'drums'` le note sono k cassa, s rullante, h piatto chiuso, o piatto aperto, t tamburo, c legnetto.
 */
export type Wave = 'pulse12' | 'pulse25' | 'pulse50' | 'triangle' | 'saw' | 'sine' | 'bell' | 'pluck' | 'noise';
/** Attacco, calo e rilascio in secondi; `sustain` da 0 a 1. */
export interface Envelope { attack?: number; decay?: number; sustain?: number; release?: number }
export interface Voice extends Envelope {
  wave: Wave | 'drums';
  /** Da 0 a 1, rispetto alle altre voci. */
  gain: number;
  /** Da -1, sinistra, a 1, destra. */
  pan?: number;
  /** Parte della durata in cui la nota suona, da 0 a 1. */
  gate?: number;
  /** Semitoni, giri al secondo, secondi prima che cominci. */
  vibrato?: readonly [depth: number, rate: number, delay: number];
  /** Accordi suonati una nota alla volta, velocissime, come nei giochi di una volta. */
  arp?: boolean;
  /** Semitoni in più per tutta la voce. */
  transpose?: number;
  notes: string | readonly string[];
}
export interface Track {
  /** Quarti al minuto. */
  bpm: number;
  /** Sedicesimi in una battuta: 16 per i 4/4, 12 per i 3/4 e i 6/8. */
  bar: number;
  /** Battuta da cui si ricomincia, contando da 0: quelle prima sono l'introduzione. */
  loopFrom?: number;
  /** Si suona una volta sola. */
  once?: boolean;
  /** Eco: ritardo in sedicesimi e forza da 0 a 1. */
  echo?: readonly [steps: number, gain: number];
  /** Volume rispetto agli altri brani; di base 1. */
  gain?: number;
  voices: readonly Voice[];
}

/** `at` e `length` in sedicesimi. */
export interface Note { at: number; length: number; pitches: readonly number[]; drum?: string; force: number }

const STEPS: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
/** Numero MIDI: a4 è 69. */
export function pitch(name: string): number {
  const m = /^([a-g])(#|b)?([0-8])$/.exec(name);
  if (!m) throw new Error(`Nota sconosciuta: «${name}»`);
  return 12 * (Number(m[3]) + 1) + STEPS[m[1]!]! + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}
export const frequency = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

export function parse({ notes, wave, transpose = 0 }: Pick<Voice, 'notes' | 'wave' | 'transpose'>, bar: number): { notes: Note[]; length: number } {
  const text = typeof notes === 'string' ? notes : notes.join(' | ');
  const found: Note[] = [];
  let at = 0; let step = 4; let last: Note | undefined;
  text.split('|').map((part) => part.trim()).filter((part) => part).forEach((part, index) => {
    const start = at;
    for (const token of part.split(/\s+/)) {
      const m = /^([^:!,]+)([!,])?(?::(\d+(?:\.\d+)?))?$/.exec(token);
      if (!m) throw new Error(`Battuta ${index}: «${token}» non si legge`);
      const name = m[1]!;
      if (m[3]) step = Number(m[3]);
      if (!(step > 0)) throw new Error(`Battuta ${index}: durata nulla in «${token}»`);
      if (name === '-') { if (last) last.length += step; }
      else if (name === 'r') last = undefined;
      else {
        const force = m[2] === '!' ? 1.3 : m[2] === ',' ? 0.6 : 1;
        if (wave === 'drums' && !/^[kshotc]$/.test(name)) throw new Error(`Battuta ${index}: «${name}» non è un tamburo`);
        last = wave === 'drums' ? { at, length: step, pitches: [], drum: name, force } : { at, length: step, pitches: name.split('+').map((one) => pitch(one) + transpose), force };
        found.push(last);
      }
      at += step;
    }
    if (Math.abs(at - start - bar) > 1e-6) throw new Error(`Battuta ${index}: dura ${at - start} sedicesimi invece di ${bar}: ${part}`);
  });
  return { notes: found, length: at };
}

/** Durata in sedicesimi. Le voci devono finire insieme. */
export function lengthOf({ voices, bar }: Track): number {
  const lengths = voices.map((voice) => parse(voice, bar).length);
  if (new Set(lengths).size !== 1) throw new Error(`Le voci durano ${lengths.map((l) => l / bar).join(', ')} battute`);
  return lengths[0]!;
}
export const stepSeconds = (bpm: number): number => 15 / bpm;
