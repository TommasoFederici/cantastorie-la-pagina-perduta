import { BAR, fatigueBar, lifeBar } from '../art/uiArt';
import { MAX_LEVEL, xpToNext, type HeroState } from '../core/heroState';
import { HEROES } from '../data/heroes';
import { CRITS, passiveLine, RELICS } from '../data/heroCombat';
import { HERO_TALES } from '../data/narrator';
import { bar, el, mark, NOTCHES_AT } from './battleUi';
import { paint } from './skin';

const page = document.querySelector<HTMLElement>('#page')!;
const menu = document.querySelector<HTMLElement>('#menu')!;
// La pagina finisce dove comincia il menu, che cambia altezza con le voci e con lo schermo.
const room = new ResizeObserver(() => { page.style.setProperty('--menu', `${menu.offsetHeight}px`); });

/** «Nome: descrizione», con il nome in rosso. */
function entry(line: string): HTMLElement {
  const name = line.slice(0, line.indexOf(':') + 1);
  const node = el('p', '');
  node.append(el('b', '', name), line.slice(name.length));
  return node;
}

/** La scheda di un eroe, come una pagina del libro. `art`: il disegno di battaglia. */
export function showHeroPage(hero: HeroState, art: HTMLCanvasElement): void {
  const { role } = HEROES.find(({ id }) => id === hero.id)!;
  const portrait = bar('portrait');
  portrait.width = art.width; portrait.height = art.height;
  portrait.getContext('2d')!.drawImage(art, 0, 0);
  portrait.classList.toggle('down', hero.hp <= 0);

  const life = el('div', 'life');
  const level = bar('bar');
  paint(level, lifeBar(hero.hp / hero.maxHp));
  life.append(level, el('span', '', `PF ${hero.hp}/${hero.maxHp}`));
  const effort = el('div', 'effort');
  const notches = bar('notches');
  paint(notches, fatigueBar(hero.fatigue, hero.maxFatigue, BAR - NOTCHES_AT));
  effort.append(el('span', '', 'Fatica'), notches);
  effort.setAttribute('aria-label', `Fatica ${hero.fatigue} su ${hero.maxFatigue}`);
  const state = hero.hp <= 0 ? ' · KO' : hero.status ? ' · Avvelenato' : '';

  const facts = el('div', 'facts');
  facts.append(el('h2', '', hero.name), el('p', '', role), el('p', '', `Liv. ${hero.level} · Esp. ${hero.level < MAX_LEVEL ? `${hero.xp}/${xpToNext(hero.level)}` : 'al massimo'}${state}`), life, effort);
  const top = el('div', 'top');
  top.append(portrait, facts, el('p', 'tale', HERO_TALES[hero.id]));

  const moves = el('ul', 'moves');
  moves.append(...hero.moves.map(({ name, dice, cost, essence, note }) => {
    const move = el('li', '');
    const text = `${dice ? `${dice[0]}d${dice[1]} · ` : ''}${cost ? `Fatica +${cost}` : 'Gratis'}`;
    move.append(el('b', '', name), essence ? mark(`essence-${essence}`, text) : el('span', '', text), el('p', '', note));
    return move;
  }));
  const relic = RELICS[hero.id];
  page.replaceChildren(top, entry(passiveLine(hero.id)), entry(`Critico: ${CRITS[hero.id]}`), ...(hero.armed ? [entry(`${relic.name}: ${relic.effect}`)] : []), moves);
  page.hidden = false;
  page.scrollTop = 0;
  room.observe(menu);
}
export function hideHeroPage(): void { room.disconnect(); page.hidden = true; page.replaceChildren(); }
