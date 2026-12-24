import { describe, expect, it } from 'vitest';
import { arm, createHero, gainXp, xpToNext } from '../src/core/heroState';
import { decodeSave, encodeSave, SAVE_VERSION, type SavedGame } from '../src/core/save';
import { createSession, freeCaptive } from '../src/core/session';
import { BOSS_IDS } from '../src/data/bosses';
import { START } from '../src/data/world';

function prologue(): SavedGame {
  const session = createSession('ludo');
  freeCaptive(session, session.captives[0]!);
  session.defeated.add('novizio');
  session.opened.add('tronchi-campo');
  session.party[0]!.hp = 7;
  return { session, at: { x: 47, y: 85 }, facing: 'left', respawn: START, savedAt: 1766500000000 };
}
function village(): SavedGame {
  const game = prologue();
  const { session } = game;
  for (const id of [...session.captives]) freeCaptive(session, id);
  session.metOrtica = true;
  for (const hero of session.party) gainXp(hero, 700);
  arm(session.party[0]!); arm(session.party[2]!);
  session.party[1]!.status = { kind: 'avvelenato', turns: Infinity };
  session.party[3]!.hp = 0;
  session.party[2]!.fatigue = 5;
  session.bag = { coins: 123, items: { infuso: 0, miele: 4 } };
  session.opened.add('rovi-mulino'); session.opened.add('cantina');
  session.looted.add('35,16');
  return { ...game, at: { x: 47, y: 24 }, facing: 'up' };
}
/** Testo fisso scritto dalla tappa 4 (versione 1): non va rigenerato. */
const STAGE_4 = '{"version":1,"savedAt":1766400000000,"at":{"x":47,"y":16},"facing":"up","respawn":{"x":47,"y":38},'
  + '"party":[{"id":"sigrid","level":8,"xp":150,"hp":41,"breath":3,"armed":true,"poisoned":false},{"id":"ludo","level":7,"xp":12,"hp":0,"breath":8,"armed":true,"poisoned":false},'
  + '{"id":"axel","level":6,"xp":119,"hp":20,"breath":0,"armed":false,"poisoned":true},{"id":"esau","level":6,"xp":0,"hp":41,"breath":9,"armed":true,"poisoned":false}],'
  + '"bag":{"coins":231,"items":{"infuso":3,"miele":0}},"captives":[],"metOrtica":true,'
  + '"defeated":["novizio","balestriere","predicatore","porta-zelota"],"opened":["tronchi-villaggio","cantina","rovi-mulino"],"looted":["35,16","75,6"]}';
/** Un salvataggio valido con un pezzo cambiato. */
function tampered(change: (data: any) => void): string {
  const data = JSON.parse(encodeSave(village()));
  change(data);
  return JSON.stringify(data);
}

describe('salvataggi', () => {
  it('a metà prologo torna tutto uguale', () => {
    const game = prologue();
    expect(decodeSave(encodeSave(game))).toEqual(game);
  });
  it('nel villaggio conserva oggetti, veleno, KO, borsa e luoghi aperti', () => {
    const game = village();
    const back = decodeSave(encodeSave(game))!;
    expect(back).toEqual(game);
    expect(back.session.party.map((hero) => hero.armed)).toEqual([true, false, true, false]);
    expect(back.session.party[1]!.status).toEqual({ kind: 'avvelenato', turns: Infinity });
    expect(back.session.opened.has('rovi-mulino')).toBe(true);
  });
  it('al livello massimo funziona ancora', () => {
    const game = village();
    for (const hero of game.session.party) gainXp(hero, 100000);
    expect(decodeSave(encodeSave(game))).toEqual(game);
  });
  it('capi e registro tornano come erano', () => {
    const fates = [{}, { gramigna: 'spared' }, { cocciniglia: 'banished', broumotto: 'spared' }, { cocciniglia: 'spared', broumotto: 'banished', gramigna: 'spared' }] as const;
    for (const bosses of fates) for (const ledger of [true, false]) {
      const game = village();
      Object.assign(game.session, { bosses, ledger });
      expect(decodeSave(encodeSave(game))).toEqual(game);
    }
  });
  it('legge un salvataggio della tappa 4 senza perdere nulla e senza sigilli', () => {
    const game = decodeSave(STAGE_4)!;
    expect(game).toMatchObject({ at: { x: 47, y: 16 }, facing: 'up', respawn: { x: 47, y: 38 }, savedAt: 1766400000000 });
    const { party, ...rest } = game.session;
    expect(rest).toEqual({
      captives: [], metOrtica: true, bosses: {}, ledger: false, bag: { coins: 231, items: { infuso: 3, miele: 0 } },
      defeated: new Set(['novizio', 'balestriere', 'predicatore', 'porta-zelota']), opened: new Set(['tronchi-villaggio', 'cantina', 'rovi-mulino']), looted: new Set(['35,16', '75,6']),
    });
    // Il vecchio Fiato rimasto diventa la Fatica già accumulata.
    expect(party.map(({ id, level, xp, hp, fatigue, armed, status }) => [id, level, xp, hp, fatigue, armed, status?.kind])).toEqual([
      ['sigrid', 8, 150, 41, 5, true, undefined], ['ludo', 7, 12, 0, 0, true, undefined], ['axel', 6, 119, 20, 9, false, 'avvelenato'], ['esau', 6, 0, 41, 0, true, undefined],
    ]);
    // Riscritto nel formato nuovo resta identico.
    expect(JSON.parse(encodeSave(game)).version).toBe(SAVE_VERSION);
    expect(decodeSave(encodeSave(game))).toEqual(game);
  });
  it('anche metà prologo della tappa 4 si legge ancora', () => {
    const { version: _, bosses: __, ledger: ___, ...old } = JSON.parse(encodeSave(prologue()));
    expect(decodeSave(JSON.stringify({ version: 1, ...old }))).toEqual(prologue());
  });
  it('la sorte e la porta dei capi sostituiti passano a chi ne ha preso il posto', () => {
    for (const fate of ['spared', 'banished']) {
      const old = decodeSave(tampered((d) => { d.bosses = { indaco: fate, contabile: fate, gramigna: 'spared' }; d.opened = ['porta-indaco', 'porta-contabile', 'porta-gramigna']; }))!;
      expect(old.session.bosses).toEqual({ cocciniglia: fate, broumotto: fate, gramigna: 'spared' });
      expect([...old.session.opened]).toEqual(['porta-cocciniglia', 'porta-broumotto', 'porta-gramigna']);
    }
    for (const id of ['indaco', 'contabile']) expect(decodeSave(tampered((d) => { d.bosses = { [id]: 'risparmiato' }; }))).toBeUndefined();
  });
  it('rifiuta capi non validi e un formato 2 senza capi', () => {
    for (const bosses of [undefined, null, [], 'cocciniglia', 3, ...BOSS_IDS.flatMap((id) => [true, null, 'risparmiato', ''].map((fate) => ({ [id]: fate })))]) {
      expect(decodeSave(tampered((d) => { d.bosses = bosses; })), JSON.stringify(bosses)).toBeUndefined();
    }
  });
  it('rifiuta testo rovinato', () => {
    const text = encodeSave(village());
    for (const bad of ['', 'ciao', 'null', '[]', '{}', '42', text.slice(0, -10)]) expect(decodeSave(bad), bad.slice(0, 10)).toBeUndefined();
  });
  it('rifiuta le altre versioni', () => {
    expect(SAVE_VERSION).toBe(2);
    for (const version of [0, 3, '2', undefined]) expect(decodeSave(tampered((d) => { d.version = version; }))).toBeUndefined();
  });
  it('rifiuta gruppi impossibili', () => {
    const cases: Record<string, (d: any) => void> = {
      doppio: (d) => { d.party[1].id = d.party[0].id; },
      mancante: (d) => { d.party.pop(); },
      sconosciuto: (d) => { d.party[0].id = 'altro'; },
      'libero e prigioniero': (d) => { d.captives = [d.party[1].id]; },
      'prigioniero doppio': (d) => { const { id } = d.party.pop(); d.captives = [id, id]; },
      vuoto: (d) => { d.captives = d.party.map((h: any) => h.id); d.party = []; },
      'tutti KO': (d) => { for (const h of d.party) h.hp = 0; },
    };
    for (const [name, change] of Object.entries(cases)) expect(decodeSave(tampered(change)), name).toBeUndefined();
  });
  it('rifiuta numeri, direzioni e insiemi non validi', () => {
    const cases: Record<string, (d: any) => void> = {
      'livello 0': (d) => { d.party[0].level = 0; },
      'livello a metà': (d) => { d.party[0].level = 4.5; },
      'PF negativi': (d) => { d.party[0].hp = -1; },
      'PF testo': (d) => { d.party[0].hp = '10'; },
      'esperienza nulla': (d) => { d.party[0].xp = null; },
      'monete negative': (d) => { d.bag.coins = -5; },
      'oggetto mancante': (d) => { delete d.bag.items.miele; },
      direzione: (d) => { d.facing = 'nord'; },
      posizione: (d) => { d.at = { x: 3 }; },
      insieme: (d) => { d.opened = 'cantina'; },
      'insieme di numeri': (d) => { d.looted = [3]; },
    };
    for (const [name, change] of Object.entries(cases)) expect(decodeSave(tampered(change)), name).toBeUndefined();
  });
  it('riporta entro i limiti i valori troppo alti', () => {
    const back = decodeSave(tampered((d) => { d.party[0].hp = 9999; d.party[0].fatigue = 9999; d.party[0].level = 99; d.party[0].xp = 99999; }))!;
    const hero = back.session.party[0]!;
    expect(hero.level).toBe(12);
    expect(hero.hp).toBe(createHero('ludo', 12).maxHp);
    expect(hero.fatigue).toBe(hero.maxFatigue);
    expect(hero.xp).toBe(xpToNext(12) - 1);
  });
});
