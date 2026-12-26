import { WORLD } from '../../core/save';
import type { Cell } from '../../core/grid';
import { BRIDGE_END, CROSSINGS } from '../../data/bridge';
import type { MapContext } from './context';

/** Voce di `opened`: questa battuta sul ponte si è già sentita. */
const heard = (index: number): string => `ponte-prologo-${index + 1}`;

/** Oltre il ponte del prologo: nero, e il gruppo è di nuovo in fondo al ponte, rivolto verso il campo. */
export function bridgeStep(at: Cell, context: MapContext): (() => Promise<void>) | undefined {
  if (context.map.id !== WORLD || at.y < BRIDGE_END) return undefined;
  return async () => {
    const { opened, party } = context.session;
    await context.travel({ map: WORLD, cell: { x: at.x, y: BRIDGE_END - 1 }, facing: 'up' });
    const next = CROSSINGS.findIndex((_, i) => !opened.has(heard(i)));
    if (next < 0) return;
    opened.add(heard(next));
    await context.talk([CROSSINGS[next]![party.length > 1 ? 'group' : 'alone']]);
  };
}
