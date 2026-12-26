import { CHECK_TALE } from '../../data/narrator';
import type { MapContext } from './context';

const TOLD = 'prima-prova';
/** Prima della prima prova il Cantastorie spiega chi le affronta. Una volta per partita: resta nel salvataggio. */
export async function explainChecks(context: Pick<MapContext, 'session' | 'talk'>): Promise<void> {
  if (context.session.opened.has(TOLD)) return;
  context.session.opened.add(TOLD);
  await context.talk(CHECK_TALE);
}
