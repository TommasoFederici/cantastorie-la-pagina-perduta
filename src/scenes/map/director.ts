import type * as Phaser from 'phaser';
import { jolt, plain } from '../../fx/entrance';
import type { Member } from './context';

/** Le poche cose che servono a mettere in scena un evento. Le scene restano funzioni `async`. */
export interface Director {
  fadeOut(ms?: number): Promise<void>;
  fadeIn(ms?: number): Promise<void>;
  /** Nero subito, senza dissolvenza. */
  blackout(): void;
  /** Chi preferisce meno movimento non vede tremare niente. */
  shake(ms: number, force?: number): void;
  /** Lampo di colore, che parte pieno e svanisce. */
  flash(ms: number, red: number, green: number, blue: number): void;
  pause(ms: number): Promise<void>;
  /** Un'immagine animata che attraversa lo schermo dall'alto in basso, per esempio la piena. A metà del tempo lo copre tutto, se è abbastanza alta. Chi preferisce meno movimento vede solo la pausa. */
  sweep(texture: string, ms: number): Promise<void>;
  hideParty(hidden: boolean): void;
  /** Un saltello, o più, per chi è in piedi, sfasati tra loro. Chi preferisce meno movimento vede solo la pausa. */
  hop(times?: number): Promise<void>;
}

const FADE_MS = 220;
const FRAME_MS = 120;
/** Il saltello: altezza in pixel, durata della salita, ritardo tra uno e l'altro. */
const HOP = { height: 6, ms: 110, stagger: 70 };
/** Sopra a tutto, lanterna compresa. */
const FRONT = 2000;

export function createDirector(scene: Phaser.Scene, members: () => readonly Member[], standing: (member: Member) => boolean): Director {
  const camera = () => scene.cameras.main;
  const pause = (ms: number) => new Promise<void>((done) => { scene.time.delayedCall(ms, done); });
  return {
    pause,
    async fadeOut(ms = FADE_MS) {
      // Se è già buio, per esempio dopo una sconfitta, ricominciare farebbe riapparire la mappa.
      const { direction, isComplete, isRunning } = camera().fadeEffect;
      if (direction && (isComplete || isRunning)) return;
      camera().fadeOut(ms, 0, 0, 0);
      await pause(ms);
    },
    // Si porta subito alla fine: aspettando il giro dopo, un fotogramma mostrerebbe la mappa.
    blackout() { camera().fadeOut(1, 0, 0, 0).fadeEffect.update(0, 1); },
    async fadeIn(ms = FADE_MS) { camera().fadeIn(ms, 0, 0, 0); await pause(ms); },
    shake(ms, force = 0.01) { jolt(camera(), ms, force); },
    flash(ms, red, green, blue) { if (!plain()) camera().flash(ms, red, green, blue); },
    sweep(texture, ms) {
      if (plain()) return pause(ms);
      const { width, height } = camera();
      const image = scene.add.image(0, 0, texture, 0).setOrigin(0).setScrollFactor(0).setDepth(FRONT);
      image.setPosition((width - image.width) / 2, -image.height);
      const frames = image.texture.getFrameNames().length || 1;
      return new Promise((done) => {
        scene.tweens.add({ targets: image, y: height, duration: ms, onComplete: () => { image.destroy(); done(); },
          onUpdate: (tween) => { image.setFrame(Math.floor((tween.progress * ms) / FRAME_MS) % frames); } });
      });
    },
    hideParty(hidden) { for (const { sprite } of members()) sprite.setVisible(!hidden); },
    async hop(times = 1) {
      const jumpers = members().filter(standing);
      if (times < 1 || !jumpers.length) return;
      if (plain()) { await pause(HOP.ms * 2 * times); return; }
      await Promise.all(jumpers.map((member, i) => new Promise<void>((done) => {
        member.lift = 0; // l'animazione vuole un numero da cui partire
        scene.tweens.add({ targets: member, lift: HOP.height, duration: HOP.ms, delay: i * HOP.stagger, ease: 'Quad.easeOut', yoyo: true, repeat: times - 1, onComplete: () => { member.lift = 0; done(); } });
      })));
    },
  };
}
