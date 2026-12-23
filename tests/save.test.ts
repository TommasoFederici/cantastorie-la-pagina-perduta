import { describe, expect, it } from 'vitest';
import { arm, createHero, gainXp } from '../src/core/heroState';
import { decodeSave, encodeSave, SAVE_VERSION, type SavedGame } from '../src/core/save';
import { createSession, freeCaptive } from '../src/core/session';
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
  session.party[2]!.breath = 1;
  session.bag = { coins: 123, items: { infuso: 0, miele: 4 } };
  session.opened.add('rovi-mulino'); session.opened.add('cantina');
  session.looted.add('35,16');
  return { ...game, at: { x: 47, y: 24 }, facing: 'up' };
}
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
  it('rifiuta testo rovinato', () => {
    const text = encodeSave(village());
    for (const bad of ['', 'ciao', 'null', '[]', '{}', '42', text.slice(0, -10)]) expect(decodeSave(bad), bad.slice(0, 10)).toBeUndefined();
  });
  it('rifiuta le altre versioni', () => {
    for (const version of [SAVE_VERSION + 1, SAVE_VERSION - 1, String(SAVE_VERSION), undefined]) expect(decodeSave(tampered((d) => { d.version = version; }))).toBeUndefined();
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
    const back = decodeSave(tampered((d) => { d.party[0].hp = 9999; d.party[0].breath = 9999; d.party[0].level = 99; d.party[0].xp = 99999; }))!;
    const hero = back.session.party[0]!;
    expect(hero.level).toBe(12);
    expect(hero.hp).toBe(createHero('ludo', 12).maxHp);
    expect(hero.breath).toBe(hero.maxBreath);
  });
});
