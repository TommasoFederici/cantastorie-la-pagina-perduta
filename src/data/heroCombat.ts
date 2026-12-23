import type { Essence, Move } from '../core/fighter';
import type { HeroId } from './heroes';

export interface HeroCombat {
  essence: Essence; hp: number; aim: number; power: number; defense: number; speed: number; breath: number; moves: Move[];
}

// Valori al livello 3. Mosse 1 e 2 dall'inizio, 3 al livello 5, 4 al livello 9.
export const HERO_COMBAT: Record<HeroId, HeroCombat> = {
  esau: { essence: 'ombra', hp: 26, aim: 5, power: 3, defense: 12, speed: 5, breath: 8, moves: [
    { name: 'Sussurro Viola', cost: 0, dice: [1, 8], essence: 'ombra', note: 'Nessun punto debole.' },
    { name: "Mano dall'Altrove", cost: 2, dice: [1, 6], essence: 'ombra', inflicts: 'spaventato', note: 'Spaventa: -3 a colpire.' },
    { name: 'Patto Scomodo', cost: 2, dice: [2, 8], essence: 'ombra', recoil: 4, note: 'Esau perde 4 PF.' },
    { name: 'Quello Dietro di Me', cost: 4, dice: [3, 8], essence: 'ombra', inflicts: 'spaventato', note: 'Forte, e spaventa.' },
  ] },
  sigrid: { essence: 'astro', hp: 34, aim: 4, power: 4, defense: 11, speed: 3, breath: 6, moves: [
    { name: 'Pugno di Pietra', cost: 0, dice: [1, 8], essence: 'astro', note: 'Forte contro Miasma.' },
    { name: 'Grido alle Stelle', cost: 2, essence: 'astro', powerUp: 2, note: '+2 Potere per 3 attacchi.' },
    { name: 'Spallata del Menhir', cost: 2, dice: [2, 8], essence: 'astro', actsLast: true, note: 'Agisce per ultima.' },
    { name: 'Cade il Cielo', cost: 4, dice: [3, 10], essence: 'astro', hitBonus: -2, note: 'Potente, ma -2 a colpire.' },
  ] },
  ludo: { essence: 'acciaio', hp: 24, aim: 6, power: 3, defense: 13, speed: 8, breath: 6, moves: [
    { name: 'Lama Curva', cost: 0, dice: [1, 6], essence: 'acciaio', critFrom: 19, note: 'Critico con 19-20.' },
    { name: 'Dietro il Muretto', cost: 2, essence: 'acciaio', hides: true, note: 'Nascosto: il nemico ha -5 a colpire.' },
    { name: 'Tasche Altrui', cost: 1, dice: [1, 6], essence: 'acciaio', steals: true, note: 'Ruba monete, una volta per battaglia.' },
    { name: 'Colpo Basso', cost: 3, dice: [2, 10], essence: 'acciaio', critFromHidden: 18, note: 'Critico con 18-20 se nascosto.' },
  ] },
  axel: { essence: 'brace', hp: 22, aim: 5, power: 5, defense: 11, speed: 6, breath: 8, moves: [
    { name: 'Scintilla', cost: 0, dice: [1, 8], essence: 'brace', note: 'Forte contro Rovo.' },
    { name: 'Vortice di Brace', cost: 2, dice: [2, 6], essence: 'brace', inflicts: 'inFiamme', note: 'Incendia per 3 turni.' },
    { name: 'Urlo Rovente', cost: 2, essence: 'brace', defenseDown: 2, note: '-2 Difesa al nemico per 3 turni.' },
    { name: 'Sangue di Drago', cost: 5, dice: [4, 8], essence: 'brace', fumbleDice: [1, 8], note: 'Con un 1 Axel si ferisce.' },
  ] },
};

/** Oggetti personali: effetti in docs/04-eroi.md. Il +1 al danno vale come +1 Potere. */
export interface Relic { name: string; aim: number; power?: number; effect: string; improve: (move: Move) => Move }
export const RELICS: Record<HeroId, Relic> = {
  ludo: { name: 'Arco di Perin', aim: 1, power: 1, effect: '+1 Mira, +1 danno. Lama Curva diventa Freccia dal Nulla.',
    improve: (move) => (move.name === 'Lama Curva' ? { ...move, name: 'Freccia dal Nulla', dice: [1, 8] } : move) },
  axel: { name: 'Bastone magico', aim: 1, effect: '+1 Mira. Le mosse da 2 o più Fiato costano 1 in meno.',
    improve: (move) => (move.cost >= 2 ? { ...move, cost: move.cost - 1 } : move) },
  esau: { name: 'Teschio delle maledizioni', aim: 1, effect: '+1 Mira. La paura dura di più e Sussurro Viola toglie 1 Difesa.',
    improve: (move) => (move.name === 'Sussurro Viola' ? { ...move, defenseDown: 1, defenseDownTurns: 2, note: '-1 Difesa al nemico per 2 turni.' }
      : move.inflicts === 'spaventato' ? { ...move, longer: 1 } : move) },
  sigrid: { name: 'Artiglio', aim: 1, power: 1, effect: "+1 Mira, +1 danno. Pugno di Pietra diventa Colpo d'Artiglio.",
    improve: (move) => (move.name === 'Pugno di Pietra' ? { ...move, name: "Colpo d'Artiglio", dice: [1, 10] } : move) },
};
