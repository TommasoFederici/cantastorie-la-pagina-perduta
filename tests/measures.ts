import { arm, START_LEVEL, xpToNext, type HeroState } from '../src/core/heroState';
import { restore } from '../src/core/fighter';
import { createRng, type Rng } from '../src/core/rng';
import { DRAGON_LEVEL } from '../src/data/bosses';
import { CREATURES, type FoeId } from '../src/data/creatures';
import { CULTISTS } from '../src/data/cultists';
import { GROUPS, type GroupId } from '../src/data/gangs';
import { GOBLIN_LEVEL } from '../src/data/goblins';
import { GUARDIAN_EDGE } from '../src/data/village';
import { bossFirst, brawl, careful, dragonslayer, tactical, weakFirst, type GroupPolicy } from './groupSimulator';
import { clever, fight, grow, orderedParty, plain, type Policy } from './simulator';

/** Misure della difficoltà di ROADMAP 6.1. Si lanciano con `node tools/measure.mjs`. `run` fa tutte le colonne, o solo quelle chieste: i test ne guardano poche. */
export interface Case { section: string; name: string; run: (only?: readonly string[]) => Record<string, number> }
/** Le misure di un caso, per nome: le usano i test di fascia. */
export const measure = (name: string, only?: readonly string[]): Record<string, number> => CASES.find((item) => item.name === name)!.run(only);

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
function group(id: GroupId, foeLevel: number, level: number, armed: boolean, smart: GroupPolicy, infusi = 3, only?: readonly string[]) {
  const table: Record<string, number> = {};
  for (const [label, tired] of [['riposato', false], ['stanco', true]] as const) for (const attentive of [false, true]) {
    const column = `${label} ${attentive ? 'attento' : 'a caso'}`;
    if (only && !only.includes(column)) continue;
    const rng = createRng(1000 + level);
    let won = 0; let rounds = 0;
    for (let i = 0; i < RUNS; i += 1) {
      const party = orderedParty(i, level, armed);
      if (tired) half(party);
      const result = brawl(party, id, foeLevel, rng, attentive ? smart : scattered(rng), bag(attentive ? infusi : 0));
      won += +result.won; rounds += result.rounds;
    }
    table[column] = percent(won, RUNS);
    if (!tired) table[`giri ${attentive ? 'attento' : 'a caso'}`] = Math.round((rounds / RUNS) * 10) / 10;
  }
  return table;
}
/** Chi combatte: tutti e quattro, i primi due, uno solo. */
function duel(foe: FoeId, foeLevel: number, level: number, armed: boolean, only?: readonly string[]) {
  const table: Record<string, number> = {};
  const rate = (column: string, size: number, tired: boolean, policy: Policy, infusi: number) => {
    if (only && !only.includes(column)) return;
    const rng = createRng(2000 + level);
    let won = 0;
    for (let i = 0; i < RUNS; i += 1) {
      const party = orderedParty(i, level, armed).slice(0, size);
      if (tired) half(party);
      won += +fight(party, foe, foeLevel, rng, policy, bag(infusi)).won;
    }
    table[column] = percent(won, RUNS);
  };
  rate('4 riposati', 4, false, plain, 0);
  rate('4 stanchi', 4, true, plain, 0);
  rate('4 stanchi attenti', 4, true, clever, 3);
  rate('2 riposati', 2, false, plain, 0);
  rate('1 riposato', 1, false, plain, 0);
  rate('1 stanco', 1, true, plain, 0);
  return table;
}
/** Punti esperienza di una vittoria: con un capo conta solo lui, come in core/skirmish.ts. */
export function lessons(id: GroupId, level: number): number {
  const foes = GROUPS[id].foes(level);
  return (GROUPS[id].led ? foes.slice(0, 1) : foes).reduce((sum, foe) => sum + foe.level * 10 * (foe.lesson ?? foe.reward), 0);
}
export const CAVE_GROUPS = (Object.keys(GROUPS) as GroupId[]).filter((id) => id.startsWith('goblin-') || id === 'gozzo');
export const progress = ({ level, xp }: HeroState): number => level + xp / xpToNext(level);
/**
 * Livello, con la parte già fatta verso il prossimo, di chi segue la strada normale. Il livello si ferma a 12:
 * i punti sono la somma di tutta l'esperienza guadagnata, dal livello 3, anche quella che avanza.
 */
function road() {
  const at: Record<string, number> = { 'prima dei capi': 0, 'dopo i capi': 0, 'davanti a Bandecus': 0 };
  let points = 0;
  const rng = createRng(11); const runs = 400;
  const mark = (where: string, party: HeroState[]) => { at[where]! += progress(party[0]!) / runs; };
  const win = (party: HeroState[], id: GroupId, level: number, policy: GroupPolicy) => { for (let tries = 0; tries < 50; tries += 1) { party.forEach(restore); if (brawl(party, id, level, rng, policy, bag(3)).won) return; } };
  for (let i = 0; i < runs; i += 1) {
    const party = grow(i, 2, rng);
    party.forEach(arm);
    mark('prima dei capi', party);
    points += party[0]!.xp;
    for (let level = START_LEVEL; level < party[0]!.level; level += 1) points += xpToNext(level);
    ([['cocciniglia', 6], ['broumotto', 8], ['gramigna', 10]] as const).forEach(([boss, level]) => { win(party, boss, level, bossFirst); points += lessons(boss, level); });
    mark('dopo i capi', party);
    for (const id of CAVE_GROUPS) { win(party, id, GOBLIN_LEVEL, tactical); points += lessons(id, GOBLIN_LEVEL); }
    mark('davanti a Bandecus', party);
  }
  return { ...Object.fromEntries(Object.entries(at).map(([where, level]) => [where, Math.round(level * 100) / 100])), 'punti in tutto': Math.round(points / runs) };
}

export const CASES: Case[] = [
  ...(['cocciniglia', 'broumotto', 'gramigna'] as const).flatMap((id) => [6, 8, 10].map((level) => ({ section: 'capi', name: `${id} liv. ${level}`, run: (only?: readonly string[]) => group(id, level, level, true, careful, 3, only) }))),
  ...[10, 11, 12].map((level) => ({ section: 'bandecus', name: `Bandecus, gruppo a ${level}`, run: (only?: readonly string[]) => group('bandecus', DRAGON_LEVEL, level, true, dragonslayer, 3, only) })),
  ...CAVE_GROUPS.flatMap((id) => [10, 11].map((level) =>
    ({ section: 'goblin', name: `${id}, gruppo a ${level}`, run: (only?: readonly string[]) => group(id, GOBLIN_LEVEL, level, id !== 'goblin-1', tactical, id === 'goblin-1' ? 0 : 3, only) }))),
  ...(['ragno', 'becchino', 'zelota', 'avvelenatrice'] as const).flatMap((foe) => [5, 7, 9].map((level) => ({ section: 'guardiani', name: `${foe} +4, gruppo a ${level}`, run: (only?: readonly string[]) => duel(foe, level + GUARDIAN_EDGE, level, false, only) }))),
  ...[...Object.keys(CREATURES), ...Object.keys(CULTISTS)].flatMap((foe) => [3, 6, 10].map((level) => ({ section: 'duelli', name: `${foe} liv. ${level}`, run: (only?: readonly string[]) => duel(foe as FoeId, level, level, false, only) }))),
  { section: 'strada', name: 'livello lungo la partita', run: road },
];
