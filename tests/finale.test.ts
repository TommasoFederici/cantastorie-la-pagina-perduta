import { describe, expect, it } from 'vitest';
import { hasTried, markTried, readers, READINGS, readKey, strikeDown, treatBonus, trickBonus } from '../src/core/finale';
import { decodeSave, encodeSave } from '../src/core/save';
import { createSession, freeCaptive, type Session } from '../src/core/session';
import { BOSS_IDS, BOSSES, LEDGER_HINT, LEDGER_LINES, type BossFates } from '../src/data/bosses';
import type { Line } from '../src/data/dialogues';
import { DRAGON_LINES, HAND_OVER, TALES, taleLines } from '../src/data/finale';
import { HEROES } from '../src/data/heroes';
import { START } from '../src/data/world';
import { BORGIA_GRAVE, GATE_LINES, GATE_OPENING, GATE_WAITING, WELL_NOTE } from '../src/data/village';

const at = (bosses: BossFates): Session => ({ ...createSession('axel'), bosses });
const spared = (count: number): BossFates => Object.fromEntries(BOSS_IDS.map((id, i) => [id, i < count ? 'spared' : 'banished']));

describe('finali', () => {
  it('trattare vale +1 per ogni capo risparmiato', () => {
    expect([0, 1, 2, 3].map((n) => treatBonus(at(spared(n)), 4))).toEqual([4, 5, 6, 7]);
  });
  it('trattare vale +2 con tutte e nove le letture, e niente con otto; ingannare non cambia', () => {
    const session = at(spared(1));
    expect(READINGS.map((id) => { session.opened.add(readKey(id)); return treatBonus(session, 4); })).toEqual([5, 5, 5, 5, 5, 5, 5, 5, 7]);
    expect(trickBonus(session, 5)).toBe(5);
    for (const missing of READINGS) {
      const other = at({});
      for (const id of READINGS) if (id !== missing) other.opened.add(readKey(id));
      expect(treatBonus(other, 4), missing).toBe(4);
    }
  });
  it('ingannare vale +1 per ogni indizio sul libro', () => {
    const session = at({});
    expect(trickBonus(session, 5)).toBe(5);
    session.opened.add('indizio-ortica');
    expect(trickBonus(session, 5)).toBe(6);
    session.opened.add('indizio-gozzo');
    expect(trickBonus(session, 3)).toBe(5);
  });
  it('ogni strada si tenta una volta sola, e il salvataggio se ne ricorda', () => {
    const session = at({});
    markTried(session, 'trattare');
    expect([hasTried(session, 'trattare'), hasTried(session, 'ingannare')]).toEqual([true, false]);
    const back = decodeSave(encodeSave({ session, map: 'mondo', at: START, facing: 'up', respawnMap: 'mondo', respawn: START, savedAt: 1 }))!.session;
    expect(hasTried(back, 'trattare')).toBe(true);
  });
  it('si offre chi è in piedi e non guida', () => {
    const session = at({});
    expect(readers(session)).toEqual([]);
    for (const id of [...session.captives]) freeCaptive(session, id);
    session.party[2]!.hp = 0;
    expect(readers(session).map(({ id }) => id)).toEqual([session.party[1]!.id, session.party[3]!.id]);
    strikeDown(session, session.party[1]!.id);
    expect(readers(session)).toHaveLength(1);
  });
});

describe('testi di capi e finali', () => {
  const speakers = new Set(['', 'Cantastorie', 'Cartello', 'Lapide', 'Bandecus', 'Madama Cocciniglia', 'Broumotto', 'Suor Gramigna', 'Graele', ...HEROES.map(({ name }) => name)]);
  const check = (name: string, lines: readonly Line[]) => {
    expect(lines.length, name).toBeGreaterThan(0);
    for (const [who, text] of lines) {
      expect(speakers.has(who), `${name}: ${who}`).toBe(true);
      expect(text.trim(), name).not.toBe('');
    }
  };
  it('ogni capo ha dialoghi completi, sigillo e destino', () => {
    for (const id of BOSS_IDS) {
      const boss = BOSSES[id];
      for (const part of ['doorLines', 'before', 'again', 'beaten', 'spared', 'banished', 'later'] as const) check(`${id}.${part}`, boss[part]);
      if (boss.laterWithLedger) check(`${id}.laterWithLedger`, boss.laterWithLedger);
      for (const text of [boss.seal, boss.fate.spared, boss.fate.banished]) expect(text.trim(), id).not.toBe('');
    }
    expect(new Set(BOSS_IDS.map((id) => BOSSES[id].seal)).size).toBe(3);
  });
  it('drago, registro e Porta di Pietra', () => {
    for (const [name, lines] of Object.entries({ ...DRAGON_LINES, ...HAND_OVER })) check(name, lines);
    for (const lines of [LEDGER_LINES, LEDGER_HINT.missing, LEDGER_HINT.found, GATE_WAITING(1), GATE_WAITING(2), WELL_NOTE, BORGIA_GRAVE]) check('registro e porta', lines);
    for (const { id } of HEROES) { check(`porta ${id}`, GATE_LINES[id]); check(`apertura ${id}`, GATE_OPENING[id]); }
  });
});

describe('la pagina bianca', () => {
  const texts = (lines: readonly Line[]) => lines.map(([, text]) => text);
  /** Ciò che resta quando ogni eroe è a terra. */
  const unheard = (lines: readonly Line[]) => texts(lines.filter(([who]) => who === 'Cantastorie' || who === 'Bandecus')).join(' ');
  const scene = [...HAND_OVER.before, ...HAND_OVER.fallen, ...HAND_OVER.after];

  it('righe entro 150 caratteri', () => {
    for (const [, text] of [...Object.values(DRAGON_LINES).flat(), ...scene]) expect(text.length, text).toBeLessThanOrEqual(150);
    for (const variant of Object.keys(TALES) as (keyof typeof TALES)[]) {
      for (const text of taleLines({ ending: TALES[variant].ending, variant, reader: 'axel' })) expect(text.length, text).toBeLessThanOrEqual(150);
    }
  });
  it('all\'incontro chiede la pagina, senza sapere che è bianca', () => {
    for (const lines of [DRAGON_LINES.before, DRAGON_LINES.beforeWithoutEsau]) {
      expect(unheard(lines)).toMatch(/ultima pagina.*Datemela\.$/);
      expect(texts(lines).join(' ')).not.toMatch(/bianc/i);
    }
    expect(DRAGON_LINES.beforeWithoutEsau.map(([who]) => who)).not.toContain('Esau');
  });
  it('prima di combattere si sa perché, anche con gli eroi a terra', () => {
    expect(unheard(DRAGON_LINES.fight)).toMatch(/Era bianca\..*Allora lo scrivo io\..*muoiono tutti/);
    expect(unheard(DRAGON_LINES.fightKnown)).toContain('penna');
  });
  it('la consegna si capisce anche con gli eroi a terra, e la pagina torna indietro', () => {
    expect(unheard(scene)).toMatch(/È bianca\..*«Morirono tutti\.».*No\. Frettoloso\..*Si rialzarono\..*tornò nel loro zaino.*Restituitela/);
  });
  it('il racconto della battaglia non presenta la pagina bianca come una sorpresa', () => {
    expect(TALES.battaglia.lines[0]).toContain('Era ancora bianca, e la penna era loro.');
    expect(TALES.battaglia.lines).toHaveLength(4);
    expect(TALES.battaglia.lines.join(' ')).not.toContain('Lo è sempre stata');
  });
});
