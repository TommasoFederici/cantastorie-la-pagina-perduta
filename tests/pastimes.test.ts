import { describe, expect, it } from 'vitest';
import { Battle, type Bag } from '../src/core/battle';
import { decipher, emptied, hasKey, pickPocket, stealthTarget } from '../src/core/checks';
import { createHero } from '../src/core/heroState';
import { STAKES, wager, WELL_CHEAT } from '../src/core/pastimes';
import { createRng } from '../src/core/rng';
import { decodeSave, encodeSave } from '../src/core/save';
import { createSession, freeCaptive, type Session } from '../src/core/session';
import { Skirmish } from '../src/core/skirmish';
import { VIGILS } from '../src/data/campfire';
import { createFoe } from '../src/data/creatures';
import { createGang } from '../src/data/gangs';
import { HEROES, type HeroId } from '../src/data/heroes';
import { luckyRemark, luckyWord } from '../src/data/reading';
import { HOUSES, RUNES } from '../src/data/village';
import { START } from '../src/data/world';

const full = () => { const session = createSession('axel'); for (const id of [...session.captives]) freeCaptive(session, id); return session; };
const bag = (coins = 0): Bag => ({ coins, items: { infuso: 0, miele: 0 } });
const reload = (session: Session) => decodeSave(encodeSave({ session, at: START, facing: 'up', map: 'mondo', respawnMap: 'mondo', respawn: START, savedAt: 1 }))!.session;

describe('rune', () => {
  it('riuscita: toglie la Fatica e lascia il dono; fallita: niente; sempre una volta sola', () => {
    for (const [key, rune] of Object.entries(RUNES)) for (const die of [1, 19, 20]) {
      const session = full();
      session.party[0]!.fatigue = 4;
      const { coins } = session.bag;
      const { check, gains } = decipher(session, key, rune, () => (die - 0.5) / 20);
      expect([check.success, session.looted.has(key)]).toEqual([die > 1, true]);
      expect(session.party[0]!.fatigue).toBe(die > 1 ? 0 : 4);
      expect(session.bag.coins - coins).toBe(die > 1 ? rune.coins ?? 0 : 0);
      expect(!!gains.brew).toBe(die === 20 || (die > 1 && !!rune.brew));
    }
  });
});

describe('alle spalle delle guardie', () => {
  it('le guardie più esperte sono più attente', () => { expect(stealthTarget(7)).toBeGreaterThan(stealthTarget(3)); });
  it('chi custodisce una casa chiusa perde la chiave, gli altri monete', () => {
    const [house] = HOUSES; const session = full(); const { coins } = session.bag;
    expect(hasKey(session, house!)).toBe(false);
    expect(pickPocket(session, house!.keeper, house!.id, () => 0.5)).toBe(0);
    const back = reload(session);
    expect([hasKey(back, house!), emptied(back, house!.keeper), hasKey(back, HOUSES[1]!), back.bag.coins]).toEqual([true, true, false, coins]);
    const got = pickPocket(session, 'altra', undefined, () => 0.5);
    expect(got).toBeGreaterThan(0);
    expect(session.bag.coins).toBe(coins + got);
    session.opened.add(house!.id);
    expect(pickPocket(session, house!.keeper, house!.id, () => 0.5), 'casa già aperta').toBeGreaterThan(0);
  });
  it('chi è sorpreso salta un turno solo', () => {
    const party = [createHero('sigrid', 6)];
    const battle = new Battle(party, createFoe('panettiere', 6), bag(), () => 0.6);
    battle.enemy.surprised = true;
    const hits = () => battle.act({ type: 'move', index: 0 }).some((e) => e.type === 'roll' && e.side === 'enemy');
    expect([hits(), hits()]).toEqual([false, true]);
  });
});

describe('falò', () => {
  const duel = (boon?: HeroId, random = 0.6) => {
    const battle = new Battle([createHero('ludo', 6)], createFoe('panettiere', 6), bag(), () => random);
    if (boon) battle.bless(boon);
    return battle;
  };
  const strike = (battle: Battle) => {
    const events = battle.act({ type: 'move', index: 0 });
    return { mine: events.find((e) => e.type === 'roll' && e.side === 'hero'), his: events.find((e) => e.type === 'roll' && e.side === 'enemy'), hit: events.find((e) => e.type === 'damage' && e.side === 'enemy') } as any;
  };
  it('Esau svela la Difesa, Axel incendia, Sigrid allena solo gli eroi', () => {
    expect([duel().view().enemy.defense, typeof duel('esau').view().enemy.defense]).toEqual([undefined, 'number']);
    expect(duel('axel').view().enemy.status).toBe('inFiamme');
    const [plain, trained] = [strike(duel()), strike(duel('sigrid'))];
    expect(trained.mine.bonus - plain.mine.bonus).toBe(1);
    expect(trained.hit.roll.power - plain.hit.roll.power).toBe(1);
    expect(trained.his.bonus).toBe(plain.his.bonus);
  });
  it('Ludo raddoppia le monete della vittoria', () => {
    const won = (boon?: HeroId) => { const battle = duel(boon, 0.9); battle.enemy.hp = 1; battle.act({ type: 'move', index: 0 }); expect(battle.phase).toBe('won'); return battle.bag.coins; };
    expect(won('ludo')).toBe(2 * won());
  });
  it('in gruppo ogni vantaggio funziona', () => {
    for (const { id } of HEROES) {
      const battle = new Skirmish(HEROES.map((hero) => createHero(hero.id, 6)), createGang('gramigna', 6), bag(), createRng(3));
      battle.bless(id);
      if (id === 'esau') for (const foe of battle.view().group!.foes) expect(foe.defense).toBeDefined();
      if (id === 'axel') expect(battle.boss.status?.kind).toBe('inFiamme');
      battle.start();
      expect(battle.phase).toBe('choose');
    }
  });
  it('si salva, e i salvataggi senza veglia restano validi', () => {
    const session = full();
    expect(reload(session).boon).toBeUndefined();
    session.boon = 'esau';
    expect(reload(session).boon).toBe('esau');
  });
  it('ogni veglia ha voci del gruppo', () => {
    for (const { id } of HEROES) for (const [who, text] of VIGILS[id].lines) { expect(HEROES.some(({ name }) => name === who)).toBe(true); expect(text).not.toMatch(/^Mh/); }
  });
});

describe('pozzo', () => {
  // Il dado più alto è vostro 19 volte su 40; da lì il pozzo bara secondo la posta.
  it.each([[STAKES[0], 0.4, 0.145], [STAKES[1], 0.5, 0.2875], [STAKES[2], 0.6, 0.43]])('con %i monete bara %f volte, quando perderebbe', (stake, cheating, loss) => {
    const rng = createRng(5);
    let balance = 0; let cheats = 0; let lost = 0; const n = 100000;
    for (let i = 0; i < n; i += 1) {
      const purse = bag(100);
      const { mine, his, won } = wager(purse, stake, rng);
      expect(won).toBe(mine > his);
      expect(purse.coins).toBe(won ? 100 + stake * 2 : 100 - stake);
      balance += purse.coins - 100;
      // Barando aveva un dado che non bastava: si conta insieme alle volte in cui ha perso davvero.
      if (his === WELL_CHEAT) cheats += 1;
      if (his === WELL_CHEAT || won) lost += 1;
    }
    expect(cheats / lost).toBeCloseTo(cheating, 1);
    expect(Math.abs(cheats / lost - cheating)).toBeLessThan(0.01);
    expect(Math.abs(-balance / n / stake - loss)).toBeLessThan(0.015);
  });
});

describe('Sigrid indovina', () => {
  it('una parola sola è quella vera', () => {
    const got = luckyWord('PONTE ROTTO. Peso massimo: due.', 0.3)!;
    expect(got).toEqual({ word: 'ROTTO', text: 'SIGRID ROTTO. SIGRID SIGRID: SIGRID.' });
    expect(luckyWord('Di te.', 0.5)).toBeUndefined();
  });
  it('commenta solo chi c\'è', () => {
    expect(luckyRemark('ROTTO', ['sigrid']).every(([who]) => who === 'Sigrid')).toBe(true);
    expect(new Set(luckyRemark('ROTTO', ['sigrid', 'ludo', 'esau', 'axel']).map(([who]) => who)).size).toBe(4);
  });
});
