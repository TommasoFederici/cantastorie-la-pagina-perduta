import type * as Phaser from 'phaser';
import { HEROES, type HeroId } from '../data/heroes';
import { BOSS_ART, drawMapDragon } from './bossArt';
import { CREATURE_ART } from './creatureArt';
import { CULTIST_ART } from './cultistArt';
import { HERO_ART } from './heroArt';
import { addTexture } from './pixels';

/** Nome della texture di un eroe, con o senza il suo oggetto personale. */
export const heroTexture = (kind: 'walk' | 'fight', { id, armed }: { id: HeroId; armed: boolean }): string => `${kind}-${id}${armed ? '-armed' : ''}`;

export function createFighters(scene: Phaser.Scene): void {
  for (const [id, draw] of Object.entries({ ...HERO_ART, ...CULTIST_ART, ...CREATURE_ART })) addTexture(scene, `fight-${id}`, [draw()]);
  for (const id of ['indaco', 'contabile', 'gramigna', 'bandecus'] as const) addTexture(scene, `fight-${id}`, [BOSS_ART[id]()]);
  for (const look of ['rovo', 'ossa'] as const) addTexture(scene, `fight-indaco-${look}`, [BOSS_ART.indaco(look)]);
  addTexture(scene, 'fight-bandecus-offeso', [BOSS_ART.bandecus('offeso')]);
  addTexture(scene, 'dragon', drawMapDragon());
  for (const { id } of HEROES) addTexture(scene, `fight-${id}-armed`, [HERO_ART[id](true)]);
}
