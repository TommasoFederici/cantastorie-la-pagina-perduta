import { describe, expect, it } from 'vitest';
import { effectiveness } from '../src/core/fighter';
import { createHero } from '../src/core/heroState';
import { createRng } from '../src/core/rng';
import { CREATURES, type CreatureId } from '../src/data/creatures';
import { HEROES } from '../src/data/heroes';
import { measure } from './measures';
import { fight, plain } from './simulator';

const RUNS = 1500;
const ids = Object.keys(CREATURES) as CreatureId[];

describe('bilanciamento', () => {
  it('un eroe da solo, pari livello', () => {
    const rng = createRng(2026);
    const table: Record<string, Record<string, string>> = {};
    for (const level of [3, 6, 10]) for (const { id: hero } of HEROES) {
      const row: Record<string, string> = {};
      for (const id of ids) {
        let won = 0; let turns = 0;
        for (let i = 0; i < RUNS; i += 1) { const r = fight([createHero(hero, level)], id, level, rng, plain); won += +r.won; turns += r.turns; }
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
        while (fight(party, ids[Math.floor(rng() * ids.length)]!, level, rng, plain).won) total += 1;
      }
      line.push(`liv.${level}: ${(total / RUNS).toFixed(1)}`);
      expect(total / RUNS).toBeGreaterThan(4);
    }
    console.log('Vittorie medie prima della sconfitta,', line.join('  '));
  }, 60000);
});

// Le fasce di docs/05-combattimento.md, con gli stessi casi di `node tools/measure.mjs guardiani duelli`.
describe('fasce dei duelli', () => {
  it.each(['ragno', 'becchino', 'zelota', 'avvelenatrice'])('%s custode di un oggetto, 4 livelli sopra: in quattro, stanchi, si vince quasi sempre', (foe) => {
    for (const level of [5, 7, 9]) expect.soft(measure(`${foe} +4, gruppo a ${level}`, ['4 stanchi'])['4 stanchi'], `gruppo a ${level}`).toBeGreaterThanOrEqual(85);
  }, 60000);
  /** Misure di partenza ai livelli 3, 6 e 10: in due e da soli, riposati. In quattro si vince sempre. */
  const START: Record<string, [number, number][]> = {
    spinello: [[100, 97.2], [100, 95.4], [100, 86.8]],
    radicante: [[100, 99.3], [100, 98.7], [100, 93.9]],
    sporone: [[100, 93.5], [100, 93.1], [100, 94]],
    minatore: [[99.9, 92.5], [100, 94.5], [99.9, 92.7]],
    panettiere: [[100, 97.4], [100, 95.7], [100, 88.4]],
    becchino: [[100, 94.4], [100, 95.4], [100, 94.2]],
    ragno: [[99.8, 85.8], [99.9, 85.9], [100, 89.1]],
    novizio: [[100, 99.8], [100, 99.6], [100, 99.5]],
    balestriere: [[99.8, 91.4], [100, 95.3], [100, 95.7]],
    avvelenatrice: [[99.9, 92.1], [100, 93.1], [100, 95]],
    zelota: [[100, 99.2], [100, 98], [100, 97.4]],
    predicatore: [[100, 88.8], [99.8, 88], [100, 86.7]],
  };
  it.each(Object.entries(START))('%s: entro 5 punti dalle misure di partenza', (foe, levels) => {
    levels.forEach(([two, one], i) => {
      const table = measure(`${foe} liv. ${[3, 6, 10][i]}`, ['4 riposati', '2 riposati', '1 riposato']);
      expect.soft(table['4 riposati'], 'in quattro').toBeGreaterThanOrEqual(95);
      expect.soft(Math.abs(table['2 riposati']! - two), 'in due').toBeLessThanOrEqual(5);
      expect.soft(Math.abs(table['1 riposato']! - one), 'da solo').toBeLessThanOrEqual(5);
    });
  }, 60000);
});
