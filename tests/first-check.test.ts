import { describe, expect, it } from 'vitest';
import { doer, SPECIALIST } from '../src/core/checks';
import { createSession, freeCaptive } from '../src/core/session';
import { EVENT_TALES } from '../src/data/narrator';
import { LOOT } from '../src/data/village';
import type { Line } from '../src/data/dialogues';
import { LOOT_SPOT } from '../src/scenes/map/search';
import type { MapContext } from '../src/scenes/map/context';

describe('la prima prova', () => {
  it('frugando lo dice prima del tiro', async () => {
    const spot = Object.keys(LOOT).find((key) => /^\d+,\d+$/.test(key))!;
    const [x, y] = spot.split(',').map(Number);
    const seen: string[] = [];
    const context = { session: createSession('esau'), map: { id: 'mondo' }, rng: () => 0.6, talk: async (lines: readonly Line[]) => { seen.push(lines === EVENT_TALES.prova ? 'spiega' : 'parla'); }, showRoll: async () => { seen.push('tiro'); return true; } };
    await LOOT_SPOT.run({ x: x!, y: y! }, context as unknown as MapContext);
    expect(seen.slice(0, 3)).toEqual(['spiega', 'parla', 'tiro']);
  });

  it('quello che dice è vero: nomina ogni specialista, e chi manca lo sostituisce chi guida, senza bonus', () => {
    const text = EVENT_TALES.prova.map(([, line]) => line).join(' ').toLowerCase();
    for (const id of new Set(Object.values(SPECIALIST))) expect(text).toContain(id);
    const session = createSession('axel'); freeCaptive(session, 'ludo');
    expect(doer(session.party, 'abbattere')).toEqual({ hero: session.party[0], bonus: 0 });
  });
});
