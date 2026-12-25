import type * as Phaser from 'phaser';

/** Il buio delle mappe buie: cerchi a gradini netti, ritagliati in un'immagine che copre lo schermo. */

export interface Ring { radius: number; alpha: number }
/** Una luce: il centro, in pixel dell'immagine, e i suoi cerchi. I raggi sono numeri pari. */
export interface Light { x: number; y: number; rings: readonly Ring[] }

/** Il buio dove non arriva nessuna luce. */
export const DARKEST = 0.96;
/** Lanterna di chi guida: tre caselle e mezzo in chiaro. */
export const LANTERN_RINGS: readonly Ring[] = [{ radius: 56, alpha: 0 }, { radius: 68, alpha: 0.45 }, { radius: 80, alpha: 0.72 }];
/** Falò e bracieri: un cerchio più piccolo. */
export const FIRE_RINGS: readonly Ring[] = [{ radius: 32, alpha: 0 }, { radius: 44, alpha: 0.45 }, { radius: 56, alpha: 0.72 }];

/** Metà larghezza di un cerchio nella riga `row`, a scalini di due pixel. */
const halfSpan = (radius: number, row: number): number => Math.round(Math.sqrt(radius * radius - row * row) / 2) * 2;

/** Quanto è buio un pixel: con più luci vale il buio minore. */
export function darknessAt(x: number, y: number, lights: readonly Light[]): number {
  let dark = DARKEST;
  for (const light of lights) {
    const row = Math.floor((y - light.y) / 2) * 2;
    for (const { radius, alpha } of light.rings) {
      if (alpha >= dark || Math.abs(row) > radius) continue;
      const half = halfSpan(radius, row);
      if (x - light.x >= -half && x - light.x < half) dark = alpha;
    }
  }
  return dark;
}

/**
 * Dipinge lo stesso buio di `darknessAt` su tutta l'immagine. I cerchi di tutte le luci vanno dal più buio al più chiaro:
 * ognuno cancella ciò che ha sotto, così un fuoco buca davvero il buio e tra due luci resta la più chiara.
 */
export function paintDarkness(context: Pick<CanvasRenderingContext2D, 'clearRect' | 'fillRect' | 'fillStyle'>, width: number, height: number, lights: readonly Light[]): void {
  const shade = (alpha: number) => `rgba(20,12,44,${alpha})`;
  context.clearRect(0, 0, width, height);
  context.fillStyle = shade(DARKEST);
  context.fillRect(0, 0, width, height);
  const circles = lights.flatMap(({ x, y, rings }) => rings.map((ring) => ({ x, y, ...ring }))).sort((a, b) => b.alpha - a.alpha);
  for (const { x, y, radius, alpha } of circles) {
    context.fillStyle = shade(alpha);
    for (let row = -radius; row <= radius; row += 2) {
      const half = halfSpan(radius, row);
      context.clearRect(x - half, y + row, half * 2, 2);
      if (alpha) context.fillRect(x - half, y + row, half * 2, 2);
    }
  }
}

/** La tela `lantern-dark`: si crea una volta sola e si ridipinge. */
export function darkTexture(scene: Phaser.Scene, width: number, height: number): Phaser.Textures.CanvasTexture {
  const key = 'lantern-dark';
  if (scene.textures.exists(key)) return scene.textures.get(key) as Phaser.Textures.CanvasTexture;
  const texture = scene.textures.createCanvas(key, width, height);
  if (!texture) throw new Error(`Texture ${key} non creata`);
  return texture;
}
