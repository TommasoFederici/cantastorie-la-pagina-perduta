import { describe, expect, it } from 'vitest';
import { createSession } from '../src/core/session';
import { TRACKS } from '../src/audio/library';
import { lengthOf } from '../src/audio/score';
import { FIRE } from '../src/scenes/map/camp';
import type { MapContext } from '../src/scenes/map/context';

describe('riposo al falò', () => {
  it('si dorme a schermo nero, e i PF tornano prima che torni la luce', async () => {
    const seen: string[] = []; let dark = false;
    const context = {
      session: createSession('esau'), map: { id: 'mondo' },
      director: { pause: async () => {}, fadeOut: async () => { dark = true; }, fadeIn: async () => { dark = false; } },
      restoreAll: () => { seen.push(`ristoro ${dark}`); },
      talk: async (lines: [string, string][]) => { for (const [who] of lines) seen.push(`${who || 'riga'} ${dark}`); },
    };
    await FIRE.run({ x: 1, y: 1 }, context as unknown as MapContext);
    expect(seen).toEqual(['ristoro true', 'Cantastorie true', 'riga false']);
    expect(dark).toBe(false);
  });
});

describe('dalla locanda alla scelta dell\'eroe', () => {
  it('i due brani vanno di pari passo: si cambia a metà senza perdere il segno', () => {
    const { locanda, scelta } = TRACKS;
    expect([scelta.bpm, scelta.bar, lengthOf(scelta)]).toEqual([locanda.bpm, locanda.bar, lengthOf(locanda)]);
  });
});
