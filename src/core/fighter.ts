export type Essence = 'brace' | 'acciaio' | 'astro' | 'ombra' | 'rovo' | 'ossa' | 'miasma';
export type StatusKind = 'avvelenato' | 'inFiamme' | 'spaventato' | 'avvinghiato';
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
  powerUp?: number;
  /** Punti di Difesa tolti al bersaglio. Le mosse che fanno danno devono colpire. */
  defenseDown?: number;
  /** Durata di `defenseDown`, 3 turni se assente. */
  defenseDownTurns?: number;
  hides?: boolean;
  steals?: boolean;
  /** Dadi in più contro un bersaglio avvinghiato. */
  bonusVsGrappled?: Dice;
}

export interface Status { kind: StatusKind; turns: number }

export interface Fighter {
  id: string; name: string; level: number; essence: Essence | undefined;
  maxHp: number; hp: number; aim: number; power: number; defense: number; speed: number;
  maxBreath: number; breath: number;
  moves: Move[];
  status: Status | undefined;
  hidden: boolean;
  powerUp: { amount: number; turns: number } | undefined;
  defenseDown: { amount: number; turns: number } | undefined;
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
  fighter.powerUp = undefined;
  fighter.defenseDown = undefined;
  if (fighter.status?.kind === 'spaventato' || fighter.status?.kind === 'avvinghiato') fighter.status = undefined;
}

export function restore(fighter: Fighter): void {
  clearFieldEffects(fighter);
  fighter.status = undefined;
  fighter.hp = fighter.maxHp;
  fighter.breath = fighter.maxBreath;
}
