import { describe, expect, it } from 'vitest';
import type { BattleEvent, GroupAction } from '../src/core/battle';
import { restore } from '../src/core/fighter';
import { arm, createHero, type HeroState } from '../src/core/heroState';
import { createRng } from '../src/core/rng';
import { Skirmish } from '../src/core/skirmish';
import { DRAGON_LEVEL } from '../src/data/bosses';
import { createFoe } from '../src/data/creatures';
import { GROUPS } from '../src/data/gangs';
import { HEROES, type HeroId } from '../src/data/heroes';
import { bossFirst, brawl, dragonslayer, groupRate } from './groupSimulator';
import { grow } from './simulator';

const HIT = 99; const MISS = -99;
const ALL = HEROES.map(({ id }) => id);
const texts = (events: readonly BattleEvent[]) => events.map((e) => e.text).join(' | ');

/** Scontro lungo contro il drago: 0,5 dà sempre 11 col d20. */
function lair(ids: readonly HeroId[] = ALL, { aim = MISS, hp = 9999 } = {}) {
  const dice = { value: 0.5 };
  const party = ids.map((id) => createHero(id, DRAGON_LEVEL));
  const group = GROUPS.bandecus;
  const [dragon] = group.foes(DRAGON_LEVEL);
  for (const f of [dragon!, ...party]) { f.maxHp = 9999; f.hp = 9999; }
  dragon!.hp = hp;
  dragon!.aim = aim;
  for (const hero of party) { hero.aim = MISS; hero.maxFatigue = 99; }
  const battle = new Skirmish(party, [dragon!], { coins: 0, items: { infuso: 99, miele: 99 } }, () => dice.value, 0, group);
  const log: BattleEvent[] = [...battle.start()];
  const act = (action: GroupAction = { type: 'move', index: 0, target: 0 }) => { const events = battle.actInGroup(action); log.push(...events); return events; };
  const named = (name: string): GroupAction => ({ type: 'move', index: battle.hero.moves.findIndex((m) => m.name === name), target: 0 });
  return { battle, dragon: dragon!, party, dice, log, act, named };
}
/** Le azioni del drago, una riga per ogni mossa annunciata, con gli eroi colpiti. */
function strikes(log: readonly BattleEvent[]) {
  const list: { move: string; hit: number[] }[] = [];
  for (const event of log) {
    if (event.type === 'text' && event.text.includes('trattiene il fiato')) list.push({ move: 'fiato', hit: [] });
    if (event.type === 'text' && event.by === 'enemy') list.push({ move: event.move!, hit: [] });
    if (event.type === 'damage' && event.side === 'hero' && event.roll) list.at(-1)!.hit.push(event.view.active);
  }
  return list;
}

describe('Bandecus contro quattro', () => {
  it('non si fugge: in gruppo la fuga non esiste, e lui non la permette', () => {
    expect(createFoe('bandecus', DRAGON_LEVEL).noFlee).toBe(true);
    expect(lair().battle.refusal({ type: 'flee' })).toBeDefined();
  });
  it('agisce due volte per giro, con almeno un eroe in mezzo', () => {
    for (let seed = 0; seed < 50; seed += 1) {
      const { order } = new Skirmish(ALL.map((id) => createHero(id, DRAGON_LEVEL)), GROUPS.bandecus.foes(DRAGON_LEVEL), { coins: 0, items: { infuso: 0, miele: 0 } }, createRng(seed), 0, GROUPS.bandecus);
      const at = order.flatMap(({ side }, i) => (side === 'enemy' ? [i] : []));
      expect(at).toHaveLength(2);
      expect((at[1]! - at[0]!) % order.length).toBeGreaterThan(1);
    }
  });
  it('se gli si rivela il finale comincia offeso, e prima del Soffio tutti hanno un turno', () => {
    for (let seed = 0; seed < 40; seed += 1) {
      const battle = new Skirmish(ALL.map((id) => createHero(id, DRAGON_LEVEL)), GROUPS.bandecus.foes(DRAGON_LEVEL), { coins: 0, items: { infuso: 0, miele: 0 } }, createRng(seed), 0, GROUPS.bandecus);
      battle.provoke();
      expect(battle.view().group!.foes[0]).toMatchObject({ look: 'offeso' });
      const breath = () => events.some((e) => e.type === 'text' && e.move === 'Soffio di Miasma');
      let events = battle.start(); const acted = new Set<number>();
      while (!breath() && battle.phase === 'choose') { acted.add(battle.view().active); events = battle.actInGroup({ type: 'guard' }); }
      expect(acted.size, `seme ${seed}`).toBe(4);
    }
  });
  it('da annoiato alterna Zampata su uno e Colpo di Coda su due', () => {
    const { act, log, battle } = lair(ALL, { aim: HIT });
    for (let i = 0; i < 12; i += 1) act();
    const seen = strikes(log).slice(0, 6);
    expect(seen.map(({ move }) => move)).toEqual(['Zampata Svogliata', 'Colpo di Coda', 'Zampata Svogliata', 'Colpo di Coda', 'Zampata Svogliata', 'Colpo di Coda']);
    expect(seen.map(({ hit }) => hit.length)).toEqual([1, 2, 1, 2, 1, 2]);
    expect(battle.view().enemy.look).toBeUndefined();
  });
  it('si offende solo sotto metà PF', () => {
    // Senza Ludo: il suo Contropiede toglierebbe PF.
    const { act, log, dragon, battle } = lair(['esau', 'sigrid', 'axel']);
    dragon.maxHp = 1000; dragon.hp = 500;
    for (let i = 0; i < 8; i += 1) act();
    expect(texts(log)).not.toContain('Adesso basta');
    dragon.hp = 499;
    for (let i = 0; i < 3; i += 1) act();
    expect(texts(log).match(/Adesso basta/g)).toHaveLength(1);
    expect(battle.view().enemy.look).toBe('offeso');
  });
  it('tra l\'annuncio e il Soffio ogni eroe ha un turno, poi tornano i colpi normali', () => {
    const { act, log } = lair(ALL, { aim: HIT, hp: 4000 });
    const acted: string[][] = [];
    let turns: string[] | undefined;
    for (let i = 0; i < 40; i += 1) {
      const from = log.length;
      const who = log.at(-1)!.view.group!.heroes;
      act();
      const events = log.slice(from);
      const actor = events[0]!.view.active;
      turns?.push(who[actor]!.id);
      if (texts(events).includes('Soffio di Miasma!') && turns) { acted.push(turns); turns = undefined; }
      if (texts(events).includes('trattiene il fiato')) turns = [];
    }
    expect(acted.length).toBeGreaterThan(2);
    for (const heroes of acted) expect([...heroes].sort()).toEqual([...ALL].sort());
    const seen = strikes(log).map(({ move, hit }) => `${move} ${hit.length}`);
    expect(new Set(seen)).toEqual(new Set(['fiato 0', 'Artigliata Offesa 1', "Colpo d'Ala 2", 'Soffio di Miasma 4']));
    const first = seen.indexOf('fiato 0');
    expect(seen.slice(first, first + 6).map((s) => s.split(' ')[0])).toEqual(['fiato', expect.any(String), 'Soffio', expect.any(String), expect.any(String), 'fiato']);
  });
  it('il Colpo d\'Ala abbassa la Difesa di 1 per 2 turni', () => {
    const { act, log } = lair(ALL, { aim: HIT, hp: 4000 });
    for (let i = 0; i < 12; i += 1) act();
    const event = log.find((e) => e.type === 'text' && e.text.endsWith('la Difesa cala.'))!;
    expect(event.view.group!.heroes.flatMap(({ effects }) => effects).find(({ kind }) => kind === 'difesa')).toEqual({ kind: 'difesa', amount: -1, left: 2 });
  });

  /** PF persi da ognuno al primo Soffio, se durante l'annuncio fanno `answer`. */
  function breath(ids: readonly HeroId[], answer?: (d: ReturnType<typeof lair>) => GroupAction) {
    const d = lair(ids, { hp: 4000 });
    for (let i = 0; i < 20; i += 1) {
      const warned = d.dragon.inhaling;
      const events = d.act(warned && answer ? answer(d) : undefined);
      const hits = events.filter((e) => e.type === 'damage' && e.side === 'hero');
      // Ha Mira -99: solo il Soffio, che colpisce sempre, può fare danno.
      if (hits.length) return Object.fromEntries(hits.map((e) => [e.view.group!.heroes[e.view.active]!.id, e.type === 'damage' ? [e.amount, e.text] as const : [0, ''] as const]));
    }
    throw new Error('Non ha soffiato');
  }
  const loss = (hits: ReturnType<typeof breath>, id: HeroId) => hits[id]![0];
  it('il Soffio prende tutti: Sigrid di meno, Ludo di più', () => {
    const hits = breath(ALL);
    expect(Object.keys(hits).sort()).toEqual([...ALL].sort());
    const base = loss(hits, 'esau');
    expect(loss(hits, 'axel')).toBe(base);
    expect(Math.abs(loss(hits, 'sigrid') - base * 0.75)).toBeLessThanOrEqual(1);
    expect(Math.abs(loss(hits, 'ludo') - base * 1.5)).toBeLessThanOrEqual(1);
  });
  it('nascondersi o difendersi lo dimezza, e i due effetti non si sommano', () => {
    const bare = breath(ALL);
    const guarded = breath(ALL, () => ({ type: 'guard' }));
    for (const id of ALL) expect(Math.abs(loss(guarded, id) - loss(bare, id) / 2), id).toBeLessThanOrEqual(1);
    expect(guarded['esau']![1]).toContain('In guardia');
    const hidden = breath(ALL, ({ battle, named }) => (battle.hero.id === 'ludo' ? named('Dietro il Muretto') : { type: 'guard' }));
    expect(loss(hidden, 'ludo')).toBe(loss(guarded, 'ludo'));
    expect(hidden['ludo']![1]).toContain('Nascosto');
    const both = breath(ALL, ({ party }) => { party.find(({ id }) => id === 'ludo')!.hidden = true; return { type: 'guard' }; });
    expect(loss(both, 'ludo')).toBe(loss(guarded, 'ludo'));
  });
  it('meno sono in piedi, più fa male a testa', () => {
    const [four, two, one] = [ALL, ['esau', 'axel'], ['esau']].map((ids) => loss(breath(ids as HeroId[]), 'esau')) as [number, number, number];
    expect(two).toBeGreaterThan(four);
    expect(one).toBeGreaterThan(two);
  });

  const remarks = (offended: boolean) => {
    const d = lair(['ludo', 'esau']);
    d.dragon.offended = offended;
    // Tiri fissati dalla mossa: 0,99 è un critico, 0 un disastro.
    for (let round = 0; round < 3; round += 1) for (const action of ['move', 'item', 'guard', 'hide', 'crit', 'fumble'] as const) {
      d.dice.value = action === 'crit' ? 0.99 : action === 'fumble' ? 0 : 0.5;
      while (action === 'hide' && d.battle.hero.id !== 'ludo') d.act({ type: 'guard' });
      d.act(action === 'item' ? { type: 'item', item: 'miele', target: d.battle.active } : action === 'guard' ? { type: 'guard' } : action === 'hide' ? d.named('Dietro il Muretto') : undefined);
    }
    return d.log.map((e) => e.text).filter((t) => t.startsWith('Bandecus: «'));
  };
  it('commenta ogni tipo di scelta una volta sola, e solo da annoiato', () => {
    const expected = Object.values(createFoe('bandecus', DRAGON_LEVEL).remarks);
    expect(expected).toHaveLength(6);
    expect(remarks(false).sort()).toEqual(expected.map((text) => `Bandecus: «${text}»`).sort());
    expect(remarks(true)).toEqual([]);
  });
});

describe('bilanciamento di Bandecus', () => {
  const rate = (level: number) => groupRate('bandecus', DRAGON_LEVEL, level, true, dragonslayer, createRng(3), 1000, 2);
  // Con oggetti personali, due infusi e gioco attento: le fasce di docs/archivio/ultima-pagina/ROADMAP.md, 4.F.
  it.each([[10, 0, 0.6], [11, 0.75, 0.88], [12, 0.88, 0.96]])('livello %i: vittorie tra %f e %f', (level, low, high) => {
    const { rate: won, rounds, standing } = rate(level);
    console.log(`Bandecus, gruppo a ${level}: ${(won * 100).toFixed(1)}%, ${rounds.toFixed(1)} giri, ${standing.toFixed(1)} in piedi`);
    expect.soft(won).toBeGreaterThanOrEqual(low);
    expect.soft(won).toBeLessThanOrEqual(high);
    if (level > 10) { expect.soft(rounds).toBeGreaterThanOrEqual(7); expect.soft(rounds).toBeLessThanOrEqual(11); }
  }, 30000);
  it('giocare con attenzione conviene rispetto ad attaccare e basta', () => {
    const lazy = groupRate('bandecus', DRAGON_LEVEL, 11, true, bossFirst, createRng(3), 1000).rate;
    expect(rate(11).rate).toBeGreaterThan(lazy + 0.08);
  }, 30000);
});

/** Il gruppo dopo i tre capi, senza allenarsi oltre: quanti livelli ha e quanto riprova. */
describe('arrivo alla torre', () => {
  it('il gruppo della partita normale sa dove si trova', () => {
    const rng = createRng(11);
    let levels = 0; let won = 0; const runs = 200;
    for (let i = 0; i < runs; i += 1) {
      const party: HeroState[] = grow(i, true, 2, rng);
      party.forEach(arm);
      ([['cocciniglia', 6], ['broumotto', 8], ['gramigna', 10]] as const).forEach(([boss, level]) => { party.forEach(restore); brawl(party, boss, level, rng, bossFirst); });
      party.forEach(restore);
      levels += party.reduce((sum, { level }) => sum + level, 0) / 4 / runs;
      won += +brawl(party, 'bandecus', DRAGON_LEVEL, rng, dragonslayer, { coins: 0, items: { infuso: 2, miele: 0 } }).won / runs;
    }
    console.log(`Arrivo alla torre: livello medio ${levels.toFixed(1)}, prima volta ${(won * 100).toFixed(0)}%`);
    expect(levels).toBeGreaterThanOrEqual(9);
  }, 30000);
});
