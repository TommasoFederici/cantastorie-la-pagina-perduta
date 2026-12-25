import type * as Phaser from 'phaser';
import type { Side } from '../core/battle';
import type { Pix } from '../art/pixels';

type Image = Phaser.GameObjects.Image;
/** Come va la mossa. `half`: manca ma fa comunque metà danni. `support`: mossa che non attacca. */
export type Result = 'hit' | 'crit' | 'half' | 'miss' | 'fumble' | 'support';

/**
 * Animazione di una mossa. Finisce nel momento del contatto: subito dopo arrivano lampo, numero e contraccolpo.
 * Ciò che resta in scena (scie, fumo) può continuare senza essere atteso: il palco lo toglie da solo.
 * Con `fumble` viene chiamata solo se la mossa ha `fumbles`. Con `tall` riempie la scena fino in alto: le schede si fanno da parte.
 * Con `holds` afferra il bersaglio: colpito, trema dov'è invece di arretrare.
 */
export interface MoveFx { play(stage: Stage): Promise<void>; fumbles?: boolean; tall?: boolean; holds?: boolean }
/** Un gruppo di mosse: i disegni, un elenco di fotogrammi ciascuno, e le animazioni per nome della mossa. */
export interface FxPack { sheets: Record<string, () => Pix[]>; moves: Record<string, MoveFx> }

/** I piedi di un bersaglio; `sheltered`: in guardia o nascosto. */
export interface Foot { x: number; y: number; sheltered?: boolean }
/** Chi usa la mossa e chi colpisce, quando non sono i due del duello. */
export interface Field { den: { x: number; y: number }; feet: readonly Foot[] }
export const GROUND = 114;
export const HOME: Record<Side, number> = { hero: 66, enemy: 176 };
/** Piani: sfondo 0, velo 1, panchina 2, dietro ai combattenti 3, combattenti 5, davanti 8. */
export const DEPTH = { shade: 1, bench: 2, back: 3, fighter: 5, front: 8 };

export interface PutOptions { frame?: number; alpha?: number; back?: boolean; angle?: number; /** Disegno simmetrico: non specchiarlo quando attacca il nemico. */ still?: boolean }

export class Stage {
  /** 1 se la mossa va verso destra (attacca l'eroe), -1 se va verso sinistra. */
  readonly way: 1 | -1;
  /** Petto di chi usa la mossa e del bersaglio. */
  readonly from: { x: number; y: number };
  readonly to: { x: number; y: number };
  /** Piedi di chi usa la mossa e di tutti i bersagli: servono alle mosse larghe. */
  readonly den: { x: number; y: number };
  readonly feet: readonly Foot[];
  private readonly props: Phaser.GameObjects.GameObject[] = [];
  private readonly veils: Phaser.GameObjects.Rectangle[] = [];
  private readonly tweens: Phaser.Tweens.Tween[] = [];
  private readonly timers: Phaser.Time.TimerEvent[] = [];
  private over = false;

  constructor(readonly scene: Phaser.Scene, readonly side: Side, readonly user: Image, readonly target: Image, readonly result: Result, field?: Field) {
    this.way = side === 'hero' ? 1 : -1;
    this.from = { x: user.x, y: GROUND - 32 };
    this.to = { x: HOME[side === 'hero' ? 'enemy' : 'hero'], y: GROUND - 32 };
    this.den = field?.den ?? { x: user.x, y: GROUND };
    this.feet = field?.feet ?? [{ x: this.to.x, y: GROUND }];
  }

  /** Mette in scena un disegno, centrato in x, y. I disegni guardano a destra: se attacca il nemico si specchiano. */
  put(sheet: string, x: number, y: number, { frame = 0, alpha = 1, back = false, angle = 0, still = false }: PutOptions = {}): Image {
    const image = this.scene.add.image(Math.round(x), Math.round(y), `fx-${sheet}`, frame).setAlpha(alpha).setAngle(angle * this.way)
      .setDepth(back ? DEPTH.back : DEPTH.front).setFlipX(!still && this.way < 0).setVisible(!this.over);
    this.props.push(image);
    return image;
  }
  /** Muove o trasforma qualcosa in `ms` millisecondi. Valori finali, per esempio { x: 120, alpha: 0 }. */
  move(what: object | object[], end: Record<string, number>, ms: number, ease = 'Linear'): Promise<void> {
    if (this.over) return Promise.resolve();
    return new Promise((done) => {
      this.tweens.push(this.scene.tweens.add({ targets: what, ...end, duration: ms, ease, onComplete: () => done(), onStop: () => done() }));
    });
  }
  wait(ms: number): Promise<void> {
    if (this.over) return Promise.resolve();
    return new Promise((done) => { this.timers.push(this.scene.time.delayedCall(ms, done)); });
  }
  /** Fotogrammi in fila; con `last` a falso il disegno sparisce alla fine. */
  async frames(image: Image, list: readonly number[], ms: number, last = true): Promise<void> {
    for (const frame of list) { if (this.over) return; image.setFrame(frame); await this.wait(ms); }
    if (!last && !this.over) image.setVisible(false);
  }
  /** Scurisce lo sfondo dietro ai combattenti. */
  shade(alpha: number, ms: number, color = 0x0b0818): Promise<void> {
    const veil = this.scene.add.rectangle(0, 0, 240, 160, color).setOrigin(0).setAlpha(0).setDepth(DEPTH.shade);
    this.veils.push(veil);
    return this.move(veil, { alpha }, ms);
  }
  /** Chi attacca corre fino a `gap` pixel dal bersaglio. */
  dash(gap: number, ms: number): Promise<void> { return this.move(this.user, { x: this.to.x - this.way * gap }, ms, 'Quad.easeIn'); }

  /** Premendo A la mossa accelera. */
  hurry(): void { this.scene.tweens.timeScale = 12; this.scene.time.timeScale = 12; }
  /** Contatto: da qui il tempo torna normale. */
  landed(): void { this.scene.tweens.timeScale = 1; this.scene.time.timeScale = 1; }
  end(): void {
    this.over = true;
    this.landed();
    // Fermare un movimento ne chiude anche l'attesa; i timer vanno solo tolti, nessuno li aspetta più.
    for (const tween of this.tweens) if (tween.isActive()) tween.stop();
    for (const timer of this.timers) timer.remove();
    for (const prop of this.props) prop.destroy();
    for (const veil of this.veils) this.scene.tweens.add({ targets: veil, alpha: 0, duration: 180, onComplete: () => veil.destroy() });
  }
}
