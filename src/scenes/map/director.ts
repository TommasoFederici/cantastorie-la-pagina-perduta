import type * as Phaser from 'phaser';
import type { Member } from './context';

/** Le poche cose che servono a mettere in scena un evento. Le scene restano funzioni `async`. */
export interface Director {
  fadeOut(ms?: number): Promise<void>;
  fadeIn(ms?: number): Promise<void>;
  shake(ms: number, force?: number): void;
  /** Lampo di colore, che parte pieno e svanisce. */
  flash(ms: number, red: number, green: number, blue: number): void;
  pause(ms: number): Promise<void>;
  /** Un'immagine che attraversa lo schermo, per esempio la piena. */
  sweep(texture: string, ms: number): Promise<void>;
  hideParty(hidden: boolean): void;
}

const FADE_MS = 220;
/** Sopra a tutto, lanterna compresa. */
const FRONT = 2000;

export function createDirector(scene: Phaser.Scene, members: () => readonly Member[]): Director {
  const camera = () => scene.cameras.main;
  const pause = (ms: number) => new Promise<void>((done) => { scene.time.delayedCall(ms, done); });
  return {
    pause,
    async fadeOut(ms = FADE_MS) { camera().fadeOut(ms, 0, 0, 0); await pause(ms); },
    async fadeIn(ms = FADE_MS) { camera().fadeIn(ms, 0, 0, 0); await pause(ms); },
    shake(ms, force = 0.01) { camera().shake(ms, force); },
    flash(ms, red, green, blue) { camera().flash(ms, red, green, blue); },
    sweep(texture, ms) {
      const { width } = camera();
      const image = scene.add.image(width, 0, texture).setOrigin(0).setScrollFactor(0).setDepth(FRONT);
      return new Promise((done) => {
        scene.tweens.add({ targets: image, x: -image.width, duration: ms, onComplete: () => { image.destroy(); done(); } });
      });
    },
    hideParty(hidden) { for (const { sprite } of members()) sprite.setVisible(!hidden); },
  };
}
