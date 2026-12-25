import type { Rng } from './rng';

/** Chi parla e che cosa dice. */
export type Speech = readonly [speaker: string, text: string];
export interface Answer {
  text: string;
  /** Quanto cambia la CD: negativo aiuta. Non si mostra mai. */
  shift: number;
  reply: readonly Speech[];
}
export interface Question { ask: readonly Speech[]; answers: readonly Answer[] }
/** Una discussione a domande: ogni risposta sposta la CD, il tiro arriva alla fine. */
export interface Parley { base: number; min: number; max: number; questions: readonly Question[] }
export interface ParleyRoll { die: number; bonus: number; target: number; success: boolean }

/** `chosen`: indice della risposta data a ogni domanda, nell'ordine dei dati. */
export function parleyTarget({ base, min, max, questions }: Parley, chosen: readonly number[]): number {
  const shift = questions.reduce((sum, { answers }, i) => sum + (answers[chosen[i] ?? -1]?.shift ?? 0), 0);
  return Math.min(max, Math.max(min, base + shift));
}

/** 20 riesce sempre e 1 fallisce sempre. */
export function rollParley(target: number, bonus: number, rng: Rng): ParleyRoll {
  const die = 1 + Math.floor(rng() * 20);
  return { die, bonus, target, success: die === 20 || (die !== 1 && die + bonus >= target) };
}

/** Gli indici da 0 a `count` - 1 in ordine sparso: la posizione di una risposta non è un indizio. */
export function shuffled(count: number, rng: Rng): number[] {
  const order = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  return order;
}
