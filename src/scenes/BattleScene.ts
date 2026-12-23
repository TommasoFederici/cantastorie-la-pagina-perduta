import * as Phaser from 'phaser';
import { Battle, ITEMS, type Action, type BattleEvent, type EnemyView, type ItemId, type Phase } from '../core/battle';
import type { Rng } from '../core/rng';
import type { Session } from '../core/session';
import { heroTexture } from '../art/fighters';
import { walkerFrame } from '../art/walkers';
import { createFoe, type FoeId } from '../data/creatures';
import { controls } from '../input/controls';
import { BattleHud, ChoiceMenu, type Option } from '../ui/battleUi';
import { hideDialog, showDialog } from '../ui/dialog';

export interface BattleData { session: Session; foe: FoeId; level: number; rng: Rng; penalty: number; hint?: string | undefined }
const GROUND = 114;

export class BattleScene extends Phaser.Scene {
  private battle!: Battle;
  private hud!: BattleHud;
  private menu!: ChoiceMenu;
  private hero!: Phaser.GameObjects.Image;
  private enemy!: Phaser.GameObjects.Image;
  private bench: Phaser.GameObjects.Image[] = [];
  private pause: { left: number; done: () => void } | undefined;
  private spinning = false;

  constructor() { super('Battle'); }

  create(data: BattleData): void {
    const foe = createFoe(data.foe, data.level);
    this.battle = new Battle(data.session.party, foe, data.session.bag, data.rng, data.penalty);
    this.pause = undefined;
    this.spinning = false;

    this.add.image(0, 0, data.foe === 'bandecus' ? 'battle-bg-tower' : 'battle-bg').setOrigin(0);
    this.bench = this.battle.party.map((hero, i) => this.add.image(10 + i * 13, GROUND - 14 + (i % 2) * 4, heroTexture('walk', hero), walkerFrame('right', 0)).setOrigin(0.5, 1));
    this.hero = this.add.image(66, GROUND, heroTexture('fight', this.battle.hero)).setOrigin(0.5, 1);
    this.enemy = this.add.image(176, GROUND, `fight-${data.foe}`).setOrigin(0.5, 1).setFlipX(true);

    this.hud = new BattleHud();
    this.menu = new ChoiceMenu();
    this.hud.update(this.battle.view());
    this.showHeroes(this.battle.active);
    controls.flush();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { this.hud.destroy(); this.menu.destroy(); hideDialog(); });
    void this.run(foe.intro, data.hint);
  }

  override update(_time: number, delta: number): void {
    controls.take('menu');
    if (this.spinning) this.hud.spin();
    this.menu.update();
    if (this.pause) {
      this.pause.left -= delta;
      if (this.pause.left <= 0 || controls.take('confirm')) {
        const { done } = this.pause;
        this.pause = undefined;
        done();
      }
    }
  }

  private wait(ms: number): Promise<void> { return new Promise((done) => { this.pause = { left: ms, done }; }); }

  private async run(intro: string, hint?: string): Promise<void> {
    showDialog(`${this.battle.enemy.name}, livello ${this.battle.enemy.level}`, intro);
    await this.wait(1800);
    if (hint) { showDialog('Consiglio', hint); await this.wait(6000); }
    while (this.battle.phase === 'choose' || this.battle.phase === 'replace') {
      const action = await this.chooseAction();
      for (const event of this.battle.act(action)) await this.play(event);
      this.hud.update(this.battle.view());
    }
    const result: Phase = this.battle.phase;
    this.scene.stop();
    this.scene.wake('Map', { result });
  }

  private async chooseAction(): Promise<Action> {
    hideDialog();
    this.hud.clearDie();
    if (this.battle.phase === 'replace') return (await this.menu.ask(this.switches(), false))!;
    for (;;) {
      const flee: Action = { type: 'flee' };
      const kind = await this.menu.ask([
        { label: 'Mossa', detail: `Cosa fa ${this.battle.hero.name}?`, value: 'move' },
        { label: 'Oggetto', detail: 'Usa qualcosa dalla borsa.', value: 'item' },
        { label: 'Cambio', detail: 'Manda avanti un altro eroe.', value: 'switch',
          disabled: this.battle.hero.status?.kind === 'avvinghiato' ? 'Avvinghiato: niente cambio.' : undefined },
        { label: 'Fuga', detail: this.battle.enemy.noFlee ? '' : 'd20 + Velocità contro 10 + Velocità del nemico.', value: 'flee', disabled: this.battle.refusal(flee) },
      ], false);
      if (kind === 'flee') return flee;
      const options = kind === 'move' ? this.moves() : kind === 'item' ? this.items() : this.switches();
      const action = await this.menu.ask(options, true);
      if (action) return action;
    }
  }

  private option(label: string, detail: string, value: Action): Option<Action> {
    return { label, detail, value, disabled: this.battle.refusal(value) };
  }
  private moves(): Option<Action>[] {
    return this.battle.hero.moves.map((move, index) => this.option(move.name,
      `${move.dice ? `${move.dice[0]}d${move.dice[1]}` : 'Nessun danno'} · Fiato ${move.cost} · ${move.note}`, { type: 'move', index }));
  }
  private items(): Option<Action>[] {
    return (Object.keys(ITEMS) as ItemId[]).map((item) =>
      this.option(`${ITEMS[item].name} ×${this.battle.bag.items[item]}`, ITEMS[item].note, { type: 'item', item }));
  }
  private switches(): Option<Action>[] {
    return this.battle.party.map((hero, index) => this.option(hero.name, `PF ${hero.hp}/${hero.maxHp} · Fiato ${hero.breath}/${hero.maxBreath}`, { type: 'switch', index }));
  }

  private showHeroes(active: number): void {
    this.hero.setTexture(heroTexture('fight', this.battle.party[active]!)).setAlpha(1);
    this.bench.forEach((sprite, i) => sprite.setVisible(i !== active).setAlpha(this.battle.party[i]!.hp > 0 ? 0.8 : 0.3));
  }

  /** Mastro Indaco cambia tinta, Bandecus si offende. */
  private showEnemy({ id, look }: EnemyView): void {
    const key = `fight-${id}${look ? `-${look}` : ''}`;
    if (this.enemy.texture.key !== key) this.enemy.setTexture(key);
  }

  private async play(event: BattleEvent): Promise<void> {
    if (event.type === 'roll') {
      this.spinning = true;
      await this.wait(650);
      this.spinning = false;
      this.hud.land(event);
      showDialog('', event.text);
      if (event.outcome === 'hit' || event.outcome === 'crit') {
        const sprite = event.side === 'hero' ? this.hero : this.enemy;
        this.tweens.add({ targets: sprite, x: sprite.x + (event.side === 'hero' ? 14 : -14), duration: 90, yoyo: true });
        if (event.outcome === 'crit') this.cameras.main.shake(200, 0.012);
      }
      await this.wait(1000);
      return;
    }
    this.hud.update(event.view);
    this.showEnemy(event.view.enemy);
    showDialog('', event.text);
    if (event.type === 'switch') this.showHeroes(event.view.active);
    if (event.type === 'damage') {
      const sprite = event.side === 'hero' ? this.hero : this.enemy;
      const down = (event.side === 'hero' ? event.view.hero : event.view.enemy).hp <= 0;
      this.tweens.add({ targets: sprite, alpha: 0.2, duration: 70, yoyo: true, repeat: 2, onComplete: () => sprite.setAlpha(down ? 0.25 : 1) });
    }
    await this.wait(1100);
  }
}
