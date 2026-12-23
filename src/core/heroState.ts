import type { HeroId } from '../data/heroes';
import { HERO_COMBAT } from '../data/heroCombat';
import { HEROES } from '../data/heroes';
import type { Fighter } from './fighter';

export interface HeroState extends Fighter { id: HeroId; xp: number }

export const START_LEVEL = 3;
export const MAX_LEVEL = 12;
const MOVE_LEVELS = [1, 1, 5, 9];
export const xpToNext = (level: number): number => level * 20;

function statsAt(id: HeroId, level: number) {
  const base = HERO_COMBAT[id];
  const g = level - START_LEVEL;
  return {
    maxHp: base.hp + 5 * g,
    aim: base.aim + Math.floor(g / 3),
    power: base.power + Math.floor(g / 2),
    defense: base.defense + Math.floor(g / 3),
    maxBreath: base.breath + Math.floor(g / 2),
    moves: base.moves.filter((_, index) => level >= MOVE_LEVELS[index]!),
  };
}

export function createHero(id: HeroId, level = START_LEVEL): HeroState {
  const base = HERO_COMBAT[id];
  const stats = statsAt(id, level);
  return {
    id, name: HEROES.find((hero) => hero.id === id)!.name, level, essence: base.essence, speed: base.speed,
    ...stats, hp: stats.maxHp, breath: stats.maxBreath, xp: 0,
    status: undefined, hidden: false, powerUp: undefined, defenseDown: undefined,
  };
}

/** Assegna esperienza e restituisce i messaggi di crescita. */
export function gainXp(hero: HeroState, amount: number): string[] {
  const messages: string[] = [];
  if (hero.level >= MAX_LEVEL) return messages;
  hero.xp += amount;
  while (hero.level < MAX_LEVEL && hero.xp >= xpToNext(hero.level)) {
    hero.xp -= xpToNext(hero.level);
    const known = hero.moves.length;
    const next = statsAt(hero.id, hero.level + 1);
    hero.level += 1;
    hero.hp += next.maxHp - hero.maxHp;
    hero.breath += next.maxBreath - hero.maxBreath;
    Object.assign(hero, next);
    messages.push(`${hero.name} sale al livello ${hero.level}!`);
    for (const move of hero.moves.slice(known)) messages.push(`${hero.name} impara ${move.name}!`);
  }
  if (hero.level >= MAX_LEVEL) hero.xp = 0;
  return messages;
}
