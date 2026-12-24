import { describe, expect, it } from 'vitest';
import { Battle } from '../src/core/battle';
import { createHero } from '../src/core/heroState';
import { createFoe } from '../src/data/creatures';
import type { HeroId } from '../src/data/heroes';

function duel(id: HeroId, enemyAim = -99) {
  const hero = createHero(id, 9); const enemy = createFoe('zelota', 9);
  // Solo un bersaglio: niente urla.
  enemy.trait = undefined;
  for (const f of [hero, enemy]) { f.maxHp = 9999; f.hp = 9999; }
  Object.assign(hero, { aim: 99, speed: 50, maxFatigue: 99 });
  enemy.aim = enemyAim;
  const battle = new Battle([hero], enemy, { coins: 0, items: { infuso: 0, miele: 0 } }, () => 0.5);
  const use = (name = '') => battle.act({ type: 'move', index: name ? hero.moves.findIndex((m) => m.name === name) : 0 });
  return { battle, hero, enemy, use };
}

describe('Effetti nella scheda', () => {
  it('nessun effetto, nessuna riga', () => {
    const { battle } = duel('sigrid');
    expect([battle.view().hero.effects, battle.view().enemy.effects]).toEqual([[], []]);
  });
  it('la Furia dichiara 3 turni e non di più, poi cala', () => {
    const { battle, use } = duel('sigrid');
    const left = () => battle.view().hero.effects.find((e) => e.kind === 'furia')?.left;
    const cast = use('Grido alle Stelle');
    expect(Math.max(...cast.map((e) => e.view.hero.effects.find((x) => x.kind === 'furia')?.left ?? 0))).toBe(3);
    const seen = [left()];
    for (let i = 0; i < 3; i += 1) { use(); seen.push(left()); }
    expect(seen).toEqual([3, 2, 1, undefined]);
  });
  it('la Difesa calata ha segno, quantità e turni', () => {
    const { battle, enemy } = duel('axel');
    enemy.defenseDown = { amount: 2, turns: 3 };
    expect(battle.view().enemy.effects).toEqual([{ kind: 'difesa', amount: -2, left: 3 }]);
  });
});

describe('Sigillo della passiva', () => {
  it('Pelle Dura si accende quando toglie danno, non prima', () => {
    const { hero, use } = duel('sigrid', 99);
    const lit = () => use().some((e) => e.type === 'damage' && e.side === 'hero' && e.passive === 'pelleDura');
    expect(lit()).toBe(false);
    hero.hp = 4000;
    expect(lit()).toBe(true);
  });
  it('Contropiede e Ho Contato si annunciano con il loro sigillo', () => {
    const passives = (id: HeroId, name: string) => { const d = duel(id); return [1, 2, 3].flatMap(() => d.use(name)).flatMap((e) => ('passive' in e && e.passive ? [e.passive] : [])); };
    expect(passives('ludo', 'Lama Curva')).toContain('contropiede');
    expect(passives('esau', 'Sussurro Viola')).toContain('hoContato');
  });
});
