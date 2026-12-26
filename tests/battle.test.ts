import { describe, expect, it } from 'vitest';
import { Battle, type Bag, type BattleEvent } from '../src/core/battle';
import { effectiveness } from '../src/core/fighter';
import { createHero, gainXp, xpToNext } from '../src/core/heroState';
import { Skirmish } from '../src/core/skirmish';
import { VIGILS } from '../src/data/campfire';
import { createFoe } from '../src/data/creatures';
import { GROUPS } from '../src/data/gangs';
import { HEROES } from '../src/data/heroes';
import { TEXT_GLYPHS } from '../src/ui/glyphs';

const bag = (): Bag => ({ coins: 50, items: { infuso: 2, miele: 1 } });
/** Dado truccato: ogni valore è [risultato, facce]. Finiti i valori, tiri medi. */
const rig = (...rolls: [number, number][]) => () => { const r = rolls.shift(); return r ? (r[0] - 0.5) / r[1] : 0.5; };
const texts = (events: BattleEvent[]) => events.map((e) => e.text).join(' | ');

describe('combattimento', () => {
  it('applica le essenze', () => {
    expect(effectiveness('brace', 'rovo')).toBe(1.5);
    expect(effectiveness('rovo', 'brace')).toBe(0.75);
    expect(effectiveness('ombra', 'ossa')).toBe(1);
  });
  it('20 raddoppia i dadi, non il Potere', () => {
    const enemy = createFoe('panettiere', 9);
    const before = enemy.hp;
    new Battle([createHero('esau')], enemy, bag(), rig([20, 20], [4, 8], [6, 8])).act({ type: 'move', index: 0 });
    expect(before - enemy.hp).toBe(4 + 6 + 3);
  });
  it('il danno porta con sé i dadi, e il conto torna', () => {
    const enemy = createFoe('sporone', 9); enemy.speed = 1;
    const events = new Battle([createHero('sigrid')], enemy, bag(), rig([20, 20], [4, 8], [6, 8])).act({ type: 'move', index: 0 });
    expect(events.find((e) => e.type === 'text' && e.by === 'hero')).toBeDefined();
    // (4 + 6 + 4) × 1,5
    expect(events.find((e) => e.type === 'damage' && e.side === 'enemy')).toMatchObject({
      amount: 21, roll: { rolls: [{ sides: 8, value: 4 }, { sides: 8, value: 6 }], power: 4, factor: 1.5, crit: true },
    });
  });
  it('il veleno non mostra dadi', () => {
    const hero = createHero('esau');
    hero.status = { kind: 'avvelenato', turns: Infinity };
    const events = new Battle([hero], createFoe('panettiere', 9), bag(), rig([1, 20], [1, 4], [1, 20])).act({ type: 'move', index: 0 });
    const poison = events.find((e) => e.type === 'damage' && e.text.includes('veleno'));
    expect(poison).toMatchObject({ side: 'hero', amount: 2 });
    expect(poison).toHaveProperty('roll', undefined);
  });
  it('1 manca sempre', () => {
    const enemy = createFoe('panettiere', 1);
    enemy.defense = -50;
    const events = new Battle([createHero('esau')], enemy, bag(), rig([1, 20])).act({ type: 'move', index: 0 });
    expect(events.find((e) => e.type === 'roll')).toMatchObject({ outcome: 'fumble' });
    expect(enemy.hp).toBe(enemy.maxHp);
  });
  it('le mosse danno Fatica: quando è piena restano solo quelle gratuite', () => {
    const hero = createHero('axel');
    const battle = new Battle([hero], createFoe('zelota', 9), bag(), rig());
    battle.act({ type: 'move', index: 1 });
    expect(hero.fatigue).toBe(2);
    hero.fatigue = hero.maxFatigue;
    expect(battle.refusal({ type: 'move', index: 1 })).toBeDefined();
    expect(battle.refusal({ type: 'move', index: 0 })).toBeUndefined();
  });
  it('avvinghiato blocca cambio e fuga, ma non il cambio dopo un KO', () => {
    const party = [createHero('esau'), createHero('ludo')];
    const battle = new Battle(party, createFoe('ragno', 3), bag(), rig());
    party[0]!.status = { kind: 'avvinghiato', turns: Infinity };
    expect(battle.refusal({ type: 'switch', index: 1 })).toBeDefined();
    expect(battle.refusal({ type: 'flee' })).toBeDefined();
    battle.phase = 'replace';
    party[0]!.hp = 0;
    expect(battle.refusal({ type: 'switch', index: 1 })).toBeUndefined();
  });
  it('KO, sostituzione gratuita e sconfitta', () => {
    const party = [createHero('axel'), createHero('ludo')];
    party[0]!.hp = 1;
    const purse = bag();
    const enemy = createFoe('spinello', 12);
    const battle = new Battle(party, enemy, purse, rig([19, 20]));
    enemy.speed = 99;
    battle.act({ type: 'move', index: 0 });
    expect(battle.phase).toBe('replace');
    const hp = party[1]!.hp;
    battle.act({ type: 'switch', index: 1 });
    expect(party[1]!.hp).toBe(hp);
    party[1]!.hp = 1;
    while (battle.phase === 'choose') battle.act({ type: 'move', index: 0 });
    expect(battle.phase).toBe('lost');
    expect(purse.coins).toBe(45);
  });
  it('vittoria: la stessa esperienza a tutti, KO compresi; lo Sporone avvelena', () => {
    const party = [createHero('ludo'), createHero('sigrid'), createHero('axel')];
    party[2]!.hp = 0;
    const enemy = createFoe('sporone', 3);
    enemy.hp = 1;
    const battle = new Battle(party, enemy, bag(), rig([19, 20]));
    battle.act({ type: 'move', index: 0 });
    expect(battle.phase).toBe('won');
    expect(party.map((h) => h.xp)).toEqual([30, 30, 30]);
    expect(party[2]!.hp).toBe(0);
    expect(party[0]!.status?.kind).toBe('avvelenato');
  });
  it('oggetti: cura limitata al massimo, veleno rimosso', () => {
    const hero = createHero('sigrid');
    hero.hp = 30; hero.status = { kind: 'avvelenato', turns: Infinity };
    const battle = new Battle([hero], createFoe('becchino', 3), bag(), rig([1, 1000]));
    const events = battle.act({ type: 'item', item: 'infuso' });
    expect(events[0]!.view.hero.hp).toBe(34);
    expect(hero.status).toBeUndefined();
    expect(battle.bag.items.infuso).toBe(1);
  });
  it('la paura dura due attacchi', () => {
    const hero = createHero('esau');
    hero.passive = undefined;
    hero.scared = 2;
    const battle = new Battle([hero], createFoe('panettiere', 12), bag(), rig());
    const bonus = () => (battle.act({ type: 'move', index: 0 }).find((e) => e.type === 'roll') as { bonus: number }).bonus;
    hero.speed = 99;
    expect([bonus(), bonus(), bonus()]).toEqual([2, 2, 5]);
  });
  it('salendo di livello impara nuove mosse', () => {
    const hero = createHero('axel');
    const messages = gainXp([hero], xpToNext(3) + xpToNext(4));
    expect(hero.level).toBe(5);
    expect(hero.moves).toHaveLength(3);
    expect(hero.maxHp).toBe(32);
    expect(messages.join()).toContain('Urlo Rovente');
  });
  it('racconta la fuga', () => {
    const battle = new Battle([createHero('ludo')], createFoe('panettiere', 3), bag(), rig([20, 20]));
    expect(texts(battle.act({ type: 'flee' }))).toContain('ritira');
    expect(battle.phase).toBe('fled');
  });
});

describe('la veglia ricordata a inizio scontro', () => {
  const duel = () => new Battle([createHero('sigrid')], createFoe('panettiere', 3), bag(), () => 0.5);
  const brawl = (id: 'gramigna' | 'bandecus') => new Skirmish(HEROES.map((hero) => createHero(hero.id, 10)), GROUPS[id].foes(10), bag(), () => 0.5, 0.1, GROUPS[id]);
  it.each(HEROES.map(({ id }) => id))('%s: una volta sola, nei duelli, nei gruppi e contro Bandecus', (id) => {
    for (const battle of [duel(), brawl('gramigna'), brawl('bandecus')]) {
      battle.bless(id);
      expect([battle.recall(), battle.recall()]).toEqual([id, undefined]);
    }
  });
  it('senza veglia il Cantastorie tace', () => {
    expect([duel().recall(), brawl('gramigna').recall()]).toEqual([undefined, undefined]);
  });
  it('quattro frasi diverse, che stanno in una riga e si possono scrivere', () => {
    const lines = HEROES.map(({ id }) => VIGILS[id].opening);
    expect(new Set(lines).size).toBe(4);
    const known = new Set([' ', ...TEXT_GLYPHS.trim().split('\n').map((row) => row[0])]);
    for (const line of lines) {
      expect(line.length).toBeLessThanOrEqual(150);
      expect([...line].filter((c) => !known.has(c) && !known.has(c.normalize('NFD')[0]!))).toEqual([]);
    }
  });
  it('contro Bandecus il vantaggio vale, anche se comincia offeso', () => {
    const battle = brawl('bandecus');
    battle.bless('axel');
    battle.provoke();
    expect(battle.boss.status?.kind).toBe('inFiamme');
    expect(VIGILS[battle.recall()!].opening).toBe('Axel lanciò la brace che si era portato dal falò.');
  });
});
