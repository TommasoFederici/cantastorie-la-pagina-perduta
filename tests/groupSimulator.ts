import type { Bag, GroupAction } from '../src/core/battle';
import { effectiveness } from '../src/core/fighter';
import type { HeroState } from '../src/core/heroState';
import type { Rng } from '../src/core/rng';
import { Skirmish } from '../src/core/skirmish';
import type { Enemy } from '../src/data/creatures';
import { GROUPS, type GroupId } from '../src/data/gangs';
import { orderedParty, worthExposing } from './simulator';

export type GroupPolicy = (battle: Skirmish) => GroupAction;
const living = ({ foes }: Skirmish): Enemy[] => foes.filter(({ hp }) => hp > 0);

/** La mossa che in media fa più danno a quel nemico, tra quelle che la Fatica permette. */
function strongest(battle: Skirmish, foe: Enemy): { index: number; value: number } {
  const { hero } = battle;
  let best = { index: 0, value: -1 };
  hero.moves.forEach((move, index) => {
    if (!move.dice || hero.fatigue + move.cost > hero.maxFatigue) return;
    const value = (move.dice[0] * (move.dice[1] + 1) / 2 + hero.power) * effectiveness(move.essence, foe.essence);
    if (value > best.value) best = { index, value };
  });
  return best;
}
const strike = (battle: Skirmish, foe: Enemy): GroupAction => ({ type: 'move', index: strongest(battle, foe).index, target: battle.foes.indexOf(foe) });

/** Mossa più forte sempre sul capo. */
export const bossFirst: GroupPolicy = (battle) => strike(battle, battle.lead);
/** Mossa più forte sul nemico con meno PF. */
export const weakFirst: GroupPolicy = (battle) => strike(battle, living(battle).reduce((a, b) => (b.hp < a.hp ? b : a)));

/** Usa ciò che il gioco insegna: gregari con le mosse gratuite, combinazioni sul capo, infusi a chi sta peggio, guardia quando serve. */
export const careful: GroupPolicy = (battle) => {
  const { hero, lead: boss, party } = battle;
  const followers = living(battle).filter((foe) => foe !== boss);
  const hurt = party.map((h, index) => ({ h, index })).filter(({ h }) => h.hp > 0 && h.hp < h.maxHp * 0.35).sort((a, b) => a.h.hp - b.h.hp)[0];
  if (hurt && battle.bag.items.infuso > 0) return { type: 'item', item: 'infuso', target: hurt.index };
  const move = (name: string, foe = boss): GroupAction | undefined => {
    const index = hero.moves.findIndex((m) => m.name === name);
    const action = { type: 'move' as const, index, target: battle.foes.indexOf(foe) };
    return index >= 0 && battle.refusalInGroup(action) === undefined ? action : undefined;
  };
  const when = (yes: boolean, name: string, foe = boss) => (yes ? move(name, foe) : undefined);
  const combo = when(boss.rooted || (!boss.status && followers.length > 0), 'Vortice di Brace') ?? when(hero.hidden, 'Colpo Basso') ?? when(hero.level >= 9 && worthExposing(hero, boss), 'Dove Fa Male') ?? when(!hero.hidden && hero.level >= 9, 'Dietro il Muretto')
    ?? when(boss.status?.kind === 'inFiamme', 'Sangue di Drago') ?? when(boss.scared > 0, 'Quello Dietro di Me') ?? when(!boss.scared, "Mano dall'Altrove") ?? when(boss.scared > 0, 'Patto Scomodo')
    ?? when(boss.hp > 60 && !hero.fury, 'Grido alle Stelle');
  if (combo) return combo;
  const easy = followers.map((foe) => ({ foe, value: strongest(battle, foe).value / foe.hp })).sort((a, b) => b.value - a.value)[0];
  const foe = easy ? easy.foe : boss;
  // Con la Fatica che avanza Ludo cerca dove fa male, invece del colpo gratuito.
  return when(!hero.moves[strongest(battle, foe).index]!.cost && worthExposing(hero, foe, true), 'Dove Fa Male', foe) ?? strike(battle, foe);
};

export function brawl(party: HeroState[], id: GroupId, level: number, rng: Rng, policy: GroupPolicy, bag: Bag = { coins: 0, items: { infuso: 0, miele: 0 } }) {
  const group = GROUPS[id]!;
  const battle = new Skirmish(party, group.foes(level), bag, rng, undefined, group);
  let hits = 0;
  // Quante volte si tira o si annuncia qualcosa: dà la durata a schermo.
  const count = (events: ReturnType<Skirmish['start']>) => { hits += events.filter(({ type }) => type === 'roll').length; };
  count(battle.start());
  for (let turns = 0; battle.phase === 'choose'; turns += 1) {
    if (turns > 500) throw new Error('Battaglia infinita');
    count(battle.actInGroup(policy(battle)));
  }
  return { won: battle.phase === 'won', rounds: battle.view().group!.round, hits, standing: party.filter(({ hp }) => hp > 0).length, left: battle.followers.length };
}

/** Medie su `runs` scontri del gruppo intero. */
export function groupRate(boss: GroupId, level: number, partyLevel: number, armed: boolean, policy: GroupPolicy, rng: Rng, runs = 400, infusi = 0) {
  const sum = { rate: 0, rounds: 0, hits: 0, standing: 0, left: 0 };
  for (let i = 0; i < runs; i += 1) {
    const r = brawl(orderedParty(i, partyLevel, armed), boss, level, rng, policy, { coins: 0, items: { infuso: infusi, miele: 0 } });
    sum.rate += +r.won; sum.rounds += r.rounds; sum.hits += r.hits; sum.standing += r.standing; sum.left += r.left;
  }
  return { rate: sum.rate / runs, rounds: sum.rounds / runs, hits: sum.hits / runs, standing: sum.standing / runs, left: sum.left / runs };
}

/** Contro i goblin: prima chi sta per cadere, mai chi è sparito se c'è altro da colpire, infusi a chi sta peggio. */
export const tactical: GroupPolicy = (battle) => {
  const hurt = battle.party.map((h, index) => ({ h, index })).filter(({ h }) => h.hp > 0 && h.hp < h.maxHp * 0.3).sort((a, b) => a.h.hp - b.h.hp)[0];
  if (hurt && battle.bag.items.infuso > 0) return { type: 'item', item: 'infuso', target: hurt.index };
  const seen = living(battle).filter(({ hidden }) => !hidden);
  return strike(battle, (seen.length ? seen : living(battle)).reduce((a, b) => (b.hp < a.hp ? b : a)));
};

/** Contro Bandecus: infusi a chi sta per cadere, combinazioni, e chi può si nasconde quando trattiene il fiato. */
export const dragonslayer: GroupPolicy = (battle) => {
  const { hero, lead: dragon, party } = battle;
  const hurt = party.map((h, index) => ({ h, index })).filter(({ h }) => h.hp > 0 && h.hp < 20).sort((a, b) => a.h.hp - b.h.hp)[0];
  if (hurt && battle.bag.items.infuso > 0) return { type: 'item', item: 'infuso', target: hurt.index };
  const move = (name: string): GroupAction | undefined => {
    const action = { type: 'move' as const, index: hero.moves.findIndex((m) => m.name === name), target: 0 };
    return action.index >= 0 && battle.refusalInGroup(action) === undefined ? action : undefined;
  };
  return (dragon.inhaling && !hero.hidden ? move('Dietro il Muretto') : undefined) ?? (hero.hidden ? move('Colpo Basso') : undefined) ?? (worthExposing(hero, dragon) ? move('Dove Fa Male') : undefined)
    ?? move(dragon.status?.kind === 'inFiamme' ? 'Sangue di Drago' : 'Vortice di Brace')
    ?? (dragon.scared ? move('Quello Dietro di Me') ?? move('Patto Scomodo') : move("Mano dall'Altrove")) ?? strike(battle, dragon);
};
