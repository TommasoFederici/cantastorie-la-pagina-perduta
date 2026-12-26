import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { audio } from '../src/audio/player';
import { Grid, neighbour, type Cell } from '../src/core/grid';
import { WORLD } from '../src/core/save';
import { createSession } from '../src/core/session';
import { BOSS_IDS, BOSSES, type BossFate, type BossFates, type BossId } from '../src/data/bosses';
import { closeUp, GATE_LIGHTS, GATE_LIT_MS, type Shot } from '../src/data/cutscenes';
import type { Line } from '../src/data/dialogues';
import { mapById } from '../src/data/maps';
import { GATE } from '../src/data/village';
import { TILE } from '../src/art/world';
import { route } from '../src/scenes/map/bossScenes';
import { CHIEF } from '../src/scenes/map/chiefs';
import type { FightOptions, FilmOptions, MapContext } from '../src/scenes/map/context';

const calm = (reduced: boolean) => vi.stubGlobal('window', { matchMedia: () => ({ matches: reduced }) });
beforeEach(() => { calm(false); });
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

function picture(texture: string) {
  const image = {
    texture, frame: { name: 0 as number | string }, x: 0, y: 0, width: 22, height: 24, visible: true, shown: 24, gone: false,
    setFrame(name: number) { image.frame.name = name; return image; }, setTexture(key: string) { image.texture = key; return image; },
    setPosition(x: number, y: number) { image.x = x; image.y = y; return image; }, setY(y: number) { image.y = y; return image; },
    setDepth: () => image, setVisible(on: boolean) { image.visible = on; return image; },
    setCrop(_x: number, _y: number, _w: number, h: number) { image.shown = h; return image; },
    destroy() { image.gone = true; },
  };
  return image;
}
type Picture = ReturnType<typeof picture>;

interface Setup { done?: BossFates; line?: readonly Cell[]; skip?: boolean; result?: 'won' | 'lost'; choice?: BossFate }
/** Il gruppo davanti a un capo. Le scene passano per intero, un fotogramma ogni 50 ms, oppure si saltano subito. */
function facing(id: BossId, { done = {}, line = [{ x: 6, y: 3 }, { x: 6, y: 4 }, { x: 6, y: 5 }, { x: 6, y: 6 }], skip = false, result = 'won', choice = 'spared' }: Setup = {}) {
  const session = { ...createSession('axel'), bosses: { ...done } };
  const steps: string[] = []; const said: Line[] = []; const placed: Picture[] = []; const films: (readonly Shot[])[] = [];
  const gate: string[] = []; const frames: { x: number; y: number; visible: boolean; shown: number }[][] = [];
  const savedAs: BossFates[] = [];
  let extras: readonly unknown[] = [];
  const play = (shots: readonly Shot[], frame: ((ms: number) => void) | undefined) => {
    const length = shots.reduce((sum, { ms, hold = 0 }) => sum + ms + hold, 0);
    if (!skip) for (let ms = 50; ms < length; ms += 50) frame?.(ms);
    frame?.(Infinity);
  };
  vi.spyOn(audio, 'play').mockImplementation((sound) => { steps.push(`suono ${sound}`); });
  vi.spyOn(audio, 'jingle').mockImplementation((jingle) => { steps.push(`fanfara ${jingle}`); });
  const chief = { id, sprite: picture(`walk-${id}`) };
  const context = {
    session, map: mapById(BOSSES[id].map!), grid: new Grid(mapById(BOSSES[id].map!)!.rows), chiefs: [chief], met: new Set(),
    members: line.map((to) => ({ to })),
    talk: async (lines: readonly Line[]) => { for (const each of lines) { said.push(each); steps.push(each[1]); } },
    ask: async (options: { value: unknown; detail: string }[]) => { steps.push('scelta'); for (const { detail } of options) said.push(['', detail]); return options.some(({ value }) => value === choice) ? choice : true; },
    film: async (shots: readonly Shot[], { frame }: FilmOptions = {}) => {
      films.push(shots); steps.push('scena');
      play(shots, frame && ((ms) => { frame(ms); frames.push(placed.map(({ x, y, visible, shown }) => ({ x, y, visible, shown }))); }));
    },
    glimpse: async (map: string, shots: readonly Shot[], frame: (ms: number, props: object) => void) => {
      steps.push(`altrove ${map}`); films.push(shots);
      const props = { setGate: (fates: BossFates, open: boolean) => { const state = `${BOSS_IDS.filter((boss) => fates[boss]).join('+')}${open ? ' aperta' : ''}`; if (gate.at(-1) !== state) gate.push(state); } };
      frame(0, props); play(shots, (ms) => frame(ms, props));
    },
    place: (texture: string, { x, y }: Cell) => { const image = picture(texture).setPosition((x + 0.5) * TILE, (y + 1) * TILE); placed.push(image); if (texture.startsWith('seal-')) steps.push('sigillo'); return image; },
    tween: async (target: object, to: object) => { Object.assign(target, to); },
    fight: async (_foe: string, _level: number, options: FightOptions = {}) => { extras = options.extras ?? []; steps.push('scontro'); return result; },
    defeat: async () => { steps.push('sconfitta'); },
    save: () => { savedAs.push({ ...session.bosses }); steps.push('salva'); return true; },
  } as unknown as MapContext;
  return { context, steps, said, placed, films, gate, frames, savedAs, extras: () => extras, chief, run: () => CHIEF.run(BOSSES[id].cell, context) };
}
const cellOf = ({ x, y }: { x: number; y: number }): Cell => ({ x: x / TILE - 0.5, y: y / TILE - 1 });
const crewOf = (placed: Picture[]) => placed.filter(({ texture }) => !texture.startsWith('seal-'));

describe('i gregari entrano prima dello scontro', () => {
  it.each([['cocciniglia', ['walk-zelota', 'walk-balestriere', 'walk-avvelenatrice']], ['broumotto', []], ['gramigna', ['bramble', 'bramble', 'bramble']]] as const)('%s', async (id, textures) => {
    const scene = facing(id);
    await scene.run();
    const crew = crewOf(scene.placed);
    expect(crew.map(({ texture }) => texture)).toEqual(textures);
    // Li toglie `fight` a sipario chiuso, comunque vada.
    expect(scene.extras()).toEqual(crew);
  });
  it('i posti sono caselle libere e raggiungibili, e bastano ovunque stia il gruppo', () => {
    for (const id of ['cocciniglia', 'gramigna'] as const) {
      const { crew, cell, map } = BOSSES[id];
      const grid = new Grid(mapById(map!)!.rows);
      expect(crew!.spots.length, id).toBeGreaterThanOrEqual(3 + 4);
      for (const spot of crew!.spots) expect(grid.isWalkable(spot), `${id} ${spot.x},${spot.y}`).toBe(true);
      expect(crew!.spots).not.toContainEqual(cell);
      if (crew!.door) expect(grid.at(crew!.door)).toBe('mat');
    }
  });
  it.each([
    ['in fila sul tappeto', [[6, 3], [6, 4], [6, 5], [6, 6]]], ['di lato', [[5, 2], [4, 2], [4, 3], [5, 3]]], ['dall\'altro lato', [[7, 2], [7, 3], [8, 3], [8, 4]]], ['appena entrati', [[6, 3], [6, 3], [6, 3], [6, 3]]],
  ] as const)('dalla porta ai lati senza passare sopra a nessuno: %s', async (_name, cells) => {
    const line = cells.map(([x, y]) => ({ x, y }));
    const { placed, frames, run } = facing('cocciniglia', { line });
    await run();
    const busy = [...line, BOSSES.cocciniglia.cell];
    const seen = frames.map((frame) => frame.slice(0, 3));
    expect(seen[0]!.map(({ visible }) => visible)).toEqual([true, false, false]);
    for (const frame of seen) for (const { visible, ...at } of frame) if (visible) {
      const { x, y } = cellOf(at);
      for (const other of busy) expect(Math.abs(x - other.x) + Math.abs(y - other.y), `${x},${y}`).toBeGreaterThan(0.9);
    }
    const ends = crewOf(placed).map(cellOf);
    expect(new Set(ends.map(({ x, y }) => `${x},${y}`)).size).toBe(3);
    for (const end of ends) expect(BOSSES.cocciniglia.crew!.spots).toContainEqual(end);
    // Arrivano prima che la scena finisca: l'ultimo salto non li sposta.
    expect(seen.at(-2)).toEqual(seen.at(-1));
  });
  it('i rovi crescono dal pavimento, e alla fine si vedono interi', async () => {
    const { frames, run } = facing('gramigna');
    await run();
    const first = frames.map((frame) => frame[0]!.shown);
    expect(first[0]).toBeLessThan(24);
    expect([...first].sort((a, b) => a - b)).toEqual(first);
    for (const { visible, shown } of frames.at(-1)!) expect([visible, shown]).toEqual([true, 24]);
  });
  it.each(['cocciniglia', 'gramigna'] as const)('%s: saltata o col movimento ridotto finisce nello stesso punto', async (id) => {
    const ends = [];
    for (const [skip, reduced] of [[false, false], [true, false], [false, true]] as const) {
      calm(reduced);
      const scene = facing(id, { skip });
      await scene.run();
      ends.push(scene.frames.at(-1)!.slice(0, 3));
      if (reduced) for (const frame of scene.frames) expect(frame.slice(0, 3)).toEqual(ends[0]);
    }
    expect(ends[1]).toEqual(ends[0]);
    expect(ends[2]).toEqual(ends[0]);
  });
  it('chi perde e ritorna li vede entrare di nuovo, senza le battute dell\'incontro', async () => {
    const { context, steps, placed, run } = facing('cocciniglia', { result: 'lost' });
    await run();
    expect(steps.slice(-3)).toEqual(['scena', 'scontro', 'sconfitta']);
    expect(context.session.bosses).toEqual({});
    await run();
    expect(steps).toContain(BOSSES.cocciniglia.again[0]![1]);
    expect(crewOf(placed)).toHaveLength(6);
  });
});

describe('dopo lo scontro', () => {
  const orders: BossId[][] = BOSS_IDS.flatMap((a) => BOSS_IDS.flatMap((b) => BOSS_IDS.filter((c) => new Set([a, b, c]).size === 3).map((c) => [a, b, c])));
  it.each(orders.map((order) => [order.join(', '), order] as const))('sigillo e incavo ci sono sempre: %s', async (_name, order) => {
    const done: BossFates = {};
    for (const [i, id] of order.entries()) {
      const { steps, gate, savedAs, placed, run } = facing(id, { done, skip: i % 2 === 1 });
      await run();
      const before = BOSS_IDS.filter((boss) => done[boss]).join('+');
      done[id] = 'spared';
      const after = BOSS_IDS.filter((boss) => done[boss]).join('+');
      expect(steps.filter((step) => /fanfara|^sigillo$|^Ottieni: Sigillo/.test(step))).toEqual(['fanfara sigillo', 'sigillo', `Ottieni: ${BOSSES[id].seal}!`]);
      expect(placed.find(({ texture }) => texture === `seal-${id}`)?.gone).toBe(true);
      // Si vede accendersi: prima spento, poi acceso, mai aperta.
      expect(gate).toEqual([before, after]);
      expect(steps.filter((step) => step === 'suono incavo')).toHaveLength(1);
      // Una volta sola, prima di guardare altrove, e con il sigillo già dentro.
      expect(savedAs).toEqual([done]);
      expect(steps.indexOf('salva')).toBeLessThan(steps.indexOf(`altrove ${WORLD}`));
      const line = steps.findIndex((step) => step.startsWith('Lontano, '));
      expect(steps.slice(line + 1)).toEqual([`altrove ${WORLD}`, 'suono incavo', 'Partita salvata.']);
    }
  });
  it('l\'inquadratura si avvicina al capo solo prima dello scontro', async () => {
    for (const id of BOSS_IDS) {
      const { films, steps, run } = facing(id);
      await run();
      expect(films.filter((shots) => shots.some(({ to, zoom }) => to && zoom && shots !== GATE_LIGHTS))).toEqual([closeUp(BOSSES[id].cell)]);
      expect(steps.slice(steps.indexOf('scontro'))).not.toContain('scena');
    }
  });
  it('col movimento ridotto il sigillo compare già in alto', async () => {
    const heights = [];
    for (const reduced of [false, true]) {
      calm(reduced);
      const { context, placed, run } = facing('gramigna');
      const tween = vi.spyOn(context, 'tween');
      await run();
      heights.push(placed.at(-1)!.y);
      expect(tween.mock.calls.some(([, to]) => to.y !== undefined)).toBe(!reduced);
    }
    expect(heights[1]).toBe(heights[0]);
  });
  it('nessuna scelta dice cosa ne penserà Bandecus', async () => {
    for (const id of BOSS_IDS) {
      const { said, run } = facing(id);
      await run();
      expect(said.filter(([, text]) => text.includes('Bandecus')).filter(([who]) => !who), id).toEqual([]);
    }
  });
});

describe('scene', () => {
  it('sulla porta l\'inquadratura è ferma, inquadra gli incavi e resta dopo che si accende', () => {
    for (const { to, zoom } of GATE_LIGHTS) expect([to, zoom]).toEqual([GATE_LIGHTS[0]!.to, 2]);
    const { x, y } = GATE_LIGHTS[0]!.to!;
    expect(x).toBe(GATE.x + 2.5);
    expect(y).toBeLessThan(GATE.y);
    expect(GATE_LIGHTS.reduce((sum, { ms, hold = 0 }) => sum + ms + hold, 0) - GATE_LIT_MS).toBeGreaterThanOrEqual(1000);
  });
  it('la strada è la più corta, e se non c\'è lo dice', () => {
    const wall = (cell: Cell) => cell.x >= 0 && cell.x < 3 && cell.y >= 0 && cell.y < 3 && !(cell.x === 1 && cell.y < 2);
    const path = route({ x: 0, y: 0 }, { x: 2, y: 0 }, wall)!;
    expect(path).toHaveLength(6);
    path.reduce((from, to) => { expect((['up', 'down', 'left', 'right'] as const).map((way) => neighbour(from, way))).toContainEqual(to); return to; }, { x: 0, y: 0 });
    expect(route({ x: 0, y: 0 }, { x: 2, y: 0 }, (cell) => cell.x === 0 && cell.y >= 0 && cell.y < 3)).toBeUndefined();
  });
});
