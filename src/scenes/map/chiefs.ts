import { walkerFrame } from '../../art/walkers';
import { directionBetween, type Cell } from '../../core/grid';
import { BOSS_FOES, BOSS_IDS, BOSSES, bossLevel, LEDGER_HINT, sealCount, type BossFate, type BossId } from '../../data/bosses';
import { CANAL_BED, CANAL_FALLS, CAVE_WAY, DOME_FALLS, FALLEN_TREES, DOME_HINT, GATE_LINES, GATE_OPENING, GATE_WAITING, GATEWAY } from '../../data/village';
import { same, type Chief, type Interaction, type MapContext } from './context';
import { doorId, outside, STONE_GATE } from './doors';

async function openBossDoor(id: BossId, context: MapContext): Promise<void> {
  const { door, doorLines } = BOSSES[id];
  await context.talk(doorLines);
  await context.tween(context.props.at(door)!, { alpha: 0 }, 300);
  context.openCells([door]);
  context.session.opened.add(doorId(id));
}

async function meetBoss(chief: Chief, context: MapContext): Promise<void> {
  const { id, sprite } = chief;
  const boss = BOSSES[id];
  const { bosses, ledger } = context.session;
  const name = BOSS_FOES[id].name;
  sprite.setFrame(walkerFrame(directionBetween(boss.cell, context.members[0]!.to) ?? 'down', 0));
  if (bosses[id]) { await context.talk((ledger && boss.laterWithLedger) || boss.later); return; }
  await context.talk(context.met.has(id) ? boss.again : boss.before);
  context.met.add(id);
  const level = bossLevel(bosses);
  const ready = await context.ask([
    { label: 'Combatti', detail: `${name}, livello ${level}. Da questo scontro non si scappa.`, value: true },
    { label: 'Non ancora', detail: 'Il gruppo ricorda di avere un impegno altrove.', value: false },
  ], true);
  if (!ready) return;
  if (await context.fight(id, level) !== 'won') { await context.defeat(); return; }

  if (boss.freed) sprite.setTexture(`walk-${boss.freed}`, sprite.frame.name);
  await context.talk(boss.beaten);
  if (id === 'broumotto') await context.talk(LEDGER_HINT[ledger ? 'found' : 'missing']);
  const seal = context.place(`seal-${id}`, boss.cell, 0, 5);
  await context.tween(seal, { y: seal.y - 22 }, 600);
  await context.talk([['', `Ottieni: ${boss.seal}!`]]);
  await context.tween(seal, { alpha: 0 }, 300);
  seal.destroy();
  const fate = (await context.ask<BossFate>([
    { ...(boss.choice?.spared ?? { label: 'Risparmia', detail: `${name} resta a Rovoscuro. Bandecus potrebbe tenerne conto.` }), value: 'spared' },
    { ...(boss.choice?.banished ?? { label: 'Caccia', detail: `${name} lascia Rovoscuro per sempre.` }), value: 'banished' },
  ], false))!;
  bosses[id] = fate;
  context.props.setGate(bosses, false);
  await context.talk(boss[fate]);
  if (fate === 'banished' && !boss.freed) {
    context.chiefs = context.chiefs.filter((other) => other !== chief);
    await context.tween(sprite, { alpha: 0 }, 400);
    sprite.destroy();
  }
  const left = BOSS_IDS.length - sealCount(bosses);
  await context.talk([
    ['', left ? `Lontano, sulla Porta di Pietra, si accende un incavo. ${left === 1 ? 'Ne manca uno.' : 'Ne mancano due.'}` : 'Lontano, la Porta di Pietra emette un suono lungo e basso. I tre incavi sono accesi.'],
    ['', context.save() ? 'Partita salvata.' : 'Il browser non permette di salvare.'],
  ]);
}

async function approachGate(context: MapContext): Promise<void> {
  const { bosses, opened, party } = context.session;
  const seals = sealCount(bosses);
  const leader = party[0]!.id;
  if (opened.has(STONE_GATE)) { await context.talk([['', 'La porta è aperta. Da vicino si sente che ha fatto uno sforzo.']]); return; }
  if (seals < BOSS_IDS.length) { await context.talk(seals ? GATE_WAITING(seals) : [...GATE_LINES[leader], DOME_HINT]); return; }
  await context.talk(GATE_OPENING[leader]);
  context.director.shake(900, 0.008);
  await context.director.pause(900);
  context.props.setGate(bosses, true, false);
  context.openCells(GATEWAY);
  opened.add(STONE_GATE);
  context.director.flash(700, 143, 174, 90);
  await context.talk(DOME_FALLS);
  await quake(context);
}

/** Si va a vedere: gli alberi cadono uno dopo l'altro e scoprono il buco nel muro del canale. */
async function quake(context: MapContext): Promise<void> {
  const { director, props } = context;
  const [falling, hole] = CANAL_FALLS;
  await director.fadeOut();
  context.look(CANAL_BED);
  await director.fadeIn();
  director.shake(2600, 0.006);
  await context.talk([falling!]);
  director.shake(1700, 0.01);
  await Promise.all(FALLEN_TREES.map(async (cell, i) => {
    const tree = props.at(cell);
    if (!tree) return;
    await director.pause(i * 130);
    // Cadono a turno da una parte e dall'altra, girando sulle radici.
    await context.tween(tree, { angle: i % 2 ? 84 : -84 }, 480);
    await context.tween(tree, { alpha: 0 }, 160);
  }));
  director.flash(260, 125, 119, 143);
  props.setGate(context.session.bosses, true);
  context.openCells(CAVE_WAY);
  await context.talk([hole!]);
  await director.fadeOut();
  context.look();
  await director.fadeIn();
}

const chiefAt = (target: Cell, { chiefs }: MapContext) => chiefs.find(({ id }) => same(BOSSES[id].cell, target));
export const CHIEF: Interaction = {
  id: 'capo',
  matches: (target, _kind, context) => !!chiefAt(target, context),
  run: (target, context) => meetBoss(chiefAt(target, context)!, context),
};
const doorAt = (target: Cell) => BOSS_IDS.find((id) => same(BOSSES[id].door, target));
export const CHIEF_DOOR: Interaction = {
  id: 'porta-capo',
  matches: (target, kind, { map }) => outside(map) && kind === 'lockedDoor' && !!doorAt(target),
  run: (target, context) => openBossDoor(doorAt(target)!, context),
};
export const GATE_DOOR: Interaction = {
  id: STONE_GATE,
  matches: (_target, kind) => kind === 'gate',
  run: (_target, context) => approachGate(context),
};
