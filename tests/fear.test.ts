import { describe, expect, it } from 'vitest';
import { Battle, FEAR, type BattleEvent, type Side } from '../src/core/battle';
import { createHero } from '../src/core/heroState';
import { createRng } from '../src/core/rng';
import { Skirmish, type Rules } from '../src/core/skirmish';
import { createFoe, FOES, FREEZES, FREEZES_AGAIN, type Enemy, type FoeId } from '../src/data/creatures';
import { HERO_COMBAT } from '../src/data/heroCombat';
import { HEROES, type HeroId } from '../src/data/heroes';
import { TEXT_GLYPHS } from '../src/ui/glyphs';

/** Dado che fa sempre esitare, e dado a metà che non fa esitare mai. */
const FREEZE = 0; const CALM = 0.5;
const bag = () => ({ coins: 0, items: { infuso: 0, miele: 0 } });
const texts = (events: BattleEvent[]) => events.map(({ text }) => text).join(' | ');
const rolls = (events: BattleEvent[], side: Side) => events.flatMap((e) => (e.type === 'roll' && e.side === side ? [e] : []));
const froze = (events: BattleEvent[], foe: Enemy) => events.filter(({ text }) => [FREEZES[foe.id], ...FREEZES_AGAIN].some((line) => line(foe.name) === text)).length;

/** Nessuno cade e l'eroe manca sempre. `dice` decide ogni tiro: con 0 il d20 fa 1. */
function duel(foe: FoeId, { id = 'axel' as HeroId, scared = 99 } = {}) {
  const dice = { value: FREEZE };
  const hero = createHero(id, 9);
  const enemy = createFoe(foe, 9);
  for (const f of [hero, enemy]) { f.maxHp = f.hp = 9999; f.aim = -99; }
  hero.passive = undefined; hero.speed = 50; hero.maxFatigue = 99;
  enemy.scared = scared;
  const battle = new Battle([hero], enemy, bag(), () => dice.value);
  const use = (index = 0) => battle.act({ type: 'move', index });
  return { battle, hero, enemy, dice, use, froze: () => froze(use(), enemy) };
}
function group(ids: FoeId[], rules: Rules = {}) {
  const dice = { value: CALM };
  const party = HEROES.map(({ id }) => createHero(id, 9));
  const foes = ids.map((id) => createFoe(id, 9));
  for (const f of [...party, ...foes]) { f.maxHp = f.hp = 9999; f.aim = -99; }
  for (const hero of party) { hero.passive = undefined; hero.maxFatigue = 99; }
  const battle = new Skirmish(party, foes, bag(), () => dice.value, 0.1, rules);
  const lap = () => { const { round } = battle.view().group!; const events: BattleEvent[] = []; while (battle.view().group!.round === round) events.push(...battle.actInGroup({ type: 'guard' })); return events; };
  battle.start();
  return { battle, party, foes, dice, lap };
}

describe('la paura nei duelli', () => {
  it('chi ha paura a volte esita: niente attacco, e la paura non si consuma', () => {
    const { enemy, use } = duel('panettiere', { scared: 2 });
    const events = use();
    expect(texts(events)).toContain(FREEZES.panettiere(enemy.name));
    expect(rolls(events, 'enemy')).toEqual([]);
    expect(enemy.scared).toBe(2);
  });
  it('mai due esitazioni di fila', () => {
    const { froze: turn } = duel('panettiere');
    expect([1, 2, 3, 4, 5].map(turn)).toEqual([1, 0, 1, 0, 1]);
  });
  it('neppure subito dopo Quello Dietro di Me, che resta sicuro anche dopo un\'esitazione', () => {
    const { enemy, use, froze: turn } = duel('panettiere');
    expect(turn()).toBe(1);
    enemy.stunned = true;
    const events = use();
    expect(texts(events)).toContain('non osa muoversi');
    expect(froze(events, enemy)).toBe(0);
    expect([turn(), turn()]).toEqual([0, 1]);
  });
  it('senza paura nessuno esita, e nessun dado in più viene tirato', () => {
    const { enemy, use } = duel('panettiere', { scared: 0 });
    for (let i = 0; i < 4; i += 1) expect(froze(use(), enemy)).toBe(0);
  });
  it('i comuni esitano alla loro quota, i capi più di rado', () => {
    for (const id of Object.keys(FOES) as FoeId[]) {
      const chief = ['cocciniglia', 'broumotto', 'gramigna', 'gozzo', 'bandecus'].includes(id);
      const rate = FEAR.freeze[chief ? 'chief' : 'common'];
      for (const [value, frozen] of [[rate - 0.001, 1], [rate, 0]] as const) {
        const { dice, froze: turn } = duel(id);
        dice.value = value;
        expect(turn(), `${id} ${value}`).toBe(frozen);
      }
    }
    expect(FEAR.freeze.chief).toBeLessThan(FEAR.freeze.common);
  });
  it('con dadi veri la quota torna', () => {
    const rng = createRng(7);
    const { battle, enemy } = duel('panettiere');
    let [free, frozen] = [0, 0];
    const real = new Battle(battle.party, enemy, bag(), rng);
    for (let i = 0; i < 6000; i += 1) {
      enemy.scared = 99; enemy.hp = battle.hero.hp = 9999;
      if (!enemy.hesitated) free += 1;
      frozen += froze(real.act({ type: 'move', index: 0 }), enemy);
    }
    expect(Math.abs(frozen / free - FEAR.freeze.common)).toBeLessThan(0.03);
  });
  it('il malus a colpire è minore per i nemici che per gli eroi', () => {
    const { dice, enemy, hero, use } = duel('panettiere', { scared: 1 });
    dice.value = CALM; hero.scared = 1;
    const [scared, calm] = [use(), use()];
    expect(rolls(calm, 'enemy')[0]!.bonus - rolls(scared, 'enemy')[0]!.bonus).toBe(FEAR.aim.enemy);
    expect(rolls(calm, 'hero')[0]!.bonus - rolls(scared, 'hero')[0]!.bonus).toBe(3);
    expect(enemy.scared).toBe(0);
  });
  it('gli eroi spaventati non esitano mai', () => {
    const { hero, use } = duel('panettiere', { scared: 0 });
    hero.scared = 99;
    for (let i = 0; i < 6; i += 1) expect(rolls(use(), 'hero')).toHaveLength(1);
  });
});

describe('ciò che è annunciato non si perde', () => {
  it('Carica e Riposo di Broumotto: esita solo in Guardia, e gli ordini vanno avanti', () => {
    const { use, enemy } = duel('broumotto');
    const turns = Array.from({ length: 6 }, () => { const events = use(); return [froze(events, enemy), rolls(events, 'enemy').length, events.some((e) => e.type === 'text' && e.move === 'Carica')]; });
    expect(turns).toEqual([[1, 0, false], [0, 1, true], [0, 0, false], [1, 0, false], [0, 1, true], [0, 0, false]]);
  });
  it('il Soffio arriva quando deve; prima dell\'annuncio invece si può esitare', () => {
    const { enemy, use, froze: turn } = duel('bandecus');
    enemy.offended = true; enemy.hp = 100;
    expect(turn()).toBe(1);
    expect(texts(use())).toContain('sta per soffiare');
    const breath = use();
    expect(froze(breath, enemy)).toBe(0);
    expect(texts(breath)).toContain('Soffio di Miasma');
  });
  it('chi ha preso la mira tira, col solo malus', () => {
    const { enemy, dice, use } = duel('balestriere');
    dice.value = CALM; use();
    expect(enemy.aiming).toBe('axel');
    dice.value = FREEZE;
    const shot = use();
    expect(froze(shot, enemy)).toBe(0);
    expect(texts(shot)).toContain('Dardo Mirato');
    expect(rolls(shot, 'enemy')[0]!.bonus).toBe(-99 + 5 - FEAR.aim.enemy);
  });
  it('né Gozzo già sparito, né chi si sta ricordando, né chi ha perso il filo', () => {
    for (const [id, key] of [['gozzo', 'hidden'], ['becchino', 'remembering'], ['predicatore', 'lostThread']] as const) {
      const { enemy, froze: turn } = duel(id);
      enemy[key] = true;
      expect(turn(), id).toBe(0);
    }
  });
});

describe('la paura nei gruppi', () => {
  it('ognuno ricorda la propria esitazione', () => {
    const { foes, dice, lap } = group(['minatore', 'minatore'], { led: false });
    foes[0]!.scared = 99;
    dice.value = FREEZE;
    expect(froze(lap(), foes[0]!)).toBe(1);
    foes[1]!.scared = 99;
    lap();
    expect(foes.map(({ hesitated }) => hesitated)).toEqual([false, true]);
    lap();
    expect(foes.map(({ hesitated }) => hesitated)).toEqual([true, false]);
  });
  it('con due azioni per giro Bandecus ne perde al massimo una, e le altre no', () => {
    const { foes, dice, lap } = group(['bandecus'], { turns: 2 });
    foes[0]!.scared = 99; dice.value = FREEZE;
    for (let i = 0; i < 4; i += 1) {
      const events = lap();
      expect(froze(events, foes[0]!)).toBe(1);
      expect(rolls(events, 'enemy').length).toBeGreaterThan(0);
    }
  });
  it('con due azioni il Soffio annunciato arriva due azioni dopo', () => {
    const { foes, dice, lap } = group(['bandecus'], { turns: 2 });
    foes[0]!.offended = true; foes[0]!.inhaling = true; foes[0]!.untilBreath = 2; foes[0]!.scared = 99;
    dice.value = FREEZE;
    const events = lap();
    expect(froze(events, foes[0]!)).toBe(0);
    expect(texts(events)).toContain('Soffio di Miasma');
  });
  it('esitare non ferma il veleno né la fine del turno', () => {
    const { foes, dice, lap } = group(['broumotto', 'novizio']);
    foes[0]!.scared = 99; foes[0]!.status = { kind: 'avvelenato', turns: Infinity };
    // Fino alla prossima Guardia.
    while (foes[0]!.rounds % 3) lap();
    const [before, from] = [foes[0]!.hp, foes[0]!.rounds];
    dice.value = FREEZE;
    expect(froze(lap(), foes[0]!)).toBe(1);
    expect(foes[0]!.hp).toBeLessThan(before);
    expect(foes[0]!.rounds).toBe(from + 1);
  });
});

describe('le battute sulla paura', () => {
  it('prima quella del nemico, poi le comuni a rotazione', () => {
    const { use } = duel('sgherro');
    const said = Array.from({ length: 12 }, use).flatMap((events) => events.map(({ text }) => text))
      .filter((text) => [FREEZES.sgherro, ...FREEZES_AGAIN].some((line) => line('Sgherro') === text));
    expect(said).toEqual([FREEZES.sgherro, ...FREEZES_AGAIN, FREEZES_AGAIN[0]!].map((line) => line('Sgherro')));
  });
  it('stanno nel riquadro, col nome, senza numeri né caratteri che mancano', () => {
    const drawn = new Set([...TEXT_GLYPHS.trim().split('\n').map((line) => line.trim().split(' ')[0]!), ...' àèéìòùÀÈÉÌÒÙ']);
    for (const id of Object.keys(FOES) as FoeId[]) for (const line of [FREEZES[id], ...FREEZES_AGAIN]) {
      const text = line(FOES[id].name);
      expect(text).toContain(FOES[id].name);
      expect(text.length).toBeLessThanOrEqual(100);
      expect(text).not.toMatch(/\d/);
      expect([...text].filter((c) => !drawn.has(c)), text).toEqual([]);
    }
  });
  it('le note delle mosse non dicono quanto spesso', () => {
    for (const { note, inflicts } of HERO_COMBAT.esau.moves) if (inflicts === 'spaventato') expect(note).not.toMatch(/\d|%/);
  });
});
