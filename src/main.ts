import * as Phaser from 'phaser';
import { audio } from './audio/player';
import { controls } from './input/controls';
import { BattleScene } from './scenes/BattleScene';
import { EndingScene } from './scenes/EndingScene';
import { HeroSelectScene } from './scenes/HeroSelectScene';
import { MapScene } from './scenes/MapScene';
import { SkirmishScene } from './scenes/SkirmishScene';
import { TavernScene } from './scenes/TavernScene';
import { TitleScene } from './scenes/TitleScene';

const WIDTH = 240;
const HEIGHT = 160;

controls.attach();
audio.attach();
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: WIDTH,
  height: HEIGHT,
  pixelArt: true,
  backgroundColor: '#1b1430',
  scale: { mode: Phaser.Scale.NONE },
  // Musica ed effetti sono in src/audio.
  audio: { noAudio: true },
  scene: [TitleScene, TavernScene, HeroSelectScene, MapScene, BattleScene, SkirmishScene, EndingScene],
});

/**
 * Preferisce un numero intero di pixel fisici, così i pixel del gioco sono tutti uguali.
 * Se però lascerebbe vuoto più del 20% dello spazio (schermi piccoli), riempie lo spazio.
 * Sul telefono non arrotonda mai: i pixel fisici sono così fitti che la differenza non si vede.
 * In verticale si ferma al 90% della larghezza, così ai lati restano la cornice e un po' di muro.
 */
function fit(): void {
  const stage = document.querySelector<HTMLElement>('#stage')!;
  const ratio = window.devicePixelRatio || 1;
  const touch = window.matchMedia('(pointer: coarse)').matches;
  const share = touch && window.matchMedia('(orientation: portrait)').matches ? 0.9 : 1;
  const exact = Math.min((stage.clientWidth * share) / WIDTH, stage.clientHeight / HEIGHT) * ratio;
  if (exact <= 0) return;
  const whole = Math.floor(exact);
  const zoom = (!touch && whole / exact >= 0.8 ? whole : exact) / ratio;
  // La locanda disegna meno pixel, nella stessa cornice.
  game.scale.setZoom((zoom * WIDTH) / game.scale.gameSize.width);
  // Il riquadro di battaglia ridimensiona i testi in base al gioco.
  stage.style.setProperty('--game-width', `${WIDTH * zoom}px`);
}
game.events.once(Phaser.Core.Events.READY, () => {
  fit();
  new ResizeObserver(fit).observe(document.querySelector('#stage')!);
});

// Solo in sviluppo: permette di ispezionare lo stato dalla console.
if (import.meta.env.DEV) Object.assign(window, { game, audio });
