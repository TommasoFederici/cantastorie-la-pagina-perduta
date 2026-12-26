import { afterEach, describe, expect, it, vi } from 'vitest';
import { arm, createHero, gainXp, xpToNext } from '../src/core/heroState';
import { decodeSave, encodeSave, SAVE_VERSION, stepOutside, type SavedGame } from '../src/core/save';
import { createSession, freeCaptive } from '../src/core/session';
import { BOSS_IDS } from '../src/data/bosses';
import { canStand, FOOTPRINTS, MAPS } from '../src/data/maps';
import { ORTICA_DOOR, ORTICA_MAP, START } from '../src/data/world';
import { readSave, writeSave } from '../src/storage';

function prologue(): SavedGame {
  const session = createSession('ludo');
  freeCaptive(session, session.captives[0]!);
  session.defeated.add('novizio');
  session.opened.add('tronchi-campo');
  session.party[0]!.hp = 7;
  return { session, map: 'mondo', at: { x: 47, y: 85 }, facing: 'left', respawnMap: 'mondo', respawn: START, savedAt: 1766500000000 };
}
function village(): SavedGame {
  const game = prologue();
  const { session } = game;
  for (const id of [...session.captives]) freeCaptive(session, id);
  session.metOrtica = true;
  gainXp(session.party, 700);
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
/** Testo fisso scritto prima delle mappe interne (versione 2): non va rigenerato. */
const ONE_MAP = '{"version":2,"savedAt":1766600000000,"at":{"x":84,"y":7},"facing":"up","respawn":{"x":38,"y":58},'
  + '"party":[{"id":"ludo","level":10,"xp":33,"hp":50,"fatigue":4,"armed":true,"poisoned":false},{"id":"axel","level":10,"xp":0,"hp":51,"fatigue":0,"armed":true,"poisoned":false},'
  + '{"id":"esau","level":9,"xp":5,"hp":12,"fatigue":9,"armed":true,"poisoned":true},{"id":"sigrid","level":10,"xp":7,"hp":0,"fatigue":2,"armed":false,"poisoned":false}],'
  + '"bag":{"coins":310,"items":{"infuso":2,"miele":5},"brews":{"fumo":1}},"captives":[],"metOrtica":true,"bosses":{"cocciniglia":"spared","gramigna":"banished"},"ledger":true,"boon":"esau",'
  + '"defeated":["novizio","porta-zelota"],"opened":["tronchi-villaggio","porta-cocciniglia","casa-cuscini","casa-cuscini-sfondata"],"looted":["35,16","63,33","62,30"]}';
const GATE_FRONT = { x: 47, y: 13 };
/** Com'era fino alla versione 3: livello ed esperienza di ogni eroe. */
const apart = (d: any): void => { for (const h of d.party) { h.level = d.level; h.xp = 0; } delete d.level; delete d.xp; };
/** Un salvataggio valido con un pezzo cambiato. */
function tampered(change: (data: any) => void): string {
  const data = JSON.parse(encodeSave(village()));
  change(data);
  return JSON.stringify(data);
}

describe('punto di risveglio da Nonna Ortica', () => {
  afterEach(() => { vi.unstubAllGlobals(); });
  const stored = (text: string | null) => {
    let kept = text;
    vi.stubGlobal('localStorage', { getItem: () => kept, setItem: (_key: string, value: string) => { kept = value; } });
  };
  it('chi aveva salvato con quello vicino alla porta prende quello davanti a lei, e il resto non cambia', () => {
    stored(null);
    const old: SavedGame = { ...village(), respawnMap: ORTICA_MAP, respawn: { x: 6, y: 8 } };
    expect(writeSave(old)).toBe(true);
    expect(readSave()).toEqual({ ...old, respawn: ORTICA_DOOR });
  });
  it('gli altri punti di risveglio restano dove sono', () => {
    stored(null);
    const game: SavedGame = { ...village(), respawnMap: 'cantina', respawn: { x: 6, y: 8 } };
    writeSave(game);
    expect(readSave()).toEqual(game);
  });
  it('dalla mappa unica ci si risveglia davanti a lei', () => {
    stored(ONE_MAP);
    expect(readSave()).toMatchObject({ respawnMap: ORTICA_MAP, respawn: ORTICA_DOOR });
  });
  it('senza salvataggio, o con uno rovinato, lo si dice come prima', () => {
    stored(null); expect(readSave()).toBe('none');
    stored('{'); expect(readSave()).toBe('broken');
  });
});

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
    gainXp(game.session.party, 100000);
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
      // Livello unico: quello di Sigrid, che era più avanti. 150 punti su 320 diventano 225 su 480. Chi cresce prende i PF nuovi, chi è KO no.
      ['sigrid', 8, 225, 41, 5, true, undefined], ['ludo', 8, 225, 0, 0, true, undefined], ['axel', 8, 225, 30, 9, false, 'avvelenato'], ['esau', 8, 225, 51, 0, true, undefined],
    ]);
    // Riscritto nel formato nuovo resta identico.
    expect(JSON.parse(encodeSave(game)).version).toBe(SAVE_VERSION);
    expect(decodeSave(encodeSave(game))).toEqual(game);
  });
  it('legge un salvataggio con la mappa unica senza perdere nulla', () => {
    const game = decodeSave(ONE_MAP)!;
    expect(game).toMatchObject({ map: 'mondo', at: { x: 84, y: 7 }, facing: 'up', respawnMap: 'mondo', respawn: { x: 38, y: 58 } });
    const { party, ...rest } = game.session;
    expect(rest).toEqual({
      captives: [], metOrtica: true, bosses: { cocciniglia: 'spared', gramigna: 'banished' }, ledger: true, boon: 'esau',
      bag: { coins: 310, items: { infuso: 2, miele: 5 }, brews: { fumo: 1 } },
      defeated: new Set(['novizio', 'porta-zelota']), opened: new Set(['tronchi-villaggio', 'porta-cocciniglia', 'casa-cuscini', 'casa-cuscini-sfondata']), looted: new Set(['35,16', '63,33', '62,30']),
    });
    expect(party.map(({ id, level, xp, hp, fatigue, armed, status }) => [id, level, xp, hp, fatigue, armed, status?.kind])).toEqual([
      ['ludo', 10, 49, 50, 4, true, undefined], ['axel', 10, 49, 51, 0, true, undefined], ['esau', 10, 49, 17, 9, true, 'avvelenato'], ['sigrid', 10, 49, 0, 2, false, undefined],
    ]);
    expect(decodeSave(encodeSave(game))).toEqual(game);
  });
  it('chi era dentro un edificio si ritrova fuori, ma solo venendo dalla mappa unica', () => {
    const sartoria = { area: [80, 4, 88, 9], out: { x: 84, y: 10 } } as const;
    expect([{ x: 80, y: 4 }, { x: 88, y: 9 }, { x: 84, y: 10 }, { x: 79, y: 5 }].map((at) => stepOutside(at, [sartoria]))).toEqual([sartoria.out, sartoria.out, sartoria.out, { x: 79, y: 5 }]);
    const old = decodeSave(ONE_MAP, [sartoria])!;
    expect([old.at, old.respawn]).toEqual([sartoria.out, { x: 38, y: 58 }]);
    const inside = { ...old, map: 'sartoria', at: { x: 82, y: 6 } };
    expect(decodeSave(encodeSave(inside), [sartoria])).toEqual(inside);
  });
  it('con gli edifici veri, chi era dentro sta davanti alla porta e da Nonna Ortica ci si risveglia in casa', () => {
    const game = decodeSave(ONE_MAP, FOOTPRINTS)!;
    expect([game.map, game.at]).toEqual(['mondo', { x: 84, y: 10 }]);
    expect([game.respawnMap, game.respawn]).toEqual([ORTICA_MAP, ORTICA_DOOR]);
    expect(canStand(game.respawnMap, game.respawn)).toBe(true);
    // Dalla mappa unica non si resta mai dentro un tetto.
    const data = JSON.parse(ONE_MAP);
    MAPS[0]!.rows.forEach((row, y) => [...row].forEach((symbol, x) => {
      if (symbol !== 'A' && symbol !== 'O' && symbol !== 'D') return;
      data.at = { x, y };
      expect(canStand('mondo', decodeSave(JSON.stringify(data), FOOTPRINTS)!.at), `${x},${y}`).toBe(true);
    }));
  });
  it('chi aveva salvato in un punto della torre o del cortile riparte dalla Porta di Pietra', () => {
    const at = (cell: { x: number; y: number }) => stepOutside(cell, FOOTPRINTS);
    // Le due ali, la tana, le vecchie aperture, il cortile e la strada che c'è ancora.
    for (const cell of [{ x: 34, y: 2 }, { x: 41, y: 8 }, { x: 61, y: 2 }, { x: 54, y: 8 }, { x: 46, y: 4 }, { x: 53, y: 5 }, { x: 51, y: 9 }, { x: 47, y: 10 }]) expect(at(cell), `${cell.x},${cell.y}`).toEqual(GATE_FRONT);
    // Appena fuori non cambia nulla: il cimitero, la filanda, la porta aperta.
    for (const cell of [{ x: 30, y: 4 }, { x: 67, y: 10 }, { x: 47, y: 11 }]) expect(at(cell)).toEqual(cell);
    expect(canStand('mondo', GATE_FRONT)).toBe(true);
  });
  it.each([1, 2, 3])('versione %i: posizione e risveglio nel vecchio cortile passano davanti alla Porta di Pietra', (version) => {
    const saved = (at: unknown, respawn: unknown, maps = {}) => decodeSave(tampered((d) => { apart(d); Object.assign(d, { version, at, respawn }, maps); if (version < 3) { delete d.map; delete d.respawnMap; } if (version === 1) { delete d.bosses; delete d.ledger; } }), FOOTPRINTS)!;
    for (const cell of [{ x: 31, y: 0 }, { x: 66, y: 10 }, { x: 47, y: 7 }, { x: 51, y: 9 }, { x: 47, y: 8 }]) {
      expect(saved(cell, cell)).toMatchObject({ map: 'mondo', at: GATE_FRONT, respawnMap: 'mondo', respawn: GATE_FRONT });
      expect(saved({ x: 47, y: 24 }, cell)).toMatchObject({ at: { x: 47, y: 24 }, respawn: GATE_FRONT });
      expect(saved(cell, { x: 47, y: 24 })).toMatchObject({ at: GATE_FRONT, respawn: { x: 47, y: 24 } });
    }
    if (version < 3) return;
    // Le stesse coordinate su un'altra mappa non c'entrano, e chi è dentro la torre con la pagina ci resta.
    const inside = { x: 32, y: 7 };
    expect(saved(inside, inside, { map: 'torre', respawnMap: 'caverna', opened: ['ultima-pagina'] })).toMatchObject({ map: 'torre', at: inside, respawnMap: 'caverna', respawn: inside });
  });
  it('chi era nella torre senza la pagina riparte dalla Porta di Pietra, e si risveglia dove prima', () => {
    const back = decodeSave(tampered((d) => { d.map = 'torre'; d.at = { x: 17, y: 5 }; }), FOOTPRINTS);
    expect(back).toMatchObject({ map: 'mondo', at: GATE_FRONT, respawnMap: 'mondo', respawn: START });
  });
  it('dalla versione 3 non si sposta chi sta in altri punti della mappa esterna, nemmeno dove prima c\'erano gli interni', () => {
    const at = { x: 84, y: 7 };
    expect(decodeSave(tampered((d) => { d.at = at; }), FOOTPRINTS)!.at).toEqual(at);
  });
  it('mappa, tutina e roba sequestrata tornano identiche', () => {
    const game: SavedGame = { ...village(), map: 'caverna', respawnMap: 'ortica' };
    game.session.party.find(({ id }) => id === 'esau')!.outfit = 'fantino';
    game.session.stash = { bag: { coins: 87, items: { infuso: 3, miele: 1 }, brews: { sorso: 2 } }, armed: ['ludo', 'axel'] };
    game.session.bag = { coins: 0, items: { infuso: 0, miele: 0 } };
    const back = decodeSave(encodeSave(game))!;
    expect(back).toEqual(game);
    expect('stash' in decodeSave(encodeSave(village()))!.session).toBe(false);
  });
  it('rifiuta i campi nuovi rovinati', () => {
    const cases: Record<string, (d: any) => void> = {
      'senza mappa': (d) => { delete d.map; }, 'mappa vuota': (d) => { d.map = ''; }, 'mappa numero': (d) => { d.map = 3; }, 'risveglio senza mappa': (d) => { d.respawnMap = null; },
      'vestito ignoto': (d) => { d.outfit = { esau: 'frac' }; }, 'vestito di nessuno': (d) => { d.outfit = { altro: 'fantino' }; }, 'vestiti in elenco': (d) => { d.outfit = ['fantino']; },
      'roba nulla': (d) => { d.stash = null; }, 'roba senza borsa': (d) => { d.stash = { armed: [] }; }, 'roba di nessuno': (d) => { d.stash = { bag: d.bag, armed: ['altro'] }; },
      'monete sequestrate negative': (d) => { d.stash = { bag: { ...d.bag, coins: -1 }, armed: [] }; },
    };
    for (const [name, change] of Object.entries(cases)) expect(decodeSave(tampered(change)), name).toBeUndefined();
  });
  it('anche metà prologo della tappa 4 si legge ancora', () => {
    const { version: _, bosses: __, ledger: ___, ...old } = JSON.parse(encodeSave(prologue()));
    apart(old);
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
  it('versione 3: i livelli diversi diventano uno solo, quello più alto, senza togliere PF a nessuno', () => {
    const levels = [6, 9, 9, 7]; const points = [200, 90, 180, 0];
    const back = decodeSave(tampered((d) => { d.version = 3; apart(d); d.party.forEach((h: any, i: number) => { h.level = levels[i]; h.xp = points[i]; h.hp = i === 3 ? 0 : 20; }); }))!;
    // 180 punti su 360: a metà strada resta a metà strada.
    expect(back.session.party.map(({ level, xp, hp }) => [level, xp, hp])).toEqual([[9, xpToNext(9) / 2, 35], [9, 270, 20], [9, 270, 20], [9, 270, 0]]);
    expect(back.session.party.every(({ moves }) => moves.length === 4)).toBe(true);
    expect(decodeSave(encodeSave(back))).toEqual(back);
  });
  it('gli oggetti nuovi si conservano, anche finiti', () => {
    const game = village();
    game.session.bag.items = { infuso: 1, miele: 0, nonna: 2, sali: 0, petardo: 3 };
    expect(decodeSave(encodeSave(game))).toEqual(game);
  });
  it('la partita finita si riconosce, e salvando di nuovo non lo è più', () => {
    const game: SavedGame = { ...village(), finished: true };
    expect(decodeSave(encodeSave(game))).toEqual(game);
    expect(JSON.parse(encodeSave(game)).version).toBe(SAVE_VERSION);
    expect('finished' in decodeSave(encodeSave(village()))!).toBe(false);
    for (const old of [STAGE_4, ONE_MAP]) expect('finished' in decodeSave(old)!).toBe(false);
  });
  it('rifiuta le altre versioni', () => {
    expect(SAVE_VERSION).toBe(4);
    for (const version of [0, 5, '4', undefined]) expect(decodeSave(tampered((d) => { d.version = version; }))).toBeUndefined();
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
      'livello 0': (d) => { d.level = 0; },
      'livello a metà': (d) => { d.level = 4.5; },
      'PF negativi': (d) => { d.party[0].hp = -1; },
      'PF testo': (d) => { d.party[0].hp = '10'; },
      'esperienza nulla': (d) => { d.xp = null; },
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
    const back = decodeSave(tampered((d) => { d.party[0].hp = 9999; d.party[0].fatigue = 9999; d.level = 99; d.xp = 99999; }))!;
    const hero = back.session.party[0]!;
    expect(hero.level).toBe(12);
    expect(hero.hp).toBe(createHero('ludo', 12).maxHp);
    expect(hero.fatigue).toBe(hero.maxFatigue);
    expect(hero.xp).toBe(xpToNext(12) - 1);
  });
});
