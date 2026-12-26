import type { HeroId } from '../data/heroes';
import type { Loot, Rune } from '../data/village';
import { BREW_IDS, type BrewId } from './brews';
import type { Bag, ItemId } from './battle';
import type { Check } from './finale';
import type { HeroState } from './heroState';
import type { Rng } from './rng';
import type { Session } from './session';

/** Prove di d20 fuori dalla battaglia. Chi è portato aggiunge la sua Mira, gli altri tirano senza bonus. */
export type Skill = 'scassinare' | 'abbattere' | 'investigare' | 'decifrare' | 'sorprendere' | 'borseggiare';
export const SPECIALIST: Record<Skill, HeroId> = { scassinare: 'ludo', abbattere: 'sigrid', investigare: 'esau', decifrare: 'axel', sorprendere: 'ludo', borseggiare: 'ludo' };
export const SEARCH_TARGET = 10;
/** Risultato del dado, senza bonus, da cui si trova una pozione rara. */
export const RARE_FROM = 19;
const HURT = { door: 4, trap: 8, rune: 8 };

/** Prova chi è portato, se è in piedi; altrimenti il primo che lo è. */
export function doer(party: readonly HeroState[], skill: Skill): { hero: HeroState; bonus: number } {
  const expert = party.find((hero) => hero.id === SPECIALIST[skill] && hero.hp > 0);
  return expert ? { hero: expert, bonus: expert.aim } : { hero: party.find((hero) => hero.hp > 0)!, bonus: 0 };
}

export interface Attempt extends Check { hero: HeroState }
export function attempt(party: readonly HeroState[], skill: Skill, target: number, rng: Rng): Attempt {
  const { hero, bonus } = doer(party, skill);
  const die = roll(rng, 20);
  return { hero, die, bonus, target, success: die === 20 || (die !== 1 && die + bonus >= target) };
}

const roll = (rng: Rng, sides: number): number => 1 + Math.floor(rng() * sides);
/** Ferisce fuori dalla battaglia, senza mai mandare KO. Restituisce i PF persi. */
export function bruise(hero: HeroState, rng: Rng, kind: keyof typeof HURT): number {
  const lost = Math.min(hero.hp - 1, roll(rng, HURT[kind]));
  hero.hp -= lost;
  return lost;
}

// --- Porte chiuse ---

// Restano tra i passaggi aperti, che si salvano già.
const FORCED = '-sfondata';
const JAMMED = '-bloccata';
/** Una serratura si scassina una volta sola: se va male si blocca. */
export const jam = ({ opened }: Session, door: string): void => { opened.add(door + JAMMED); };
export const jammed = ({ opened }: Session, door: string): boolean => opened.has(door + JAMMED);
export function openLock(session: Session, door: string, forced: boolean): void {
  session.opened.add(door);
  if (forced) session.opened.add(door + FORCED);
}
export const wasForced = ({ opened }: Session, door: string): boolean => opened.has(door + FORCED);

// --- Casse e scaffali ---

export interface Gains { coins: number; items: Partial<Record<ItemId, number>>; brew?: BrewId }
export type SearchResult = 'ragno' | 'trappola' | 'poco' | 'bottino' | 'raro';

/** Toglie un oggetto: ciò che si rompe sfondando la porta. */
export function breakOne(loot: Loot): Loot {
  const items = { ...loot.items };
  const fragile = (Object.keys(items) as ItemId[]).find((id) => items[id]! > 0);
  if (fragile) items[fragile]! -= 1;
  return { ...loot, items };
}

/** Fruga un posto e mette in borsa ciò che si trova. */
export function search(session: Session, spot: string, loot: Loot, rng: Rng): { check: Attempt; result: SearchResult; gains: Gains } {
  const check = attempt(session.party, 'investigare', SEARCH_TARGET, rng);
  session.looted.add(spot);
  const { die, success } = check;
  const result: SearchResult = die === 1 ? (rng() < 0.5 ? 'ragno' : 'trappola') : die >= RARE_FROM ? 'raro' : success ? 'bottino' : 'poco';
  const gains: Gains = { coins: 0, items: {} };
  if (result === 'poco') gains.coins = 1 + roll(rng, 4);
  if (result === 'bottino' || result === 'raro') { gains.coins = loot.coins ?? 0; gains.items = { ...loot.items }; }
  if (result === 'raro') gains.brew = BREW_IDS[Math.floor(rng() * BREW_IDS.length)]!;
  collect(session.bag, gains);
  return { check, result, gains };
}
// --- Rune ---

/** Una prova sola per pietra. Se riesce toglie la Fatica a chi è in piedi e lascia il suo dono; un 20 aggiunge una pozione rara. */
export function decipher(session: Session, spot: string, rune: Rune, rng: Rng): { check: Attempt; gains: Gains } {
  const check = attempt(session.party, 'decifrare', rune.target, rng);
  session.looted.add(spot);
  const gains: Gains = { coins: 0, items: {} };
  if (check.success) {
    for (const hero of session.party) if (hero.hp > 0) hero.fatigue = 0;
    gains.coins = rune.coins ?? 0;
    const brew = rune.brew ?? (check.die === 20 ? BREW_IDS[Math.floor(rng() * BREW_IDS.length)] : undefined);
    if (brew) gains.brew = brew;
    collect(session.bag, gains);
  }
  return { check, gains };
}

// --- Guardie prese alle spalle ---

/** Più la guardia è esperta, più è attenta. */
export const stealthTarget = (level: number): number => 9 + level;
const EMPTIED = '-borseggiato';
const KEY = '-chiave';
export const emptied = ({ opened }: Session, guard: string): boolean => opened.has(guard + EMPTIED);
/** Svuota le tasche a una guardia: la chiave della casa, se ne custodisce una ancora chiusa, altrimenti qualche moneta. */
export function pickPocket(session: Session, guard: string, house: string | undefined, rng: Rng): number {
  session.opened.add(guard + EMPTIED);
  if (house && !session.opened.has(house)) { session.opened.add(house + KEY); return 0; }
  const coins = 2 + roll(rng, 6);
  session.bag.coins += coins;
  return coins;
}
export const hasKey = ({ opened, defeated }: Session, { id, keeper }: { id: string; keeper: string }): boolean => defeated.has(keeper) || opened.has(id + KEY);

function collect(bag: Bag, { coins, items, brew }: Gains): void {
  bag.coins += coins;
  for (const [item, count] of Object.entries(items) as [ItemId, number][]) bag.items[item] = (bag.items[item] ?? 0) + count;
  if (brew) bag.brews = { ...bag.brews, [brew]: (bag.brews?.[brew] ?? 0) + 1 };
}
