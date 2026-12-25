import { approachBonus, approachRefusal, tryApproach, type Approach } from '../../core/finale';
import { DRAGON_LEVEL } from '../../data/bosses';
import { DRAGON_LINES, type EndingId } from '../../data/finale';
import type { Interaction, MapContext } from './context';

async function meetDragon(context: MapContext): Promise<void> {
  const { session, met } = context;
  await context.talk(met.has('bandecus') ? DRAGON_LINES.again : DRAGON_LINES.before);
  met.add('bandecus');
  const attempt = (approach: Approach, what: string) => ({
    detail: `${what} Prova: d20 + ${approachBonus(approach, session)}. Se fallisce, si combatte.`, value: approach,
    disabled: approachRefusal(approach, session),
  });
  const chosen = await context.ask<EndingId | 'leave'>([
    { label: 'Combatti', detail: `Bandecus, livello ${DRAGON_LEVEL}. Da questo scontro non si scappa.`, value: 'combattere' },
    { label: 'Tratta', ...attempt('trattare', 'Convincerlo ad andarsene.') },
    { label: 'Inganna', ...attempt('ingannare', 'Mostrargli i conti della Congrega.') },
    { label: 'Non ancora', detail: 'Uscire in punta di piedi.', value: 'leave' },
  ], true);
  if (!chosen || chosen === 'leave') { await context.talk(DRAGON_LINES.leave); return; }
  if (chosen === 'combattere') await context.talk(DRAGON_LINES.fight);
  else {
    const [plea, won, lost] = chosen === 'trattare' ? [DRAGON_LINES.treat, DRAGON_LINES.treatWon, DRAGON_LINES.treatLost] : [DRAGON_LINES.trick, DRAGON_LINES.trickWon, DRAGON_LINES.trickLost];
    await context.talk(plea);
    const success = await context.showRoll(tryApproach(chosen, session, context.rng));
    await context.talk(success ? won : lost);
    if (success) { context.end(chosen); return; }
  }
  if (await context.fight('bandecus', DRAGON_LEVEL) !== 'won') { await context.defeat(); return; }
  await context.talk(DRAGON_LINES.won);
  context.end('combattere');
}

export const DRAGON_TALK: Interaction = { id: 'bandecus', matches: (_target, kind) => kind === 'dragon', run: (_target, context) => meetDragon(context) };
