import { describe, expect, it } from 'vitest';
import { propFrame } from '../src/art/terrain';
import { WITH_PAPERS } from '../src/art/tiles/interior';
import { drawProps, PROPS } from '../src/art/world';
import { allRead, READINGS, readKey } from '../src/core/finale';
import { Grid, neighbour, type Cell } from '../src/core/grid';
import { decodeSave, encodeSave, WORLD } from '../src/core/save';
import { createSession, freeCaptive, type Session } from '../src/core/session';
import { bookLines, BOOKS, BOOKS_PLEA, booksSolved, understood, type Book, type Readers } from '../src/data/books';
import type { Line } from '../src/data/dialogues';
import { HEROES, type HeroId } from '../src/data/heroes';
import { EAST } from '../src/data/interiors/east';
import { WEST } from '../src/data/interiors/west';
import { mapById, spotName } from '../src/data/maps';
import { HOUSES, LOOT, SHELVES } from '../src/data/village';
import { START } from '../src/data/world';
import type { MapContext } from '../src/scenes/map/context';
import { SOLVED } from '../src/scenes/map/books';
import { interactionAt } from '../src/scenes/map/interactions';
import { TEXT_GLYPHS } from '../src/ui/glyphs';
import { gridsOf, near, placeKey, walk } from './walk';

const ALL = HEROES.map(({ id }) => id);
/** I caratteri disegnati, più lo spazio e le accentate che `font.ts` compone. */
const DRAWN = new Set([...TEXT_GLYPHS.trim().split('\n').map((line) => line.trim().split(' ')[0]!), ...' àèéìòùÀÈÉÌÒÙ']);
/** `leader` in testa; chi è in `down` è a terra. */
const group = (leader: HeroId, down: readonly HeroId[] = []): Readers =>
  [leader, ...ALL.filter((id) => id !== leader)].map((id) => ({ id, hp: down.includes(id) ? 0 : 10 }));
/** Ogni insieme di compagni a terra, per ogni capogruppo. */
const PARTIES = ALL.flatMap((leader) => {
  const others = ALL.filter((id) => id !== leader);
  return Array.from({ length: 8 }, (_, mask) => { const down = others.filter((_id, i) => mask & (1 << i)); return { leader, down, party: group(leader, down) }; });
});
const heroIds = (lines: ReturnType<typeof bookLines>): HeroId[] => lines.flatMap(([who]) => HEROES.filter(({ name }) => name === who).map(({ id }) => id));

describe('Le nove letture', () => {
  it('una per casa, nelle case scelte', () => {
    expect(BOOKS.map(({ id }) => id).sort()).toEqual(['casa-cuscini', 'casa-filatori', 'casa-frutteto', 'casa-libri', 'casa-mercante', 'casa-segreti', 'magazzino', 'mulino', 'tintoria']);
    expect(BOOKS.map(({ id }) => id)).toEqual([...READINGS]);
    const maps = new Set([...WEST, ...EAST].map(({ map }) => map.id));
    for (const { map } of BOOKS) expect(maps).toContain(map);
    expect(new Set(BOOKS.map(({ title }) => title)).size).toBe(9);
  });
  it('le carte si vedono sull\'arredo, che resta della stessa misura', () => {
    const drawn = drawProps();
    for (const { map, at } of BOOKS) {
      const grid = new Grid(mapById(map)!.rows); const kind = grid.at(at)!; const prop = PROPS[kind]!;
      const frame = propFrame(prop, kind, at.x, at.y, (x, y) => grid.at({ x, y }))!;
      // Sul bancone il registro c'è già, all'estremità destra.
      if (kind === 'counter') { expect(frame, map).toBe(3); continue; }
      const [bare, read] = [drawn[prop.key]![frame]!, drawn[WITH_PAPERS[kind]!]![frame]!];
      expect([read.w, read.h], map).toEqual([bare.w, bare.h]);
      expect(read, map).not.toEqual(bare);
    }
  });
  it('tra tre e cinque righe, e in ognuna c\'è B.', () => {
    for (const { id, read } of BOOKS) {
      expect(read.length, id).toBeGreaterThanOrEqual(3);
      expect(read.length, id).toBeLessThanOrEqual(5);
      expect(read.join(' '), id).toMatch(/\bB\./);
    }
  });
  it('nessun testo dice chi è B., né anticipa la pagina bianca', () => {
    for (const { read, title, bySigrid } of BOOKS) {
      for (const text of [title, ...read, bySigrid.reads, bySigrid.retort, ...Object.values(bySigrid.told)]) expect(text).not.toMatch(/bandecus|drago|cola\b|ultima pagina|bianc/i);
    }
    for (const [, text] of [...booksSolved(group('axel')), ...BOOKS_PLEA]) expect(text).not.toMatch(/ultima pagina|bianc/i);
  });
  it('righe entro 150 caratteri, tutte disegnabili', () => {
    const lines = [...BOOKS_PLEA, ...PARTIES.flatMap(({ party }) => [...BOOKS.flatMap((book) => bookLines(book, party)), ...booksSolved(party)]),
      ...BOOKS.flatMap(({ bySigrid }) => Object.values(bySigrid.told).map((text) => ['', text] as const))];
    for (const [who, text] of lines) {
      expect(text.length, text).toBeLessThanOrEqual(150);
      for (const char of who + text) expect(DRAWN, `«${char}» in ${text}`).toContain(char);
    }
  });
});

describe('Quando guida Sigrid', () => {
  it('chiunque lo spieghi dice di B. e di come finiscono i suoi racconti', () => {
    for (const { bySigrid } of BOOKS) for (const text of Object.values(bySigrid.told)) {
      expect(text).toMatch(/\bB\./);
      expect(text).toMatch(/muo|mort|morivano/i);
    }
  });
  it('spiega un compagno in piedi qualunque, e si alternano', () => {
    for (const { party, down } of PARTIES.filter(({ leader }) => leader === 'sigrid')) {
      const up = ALL.filter((id) => id !== 'sigrid' && !down.includes(id));
      const tellers = BOOKS.map((book) => heroIds(bookLines(book, party)).filter((id) => id !== 'sigrid'));
      for (const teller of tellers) expect(teller).toHaveLength(up.length ? 1 : 0);
      expect(new Set(tellers.flat())).toEqual(new Set(up));
      expect(understood(party)).toBe(up.length > 0);
    }
  });
  it('con gli altri in testa si legge il testo vero, anche se Sigrid è l\'unica compagna in piedi', () => {
    for (const { party } of PARTIES.filter(({ leader }) => leader !== 'sigrid')) {
      expect(understood(party)).toBe(true);
      for (const book of BOOKS) expect(bookLines(book, party)).toEqual(book.read.map((text) => [book.title, text]));
    }
  });
});

describe('Tutte lette', () => {
  it('chi è a terra tace, e il senso resta', () => {
    for (const { party, down } of PARTIES) {
      const lines = booksSolved(party);
      expect(new Set(heroIds(lines))).toEqual(new Set(ALL.filter((id) => !down.includes(id))));
      expect(lines.filter(([who]) => who === 'Cantastorie')).toHaveLength(2);
    }
  });
  it('in Tratta non parla nessun eroe: potrebbe essere a terra', () => {
    expect(heroIds(BOOKS_PLEA)).toEqual([]);
  });
});

const INTERIORS = [...WEST, ...EAST];
const houseOf = (book: Book) => INTERIORS.find(({ map }) => map.id === book.map)!;

describe('Dove stanno', () => {
  it('ci si arriva a piedi dalla porta, anche nelle case chiuse una volta aperte, con guardie e oggetti ancora al loro posto', () => {
    expect(HOUSES.filter(({ id }) => BOOKS.some(({ map }) => map === id))).toHaveLength(4);
    for (const book of BOOKS) {
      const { door, people } = houseOf(book);
      const grids = gridsOf();
      if (HOUSES.some(({ id }) => id === book.map)) {
        expect(grids.get(WORLD)!.isWalkable(door), book.id).toBe(false);
        grids.get(WORLD)!.set(door, 'door');
      }
      const taken = new Set(Object.values(people).map(({ cell }) => placeKey({ map: book.map, cell })));
      expect(near(walk(grids, { cell: neighbour(door, 'down') }, taken), { map: book.map, cell: book.at }), book.id).toBe(true);
    }
  });
  it('nessuna sta su un bottino, su una persona o su un oggetto, né chiude un passaggio', () => {
    for (const book of BOOKS) {
      const { map, people, spots } = houseOf(book);
      const name = spotName(book.map, book.at);
      expect([name in LOOT, name in SHELVES, `${book.at.x},${book.at.y}` in spots], book.id).toEqual([false, false, false]);
      expect(Object.values(people).some(({ cell }) => cell.x === book.at.x && cell.y === book.at.y), book.id).toBe(false);
      expect(['table', 'counter', 'bookcase'], book.id).toContain(new Grid(map.rows).at(book.at));
    }
  });
  it('nel mulino sta su uno scaffale contro la parete, dove l\'acqua non arrivava', () => {
    const { at, map } = BOOKS.find(({ id }) => id === 'mulino')!;
    expect([new Grid(mapById(map)!.rows).at(at), at.y]).toEqual(['bookcase', 1]);
  });
});

describe('Leggerle sulla mappa', () => {
  /** Tutti e quattro, con `leader` in testa; chi è in `down` è a terra. */
  function full(leader: HeroId, down: readonly HeroId[] = []): Session {
    const session = createSession(leader);
    for (const id of [...session.captives]) freeCaptive(session, id);
    for (const hero of session.party) if (down.includes(hero.id)) hero.hp = 0;
    return session;
  }
  /** Tasto A davanti alla casella. */
  async function press(session: Session, map: string, cell: Cell): Promise<Line[] | undefined> {
    const said: Line[] = [];
    const def = mapById(map)!;
    const context = { session, map: def, grid: new Grid(def.rows), guards: [], captives: [], relics: [], goblins: [], curios: [], trainees: [], chiefs: [], talk: async (lines: readonly Line[]) => { said.push(...lines); } } as unknown as MapContext;
    const found = interactionAt(cell, context.grid.at(cell), context);
    if (found?.id !== 'lettura') return undefined;
    await found.run(cell, context);
    return said;
  }
  const read = (session: Session, book: Book) => press(session, book.map, book.at);

  it('un tavolo si legge da ogni sua casella, e il resto della stanza no', async () => {
    for (const book of BOOKS) {
      const { rows } = mapById(book.map)!;
      const grid = new Grid(rows);
      const cells: Cell[] = [];
      for (let y = 0; y < grid.height; y += 1) for (let x = 0; x < grid.width; x += 1) if (await press(full('axel'), book.map, { x, y })) cells.push({ x, y });
      expect(cells, book.id).toContainEqual(book.at);
      for (const cell of cells) expect([cell.y, grid.at(cell)], book.id).toEqual([book.at.y, grid.at(book.at)]);
      expect(cells.at(-1)!.x - cells[0]!.x, book.id).toBe(cells.length - 1);
    }
  });
  it('letta la nona, lo scambio una volta sola, in qualunque ordine; poi si rilegge e basta', async () => {
    for (const books of [BOOKS, [...BOOKS].reverse()]) {
      const session = full('axel', ['ludo']);
      for (const [i, book] of books.entries()) {
        expect(allRead(session)).toBe(false);
        expect(await read(session, book), book.id).toEqual([...bookLines(book, session.party), ...(i === 8 ? booksSolved(session.party) : [])]);
      }
      expect([allRead(session), session.opened.has(SOLVED)]).toEqual([true, true]);
      for (const book of books) expect(await read(session, book)).toEqual(bookLines(book, session.party));
    }
  });
  it('rileggere la stessa non vale per un\'altra', async () => {
    const session = full('axel');
    for (let i = 0; i < 9; i += 1) await read(session, BOOKS[0]!);
    expect([...session.opened]).toEqual([readKey(BOOKS[0]!.id)]);
  });
  it('con Sigrid sola in piedi non conta, e si può rifare', async () => {
    const session = full('sigrid', ['axel', 'esau', 'ludo']);
    for (const book of BOOKS) expect(await read(session, book)).toEqual([['Sigrid', book.bySigrid.reads]]);
    expect(session.opened.size).toBe(0);
    session.party.find(({ id }) => id === 'ludo')!.hp = 5;
    for (const book of BOOKS) await read(session, book);
    expect(allRead(session)).toBe(true);
    // Ciò che si è capito resta, anche se poi lei rilegge da sola.
    session.party.find(({ id }) => id === 'ludo')!.hp = 0;
    await read(session, BOOKS[0]!);
    expect(allRead(session)).toBe(true);
  });
  it('nessuna si può perdere: ci sono ancora a partita avanzata, con le case svuotate e le porte sfondate', async () => {
    const session = full('esau');
    for (const name of [...Object.keys(LOOT), ...Object.keys(SHELVES), 'tutina']) session.looted.add(name);
    for (const { id } of HOUSES) { session.opened.add(id); session.opened.add(`${id}-sfondata`); }
    session.opened.add('porta-di-pietra'); session.opened.add('ultima-pagina'); session.ledger = true;
    for (const book of BOOKS) expect(await read(session, book), book.id).toBeDefined();
    expect(allRead(session)).toBe(true);
  });
  it('si salvano con il resto, e un salvataggio di prima parte da zero', async () => {
    const session = full('axel');
    const reload = () => decodeSave(encodeSave({ session, map: WORLD, at: START, facing: 'up', respawnMap: WORLD, respawn: START, savedAt: 1 }))!.session;
    expect(allRead(reload())).toBe(false);
    for (const book of BOOKS) await read(session, book);
    expect(reload().opened).toEqual(new Set([...BOOKS.map(({ id }) => `lettura-${id}`), SOLVED]));
  });
});
