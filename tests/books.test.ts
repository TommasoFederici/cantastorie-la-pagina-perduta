import { describe, expect, it } from 'vitest';
import { bookLines, BOOKS, BOOKS_PLEA, booksSolved, understood, type Readers } from '../src/data/books';
import { HEROES, type HeroId } from '../src/data/heroes';
import { EAST } from '../src/data/interiors/east';
import { WEST } from '../src/data/interiors/west';
import { TEXT_GLYPHS } from '../src/ui/glyphs';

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
    const maps = new Set([...WEST, ...EAST].map(({ map }) => map.id));
    for (const { map } of BOOKS) expect(maps).toContain(map);
    expect(new Set(BOOKS.map(({ title }) => title)).size).toBe(9);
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
