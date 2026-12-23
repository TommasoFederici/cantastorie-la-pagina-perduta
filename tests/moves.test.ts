import { describe, expect, it } from 'vitest';
import { Battle, type BattleEvent, type Side } from '../src/core/battle';
import { arm, createHero, type HeroState } from '../src/core/heroState';
import { createFoe, type FoeId } from '../src/data/creatures';
import type { HeroId } from '../src/data/heroes';

const HIT = 99; const MISS = -99;
type Of<T extends BattleEvent['type']> = Extract<BattleEvent, { type: T }>;
const rolls = (events: BattleEvent[], side: Side) => events.filter((e): e is Of<'roll'> => e.type === 'roll' && e.side === side);
const hits = (events: BattleEvent[], side: Side) => events.filter((e): e is Of<'damage'> => e.type === 'damage' && e.side === side);
const texts = (events: BattleEvent[]) => events.map((e) => e.text).join(' | ');

/** Scontro lungo contro un nemico senza essenza né abilità. `dice` decide ogni tiro: 0,5 vale 11 sul d20. */
function duel(id: HeroId, { foe = 'zelota' as FoeId, enemyAim = MISS, aim = HIT, heroFirst = true } = {}) {
  const dice = { value: 0.5, queue: [] as number[] };
  const hero = createHero(id, 9);
  const enemy = createFoe(foe, 9);
  for (const f of [hero, enemy]) { f.maxHp = 9999; f.hp = 9999; }
  Object.assign(hero, { aim, maxFatigue: 99, speed: heroFirst ? 50 : -50 });
  enemy.aim = enemyAim;
  const battle = new Battle([hero], enemy, { coins: 0, items: { infuso: 0, miele: 0 } }, () => dice.queue.shift() ?? dice.value);
  const use = (name: string) => {
    const index = hero.moves.findIndex((m) => m.name === name);
    if (index < 0) throw new Error(`${name} manca`);
    return battle.act({ type: 'move', index });
  };
  return { battle, hero, enemy, dice, use };
}
const face = (value: number, sides: number) => (value - 0.5) / sides;

describe('Ludo', () => {
  it('Attacco Furtivo: vantaggio e 2d6 in più, solo al primo attacco', () => {
    const { use, hero } = duel('ludo');
    use('Dietro il Muretto');
    expect(hero.hidden).toBe(true);
    const sneak = use('Lama Curva');
    expect(rolls(sneak, 'hero')[0]!.other).toBeDefined();
    expect(hits(sneak, 'enemy')[0]!.roll!.rolls.map((r) => r.sides)).toEqual([6, 6, 6]);
    const plain = use('Lama Curva');
    expect(rolls(plain, 'hero')[0]!.other).toBeUndefined();
    expect(hits(plain, 'enemy')[0]!.roll!.rolls).toHaveLength(1);
  });
  it('con vantaggio vale il dado più alto', () => {
    const { use, dice } = duel('ludo');
    use('Dietro il Muretto');
    dice.queue = [face(4, 20), face(17, 20)];
    expect(rolls(use('Lama Curva'), 'hero')[0]).toMatchObject({ die: 17, other: 4 });
  });
  it('Tasche Altrui: un solo furto, di monete o di un oggetto; il Potere cala per 2 attacchi', () => {
    const { battle, enemy, use, dice } = duel('ludo', { enemyAim: HIT });
    const power = () => hits(battle.act({ type: 'move', index: 0 }), 'hero')[0]!.roll!.power;
    // d20, dado danno, furto: 5 è un infuso.
    dice.queue = [face(10, 20), face(3, 6), face(5, 6)];
    const events = use('Tasche Altrui');
    expect(battle.bag.items.infuso).toBe(1);
    expect(hits(events, 'hero')[0]!.roll!.power).toBe(enemy.power - 2);
    expect([power(), power()]).toEqual([enemy.power - 2, enemy.power]);
    use('Tasche Altrui');
    expect([battle.bag.items.infuso, battle.bag.items.miele, battle.bag.coins]).toEqual([1, 0, 0]);
  });
  it('Contropiede: chi lo manca riceve 1d6, e il nascondiglio resta', () => {
    const { use, hero } = duel('ludo', { enemyAim: MISS });
    const events = use('Dietro il Muretto');
    expect(texts(events)).toContain('risponde al volo');
    expect(hits(events, 'enemy')).toMatchObject([{ roll: { power: 0, factor: 1, rolls: [{ sides: 6 }] } }]);
    expect(hero.hidden).toBe(true);
    const struck = duel('ludo', { enemyAim: HIT });
    expect(texts(struck.use('Dietro il Muretto'))).not.toContain('risponde');
  });
  it('un nemico può cadere sul Contropiede', () => {
    const { battle, enemy, use } = duel('ludo', { heroFirst: false });
    enemy.hp = 1;
    use('Lama Curva');
    expect(battle.phase).toBe('won');
  });
});

describe('Sigrid', () => {
  it('Furia: +4 Potere e un quarto dei danni in meno per i 3 turni dopo', () => {
    const { use, hero } = duel('sigrid', { enemyAim: HIT });
    const calm = hits(use('Pugno di Pietra'), 'hero')[0]!.amount;
    use('Grido alle Stelle');
    const turns = Array.from({ length: 4 }, () => use('Pugno di Pietra'));
    expect(turns.map((t) => hits(t, 'enemy')[0]!.roll!.power - hero.power)).toEqual([4, 4, 4, 0]);
    expect(turns.map((t) => hits(t, 'hero')[0]!.amount)).toEqual([...[1, 2, 3].map(() => Math.round(calm * 0.75)), calm]);
  });
  it('Spallata del Menhir: +1d8 solo se è stata colpita nel turno', () => {
    const dice = (enemyAim: number) => hits(duel('sigrid', { enemyAim }).use('Spallata del Menhir'), 'enemy')[0]!.roll!.rolls.length;
    expect([dice(MISS), dice(HIT)]).toEqual([2, 3]);
  });
  it('Il Sangue Chiama: metà danni se manca, nulla con un 1', () => {
    const full = hits(duel('sigrid').use('Il Sangue Chiama'), 'enemy')[0]!.amount;
    const missed = duel('sigrid', { aim: MISS }).use('Il Sangue Chiama');
    expect(rolls(missed, 'hero')[0]!.outcome).toBe('miss');
    expect(hits(missed, 'enemy')[0]!.amount).toBe(Math.round(full / 2));
    const fumble = duel('sigrid');
    fumble.dice.queue = [0];
    expect(hits(fumble.use('Il Sangue Chiama'), 'enemy')).toEqual([]);
  });
  it('Pelle Dura: -1/8 sotto metà PF, -1/4 sotto un quarto, insieme alla Furia', () => {
    const factor = (hp: number, fury = false) => {
      const { hero, use } = duel('sigrid', { enemyAim: HIT });
      hero.maxHp = 1000; hero.hp = hp;
      if (fury) hero.fury = { power: 4, turns: 9 };
      return hits(use('Pugno di Pietra'), 'hero')[0]!.roll!.factor;
    };
    expect([factor(500), factor(499), factor(250), factor(249), factor(249, true)]).toEqual([1, 7 / 8, 7 / 8, 3 / 4, 9 / 16]);
  });
});

describe('Axel', () => {
  it('Urlo Rovente non tira il d20 e colpisce anche una Difesa altissima', () => {
    const { enemy, use } = duel('axel', { aim: MISS });
    enemy.defense = 99;
    const events = use('Urlo Rovente');
    expect(rolls(events, 'hero')).toEqual([]);
    expect(hits(events, 'enemy')).toHaveLength(1);
    expect(enemy.defenseDown?.amount).toBe(2);
  });
  it('Sangue di Drago: 2d8 in più se il nemico è in fiamme', () => {
    const { enemy, use } = duel('axel');
    const dice = () => hits(use('Sangue di Drago'), 'enemy')[0]!.roll!.rolls.length;
    expect(dice()).toBe(4);
    enemy.status = { kind: 'inFiamme', turns: 9 };
    expect(dice()).toBe(6);
  });
  it('Sangue Caldo: incendia con 19-20, o con un 8 di Urlo Rovente', () => {
    const burns = (name: string, ...queue: number[]) => { const d = duel('axel'); d.dice.queue = queue; d.use(name); return d.enemy.status?.kind === 'inFiamme'; };
    expect([18, 19, 20].map((die) => burns('Dardo Infuocato', face(die, 20)))).toEqual([false, true, true]);
    expect([7, 8].map((value) => burns('Urlo Rovente', face(value, 8)))).toEqual([false, true]);
  });
  it('Sangue Caldo spezza anche i rovi di Suor Gramigna', () => {
    const { enemy, dice, use } = duel('axel', { foe: 'gramigna' });
    dice.queue = [face(19, 20)];
    expect(texts(use('Dardo Infuocato'))).toContain('I rovi prendono fuoco');
    expect(enemy.rooted).toBe(false);
  });
});

describe('Esau', () => {
  it('la paura convive con le fiamme e si rinnova senza sommarsi', () => {
    const { battle, enemy, use } = duel('esau');
    enemy.status = { kind: 'inFiamme', turns: 9 };
    use("Mano dall'Altrove");
    expect(battle.view().enemy).toMatchObject({ status: 'inFiamme', scared: true, effects: [{ kind: 'inFiamme' }, { kind: 'spaventato' }] });
    use("Mano dall'Altrove");
    // Rinnovata a 2 attacchi, uno già speso nel turno.
    expect(enemy.scared).toBe(1);
  });
  it('Patto Scomodo: costa 4 PF, ma se il nemico ha paura cura metà del danno', () => {
    const { hero, enemy, use } = duel('esau');
    hero.hp = 1000;
    use('Patto Scomodo');
    expect(hero.hp).toBe(996);
    enemy.scared = 5;
    const events = use('Patto Scomodo');
    expect(hero.hp).toBe(996 + Math.floor(hits(events, 'enemy')[0]!.amount / 2));
    hero.aim = MISS; enemy.scared = 5;
    const before = hero.hp;
    use('Patto Scomodo');
    expect(hero.hp).toBe(before);
  });
  it('Quello Dietro di Me: chi ha già paura salta il turno, una volta per battaglia', () => {
    const { enemy, use } = duel('esau');
    expect(rolls(use('Quello Dietro di Me'), 'enemy')).toHaveLength(1);
    expect(enemy.scared).toBeGreaterThan(0);
    const frozen = use('Quello Dietro di Me');
    expect(texts(frozen)).toContain('non osa muoversi');
    expect(rolls(frozen, 'enemy')).toEqual([]);
    expect(rolls(use('Quello Dietro di Me'), 'enemy')).toHaveLength(1);
  });
  it('saltare il turno rimanda il Soffio, non lo cancella', () => {
    const { enemy, use } = duel('esau', { foe: 'bandecus' });
    enemy.hp = 4000;
    expect(texts(use('Quello Dietro di Me'))).toContain('sta per soffiare');
    expect(texts(use('Quello Dietro di Me'))).not.toContain('Soffio');
    expect(enemy.inhaling).toBe(true);
    expect(texts(use('Sussurro Viola'))).toContain('Soffio di Miasma');
  });
  it('Ho Contato: dopo due turni la Difesa si vede e la Mira di Esau sale di 1', () => {
    const { battle, enemy, hero, use } = duel('esau');
    expect(rolls(use('Sussurro Viola'), 'hero')[0]!.bonus).toBe(hero.aim);
    expect(battle.view().enemy.defense).toBeUndefined();
    expect(texts(use('Sussurro Viola'))).toContain(`la Difesa di ${enemy.name} è ${enemy.defense}`);
    expect(battle.view().enemy.defense).toBe(enemy.defense);
    expect(rolls(use('Sussurro Viola'), 'hero')[0]!.bonus).toBe(hero.aim + 1);
  });
  it('gli altri eroi non contano la Difesa', () => {
    const { battle, use } = duel('axel');
    for (let i = 0; i < 4; i += 1) use('Dardo Infuocato');
    expect(battle.view().enemy.defense).toBeUndefined();
  });
});

it('gli oggetti personali lasciano le passive e gli effetti nuovi', () => {
  const heroes: HeroState[] = (['ludo', 'sigrid', 'axel', 'esau'] as const).map((id) => { const hero = createHero(id, 9); arm(hero); return hero; });
  expect(heroes.map((h) => h.passive)).toEqual(['contropiede', 'pelleDura', 'sangueCaldo', 'hoContato']);
  expect(heroes[1]!.moves[3]).toMatchObject({ name: 'Il Sangue Chiama', halfOnMiss: true });
  expect(heroes[3]!.moves[1]).toMatchObject({ longer: 1, dice: [1, 8] });
});
