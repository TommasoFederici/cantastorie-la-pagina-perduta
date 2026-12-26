import type { Direction } from '../core/grid';

export type Action = 'confirm' | 'cancel' | 'menu';

const DIRECTION_KEYS: Record<string, Direction> = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
};
const ACTION_KEYS: Record<string, Action> = {
  KeyZ: 'confirm', Enter: 'confirm', KeyX: 'cancel', ShiftLeft: 'cancel', ShiftRight: 'cancel', Escape: 'menu',
};

/** Tastiera e tocco diventano le stesse direzioni e azioni. */
class Controls {
  /** Sorgenti premute, in ordine: vale l'ultima. */
  private readonly directions = new Map<string, Direction>();
  private readonly held = new Map<string, Action>();
  private readonly pressed = new Set<Action>();
  private tapped: Direction | undefined;

  get direction(): Direction | undefined { return [...this.directions.values()].at(-1); }
  isHeld(action: Action): boolean { return [...this.held.values()].includes(action); }

  /** Vero una sola volta per ogni pressione. */
  take(action: Action): boolean { return this.pressed.delete(action); }
  /** Direzione appena premuta, una sola volta: serve ai menu e ai tocchi brevissimi. */
  takeDirection(): Direction | undefined {
    const direction = this.tapped;
    this.tapped = undefined;
    return direction;
  }
  /** Dimentica le pressioni in attesa, per esempio al cambio di scena. */
  flush(): void { this.pressed.clear(); this.tapped = undefined; }

  private setDirection(source: string, direction: Direction | undefined): void {
    if (this.directions.get(source) === direction) return;
    this.directions.delete(source);
    if (direction) { this.directions.set(source, direction); this.tapped = direction; }
  }
  private setAction(source: string, action: Action, down: boolean): void {
    if (!down) { this.held.delete(source); return; }
    if (!this.held.has(source)) this.pressed.add(action);
    this.held.set(source, action);
  }
  private releaseAll(): void {
    this.directions.clear();
    this.held.clear();
    document.querySelectorAll('#pad .on, #buttons .on').forEach((el) => el.classList.remove('on'));
  }

  attach(): void {
    const onKey = (event: KeyboardEvent, down: boolean) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const direction = DIRECTION_KEYS[event.code];
      const action = ACTION_KEYS[event.code];
      if (direction) this.setDirection(event.code, down ? direction : undefined);
      if (action) this.setAction(event.code, action, down);
      if (direction || action) event.preventDefault();
    };
    window.addEventListener('keydown', (event) => onKey(event, true));
    window.addEventListener('keyup', (event) => onKey(event, false));
    window.addEventListener('blur', () => this.releaseAll());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.releaseAll(); });
    document.addEventListener('contextmenu', (event) => event.preventDefault());

    // Una pressione lunga sul telefono aprirebbe immagini, selezione o ricerca. Menu e pagine restano liberi: lì si scorre e si tocca.
    document.querySelector<HTMLElement>('#app')!.addEventListener('touchstart', (event) => {
      if (event.cancelable && !(event.target as Element).closest('#menu, #page')) event.preventDefault();
    }, { passive: false });

    // Safari su iPhone ignora user-scalable=no: lo zoom con due dita si ferma qui.
    document.addEventListener('gesturestart', (event) => event.preventDefault(), { passive: false });

    const pad = document.querySelector<HTMLElement>('#pad')!;
    const updatePad = (event: PointerEvent, down: boolean) => {
      const rect = pad.getBoundingClientRect();
      const dx = event.clientX - (rect.left + rect.width / 2);
      const dy = event.clientY - (rect.top + rect.height / 2);
      let direction: Direction | undefined;
      if (down && Math.hypot(dx, dy) > 12) {
        direction = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      }
      this.setDirection('pad', direction);
      pad.querySelectorAll<HTMLElement>('i').forEach((el) => el.classList.toggle('on', el.dataset.dir === direction));
    };
    pad.addEventListener('pointerdown', (event) => { pad.setPointerCapture(event.pointerId); updatePad(event, true); });
    pad.addEventListener('pointermove', (event) => { if (pad.hasPointerCapture(event.pointerId)) updatePad(event, true); });
    for (const type of ['pointerup', 'pointercancel'] as const) pad.addEventListener(type, (event) => updatePad(event, false));

    document.querySelectorAll<HTMLElement>('#buttons button').forEach((button) => {
      const action = button.dataset.action as Action;
      const set = (down: boolean) => { button.classList.toggle('on', down); this.setAction(`touch-${action}`, action, down); };
      button.addEventListener('pointerdown', (event) => { button.setPointerCapture(event.pointerId); set(true); });
      for (const type of ['pointerup', 'pointercancel'] as const) button.addEventListener(type, () => set(false));
    });
  }
}

export const controls = new Controls();
