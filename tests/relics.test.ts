import { describe, expect, it } from 'vitest';
import { Battle, FEAR, type BattleEvent, type Side } from '../src/core/battle';
import { arm, createHero, gainXp, xpToNext, type HeroState } from '../src/core/heroState';
import { createFoe } from '../src/data/creatures';
import { HEROES, type HeroId } from '../src/data/heroes';

const armed = (id: HeroId, level = 3): HeroState => { const hero = createHero(id, level); arm(hero); return hero; };
const bag = () => ({ coins: 0, items: { infuso: 0, miele: 0 } });
const rolls = (events: BattleEvent[], side: Side) => events.filter((e): e is Extract<BattleEvent, { type: 'roll' }> => e.type === 'roll' && e.side === side);
const move = (hero: HeroState, name: string) => { const index = hero.moves.findIndex((m) => m.name === name); if (index < 0) throw new Error(name); return { type: 'move' as const, index }; };
/** Battaglia lunga con tiri medi: d20 sempre 11, nessuno va KO. */
function duel(party: HeroState[]): Battle {
  const enemy = createFoe('zelota', 6);
  // Solo un bersaglio: niente urla.
  enemy.trait = undefined;
  for (const f of [enemy, ...party]) { f.maxHp = 9999; f.hp = 9999; }
  return new Battle(party, enemy, bag(), () => 0.5);
}

describe('oggetti personali', () => {
  it('+1 Mira a tutti, +1 danno solo ad arco e Artiglio, il resto non cambia', () => {
    for (const { id } of HEROES) for (const level of [3, 7, 12]) {
      const [plain, hero] = [createHero(id, level), armed(id, level)];
      expect(hero.aim, id).toBe(plain.aim + 1);
      expect(hero.power, id).toBe(plain.power + (id === 'ludo' || id === 'sigrid' ? 1 : 0));
      expect([hero.maxHp, hero.hp, hero.defense, hero.speed, hero.maxFatigue, hero.moves.length]).toEqual([plain.maxHp, plain.hp, plain.defense, plain.speed, plain.maxFatigue, plain.moves.length]);
    }
  });
  it('ritrovare l\'oggetto non cura', () => {
    const hero = createHero('axel');
    hero.hp = 3; hero.fatigue = 1;
    arm(hero);
    expect([hero.hp, hero.fatigue, hero.armed]).toEqual([3, 1, true]);
  });
  it('Ludo: Lama Curva diventa Freccia dal Nulla', () => {
    const [first, ...rest] = armed('ludo', 12).moves;
    expect(first).toMatchObject({ name: 'Freccia dal Nulla', dice: [1, 8], critFrom: 19, cost: 0, essence: 'acciaio' });
    expect(rest).toEqual(createHero('ludo', 12).moves.slice(1));
  });
  it('Sigrid: Pugno di Pietra diventa Colpo d\'Artiglio', () => {
    const [first, ...rest] = armed('sigrid', 12).moves;
    expect(first).toMatchObject({ name: "Colpo d'Artiglio", dice: [1, 10], cost: 0, essence: 'astro' });
    expect(rest).toEqual(createHero('sigrid', 12).moves.slice(1));
  });
  it('Axel: le mosse da 2 o più Fatica costano 1 in meno', () => {
    expect(armed('axel', 12).moves.map((m) => m.cost)).toEqual([0, 1, 1, 4]);
    const hero = armed('axel');
    const battle = duel([hero]);
    const before = hero.fatigue;
    battle.act(move(hero, 'Vortice di Brace'));
    expect(hero.fatigue).toBe(before + 1);
    expect(battle.refusal(move(hero, 'Vortice di Brace'))).toBeUndefined();
    expect(createHero('axel', 12).moves.map((m) => m.cost)).toEqual([0, 2, 2, 5]);
  });
  it('gli effetti restano salendo di livello e valgono per le mosse nuove', () => {
    for (const { id } of HEROES) {
      const hero = armed(id);
      gainXp([hero], [3, 4].reduce((sum, level) => sum + xpToNext(level), 0));
      expect(hero.moves).toHaveLength(3);
      gainXp([hero], [5, 6, 7].reduce((sum, level) => sum + xpToNext(level), 0));
      expect(hero.level).toBe(8);
      const fresh = armed(id, 8);
      expect([hero.aim, hero.power, hero.maxHp, hero.moves.map((m) => m.name)]).toEqual([fresh.aim, fresh.power, fresh.maxHp, fresh.moves.map((m) => m.name)]);
      expect(hero.moves.map((m) => m.cost)).toEqual(fresh.moves.map((m) => m.cost));
      expect(hero.moves).toHaveLength(4);
    }
  });

  it('Esau: la paura dura un attacco in più', () => {
    for (const [hero, scaredFor] of [[createHero('esau', 9), 2], [armed('esau', 9), 3]] as const) for (const name of ["Mano dall'Altrove", 'Quello Dietro di Me']) {
      const battle = duel([hero]);
      hero.fatigue = 0;
      const bonuses = [battle.act(move(hero, name))];
      for (let i = 0; i < 4; i += 1) bonuses.push(battle.act({ type: 'move', index: 0 }));
      const scared = bonuses.map((events) => battle.enemy.aim - rolls(events, 'enemy')[0]!.bonus);
      expect(scared, name).toEqual([0, 1, 2, 3, 4].map((i) => (i < scaredFor ? FEAR.aim.enemy : 0)));
    }
  });
  it('Esau: Sussurro Viola toglie 1 Difesa per 2 turni, senza sommarsi', () => {
    const hero = armed('esau');
    const battle = duel([hero]);
    const full = battle.enemy.defense;
    const whisper = move(hero, 'Sussurro Viola');
    const targets = [1, 2, 3].map(() => rolls(battle.act(whisper), 'hero')[0]!.target);
    expect(targets).toEqual([full, full - 1, full - 1]);
    // Il turno in cui colpisce e quello dopo; poi la Difesa torna normale.
    battle.enemy.speed = 50; // la fuga fallisce e il turno passa senza attaccare
    battle.act({ type: 'flee' });
    expect(battle.phase).toBe('choose');
    expect(battle.enemy.defenseDown).toBeUndefined();
  });
  it('Esau: un sussurro a vuoto non toglie Difesa', () => {
    const hero = armed('esau');
    const battle = duel([hero]);
    battle.enemy.defense = 99;
    battle.act(move(hero, 'Sussurro Viola'));
    expect(battle.enemy.defenseDown).toBeUndefined();
  });
  it('Sussurro Viola non sostituisce il -2 di Urlo Rovente, ma vale quando finisce', () => {
    const party = [armed('axel', 5), armed('esau', 5)];
    const battle = duel(party);
    const full = battle.enemy.defense;
    battle.act(move(party[0]!, 'Urlo Rovente'));
    expect(battle.enemy.defenseDown?.amount).toBe(2);
    battle.act({ type: 'switch', index: 1 });
    const whisper = move(party[1]!, 'Sussurro Viola');
    expect(rolls(battle.act(whisper), 'hero')[0]!.target).toBe(full - 2);
    expect(rolls(battle.act(whisper), 'hero')[0]!.target).toBe(full);
    expect(rolls(battle.act(whisper), 'hero')[0]!.target).toBe(full - 1);
  });
  it('Urlo Rovente rafforza un calo più debole', () => {
    const party = [armed('esau', 5), armed('axel', 5)];
    const battle = duel(party);
    battle.enemy.defenseDown = { amount: 1, turns: 2 };
    battle.act({ type: 'switch', index: 1 });
    battle.act(move(party[1]!, 'Urlo Rovente'));
    expect(battle.enemy.defenseDown).toEqual({ amount: 2, turns: 2 });
  });
});
