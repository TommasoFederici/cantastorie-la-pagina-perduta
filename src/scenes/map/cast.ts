import type * as Phaser from 'phaser';
import { walkerFrame } from '../../art/walkers';
import type { Cell } from '../../core/grid';
import type { Session } from '../../core/session';
import { BOSS_IDS, BOSSES } from '../../data/bosses';
import { HEROES } from '../../data/heroes';
import { RELIC_SPOTS } from '../../data/village';
import { ORTICA, POSTS, PRISONS } from '../../data/world';
import { placeImage } from '../MapProps';
import { same, type MapCast } from './context';

/** Mette in scena chi c'è ancora, secondo la partita. */
export function createCast(scene: Phaser.Scene, session: Session): Omit<MapCast, 'members'> {
  placeImage(scene, 'walk-ortica', ORTICA, walkerFrame('down', 0));
  return {
    guards: POSTS.filter((post) => !session.defeated.has(post.id)).map((post) => ({
      post, cell: post.cell, sprite: placeImage(scene, `walk-${post.foe}`, post.cell, walkerFrame(post.facing, 0)),
      sleep: post.asleep ? placeImage(scene, 'sleep', { x: post.cell.x, y: post.cell.y - 1 }, 0, 0.9, 5) : undefined,
    })),
    captives: session.captives.map((id, index) => {
      // Le prigioni si aprono in ordine: chi manca all'appello occupa le ultime.
      const prison = PRISONS[PRISONS.length - session.captives.length + index]!;
      const parts = [placeImage(scene, `walk-${id}`, prison.cell, walkerFrame('down', 0))];
      if (prison.caged) parts.push(placeImage(scene, 'cage', prison.cell, 0, 0.1));
      return { id, prison, parts };
    }),
    relics: HEROES.filter(({ id }) => !session.party.some((hero) => hero.id === id && hero.armed))
      .map(({ id }) => ({ id, cell: RELIC_SPOTS[id].cell, sprite: placeImage(scene, `relic-${id}`, RELIC_SPOTS[id].cell) })),
    chiefs: BOSS_IDS.filter((id) => BOSSES[id].freed || session.bosses[id] !== 'banished')
      .map((id) => ({ id, sprite: placeImage(scene, `walk-${(session.bosses[id] && BOSSES[id].freed) ?? id}`, BOSSES[id].cell, walkerFrame('down', 0)) })),
  };
}

/** Una casella con qualcuno, o con un oggetto ancora da prendere. */
export const isTaken = (cell: Cell, { guards, captives, relics, chiefs }: Omit<MapCast, 'members'>): boolean => same(cell, ORTICA)
  || guards.some((guard) => same(guard.cell, cell)) || captives.some(({ prison }) => same(prison.cell, cell))
  || relics.some((relic) => same(relic.cell, cell)) || chiefs.some(({ id }) => same(BOSSES[id].cell, cell));
