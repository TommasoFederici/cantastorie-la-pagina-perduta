import type * as Phaser from 'phaser';
import type { OutfitId } from '../core/heroState';
import { HEROES, type HeroId } from '../data/heroes';
import { BOSS_ART, drawMapDragon } from './bossArt';
import { CREATURE_ART } from './creatureArt';
import { CULTIST_ART } from './cultistArt';
import { GOBLIN_ART } from './goblinArt';
import { HERO_ART, OUTFIT_ART } from './heroArt';
import { addTexture } from './pixels';

/** Nome della texture di un eroe: col vestito, se ne porta uno, e con o senza il suo oggetto personale. */
export const heroTexture = (kind: 'walk' | 'fight', { id, armed, outfit }: { id: HeroId; armed: boolean; outfit?: OutfitId | undefined }): string =>
  `${kind}-${id}${outfit ? `-${outfit}` : ''}${armed ? '-armed' : ''}`;

export function createFighters(scene: Phaser.Scene): void {
  for (const [id, draw] of Object.entries({ ...HERO_ART, ...CULTIST_ART, ...CREATURE_ART, ...GOBLIN_ART })) addTexture(scene, `fight-${id}`, [draw()]);
  for (const id of ['cocciniglia', 'broumotto', 'gramigna', 'bandecus'] as const) addTexture(scene, `fight-${id}`, [BOSS_ART[id]()]);
  for (const look of ['rovo', 'ossa'] as const) addTexture(scene, `fight-cocciniglia-${look}`, [BOSS_ART.cocciniglia(look)]);
  addTexture(scene, 'fight-broumotto-riposo', [BOSS_ART.broumotto('riposo')]);
  addTexture(scene, 'fight-gramigna-spoglia', [BOSS_ART.gramigna('spoglia')]);
  addTexture(scene, 'fight-bandecus-offeso', [BOSS_ART.bandecus('offeso')]);
  addTexture(scene, 'dragon', drawMapDragon());
  for (const { id } of HEROES) addTexture(scene, `fight-${id}-armed`, [HERO_ART[id](true)]);
  for (const [name, draw] of Object.entries(OUTFIT_ART)) for (const armed of [false, true]) addTexture(scene, `fight-${name}${armed ? '-armed' : ''}`, [draw(armed)]);
}
