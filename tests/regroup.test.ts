import { describe, expect, it } from 'vitest';
import { decodeSave, encodeSave } from '../src/core/save';
import { createSession, freeCaptive, regroup, type Session } from '../src/core/session';
import type { HeroId } from '../src/data/heroes';
import { START } from '../src/data/world';

function full(): Session {
  const session = createSession('esau');
  for (const id of [...session.captives]) freeCaptive(session, id);
  return session;
}
const ids = (session: Session) => session.party.map(({ id }) => id);
const fell = (session: Session, ...down: HeroId[]) => { for (const hero of session.party) if (down.includes(hero.id)) hero.hp = 0; regroup(session); };
const rise = (session: Session, ...up: HeroId[]) => { for (const hero of session.party) if (up.includes(hero.id)) hero.hp = hero.maxHp; regroup(session); };

describe('capogruppo a terra', () => {
  it('va in fondo e guida il secondo, finché non si rialza', () => {
    const session = full();
    fell(session, 'esau');
    expect(ids(session)).toEqual(['sigrid', 'ludo', 'axel', 'esau']);
    regroup(session);
    expect(ids(session)).toEqual(['sigrid', 'ludo', 'axel', 'esau']);
    rise(session, 'esau');
    expect(ids(session)).toEqual(['esau', 'sigrid', 'ludo', 'axel']);
    expect(session.line).toBeUndefined();
  });
  it('un compagno a terra non cambia la fila', () => {
    const session = full();
    fell(session, 'sigrid', 'axel');
    expect(ids(session)).toEqual(['esau', 'sigrid', 'ludo', 'axel']);
    expect(session.line).toBeUndefined();
  });
  it('se cade anche chi ne fa le veci tocca al successivo in piedi', () => {
    const session = full();
    fell(session, 'esau');
    fell(session, 'sigrid');
    expect(ids(session)).toEqual(['ludo', 'axel', 'esau', 'sigrid']);
    rise(session, 'sigrid');
    expect(ids(session)[0]).toBe('sigrid');
    rise(session, 'esau');
    expect(ids(session)).toEqual(['esau', 'sigrid', 'ludo', 'axel']);
  });
  it('con tutti a terra resta com\'è', () => {
    const session = full();
    fell(session, 'esau', 'sigrid', 'ludo', 'axel');
    expect(ids(session)).toEqual(['esau', 'sigrid', 'ludo', 'axel']);
  });
  it('chi si libera intanto sta in coda, al livello dell\'eroe scelto', () => {
    const session = createSession('esau');
    freeCaptive(session, 'sigrid');
    session.party[0]!.level = 5;
    fell(session, 'esau');
    freeCaptive(session, 'ludo');
    expect(session.party.at(-1)).toMatchObject({ id: 'ludo', level: 5 });
    rise(session, 'esau');
    expect(ids(session)).toEqual(['esau', 'sigrid', 'ludo']);
  });
  it('il salvataggio ricorda chi deve tornare in testa', () => {
    const session = full();
    fell(session, 'esau');
    const game = { session, at: START, facing: 'up' as const, map: 'mondo', respawnMap: 'mondo', respawn: START, savedAt: 1 };
    const back = decodeSave(encodeSave(game))!;
    expect(back).toEqual(game);
    rise(back.session, 'esau');
    expect(ids(back.session)).toEqual(['esau', 'sigrid', 'ludo', 'axel']);
    const data = JSON.parse(encodeSave(game));
    for (const line of [['esau'], ['esau', 'esau', 'ludo', 'axel'], ['altro'], 'esau']) expect(decodeSave(JSON.stringify({ ...data, line }))).toBeUndefined();
  });
});
