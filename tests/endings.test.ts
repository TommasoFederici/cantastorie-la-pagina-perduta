import { describe, expect, it } from 'vitest';
import { drawEndings } from '../src/art/backdrops';
import type { Phase } from '../src/core/battle';
import { createSession, freeCaptive, type Session } from '../src/core/session';
import { READERS, TALES, taleLines, TITLES, type Outcome, type Variant } from '../src/data/finale';
import { HEROES, type HeroId } from '../src/data/heroes';
import { OFFERS } from '../src/data/parley/treat';
import { TRICKS } from '../src/data/parley/trick';
import type { FightOptions, MapContext } from '../src/scenes/map/context';
import { DRAGON_TALK } from '../src/scenes/map/dragon';

type Options = readonly { label: string; value: unknown; disabled?: string }[];
const party = (): Session => { const s = createSession('axel'); for (const id of [...s.captives]) freeCaptive(s, id); s.bag.coins = 500; return s; };
/** Parla col drago scegliendo dai menu le voci di `path`; alle domande risponde sempre la prima. `die`: il tiro finale. */
async function meet(session: Session, path: string[], die: number, result: Phase = 'won') {
  const ends: Outcome[] = []; const fights: FightOptions[] = []; const said: [string, string][] = []; const menus: Options[] = [];
  const left = [...path]; let defeats = 0;
  const context = {
    session, met: new Set(),
    rng: () => (die - 0.5) / 20,
    talk: async (lines: [string, string][]) => { said.push(...lines); },
    ask: async (options: Options) => { menus.push(options); const found = options.find(({ label, disabled }) => label === left[0] && !disabled); if (found) { left.shift(); return found.value; } return options[0]!.label in { Combatti: 0 } ? undefined : options[0]!.value; },
    showRoll: async ({ success }: { success: boolean }) => success,
    fight: async (_foe: string, _level: number, options: FightOptions) => { fights.push(options); return result; },
    defeat: async () => { defeats += 1; }, end: (outcome: Outcome) => { ends.push(outcome); },
  };
  await DRAGON_TALK.run({ x: 0, y: 0 }, context as unknown as MapContext);
  return { ends, fights, said, menus, defeats, left };
}

describe('davanti a Bandecus', () => {
  it('combattere: vinta è finale, persa è un risveglio', async () => {
    expect((await meet(party(), ['Combatti'], 10)).ends).toEqual([{ ending: 'combattere', variant: 'battaglia' }]);
    const lost = await meet(party(), ['Combatti'], 10, 'lost');
    expect([lost.ends, lost.defeats]).toEqual([[], 1]);
  });
  it.each(Object.entries(OFFERS).filter(([id]) => id !== 'lettore'))('trattare con %s: riesce con 20, fallisce con 1', async (id, { label }) => {
    const session = party();
    const won = await meet(session, ['Tratta', label], 20);
    expect([won.ends, won.fights, won.left]).toEqual([[{ ending: 'trattare', variant: id }], [], []]);
    expect(session.bag.coins).toBe(id === 'oro' ? 0 : 500);
    const other = party();
    const lost = await meet(other, ['Tratta', label], 1, 'lost');
    expect([lost.ends, lost.fights.length, lost.defeats, other.bag.coins]).toEqual([[], 1, 1, 500]);
    // La strada è chiusa, l'altra no.
    const again = await meet(other, ['Tratta'], 20);
    expect([again.ends, again.left]).toEqual([[], ['Tratta']]);
    expect(again.menus[0]!.filter(({ disabled }) => disabled).map((option) => option.label)).toEqual(['Tratta']);
  });
  it('offrire un lettore: resta lui, oppure va a terra e tace', async () => {
    const won = await meet(party(), ['Tratta', OFFERS.lettore.label, 'Ludo'], 20);
    expect(won.ends).toEqual([{ ending: 'trattare', variant: 'lettore', reader: 'ludo' }]);
    expect(won.menus.at(-1)!.map(({ label }) => label)).not.toContain('Axel');
    const session = party();
    const lost = await meet(session, ['Tratta', OFFERS.lettore.label, 'Ludo'], 1);
    expect(session.party.find(({ id }) => id === 'ludo')!.hp).toBe(0);
    expect(lost.fights).toHaveLength(1);
  });
  it('senza nessuno in piedi o senza monete, certe offerte sono spente', async () => {
    const session = party(); session.bag.coins = 0;
    session.party.slice(1).forEach((hero) => { hero.hp = 0; });
    const { menus, said } = await meet(session, ['Tratta', OFFERS.parte.label], 20);
    expect(menus.at(-1)!.filter(({ disabled }) => disabled).map(({ label }) => label)).toEqual([OFFERS.oro.label, OFFERS.lettore.label]);
    expect(said.map(([who]) => who).filter((who) => ['Ludo', 'Esau', 'Sigrid'].includes(who))).toEqual([]);
  });
  it.each(Object.entries(TRICKS))('ingannare con %s', async (id, { label }) => {
    const session = party();
    if (id === 'registro') {
      expect((await meet(session, ['Inganna'], 20)).menus[1]!.find((option) => option.label === label)!.disabled).toBeDefined();
      session.opened.delete('tentato-ingannare');
    }
    session.ledger = true;
    expect((await meet(session, ['Inganna', label], 20)).ends).toEqual([{ ending: 'ingannare', variant: id }]);
    const other = party(); other.ledger = true;
    expect((await meet(other, ['Inganna', label], 1)).fights).toEqual([{ angry: id === 'rivelazione' }]);
  });
  it('nessun menu dice numeri della prova', async () => {
    const { menus } = await meet(party(), ['Tratta', OFFERS.parte.label], 20);
    for (const { label, ...rest } of menus.flat() as unknown as { label: string; detail: string }[]) expect(`${label} ${rest.detail}`).not.toMatch(/d20|bonus|\bCD\b|\+\d|%/);
  });
});

describe('finali', () => {
  const outcomes: Outcome[] = (Object.keys(TALES) as Variant[]).flatMap((variant): Outcome[] => variant === 'lettore'
    ? HEROES.map(({ id }) => ({ ending: TALES[variant].ending, variant, reader: id })) : [{ ending: TALES[variant].ending, variant }]);
  it('otto esiti, tre titoli, tre immagini', () => {
    expect(Object.keys(TALES)).toHaveLength(8);
    expect(Object.keys(TALES).sort()).toEqual(['battaglia', ...Object.keys(OFFERS), ...Object.keys(TRICKS)].sort());
    expect(new Set(Object.values(TITLES)).size).toBe(3);
    expect(Object.keys(drawEndings()).sort()).toEqual(Object.keys(TITLES).sort());
  });
  it('ognuno ha un racconto suo e quattro ultime frasi diverse', () => {
    expect(new Set(outcomes.map((outcome) => taleLines(outcome).join())).size).toBe(outcomes.length);
    const lasts = Object.values(TALES).flatMap(({ last }) => HEROES.map(({ id }) => last[id]));
    expect(new Set(lasts).size).toBe(32);
    for (const outcome of outcomes) {
      expect(taleLines(outcome).length).toBeGreaterThanOrEqual(3);
      for (const text of taleLines(outcome)) expect(text.length, text).toBeLessThanOrEqual(150);
    }
    for (const text of lasts) expect(text).toMatch(/^«.+»$/);
    for (const { id, name } of HEROES) expect(READERS[id as HeroId].join(' ')).toContain(name);
  });
});
