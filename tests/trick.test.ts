import { describe, expect, it } from 'vitest';
import { TRICKS } from '../src/data/parley/trick';
import { HEROES } from '../src/data/heroes';
import { parleyTarget, rollParley, type Parley, type Speech } from '../src/engine/parley';
import { TEXT_GLYPHS } from '../src/ui/glyphs';

const all = [0, 1, 2, 3].flatMap((a) => [0, 1, 2, 3].flatMap((b) => [0, 1, 2, 3].map((c) => [a, b, c])));
const chance = (target: number, bonus: number) => Array.from({ length: 20 }, (_, i) => rollParley(target, bonus, () => (i + 0.5) / 20)).filter(({ success }) => success).length / 20;
const read = new Set([...TEXT_GLYPHS.trim().split('\n').map((line) => line.trim().split(' ')[0]!), ' ', ...'àèéìòùÀÈÉÌÒÙ']);

const tricks = Object.values(TRICKS);
const questions = tricks.flatMap(({ parley }) => parley.questions);
const blocks: (readonly Speech[])[] = [
  ...tricks.flatMap(({ plea, won, lost }) => [plea, won, lost]),
  ...questions.flatMap(({ ask, answers }) => [ask, ...answers.map(({ reply }) => reply)]),
];
const answers = questions.flatMap((question) => question.answers);
const texts = [...blocks.flat().map(([, text]) => text), ...answers.map(({ text }) => text), ...tricks.flatMap(({ label, detail }) => [label, detail])];

describe('ingannare Bandecus', () => {
  it('tre trucchi, ognuno con i suoi numeri', () => {
    expect([TRICKS['finale-falso'].bonus, TRICKS.rivelazione.bonus, TRICKS.registro.bonus]).toEqual([4, 3, 5]);
    expect(TRICKS.registro.detail).toContain('registro');
    for (const { parley } of tricks) {
      expect([parley.base, parley.min, parley.max, parley.questions.length]).toEqual([25, 20, 28, 3]);
      for (const question of parley.questions) expect(question.answers.map(({ shift }) => shift).sort((a, b) => a - b)).toEqual([-2, 0, 1, 2]);
    }
  });
  it('rispetta la tabella delle probabilità', () => {
    const row = (parley: Parley, bonus: number) => [
      all.reduce((sum, chosen) => sum + chance(parleyTarget(parley, chosen), bonus), 0) / all.length,
      Math.max(...all.map((chosen) => chance(parleyTarget(parley, chosen), bonus))),
    ].map((value) => Math.round(value * 1000) / 10);
    for (const { parley } of tricks) expect([row(parley, 2), row(parley, 4), row(parley, 7)]).toEqual([[5.4, 15], [7, 25], [13.7, 40]]);
  });
  it('le reazioni sono brevi e la domanda resta a Bandecus', () => {
    for (const { ask, answers: options } of questions) {
      expect(ask.at(-1)![0]).toBe('Bandecus');
      for (const { reply } of options) { expect(reply.length).toBeGreaterThanOrEqual(1); expect(reply.length).toBeLessThanOrEqual(3); }
    }
  });
  it('togliendo le righe di un eroe qualsiasi nessun blocco resta vuoto', () => {
    const speakers = new Set(['Cantastorie', 'Bandecus', ...HEROES.map(({ name }) => name)]);
    for (const [speaker] of blocks.flat()) expect(speakers).toContain(speaker);
    for (const { name } of HEROES) for (const block of blocks) expect(block.filter(([speaker]) => speaker !== name).length).toBeGreaterThan(0);
  });
  it('ogni fallimento porta alla battaglia; rivelando, lui trattiene il fiato', () => {
    for (const { lost } of tricks) { expect(lost.at(-1)![0]).toBe('Cantastorie'); expect(lost.at(-1)![1]).toMatch(/E fu battaglia\.$/); }
    expect(TRICKS.rivelazione.lost.at(-1)![1]).toContain('trattenne il fiato');
    expect(TRICKS.rivelazione.won.some(([, text]) => text.includes('Finisce con una pagina bianca'))).toBe(true);
  });
  it('sa che la pagina ce l\'hanno, e se la scopre bianca la vuole scrivere', () => {
    expect(TRICKS['finale-falso'].plea.at(-1)![1]).toContain('Volete leggermela voi');
    expect(TRICKS['finale-falso'].lost[0]![1]).toBe('La pagina è bianca. La vedo da qui, in controluce. Allora il finale lo scrivo io.');
    expect(TRICKS.registro.lost.map(([, text]) => text)).toContain('Il registro lo leggerò dopo. Prima la pagina.');
  });
  it('chi riesce capisce che la pagina resta agli eroi', () => {
    for (const { won } of tricks) expect(won.map(([, text]) => text).join(' ')).toMatch(/Restò a loro|Tenetevelo, il vostro libro/);
  });
  it('testi corti, scrivibili, senza numeri e senza «Mh»', () => {
    for (const [, text] of blocks.flat()) expect(text.length, text).toBeLessThanOrEqual(110);
    for (const { text } of answers) expect(text.length, text).toBeLessThanOrEqual(40);
    for (const { label, detail } of tricks) { expect(label.length, label).toBeLessThanOrEqual(40); expect(detail.length, detail).toBeLessThanOrEqual(110); }
    for (const text of texts) {
      expect(text).not.toMatch(/\d|%|\bCD\b|\bMh+\b/i);
      for (const char of text) expect(read, `«${char}» in ${text}`).toContain(char);
    }
  });
});
