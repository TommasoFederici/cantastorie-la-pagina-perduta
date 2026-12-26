import { walkerFrame } from '../../art/walkers';
import { TILE } from '../../art/world';
import { directionBetween, type Cell } from '../../core/grid';
import { TRAINEES } from '../../data/barracks';
import { same, type Drilling, type Interaction, type MapContext } from './context';

const STEP_MS = 420;
const REST_MS = 380;

/** Al punto di partenza del suo giro. */
export const drilling = (id: string, sprite: Drilling['sprite']): Drilling => {
  const { round } = TRAINEES.find((trainee) => trainee.id === id)!;
  return { id, round, lap: 0, cell: round[0]!, from: round[0]!, facing: 'down', step: undefined, rest: REST_MS, sprite };
};

/** Un istante di allenamento. `halted`: chi è a metà di un passo lo finisce, ma nessuno ne comincia altri. */
export function drill({ trainees, members, session }: Pick<MapContext, 'trainees' | 'members' | 'session'>, delta: number, halted: boolean): void {
  // Senza Broumotto non c'è nessuno che dia ordini.
  const still = halted || session.bosses.broumotto === 'banished';
  for (const trainee of trainees) {
    if (trainee.step === undefined) {
      if (still) continue;
      trainee.rest -= delta;
      if (trainee.rest > 0) continue;
      const next = trainee.round[(trainee.lap + 1) % trainee.round.length]!;
      // Se c'è qualcuno aspetta che si sposti.
      if (members.some(({ from, to }) => same(from, next) || same(to, next))) continue;
      trainee.lap += 1;
      trainee.facing = directionBetween(trainee.cell, next) ?? trainee.facing;
      trainee.from = trainee.cell;
      trainee.cell = next;
      trainee.step = 0;
    } else trainee.step += delta / STEP_MS;
    if (trainee.step >= 1) { trainee.step = undefined; trainee.from = trainee.cell; trainee.rest = REST_MS; }
    place(trainee);
  }
}

function place({ sprite, from, cell, step, facing, lap }: Drilling): void {
  const t = step ?? 1;
  const y = from.y + (cell.y - from.y) * t;
  sprite.setPosition(Math.round((from.x + (cell.x - from.x) * t + 0.5) * TILE), Math.round((y + 1) * TILE)).setDepth(1 + y)
    .setFrame(walkerFrame(facing, step !== undefined && t < 0.6 ? 1 + (lap % 2) : 0));
}

const traineeAt = (target: Cell, { trainees }: MapContext) => trainees.find(({ cell }) => same(cell, target));
export const TRAINEE: Interaction = {
  id: 'novizio',
  matches: (target, _kind, context) => !!traineeAt(target, context),
  async run(target, context) {
    const trainee = traineeAt(target, context)!;
    // Finisce il passo, poi si volta.
    while (trainee.step !== undefined) await context.director.pause(30);
    trainee.facing = directionBetween(trainee.cell, context.members[0]!.to) ?? 'down';
    place(trainee);
    await context.talk(TRAINEES.find(({ id }) => id === trainee.id)!.lines[context.session.bosses.broumotto ?? 'training']);
  },
};
