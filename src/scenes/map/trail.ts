import { audio } from '../../audio/player';
import { knowsBlank } from '../../core/finale';
import type { Cell, Direction } from '../../core/grid';
import { TOWER_ROW, TOWER_VIEW } from '../../data/cutscenes';
import { LIGHT_ROW, TRAIL, TRAIL_PLACES } from '../../data/trail';
import { amuletScene, curioLines, pageLines, voiceScene } from '../../data/trailLines';
import { plain } from '../../fx/entrance';
import { LAST_PAGE } from './cave';
import { same, type Curio, type Interaction, type MapContext } from './context';

/** Voci di `opened`: la voce narrante si è già sentita, la pagina si è già vista alla luce, la torre si è già vista da sotto, l'amuleto non c'è più. */
const HEARD = 'voce-sentiero';
const SEEN = 'pagina-bianca';
const TOWER_SEEN = 'torre-vista';
export const THROWN = 'amuleto-gettato';

const onTrail = ({ id }: { id: string }): boolean => id === TRAIL.id;

// --- La voce narrante ---

/** Dove guarda ognuno mentre cerca chi ha parlato, prima e dopo il secondo saltello. */
const GLANCES: readonly (readonly Direction[])[] = [['up', 'right', 'left', 'down'], ['left', 'down', 'up', 'right']];

export const onTrailWithoutPage = ({ map, session }: Pick<MapContext, 'map' | 'session'>): boolean => onTrail(map) && !session.opened.has(LAST_PAGE);

/** Senza la pagina non si sale: i quattro sentono la voce e tornano davanti alla Porta di Pietra. Comincia e finisce da sola, dissolvenze comprese. */
export async function turnAway(context: MapContext): Promise<void> {
  const { members, session, director } = context;
  const { before, after } = voiceScene(session.opened.has(HEARD));
  session.opened.add(HEARD);
  const look = (way: (index: number) => Direction) => members.forEach((member, i) => { member.facing = way(i); });
  members.forEach((member, i) => { member.from = member.to = TRAIL_PLACES[i]!; });
  look(() => 'up');
  await director.fadeIn();
  await context.talk(before);
  for (const glance of GLANCES) {
    look((i) => glance[i]!);
    audio.play('salto');
    await director.hop();
    await director.pause(200);
  }
  await context.talk(after);
  look(() => 'down');
  await director.pause(400);
  await context.travel(TRAIL.warps[0]!.to);
}

// --- La pagina alla luce ---

/** Ciò che succede mettendo piede su una casella del sentiero, se succede qualcosa. Chi ha già mostrato la pagina a Bandecus sa com'è fatta. */
export function trailStep(at: Cell, context: MapContext): (() => Promise<void>) | undefined {
  const { map, members, session } = context;
  if (!onTrail(map) || members[0]!.facing !== 'up') return undefined;
  if (at.y <= TOWER_ROW && !session.opened.has(TOWER_SEEN)) return () => { session.opened.add(TOWER_SEEN); return context.film(TOWER_VIEW); };
  if (at.y !== LIGHT_ROW || session.opened.has(SEEN) || knowsBlank(session)) return undefined;
  return async () => {
    session.opened.add(SEEN);
    await context.talk(pageLines(session.party));
  };
}

// --- Gli oggetti ---

/** Fotogrammi dell'amuleto: occhio al centro, a sinistra, a destra. */
const EYE = { centre: 0, left: 1, right: 2 };
/** L'occhio dell'amuleto segue chi guida. */
export function watchLeader({ curios, members }: Pick<MapContext, 'curios' | 'members'>): void {
  const amulet = curios.find(({ id }) => id === 'amuleto');
  if (!amulet) return;
  const { x } = members[0]!.sprite;
  amulet.sprite.setFrame(x < amulet.sprite.x ? EYE.left : x > amulet.sprite.x ? EYE.right : EYE.centre);
}

async function meetGaze(amulet: Curio, context: MapContext): Promise<void> {
  const { session, director } = context;
  const { before, vision, after: [scare, gesture, ...rest] } = amuletScene(session.party);
  await context.talk(before);
  audio.play('visione');
  // Il lampo non è necessario: chi preferisce meno movimento vede solo il buio.
  if (!plain()) director.flash(300, 216, 180, 228);
  await director.fadeOut(600);
  await context.talk(vision);
  await director.pause(300);
  await director.fadeIn(600);
  await context.talk([scare!]);
  session.opened.add(THROWN);
  context.curios = context.curios.filter((curio) => curio !== amulet);
  const { sprite } = amulet;
  await Promise.all([context.talk([gesture!]), context.tween(sprite, plain() ? { alpha: 0 } : { y: sprite.y + 44, angle: 220, alpha: 0 }, 650)]);
  sprite.destroy();
  await context.talk(rest);
}

const curioAt = (target: Cell, { curios }: MapContext) => curios.find(({ cell }) => same(cell, target));
/** Si guardano e basta. L'amuleto guarda anche lui. */
export const CURIO: Interaction = {
  id: 'oggetto-del-sentiero',
  matches: (target, _kind, context) => !!curioAt(target, context),
  run: (target, context) => {
    const curio = curioAt(target, context)!;
    return curio.id === 'amuleto' ? meetGaze(curio, context) : context.talk(curioLines(curio.id, context.session.party));
  },
};
