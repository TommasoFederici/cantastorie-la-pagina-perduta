import { audio } from '../../audio/player';
import { walkerFrame } from '../../art/walkers';
import { TILE } from '../../art/world';
import { attempt, doer, emptied, hasKey, pickPocket, stealthTarget } from '../../core/checks';
import type { EncounterGroup } from '../../core/encounters';
import { directionBetween, neighbour, type Cell } from '../../core/grid';
import { creaturesIn } from '../../data/creatures';
import { HOUSES } from '../../data/village';
import { zoneAt } from '../../data/zones';
import type { Entrance } from '../../fx/entrance';
import { same, type Guard, type Interaction, type MapContext } from './context';
import { explainChecks } from './firstCheck';

const FLEE_GRACE_STEPS = 6;

/** Una creatura a caso della zona. */
export async function ambush(group: EncounterGroup, context: MapContext, entrance: Entrance = 'grass'): Promise<void> {
  const { rng } = context;
  const ids = creaturesIn(group);
  const [min, max] = zoneAt(context.members[0]!.to, context.map.id)!.levels;
  const level = min + Math.floor(rng() * (max - min + 1));
  if (await context.fight(ids[Math.floor(rng() * ids.length)]!, level, { entrance }) === 'lost') await context.defeat();
}

/** La guardia ha visto il gruppo: lo raggiunge e lo sfida. */
export async function spotted(guard: Guard, path: readonly Cell[], context: MapContext): Promise<void> {
  const alert = context.place('alert', { x: guard.cell.x, y: guard.cell.y - 1 }, 0, 5).setY(guard.cell.y * TILE - 9);
  audio.play('allarme');
  await context.director.pause(450);
  alert.destroy();
  for (const [i, cell] of path.entries()) {
    guard.sprite.setFrame(walkerFrame(guard.post.facing, 1 + (i % 2)));
    await context.tween(guard.sprite, { x: (cell.x + 0.5) * TILE, y: (cell.y + 1) * TILE }, 170);
    guard.sprite.setDepth(1 + cell.y);
    guard.cell = cell;
  }
  guard.sprite.setFrame(walkerFrame(guard.post.facing, 0));
  await challenge(guard, context);
}

/** Chi non le sta davanti può provare altro, se c'è Ludo. */
async function approach(guard: Guard, context: MapContext): Promise<void> {
  const { post } = guard;
  const { session, rng } = context;
  const { party } = session;
  const seen = same(neighbour(guard.cell, post.facing), context.members[0]!.to);
  if (seen || post.asleep || !party.some(({ id, hp }) => id === 'ludo' && hp > 0)) { await challenge(guard, context); return; }
  await explainChecks(context);
  const detail = `Ludo: d20 + ${doer(party, 'sorprendere').bonus}.`;
  const chosen = await context.ask<'affronta' | 'sorprendere' | 'borseggiare'>([
    { label: 'Agguato', detail: `Coglierlo di sorpresa. ${detail}`, value: 'sorprendere' },
    { label: 'Borseggia', detail: `Vedere cos'ha in tasca. ${detail}`, value: 'borseggiare', disabled: emptied(session, post.id) ? 'Tasche vuote.' : undefined },
    { label: 'Affronta', detail: 'Un colpetto sulla spalla, e via.', value: 'affronta' },
  ], true);
  if (!chosen) return;
  if (chosen === 'affronta') { await challenge(guard, context); return; }
  const success = await context.showRoll(attempt(party, chosen, stealthTarget(post.level), rng));
  if (!success) {
    await context.talk([['Cantastorie', chosen === 'sorprendere' ? 'Un rametto. C\'è sempre un rametto, in queste storie.' : 'La tasca era già occupata: c\'era la sua mano.']]);
    await challenge(guard, context);
  } else if (chosen === 'sorprendere') {
    await context.talk([['Cantastorie', 'Ludo gli arrivò alle spalle. Non se ne accorse nessuno, lui compreso.']]);
    await challenge(guard, context, true);
  } else {
    const house = HOUSES.find(({ id, keeper }) => keeper === post.id && !session.opened.has(id));
    const coins = pickPocket(session, post.id, house?.id, rng);
    await context.talk([['Cantastorie', coins ? 'Ludo sfilò qualche moneta.' : 'Ludo sfilò una chiave.'], ['', coins ? `Ottieni: ${coins} monete.` : `Ottieni la chiave: ${house!.name}.`], ['Ludo', 'Mi ha pure sorriso.']]);
  }
}

async function challenge(guard: Guard, context: MapContext, surprise = false): Promise<void> {
  const { post } = guard;
  const { session } = context;
  const leader = context.members[0]!;
  guard.sleep?.destroy();
  guard.sleep = undefined;
  if (!surprise) guard.sprite.setFrame(walkerFrame(directionBetween(guard.cell, leader.to) ?? post.facing, 0));
  leader.facing = directionBetween(leader.to, guard.cell) ?? leader.facing;
  if (!surprise) await context.talk(post.before);
  const result = await context.fight(post.foe, post.level, { hint: post.hint, surprise });
  if (result !== 'won') {
    guard.cell = post.cell;
    guard.sprite.setPosition((post.cell.x + 0.5) * TILE, (post.cell.y + 1) * TILE).setDepth(1 + post.cell.y).setFrame(walkerFrame(post.facing, 0));
    context.graceSteps = FLEE_GRACE_STEPS;
    if (result === 'lost') await context.defeat();
    return;
  }
  const house = HOUSES.find((other) => other.keeper === post.id && !session.opened.has(other.id) && !hasKey(session, other));
  session.defeated.add(post.id);
  await context.talk(post.after);
  context.guards = context.guards.filter((other) => other !== guard);
  await context.tween(guard.sprite, { alpha: 0 }, 400);
  guard.sprite.destroy();
  if (house) await context.talk([['', `Ottieni la chiave: ${house.name}.`]]);
  if (post.id === 'balestriere') await context.talk([['', 'Ottieni la chiave della cantina.']]);
}

const guardAt = (target: Cell, { guards }: MapContext): Guard | undefined => guards.find((guard) => same(guard.cell, target));
export const GUARD: Interaction = {
  id: 'guardia',
  matches: (target, _kind, context) => !!guardAt(target, context),
  run: (target, context) => approach(guardAt(target, context)!, context),
};
