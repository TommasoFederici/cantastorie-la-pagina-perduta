import { BOSS_IDS, type BossFates, type BossId } from '../data/bosses';
import { HEROES, type HeroId } from '../data/heroes';
import { ITEMS, type ItemId } from './battle';
import { BREW_IDS } from './brews';
import type { Cell, Direction } from './grid';
import { createHero, MAX_LEVEL, xpToNext, type HeroState } from './heroState';
import type { Session } from './session';

/**
 * Da aumentare quando cambia il formato.
 * 1: fino alla tappa 4, senza capi né registro. Si legge ancora: ciò che manca non è ancora successo.
 */
export const SAVE_VERSION = 2;

export interface SavedGame {
  session: Session;
  at: Cell; facing: Direction;
  /** Dove ci si risveglia dopo una sconfitta. */
  respawn: Cell;
  /** Millisecondi, come Date.now(). */
  savedAt: number;
}

export function encodeSave({ session, at, facing, respawn, savedAt }: SavedGame): string {
  return JSON.stringify({
    version: SAVE_VERSION, savedAt, at, facing, respawn,
    // Statistiche e mosse si ricavano dal livello: così seguono le regole aggiornate.
    party: session.party.map(({ id, level, xp, hp, fatigue, armed, status }) => ({ id, level, xp, hp, fatigue, armed, poisoned: status?.kind === 'avvelenato' })),
    bag: session.bag, captives: session.captives, metOrtica: session.metOrtica,
    bosses: session.bosses, ledger: session.ledger, boon: session.boon, line: session.line,
    defeated: [...session.defeated], opened: [...session.opened], looted: [...session.looted],
  });
}

type Json = Record<string, unknown>;
class BadSave extends Error {}
const object = (value: unknown): Json => { if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new BadSave(); return value as Json; };
const list = (value: unknown): unknown[] => { if (!Array.isArray(value)) throw new BadSave(); return value; };
const whole = (value: unknown, min: number, max = Number.MAX_SAFE_INTEGER): number => {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min) throw new BadSave();
  return Math.min(value, max);
};
const counts = (value: unknown): Record<string, number> => Object.fromEntries(Object.entries(object(value)).map(([key, count]) => [key, whole(count, 0)]));
const strings = (value: unknown): Set<string> => new Set(list(value).map((entry) => { if (typeof entry !== 'string') throw new BadSave(); return entry; }));
const heroId = (value: unknown): HeroId => { const hero = HEROES.find(({ id }) => id === value); if (!hero) throw new BadSave(); return hero.id; };
const cell = (value: unknown): Cell => { const { x, y } = object(value); return { x: whole(x, 0), y: whole(y, 0) }; };
const direction = (value: unknown): Direction => { if (value !== 'up' && value !== 'down' && value !== 'left' && value !== 'right') throw new BadSave(); return value; };

function hero(value: unknown): HeroState {
  const saved = object(value);
  const state = createHero(heroId(saved.id), whole(saved.level, 1, MAX_LEVEL), saved.armed === true);
  state.xp = whole(saved.xp, 0, xpToNext(state.level) - 1);
  state.hp = whole(saved.hp, 0, state.maxHp);
  // Prima della Fatica si salvava il Fiato rimasto.
  state.fatigue = saved.fatigue === undefined ? state.maxFatigue - whole(saved.breath, 0, state.maxFatigue) : whole(saved.fatigue, 0, state.maxFatigue);
  if (saved.poisoned === true) state.status = { kind: 'avvelenato', turns: Infinity };
  return state;
}

/** Capi sostituiti: la loro sorte e la loro porta passano a chi ne ha preso il posto. */
const FORMER: Partial<Record<BossId, string>> = { cocciniglia: 'indaco', broumotto: 'contabile' };
const doorNow = (id: string): string => { const heir = BOSS_IDS.find((boss) => id === `porta-${FORMER[boss]}`); return heir ? `porta-${heir}` : id; };

function bosses(value: unknown): BossFates {
  const saved = object(value);
  const fates: BossFates = {};
  for (const id of BOSS_IDS) {
    const former = FORMER[id];
    const fate = former && !(id in saved) ? saved[former] : saved[id];
    if (fate === undefined) continue;
    if (fate !== 'spared' && fate !== 'banished') throw new BadSave();
    fates[id] = fate;
  }
  return fates;
}

/** undefined se il testo è rovinato o di un'altra versione. */
export function decodeSave(text: string): SavedGame | undefined {
  try {
    const data = object(JSON.parse(text));
    if (data.version !== SAVE_VERSION && data.version !== 1) return undefined;
    const old = data.version === 1;
    const party = list(data.party).map(hero);
    const captives = list(data.captives).map(heroId);
    const everyone = new Set([...party.map(({ id }) => id), ...captives]);
    if (everyone.size !== HEROES.length || party.length + captives.length !== HEROES.length || !party.some(({ hp }) => hp > 0)) return undefined;
    // Solo se chi guida è a terra. Deve contenere gli stessi eroi della squadra.
    const line = data.line === undefined ? undefined : list(data.line).map(heroId);
    if (line && (line.length !== party.length || party.some(({ id }) => !line.includes(id)))) return undefined;
    const bag = object(data.bag); const items = object(bag.items);
    // Mancano nei salvataggi più vecchi.
    const brews = bag.brews === undefined ? undefined : counts(bag.brews);
    return {
      session: {
        party, captives, metOrtica: data.metOrtica === true,
        bosses: old ? {} : bosses(data.bosses), ledger: !old && data.ledger === true, ...(data.boon !== undefined && { boon: heroId(data.boon) }), ...(line && { line }),
        bag: { coins: whole(bag.coins, 0), items: Object.fromEntries((Object.keys(ITEMS) as ItemId[]).map((id) => [id, whole(items[id], 0)])) as Record<ItemId, number>,
          ...(brews && { brews: Object.fromEntries(BREW_IDS.filter((id) => brews[id]).map((id) => [id, brews[id]!])) }) },
        defeated: strings(data.defeated), opened: new Set([...strings(data.opened)].map(doorNow)), looted: strings(data.looted),
      },
      at: cell(data.at), facing: direction(data.facing), respawn: cell(data.respawn), savedAt: whole(data.savedAt, 0),
    };
  } catch (error) {
    if (error instanceof BadSave || error instanceof SyntaxError) return undefined;
    throw error;
  }
}
