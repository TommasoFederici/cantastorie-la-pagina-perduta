import * as Phaser from 'phaser';
import { createBackdrops } from '../art/backdrops';
import { createCaveArt } from '../art/caveBackdrop';
import { createCurios } from '../art/curios';
import { createFighters } from '../art/fighters';
import { createWalkers } from '../art/walkers';
import { createBattleBackdrop, createLantern, createWorldArt } from '../art/world';
import { createFx } from '../fx';
import { audio } from '../audio/player';
import { controls } from '../input/controls';
import { readSave, writeSave } from '../storage';
import { audioMenu } from '../ui/audioMenu';
import { ChoiceMenu, type Option } from '../ui/battleUi';
import { hideTitle, showTitle } from '../ui/dialog';
import { codeMenu, summary } from '../ui/saveCode';

type Choice = 'continue' | 'new' | 'code' | 'audio';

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
    this.title();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { this.menu.destroy(); hideTitle(); });
    void this.choose();
  }

  override update(): void {
    this.menu.update();
    controls.take('cancel');
    controls.take('menu');
  }

  private title(): void { showTitle('Cantastorie', 'La pagina perduta'); }

  private async choose(): Promise<void> {
    let save = readSave();
    let options = this.options(save);
    for (;;) {
      const chosen = await this.menu.ask(options, false);
      if (chosen === 'audio') { await audioMenu((choices, canCancel) => this.menu.ask(choices, canCancel)); continue; }
      if (chosen === 'code') {
        // Il foglio del codice va dove sta il titolo.
        hideTitle();
        await codeMenu((choices, canCancel) => this.menu.ask(choices, canCancel));
        this.title();
        // Può essere arrivata un'altra partita.
        save = readSave();
        options = this.options(save);
        continue;
      }
      if (chosen === 'continue' && typeof save === 'object') { this.scene.start('Map', { save }); return; }
      if (typeof save !== 'object') break;
      const sure = await this.menu.ask([
        { label: 'No, torna indietro', detail: 'La partita salvata resta dov\'è.', value: false },
        { label: 'Sì, da capo', detail: 'La partita salvata resta finché non salvi di nuovo.', value: true },
      ], true);
      if (!sure) continue;
      // Chi ne comincia un'altra ritrova «Continua», anche se poi non salva.
      const { finished, ...rest } = save;
      if (finished) writeSave(rest);
      break;
    }
    this.scene.start('Tavern', {});
  }

  private options(save: ReturnType<typeof readSave>): Option<Choice>[] {
    const options: Option<Choice>[] = [{ label: 'Nuova partita', detail: 'Quattro eroi, un libro, una pessima giornata.', value: 'new' }];
    if (save === 'broken') options.push({ label: 'Continua', detail: '', value: 'continue', disabled: 'Il salvataggio è rovinato o di una versione diversa.' });
    else if (save !== 'none') options.unshift({ label: save.finished ? 'Prova altri finali' : 'Continua', detail: summary(save), value: 'continue' });
    options.push({ label: 'Codice', detail: 'Per portare la partita su un altro dispositivo.', value: 'code' });
    options.push({ label: 'Audio', detail: 'Volume di musica ed effetti.', value: 'audio' });
    return options;
  }
}
