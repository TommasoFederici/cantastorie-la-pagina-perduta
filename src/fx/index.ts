import type * as Phaser from 'phaser';
import { addTexture } from '../art/pixels';
import { axel } from './axel';
import { dragon } from './dragon';
import { entrance } from './entrance';
import { esau } from './esau';
import { foes } from './foes';
import { goblins } from './goblins';
import { ludo } from './ludo';
import { sigrid } from './sigrid';
import type { FxPack, MoveFx } from './stage';
import { status } from './status';

const PACKS: readonly FxPack[] = [ludo, sigrid, axel, esau, foes, goblins, dragon, status, entrance];

export const SHEETS: FxPack['sheets'] = Object.assign({}, ...PACKS.map(({ sheets }) => sheets));

export function createFx(scene: Phaser.Scene): void {
  for (const [name, draw] of Object.entries(SHEETS)) if (!scene.textures.exists(`fx-${name}`)) addTexture(scene, `fx-${name}`, draw());
}
export const MOVE_FX: Readonly<Record<string, MoveFx>> = Object.assign({}, ...PACKS.map(({ moves }) => moves));
