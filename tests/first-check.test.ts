import { describe, expect, it } from 'vitest';
import { doer, SPECIALIST } from '../src/core/checks';
import { createSession, freeCaptive } from '../src/core/session';
import { CHECK_TALE } from '../src/data/narrator';
import { LOOT } from '../src/data/village';
import type { Line } from '../src/data/dialogues';
import { LOOT_SPOT } from '../src/scenes/map/search';
import type { MapContext } from '../src/scenes/map/context';
import { explainChecks } from '../src/scenes/map/firstCheck';

describe('la prima prova', () => {
  it('il Cantastorie spiega chi le affronta, una volta sola', async () => {
    const session = createSession('esau');
    const said: (readonly Line[])[] = [];
    const context = { session, talk: async (lines: readonly Line[]) => { said.push(lines); } };
    await explainChecks(context); await explainChecks(context);
    expect(said).toEqual([CHECK_TALE]);
  });

  it('frugando lo dice prima del tiro', async () => {
    const spot = Object.keys(LOOT).find((key) => /^\d+,\d+$/.test(key))!;
    const [x, y] = spot.split(',').map(Number);
    const seen: string[] = [];
    const context = { session: createSession('esau'), map: { id: 'mondo' }, rng: () => 0.6, talk: async (lines: readonly Line[]) => { seen.push(lines === CHECK_TALE ? 'spiega' : 'parla'); }, showRoll: async () => { seen.push('tiro'); return true; } };
    await LOOT_SPOT.run({ x: x!, y: y! }, context as unknown as MapContext);
    expect(seen.slice(0, 3)).toEqual(['spiega', 'parla', 'tiro']);
  });

  it('quello che dice è vero: nomina ogni specialista, e chi manca lo sostituisce chi guida, senza bonus', () => {
    const text = CHECK_TALE.map(([, line]) => line).join(' ').toLowerCase();
    for (const id of new Set(Object.values(SPECIALIST))) expect(text).toContain(id);
    const session = createSession('axel'); freeCaptive(session, 'ludo');
    expect(doer(session.party, 'abbattere')).toEqual({ hero: session.party[0], bonus: 0 });
  });
});
