import type { SoundId, TrackId } from './ids';
import type { Track } from './score';
import { MOVE_SOUND_LIST } from './sounds/moves';
import { WORLD_SOUNDS } from './sounds/world';
import type { Sound } from './synth';
import { BATTLES } from './tracks/battles';
import { ENDINGS } from './tracks/endings';
import { VILLAGE } from './tracks/village';
import { WILDS } from './tracks/wilds';

/** Tutti i brani e tutti gli effetti. Che non ne manchi nessuno lo controlla `tests/audio.test.ts`. */
export const TRACKS = { ...VILLAGE, ...WILDS, ...BATTLES, ...ENDINGS } as Record<TrackId, Track>;
export const SOUND_BANK = { ...WORLD_SOUNDS, ...MOVE_SOUND_LIST } as Record<SoundId, Sound>;
