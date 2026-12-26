import { directionBetween } from '../../core/grid';
import { CAVE, WAKE } from '../../data/cave';
import { CAVE_DEFEAT } from '../../data/caveLines';
import type { Line } from '../../data/dialogues';
import { CAVE_FALL, EARLY_FALL, FALLS, ORTICA_WAKES, OUTDOOR_WAKE } from '../../data/narrator';
import { ORTICA, ORTICA_MAP } from '../../data/world';
import type { MapContext } from './context';

/** La prossima battuta di un giro. Quelle già dette stanno in `opened`: finito il giro si ricomincia. */
export function nextOf<T>(lines: readonly T[], name: string, opened: Set<string>): T {
  const key = (index: number) => `${name}-${index + 1}`;
  let next = lines.findIndex((_, i) => !opened.has(key(i)));
  if (next < 0) { lines.forEach((_, i) => opened.delete(key(i))); next = 0; }
  opened.add(key(next));
  return lines[next]!;
}

/** Il Cantastorie: la prima volta nel prologo e nella caverna ha una battuta apposta, poi va a rotazione. */
function tale({ map, session: { opened, metOrtica } }: MapContext): readonly Line[] {
  const [first, lines] = map.id === CAVE.id ? ['caduta-caverna', CAVE_FALL] as const : ['caduta-prologo', EARLY_FALL] as const;
  if ((map.id === CAVE.id || !metOrtica) && !opened.has(first)) { opened.add(first); return lines; }
  return nextOf(FALLS, 'caduta', opened);
}

/** Il gruppo è caduto: nero, il Cantastorie torna indietro nella storia, risveglio. */
export async function fall(context: MapContext): Promise<void> {
  const { director, session } = context;
  const inCave = context.map.id === CAVE.id;
  await director.fadeOut();
  await context.talk(tale(context));
  context.restoreAll();
  if (inCave) context.arrive(CAVE.id, WAKE);
  // Da Nonna Ortica ci si sveglia con lei davanti.
  else context.arrive(context.respawnMap, context.respawn, context.respawnMap === ORTICA_MAP ? directionBetween(context.respawn, ORTICA) : undefined);
  await director.fadeIn();
  await context.talk(inCave ? CAVE_DEFEAT : session.metOrtica ? [nextOf(ORTICA_WAKES, 'risveglio', session.opened)] : OUTDOOR_WAKE);
}
