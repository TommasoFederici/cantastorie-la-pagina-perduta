import type { HeroId } from '../data/heroes';
import { HERO_COMBAT, RELICS } from '../data/heroCombat';
import { HEROES } from '../data/heroes';
import type { Fighter } from './fighter';

/** Vestiti che cambiano solo l'aspetto. */
export type OutfitId = 'fantino';
export interface HeroState extends Fighter {
  id: HeroId; xp: number;
  /** Ha ritrovato il suo oggetto personale. */
  armed: boolean;
  /** Cosa indossa al posto dei vestiti di sempre. */
  outfit?: OutfitId;
}

export const START_LEVEL = 3;
export const MAX_LEVEL = 12;
const MOVE_LEVELS = [1, 1, 5, 9];
export const xpToNext = (level: number): number => level * 40;

function statsAt(id: HeroId, level: number, armed: boolean) {
  const base = HERO_COMBAT[id];
  const relic = armed ? RELICS[id] : undefined;
  const g = level - START_LEVEL;
  const moves = base.moves.filter((_, index) => level >= MOVE_LEVELS[index]!);
  return {
    maxHp: base.hp + 5 * g,
    aim: base.aim + Math.floor(g / 3) + (relic?.aim ?? 0),
    power: base.power + Math.floor(g / 2) + (relic?.power ?? 0),
    defense: base.defense + Math.floor(g / 3),
    maxFatigue: base.maxFatigue + Math.floor(g / 2),
    moves: relic ? moves.map(relic.improve) : moves,
  };
}

export function createHero(id: HeroId, level = START_LEVEL, armed = false): HeroState {
  const base = HERO_COMBAT[id];
  const stats = statsAt(id, level, armed);
  return {
    id, name: HEROES.find((hero) => hero.id === id)!.name, level, essence: base.essence, passive: base.passive, speed: base.speed,
    ...stats, hp: stats.maxHp, fatigue: 0, xp: 0, armed,
    status: undefined, scared: 0, hidden: false, fury: undefined, powerDown: undefined, defenseDown: undefined,
  };
}

/** Restituisce all'eroe il suo oggetto personale. */
export function arm(hero: HeroState): void {
  hero.armed = true;
  Object.assign(hero, statsAt(hero.id, hero.level, true));
}

/** Glielo toglie: PF e Fatica restano, entro il massimo. */
export function disarm(hero: HeroState): void {
  hero.armed = false;
  Object.assign(hero, statsAt(hero.id, hero.level, false));
  hero.hp = Math.min(hero.hp, hero.maxHp);
  hero.fatigue = Math.min(hero.fatigue, hero.maxFatigue);
}

/** Assegna esperienza e restituisce i messaggi di crescita. */
export function gainXp(hero: HeroState, amount: number): string[] {
  const messages: string[] = [];
  if (hero.level >= MAX_LEVEL) return messages;
  hero.xp += amount;
  while (hero.level < MAX_LEVEL && hero.xp >= xpToNext(hero.level)) {
    hero.xp -= xpToNext(hero.level);
    const known = hero.moves.length;
    const next = statsAt(hero.id, hero.level + 1, hero.armed);
    hero.level += 1;
    // Crescere non rialza chi è KO.
    if (hero.hp > 0) hero.hp += next.maxHp - hero.maxHp;
    Object.assign(hero, next);
    messages.push(`${hero.name} sale al livello ${hero.level}!`);
    for (const move of hero.moves.slice(known)) messages.push(`${hero.name} impara ${move.name}!`);
  }
  if (hero.level >= MAX_LEVEL) hero.xp = 0;
  return messages;
}
