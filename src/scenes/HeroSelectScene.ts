import * as Phaser from 'phaser';
import { addTexture } from '../art/pixels';
import { candle } from '../art/uiArt';
import { passiveLine } from '../data/heroCombat';
import { HEROES } from '../data/heroes';
import { controls } from '../input/controls';
import { showDialog } from '../ui/dialog';

export class HeroSelectScene extends Phaser.Scene {
  private selected = 0;
  private sprites: Phaser.GameObjects.Image[] = [];
  private marker!: Phaser.GameObjects.Image;

  constructor() { super('HeroSelect'); }

  create(): void {
    controls.flush();
    this.add.image(0, 0, 'battle-bg').setOrigin(0).setTint(0x8878a8);
    this.sprites = HEROES.map((hero, index) => {
      const sprite = this.add.image(31 + index * 59, 120, `fight-${hero.id}`).setOrigin(0.5, 1);
      sprite.setInteractive().on('pointerdown', () => {
        if (this.selected === index) this.confirm();
        else this.select(index);
      });
      return sprite;
    });
    addTexture(this, 'candle', [candle(0), candle(2)]);
    // Una candela accesa accanto all'eroe scelto.
    this.marker = this.add.image(0, 125, 'candle', 0).setOrigin(0.5, 1);
    this.select(this.selected);
  }

  override update(time: number): void {
    const direction = controls.takeDirection();
    if (direction === 'left') this.select((this.selected + HEROES.length - 1) % HEROES.length);
    if (direction === 'right') this.select((this.selected + 1) % HEROES.length);
    this.sprites[this.selected]?.setY(120 - (Math.floor(time / 400) % 2));
    this.marker.setFrame(Math.floor(time / 250) % 2);
    controls.take('cancel');
    controls.take('menu');
    if (controls.take('confirm')) this.confirm();
  }

  private select(index: number): void {
    this.selected = index;
    const hero = HEROES[index]!;
    this.sprites.forEach((sprite, i) => sprite.setY(120).setTint(i === index ? 0xffffff : 0x6a6088));
    this.marker.x = this.sprites[index]!.x - 21;
    showDialog(`${hero.name}, ${hero.role}`, `«${hero.line}» ${passiveLine(hero.id)}`);
  }

  private confirm(): void {
    this.scene.start('Map', { leader: HEROES[this.selected]!.id });
  }
}
