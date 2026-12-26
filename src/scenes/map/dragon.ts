import { audio } from '../../audio/player';
import { allRead, canHandOver, hasTried, knowsBlank, markHandedOver, markTried, readers, revealBlank, strikeDown, treatBonus, trickBonus, type Approach } from '../../core/finale';
import { BOOKS_PLEA } from '../../data/books';
import { DRAGON_LEVEL } from '../../data/bosses';
import { FAREWELL } from '../../data/cutscenes';
import type { Line } from '../../data/dialogues';
import { DRAGON_LINES, HAND_OVER, type Outcome } from '../../data/finale';
import type { HeroId } from '../../data/heroes';
import { goldBonus, OFFER_BONUS, OFFERS, TREAT, TREAT_KNOWN, type OfferId, type Scene } from '../../data/parley/treat';
import { TRICKS, type TrickId } from '../../data/parley/trick';
import { parleyTarget, rollParley } from '../../engine/parley';
import { placeMusic } from './music';
import { spoken, type Interaction, type MapContext } from './context';
import { discuss, holdParley } from './parley';

const DONE = 'Ci avete già provato. Bandecus ha buona memoria.';
const KNOWN = 'Sa già che è bianca.';
/** «Dategli la pagina»: quanto restano a terra alla luce e quanto dura il silenzio al buio, in millisecondi. */
const FALL = { lying: 900, fade: 500, dark: 700 };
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
  const parley = knowsBlank(session) ? TREAT_KNOWN : TREAT;
  const chosen = await discuss(parley, voice);
  // Nella terza domanda la pagina è finita sul libro, e lui l'ha vista.
  revealBlank(session);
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
  if (allRead(session)) await voice.talk(BOOKS_PLEA);
  const bonus = treatBonus(session, offer === 'oro' ? goldBonus(bag.coins) : OFFER_BONUS[offer]);
  const success = await context.showRoll(rollParley(parleyTarget(parley, chosen), bonus, context.rng));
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
  // Solo il finale falso gli mette la pagina davanti agli occhi.
  if (!success && id === 'finale-falso') revealBlank(context.session);
  // Le anticipazioni lo offendono: comincia già col fiato trattenuto.
  return success ? { ending: 'ingannare', variant: id } : { angry: id === 'rivelazione' };
}

/** Muoiono tutti, ma solo per scena: PF, Fatica, stati, monete e fila non si toccano. */
async function handOver(context: MapContext): Promise<void> {
  const { director, members, session } = context;
  const voice = voices(context);
  markHandedOver(session);
  await voice.talk(HAND_OVER.before);
  audio.music();
  audio.play('caduta');
  try {
    for (const member of members) member.down = true;
    await director.pause(FALL.lying);
    await director.fadeOut(FALL.fade);
    await director.pause(FALL.dark);
    await voice.talk(HAND_OVER.fallen);
  } finally {
    // Prima che torni la luce: si rialzano al buio.
    for (const member of members) member.down = false;
  }
  audio.music('trattativa');
  await director.fadeIn(FALL.fade);
  await voice.talk(HAND_OVER.after);
}

/** Il saluto. `met` non si salva: chi ricarica dopo la rivelazione non si sente chiedere di nuovo la pagina. */
function greeting({ session, met }: MapContext): readonly Line[] {
  if (met.has('bandecus') || knowsBlank(session)) return DRAGON_LINES.again;
  return session.party.some(({ id, hp }) => id === 'esau' && hp > 0) ? DRAGON_LINES.before : DRAGON_LINES.beforeWithoutEsau;
}

/** Un ultimo sguardo a Bandecus, poi il nero e l'ultima pagina. */
async function finish(outcome: Outcome, context: MapContext): Promise<void> {
  audio.prepare(`finale-${outcome.ending}`);
  await context.film(FAREWELL);
  context.end(outcome);
}

async function meetDragon(context: MapContext): Promise<void> {
  const { session, met } = context;
  const voice = voices(context);
  // Prima di ogni scelta: a finale raggiunto si potrà ripartire da qui.
  context.remember();
  audio.music('trattativa');
  audio.prepare('bandecus');
  await voice.talk(greeting(context));
  met.add('bandecus');
  const closed = (approach: Approach) => (hasTried(session, approach) ? DONE : undefined);
  for (;;) {
    const chosen = await context.ask<'combattere' | Approach | 'consegnare' | 'leave'>([
      { label: 'Combatti', detail: `Bandecus, livello ${DRAGON_LEVEL}. Da questo scontro non si scappa.`, value: 'combattere' },
      { label: 'Tratta', detail: 'Convincerlo ad andarsene. Fa domande, e le risposte contano.', value: 'trattare', disabled: closed('trattare') },
      { label: 'Inganna', detail: 'Raccontargli qualcosa. Ha letto molto: serve una buona storia.', value: 'ingannare', disabled: closed('ingannare') },
      ...(canHandOver(session) ? [{ label: 'Dategli la pagina', detail: 'È quello che ha chiesto.', value: 'consegnare' as const }] : []),
      { label: 'Non ancora', detail: 'Uscire in punta di piedi.', value: 'leave' },
    ], true);
    if (!chosen || chosen === 'leave') { await voice.talk(DRAGON_LINES.leave); placeMusic(context); return; }
    if (chosen === 'consegnare') { await handOver(context); continue; }
    let words: Words = {};
    if (chosen === 'combattere') {
      await voice.talk(knowsBlank(session) ? DRAGON_LINES.fightKnown : DRAGON_LINES.fight);
      revealBlank(session);
    } else if (chosen === 'trattare') { markTried(session, chosen); words = await treat(context); }
    else {
      const id = await context.ask<TrickId>((Object.keys(TRICKS) as TrickId[]).map((value) => ({
        label: TRICKS[value].label, detail: TRICKS[value].detail, value,
        disabled: value === 'registro' ? (session.ledger ? undefined : 'Non ce l\'avete.') : knowsBlank(session) ? KNOWN : undefined,
      })), true);
      if (!id) continue;
      markTried(session, chosen);
      words = await trick(id, context);
    }
    if ('ending' in words) { await finish(words, context); return; }
    if (await context.fight('bandecus', DRAGON_LEVEL, { angry: words.angry }) !== 'won') { await context.defeat(); return; }
    await context.talk(DRAGON_LINES.won);
    await finish({ ending: 'combattere', variant: 'battaglia' }, context);
    return;
  }
}

export const DRAGON_TALK: Interaction = { id: 'bandecus', matches: (_target, kind) => kind === 'dragon', run: (_target, context) => meetDragon(context) };
