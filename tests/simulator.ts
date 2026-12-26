import { Battle, type Action, type Bag } from '../src/core/battle';
import { effectiveness, restore } from '../src/core/fighter';
import { createHero, type HeroState } from '../src/core/heroState';
import type { Rng } from '../src/core/rng';
import { createFoe, creaturesIn, type Enemy, type FoeId } from '../src/data/creatures';
import { HEROES, type HeroId } from '../src/data/heroes';
import { pickGroup } from '../src/core/encounters';
import { ZONES } from '../src/data/zones';
import { GUARDIAN_EDGE, VILLAGE_POSTS, RELIC_SPOTS } from '../src/data/village';
import { CULTIST_POSTS } from '../src/data/camp';

export type Policy = (battle: Battle) => Action;

function bestMove(battle: Battle): Action {
  let best = 0; let score = -1;
  battle.hero.moves.forEach((move, index) => {
    if (!move.dice || battle.hero.fatigue + move.cost > battle.hero.maxFatigue) return;
    const value = (move.dice[0] * (move.dice[1] + 1) / 2 + battle.hero.power) * effectiveness(move.essence, battle.enemy.essence);
    if (value > score) { score = value; best = index; }
  });
  return { type: 'move', index: best };
}
/**
 * Quando a Ludo conviene Dove Fa Male: il nemico regge ancora un po', e la Fatica basta anche per nascondersi e per
 * Colpo Basso. Con `free` la mossa scelta sarebbe quella gratuita: allora basta la Fatica che avanza.
 */
export function worthExposing(hero: HeroState, foe: Enemy, free = false): boolean {
  const cost = (name: string) => hero.moves.find((move) => move.name === name)?.cost;
  const [aim, hide, blow] = [cost('Dove Fa Male'), cost('Dietro il Muretto'), cost('Colpo Basso')];
  if (aim === undefined || hero.hidden || foe.exposed || foe.hp <= 25) return false;
  const later = free ? 0 : blow === undefined ? Infinity : hide! + blow;
  return hero.fatigue + aim + later <= hero.maxFatigue;
}
/** Attacca sempre con la mossa più forte e non cambia mai di sua volontà. */
export const plain: Policy = (battle) => (battle.phase === 'replace' ? { type: 'switch', index: battle.party.findIndex((h) => h.hp > 0) } : bestMove(battle));

/** Usa ciò che il gioco insegna: essenze, fuoco sui rovi, cambio o nascondiglio prima del soffio, infusi. */
export const clever: Policy = (battle) => {
  const { hero, enemy, party } = battle;
  const ready = party.map((h, index) => ({ h, index })).filter(({ h, index }) => h.hp > 0 && index !== battle.active);
  const factor = (h: HeroState) => effectiveness(h.essence, enemy.essence) - effectiveness(enemy.essence, h.essence) * 0.6 + (h.hp / h.maxHp) * 0.5;
  const strongest = [...ready].sort((a, b) => factor(b.h) - factor(a.h))[0];
  if (battle.phase === 'replace') return { type: 'switch', index: strongest!.index };
  const can = (index: number) => battle.refusal({ type: 'switch', index }) === undefined;
  const named = (id: HeroId) => ready.find(({ h, index }) => h.id === id && can(index));
  const move = (name: string): Action | undefined => { const index = hero.moves.findIndex((m) => m.name === name); return index >= 0 && hero.fatigue + hero.moves[index]!.cost <= hero.maxFatigue ? { type: 'move', index } : undefined; };
  if (enemy.inhaling && !hero.hidden && hero.id !== 'sigrid') {
    const hide = move('Dietro il Muretto');
    if (hide && hero.speed > enemy.speed) return hide;
    const shield = named('sigrid');
    if (shield && shield.h.hp > 25) return { type: 'switch', index: shield.index };
  }
  if (hero.hp < hero.maxHp * 0.35 && battle.refusal({ type: 'item', item: 'infuso' }) === undefined) return { type: 'item', item: 'infuso' };
  if (enemy.rooted) {
    const burn = move('Vortice di Brace');
    if (burn) return burn;
    const axel = named('axel');
    if (axel && axel.h.maxFatigue - axel.h.fatigue >= 2 && hero.id !== 'axel') return { type: 'switch', index: axel.index };
  }
  if (strongest && can(strongest.index) && effectiveness(hero.essence, enemy.essence) < 1 && effectiveness(strongest.h.essence, enemy.essence) > 1) return { type: 'switch', index: strongest.index };
  const combo = (name: string, when: boolean) => (when ? move(name) : undefined);
  const long = enemy.hp > 25;
  const best = bestMove(battle);
  const free = best.type === 'move' && !hero.moves[best.index]!.cost;
  return combo('Colpo Basso', hero.hidden) ?? combo('Dove Fa Male', worthExposing(hero, enemy)) ?? combo('Dietro il Muretto', long && !hero.hidden)
    ?? combo('Sangue di Drago', enemy.status?.kind === 'inFiamme') ?? combo('Vortice di Brace', long && !enemy.status)
    ?? combo('Quello Dietro di Me', enemy.scared > 0 && long) ?? combo("Mano dall'Altrove", long && !enemy.scared) ?? combo('Patto Scomodo', enemy.scared > 0)
    ?? combo('Grido alle Stelle', enemy.hp > 60 && !hero.fury) ?? combo('Dove Fa Male', worthExposing(hero, enemy, free)) ?? best;
};

export function fight(party: HeroState[], foe: FoeId, level: number, rng: Rng, policy: Policy, bag: Bag = { coins: 0, items: { infuso: 0, miele: 0 } }) {
  const battle = new Battle(party, createFoe(foe, level), bag, rng);
  let turns = 0;
  while (battle.phase === 'choose' || battle.phase === 'replace') {
    battle.act(policy(battle));
    if (++turns > 500) throw new Error('Battaglia infinita');
  }
  return { won: battle.phase === 'won', turns, standing: party.filter((h) => h.hp > 0).length };
}

export const orderedParty = (lead: number, level: number, armed: boolean): HeroState[] => {
  const first = HEROES[lead % HEROES.length]!;
  return [first, ...HEROES.filter((hero) => hero !== first)].map(({ id }) => createHero(id, level, armed));
};

/** Quota di vittorie del gruppo intero, a turno con ogni eroe in testa. */
export function winRate(foe: FoeId, level: number, partyLevel: number, armed: boolean, policy: Policy, rng: Rng, runs = 800, infusi = 0) {
  let won = 0; let turns = 0; let standing = 0;
  for (let i = 0; i < runs; i += 1) {
    const result = fight(orderedParty(i, partyLevel, armed), foe, level, rng, policy, { coins: 0, items: { infuso: infusi, miele: 0 } });
    won += +result.won; turns += result.turns; standing += result.standing;
  }
  return { rate: won / runs, turns: turns / runs, standing: standing / runs };
}

/**
 * Livelli del gruppo lungo la partita: prologo, guardie, custodi e alcuni incontri nell'erba per zona,
 * con cure tra uno scontro e l'altro. Entra per primo un eroe diverso a ogni scontro.
 */
export function grow(lead: number, grass: number, rng: Rng): HeroState[] {
  const party = orderedParty(lead, 3, false).slice(0, 1);
  let fights = 0;
  const meet = (foe: FoeId, level: number) => {
    // Chi perde si cura e riprova: qui conta solo l'esperienza.
    for (let tries = 0; tries < 20; tries += 1) {
      party.forEach(restore);
      const first = fights % party.length;
      fights += 1;
      const order = [...party.slice(first), ...party.slice(0, first)];
      if (fight(order, foe, level, rng, plain).won) return;
    }
  };
  const wander = (zoneId: string) => {
    const zone = ZONES.find(({ id }) => id === zoneId)!;
    for (let i = 0; i < grass; i += 1) {
      const ids = creaturesIn(pickGroup(zone.encounters!, rng)!);
      meet(ids[Math.floor(rng() * ids.length)]!, zone.levels[0] + Math.floor(rng() * (zone.levels[1] - zone.levels[0] + 1)));
    }
  };
  const others = HEROES.filter(({ id }) => id !== party[0]!.id);
  for (const post of CULTIST_POSTS) {
    meet(post.foe, post.level);
    if (['novizio', 'balestriere', 'predicatore'].includes(post.id)) { const hero = createHero(others.shift()!.id, party[0]!.level); hero.xp = party[0]!.xp; party.push(hero); }
  }
  wander('campo');
  for (const zone of ['piazza', 'frutteto', 'tintorie', 'mulino', 'cimitero']) wander(zone);
  for (const { foe, level, relic } of VILLAGE_POSTS) meet(foe, relic ? party[0]!.level + GUARDIAN_EDGE : level);
  for (const { guardian } of Object.values(RELIC_SPOTS)) if (guardian) meet(guardian.foe, party[0]!.level + GUARDIAN_EDGE);
  party.forEach(restore);
  return party;
}
