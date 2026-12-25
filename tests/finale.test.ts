import { describe, expect, it } from 'vitest';
import { hasTried, markTried, readers, strikeDown, treatBonus, trickBonus } from '../src/core/finale';
import { decodeSave, encodeSave } from '../src/core/save';
import { createSession, freeCaptive, type Session } from '../src/core/session';
import { BOSS_IDS, BOSSES, LEDGER_HINT, LEDGER_LINES, type BossFates } from '../src/data/bosses';
import type { Line } from '../src/data/dialogues';
import { DRAGON_LINES } from '../src/data/finale';
import { HEROES } from '../src/data/heroes';
import { START } from '../src/data/world';
import { BORGIA_GRAVE, GATE_LINES, GATE_OPENING, GATE_WAITING, WELL_NOTE } from '../src/data/village';

const at = (bosses: BossFates): Session => ({ ...createSession('axel'), bosses });
const spared = (count: number): BossFates => Object.fromEntries(BOSS_IDS.map((id, i) => [id, i < count ? 'spared' : 'banished']));

describe('finali', () => {
  it('trattare vale +1 per ogni capo risparmiato', () => {
    expect([0, 1, 2, 3].map((n) => treatBonus(at(spared(n)), 4))).toEqual([4, 5, 6, 7]);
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
});
