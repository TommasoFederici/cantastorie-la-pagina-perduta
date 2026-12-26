import * as Phaser from 'phaser';
import fine from '../art/cornice/fine.png';
import racconto from '../art/cornice/racconto.png';
import vuota from '../art/cornice/vuota.png';
import { audio } from '../audio/player';
import type { Line } from '../data/dialogues';
import type { Variant } from '../data/finale';
import { closing, OPENING } from '../data/tavern';
import { plain } from '../fx/entrance';
import { controls } from '../input/controls';
import { readSave } from '../storage';
import { hideDialog, showDialog } from '../ui/dialog';

/** Senza `variant` è l'inizio, prima della scelta dell'eroe; con `variant` è la fine, e poi si torna al titolo. */
export interface TavernData { variant?: Variant }
/** Immagini di img/cornice, portate qui da tools/import-scenes.py. */
const LOOKS = { racconto, fine, vuota };
type Look = keyof typeof LOOKS;
interface Page { line: Line; look: Look }

/** Le immagini sono più larghe di pixel del resto del gioco: la scena ne disegna meno, nella stessa cornice. */
const W = 192; const H = 128;
/** Vetri della finestra, bocca del camino e fornello della pipa. */
const PANES = { x: 168, y: 0, w: 24, h: 38 };
const FIRE = { x: 88, y: 52, w: 18 };
const PIPE = { x: 140, y: 95 };
/** Il nero tra il camino e la sedia vuota, in millisecondi: si spegne, cambia l'immagine, si riaccende. */
const DARK = { out: 300, in: 400 };

/** La cornice: qualcuno, in una locanda, racconta questa storia. Il tasto Menu la salta. */
export class TavernScene extends Phaser.Scene {
  private pages: Page[] = [];
  private page = 0;
  /** Dove porta il tasto Menu: alla fine restano i ringraziamenti. */
  private last = 0;
  private after = 'Title';
  /** Lo schermo sta già sfumando verso la scena dopo. */
  private leaving = false;
  /** C'è il nero tra il camino e la sedia vuota: le conferme non voltano pagina. */
  private dimming = false;
  private room!: Phaser.GameObjects.Image;
  private air!: Phaser.GameObjects.Graphics;
  private frame = -1;

  constructor() { super('Tavern'); }

  preload(): void {
    for (const [look, url] of Object.entries(LOOKS)) if (!this.textures.exists(`tavern-${look}`)) this.load.image(`tavern-${look}`, url);
  }

  create({ variant }: TavernData): void {
    const on = (look: Look) => (line: Line): Page => ({ line, look });
    if (variant) {
      const { before, gone } = closing(variant);
      const save = readSave();
      // Se il browser non ha permesso di salvare, non si promette niente.
      const again = typeof save === 'object' && save.finished ? ' Dal titolo si torna davanti a Bandecus. Il libro conosce altri finali.' : '';
      const thanks: Line = ['Fine', `Grazie di aver giocato.${again}`];
      this.pages = [...before.map(on('fine')), ...[...gone, thanks].map(on('vuota'))];
      this.last = this.pages.length - 1;
    } else {
      this.pages = OPENING.map(on('racconto'));
      this.last = this.pages.length;
    }
    this.after = variant ? 'Title' : 'HeroSelect';
    this.page = 0;
    this.leaving = false;
    this.dimming = false;
    this.frame = -1;
    controls.flush();
    audio.music('locanda');
    if (!variant) audio.prepare('scelta');
    this.resize(W, H);
    this.room = this.add.image(0, 0, `tavern-${this.pages[0]!.look}`).setOrigin(0);
    this.air = this.add.graphics();
    if (!plain()) this.cameras.main.fadeIn(900, 27, 20, 48);
    const { width, height } = this.game.config as { width: number; height: number };
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { hideDialog(); this.resize(width, height); });
    // Toccare l'immagine vale come conferma.
    this.input.on('pointerdown', () => this.turn(this.page + 1));
    this.show();
  }

  override update(time: number): void {
    const frame = Math.floor(time / 110);
    if (frame !== this.frame && !plain()) { this.frame = frame; this.breathe(frame); }
    if (controls.take('menu')) this.turn(Math.max(this.last, this.page + 1), true);
    else if (controls.take('confirm') || controls.take('cancel')) this.turn(this.page + 1);
  }

  /** Cambia quanti pixel disegna il gioco, senza cambiare quanto è grande sullo schermo. */
  private resize(width: number, height: number): void {
    const { gameSize, zoom } = this.scale;
    const wide = gameSize.width * zoom;
    this.scale.setGameSize(width, height);
    this.scale.setZoom(wide / width);
  }

  /** Ciò che si muove: pioggia sui vetri, scintille nel camino, fumo della pipa. */
  private breathe(frame: number): void {
    const { look } = this.pages[this.page]!;
    this.air.clear();
    if (look === 'racconto') for (let i = 0; i < 9; i += 1) {
      const x = PANES.x + (i * 11 + Math.floor((frame + i * 5) / 13) * 7) % PANES.w; const y = PANES.y + ((frame + i * 5) % 13) * 3;
      // Solo sul vetro, che è blu: piombi e telaio restano davanti.
      for (let k = 0; k < 3; k += 1) if (this.glass(x, y + k)) this.dot(0xa8bcd8, x, y + k);
    }
    for (let i = 0; i < 4; i += 1) {
      const age = (frame + i * 4) % 14;
      if (age < 10) this.dot(age < 5 ? 0xfbe9a0 : 0xf2a541, FIRE.x + (i * 7 + Math.floor((frame + i * 4) / 14) * 5) % FIRE.w + (age % 4 === 3 ? 1 : 0), FIRE.y - age);
    }
    for (let i = 0; i < 3; i += 1) {
      const age = (frame / 2 + i * 8) % 24;
      const x = PIPE.x + Math.round(Math.sin(age / 3 + i) * 2);
      this.air.fillStyle(0xc8bcb4, 0.5 * (1 - age / 24)).fillRect(x, Math.round(PIPE.y - age), age > 10 ? 2 : 1, 1);
    }
  }
  private dot(color: number, x: number, y: number): void { this.air.fillStyle(color).fillRect(x, y, 1, 1); }
  private glass(x: number, y: number): boolean {
    const c = y < PANES.y + PANES.h ? this.textures.getPixel(x, y, 'tavern-racconto') : null;
    return !!c && c.blue > c.red + 24;
  }

  private show(): void {
    const { line: [speaker, text], look } = this.pages[this.page]!;
    this.room.setTexture(`tavern-${look}`);
    showDialog(speaker, text, this.page === 0 ? 'Menu: salta la scena.' : '');
  }
  /** `skip`: il tasto Menu, che vale anche durante il nero. */
  private turn(page: number, skip = false): void {
    if (this.leaving || (this.dimming && !skip)) return;
    audio.play('pagina');
    if (this.dimming) this.undim();
    // Solo lì: dal camino alla sedia vuota si passa per il nero. Chi salta con Menu, o preferisce poco movimento, no.
    else if (!skip && !plain() && this.pages[this.page]!.look === 'fine' && this.pages[page]?.look === 'vuota') { this.dim(page); return; }
    if (page < this.pages.length) { this.page = page; this.show(); return; }
    this.leaving = true;
    if (this.after === 'Title' || plain()) { this.scene.start(this.after); return; }
    // La frase resta sospesa mentre la locanda sparisce.
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start(this.after));
    this.cameras.main.fadeOut(700, 27, 20, 48);
  }

  /** La pagina cambia a schermo spento, e finché non è tornata la luce non si va oltre. */
  private dim(page: number): void {
    this.dimming = true;
    hideDialog();
    const { main } = this.cameras;
    main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.page = page;
      this.show();
      main.once(Phaser.Cameras.Scene2D.Events.FADE_IN_COMPLETE, () => { this.dimming = false; });
      main.fadeIn(DARK.in, 27, 20, 48);
    });
    main.fadeOut(DARK.out, 27, 20, 48);
  }
  private undim(): void {
    const { main } = this.cameras;
    main.off(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE).off(Phaser.Cameras.Scene2D.Events.FADE_IN_COMPLETE);
    main.resetFX();
    this.dimming = false;
  }
}
