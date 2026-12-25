import { describe, expect, it } from 'vitest';
import { bookTalk, orticaWelcome, prologue, type Line } from '../src/data/dialogues';
import { DRAGON_LINES, HAND_OVER } from '../src/data/finale';
import { HEROES, type HeroId } from '../src/data/heroes';
import { TRAIL_SIGNS } from '../src/data/trail';
import { CANAL_FALLS, EPITAPHS } from '../src/data/village';
import { TEXT_GLYPHS } from '../src/ui/glyphs';

const ALL = HEROES.map(({ id }) => id);
const PROGRESS = [[], ['porta-di-pietra'], ['porta-di-pietra', 'ultima-pagina']].map((opened) => new Set(opened));
const PARTIES: readonly (readonly HeroId[])[] = [ALL, [], ...ALL.map((id) => [id]), ...ALL.map((id) => ALL.filter((other) => other !== id))];
const lines: readonly Line[] = [
  ...prologue('Axel', ['Esau', 'Sigrid', 'Ludo']), ...orticaWelcome(ALL), ...orticaWelcome([]),
  ...PROGRESS.flatMap((opened) => bookTalk(opened, ALL)), ...CANAL_FALLS, ...Object.values(TRAIL_SIGNS).map((text): Line => ['Cartello', text]),
  ...Object.values(DRAGON_LINES).flat(), ...Object.values(HAND_OVER).flat(), ...EPITAPHS.map((text): Line => ['Lapide', text]),
];
const texts = lines.map(([, text]) => text);
/** Qui la pagina si apre davanti al drago: che sia bianca va detto. */
const REVEAL = new Set([...DRAGON_LINES.fight, ...Object.values(HAND_OVER).flat()].map(([, text]) => text));
/** I caratteri disegnati, più lo spazio e le accentate che `font.ts` compone. */
const DRAWN = new Set([...TEXT_GLYPHS.trim().split('\n').map((line) => line.trim().split(' ')[0]!), ...' àèéìòùÀÈÉÌÒÙ']);

describe('I testi del libro', () => {
  it('usano solo caratteri che il gioco sa disegnare', () => {
    for (const line of lines) for (const char of line.join('')) expect(DRAWN, `«${char}» in ${line[1]}`).toContain(char);
  });
  it('non svelano la sorpresa, e Ludo non dice «Mh»', () => {
    for (const text of texts) {
      if (!REVEAL.has(text)) expect(text).not.toMatch(/bianc/i);
      expect(text).not.toMatch(/\bmh+\b/i);
    }
  });
  it('la risposta sul libro cambia con i progressi, in cinque battute al massimo', () => {
    const answers = PROGRESS.map((opened) => bookTalk(opened, ALL));
    expect(new Set(answers.map((answer) => JSON.stringify(answer))).size).toBe(PROGRESS.length);
    for (const answer of answers) {
      expect(answer.length).toBeLessThanOrEqual(5);
      expect(answer.some(([who]) => who === 'Ludo')).toBe(true);
      expect(answer.some(([, text]) => text.includes('Gozzo'))).toBe(true);
    }
  });
  it('chi è a terra non parla', () => {
    for (const standing of PARTIES) {
      const down = HEROES.filter(({ id }) => !standing.includes(id)).map(({ name }) => name);
      for (const talk of [orticaWelcome(standing), ...PROGRESS.map((opened) => bookTalk(opened, standing))]) {
        for (const [who] of talk) expect(down).not.toContain(who);
      }
    }
  });
  it('prologo e primo incontro restano brevi', () => {
    expect(prologue('Ludo', ['Axel', 'Esau', 'Sigrid']).length).toBeLessThanOrEqual(4);
    expect(orticaWelcome(ALL).length).toBeLessThanOrEqual(7);
  });
});
