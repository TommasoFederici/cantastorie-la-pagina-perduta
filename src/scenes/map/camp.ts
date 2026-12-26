import { audio } from '../../audio/player';
import { heroTexture } from '../../art/fighters';
import { walkerFrame } from '../../art/walkers';
import { ITEM_IDS, ITEMS, type ItemId } from '../../core/battle';
import { directionBetween, type Cell } from '../../core/grid';
import { arm } from '../../core/heroState';
import { STAKES, wager, WELL_CHEAT } from '../../core/pastimes';
import { WORLD } from '../../core/save';
import { freeCaptive } from '../../core/session';
import { VIGILS } from '../../data/campfire';
import { bookTalk, orticaWelcome, RESCUES, type Line } from '../../data/dialogues';
import { RELICS } from '../../data/heroCombat';
import { HEROES, type HeroId } from '../../data/heroes';
import { spotName } from '../../data/maps';
import { RELIC_SPOTS, WELL, WELL_NOTE } from '../../data/village';
import { ORTICA, ORTICA_DOOR, ORTICA_MAP } from '../../data/world';
import type { Option } from '../../ui/battleUi';
import { leaderTale } from '../../data/narrator';
import { tell } from './narrator';
import { nameOf, same, type Captive, type Interaction, type MapContext, type Relic } from './context';

/** Biglietto già letto, salvato insieme ai passaggi aperti. */
const NOTE = 'biglietto-graele';
const NOTE_DISTANCE = 6;
const PRICES: Record<ItemId, number> = { infuso: 8, nonna: 20, miele: 12, sali: 30, petardo: 15 };
/** Indizio sul libro, salvato insieme ai passaggi aperti. */
const BOOK_CLUE = 'indizio-ortica';

async function rescue(captive: Captive, context: MapContext): Promise<void> {
  const { session } = context;
  const { guard, cell, respawn } = captive.prison;
  if (!session.defeated.has(guard)) { await context.talk([[nameOf(captive.id), 'Prima la guardia. Io non mi muovo, evidentemente.']]); return; }
  const [body, cage] = captive.parts;
  if (cage) { await context.tween(cage, { alpha: 0 }, 350); cage.destroy(); }
  body!.setFrame(walkerFrame(directionBetween(cell, context.members[0]!.to) ?? 'down', 0));
  audio.jingle('compagno');
  await context.talk(RESCUES[captive.id][session.party[0]!.id] ?? []);
  body!.destroy();
  context.captives = context.captives.filter((other) => other !== captive);
  freeCaptive(session, captive.id);
  context.addMember(captive.id, cell);
  context.restoreAll();
  context.respawn = respawn;
  context.respawnMap = context.map.id;
  const count = session.party.length;
  await context.talk([
    ['Cantastorie', `E ${nameOf(captive.id)} si unì a loro. Tutti ripresero fiato.`],
    ['Cantastorie', count < 4 ? 'Adesso bastavano per spostare il prossimo sbarramento.' : 'Erano di nuovo in quattro. Lo sbarramento a nord portava al ponte.'],
  ]);
  if (count === 2) {
    await tell('compagno', context);
    await context.talk(leaderTale(session.party[0]!.name));
  }
}

async function visitOrtica(context: MapContext): Promise<void> {
  const { session } = context;
  const standing = () => session.party.filter(({ hp }) => hp > 0).map(({ id }) => id);
  if (!session.metOrtica) {
    session.metOrtica = true;
    context.respawn = ORTICA_DOOR;
    context.respawnMap = ORTICA_MAP;
    await context.talk(orticaWelcome(standing()));
    await tell('ortica', context);
  } else await context.talk([['Nonna Ortica', 'Ancora vivi. Bene. Fermi, che brucia.']]);
  context.restoreAll();
  audio.play('cura');
  await context.talk([['', context.save() ? 'Il gruppo recupera i PF e smaltisce la Fatica. Partita salvata.' : 'Il gruppo recupera i PF e smaltisce la Fatica.']]);
  const { bag } = session;
  for (;;) {
    const options: Option<ItemId | 'libro'>[] = ITEM_IDS.map((item) => ({
      label: `${ITEMS[item].name} · ${PRICES[item]} monete`, detail: `${ITEMS[item].note} Ne hai ${bag.items[item] ?? 0}. Monete: ${bag.coins}.`, value: item,
      disabled: bag.coins < PRICES[item] ? 'Monete insufficienti.' : undefined,
    }));
    if (session.party.length === HEROES.length) options.push({ label: 'Chiedi del libro', detail: 'Nonna Ortica sa più di quanto venda.', value: 'libro' });
    const bought = await context.ask(options, true);
    if (!bought) return;
    if (bought === 'libro') {
      session.opened.add(BOOK_CLUE);
      await context.talk(bookTalk(session.opened, standing()));
      continue;
    }
    audio.play('monete');
    bag.coins -= PRICES[bought];
    bag.items[bought] = (bag.items[bought] ?? 0) + 1;
  }
}

async function recover(relic: Relic, context: MapContext): Promise<void> {
  const { guardian, before, found } = RELIC_SPOTS[relic.id];
  await context.talk(before);
  if (guardian) {
    const result = await context.fight(guardian.foe, guardian.level);
    if (result === 'lost') await context.defeat();
    if (result !== 'won') return;
  }
  const index = context.session.party.findIndex((hero) => hero.id === relic.id);
  const hero = context.session.party[index]!;
  context.relics = context.relics.filter((other) => other !== relic);
  await context.tween(relic.sprite, { y: relic.sprite.y - 10, alpha: 0 }, 500);
  relic.sprite.destroy();
  audio.jingle('ritrovato');
  arm(hero);
  context.members[index]!.sprite.setTexture(heroTexture('walk', hero));
  await context.talk([['', `${hero.name} ritrova: ${RELICS[hero.id].name}!`], ...found, ['', RELICS[hero.id].effect]]);
}

/** Il riposo a schermo nero, in millisecondi: si fa buio, silenzio, si dorme, torna la luce. */
const NIGHT = { fall: 700, dark: 500, sleep: 900, rise: 1000 };
/** Riposo, e una volta per eroe una veglia. */
async function rest(target: Cell, context: MapContext): Promise<void> {
  const { director, session } = context;
  const { party, opened } = session;
  await director.fadeOut(NIGHT.fall);
  audio.jingle('riposo');
  context.restoreAll();
  await director.pause(NIGHT.dark);
  await context.talk([['Cantastorie', 'Qualcuno aveva lasciato acceso un falò. Si riposarono.']]);
  await director.pause(NIGHT.sleep);
  await director.fadeIn(NIGHT.rise);
  await context.talk([['', 'Il gruppo recupera i PF e smaltisce la Fatica.']]);
  const spot = `falo-${spotName(context.map.id, target)}`;
  const awake = party.filter(({ id }) => !opened.has(`veglia-${id}`));
  if (party.length < HEROES.length || opened.has(spot) || session.boon || !awake.length) return;
  const chosen = await context.ask<HeroId>(awake.map(({ id }) => ({ label: VIGILS[id].label, detail: VIGILS[id].detail, value: id })), true);
  if (!chosen) return;
  opened.add(spot).add(`veglia-${chosen}`);
  session.boon = chosen;
  await context.talk([...VIGILS[chosen].lines, ['', VIGILS[chosen].boon]]);
}

/** Il pozzo scommette. Male, ma volentieri. */
async function gamble(context: MapContext): Promise<void> {
  const { bag, party } = context.session;
  await context.talk([['Cantastorie', 'Il pozzo era profondo. Dal fondo saliva una voce, e un rumore di dadi.'], ['Il pozzo', 'Un tiro a testa, vince il più alto. Pago il doppio. A pari vinco io: è casa mia.']]);
  for (;;) {
    const stake = await context.ask<number>([
      ...STAKES.map((value) => ({ label: `${value} monete`, detail: `Monete: ${bag.coins}.`, value, disabled: bag.coins < value ? 'Monete insufficienti.' : undefined })),
      { label: 'Lascia stare', detail: 'Il pozzo ha tutto il tempo.', value: 0 },
    ], true);
    if (!stake) return;
    audio.play('monete');
    const { mine, his, won } = wager(bag, stake, context.rng);
    await context.showRoll({ die: mine, bonus: 0, target: 0, success: true }, `Il vostro dado: ${mine}.`);
    const lines: Line[] = [['Il pozzo', his === WELL_CHEAT ? 'Ventuno.' : `Io ${his}.`]];
    if (his === WELL_CHEAT) {
      if (party.some(({ id }) => id === 'esau')) lines.push(['Esau', 'Un dado a venti facce non fa ventuno.']);
      lines.push(['Il pozzo', 'Volete scendere a controllare?']);
    }
    lines.push(['Cantastorie', won ? `Dal buio volarono fuori ${stake * 2} monete. Una era bagnata.` : `${stake} monete caddero nel pozzo. Il tonfo arrivò dopo un po'.`]);
    await context.talk(lines);
  }
}

/** Il biglietto di Graele al pozzo, finché ha senso cercarla. Si legge da solo, avvicinandosi: undefined se non è il momento. */
export function wellNote({ x, y }: Cell, { session, map }: MapContext): readonly Line[] | undefined {
  const near = Math.max(Math.abs(x - WELL.x), Math.abs(y - WELL.y)) <= NOTE_DISTANCE;
  if (map.id !== WORLD || !near || session.party.length < HEROES.length || session.bosses.gramigna || session.opened.has(NOTE)) return undefined;
  session.opened.add(NOTE);
  return WELL_NOTE;
}

const captiveAt = (target: Cell, { captives }: MapContext) => captives.find(({ prison }) => same(prison.cell, target));
export const CAPTIVE: Interaction = {
  id: 'prigioniero',
  matches: (target, _kind, context) => !!captiveAt(target, context),
  run: (target, context) => rescue(captiveAt(target, context)!, context),
};
const relicAt = (target: Cell, { relics }: MapContext) => relics.find(({ cell }) => same(cell, target));
export const RELIC: Interaction = {
  id: 'oggetto-personale',
  matches: (target, _kind, context) => !!relicAt(target, context),
  run: (target, context) => recover(relicAt(target, context)!, context),
};
export const ORTICA_VISIT: Interaction = {
  id: 'ortica',
  matches: (target, _kind, { map }) => map.id === ORTICA_MAP && same(target, ORTICA),
  run: (_target, context) => visitOrtica(context),
};
export const FIRE: Interaction = { id: 'falo', matches: (_target, kind) => kind === 'fire', run: rest };
export const WELL_GAME: Interaction = { id: 'pozzo', matches: (_target, kind) => kind === 'well', run: (_target, context) => gamble(context) };
