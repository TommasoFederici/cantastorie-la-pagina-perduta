import { describe, expect, it } from 'vitest';
import { rootsHeal, type BattleEvent } from '../src/core/battle';
import { createHero } from '../src/core/heroState';
import { createRng } from '../src/core/rng';
import { Skirmish } from '../src/core/skirmish';
import { BOSS_IDS, type BossId } from '../src/data/bosses';
import { createGang } from '../src/data/gangs';
import { HEROES, type HeroId } from '../src/data/heroes';
import { bossFirst, careful, groupRate, weakFirst } from './groupSimulator';

const HIT = 99; const MISS = -99;
const texts = (events: BattleEvent[]) => events.map(({ text }) => text).join(' | ');
/** Con 0,5 ogni dado è a metà: 11 sul d20, quindi l'iniziativa segue la Velocità. Nessuno cade e tutti mancano, se non detto altrimenti. */
function group(boss: BossId, { level = 9, ids = HEROES.map(({ id }) => id), start = true }: { level?: number; ids?: HeroId[]; start?: boolean } = {}) {
  const dice = { value: 0.5 };
  const party = ids.map((id) => createHero(id, level));
  const foes = createGang(boss, 6);
  for (const f of [...foes, ...party]) { f.maxHp = 9999; f.hp = 9999; f.aim = MISS; }
  for (const hero of party) { hero.maxFatigue = 99; hero.passive = undefined; }
  const battle = new Skirmish(party, foes, { coins: 100, items: { infuso: 9, miele: 9 } }, () => dice.value);
  const hero = (id: HeroId) => party.find((h) => h.id === id)!;
  const use = (name?: string, target = 0) => battle.actInGroup({ type: 'move', index: name ? battle.hero.moves.findIndex((m) => m.name === name) : 0, target });
  const guard = () => battle.actInGroup({ type: 'guard' });
  /** Tutti in guardia fino al turno di quell'eroe. */
  const until = (id: HeroId) => { while (battle.hero.id !== id) guard(); };
  /** Un giro intero, a partire dal turno di adesso. */
  const lap = () => { const from = battle.view().group!.round; const events: BattleEvent[] = []; do events.push(...guard()); while (battle.phase === 'choose' && battle.view().group!.round === from); return events; };
  if (start) battle.start();
  return { battle, party, foes, dice, hero, use, guard, until, lap };
}

describe('turni', () => {
  it('agisce prima chi ha più iniziativa, e ognuno una volta per giro', () => {
    const { battle } = group('broumotto', { start: false });
    const speed = battle.order.map(({ side, index }) => (side === 'hero' ? battle.party : battle.foes)[index]!.speed);
    expect(battle.order).toHaveLength(8);
    expect(speed).toEqual([...speed].sort((a, b) => b - a));
  });
  it('bere una pozione rara non spende il turno, e se ne beve una a testa', () => {
    const { battle, guard } = group('broumotto');
    battle.bag.brews = { corteccia: 2 };
    const { hero, active } = battle; const queue = battle.view().group!.queue;
    expect(battle.actInGroup({ type: 'brew', brew: 'corteccia' })).toHaveLength(1);
    expect([battle.active, battle.view().group!.queue, battle.bag.brews.corteccia]).toEqual([active, queue, 1]);
    expect(battle.refusalInGroup({ type: 'brew', brew: 'corteccia' })).toBeDefined();
    guard();
    expect(battle.hero).not.toBe(hero);
    expect(battle.refusalInGroup({ type: 'brew', brew: 'corteccia' })).toBeUndefined();
  });
  it('un dado sposta chi ha Velocità vicine, ma Ludo comincia più spesso di Sigrid', () => {
    const rng = createRng(4); const first: Record<string, number> = {};
    for (let i = 0; i < 400; i += 1) {
      const { order, party } = new Skirmish(HEROES.map(({ id }) => createHero(id, 6)), createGang('broumotto', 6), { coins: 0, items: { infuso: 0, miele: 0 } }, rng);
      const lead = order.find(({ side }) => side === 'hero')!;
      first[party[lead.index]!.id] = (first[party[lead.index]!.id] ?? 0) + 1;
    }
    expect(first.ludo).toBeGreaterThan(200);
    expect(first.ludo).toBeLessThan(400);
  });
  it('la vista dice chi agisce e chi manca', () => {
    const { battle, guard } = group('gramigna');
    const { queue, heroes, foes } = battle.view().group!;
    expect(queue[0]).toEqual({ side: 'hero', index: battle.active });
    expect([heroes.length, foes.length]).toEqual([4, 4]);
    guard();
    expect(battle.view().group!.queue.length).toBeLessThan(queue.length);
  });
  it('chi è già KO non partecipa', () => {
    const party = HEROES.map(({ id }) => createHero(id, 6)); party[1]!.hp = 0;
    const battle = new Skirmish(party, createGang('gramigna', 6), { coins: 0, items: { infuso: 0, miele: 0 } }, createRng(1));
    expect(battle.order).toHaveLength(7);
    expect(battle.start().some(({ text }) => text.includes('KO'))).toBe(false);
  });
  it('niente azioni prima dell\'iniziativa', () => {
    const { battle } = group('gramigna', { start: false });
    expect(battle.refusalInGroup({ type: 'guard' })).toBeDefined();
    battle.start();
    expect(() => battle.start()).toThrow();
  });
});

describe('azioni', () => {
  it('la mossa colpisce solo il bersaglio scelto, che dev\'essere in piedi', () => {
    const { battle, foes, use, until } = group('gramigna');
    until('ludo'); battle.hero.aim = HIT;
    use(undefined, 2);
    expect(foes.map(({ hp, maxHp }) => hp < maxHp)).toEqual([false, false, true, false]);
    foes[1]!.hp = 0;
    expect(battle.refusalInGroup({ type: 'move', index: 0, target: 1 })).toBeDefined();
    expect(battle.refusalInGroup({ type: 'move', index: 0, target: 7 })).toBeDefined();
  });
  it('Difendi: +2 Difesa fino al turno dopo e 1 Fatica in meno', () => {
    const { battle, foes, hero, guard, until, use } = group('broumotto');
    until('ludo'); const ludo = hero('ludo'); ludo.fatigue = 3;
    const aimed = (events: BattleEvent[]) => events.flatMap((e) => (e.type === 'roll' && e.side === 'enemy' && e.view.hero.id === 'ludo' ? [e.target] : []));
    for (const h of battle.party) if (h !== ludo) h.hidden = true;
    for (const foe of foes) { foe.trait = undefined; }
    const events = guard();
    expect(ludo.fatigue).toBe(2);
    expect(battle.view().group!.heroes[battle.party.indexOf(ludo)]!.guarding).toBe(true);
    while (battle.hero !== ludo) { battle.hero.hidden = true; events.push(...guard()); }
    expect(new Set(aimed(events))).toEqual(new Set([ludo.defense + 2]));
    expect(battle.view().group!.heroes[battle.party.indexOf(ludo)]!.guarding).toBe(false);
    use();
  });
  it('un oggetto va anche a un compagno, ma non a chi è a terra', () => {
    const { battle, hero, until } = group('gramigna');
    until('ludo'); const sigrid = battle.party.indexOf(hero('sigrid'));
    hero('sigrid').hp = 10;
    expect(texts(battle.actInGroup({ type: 'item', item: 'infuso', target: sigrid }))).toContain('Ludo dà Infuso d\'ortica a Sigrid');
    expect(hero('sigrid').hp).toBe(25);
    hero('esau').hp = 0;
    expect(battle.refusalInGroup({ type: 'item', item: 'infuso', target: battle.party.indexOf(hero('esau')) })).toBeDefined();
  });
  it('Vortice di Brace scotta anche gli altri nemici, ma ne incendia uno', () => {
    const { battle, foes, until, use } = group('broumotto');
    until('axel'); battle.hero.aim = HIT;
    use('Vortice di Brace', 1);
    expect(foes.every(({ hp, maxHp }) => hp < maxHp)).toBe(true);
    expect(foes.map(({ status }) => status?.kind)).toEqual([undefined, 'inFiamme', undefined, undefined]);
  });
  it('se manca, Vortice di Brace non scotta nessuno', () => {
    const { foes, until, use } = group('broumotto');
    until('axel'); use('Vortice di Brace', 1);
    expect(foes.every(({ hp, maxHp }) => hp === maxHp)).toBe(true);
  });
  it('Spallata del Menhir arriva a fine giro; se il bersaglio è caduto ripiega sul capo', () => {
    const { battle, foes, hero, until, use } = group('broumotto');
    until('sigrid'); hero('sigrid').aim = HIT;
    // Resta da giocare Broumotto, il più lento: la rincorsa finisce dopo di lui.
    expect(battle.view().group!.queue.length).toBeGreaterThan(1);
    const said = use('Spallata del Menhir', 1).map(({ text }) => text);
    const blow = said.findIndex((text) => text.includes('usa Spallata del Menhir'));
    expect(said[0]).toContain('prende la rincorsa');
    expect(blow).toBeGreaterThan(said.findIndex((text) => text.includes('Broumotto')));
    expect(foes[1]!.hp).toBeLessThan(foes[1]!.maxHp);
  });
  it('chi è avvinghiato non può difendersi ed è più facile da colpire', () => {
    const { battle, until } = group('gramigna');
    until('ludo'); battle.hero.status = { kind: 'avvinghiato', turns: Infinity };
    expect(battle.refusalInGroup({ type: 'guard' })).toBeDefined();
  });
});

describe('nemici', () => {
  it('chi è nascosto non viene scelto finché c\'è qualcun altro', () => {
    const { hero, lap, foes } = group('broumotto');
    for (const foe of foes) { foe.aim = HIT; foe.trait = undefined; }
    for (let i = 0; i < 4; i += 1) { hero('ludo').hidden = true; lap(); }
    expect(hero('ludo').hp).toBe(9999);
  });
  it('il Balestriere tira all\'eroe che ha preso di mira', () => {
    const { battle, foes, dice, guard } = group('cocciniglia');
    const crossbow = foes[2]!;
    while (!crossbow.aiming) guard();
    const target = crossbow.aiming; let events: BattleEvent[] = [];
    dice.value = 0.9; // sceglierebbe un altro
    while (crossbow.aiming) events = guard();
    expect(events.find((e) => e.type === 'text' && e.move === 'Dardo Mirato')!.view.hero.id).toBe(target);
    expect(battle.phase).toBe('choose');
  });
  it('Gramigna si cura di più per ogni pianta viva', () => {
    const { battle, foes, lap } = group('gramigna'); const [boss, ...plants] = foes;
    const healed = () => { boss!.hp = 9000; lap(); return boss!.hp - 9000; };
    const full = healed(); plants[0]!.hp = 0; const less = healed();
    for (const plant of plants) plant.hp = 0;
    expect([full, less, healed()]).toEqual([rootsHeal(6) + 6, rootsHeal(6) + 4, rootsHeal(6)]);
    expect(battle.followers).toHaveLength(0);
  });
  it('la guardia di Broumotto regge finché c\'è un novizio', () => {
    const { battle, foes, until, use } = group('broumotto'); const [boss, ...novices] = foes;
    boss!.rounds = 0;
    const target = () => { until('ludo'); boss!.rounds = 0; return use().find((e) => e.type === 'roll' && e.side === 'hero') as Extract<BattleEvent, { type: 'roll' }>; };
    expect(target().target).toBe(boss!.defense + 4);
    for (const novice of novices) novice.hp = 0;
    expect(target().target).toBe(boss!.defense);
    boss!.rounds = 0;
    expect(battle.view().enemy.note).toBe('Guardia: è solo');
  });
  it('Broumotto dice chi vuole travolgere, e chi si nasconde la scampa', () => {
    const { battle, foes, guard } = group('broumotto'); const boss = foes[0]!;
    while (!boss.aiming) guard();
    const target = boss.aiming;
    expect(battle.view().group!.foes[0]!.note).toBe(`Carica: punta ${battle.party.find(({ id }) => id === target)!.name}`);
    battle.party.find(({ id }) => id === target)!.hidden = true;
    let events: BattleEvent[] = [];
    while (boss.aiming) events = guard();
    expect(events.find((e) => e.type === 'text' && e.move === 'Carica')!.view.hero.id).not.toBe(target);
  });
  it('Cocciniglia cambia abito ogni 2 giri e veste anche i clienti', () => {
    const { foes, lap } = group('cocciniglia');
    lap(); lap(); lap();
    expect(foes[0]!.essence).not.toBe('miasma');
    for (const foe of foes) { expect(foe.essence).toBe(foes[0]!.essence); expect(foe.moves[0]!.essence).toBe(foes[0]!.essence); }
  });
});

describe('fine', () => {
  it('caduto il capo gli altri scappano e tutti ricevono l\'esperienza, KO compresi', () => {
    const { battle, foes, hero, until, use } = group('gramigna', { level: 6 });
    until('ludo'); battle.hero.aim = HIT; foes[0]!.hp = 1; hero('esau').hp = 0;
    const said = texts(use());
    expect(battle.phase).toBe('won');
    expect(said).toContain('gli altri scappano');
    expect(hero('esau').xp + hero('esau').level * 1000).toBeGreaterThan(6000);
  });
  it('caduto un gregario lo scontro continua; lo Sporone avvelena chi lo tocca', () => {
    const { battle, foes, until, use } = group('gramigna');
    until('ludo'); const ludo = battle.hero; ludo.aim = HIT; foes[2]!.hp = 1;
    expect(texts(use(undefined, 2))).toContain('Sporone è al tappeto!');
    expect([battle.phase, ludo.status?.kind]).toEqual(['choose', 'avvelenato']);
  });
  it('si perde solo quando cadono tutti', () => {
    const { battle, foes, party, lap } = group('broumotto');
    for (const foe of foes) { foe.aim = HIT; foe.trait = undefined; }
    for (const h of party.slice(1)) h.hp = 0;
    lap(); expect(battle.phase).toBe('choose');
    party[0]!.hp = 1;
    lap();
    expect(battle.phase).toBe('lost');
    expect(battle.bag.coins).toBe(90);
  });
});

describe('equilibrio', () => {
  for (const id of BOSS_IDS) {
    it(`${id}: si vince quasi sempre con gli oggetti, i gregari contano e i giri sono pochi`, () => {
      for (const level of [6, 8, 10]) {
        const rng = createRng(level);
        const rush = groupRate(id, level, level, false, bossFirst, rng);
        const weak = groupRate(id, level, level, false, weakFirst, rng);
        const armed = groupRate(id, level, level, true, weakFirst, rng);
        const smart = groupRate(id, level, level, true, careful, rng, 400, 3);
        expect(rush.rate).toBeGreaterThan(0.6);
        expect(rush.rate).toBeLessThan(0.97);
        expect(weak.rate).toBeGreaterThan(rush.rate);
        expect(armed.rate).toBeGreaterThan(0.88);
        expect(smart.rate).toBeGreaterThan(0.92);
        expect(armed.rounds).toBeLessThan(8.5);
      }
    }, 60000);
  }
});
