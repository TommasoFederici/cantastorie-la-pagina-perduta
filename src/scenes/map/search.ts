import { audio } from '../../audio/player';
import { ITEMS, type ItemId } from '../../core/battle';
import { BREWS } from '../../core/brews';
import { breakOne, bruise, decipher, doer, search, wasForced } from '../../core/checks';
import type { Cell } from '../../core/grid';
import { ledgerTalk } from '../../data/bosses';
import type { Line } from '../../data/dialogues';
import { SUIT } from '../../data/outfits';
import { HOUSES, LEDGER_GRAVE, LOOT, RUNES, SHELVES, type Loot, type Rune } from '../../data/village';
import { zoneAt } from '../../data/zones';
import { isOn, spotName } from '../../data/maps';
import { same, type Interaction, type MapContext } from './context';
import { tell } from './narrator';
import { dress } from './partyMenu';

/** Cassa o scaffale: una volta sola, comunque vada. */
async function rummage(key: string, loot: Loot, context: MapContext): Promise<void> {
  const { session, rng } = context;
  if (session.looted.has(key)) { await context.talk([['Cantastorie', 'Lì avevano già frugato. Restava la polvere, e la lasciarono per educazione.']]); return; }
  await tell('prova', context);
  const { hero, bonus } = doer(session.party, 'investigare');
  audio.play('frugare');
  await context.talk([['', `${hero.name} fruga. Prova: d20 + ${bonus}.`]]);
  const smashed = HOUSES.some(({ id, crate }) => crate === key && wasForced(session, id));
  const { check, result, gains } = search(session, key, smashed ? breakOne(loot) : loot, rng);
  await context.showRoll(check, { ragno: ['Cantastorie', 'Qualcosa si mosse, e aveva più gambe di loro.'] as const, trappola: ['Cantastorie', 'Clic. Non era un bel clic.'] as const, poco: 'La prova fallisce.', bottino: 'La prova riesce!', raro: 'Colpo di fortuna!' }[result]);
  if (result === 'ragno') {
    const [min] = zoneAt(context.members[0]!.to, context.map.id)!.levels;
    if (await context.fight('ragno', min) === 'lost') await context.defeat();
    return;
  }
  if (result === 'trappola') { await context.talk([['Cantastorie', 'Era una trappola per topi, taglia unica.'], ['', `${hero.name} perde ${bruise(hero, rng, 'trap')} PF.`]]); return; }
  const found = [...(gains.coins ? [`${gains.coins} monete`] : []), ...(Object.entries(gains.items) as [ItemId, number][]).filter(([, count]) => count > 0).map(([item, count]) => `${ITEMS[item].name} ×${count}`)];
  const lines: Line[] = [['Cantastorie', result === 'poco' ? 'C\'erano solo spiccioli. Il resto, se c\'era, rimase ben nascosto.' : loot.text]];
  if (smashed && result !== 'poco') lines.push(['Cantastorie', 'Qualcosa si era rotto quando la porta era caduta. Nessuno guardò Sigrid.']);
  if (found.length) lines.push(['', `Ottieni: ${found.join(', ')}.`]);
  if (gains.brew) lines.push(['Cantastorie', BREWS[gains.brew].found], ['', `Ottieni: ${BREWS[gains.brew].name}! ${BREWS[gains.brew].note} Si beve in battaglia.`]);
  await context.talk(lines);
}

/** Una runa già toccata non brilla più. */
export function dim(key: string, props: MapContext['props']): void {
  const [x, y] = key.split(',').map(Number);
  props.at({ x: x!, y: y! })?.setTint(0x6a6a88);
}
async function readRune(key: string, rune: Rune, context: MapContext): Promise<void> {
  const { session, rng } = context;
  if (session.looted.has(key)) { await context.talk([['Cantastorie', 'La runa era spenta. La pietra aveva detto tutto quello che aveva da dire.']]); return; }
  await tell('prova', context);
  const { hero, bonus } = doer(session.party, 'decifrare');
  await context.talk([['Cantastorie', `C'era una pietra incisa, tiepida. ${hero.name} provò a leggerla.`], ['', `Prova: d20 + ${bonus}.`]]);
  const { check, gains } = decipher(session, key, rune, rng);
  await context.showRoll(check);
  if (check.success) audio.play('runa');
  dim(key, context.props);
  // Le battute sono di Axel: se è a terra resta solo il Cantastorie.
  const mine = (lines: readonly Line[]) => (hero.id === 'axel' ? lines : lines.filter(([who]) => who === 'Cantastorie'));
  if (!check.success) { await context.talk([...mine(rune.missed), ['', `${hero.name} perde ${bruise(hero, rng, 'rune')} PF.`]]); return; }
  const lines: Line[] = [...mine(rune.read), ['Cantastorie', 'Un calore gentile passò da uno all\'altro, e la stanchezza svanì.']];
  if (gains.coins) lines.push(['', `Ottieni: ${gains.coins} monete.`]);
  if (gains.brew) lines.push(['', `Ottieni: ${BREWS[gains.brew].name}! ${BREWS[gains.brew].note} Si beve in battaglia.`]);
  await context.talk(lines);
}

/** La cassa della tutina: niente prova. Si può indossare subito, o più tardi dal menu del gruppo. */
export const SUIT_CRATE: Interaction = {
  id: 'tutina',
  matches: (target, kind, context) => kind === 'crates' && nameAt(target, context) === SUIT.crate,
  run: async (_target, context) => {
    const { session: { looted, party } } = context;
    if (looted.has(SUIT.crate)) { await context.talk([['Cantastorie', 'La cassa era vuota. Il cavallo non c\'era mai stato.']]); return; }
    looted.add(SUIT.crate);
    audio.play('frugare');
    const standing = party.filter(({ hp }) => hp > 0).map(({ name }) => name);
    const hero = party.find(({ id }) => id === SUIT.hero);
    const awake = !!hero && hero.hp > 0;
    // Senza Esau restano solo i fatti: gli altri rispondono a lui.
    await context.talk(SUIT.found.filter(([who]) => who === 'Cantastorie' || (awake && standing.includes(who))));
    if (!awake) { await context.talk([['Cantastorie', 'La misero nello zaino. Era della misura di Esau.']]); return; }
    const wear = await context.ask([{ label: 'Indossala', detail: SUIT.note, value: true }, { label: 'Non ora', detail: 'Si può cambiare idea dal menu del gruppo.', value: false }], true);
    if (wear) dress(hero, true, context);
    await context.talk([['Cantastorie', wear ? SUIT.wear : SUIT.keep]]);
  },
};

const lootOf = (spot: string): Loot | undefined => LOOT[spot] ?? SHELVES[spot];
const nameAt = (target: Cell, { map }: MapContext): string => spotName(map.id, target);
export const LOOT_SPOT: Interaction = {
  id: 'cassa',
  matches: (target, kind, context) => (kind === 'crates' || kind === 'shelf') && !!lootOf(nameAt(target, context)),
  run: (target, context) => rummage(nameAt(target, context), lootOf(nameAt(target, context))!, context),
};
export const RUNE: Interaction = {
  id: 'runa',
  matches: (target, _kind, context) => !!RUNES[nameAt(target, context)],
  run: (target, context) => readRune(nameAt(target, context), RUNES[nameAt(target, context)]!, context),
};
export const LEDGER: Interaction = {
  id: 'registro',
  matches: (target, _kind, { session, map }) => !session.ledger && isOn(map.id, {}) && same(target, LEDGER_GRAVE),
  run: (_target, context) => {
    const { session } = context;
    session.ledger = true;
    return context.talk(ledgerTalk(session.party.filter(({ hp }) => hp > 0).map(({ name }) => name)));
  },
};
