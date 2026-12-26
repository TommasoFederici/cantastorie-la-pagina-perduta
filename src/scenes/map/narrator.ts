import { zoneAt } from '../../data/zones';
import { EVENT_TALES, PLACE_TALES, type EventTale } from '../../data/narrator';
import type { Line } from '../../data/dialogues';
import type { MapContext } from './context';

type Told = Pick<MapContext, 'map' | 'members' | 'session'>;
/** Voce di `opened`: questo pezzo il Cantastorie lo ha già raccontato. */
const told = (id: string): string => `racconto-${id}`;

/** Il pezzo del luogo in cui si trova il gruppo, se c'è e non si è ancora sentito. */
function untold({ map, members, session }: Told): { key: string; lines: readonly Line[] } | undefined {
  const id = zoneAt(members[0]!.to, map.id)?.id ?? map.id;
  const lines = (PLACE_TALES as Partial<Record<string, readonly Line[]>>)[id];
  return lines && !session.opened.has(told(id)) ? { key: told(id), lines } : undefined;
}

/** Ciò che il Cantastorie racconta la prima volta che si cammina in un luogo. */
export function placeTale(context: MapContext): (() => Promise<void>) | undefined {
  const tale = untold(context);
  if (!tale) return undefined;
  return () => { context.session.opened.add(tale.key); return context.talk(tale.lines); };
}
/** Chi riprende una partita in un luogo ci è già arrivato: niente racconto dell'arrivo. */
export function skipPlaceTale(context: Told): void {
  const tale = untold(context);
  if (tale) context.session.opened.add(tale.key);
}

/** Un momento della storia, una volta sola per partita. */
export async function tell(id: EventTale, context: MapContext): Promise<void> {
  const { opened } = context.session;
  if (opened.has(told(id))) return;
  opened.add(told(id));
  await context.talk(EVENT_TALES[id]);
}
