import { audio } from '../../audio/player';
import { walkerFrame } from '../../art/walkers';
import { TILE } from '../../art/world';
import { directionBetween, neighbour, type Cell, type Direction } from '../../core/grid';
import { WORLD } from '../../core/save';
import { BOSSES, type BossFates, type BossId } from '../../data/bosses';
import { GATE_LIGHTS, GATE_LIT_MS } from '../../data/cutscenes';
import { GANGS } from '../../data/gangs';
import { plain } from '../../fx/entrance';
import { same, type MapContext } from './context';

type Image = ReturnType<MapContext['place']>;

/** Un passo di chi entra, quanto cresce un rovo, e quanto aspetta il successivo. */
const STEP_MS = 125; const GROW_MS = 450; const STAGGER_MS = 260;
/** Quanto restano fermi al loro posto prima del sipario; di più se non si sono visti arrivare. */
const POISE_MS = 350; const CALM_MS = 800;

const WAYS: readonly Direction[] = ['up', 'left', 'right', 'down'];
/** La strada più corta tra due caselle, senza quella di partenza; undefined se non c'è. */
export function route(from: Cell, to: Cell, isFree: (cell: Cell) => boolean): Cell[] | undefined {
  const cameFrom = new Map<string, Cell | undefined>([[`${from.x},${from.y}`, undefined]]);
  const queue = [from];
  for (let cell = queue.shift(); cell; cell = queue.shift()) {
    if (same(cell, to)) {
      const path: Cell[] = [];
      for (let at: Cell | undefined = cell; at && !same(at, from); at = cameFrom.get(`${at.x},${at.y}`)) path.unshift(at);
      return path;
    }
    for (const way of WAYS) {
      const next = neighbour(cell, way);
      if (cameFrom.has(`${next.x},${next.y}`) || !isFree(next)) continue;
      cameFrom.set(`${next.x},${next.y}`, cell);
      queue.push(next);
    }
  }
  return undefined;
}

/** Dov'è, dopo `ms` di cammino, chi segue `path` da `from`. All'arrivo guarda verso `towards`. */
function stride(sprite: Image, from: Cell, path: readonly Cell[], towards: Cell, ms: number): void {
  const at = Math.floor(ms / STEP_MS);
  const end = path.at(-1) ?? from;
  const [a, b] = at < path.length ? [path[at - 1] ?? from, path[at]!] : [end, end];
  const t = at < path.length ? ms / STEP_MS - at : 1;
  const y = a.y + (b.y - a.y) * t;
  const facing = directionBetween(a, b) ?? directionBetween(end, towards) ?? 'down';
  sprite.setPosition(Math.round((a.x + (b.x - a.x) * t + 0.5) * TILE), Math.round((y + 1) * TILE)).setDepth(1 + y)
    .setFrame(walkerFrame(facing, a !== b && t < 0.6 ? 1 + (at % 2) : 0));
}
/** Un rovo che esce dal pavimento: si vede solo la parte già sopra. */
function sprout(sprite: Image, cell: Cell, ms: number): void {
  const t = Math.min(1, ms / GROW_MS);
  const out = Math.round(sprite.height * Math.sin((t * Math.PI) / 2));
  sprite.setCrop(0, 0, sprite.width, out).setY((cell.y + 1) * TILE + sprite.height - out);
}

/** I gregari del capo entrano nella stanza. Restano fino al sipario: poi li toglie `fight`. */
export async function bringCrew(id: BossId, context: MapContext): Promise<Image[]> {
  const { crew, cell: chief } = BOSSES[id];
  if (!crew) return [];
  const { members, grid } = context;
  const { door } = crew;
  const leader = members[0]!.to;
  const isFree = (cell: Cell) => grid.isWalkable(cell) && !same(cell, chief) && !members.some(({ to }) => same(to, cell));
  const spots = crew.spots.filter(isFree);
  const actors = GANGS[id].followers.map(({ foe }, i) => {
    const spot = spots[i]!;
    return { spot, path: door && (route(door, spot, isFree) ?? [spot]), sprite: context.place(door ? `walk-${foe}` : 'bramble', spot).setVisible(false) };
  });
  const still = plain();
  const show = (ms: number) => actors.forEach(({ spot, path, sprite }, i) => {
    const own = still ? Infinity : ms - i * STAGGER_MS;
    if (own < 0) return;
    sprite.setVisible(true);
    if (door && path) stride(sprite, door, path, leader, own); else sprout(sprite, spot, own);
  });
  const longest = Math.max(...actors.map(({ path }, i) => i * STAGGER_MS + (path ? path.length * STEP_MS : GROW_MS)));
  audio.play(door ? 'porta' : 'radici');
  await context.film([{ ms: 0, hold: still ? CALM_MS : longest + POISE_MS }], { frame: show, still: false });
  return actors.map(({ sprite }) => sprite);
}

/** Lontano, sulla Porta di Pietra, si accende l'incavo appena ottenuto. `before`: i capi battuti fino a un momento fa. */
export async function lightSocket(before: BossFates, context: MapContext): Promise<void> {
  let lit = false;
  await context.glimpse(WORLD, GATE_LIGHTS, (ms, props) => {
    if (lit) return;
    lit = ms >= GATE_LIT_MS;
    props.setGate(lit ? context.session.bosses : before, false);
    if (lit) audio.play('incavo');
  });
}
