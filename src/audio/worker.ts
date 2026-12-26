import type { SoundId, TrackId } from './ids';
import { SOUND_BANK, TRACKS } from './library';
import { renderSound, renderTrack, type Rendered } from './synth';

/** Calcola i suoni senza fermare il gioco. */
export type Request = { track: TrackId } | { sounds: true };
export type Reply = { track: TrackId; music: Rendered } | { sound: SoundId; samples: Float32Array };

const reply = (message: Reply, buffers: ArrayBufferLike[]): void => (self as unknown as Worker).postMessage(message, buffers as ArrayBuffer[]);

self.onmessage = ({ data }: MessageEvent<Request>) => {
  if ('track' in data) {
    const music = renderTrack(TRACKS[data.track]);
    reply({ track: data.track, music }, [music.left.buffer, music.right.buffer]);
  } else for (const [sound, recipe] of Object.entries(SOUND_BANK) as [SoundId, (typeof SOUND_BANK)[SoundId]][]) {
    const samples = renderSound(recipe);
    reply({ sound, samples }, [samples.buffer]);
  }
};
