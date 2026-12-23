import { describe, expect, it } from 'vitest';
import { Battle, type Action } from '../src/core/battle';
import { effectiveness } from '../src/core/fighter';
import { createHero, type HeroState } from '../src/core/heroState';
import { createRng, type Rng } from '../src/core/rng';
import { CREATURES, createFoe, type CreatureId } from '../src/data/creatures';
import { HEROES } from '../src/data/heroes';

const RUNS = 1500;
const ids = Object.keys(CREATURES) as CreatureId[];

/** Giocatore semplice: la mossa col danno atteso più alto tra quelle che può pagare. */
function choose(battle: Battle): Action {
  if (battle.phase === 'replace') return { type: 'switch', index: battle.party.findIndex((h) => h.hp > 0) };
  let best = 0; let score = -1;
  battle.hero.moves.forEach((move, index) => {
    if (!move.dice || move.cost > battle.hero.breath) return;
    const value = (move.dice[0] * (move.dice[1] + 1) / 2 + battle.hero.power) * effectiveness(move.essence, battle.enemy.essence);
    if (value > score) { score = value; best = index; }
  });
  return { type: 'move', index: best };
}
function fight(party: HeroState[], id: CreatureId, level: number, rng: Rng) {
  const battle = new Battle(party, createFoe(id, level), { coins: 0, items: { infuso: 0, miele: 0 } }, rng);
  let turns = 0;
  while (battle.phase === 'choose' || battle.phase === 'replace') {
    battle.act(choose(battle));
    if (++turns > 500) throw new Error('Battaglia infinita');
  }
  return { won: battle.phase === 'won', turns };
}

describe('bilanciamento', () => {
  it('un eroe da solo, pari livello', () => {
    const rng = createRng(2026);
    const table: Record<string, Record<string, string>> = {};
    for (const level of [3, 6, 10]) for (const { id: hero } of HEROES) {
      const row: Record<string, string> = {};
      for (const id of ids) {
        let won = 0; let turns = 0;
        for (let i = 0; i < RUNS; i += 1) { const r = fight([createHero(hero, level)], id, level, rng); won += +r.won; turns += r.turns; }
        row[id] = `${Math.round(won / RUNS * 100)}% ${(turns / RUNS).toFixed(1)}t`;
        // In svantaggio di essenza si può perdere: la risposta giusta è cambiare eroe.
        const weak = effectiveness(CREATURES[id].essence, createHero(hero).essence) > 1;
        expect.soft(won / RUNS, `${hero} liv.${level} contro ${id}`).toBeGreaterThan(weak ? 0.2 : 0.6);
      }
      table[`${hero} ${level}`] = row;
    }
    console.table(table);
  }, 60000);

  it('il gruppo regge diverse battaglie di fila senza cure', () => {
    const rng = createRng(7);
    const line: string[] = [];
    for (const level of [3, 6, 10]) {
      let total = 0;
      for (let i = 0; i < RUNS; i += 1) {
        const party = HEROES.map((h) => createHero(h.id, level));
        while (fight(party, ids[Math.floor(rng() * ids.length)]!, level, rng).won) total += 1;
      }
      line.push(`liv.${level}: ${(total / RUNS).toFixed(1)}`);
      expect(total / RUNS).toBeGreaterThan(4);
    }
    console.log('Vittorie medie prima della sconfitta,', line.join('  '));
  }, 60000);
});
