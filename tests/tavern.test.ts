import { describe, expect, it } from 'vitest';
import { TALES, type Variant } from '../src/data/finale';
import { HEROES } from '../src/data/heroes';
import { closing, COMMENTS, OPENING } from '../src/data/tavern';

const VARIANTS = Object.keys(TALES) as Variant[];
const all = [...OPENING, ...VARIANTS.flatMap((v) => { const { before, gone } = closing(v); return [...before, ...gone]; })];

describe('cornice nella locanda', () => {
  it('ogni esito ha il suo commento, tutti diversi', () => {
    expect(new Set(VARIANTS.map((v) => COMMENTS[v][1])).size).toBe(VARIANTS.length);
    for (const v of VARIANTS) expect(closing(v).before).toContain(COMMENTS[v]);
  });
  it('nessuno dice chi è il Cantastorie, né che i ragazzini somigliano agli eroi', () => {
    for (const [who, text] of all) for (const { name } of HEROES) expect(`${who} ${text}`).not.toContain(name);
  });
  it('l\'inizio non rivela il drago né la pagina', () => {
    for (const [, text] of OPENING) expect(text).not.toMatch(/drago|Bandecus|pagina/i);
  });
  it('alla fine la sedia è vuota: dopo, il Cantastorie non parla più', () => {
    for (const v of VARIANTS) expect(closing(v).gone.some(([who]) => who === 'Cantastorie')).toBe(false);
  });
  it('ci sono le tre immagini', () => {
    const images = Object.keys(import.meta.glob('../src/art/cornice/*.png', { query: '?url' }));
    expect(images.map((path) => path.split('/').pop())).toEqual(['fine.png', 'racconto.png', 'vuota.png']);
  });
});
