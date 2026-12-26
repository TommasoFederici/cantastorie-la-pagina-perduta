import { describe, expect, it } from 'vitest';
import { decodeSave, encodeSave } from '../src/core/save';
import { createSession, freeCaptive, type Session } from '../src/core/session';
import { BOSSES, LEDGER_HINT, ledgerTalk } from '../src/data/bosses';
import type { Line } from '../src/data/dialogues';
import { HEROES, type HeroId } from '../src/data/heroes';
import { asRead, sigridReads } from '../src/data/reading';
import { TRAIL_SIGNS } from '../src/data/trail';
import { EPITAPHS, LEDGER_EPITAPH, LEDGER_GRAVE, OWN_EPITAPHS, VILLAGE_MAP } from '../src/data/village';
import { SIGNS, START } from '../src/data/world';
import type { MapContext } from '../src/scenes/map/context';
import { LEDGER } from '../src/scenes/map/search';
import { LOOK } from '../src/scenes/map/writings';
import { TEXT_GLYPHS } from '../src/ui/glyphs';

const ALL = HEROES.map(({ id }) => id);
const nameOf = (id: HeroId) => HEROES.find((hero) => hero.id === id)!.name;
const party = (leader: HeroId, down: readonly HeroId[] = []): Session => {
  const session = createSession(leader);
  for (const id of [...session.captives]) freeCaptive(session, id);
  for (const hero of session.party) if (down.includes(hero.id)) hero.hp = 0;
  return session;
};

/** Il tasto A sulla lapide del registro, con ciò che si sente. */
async function examine(session: Session): Promise<readonly Line[]> {
  const heard: Line[] = [];
  const context = { session, map: { id: 'mondo' }, grid: { at: () => 'grave' }, rng: () => 0, talk: async (lines: readonly Line[]) => { heard.push(...lines.map((line) => asRead(session.party[0]!.id, line))); } } as unknown as MapContext;
  const spot = LEDGER.matches(LEDGER_GRAVE, 'grave', context) ? LEDGER : LOOK;
  await spot.run(LEDGER_GRAVE, context);
  return heard;
}

describe('il registro sotto la lapide', () => {
  it('con chiunque in testa e anche un solo eroe in piedi si trova, e si capisce', async () => {
    for (const leader of ALL) for (const standing of [...ALL.map((id) => [id]), ALL]) {
      const session = party(leader, ALL.filter((id) => !standing.includes(id)));
      const lines = await examine(session);
      const told = lines.filter(([who]) => who === 'Cantastorie' || who === '').map(([, text]) => text).join(' ');
      expect(session.ledger).toBe(true);
      expect(told).toContain('«Torno subito»');
      expect(told).toContain('terra era smossa');
      expect(told).toContain('Ottieni: Registro delle offerte.');
      // Che cosa sia lo dice Esau, o il Cantastorie se Esau tace.
      expect(lines.some(([, text]) => text.includes('offerte') && text.includes('Bandecus'))).toBe(true);
      for (const id of ALL.filter((id) => !standing.includes(id))) expect(lines.map(([who]) => who)).not.toContain(nameOf(id));
    }
  });
  it('con Sigrid in testa l\'epitaffio è illeggibile, con gli altri no', async () => {
    expect((await examine(party('sigrid')))[0]).toEqual(['Lapide', 'SIGRID SIGRID.']);
    expect((await examine(party('axel')))[0]).toEqual(['Lapide', LEDGER_EPITAPH]);
  });
  it('lo si prende una volta sola, anche da un salvataggio che ce l\'ha già', async () => {
    const session = party('ludo');
    session.ledger = true;
    const back = decodeSave(encodeSave({ session, map: 'mondo', at: START, facing: 'up', respawnMap: 'mondo', respawn: START, savedAt: 1 }))!.session;
    expect(back.ledger).toBe(true);
    const lines = await examine(back);
    expect(lines).toEqual([['Lapide', LEDGER_EPITAPH]]);
  });
  it('«TORNO SUBITO» sta su una lapide sola e su nessun cartello', () => {
    const texts = [...EPITAPHS, ...Object.values(OWN_EPITAPHS), ...Object.values(SIGNS), ...Object.values(TRAIL_SIGNS)];
    expect(texts.filter((text) => /torno subito/i.test(text))).toEqual([LEDGER_EPITAPH]);
  });
  it('gli epitaffi nuovi: su una lapide vera, senza doppioni, con i caratteri del gioco', () => {
    for (const key of Object.keys(OWN_EPITAPHS)) {
      const [x, y] = key.split(',').map(Number);
      expect(VILLAGE_MAP[y!]![x!], key).toBe('g');
    }
    // I caratteri disegnati, più lo spazio e le accentate che `font.ts` compone.
    const known = new Set([...TEXT_GLYPHS.trim().split('\n').map((row) => row.trim().split(' ')[0]!), ...' àèéìòùÀÈÉÌÒÙ']);
    const texts = [...new Set([...EPITAPHS, ...Object.values(OWN_EPITAPHS)])];
    expect([...EPITAPHS, ...Object.values(OWN_EPITAPHS)].length).toBe(texts.length);
    for (const text of texts) {
      expect(text.length, text).toBeLessThanOrEqual(150);
      for (const char of text) expect(known.has(char), `«${char}» in ${text}`).toBe(true);
      expect(sigridReads(text).replaceAll('SIGRID', '')).not.toMatch(/[\p{L}\p{N}]/u);
    }
  });
  it('Broumotto non dice dove cercare, e Madama Cocciniglia lo viene a sapere', () => {
    const hint = LEDGER_HINT.missing.map(([, text]) => text).join(' ');
    expect(hint).not.toMatch(/tino|cimitero|lapide|filanda/i);
    expect(hint).toContain('tornava subito');
    expect(BOSSES.cocciniglia.laterWithLedger!.map(([, text]) => text).join(' ')).toContain('«Torno subito»');
  });
  it('il resto delle battute viene tutto, se sono in piedi i quattro', () => {
    expect(ledgerTalk(HEROES.map(({ name }) => name)).map(([who]) => who)).toEqual(['Lapide', 'Cantastorie', 'Cantastorie', '', 'Esau', 'Esau', 'Ludo', 'Sigrid']);
  });
});
