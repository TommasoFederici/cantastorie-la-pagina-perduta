import type * as Phaser from 'phaser';
import type { FighterView } from '../core/battle';
import { DEPTH, GROUND, HOME } from './stage';

type Image = Phaser.GameObjects.Image;
/** Disegno, altezza del centro, distanza in avanti, dietro al combattente. */
interface Aura { sheet: string; y: number; ahead: number; back?: boolean; /** Resta al suo posto quando il combattente si muove. */ fixed?: boolean; ms: number }
const AURAS: Record<string, Aura> = {
  inFiamme: { sheet: 'aura-fire', y: GROUND - 20, ahead: 0, ms: 130 },
  avvelenato: { sheet: 'aura-poison', y: GROUND - 38, ahead: 0, ms: 260 },
  avvinghiato: { sheet: 'aura-vines', y: GROUND - 14, ahead: 0, ms: 420 },
  scared: { sheet: 'aura-fear', y: GROUND - 62, ahead: 2, ms: 180 },
  furious: { sheet: 'aura-fury', y: GROUND - 34, ahead: 0, back: true, ms: 160 },
  hidden: { sheet: 'wall', y: GROUND - 10, ahead: 14, fixed: true, ms: 0 },
};

/** Stati visibili addosso a un combattente: fiamme, bolle, radici, paura, furia, muretto. */
export class Auras {
  private readonly shown = new Map<string, Image>();
  private clock = 0;
  constructor(private readonly scene: Phaser.Scene, private readonly body: Image, private readonly way: 1 | -1) {}

  sync(view: FighterView): void {
    const on = view.hp <= 0 ? [] : [view.status, view.scared && 'scared', view.furious && 'furious', view.hidden && 'hidden'].filter((key) => !!key) as string[];
    for (const [key, image] of this.shown) if (!on.includes(key)) { image.destroy(); this.shown.delete(key); }
    for (const key of on) if (!this.shown.has(key)) {
      const { sheet, y, back } = AURAS[key]!;
      this.shown.set(key, this.scene.add.image(0, y, `fx-${sheet}`).setDepth(back ? DEPTH.back : DEPTH.fighter + 1).setFlipX(this.way < 0));
    }
    this.update(0);
  }
  update(delta: number): void {
    this.clock += delta;
    for (const [key, image] of this.shown) {
      const { ahead, ms, fixed } = AURAS[key]!;
      image.x = Math.round((fixed ? HOME[this.way > 0 ? 'hero' : 'enemy'] : this.body.x) + ahead * this.way);
      if (ms) image.setFrame(Math.floor(this.clock / ms) % (image.texture.frameTotal - 1));
    }
  }
}
