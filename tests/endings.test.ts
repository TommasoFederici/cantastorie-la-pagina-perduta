import { describe, expect, it } from 'vitest';
import type { Phase } from '../src/core/battle';
import { allRead, READINGS, readKey, retell, type Check } from '../src/core/finale';
import { arm } from '../src/core/heroState';
import { decodeSave, encodeSave, type SavedGame } from '../src/core/save';
import { createSession, freeCaptive, type Session } from '../src/core/session';
import { BOOKS_PLEA } from '../src/data/books';
import { DRAGON_LINES, HAND_OVER, READERS, TALES, taleLines, TITLES, type Outcome, type Variant } from '../src/data/finale';
import { HEROES, type HeroId } from '../src/data/heroes';
import { mapById } from '../src/data/maps';
import { OFFERS, TREAT, TREAT_KNOWN } from '../src/data/parley/treat';
import { TRICKS } from '../src/data/parley/trick';
import { DRAGON, DRAGON_MAP } from '../src/data/village';
import { ORTICA_DOOR, ORTICA_MAP } from '../src/data/world';
import type { FightOptions, MapContext, Member } from '../src/scenes/map/context';
import { canResume } from '../src/scenes/map/doors';
import { DRAGON_TALK } from '../src/scenes/map/dragon';

const FRONT = { x: 17, y: 4 };
type Options = readonly { label: string; value: unknown; disabled?: string }[];
const party = (): Session => { const s = createSession('axel'); for (const id of [...s.captives]) freeCaptive(s, id); s.bag.coins = 500; return s; };
/** Fermi davanti a Bandecus. */
const standing = (session: Session): SavedGame => ({ session, map: DRAGON_MAP, at: FRONT, facing: 'up', respawnMap: ORTICA_MAP, respawn: ORTICA_DOOR, savedAt: 1 });
/** Parla col drago scegliendo dai menu le voci di `path`; alle domande risponde sempre la prima. `die`: il tiro finale. */
async function meet(session: Session, path: string[], die: number, result: Phase = 'won', met = new Set<string>()) {
  const ends: Outcome[] = []; const fights: FightOptions[] = []; const said: [string, string][] = []; const menus: Options[] = []; const checks: Check[] = [];
  const left = [...path]; let defeats = 0;
  // Come in `MapScene`: la fotografia si fa arrivando, e si scrive solo con il finale.
  let photo = ''; const written: SavedGame[] = []; const raised: number[] = [];
  // Ciò che si vede mentre si parla: chi è a terra per scena, e se è buio.
  const members = session.party.map(({ id }) => ({ id, to: { x: 1, y: 1 } })) as Member[]; const stage: { text: string; down: number; dark: boolean }[] = []; let dark = false;
  const context = {
    session, met, members, map: mapById(DRAGON_MAP),
    director: { pause: async () => {}, fadeOut: async () => { dark = true; }, fadeIn: async () => { raised.push(members.filter(({ down }) => down).length); dark = false; } },
    film: async () => {},
    remember: () => { expect(menus).toEqual([]); photo = encodeSave(standing(session)); },
    rng: () => (die - 0.5) / 20,
    talk: async (lines: [string, string][]) => { said.push(...lines); for (const [, text] of lines) stage.push({ text, down: members.filter(({ down }) => down).length, dark }); },
    ask: async (options: Options) => { menus.push(options); const found = options.find(({ label, disabled }) => label === left[0] && !disabled); if (found) { left.shift(); return found.value; } return options[0]!.label in { Combatti: 0 } ? undefined : options[0]!.value; },
    showRoll: async (check: Check) => { checks.push(check); return check.success; },
    fight: async (_foe: string, _level: number, options: FightOptions) => { fights.push(options); return result; },
    defeat: async () => { defeats += 1; }, end: (outcome: Outcome) => { ends.push(outcome); written.push(retell(photo, 2)!); },
  };
  await DRAGON_TALK.run({ x: 0, y: 0 }, context as unknown as MapContext);
  return { ends, checks, fights, said, menus, defeats, left, stage, members, dark, written, raised };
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

const KNOWN = 'pagina-rivelata'; const HANDED = 'pagina-consegnata'; const GIVE = 'Dategli la pagina';
const reload = (session: Session): Session => decodeSave(encodeSave({ session, map: DRAGON_MAP, at: DRAGON, facing: 'up', respawnMap: DRAGON_MAP, respawn: DRAGON, savedAt: 1 }))!.session;
const knowing = (): Session => { const s = party(); s.ledger = true; s.opened.add(KNOWN); return s; };
const texts = (lines: readonly (readonly [string, string])[]) => lines.map(([, text]) => text);
/** Quante volte si sentono tutte queste righe, di fila. */
const heard = (said: [string, string][], lines: readonly (readonly [string, string])[]) => texts(said).join('|').split(texts(lines).join('|')).length - 1;
const labels = (menu: Options) => menu.map(({ label }) => label);

describe('la pagina bianca, scelta per scelta', () => {
  it('la prima volta: cinque voci, e nessuna spenta', async () => {
    const session = party();
    const { menus, said } = await meet(session, [], 10);
    expect(labels(menus[0]!)).toEqual(['Combatti', 'Tratta', 'Inganna', GIVE, 'Non ancora']);
    expect(menus[0]!.some(({ disabled }) => disabled)).toBe(false);
    expect(menus[0]![3]).toMatchObject({ detail: 'È quello che ha chiesto.' });
    expect([heard(said, DRAGON_LINES.before), heard(said, DRAGON_LINES.leave)]).toEqual([1, 1]);
  });
  it('Combatti: glielo dicono, e la volta dopo si taglia corto', async () => {
    const session = party();
    const first = await meet(session, ['Combatti'], 10, 'lost');
    expect([heard(first.said, DRAGON_LINES.fight), heard(first.said, DRAGON_LINES.fightKnown), session.opened.has(KNOWN)]).toEqual([1, 0, true]);
    const second = await meet(session, ['Combatti'], 10, 'lost');
    expect([heard(second.said, DRAGON_LINES.fight), heard(second.said, DRAGON_LINES.fightKnown)]).toEqual([0, 1]);
    expect(labels(second.menus[0]!)).toEqual(['Combatti', 'Tratta', 'Inganna', 'Non ancora']);
  });
  it('Tratta: lo scopre alla terza domanda, e la battaglia non lo ripete', async () => {
    const session = party();
    const { said } = await meet(session, ['Tratta', OFFERS.racconto.label], 1, 'lost');
    expect([heard(said, TREAT.questions[2]!.ask), heard(said, TREAT_KNOWN.questions[2]!.ask), session.opened.has(KNOWN)]).toEqual([1, 0, true]);
    expect(heard(said, DRAGON_LINES.fight) + heard(said, DRAGON_LINES.fightKnown)).toBe(0);
  });
  it('Tratta, se lo sa già: la terza domanda non fa la sorpresa, e la prova è la stessa', async () => {
    const known = knowing();
    const { said, ends } = await meet(known, ['Tratta', OFFERS.racconto.label], 20);
    expect([heard(said, TREAT.questions[2]!.ask), heard(said, TREAT_KNOWN.questions[2]!.ask)]).toEqual([0, 1]);
    expect(ends).toEqual([{ ending: 'trattare', variant: 'racconto' }]);
  });
  it.each([['finale-falso', true], ['rivelazione', false], ['registro', false]] as const)('Inganna con %s: se fallisce lo sa? %s', async (id, known) => {
    const session = party(); session.ledger = true;
    const { said } = await meet(session, ['Inganna', TRICKS[id].label], 1, 'lost');
    expect([session.opened.has(KNOWN), heard(said, TRICKS[id].lost)]).toEqual([known, 1]);
    expect(heard(said, DRAGON_LINES.fight) + heard(said, DRAGON_LINES.fightKnown)).toBe(0);
    const again = await meet(session, ['Combatti'], 10);
    expect(heard(again.said, known ? DRAGON_LINES.fightKnown : DRAGON_LINES.fight)).toBe(1);
    expect(labels(again.menus[0]!).includes(GIVE)).toBe(!known);
  });
  it('Inganna, se lo sa già: resta solo il registro', async () => {
    const session = knowing();
    const { menus, ends } = await meet(session, ['Inganna', TRICKS.registro.label], 20);
    expect(menus[1]!.map(({ label, disabled }) => [label, disabled])).toEqual([
      [TRICKS['finale-falso'].label, 'Sa già che è bianca.'], [TRICKS.rivelazione.label, 'Sa già che è bianca.'], [TRICKS.registro.label, undefined],
    ]);
    expect(ends).toEqual([{ ending: 'ingannare', variant: 'registro' }]);
  });
  it('Non ancora: non rivela niente', async () => {
    const session = party();
    const { fights, ends, left } = await meet(session, ['Non ancora'], 10);
    expect([fights, ends, left, [...session.opened]]).toEqual([[], [], [], []]);
  });
  it('Dategli la pagina: tutti a terra, si rialzano al buio, poi luce e di nuovo al menu', async () => {
    const session = party();
    const { stage, members, menus, fights, ends, dark, raised } = await meet(session, [GIVE], 10);
    const seen = (lines: readonly (readonly [string, string])[]) => stage.filter(({ text }) => texts(lines).includes(text)).map(({ down, dark: night }) => [down, night]);
    expect(seen(HAND_OVER.before)).toEqual(HAND_OVER.before.map(() => [0, false]));
    expect(seen(HAND_OVER.fallen)).toEqual([[4, true], [4, true]]);
    expect(HAND_OVER.fallen.at(-1)![1]).toContain('Si rialzarono.');
    // Quando torna la luce sono già in piedi.
    expect(raised).toEqual([0]);
    expect(HAND_OVER.after[0]).toEqual(['Esau', 'Siamo morti per nove secondi.']);
    expect(seen(HAND_OVER.after)).toEqual(HAND_OVER.after.map(() => [0, false]));
    expect([dark, members.some(({ down }) => down), fights, ends]).toEqual([false, false, [], []]);
    expect(menus.map(labels)).toEqual([['Combatti', 'Tratta', 'Inganna', GIVE, 'Non ancora'], ['Combatti', 'Tratta', 'Inganna', 'Non ancora']]);
    expect([...session.opened].sort()).toEqual([HANDED, KNOWN]);
  });
  it('la consegna non cambia PF, Fatica, stati, monete né fila, e chi era a terra tace e ci resta', async () => {
    const session = party(); session.bag.coins = 77; session.line = ['axel', 'esau', 'ludo', 'sigrid'];
    const esau = session.party.find(({ id }) => id === 'esau')!; const other = session.party.find(({ id }) => id === 'sigrid')!;
    esau.hp = 0; other.hp = 3; other.fatigue = 2; other.status = { kind: 'avvelenato', turns: Infinity }; arm(other);
    const before = structuredClone({ ...session, opened: undefined });
    const { said } = await meet(session, [GIVE], 10);
    expect({ ...session, opened: undefined }).toEqual(before);
    expect(said.map(([who]) => who)).not.toContain('Esau');
    expect(heard(said, DRAGON_LINES.beforeWithoutEsau)).toBe(1);
  });
  it('dopo la consegna si combatte in breve, e gli esiti che restano sono sei', async () => {
    const given = async (path: string[]) => { const s = party(); s.ledger = true; return meet(s, [GIVE, ...path], 20); };
    const fought = await given(['Combatti']);
    expect([heard(fought.said, DRAGON_LINES.fightKnown), heard(fought.said, DRAGON_LINES.fight)]).toEqual([1, 0]);
    const paths = [['Combatti'], ['Tratta', OFFERS.oro.label], ['Tratta', OFFERS.lettore.label, 'Ludo'], ['Tratta', OFFERS.racconto.label], ['Tratta', OFFERS.parte.label], ['Inganna', TRICKS.registro.label]];
    const ends: Outcome[] = [];
    for (const path of paths) ends.push(...(await given(path)).ends);
    expect(ends.map(({ variant }) => variant)).toEqual(['battaglia', 'oro', 'lettore', 'racconto', 'parte', 'registro']);
  });
  it('gli otto esiti si raggiungono ancora', async () => {
    const paths = [['Combatti'], ...Object.values(OFFERS).map(({ label }) => ['Tratta', label]), ...Object.values(TRICKS).map(({ label }) => ['Inganna', label])];
    const reached = new Set<Variant>();
    for (const path of paths) { const s = party(); s.ledger = true; for (const { variant } of (await meet(s, path, 20)).ends) reached.add(variant); }
    expect([...reached].sort()).toEqual(Object.keys(TALES).sort());
  });
  it('le voci nuove si salvano, e dopo un caricamento non si ricomincia da capo', async () => {
    const session = party();
    await meet(session, [GIVE], 10);
    const back = reload(session);
    expect(back.opened).toEqual(new Set([HANDED, KNOWN]));
    const { said, menus } = await meet(back, [], 10);
    expect([heard(said, DRAGON_LINES.again), heard(said, DRAGON_LINES.before)]).toEqual([1, 0]);
    expect(labels(menus[0]!)).not.toContain(GIVE);
    // Finché non lo sa, invece, la pagina la chiede di nuovo.
    expect(heard((await meet(reload(party()), [], 10)).said, DRAGON_LINES.before)).toBe(1);
    expect(heard((await meet(party(), [], 10, 'won', new Set(['bandecus']))).said, DRAGON_LINES.again)).toBe(1);
  });
  it('una partita vecchia con le strade già tentate si può finire, e la pagina è ancora da consegnare', async () => {
    const session = party();
    session.opened.add('tentato-trattare'); session.opened.add('tentato-ingannare');
    const { menus, said, ends } = await meet(reload(session), [GIVE, 'Combatti'], 10);
    for (const menu of menus) expect(labels(menu.filter(({ disabled }) => disabled))).toEqual(['Tratta', 'Inganna']);
    expect(menus.map((menu) => labels(menu).includes(GIVE))).toEqual([true, false]);
    expect(heard(said, DRAGON_LINES.fightKnown)).toBe(1);
    expect(ends).toEqual([{ ending: 'combattere', variant: 'battaglia' }]);
  });
});

describe('le letture nelle case, davanti a Bandecus', () => {
  const read = (count: number): Session => { const s = party(); s.ledger = true; for (const id of READINGS.slice(0, count)) s.opened.add(readKey(id)); return s; };
  const rolled = async (count: number, die: number): Promise<Check> => (await meet(read(count), ['Tratta', OFFERS.racconto.label], die)).checks[0]!;
  it('i racconti si nominano solo con tutte e nove, dopo l\'offerta e prima dell\'esito', async () => {
    for (const { label, won, plea } of Object.values(OFFERS).flatMap((offer) => ('won' in offer ? [offer] : []))) {
      const { said } = await meet(read(9), ['Tratta', label], 20);
      expect(heard(said, [...plea, ...BOOKS_PLEA, ...won]), label).toBe(1);
      for (const count of [0, 8]) expect(heard((await meet(read(count), ['Tratta', label], 20)).said, BOOKS_PLEA)).toBe(0);
    }
    const trick = await meet(read(9), ['Inganna', TRICKS.registro.label], 20);
    expect(heard(trick.said, BOOKS_PLEA)).toBe(0);
  });
  it('con nove il tiro vale due in più, con otto niente, e la difficoltà è la stessa', async () => {
    let turned = 0;
    for (let die = 1; die <= 20; die += 1) {
      const [none, eight, all] = [await rolled(0, die), await rolled(8, die), await rolled(9, die)];
      expect(eight).toEqual(none);
      expect([all.target, all.bonus]).toEqual([none.target, none.bonus + 2]);
      if (all.success && !none.success) turned += 1;
    }
    expect(turned).toBeGreaterThan(0);
  });
  it('senza letture si arriva lo stesso a un finale, per ogni strada', async () => {
    for (const path of [['Combatti'], ...Object.values(OFFERS).map(({ label }) => ['Tratta', label]), ...Object.values(TRICKS).map(({ label }) => ['Inganna', label])]) {
      expect((await meet(read(0), path, 20)).ends, path.join()).toHaveLength(1);
    }
  });
  it('restano in «Prova altri finali», e valgono di nuovo', async () => {
    const { written: [again] } = await meet(read(9), ['Tratta', OFFERS.racconto.label], 20);
    const { session } = decodeSave(encodeSave(again!))!;
    expect([allRead(session), session.opened.has('tentato-trattare')]).toEqual([true, false]);
    const { said, ends } = await meet(session, ['Tratta', OFFERS.racconto.label], 20);
    expect([heard(said, BOOKS_PLEA), ends.length]).toEqual([1, 1]);
  });
});

describe('la partita da cui provare altri finali', () => {
  const OFF = ['tentato-trattare', 'tentato-ingannare', KNOWN, HANDED];
  const full = () => { const s = party(); s.ledger = true; s.opened.add('ultima-pagina'); s.bag.coins = 80; return s; };
  /** Tutto è di nuovo possibile, e la partita è quella di prima. */
  const fresh = async ({ session, ...rest }: SavedGame) => {
    expect(rest).toEqual({ map: DRAGON_MAP, at: FRONT, facing: 'up', respawnMap: ORTICA_MAP, respawn: ORTICA_DOOR, savedAt: 2, finished: true });
    expect(OFF.filter((key) => session.opened.has(key))).toEqual([]);
    const { menus, said } = await meet(session, ['Inganna'], 1, 'lost');
    expect(labels(menus[0]!)).toEqual(['Combatti', 'Tratta', 'Inganna', GIVE, 'Non ancora']);
    expect([...menus[0]!, ...menus[1]!].filter(({ disabled }) => disabled)).toEqual([]);
    expect(heard(said, DRAGON_LINES.before)).toBe(1);
  };

  it.each([
    ['battaglia', ['Combatti']], ['tratta', ['Tratta', OFFERS.oro.label]], ['inganno', ['Inganna', TRICKS.rivelazione.label]],
    ['consegna e battaglia', [GIVE, 'Combatti']], ['consegna e tratta', [GIVE, 'Tratta', OFFERS.racconto.label]], ['consegna e inganno', [GIVE, 'Inganna', TRICKS.registro.label]],
  ])('%s: tutte le strade si riaprono', async (_name, path) => {
    const session = full();
    const { written } = await meet(session, path, 20);
    expect(written).toHaveLength(1);
    // L'oro è stato speso solo nella partita andata avanti.
    expect(written[0]!.session.bag.coins).toBe(80);
    await fresh(written[0]!);
  });
  it('anche dopo una trattativa e un inganno falliti e due sconfitte', async () => {
    const session = full();
    const lost = [await meet(session, ['Tratta', OFFERS.lettore.label, 'Ludo'], 1, 'lost'), await meet(session, ['Inganna', TRICKS['finale-falso'].label], 1, 'lost')];
    expect(lost.map(({ written }) => written)).toEqual([[], []]);
    expect(OFF.filter((key) => session.opened.has(key))).toEqual([OFF[0], OFF[1], KNOWN]);
    // Ci si risveglia da Nonna Ortica, si trova altro oro e si torna su.
    session.party.forEach((hero) => { hero.hp = hero.maxHp; }); session.bag.coins = 95; session.opened.add('caduta-1');
    const { written: [again] } = await meet(session, ['Combatti'], 10);
    expect([again!.session.bag.coins, again!.session.opened.has('caduta-1'), again!.session.opened.has('ultima-pagina')]).toEqual([95, true, true]);
    await fresh(again!);
  });
  it('la partita che va avanti non cambia la fotografia, e provare ancora ne fa un\'altra uguale', async () => {
    const session = full(); session.boon = 'esau';
    const first = (await meet(session, ['Combatti'], 10)).written[0]!;
    const before = encodeSave(first);
    session.party[0]!.hp = 1; session.bag.items.infuso = 0; session.opened.clear(); delete session.boon;
    expect(encodeSave(first)).toBe(before);
    expect([first.session.boon, first.session.bag.items.infuso]).toEqual(['esau', 2]);
    const second = (await meet(decodeSave(before)!.session, ['Tratta', OFFERS.oro.label], 20)).written[0]!;
    expect(encodeSave(second)).toBe(before);
  });
  it('si riparte proprio da lì, non dal punto di risveglio', () => {
    expect(canResume(DRAGON_MAP, FRONT, new Set())).toBe(true);
  });
  it('andarsene o perdere non scrive niente', async () => {
    for (const [path, result] of [[[], 'won'], [[GIVE], 'won'], [['Combatti'], 'lost']] as const) expect((await meet(full(), [...path], 10, result)).written).toEqual([]);
  });
});

describe('finali', () => {
  const outcomes: Outcome[] = (Object.keys(TALES) as Variant[]).flatMap((variant): Outcome[] => variant === 'lettore'
    ? HEROES.map(({ id }) => ({ ending: TALES[variant].ending, variant, reader: id })) : [{ ending: TALES[variant].ending, variant }]);
  it('otto esiti, tre titoli, tre immagini', () => {
    expect(Object.keys(TALES)).toHaveLength(8);
    expect(Object.keys(TALES).sort()).toEqual(['battaglia', ...Object.keys(OFFERS), ...Object.keys(TRICKS)].sort());
    expect(new Set(Object.values(TITLES)).size).toBe(3);
    const images = Object.keys(import.meta.glob('../src/art/finali/*.png', { query: '?url' }));
    expect(images.map((path) => path.split('/').pop()!.replace('.png', '')).sort()).toEqual(Object.keys(TITLES).sort());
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
