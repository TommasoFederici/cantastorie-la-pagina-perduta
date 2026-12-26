import { describe, expect, it } from 'vitest';
import { goldBonus, OFFER_BONUS, OFFERS, TREAT, TREAT_KNOWN, type Scene } from '../src/data/parley/treat';
import { HEROES } from '../src/data/heroes';
import { parleyTarget, rollParley, type Parley, type Speech } from '../src/engine/parley';
import { DISPLAY_GLYPHS, TEXT_GLYPHS } from '../src/ui/glyphs';

const all = [0, 1, 2, 3].flatMap((a) => [0, 1, 2, 3].flatMap((b) => [0, 1, 2, 3].map((c) => [a, b, c])));
const chance = (target: number, bonus: number) => Array.from({ length: 20 }, (_, i) => rollParley(target, bonus, () => (i + 0.5) / 20)).filter(({ success }) => success).length / 20;
const known = (source: string) => new Set([...source.trim().split('\n').map((line) => line.trim().split(' ')[0]!), ' ', ...'àèéìòùÀÈÉÌÒÙ']);
const [read, show] = [known(TEXT_GLYPHS), known(DISPLAY_GLYPHS)];

const scenes: Scene[] = [OFFERS.oro, OFFERS.racconto, OFFERS.parte, ...Object.values(OFFERS.lettore.readers)];
const offers = Object.values(OFFERS);
const blocks: (readonly Speech[])[] = [
  ...scenes.flatMap(({ plea, won, lost }) => [plea, won, lost]),
  ...TREAT.questions.flatMap(({ ask, answers }) => [ask, ...answers.map(({ reply }) => reply)]),
  TREAT_KNOWN.questions[2]!.ask,
];
const answers = TREAT.questions.flatMap((question) => question.answers);
const texts = [...blocks.flat().map(([, text]) => text), ...answers.map(({ text }) => text), ...offers.flatMap(({ label, detail }) => [label, detail])];

describe('trattare con Bandecus', () => {
  it('tre domande con -2, 0, +1 e +2', () => {
    expect([TREAT.base, TREAT.min, TREAT.max, TREAT.questions.length]).toEqual([25, 20, 28, 3]);
    for (const question of TREAT.questions) expect(question.answers.map(({ shift }) => shift).sort((a, b) => a - b)).toEqual([-2, 0, 1, 2]);
  });
  it('rispetta la tabella delle probabilità', () => {
    const row = (parley: Parley, bonus: number) => [
      all.reduce((sum, chosen) => sum + chance(parleyTarget(parley, chosen), bonus), 0) / all.length,
      Math.max(...all.map((chosen) => chance(parleyTarget(parley, chosen), bonus))),
    ].map((value) => Math.round(value * 1000) / 10);
    expect([row(TREAT, 2), row(TREAT, 4), row(TREAT, 7)]).toEqual([[5.4, 15], [7, 25], [13.7, 40]]);
  });
  it('le reazioni sono brevi e la domanda resta a Bandecus', () => {
    for (const { ask, answers: options } of TREAT.questions) {
      expect(ask.at(-1)![0]).toBe('Bandecus');
      for (const { reply } of options) { expect(reply.length).toBeGreaterThanOrEqual(1); expect(reply.length).toBeLessThanOrEqual(3); }
    }
  });
  it('togliendo le righe di un eroe qualsiasi nessun blocco resta vuoto', () => {
    const speakers = new Set(['Cantastorie', 'Bandecus', ...HEROES.map(({ name }) => name)]);
    for (const [speaker] of blocks.flat()) expect(speakers).toContain(speaker);
    for (const { name } of HEROES) for (const block of blocks) expect(block.filter(([speaker]) => speaker !== name).length).toBeGreaterThan(0);
  });
  it('ogni eroe ha la sua scena, e chi fallisce va al combattimento', () => {
    expect(Object.keys(OFFERS.lettore.readers).sort()).toEqual(HEROES.map(({ id }) => id).sort());
    for (const { id, name } of HEROES) expect(OFFERS.lettore.readers[id].lost.at(-1)![1]).toMatch(new RegExp(`${name} non si rialzò\\. Toccò combattere in tre\\.$`));
    for (const { lost } of scenes) { expect(lost.at(-1)![0]).toBe('Cantastorie'); expect(lost.at(-1)![1]).toMatch(/(E fu battaglia|Toccò combattere in tre)\.$/); }
  });
  it('alla terza domanda la pagina è bianca, e lui ha già il suo finale', () => {
    for (const { questions } of [TREAT, TREAT_KNOWN]) {
      const ask = questions[2]!.ask.filter(([who]) => who === 'Cantastorie' || who === 'Bandecus').map(([, text]) => text).join(' ');
      expect(ask).toMatch(/bianca\..*da scrivere.*muoiono tutti.*che finale mi proponete\?$/i);
    }
    // Stesse risposte e stessi numeri: cambia solo la domanda, e chi lo sa già non la riscopre.
    expect(TREAT_KNOWN.questions.map(({ answers }) => answers)).toEqual(TREAT.questions.map(({ answers }) => answers));
    expect([TREAT_KNOWN.base, TREAT_KNOWN.min, TREAT_KNOWN.max]).toEqual([TREAT.base, TREAT.min, TREAT.max]);
    expect(TREAT_KNOWN.questions[2]!.ask.map(([, text]) => text).join(' ')).not.toMatch(/si aprì|Dunque/);
  });
  it('chi fallisce sente perché si combatte; chi riesce, di chi è la pagina', () => {
    const told = (lines: readonly Speech[]) => lines.filter(([who]) => who === 'Bandecus').map(([, text]) => text).join(' ');
    for (const { lost } of scenes) expect(told(lost)).toMatch(/finale.*muoiono tutti/i);
    for (const { won } of [OFFERS.racconto, ...Object.values(OFFERS.lettore.readers)]) expect(told(won)).toMatch(/La pagina tenetela/);
    expect(told(OFFERS.parte.won)).toContain('scrivete voi');
    expect(told(OFFERS.oro.won)).toMatch(/F\.K\. Cola: il finale lo scriverà lui/);
  });
  it('l\'oro vale a soglie, le altre offerte un bonus fisso', () => {
    expect([0, 99, 100, 249, 250, 449, 450, 649, 650, 2000].map(goldBonus)).toEqual([0, 0, 1, 1, 2, 2, 3, 3, 4, 4]);
    expect(OFFER_BONUS).toEqual({ lettore: 4, racconto: 1, parte: 2 });
  });
  it('testi corti, scrivibili, senza numeri e senza «Mh»', () => {
    for (const [, text] of blocks.flat()) expect(text.length, text).toBeLessThanOrEqual(110);
    for (const { text } of answers) expect(text.length, text).toBeLessThanOrEqual(40);
    for (const { label, detail } of offers) { expect(label.length, label).toBeLessThanOrEqual(40); expect(detail.length, detail).toBeLessThanOrEqual(110); }
    for (const text of texts) {
      expect(text).not.toMatch(/\d|%|\bCD\b|\bMh+\b/i);
      for (const char of text) expect(read, `«${char}» in ${text}`).toContain(char);
    }
    for (const [speaker] of blocks.flat()) for (const char of speaker) expect(show).toContain(char);
  });
});
