import { describe, expect, it } from 'vitest';
import { Battle, ORDERS, rootsHeal, type BattleEvent } from '../src/core/battle';
import { restore } from '../src/core/fighter';
import { arm, createHero, type HeroState } from '../src/core/heroState';
import { createRng } from '../src/core/rng';
import { BOSS_IDS, bossLevel, sealCount, sparedCount } from '../src/data/bosses';
import { createFoe, type FoeId } from '../src/data/creatures';
import { HEROES, type HeroId } from '../src/data/heroes';
import { measure as measureCase, progress } from './measures';
import { clever, fight, grow, plain, winRate } from './simulator';

const HIT = 99; const MISS = -99;
const texts = (events: BattleEvent[]) => events.map((e) => e.text).join(' | ');
/** Scontro lungo: 0,5 dà sempre 11 col d20 e nessuna mossa speciale. Si decide con la Mira chi va a segno. */
function duel(foe: FoeId, level: number, ids: HeroId[], aims: { hero?: number; enemy?: number } = {}) {
  const dice = { value: 0.5 };
  const party = ids.map((id) => createHero(id, level));
  const enemy = createFoe(foe, level);
  for (const f of [enemy, ...party]) { f.maxHp = 9999; f.hp = 9999; }
  for (const hero of party) { hero.aim = aims.hero ?? MISS; hero.maxFatigue = 99; }
  enemy.aim = aims.enemy ?? MISS;
  const battle = new Battle(party, enemy, { coins: 0, items: { infuso: 9, miele: 9 } }, () => dice.value);
  const use = (name?: string) => {
    const index = name ? battle.hero.moves.findIndex((m) => m.name === name) : 0;
    if (index < 0) throw new Error(`${name} manca`);
    return battle.act({ type: 'move', index });
  };
  /** PF persi da chi resta in campo durante l'azione. */
  const lost = (action: () => unknown, hero: HeroState = battle.hero) => { const before = hero.hp; action(); return before - hero.hp; };
  return { battle, enemy, party, dice, use, lost };
}

describe('capi', () => {
  it('il livello segue i sigilli ottenuti, comunque siano andate le cose', () => {
    expect(bossLevel({})).toBe(6);
    expect(bossLevel({ gramigna: 'spared' })).toBe(8);
    expect(bossLevel({ cocciniglia: 'banished', broumotto: 'spared' })).toBe(10);
    const all = { cocciniglia: 'banished', broumotto: 'spared', gramigna: 'spared' } as const;
    expect([bossLevel(all), sealCount(all), sparedCount(all)]).toEqual([10, 3, 2]);
  });
  it('non si fugge da nessuno dei tre', () => {
    for (const id of BOSS_IDS) {
      const { battle } = duel(id, 6, ['ludo']);
      expect(battle.refusal({ type: 'flee' }), id).toBeDefined();
      expect(() => battle.act({ type: 'flee' }), id).toThrow();
    }
  });

  it('Madama Cocciniglia cambia abito ogni 3 turni, annuncia il prossimo e cambia anche il suo attacco', () => {
    const { battle, enemy, use, lost } = duel('cocciniglia', 6, ['sigrid'], { enemy: HIT });
    const seen: unknown[] = []; const losses: number[] = [];
    for (let turn = 1; turn <= 9; turn += 1) {
      let events: BattleEvent[] = [];
      losses.push(lost(() => { events = use(); }));
      const { essence, note, look } = battle.view().enemy;
      seen.push([essence, note, look]);
      expect(enemy.moves[0]!.essence).toBe(essence);
      const changes = events.findIndex((event) => event.type === 'text' && event.move === 'Cambio d\'Abito');
      if (turn % 3) expect(changes).toBe(-1);
      else {
        // L'annuncio mostra ancora l'abito vecchio: quello nuovo compare durante l'animazione.
        expect(changes).toBe(events.length - 2);
        expect(events[changes]!.view.enemy.note).toMatch(/a fine turno$/);
        expect(events.at(-1)).toMatchObject({ text: expect.stringMatching(new RegExp(`essenza ${essence}!`, 'i')), view: { enemy: { essence, look } } });
      }
    }
    const wait = (essence: string, next: string, look?: string) => ['tra 3 turni', 'tra 2 turni', 'a fine turno'].map((when) => [essence, `Poi ${next}, ${when}`, look]);
    expect([['miasma', 'Poi Rovo, tra 3 turni', undefined], ...seen]).toEqual([...wait('miasma', 'Rovo'), ...wait('rovo', 'Ossa', 'rovo'), ...wait('ossa', 'Miasma', 'ossa'), wait('miasma', 'Rovo')[0]]);
    // Contro Sigrid (Astro): Miasma debole, Rovo forte, Ossa neutro.
    expect(losses).toEqual([8, 8, 8, 17, 17, 17, 11, 11, 11]);
  });

  it('Broumotto ripete tre ordini, li grida in anticipo e li esegue sempre', () => {
    const { battle, enemy, use } = duel('broumotto', 6, ['sigrid'], { enemy: HIT });
    const base = enemy.defense;
    const orders = ['Guardia', 'Carica', 'Riposo'];
    for (let turn = 0; turn < 6; turn += 1) {
      const now = ORDERS[turn % 3]!;
      expect([now.name, battle.view().enemy.note, battle.view().enemy.look]).toEqual([orders[turn % 3], now.note, [undefined, undefined, 'riposo'][turn % 3]]);
      const events = use();
      const roll = events.find((e) => e.type === 'roll' && e.side === 'hero');
      expect(roll, now.name).toMatchObject({ target: base + [4, 0, -2][turn % 3]! });
      const attacks = events.filter((e) => e.type === 'damage' && e.side === 'hero' && e.roll);
      expect(attacks.map((e) => e.type === 'damage' && e.roll!.factor), now.name).toEqual([[1], [2], []][turn % 3]);
      expect(texts(events)).toContain(['Bastone di Comando', 'usa Carica!', 'tira una boccata'][turn % 3]);
      expect(events.at(-1)).toMatchObject({ move: `Ordine: ${orders[(turn + 1) % 3]}`, view: { enemy: { note: ORDERS[(turn + 1) % 3]!.note } } });
    }
  });
  it('se Broumotto è bloccato perde la Carica, non la rimanda', () => {
    const { battle, enemy, use } = duel('broumotto', 6, ['sigrid'], { enemy: HIT });
    use();
    enemy.stunned = true;
    expect(texts(use())).not.toContain('usa Carica');
    expect(battle.view().enemy.note).toBe('Riposo: Difesa -2');
  });

  it('Suor Gramigna si cura a fine turno, senza superare il massimo; un colpo normale non basta', () => {
    const { battle, enemy, party: [hero], use } = duel('gramigna', 6, ['axel']);
    expect(texts(use())).not.toContain('recupera');
    enemy.hp = enemy.maxHp - rootsHeal(6) - 1;
    expect(texts(use())).toContain(`recupera ${rootsHeal(6)} PF`);
    expect(texts(use())).toContain('recupera 1 PF');
    expect(enemy.hp).toBe(enemy.maxHp);
    use('Vortice di Brace');
    expect(enemy.rooted, 'il fuoco ha mancato').toBe(true);
    hero!.aim = HIT;
    use();
    expect([enemy.rooted, battle.view().enemy.note]).toEqual([true, 'I rovi la curano']);
  });
  it('un critico o il fuoco spezzano i rovi, e sopra metà PF non ricrescono, anche se ha già un altro stato', () => {
    for (const way of ['critico', 'fuoco', 'fuoco su avvelenata'] as const) {
      const { battle, enemy, party: [hero], dice, use } = duel('gramigna', 6, ['axel'], { hero: HIT });
      enemy.hp = 9000;
      if (way === 'fuoco su avvelenata') enemy.status = { kind: 'avvelenato', turns: Infinity };
      if (way === 'critico') dice.value = 0.99;
      const text = texts(use(way === 'critico' ? undefined : 'Vortice di Brace'));
      expect(text, way).toContain(way === 'critico' ? 'Il colpo spezza i rovi' : 'I rovi prendono fuoco');
      expect(text, way).not.toContain('recupera');
      if (way === 'fuoco su avvelenata') expect(enemy.status?.kind).toBe('avvelenato');
      expect([enemy.rooted, battle.view().enemy.note], way).toEqual([false, 'Rovi spezzati']);
      dice.value = 0.5; hero!.aim = MISS;
      // Il veleno la porterebbe sotto metà PF: qui deve restare sopra.
      for (let i = 0; i < 6; i += 1) { enemy.hp = 9000; expect(texts(use()), way).not.toContain('recupera'); }
    }
  });

  it('Suor Gramigna rifiorisce una volta sola, sotto metà PF e a rovi spezzati, al posto di attaccare', () => {
    const { battle, enemy, party: [hero], use } = duel('gramigna', 6, ['axel'], { hero: HIT });
    enemy.maxHp = 9000; enemy.hp = 4000;
    // Rovi vivi: sotto metà PF aspetta.
    expect(texts(use())).toContain('Falce');
    expect(texts(use('Vortice di Brace'))).toContain('non si cura più. Per ora.');
    // Lei è più lenta o più veloce di Axel: rifiorisce entro il turno dopo.
    hero!.aim = MISS;
    const text = enemy.rooted ? '' : texts(use());
    if (text) { expect(text).toContain('I rovi rifioriscono.'); expect(text).not.toContain('Falce'); }
    expect([enemy.rooted, enemy.bloomed, battle.view().enemy.look]).toEqual([true, true, undefined]);
    hero!.aim = HIT;
    const last = texts(use('Vortice di Brace'));
    expect(last).toContain('non si cura più.');
    expect(last).not.toContain('Per ora');
    for (let i = 0; i < 6; i += 1) expect(texts(use())).not.toMatch(/rifioriscono|recupera/);
    expect(battle.view().enemy).toMatchObject({ note: 'Rovi spezzati', look: 'spoglia' });
  });
  it('alla prima rottura dei rovi Graele si sveglia; chi è a terra non risponde', () => {
    const woken = (ids: HeroId[], down: HeroId[] = []) => {
      const { enemy, party, use } = duel('gramigna', 6, ids, { hero: HIT });
      enemy.maxHp = 9000; enemy.hp = 9000;
      for (const hero of party) if (down.includes(hero.id)) hero.hp = 0;
      return { enemy, text: texts(use('Vortice di Brace')), use };
    };
    expect(woken(['axel', 'ludo']).text).toMatch(/Graele: «Axel\?».*Axel: «Graele, tutto ok\?».*Ludo: «Tutto ok\? Davvero\?»/s);
    expect(woken(['axel', 'ludo'], ['ludo']).text).not.toContain('Davvero');
    // La seconda rottura è definitiva: niente scenetta.
    const { enemy, use } = woken(['axel', 'ludo']);
    enemy.rooted = enemy.bloomed = true;
    expect(texts(use('Vortice di Brace'))).not.toContain('Graele: «');
  });
  it('con i rovi spezzati sopra metà PF aspetta la metà esatta superata', () => {
    const { enemy, use } = duel('gramigna', 6, ['axel']);
    enemy.maxHp = 1000; enemy.rooted = false; enemy.hp = 500;
    expect(texts(use())).not.toContain('rifioriscono');
    enemy.hp = 499;
    expect(texts(use())).toContain('rifioriscono');
  });
});

describe('bilanciamento dei capi', () => {
  // clever ha con sé due infusi; `armed` sono gli oggetti personali.
  it('il gruppo di quattro contro i capi', () => {
    const rng = createRng(1);
    const table: Record<string, Record<string, string>> = {};
    const measure = (foe: FoeId, level: number, party: number) => {
      const run = (armed: boolean, smart: boolean) => winRate(foe, level, party, armed, smart ? clever : plain, rng, 1000, smart ? 2 : 0);
      const r = { plain: run(false, false), plainArmed: run(true, false), clever: run(false, true), cleverArmed: run(true, true) };
      table[`${foe} ${level}, gruppo ${party}`] = Object.fromEntries(Object.entries(r).map(([name, { rate, turns, standing }]) => [name, `${(rate * 100).toFixed(1)}% ${turns.toFixed(0)}t ${standing.toFixed(1)}`]));
      return { plain: r.plain.rate, plainArmed: r.plainArmed.rate, clever: r.clever.rate, cleverArmed: r.cleverArmed.rate };
    };
    for (const id of BOSS_IDS) for (const level of [6, 8, 10]) {
      const name = `${id} ${level}`;
      const under = measure(id, level, level - 2);
      expect.soft(under.plain, `${name}, due livelli sotto`).toBeLessThan(0.75);
      measure(id, level, level - 1);
      const even = measure(id, level, level);
      expect.soft(even.clever, `${name}, clever`).toBeGreaterThanOrEqual(0.8);
      expect.soft(even.cleverArmed, `${name}, clever con oggetti`).toBeGreaterThanOrEqual(0.9);
      expect.soft(even.plainArmed, `${name}, plain con oggetti`).toBeGreaterThanOrEqual(0.75);
    }
    console.table(table);
  }, 60000);

  it('prima dei capi il gruppo è cresciuto, ma non troppo', () => {
    const rng = createRng(5);
    const runs = 100;
    let mean = 0;
    for (let i = 0; i < runs; i += 1) {
      const party = grow(i, 2, rng);
      expect(new Set(party.map(({ level }) => level)).size).toBe(1);
      mean += progress(party[0]!) / runs;
    }
    console.log(`Livello prima dei capi: ${mean.toFixed(2)}`);
    // I custodi dei cinque oggetti, 4 livelli sopra il gruppo, insegnano mezzo livello più di prima: 8,2 invece di 7,6.
    expect(mean).toBeGreaterThan(7.5);
    expect(mean).toBeLessThan(8.5);
  }, 60000);

  it('la vittoria su un capo insegna a tutta la squadra, ma non rialza chi è KO', () => {
    const party = HEROES.map(({ id }) => createHero(id, 6));
    party[3]!.hp = 0;
    const enemy = createFoe('cocciniglia', 6);
    enemy.hp = 1;
    const battle = new Battle(party, enemy, { coins: 0, items: { infuso: 0, miele: 0 } }, () => 0.99);
    battle.act({ type: 'move', index: 0 });
    expect(battle.phase).toBe('won');
    expect(party.map(({ level }) => level)).toEqual([7, 7, 7, 7]);
    expect(party[3]!.hp).toBe(0);
    expect(battle.bag.coins).toBe(72);
  });

  it('partita di fila, senza allenarsi oltre: i capi si vincono quasi sempre al primo colpo', () => {
    const rng = createRng(11);
    const runs = 200;
    const levels = [0, 0, 0]; const wins = [0, 0, 0];
    for (let i = 0; i < runs; i += 1) {
      const party = grow(i, 2, rng);
      party.forEach(arm);
      const order = [0, 1, 2].map((k) => BOSS_IDS[(i + k) % 3]!);
      order.forEach((foe, step) => {
        levels[step]! += party[0]!.level / runs;
        for (let tries = 0; tries < 20; tries += 1) {
          party.forEach(restore);
          const { won } = fight(party, foe, 6 + 2 * step, rng, plain);
          if (won && tries === 0) wins[step]! += 1 / runs;
          if (won) break;
        }
      });
    }
    console.log(`Partita di fila: livelli ${levels.map((l) => l.toFixed(1)).join(' ')}, primo tentativo ${wins.map((w) => `${Math.round(w * 100)}%`).join(' ')}`);
    wins.forEach((rate, step) => expect.soft(rate, `scontro ${step + 1}`).toBeGreaterThan(0.75));
  }, 60000);
});

// Entro 5 punti dalle misure di partenza di ROADMAP 6.1, con gli stessi casi di `node tools/measure.mjs capi bandecus`.
describe('fasce degli scontri di gruppo, a gruppo riposato', () => {
  it.each([
    ['cocciniglia liv. 6', 98.8, 100], ['cocciniglia liv. 8', 95.9, 99.7], ['cocciniglia liv. 10', 93.8, 96],
    ['broumotto liv. 6', 100, 99.9], ['broumotto liv. 8', 99.7, 99.8], ['broumotto liv. 10', 99.8, 99.6],
    ['gramigna liv. 6', 99.2, 99.8], ['gramigna liv. 8', 98.3, 99.9], ['gramigna liv. 10', 95.6, 99],
    ['Bandecus, gruppo a 10', 26.7, 45], ['Bandecus, gruppo a 11', 55.8, 76.2], ['Bandecus, gruppo a 12', 86, 93],
  ])('%s: %f a caso, %f con attenzione', (name, scattered, attentive) => {
    const table = measureCase(name, ['riposato a caso', 'riposato attento']);
    expect.soft(Math.abs(table['riposato a caso']! - scattered), 'a caso').toBeLessThanOrEqual(5);
    expect.soft(Math.abs(table['riposato attento']! - attentive), 'con attenzione').toBeLessThanOrEqual(5);
  }, 60000);
});
