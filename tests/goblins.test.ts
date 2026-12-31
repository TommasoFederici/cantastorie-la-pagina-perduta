import { describe, expect, it } from 'vitest';
import { COURAGE, POT, type BattleEvent } from '../src/core/battle';
import { createHero, gainXp } from '../src/core/heroState';
import { createRng } from '../src/core/rng';
import { Skirmish } from '../src/core/skirmish';
import { GROUPS, type GroupId } from '../src/data/gangs';
import { GOBLIN_LEVEL } from '../src/data/goblins';
import { HEROES } from '../src/data/heroes';
import { MOVE_FX } from '../src/fx';
import { foes as foeFx } from '../src/fx/foes';
import { goblins as goblinFx } from '../src/fx/goblins';
import { groupRate, tactical, weakFirst } from './groupSimulator';
import { CAVE_GROUPS, lessons, measure as measureCase } from './measures';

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
    const { battle, foes, dice, hit } = fight('goblin-2');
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
      if (seen.at(-1) === 'Siamo Qua' && blow) expect(blow.roll!.rolls).toHaveLength(5);
      if (gozzo.hidden) { expect(battle.view().group!.foes[0]!.look).toBe('svanito'); expect(hit(0).bonus).toBeLessThan(battle.party[0]!.aim); }
    }
    expect(seen.join(' ')).toContain('Accettata Accettata Non Ci Siamo Siamo Qua Accettata Non Ci Siamo');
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
    for (const move of ['Bastonata', 'Mazzata', 'Accettata', 'Pentola Caduta', 'Non Ci Siamo', 'Siamo Qua']) expect(MOVE_FX[move]).toBeDefined();
    // Due pacchetti con lo stesso nome si coprirebbero a vicenda.
    expect(Object.keys(goblinFx.moves).filter((move) => move in foeFx.moves)).toEqual([]);
  });
});

// Le fasce sono quelle di docs/05-combattimento.md, con gli stessi casi di `node tools/measure.mjs goblin`.
describe('equilibrio dei goblin, gruppo al livello 10', () => {
  /** Vittorie su 100 a gruppo riposato: colpi divisi a caso senza infusi, poi gioco attento. */
  const measure = (id: GroupId) => measureCase(`${id}, gruppo a 10`, ['riposato a caso', 'riposato attento']);
  const between = (value: number, min: number, max: number) => { expect(value).toBeGreaterThanOrEqual(min); expect(value).toBeLessThanOrEqual(max); };
  it('la banda del primo scontro è di due Sgherri, quella del secondo ha anche il Corazzato', () => {
    expect((['goblin-1', 'goblin-2', 'gozzo'] as const).map((id) => GROUPS[id].foes(GOBLIN_LEVEL).map((foe) => foe.id)))
      .toEqual([['sgherro', 'sgherro'], ['sgherro', 'sgherro', 'corazzato'], ['gozzo', 'sgherro', 'sgherro', 'corazzato']]);
  });
  it('primo scontro, senza borsa né oggetti personali: si vince sempre, in due giri', () => {
    const table = measure('goblin-1');
    between(table['riposato a caso']!, 98, 100); between(table['riposato attento']!, 98, 100);
    expect(table['giri attento']).toBeLessThan(3);
  }, 60000);
  it('secondo scontro, con la roba ripresa', () => {
    const table = measure('goblin-2');
    between(table['riposato a caso']!, 86, 93); between(table['riposato attento']!, 95, 99);
    expect(table['giri attento']).toBeLessThan(6);
  }, 60000);
  it('Gozzo', () => {
    const table = measure('gozzo');
    between(table['riposato a caso']!, 66, 74); between(table['riposato attento']!, 85, 91);
    expect(table['giri attento']).toBeLessThan(9);
  }, 60000);
  it('chi entra nella caverna al livello 10 ne esce al 12, e su tutta la strada i punti non sono meno di quando gli scontri erano quattro', () => {
    const hero = createHero('ludo', 10);
    for (const id of CAVE_GROUPS) gainXp([hero], lessons(id, GOBLIN_LEVEL));
    expect(hero.level).toBe(12);
    // Misura di partenza: 4667 punti con due incontri nell'erba per zona.
    expect(measureCase('livello lungo la partita')['punti in tutto']).toBeGreaterThanOrEqual(4667);
  }, 60000);
  it('Gozzo: infusi e gioco attento aiutano', () => {
    const rate = (infusi: number, policy: typeof tactical) => groupRate('gozzo', GOBLIN_LEVEL, 10, true, policy, createRng(7), 5000, infusi).rate;
    expect(rate(0, weakFirst)).toBeLessThan(rate(3, tactical));
  }, 60000);
});
