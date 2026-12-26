import { describe, expect, it } from 'vitest';
import type { BattleEvent } from '../src/core/battle';
import { SPREAD, type Move } from '../src/core/fighter';
import { createHero } from '../src/core/heroState';
import { createRng } from '../src/core/rng';
import { Skirmish, type Rules } from '../src/core/skirmish';
import { BOSS_IDS } from '../src/data/bosses';
import { createFoe, type FoeId } from '../src/data/creatures';
import { createGang, GROUPS } from '../src/data/gangs';
import { HEROES } from '../src/data/heroes';

/** Senza Efficacia né tiro per colpire: il danno dipende solo dai bersagli. */
const SWEEP: Move = { name: 'Colpo Largo', cost: 0, dice: [3, 6], essence: undefined, note: '', sureHit: true, targets: 4 };

/** Ogni dado a metà. Eroi e nemici non cadono, se non detto altrimenti. */
function group(ids: FoeId[], rules: Rules, move?: Move) {
  const party = HEROES.map(({ id }) => createHero(id, 9));
  const foes = ids.map((id) => createFoe(id, 6));
  for (const f of [...party, ...foes]) { f.maxHp = f.hp = 9999; f.aim = -99; }
  for (const hero of party) hero.passive = undefined;
  if (move) { foes[0]!.trait = undefined; foes[0]!.special = undefined; foes[0]!.moves = [move]; }
  const battle = new Skirmish(party, foes, { coins: 0, items: { infuso: 0, miele: 0 } }, () => 0.5, 0.1, rules);
  /** Tutti in guardia per un giro. */
  const lap = () => { const { round } = battle.view().group!; const events: BattleEvent[] = []; while (battle.phase === 'choose' && battle.view().group!.round === round) events.push(...battle.actInGroup({ type: 'guard' })); return events; };
  /** Il primo eroe che tocca abbatte quel nemico. */
  const fell = (target: number) => { battle.hero.aim = 99; foes[target]!.hp = 1; return battle.actInGroup({ type: 'move', index: 0, target }); };
  return { battle, party, foes, lap, fell };
}
type Damage = Extract<BattleEvent, { type: 'damage' }>;
/** I danni del primo attacco a più bersagli, o del primo attacco se il bersaglio è uno. */
function firstSweep(events: BattleEvent[]): Damage[] {
  const from = events.findIndex((e) => e.type === 'text' && e.move === SWEEP.name);
  const rest = events.slice(from + 1);
  const end = rest.findIndex((e) => e.type !== 'damage' && e.type !== 'roll');
  return (end < 0 ? rest : rest.slice(0, end)).filter((e): e is Damage => e.type === 'damage');
}

describe('bersagli multipli', () => {
  for (const standing of [4, 3, 2, 1] as const) {
    it(`con ${standing} in piedi vale il moltiplicatore di ${standing}`, () => {
      const { battle, party, foes, lap } = group(['ragno'], { led: false }, SWEEP);
      for (const hero of party.slice(standing)) hero.hp = 0;
      const blows = firstSweep([...battle.start(), ...lap()]);
      // Tre dadi a metà: 4 ciascuno.
      expect(blows.map(({ amount }) => amount)).toEqual(Array(standing).fill(Math.round((12 + foes[0]!.power) * SPREAD[standing])));
      expect(blows.every(({ spread }) => !!spread)).toBe(standing > 1);
    });
  }
  it('un attacco a 4 emette 4 danni, ognuno con la vista del suo eroe', () => {
    const { battle, lap } = group(['ragno'], { led: false }, SWEEP);
    const blows = firstSweep([...battle.start(), ...lap()]);
    expect(blows.map(({ view }) => view.active)).toEqual([0, 1, 2, 3]);
    blows.forEach(({ view, amount, side }, i) => {
      expect(side).toBe('hero');
      expect(view.hero.hp).toBe(9999 - amount);
      expect(view.group!.heroes.map(({ hp }) => hp < 9999)).toEqual([0, 1, 2, 3].map((index) => index <= i));
    });
  });
  it('senza colpo sicuro si tira contro ognuno', () => {
    const { sureHit: _, ...move } = SWEEP;
    const { battle, party, lap } = group(['ragno'], { led: false }, move);
    const rolls = [...battle.start(), ...lap()].flatMap((e) => (e.type === 'roll' && e.side === 'enemy' ? [e] : [])).slice(0, 4);
    expect(rolls.map(({ view }) => view.active)).toEqual([0, 1, 2, 3]);
    expect(rolls.every(({ outcome, spread }) => outcome === 'miss' && spread)).toBe(true);
    expect(party.every(({ hp }) => hp === 9999)).toBe(true);
  });
  it('a 2 bersagli sfugge chi è nascosto, a 4 no', () => {
    for (const targets of [2, 4] as const) {
      const { battle, party, lap } = group(['ragno'], { led: false }, { ...SWEEP, targets });
      party[0]!.hidden = party[1]!.hidden = party[2]!.hidden = true;
      expect(firstSweep([...battle.start(), ...lap()])).toHaveLength(targets === 2 ? 1 : 4);
    }
  });
  it('chi cade viene annunciato dopo l\'attacco, e se cadono tutti si perde', () => {
    const { battle, party, lap } = group(['ragno'], { led: false }, SWEEP);
    for (const hero of party) hero.hp = 1;
    const events = [...battle.start(), ...lap()];
    expect(events.filter(({ text }) => text.endsWith('è KO!')).map(({ view }) => view.active)).toEqual([0, 1, 2, 3]);
    expect(battle.phase).toBe('lost');
  });
  it('la paura si consuma una volta per attacco, non per bersaglio', () => {
    const { battle, foes, lap } = group(['ragno'], { led: false }, SWEEP);
    foes[0]!.scared = 2;
    battle.start(); if (foes[0]!.scared === 2) lap();
    expect(foes[0]!.scared).toBe(1);
  });
});

describe('gruppi senza capo', () => {
  it('si vince solo quando cadono tutti, e nessuno scappa', () => {
    const { battle, fell } = group(['minatore', 'minatore', 'minatore'], { led: false });
    const said = battle.start();
    said.push(...fell(0));
    expect(battle.phase).toBe('choose');
    expect(battle.enemy.hp).toBeGreaterThan(0);
    said.push(...fell(1));
    expect(battle.phase).toBe('choose');
    said.push(...fell(2));
    expect(battle.phase).toBe('won');
    expect(said.some((e) => e.type === 'text' && e.rout)).toBe(false);
    expect(said.filter(({ text }) => text.includes('al tappeto'))).toHaveLength(3);
  });
  it('esperienza e monete sono la somma, piena per chi era in campo', () => {
    // Il ragno vale doppio.
    const { battle, party, fell } = group(['minatore', 'minatore', 'ragno'], { led: false });
    battle.start(); fell(0); fell(1);
    const said = fell(2).map(({ text }) => text);
    expect(said).toContain('Ottieni 240 punti esperienza e 72 monete.');
    expect(battle.bag.coins).toBe(72);
    expect(new Set(party.map(({ level, xp }) => `${level}:${xp}`)).size).toBe(1);
  });
  it('con un capo conta solo lui', () => {
    for (const id of BOSS_IDS) {
      const foes = createGang(id, 6); const battle = new Skirmish(HEROES.map((hero) => createHero(hero.id, 9)), foes, { coins: 0, items: { infuso: 0, miele: 0 } }, createRng(1), 0.1, GROUPS[id]);
      battle.start();
      for (const foe of foes) foe.hp = foe === foes[0] ? 1 : 0;
      for (const hero of battle.party) { hero.aim = 99; hero.hp = hero.maxHp = 9999; }
      while (battle.phase === 'choose') battle.actInGroup({ type: 'move', index: 0, target: 0 });
      expect(battle.bag.coins).toBe(6 * 3 * 4);
    }
  });
});

describe('Ho Contato in gruppo', () => {
  /** Turni di Esau prima che la Difesa sia in vista, se ne abbatte uno a ogni turno o sta sempre in guardia. */
  const turns = (felling: boolean) => {
    const { battle, party, foes, fell } = group(['minatore', 'minatore', 'minatore', 'minatore'], { led: false });
    party.find(({ id }) => id === 'esau')!.passive = 'hoContato';
    battle.start();
    let count = 0; const said: BattleEvent[] = [];
    const seen = () => battle.view().group!.foes.map(({ defense }) => defense !== undefined);
    while (battle.phase === 'choose' && !seen()[0] && count < 9) {
      if (battle.hero.id !== 'esau') { battle.actInGroup({ type: 'guard' }); continue; }
      count += 1;
      said.push(...(felling ? fell(foes.findIndex(({ hp }) => hp > 0)) : battle.actInGroup({ type: 'guard' })));
    }
    return { count, seen: seen(), said, foes };
  };
  it('il turno conta anche se Esau abbatte il suo bersaglio', () => {
    const { count, seen, said, foes } = turns(true);
    expect(foes.filter(({ hp }) => hp <= 0)).toHaveLength(2);
    expect(count).toBe(2);
    expect(seen).toEqual([true, true, true, true]);
    expect(said.filter((e) => 'passive' in e && e.passive === 'hoContato')).toHaveLength(1);
  });
  it('e conta in guardia', () => { expect(turns(false).count).toBe(2); });
  it('abbattuto l\'ultimo nemico non c\'è più niente da contare', () => {
    const { battle, party } = group(['minatore', 'minatore'], { led: false });
    for (const hero of party) if (hero.id !== 'esau') hero.hp = 0;
    const alone = new Skirmish(party, battle.foes, battle.bag, () => 0.5, 0.1, { led: false });
    party.find(({ id }) => id === 'esau')!.passive = 'hoContato';
    alone.start();
    const strike = (target: number) => { alone.hero.aim = 99; battle.foes[target]!.hp = 1; return alone.actInGroup({ type: 'move', index: 0, target }); };
    const said = [...strike(0), ...strike(1)];
    expect(alone.phase).toBe('won');
    expect(said.some((e) => 'passive' in e && e.passive === 'hoContato')).toBe(false);
  });
});

describe('più turni per giro', () => {
  const seats = (battle: Skirmish) => battle.order.map(({ side, index }) => side === 'enemy' && index === 0);
  it('solo il primo nemico agisce due volte, mai di fila neppure tra un giro e l\'altro', () => {
    for (let seed = 1; seed < 200; seed += 1) {
      const battle = new Skirmish(HEROES.map(({ id }) => createHero(id, 9)), [createFoe('ragno', 6)], { coins: 0, items: { infuso: 0, miele: 0 } }, createRng(seed), 0.1, { led: true, turns: 2 });
      const line = seats(battle);
      expect(line).toHaveLength(6);
      expect(line.filter((yes) => yes)).toHaveLength(2);
      expect(line.some((yes, i) => yes && line[(i + 1) % line.length])).toBe(false);
    }
  });
  it('attacca due volte, ma il veleno agisce una volta sola', () => {
    const { battle, foes, lap } = group(['ragno'], { led: false, turns: 2 }, { ...SWEEP, targets: 1 });
    battle.start(); lap();
    foes[0]!.status = { kind: 'avvelenato', turns: Infinity };
    const events = lap();
    expect(events.filter((e) => e.type === 'text' && e.move === SWEEP.name)).toHaveLength(2);
    expect(events.filter(({ text }) => text.startsWith('Il veleno'))).toHaveLength(1);
  });
  it('senza regole resta un turno a testa', () => {
    expect(seats(group(['ragno', 'minatore'], {}).battle)).toHaveLength(6);
  });
});
