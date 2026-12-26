import type * as Phaser from 'phaser';
import type { BattleEvent, GroupAction, GroupView, ItemId, Seat, Side, View } from '../core/battle';
import { ITEMS, listed } from '../core/battle';
import { audio } from '../audio/player';
import { effectiveness, type Passive } from '../core/fighter';
import { Skirmish } from '../core/skirmish';
import { heroTexture } from '../art/fighters';
import { addTexture, Pix } from '../art/pixels';
import { symbol } from '../art/uiArt';
import type { FoeId } from '../data/creatures';
import { GROUPS, type GroupId } from '../data/gangs';
import type { HeroId } from '../data/heroes';
import { Auras } from '../fx/auras';
import { jolt } from '../fx/entrance';
import { MOVE_FX } from '../fx';
import { GROUND, HOME, Stage } from '../fx/stage';
import type { ChoiceMenu, Face, Option } from '../ui/battleUi';
import { hideDialog, showDialog } from '../ui/dialog';
import { BattleScene, TIME, type BattleData } from './BattleScene';

type Image = Phaser.GameObjects.Image;
type Spot = readonly [x: number, y: number];
/** Posti nello schieramento, i piedi. Per i nemici il primo è il capo, davanti a tutti. */
const PLACES: Record<Side, readonly Spot[]> = {
  hero: [[84, 117], [62, 90], [36, 119], [22, 93]],
  enemy: [[168, 117], [138, 89], [205, 91], [216, 120]],
};
/** Bandecus non ha gregari e occupa il posto di tutti. */
const LAIR: Spot = [178, 118];
/** Dov'è il viso nel disegno da battaglia: un quadrato di 20 pixel, dall'angolo in alto a sinistra. */
const FACES: Partial<Record<HeroId | FoeId, Spot>> = {
  esau: [24, 3], sigrid: [24, 3], ludo: [22, 13], axel: [25, 2],
  novizio: [23, 8], balestriere: [20, 7], avvelenatrice: [22, 7], zelota: [18, 8], spinello: [29, 28], radicante: [24, 16], sporone: [28, 22],
  cocciniglia: [24, 5], broumotto: [21, 3], gramigna: [22, 11],
  sgherro: [30, 14], corazzato: [25, 17], gozzo: [24, 8], bandecus: [74, 9],
};
/** Sotto ai piani del duello: schieramento, barre e il velo che lo mette in ombra. */
const LAYER = { ranks: 0.2, bars: 0.7, veil: 0.9, arrow: 9 };
const SHADE = 0.62;
const BAR_WIDTH = 24;
/** Millisecondi per entrare nel duello e uscirne. */
const STRIDE = 240;
/** Passo di chi attacca o si scansa restando in fila. */
const LEAP = 10;
/** I gregari contano meno: i loro turni scorrono più in fretta. Lo stesso per gli attacchi a più bersagli. */
const PACE = { full: 0.85, follower: 0.55 };

/** Un combattente nello schieramento, con la sua barra e i suoi stati. */
interface Rank { side: Side; index: number; spot: Spot; sprite: Image; back: Phaser.GameObjects.Rectangle; life: Phaser.GameObjects.Rectangle; shield: Image; auras: Auras; gone: boolean; blink?: Phaser.Tweens.Tween | undefined }

/**
 * Scontro di gruppo: le squadre sono schierate e ogni azione è un duello. I due coinvolti escono dallo
 * schieramento, gli altri vanno in ombra, e da lì in poi è tutto come in `BattleScene`.
 */
export class SkirmishScene extends BattleScene {
  declare protected battle: Skirmish;
  private ranks: Rank[] = [];
  private veil!: Phaser.GameObjects.Rectangle;
  private arrow!: Image;
  /** Chi è fuori dallo schieramento, adesso. */
  private pair: Record<Side, number> | undefined;
  private pace = PACE.full;
  /** Eroi presi di mira dall'attacco largo che si sta annunciando. */
  private struck: number[] = [];
  /** Ultimo bersaglio di ogni eroe: il menu riparte da lì. */
  private readonly aims = new Map<number, number>();
  /** Il riquadro di chi è di turno, e se sta accanto al menu. */
  private card!: HTMLElement;
  private choosing = false;

  constructor() { super('Skirmish'); }

  override create(data: BattleData): void {
    const group = GROUPS[data.foe as GroupId];
    this.battle = new Skirmish(data.session.party, group.foes(data.level), data.session.bag, data.rng, data.penalty, group);
    this.setUp(data, group.background);
    this.pace = PACE.full;
    this.aims.clear();
    this.struck = [];
    this.choosing = false;
    this.card = document.querySelector<HTMLElement>('#hud .card.hero')!;
    // Chiusa a metà di una mossa accelerata, la scena non deve restare veloce.
    this.events.once('shutdown', () => this.stage?.landed());
    addTexture(this, 'skirmish-shield', [symbol('guardia')]);
    addTexture(this, 'skirmish-arrow', [new Pix(13, 9).poly('#f2a541', [[1, 1], [11, 1], [6, 7]]).line('#fbe9a0', [[2, 1], [10, 1]]).outline()]);
    this.veil = this.add.rectangle(0, 0, 240, 160, 0x0b0818).setOrigin(0).setAlpha(0).setDepth(LAYER.veil);
    this.arrow = this.add.image(0, 0, 'skirmish-arrow').setDepth(LAYER.arrow).setVisible(false);
    this.tweens.add({ targets: this.arrow, originY: 0.9, duration: 260, yoyo: true, repeat: -1 });
    this.ranks = (['hero', 'enemy'] as const).flatMap((side) => (side === 'hero' ? this.battle.party : this.battle.foes).map((_, index) => this.enlist(side, index)));
    // Il sipario si apre su questi due.
    this.pair = { hero: this.battle.active, enemy: 0 };
    const view = this.battle.view();
    this.refresh(view);
    this.hud.aside(true);
    for (const rank of this.ranks) if (this.fights(rank)) rank.sprite.setVisible(false); else if (data.entrance) rank.sprite.x += rank.side === 'hero' ? -130 : 130;
    const { intro } = this.battle.boss;
    void this.enter(data.entrance).then(() => { void this.muster(); return this.run(intro); });
  }

  private enlist(side: Side, index: number): Rank {
    const spot = side === 'enemy' && this.battle.foes[index]!.trait === 'dragon' ? LAIR : PLACES[side][index]!;
    const [x, y] = spot;
    // Chi sta più in basso copre gli altri.
    const depth = LAYER.ranks + y / 1000;
    const sprite = this.add.image(x, y, side === 'hero' ? heroTexture('fight', this.battle.party[index]!) : `fight-${this.battle.foes[index]!.id}`).setOrigin(0.5, 1).setFlipX(side === 'enemy').setDepth(depth);
    // La fila dietro ha la barra sopra la testa, o finirebbe in faccia a chi sta davanti.
    const barY = y < 100 ? y - 66 : y + 4;
    const bar = (width: number, height: number, color: number, step: number) => this.add.rectangle(x - width / 2, barY - height / 2, width, height, color).setOrigin(0).setDepth(LAYER.bars + step);
    return {
      side, index, spot, sprite, back: bar(BAR_WIDTH + 2, 5, 0x140e20, 0), life: bar(BAR_WIDTH, 3, 0xffffff, 0.01), gone: false,
      shield: this.add.image(x + (side === 'hero' ? 1 : -1) * 18, y - 8, 'skirmish-shield').setDepth(LAYER.bars + 0.02).setVisible(false),
      auras: new Auras(this, sprite, side === 'hero' ? 1 : -1, false, { x, y, depth }),
    };
  }
  private fights({ side, index }: Seat): boolean { return this.pair?.[side] === index; }
  private rank(side: Side, index: number): Rank { return this.ranks.find((rank) => rank.side === side && rank.index === index)!; }

  override update(time: number, delta: number): void {
    super.update(time, delta);
    // Il telefono può girarsi a menu aperto.
    if (this.choosing) this.placeCard();
    for (const { auras } of this.ranks) auras.update(delta);
  }
  protected override wait(ms: number): Promise<void> { return super.wait(ms * this.pace); }

  /** Arrivano tutti gli altri, e i due del sipario prendono posto. */
  private async muster(): Promise<void> {
    for (const { sprite, spot } of this.ranks) if (sprite.x !== spot[0]) this.tweens.add({ targets: sprite, x: spot[0], duration: 520, ease: 'Quad.easeOut' });
    await this.fallIn();
  }

  protected override async run(intro: string): Promise<void> {
    showDialog(`${this.battle.boss.name}, livello ${this.battle.boss.level}`, intro);
    await this.wait(2100);
    await this.remember();
    await this.tell(this.battle.start());
    while (this.battle.phase === 'choose') await this.tell(this.battle.actInGroup(await this.pick()));
    this.leave();
  }
  private async tell(events: BattleEvent[]): Promise<void> {
    for (const [i, event] of events.entries()) {
      this.struck = event.type === 'text' && event.spread && event.by === 'enemy' ? this.struckBy(events.slice(i + 1)) : [];
      await this.play(event, events[i + 1]);
    }
  }
  /** Chi è colpito dall'attacco largo appena annunciato: lo dicono i tiri e i danni che seguono. */
  private struckBy(after: BattleEvent[]): number[] {
    const struck = new Set<number>();
    for (const event of after) {
      if (!event.spread || (event.type === 'text' && event.by === 'enemy')) break;
      if (event.type !== 'text') struck.add(event.view.active);
    }
    return [...struck];
  }

  // --- Scelte ---

  private async pick(): Promise<GroupAction> {
    this.clearStage();
    this.hud.clearDie();
    await this.fallIn();
    const view = this.battle.view();
    this.refresh(view);
    // Nello schieramento `refresh` non tocca le schede: quella di chi sceglie si riempie qui.
    this.hud.update(view);
    this.choosing = true;
    hideDialog();
    const { hero, active } = this.battle;
    const mine = () => this.point('hero', active);
    try {
      for (;;) {
        mine();
        const guard: GroupAction = { type: 'guard' };
        const kind = await this.choose([
          { label: 'Mossa', detail: `Cosa fa ${hero.name}?`, value: 'move' },
          { label: 'Oggetto', detail: 'Per sé o per un compagno.', value: 'item' },
          { label: 'Difendi', detail: '+2 Difesa fino al prossimo turno, -1 Fatica.', value: 'guard', disabled: this.battle.refusalInGroup(guard) },
        ], false);
        if (kind === 'guard') return guard;
        const action = kind === 'move' ? await this.pickMove() : await this.pickItem();
        if (action) return action;
      }
    } finally {
      this.arrow.setVisible(false);
      this.stowCard();
    }
  }

  private choose<T>(...args: Parameters<typeof ChoiceMenu.prototype.ask<T>>): Promise<T | undefined> {
    const answer = this.menu.ask<T>(...args);
    // Ogni domanda rifà il menu da capo.
    this.placeCard();
    return answer;
  }
  /** Con spazio sopra il quadro il riquadro sta dove sta nei duelli; altrimenti lì coprirebbe barre e freccia, e passa nel menu. */
  private placeCard(): void {
    const roomy = document.querySelector('#stage')!.classList.contains('roomy');
    const home = document.querySelector<HTMLElement>(roomy ? '#hud' : '#menu')!;
    if (this.card.parentElement !== home) home.prepend(this.card);
    this.card.classList.remove('aside');
  }
  private stowCard(): void {
    this.choosing = false;
    this.card.classList.add('aside');
    document.querySelector('#hud')!.prepend(this.card);
  }

  private async pickMove(): Promise<GroupAction | undefined> {
    const { hero, active } = this.battle;
    let start = 0;
    for (;;) {
      this.point('hero', active);
      const index = await this.choose(hero.moves.map((move, value): Option<number> => ({
        label: move.name, detail: `${move.note}${move.splash ? ' Scotta anche gli altri nemici.' : ''}`, value, disabled: this.battle.refusalInGroup({ type: 'move', index: value }),
        tag: { essence: move.essence, text: `${move.dice ? `${move.dice[0]}d${move.dice[1]} · ` : ''}${move.cost ? `Fatica +${move.cost}` : 'Gratis'}`, edge: undefined },
      })), true, undefined, start);
      if (index === undefined) return undefined;
      const move = hero.moves[index]!;
      if (!move.dice) return { type: 'move', index, target: 0 };
      start = index;
      const { foes } = this.battle.view().group!;
      const standing = foes.map((foe, target) => ({ foe, target })).filter(({ foe }) => foe.hp > 0);
      const last = standing.findIndex((entry) => entry.target === this.aims.get(active));
      const target = await this.choose(standing.map(({ foe, target: value }): Option<number> => {
        const factor = effectiveness(move.essence, foe.essence);
        return { label: foe.name, value, detail: [foe.defense === undefined ? '' : `Difesa ${foe.defense}.`, foe.note && `${foe.note}.`].filter((part) => part).join(' ') || `${move.name} contro ${foe.name}.`,
          tag: { essence: foe.essence, text: `PF ${foe.hp}/${foe.maxHp}`, edge: factor > 1 ? 'forte' : factor < 1 ? 'debole' : undefined } };
      }), true, (value) => this.point('enemy', value), Math.max(0, last));
      if (target === undefined) continue;
      this.aims.set(active, target);
      return { type: 'move', index, target };
    }
  }

  private async pickItem(): Promise<GroupAction | undefined> {
    const { party, bag, active } = this.battle;
    // Per sapere se un oggetto serve si prova su chi ne avrebbe bisogno.
    const sample = (item: ItemId) => (ITEMS[item].on === 'fallen' ? Math.max(0, party.findIndex(({ hp }) => hp <= 0)) : active);
    for (;;) {
      this.point('hero', active);
      const item = await this.choose<ItemId | (GroupAction & { type: 'brew' })>([...listed(bag).map((value): Option<ItemId> => ({ label: `${ITEMS[value].name} ×${bag.items[value]}`, detail: ITEMS[value].note, value, disabled: this.battle.refusalInGroup({ type: 'item', item: value, target: sample(value) }) })), ...this.brews()], true);
      if (!item) return undefined;
      if (typeof item === 'object') return item;
      if (ITEMS[item].on === 'foes') return { type: 'item', item, target: active };
      const target = await this.choose(party.map((hero, value): Option<number> => ({ label: hero.name, value, detail: `PF ${hero.hp}/${hero.maxHp} · Fatica ${hero.fatigue}/${hero.maxFatigue}`, disabled: this.battle.refusalInGroup({ type: 'item', item, target: value }) })),
        true, (value) => this.point('hero', value), active);
      if (target !== undefined) return { type: 'item', item, target };
    }
  }

  /** La freccia sopra la testa di chi agisce o di chi si sta per scegliere. */
  private point(side: Side, index: number): void {
    const { spot: [x, y], sprite } = this.rank(side, index);
    const [faceX, faceY] = this.faceOf(side, index);
    const ahead = faceX + 10 - sprite.width / 2;
    this.arrow.setPosition(x + (side === 'hero' ? ahead : -ahead), Math.max(24, y - sprite.height + faceY)).setVisible(true);
  }
  private faceOf(side: Side, index: number): Spot { return FACES[(side === 'hero' ? this.battle.party : this.battle.foes)[index]!.id] ?? [22, 5]; }

  // --- Schieramento e duello ---

  protected override refresh(view: View, passive?: Passive): void {
    const group = view.group!;
    if (this.pair && this.pair.hero === view.active && this.pair.enemy === group.foe) super.refresh(view, passive);
    else this.seen = view;
    this.drawRanks(group);
    this.line(group);
  }

  /** Disegni, barre e stati dello schieramento. */
  private drawRanks(group: GroupView): void {
    for (const rank of this.ranks) {
      const { side, index, sprite, back, life, shield, auras } = rank;
      const view = (side === 'hero' ? group.heroes : group.foes)[index]!;
      const out = this.fights(rank);
      const standing = view.hp > 0;
      // Rialzato con i sali.
      if (standing && side === 'hero' && rank.gone) { this.tweens.killTweensOf(sprite); rank.gone = false; }
      if (side === 'enemy') { const { id, look } = group.foes[index]!; sprite.setTexture(`fight-${id}${look ? `-${look}` : ''}`); }
      const share = view.hp / view.maxHp;
      life.setSize(standing ? Math.max(1, Math.round(share * BAR_WIDTH)) : 0, 3).setFillStyle(share > 0.75 ? 0x6fa83a : share > 0.5 ? 0xa8a83a : share > 0.35 ? 0xdc9c34 : share > 0.2 ? 0xd9682c : 0xb8322f);
      for (const part of [back, life]) part.setVisible(standing && !out && !rank.gone);
      shield.setVisible(standing && !out && side === 'hero' && group.heroes[index]!.guarding);
      if (out || !standing) auras.clear(); else auras.sync(view);
      if (!out && !rank.gone) {
        rank.blink?.stop();
        rank.blink = undefined;
        if (standing) sprite.setAlpha(view.hidden ? 0.6 : 1).setAngle(0);
        else this.drop(rank);
      }
    }
  }
  /** Chi è caduto: un eroe resta a terra, un gregario sparisce. */
  private drop(rank: Rank): void {
    rank.gone = true;
    this.tweens.add({ targets: rank.sprite, duration: 300, ease: 'Quad.easeIn', ...(rank.side === 'hero' ? { angle: -84, alpha: 0.45 } : { angle: 84, alpha: 0 }) });
  }

  /** Chi agisce, chi manca in questo giro e poi chi apre il prossimo. */
  private line(group: GroupView): void {
    const alive = ({ side, index }: Seat) => (side === 'hero' ? group.heroes : group.foes)[index]!.hp > 0;
    const total = this.battle.order.filter(alive).length;
    const now = group.queue.filter(alive);
    const seats = [...now.map((seat) => ({ seat, next: false })), ...this.battle.order.filter(alive).map((seat) => ({ seat, next: group.round > 0 }))].slice(0, total);
    this.hud.order(seats.map(({ seat: { side, index }, next }): Face => {
      const [x, y] = this.faceOf(side, index);
      const { id, name } = (side === 'hero' ? this.battle.party : this.battle.foes)[index]!;
      const key = side === 'hero' ? heroTexture('fight', this.battle.party[index]!) : `fight-${id}`;
      return { name, side, next, x, y, art: this.textures.get(key).getSourceImage() as HTMLCanvasElement };
    }));
  }

  private shade(alpha: number): void { this.tweens.add({ targets: this.veil, alpha, duration: STRIDE }); }
  private rest(ms: number): Promise<void> { return new Promise((done) => { this.time.delayedCall(ms, done); }); }

  /** Rimette al suo posto chi stava duellando da quella parte. */
  private sendBack(side: Side): void {
    const rank = this.rank(side, this.pair![side]);
    const body = this.sprite(side);
    this.walks[side]?.stop();
    this.blinks[side]?.stop();
    this.auras[side].clear();
    body.setVisible(false);
    rank.sprite.setVisible(true).setPosition(body.x, body.y);
    if (this.fallen[side]) {
      // È già caduto durante il duello: non cade due volte.
      rank.gone = true;
      rank.sprite.setAngle(body.angle).setAlpha(side === 'hero' ? 0.45 : 0);
    }
    this.fallen[side] = false;
    this.tweens.add({ targets: rank.sprite, x: rank.spot[0], y: rank.spot[1], duration: STRIDE, ease: 'Sine.easeInOut' });
  }

  /** Tutti in riga: si vede il campo intero. */
  private async fallIn(): Promise<void> {
    if (!this.pair) return;
    this.clearStage();
    this.hud.clearDie();
    this.hud.aside(true);
    this.hud.brief(false);
    this.shade(0);
    this.sendBack('hero');
    this.sendBack('enemy');
    this.pair = undefined;
    this.drawRanks(this.seen.group!);
    await this.rest(STRIDE);
  }

  /** Escono dallo schieramento i due di `view`. Chi era già fuori resta dov'è. */
  private async faceOff(view: View): Promise<void> {
    const next: Record<Side, number> = { hero: view.active, enemy: view.group!.foe };
    const before = this.pair;
    this.clearStage();
    this.hud.clearDie();
    const arriving = (['hero', 'enemy'] as const).filter((side) => before?.[side] !== next[side]);
    if (before) for (const side of arriving) this.sendBack(side);
    this.pair = next;
    for (const side of arriving) {
      const { sprite, spot: [x, y] } = this.rank(side, next[side]);
      const rank = this.rank(side, next[side]);
      rank.blink?.stop();
      rank.blink = undefined;
      sprite.setVisible(false);
      this.sprite(side).setTexture(sprite.texture.key).setPosition(x, y).setAngle(0).setScale(1).setAlpha(1).setFlipX(side === 'enemy').setVisible(true);
      this.tweens.add({ targets: this.sprite(side), x: HOME[side], y: GROUND, duration: STRIDE, ease: 'Sine.easeInOut' });
    }
    this.hud.brief(true);
    this.shade(SHADE);
    hideDialog();
    // `settle` rimette i piedi a terra: prima devono essere arrivati.
    await this.rest(STRIDE + 20);
    this.refresh(view);
    this.hud.aside(false);
  }

  protected override async play(event: BattleEvent, next: BattleEvent | undefined): Promise<void> {
    const { active, group } = event.view;
    const seat = group!.queue[0];
    this.pace = event.spread || (seat?.side === 'enemy' && this.battle.foes[seat.index] !== this.battle.boss) ? PACE.follower : PACE.full;
    const acts = !event.spread && (event.type === 'roll' || (event.type === 'text' && !!event.by) || (event.type === 'damage' && !!event.roll));
    // Bandecus chiude il libro: si guarda tutto il campo.
    const offends = this.battle.boss.trait === 'dragon' && !this.seen.group!.foes[0]!.look && group!.foes[0]!.look === 'offeso';
    const facing = !offends && !event.spread && this.pair && this.pair.hero === active && this.pair.enemy === group!.foe;
    if (acts && !facing) await this.faceOff(event.view);
    if (acts || (facing && !(event.type === 'text' && event.rout))) { await super.play(event, next); return; }
    // Riguarda qualcun altro, o tutti: si torna alla vista d'insieme.
    await this.fallIn();
    if (event.type === 'roll') { await this.castAt(event); return; }
    this.hud.clearDie();
    const wide = event.type === 'text' && this.struck.length && event.move && MOVE_FX[event.move] ? event.move : undefined;
    if (event.type === 'text' && event.spread && event.by && !wide) this.lunge(event.by, event.by === 'hero' ? active : group!.foe, LEAP);
    if (event.type === 'damage' && event.roll) {
      this.hud.castFrom(event.side === 'hero' ? 'enemy' : 'hero');
      this.hud.showDamage(event.roll);
      this.hud.landDamage(event.roll, event.amount);
      if (event.roll.crit) jolt(this.cameras.main, 200, 0.012);
    }
    showDialog('', event.text);
    this.hear(event);
    if (offends) await this.onField('Chiude il Libro', [], group!);
    this.refresh(event.view);
    if (wide) await this.onField(wide, this.struck, group!);
    if (event.type === 'damage') {
      const rank = this.rank(event.side, event.side === 'hero' ? active : group!.foe);
      const [x, y] = rank.spot;
      if (event.view[event.side].hp > 0) this.blink(rank);
      this.hud.pop(event.amount, x, event.roll?.crit ?? false, y - GROUND);
    }
    if (event.type === 'text' && event.rout) this.rout();
    await this.wait(event.type === 'damage' ? TIME.impact : TIME.read);
    // Il buio del soffio e gli avanzi non restano sotto ai dadi che seguono.
    if (wide || offends) this.clearStage();
  }

  /** Una mossa di Bandecus nella vista d'insieme: dal suo posto a quello di ogni bersaglio. */
  private async onField(move: string, struck: readonly number[], group: GroupView): Promise<void> {
    this.clearStage();
    const boss = this.rank('enemy', 0);
    const marks = struck.map((index) => this.rank('hero', index));
    const [x, y] = boss.spot;
    this.stage = new Stage(this, 'enemy', boss.sprite, (marks[0] ?? boss).sprite, 'hit', {
      den: { x, y },
      feet: marks.map(({ index, spot: [fx, fy] }) => ({ x: fx, y: fy, sheltered: group.heroes[index]!.guarding || group.heroes[index]!.hidden })),
    });
    this.cue(move);
    await MOVE_FX[move]!.play(this.stage);
    this.stage.landed();
  }
  /** Chi ha usato una mossa restando in fila torna al suo posto, anche se la si interrompe. */
  protected override clearStage(): void {
    const rank = this.ranks.find(({ sprite }) => sprite === this.stage?.user);
    super.clearStage();
    if (rank && !rank.gone) rank.sprite.setPosition(...rank.spot).setAngle(0).setScale(1);
  }

  /** Il d20 di un attacco a più bersagli: la freccia dice contro chi. */
  private async castAt(event: Extract<BattleEvent, { type: 'roll' }>): Promise<void> {
    const { active } = event.view;
    this.hud.clearDie();
    this.point('hero', active);
    this.hud.castFrom(event.side);
    audio.play('dado');
    await this.rolling(TIME.d20, () => this.hud.spin());
    this.landed(event.outcome);
    this.hud.land(event);
    showDialog('', event.text);
    if (event.outcome === 'miss') { audio.play('mancato'); this.lunge('hero', active, -LEAP); }
    await this.wait(TIME.landed);
    this.arrow.setVisible(false);
  }
  /** Un passo avanti, o indietro se `by` è negativo, e ritorno al proprio posto. */
  private lunge(side: Side, index: number, by: number): void {
    const { sprite, spot: [x] } = this.rank(side, index);
    this.tweens.add({ targets: sprite, x: { from: x, to: x + (side === 'hero' ? by : -by) }, duration: 110, yoyo: true });
  }

  /** Lampeggia restando in fila. Fermato a metà lascerebbe il disegno sbiadito: l'opacità la rimette chi lo ferma o la fine. */
  private blink(rank: Rank): void {
    rank.blink?.stop();
    const { sprite } = rank;
    const { alpha } = sprite;
    rank.blink = this.tweens.add({ targets: sprite, alpha: 0.2, duration: 70, yoyo: true, repeat: 2, onComplete: () => { sprite.setAlpha(alpha); rank.blink = undefined; } });
  }

  /** Il capo è caduto: chi resta si volta e scappa. */
  private rout(): void {
    for (const rank of this.ranks) if (rank.side === 'enemy' && !rank.gone) {
      rank.gone = true;
      rank.auras.clear();
      for (const part of [rank.back, rank.life]) part.setVisible(false);
      this.tweens.add({ targets: rank.sprite.setFlipX(false), x: 290, duration: 700 + rank.index * 90, ease: 'Quad.easeIn' });
    }
  }
}
