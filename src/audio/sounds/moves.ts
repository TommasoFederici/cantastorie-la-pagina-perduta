import type { SoundId } from '../ids';
import type { Sound } from '../synth';

export const MOVE_SOUND_LIST: Partial<Record<SoundId, Sound>> = {};
/** Cosa si sente durante ogni mossa: millisecondi dall'inizio dell'animazione e suono. Il colpo a segno non c'è: lo mette la battaglia al contatto. */
export const MOVE_CUES: Readonly<Record<string, readonly (readonly [ms: number, sound: SoundId])[]>> = {};
