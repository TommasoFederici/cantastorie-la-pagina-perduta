import type { BrewId } from './brews';

export type Essence = 'brace' | 'acciaio' | 'astro' | 'ombra' | 'rovo' | 'ossa' | 'miasma';
export type StatusKind = 'avvelenato' | 'inFiamme' | 'spaventato' | 'avvinghiato';
/** Dono di un eroe, sempre attivo. Effetti in core/battle.ts. */
export type Passive = 'sangueCaldo' | 'pelleDura' | 'contropiede' | 'hoContato';
export type Dice = readonly [count: number, sides: number];

export interface Move {
  name: string;
  cost: number;
  /** Assente per le mosse che non fanno danno. */
  dice?: Dice;
  essence: Essence | undefined;
  note: string;
  hitBonus?: number;
  damageFactor?: number;
  critFrom?: number;
  critFromHidden?: number;
  actsLast?: boolean;
  inflicts?: StatusKind;
  /** Turni in più per lo stato inflitto. */
  longer?: number;
  /** PF persi da chi la usa. */
  recoil?: number;
  /** Si ferisce con questo dado se esce 1. */
  fumbleDice?: Dice;
  /** Furia: Potere in più e un quarto dei danni in meno per 3 turni. */
  fury?: number;
  /** Se colpisce, di quanti numeri si allarga il critico del prossimo attacco di chi la usa contro lo stesso bersaglio. */
  exposes?: number;
  /** Colpisce senza tirare il d20. */
  sureHit?: boolean;
  /** Se manca fa comunque metà danni, tranne che con un 1. */
  halfOnMiss?: boolean;
  /** Dadi in più se chi la usa è stato colpito in questo turno. */
  bonusIfHurt?: Dice;
  /** Dadi in più contro un bersaglio in fiamme. */
  bonusVsBurning?: Dice;
  /** Contro chi ha paura il contraccolpo diventa una cura: metà del danno fatto. */
  pact?: boolean;
  /** Chi ha già paura salta il turno, una volta per battaglia. */
  petrifies?: boolean;
  /** Punti di Difesa tolti al bersaglio. Le mosse che fanno danno devono colpire. */
  defenseDown?: number;
  /** Durata di `defenseDown`, 3 turni se assente. */
  defenseDownTurns?: number;
  /** Chi la usa tocca il bersaglio: le spine pungono. */
  contact?: boolean;
  /** Fatica in più a chi viene colpito. */
  tires?: number;
  /** Cura chi la usa di metà del danno fatto. */
  drains?: boolean;
  hides?: boolean;
  /** Solo in gruppo: danno agli altri nemici quando colpisce. */
  splash?: Dice;
  /** Dadi in più, sempre. */
  bonusDice?: Dice;
  /** Dadi in più contro un bersaglio avvinghiato. */
  bonusVsGrappled?: Dice;
  /** Solo per i nemici in gruppo: eroi colpiti, se ce ne sono abbastanza in piedi. 4 prende anche chi è nascosto. */
  targets?: 1 | 2 | 4;
  /** Chi è nascosto o in guardia ne prende metà. */
  sheltered?: boolean;
}
/** Moltiplicatore del danno per numero di bersagli davvero colpiti. */
export const SPREAD = { 1: 1, 2: 0.65, 3: 0.5, 4: 0.4 };

export interface Status { kind: Exclude<StatusKind, 'spaventato'>; turns: number }

export interface Fighter {
  id: string; name: string; level: number; essence: Essence | undefined;
  maxHp: number; hp: number; aim: number; power: number; defense: number; speed: number;
  /** Parte da 0 e sale con le mosse: al massimo restano solo quelle gratuite. */
  fatigue: number; maxFatigue: number;
  moves: Move[];
  passive?: Passive | undefined;
  status: Status | undefined;
  /** Attacchi ancora tirati con la paura. Convive con un altro stato. Regole e numeri: `FEAR` in core/battle.ts. */
  scared: number;
  hidden: boolean;
  fury: { power: number; turns: number } | undefined;
  defenseDown: { amount: number; turns: number } | undefined;
  /** Chi sa dove colpirlo, e quanto prima fa critico: solo il suo prossimo attacco. */
  exposed?: { by: string; amount: number } | undefined;
  /** Pozione rara bevuta in questa battaglia: resta anche fuori dal campo. */
  brew?: { id: BrewId; spent: boolean } | undefined;
}

const STRONG: Partial<Record<Essence, Essence>> = {
  brace: 'rovo', acciaio: 'ossa', astro: 'miasma', rovo: 'astro', ossa: 'brace', miasma: 'acciaio',
};
const WEAK: Partial<Record<Essence, Essence>> = {
  brace: 'ossa', acciaio: 'miasma', astro: 'rovo', rovo: 'brace', ossa: 'acciaio', miasma: 'astro',
};
export function effectiveness(attack: Essence | undefined, target: Essence | undefined): number {
  if (!attack || !target) return 1;
  if (STRONG[attack] === target) return 1.5;
  return WEAK[attack] === target ? 0.75 : 1;
}

/** Toglie ciò che dura solo mentre si è in campo. */
export function clearFieldEffects(fighter: Fighter): void {
  fighter.hidden = false;
  fighter.scared = 0;
  fighter.fury = undefined;
  fighter.defenseDown = undefined;
  if (fighter.status?.kind === 'avvinghiato') fighter.status = undefined;
}

export function restore(fighter: Fighter): void {
  clearFieldEffects(fighter);
  fighter.brew = undefined;
  fighter.status = undefined;
  fighter.hp = fighter.maxHp;
  fighter.fatigue = 0;
}
