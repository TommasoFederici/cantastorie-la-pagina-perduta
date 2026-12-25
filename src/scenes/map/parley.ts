import { parleyTarget, rollParley, shuffled, type Parley } from '../../engine/parley';
import type { MapContext } from './context';

/** Le domande una dopo l'altra. Non si torna indietro a metà. Restituisce le risposte date, come indici dei dati. */
export async function discuss({ questions }: Parley, context: Pick<MapContext, 'talk' | 'ask' | 'rng'>): Promise<number[]> {
  const chosen: number[] = [];
  for (const { ask, answers } of questions) {
    await context.talk(ask);
    // La domanda resta scritta sotto le risposte: niente effetti, quelli non si dicono.
    const detail = ask.at(-1)?.[1] ?? '';
    const index = (await context.ask(shuffled(answers.length, context.rng).map((value) => ({ label: answers[value]!.text, detail, value })), false))!;
    chosen.push(index);
    await context.talk(answers[index]!.reply);
  }
  return chosen;
}

/** Tutta la discussione, poi un tiro solo davanti a tutti. */
export async function holdParley(parley: Parley, bonus: number, context: Pick<MapContext, 'talk' | 'ask' | 'rng' | 'showRoll'>): Promise<boolean> {
  const chosen = await discuss(parley, context);
  return context.showRoll(rollParley(parleyTarget(parley, chosen), bonus, context.rng));
}
