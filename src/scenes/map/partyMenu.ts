import { applyItem, ITEMS, type ItemId } from '../../core/battle';
import { BREW_IDS, BREWS, type BrewId } from '../../core/brews';
import { MAX_LEVEL, xpToNext, type HeroState } from '../../core/heroState';
import { heroTexture } from '../../art/fighters';
import { BOSS_IDS, BOSSES } from '../../data/bosses';
import { RING_NOTE } from '../../data/caveLines';
import { passiveLine, RELICS } from '../../data/heroCombat';
import { SUIT } from '../../data/outfits';
import { placeName } from '../../data/zones';
import type { Option } from '../../ui/battleUi';
import type { MapContext } from './context';

/** Mette o toglie il vestito trovato, e lo si vede subito sulla mappa. */
export function dress(hero: HeroState, on: boolean, { members }: Pick<MapContext, 'members'>): void {
  if (on) hero.outfit = SUIT.id; else delete hero.outfit;
  members.find(({ id }) => id === hero.id)?.sprite.setTexture(heroTexture('walk', hero));
}

/** Cose da tenere, una volta trovate. */
const keepsakes = ({ ledger, opened }: MapContext['session']): string => {
  const things = [ledger && 'il registro delle offerte', opened.has('ultima-pagina') && 'l\'ultima pagina'].filter(Boolean).join(', ');
  return `${things && ` Nello zaino: ${things}.`}${opened.has('anello-scarico') ? ` ${RING_NOTE}` : ''}`;
};

/** Vero se si è scelto di uscire dal gioco. */
export async function partyMenu(context: MapContext): Promise<boolean> {
  const { session } = context;
  const { bag, party } = session;
  for (;;) {
    const seals = BOSS_IDS.filter((id) => session.bosses[id]).map((id) => BOSSES[id].seal);
    const options: Option<number | 'seals' | 'save' | 'title'>[] = party.map((hero, index) => ({
      label: hero.name, value: index, disabled: hero.hp <= 0 ? 'KO.' : undefined,
      detail: `Liv. ${hero.level} · PF ${hero.hp}/${hero.maxHp} · Fatica ${hero.fatigue}/${hero.maxFatigue} · Esp. ${hero.level < MAX_LEVEL ? `${hero.xp}/${xpToNext(hero.level)}` : 'al massimo'}${hero.status ? ' · Avvelenato' : ''}${hero.armed ? ` · ${RELICS[hero.id].name}` : ''}. ${passiveLine(hero.id)}`,
    }));
    options.push(
      { label: `Sigilli ${seals.length}/${BOSS_IDS.length}`, value: 'seals', detail: `${seals.join(', ') || 'Nessuno, per ora'}.${keepsakes(session)}` },
      { label: 'Salva', detail: `${placeName(context.map.id, context.members[0]!.to)} · Monete: ${bag.coins}. Sostituisce il salvataggio precedente.`, value: 'save' },
      { label: 'Esci', detail: 'Torna al titolo. Da lì si continua o si ricomincia.', value: 'title' },
    );
    const chosen = await context.ask(options, true);
    if (chosen === undefined) return false;
    if (chosen === 'seals') continue;
    if (chosen === 'save') {
      await context.talk([['', context.save() ? 'Partita salvata.' : 'Il browser non permette di salvare. Succede in navigazione privata o se lo spazio è finito.']]);
      return false;
    }
    if (chosen === 'title') {
      const detail = 'Ciò che non hai salvato va perso.';
      const sure = await context.ask([{ label: 'No, resta', detail, value: false }, { label: 'Sì, esci', detail, value: true }], true);
      if (sure) { context.toTitle(); return true; }
      continue;
    }
    const hero = party[chosen]!;
    const rare: Option<ItemId | BrewId>[] = BREW_IDS.filter((id) => bag.brews?.[id]).map((id) => ({ label: `${BREWS[id].name} ×${bag.brews![id]}`, detail: BREWS[id].note, value: id, disabled: 'Si beve in battaglia.' }));
    const clothes: Option<'vesti'>[] = hero.id === SUIT.hero && session.looted.has(SUIT.crate)
      ? [{ label: hero.outfit ? 'Rimetti il cappotto' : 'Vesti la tutina', detail: `${SUIT.name}. ${SUIT.note}`, value: 'vesti' }] : [];
    const item = await context.ask<ItemId | BrewId | 'vesti'>([...(Object.keys(ITEMS) as ItemId[]).map((id) => ({
      label: `${ITEMS[id].name} ×${bag.items[id]}`, detail: `${ITEMS[id].note} Per ${hero.name}.`, value: id, disabled: bag.items[id] > 0 ? undefined : 'Finito.',
    })), ...clothes, ...rare], true);
    if (item === 'vesti') dress(hero, !hero.outfit, context);
    else if (item && item in ITEMS) applyItem(bag, item as ItemId, hero);
  }
}
