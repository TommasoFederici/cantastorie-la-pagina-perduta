import { hasTried, markTried, readers, strikeDown, treatBonus, trickBonus, type Approach } from '../../core/finale';
import { DRAGON_LEVEL } from '../../data/bosses';
import { DRAGON_LINES, type Outcome } from '../../data/finale';
import type { HeroId } from '../../data/heroes';
import { goldBonus, OFFER_BONUS, OFFERS, TREAT, type OfferId, type Scene } from '../../data/parley/treat';
import { TRICKS, type TrickId } from '../../data/parley/trick';
import { parleyTarget, rollParley } from '../../engine/parley';
import { spoken, type Interaction, type MapContext } from './context';
import { discuss, holdParley } from './parley';

const DONE = 'Ci avete già provato. Bandecus ha buona memoria.';
/** Com'è andata a parole: la storia finisce, oppure si combatte. */
type Words = Outcome | { angry?: boolean };

/** Chi è a terra tace anche a metà di una trattativa. */
const voices = (context: MapContext): Pick<MapContext, 'talk' | 'ask' | 'rng' | 'showRoll'> => ({
  rng: context.rng,
  talk: (lines) => context.talk(spoken(lines, context.session.party)),
  ask: (options, canCancel) => context.ask(options, canCancel),
  showRoll: (check, text) => context.showRoll(check, text),
});

/** Tre domande, un'offerta, un tiro. */
async function treat(context: MapContext): Promise<Words> {
  const { session } = context;
  const { bag } = session;
  const voice = voices(context);
  const chosen = await discuss(TREAT, voice);
  const willing = readers(session);
  let offer: OfferId | undefined; let reader: HeroId | undefined;
  while (!offer) {
    offer = (await context.ask<OfferId>((Object.keys(OFFERS) as OfferId[]).map((id) => ({
      label: OFFERS[id].label, detail: OFFERS[id].detail, value: id,
      disabled: id === 'oro' && !bag.coins ? 'Le tasche sono vuote.' : id === 'lettore' && !willing.length ? 'Non c\'è nessuno da offrire.' : undefined,
    })), false))!;
    if (offer !== 'lettore') break;
    reader = await context.ask<HeroId>(willing.map(({ id, name }) => ({ label: name, detail: 'Resterà a leggere per una stagione.', value: id })), true);
    // Si può ripensare a chi, non alle risposte già date.
    if (!reader) offer = undefined;
  }
  const scene: Scene = offer === 'lettore' ? OFFERS.lettore.readers[reader!] : OFFERS[offer];
  await voice.talk(scene.plea);
  const bonus = treatBonus(session, offer === 'oro' ? goldBonus(bag.coins) : OFFER_BONUS[offer]);
  const success = await context.showRoll(rollParley(parleyTarget(TREAT, chosen), bonus, context.rng));
  await voice.talk(success ? scene.won : scene.lost);
  if (success) {
    if (offer === 'oro') bag.coins = 0;
    return { ending: 'trattare', variant: offer, ...(reader && { reader }) };
  }
  if (reader) strikeDown(session, reader);
  return {};
}

/** Un trucco, tre domande, un tiro. Indietro si torna solo prima di cominciare. */
async function trick(id: TrickId, context: MapContext): Promise<Words> {
  const { plea, parley, bonus, won, lost } = TRICKS[id];
  const voice = voices(context);
  await voice.talk(plea);
  const success = await holdParley(parley, trickBonus(context.session, bonus), voice);
  await voice.talk(success ? won : lost);
  // Le anticipazioni lo offendono: comincia già col fiato trattenuto.
  return success ? { ending: 'ingannare', variant: id } : { angry: id === 'rivelazione' };
}

async function meetDragon(context: MapContext): Promise<void> {
  const { session, met } = context;
  const voice = voices(context);
  await voice.talk(met.has('bandecus') ? DRAGON_LINES.again : DRAGON_LINES.before);
  met.add('bandecus');
  const closed = (approach: Approach) => (hasTried(session, approach) ? DONE : undefined);
  for (;;) {
    const chosen = await context.ask<'combattere' | Approach | 'leave'>([
      { label: 'Combatti', detail: `Bandecus, livello ${DRAGON_LEVEL}. Da questo scontro non si scappa.`, value: 'combattere' },
      { label: 'Tratta', detail: 'Convincerlo ad andarsene. Fa domande, e le risposte contano.', value: 'trattare', disabled: closed('trattare') },
      { label: 'Inganna', detail: 'Raccontargli qualcosa. Ha letto molto: serve una buona storia.', value: 'ingannare', disabled: closed('ingannare') },
      { label: 'Non ancora', detail: 'Uscire in punta di piedi.', value: 'leave' },
    ], true);
    if (!chosen || chosen === 'leave') { await voice.talk(DRAGON_LINES.leave); return; }
    let words: Words = {};
    if (chosen === 'combattere') await voice.talk(DRAGON_LINES.fight);
    else if (chosen === 'trattare') { markTried(session, chosen); words = await treat(context); }
    else {
      const id = await context.ask<TrickId>((Object.keys(TRICKS) as TrickId[]).map((value) => ({
        label: TRICKS[value].label, detail: TRICKS[value].detail, value, disabled: value === 'registro' && !session.ledger ? 'Non ce l\'avete.' : undefined,
      })), true);
      if (!id) continue;
      markTried(session, chosen);
      words = await trick(id, context);
    }
    if ('ending' in words) { context.end(words); return; }
    if (await context.fight('bandecus', DRAGON_LEVEL, { angry: words.angry }) !== 'won') { await context.defeat(); return; }
    await context.talk(DRAGON_LINES.won);
    context.end({ ending: 'combattere', variant: 'battaglia' });
    return;
  }
}

export const DRAGON_TALK: Interaction = { id: 'bandecus', matches: (_target, kind) => kind === 'dragon', run: (_target, context) => meetDragon(context) };
