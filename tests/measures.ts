import { arm, xpToNext, type HeroState } from '../src/core/heroState';
import { restore } from '../src/core/fighter';
import { createRng, type Rng } from '../src/core/rng';
import { DRAGON_LEVEL } from '../src/data/bosses';
import { CREATURES, type FoeId } from '../src/data/creatures';
import { CULTISTS } from '../src/data/cultists';
import { GROUPS, type GroupId } from '../src/data/gangs';
import { GOBLIN_LEVEL } from '../src/data/goblins';
import { bossFirst, brawl, careful, dragonslayer, tactical, weakFirst, type GroupPolicy } from './groupSimulator';
import { clever, fight, grow, orderedParty, plain, type Policy } from './simulator';

/** Misure della difficoltà di ROADMAP 6.1. Si lanciano con `node tools/measure.mjs`. */
export interface Case { section: string; name: string; run: () => Record<string, number> }

/** Mossa più forte su un nemico a caso: i colpi si dividono. */
const scattered = (rng: Rng): GroupPolicy => (battle) => {
  const target = battle.foes[Math.floor(rng() * battle.foes.length)]!;
  if (target.hp <= 0) return scattered(rng)(battle);
  const others = battle.foes.map(({ hp }) => hp);
  // `weakFirst` sceglie già la mossa migliore per un nemico: qui basta farle vedere solo quello.
  battle.foes.forEach((foe) => { if (foe !== target) foe.hp = 0; });
  const action = weakFirst(battle);
  battle.foes.forEach((foe, i) => { foe.hp = others[i]!; });
  return action;
};
const half = (party: HeroState[]) => party.forEach((hero) => { hero.hp = Math.ceil(hero.maxHp / 2); hero.fatigue = Math.floor(hero.maxFatigue / 2); });
const bag = (infuso: number) => ({ coins: 0, items: { infuso, miele: 0 } });
const percent = (won: number, runs: number) => Math.round((won / runs) * 1000) / 10;

const RUNS = 2000;
function group(id: GroupId, foeLevel: number, level: number, armed: boolean, smart: GroupPolicy, infusi = 3) {
  const table: Record<string, number> = {};
  for (const [label, tired] of [['riposato', false], ['stanco', true]] as const) for (const attentive of [false, true]) {
    const rng = createRng(1000 + level);
    let won = 0; let rounds = 0;
    for (let i = 0; i < RUNS; i += 1) {
      const party = orderedParty(i, level, armed);
      if (tired) half(party);
      const result = brawl(party, id, foeLevel, rng, attentive ? smart : scattered(rng), bag(attentive ? infusi : 0));
      won += +result.won; rounds += result.rounds;
    }
    table[`${label} ${attentive ? 'attento' : 'a caso'}`] = percent(won, RUNS);
    if (!tired) table[`giri ${attentive ? 'attento' : 'a caso'}`] = Math.round((rounds / RUNS) * 10) / 10;
  }
  return table;
}
/** Chi combatte: tutti e quattro, i primi due, uno solo. */
function duel(foe: FoeId, foeLevel: number, level: number, armed: boolean) {
  const table: Record<string, number> = {};
  const rate = (size: number, tired: boolean, policy: Policy, infusi: number) => {
    const rng = createRng(2000 + level);
    let won = 0;
    for (let i = 0; i < RUNS; i += 1) {
      const party = orderedParty(i, level, armed).slice(0, size);
      if (tired) half(party);
      won += +fight(party, foe, foeLevel, rng, policy, bag(infusi)).won;
    }
    return percent(won, RUNS);
  };
  table['4 riposati'] = rate(4, false, plain, 0);
  table['4 stanchi'] = rate(4, true, plain, 0);
  table['4 stanchi attenti'] = rate(4, true, clever, 3);
  table['2 riposati'] = rate(2, false, plain, 0);
  table['1 riposato'] = rate(1, false, plain, 0);
  table['1 stanco'] = rate(1, true, plain, 0);
  return table;
}
/** Livello, con la parte già fatta verso il prossimo, di chi segue la strada normale. */
function road() {
  const at: Record<string, number> = { 'prima dei capi': 0, 'dopo i capi': 0, 'davanti a Bandecus': 0 };
  const rng = createRng(11); const runs = 400;
  const mark = (where: string, party: HeroState[]) => { at[where]! += (party[0]!.level + party[0]!.xp / xpToNext(party[0]!.level)) / runs; };
  const win = (party: HeroState[], id: GroupId, level: number, policy: GroupPolicy) => { for (let tries = 0; tries < 50; tries += 1) { party.forEach(restore); if (brawl(party, id, level, rng, policy, bag(3)).won) return; } };
  for (let i = 0; i < runs; i += 1) {
    const party = grow(i, 2, rng);
    party.forEach(arm);
    mark('prima dei capi', party);
    ([['cocciniglia', 6], ['broumotto', 8], ['gramigna', 10]] as const).forEach(([boss, level]) => win(party, boss, level, bossFirst));
    mark('dopo i capi', party);
    for (const id of (Object.keys(GROUPS) as GroupId[]).filter((name) => name.startsWith('goblin-') || name === 'gozzo')) win(party, id, GOBLIN_LEVEL, tactical);
    mark('davanti a Bandecus', party);
  }
  return Object.fromEntries(Object.entries(at).map(([where, level]) => [where, Math.round(level * 100) / 100]));
}

export const CASES: Case[] = [
  ...(['cocciniglia', 'broumotto', 'gramigna'] as const).flatMap((id) => [6, 8, 10].map((level) => ({ section: 'capi', name: `${id} liv. ${level}`, run: () => group(id, level, level, true, careful) }))),
  ...[10, 11, 12].map((level) => ({ section: 'bandecus', name: `Bandecus, gruppo a ${level}`, run: () => group('bandecus', DRAGON_LEVEL, level, true, dragonslayer) })),
  ...(Object.keys(GROUPS) as GroupId[]).filter((id) => id.startsWith('goblin-') || id === 'gozzo').flatMap((id) => [10, 11].map((level) =>
    ({ section: 'goblin', name: `${id}, gruppo a ${level}`, run: () => group(id, GOBLIN_LEVEL, level, id !== 'goblin-1', tactical, id === 'goblin-1' ? 0 : 3) }))),
  ...(['ragno', 'becchino', 'zelota', 'avvelenatrice'] as const).flatMap((foe) => [5, 7, 9].map((level) => ({ section: 'guardiani', name: `${foe} +4, gruppo a ${level}`, run: () => duel(foe, level + 4, level, false) }))),
  ...[...Object.keys(CREATURES), ...Object.keys(CULTISTS)].flatMap((foe) => [3, 6, 10].map((level) => ({ section: 'duelli', name: `${foe} liv. ${level}`, run: () => duel(foe as FoeId, level, level, false) }))),
  { section: 'strada', name: 'livello lungo la partita', run: road },
];
