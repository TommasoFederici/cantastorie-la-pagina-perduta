import { vi } from 'vitest';
import { createSession } from '../src/core/session';
import { TRAINEES } from '../src/data/barracks';
import { drill, drilling } from '../src/scenes/map/barracks';
import type { Drilling, MapContext, Member } from '../src/scenes/map/context';

/** La caserma senza schermo. */
export function barracksTest(session = createSession('axel')) {
  const sprite = { setPosition() { return this; }, setDepth() { return this; }, setFrame() { return this; } } as unknown as Drilling['sprite'];
  const entry = { x: 6, y: 8 };
  const members = [{ from: entry, to: entry }] as Member[];
  const context = {
    session, members, trainees: TRAINEES.map(({ id }) => drilling(id, sprite)),
    talk: vi.fn(async () => {}), fight: vi.fn(), director: { pause: async () => {} },
  } as unknown as MapContext;
  const tick = (times = 1, halted = false) => { for (let i = 0; i < times; i += 1) drill(context, 40, halted); };
  return { context, members, tick };
}
