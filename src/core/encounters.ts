import type { Rng } from './rng';

export type EncounterGroup = 'arbusti' | 'nonMorti' | 'ragni';
export type EncounterTable = Partial<Record<EncounterGroup, number>>;

export const ENCOUNTER_CHANCE = 0.1;
export const SAFE_STEPS = 4;
export const DEFAULT_TABLE: EncounterTable = { arbusti: 50, nonMorti: 40, ragni: 10 };

/** Estrae un gruppo in base ai pesi. Un gruppo assente lascia la sua quota agli altri. */
export function pickGroup(table: EncounterTable, rng: Rng): EncounterGroup | undefined {
  const entries = Object.entries(table) as [EncounterGroup, number][];
  const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
  let roll = rng() * total;
  for (const [group, weight] of entries) {
    if (roll < weight) return group;
    roll -= weight;
  }
  return undefined;
}

/** Conta i passi e decide quando scatta un incontro nell'erba alta. */
export class EncounterTracker {
  private stepsSinceBattle = 0;

  constructor(private readonly rng: Rng, private readonly table: EncounterTable = DEFAULT_TABLE) {}

  step(inTallGrass: boolean, table: EncounterTable = this.table): EncounterGroup | undefined {
    this.stepsSinceBattle += 1;
    if (!inTallGrass || this.stepsSinceBattle <= SAFE_STEPS) return undefined;
    if (this.rng() >= ENCOUNTER_CHANCE) return undefined;
    this.stepsSinceBattle = 0;
    return pickGroup(table, this.rng);
  }
}
