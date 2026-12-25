import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { parleyTarget, rollParley, shuffled, type Parley } from '../src/engine/parley';
import { discuss, holdParley } from '../src/scenes/map/parley';
import type { Option } from '../src/ui/battleUi';

const SHIFTS = [-2, 0, 1, 2];
const dragon: Parley = {
  base: 25, min: 20, max: 28,
  questions: [1, 2, 3].map((n) => ({ ask: [['Bandecus', `Domanda ${n}?`]] as const, answers: SHIFTS.map((shift) => ({ text: `risposta ${n}:${shift}`, shift, reply: [['Bandecus', `Reazione ${n}:${shift}`]] as const })) })),
};
/** Probabilità di riuscita: i risultati del d20 che bastano. */
const chance = (target: number, bonus: number) => Array.from({ length: 20 }, (_, i) => rollParley(target, bonus, () => (i + 0.5) / 20)).filter(({ success }) => success).length / 20;
const all = [0, 1, 2, 3].flatMap((a) => [0, 1, 2, 3].flatMap((b) => [0, 1, 2, 3].map((c) => [a, b, c])));

describe('dialoghi con CD variabile', () => {
  it('riproduce la tabella della roadmap', () => {
    const row = (bonus: number) => [
      chance(parleyTarget(dragon, [0, 0, 0]), bonus), chance(parleyTarget(dragon, [0, 0, 1]), bonus),
      all.reduce((sum, chosen) => sum + chance(parleyTarget(dragon, chosen), bonus), 0) / all.length, chance(parleyTarget(dragon, [3, 3, 3]), bonus),
    ].map((value) => Math.round(value * 1000) / 10);
    expect(all).toHaveLength(64);
    expect(row(2)).toEqual([15, 10, 5.4, 5]);
    expect(row(4)).toEqual([25, 20, 7, 5]);
    expect(row(7)).toEqual([40, 35, 13.7, 5]);
  });
  it('la CD resta tra il minimo e il massimo', () => {
    for (const chosen of all) { const target = parleyTarget(dragon, chosen); expect(target >= 20 && target <= 28).toBe(true); }
    expect([parleyTarget(dragon, [0, 0, 0]), parleyTarget(dragon, []), parleyTarget(dragon, [3, 3, 3])]).toEqual([20, 25, 28]);
  });
  it('1 fallisce e 20 riesce sempre', () => {
    expect([rollParley(2, 50, () => 0).success, rollParley(99, 0, () => 0.999).success]).toEqual([false, true]);
  });
  it('mescola senza perdere risposte, e ogni posto tocca a tutte', () => {
    const rng = createRng(5);
    const first = new Set<number>();
    for (let i = 0; i < 100; i += 1) { const order = shuffled(4, rng); expect([...order].sort()).toEqual([0, 1, 2, 3]); first.add(order[0]!); }
    expect(first.size).toBe(4);
  });
  it('a schermo la CD e gli effetti non compaiono mai, e non si torna indietro a metà', async () => {
    const shown: string[] = []; const rolls: unknown[] = [];
    const context = {
      rng: createRng(1),
      talk: async (lines: readonly (readonly [string, string])[]) => { shown.push(...lines.map(([, text]) => text)); },
      ask: async <T>(options: readonly Option<T>[], canCancel: boolean) => {
        expect(canCancel).toBe(false);
        for (const { label, detail } of options) { shown.push(detail); expect(label).toMatch(/^risposta/); }
        return options.find(({ label }) => label.endsWith(':-2'))!.value;
      },
      showRoll: async (check: { target: number; success: boolean }) => { rolls.push(check.target); return check.success; },
    };
    expect(await discuss(dragon, context)).toEqual([0, 0, 0]);
    await holdParley(dragon, 7, context);
    expect(rolls).toEqual([20]);
    for (const text of shown) expect(text).not.toMatch(/\bCD\b|\b2[0-8]\b/);
    expect(shown.filter((text) => text.startsWith('Reazione')).slice(0, 3)).toEqual(['Reazione 1:-2', 'Reazione 2:-2', 'Reazione 3:-2']);
  });
});
