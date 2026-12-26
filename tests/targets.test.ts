import { describe, expect, it } from 'vitest';
import type { BattleEvent } from '../src/core/battle';
import { createHero } from '../src/core/heroState';
import { createRng, type Rng } from '../src/core/rng';
import { Skirmish, TEMPER_SHARE, type Rules } from '../src/core/skirmish';
import { createFoe, FOES, POINTS_AT, TEMPERS, type Enemy, type FoeId } from '../src/data/creatures';
import { GROUPS, type GroupId } from '../src/data/gangs';
import { HEROES, type HeroId } from '../src/data/heroes';
import { TEXT_GLYPHS } from '../src/ui/glyphs';

const HIT = 99; const MISS = -99;
const IDS = HEROES.map(({ id }) => id);

/** Nessuno cade e tutti mancano, se non detto altrimenti. `rng` di partenza: ogni dado a metà. */
function group(ids: FoeId[], rules: Rules = { led: false }) {
  const dice: { roll: Rng } = { roll: () => 0.5 };
  const party = IDS.map((id) => createHero(id, 9));
  const foes = ids.map((id) => createFoe(id, 9));
  for (const f of [...party, ...foes]) { f.maxHp = f.hp = 9999; f.aim = MISS; }
  for (const hero of party) { hero.passive = undefined; hero.maxFatigue = 99; }
  const battle = new Skirmish(party, foes, { coins: 0, items: { infuso: 0, miele: 0, petardo: 9 } }, () => dice.roll(), 0.1, rules);
  const hero = (id: HeroId) => party.find((h) => h.id === id)!;
  const guard = () => battle.actInGroup({ type: 'guard' });
  const until = (id: HeroId) => { while (battle.hero.id !== id) guard(); };
  const use = (id: HeroId, target = 0, name?: string) => {
    until(id);
    return battle.actInGroup({ type: 'move', target, index: name ? battle.hero.moves.findIndex((m) => m.name === name) : 0 });
  };
  /** Chi sceglierebbe adesso, in tante prove: la quota di ogni eroe. */
  const shares = (foe: Enemy, runs = 4000) => {
    const { roll } = dice; dice.roll = createRng(5);
    const count = Object.fromEntries(IDS.map((id) => [id, 0])) as Record<HeroId, number>;
    for (let i = 0; i < runs; i += 1) count[battle['choose'](foe).id as HeroId] += 1 / runs;
    dice.roll = roll;
    return count;
  };
  return { battle, party, foes, dice, hero, guard, until, use, shares };
}
/** Il carattere sceglie tra `liked`, alla pari; il resto dei colpi è a caso tra `pool`. */
function expectShares(got: Record<HeroId, number>, liked: readonly HeroId[], pool: readonly HeroId[] = IDS) {
  for (const id of IDS) {
    const base = pool.includes(id) ? 1 / pool.length : 0;
    const want = liked.length ? (liked.includes(id) ? TEMPER_SHARE / liked.length : 0) + (1 - TEMPER_SHARE) * base : base;
    expect(Math.abs(got[id] - want), `${id}: ${got[id]} invece di ${want}`).toBeLessThan(0.035);
  }
}
const texts = (events: BattleEvent[]) => events.map(({ text }) => text).join(' | ');

describe('la quota', () => {
  it('una parte dei colpi resta a caso', () => {
    expect(TEMPER_SHARE).toBeGreaterThan(0);
    expect(TEMPER_SHARE).toBeLessThan(1);
  });
  it('un dado sotto la quota segue il carattere, uno alla quota no', () => {
    const { battle, foes, hero, dice } = group(['avvelenatrice']);
    for (const id of ['axel', 'esau', 'sigrid'] as const) hero(id).status = { kind: 'avvelenato', turns: Infinity };
    const pick = (first: number) => { const queue = [first, 0]; dice.roll = () => queue.shift()!; return battle['choose'](foes[0]!); };
    expect(pick(TEMPER_SHARE - 0.001)).toBe(hero('ludo'));
    expect(pick(TEMPER_SHARE)).toBe(battle.party[0]);
    expect(battle.party[0]).not.toBe(hero('ludo'));
  });
});

describe('a chi piace chi', () => {
  it('Zelota e Corazzato: chi li ha colpiti per ultimo, anche da lontano', () => {
    for (const id of ['zelota', 'corazzato'] as const) {
      const { battle, foes, hero, shares } = group([id]);
      const foe = foes[0]!;
      battle.start();
      expectShares(shares(foe), []);
      // Si guarda subito prima del turno del nemico, dopo i colpi degli eroi.
      battle['grudges'].clear();
      battle.active = battle.party.indexOf(hero('ludo')); battle['landed']('hero', true);
      battle.active = battle.party.indexOf(hero('esau')); battle['landed']('hero', false);
      expectShares(shares(foe), ['esau']);
    }
  });
  it('il colpo deve andare a segno, e vale solo per chi lo riceve', () => {
    const { battle, foes, hero, use } = group(['zelota', 'zelota']);
    battle.start();
    use('ludo', 0);
    expect(battle['grudges'].size).toBe(0);
    hero('axel').aim = HIT;
    use('axel', 1);
    // Potrebbe essere stato l'ultimo eroe del giro: allora il nemico ha già agito e ha dimenticato.
    const last = battle.order.filter(({ side }) => side === 'hero').at(-1)!;
    expect(battle.party[last.index]!.id).not.toBe('axel');
    expect(battle['grudges'].get(foes[0]!)).toBeUndefined();
    expect(battle['grudges'].get(foes[1]!)?.last).toBe('axel');
  });
  it('dopo il suo turno il nemico dimentica chi lo ha colpito', () => {
    const { battle, foes, hero, shares, use, guard } = group(['zelota']);
    battle.start();
    hero('ludo').aim = HIT; use('ludo');
    expectShares(shares(foes[0]!), ['ludo']);
    const { round } = battle.view().group!;
    while (battle.view().group!.round === round) guard();
    expectShares(shares(foes[0]!), []);
  });
  it('braci e petardi non contano come colpi', () => {
    const { battle, foes, hero, use, until } = group(['corazzato', 'corazzato']);
    battle.start();
    hero('axel').aim = HIT;
    use('axel', 0, 'Vortice di Brace');
    expect(foes[1]!.hp).toBeLessThan(9999);
    expect(battle['grudges'].get(foes[1]!)).toBeUndefined();
    battle['grudges'].clear();
    until('ludo');
    battle.actInGroup({ type: 'item', item: 'petardo', target: 0 });
    expect(battle['grudges'].size).toBe(0);
  });
  it('Contropiede conta come un colpo da vicino, per il turno dopo', () => {
    const { battle, foes, hero, shares, guard } = group(['spinello']);
    for (const h of battle.party) if (h.id !== 'sigrid') h.hp = 0;
    hero('sigrid').passive = 'contropiede';
    battle.start(); guard();
    expect(foes[0]!.hp).toBeLessThan(9999);
    for (const h of battle.party) h.hp = 9999;
    expectShares(shares(foes[0]!), ['sigrid']);
  });
  it('Spinello: solo chi lo ha colpito da vicino, anche se poi un altro lo ha preso da lontano', () => {
    const { battle, foes, hero, shares } = group(['spinello']);
    const strike = (id: HeroId, close: boolean) => { battle.active = battle.party.indexOf(hero(id)); battle['landed']('hero', close); };
    strike('esau', false);
    expectShares(shares(foes[0]!), []);
    strike('sigrid', true); strike('esau', false);
    expectShares(shares(foes[0]!), ['sigrid']);
  });
  it('Avvelenatrice: chi non è avvelenato, alla pari; se lo sono tutti, a caso', () => {
    const { foes, party, hero, shares } = group(['avvelenatrice']);
    hero('axel').status = hero('ludo').status = { kind: 'avvelenato', turns: Infinity };
    hero('esau').status = { kind: 'inFiamme', turns: 3 };
    expectShares(shares(foes[0]!), ['esau', 'sigrid']);
    for (const h of party) h.status = { kind: 'avvelenato', turns: Infinity };
    expectShares(shares(foes[0]!), []);
  });
  it('Sporone: chi non ha ancora uno stato, paura compresa', () => {
    const { foes, party, hero, shares } = group(['sporone']);
    hero('axel').status = { kind: 'avvinghiato', turns: Infinity };
    hero('esau').scared = 2;
    expectShares(shares(foes[0]!), ['sigrid', 'ludo']);
    for (const h of party) h.scared = 2;
    expectShares(shares(foes[0]!), []);
  });
  it('Madama Cocciniglia: la Difesa più bassa in quel momento, con i pareggi a caso', () => {
    const { battle, foes, party, hero, shares } = group(['cocciniglia']);
    for (const h of party) h.defense = 15;
    hero('axel').defense = 13; hero('sigrid').defense = 13;
    expectShares(shares(foes[0]!), ['axel', 'sigrid']);
    hero('axel').defense = 12;
    expectShares(shares(foes[0]!), ['axel']);
    // Contano anche la guardia e la presa.
    battle['guarding'].add('axel');
    expectShares(shares(foes[0]!), ['sigrid']);
    hero('esau').status = { kind: 'avvinghiato', turns: Infinity }; hero('esau').defense = 14;
    battle['guarding'].clear(); hero('axel').defense = 20;
    expectShares(shares(foes[0]!), ['esau']);
  });
  it('Suor Gramigna: chi è avvinghiato o sotto metà PF, alla pari', () => {
    const { foes, party, hero, shares } = group(['gramigna']);
    expectShares(shares(foes[0]!), []);
    hero('ludo').status = { kind: 'avvinghiato', turns: Infinity };
    expectShares(shares(foes[0]!), ['ludo']);
    hero('esau').hp = 4000; hero('axel').hp = 5000;
    expectShares(shares(foes[0]!), ['ludo', 'esau']);
    for (const h of party) h.hp = 100;
    expectShares(shares(foes[0]!), IDS);
  });
  it('Gozzo, Bandecus e chi non combatte in gruppo scelgono a caso', () => {
    for (const id of (Object.keys(FOES) as FoeId[]).filter((foe) => !TEMPERS[foe] && foe !== 'radicante')) {
      const { battle, foes, hero, shares } = group([id]);
      battle.active = battle.party.indexOf(hero('ludo')); battle['landed']('hero', true);
      hero('axel').hp = 1; hero('esau').defense = 1;
      expectShares(shares(foes[0]!), []);
    }
  });
});

describe('le eccezioni vengono prima', () => {
  it('Balestriere: chi ha di mira, sempre; Radicante: chi è avvinghiato, sempre', () => {
    const { foes, hero, shares } = group(['balestriere', 'radicante']);
    expectShares(shares(foes[0]!), []); expectShares(shares(foes[1]!), []);
    foes[0]!.aiming = 'sigrid';
    hero('ludo').status = { kind: 'avvinghiato', turns: Infinity };
    expect(shares(foes[0]!).sigrid).toBeCloseTo(1);
    expect(shares(foes[1]!).ludo).toBeCloseTo(1);
  });
  it('chi è nascosto o caduto non si sceglie, nemmeno per carattere', () => {
    const { battle, foes, hero, shares } = group(['zelota', 'avvelenatrice', 'cocciniglia', 'gramigna', 'sporone']);
    const others: HeroId[] = ['axel', 'esau', 'sigrid'];
    for (const foe of foes) { battle.enemy = foe; battle.active = battle.party.indexOf(hero('ludo')); battle['landed']('hero', true); }
    hero('ludo').defense = 1;
    const check = () => {
      expectShares(shares(foes[0]!), [], others);
      expectShares(shares(foes[1]!), others, others);
      expect(shares(foes[2]!).ludo).toBe(0);
      expectShares(shares(foes[3]!), [], others);
      expectShares(shares(foes[4]!), others, others);
    };
    hero('ludo').hidden = true; hero('ludo').hp = 1; check();
    hero('ludo').hidden = false; hero('ludo').hp = 0; check();
  });
  it('se sono nascosti tutti si può scegliere chiunque', () => {
    const { party, foes, shares } = group(['zelota']);
    for (const h of party) h.hidden = true;
    expectShares(shares(foes[0]!), []);
  });
});

describe('Broumotto dà gli ordini', () => {
  const troop = () => group(['broumotto', 'novizio', 'novizio', 'novizio'], { led: true });
  const marks = (events: BattleEvent[]) => events.filter(({ text }) => Object.values(POINTS_AT).some((line) => IDS.some((id) => line(HEROES.find((h) => h.id === id)!.name) === text)));
  it('prima del suo primo turno i novizi scelgono a caso, poi seguono chi ha indicato, e lui con loro', () => {
    const { battle, foes, shares, guard } = troop();
    for (const foe of foes) expectShares(shares(foe), []);
    battle.start();
    while (!battle['marked']) guard();
    const id = battle['marked'] as HeroId;
    for (const foe of foes.slice(1)) expectShares(shares(foe), [id]);
    foes[0]!.aiming = undefined;
    expectShares(shares(foes[0]!), [id]);
  });
  it('a ogni suo turno indica qualcuno, e si legge chi', () => {
    const { battle, foes, dice, guard } = troop();
    dice.roll = createRng(3);
    const said: BattleEvent[] = [...battle.start()];
    const chosen = new Set<string>();
    while (foes[0]!.rounds < 30) {
      const from = foes[0]!.rounds; const events = guard(); said.push(...events);
      if (foes[0]!.rounds === from) continue;
      const name = battle.party.find(({ id }) => id === battle['marked'])!.name;
      expect(texts(marks(events))).toContain(name);
      chosen.add(name);
    }
    expect(marks(said)).toHaveLength(30);
    expect(chosen.size).toBe(4);
  });
  it('alla Carica è l\'eroe che travolgerà', () => {
    const { battle, foes, guard } = troop();
    battle.start();
    while (!foes[0]!.aiming) guard();
    expect(battle['marked']).toBe(foes[0]!.aiming);
  });
  it('se l\'eroe indicato si nasconde o cade, i novizi tornano a scegliere a caso', () => {
    const { battle, foes, hero, shares, guard } = troop();
    battle.start(); while (!battle['marked']) guard();
    const id = battle['marked'] as HeroId; const others = IDS.filter((other) => other !== id);
    hero(id).hidden = true; expectShares(shares(foes[1]!), [], others);
    hero(id).hidden = false; hero(id).hp = 0; expectShares(shares(foes[1]!), [], others);
  });
  it('senza novizi non indica nessuno, ma la Carica si annuncia', () => {
    const { battle, foes, guard } = troop();
    for (const foe of foes.slice(1)) foe.hp = 0;
    const said = [...battle.start()];
    while (foes[0]!.rounds < 3) said.push(...guard());
    expect(marks(said)).toHaveLength(0);
    expect(texts(said)).toMatch(/Punta \w+\.( \||$)/);
  });
  it('le battute stanno nel riquadro, senza numeri né caratteri che mancano', () => {
    const drawn = new Set([...TEXT_GLYPHS.trim().split('\n').map((line) => line.trim().split(' ')[0]!), ...' àèéìòùÀÈÉÌÒÙ']);
    for (const line of Object.values(POINTS_AT)) for (const { name } of HEROES) {
      expect(line(name).length).toBeLessThanOrEqual(100);
      expect(line(name)).not.toMatch(/\d/);
      expect([...line(name)].filter((c) => !drawn.has(c))).toEqual([]);
    }
  });
});

describe('gli sgherri seguono chi ha agito prima', () => {
  const trailing = (by: Enemy, hit: HeroId | undefined) => ({ by, hit });
  it('lo stesso eroe colpito dal compagno, ma non quello colpito da sé', () => {
    const { battle, foes, shares } = group(['sgherro', 'sgherro']);
    expectShares(shares(foes[0]!), []);
    battle['trail'] = trailing(foes[1]!, 'esau');
    expectShares(shares(foes[0]!), ['esau']);
    expectShares(shares(foes[1]!), []);
  });
  it('se il compagno ha mancato o non ha attaccato, a caso', () => {
    const { battle, foes, shares } = group(['sgherro', 'sgherro']);
    battle['trail'] = trailing(foes[1]!, undefined);
    expectShares(shares(foes[0]!), []);
  });
  it('vale anche se il compagno è caduto subito dopo; caduto o nascosto l\'eroe, no', () => {
    const { battle, foes, hero, shares } = group(['sgherro', 'corazzato']);
    battle['trail'] = trailing(foes[1]!, 'axel');
    foes[1]!.hp = 0;
    expectShares(shares(foes[0]!), ['axel']);
    hero('axel').hidden = true;
    expectShares(shares(foes[0]!), [], ['esau', 'sigrid', 'ludo']);
  });
  it('in battaglia ricorda l\'ultimo che ha agito e chi ha colpito', () => {
    for (const aim of [HIT, MISS]) {
      const { battle, foes, guard } = group(['sgherro', 'corazzato']);
      for (const foe of foes) foe.aim = aim;
      const events = [...battle.start(), ...guard(), ...guard(), ...guard(), ...guard()];
      const last = events.filter((e) => e.type === 'roll' && e.side === 'enemy').at(-1)!;
      expect(battle['trail']!.by).toBe(foes[last.view.group!.foe]);
      expect(battle['trail']!.hit).toBe(aim === HIT ? last.view.hero.id : undefined);
    }
  });
});

describe('nessuno è condannato', () => {
  for (const id of ['cocciniglia', 'broumotto', 'gramigna', 'goblin-1', 'goblin-2', 'gozzo'] as GroupId[]) {
    it(`${id}: ogni nemico attacca eroi diversi, anche se il giocatore ripete sempre le stesse azioni`, () => {
      const party = IDS.map((hero) => createHero(hero, 9));
      const foes = GROUPS[id].foes(9);
      const battle = new Skirmish(party, foes, { coins: 0, items: { infuso: 0, miele: 0 } }, createRng(8), 0.1, GROUPS[id]);
      const hits = new Map<number, Record<string, number>>();
      const note = (events: BattleEvent[]) => { for (const e of events) if (e.type === 'roll' && e.side === 'enemy') {
        const count = hits.get(e.view.group!.foe) ?? {}; count[e.view.hero.id] = (count[e.view.hero.id] ?? 0) + 1; hits.set(e.view.group!.foe, count);
      } };
      const heal = () => { for (const f of [...party, ...foes]) f.maxHp = f.hp = 99999; };
      heal(); note(battle.start());
      // Solo Sigrid attacca, sempre lo stesso nemico: è lei che attira.
      while (battle.view().group!.round < 150) { heal(); note(battle.actInGroup(battle.hero.id === 'sigrid' && !battle.refusalInGroup({ type: 'move', index: 0, target: 0 }) ? { type: 'move', index: 0, target: 0 } : battle.refusalInGroup({ type: 'guard' }) ? { type: 'move', index: 0, target: 1 } : { type: 'guard' })); }
      expect(hits.size).toBe(foes.length);
      for (const count of hits.values()) {
        const all = Object.values(count).reduce((a, b) => a + b, 0);
        expect(Object.keys(count)).toHaveLength(4);
        expect(Math.max(...Object.values(count)) / all).toBeLessThan(0.9);
      }
    });
  }
});
