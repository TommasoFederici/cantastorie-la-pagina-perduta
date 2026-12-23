import type { BattleEvent, EnemyView, FighterView, View } from '../core/battle';
import type { Essence, StatusKind } from '../core/fighter';
import { candle as drawCandle } from '../art/uiArt';
import { controls } from '../input/controls';
import { installSkin, paint } from './skin';

installSkin();

const hud = document.querySelector<HTMLElement>('#hud')!;
const menu = document.querySelector<HTMLElement>('#menu')!;
const STATUS_LABEL: Record<StatusKind, string> = {
  avvelenato: 'Avvelenato', inFiamme: 'In fiamme', spaventato: 'Spaventato', avvinghiato: 'Avvinghiato',
};

const ESSENCE_LABEL: Record<Essence, string> = {
  brace: 'Brace', acciaio: 'Acciaio', astro: 'Astro', ombra: 'Ombra', rovo: 'Rovo', ossa: 'Ossa', miasma: 'Miasma',
};

const el = (tag: string, className: string, text = ''): HTMLElement => {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
};

const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

/** Voce con il suo piccolo disegno davanti: emblema dell'essenza o goccia di ceralacca. */
function mark(art: string, text: string, spoken = text): HTMLElement {
  const node = el('span', 'mark', text);
  const icon = el('i', '');
  icon.style.backgroundImage = `var(--art-${art})`;
  if (spoken !== text) node.setAttribute('aria-label', spoken);
  node.prepend(icon);
  return node;
}

function card(side: 'hero' | 'enemy') {
  const root = el('div', `card ${side}`);
  const candle = document.createElement('canvas');
  candle.className = 'candle';
  candle.setAttribute('aria-hidden', 'true');
  const info = el('div', 'info');
  const name = el('b', '');
  const level = el('span', '');
  const breath = el('span', 'breath');
  const status = el('span', 'status');
  info.append(name, level, breath, status);
  root.append(candle, info);
  let life = 1; let shown: number | undefined; let tick = 0; let drawn = '';
  const draw = () => {
    const key = `${Math.round((shown ?? life) * 100)}/${tick}`;
    if (key !== drawn) { drawn = key; paint(candle, drawCandle(shown ?? life, tick)); }
  };
  return {
    root,
    update(f: FighterView | EnemyView) {
      life = Math.max(0, f.hp / f.maxHp);
      if (shown === undefined || calm.matches) shown = life;
      draw();
      name.textContent = f.name;
      level.textContent = `Liv. ${f.level} · PF ${f.hp}/${f.maxHp}`;
      const foe = 'note' in f ? f : undefined;
      if (!foe) breath.textContent = `Fiato ${(f as FighterView).breath}/${(f as FighterView).maxBreath}`;
      else breath.replaceChildren(...(foe.essence ? [mark(`essence-${foe.essence}`, ESSENCE_LABEL[foe.essence], `Essenza ${ESSENCE_LABEL[foe.essence]}`)] : []));
      status.replaceChildren(...[
        foe?.note ? mark('status-nota', foe.note) : '',
        f.status ? mark(`status-${f.status}`, STATUS_LABEL[f.status]) : '',
        f.hidden ? mark('status-nascosto', 'Nascosto') : '',
      ].filter((node) => node !== ''));
    },
    /** La fiamma trema e la cera cala un po' alla volta. */
    flicker() {
      if (shown === undefined) return;
      tick += 1;
      if (shown !== life) shown = Math.abs(shown - life) < 0.05 ? life : shown + (life - shown) * 0.4;
      draw();
    },
  };
}

/** Il d20 al centro dello schermo: in battaglia e nelle prove. */
export class Die {
  private readonly die = el('div', 'd20');
  private readonly sum = el('div', 'sum');
  private turns = 0;

  constructor(...others: readonly HTMLElement[]) {
    hud.replaceChildren(...others, this.die, this.sum);
    this.clearDie();
    hud.hidden = false;
  }
  /** Numeri che scorrono mentre il dado rotola. */
  spin(): void {
    // Arriva una chiamata per fotogramma: il numero cambia ogni cinque, altrimenti è solo sfarfallio.
    this.turns += 1;
    if (this.turns % (calm.matches ? 15 : 5) !== 1) return;
    this.die.className = `d20 ${calm.matches || this.turns % 10 < 5 ? 'spin' : 'tumble'}`;
    this.die.textContent = String(1 + Math.floor(Math.random() * 20));
    this.sum.textContent = '';
  }
  land(event: Pick<Extract<BattleEvent, { type: 'roll' }>, 'die' | 'bonus' | 'target' | 'outcome'>): void {
    this.turns = 0;
    this.die.className = `d20 ${event.outcome}`;
    this.die.textContent = String(event.die);
    const sign = event.bonus < 0 ? '−' : '+';
    this.sum.textContent = `${event.die} ${sign} ${Math.abs(event.bonus)} contro ${event.target}`;
  }
  clearDie(): void { this.die.className = 'd20 off'; this.sum.textContent = ''; }
  destroy(): void { hud.hidden = true; hud.replaceChildren(); }
}

export class BattleHud extends Die {
  private readonly hero: ReturnType<typeof card>;
  private readonly enemy: ReturnType<typeof card>;
  private readonly timer: number;

  constructor() {
    const hero = card('hero'); const enemy = card('enemy');
    super(hero.root, enemy.root);
    this.hero = hero;
    this.enemy = enemy;
    this.timer = window.setInterval(() => { if (!calm.matches) { hero.flicker(); enemy.flicker(); } }, 140);
  }
  override destroy(): void { window.clearInterval(this.timer); super.destroy(); }
  update(view: View): void { this.hero.update(view.hero); this.enemy.update(view.enemy); }
}

export interface Option<T> { label: string; detail: string; value: T; disabled?: string | undefined }

/** Menu a due colonne: frecce e A/B, oppure tocco diretto. */
export class ChoiceMenu {
  private finish: ((index: number | undefined) => void) | undefined;
  private options: Option<unknown>[] = [];
  private canCancel = false;
  private index = 0;
  private details: HTMLElement[] = [];
  private buttons: HTMLElement[] = [];

  ask<T>(options: Option<T>[], canCancel: boolean): Promise<T | undefined> {
    this.options = options;
    this.canCancel = canCancel;
    this.index = Math.max(0, options.findIndex((option) => !option.disabled));
    // Le descrizioni stanno tutte nello stesso posto, una sola visibile: così il menu non cambia altezza e i tasti non scappano.
    this.details = options.map((option) => el('span', '', option.disabled ? `${option.disabled} ${option.detail}` : option.detail));
    const detail = el('p', 'detail');
    detail.append(...this.details);
    this.buttons = options.map((option, i) => {
      const button = el('button', option.disabled ? 'no' : '', option.label);
      button.tabIndex = -1;
      button.addEventListener('click', () => { this.index = i; this.refresh(); this.confirm(); });
      button.addEventListener('pointermove', (event) => { if (event.pointerType === 'mouse' && this.index !== i) { this.index = i; this.refresh(); } });
      return button;
    });
    const grid = el('div', 'grid');
    grid.append(...this.buttons);
    if (canCancel) {
      const back = el('button', 'back', 'Indietro');
      back.tabIndex = -1;
      back.addEventListener('click', () => this.close(undefined));
      menu.replaceChildren(grid, detail, back);
    } else menu.replaceChildren(grid, detail);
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
    this.details.forEach((detail, i) => detail.classList.toggle('on', i === this.index));
  }
  private confirm(): void { if (!this.options[this.index]!.disabled) this.close(this.index); }
  private close(chosen: number | undefined): void {
    const finish = this.finish;
    this.destroy();
    controls.flush();
    finish?.(chosen);
  }
}
