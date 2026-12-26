import type { Cell, TileKind } from '../../core/grid';
import { TRAINEE } from './barracks';
import { READING } from './books';
import { CAPTIVE, FIRE, ORTICA_VISIT, RELIC, WELL_GAME } from './camp';
import { CAVE_FOLK, JAILER, STUFF } from './cave';
import { CHIEF, CHIEF_DOOR, GATE_DOOR } from './chiefs';
import type { Interaction, MapContext } from './context';
import { BARRIER, BRAMBLES, CELLAR_LOCK, HOUSE_DOOR } from './doors';
import { DRAGON_TALK } from './dragon';
import { GUARD } from './guards';
import { LEDGER, LOOT_SPOT, RUNE, SUIT_CRATE } from './search';
import { CURIO } from './trail';
import { LOOK } from './writings';

/** Tutto ciò che risponde al tasto A, in ordine: prima le persone, poi i passaggi, poi le cose. */
export const INTERACTIONS: readonly Interaction[] = [
  GUARD, CAPTIVE, CHIEF, TRAINEE, RELIC, ORTICA_VISIT, CAVE_FOLK, JAILER,
  BARRIER, BRAMBLES, CELLAR_LOCK, CHIEF_DOOR, HOUSE_DOOR, GATE_DOOR,
  DRAGON_TALK, LEDGER, FIRE, WELL_GAME, SUIT_CRATE, STUFF, CURIO, LOOT_SPOT, RUNE, READING, LOOK,
];
export const interactionAt = (target: Cell, kind: TileKind | undefined, context: MapContext): Interaction | undefined =>
  INTERACTIONS.find((interaction) => interaction.matches(target, kind, context));
