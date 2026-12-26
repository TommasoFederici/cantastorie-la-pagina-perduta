import * as Phaser from 'phaser';
import { createBackdrops } from '../art/backdrops';
import { createCaveArt } from '../art/caveBackdrop';
import { createCurios } from '../art/curios';
import { createFighters } from '../art/fighters';
import { createWalkers } from '../art/walkers';
import { createBattleBackdrop, createLantern, createWorldArt } from '../art/world';
import { createFx } from '../fx';
import { audio } from '../audio/player';
import { HEROES } from '../data/heroes';
import { placeName } from '../data/zones';
import { controls } from '../input/controls';
import { readSave } from '../storage';
import { audioMenu } from '../ui/audioMenu';
import { ChoiceMenu, type Option } from '../ui/battleUi';
import { hideTitle, showTitle } from '../ui/dialog';

/** Avvio: riprende la partita salvata o ne comincia una nuova. */
export class TitleScene extends Phaser.Scene {
  private menu!: ChoiceMenu;

  constructor() { super('Title'); }

  create(): void {
    createWalkers(this);
    createFighters(this);
    createFx(this);
    createWorldArt(this);
    createLantern(this);
    createBattleBackdrop(this);
    createBackdrops(this);
    createCaveArt(this);
    createCurios(this);
    controls.flush();
    audio.music('titolo');
    // La prossima scena, se si ricomincia.
    audio.prepare('locanda');
    this.add.image(0, 0, 'title-bg').setOrigin(0).setTint(0xb8a8d0);
    this.menu = new ChoiceMenu();
    showTitle('Cantastorie', 'La pagina perduta');
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { this.menu.destroy(); hideTitle(); });
    void this.choose();
  }

  override update(): void {
    this.menu.update();
    controls.take('cancel');
    controls.take('menu');
  }

  private async choose(): Promise<void> {
    const save = readSave();
    const options: Option<'continue' | 'new' | 'audio'>[] = [{ label: 'Nuova partita', detail: 'Quattro eroi, un libro, una pessima giornata.', value: 'new' }];
    if (save === 'broken') options.push({ label: 'Continua', detail: '', value: 'continue', disabled: 'Il salvataggio è rovinato o di una versione diversa.' });
    else if (save !== 'none') {
      const leader = save.session.party[0]!;
      const when = new Date(save.savedAt).toLocaleString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
      options.unshift({ label: 'Continua', detail: `${HEROES.find(({ id }) => id === leader.id)!.name}, livello ${leader.level} · ${placeName(save.map, save.at)} · ${when}`, value: 'continue' });
    }
    options.push({ label: 'Audio', detail: 'Volume di musica ed effetti.', value: 'audio' });
    for (;;) {
      const chosen = await this.menu.ask(options, false);
      if (chosen === 'audio') { await audioMenu((choices, canCancel) => this.menu.ask(choices, canCancel)); continue; }
      if (chosen === 'continue' && typeof save === 'object') { this.scene.start('Map', { save }); return; }
      if (typeof save !== 'object') break;
      const sure = await this.menu.ask([
        { label: 'No, torna indietro', detail: 'La partita salvata resta dov\'è.', value: false },
        { label: 'Sì, da capo', detail: 'La partita salvata resta finché non salvi di nuovo.', value: true },
      ], true);
      if (sure) break;
    }
    this.scene.start('Tavern', {});
  }
}
