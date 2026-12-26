import { heroTexture } from '../../art/fighters';
import { audio } from '../../audio/player';
import { KO_FRAME, walkerFrame } from '../../art/walkers';
import { TILE } from '../../art/world';
import { doer, type Skill } from '../../core/checks';
import { capture, isBurned, isCaptive, plead, pull, recover } from '../../core/captivity';
import { directionBetween, neighbour, type Cell } from '../../core/grid';
import { CAVE, FIGHTS, FLOOD_ROW, PASTOPERLUPI_ROUND, SHARP_ROCK, STASH, WAKE, WAKE_COMPANIONS, type CaveFight } from '../../data/cave';
import {
  CAVE_AGAIN, CAVE_BEFORE, CAVE_WON, CONFESSION, FLOOD_WARNING, GOZZO_LATER, JAILER_LATER, JAILER_OUT, PAGE_FOUND, PHRASES, RING_ASK, RING_FOUND,
  RING_LINES, ROPE, STUFF_BACK, STUFF_FIRST, STUFF_GONE, TALK, WAKING, WAY_OUT, type Phrase,
} from '../../data/caveLines';
import type { HeroId } from '../../data/heroes';
import { plain } from '../../fx/entrance';
import { controls } from '../../input/controls';
import { same, spoken, type Goblin, type Interaction, type MapContext } from './context';
import { tell } from './narrator';
import { partyMenu } from './partyMenu';

export const LAST_PAGE = 'ultima-pagina';
export const SPENT_RING = 'anello-scarico';
export const GOZZO_CLUE = 'indizio-gozzo';
const FLOOD_MS = 1900;
const RING_MS = 5000;
/** Un passo di Gozzo verso il gruppo. */
const STEP_MS = 170;

const inCave = ({ id }: { id: string }): boolean => id === CAVE.id;
const fought = ({ session }: MapContext, { id }: CaveFight): boolean => session.opened.has(id);

// --- Piena e prigionia ---

/** Gli eroi sulla mappa con ciò che hanno addosso adesso: gli oggetti personali vanno e vengono. */
function redraw({ members, session }: MapContext): void {
  for (const { id, sprite } of members) sprite.setTexture(heroTexture('walk', session.party.find((hero) => hero.id === id)!));
}

/** Il gruppo legato attorno alla roccia, ognuno con le spalle alla pietra. */
export function lieDown({ members }: MapContext): void {
  members.forEach((member, i) => {
    const cell = i ? WAKE_COMPANIONS[i - 1]! : WAKE;
    Object.assign(member, { from: cell, to: cell, facing: directionBetween(SHARP_ROCK, cell) ?? 'down' });
  });
}

async function flood(context: MapContext): Promise<void> {
  const { director, session } = context;
  const [dark, coward, quake, voice] = FLOOD_WARNING;
  await context.talk(spoken([dark!, coward!], session.party));
  audio.music();
  audio.play('terremoto');
  director.shake(900, 0.012);
  await context.talk([quake!, voice!]);
  audio.play('piena');
  director.shake(FLOOD_MS, 0.008);
  const wave = director.sweep('flood', FLOOD_MS);
  // A metà strada l'acqua copre tutto: lì si spegne la luce.
  await director.pause(FLOOD_MS * 0.46);
  await director.fadeOut(90);
  await wave;
  capture(session);
  redraw(context);
  context.restoreAll();
  context.arrive(CAVE.id, WAKE);
  lieDown(context);
  await director.pause(500);
  await director.fadeIn(1200);
  await context.talk(WAKING);
  await captivity(context);
}

/** Pastoperlupi fa la ronda finché qualcuno non gli dice di smettere. */
function patrol(context: MapContext): () => Promise<void> {
  const { jailer } = context;
  if (!jailer) return async () => {};
  let on = true;
  const round = (async () => {
    for (let i = 1; on; i += 1) {
      const next = PASTOPERLUPI_ROUND[i % PASTOPERLUPI_ROUND.length]!;
      const facing = directionBetween(jailer.cell, next) ?? 'down';
      jailer.sprite.setFrame(walkerFrame(facing, 1 + (i % 2)));
      await context.tween(jailer.sprite, { x: (next.x + 0.5) * TILE, y: (next.y + 1) * TILE }, 420);
      jailer.cell = next;
      jailer.sprite.setDepth(1 + next.y).setFrame(walkerFrame(facing, 0));
      await context.director.pause(380);
    }
  })();
  return () => { on = false; return round; };
}

/** Legati: niente passi, solo due strade. Si può salvare e uscire, e si riprende da qui. */
export async function captivity(context: MapContext): Promise<void> {
  const { session } = context;
  if (isCaptive(session)) await tell('prova', context);
  const stop = patrol(context);
  while (isCaptive(session)) {
    const { hero, bonus } = doer(session.party, 'abbattere' satisfies Skill);
    const way = await context.ask<'corda' | 'parla' | 'menu'>([
      { label: ROPE.label, detail: `${ROPE.detail} ${hero.name}: d20 + ${bonus}.`, value: 'corda' },
      { label: TALK.label, detail: TALK.detail, value: 'parla', disabled: PHRASES.every(({ id }) => isBurned(session, id)) ? TALK.burned : undefined },
      { label: 'Aspetta', detail: 'Guardarsi, salvare, o uscire dal gioco.', value: 'menu' },
    ], false);
    if (way === 'menu') { if (await partyMenu(context)) return; continue; }
    if (way === 'corda') { await rub(context); continue; }
    const phrase = await context.ask<Phrase>(PHRASES.map((phrase) => ({
      label: phrase.label, detail: phrase.detail, value: phrase, disabled: isBurned(session, phrase.id) ? TALK.burned : undefined,
    })), true);
    if (!phrase) continue;
    await context.talk([phrase.said]);
    const success = await context.showRoll(plead(session, phrase, context.rng));
    if (success) await stop();
    if (success && phrase.faints) { session.opened.add(FAINTED); context.jailer?.sprite.setFrame(KO_FRAME); }
    await context.talk(success ? phrase.won : phrase.lost);
  }
  await stop();
}
const FAINTED = 'guardia-svenuta';

async function rub(context: MapContext): Promise<void> {
  const { session } = context;
  const tries = ROPE.tries.filter((_, i) => session.opened.has(`corda-${i + 1}`)).length;
  const { check, lost } = pull(session, context.rng);
  if (!check) { await context.talk([['Cantastorie', ROPE.gaveUp], ...ROPE.after]); return; }
  if (await context.showRoll(check)) { await context.talk([['Cantastorie', ROPE.won], ...ROPE.after]); return; }
  await context.talk([['Cantastorie', ROPE.tries[tries]!], ...(lost ? [['', `${check.hero.name} si graffia: ${lost} PF.`] as const] : [])]);
}

// --- Scontri ---

const nextFight = (context: MapContext): CaveFight | undefined => FIGHTS.find((fight) => !fought(context, fight));
const beside = (a: Cell, b: Cell): boolean => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) <= 1;

/** Ciò che succede mettendo piede su una casella della caverna, se succede qualcosa. */
export function caveStep(at: Cell, context: MapContext): (() => Promise<void>) | undefined {
  if (!inCave(context.map)) return undefined;
  if (!context.session.opened.has('piena')) return at.y <= FLOOD_ROW ? () => flood(context) : undefined;
  const fight = nextFight(context);
  if (!fight) return undefined;
  // Gozzo aspetta oltre una linea; gli altri tappano un cunicolo e basta arrivare davanti.
  const near = fight.id === 'gozzo' ? fight.cells.some((cell) => same(cell, at)) : fight.cells.some((cell) => beside(cell, at));
  return near ? () => face(fight, context) : undefined;
}

async function face(fight: CaveFight, context: MapContext): Promise<void> {
  const { session, met } = context;
  const { id } = fight;
  if (session.stash && id !== FIGHTS[0]!.id) {
    // Si torna indietro di un passo solo con le gambe: qui si avvisa e basta.
    await context.talk(STUFF_FIRST);
    return;
  }
  const leader = context.members[0]!;
  const front = context.goblins.find((goblin) => goblin.fight === id)!;
  leader.facing = directionBetween(leader.to, front.cell) ?? leader.facing;
  await context.talk(spoken((met.has(id) && CAVE_AGAIN[id]) || CAVE_BEFORE[id]!, session.party));
  met.add(id);
  if (await context.fight(id, fight.level) !== 'won') { await context.defeat(); return; }
  session.opened.add(id);
  const gone = context.goblins.filter((goblin) => goblin.fight === id && goblin.id !== 'gozzo');
  context.goblins = context.goblins.filter((goblin) => !gone.includes(goblin));
  await Promise.all(gone.map(({ sprite }) => context.tween(sprite, { alpha: 0 }, 400)));
  for (const { sprite } of gone) sprite.destroy();
  if (id === 'gozzo') await surrender(context);
  else await context.talk(CAVE_WON[id]!);
}

/** La strada più corta fino a una casella accanto a chi guida, senza passare su nessuno. */
function wayToLeader({ cell: start }: Goblin, { grid, goblins, members }: MapContext): Cell[] {
  const { to } = members[0]!;
  const taken = (cell: Cell) => goblins.some((goblin) => same(goblin.cell, cell)) || members.some((member) => same(member.to, cell));
  const paths: Cell[][] = [[start]];
  const seen: Cell[] = [start];
  for (const path of paths) {
    const last = path.at(-1)!;
    if (beside(last, to)) return path.slice(1);
    for (const direction of ['down', 'left', 'right', 'up'] as const) {
      const next = neighbour(last, direction);
      if (!grid.isWalkable(next) || taken(next) || seen.some((cell) => same(cell, next))) continue;
      seen.push(next);
      paths.push([...path, next]);
    }
  }
  return [];
}

/** Gozzo raggiunge il gruppo. Con A o B, o senza animazioni, è già arrivato. */
async function approach(gozzo: Goblin, context: MapContext): Promise<void> {
  const { sprite } = gozzo;
  const leader = context.members[0]!;
  const path = wayToLeader(gozzo, context);
  let still = plain();
  controls.flush();
  for (const [i, cell] of path.entries()) {
    const facing = directionBetween(gozzo.cell, cell) ?? 'down';
    const spot = { x: (cell.x + 0.5) * TILE, y: (cell.y + 1) * TILE };
    still ||= controls.take('confirm') || controls.take('cancel');
    if (still) sprite.setPosition(spot.x, spot.y);
    else await context.tween(sprite.setFrame(walkerFrame(facing, 1 + (i % 2))), spot, STEP_MS);
    sprite.setDepth(1 + cell.y);
    gozzo.cell = cell;
  }
  sprite.setFrame(walkerFrame(directionBetween(gozzo.cell, leader.to) ?? 'down', 0));
  leader.facing = directionBetween(leader.to, gozzo.cell) ?? leader.facing;
}

/** Gozzo si avvicina e cede la pagina, poi l'anello. */
async function surrender(context: MapContext): Promise<void> {
  const { session, director } = context;
  context.restoreAll();
  await approach(context.goblins.find(({ id }) => id === 'gozzo')!, context);
  audio.jingle('ritrovato');
  await context.talk(PAGE_FOUND);
  session.opened.add(LAST_PAGE);
  await context.talk(RING_FOUND);
  const wearer = (await context.ask<HeroId>(session.party.map(({ id, name }) => ({ label: name, detail: RING_ASK.note, value: id })), false))!;
  const { sprite } = context.members.find(({ id }) => id === wearer)!;
  const { name } = session.party.find(({ id }) => id === wearer)!;
  audio.play('svanire');
  await context.tween(sprite, { alpha: 0 }, 350);
  await Promise.all([context.talk([['Cantastorie', RING_ASK.vanish(name)], ...RING_LINES[wearer]]), director.pause(RING_MS)]);
  await context.tween(sprite, { alpha: 1 }, 350);
  session.opened.add(SPENT_RING);
  await context.talk([['Cantastorie', RING_ASK.back(name)]]);
  await tell('pagina', context);
  await context.talk([WAY_OUT, ['', context.save() ? 'Partita salvata.' : 'Il browser non permette di salvare.']]);
}

// --- Cose e persone ---

export const CAVE_FOLK: Interaction = {
  id: 'goblin',
  matches: (target, _kind, { goblins }) => goblins.some(({ cell }) => same(cell, target)),
  async run(target, context) {
    const { session, goblins } = context;
    const goblin = goblins.find(({ cell }) => same(cell, target))!;
    const fight = FIGHTS.find(({ id }) => id === goblin.fight)!;
    if (!fought(context, fight)) { await face(fight, context); return; }
    goblin.sprite.setFrame(walkerFrame(directionBetween(goblin.cell, context.members[0]!.to) ?? 'down', 0));
    await context.talk(session.opened.has(GOZZO_CLUE) ? GOZZO_LATER : CONFESSION);
    session.opened.add(GOZZO_CLUE);
  },
};
export const JAILER: Interaction = {
  id: 'carceriere',
  matches: (target, _kind, { jailer }) => !!jailer && same(jailer.cell, target),
  run: (_target, context) => context.talk(context.session.opened.has(FAINTED) ? JAILER_OUT : JAILER_LATER),
};
export const isFainted = (opened: ReadonlySet<string>): boolean => opened.has(FAINTED);
export const STUFF: Interaction = {
  id: 'roba',
  matches: (target, _kind, { map }) => inCave(map) && STASH.some((cell) => same(cell, target)),
  async run(_target, context) { if (!context.session.stash) { await context.talk(STUFF_GONE); return; } recover(context.session); redraw(context); await context.talk(STUFF_BACK); },
};
