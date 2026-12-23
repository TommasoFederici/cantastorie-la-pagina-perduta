import * as Phaser from 'phaser';
import { HEROES } from '../data/heroes';
import { controls } from '../input/controls';
import { showDialog } from '../ui/dialog';
import { createFighters } from '../art/fighters';
import { createWalkers } from '../art/walkers';
import { createBattleBackdrop, createLantern, createWorldArt } from '../art/world';

export class HeroSelectScene extends Phaser.Scene {
  private selected = 0;
  private sprites: Phaser.GameObjects.Image[] = [];
  private marker!: Phaser.GameObjects.Rectangle;

  constructor() { super('HeroSelect'); }

  create(): void {
    createWalkers(this);
    createFighters(this);
    createWorldArt(this);
    createLantern(this);
    createBattleBackdrop(this);
    controls.flush();
    this.add.image(0, 0, 'battle-bg').setOrigin(0).setTint(0x8878a8);
    this.marker = this.add.rectangle(0, 122, 44, 3, 0xf2a541);
    this.sprites = HEROES.map((hero, index) => {
      const sprite = this.add.image(31 + index * 59, 120, `fight-${hero.id}`).setOrigin(0.5, 1);
      sprite.setInteractive().on('pointerdown', () => {
        if (this.selected === index) this.confirm();
        else this.select(index);
      });
      return sprite;
    });
    this.select(this.selected);
  }

  override update(time: number): void {
    const direction = controls.takeDirection();
    if (direction === 'left') this.select((this.selected + HEROES.length - 1) % HEROES.length);
    if (direction === 'right') this.select((this.selected + 1) % HEROES.length);
    this.sprites[this.selected]?.setY(120 - (Math.floor(time / 400) % 2));
    controls.take('cancel');
    controls.take('menu');
    if (controls.take('confirm')) this.confirm();
  }

  private select(index: number): void {
    this.selected = index;
    const hero = HEROES[index]!;
    this.sprites.forEach((sprite, i) => sprite.setY(120).setTint(i === index ? 0xffffff : 0x6a6088));
    this.marker.x = this.sprites[index]!.x;
    showDialog(`${hero.name}, ${hero.role}`, `«${hero.line}»`);
  }

  private confirm(): void {
    this.scene.start('Map', { leader: HEROES[this.selected]!.id });
  }
}
