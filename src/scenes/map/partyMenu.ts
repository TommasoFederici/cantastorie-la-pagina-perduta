import { audio } from '../../audio/player';
import { applyItem, ITEMS, listed, type ItemId } from '../../core/battle';
import { BREW_IDS, BREWS } from '../../core/brews';
import type { HeroState } from '../../core/heroState';
import { heroTexture } from '../../art/fighters';
import { BOSS_IDS, BOSSES } from '../../data/bosses';
import { RING_NOTE } from '../../data/caveLines';
import type { HeroId } from '../../data/heroes';
import { SUIT } from '../../data/outfits';
import { placeName } from '../../data/zones';
import { audioMenu } from '../../ui/audioMenu';
import type { Option } from '../../ui/battleUi';
import type { MapContext } from './context';

/** Mette o toglie il vestito trovato, e lo si vede subito sulla mappa. */
export function dress(hero: HeroState, on: boolean, { members }: Pick<MapContext, 'members'>): void {
  if (on) hero.outfit = SUIT.id; else delete hero.outfit;
  members.find(({ id }) => id === hero.id)?.sprite.setTexture(heroTexture('walk', hero));
}

/** Vero se si è scelto di uscire dal gioco. */
export async function partyMenu(context: MapContext): Promise<boolean> {
  const { session } = context;
  for (;;) {
    const seals = BOSS_IDS.filter((id) => session.bosses[id]).map((id) => BOSSES[id].seal);
    const chosen = await context.ask<'heroes' | 'bag' | 'save' | 'audio' | 'title'>([
      { label: 'Eroi', detail: `In testa: ${session.party[0]!.name}. Sigilli: ${seals.length}/${BOSS_IDS.length}.`, value: 'heroes' },
      { label: 'Zaino', detail: `Monete: ${session.bag.coins}. ${seals.join(', ') || 'Nessun sigillo, per ora'}.`, value: 'bag' },
      { label: 'Salva', detail: `${placeName(context.map.id, context.members[0]!.to)}. Sostituisce il salvataggio precedente.`, value: 'save' },
      { label: 'Audio', detail: 'Volume di musica ed effetti.', value: 'audio' },
      { label: 'Esci', detail: 'Torna al titolo. Da lì si continua o si ricomincia.', value: 'title' },
    ], true);
    if (chosen === undefined) return false;
    if (chosen === 'heroes') await heroes(context);
    if (chosen === 'bag') await backpack(context);
    if (chosen === 'audio') await audioMenu((options, canCancel) => context.ask(options, canCancel));
    if (chosen === 'save') {
      await context.talk([['', context.save() ? 'Partita salvata.' : 'Il browser non permette di salvare. Succede in navigazione privata o se lo spazio è finito.']]);
      return false;
    }
    if (chosen === 'title') {
      const detail = 'Ciò che non hai salvato va perso.';
      const sure = await context.ask([{ label: 'No, resta', detail, value: false }, { label: 'Sì, esci', detail, value: true }], true);
      if (sure) { context.toTitle(); return true; }
    }
  }
}

// --- Eroi ---

const condition = ({ level, hp, maxHp, fatigue, maxFatigue, status }: HeroState): string =>
  `Liv. ${level} · ${hp <= 0 ? 'KO' : `PF ${hp}/${maxHp}`} · Fatica ${fatigue}/${maxFatigue}${status ? ' · Avvelenato' : ''}`;

async function heroes(context: MapContext): Promise<void> {
  for (;;) {
    const id = await context.ask<HeroId>(context.session.party.map((hero) => ({ label: hero.name, detail: condition(hero), value: hero.id })), true);
    if (!id) return;
    await heroPage(id, context);
  }
}

async function heroPage(id: HeroId, context: MapContext): Promise<void> {
  const { session } = context;
  const hero = session.party.find((other) => other.id === id)!;
  for (;;) {
    // I sali possono rialzarlo mentre si guarda la scheda.
    const down = hero.hp <= 0 ? 'È KO.' : undefined;
    context.showHero(hero);
    // Chi fa le veci di un capogruppo a terra può prendergli il posto.
    const leads = (session.line?.[0] ?? session.party[0]!.id) === id;
    const chosen = await context.ask<'lead' | 'item' | 'dress'>([
      { label: 'Imposta come capogruppo', detail: 'Cammina davanti, parla per tutti e nei duelli entra per primo.', value: 'lead', disabled: leads ? 'È già in testa.' : down },
      { label: 'Usa un oggetto', detail: `Dallo zaino, per ${hero.name}.`, value: 'item', disabled: down && !session.bag.items.sali ? down : undefined },
      ...(id === SUIT.hero && session.looted.has(SUIT.crate) ? [{ label: hero.outfit ? 'Rimetti il cappotto' : 'Vesti la tutina', detail: `${SUIT.name}. ${SUIT.note}`, value: 'dress' as const, disabled: down }] : []),
    ], true);
    if (chosen === 'lead') context.setLeader(id);
    else if (chosen === 'dress') dress(hero, !hero.outfit, context);
    else if (chosen === 'item') {
      const item = await context.ask(usable(context, hero), true);
      if (item) use(item, hero, context);
    } else { context.showHero(); return; }
  }
}

// --- Zaino ---

/** Perché un oggetto non serve a quell'eroe, oppure undefined. */
const unfit = (id: ItemId, { hp }: HeroState): string | undefined => (ITEMS[id].on === 'fallen' ? hp > 0 : hp <= 0) ? (hp > 0 ? 'È in piedi.' : 'È KO.') : undefined;

/** Con `hero` solo ciò che serve a lui, altrimenti ciò che serve ad almeno uno del gruppo. */
const usable = ({ session: { bag, party } }: MapContext, hero?: HeroState): Option<ItemId>[] => listed(bag).map((id) => ({
  label: `${ITEMS[id].name} ×${bag.items[id]}`, detail: `${ITEMS[id].note}${hero ? ` Per ${hero.name}.` : ''}`, value: id,
  disabled: !bag.items[id] ? 'Finito.' : ITEMS[id].on === 'foes' ? 'Si lancia in battaglia.' : hero ? unfit(id, hero) : party.every((other) => unfit(id, other)) ? 'Nessuno è KO.' : undefined,
}));

function use(item: ItemId, hero: HeroState, context: MapContext): void {
  applyItem(context.session.bag, item, hero);
  audio.play('pozione');
  // Se si rialza il capogruppo, torna in testa.
  if (ITEMS[item].on === 'fallen') context.regroup();
}

/** Ciò che si guarda e basta: pozioni rare e cose da tenere. */
function kept({ session: { bag, ledger, opened } }: MapContext): Option<ItemId>[] {
  const thing = (label: string, detail: string, disabled = 'Da tenere.'): Option<ItemId> => ({ label, detail, value: 'infuso', disabled });
  return [
    ...BREW_IDS.filter((id) => bag.brews?.[id]).map((id) => thing(`${BREWS[id].name} ×${bag.brews![id]}`, BREWS[id].note, 'Si beve in battaglia.')),
    ...(ledger ? [thing('Registro delle offerte', 'Tutte le offerte a Bandecus. Quelle arrivate sono in nero, le altre in verde.')] : []),
    ...(opened.has('ultima-pagina') ? [thing('L\'ultima pagina', 'Piegata in quattro. Era sotto la corona di Gozzo.')] : []),
    ...(opened.has('anello-scarico') ? [thing('Anello scarico', RING_NOTE)] : []),
  ];
}

async function backpack(context: MapContext): Promise<void> {
  const { party } = context.session;
  for (;;) {
    const item = await context.ask([...usable(context), ...kept(context)], true);
    if (!item) return;
    const id = await context.ask<HeroId>(party.map((hero) => ({ label: hero.name, detail: `${condition(hero)}. ${ITEMS[item].note}`, value: hero.id, disabled: unfit(item, hero) })), true);
    if (id) use(item, party.find((hero) => hero.id === id)!, context);
  }
}
