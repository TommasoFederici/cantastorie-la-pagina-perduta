import { audio } from '../../audio/player';
import { attempt, bruise, doer, hasKey, jam, jammed, openLock, type Skill } from '../../core/checks';
import type { EncounterGroup } from '../../core/encounters';
import type { Cell } from '../../core/grid';
import { BOSS_IDS, BOSSES, type BossId } from '../../data/bosses';
import type { Barrier } from '../../data/camp';
import { canStand } from '../../data/maps';
import { CAVE_WAY, GATEWAY, HOUSES, SHORTCUTS, type LockedHouse, type Shortcut } from '../../data/village';
import { BARRIERS, CELLAR_DOOR } from '../../data/world';
import { zoneAt } from '../../data/zones';
import { same, type Interaction, type MapContext } from './context';
import { explainChecks } from './firstCheck';
import { WORLD } from '../../core/save';
import { ambush } from './guards';

const CELLAR = 'cantina';
export const STONE_GATE = 'porta-di-pietra';
export const doorId = (id: BossId): string => `porta-${id}`;

export interface Passage { id: string; map: string; cells: readonly Cell[] }
/** Tutto ciò che si apre una volta per tutte, con il nome usato nei salvataggi. */
export const passages = (): Passage[] => [
  ...BARRIERS.map(({ id, xs, y }) => ({ id, map: WORLD, cells: xs.map((x) => ({ x, y })) })),
  ...SHORTCUTS.map(({ id, cells }) => ({ id, map: WORLD, cells })),
  { id: CELLAR, map: WORLD, cells: [CELLAR_DOOR] },
  ...BOSS_IDS.map((id) => ({ id: doorId(id), map: WORLD, cells: [BOSSES[id].door] })),
  ...HOUSES.map(({ id, door }) => ({ id, map: WORLD, cells: [door] })),
  { id: STONE_GATE, map: WORLD, cells: [...GATEWAY, ...CAVE_WAY] },
];

/** Si riprende da una casella calpestabile, o liberata da un passaggio già aperto. */
export const canResume = (map: string, at: Cell, opened: ReadonlySet<string>): boolean => canStand(map, at)
  || passages().some((passage) => passage.map === map && opened.has(passage.id) && passage.cells.some((cell) => same(cell, at)));

async function pushBarrier(barrier: Barrier, context: MapContext): Promise<void> {
  const { session, props } = context;
  const count = session.party.length;
  if (count < barrier.heroes) {
    await context.talk([['Cantastorie', `Erano tronchi pesanti. Servivano almeno ${barrier.heroes} persone, e ce n'${count === 1 ? 'era una' : `erano ${count}`}.`]]);
    return;
  }
  if (barrier.id === 'tronchi-villaggio' && !session.metOrtica) {
    await context.talk([['Cantastorie', 'Dalla casa sotto la palizzata arrivò una voce: «Prima vi fate vedere da me. Poi andate a farvi rovinare».']]);
    return;
  }
  const cells = barrier.xs.map((x) => ({ x, y: barrier.y }));
  audio.play('tronchi');
  await Promise.all(cells.map((cell, i) => { const image = props.at(cell)!; return context.tween(image, { x: image.x + (i ? 14 : -14), alpha: 0 }, 450); }));
  context.openCells(cells);
  session.opened.add(barrier.id);
  await context.talk([['Cantastorie', `In ${count} spostarono i tronchi. Il sentiero era libero.`]]);
}

async function clearBrambles(shortcut: Shortcut, context: MapContext): Promise<void> {
  if (context.members[0]!.facing !== shortcut.push) { await context.talk([['Cantastorie', "Erano rovi vivi, e di cattivo umore. Dall'altro lato i rami sembravano secchi."]]); return; }
  audio.play('rovi');
  await Promise.all(shortcut.cells.map((cell) => context.tween(context.props.at(cell)!, { alpha: 0 }, 450)));
  context.openCells(shortcut.cells);
  context.session.opened.add(shortcut.id);
  await context.talk([['Cantastorie', 'Da quella parte i rami erano secchi e si spezzarono. La scorciatoia restò aperta.']]);
}

async function openCellar(context: MapContext): Promise<void> {
  if (!context.session.defeated.has('balestriere')) { audio.play('porta-chiusa'); await context.talk([['Cantastorie', 'Era chiusa a chiave. Dentro qualcuno si schiarì la voce.']]); return; }
  audio.play('porta');
  await context.tween(context.props.at(CELLAR_DOOR)!, { alpha: 0 }, 300);
  context.openCells([CELLAR_DOOR]);
  context.session.opened.add(CELLAR);
  await context.talk([['Cantastorie', 'La chiave girò. La cantina era aperta.']]);
}

/** Casa chiusa: chiave, arnesi o spalla. */
async function tryDoor(house: LockedHouse, context: MapContext): Promise<void> {
  const { id, name, door, target, note } = house;
  const { session, rng, director } = context;
  const key = hasKey(session, house);
  await context.talk([['Cantastorie', key ? `La porta era chiusa, ma la chiave ce l'avevano: ${name}.` : note]]);
  if (!key) await explainChecks(context);
  const way = (skill: Skill) => { const { hero, bonus } = doer(session.party, skill); return `${hero.name}: d20 + ${bonus}.`; };
  const chosen = await context.ask<'chiave' | Skill>([
    { label: 'Chiave', detail: 'Si apre e basta.', value: 'chiave', disabled: key ? undefined : 'Non ce l\'avete.' },
    { label: 'Scassina', detail: way('scassinare'), value: 'scassinare', disabled: jammed(session, id) ? 'Serratura bloccata.' : undefined },
    { label: 'Abbatti', detail: `${way('abbattere')} Farà rumore.`, value: 'abbattere' },
  ], true);
  if (!chosen) return;
  if (chosen !== 'chiave') {
    const check = attempt(session.party, chosen, target, rng);
    if (!await context.showRoll(check)) {
      audio.play('porta-chiusa');
      if (chosen === 'scassinare') { jam(session, id); await context.talk([['Cantastorie', 'Qualcosa si spezzò nella serratura. Restavano la chiave, o le maniere forti.']]); return; }
      const lost = bruise(check.hero, rng, 'door');
      await context.talk([['Cantastorie', `La porta resse. ${check.hero.name} sostenne che stesse per cedere.`], ...(lost ? [['', `${check.hero.name} perde ${lost} PF.`] as const] : []), ['Cantastorie', 'Il rumore, intanto, aveva attirato qualcuno.']]);
      const groups = Object.keys(zoneAt(context.members[0]!.to, context.map.id)!.encounters!).filter((group) => group !== 'ragni') as EncounterGroup[];
      await ambush(groups[Math.floor(rng() * groups.length)]!, context, 'duel');
      return;
    }
  }
  const forced = chosen === 'abbattere';
  audio.play(forced ? 'sfondata' : 'porta');
  if (forced) director.shake(200, 0.01);
  await context.tween(context.props.at(door)!, { alpha: 0 }, forced ? 120 : 300);
  context.openCells([door]);
  openLock(session, id, forced);
  await context.talk([['Cantastorie', chosen === 'chiave' ? 'La chiave girò. La porta era aperta.' : forced ? 'La porta cadde. Dentro, qualcosa di fragile smise di esserlo.' : 'Uno scatto, e la porta si aprì. Senza un graffio.']]);
}

/** Tronchi, rovi e porte chiuse stanno tutti sulla mappa esterna. */
export const outside = ({ id }: { id: string }): boolean => id === WORLD;
const barrierAt = ({ x, y }: Cell) => BARRIERS.find((barrier) => barrier.y === y && barrier.xs.includes(x));
export const BARRIER: Interaction = {
  id: 'sbarramento',
  matches: (target, kind, { map }) => outside(map) && kind === 'barrier' && !!barrierAt(target),
  run: (target, context) => pushBarrier(barrierAt(target)!, context),
};
const shortcutAt = (target: Cell) => SHORTCUTS.find(({ cells }) => cells.some((cell) => same(cell, target)));
export const BRAMBLES: Interaction = {
  id: 'rovi',
  matches: (target, kind, { map }) => outside(map) && kind === 'bramble' && !!shortcutAt(target),
  run: (target, context) => clearBrambles(shortcutAt(target)!, context),
};
export const CELLAR_LOCK: Interaction = {
  id: 'cantina',
  matches: (target, kind, { map }) => outside(map) && kind === 'lockedDoor' && same(target, CELLAR_DOOR),
  run: (_target, context) => openCellar(context),
};
const houseAt = (target: Cell) => HOUSES.find(({ door }) => same(door, target));
export const HOUSE_DOOR: Interaction = {
  id: 'casa-chiusa',
  matches: (target, kind, { map }) => outside(map) && kind === 'lockedDoor' && !!houseAt(target),
  run: (target, context) => tryDoor(houseAt(target)!, context),
};
