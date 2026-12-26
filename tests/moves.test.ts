import { describe, expect, it } from 'vitest';
import { Battle, type BattleEvent, type Side } from '../src/core/battle';
import { arm, createHero, type HeroState } from '../src/core/heroState';
import { Skirmish } from '../src/core/skirmish';
import { createFoe, type FoeId } from '../src/data/creatures';
import { createGang } from '../src/data/gangs';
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
  // Lo Zelota fa da bersaglio: chi prova la sua voce la riaccende.
  if (foe === 'zelota') enemy.trait = undefined;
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
  describe('Dove Fa Male', () => {
    /** Il d20 più basso che fa critico, tirato davvero. */
    const critFrom = (move: string, { exposed = false, hidden = false, bow = false } = {}) => {
      for (let die = 2; die <= 20; die += 1) {
        const { use, hero, dice } = duel('ludo');
        if (bow) { arm(hero); hero.aim = HIT; hero.maxFatigue = 99; }
        if (exposed) use('Dove Fa Male');
        if (hidden) hero.hidden = true;
        dice.queue = hidden ? [face(die, 20), face(2, 20)] : [face(die, 20)];
        if (rolls(use(move), 'hero')[0]!.outcome === 'crit') return die;
      }
      return undefined;
    };
    it('si impara al livello 5, costa 2 Fatica e fa 1d8 da vicino', () => {
      expect([4, 5].map((level) => createHero('ludo', level).moves.map(({ name }) => name).includes('Dove Fa Male'))).toEqual([false, true]);
      const { hero, use } = duel('ludo');
      const events = use('Dove Fa Male');
      expect(hero.fatigue).toBe(2);
      expect(hits(events, 'enemy')[0]!.roll!.rolls.map(({ sides }) => sides)).toEqual([8]);
      expect(hero.moves[2]).toMatchObject({ name: 'Dove Fa Male', essence: 'acciaio', contact: true });
    });
    it.each([
      ['Lama Curva', {}, 19, 17], ['Freccia dal Nulla', { bow: true }, 19, 17], ['Colpo Basso', {}, 20, 18], ['Colpo Basso', { hidden: true }, 18, 16],
      ['Colpo Basso', { hidden: true, bow: true }, 18, 16], ['Lama Curva', { hidden: true }, 19, 17], ['Dove Fa Male', {}, 20, 18],
    ] as const)('%s %o: critico da %i, con il vantaggio da %i', (move, how, plain, better) => {
      expect([critFrom(move, how), critFrom(move, { ...how, exposed: true })]).toEqual([plain, better]);
    });
    const marked = (battle: Battle) => battle.view().enemy.effects.some(({ kind }) => kind === 'esposto');
    it('si vede sul nemico e si consuma con un attacco, anche se manca', () => {
      for (const aim of [HIT, MISS]) {
        const { battle, hero, use } = duel('ludo');
        use('Dove Fa Male');
        expect(marked(battle)).toBe(true);
        hero.aim = aim;
        use('Lama Curva');
        expect(marked(battle)).toBe(false);
      }
    });
    it('se manca non dà niente, e nascondersi o rispondere al volo non lo consuma', () => {
      const missed = duel('ludo', { aim: MISS });
      missed.use('Dove Fa Male');
      expect(marked(missed.battle)).toBe(false);
      const { battle, use } = duel('ludo', { enemyAim: MISS });
      use('Dove Fa Male');
      expect(texts(use('Dietro il Muretto'))).toContain('risponde al volo');
      expect(marked(battle)).toBe(true);
    });
    it('usarla di nuovo non somma: consuma il vantaggio e, se colpisce, lo ridà', () => {
      const { battle, hero, enemy, use, dice } = duel('ludo');
      use('Dove Fa Male'); use('Dove Fa Male');
      expect(enemy.exposed).toEqual({ by: 'ludo', amount: 2 });
      dice.queue = [face(16, 20)];
      expect(rolls(use('Lama Curva'), 'hero')[0]!.outcome).toBe('hit');
      use('Dove Fa Male'); hero.aim = MISS; use('Dove Fa Male');
      expect(marked(battle)).toBe(false);
    });
    it('vale solo per Ludo: gli altri non lo usano e non lo consumano, e resta se lui esce', () => {
      const party = [createHero('ludo', 9), createHero('axel', 9)];
      const enemy = createFoe('panettiere', 9);
      for (const f of [...party, enemy]) { f.maxHp = 9999; f.hp = 9999; f.aim = HIT; }
      const queue: number[] = [];
      const battle = new Battle(party, enemy, { coins: 0, items: { infuso: 0, miele: 0 } }, () => queue.shift() ?? 0.5);
      battle.act({ type: 'move', index: 2 });
      battle.act({ type: 'switch', index: 1 });
      party[1]!.speed = 99;
      queue.push(face(19, 20));
      expect(rolls(battle.act({ type: 'move', index: 0 }), 'hero')[0]!.outcome).toBe('hit');
      expect(marked(battle)).toBe(true);
    });
    it('in gruppo ogni nemico ha il suo: colpirne un altro non lo consuma', () => {
      const ludo = createHero('ludo', 9);
      const foes = createGang('cocciniglia', 9);
      for (const f of [ludo, ...foes]) { f.maxHp = 9999; f.hp = 9999; f.aim = MISS; }
      Object.assign(ludo, { aim: HIT, maxFatigue: 99, passive: undefined });
      const queue: number[] = [];
      const battle = new Skirmish([ludo], foes, { coins: 0, items: { infuso: 0, miele: 0 } }, () => queue.shift() ?? 0.5);
      battle.start();
      const seen = () => battle.view().group!.foes.map(({ effects }) => effects.some(({ kind }) => kind === 'esposto'));
      const outcome = (index: number, target: number, die: number) => { queue.push(face(die, 20)); return rolls(battle.actInGroup({ type: 'move', index, target }), 'hero')[0]!.outcome; };
      outcome(2, 1, 10);
      expect(seen()).toEqual([false, true, false, false]);
      expect(outcome(0, 2, 17)).toBe('hit');
      expect(seen()).toEqual([false, true, false, false]);
      outcome(2, 2, 10);
      expect(seen()).toEqual([false, true, true, false]);
      expect(outcome(0, 1, 17)).toBe('crit');
      expect(seen()).toEqual([false, false, true, false]);
    });
    it('finisce con la battaglia: su Ludo non resta niente', () => {
      const { battle, hero, enemy, use } = duel('ludo');
      use('Dove Fa Male'); enemy.hp = 1; use('Lama Curva');
      expect(battle.phase).toBe('won');
      expect('exposed' in hero).toBe(false);
    });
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

describe('Spine dello Spinello', () => {
  const pricks = (events: BattleEvent[]) => hits(events, 'hero').filter((e) => e.text.startsWith('Le spine')).map((e) => e.amount);
  it.each([['sigrid', 'Pugno di Pietra'], ['sigrid', 'Spallata del Menhir'], ['ludo', 'Lama Curva'], ['ludo', 'Dove Fa Male'], ['ludo', 'Colpo Basso']] as const)('%s si punge con %s', (id, move) => {
    expect(pricks(duel(id, { foe: 'spinello' }).use(move))).toEqual([3]);
  });
  it.each([['sigrid', 'Il Sangue Chiama'], ['axel', 'Dardo Infuocato'], ['esau', 'Sussurro Viola']] as const)('%s non si punge con %s', (id, move) => {
    expect(pricks(duel(id, { foe: 'spinello' }).use(move))).toEqual([]);
  });
  it('non pungono se il colpo manca, se lo abbatte o con gli altri nemici', () => {
    expect(pricks(duel('sigrid', { foe: 'spinello', aim: MISS }).use('Pugno di Pietra'))).toEqual([]);
    const last = duel('sigrid', { foe: 'spinello' }); last.enemy.hp = 1;
    expect(pricks(last.use('Pugno di Pietra'))).toEqual([]);
    expect(pricks(duel('sigrid').use('Pugno di Pietra'))).toEqual([]);
  });
  it("con l'arco Ludo colpisce da lontano, con Artiglio Sigrid no", () => {
    for (const [id, move, expected] of [['ludo', 'Freccia dal Nulla', []], ['sigrid', "Colpo d'Artiglio", [3]]] as const) {
      const { hero, use } = duel(id, { foe: 'spinello' });
      arm(hero); hero.aim = HIT;
      expect(pricks(use(move))).toEqual(expected);
    }
  });
  it('crescono con il livello', () => {
    expect([1, 4, 5, 8, 9, 12].map((level) => createFoe('spinello', level).thorns)).toEqual([1, 1, 2, 2, 3, 3]);
  });
});

describe('Linfa del Radicante', () => {
  const names = (events: BattleEvent[]) => events.flatMap((e) => (e.type === 'text' && e.by === 'enemy' ? [e.move] : []));
  const held = (enemyAim: number, hp = 100) => {
    const d = duel('sigrid', { foe: 'radicante', enemyAim, aim: MISS });
    // Tiri bassi: Sigrid non si libera a fine turno.
    d.dice.value = 0.3; d.enemy.hp = hp;
    d.hero.status = { kind: 'avvinghiato', turns: Infinity };
    return d;
  };
  it('contro chi è avvinghiato si cura di metà del danno', () => {
    const { use, enemy } = held(HIT);
    const events = use('Pugno di Pietra');
    expect(names(events)).toEqual(['Sorso di Linfa']);
    expect(enemy.hp).toBe(100 + Math.ceil(hits(events, 'hero')[0]!.amount / 2));
  });
  it('non si cura se manca, né oltre i PF massimi', () => {
    const missed = held(MISS); missed.use('Pugno di Pietra');
    expect(missed.enemy.hp).toBe(100);
    const full = held(HIT, 9999);
    expect(texts(full.use('Pugno di Pietra'))).not.toContain('linfa');
    expect(full.enemy.hp).toBe(9999);
  });
  it('contro chi è libero usa Frustata o Morsa di Radici, senza curarsi', () => {
    const { use, enemy, dice } = duel('sigrid', { foe: 'radicante', enemyAim: HIT, aim: MISS });
    enemy.hp = 100; dice.value = 0.7;
    expect(names(use('Pugno di Pietra'))).toEqual(['Frustata']);
    dice.value = 0.3;
    expect(names(use('Pugno di Pietra'))).toEqual(['Morsa di Radici']);
    expect(enemy.hp).toBe(100);
  });
});

describe('Scoppio dello Sporone', () => {
  const finish = (id: HeroId, move: string) => { const d = duel(id, { foe: 'sporone' }); d.enemy.hp = 1; const events = d.use(move); expect(texts(events)).toContain('nuvola di spore'); return d.hero.status?.kind; };
  it('avvelena solo chi lo abbatte da vicino', () => {
    expect([finish('sigrid', 'Pugno di Pietra'), finish('ludo', 'Lama Curva')]).toEqual(['avvelenato', 'avvelenato']);
    expect([finish('sigrid', 'Il Sangue Chiama'), finish('axel', 'Dardo Infuocato'), finish('esau', 'Sussurro Viola')]).toEqual([undefined, undefined, undefined]);
  });
  it('non avvelena se a finirlo sono le fiamme', () => {
    const d = duel('sigrid', { foe: 'sporone', aim: MISS });
    d.enemy.hp = 1; d.enemy.status = { kind: 'inFiamme', turns: 3 };
    d.use('Pugno di Pietra');
    expect(d.battle.phase).toBe('won');
    expect(d.hero.status).toBeUndefined();
  });
});

describe('Picconata del Minatore', () => {
  it("toglie 1 Difesa finché continua a colpire, senza sommarsi, poi torna com'era", () => {
    const { use, hero, enemy } = duel('sigrid', { foe: 'minatore', enemyAim: HIT, aim: MISS });
    const target = () => rolls(use('Pugno di Pietra'), 'enemy')[0]!.target;
    expect([target(), target(), target()]).toEqual([hero.defense, hero.defense - 1, hero.defense - 1]);
    enemy.aim = MISS;
    expect([target(), target()]).toEqual([hero.defense - 1, hero.defense]);
  });
});

describe('Filone Raffermo', () => {
  it('ogni colpo a segno aggiunge 1 Fatica, mai oltre il massimo', () => {
    const { use, hero, enemy } = duel('sigrid', { foe: 'panettiere', enemyAim: HIT, aim: MISS });
    hero.maxFatigue = 2;
    use('Pugno di Pietra');
    expect(hero.fatigue).toBe(1);
    enemy.aim = MISS; use('Pugno di Pietra');
    expect(hero.fatigue).toBe(1);
    enemy.aim = HIT; use('Pugno di Pietra');
    expect(texts(use('Pugno di Pietra'))).not.toContain('Fatica in più');
    expect(hero.fatigue).toBe(2);
  });
  it('stancato prima di agire, usa la mossa scelta senza superare il massimo', () => {
    const { battle, use, hero } = duel('sigrid', { foe: 'panettiere', enemyAim: HIT, heroFirst: false });
    hero.maxFatigue = 2;
    use('Grido alle Stelle');
    expect(hero.fury).toBeDefined();
    expect(hero.fatigue).toBe(2);
    expect(battle.refusal({ type: 'move', index: 0 })).toBeUndefined();
  });
});

describe('Becchino Smemorato', () => {
  it('dimentica un turno, avvisa, poi colpisce con 1d8 in più e torna normale', () => {
    const { battle, use, dice } = duel('sigrid', { foe: 'becchino', enemyAim: HIT, aim: MISS });
    const sides = (events: BattleEvent[]) => hits(events, 'hero').map((e) => e.roll!.rolls.map((r) => r.sides));
    dice.value = 0.1;
    expect(sides(use('Pugno di Pietra'))).toEqual([]);
    expect(battle.view().enemy.note).toBe('Sta per ricordarsi');
    // Anche con un tiro basso non dimentica due volte di fila.
    expect(sides(use('Pugno di Pietra'))).toEqual([[10, 8]]);
    expect(battle.view().enemy.note).toBe('');
    dice.value = 0.5;
    expect(sides(use('Pugno di Pietra'))).toEqual([[10]]);
  });
});

describe('Novizio', () => {
  // Il primo tiro del turno decide se lo salta, il secondo sceglie l'esito.
  const pray = (outcome: number, before?: (d: ReturnType<typeof duel>) => void) => {
    const d = duel('sigrid', { foe: 'novizio', heroFirst: false });
    before?.(d);
    d.dice.queue.push(0.5, face(outcome, 3));
    return { ...d, events: d.use('Pugno di Pietra') };
  };
  const prays = (events: BattleEvent[]) => /Preghiera Sbagliata/.test(texts(events));

  it('i tre esiti: si ferisce, si spaventa, spaventa', () => {
    const hurt = pray(1); expect(hits(hurt.events, 'enemy')).toHaveLength(2); expect(hurt.enemy.scared).toBe(0);
    const self = pray(2); expect(self.enemy.scared).toBe(2); expect(self.hero.scared).toBe(0);
    // L'eroe ha già speso un attacco nello stesso turno.
    const works = pray(3); expect(works.hero.scared).toBe(1); expect(works.enemy.scared).toBe(0);
  });
  it('se chi tocca ha già paura, si ferisce', () => {
    for (const [outcome, side] of [[2, 'enemy'], [3, 'hero']] as const) {
      expect(hits(pray(outcome, (d) => { d[side].scared = 2; }).events, 'enemy')).toHaveLength(2);
    }
  });
  it('prega al primo turno e mai due volte di fila', () => {
    const { use, dice, enemy } = duel('sigrid', { foe: 'novizio' });
    expect(prays(use('Pugno di Pietra'))).toBe(true);
    // La prima lo spaventa: qui non deve esitare, vedi fear.test.ts.
    enemy.scared = 0;
    dice.value = 0.1;
    expect([1, 2, 3, 4].map(() => prays(use('Pugno di Pietra')))).toEqual([false, true, false, true]);
    dice.value = 0.5;
    expect([1, 2, 3].map(() => prays(use('Pugno di Pietra')))).toEqual([false, false, false]);
  });
});

describe('Balestriere', () => {
  const shoot = () => {
    const party = [createHero('ludo', 9), createHero('esau', 9)]; const enemy = createFoe('balestriere', 9);
    for (const f of [...party, enemy]) { f.maxHp = 9999; f.hp = 9999; }
    enemy.aim = HIT;
    const battle = new Battle(party, enemy, { coins: 0, items: { infuso: 0, miele: 0 } }, () => 0.5);
    return { battle, enemy, party };
  };
  const base = { type: 'move', index: 0 } as const;

  it('un turno mira e un turno spara il doppio', () => {
    const { battle, enemy } = shoot();
    for (let i = 0; i < 2; i += 1) {
      expect(rolls(battle.act(base), 'enemy')).toHaveLength(0);
      expect(enemy.aiming).toBe('ludo'); expect(battle.view().hero.targeted).toBe(true);
      const shot = battle.act(base);
      expect(texts(shot)).toContain('Dardo Mirato'); expect(hits(shot, 'hero')[0]!.roll!.factor).toBe(2);
      expect(battle.view().hero.targeted).toBe(false);
    }
  });
  it('se il bersaglio esce, tira un dardo normale', () => {
    const { battle } = shoot();
    battle.act(base);
    const shot = battle.act({ type: 'switch', index: 1 });
    expect(texts(shot)).toContain('Mirava a Ludo.'); expect(texts(shot)).not.toContain('Dardo Mirato');
    expect(hits(shot, 'hero')[0]!.roll!.factor).toBe(1);
    expect(battle.view().hero.targeted).toBe(false);
  });
  it('se il bersaglio si nasconde, tira un dardo normale', () => {
    const { battle } = shoot();
    battle.act(base);
    const shot = battle.act({ type: 'move', index: 1 });
    expect(texts(shot)).toContain('Non lo vede più.'); expect(texts(shot)).not.toContain('Dardo Mirato');
  });
  it('bloccato, non perde la mira', () => {
    const { battle, enemy } = shoot();
    battle.act(base); enemy.stunned = true;
    expect(rolls(battle.act(base), 'enemy')).toHaveLength(0);
    expect(texts(battle.act(base))).toContain('Dardo Mirato');
  });
});

describe('Avvelenatrice', () => {
  const foe = 'avvelenatrice';
  it('due fiale, la seconda è una doppia dose, poi il Coltellino', () => {
    const { battle, enemy, use } = duel('esau', { foe, enemyAim: HIT });
    const [first, second, third] = [1, 2, 3].map(() => { const events = use('Sussurro Viola'); return { events, note: battle.view().enemy.note }; });
    expect(texts(first!.events)).toContain('Fiala Torbida'); expect(texts(first!.events)).not.toContain('Doppia dose'); expect(first!.note).toBe('Fiale: 1');
    // Fiala, doppia dose e veleno di fine turno.
    expect(hits(second!.events, 'hero').map((e) => e.amount).slice(1)).toEqual([999, 999]);
    expect(texts(second!.events)).toContain('Doppia dose'); expect(second!.note).toBe('Fiale finite');
    expect(texts(third!.events)).toContain('Coltellino'); expect(texts(third!.events)).not.toContain('Fiala');
    expect(enemy.vials).toBe(0);
  });
  it('una fiala che manca è sprecata', () => {
    const { hero, enemy, use } = duel('esau', { foe });
    use('Sussurro Viola'); use('Sussurro Viola');
    expect(enemy.vials).toBe(0); expect(hero.status).toBeUndefined();
  });
  it('chi non è avvelenato non subisce la doppia dose', () => {
    const { hero, use } = duel('esau', { foe, enemyAim: HIT });
    use('Sussurro Viola'); hero.status = undefined;
    expect(texts(use('Sussurro Viola'))).not.toContain('Doppia dose');
  });
});

describe('Zelota', () => {
  const zealot = (id: HeroId = 'esau') => { const d = duel(id); d.enemy.trait = 'fervor'; return d; };

  it('urla, attacca due volte a danni dimezzati, attacca da rauco e ricomincia', () => {
    const { battle, use } = zealot();
    const turns = [1, 2, 3, 4, 5].map(() => {
      const events = use('Sussurro Viola');
      return { factor: hits(events, 'enemy')[0]!.roll!.factor, attacks: rolls(events, 'enemy').length, note: battle.view().enemy.note };
    });
    // L'eroe è più veloce: nel primo turno di ogni ciclo colpisce prima dell'urlo.
    expect(turns.map((t) => t.factor)).toEqual([1, 0.5, 0.5, 1, 1]);
    expect(turns.map((t) => t.attacks)).toEqual([0, 1, 1, 1, 0]);
    expect(turns.map((t) => t.note)).toEqual(['Urla: danni dimezzati', 'Urla: danni dimezzati', 'Senza voce', '', 'Urla: danni dimezzati']);
  });
  it('il veleno e le fiamme fanno danno pieno', () => {
    const { enemy, use } = zealot();
    use('Sussurro Viola'); enemy.status = { kind: 'avvelenato', turns: Infinity };
    expect(hits(use('Sussurro Viola'), 'enemy')[1]!.amount).toBe(999);
  });
  it('bloccato mentre urla, consuma comunque la voce', () => {
    const { enemy, use } = zealot();
    use('Sussurro Viola'); enemy.stunned = true;
    use('Sussurro Viola'); use('Sussurro Viola');
    expect(enemy.hoarse).toBe(true);
  });
});

describe('Predicatore', () => {
  const foe = 'predicatore';
  const PAGE = [/usa Sermone!/, /usa Sermone, pagina 2!/, /usa Sermone, la parte bella!/];
  const sermon = (events: BattleEvent[]) => PAGE.findIndex((name) => name.test(texts(events))) + 1;

  it('alterna Sermone e Bastonata, una pagina più avanti ogni volta, fino alla terza', () => {
    const { battle, use, hero } = duel('sigrid', { foe, enemyAim: HIT });
    const turns = [1, 2, 3, 4, 5, 6, 7].map(() => use('Pugno di Pietra'));
    expect(turns.map(sermon)).toEqual([1, 0, 2, 0, 3, 0, 3]);
    expect(turns.map((events) => /Bastonata/.test(texts(events)))).toEqual([false, true, false, true, false, true, false]);
    expect([0, 2, 4].map((i) => hits(turns[i]!, 'hero')[0]!.roll!.rolls.map((r) => r.sides))).toEqual([[4], [8], [10, 10]]);
    expect(hero.scared).toBe(2);
    expect(battle.view().enemy.note).toBe('Sermone: la parte bella');
  });
  it('se manca perde il filo: salta un turno e torna a pagina uno', () => {
    const { battle, enemy, use } = duel('sigrid', { foe, enemyAim: HIT });
    use('Pugno di Pietra'); use('Pugno di Pietra');
    enemy.aim = MISS;
    expect(sermon(use('Pugno di Pietra'))).toBe(2);
    expect(battle.view().enemy.note).toBe('Sermone: pagina 1');
    const lost = use('Pugno di Pietra');
    expect(texts(lost)).toContain('ha perso il filo'); expect(rolls(lost, 'enemy')).toHaveLength(0);
    expect(texts(use('Pugno di Pietra'))).toContain('Bastonata');
    expect(sermon(use('Pugno di Pietra'))).toBe(1);
  });
  it('con un eroe nuovo ricomincia, per Cambio o dopo un KO', () => {
    const start = () => {
      const party = [createHero('sigrid', 9), createHero('esau', 9)]; const enemy = createFoe(foe, 9);
      for (const f of [...party, enemy]) { f.maxHp = 9999; f.hp = 9999; }
      enemy.aim = HIT; enemy.page = 3;
      return { party, enemy, battle: new Battle(party, enemy, { coins: 0, items: { infuso: 0, miele: 0 } }, () => 0.5) };
    };
    const change = start();
    const events = change.battle.act({ type: 'switch', index: 1 });
    expect(texts(events)).toContain('Un volto nuovo'); expect(sermon(events)).toBe(1);
    const fallen = start(); fallen.party[0]!.hp = 1;
    fallen.battle.act({ type: 'move', index: 0 });
    expect(fallen.battle.phase).toBe('replace');
    expect(texts(fallen.battle.act({ type: 'switch', index: 1 }))).toContain('Un volto nuovo');
    expect(fallen.enemy.page).toBe(1);
  });
});
