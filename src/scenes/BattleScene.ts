import * as Phaser from 'phaser';
import { Battle, ITEMS, listed, type Action, type BattleEvent, type DamageRoll, type EnemyView, type ItemId, type Outcome, type Phase, type Side, type View } from '../core/battle';
import { eventJingle, eventSounds, fallen } from '../audio/cues';
import { audio } from '../audio/player';
import { MOVE_CUES } from '../audio/sounds/moves';
import { BREW_IDS, BREWS } from '../core/brews';
import { effectiveness, type Passive } from '../core/fighter';
import type { Rng } from '../core/rng';
import type { Session } from '../core/session';
import { heroTexture } from '../art/fighters';
import { walkerFrame } from '../art/walkers';
import { VIGILS } from '../data/campfire';
import { createFoe, type FoeId } from '../data/creatures';
import { PASSIVES } from '../data/heroCombat';
import type { GroupId } from '../data/gangs';
import type { HeroId } from '../data/heroes';
import { Auras } from '../fx/auras';
import { MOVE_FX } from '../fx';
import { DEPTH, GROUND, HOME, Stage, type Result } from '../fx/stage';
import { controls } from '../input/controls';
import { jolt, openOn, plain, type Entrance } from '../fx/entrance';
import { BattleHud, ChoiceMenu, type Option } from '../ui/battleUi';
import { hideDialog, showDialog } from '../ui/dialog';

export interface BattleData { session: Session; /** In `SkirmishScene` è un gruppo. */ foe: FoeId | GroupId; level: number; rng: Rng; penalty: number; hint?: string | undefined; entrance?: Entrance | undefined; /** Chi ha vegliato all'ultimo falò. */ boon?: HeroId | undefined; surprise?: boolean | undefined; /** Bandecus comincia offeso. */ angry?: boolean | undefined }
/** Chi usa una mossa fa un passo avanti; lo scatto serve alle mosse senza un'animazione propria. */
const STEP = 10;
const LUNGE = 22;
const DODGE = 14;
/** Durate in millisecondi, senza contare l'animazione della mossa. */
export const TIME = { announce: 500, d20: 900, sum: 450, landed: 750, absorb: 280, lift: 350, dice: 600, diceLanded: 900, lunge: 90, impact: 750, missed: 600, read: 1000 };

/** Dalla battaglia al nero. */
const LEAVE_MS = 300;

export class BattleScene extends Phaser.Scene {
  protected battle!: Battle;
  protected hud!: BattleHud;
  protected menu!: ChoiceMenu;
  protected hero!: Phaser.GameObjects.Image;
  protected enemy!: Phaser.GameObjects.Image;
  private bench: Phaser.GameObjects.Image[] = [];
  private pause: { left: number; done: () => void } | undefined;
  private spin: (() => void) | undefined;
  protected stage: Stage | undefined;
  /** Situazione mostrata adesso: la battaglia ha già risolto tutto il turno. */
  protected seen!: View;
  /** L'ultima situazione di cui si sono sentiti i suoni, e se si è già sentito com'è finita. */
  private heard!: View;
  private over = false;
  protected auras!: Record<Side, Auras>;
  /** Mossa annunciata e, dopo il d20, com'è andata. */
  protected current: { side: Side; move: string; outcome?: Outcome } | undefined;
  // Premendo A i tempi si accorciano: ogni movimento nuovo ferma quello prima dello stesso combattente.
  protected walks: Partial<Record<Side, Phaser.Tweens.Tween>> = {};
  protected blinks: Partial<Record<Side, Phaser.Tweens.Tween>> = {};
  protected fallen: Partial<Record<Side, boolean>> = {};

  constructor(key = 'Battle') { super(key); }

  create(data: BattleData): void {
    const foe = createFoe(data.foe as FoeId, data.level);
    this.battle = new Battle(data.session.party, foe, data.session.bag, data.rng, data.penalty);
    this.setUp(data);
    this.bench = this.battle.party.map((hero, i) => this.add.image(10 + i * 13, GROUND - 14 + (i % 2) * 4, heroTexture('walk', hero), walkerFrame('right', 0)).setOrigin(0.5, 1).setDepth(DEPTH.bench));
    this.refresh(this.battle.view());
    this.showHeroes(this.battle.active);
    void this.enter(data.entrance).then(() => this.run(foe.intro, data.hint));
  }

  /** Campo, i due che combattono e interfaccia. La battaglia esiste già. */
  protected setUp(data: BattleData, background = 'battle-bg'): void {
    if (data.boon) this.battle.bless(data.boon);
    if (data.angry) this.battle.provoke();
    if (data.surprise) this.battle.enemy.surprised = true;
    this.pause = undefined;
    this.spin = undefined;
    this.stage = undefined;
    this.current = undefined;
    this.walks = {};
    this.blinks = {};
    this.fallen = {};
    this.heard = this.battle.view();
    this.over = false;

    this.add.image(0, 0, this.textures.exists(background) ? background : 'battle-bg').setOrigin(0);
    this.hero = this.add.image(HOME.hero, GROUND, heroTexture('fight', this.battle.hero)).setOrigin(0.5, 1).setDepth(DEPTH.fighter);
    this.enemy = this.add.image(HOME.enemy, GROUND, `fight-${this.battle.enemy.id}`).setOrigin(0.5, 1).setFlipX(true).setDepth(DEPTH.fighter);
    this.auras = { hero: new Auras(this, this.hero, 1, data.foe === 'ragno'), enemy: new Auras(this, this.enemy, -1) };

    this.hud = new BattleHud();
    this.menu = new ChoiceMenu();
    controls.flush();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { this.hud.destroy(); this.menu.destroy(); hideDialog(); });
  }

  override update(_time: number, delta: number): void {
    this.spin?.();
    this.menu.update();
    controls.take('menu');
    this.auras.hero.update(delta);
    this.auras.enemy.update(delta);
    if (this.pause) {
      this.pause.left -= delta;
      if (this.pause.left <= 0 || controls.take('confirm')) {
        const { done } = this.pause;
        this.pause = undefined;
        done();
      }
    } else if (this.stage && controls.take('confirm')) this.stage.hurry();
  }

  protected wait(ms: number): Promise<void> { return new Promise((done) => { this.pause = { left: ms, done }; }); }

  /** Si apre il sipario chiuso sulla mappa; le schede arrivano alla fine. */
  protected async enter(entrance: Entrance | undefined): Promise<void> {
    if (!entrance) return;
    this.hud.aside(true);
    await openOn(this, entrance, this.hero, this.enemy);
    this.hud.aside(false);
    controls.flush();
  }

  protected async run(intro: string, hint?: string): Promise<void> {
    showDialog(`${this.battle.enemy.name}, livello ${this.battle.enemy.level}`, intro);
    await this.wait(1800);
    await this.remember();
    if (hint) { showDialog('Consiglio', hint); await this.wait(6000); }
    while (this.battle.phase === 'choose' || this.battle.phase === 'replace') {
      const action = await this.chooseAction();
      const events = this.battle.act(action);
      for (const [i, event] of events.entries()) await this.play(event, events[i + 1]);
      this.refresh(this.battle.view());
    }
    await this.leave();
  }
  /** Il Cantastorie ricorda la veglia, o il suo vantaggio sembra un errore. */
  protected async remember(): Promise<void> {
    const keeper = this.battle.recall();
    if (keeper) { showDialog('Cantastorie', VIGILS[keeper].opening); await this.wait(3000); }
  }
  /** Si va al nero, e la mappa riparte da lì. A accorcia. */
  protected async leave(): Promise<void> {
    const result: Phase = this.battle.phase;
    if (result === 'fled') audio.play('fuga');
    if (!plain()) {
      hideDialog();
      this.hud.aside(true);
      this.hud.order([]);
      controls.flush();
      this.cameras.main.fadeOut(LEAVE_MS, 0, 0, 0);
      await this.wait(LEAVE_MS);
    }
    this.scene.stop();
    this.scene.wake('Map', { result });
  }

  private async chooseAction(): Promise<Action> {
    hideDialog();
    this.clearStage();
    this.stepBack();
    this.hud.clearDie();
    if (this.battle.phase === 'replace') return (await this.menu.ask(this.switches(), false))!;
    for (;;) {
      const flee: Action = { type: 'flee' };
      const kind = await this.menu.ask([
        { label: 'Mossa', detail: `Cosa fa ${this.battle.hero.name}?`, value: 'move' },
        { label: 'Oggetto', detail: 'Usa qualcosa dalla borsa.', value: 'item' },
        { label: 'Cambio', detail: 'Manda avanti un altro eroe.', value: 'switch',
          disabled: this.battle.hero.status?.kind === 'avvinghiato' ? 'Avvinghiato: niente cambio.' : undefined },
        { label: 'Fuga', detail: this.battle.enemy.noFlee ? '' : 'Prova: d20 + Velocità.', value: 'flee', disabled: this.battle.refusal(flee) },
      ], false);
      if (kind === 'flee') return flee;
      const options = kind === 'move' ? this.moves() : kind === 'item' ? this.items() : this.switches();
      const action = await this.menu.ask(options, true);
      if (action?.type === 'item' && ITEMS[action.item].on === 'fallen') {
        const raised = await this.menu.ask(this.fallenHeroes(action.item), true);
        if (raised) return raised;
      } else if (action) return action;
    }
  }

  private option(label: string, detail: string, value: Action): Option<Action> {
    return { label, detail, value, disabled: this.battle.refusal(value) };
  }
  private moves(): Option<Action>[] {
    return this.battle.hero.moves.map((move, index) => {
      const factor = move.dice ? effectiveness(move.essence, this.battle.enemy.essence) : 1;
      return { ...this.option(move.name, move.note, { type: 'move', index }),
        tag: { essence: move.essence!, text: `${move.dice ? `${move.dice[0]}d${move.dice[1]} · ` : ''}${move.cost ? `Fatica +${move.cost}` : 'Gratis'}`,
          edge: factor > 1 ? 'forte' : factor < 1 ? 'debole' : undefined } };
    });
  }
  private items(): Option<Action>[] {
    const { bag } = this.battle;
    return [...listed(bag).map((item) => this.option(`${ITEMS[item].name} ×${bag.items[item]}`, ITEMS[item].note, { type: 'item', item })), ...this.brews()];
  }
  private fallenHeroes(item: ItemId): Option<Action>[] {
    return this.battle.party.map((hero, target) => this.option(hero.name, ITEMS[item].note, { type: 'item', item, target }));
  }
  /** Solo quelle che si hanno: sono rare. */
  protected brews(): Option<Action & { type: 'brew' }>[] {
    const { brews } = this.battle.bag;
    return BREW_IDS.filter((brew) => brews?.[brew]).map((brew) => {
      const value = { type: 'brew' as const, brew };
      return { label: `${BREWS[brew].name} ×${brews![brew]}`, detail: `${BREWS[brew].note} Non spende il turno.`, value, disabled: this.battle.refusal(value) };
    });
  }
  private switches(): Option<Action>[] {
    return this.battle.party.map((hero, index) => this.option(hero.name, `PF ${hero.hp}/${hero.maxHp} · Fatica ${hero.fatigue}/${hero.maxFatigue}${hero.passive ? ` · ${PASSIVES[hero.passive].name}` : ''}`, { type: 'switch', index }));
  }

  private showHeroes(active: number): void {
    this.blinks.hero?.stop();
    this.fallen.hero = false;
    this.hero.setTexture(heroTexture('fight', this.battle.party[active]!));
    this.settle('hero');
    this.bench.forEach((sprite, i) => sprite.setVisible(i !== active));
  }

  /** Madama Cocciniglia cambia abito, Bandecus si offende. */
  private showEnemy({ id, look }: EnemyView): void {
    const key = `fight-${id}${look ? `-${look}` : ''}`;
    if (this.enemy.texture.key !== key) this.enemy.setTexture(key);
  }

  /** I suoni di un evento, quando compare a schermo. */
  protected hear(event: BattleEvent): void {
    for (const sound of eventSounds(event, this.heard)) audio.play(sound);
    this.heard = event.view;
    const jingle = eventJingle(event);
    if (jingle) audio.jingle(jingle);
    const { phase } = this.battle;
    // La battaglia è già risolta: la fanfara aspetta che cada l'ultimo, o che i gregari scappino.
    if (this.over || !(phase === 'won' ? fallen(event.view, 'enemy') || (event.type === 'text' && event.rout) : phase === 'lost' && fallen(event.view, 'hero'))) return;
    this.over = true;
    audio.music();
    audio.jingle(phase === 'won' ? 'vittoria' : 'sconfitta');
  }
  protected landed(outcome: Outcome): void { audio.play(outcome === 'crit' ? 'critico' : outcome === 'fumble' ? 'fallimento' : 'dado-fermo'); }
  /** I suoni di una mossa seguono i suoi movimenti: se si accelera, accelerano anche loro. */
  protected cue(move: string): void { for (const [ms, sound] of MOVE_CUES[move] ?? []) this.time.delayedCall(ms, () => audio.play(sound)); }

  /** Fa passare il tempo con i numeri che scorrono. */
  protected async rolling(ms: number, spin: () => void): Promise<void> {
    this.spin = spin;
    await this.wait(ms);
    this.spin = undefined;
  }

  protected refresh(view: View, passive?: Passive): void {
    this.hud.update(view, passive);
    this.showEnemy(view.enemy);
    this.auras.hero.sync(view.hero);
    this.auras.enemy.sync(view.enemy);
    // Chi si rialza in panchina non resta sbiadito.
    this.bench.forEach((sprite, i) => sprite.setAlpha(this.battle.party[i]!.hp > 0 ? 0.8 : 0.3));
    this.seen = view;
    if (!this.stage) { this.settle('hero'); this.settle('enemy'); }
  }

  protected async play(event: BattleEvent, next: BattleEvent | undefined): Promise<void> {
    if (event.type === 'roll') {
      this.hud.clearDie();
      this.hud.castFrom(event.side);
      audio.play('dado');
      await this.rolling(TIME.d20, () => this.hud.spin());
      this.landed(event.outcome);
      this.hud.land({ ...event, target: event.side === 'enemy' || event.view.enemy.defense !== undefined ? event.target : undefined });
      // Prima il numero sul dado, poi il conto, poi l'esito.
      await this.wait(TIME.sum);
      showDialog('', event.text);
      if (next?.type === 'damage' && next.roll) {
        if (this.current) this.current.outcome = event.outcome;
        await this.wait(TIME.landed);
        this.hud.absorb();
        await this.wait(TIME.absorb);
        this.hud.lift(event);
        await this.wait(TIME.lift);
        return;
      }
      // La fuga tira un d20 ma non è una mossa.
      const missed = this.current?.side === event.side && (event.outcome === 'miss' || event.outcome === 'fumble');
      if (missed) { await this.wait(TIME.landed); await this.perform(event.outcome as Result); }
      await this.wait(missed && event.outcome === 'miss' ? TIME.missed : TIME.read);
      return;
    }
    if (event.type === 'damage' && event.roll) await this.strike(event.side, event.roll, event.amount);
    else { this.hud.clearDie(); this.clearStage(); }
    this.stepBack();
    if (event.type === 'text') {
      this.current = event.by && event.move ? { side: event.by, move: event.move } : undefined;
      if (event.by) this.move(event.by, STEP, 120);
    }
    showDialog('', event.text);
    this.hear(event);
    this.refresh(event.view, 'passive' in event ? event.passive : undefined);
    if (event.type === 'switch') this.showHeroes(event.view.active);
    if (event.type === 'damage') this.impact(event);
    await this.wait(event.type === 'text' && event.by ? TIME.announce : event.type === 'damage' ? TIME.impact : TIME.read);
    // Mossa che non attacca: niente dadi, si vede subito.
    if (event.type === 'text' && event.by && next?.type !== 'roll' && !(next?.type === 'damage' && next.roll)) await this.perform('support');
  }

  /** Dadi danno di chi attacca, poi l'animazione della mossa: finisce nel momento del contatto. */
  private async strike(side: Side, roll: DamageRoll, amount: number): Promise<void> {
    const by: Side = side === 'hero' ? 'enemy' : 'hero';
    this.hud.castFrom(by);
    this.hud.showDamage(roll);
    audio.play('dadi-danno');
    await this.rolling(TIME.dice, () => this.hud.spinDamage());
    this.hud.landDamage(roll, amount);
    await this.wait(TIME.diceLanded);
    await this.perform(roll.crit ? 'crit' : this.current?.outcome === 'miss' ? 'half' : 'hit');
  }

  /** Recita la mossa annunciata. Chi non è colpito si scansa. */
  private async perform(result: Result): Promise<void> {
    this.clearStage();
    const { side, move } = this.current!;
    const fx = MOVE_FX[move];
    const other: Side = side === 'hero' ? 'enemy' : 'hero';
    if (result === 'fumble' && !fx?.fumbles) return;
    if (result === 'miss') this.time.delayedCall(60, () => { audio.play('mancato'); this.move(other, -DODGE, 130); });
    if (!fx) {
      if (result === 'support') return;
      audio.play('scatto');
      this.move(side, LUNGE, TIME.lunge);
      await this.wait(TIME.lunge);
      return;
    }
    // La mossa sposta chi la usa: il passo avanti non deve contenderselo.
    this.walks[side]?.stop();
    this.stage = new Stage(this, side, this.sprite(side), this.sprite(other), result);
    this.hud.aside(fx.tall ?? false);
    this.cue(move);
    await fx.play(this.stage);
    this.stage.landed();
    this.hud.aside(false);
  }
  /** Toglie ciò che la mossa ha lasciato in scena e rimette in ordine chi l'ha usata. */
  protected clearStage(): void {
    if (!this.stage) return;
    const { side } = this.stage;
    this.stage.end();
    this.stage = undefined;
    this.settle(side);
  }
  protected sprite(side: Side): Phaser.GameObjects.Image { return side === 'hero' ? this.hero : this.enemy; }
  /** Posa di riposo; la posizione la rimette `stepBack`. */
  protected settle(side: Side): void {
    if (this.fallen[side]) return;
    this.sprite(side).setAlpha(this.seen[side].hidden ? 0.6 : 1).setFlipX(side === 'enemy').setAngle(0).setScale(1).setY(GROUND).setDepth(DEPTH.fighter);
  }

  /** Sposta un combattente di `by` pixel verso l'avversario, a partire dal suo posto. Zero: torna indietro. */
  private move(side: Side, by: number, duration: number): void {
    const sprite = this.sprite(side); const home = HOME[side]; const way = side === 'hero' ? 1 : -1;
    if (!by && sprite.x === home) return;
    this.walks[side]?.stop();
    this.walks[side] = this.tweens.add({ targets: sprite, x: home + by * way, duration });
  }
  protected stepBack(): void { this.move('hero', 0, 120); this.move('enemy', 0, 120); }

  /** Lampo, contraccolpo, numero e, sul critico, scossa: tutto insieme. A zero PF il combattente cade. */
  private impact({ side, amount, roll, view }: Extract<BattleEvent, { type: 'damage' }>): void {
    const sprite = this.sprite(side);
    const down = view[side].hp <= 0;
    this.blinks[side]?.stop();
    this.blinks[side] = this.tweens.add({ targets: sprite, alpha: { from: 1, to: 0.2 }, duration: 70, yoyo: true, repeat: 2, onComplete: () => { if (down) this.fall(side); else this.settle(side); } });
    if (roll && !down) {
      this.walks[side]?.stop();
      const back = side === 'hero' ? -1 : 1;
      const held = this.current && this.current.side !== side && MOVE_FX[this.current.move]?.holds;
      this.walks[side] = this.tweens.add({ targets: sprite, onComplete: () => this.move(side, 0, 60), ...(held
        ? { x: { from: HOME[side] - 2, to: HOME[side] + 2 }, duration: 35, yoyo: true, repeat: roll.crit ? 5 : 3 }
        : { x: HOME[side] + back * (roll.crit ? 12 : 7), duration: 60, hold: 60, yoyo: true, ease: 'Quad.easeOut' }) });
    }
    this.hud.pop(amount, HOME[side], roll?.crit ?? false);
    if (roll?.crit) jolt(this.cameras.main, 200, 0.012);
  }
  /** Cade all'indietro; chi è troppo grosso si accascia. */
  private fall(side: Side): void {
    this.fallen[side] = true;
    const sprite = this.sprite(side); const back = side === 'hero' ? -1 : 1;
    this.tweens.add(sprite.width > 70 ? { targets: sprite, y: GROUND + 8, angle: back * 4, alpha: 0.4, duration: 500 }
      : { targets: sprite, angle: back * 84, alpha: 0.4, duration: 320, ease: 'Quad.easeIn' });
  }
}
