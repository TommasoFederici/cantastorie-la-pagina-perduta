import { describe, expect, it } from 'vitest';
import { COURAGE, POT, type BattleEvent } from '../src/core/battle';
import { createHero } from '../src/core/heroState';
import { createRng } from '../src/core/rng';
import { Skirmish } from '../src/core/skirmish';
import { GROUPS, type GroupId } from '../src/data/gangs';
import { GOBLIN_LEVEL } from '../src/data/goblins';
import { HEROES } from '../src/data/heroes';
import { MOVE_FX } from '../src/fx';
import { foes as foeFx } from '../src/fx/foes';
import { goblins as goblinFx } from '../src/fx/goblins';
import { groupRate, tactical, weakFirst } from './groupSimulator';

type Roll = Extract<BattleEvent, { type: 'roll' }>;
/** 11 sul d20 se non detto altrimenti; tutti hanno PF in abbondanza. */
function fight(id: GroupId) {
  const dice = { value: 0.5 };
  const party = HEROES.map(({ id: hero }) => createHero(hero, 11));
  const foes = GROUPS[id]!.foes(GOBLIN_LEVEL);
  for (const f of [...foes, ...party]) f.maxHp = f.hp = 9999;
  for (const hero of party) hero.passive = undefined;
  const battle = new Skirmish(party, foes, { coins: 0, items: { infuso: 0, miele: 0 } }, () => dice.value, 0, GROUPS[id]!);
  const events = battle.start();
  /** Tutti in guardia per un giro. */
  const lap = () => { const from = battle.view().group!.round; const all: BattleEvent[] = []; do all.push(...battle.actInGroup({ type: 'guard' })); while (battle.phase === 'choose' && battle.view().group!.round === from); return all; };
  const hit = (target: number) => battle.actInGroup({ type: 'move', index: 0, target }).find((e): e is Roll => e.type === 'roll' && e.side === 'hero')!;
  return { battle, party, foes, dice, events, lap, hit };
}
const rollsOf = (events: BattleEvent[], name: string): Roll[] => events.filter((e): e is Roll => e.type === 'roll' && e.side === 'enemy' && e.view.enemy.name === name);

describe('goblin', () => {
  it('due sgherri si fanno coraggio, uno solo no', () => {
    const { foes, lap, battle } = fight('goblin-1');
    lap();
    expect(rollsOf(lap(), 'Sgherro')[0]!.bonus).toBe(foes[0]!.aim + COURAGE);
    foes[1]!.hp = 0; lap();
    expect(rollsOf(lap(), 'Sgherro')[0]!.bonus).toBe(foes[0]!.aim);
    expect(battle.view().group!.foes[0]!.note).toContain('dell\'altro');
  });
  it('un critico fa cadere la pentola al Corazzato, e con lei la Difesa in più', () => {
    const { battle, foes, dice, hit } = fight('goblin-1');
    expect(hit(2).target).toBe(foes[2]!.defense + POT);
    expect(battle.view().group!.foes[2]!.look).toBeUndefined();
    dice.value = 0.99; hit(2); dice.value = 0.5;
    expect(battle.view().group!.foes[2]!.look).toBe('spentolato');
    expect(hit(2).target).toBe(foes[2]!.defense);
  });
  it('Gozzo sparisce ogni tre turni, è difficile da colpire e ricompare con più dadi', () => {
    const { battle, foes, lap, hit } = fight('gozzo'); const gozzo = foes[0]!;
    const seen: string[] = [];
    for (let i = 0; i < 7; i += 1) {
      const events = lap();
      for (const e of events) if (e.type === 'text' && e.by === 'enemy' && e.view.enemy.id === 'gozzo' && e.move) seen.push(e.move);
      const blow = events.find((e) => e.type === 'damage' && e.roll && e.view.enemy.id === 'gozzo' && e.side === 'hero') as Extract<BattleEvent, { type: 'damage' }> | undefined;
      if (seen.at(-1) === 'Stammo Ccà' && blow) expect(blow.roll!.rolls).toHaveLength(5);
      if (gozzo.hidden) { expect(battle.view().group!.foes[0]!.look).toBe('svanito'); expect(hit(0).bonus).toBeLessThan(battle.party[0]!.aim); }
    }
    expect(seen.join(' ')).toContain('Accettata Accettata Nun Ce Simmo Stammo Ccà Accettata Nun Ce Simmo');
  });
  it('senza capo si combatte fino all\'ultimo; caduto Gozzo gli altri scappano', () => {
    const one = fight('goblin-2');
    one.foes[0]!.hp = one.foes[1]!.hp = 0; one.lap();
    expect(one.battle.phase).toBe('choose');
    const { battle, foes, party, dice } = fight('gozzo');
    foes[0]!.hp = 1; for (const hero of party) hero.aim = 99;
    dice.value = 0.6;
    battle.actInGroup({ type: 'move', index: 0, target: 0 });
    expect(battle.phase).toBe('won');
  });
  it('ogni mossa ha la sua animazione', () => {
    for (const move of ['Bastonata', 'Mazzata', 'Accettata', 'Pentola Caduta', 'Nun Ce Simmo', 'Stammo Ccà']) expect(MOVE_FX[move]).toBeDefined();
    // Due pacchetti con lo stesso nome si coprirebbero a vicenda.
    expect(Object.keys(goblinFx.moves).filter((move) => move in foeFx.moves)).toEqual([]);
  });
});

describe('equilibrio dei goblin, gruppo al livello 11', () => {
  const rate = (id: GroupId, armed: boolean, infusi: number, policy = tactical, runs = 1000) => groupRate(id, GOBLIN_LEVEL, 11, armed, policy, createRng(7), runs, infusi);
  it('scontro 1, senza borsa né oggetti personali', () => {
    const { rate: won, rounds } = rate('goblin-1', false, 0);
    expect(won).toBeGreaterThan(0.9); expect(won).toBeLessThan(0.98); expect(rounds).toBeLessThan(6);
  });
  it('scontri 2 e 3, con la roba ripresa', () => {
    const { rate: won, rounds } = rate('goblin-2', true, 3);
    expect(won).toBeGreaterThan(0.92); expect(won).toBeLessThan(0.99); expect(rounds).toBeLessThan(6);
  });
  it('Gozzo', () => {
    const { rate: won, rounds } = rate('gozzo', true, 3);
    expect(won).toBeGreaterThan(0.8); expect(won).toBeLessThan(0.92); expect(rounds).toBeLessThan(9);
  });
  // La differenza è di poco più di un punto: con 1000 scontri la copre il caso.
  it('Gozzo: infusi e gioco attento aiutano', () => {
    expect(rate('gozzo', true, 0, weakFirst, 5000).rate).toBeLessThan(rate('gozzo', true, 3, tactical, 5000).rate);
  }, 60000);
});
