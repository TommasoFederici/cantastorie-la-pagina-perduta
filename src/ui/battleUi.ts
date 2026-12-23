import type { BattleEvent, FighterView, View } from '../core/battle';
import type { StatusKind } from '../core/fighter';
import { controls } from '../input/controls';

const hud = document.querySelector<HTMLElement>('#hud')!;
const menu = document.querySelector<HTMLElement>('#menu')!;
const STATUS_LABEL: Record<StatusKind, string> = {
  avvelenato: 'Avvelenato', inFiamme: 'In fiamme', spaventato: 'Spaventato', avvinghiato: 'Avvinghiato',
};

const el = (tag: string, className: string, text = ''): HTMLElement => {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
};

function card(side: 'hero' | 'enemy') {
  const root = el('div', `card ${side}`);
  const candle = el('div', 'candle');
  const wax = el('div', 'wax');
  candle.append(wax);
  const info = el('div', 'info');
  const name = el('b', '');
  const hp = el('span', '');
  const breath = el('span', 'breath');
  const status = el('span', 'status');
  info.append(name, hp, breath, status);
  root.append(candle, info);
  return {
    root,
    update(f: FighterView) {
      wax.style.height = `${Math.max(0, f.hp / f.maxHp) * 100}%`;
      candle.classList.toggle('low', f.hp / f.maxHp <= 0.3);
      candle.classList.toggle('out', f.hp <= 0);
      name.textContent = `${f.name} · liv. ${f.level}`;
      hp.textContent = `PF ${f.hp}/${f.maxHp}`;
      breath.textContent = f.maxBreath ? `Fiato ${f.breath}/${f.maxBreath}` : '';
      status.textContent = [f.status && STATUS_LABEL[f.status], f.hidden && 'Nascosto'].filter(Boolean).join(', ');
    },
  };
}

export class BattleHud {
  private readonly hero = card('hero');
  private readonly enemy = card('enemy');
  private readonly die = el('div', 'd20');
  private readonly sum = el('div', 'sum');

  constructor() {
    hud.replaceChildren(this.hero.root, this.enemy.root, this.die, this.sum);
    this.clearDie();
    hud.hidden = false;
  }
  update(view: View): void { this.hero.update(view.hero); this.enemy.update(view.enemy); }
  /** Numeri che scorrono mentre il dado rotola. */
  spin(): void {
    this.die.className = 'd20 spin';
    this.die.textContent = String(1 + Math.floor(Math.random() * 20));
    this.sum.textContent = '';
  }
  land(event: Extract<BattleEvent, { type: 'roll' }>): void {
    this.die.className = `d20 ${event.outcome}`;
    this.die.textContent = String(event.die);
    const sign = event.bonus < 0 ? '−' : '+';
    this.sum.textContent = `${event.die} ${sign} ${Math.abs(event.bonus)} contro ${event.target}`;
  }
  clearDie(): void { this.die.className = 'd20 off'; this.sum.textContent = ''; }
  destroy(): void { hud.hidden = true; hud.replaceChildren(); }
}

export interface Option<T> { label: string; detail: string; value: T; disabled?: string | undefined }

/** Menu a due colonne: frecce e A/B, oppure tocco diretto. */
export class ChoiceMenu {
  private finish: ((index: number | undefined) => void) | undefined;
  private options: Option<unknown>[] = [];
  private canCancel = false;
  private index = 0;
  private readonly detail = el('p', 'detail');
  private buttons: HTMLElement[] = [];

  ask<T>(options: Option<T>[], canCancel: boolean): Promise<T | undefined> {
    this.options = options;
    this.canCancel = canCancel;
    this.index = Math.max(0, options.findIndex((option) => !option.disabled));
    this.buttons = options.map((option, i) => {
      const button = el('button', option.disabled ? 'no' : '', option.label);
      button.tabIndex = -1;
      button.addEventListener('click', () => { this.index = i; this.refresh(); this.confirm(); });
      return button;
    });
    const grid = el('div', 'grid');
    grid.append(...this.buttons);
    if (canCancel) {
      const back = el('button', 'back', 'Indietro');
      back.tabIndex = -1;
      back.addEventListener('click', () => this.close(undefined));
      grid.append(back);
    }
    menu.replaceChildren(grid, this.detail);
    menu.hidden = false;
    controls.flush();
    this.refresh();
    return new Promise((resolve) => {
      this.finish = (chosen) => resolve(chosen === undefined ? undefined : options[chosen]!.value);
    });
  }

  update(): void {
    if (!this.finish) return;
    const direction = controls.takeDirection();
    if (direction) {
      const next = this.index + { left: -1, right: 1, up: -2, down: 2 }[direction];
      if (next >= 0 && next < this.options.length) { this.index = next; this.refresh(); }
    }
    if (controls.take('confirm')) this.confirm();
    else if (controls.take('cancel') && this.canCancel) this.close(undefined);
  }
  destroy(): void { this.finish = undefined; menu.hidden = true; menu.replaceChildren(); }

  private refresh(): void {
    this.buttons.forEach((button, i) => button.classList.toggle('on', i === this.index));
    const option = this.options[this.index]!;
    this.detail.textContent = option.disabled ? `${option.disabled} ${option.detail}` : option.detail;
  }
  private confirm(): void { if (!this.options[this.index]!.disabled) this.close(this.index); }
  private close(chosen: number | undefined): void {
    const finish = this.finish;
    this.destroy();
    controls.flush();
    finish?.(chosen);
  }
}
