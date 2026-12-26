import { describe, expect, it } from 'vitest';
import { isCaptive, recover } from '../src/core/captivity';
import { canHandOver } from '../src/core/finale';
import { decodeSave, encodeSave } from '../src/core/save';
import { fromCode, toCode } from '../src/core/saveCode';
import { FIGHTS } from '../src/data/cave';
import { canStand, FOOTPRINTS } from '../src/data/maps';

type Point = 'prologo' | 'villaggio' | 'legati' | 'tra-goblin' | 'caverna-finita' | 'bandecus';
/** Testi fissi, scritti con `encodeSave` di prima del livello unico (versione 3): non vanno rigenerati. */
const V3: Record<Point, string> = {
  prologo: '{"version":3,"savedAt":1766700000000,"map":"mondo","at":{"x":47,"y":85},"facing":"up","respawnMap":"mondo","respawn":{"x":51,"y":88},"party":[{"id":"ludo","level":3,"xp":0,"hp":7,"fatigue":0,"armed":false,"poisoned":false},{"id":"esau","level":3,"xp":0,"hp":26,"fatigue":0,"armed":false,"poisoned":false}],"bag":{"coins":16,"items":{"infuso":2,"miele":1}},"captives":["sigrid","axel"],"metOrtica":false,"bosses":{},"ledger":false,"defeated":["novizio"],"opened":["tronchi-campo"],"looted":[]}',
  villaggio: '{"version":3,"savedAt":1766700000000,"map":"mondo","at":{"x":47,"y":30},"facing":"up","respawnMap":"ortica","respawn":{"x":6,"y":8},"party":[{"id":"sigrid","level":7,"xp":0,"hp":54,"fatigue":0,"armed":true,"poisoned":true},{"id":"esau","level":7,"xp":0,"hp":46,"fatigue":0,"armed":true,"poisoned":false},{"id":"ludo","level":7,"xp":0,"hp":0,"fatigue":0,"armed":true,"poisoned":false},{"id":"axel","level":7,"xp":0,"hp":42,"fatigue":4,"armed":true,"poisoned":false}],"bag":{"coins":260,"items":{"infuso":4,"miele":3,"nonna":1,"sali":1}},"captives":[],"metOrtica":true,"bosses":{"cocciniglia":"spared"},"ledger":true,"defeated":["novizio","avvelenatrice","balestriere","zelota","predicatore"],"opened":["tronchi-campo","cantina","tronchi-palco","tronchi-ponte","tronchi-villaggio","biglietto-graele","porta-cocciniglia"],"looted":["35,16"]}',
  legati: '{"version":3,"savedAt":1766700000000,"map":"caverna","at":{"x":5,"y":18},"facing":"up","respawnMap":"caverna","respawn":{"x":5,"y":18},"party":[{"id":"sigrid","level":11,"xp":0,"hp":74,"fatigue":0,"armed":false,"poisoned":false},{"id":"esau","level":11,"xp":0,"hp":66,"fatigue":0,"armed":false,"poisoned":false},{"id":"ludo","level":11,"xp":0,"hp":64,"fatigue":0,"armed":false,"poisoned":false},{"id":"axel","level":11,"xp":0,"hp":62,"fatigue":0,"armed":false,"poisoned":false}],"bag":{"coins":0,"items":{"infuso":0,"miele":0}},"captives":[],"metOrtica":true,"bosses":{"cocciniglia":"spared","broumotto":"banished","gramigna":"spared"},"ledger":true,"stash":{"bag":{"coins":260,"items":{"infuso":4,"miele":3,"nonna":1,"sali":1}},"armed":["sigrid","esau","ludo","axel"]},"outfit":{"esau":"fantino"},"defeated":["novizio","avvelenatrice","balestriere","zelota","predicatore"],"opened":["tronchi-campo","cantina","tronchi-palco","tronchi-ponte","tronchi-villaggio","biglietto-graele","porta-cocciniglia","porta-broumotto","porta-gramigna","porta-di-pietra","piena"],"looted":[]}',
  'tra-goblin': '{"version":3,"savedAt":1766700000000,"map":"caverna","at":{"x":29,"y":14},"facing":"up","respawnMap":"caverna","respawn":{"x":5,"y":18},"party":[{"id":"sigrid","level":11,"xp":0,"hp":74,"fatigue":0,"armed":true,"poisoned":false},{"id":"esau","level":11,"xp":0,"hp":66,"fatigue":0,"armed":true,"poisoned":false},{"id":"ludo","level":11,"xp":0,"hp":64,"fatigue":0,"armed":true,"poisoned":false},{"id":"axel","level":11,"xp":0,"hp":62,"fatigue":0,"armed":true,"poisoned":false}],"bag":{"coins":260,"items":{"infuso":4,"miele":3}},"captives":[],"metOrtica":true,"bosses":{"cocciniglia":"spared","broumotto":"banished","gramigna":"spared"},"ledger":true,"outfit":{"esau":"fantino"},"defeated":["novizio","avvelenatrice","balestriere","zelota","predicatore"],"opened":["tronchi-campo","cantina","tronchi-palco","tronchi-ponte","tronchi-villaggio","biglietto-graele","porta-cocciniglia","porta-broumotto","porta-gramigna","porta-di-pietra","piena","legami-sciolti","goblin-1","goblin-2"],"looted":[]}',
  'caverna-finita': '{"version":3,"savedAt":1766700000000,"map":"mondo","at":{"x":52,"y":43},"facing":"up","respawnMap":"ortica","respawn":{"x":6,"y":8},"party":[{"id":"sigrid","level":11,"xp":0,"hp":74,"fatigue":0,"armed":true,"poisoned":false},{"id":"esau","level":11,"xp":0,"hp":66,"fatigue":0,"armed":true,"poisoned":false},{"id":"ludo","level":11,"xp":0,"hp":64,"fatigue":0,"armed":true,"poisoned":false},{"id":"axel","level":11,"xp":0,"hp":62,"fatigue":0,"armed":true,"poisoned":false}],"bag":{"coins":260,"items":{"infuso":4,"miele":3}},"captives":[],"metOrtica":true,"bosses":{"cocciniglia":"spared","broumotto":"banished","gramigna":"spared"},"ledger":true,"outfit":{"esau":"fantino"},"defeated":["novizio","avvelenatrice","balestriere","zelota","predicatore"],"opened":["tronchi-campo","cantina","tronchi-palco","tronchi-ponte","tronchi-villaggio","biglietto-graele","porta-cocciniglia","porta-broumotto","porta-gramigna","porta-di-pietra","piena","legami-sciolti","goblin-1","goblin-2","goblin-3","gozzo","ultima-pagina","anello-scarico"],"looted":[]}',
  bandecus: '{"version":3,"savedAt":1766700000000,"map":"torre","at":{"x":18,"y":4},"facing":"up","respawnMap":"ortica","respawn":{"x":6,"y":8},"party":[{"id":"sigrid","level":11,"xp":0,"hp":74,"fatigue":0,"armed":true,"poisoned":false},{"id":"esau","level":11,"xp":0,"hp":66,"fatigue":0,"armed":true,"poisoned":false},{"id":"ludo","level":11,"xp":0,"hp":64,"fatigue":0,"armed":true,"poisoned":false},{"id":"axel","level":11,"xp":0,"hp":62,"fatigue":0,"armed":true,"poisoned":false}],"bag":{"coins":260,"items":{"infuso":4,"miele":3}},"captives":[],"metOrtica":true,"bosses":{"cocciniglia":"spared","broumotto":"banished","gramigna":"spared"},"ledger":true,"outfit":{"esau":"fantino"},"defeated":["novizio","avvelenatrice","balestriere","zelota","predicatore"],"opened":["tronchi-campo","cantina","tronchi-palco","tronchi-ponte","tronchi-villaggio","biglietto-graele","porta-cocciniglia","porta-broumotto","porta-gramigna","porta-di-pietra","piena","legami-sciolti","goblin-1","goblin-2","goblin-3","gozzo","ultima-pagina","anello-scarico","pagina-bianca","torre-vista"],"looted":[]}',
};
/** Testi fissi, scritti con `encodeSave` di prima della roadmap «Conti in sospeso» (versione 4): non vanno rigenerati. */
const V4: Record<Point, string> = {
  prologo: '{"version":4,"savedAt":1766700000000,"map":"mondo","at":{"x":47,"y":85},"facing":"up","respawnMap":"mondo","respawn":{"x":51,"y":88},"level":3,"xp":0,"party":[{"id":"ludo","hp":7,"fatigue":0,"armed":false,"poisoned":false},{"id":"esau","hp":26,"fatigue":0,"armed":false,"poisoned":false}],"bag":{"coins":16,"items":{"infuso":2,"miele":1}},"captives":["sigrid","axel"],"metOrtica":false,"bosses":{},"ledger":false,"defeated":["novizio"],"opened":["tronchi-campo"],"looted":[]}',
  villaggio: '{"version":4,"savedAt":1766700000000,"map":"mondo","at":{"x":47,"y":30},"facing":"up","respawnMap":"ortica","respawn":{"x":6,"y":8},"level":7,"xp":0,"party":[{"id":"sigrid","hp":54,"fatigue":0,"armed":true,"poisoned":true},{"id":"esau","hp":46,"fatigue":0,"armed":true,"poisoned":false},{"id":"ludo","hp":0,"fatigue":0,"armed":true,"poisoned":false},{"id":"axel","hp":42,"fatigue":4,"armed":true,"poisoned":false}],"bag":{"coins":260,"items":{"infuso":4,"miele":3,"nonna":1,"sali":1}},"captives":[],"metOrtica":true,"bosses":{"cocciniglia":"spared"},"ledger":true,"defeated":["novizio","avvelenatrice","balestriere","zelota","predicatore"],"opened":["tronchi-campo","cantina","tronchi-palco","tronchi-ponte","tronchi-villaggio","biglietto-graele","porta-cocciniglia"],"looted":["35,16"]}',
  legati: '{"version":4,"savedAt":1766700000000,"map":"caverna","at":{"x":5,"y":18},"facing":"up","respawnMap":"caverna","respawn":{"x":5,"y":18},"level":11,"xp":0,"party":[{"id":"sigrid","hp":74,"fatigue":0,"armed":false,"poisoned":false},{"id":"esau","hp":66,"fatigue":0,"armed":false,"poisoned":false},{"id":"ludo","hp":64,"fatigue":0,"armed":false,"poisoned":false},{"id":"axel","hp":62,"fatigue":0,"armed":false,"poisoned":false}],"bag":{"coins":0,"items":{"infuso":0,"miele":0}},"captives":[],"metOrtica":true,"bosses":{"cocciniglia":"spared","broumotto":"banished","gramigna":"spared"},"ledger":true,"stash":{"bag":{"coins":260,"items":{"infuso":4,"miele":3,"nonna":1,"sali":1}},"armed":["sigrid","esau","ludo","axel"]},"outfit":{"esau":"fantino"},"defeated":["novizio","avvelenatrice","balestriere","zelota","predicatore"],"opened":["tronchi-campo","cantina","tronchi-palco","tronchi-ponte","tronchi-villaggio","biglietto-graele","porta-cocciniglia","porta-broumotto","porta-gramigna","porta-di-pietra","piena"],"looted":[]}',
  'tra-goblin': '{"version":4,"savedAt":1766700000000,"map":"caverna","at":{"x":29,"y":14},"facing":"up","respawnMap":"caverna","respawn":{"x":5,"y":18},"level":11,"xp":0,"party":[{"id":"sigrid","hp":74,"fatigue":0,"armed":true,"poisoned":false},{"id":"esau","hp":66,"fatigue":0,"armed":true,"poisoned":false},{"id":"ludo","hp":64,"fatigue":0,"armed":true,"poisoned":false},{"id":"axel","hp":62,"fatigue":0,"armed":true,"poisoned":false}],"bag":{"coins":260,"items":{"infuso":4,"miele":3,"nonna":1,"sali":1}},"captives":[],"metOrtica":true,"bosses":{"cocciniglia":"spared","broumotto":"banished","gramigna":"spared"},"ledger":true,"outfit":{"esau":"fantino"},"defeated":["novizio","avvelenatrice","balestriere","zelota","predicatore"],"opened":["tronchi-campo","cantina","tronchi-palco","tronchi-ponte","tronchi-villaggio","biglietto-graele","porta-cocciniglia","porta-broumotto","porta-gramigna","porta-di-pietra","piena","legami-sciolti","goblin-1","goblin-2"],"looted":[]}',
  'caverna-finita': '{"version":4,"savedAt":1766700000000,"map":"mondo","at":{"x":52,"y":43},"facing":"up","respawnMap":"ortica","respawn":{"x":6,"y":8},"level":11,"xp":0,"party":[{"id":"sigrid","hp":74,"fatigue":0,"armed":true,"poisoned":false},{"id":"esau","hp":66,"fatigue":0,"armed":true,"poisoned":false},{"id":"ludo","hp":64,"fatigue":0,"armed":true,"poisoned":false},{"id":"axel","hp":62,"fatigue":0,"armed":true,"poisoned":false}],"bag":{"coins":260,"items":{"infuso":4,"miele":3,"nonna":1,"sali":1}},"captives":[],"metOrtica":true,"bosses":{"cocciniglia":"spared","broumotto":"banished","gramigna":"spared"},"ledger":true,"outfit":{"esau":"fantino"},"defeated":["novizio","avvelenatrice","balestriere","zelota","predicatore"],"opened":["tronchi-campo","cantina","tronchi-palco","tronchi-ponte","tronchi-villaggio","biglietto-graele","porta-cocciniglia","porta-broumotto","porta-gramigna","porta-di-pietra","piena","legami-sciolti","goblin-1","goblin-2","goblin-3","gozzo","ultima-pagina","anello-scarico"],"looted":[]}',
  bandecus: '{"version":4,"savedAt":1766700000000,"map":"torre","at":{"x":18,"y":4},"facing":"up","respawnMap":"ortica","respawn":{"x":6,"y":8},"level":11,"xp":0,"party":[{"id":"sigrid","hp":74,"fatigue":0,"armed":true,"poisoned":false},{"id":"esau","hp":66,"fatigue":0,"armed":true,"poisoned":false},{"id":"ludo","hp":64,"fatigue":0,"armed":true,"poisoned":false},{"id":"axel","hp":62,"fatigue":0,"armed":true,"poisoned":false}],"bag":{"coins":260,"items":{"infuso":4,"miele":3,"nonna":1,"sali":1}},"captives":[],"metOrtica":true,"bosses":{"cocciniglia":"spared","broumotto":"banished","gramigna":"spared"},"ledger":true,"outfit":{"esau":"fantino"},"defeated":["novizio","avvelenatrice","balestriere","zelota","predicatore"],"opened":["tronchi-campo","cantina","tronchi-palco","tronchi-ponte","tronchi-villaggio","biglietto-graele","porta-cocciniglia","porta-broumotto","porta-gramigna","porta-di-pietra","piena","legami-sciolti","goblin-1","goblin-2","goblin-3","gozzo","ultima-pagina","anello-scarico","pagina-bianca","torre-vista"],"looted":[]}',
};
const POINTS = Object.keys(V4) as Point[];
const read = (text: string) => decodeSave(text, FOOTPRINTS)!;

describe.each([['3', V3], ['4', V4]] as const)('salvataggi della versione %s, di prima della roadmap', (version, saves) => {
  it.each(POINTS)('%s: si legge senza perdere nulla, e si sta in un punto valido', (point) => {
    const text = saves[point];
    const data = JSON.parse(text);
    expect(String(data.version)).toBe(version);
    const game = read(text);
    expect(game).toBeDefined();
    const { session } = game;
    expect(session.party.map(({ id, hp, fatigue, armed }) => ({ id, hp, fatigue, armed }))).toEqual(data.party.map(({ id, hp, fatigue, armed }: any) => ({ id, hp, fatigue, armed })));
    expect(session.party.every(({ level }) => level === (data.level ?? data.party[0].level))).toBe(true);
    expect(session.bag).toEqual(data.bag);
    expect(session.stash).toEqual(data.stash);
    expect([[...session.defeated], [...session.opened], [...session.looted]]).toEqual([data.defeated, data.opened, data.looted]);
    expect([session.bosses, session.ledger, session.captives]).toEqual([data.bosses, data.ledger, data.captives]);
    expect([game.map, game.at, game.respawnMap, game.respawn]).toEqual([data.map, data.at, data.respawnMap, data.respawn]);
    expect(canStand(game.map, game.at) && canStand(game.respawnMap, game.respawn)).toBe(true);
    expect('finished' in game).toBe(false);
  });
  it.each(POINTS)('%s: salvato di nuovo o copiato in un codice resta uguale', (point) => {
    const game = read(saves[point]);
    expect(decodeSave(encodeSave(game))).toEqual(game);
    expect(fromCode(toCode(game))).toEqual(game);
  });
  it('chi era legato lo è ancora, e riavrà la sua roba', () => {
    const { session } = read(saves.legati);
    expect(isCaptive(session)).toBe(true);
    recover(session);
    expect(session.bag).toMatchObject({ coins: 260, items: { infuso: 4, miele: 3 } });
    expect(session.party.every(({ armed }) => armed)).toBe(true);
  });
  it('tra il secondo e il terzo vecchio scontro coi goblin ora resta solo Gozzo', () => {
    const { session } = read(saves['tra-goblin']);
    expect(FIGHTS.filter(({ id }) => !session.opened.has(id)).map(({ id }) => id)).toEqual(['gozzo']);
  });
  it('a caverna finita non resta nessuno scontro, e il terzo tolto non dà fastidio', () => {
    const { session } = read(saves['caverna-finita']);
    expect(session.opened.has('goblin-3')).toBe(true);
    expect(FIGHTS.every(({ id }) => session.opened.has(id))).toBe(true);
  });
  it('davanti a Bandecus si può ancora scegliere tutto', () => {
    const { session, map } = read(saves.bandecus);
    expect(map).toBe('torre');
    expect(canHandOver(session)).toBe(true);
  });
});
