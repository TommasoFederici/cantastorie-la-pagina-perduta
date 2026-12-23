import type { Dice, Essence, Fighter, Move, StatusKind } from '../core/fighter';
import type { EncounterGroup } from '../core/encounters';
import { BOSS_FOES, type BossId } from './bosses';
import { CULTISTS, type CultistId } from './cultists';

export type CreatureId = 'spinello' | 'radicante' | 'sporone' | 'tintore' | 'mugnaio' | 'becchino' | 'ragno';

export type FoeId = CreatureId | CultistId | BossId | 'bandecus';
/** Comportamenti particolari, risolti in core/battle.ts. */
export type Trait = 'prayer' | 'aim' | 'fervor' | 'sermon' | 'dye' | 'bill' | 'roots' | 'dragon';
/** Scelte del giocatore che Bandecus commenta finché è annoiato. */
export type Remark = 'move' | 'item' | 'switch' | 'hide' | 'crit' | 'fumble';

export interface Foe {
  name: string; essence?: Essence; intro: string;
  hp?: number; aim?: number; power?: number; defense?: number; speed: number;
  trait?: Trait; noFlee?: boolean;
  /** Dado d'attacco per livello, se diverso da quello comune. */
  dice?: Partial<Record<number, Dice>>;
  remarks?: Record<Remark, string>;
  attack: string;
  bonusVsGrappled?: Dice;
  special?: { name: string; dice: Dice; inflicts: StatusKind };
  skipChance?: number; poisonOnDeath?: boolean; reward?: number;
  /** Moltiplicatore di esperienza dei capi: piena per tutta la squadra, anche chi è KO. */
  lesson?: number;
}
interface Creature extends Foe { group: EncounterGroup }

export const CREATURES: Record<CreatureId, Creature> = {
  spinello: { name: 'Spinello', group: 'arbusti', essence: 'rovo', speed: 8, hp: 0.8, attack: 'Graffio', intro: 'Piccolo, spinoso e già offeso.' },
  radicante: { name: 'Radicante', group: 'arbusti', essence: 'rovo', speed: 3, attack: 'Frustata',
    special: { name: 'Morsa di Radici', dice: [1, 4], inflicts: 'avvinghiato' }, intro: 'Il terreno si muove. Non dovrebbe.' },
  sporone: { name: 'Sporone', group: 'arbusti', essence: 'miasma', speed: 4, attack: 'Sbuffo', poisonOnDeath: true, intro: 'Trattiene il fiato. Per ora.' },
  tintore: { name: 'Tintore Slavato', group: 'nonMorti', essence: 'ossa', speed: 5, power: -1, attack: 'Manata Scolorita', intro: 'Ha perso il colore e la pazienza.' },
  mugnaio: { name: 'Mugnaio Annegato', group: 'nonMorti', essence: 'ossa', speed: 2, hp: 1.4, attack: 'Sacco Fradicio', intro: 'Gocciola con aria di rimprovero.' },
  becchino: { name: 'Becchino Smemorato', group: 'nonMorti', essence: 'ossa', speed: 4, power: 2, skipChance: 0.2, attack: 'Badilata', intro: 'Ti cerca nel registro. Non ricorda la pagina.' },
  ragno: { name: 'Ragno gigante', group: 'ragni', essence: 'miasma', speed: 7, hp: 1.2, attack: 'Morso', bonusVsGrappled: [1, 6], reward: 2,
    special: { name: 'Tela Vischiosa', dice: [1, 4], inflicts: 'avvinghiato' }, intro: 'Otto occhi, tutti su di te.' },
};

export interface Enemy extends Fighter {
  id: FoeId; intro: string; special: Move | undefined;
  trait: Trait | undefined; noFlee: boolean;
  /** Il Balestriere ha preso la mira. */
  aiming: boolean;
  /** Il Predicatore ha perso il filo e salta il turno. */
  lostThread: boolean;
  skipChance: number; poisonOnDeath: boolean; reward: number; lesson: number | undefined;
  /** Turni già giocati: Mastro Indaco si ritinge ogni tre. */
  rounds: number;
  /** Danni che il Contabile ha messo in conto per il prossimo colpo. */
  bill: number;
  /** Suor Gramigna si cura finché i rovi sono vivi. */
  rooted: boolean;
  /** Bandecus: seconda fase, fiato trattenuto, attacchi prima del prossimo soffio. */
  offended: boolean; inhaling: boolean; untilBreath: number;
  remarks: Partial<Record<Remark, string>>;
  /** Impietrito da Quello Dietro di Me: salta il prossimo turno. */
  stunned: boolean;
}

export const FOES: Record<FoeId, Foe> = { ...CREATURES, ...CULTISTS, ...BOSS_FOES };

export function createFoe(id: FoeId, level: number): Enemy {
  const c = FOES[id];
  const g = level - 3;
  const up = Math.max(0, g);
  const maxHp = Math.max(4, Math.round((18 + 4 * g) * (c.hp ?? 1)));
  const attack: Move = { name: c.attack, cost: 0, dice: c.dice?.[level] ?? (level >= 7 ? [1, 10] : [1, 6]), essence: c.essence, note: '',
    ...(c.bonusVsGrappled && { bonusVsGrappled: c.bonusVsGrappled }) };
  return {
    id, name: c.name, level, essence: c.essence, intro: c.intro, maxHp, hp: maxHp,
    trait: c.trait, noFlee: c.noFlee ?? false, aiming: false, lostThread: false,
    aim: 4 + (c.aim ?? 0) + Math.floor(up / 3), power: 2 + Math.floor(up / 2) + (c.power ?? 0),
    defense: 11 + Math.floor(up / 3) + (c.defense ?? 0), speed: c.speed, maxFatigue: 0, fatigue: 0,
    moves: [attack], special: c.special && { ...c.special, cost: 0, essence: c.essence, note: '' },
    skipChance: c.skipChance ?? 0, poisonOnDeath: c.poisonOnDeath ?? false, reward: c.reward ?? 1, lesson: c.lesson,
    rounds: 0, bill: 0, rooted: c.trait === 'roots', offended: false, inhaling: false, untilBreath: 0, remarks: { ...c.remarks },
    status: undefined, scared: 0, hidden: false, powerUp: 0, fury: undefined, powerDown: undefined, defenseDown: undefined, stunned: false,
  };
}

export const creaturesIn = (group: EncounterGroup): CreatureId[] =>
  (Object.keys(CREATURES) as CreatureId[]).filter((id) => CREATURES[id].group === group);
