import type * as Phaser from 'phaser';
import { CREATURE_ART } from './creatureArt';
import { CULTIST_ART } from './cultistArt';
import { HERO_ART } from './heroArt';
import { addTexture } from './pixels';

export function createFighters(scene: Phaser.Scene): void {
  for (const [id, draw] of Object.entries({ ...HERO_ART, ...CULTIST_ART, ...CREATURE_ART })) addTexture(scene, `fight-${id}`, [draw()]);
}
