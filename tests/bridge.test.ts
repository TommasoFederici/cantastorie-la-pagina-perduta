import { describe, expect, it, vi } from 'vitest';
import { trackAt } from '../src/audio/cues';
import type { Cell } from '../src/core/grid';
import { decodeSave, encodeSave, WORLD } from '../src/core/save';
import { createSession, freeCaptive, type Session } from '../src/core/session';
import { BRIDGE_END, CROSSINGS } from '../src/data/bridge';
import { CAMP_MAP } from '../src/data/camp';
import type { Line } from '../src/data/dialogues';
import { canStand, mapById } from '../src/data/maps';
import { TRAIL } from '../src/data/trail';
import { CAMP_OFFSET, START, WORLD_MAP } from '../src/data/world';
import { placeName, zoneAt } from '../src/data/zones';
import { TEXT_GLYPHS } from '../src/ui/glyphs';
import { bridgeStep } from '../src/scenes/map/bridge';
import type { MapContext } from '../src/scenes/map/context';
import { cellOf, gridsOf, placeKey, walk } from './walk';

const DRAWN = new Set([...TEXT_GLYPHS.trim().split('\n').map((line) => line.trim().split(' ')[0]!), ...' àèéìòùÀÈÉÌÒÙ']);
const [ALONE, GROUP] = [CROSSINGS.map(({ alone }) => alone), CROSSINGS.map(({ group }) => group)];
const solo = () => createSession('ludo');
const four = () => { const session = solo(); for (const id of [...session.captives]) freeCaptive(session, id); return session; };

/** Un passo oltre il ponte: dove si torna, e cosa si sente. */
async function cross(session: Session, x = START.x) {
  const order: string[] = [];
  const travel = vi.fn(async () => { order.push('viaggio'); });
  const talk = vi.fn(async (_lines: readonly Line[]) => { order.push('battuta'); });
  await bridgeStep({ x, y: BRIDGE_END }, { session, travel, talk, map: mapById(WORLD) } as unknown as MapContext)!();
  return { travel, order, said: talk.mock.calls.flatMap(([lines]) => lines) };
}

describe('il ponte del prologo', () => {
  it('si raggiunge dalla partenza anche da soli, e la strada comincia nella prima inquadratura', () => {
    const seen = walk(gridsOf(), { cell: START });
    for (const x of [START.x, START.x + 1]) expect(seen.has(placeKey({ cell: { x, y: BRIDGE_END } }))).toBe(true);
    // Lo schermo è alto dieci caselle: sotto chi guida se ne vedono quattro intere.
    const world = gridsOf().get(WORLD)!;
    for (let y = START.y + 1; y <= START.y + 4; y += 1) expect(['path', 'bridge'], `riga ${y}`).toContain(world.at({ x: START.x, y }));
    expect(world.at({ x: START.x, y: START.y + 3 })).toBe('bridge');
  });
  it('ogni casella oltre il ponte riporta indietro, quelle prima no', () => {
    const at = (cell: Cell, map = WORLD) => bridgeStep(cell, { session: solo(), map: mapById(map) } as unknown as MapContext);
    for (const key of walk(gridsOf(), { cell: START })) if (key.startsWith(`${WORLD}:`)) expect(!!at(cellOf(key)), key).toBe(cellOf(key).y >= BRIDGE_END);
    expect(at({ x: 5, y: BRIDGE_END }, TRAIL.id)).toBeUndefined();
  });
  it('si rientra in fondo allo stesso ponte, dalla stessa parte, rivolti verso il campo', async () => {
    const world = gridsOf().get(WORLD)!;
    for (const x of [START.x, START.x + 1]) {
      const cell = { x, y: BRIDGE_END - 1 };
      const { travel, order } = await cross(solo(), x);
      expect(travel).toHaveBeenCalledExactlyOnceWith({ map: WORLD, cell, facing: 'up' });
      expect(order).toEqual(['viaggio', 'battuta']);
      expect(world.at(cell)).toBe('bridge');
      expect(bridgeStep(cell, { session: solo(), map: mapById(WORLD) } as unknown as MapContext)).toBeUndefined();
    }
  });
  it.each([['da solo', solo, ALONE], ['in gruppo', four, GROUP]] as const)('%s: tre battute, una volta l\'una, poi silenzio', async (_name, start, lines) => {
    const session = start();
    for (const line of lines) expect((await cross(session)).said).toEqual([line]);
    for (let i = 0; i < 2; i += 1) { const { said, travel } = await cross(session); expect(said).toEqual([]); expect(travel).toHaveBeenCalledOnce(); }
  });
  it('dopo una ricarica le battute già dette non tornano, e chi intanto ha trovato compagni sente il plurale', async () => {
    const session = solo();
    await cross(session);
    const back = decodeSave(encodeSave({ session, at: START, facing: 'down', map: WORLD, respawnMap: WORLD, respawn: START, savedAt: 1 }))!.session;
    freeCaptive(back, back.captives[0]!);
    expect((await cross(back)).said).toEqual([GROUP[1]]);
    expect((await cross(back)).said).toEqual([GROUP[2]]);
    expect((await cross(back)).said).toEqual([]);
  });
  it('le battute stanno nel riquadro e usano solo lettere disegnate', () => {
    for (const [who, text] of [...ALONE, ...GROUP]) {
      expect(who).toBe('Cantastorie');
      expect(text.length).toBeLessThanOrEqual(150);
      for (const letter of text) expect(DRAWN.has(letter), letter).toBe(true);
    }
  });
  it('laggiù si è ancora al campo: nome, musica e livelli; e non c\'è erba alta', () => {
    for (let y = START.y; y < WORLD_MAP.length; y += 1) for (const x of [START.x, START.x + 1]) {
      expect([zoneAt({ x, y })?.id, placeName(WORLD, { x, y }), trackAt(WORLD, { x, y })]).toEqual(['campo', 'Campo della Congrega', 'campo']);
    }
    expect(CAMP_MAP.slice(48).join('')).not.toContain('"');
  });
  it('chi aveva salvato in fondo al campo può ancora starci', () => {
    const last = 'T...............T.....T................T';
    [...last].forEach((symbol, x) => { if (symbol === '.') expect(canStand(WORLD, { x: x + CAMP_OFFSET.x, y: 48 + CAMP_OFFSET.y }), `${x}`).toBe(true); });
  });
});
