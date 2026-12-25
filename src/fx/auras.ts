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
  webbed: { sheet: 'aura-web', y: GROUND - 22, ahead: 0, ms: 420 },
  scared: { sheet: 'aura-fear', y: GROUND - 62, ahead: 2, ms: 180 },
  furious: { sheet: 'aura-fury', y: GROUND - 34, ahead: 0, back: true, ms: 160 },
  targeted: { sheet: 'aura-aim', y: GROUND - 32, ahead: 0, ms: 320 },
  inhaling: { sheet: 'aura-breath', y: GROUND - 64, ahead: 34, ms: 150 },
  shouting: { sheet: 'aura-shout', y: GROUND - 46, ahead: -2, ms: 170 },
  hidden: { sheet: 'wall', y: GROUND - 10, ahead: 14, fixed: true, ms: 0 },
};

/** Stati visibili addosso a un combattente: fiamme, bolle, radici, ragnatela, paura, furia, mirino, urlo, muretto, fiato trattenuto. */
export class Auras {
  private readonly shown = new Map<string, Image>();
  private clock = 0;
  private id = '';
  /** `web`: chi lo avvinghia usa una ragnatela, non radici. `at`: posto nello schieramento, se non è quello del duello. */
  constructor(private readonly scene: Phaser.Scene, private readonly body: Image, private readonly way: 1 | -1, private readonly web = false, private readonly at?: { x: number; y: number; depth: number }) {}

  /** Toglie tutto: il combattente è uscito dallo schieramento. */
  clear(): void { for (const image of this.shown.values()) image.destroy(); this.shown.clear(); }

  /** Il muretto è di chi si ripara: chi è svanito ha già il suo disegno. */
  sync(view: FighterView & { note?: string; look?: string | undefined }): void {
    const on = view.hp <= 0 ? [] : [view.status === 'avvinghiato' && this.web ? 'webbed' : view.status, view.scared && 'scared', view.furious && 'furious', view.targeted && 'targeted', view.shouting && 'shouting', view.note === 'Trattiene il fiato' && 'inhaling', view.hidden && view.look !== 'svanito' && 'hidden'].filter((key) => !!key) as string[];
    for (const [key, image] of this.shown) if (!on.includes(key)) {
      this.shown.delete(key);
      // Chi esce o si nasconde lascia cadere il mirino.
      if (key === 'targeted' && (view.id !== this.id || view.hidden)) this.scene.tweens.add({ targets: image, y: (this.at?.y ?? GROUND) - 6, angle: 70, alpha: 0, duration: 420, ease: 'Quad.easeIn', onComplete: () => image.destroy() });
      else image.destroy();
    }
    this.id = view.id;
    for (const key of on) if (!this.shown.has(key)) {
      const { sheet, y, back } = AURAS[key]!;
      this.shown.set(key, this.scene.add.image(0, y - GROUND + (this.at?.y ?? GROUND), `fx-${sheet}`).setDepth(this.at ? this.at.depth + (back ? -0.001 : 0.001) : back ? DEPTH.back : DEPTH.fighter + 1).setFlipX(this.way < 0));
    }
    this.update(0);
  }
  update(delta: number): void {
    this.clock += delta;
    for (const [key, image] of this.shown) {
      const { ahead, ms, fixed } = AURAS[key]!;
      image.x = Math.round((fixed ? this.at?.x ?? HOME[this.way > 0 ? 'hero' : 'enemy'] : this.body.x) + ahead * this.way);
      if (ms) image.setFrame(Math.floor(this.clock / ms) % (image.texture.frameTotal - 1));
    }
  }
}
