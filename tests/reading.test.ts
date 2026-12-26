import { describe, expect, it } from 'vitest';
import { HEROES } from '../src/data/heroes';
import { asRead, GRAVE_REMARKS, readingRemark, SIGN_REMARKS, sigridReads } from '../src/data/reading';
import { BORGIA_GRAVE, BORGIA_GRAVE_SIGRID, EPITAPHS } from '../src/data/village';
import { SIGNS } from '../src/data/world';
import { createSession, freeCaptive } from '../src/core/session';
import type { Line } from '../src/data/dialogues';
import type { HeroId } from '../src/data/heroes';
import type { MapContext } from '../src/scenes/map/context';
import { LOOK } from '../src/scenes/map/writings';

/** Ciò che si sente guardando qualcosa, con `leader` in testa e chi è in `down` a terra. */
async function look(kind: 'doubleGrave' | 'grave', leader: HeroId, down: readonly HeroId[] = [], missing: readonly HeroId[] = []): Promise<readonly Line[]> {
  const session = createSession(leader);
  for (const id of [...session.captives]) if (!missing.includes(id)) freeCaptive(session, id);
  for (const hero of session.party) if (down.includes(hero.id)) hero.hp = 0;
  const heard: Line[] = [];
  const context = { session, map: { id: 'mondo' }, grid: { at: () => kind }, rng: () => 0, talk: async (lines: readonly Line[]) => { heard.push(...lines.map((line) => asRead(leader, line))); } } as unknown as MapContext;
  await LOOK.run({ x: 5, y: 2 }, context);
  return heard;
}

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

describe('La lapide dei Borgia', () => {
  const ALL = HEROES.map(({ id }) => id);
  const nameOf = (id: HeroId) => HEROES.find((hero) => hero.id === id)!.name;
  /** Con ogni eroe in testa: nessuno, uno o tre compagni a terra, oppure non ancora nel gruppo. */
  const CASES = ALL.flatMap((leader) => {
    const others = ALL.filter((id) => id !== leader);
    return [[], ...others.map((id) => [id]), others].map((out) => ({ leader, out }));
  });

  it('con Sigrid in testa, il testo approvato', async () => {
    expect(await look('doubleGrave', 'sigrid')).toEqual([
      ['Lapide', 'SIGRID SIGRID SIGRID SIGRID.'],
      ['Sigrid', 'Quattro me nella stessa tomba. Stavo stretta.'],
      ['Esau', 'C\'è scritto «Signore e signora Borgia». Come i miei genitori.'],
      ['Axel', 'Esau... i tuoi genitori come stanno?'],
      ['Esau', 'Non scrivono da un po\'.'],
      ['Sigrid', 'Vedi? Nemmeno loro sanno scrivere.'],
    ]);
  });
  it('con gli altri in testa resta quella di prima', async () => {
    for (const leader of ALL.filter((id) => id !== 'sigrid')) expect(await look('doubleGrave', leader)).toEqual(BORGIA_GRAVE);
  });
  it('non parla chi è a terra o manca, e ogni risposta ha la sua domanda', async () => {
    for (const { leader, out } of CASES) {
      const whole = (leader === 'sigrid' ? BORGIA_GRAVE_SIGRID : BORGIA_GRAVE).map((line) => asRead(leader, line));
      for (const lines of [await look('doubleGrave', leader, out), await look('doubleGrave', leader, [], out)]) {
        for (const [who] of lines) expect(out.map(nameOf)).not.toContain(who);
        // Sempre l'inizio dello scambio, mai un pezzo in mezzo.
        expect(lines).toEqual(whole.slice(0, lines.length));
        const silent = whole.findIndex(([who]) => out.map(nameOf).includes(who));
        expect(lines.length).toBe(silent < 0 ? whole.length : silent);
      }
    }
  });
  it('anche i commenti di Sigrid sulle altre lapidi lasciano in pace chi è a terra', async () => {
    const lines = await look('grave', 'sigrid', ['esau', 'axel', 'ludo']);
    expect(lines.map(([who]) => who)).toEqual(['Lapide', 'Sigrid']);
  });
});
