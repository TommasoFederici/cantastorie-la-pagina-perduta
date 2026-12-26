import type * as Phaser from 'phaser';
import { KO_FRAME, walkerFrame } from '../../art/walkers';
import type { Cell } from '../../core/grid';
import type { Session } from '../../core/session';
import { BOSS_IDS, BOSSES } from '../../data/bosses';
import { CAVE, FIGHTS, PASTOPERLUPI_ROUND } from '../../data/cave';
import { HEROES } from '../../data/heroes';
import { isOn } from '../../data/maps';
import { BARRACKS, TRAINEES } from '../../data/barracks';
import { CURIOS, TRAIL } from '../../data/trail';
import { RELIC_SPOTS } from '../../data/village';
import { ORTICA, ORTICA_MAP, POSTS, PRISONS } from '../../data/world';
import { placeImage } from '../MapProps';
import { drilling } from './barracks';
import { same, type MapCast } from './context';
import { THROWN } from './trail';

/** Mette in scena chi c'è ancora, secondo la partita. */
export function createCast(scene: Phaser.Scene, session: Session, map: string): Omit<MapCast, 'members'> {
  const at = (thing: { map?: string }) => isOn(map, thing);
  return {
    residents: map === ORTICA_MAP ? [{ cell: ORTICA, sprite: placeImage(scene, 'walk-ortica', ORTICA, walkerFrame('down', 0)) }] : [],
    guards: POSTS.filter((post) => at(post) && !session.defeated.has(post.id)).map((post) => ({
      post, cell: post.cell, sprite: placeImage(scene, `walk-${post.foe}`, post.cell, walkerFrame(post.facing, 0)),
      sleep: post.asleep ? placeImage(scene, 'sleep', { x: post.cell.x, y: post.cell.y - 1 }, 0, 0.9, 5) : undefined,
    })),
    captives: session.captives.flatMap((id, index) => {
      // Le prigioni si aprono in ordine: chi manca all'appello occupa le ultime.
      const prison = PRISONS[PRISONS.length - session.captives.length + index]!;
      if (!at(prison)) return [];
      const parts = [placeImage(scene, `walk-${id}`, prison.cell, walkerFrame('down', 0))];
      if (prison.caged) parts.push(placeImage(scene, 'cage', prison.cell, 0, 0.1));
      return [{ id, prison, parts }];
    }),
    // Ciò che hanno in mano i goblin non è tornato al suo posto.
    relics: HEROES.filter(({ id }) => at(RELIC_SPOTS[id]) && !session.party.some((hero) => hero.id === id && hero.armed) && !session.stash?.armed.includes(id))
      .map(({ id }) => ({ id, cell: RELIC_SPOTS[id].cell, sprite: placeImage(scene, `relic-${id}`, RELIC_SPOTS[id].cell) })),
    chiefs: BOSS_IDS.filter((id) => at(BOSSES[id]) && (BOSSES[id].freed || session.bosses[id] !== 'banished'))
      .map((id) => ({ id, sprite: placeImage(scene, `walk-${(session.bosses[id] && BOSSES[id].freed) ?? id}`, BOSSES[id].cell, walkerFrame('down', 0)) })),
    // Vinto lo scontro restano solo Gozzo, che si è arreso, e il carceriere.
    goblins: map !== CAVE.id ? [] : FIGHTS.flatMap(({ id: fight, guards }) => guards.filter(({ id }) => id === 'gozzo' || !session.opened.has(fight))
      .map(({ id, cell, facing }) => ({ id, fight, cell, sprite: placeImage(scene, `walk-${id}`, cell, walkerFrame(facing, 0)) }))),
    jailer: map !== CAVE.id ? undefined : { cell: PASTOPERLUPI_ROUND[0]!, sprite: placeImage(scene, 'walk-pastoperlupi', PASTOPERLUPI_ROUND[0]!, session.opened.has('guardia-svenuta') ? KO_FRAME : walkerFrame('down', 0)) },
    curios: map !== TRAIL.id ? [] : CURIOS.filter(({ id }) => id !== 'amuleto' || !session.opened.has(THROWN)).map(({ id, cell }) => ({ id, cell, sprite: placeImage(scene, `curio-${id}`, cell) })),
    trainees: map !== BARRACKS ? [] : TRAINEES.map(({ id, round }) => drilling(id, placeImage(scene, 'walk-novizio', round[0]!, walkerFrame('down', 0)))),
  };
}

/** Una casella con qualcuno, o con un oggetto ancora da prendere. */
export const isTaken = (cell: Cell, { residents, guards, captives, relics, chiefs, goblins, jailer, curios, trainees }: Omit<MapCast, 'members'>): boolean => residents.some((resident) => same(resident.cell, cell))
  || guards.some((guard) => same(guard.cell, cell)) || captives.some(({ prison }) => same(prison.cell, cell))
  || relics.some((relic) => same(relic.cell, cell)) || chiefs.some(({ id }) => same(BOSSES[id].cell, cell))
  || goblins.some((goblin) => same(goblin.cell, cell)) || (!!jailer && same(jailer.cell, cell)) || curios.some((curio) => same(curio.cell, cell))
  || trainees.some((trainee) => same(trainee.cell, cell));
/** Toglie dalla scena tutti tranne il gruppo. */
export function clearCast({ residents, guards, captives, relics, chiefs, goblins, jailer, curios, trainees }: Omit<MapCast, 'members'>): void {
  for (const { sprite } of [...residents, ...guards, ...relics, ...chiefs, ...goblins, ...curios, ...trainees, ...(jailer ? [jailer] : [])]) sprite.destroy();
  for (const { sleep } of guards) sleep?.destroy();
  for (const { parts } of captives) for (const part of parts) part.destroy();
}
