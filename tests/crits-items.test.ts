import { describe, expect, it } from 'vitest';
import { Battle, listed, type Bag, type BattleEvent } from '../src/core/battle';
import { arm, createHero, gainXp, xpToNext } from '../src/core/heroState';
import { Skirmish } from '../src/core/skirmish';
import { createFoe, type FoeId } from '../src/data/creatures';
import { createGang } from '../src/data/gangs';
import { HEROES, type HeroId } from '../src/data/heroes';

const texts = (events: BattleEvent[]) => events.map(({ text }) => text).join(' | ');
/** Con 0,99 ogni tiro è un 20: un critico. */
function duel(id: HeroId, foe: FoeId = 'panettiere') {
  const party = [createHero(id, 9), ...HEROES.filter((other) => other.id !== id).map((other) => createHero(other.id, 9))];
  const enemy = createFoe(foe, 9);
  const dice = { value: 0.99 };
  for (const f of [...party, enemy]) { f.maxHp = 999; f.hp = 999; }
  party[0]!.speed = 99;
  const bag: Bag = { coins: 0, items: { infuso: 0, miele: 0, nonna: 1, sali: 2, petardo: 2 } };
  const battle = new Battle(party, enemy, bag, () => dice.value);
  return { battle, hero: party[0]!, party, enemy, bag, dice };
}
function brawl() {
  const party = HEROES.map(({ id }) => createHero(id, 9));
  const foes = createGang('cocciniglia', 6);
  for (const f of [...party, ...foes]) { f.maxHp = 999; f.hp = 999; f.aim = -99; f.passive = undefined; }
  const bag: Bag = { coins: 0, items: { infuso: 0, miele: 0, sali: 2, petardo: 5 } };
  const battle = new Skirmish(party, foes, bag, () => 0.5);
  return { party, foes, bag, battle };
}

describe('critico di ogni eroe', () => {
  it('Ludo torna Nascosto, e il colpo dopo è un Attacco Furtivo', () => {
    const { battle, hero } = duel('ludo');
    battle.act({ type: 'move', index: 0 });
    expect(hero.hidden).toBe(true);
    expect(battle.act({ type: 'move', index: 0 }).find((e) => e.type === 'roll')).toHaveProperty('other', 20);
  });
  it('Sigrid toglie 2 Difesa', () => {
    const { battle, enemy } = duel('sigrid');
    battle.act({ type: 'move', index: 0 });
    expect(enemy.defenseDown?.amount).toBe(2);
  });
  it('Esau spaventa, più a lungo con il Teschio', () => {
    for (const armed of [false, true]) {
      const { battle, hero, enemy } = duel('esau');
      if (armed) arm(hero);
      hero.speed = -99;
      battle.act({ type: 'move', index: 0 });
      expect(enemy.scared).toBe(armed ? 3 : 2);
    }
  });
  it('Axel smaltisce 2 Fatica, senza scendere sotto zero', () => {
    const { battle, hero } = duel('axel', 'becchino');
    hero.fatigue = 5;
    battle.act({ type: 'move', index: 0 });
    expect(hero.fatigue).toBe(3);
    hero.fatigue = 1;
    battle.act({ type: 'move', index: 0 });
    expect(hero.fatigue).toBe(0);
  });
  it('un colpo normale non fa niente di tutto questo', () => {
    const { battle, hero, enemy, dice } = duel('ludo');
    enemy.defense = 0; dice.value = 0.5;
    battle.act({ type: 'move', index: 0 });
    expect(hero.hidden).toBe(false);
  });
  it('il critico di un nemico raddoppia i dadi e basta', () => {
    const { battle, hero, enemy } = duel('ludo');
    enemy.speed = 200; hero.speed = 1;
    const events = battle.act({ type: 'item', item: 'nonna' });
    expect(events.find((e) => e.type === 'damage' && e.side === 'hero')).toMatchObject({ roll: { crit: true } });
    expect([enemy.hidden, hero.scared, hero.defenseDown]).toEqual([false, 0, undefined]);
  });
});

describe('oggetti nuovi', () => {
  it('Infuso della Nonna: 35 PF e via il veleno', () => {
    const { battle, hero } = duel('esau');
    hero.hp = 100; hero.status = { kind: 'avvelenato', turns: Infinity };
    const [first] = battle.act({ type: 'item', item: 'nonna' });
    expect(first!.view.hero).toMatchObject({ hp: 135, status: undefined });
    expect(battle.refusal({ type: 'item', item: 'nonna' })).toBe('Finito.');
  });
  it('Sali da Morto in duello: rialzano un compagno, non chi è in piedi', () => {
    const { battle, party, bag } = duel('ludo');
    expect(battle.refusal({ type: 'item', item: 'sali' })).toBe('Nessuno è KO.');
    party[2]!.hp = 0;
    expect(battle.refusal({ type: 'item', item: 'sali', target: 1 })).toBe('È già in piedi.');
    battle.act({ type: 'item', item: 'sali', target: 2 });
    expect([party[2]!.hp, bag.items.sali]).toEqual([333, 1]);
    expect(battle.refusal({ type: 'switch', index: 2 })).toBeUndefined();
  });
  it('Petardo in duello: danno senza d20, e può chiudere lo scontro', () => {
    const { battle, enemy } = duel('axel', 'becchino');
    enemy.hp = 2;
    const events = battle.act({ type: 'item', item: 'petardo' });
    expect(events.some((e) => e.type === 'roll')).toBe(false);
    expect(battle.phase).toBe('won');
  });
  it('Petardo in gruppo: prende ogni nemico in piedi', () => {
    const { battle, foes } = brawl();
    battle.start();
    foes[2]!.hp = 0; foes[3]!.hp = 5;
    const said = texts(battle.actInGroup({ type: 'item', item: 'petardo', target: 0 }));
    expect(foes.map(({ hp }) => hp < 999 && hp)).toEqual([999 - 8, 999 - 8, 0, 0]);
    expect(said).toContain('Avvelenatrice è al tappeto!');
  });
  it('Petardo in gruppo: se cade il capo si vince', () => {
    const { battle, foes } = brawl();
    battle.start();
    foes[0]!.hp = 1;
    battle.actInGroup({ type: 'item', item: 'petardo', target: 0 });
    expect(battle.phase).toBe('won');
  });
  it('Sali in gruppo: chi si rialza agisce di nuovo una volta per giro, anche se era KO dall\'inizio', () => {
    for (const early of [true, false]) {
      const { battle, party } = brawl();
      const esau = party.find(({ id }) => id === 'esau')!;
      const index = party.indexOf(esau);
      let rebuilt = battle;
      if (early) { esau.hp = 0; rebuilt = new Skirmish(party, battle.foes, battle.bag, () => 0.5); }
      rebuilt.start();
      if (!early) { while (rebuilt.hero === esau) rebuilt.actInGroup({ type: 'guard' }); esau.hp = 0; }
      expect(rebuilt.refusalInGroup({ type: 'item', item: 'sali', target: rebuilt.active })).toBe('È già in piedi.');
      rebuilt.actInGroup({ type: 'item', item: 'sali', target: index });
      expect(esau.hp).toBe(333);
      const from = rebuilt.view().group!.round;
      let turns = 0;
      while (rebuilt.view().group!.round < from + 3) { if (rebuilt.hero === esau && rebuilt.view().group!.round > from) turns += 1; rebuilt.actInGroup({ type: 'guard' }); }
      expect(turns).toBe(2);
    }
  });
  it('nella borsa si vedono sempre infuso e miele, gli altri solo se ci sono', () => {
    expect(listed({ coins: 0, items: { infuso: 0, miele: 0, sali: 0, petardo: 1 } })).toEqual(['infuso', 'miele', 'petardo']);
  });
});

describe('livello del gruppo', () => {
  it('tutti salgono insieme, chi è KO non si rialza, e il messaggio è uno', () => {
    const party = HEROES.map(({ id }) => createHero(id, 7));
    party[1]!.hp = 0;
    const messages = gainXp(party, xpToNext(7) + 10);
    expect(party.map(({ level, xp }) => [level, xp])).toEqual(Array(4).fill([8, 10]));
    expect(party[1]!.hp).toBe(0);
    expect(messages[0]).toBe('Il gruppo sale al livello 8!');
    // La quarta mossa arriva al livello 8, una a testa.
    expect(messages.slice(1).every((text) => text.includes(' impara '))).toBe(true);
    expect(messages).toHaveLength(5);
  });
  it('da solo, il messaggio porta il suo nome', () => {
    expect(gainXp([createHero('ludo')], xpToNext(3))).toEqual(['Ludo sale al livello 4!']);
  });
});
