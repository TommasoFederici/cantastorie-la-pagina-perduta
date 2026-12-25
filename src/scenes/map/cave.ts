import { KO_FRAME, walkerFrame } from '../../art/walkers';
import { TILE } from '../../art/world';
import { doer, type Skill } from '../../core/checks';
import { capture, isBurned, isCaptive, plead, pull, recover } from '../../core/captivity';
import { directionBetween, type Cell } from '../../core/grid';
import { CAVE, FIGHTS, FLOOD_ROW, PASTOPERLUPI_ROUND, STASH, WAKE, WAKE_COMPANIONS, type CaveFight } from '../../data/cave';
import {
  CAVE_AGAIN, CAVE_BEFORE, CAVE_DEFEAT, CAVE_WON, CONFESSION, FLOOD_WARNING, GOZZO_LATER, JAILER_LATER, JAILER_OUT, PAGE_FOUND, PHRASES, RING_ASK, RING_FOUND,
  RING_LINES, ROPE, STUFF_BACK, STUFF_FIRST, STUFF_GONE, TALK, WAKING, WAY_OUT, type Phrase,
} from '../../data/caveLines';
import type { HeroId } from '../../data/heroes';
import { TOWER_NOTE } from '../../data/village';
import { warpAt } from '../../engine/maps';
import { same, spoken, type Interaction, type MapContext } from './context';
import { outside } from './doors';
import { partyMenu } from './partyMenu';

export const LAST_PAGE = 'ultima-pagina';
export const SPENT_RING = 'anello-scarico';
export const GOZZO_CLUE = 'indizio-gozzo';
const FLOOD_MS = 1900;
const RING_MS = 5000;

const inCave = ({ id }: { id: string }): boolean => id === CAVE.id;
const fought = ({ session }: MapContext, { id }: CaveFight): boolean => session.opened.has(id);

// --- Piena e prigionia ---

/** Il gruppo sparso attorno al punto in cui si è svegliato. */
export function lieDown({ members }: MapContext): void {
  members.forEach((member, i) => {
    const cell = i ? WAKE_COMPANIONS[i - 1]! : WAKE;
    Object.assign(member, { from: cell, to: cell, facing: 'down' });
  });
}

async function flood(context: MapContext): Promise<void> {
  const { director, session } = context;
  const [dark, coward, quake, voice] = FLOOD_WARNING;
  await context.talk(spoken([dark!, coward!], session.party));
  director.shake(900, 0.012);
  await context.talk([quake!, voice!]);
  director.shake(FLOOD_MS, 0.008);
  const wave = director.sweep('flood', FLOOD_MS);
  // A metà strada l'acqua copre tutto: lì si spegne la luce.
  await director.pause(FLOOD_MS * 0.46);
  await director.fadeOut(90);
  await wave;
  capture(session);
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
  if (!check) { await context.talk([['', ROPE.gaveUp], ...ROPE.after]); return; }
  if (await context.showRoll(check)) { await context.talk([['', ROPE.won], ...ROPE.after]); return; }
  await context.talk([['', ROPE.tries[tries]!], ...(lost ? [['', `${check.hero.name} si graffia: ${lost} PF.`] as const] : [])]);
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
/** Risveglio nella prigione, slegati. */
export async function caveDefeat(context: MapContext): Promise<void> {
  context.arrive(CAVE.id, WAKE);
  await context.talk(CAVE_DEFEAT);
}

/** La pagina, poi l'anello. */
async function surrender(context: MapContext): Promise<void> {
  const { session, director } = context;
  context.restoreAll();
  await context.talk(PAGE_FOUND);
  session.opened.add(LAST_PAGE);
  await context.talk(RING_FOUND);
  const wearer = (await context.ask<HeroId>(session.party.map(({ id, name }) => ({ label: name, detail: RING_ASK.note, value: id })), false))!;
  const { sprite } = context.members.find(({ id }) => id === wearer)!;
  const { name } = session.party.find(({ id }) => id === wearer)!;
  await context.tween(sprite, { alpha: 0 }, 350);
  await Promise.all([context.talk([['', RING_ASK.vanish(name)], ...RING_LINES[wearer]]), director.pause(RING_MS)]);
  await context.tween(sprite, { alpha: 1 }, 350);
  session.opened.add(SPENT_RING);
  await context.talk([['', RING_ASK.back(name)], WAY_OUT, ['', context.save() ? 'Partita salvata.' : 'Il browser non permette di salvare.']]);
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
  async run(_target, context) { if (!context.session.stash) { await context.talk(STUFF_GONE); return; } recover(context.session); await context.talk(STUFF_BACK); },
};
/** Il portone della torre non si apre senza la pagina. */
export const TOWER_DOOR: Interaction = {
  id: 'portone',
  matches: (target, kind, { map, session }) => { const needs = warpAt(map, target)?.needs; return outside(map) && kind === 'door' && !!needs && !session.opened.has(needs); },
  run: (_target, context) => context.talk(TOWER_NOTE),
};
