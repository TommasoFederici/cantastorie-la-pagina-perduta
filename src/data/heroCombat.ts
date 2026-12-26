import type { Essence, Move, Passive } from '../core/fighter';
import type { HeroId } from './heroes';

export interface HeroCombat {
  essence: Essence; passive: Passive; hp: number; aim: number; power: number; defense: number; speed: number; maxFatigue: number; moves: Move[];
}

// Valori al livello 3. Mosse 1 e 2 dall'inizio, 3 al livello 5, 4 al livello 8.
export const HERO_COMBAT: Record<HeroId, HeroCombat> = {
  esau: { essence: 'ombra', passive: 'hoContato', hp: 26, aim: 5, power: 3, defense: 12, speed: 5, maxFatigue: 8, moves: [
    { name: 'Sussurro Viola', cost: 0, dice: [1, 8], essence: 'ombra', note: 'Nessun punto debole.' },
    { name: "Mano dall'Altrove", cost: 2, dice: [1, 8], essence: 'ombra', inflicts: 'spaventato', note: 'Spaventa: mira peggio, e a volte esita.' },
    { name: 'Patto Scomodo', cost: 2, dice: [2, 8], essence: 'ombra', recoil: 4, pact: true, note: 'Costa 4 PF. Se il nemico ha paura, invece, cura.' },
    { name: 'Quello Dietro di Me', cost: 4, dice: [3, 8], essence: 'ombra', inflicts: 'spaventato', petrifies: true, note: 'Spaventa. Chi ha già paura salta un turno.' },
  ] },
  sigrid: { essence: 'astro', passive: 'pelleDura', hp: 34, aim: 4, power: 4, defense: 11, speed: 3, maxFatigue: 6, moves: [
    { name: 'Pugno di Pietra', cost: 0, dice: [1, 8], essence: 'astro', contact: true, note: 'Forte contro Miasma.' },
    { name: 'Grido alle Stelle', cost: 2, essence: 'astro', fury: 4, note: 'Furia per 3 turni: +4 Potere, meno danni subiti.' },
    { name: 'Spallata del Menhir', cost: 2, dice: [2, 8], essence: 'astro', contact: true, actsLast: true, bonusIfHurt: [1, 8], note: 'Agisce per ultima. +1d8 se è stata colpita.' },
    { name: 'Il Sangue Chiama', cost: 4, dice: [3, 10], essence: 'astro', hitBonus: -2, halfOnMiss: true, note: '-2 a colpire, ma se manca fa metà danni.' },
  ] },
  ludo: { essence: 'acciaio', passive: 'contropiede', hp: 24, aim: 6, power: 3, defense: 13, speed: 8, maxFatigue: 6, moves: [
    { name: 'Lama Curva', cost: 0, dice: [1, 6], essence: 'acciaio', contact: true, critFrom: 19, note: 'Critico con 19-20.' },
    { name: 'Dietro il Muretto', cost: 2, essence: 'acciaio', hides: true, note: 'Nascosto: -5 al nemico, poi Attacco Furtivo.' },
    { name: 'Dove Fa Male', cost: 2, dice: [1, 8], essence: 'acciaio', contact: true, exposes: 2, note: 'Il prossimo colpo di Ludo fa critico più spesso.' },
    { name: 'Colpo Basso', cost: 3, dice: [2, 10], essence: 'acciaio', contact: true, critFromHidden: 18, note: 'Critico con 18-20 se nascosto.' },
  ] },
  axel: { essence: 'brace', passive: 'sangueCaldo', hp: 22, aim: 5, power: 5, defense: 11, speed: 6, maxFatigue: 8, moves: [
    { name: 'Dardo Infuocato', cost: 0, dice: [1, 8], essence: 'brace', note: 'Forte contro Rovo.' },
    { name: 'Vortice di Brace', cost: 2, dice: [2, 6], essence: 'brace', inflicts: 'inFiamme', splash: [1, 6], note: 'Incendia per 3 turni.' },
    { name: 'Urlo Rovente', cost: 2, dice: [1, 8], essence: 'brace', sureHit: true, defenseDown: 2, note: 'Colpisce sempre. -2 Difesa per 3 turni.' },
    { name: 'Sangue di Drago', cost: 5, dice: [4, 8], essence: 'brace', bonusVsBurning: [2, 8], fumbleDice: [1, 8], note: '+2d8 se è in fiamme. Con un 1 si ferisce.' },
  ] },
};

/** Passive, sempre attive: docs/04-eroi.md. */
export const PASSIVES: Record<Passive, { name: string; note: string }> = {
  sangueCaldo: { name: 'Sangue Caldo', note: 'Ogni tanto anche le altre mosse incendiano.' },
  pelleDura: { name: 'Pelle Dura', note: 'Sotto metà PF subisce meno danni.' },
  contropiede: { name: 'Contropiede', note: 'Chi lo manca riceve 1d6 danni.' },
  hoContato: { name: 'Ho Contato', note: 'Dopo due turni svela la Difesa del nemico.' },
};

export const passiveLine = (id: HeroId): string => { const { name, note } = PASSIVES[HERO_COMBAT[id].passive]; return `${name}: ${note[0]!.toLowerCase()}${note.slice(1)}`; };

/** Cosa aggiunge il critico di ognuno ai dadi doppi: le regole sono in core/battle.ts. */
export const CRITS: Record<HeroId, string> = {
  ludo: 'torna Nascosto.', sigrid: '-2 Difesa al nemico per 3 turni.', esau: 'spaventa il nemico.', axel: '-2 Fatica.',
};

/** Oggetti personali: effetti in docs/04-eroi.md. Il +1 al danno vale come +1 Potere. */
export interface Relic { name: string; aim: number; power?: number; effect: string; improve: (move: Move) => Move }
export const RELICS: Record<HeroId, Relic> = {
  ludo: { name: 'Arco di Perin', aim: 1, power: 1, effect: '+1 Mira, +1 danno. Lama Curva diventa Freccia dal Nulla.',
    improve: (move) => (move.name === 'Lama Curva' ? { ...move, name: 'Freccia dal Nulla', dice: [1, 8], contact: false } : move) },
  axel: { name: 'Bastone magico', aim: 1, effect: '+1 Mira. Le mosse da 2 o più Fatica costano 1 in meno.',
    improve: (move) => (move.cost >= 2 ? { ...move, cost: move.cost - 1 } : move) },
  esau: { name: 'Teschio delle maledizioni', aim: 1, effect: '+1 Mira. La paura dura di più e Sussurro Viola toglie 1 Difesa.',
    improve: (move) => (move.name === 'Sussurro Viola' ? { ...move, defenseDown: 1, defenseDownTurns: 2, note: '-1 Difesa al nemico per 2 turni.' }
      : move.inflicts === 'spaventato' ? { ...move, longer: 1 } : move) },
  sigrid: { name: 'Artiglio', aim: 1, power: 1, effect: "+1 Mira, +1 danno. Pugno di Pietra diventa Colpo d'Artiglio.",
    improve: (move) => (move.name === 'Pugno di Pietra' ? { ...move, name: "Colpo d'Artiglio", dice: [1, 10] } : move) },
};
