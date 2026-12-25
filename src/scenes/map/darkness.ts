import type * as Phaser from 'phaser';
import { darkTexture, FIRE_RINGS, LANTERN_RINGS, paintDarkness, type Light, type Ring } from '../../art/lantern';
import { TILE } from '../../art/world';
import type { Grid } from '../../core/grid';
import type { MapDef } from '../../engine/maps';

/** La penombra di una mappa. `update` va chiamata dopo aver centrato l'inquadratura; `x`, `y` sono i piedi di chi guida. */
export interface Darkness {
  update(time: number, x: number, y: number): void;
  destroy(): void;
}

const DEPTH = 1000;
/** La fiamma sta un poco sopra i piedi. */
const HELD = 10;
/** Bordo oltre lo schermo, perché le scosse dell'inquadratura non scoprano righe chiare. */
const MARGIN = 16;

export function createDarkness(scene: Phaser.Scene, map: Pick<MapDef, 'dark'>, grid: Grid): Darkness {
  return map.dark ? deepDark(scene, grid) : twilight(scene);
}

/** La lanterna di sempre: un'immagine che segue chi guida e respira appena. */
function twilight(scene: Phaser.Scene): Darkness {
  const image = scene.add.image(0, 0, 'lantern').setDepth(DEPTH);
  return {
    update(time, x, y) { image.setPosition(x, y - HELD).setScale(1 + Math.sin(time / 400) * 0.012); },
    destroy() { image.destroy(); },
  };
}

/** Mappe buie: un'immagine grande come lo schermo, ridipinta solo quando si muove qualcosa. */
function deepDark(scene: Phaser.Scene, grid: Grid): Darkness {
  const width = scene.scale.width + MARGIN * 2; const height = scene.scale.height + MARGIN * 2;
  const texture = darkTexture(scene, width, height);
  const image = scene.add.image(0, 0, texture.key).setOrigin(0).setDepth(DEPTH);
  const fires: { x: number; y: number }[] = [];
  for (let y = 0; y < grid.height; y += 1) for (let x = 0; x < grid.width; x += 1) if (grid.at({ x, y }) === 'fire') fires.push({ x: (x + 0.5) * TILE, y: (y + 0.5) * TILE });
  const reach = Math.max(...FIRE_RINGS.map(({ radius }) => radius)) + 2;
  const flare = (rings: readonly Ring[], by: number): Ring[] => rings.map(({ radius, alpha }) => ({ radius: radius + by, alpha }));
  // La fiamma ha due misure sole.
  const flames = [0, 2].map((by) => ({ lantern: flare(LANTERN_RINGS, by), fire: flare(FIRE_RINGS, by) }));
  let painted = '';
  return {
    update(time, x, y) {
      const { scrollX, scrollY } = scene.cameras.main;
      const left = Math.round(scrollX) - MARGIN; const top = Math.round(scrollY) - MARGIN;
      const flame = Math.sin(time / 400) > 0 ? 1 : 0;
      image.setPosition(left, top);
      const state = `${left},${top},${x},${y},${flame}`;
      if (state === painted) return;
      painted = state;
      const { lantern, fire } = flames[flame]!;
      const lights: Light[] = [{ x: Math.round(x) - left, y: Math.round(y) - HELD - top, rings: lantern }];
      for (const at of fires) {
        const light = { x: at.x - left, y: at.y - top, rings: fire };
        if (light.x > -reach && light.x < width + reach && light.y > -reach && light.y < height + reach) lights.push(light);
      }
      paintDarkness(texture.context, width, height, lights);
      texture.refresh();
    },
    destroy() { image.destroy(); },
  };
}
