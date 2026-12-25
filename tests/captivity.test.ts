import { describe, expect, it } from 'vitest';
import { capture, isBurned, isCaptive, plead, pull, recover, ropeTarget } from '../src/core/captivity';
import { arm } from '../src/core/heroState';
import { decodeSave, encodeSave } from '../src/core/save';
import { createSession, freeCaptive, type Session } from '../src/core/session';
import { CAVE, WAKE } from '../src/data/cave';
import { PHRASES } from '../src/data/caveLines';
import { START } from '../src/data/world';

/** Il gruppo al completo come arriva alla caverna. */
function group(): Session {
  const session = createSession('ludo');
  for (const id of [...session.captives]) freeCaptive(session, id);
  arm(session.party[0]!); arm(session.party[2]!);
  session.bag = { coins: 321, items: { infuso: 3, miele: 2 }, brews: { fumo: 1 } };
  return session;
}
const reload = (session: Session): Session => decodeSave(encodeSave({ session, map: CAVE.id, at: WAKE, facing: 'down', respawnMap: 'mondo', respawn: START, savedAt: 1 }))!.session;
const die = (face: number) => () => (face - 0.5) / 20;

describe('prigionia', () => {
  it('la cattura toglie borsa e oggetti e rimette tutti in piedi, una volta sola', () => {
    const session = group();
    session.party[1]!.hp = 0; session.party[0]!.fatigue = 5;
    capture(session);
    expect(isCaptive(session)).toBe(true);
    expect(session.bag).toEqual({ coins: 0, items: { infuso: 0, miele: 0 } });
    for (const hero of session.party) expect([hero.armed, hero.hp, hero.fatigue]).toEqual([false, hero.maxHp, 0]);
    const { stash } = session;
    capture(session);
    expect(session.stash).toBe(stash);
  });
  it('la roba torna identica, più ciò che si è guadagnato senza', () => {
    const session = group();
    const before = structuredClone({ bag: session.bag, party: session.party });
    capture(session);
    recover(session);
    expect(session.stash).toBeUndefined();
    expect(session.bag).toEqual(before.bag);
    expect(session.party.map(({ armed, maxHp, moves }) => ({ armed, maxHp, moves }))).toMatchObject(before.party.map(({ armed, maxHp }) => ({ armed, maxHp })));
    capture(session);
    session.bag.coins = 9; session.bag.items.miele = 1;
    recover(session);
    expect(session.bag).toEqual({ coins: 330, items: { infuso: 3, miele: 3 }, brews: { fumo: 1 } });
    recover(session);
    expect(session.bag.coins).toBe(330);
  });
  it('con tutti i dadi a 1 la corda cede al sesto tentativo, senza KO, anche ricaricando ogni volta', () => {
    let session = group();
    capture(session);
    const targets: number[] = [];
    let tries = 0;
    while (isCaptive(session)) {
      targets.push(ropeTarget(session));
      pull(session, () => 0);
      session = reload(session);
      tries += 1;
      expect(tries).toBeLessThanOrEqual(6);
    }
    expect(tries).toBe(6);
    expect(targets.slice(0, 5)).toEqual([15, 12, 9, 6, 3]);
    expect(session.party.every(({ hp }) => hp > 0)).toBe(true);
    recover(session);
    expect([session.bag.coins, session.party.filter(({ armed }) => armed).length]).toEqual([321, 2]);
  });
  it('tira Sigrid col suo bonus, o chi è in piedi senza', () => {
    const session = group(); capture(session);
    const sigrid = session.party.find(({ id }) => id === 'sigrid')!;
    expect(pull(session, die(2)).check).toMatchObject({ bonus: sigrid.aim, hero: sigrid });
    sigrid.hp = 0;
    expect(pull(session, die(2)).check).toMatchObject({ bonus: 0 });
  });
  it('ogni frase ha la sua difficoltà e si brucia', () => {
    expect(PHRASES.map(({ shift }) => 13 + shift)).toEqual([10, 12, 14, 16]);
    for (const phrase of PHRASES) {
      const session = group(); capture(session);
      expect(plead(session, phrase, die(13 + phrase.shift - 4)).success).toBe(false);
      expect([isBurned(session, phrase.id), isCaptive(session)]).toEqual([true, true]);
      expect(plead(session, phrase, die(13 + phrase.shift - 3)).success).toBe(true);
      expect(isCaptive(session)).toBe(false);
    }
  });
});
