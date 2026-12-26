import type { Dice, Essence, Fighter, Move, StatusKind } from '../core/fighter';
import type { EncounterGroup } from '../core/encounters';
import { BOSS_FOES, type BossId } from './bosses';
import { CULTISTS, type CultistId } from './cultists';
import { GOBLINS, type GoblinId } from './goblins';

export type CreatureId = 'spinello' | 'radicante' | 'sporone' | 'minatore' | 'panettiere' | 'becchino' | 'ragno';

export type FoeId = CreatureId | CultistId | BossId | GoblinId | 'bandecus';
/** Comportamenti particolari, risolti in core/battle.ts. */
export type Trait = 'prayer' | 'aim' | 'fervor' | 'sermon' | 'dress' | 'orders' | 'roots' | 'dragon' | 'courage' | 'pot' | 'plural';
/** Scelte del giocatore che Bandecus commenta finché è annoiato. */
export type Remark = 'move' | 'item' | 'guard' | 'hide' | 'crit' | 'fumble';

export interface Foe {
  name: string; essence?: Essence; intro: string;
  hp?: number; aim?: number; power?: number; defense?: number; speed: number;
  trait?: Trait; noFlee?: boolean;
  /** Dado d'attacco per livello, se diverso da quello comune. */
  dice?: Partial<Record<number, Dice>>;
  remarks?: Record<Remark, string>;
  attack: string;
  bonusVsGrappled?: Dice;
  special?: { name: string; dice: Dice; inflicts: StatusKind; targets?: 1 | 2 | 4 };
  skipChance?: number; reward?: number;
  /** Colpo con 1d8 in più, il turno dopo averne saltato uno. */
  recall?: string;
  /** Avvelena chi lo abbatte da vicino. */
  poisonOnDeath?: boolean;
  /** Attacco che prende il posto di quello normale contro chi è avvinghiato: cura chi lo usa. */
  drain?: string;
  /** Punti di Difesa tolti per 2 turni a ogni colpo a segno. */
  defenseDown?: number;
  /** Fatica che ogni colpo a segno aggiunge all'eroe. */
  tires?: number;
  /** Usa `special` nei primi turni, una volta per fiala. */
  vials?: number;
  /** Punge chi lo colpisce da vicino. */
  thorns?: boolean;
  /** Moltiplicatore di esperienza dei capi: piena per tutta la squadra, anche chi è KO. */
  lesson?: number;
}
interface Creature extends Foe { group: EncounterGroup }

/** Dado di chi colpisce piano: 1d4, dal livello 7 1d8. */
const SMALL_DICE: Foe['dice'] = Object.fromEntries(Array.from({ length: 12 }, (_, i): [number, Dice] => [i + 1, i < 6 ? [1, 4] : [1, 8]]));

export const CREATURES: Record<CreatureId, Creature> = {
  spinello: { name: 'Spinello', group: 'arbusti', essence: 'rovo', speed: 2, hp: 1.2, power: -2, defense: 1, attack: 'Rotolata', thorns: true, intro: 'Piccolo, spinoso, occhi rossi. Dice che è allergia.' },
  radicante: { name: 'Radicante', group: 'arbusti', essence: 'rovo', speed: 2, hp: 1.2, power: -2, defense: 1, dice: SMALL_DICE, attack: 'Frustata', drain: 'Sorso di Linfa',
    special: { name: 'Morsa di Radici', dice: [1, 4], inflicts: 'avvinghiato' }, intro: 'Il terreno si muove. Non dovrebbe.' },
  sporone: { name: 'Sporone', group: 'arbusti', essence: 'miasma', speed: 6, hp: 0.8, power: 1, attack: 'Sbuffo', poisonOnDeath: true, intro: 'Tossisce apposta. Verso di te.' },
  minatore: { name: 'Minatore Sepolto', group: 'nonMorti', essence: 'ossa', speed: 6, hp: 0.75, power: 1, attack: 'Picconata', defenseDown: 1, intro: 'Scava ancora. Nessuno gli ha detto di smettere.' },
  panettiere: { name: 'Panettiere Secco', group: 'nonMorti', essence: 'ossa', speed: 2, hp: 1.25, power: -2, defense: 1, attack: 'Filone Raffermo', tires: 1, intro: 'Il pane è di ieri. Lui di molto prima.' },
  becchino: { name: 'Becchino Smemorato', group: 'nonMorti', essence: 'ossa', speed: 5, hp: 0.9, power: 2, defense: -1, skipChance: 0.2, attack: 'Badilata', recall: 'Badilata Memorabile', intro: 'Ti cerca nel registro. Non ricorda la pagina.' },
  ragno: { name: 'Ragno gigante', group: 'ragni', essence: 'miasma', speed: 8, power: 1, attack: 'Morso', bonusVsGrappled: [1, 6], reward: 2,
    special: { name: 'Tela Vischiosa', dice: [1, 4], inflicts: 'avvinghiato' }, intro: 'Otto occhi, tutti su di te.' },
};

export interface Enemy extends Fighter {
  id: FoeId; intro: string; special: Move | undefined;
  trait: Trait | undefined; noFlee: boolean;
  /** Preghiera Sbagliata: assente finché non ne recita una, vero se l'ha recitata nell'ultimo turno. */
  prayed: boolean | undefined;
  /** Turni in cui lo Zelota urla ancora: i colpi gli fanno metà danno. */
  shouting: number;
  /** Ha finito la voce: ancora un attacco, poi ricomincia a urlare. */
  hoarse: boolean;
  /** Fiale rimaste all'Avvelenatrice. */
  vials: number | undefined;
  /** Eroe che il Balestriere ha preso di mira. */
  aiming: string | undefined;
  /** Pagina del prossimo Sermone, da 1 a 3. */
  page: number;
  /** L'ultimo turno il Predicatore ha recitato: ora tocca alla Bastonata. */
  preached: boolean;
  /** Il Predicatore ha perso il filo e salta il turno. */
  lostThread: boolean;
  skipChance: number; poisonOnDeath: boolean; reward: number; lesson: number | undefined;
  recall: Move | undefined;
  /** Ha saltato il turno: al prossimo usa `recall`. */
  remembering: boolean;
  /** Solo contro chi è avvinghiato. */
  drain: Move | undefined;
  /** PF persi da chi lo colpisce da vicino. */
  thorns: number;
  /** Turni già giocati: Madama Cocciniglia cambia abito ogni tre, Broumotto cambia ordine a ognuno. */
  rounds: number;
  /** Turni tra un cambio d'abito e l'altro. */
  dressEvery: number;
  /** Suor Gramigna si cura finché i rovi sono vivi. */
  rooted: boolean;
  /** Suor Gramigna li ha già fatti ricrescere: succede una volta sola. */
  bloomed: boolean;
  /** Il Corazzato ha ancora la pentola in testa. */
  potted: boolean;
  /** Bandecus: seconda fase, fiato trattenuto, azioni prima del soffio o di riprendere fiato, prossimo colpo largo. */
  offended: boolean; inhaling: boolean; untilBreath: number; sweeping: boolean;
  remarks: Partial<Record<Remark, string>>;
  /** Impietrito da Quello Dietro di Me: salta il prossimo turno. */
  stunned: boolean;
  /** Capo, Gozzo o Bandecus: la paura lo ferma meno spesso. */
  chief: boolean;
  /** Ha perso l'ultima azione per la paura: la prossima non la perde. */
  hesitated: boolean;
  /** Preso alle spalle: salta il primo turno. */
  surprised?: boolean;
}

export const FOES: Record<FoeId, Foe> = { ...CREATURES, ...CULTISTS, ...GOBLINS, ...BOSS_FOES };

/** Cosa si legge la prima volta che quel tipo di nemico esita per la paura, in uno scontro. */
export const FREEZES: Record<FoeId, (name: string) => string> = {
  spinello: (name) => `${name} trema tutto e non attacca. Dice che è allergia.`,
  radicante: (name) => `${name} torna sottoterra per un attimo. Lì non lo guarda nessuno.`,
  sporone: (name) => `${name} trattiene la tosse e spera di passare inosservato.`,
  minatore: (name) => `${name} smette di scavare. È la prima volta.`,
  panettiere: (name) => `${name} si nasconde dietro un filone. Non basta.`,
  becchino: (name) => `${name} per una volta ricorda tutto, e non si muove.`,
  ragno: (name) => `${name} chiude gli occhi e resta fermo. Ci mette un po': sono otto.`,
  novizio: (name) => `${name} si nasconde dietro il falcetto. È piccolo, il falcetto.`,
  balestriere: (name) => `${name} chiude anche l'altro occhio, e non tira.`,
  avvelenatrice: (name) => `${name} trema, e le fiale tintinnano. Non attacca.`,
  zelota: (name) => `${name} urla, ma stavolta di paura. Il colpo non arriva.`,
  predicatore: (name) => `${name} cerca la pagina sul coraggio. Manca.`,
  sgherro: (name) => `${name} si fa coraggio. Non ne trova.`,
  corazzato: (name) => `${name} conta fino a tre per farsi forza. Al due ricomincia.`,
  gozzo: (name) => `«Nun tenimmo paura», dice ${name}, e resta dov'è.`,
  cocciniglia: (name) => `A ${name} tremano le mani. Così non si cuce.`,
  broumotto: (name) => `${name} resta dietro il bastone. La chiama strategia.`,
  gramigna: (name) => `${name} abbassa la falce e prega. Per sé, stavolta.`,
  bandecus: (name) => `${name} si ferma e si guarda alle spalle. Negherà tutto.`,
};
/** Le volte dopo, a rotazione. Vanno bene per chiunque. */
export const FREEZES_AGAIN: readonly ((name: string) => string)[] = [
  (name) => `${name} esita, e il momento passa.`,
  (name) => `${name} fa un passo avanti e due indietro.`,
  (name) => `${name} controlla l'ombra alle proprie spalle. Due volte.`,
  (name) => `${name} ci ripensa e non attacca.`,
];

/**
 * Chi preferisce colpire un nemico negli scontri di gruppo. Chi manca sceglie a caso: Gozzo non si mette d'accordo con sé stesso.
 * Balestriere (chi ha preso di mira) e Radicante (chi è avvinghiato) hanno la loro regola in core/skirmish.ts.
 * `lastHitter`: chi lo ha colpito dal suo turno prima; `lastCloseHitter`: solo da vicino. `lowGuard`: la Difesa più bassa.
 * `hurt`: chi è avvinghiato o ferito. `ordered`: chi ha indicato Broumotto. `pack`: chi è stato colpito dal compagno che ha agito prima.
 */
export type Temper = 'lastHitter' | 'lastCloseHitter' | 'unpoisoned' | 'untouched' | 'lowGuard' | 'hurt' | 'ordered' | 'pack';
export const TEMPERS: Partial<Record<FoeId, Temper>> = {
  zelota: 'lastHitter', corazzato: 'lastHitter', spinello: 'lastCloseHitter', avvelenatrice: 'unpoisoned', sporone: 'untouched',
  cocciniglia: 'lowGuard', gramigna: 'hurt', broumotto: 'ordered', novizio: 'ordered', sgherro: 'pack',
};
/** Come Broumotto indica ai novizi chi attaccare, secondo l'ordine che ha appena gridato. */
export const POINTS_AT: Record<'Guardia' | 'Carica' | 'Riposo', (name: string) => string> = {
  Guardia: (name) => `Broumotto indica ${name} col bastone. «Tutti là. Insieme, stavolta.»`,
  Carica: (name) => `Punta ${name}. «Tutti dietro!»`,
  Riposo: (name) => `Broumotto indica ${name} con la pipa. «Riposo per me. Voi, là.»`,
};

export function createFoe(id: FoeId, level: number): Enemy {
  const c = FOES[id];
  const g = level - 3;
  const up = Math.max(0, g);
  const maxHp = Math.max(4, Math.round((18 + 4 * g) * (c.hp ?? 1)));
  const attack: Move = { name: c.attack, cost: 0, dice: c.dice?.[level] ?? (level >= 7 ? [1, 10] : [1, 6]), essence: c.essence, note: '',
    ...(c.tires && { tires: c.tires }), ...(c.bonusVsGrappled && { bonusVsGrappled: c.bonusVsGrappled }), ...(c.defenseDown && { defenseDown: c.defenseDown, defenseDownTurns: 2 }) };
  return {
    id, name: c.name, level, essence: c.essence, intro: c.intro, maxHp, hp: maxHp,
    trait: c.trait, noFlee: c.noFlee ?? false, prayed: undefined, shouting: 0, hoarse: false, vials: c.vials, aiming: undefined, page: 1, preached: false, lostThread: false,
    aim: 4 + (c.aim ?? 0) + Math.floor(up / 3), power: 2 + Math.floor(up / 2) + (c.power ?? 0),
    defense: 11 + Math.floor(up / 3) + (c.defense ?? 0), speed: c.speed, maxFatigue: 0, fatigue: 0,
    moves: [attack], special: c.special && { ...c.special, cost: 0, essence: c.essence, note: '' },
    skipChance: c.skipChance ?? 0, poisonOnDeath: c.poisonOnDeath ?? false, reward: c.reward ?? 1, lesson: c.lesson,
    recall: c.recall ? { ...attack, name: c.recall, bonusDice: [1, 8] } : undefined, remembering: false,
    drain: c.drain ? { ...attack, name: c.drain, drains: true } : undefined,
    thorns: c.thorns ? Math.ceil(level / 4) : 0, rounds: 0, dressEvery: 3, rooted: c.trait === 'roots', bloomed: false, potted: c.trait === 'pot', offended: false, inhaling: false, untilBreath: 0, sweeping: false, remarks: { ...c.remarks },
    status: undefined, scared: 0, hidden: false, fury: undefined, defenseDown: undefined, stunned: false,
    chief: id in BOSS_FOES || c.lesson !== undefined, hesitated: false,
  };
}

export const creaturesIn = (group: EncounterGroup): CreatureId[] =>
  (Object.keys(CREATURES) as CreatureId[]).filter((id) => CREATURES[id].group === group);
