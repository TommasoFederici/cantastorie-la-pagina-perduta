import * as Phaser from 'phaser';
import combattere from '../art/finali/combattere.png';
import ingannare from '../art/finali/ingannare.png';
import trattare from '../art/finali/trattare.png';
import { audio } from '../audio/player';
import type { Session } from '../core/session';
import { BOSS_IDS, BOSSES } from '../data/bosses';
import { TALES, taleLines, TITLES, type EndingId, type Outcome } from '../data/finale';
import { TELLER } from '../data/tavern';
import { controls } from '../input/controls';
import { hideDialog, hideTitle, showDialog, showTitle } from '../ui/dialog';

/** Immagini di img/finali/nuove, portate qui da tools/import-scenes.py. Il titolo copre la cima, il testo la parte bassa. */
const PICTURES: Record<EndingId, string> = { combattere, trattare, ingannare };

export interface EndingData extends Outcome { session: Session }

/** L'ultima pagina: cosa succede a Rovoscuro, ai capi e agli eroi. Poi si torna nella locanda. */
export class EndingScene extends Phaser.Scene {
  private pages: { speaker: string; text: string }[] = [];
  private page = 0;
  private outcome!: Outcome;

  constructor() { super('Ending'); }

  preload(): void {
    for (const [ending, url] of Object.entries(PICTURES)) if (!this.textures.exists(`ending-${ending}`)) this.load.image(`ending-${ending}`, url);
  }

  create({ session, ...outcome }: EndingData): void {
    const { ending, variant } = outcome;
    this.outcome = outcome;
    const leader = session.party[0]!;
    this.pages = [
      ...taleLines(outcome).map((text) => ({ speaker: TELLER, text })),
      ...BOSS_IDS.flatMap((id) => { const fate = session.bosses[id]; return fate ? [{ speaker: TELLER, text: BOSSES[id].fate[fate] }] : []; }),
      { speaker: leader.name, text: TALES[variant].last[leader.id] },
    ];
    this.page = 0;
    controls.flush();
    audio.music(`finale-${ending}`);
    this.add.image(0, 0, `ending-${ending}`).setOrigin(0);
    this.cameras.main.fadeIn(900, 27, 20, 48);
    showTitle(TITLES[ending]);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { hideTitle(); hideDialog(); });
    // Toccare l'immagine vale come conferma.
    this.input.on('pointerdown', () => this.next());
    this.show();
  }

  override update(): void {
    controls.take('menu');
    if (controls.take('confirm') || controls.take('cancel')) this.next();
  }

  private show(): void { const { speaker, text } = this.pages[this.page]!; showDialog(speaker, text); }
  private next(): void {
    this.page += 1;
    audio.play('pagina');
    if (this.page < this.pages.length) this.show();
    else this.scene.start('Tavern', { variant: this.outcome.variant });
  }
}
