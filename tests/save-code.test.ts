import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { retell } from '../src/core/finale';
import { decodeSave, encodeSave, type SavedGame } from '../src/core/save';
import { fromCode, toCode, wrapSave } from '../src/core/saveCode';
import { createSession, freeCaptive } from '../src/core/session';
import { FOOTPRINTS } from '../src/data/maps';
import { ORTICA_DOOR, ORTICA_MAP, START } from '../src/data/world';
import { readCode, readSave, writeSave } from '../src/storage';
import { CODE_TEXTS, codeMenu, type CodePanel } from '../src/ui/saveCode';
import { TEXT_GLYPHS } from '../src/ui/glyphs';

const KEY = 'rovoscuro.salvataggio';
function game(leader: 'ludo' | 'axel' = 'ludo'): SavedGame {
  const session = createSession(leader);
  for (const id of [...session.captives]) freeCaptive(session, id);
  session.opened.add('ultima-pagina'); session.looted.add('35,16'); session.bosses = { gramigna: 'spared' };
  return { session, map: 'mondo', at: START, facing: 'up', respawnMap: 'mondo', respawn: START, savedAt: 1766500000000 };
}
/** Testo fisso della versione 2: non va rigenerato. */
const OLD = '{"version":2,"savedAt":1766600000000,"at":{"x":84,"y":7},"facing":"up","respawn":{"x":38,"y":58},'
  + '"party":[{"id":"ludo","level":10,"xp":33,"hp":50,"fatigue":4,"armed":true,"poisoned":false},{"id":"axel","level":10,"xp":0,"hp":51,"fatigue":0,"armed":true,"poisoned":false},'
  + '{"id":"esau","level":9,"xp":5,"hp":12,"fatigue":9,"armed":true,"poisoned":true},{"id":"sigrid","level":10,"xp":7,"hp":0,"fatigue":2,"armed":false,"poisoned":false}],'
  + '"bag":{"coins":310,"items":{"infuso":2,"miele":5}},"captives":[],"metOrtica":true,"bosses":{},"ledger":true,"defeated":[],"opened":[],"looted":[]}';

describe('codice della partita', () => {
  const code = toCode(game());
  it('andata e ritorno, in una riga sola, senza segni che i messaggi cambiano', () => {
    expect(fromCode(code)).toEqual(game());
    expect(code).toMatch(/^[A-Za-z0-9.+/]+$/);
    const finished: SavedGame = { ...game(), finished: true };
    expect(fromCode(toCode(finished))).toEqual(finished);
  });
  it('spazi, a capo e caratteri invisibili aggiunti incollando non contano', () => {
    const messy = `\ufeff  ${code.match(/.{1,70}/g)!.join('\r\n')}\u200b \n`;
    expect(fromCode(messy)).toEqual(game());
    expect(fromCode(`«${code}»`)).toEqual(game());
  });
  it('tagliato in qualunque punto, o con una lettera cambiata, si rifiuta', () => {
    for (let cut = 0; cut < code.length; cut += 1) expect(fromCode(code.slice(0, cut)), String(cut)).toBeUndefined();
    for (let at = 0; at < code.length; at += 1) {
      const other = code[at] === 'x' ? 'y' : 'x';
      expect(fromCode(code.slice(0, at) + other + code.slice(at + 1)), String(at)).toBeUndefined();
    }
    for (const bad of ['', 'ciao', encodeSave(game()), code.slice(5), `${code}${code}`, wrapSave('{}'), wrapSave('ciao'), 'Cantastorie.00000000.A']) expect(fromCode(bad), bad.slice(0, 20)).toBeUndefined();
  });
  it('legge anche le versioni vecchie, con il risveglio aggiornato', () => {
    expect(fromCode(wrapSave(OLD), FOOTPRINTS)).toEqual(decodeSave(OLD, FOOTPRINTS));
    expect(readCode(wrapSave(OLD))).toMatchObject({ respawnMap: ORTICA_MAP, respawn: ORTICA_DOOR });
    expect(readCode(toCode({ ...game(), respawnMap: ORTICA_MAP, respawn: { x: 1, y: 1 } }))!.respawn).toEqual(ORTICA_DOOR);
  });
  it('rifiuta una versione futura', () => {
    expect(fromCode(wrapSave(JSON.stringify({ ...JSON.parse(encodeSave(game())), version: 99 })))).toBeUndefined();
  });
});

describe('dal titolo: Codice', () => {
  let kept: string | null; let denied: boolean;
  beforeEach(() => {
    kept = null; denied = false;
    vi.stubGlobal('localStorage', { getItem: () => kept, setItem: (key: string, value: string) => { if (denied) throw new Error('pieno'); expect(key).toBe(KEY); kept = value; } });
  });
  afterEach(() => { vi.unstubAllGlobals(); });

  /** Sceglie dai menu le voci di `path`, `undefined` per Indietro. Prima di ogni «Importa» incolla il prossimo di `pastes`. */
  async function run(path: (string | undefined)[], { pastes = [] as string[], copies = true } = {}) {
    const left = [...path]; const said: string[] = []; const menus: { label: string; disabled?: string | undefined }[][] = [];
    let opened = 0; let shown: string | undefined; let text = '';
    const open = (message: string, code?: string): CodePanel => {
      opened += 1; shown = code; said.push(message); text = code ?? '';
      return { get text() { return text; }, say: (line) => { said.push(line); }, copy: async () => copies, close: () => { opened -= 1; } };
    };
    await codeMenu(async (options) => {
      menus.push(options);
      expect(left.length, `voci: ${options.map(({ label }) => label).join()}`).toBeGreaterThan(0);
      const label = left.shift();
      if (label === undefined) return undefined;
      const found = options.find((option) => option.label === label)!;
      expect(found?.disabled, label).toBeUndefined();
      if (label === 'Importa' && opened && pastes.length) text = pastes.shift()!;
      return found.value;
    }, open);
    expect([left, opened]).toEqual([[], 0]);
    return { said, menus, shown };
  }

  it('esporta la partita salvata, e si copia', async () => {
    writeSave(game());
    const { shown, said } = await run(['Esporta', 'Copia', undefined, undefined]);
    expect(fromCode(shown!)).toEqual(game());
    expect(said).toEqual([CODE_TEXTS.export, CODE_TEXTS.copied]);
  });
  it('appunti negati: lo dice, e il codice resta lì', async () => {
    writeSave(game());
    expect((await run(['Esporta', 'Copia', undefined, undefined], { copies: false })).said).toEqual([CODE_TEXTS.export, CODE_TEXTS.denied]);
  });
  it('senza partita, o con una rovinata, si può solo importare', async () => {
    for (const text of [null, '{']) {
      kept = text;
      const { menus } = await run([undefined]);
      expect(menus[0]!.map(({ disabled }) => !!disabled)).toEqual([true, false]);
    }
  });
  it('senza partita salvata importa subito', async () => {
    await run(['Importa', 'Importa', 'Va bene'], { pastes: [toCode(game('axel'))] });
    expect(readSave()).toEqual(game('axel'));
  });
  it('prima di sostituirne una chiede conferma, e il no lascia tutto com\'è', async () => {
    writeSave(game());
    const before = kept;
    const pastes = [toCode(game('axel'))];
    const no = await run(['Importa', 'Importa', 'No, torna indietro', undefined, undefined], { pastes: [...pastes] });
    expect(kept).toBe(before);
    expect(no.said.some((line) => line.includes('Axel'))).toBe(true);
    await run(['Importa', 'Importa', undefined, undefined, undefined], { pastes: [...pastes] });
    expect(kept).toBe(before);
    await run(['Importa', 'Importa', 'Sì, sostituisci', 'Va bene'], { pastes: [...pastes] });
    expect(readSave()).toEqual(game('axel'));
  });
  it('vuoto o rovinato: lo dice e non cambia niente, poi si può riprovare', async () => {
    writeSave(game());
    const before = kept;
    const { said } = await run(['Importa', 'Importa', 'Importa', undefined, undefined], { pastes: [' \n', toCode(game('axel')).slice(0, -3)] });
    expect(said).toEqual([CODE_TEXTS.import, CODE_TEXTS.empty, CODE_TEXTS.broken]);
    expect(kept).toBe(before);
  });
  it('spazio di salvataggio negato: lo dice e non cambia niente', async () => {
    writeSave(game());
    const before = kept; denied = true;
    const { said } = await run(['Importa', 'Importa', 'Sì, sostituisci', undefined, undefined], { pastes: [toCode(game('axel'))] });
    expect([said.at(-1), kept]).toEqual([CODE_TEXTS.full, before]);
    // Lo stesso per un finale: resta il salvataggio di prima.
    expect(writeSave(retell(encodeSave(game('axel')), 5)!)).toBe(false);
    expect(readSave()).toEqual(game());
  });
  it('testi entro 150 caratteri, con le sole lettere del gioco', () => {
    const known = new Set([...TEXT_GLYPHS.trim().split('\n').map((line) => line[0]), ' ', 'à', 'è', 'é', 'ì', 'ò', 'ù', 'È']);
    for (const text of Object.values(CODE_TEXTS)) {
      expect(text.length).toBeLessThanOrEqual(150);
      expect([...text].filter((char) => !known.has(char))).toEqual([]);
    }
  });
});
