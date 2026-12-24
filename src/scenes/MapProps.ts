import type * as Phaser from 'phaser';
import { PROPS, TILE, visibleTiles } from '../art/world';
import type { Cell, Grid } from '../core/grid';
import { BOSS_IDS, type BossFates } from '../data/bosses';
import { DRAGON, GATE } from '../data/village';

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
  private readonly fires: Phaser.GameObjects.Image[] = [];
  private readonly gate: Phaser.GameObjects.Image;
  private readonly dragon: Phaser.GameObjects.Image;
  private shown = new Set<string>();
  private centre = '';

  constructor(scene: Phaser.Scene, grid: Grid) {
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
      const frame = prop.frames ? (x * 7 + y * 13) % prop.frames : 0;
      // L'erba copre i piedi di chi ci cammina dentro.
      const image = placeImage(scene, prop.key, { x, y }, frame, kind === 'tallGrass' ? 0.06 : 0, prop.dx ?? 0);
      if (kind === 'fire') this.fires.push(image);
      add(image, { x, y });
    }
    this.gate = placeImage(scene, 'gate', GATE, 0, 0, 2.5 * TILE);
    this.dragon = placeImage(scene, 'dragon', DRAGON, 0, 0, 1.5 * TILE);
    add(this.gate, GATE);
    add(this.dragon, DRAGON);
  }

  at(cell: Cell): Phaser.GameObjects.Image | undefined { return this.byCell.get(keyOf(cell)); }

  /** Accende gli incavi dei capi battuti; aperta, la porta ha un fotogramma suo. */
  setGate(fates: BossFates, open: boolean): void {
    this.gate.setFrame(open ? OPEN_GATE : BOSS_IDS.reduce((mask, id, i) => mask | (fates[id] ? 1 << i : 0), 0));
  }

  update(time: number, around: Cell): void {
    this.dragon.setFrame(Math.floor(time / 1100) % 2);
    // Da nord l'arco coprirebbe il gruppo.
    const behind = around.y < GATE.y - 1 && around.y > GATE.y - 7 && around.x >= GATE.x - 1 && around.x <= GATE.x + 6;
    this.gate.setAlpha(behind ? 0.35 : 1);
    this.fires.forEach((fire) => fire.setFrame(Math.floor(time / 220) % 2));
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
