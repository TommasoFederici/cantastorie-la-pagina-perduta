import type * as Phaser from 'phaser';
import { PROPS, TILE, visibleTiles } from '../art/world';
import { propFrame } from '../art/terrain';
import { WITH_PAPERS } from '../art/tiles/interior';
import type { Cell, Grid, TileKind } from '../core/grid';
import { BOSS_IDS, type BossFates } from '../data/bosses';
import { CANAL_BED, FALLEN_TREES, LANDSLIDE, SOUTH_BANK } from '../data/village';

const OPEN_GATE = 8;
/** Lato dei riquadri in cui si raggruppano gli arredi, in caselle. */
const CHUNK = 8;
const keyOf = ({ x, y }: Cell): string => `${x},${y}`;

export function placeImage(scene: Phaser.Scene, key: string, cell: Cell, frame = 0, depthBonus = 0, dx = 0): Phaser.GameObjects.Image {
  return scene.add.image((cell.x + 0.5) * TILE + dx, (cell.y + 1) * TILE, key, frame).setOrigin(0.5, 1).setDepth(1 + cell.y + depthBonus);
}

/** Gli arredi fissi della mappa. Sono migliaia: resta in scena solo chi sta vicino all'inquadratura. */
export class MapProps {
  private readonly byCell = new Map<string, Phaser.GameObjects.Image>();
  private readonly chunks = new Map<string, Phaser.GameObjects.Image[]>();
  private readonly moving: { image: Phaser.GameObjects.Image; ms: number; frames: number }[] = [];
  private readonly gate: { cell: Cell; image: Phaser.GameObjects.Image } | undefined;
  private readonly dragon: Phaser.GameObjects.Image | undefined;
  private readonly landslide: Phaser.GameObjects.Image[] = [];
  private shown = new Set<string>();
  private centre = '';

  /** `papers`: la casella dell'arredo con le carte da leggere, se in questa mappa ce n'è uno. */
  constructor(scene: Phaser.Scene, grid: Grid, papers?: Cell) {
    const visible = visibleTiles(grid);
    const add = (image: Phaser.GameObjects.Image, cell: Cell) => {
      this.byCell.set(keyOf(cell), image);
      const chunk = `${Math.floor(cell.x / CHUNK)},${Math.floor(cell.y / CHUNK)}`;
      this.chunks.set(chunk, [...(this.chunks.get(chunk) ?? []), image]);
      image.removeFromDisplayList();
    };
    for (let y = 0; y < grid.height; y += 1) for (let x = 0; x < grid.width; x += 1) {
      const kind = grid.at({ x, y })!;
      // Il pozzo e la lapide doppia occupano due caselle.
      if ((kind === 'well' || kind === 'doubleGrave') && grid.at({ x: x - 1, y }) !== kind) add(placeImage(scene, kind, { x, y }, 0, 0, TILE / 2), { x, y });
      const prop = PROPS[kind];
      if (!prop || !visible(x, y)) continue;
      const frame = propFrame(prop, kind, x, y, (a, b) => grid.at({ x: a, y: b }));
      if (frame === undefined) continue;
      // L'erba copre i piedi di chi ci cammina dentro.
      const read = papers?.x === x && papers.y === y ? WITH_PAPERS[kind] : undefined;
      const image = placeImage(scene, read ?? prop.key, { x, y }, frame, kind === 'tallGrass' ? 0.06 : 0, prop.dx ?? (prop.wide ? TILE / 2 : 0));
      if (prop.animate) this.moving.push({ image, ms: prop.animate, frames: prop.frames ?? 2 });
      add(image, { x, y });
    }
    // Porta di Pietra e Bandecus sono un disegno solo, dall'angolo in basso a sinistra.
    const corner = (kind: TileKind): Cell | undefined => {
      for (let y = grid.height - 1; y >= 0; y -= 1) for (let x = 0; x < grid.width; x += 1) if (grid.at({ x, y }) === kind) return { x, y };
      return undefined;
    };
    // Buco e tronco si vedono da quando si apre la porta. Fino ad allora sulla sponda c'è un albero in più: la mappa lì è libera perché è dove si riesce.
    if (grid.at(LANDSLIDE) === 'canal') {
      add(placeImage(scene, 'tree', SOUTH_BANK, 1), SOUTH_BANK);
      const trunk = FALLEN_TREES.find(({ x, y }) => x === SOUTH_BANK.x && y > SOUTH_BANK.y)!;
      // Stanno sotto i piedi di chi ci cammina, e liberare la casella non deve nasconderli.
      for (const [key, cell] of [['landslide', CANAL_BED], ['fallen-trunk', trunk]] as const) {
        const image = placeImage(scene, key, cell, 0, -5).setAlpha(0);
        const standing = this.byCell.get(keyOf(cell));
        add(image, cell); this.landslide.push(image);
        if (standing) this.byCell.set(keyOf(cell), standing); else this.byCell.delete(keyOf(cell));
      }
    }
    const gate = corner('gate'); const dragon = corner('dragon');
    if (gate) { this.gate = { cell: gate, image: placeImage(scene, 'gate', gate, 0, 0, 2.5 * TILE) }; add(this.gate.image, gate); }
    if (dragon) { this.dragon = placeImage(scene, 'dragon', dragon, 0, 0, 1.5 * TILE); add(this.dragon, dragon); }
  }
  destroy(): void { for (const images of this.chunks.values()) for (const image of images) image.destroy(); }

  at(cell: Cell): Phaser.GameObjects.Image | undefined { return this.byCell.get(keyOf(cell)); }

  /** Accende gli incavi dei capi battuti; aperta, la porta ha un fotogramma suo. `fallen`: la frana del canale e il tronco si vedono. */
  setGate(fates: BossFates, open: boolean, fallen = open): void {
    for (const image of this.landslide) image.setAlpha(fallen ? 1 : 0);
    this.gate?.image.setFrame(open ? OPEN_GATE : BOSS_IDS.reduce((mask, id, i) => mask | (fates[id] ? 1 << i : 0), 0));
  }

  /** `around`: la casella al centro dell'inquadratura. `group`: dov'è il gruppo, se è su questa mappa. */
  update(time: number, around: Cell, group?: Cell): void {
    this.dragon?.setFrame(Math.floor(time / 1100) % 2);
    // Da nord l'arco coprirebbe il gruppo.
    if (this.gate) {
      const { cell: { x, y }, image } = this.gate;
      image.setAlpha(group && group.y < y - 1 && group.y > y - 7 && group.x >= x - 1 && group.x <= x + 6 ? 0.35 : 1);
    }
    for (const { image, ms, frames } of this.moving) image.setFrame(Math.floor(time / ms) % frames);
    const cx = Math.floor(around.x / CHUNK); const cy = Math.floor(around.y / CHUNK);
    if (this.centre === `${cx},${cy}`) return;
    this.centre = `${cx},${cy}`;
    // Due riquadri per lato: l'inquadratura vicino ai bordi della mappa non è centrata sul gruppo.
    const next = new Set<string>();
    for (let y = cy - 2; y <= cy + 2; y += 1) for (let x = cx - 2; x <= cx + 2; x += 1) next.add(`${x},${y}`);
    for (const key of this.shown) if (!next.has(key)) this.chunks.get(key)?.forEach((image) => image.removeFromDisplayList());
    for (const key of next) if (!this.shown.has(key)) this.chunks.get(key)?.forEach((image) => image.addToDisplayList());
    this.shown = next;
  }
}
