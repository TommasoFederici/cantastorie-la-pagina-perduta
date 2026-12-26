import { describe, expect, it } from 'vitest';
import { ENDING_TRACKS, FIGHT_TRACKS, JINGLES, PLACE_TRACKS, type TrackId } from '../src/audio/ids';
import { TRACKS } from '../src/audio/library';
import { lengthOf, stepSeconds } from '../src/audio/score';
import { renderTrack } from '../src/audio/synth';

/** Picco, oppure NaN se un campione non è un numero. */
const peak = (samples: Float32Array): number => { let top = 0; for (const v of samples) top = Math.max(top, Math.abs(v)); return top; };

describe('brani', () => {
  const all = [...PLACE_TRACKS, ...FIGHT_TRACKS, ...ENDING_TRACKS, ...JINGLES] as TrackId[];
  it.each(all)('%s esiste, si legge e suona', (id) => {
    const track = TRACKS[id];
    expect(track).toBeDefined();
    const seconds = lengthOf(track) * stepSeconds(track.bpm);
    const jingle = (JINGLES as readonly string[]).includes(id);
    expect(!!track.once).toBe(jingle);
    if (jingle) expect(seconds).toBeLessThan(7); else { expect(seconds).toBeGreaterThan(20); expect(seconds).toBeLessThan(120); }
    const { left, right } = renderTrack(track);
    for (const side of [left, right]) { expect(peak(side)).toBeGreaterThan(0.1); expect(peak(side)).toBeLessThanOrEqual(0.9); }
  }, 20000);
});
