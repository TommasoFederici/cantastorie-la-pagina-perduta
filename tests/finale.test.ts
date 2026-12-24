import { describe, expect, it } from 'vitest';
import { approachBonus, approachRefusal, approachTarget, tryApproach, type Approach } from '../src/core/finale';
import { createSession, type Session } from '../src/core/session';
import { BOSS_IDS, BOSSES, LEDGER_HINT, LEDGER_LINES, type BossFates } from '../src/data/bosses';
import type { Line } from '../src/data/dialogues';
import { DRAGON_LINES, ENDINGS } from '../src/data/finale';
import { HEROES } from '../src/data/heroes';
import { BORGIA_GRAVE, GATE_LINES, GATE_OPENING, GATE_WAITING, WELL_NOTE } from '../src/data/village';

const at = (bosses: BossFates, ledger = false): Session => ({ ...createSession('axel'), bosses, ledger });
const spared = (count: number): BossFates => Object.fromEntries(BOSS_IDS.map((id, i) => [id, i < count ? 'spared' : 'banished']));
/** I risultati del d20 che riescono. */
const winning = (approach: Approach, session: Session) => Array.from({ length: 20 }, (_, i) => i + 1).filter((die) => {
  const check = tryApproach(approach, session, () => (die - 0.5) / 20);
  expect(check).toMatchObject({ die, bonus: approachBonus(approach, session), target: approachTarget(approach) });
  return check.success;
});

describe('finali', () => {
  it('per trattare servono almeno due capi risparmiati', () => {
    expect([0, 1, 2, 3].map((n) => approachRefusal('trattare', at(spared(n), true)) === undefined)).toEqual([false, false, true, true]);
  });
  it('per ingannare serve il registro, e basta quello', () => {
    expect(approachRefusal('ingannare', at(spared(3)))).toBeDefined();
    expect(approachRefusal('ingannare', at(spared(0), true))).toBeUndefined();
  });
  it('bonus e probabilità: trattare 55% o 65%, ingannare 60%', () => {
    const cases = [['trattare', 2, 4, 11], ['trattare', 3, 6, 13], ['ingannare', 0, 4, 12], ['ingannare', 3, 4, 12]] as const;
    for (const [approach, count, bonus, faces] of cases) {
      const session = at(spared(count), true);
      expect(approachBonus(approach, session), approach).toBe(bonus);
      expect(winning(approach, session), `${approach}, ${count} risparmiati`).toHaveLength(faces);
    }
  });
  it('1 fallisce e 20 riesce sempre', () => {
    for (const approach of ['trattare', 'ingannare'] as const) for (const n of [0, 2, 3]) {
      const dice = winning(approach, at(spared(n), true));
      expect(dice).not.toContain(1);
      expect(dice).toContain(20);
    }
  });
});

describe('testi di capi e finali', () => {
  const speakers = new Set(['', 'Cartello', 'Lapide', 'Bandecus', 'Madama Cocciniglia', 'Broumotto', 'Suor Gramigna', 'Graele', ...HEROES.map(({ name }) => name)]);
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
    for (const [name, lines] of Object.entries(DRAGON_LINES)) check(name, lines);
    for (const lines of [LEDGER_LINES, LEDGER_HINT.missing, LEDGER_HINT.found, GATE_WAITING(1), GATE_WAITING(2), WELL_NOTE, BORGIA_GRAVE]) check('registro e porta', lines);
    for (const { id } of HEROES) { check(`porta ${id}`, GATE_LINES[id]); check(`apertura ${id}`, GATE_OPENING[id]); }
  });
  it('ogni finale ha titolo, racconto e una battuta diversa per ogni eroe', () => {
    expect(Object.keys(ENDINGS).sort()).toEqual(['combattere', 'ingannare', 'trattare']);
    for (const [id, { title, lines, last }] of Object.entries(ENDINGS)) {
      expect(lines.length, id).toBeGreaterThan(0);
      const words = HEROES.map((hero) => last[hero.id]);
      for (const text of [title, ...lines, ...words]) expect(text?.trim(), id).toBeTruthy();
      expect(new Set(words).size, id).toBe(HEROES.length);
    }
  });
});
