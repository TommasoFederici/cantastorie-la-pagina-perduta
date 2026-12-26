import type * as Phaser from 'phaser';
import { createGround, TILE } from '../../art/world';
import { WORLD } from '../../core/save';
import { Grid } from '../../core/grid';
import type { Session } from '../../core/session';
import { BOOKS } from '../../data/books';
import { RUNES } from '../../data/village';
import type { MapDef } from '../../engine/maps';
import { MapProps } from '../MapProps';
import { clearCast, createCast } from './cast';
import type { MapCast } from './context';
import { createDarkness, type Darkness } from './darkness';
import { passages, STONE_GATE } from './doors';
import { dim } from './search';

/** Una mappa in scena, com'è rimasta l'ultima volta. */
export interface LoadedMap { map: MapDef; grid: Grid; props: MapProps; cast: Omit<MapCast, 'members'>; ground: Phaser.GameObjects.Image; darkness: Darkness }

/** Terreno e arredi nascono dalla mappa intatta, poi si toglie ciò che il gruppo ha già aperto. Il terreno si disegna una volta sola. */
export function openMap(scene: Phaser.Scene, map: MapDef, session: Session): LoadedMap {
  const grid = new Grid(map.rows);
  createGround(scene, `ground-${map.id}`, grid, map.look);
  const ground = scene.add.image(0, 0, `ground-${map.id}`).setOrigin(0);
  const props = new MapProps(scene, grid, BOOKS.find((book) => book.map === map.id)?.at);
  for (const { id, map: where, cells } of passages()) if (where === map.id && session.opened.has(id)) for (const cell of cells) clearCell(grid, props, cell);
  if (map.id === WORLD) for (const key of Object.keys(RUNES)) if (session.looted.has(key)) dim(key, props);
  props.setGate(session.bosses, session.opened.has(STONE_GATE));
  const { main } = scene.cameras;
  const [w, h] = [grid.width * TILE, grid.height * TILE];
  // Una stanza più piccola dello schermo sta al centro.
  main.setBounds(Math.min(0, (w - main.width) / 2), Math.min(0, (h - main.height) / 2), Math.max(w, main.width), Math.max(h, main.height));
  return { map, grid, props, ground, darkness: createDarkness(scene, map, grid), cast: createCast(scene, session, map.id) };
}
export function closeMap({ props, ground, darkness }: Pick<LoadedMap, 'props' | 'ground' | 'darkness'>, cast: MapCast): void {
  ground.destroy();
  darkness.destroy();
  props.destroy();
  clearCast(cast);
}

/** Libera una casella e nasconde ciò che la occupava. */
export function clearCell(grid: Grid, props: MapProps, cell: { x: number; y: number }): void {
  grid.set(cell, grid.at(cell) === 'lockedDoor' ? 'door' : 'path');
  props.at(cell)?.setAlpha(0);
}
