import { describe, expect, it } from 'vitest';
import type { Line } from '../src/data/dialogues';
import { HEROES, type HeroId } from '../src/data/heroes';
import { asRead } from '../src/data/reading';
import { amuletScene, curioLines, pageLines, VISIONS, voiceScene, type Walkers } from '../src/data/trailLines';
import { TEXT_GLYPHS } from '../src/ui/glyphs';

const ALL = HEROES.map(({ id }) => id);
const CURIOS = ['mantello', 'insegna', 'lancia', 'zampa'] as const;
/** I caratteri disegnati, più lo spazio e le accentate che `font.ts` compone. */
const DRAWN = new Set([...TEXT_GLYPHS.trim().split('\n').map((line) => line.trim().split(' ')[0]!), ...' àèéìòùÀÈÉÌÒÙ']);

/** `leader` in testa; chi è in `down` è a terra; Esau con o senza tutina. */
const walk = (leader: HeroId, down: readonly HeroId[] = [], suited = false): Walkers =>
  [leader, ...ALL.filter((id) => id !== leader)].map((id) => ({
    id, hp: down.includes(id) ? 0 : 10, ...(suited && id === 'esau' ? { outfit: 'fantino' as const } : {}),
  }));
/** Ogni capogruppo in piedi, nessuno o un compagno qualsiasi a terra, con e senza tutina. */
const PARTIES = ALL.flatMap((leader) => [[], ...ALL.filter((id) => id !== leader).map((id) => [id])]
  .flatMap((down: HeroId[]) => [false, true].map((suited) => ({ leader, down, party: walk(leader, down, suited) }))));
/** Ogni eroe da solo in piedi. */
const ALONE = ALL.map((id) => ({ leader: id, down: ALL.filter((other) => other !== id), party: walk(id, ALL.filter((other) => other !== id)) }));

const talks = (party: Walkers): readonly (readonly Line[])[] => {
  const amulet = amuletScene(party);
  return [pageLines(party), ...CURIOS.map((id) => curioLines(id, party)), amulet.before, amulet.vision, amulet.after];
};
const all: readonly Line[] = [
  ...[false, true].flatMap((again) => [...voiceScene(again).before, ...voiceScene(again).after]),
  ...[...PARTIES, ...ALONE].flatMap(({ party }) => talks(party).flat()),
];
const said = (lines: readonly Line[]): string[] => lines.map(([, text]) => text);

describe('I testi del sentiero', () => {
  it('righe entro 150 caratteri, tutte disegnabili, di chi può parlare', () => {
    const speakers = new Set(['', 'Cartello', 'Cantastorie', ...HEROES.map(({ name }) => name)]);
    for (const [who, text] of all) {
      expect(speakers).toContain(who);
      expect(text.length, text).toBeLessThanOrEqual(150);
      for (const char of who + text) expect(DRAWN, `«${char}» in ${text}`).toContain(char);
    }
  });
  it('non nomina mai la morte', () => {
    for (const text of said(all)) expect(text).not.toMatch(/\b(morte|morto|muore)\b/i);
  });
  it('la voce parla in due tempi la prima volta, poi una volta sola', () => {
    expect([voiceScene(false).before.length, voiceScene(false).after.length]).toEqual([1, 1]);
    expect([voiceScene(true).before.length, voiceScene(true).after.length]).toEqual([0, 1]);
    // Parla della storia, non del gioco.
    expect(voiceScene(false).after[0]![1]).toBe('Non potete andare da Bandecus senza l\'ultima pagina. La storia non era pensata così!');
  });
  it('quattro visioni diverse, ognuna col nome di chi guida', () => {
    expect(new Set(Object.values(VISIONS)).size).toBe(4);
    for (const { id, name } of HEROES) {
      const { before, vision, after } = amuletScene(walk(id));
      expect(before[0]![1]).toContain(`Guardava ${name}.`);
      expect(vision).toEqual([['', VISIONS[id]]]);
      expect(said(after)).toContain(`${name} gettò l'amuleto oltre la scarpata.`);
      expect(after.some(([who]) => who === name)).toBe(true);
    }
  });
  it('chi è a terra non parla, e la pagina si apre lo stesso', () => {
    for (const { down, party } of [...PARTIES, ...ALONE]) {
      const silent = HEROES.filter(({ id }) => down.includes(id)).map(({ name }) => name);
      for (const talk of talks(party)) {
        for (const [who] of talk) expect(silent).not.toContain(who);
      }
      expect(said(pageLines(party))).toContain('La pagina si aprì in quattro. Davanti era bianca. Dietro anche.');
    }
  });
  it('nessuna risposta resta senza la battuta a cui risponde', () => {
    const pairs = [
      ['L\'avevo detto.', 'Per una volta che leggi bene.'],
      ['Il proprietario avrà freddo.', 'Non più.'],
      ['Manca solo il cavallo.', 'Manca ancora.'],
      ['Axel, da adesso cammini dietro di me.', 'Ti ringrazio della fiducia.'],
    ] as const;
    for (const { party } of [...PARTIES, ...ALONE]) {
      const texts = said(talks(party).flat());
      for (const [first, reply] of pairs) if (texts.includes(reply)) expect(texts).toContain(first);
    }
  });
  it('con la tutina la lancia finisce col cavallo, se Esau e Ludo sono in piedi', () => {
    const end = (party: Walkers) => said(curioLines('lancia', party)).at(-1);
    expect(end(walk('axel', [], true))).toBe('Manca ancora.');
    expect(end(walk('axel'))).toBe('La mia spada è più corta e ha vinto di più.');
    for (const down of ['esau', 'ludo'] as const) expect(end(walk('axel', [down], true))).toBe('La mia spada è più corta e ha vinto di più.');
  });
  it('Ludo con Axel a terra parla di quando si rialza', () => {
    expect(said(amuletScene(walk('ludo', ['axel'])).after).at(-1)).toBe('Quando Axel si rialza, cammina dietro di me.');
  });
  it('con Sigrid alla guida l\'insegna non si legge, e il gigante lo nomina Esau', () => {
    const read = said(curioLines('insegna', walk('sigrid')).map((line) => asRead('sigrid', line)));
    expect(read[0]).toBe('SIGRID SIGRID SIGRID.');
    expect(read.join(' ')).toContain('Gigante Addormentato');
    expect(said(curioLines('insegna', walk('axel'))).join(' ')).not.toContain('C\'è scritto');
  });
});
