import { total, type BattleEvent, type DamageRoll, type EffectKind, type EnemyView, type FighterView, type Side, type View } from '../core/battle';
import { audio } from '../audio/player';
import type { Essence, Passive } from '../core/fighter';
import { PASSIVES } from '../data/heroCombat';
import { BAR, fatigueBar, lifeBar } from '../art/uiArt';
import { controls } from '../input/controls';
import { installSkin, paint } from './skin';

installSkin();

const hud = document.querySelector<HTMLElement>('#hud')!;
const menu = document.querySelector<HTMLElement>('#menu')!;
const page = document.querySelector<HTMLElement>('#page')!;
const EFFECT_LABEL: Record<EffectKind, string> = {
  avvelenato: 'Avvelenato', inFiamme: 'In fiamme', spaventato: 'Spaventato', avvinghiato: 'Avvinghiato', nascosto: 'Nascosto',
  furia: 'Furia', esposto: 'Esposto', difesa: 'Difesa', mira: 'Prende la mira', bloccato: 'Bloccato', guardia: 'In guardia', pozione: 'Pozione rara',
};

const ESSENCE_LABEL: Record<Essence, string> = {
  brace: 'Brace', acciaio: 'Acciaio', astro: 'Astro', ombra: 'Ombra', rovo: 'Rovo', ossa: 'Ossa', miasma: 'Miasma',
};

export const el = (tag: string, className: string, text = ''): HTMLElement => {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
};

const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

/** Da dove partono le tacche, dopo la parola "Fatica". */
export const NOTCHES_AT = 38;

/** Voce con il suo piccolo disegno davanti: emblema dell'essenza o goccia di ceralacca. */
export function mark(art: string, text: string, spoken = text): HTMLElement {
  const node = el('span', 'mark', text);
  const icon = el('i', '');
  icon.style.backgroundImage = `var(--art-${art})`; icon.style.pointerEvents = 'none';
  if (spoken !== text) node.setAttribute('aria-label', spoken);
  node.prepend(icon);
  return node;
}

export function bar(className: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.className = className;
  canvas.setAttribute('aria-hidden', 'true');
  return canvas;
}

function card(side: 'hero' | 'enemy') {
  const root = el('div', `card ${side}`);
  const name = el('b', '');
  const life = el('div', 'life');
  const level = bar('bar');
  const points = el('span', '');
  life.append(level, points);
  const effort = el('div', 'effort');
  const notches = bar('notches');
  const box = el('div', 'box');
  const status = el('div', 'status');
  box.append(name, life, effort);
  root.append(box, status);
  let left = 1; let shown: number | undefined; let who = '';
  const draw = () => paint(level, lifeBar(shown ?? left));
  return {
    root,
    /** `passive`: la passiva che ha appena fatto effetto. */
    update(f: FighterView | EnemyView, passive?: Passive) {
      left = Math.max(0, f.hp / f.maxHp);
      // In gruppo la scheda passa da un combattente all'altro: la barra non deve scorrere da uno all'altro.
      if (shown === undefined || calm.matches || who !== f.id + f.name) shown = left;
      who = f.id + f.name;
      draw();
      // I nomi lunghi rinunciano alle parentesi, o il livello esce dal riquadro.
      name.textContent = f.name.length > 16 ? `${f.name} lv.\u00a0${f.level}` : `${f.name} (lv.\u00a0${f.level})`;
      points.textContent = `PF ${f.hp}/${f.maxHp}`;
      const foe = 'note' in f ? f : undefined;
      if (foe) effort.replaceChildren(
        foe.essence ? mark(`essence-${foe.essence}`, ESSENCE_LABEL[foe.essence], `Essenza ${ESSENCE_LABEL[foe.essence]}`) : el('span', '', 'Nessuna essenza'),
        ...(foe.defense === undefined ? [] : [el('span', '', `Difesa ${foe.defense}`)]),
      );
      else {
        const { fatigue, maxFatigue } = f as FighterView;
        paint(notches, fatigueBar(fatigue, maxFatigue, BAR - NOTCHES_AT));
        effort.replaceChildren(el('span', '', 'Fatica'), notches);
        effort.setAttribute('aria-label', `Fatica ${fatigue} su ${maxFatigue}`);
      }
      // Le condizioni sono simboli, con i turni rimasti; per esteso le legge solo chi ascolta. Avvisi dei capi e passive restano scritti.
      status.replaceChildren(
        ...f.effects.map(({ kind, amount, left }) => {
          const full = `${EFFECT_LABEL[kind]}${amount ? ` ${amount > 0 ? '+' : '−'}${Math.abs(amount)}` : ''}${left ? `, ancora ${left}` : ''}`;
          return mark(`status-${kind}`, left ? String(left) : '', full);
        }),
        ...(foe?.note ? [mark('status-nota', foe.note)] : []),
        ...(passive ? [mark('status-passiva', PASSIVES[passive].name)] : []),
      );
    },
    /** La barra cala, o sale, un po' alla volta. */
    ease() {
      if (shown === undefined || shown === left) return;
      shown = Math.abs(shown - left) < 0.02 ? left : shown + (left - shown) * 0.3;
      draw();
    },
  };
}

type RollEvent = Extract<BattleEvent, { type: 'roll' }>;
const signed = (n: number): string => `${n < 0 ? '−' : '+'} ${Math.abs(n)}`;

/** Il d20: grande al centro nelle prove, piccolo ai piedi di chi attacca in battaglia. */
export class Die {
  protected readonly die = el('div', 'd20');
  protected readonly sum = el('div', 'sum');
  protected turns = 0;
  private change = 1;
  private tilted = false;

  constructor(private readonly art = 'die', ...others: readonly HTMLElement[]) {
    hud.replaceChildren(...others, this.die, this.sum);
    this.clearDie();
    hud.hidden = false;
  }
  protected look(name: string | undefined, art = this.art): void {
    this.die.classList.toggle('off', !name);
    this.die.classList.toggle('fumble', name === 'fumble');
    if (name) this.die.style.backgroundImage = `var(--art-${art}-${name})`;
  }
  /** Vero quando è ora di cambiare numero: arriva una chiamata per fotogramma, a ogni fotogramma sarebbe solo sfarfallio. */
  protected tick(): boolean {
    this.turns += 1;
    if (this.turns === 1) this.change = 1;
    if (this.turns < this.change) return false;
    // Rallenta, come un dado che sta per fermarsi.
    this.change += calm.matches ? 15 : 4 + Math.floor(this.turns / 8);
    return true;
  }
  /** Numeri che scorrono mentre il dado rotola. */
  spin(): void {
    if (!this.tick()) return;
    this.tilted = !this.tilted && !calm.matches;
    this.look(this.tilted ? 'tumble' : 'spin');
    this.die.textContent = String(1 + Math.floor(Math.random() * 20));
    this.sum.textContent = '';
  }
  /** Senza `target` mostra il totale e basta: la Difesa del nemico resta nascosta. */
  land({ die, bonus, target, outcome }: Pick<RollEvent, 'die' | 'bonus' | 'outcome'> & { target?: number | undefined }): void {
    this.turns = 0;
    this.look(outcome);
    this.die.textContent = String(die);
    this.sum.textContent = `${die} ${signed(bonus)}${target === undefined ? ` = ${die + bonus}` : ` contro ${target}`}`;
  }
  clearDie(): void { this.look(undefined); this.sum.textContent = ''; }
  destroy(): void { hud.hidden = true; hud.replaceChildren(); }
}

export class BattleHud extends Die {
  private readonly hero: ReturnType<typeof card>;
  private readonly enemy: ReturnType<typeof card>;
  private readonly spare = el('span', 'spare');
  private readonly dice = el('div', 'dice');
  /** Il conto del danno, accanto ai suoi dadi. */
  private readonly tally = el('div', 'sum');
  private readonly cast = el('div', 'cast');
  private readonly timer: number;
  private readonly line = el('ol', 'order');
  private lined = '';

  constructor() {
    const hero = card('hero'); const enemy = card('enemy');
    super('die-small', hero.root, enemy.root);
    const hit = el('div', 'throw'); const harm = el('div', 'throw harm');
    hit.append(this.spare, this.die, this.sum);
    harm.append(this.dice, this.tally);
    this.cast.append(hit, harm);
    hud.append(this.cast, this.line);
    this.line.setAttribute('aria-label', 'Ordine dei turni');
    this.hero = hero;
    this.enemy = enemy;
    this.timer = window.setInterval(() => { hero.ease(); enemy.ease(); }, 80);
  }
  override destroy(): void { window.clearInterval(this.timer); super.destroy(); }
  update(view: View, passive?: Passive): void { this.hero.update(view.hero, passive); this.enemy.update(view.enemy); }

  /** Le schede sbiadiscono quando una mossa riempie la scena. */
  aside(on: boolean): void { for (const { root } of [this.hero, this.enemy]) root.classList.toggle('aside', on); }

  /** Chi agisce adesso, per primo, e chi viene dopo. */
  order(faces: readonly Face[]): void {
    const key = faces.map(({ name, side, next }) => `${name}${side}${next}`).join();
    if (key === this.lined) return;
    this.lined = key;
    this.line.replaceChildren(...faces.map(({ name, side, next, art, x, y }) => {
      const node = el('li', `${side}${next ? ' next' : ''}`);
      node.setAttribute('aria-label', name);
      const canvas = bar('');
      canvas.width = canvas.height = FACE;
      canvas.getContext('2d')!.drawImage(art, x, y, FACE, FACE, 0, 0, FACE, FACE);
      node.append(canvas);
      return node;
    }));
  }

  /** Durante un duello, tra le schede, c'è posto solo per i primi tre. */
  brief(on: boolean): void { this.line.classList.toggle('brief', on); }

  /** Mette i dadi ai piedi di chi attacca. */
  castFrom(side: Side): void { this.cast.className = `cast ${side}`; }
  /** Il conto sale nel dado e ci sparisce dentro. */
  absorb(): void { this.sum.classList.add('gone'); }
  /** Il dado porta il totale, si fa più piccolo e sale: sotto c'è posto per i dadi danno. */
  lift({ die, bonus, outcome }: Pick<RollEvent, 'die' | 'bonus' | 'outcome'>): void {
    this.sum.textContent = '';
    this.spare.textContent = '';
    this.look(outcome, 'die-total');
    this.die.classList.add('total');
    this.die.textContent = String(die + bonus);
  }
  /** I dadi danno rotolano dove prima c'era il d20. */
  showDamage({ rolls, crit }: DamageRoll): void {
    this.turns = 0;
    const tiny = rolls.length > 4;
    this.dice.classList.toggle('tiny', tiny);
    this.dice.replaceChildren(...rolls.map(({ sides }) => {
      const node = el('span', '');
      node.dataset.sides = String(sides);
      node.style.backgroundImage = `var(--art-d${sides}${crit ? '-crit' : ''}${tiny ? '-tiny' : ''})`;
      return node;
    }));
  }
  spinDamage(): void {
    if (!this.tick()) return;
    for (const node of this.dice.children as HTMLCollectionOf<HTMLElement>) node.textContent = String(1 + Math.floor(Math.random() * Number(node.dataset.sides)));
  }
  landDamage({ rolls, power, factor }: DamageRoll, amount: number): void {
    rolls.forEach(({ value }, i) => { this.dice.children[i]!.textContent = String(value); });
    const plain = `${total(rolls)} ${signed(power)}`;
    this.tally.textContent = `${factor === 1 ? plain : `(${plain}) × ${factor.toLocaleString('it-IT', { maximumFractionDigits: 2 })}`} = ${amount}`;
  }
  /** Il danno sale sopra chi è colpito. `x` in pixel del gioco, `drop` quanto è più in basso del duello. */
  pop(amount: number, x: number, crit: boolean, drop = 0): void {
    const node = el('div', `pop${crit ? ' crit' : ''}`, `−${amount}`);
    node.style.left = `calc(var(--u) * ${x})`;
    if (drop) node.style.top = `calc(var(--u) * ${46 + drop})`;
    node.addEventListener('animationend', () => node.remove());
    hud.append(node);
  }
  /** Con vantaggio resta in vista anche il dado scartato, piccolo e spento. */
  override land(event: Parameters<Die['land']>[0] & { other?: number | undefined }): void {
    super.land(event);
    if (event.other === undefined) return;
    this.spare.textContent = String(event.other);
    this.spare.setAttribute('aria-label', `dado scartato: ${event.other}`);
  }
  // Il costruttore di Die la chiama prima che gli altri pezzi esistano.
  override clearDie(): void {
    super.clearDie();
    this.die.classList.remove('total');
    this.sum.classList.remove('gone');
    for (const node of [this.spare, this.dice, this.tally]) node?.replaceChildren();
  }
}

/** Un ritratto nell'ordine dei turni: `x` e `y` dicono dov'è il viso nel disegno. `next`: agisce nel giro dopo. */
export interface Face { name: string; side: Side; next: boolean; art: CanvasImageSource; x: number; y: number }
const FACE = 20;

export interface Option<T> {
  label: string; detail: string; value: T; disabled?: string | undefined;
  /** Riga sotto al nome di una mossa: essenza, dadi e costo, e se conviene contro questo nemico. */
  tag?: { essence?: Essence | undefined; text: string; edge: 'forte' | 'debole' | undefined };
}

/** Menu a due colonne: frecce e A/B, oppure tocco diretto. */
export class ChoiceMenu {
  private finish: ((index: number | undefined) => void) | undefined;
  private options: Option<unknown>[] = [];
  private canCancel = false;
  private look: ((value: unknown) => void) | undefined;
  private index = 0;
  private details: HTMLElement[] = [];
  private buttons: HTMLElement[] = [];

  /** `look`: chiamata a ogni scelta evidenziata. `start`: da quale si parte. */
  ask<T>(options: Option<T>[], canCancel: boolean, look?: (value: T) => void, start = 0): Promise<T | undefined> {
    this.look = look as ((value: unknown) => void) | undefined;
    this.options = options;
    this.canCancel = canCancel;
    this.index = options[start] && !options[start].disabled ? start : Math.max(0, options.findIndex((option) => !option.disabled));
    // Le descrizioni stanno tutte nello stesso posto, una sola visibile: così il menu non cambia altezza e i tasti non scappano.
    this.details = options.map((option) => el('span', '', option.disabled ? `${option.disabled} ${option.detail}` : option.detail));
    const detail = el('p', 'detail');
    detail.append(...this.details);
    this.buttons = options.map((option, i) => {
      const button = el('button', option.disabled ? 'no' : '', option.label);
      if (option.tag) {
        const { essence, text, edge } = option.tag;
        const line = el('small', '');
        line.append(essence ? mark(`essence-${essence}`, text) : el('span', '', text), ...(edge ? [el('em', edge, edge === 'forte' ? 'Forte' : 'Debole')] : []));
        button.append(line);
      }
      button.tabIndex = -1;
      button.addEventListener('click', () => { this.index = i; this.refresh(); this.confirm(); });
      button.addEventListener('pointermove', (event) => { if (event.pointerType === 'mouse' && this.index !== i) { this.index = i; audio.play('cursore'); this.refresh(); } });
      return button;
    });
    const grid = el('div', 'grid');
    grid.append(...this.buttons);
    if (canCancel) {
      const back = el('button', 'back', 'Indietro');
      back.tabIndex = -1;
      back.addEventListener('click', () => this.cancel());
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
      if (next >= 0 && next < this.options.length) { this.index = next; audio.play('cursore'); this.refresh(); }
      // Oltre il bordo del menu scorre la scheda aperta sopra, se non ci sta tutta.
      else if (direction === 'up' || direction === 'down') page.scrollBy({ top: (direction === 'up' ? -0.5 : 0.5) * page.clientHeight, behavior: calm.matches ? 'auto' : 'smooth' });
    }
    // Dentro un menu anche Esc, e il pulsante Menu del telefono, tornano indietro.
    const cancel = controls.take('cancel'); const escape = controls.take('menu');
    if (controls.take('confirm')) this.confirm();
    else if ((cancel || escape) && this.canCancel) this.cancel();
  }
  destroy(): void { this.finish = undefined; menu.hidden = true; menu.replaceChildren(); }

  private refresh(): void {
    this.buttons.forEach((button, i) => button.classList.toggle('on', i === this.index));
    this.details.forEach((detail, i) => detail.classList.toggle('on', i === this.index));
    this.look?.(this.options[this.index]!.value);
  }
  private confirm(): void {
    const { disabled } = this.options[this.index]!;
    audio.play(disabled ? 'vietato' : 'conferma');
    if (!disabled) this.close(this.index);
  }
  private cancel(): void { audio.play('indietro'); this.close(undefined); }
  private close(chosen: number | undefined): void {
    const finish = this.finish;
    this.destroy();
    controls.flush();
    finish?.(chosen);
  }
}
