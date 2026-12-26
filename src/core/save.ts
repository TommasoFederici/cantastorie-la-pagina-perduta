import { BOSS_IDS, type BossFates, type BossId } from '../data/bosses';
import { HEROES, type HeroId } from '../data/heroes';
import { ITEM_IDS, type Bag, type Items } from './battle';
import { BREW_IDS } from './brews';
import type { Cell, Direction } from './grid';
import { createHero, growTo, MAX_LEVEL, xpToNext, type HeroState, type OutfitId } from './heroState';
import type { Session, Stash } from './session';

/**
 * Da aumentare quando cambia il formato.
 * 1: fino alla tappa 4, senza capi né registro. Si legge ancora: ciò che manca non è ancora successo.
 * 2: fino alla mappa unica. Mancano `map` e `respawnMap`, e chi era dentro un edificio va portato fuori.
 * 3: fino al livello unico. Ogni eroe aveva il suo livello e la sua esperienza.
 */
export const SAVE_VERSION = 4;
/** La mappa esterna, l'unica fino alla versione 2. */
export const WORLD = 'mondo';
/** L'interno della torre di Bandecus. */
const TOWER = 'torre';

export interface SavedGame {
  session: Session;
  /** `MapDef.id` di dove ci si trova. */
  map: string;
  at: Cell; facing: Direction;
  /** Dove ci si risveglia dopo una sconfitta. */
  respawnMap: string;
  respawn: Cell;
  /** Millisecondi, come Date.now(). */
  savedAt: number;
  /** Si è già arrivati a un finale: si riparte da davanti a Bandecus. Manca se la partita non è finita. */
  finished?: true;
}

export function encodeSave({ session, map, at, facing, respawnMap, respawn, savedAt, finished }: SavedGame): string {
  const dressed = session.party.filter(({ outfit }) => outfit).map(({ id, outfit }) => [id, outfit]);
  const { level, xp } = session.party[0]!;
  return JSON.stringify({
    version: SAVE_VERSION, savedAt, map, at, facing, respawnMap, respawn, level, xp, ...(finished && { finished }),
    // Statistiche e mosse si ricavano dal livello: così seguono le regole aggiornate.
    party: session.party.map(({ id, hp, fatigue, armed, status }) => ({ id, hp, fatigue, armed, poisoned: status?.kind === 'avvelenato' })),
    bag: session.bag, captives: session.captives, metOrtica: session.metOrtica,
    bosses: session.bosses, ledger: session.ledger, boon: session.boon, line: session.line, stash: session.stash,
    ...(dressed.length > 0 && { outfit: Object.fromEntries(dressed) }),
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

const mapName = (value: unknown): string => { if (typeof value !== 'string' || !value) throw new BadSave(); return value; };
const OUTFITS: readonly OutfitId[] = ['fantino'];
function outfits(value: unknown): Partial<Record<HeroId, OutfitId>> {
  return Object.fromEntries(Object.entries(object(value)).map(([id, name]) => {
    const outfit = OUTFITS.find((known) => known === name);
    if (!outfit) throw new BadSave();
    return [heroId(id), outfit];
  }));
}
function bagOf(value: unknown): Bag {
  const bag = object(value); const items = object(bag.items);
  // Mancano nei salvataggi più vecchi.
  const brews = bag.brews === undefined ? undefined : counts(bag.brews);
  // Infuso e miele ci sono sempre, gli altri solo se si sono avuti.
  const kept = ITEM_IDS.filter((id) => id === 'infuso' || id === 'miele' || items[id] !== undefined);
  return { coins: whole(bag.coins, 0), items: Object.fromEntries(kept.map((id) => [id, whole(items[id], 0)])) as Items,
    ...(brews && { brews: Object.fromEntries(BREW_IDS.filter((id) => brews[id]).map((id) => [id, brews[id]!])) }) };
}
function stashOf(value: unknown): Stash { const { bag, armed } = object(value); return { bag: bagOf(bag), armed: list(armed).map(heroId) }; }

/** Un edificio della mappa unica: chi era dentro si ritrova in `out`. Estremi compresi. `always`: un luogo sparito dalla mappa esterna, che vale anche per i salvataggi della versione 3. */
export interface Footprint { always?: boolean; area: readonly [x1: number, y1: number, x2: number, y2: number]; out: Cell; /** Dove ci si risveglia ora, se era il punto di ritorno. */ rest?: { map: string; cell: Cell } }
const footprintAt = (at: Cell, buildings: readonly Footprint[]) => buildings.find(({ area: [x1, y1, x2, y2] }) => at.x >= x1 && at.x <= x2 && at.y >= y1 && at.y <= y2);
/** Porta fuori chi ha salvato quando gli interni stavano sulla mappa esterna. */
export const stepOutside = (at: Cell, buildings: readonly Footprint[]): Cell => footprintAt(at, buildings)?.out ?? at;

interface Growth { level: number; xp: number }
/** Punti che servivano per salire quando ogni eroe aveva il suo livello. */
const FORMER_XP = 40;
/** `cost`: punti che servivano per salire, per ogni livello. */
function growth(value: Json, cost?: number): Growth {
  const level = whole(value.level, 1, MAX_LEVEL);
  return { level, xp: whole(value.xp, 0, (cost ? level * cost : xpToNext(level)) - 1) };
}
/** Il gruppo prende il livello di chi era più avanti, con la stessa quota verso il prossimo: nessuno torna indietro. */
function shared(party: readonly Growth[]): Growth {
  const { level, xp } = party.reduce((best, other) => (other.level > best.level || (other.level === best.level && other.xp > best.xp) ? other : best));
  return { level, xp: Math.floor((xp * xpToNext(level)) / (level * FORMER_XP)) };
}
function hero(value: unknown, group?: Growth): HeroState {
  const saved = object(value);
  const { level, xp } = group ?? growth(saved, FORMER_XP);
  const state = createHero(heroId(saved.id), level, saved.armed === true);
  state.xp = xp;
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
export function decodeSave(text: string, buildings: readonly Footprint[] = []): SavedGame | undefined {
  try {
    const data = object(JSON.parse(text));
    if (data.version !== SAVE_VERSION && data.version !== 3 && data.version !== 2 && data.version !== 1) return undefined;
    const old = data.version === 1;
    const single = old || data.version === 2;
    const group = data.version === SAVE_VERSION ? growth(data) : undefined;
    const party = list(data.party).map((entry) => hero(entry, group));
    if (!group && party.length) {
      const { level, xp } = shared(party);
      for (const member of party) { growTo(member, level); member.xp = xp; }
    }
    const captives = list(data.captives).map(heroId);
    const everyone = new Set([...party.map(({ id }) => id), ...captives]);
    if (everyone.size !== HEROES.length || party.length + captives.length !== HEROES.length || !party.some(({ hp }) => hp > 0)) return undefined;
    // Solo se chi guida è a terra. Deve contenere gli stessi eroi della squadra.
    const line = data.line === undefined ? undefined : list(data.line).map(heroId);
    if (line && (line.length !== party.length || party.some(({ id }) => !line.includes(id)))) return undefined;
    const dress = data.outfit === undefined ? {} : outfits(data.outfit);
    for (const hero of party) { const outfit = dress[hero.id]; if (outfit) hero.outfit = outfit; }
    const map = single ? WORLD : mapName(data.map);
    const respawnMap = single ? WORLD : mapName(data.respawnMap);
    const gone = single ? buildings : buildings.filter(({ always }) => always);
    const place = (value: unknown, on: string) => (on === WORLD ? stepOutside(cell(value), gone) : cell(value));
    const opened = new Set([...strings(data.opened)].map(doorNow));
    // Prima del sentiero si entrava nella torre anche senza la pagina: ora non si può, e Bandecus parlerebbe di una pagina che non c'è.
    const early = map === TOWER && !opened.has('ultima-pagina') ? gone.find(({ always }) => always) : undefined;
    const rest = single ? footprintAt(cell(data.respawn), buildings)?.rest : undefined;
    return {
      session: {
        party, captives, metOrtica: data.metOrtica === true,
        bosses: old ? {} : bosses(data.bosses), ledger: !old && data.ledger === true, ...(data.boon !== undefined && { boon: heroId(data.boon) }), ...(line && { line }),
        bag: bagOf(data.bag), ...(data.stash !== undefined && { stash: stashOf(data.stash) }),
        defeated: strings(data.defeated), opened, looted: strings(data.looted),
      },
      map: early ? WORLD : map, at: early?.out ?? place(data.at, map), facing: direction(data.facing),
      respawnMap: rest?.map ?? respawnMap, respawn: rest?.cell ?? place(data.respawn, respawnMap), savedAt: whole(data.savedAt, 0),
      ...(data.finished === true && { finished: true as const }),
    };
  } catch (error) {
    if (error instanceof BadSave || error instanceof SyntaxError) return undefined;
    throw error;
  }
}
