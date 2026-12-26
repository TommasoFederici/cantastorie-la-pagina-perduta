import { describe, expect, it } from 'vitest';
import { Battle, type Bag } from '../src/core/battle';
import { BREW_IDS, type BrewId } from '../src/core/brews';
import { attempt, breakOne, bruise, doer, jam, jammed, openLock, RARE_FROM, search, wasForced } from '../src/core/checks';
import { createHero } from '../src/core/heroState';
import { createRng } from '../src/core/rng';
import { decodeSave, encodeSave } from '../src/core/save';
import { createSession, freeCaptive } from '../src/core/session';
import { Skirmish } from '../src/core/skirmish';
import { createFoe, type FoeId } from '../src/data/creatures';
import { createGang } from '../src/data/gangs';
import { START } from '../src/data/world';

const full = () => { const session = createSession('axel'); for (const id of [...session.captives]) freeCaptive(session, id); return session; };
/** Il primo tiro è il d20, poi vale `then`. */
const dice = (die: number, then = 0.5) => { let first = true; return () => { if (!first) return then; first = false; return (die - 0.5) / 20; }; };
const loot = { coins: 20, items: { infuso: 1 }, text: 'x' };

describe('prove sulla mappa', () => {
  it('chi è portato aggiunge la Mira, chi lo sostituisce no', () => {
    const { party } = full();
    for (const [skill, id] of [['scassinare', 'ludo'], ['abbattere', 'sigrid'], ['investigare', 'esau']] as const) {
      const hero = party.find((h) => h.id === id)!;
      expect(doer(party, skill)).toEqual({ hero, bonus: hero.aim });
      hero.hp = 0;
      expect(doer(party, skill)).toMatchObject({ bonus: 0 });
      expect(doer(party, skill).hero.hp).toBeGreaterThan(0);
      hero.hp = hero.maxHp;
    }
  });
  it('1 fallisce e 20 riesce sempre, in mezzo conta il totale', () => {
    const { party } = full();
    const ok = (die: number, target: number) => attempt(party, 'scassinare', target, dice(die)).success;
    const { aim } = party.find(({ id }) => id === 'ludo')!;
    expect([ok(1, 2), ok(20, 99), ok(13 - aim, 13), ok(12 - aim, 13)]).toEqual([false, true, true, false]);
  });
  it('le ferite non mandano mai KO', () => {
    const hero = createHero('ludo');
    const rng = createRng(1);
    for (let i = 0; i < 50; i += 1) bruise(hero, rng, 'trap');
    expect(hero.hp).toBe(1);
  });
  it('una casa ricorda serratura bloccata e porta sfondata, anche nel salvataggio', () => {
    const session = full();
    jam(session, 'casa'); openLock(session, 'casa', true);
    const back = decodeSave(encodeSave({ session, at: START, facing: 'up', map: 'mondo', respawnMap: 'mondo', respawn: START, savedAt: 1 }))!.session;
    expect([jammed(back, 'casa'), wasForced(back, 'casa'), jammed(back, 'altra'), wasForced(back, 'altra')]).toEqual([true, true, false, false]);
  });
});

describe('frugare', () => {
  it('ogni fascia del dado ha il suo risultato, e la borsa lo riceve', () => {
    const results = Array.from({ length: 20 }, (_, i) => {
      const session = full();
      const before = { ...session.bag, items: { ...session.bag.items } };
      const { result, gains } = search(session, 'a', loot, dice(i + 1));
      expect(session.looted.has('a')).toBe(true);
      expect(session.bag.coins).toBe(before.coins + gains.coins);
      expect(session.bag.items.infuso).toBe(before.items.infuso + (gains.items.infuso ?? 0));
      if (result === 'poco') expect(gains.coins).toBeLessThan(loot.coins);
      if (result === 'raro') expect(session.bag.brews).toEqual({ [gains.brew!]: 1 });
      else expect(gains.brew).toBeUndefined();
      return result;
    });
    // Esau ha +5: dal 5 in su arriva a 10.
    expect(results).toEqual(['trappola', ...Array(3).fill('poco'), ...Array(RARE_FROM - 5).fill('bottino'), 'raro', 'raro']);
    expect(search(full(), 'a', loot, dice(1, 0.1)).result).toBe('ragno');
  });
  it('chi tira senza bonus trova pozioni rare con la stessa frequenza', () => {
    const session = full();
    session.party.find(({ id }) => id === 'esau')!.hp = 0;
    expect([18, 19].map((die) => search(session, 'a', loot, dice(die)).result)).toEqual(['bottino', 'raro']);
  });
  it('sfondare rompe un oggetto solo, mai le monete', () => {
    expect(breakOne({ coins: 5, items: { infuso: 2 }, text: '' })).toMatchObject({ coins: 5, items: { infuso: 1 } });
    expect(breakOne({ coins: 5, text: '' })).toMatchObject({ coins: 5, items: {} });
    expect(loot.items.infuso).toBe(1);
  });
});

describe('pozioni rare', () => {
  const bag = (): Bag => ({ coins: 0, items: { infuso: 0, miele: 0 }, brews: { potenziante: 2, corteccia: 2, fumo: 2, sorso: 2 } });
  const duel = (brew?: BrewId, random = 0.5, foe: FoeId = 'spinello') => {
    const party = [createHero('sigrid', 6), createHero('ludo', 6)];
    const battle = new Battle(party, createFoe(foe, 6), bag(), () => random);
    if (brew) battle.act({ type: 'brew', brew });
    return { battle, hero: party[0]!, party };
  };
  const strike = (battle: Battle, side: 'hero' | 'enemy') => {
    const events = battle.act({ type: 'move', index: 0 });
    return { roll: events.find((e) => e.type === 'roll' && e.side === side), hit: events.find((e) => e.type === 'damage' && !!e.roll && e.side !== side) } as any;
  };
  it('bere non spende il turno, e se ne beve una a testa', () => {
    for (const brew of BREW_IDS) {
      const { battle, hero } = duel();
      const events = battle.act({ type: 'brew', brew });
      expect([events.length, hero.hp, battle.phase, battle.bag.brews![brew]]).toEqual([1, hero.maxHp, 'choose', 1]);
      expect(battle.refusal({ type: 'brew', brew })).toBeDefined();
    }
    const { battle } = duel();
    battle.bag.brews = {};
    expect(battle.refusal({ type: 'brew', brew: 'fumo' })).toBeDefined();
  });
  it('Potenziante dà +1 al tiro e +2 ai danni', () => {
    const [plain, strong] = [strike(duel().battle, 'hero'), strike(duel('potenziante').battle, 'hero')];
    expect(strong.roll.bonus - plain.roll.bonus).toBe(1);
    expect(strong.hit.roll.power - plain.hit.roll.power).toBe(2);
  });
  it('Corteccia dà +2 Difesa, anche dopo un cambio', () => {
    const plain = strike(duel().battle, 'enemy').roll.target;
    const { battle } = duel('corteccia', 0.1);
    expect(strike(battle, 'enemy').roll.target - plain).toBe(2);
    battle.act({ type: 'switch', index: 1 }); battle.act({ type: 'switch', index: 0 });
    expect(strike(battle, 'enemy').roll.target - plain).toBe(2);
  });
  it('Fumo nasconde', () => { expect(duel('fumo').hero.hidden).toBe(true); });
  it('Ultimo Sorso salva una volta sola', () => {
    const { battle, hero } = duel('sorso', 0.9, 'panettiere');
    hero.hp = 1;
    battle.act({ type: 'move', index: 0 });
    expect([hero.hp, hero.brew!.spent]).toEqual([1, true]);
    battle.act({ type: 'move', index: 0 });
    expect(hero.hp).toBe(0);
  });
  it('a fine battaglia l\'effetto svanisce', () => {
    const { battle, hero } = duel('potenziante', 0.9);
    battle.enemy.hp = 1;
    while (battle.phase === 'choose') battle.act({ type: 'move', index: 0 });
    expect(battle.phase).toBe('won');
    expect(hero.brew).toBeUndefined();
  });
  it('in gruppo tocca ancora a chi ha bevuto', () => {
    const party = (['axel', 'esau', 'sigrid', 'ludo'] as const).map((id) => createHero(id, 6));
    const battle = new Skirmish(party, createGang('broumotto', 6), bag(), createRng(2));
    battle.start();
    const { hero } = battle;
    battle.actInGroup({ type: 'brew', brew: 'corteccia' });
    expect(battle.hero).toBe(hero);
    expect(hero.brew?.id).toBe('corteccia');
  });
  it('si salvano, e un salvataggio senza pozioni resta valido', () => {
    const session = full();
    const save = () => decodeSave(encodeSave({ session, at: START, facing: 'up', map: 'mondo', respawnMap: 'mondo', respawn: START, savedAt: 1 }));
    expect(save()!.session.bag.brews).toBeUndefined();
    session.bag.brews = { fumo: 2 };
    expect(save()!.session.bag.brews).toEqual({ fumo: 2 });
    session.bag.brews = { fumo: -1 };
    expect(save()).toBeUndefined();
  });
});
