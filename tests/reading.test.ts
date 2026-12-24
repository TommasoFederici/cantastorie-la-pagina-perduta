import { describe, expect, it } from 'vitest';
import { HEROES } from '../src/data/heroes';
import { asRead, GRAVE_REMARKS, readingRemark, SIGN_REMARKS, sigridReads } from '../src/data/reading';
import { EPITAPHS } from '../src/data/village';
import { SIGNS } from '../src/data/world';

describe('Sigrid non sa leggere', () => {
  it('ogni parola diventa SIGRID, la punteggiatura resta', () => {
    expect(sigridReads('TINO 1: verde. Quest\'anno è così!')).toBe('SIGRID SIGRID: SIGRID. SIGRID SIGRID SIGRID!');
    for (const text of [...Object.values(SIGNS), ...EPITAPHS]) expect(sigridReads(text).replaceAll('SIGRID', '')).not.toMatch(/[\p{L}\p{N}]/u);
  });
  it('vale solo per cartelli e lapidi, e solo se guida lei', () => {
    expect(asRead('sigrid', ['Cartello', 'PONTE ROTTO.'])).toEqual(['Cartello', 'SIGRID SIGRID.']);
    expect(asRead('sigrid', ['Lapide', 'TORNO SUBITO.'])).toEqual(['Lapide', 'SIGRID SIGRID.']);
    for (const who of ['', 'Esau']) expect(asRead('sigrid', [who, 'Ciao.'])).toEqual([who, 'Ciao.']);
    for (const { id } of HEROES) if (id !== 'sigrid') expect(asRead(id, ['Cartello', 'PONTE ROTTO.'])).toEqual(['Cartello', 'PONTE ROTTO.']);
  });
  it('commenta solo chi è nel gruppo', () => {
    const names = Object.fromEntries(HEROES.map(({ id, name }) => [name, id]));
    for (const remarks of [SIGN_REMARKS, GRAVE_REMARKS]) for (const party of [['sigrid'], ['sigrid', 'ludo'], ['sigrid', 'axel', 'ludo', 'esau']] as const) for (let seed = 0; seed < 10; seed += 1) {
      const lines = readingRemark(remarks, party, seed);
      expect(lines.length).toBeGreaterThan(0);
      for (const [who] of lines) expect(party).toContain(names[who]);
    }
    expect(readingRemark(SIGN_REMARKS, ['axel', 'sigrid'], 0)).toEqual([]);
  });
});
