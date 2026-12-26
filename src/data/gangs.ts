import type { BossId } from './bosses';
import { createFoe, type Enemy, type FoeId } from './creatures';
import type { GoblinId } from './goblins';

export type GroupId = BossId | 'bandecus' | 'goblin-1' | 'goblin-2' | 'gozzo';
export interface GroupDef {
  foes: (level: number) => Enemy[];
  /** Vero: caduto il primo, gli altri scappano. Falso: si vince quando cadono tutti. */
  led: boolean;
  background: 'battle-bg' | 'battle-bg-tower' | 'battle-bg-cave';
  /** Azioni del primo nemico per giro. */
  turns?: number;
}

/** `hp` e `power` correggono i numeri comuni: i gregari cadono in uno o due colpi. */
interface Follower { foe: FoeId; name?: string; hp: number; power: number }
interface Gang { followers: readonly Follower[]; /** PF del capo rispetto allo scontro da solo. */ bossHp: number;
  /** Potere in più per livello: in gruppo il capo agisce una volta ogni quattro degli eroi. */ bossPower: number }

/** Livelli in meno rispetto al capo. */
const BEHIND = 2;
/** In gruppo i turni sono meno: gli abiti cambiano più in fretta. */
const GROUP_DRESS_EVERY = 2;

// Numeri fissati col simulatore in tests/skirmish.test.ts.
export const GANGS: Record<BossId, Gang> = {
  cocciniglia: { bossHp: 1.15, bossPower: 0.9, followers: [{ foe: 'zelota', hp: 0.6, power: 1 }, { foe: 'balestriere', hp: 0.7, power: 1 }, { foe: 'avvelenatrice', hp: 0.7, power: 1 }] },
  broumotto: { bossHp: 1.15, bossPower: 1.1, followers: ['Primo Novizio', 'Secondo Novizio', 'Terzo Novizio'].map((name) => ({ foe: 'novizio' as const, name, hp: 0.6, power: 1 })) },
  gramigna: { bossHp: 1.18, bossPower: 1.1, followers: [{ foe: 'radicante', hp: 0.6, power: 2 }, { foe: 'sporone', hp: 0.7, power: 1 }, { foe: 'spinello', hp: 0.6, power: 2 }] },
};

/** Il capo e i suoi tre gregari, il capo per primo. */
export function createGang(id: BossId, level: number): Enemy[] {
  const gang = GANGS[id];
  const boss = createFoe(id, level);
  boss.maxHp = boss.hp = Math.round(boss.maxHp * gang.bossHp);
  boss.power += Math.round(level * gang.bossPower);
  boss.dressEvery = GROUP_DRESS_EVERY;
  return [boss, ...gang.followers.map(({ foe, name, hp, power }) => {
    const follower = createFoe(foe, level - BEHIND);
    follower.maxHp = follower.hp = Math.round(follower.maxHp * hp);
    follower.power += power;
    if (name) follower.name = name;
    return follower;
  })];
}

const gang = (id: BossId): GroupDef => ({ foes: (level) => createGang(id, level), led: true, background: 'battle-bg' });
/** Correzioni ai PF e al Potere di una banda di goblin. `lesson`: quanta esperienza dà in più, a parità di monete. */
interface Tuning { hp: number; power: number; lesson?: number }
/** Il primo scontro si fa senza borsa né oggetti personali. */
const BARE: Tuning = { hp: 1.1, power: 8 };
/** L'esperienza in più è quella del terzo scontro, che non c'è più: chi arriva qui al livello 10 deve essere al 12 davanti a Bandecus. */
const FULL: Tuning = { hp: 1.2, power: 8, lesson: 1.3 };
/** Con Gozzo i gregari contano meno: colpisce già lui. */
const COURT: Tuning = { hp: 0.64, power: 3 };
function goblins(level: number, ids: readonly GoblinId[], { hp, power, lesson }: Tuning): Enemy[] {
  return ids.map((id, i) => {
    const foe = createFoe(id, level);
    if (id === 'gozzo') return foe;
    foe.maxHp = foe.hp = Math.round(foe.maxHp * hp);
    foe.power += power;
    if (lesson) foe.lesson = foe.reward * lesson;
    if (ids.indexOf(id) !== i) foe.name = `Altro ${foe.name}`;
    return foe;
  });
}
const band = (ids: readonly GoblinId[], tuning: Tuning): GroupDef => ({ foes: (level) => goblins(level, ids, tuning), led: false, background: 'battle-bg-cave' });

/** PF di Bandecus rispetto a `BOSS_FOES`. Numero fissato col simulatore: tests/bosses.test.ts e tests/dragon.test.ts. */
const DRAGON_HP = 1.02;
function dragon(level: number): Enemy[] {
  const foe = createFoe('bandecus', level);
  foe.maxHp = foe.hp = Math.round(foe.maxHp * DRAGON_HP);
  return [foe];
}

/** Gli scontri che si giocano in gruppo. */
export const GROUPS: Record<GroupId, GroupDef> = {
  cocciniglia: gang('cocciniglia'), broumotto: gang('broumotto'), gramigna: gang('gramigna'),
  'goblin-1': band(['sgherro', 'sgherro'], BARE), 'goblin-2': band(['sgherro', 'sgherro', 'corazzato'], FULL),
  gozzo: { foes: (level) => goblins(level, ['gozzo', 'sgherro', 'sgherro', 'corazzato'], COURT), led: true, background: 'battle-bg-cave' },
  bandecus: { foes: dragon, led: true, background: 'battle-bg-tower', turns: 2 },
};
