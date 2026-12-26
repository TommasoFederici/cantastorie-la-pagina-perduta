import { describe, expect, it, vi } from 'vitest';
import { WORLD } from '../src/core/save';
import { createSession } from '../src/core/session';
import { CAVE, WAKE } from '../src/data/cave';
import { CAVE_DEFEAT } from '../src/data/caveLines';
import type { Line } from '../src/data/dialogues';
import { mapById } from '../src/data/maps';
import { CAVE_FALL, EARLY_FALL, FALLS, ORTICA_WAKES, OUTDOOR_WAKE } from '../src/data/narrator';
import { ORTICA_DOOR, ORTICA_MAP } from '../src/data/world';
import type { MapContext } from '../src/scenes/map/context';
import { fall } from '../src/scenes/map/fall';

function standIn(map: string, metOrtica: boolean) {
  const session = { ...createSession('axel'), metOrtica };
  const steps: string[] = [];
  const said: (readonly Line[])[] = [];
  const context = {
    session, map: mapById(map), respawnMap: ORTICA_MAP, respawn: ORTICA_DOOR,
    director: { fadeOut: async () => { steps.push('nero'); }, fadeIn: async () => { steps.push('luce'); } },
    talk: async (lines: readonly Line[]) => { steps.push('parla'); said.push(lines); },
    restoreAll: () => { steps.push('cura'); }, arrive: vi.fn(() => { steps.push('arriva'); }),
  };
  return { context: context as unknown as MapContext, arrive: context.arrive, steps, said };
}

describe('risveglio dopo una sconfitta', () => {
  it('il Cantastorie parla al buio, poi ci si risveglia curati da Nonna Ortica', async () => {
    const { context, arrive, steps, said } = standIn(WORLD, true);
    await fall(context);
    expect(steps).toEqual(['nero', 'parla', 'cura', 'arriva', 'luce', 'parla']);
    expect(arrive).toHaveBeenCalledWith(ORTICA_MAP, ORTICA_DOOR);
    expect(said).toEqual([FALLS[0], [ORTICA_WAKES[0]]]);
  });
  it('le battute girano tutte prima di ripetersi, e nello stesso ordine', async () => {
    const { context, said } = standIn(WORLD, true);
    for (let i = 0; i < FALLS.length * 2; i += 1) await fall(context);
    expect(said.filter((_, i) => i % 2 === 0)).toEqual([...FALLS, ...FALLS]);
    expect(said.filter((_, i) => i % 2 === 1).flat()).toEqual([...ORTICA_WAKES, ...ORTICA_WAKES]);
  });
  it('nel prologo ha la sua battuta la prima volta, e Ortica non c\'è ancora', async () => {
    const { context, said } = standIn(WORLD, false);
    await fall(context); await fall(context);
    expect(said).toEqual([EARLY_FALL, OUTDOOR_WAKE, FALLS[0], OUTDOOR_WAKE]);
  });
  it('nella caverna ci si risveglia in prigione, con Pastoperlupi', async () => {
    const { context, arrive, said } = standIn(CAVE.id, true);
    await fall(context); await fall(context);
    expect(arrive).toHaveBeenCalledWith(CAVE.id, WAKE);
    expect(said).toEqual([CAVE_FALL, CAVE_DEFEAT, FALLS[0], CAVE_DEFEAT]);
  });
});
