import { applyItem, ITEMS, type ItemId } from '../../core/battle';
import { BREW_IDS, BREWS, type BrewId } from '../../core/brews';
import { MAX_LEVEL, xpToNext } from '../../core/heroState';
import { BOSS_IDS, BOSSES } from '../../data/bosses';
import { passiveLine, RELICS } from '../../data/heroCombat';
import { placeName } from '../../data/zones';
import type { Option } from '../../ui/battleUi';
import type { MapContext } from './context';

export async function partyMenu(context: MapContext): Promise<void> {
  const { session } = context;
  const { bag, party } = session;
  for (;;) {
    const seals = BOSS_IDS.filter((id) => session.bosses[id]).map((id) => BOSSES[id].seal);
    const options: Option<number | 'seals' | 'save' | 'title'>[] = party.map((hero, index) => ({
      label: hero.name, value: index, disabled: hero.hp <= 0 ? 'KO.' : undefined,
      detail: `Liv. ${hero.level} · PF ${hero.hp}/${hero.maxHp} · Fatica ${hero.fatigue}/${hero.maxFatigue} · Esp. ${hero.level < MAX_LEVEL ? `${hero.xp}/${xpToNext(hero.level)}` : 'al massimo'}${hero.status ? ' · Avvelenato' : ''}${hero.armed ? ` · ${RELICS[hero.id].name}` : ''}. ${passiveLine(hero.id)}`,
    }));
    options.push(
      { label: `Sigilli ${seals.length}/${BOSS_IDS.length}`, value: 'seals', detail: `${seals.join(', ') || 'Nessuno, per ora'}.${session.ledger ? ' Nello zaino: il registro delle offerte.' : ''}` },
      { label: 'Salva', detail: `${placeName(context.map.id, context.members[0]!.to)} · Monete: ${bag.coins}. Sostituisce il salvataggio precedente.`, value: 'save' },
      { label: 'Esci', detail: 'Torna al titolo. Da lì si continua o si ricomincia.', value: 'title' },
    );
    const chosen = await context.ask(options, true);
    if (chosen === undefined) return;
    if (chosen === 'seals') continue;
    if (chosen === 'save') {
      await context.talk([['', context.save() ? 'Partita salvata.' : 'Il browser non permette di salvare. Succede in navigazione privata o se lo spazio è finito.']]);
      return;
    }
    if (chosen === 'title') {
      const detail = 'Ciò che non hai salvato va perso.';
      const sure = await context.ask([{ label: 'No, resta', detail, value: false }, { label: 'Sì, esci', detail, value: true }], true);
      if (sure) { context.toTitle(); return; }
      continue;
    }
    const hero = party[chosen]!;
    const rare: Option<ItemId | BrewId>[] = BREW_IDS.filter((id) => bag.brews?.[id]).map((id) => ({ label: `${BREWS[id].name} ×${bag.brews![id]}`, detail: BREWS[id].note, value: id, disabled: 'Si beve in battaglia.' }));
    const item = await context.ask([...(Object.keys(ITEMS) as ItemId[]).map((id) => ({
      label: `${ITEMS[id].name} ×${bag.items[id]}`, detail: `${ITEMS[id].note} Per ${hero.name}.`, value: id, disabled: bag.items[id] > 0 ? undefined : 'Finito.',
    })), ...rare], true);
    if (item && item in ITEMS) applyItem(bag, item as ItemId, hero);
  }
}
