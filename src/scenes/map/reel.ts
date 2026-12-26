import { TILE } from '../../art/world';
import type { Shot } from '../../data/cutscenes';

/** Centro dell'inquadratura, in pixel della mappa. */
export interface View { x: number; y: number; zoom: number }

const ease = (t: number): number => (1 - Math.cos(Math.PI * t)) / 2;

/** Le brevi scene senza parole: muove l'inquadratura da una tappa all'altra. Si salta tutta insieme, e finisce sempre sull'ultima tappa. */
export class Reel {
  /** Ciò che si inquadra adesso; undefined quando si segue il gruppo. */
  view: View | undefined;
  private shots: Shot[] = [];
  private from: View;
  private elapsed = 0;
  private done: (() => void) | undefined;

  constructor(private readonly home: () => View, private readonly fade: (way: 'in' | 'out' | 'none', ms: number) => void) { this.from = home(); }

  get playing(): boolean { return !!this.done; }

  /** `still`: chi preferisce meno movimento passa subito all'ultima tappa. */
  play(shots: readonly Shot[], still: boolean): Promise<void> {
    this.shots = [...shots];
    if (still) { this.finish(); return Promise.resolve(); }
    this.from = this.view ?? this.home();
    this.elapsed = 0;
    return new Promise((done) => { this.done = done; this.start(); });
  }
  update(delta: number): void {
    if (!this.done) return;
    this.elapsed += delta;
    for (let shot = this.shots[0]!; ; shot = this.shots[0]!) {
      const goal = this.goal(shot);
      const length = shot.ms + (shot.hold ?? 0);
      if (this.elapsed < length) {
        const t = ease(shot.ms ? Math.min(1, this.elapsed / shot.ms) : 1);
        const mix = (key: keyof View) => this.from[key] + (goal[key] - this.from[key]) * t;
        this.view = { x: mix('x'), y: mix('y'), zoom: mix('zoom') };
        return;
      }
      if (this.shots.length === 1) { this.finish(); return; }
      this.elapsed -= length;
      this.from = goal;
      this.shots.shift();
      this.start();
    }
  }
  skip(): void {
    if (!this.done) return;
    this.fade('none', 0);
    this.finish();
  }

  private start(): void { const { fade, ms } = this.shots[0]!; if (fade) this.fade(fade, ms); }
  private goal({ to, zoom = 1 }: Shot): View { return to ? { x: (to.x + 0.5) * TILE, y: (to.y + 0.5) * TILE, zoom } : { ...this.home(), zoom }; }
  private finish(): void {
    const last = this.shots.at(-1);
    this.view = last?.to ? this.goal(last) : undefined;
    this.shots = [];
    const { done } = this;
    this.done = undefined;
    done?.();
  }
}
