import type { Enemy, Remark } from '../data/creatures';
import { clearFieldEffects, effectiveness, type Dice, type Essence, type Fighter, type Move, type Passive, type StatusKind } from './fighter';
import { gainXp, type HeroState } from './heroState';
import type { Rng } from './rng';

export type Side = 'hero' | 'enemy';
export type ItemId = 'infuso' | 'miele';
export interface Bag { coins: number; items: Record<ItemId, number> }
export const ITEMS: Record<ItemId, { name: string; note: string }> = {
  infuso: { name: "Infuso d'ortica", note: '+15 PF e cura il veleno.' },
  miele: { name: 'Miele amaro', note: '-4 Fatica.' },
};

export function applyItem(bag: Bag, item: ItemId, hero: Fighter): void {
  bag.items[item] -= 1;
  if (item === 'infuso') {
    hero.hp = Math.min(hero.maxHp, hero.hp + 15);
    if (hero.status?.kind === 'avvelenato') hero.status = undefined;
  } else hero.fatigue = Math.max(0, hero.fatigue - 4);
}

export type Action =
  | { type: 'move'; index: number }
  | { type: 'item'; item: ItemId }
  | { type: 'switch'; index: number }
  | { type: 'flee' };

export type Outcome = 'hit' | 'miss' | 'crit' | 'fumble';
export type Phase = 'choose' | 'replace' | 'won' | 'lost' | 'fled';

export type EffectKind = StatusKind | 'nascosto' | 'furia' | 'fervore' | 'potere' | 'difesa' | 'mira' | 'bloccato';
/** `left`: turni o attacchi rimasti, se finisce da solo. */
export interface Effect { kind: EffectKind; amount?: number; left?: number }
export interface FighterView {
  id: string; name: string; level: number; hp: number; maxHp: number; fatigue: number; maxFatigue: number;
  status: Exclude<StatusKind, 'spaventato'> | undefined; scared: boolean; hidden: boolean; furious: boolean;
  /** Tutto ciò che è in corso, da leggere nella scheda. */
  effects: Effect[];
}
export interface EnemyView extends FighterView {
  essence: Essence | undefined;
  /** Ciò che serve sapere della meccanica di un capo. */
  note: string;
  /** Solo dopo che Esau l'ha contata. */
  defense: number | undefined;
  /** Variante del disegno. */
  look: 'rovo' | 'ossa' | 'offeso' | undefined;
}
export interface View { hero: FighterView; enemy: EnemyView; active: number }
/** Come si arriva al danno di un attacco: (dadi + power) × factor, arrotondato. */
export interface DamageRoll { rolls: readonly { sides: number; value: number }[]; power: number; factor: number; crit: boolean }
type EventBody =
  /** `by` e `move`: annuncio di una mossa, con chi la usa. */
  | { type: 'text'; text: string; by?: Side; move?: string; passive?: Passive | undefined }
  | { type: 'roll'; side: Side; die: number; /** Il dado scartato di un tiro con vantaggio. */ other?: number | undefined; bonus: number; target: number; outcome: Outcome; text: string }
  /** `roll` c'è solo per gli attacchi: veleno, fiamme e contraccolpi non mostrano dadi. */
  | { type: 'damage'; side: Side; amount: number; roll?: DamageRoll | undefined; text: string; passive?: Passive | undefined }
  | { type: 'switch'; text: string };
/** Ogni evento porta con sé la situazione in quel momento: l'interfaccia la mostra e basta. */
export type BattleEvent = EventBody & { view: View };

const SCARED_FOR = 2;
const STATUS_TURNS: Record<Exclude<StatusKind, 'spaventato'>, number> = { avvelenato: Infinity, inFiamme: 3, avvinghiato: Infinity };
const STATUS_TEXT: Record<StatusKind, string> = {
  avvelenato: 'ha il veleno in corpo', inFiamme: 'va a fuoco', spaventato: 'ha paura', avvinghiato: 'resta in trappola',
};
/** Meccaniche dei capi, tarate in tests/bosses.test.ts. */
export const DYE_EVERY = 3;
const DYES: readonly Essence[] = ['miasma', 'rovo', 'ossa'];
const DYE_TEXT: Partial<Record<Essence, string>> = { miasma: 'verde acido, essenza Miasma', rovo: 'verde bosco, essenza Rovo', ossa: 'avorio, essenza Ossa' };
/** Danni in più per ogni colpo subito dal Contabile. */
export const billPerHit = (level: number): number => Math.floor(level / 2);
/** PF che Suor Gramigna recupera a fine turno. */
export const rootsHeal = (level: number): number => Math.floor(level * 0.7);
const BREATH: Dice = [4, 8];
/** Attacchi normali tra un Soffio di Miasma e l'annuncio del successivo. */
const BREATH_PAUSE = 2;
/** Attacco Furtivo: dadi in più al primo attacco di chi è nascosto. */
const SNEAK: Dice = [2, 6];
const COUNTER: Dice = [1, 6];
const FURY_TURNS = 3;
/** Turni in campo di Esau prima di svelare la Difesa. */
const COUNT_TURNS = 2;
const FUMBLES = [
  'colpisce con decisione il punto sbagliato.',
  'inciampa su un sasso. Era lì da sempre.',
  'si distrae a guardare il dado.',
  'manca così tanto che il nemico quasi si scusa.',
];

function effectsOf(f: Fighter): Effect[] {
  const list: Effect[] = [];
  if (f.status) list.push({ kind: f.status.kind, ...(Number.isFinite(f.status.turns) && { left: f.status.turns }) });
  if (f.scared) list.push({ kind: 'spaventato', left: f.scared });
  if (f.hidden) list.push({ kind: 'nascosto' });
  // Il turno in cui si usa non conta.
  if (f.fury) list.push({ kind: 'furia', left: Math.min(FURY_TURNS, f.fury.turns) });
  if (f.powerUp) list.push({ kind: 'fervore', amount: f.powerUp });
  if (f.powerDown) list.push({ kind: 'potere', amount: -f.powerDown.amount, left: f.powerDown.turns });
  if (f.defenseDown) list.push({ kind: 'difesa', amount: -f.defenseDown.amount, left: f.defenseDown.turns });
  return list;
}
const viewOf = (f: Fighter): FighterView => ({
  id: f.id, name: f.name, level: f.level, hp: f.hp, maxHp: f.maxHp, fatigue: f.fatigue, maxFatigue: f.maxFatigue,
  status: f.status?.kind, scared: f.scared > 0, hidden: f.hidden, furious: !!f.fury, effects: effectsOf(f),
});
const defenseOf = (f: Fighter): number => f.defense - (f.defenseDown?.amount ?? 0);
function enemyView(e: Enemy, counted: boolean): EnemyView {
  const left = DYE_EVERY - (e.rounds % DYE_EVERY);
  const note = {
    dye: left === 1 ? 'Si ritinge a fine turno' : `Si ritinge tra ${left} turni`, bill: e.bill ? `In conto: +${e.bill} danni` : '',
    roots: e.rooted ? 'I rovi la curano' : 'Rovi spezzati', dragon: e.inhaling ? 'Trattiene il fiato' : '',
  }[e.trait as string] ?? (e.remembering ? 'Sta per ricordarsi' : '');
  const look = e.trait === 'dye' && (e.essence === 'rovo' || e.essence === 'ossa') ? e.essence : e.offended ? 'offeso' : undefined;
  const view = viewOf(e);
  if (e.aiming) view.effects.push({ kind: 'mira' });
  if (e.stunned || e.lostThread) view.effects.push({ kind: 'bloccato', left: 1 });
  return { ...view, essence: e.essence, note, look, defense: counted ? defenseOf(e) : undefined };
}

export const total = (rolls: DamageRoll['rolls']): number => rolls.reduce((sum, { value }) => sum + value, 0);

export class Battle {
  phase: Phase = 'choose';
  active: number;
  private events: BattleEvent[] = [];
  private readonly fought = new Set<number>();
  private stolen = false;
  private petrified = false;
  /** Il nemico ha colpito l'eroe in questo turno. */
  private heroHurt = false;
  private toughened = false;
  private studied = 0;
  /** Il colpo che ha abbattuto il nemico era a contatto. */
  private felledClose = false;

  constructor(readonly party: HeroState[], readonly enemy: Enemy, readonly bag: Bag, private readonly rng: Rng,
    /** Quota di monete persa in caso di sconfitta. */
    private readonly penalty = 0.1) {
    this.active = party.findIndex((hero) => hero.hp > 0);
    if (this.active < 0) throw new Error('Nessun eroe può combattere');
    this.fought.add(this.active);
  }

  get hero(): HeroState { return this.party[this.active]!; }
  view(): View { return { hero: viewOf(this.hero), enemy: enemyView(this.enemy, this.counted), active: this.active }; }

  private get counted(): boolean { return this.studied >= COUNT_TURNS; }

  /** Motivo per cui l'azione non si può fare, oppure undefined. */
  refusal(action: Action): string | undefined {
    if (this.phase !== 'choose' && !(this.phase === 'replace' && action.type === 'switch')) return 'Non ora.';
    const grappled = this.phase === 'choose' && this.hero.status?.kind === 'avvinghiato';
    switch (action.type) {
      case 'move': {
        const move = this.hero.moves[action.index];
        if (!move) return 'Mossa sconosciuta.';
        return this.hero.fatigue + move.cost > this.hero.maxFatigue ? 'Troppa Fatica.' : undefined;
      }
      case 'item': return this.bag.items[action.item] > 0 ? undefined : 'Finito.';
      case 'switch': {
        const target = this.party[action.index];
        if (!target || target.hp <= 0) return 'Non è in grado di combattere.';
        if (action.index === this.active) return 'È già in campo.';
        return grappled ? 'Avvinghiato: niente cambio.' : undefined;
      }
      case 'flee': if (this.enemy.noFlee) return 'Da questo scontro non si scappa.';
        return grappled ? 'Avvinghiato: niente fuga.' : undefined;
    }
  }

  /** Risolve l'azione e il resto del turno. */
  act(action: Action): BattleEvent[] {
    const refusal = this.refusal(action);
    if (refusal) throw new Error(refusal);
    this.events = [];
    this.heroHurt = false;

    if (this.phase === 'replace') {
      this.enter((action as { index: number }).index);
      this.phase = 'choose';
      return this.events;
    }

    if (action.type === 'move') {
      const move = this.hero.moves[action.index]!;
      this.remark(move.hides ? 'hide' : 'move');
      const heroFirst = !move.actsLast && (this.hero.speed === this.enemy.speed ? this.d(20) > 10 : this.hero.speed > this.enemy.speed);
      if (heroFirst) { this.useMove('hero', move); this.enemyTurn(); } else { this.enemyTurn(); this.useMove('hero', move); }
    } else {
      if (action.type !== 'flee') this.remark(action.type);
      if (action.type === 'item') this.useItem(action.item);
      else if (action.type === 'switch') { clearFieldEffects(this.hero); this.enter(action.index); }
      else if (this.tryFlee()) return this.events;
      this.enemyTurn();
    }
    this.endRound();
    return this.events;
  }

  private d(sides: number): number { return 1 + Math.floor(this.rng() * sides); }
  private throwDice([count, sides]: Dice): DamageRoll['rolls'] { return Array.from({ length: count }, () => ({ sides, value: this.d(sides) })); }
  private sum(dice: Dice): number { return total(this.throwDice(dice)); }
  private emit(event: EventBody): void { this.events.push({ ...event, view: this.view() }); }
  /** `passive`: la passiva dell'eroe che ha appena fatto effetto. */
  private say(text: string, passive?: Passive): void { this.emit({ type: 'text', text, passive }); }
  private announce(by: Side, move: string, text = `${this.fighter(by).name} usa ${move}!`, passive?: Passive): void { this.emit({ type: 'text', text, by, move, passive }); }
  private fighter(side: Side): Fighter { return side === 'hero' ? this.hero : this.enemy; }

  private enter(index: number): void {
    this.active = index;
    this.fought.add(index);
    this.emit({ type: 'switch', text: `Tocca a ${this.hero.name}!` });
  }

  private useItem(item: ItemId): void {
    const hero = this.hero;
    applyItem(this.bag, item, hero);
    this.say(`${hero.name} usa ${ITEMS[item].name}. ${ITEMS[item].note}`);
  }

  private tryFlee(): boolean {
    const die = this.d(20);
    const target = 10 + this.enemy.speed;
    const ok = die + this.hero.speed >= target;
    this.emit({ type: 'roll', side: 'hero', die, bonus: this.hero.speed, target, outcome: ok ? 'hit' : 'miss',
      text: ok ? 'Il gruppo si ritira. Con dignità, più o meno.' : 'La fuga non riesce!' });
    if (ok) { this.phase = 'fled'; this.leaveField(); }
    return ok;
  }

  private enemyTurn(): void {
    if (this.enemy.hp <= 0 || this.hero.hp <= 0) return;
    if (this.enemy.stunned) { this.enemy.stunned = false; this.say(`${this.enemy.name} non osa muoversi.`); return; }
    const enemy = this.enemy;
    if (enemy.remembering) {
      enemy.remembering = false;
      this.say(`${enemy.name} si ricorda di te.`);
      this.useMove('enemy', enemy.recall!);
      return;
    }
    if (this.rng() < enemy.skipChance) {
      enemy.remembering = !!enemy.recall;
      this.say(`${enemy.name} dimentica cosa stava facendo.`);
      return;
    }
    const attack = enemy.moves[0]!;
    if (enemy.lostThread) { enemy.lostThread = false; this.say(`${enemy.name} ha perso il filo. Sfoglia le pagine.`); return; }
    if (enemy.aiming) {
      enemy.aiming = false;
      this.useMove('enemy', { ...attack, name: 'Dardo Mirato', hitBonus: 5, damageFactor: 2 });
      return;
    }
    if (enemy.trait === 'aim' && this.rng() < 0.3) { enemy.aiming = true; this.say(`${enemy.name} prende la mira con calma...`); return; }
    if (enemy.trait === 'prayer' && this.rng() < 0.3) { this.wrongPrayer(); return; }
    if (enemy.trait === 'fervor' && !enemy.powerUp && enemy.hp * 2 < enemy.maxHp) {
      enemy.powerUp = 2;
      this.say(`${enemy.name} è in preda al fervore: colpisce più forte!`);
    }
    if (enemy.trait === 'dragon' && this.dragonTurn()) return;
    const special = enemy.special;
    const useSpecial = special && !(special.inflicts === 'spaventato' ? this.hero.scared : this.hero.status) && this.rng() < 0.4;
    const held = this.hero.status?.kind === 'avvinghiato';
    const outcome = this.useMove('enemy', useSpecial ? special : (held && enemy.drain) || attack);
    if (useSpecial && enemy.trait === 'sermon' && (outcome === 'miss' || outcome === 'fumble')) enemy.lostThread = true;
  }

  /** Vero se il turno è già speso: ha preso fiato oppure soffiato. */
  private dragonTurn(): boolean {
    const dragon = this.enemy;
    if (!dragon.offended && dragon.hp * 2 < dragon.maxHp) {
      dragon.offended = true;
      dragon.moves = [{ ...dragon.moves[0]!, name: 'Artigliata Offesa' }];
      this.say('Bandecus chiude il libro. «Adesso basta.»');
    }
    if (!dragon.offended) return false;
    if (dragon.inhaling) { this.breathe(); return true; }
    if (dragon.untilBreath > 0) { dragon.untilBreath -= 1; return false; }
    dragon.inhaling = true;
    this.say('Bandecus trattiene il fiato. Le pietre tremano: sta per soffiare!');
    return true;
  }
  /** Colpisce sempre: contano solo chi è in campo e se è nascosto. */
  private breathe(): void {
    const dragon = this.enemy;
    dragon.inhaling = false;
    dragon.untilBreath = BREATH_PAUSE;
    this.announce('enemy', 'Soffio di Miasma');
    const factor = effectiveness('miasma', this.hero.essence);
    const note = this.hero.hidden ? 'Nascosto: il grosso passa sopra.' : factor > 1 ? 'È molto efficace!' : factor < 1 ? 'Fa poco effetto.' : '';
    this.strike('hero', { rolls: this.throwDice(BREATH), power: this.powerOf(dragon), factor: factor * (this.hero.hidden ? 0.5 : 1), crit: false }, note);
    this.tire(dragon);
  }
  /** Un commento per ogni tipo di scelta, una volta sola e solo da annoiato. */
  private remark(kind: Remark): void {
    const text = this.enemy.remarks[kind];
    if (!text || this.enemy.offended) return;
    delete this.enemy.remarks[kind];
    this.say(`Bandecus: «${text}»`);
  }

  private wrongPrayer(): void {
    this.say(`${this.enemy.name} recita una Preghiera Sbagliata!`);
    const roll = this.d(3);
    if (roll === 1) this.hurt('enemy', this.d(4), 'Era quella per i nemici.');
    else if (roll === 2 && !this.hero.scared) this.inflict(this.hero, 'spaventato');
    else {
      this.enemy.hp = Math.min(this.enemy.maxHp, this.enemy.hp + 4);
      this.say(`Funziona, ma sembra sorpreso. ${this.enemy.name} recupera PF.`);
    }
  }

  private powerOf(f: Fighter): number { return f.power + f.powerUp + (f.fury?.power ?? 0) - (f.powerDown?.amount ?? 0); }
  /** Un attacco speso: consuma ciò che dura un certo numero di attacchi. */
  private tire(f: Fighter): void {
    if (f.scared) f.scared -= 1;
    if (f.powerDown && --f.powerDown.turns <= 0) f.powerDown = undefined;
  }

  private useMove(side: Side, move: Move): Outcome | undefined {
    const user = this.fighter(side);
    const other: Side = side === 'hero' ? 'enemy' : 'hero';
    const target = this.fighter(other);
    if (user.hp <= 0 || target.hp <= 0) return undefined;
    // Chi è stato stancato in questo turno usa lo stesso la mossa scelta, ma non supera il massimo.
    user.fatigue = Math.min(user.maxFatigue, user.fatigue + move.cost);
    this.announce(side, move.name);

    if (!move.dice) {
      // Il turno in cui si usa non conta.
      if (move.fury) { user.fury = { power: move.fury, turns: FURY_TURNS + 1 }; this.say(`${user.name} è in preda alla furia!`); }
      if (move.hides) { user.hidden = true; this.say(`${user.name} sparisce alla vista.`); }
      return undefined;
    }

    const sneaky = user.hidden;
    const { outcome, die } = move.sureHit ? { outcome: 'hit' as const, die: 0 } : this.rollToHit(side, user, target, move);
    user.hidden = false;
    const bill = side === 'enemy' ? this.enemy.bill : 0;
    const power = this.powerOf(user) + bill;
    const wasScared = target.scared > 0;
    this.tire(user);

    if (outcome === 'fumble' && move.fumbleDice) this.hurt(side, this.sum(move.fumbleDice), 'La magia sfugge di mano.');
    const hit = outcome === 'hit' || outcome === 'crit';
    let dealt = 0;
    if (hit || (outcome === 'miss' && move.halfOnMiss)) {
      const dice = [move.dice, sneaky && SNEAK, move.bonusDice, target.status?.kind === 'avvinghiato' && move.bonusVsGrappled,
        target.status?.kind === 'inFiamme' && move.bonusVsBurning, this.heroHurt && move.bonusIfHurt].filter((d) => !!d);
      const rolls = Array.from({ length: outcome === 'crit' ? 2 : 1 }, () => dice.flatMap((d) => this.throwDice(d))).flat();
      const factor = effectiveness(move.essence, target.essence);
      const entry = side === 'hero' && this.enemy.trait === 'bill' ? billPerHit(this.enemy.level) : 0;
      this.enemy.bill = side === 'enemy' ? 0 : this.enemy.bill + entry;
      const notes = [bill && `Il conto è saldato: +${bill}.`, factor > 1 ? 'È molto efficace!' : factor < 1 && 'Fa poco effetto.'].filter(Boolean).join(' ');
      dealt = this.strike(other, { rolls, power, factor: factor * (move.damageFactor ?? 1) * (hit ? 1 : 0.5), crit: outcome === 'crit' }, notes, entry ? 'Lo mette in conto.' : '');
      // Sangue Caldo: 19-20 sul d20, oppure 8 sul dado di una mossa che non tira.
      const ignites = hit && user.passive === 'sangueCaldo' && (move.sureHit ? rolls[0]!.value === 8 : die >= 19);
      const inflicts = move.inflicts ?? (ignites ? 'inFiamme' : undefined);
      if (hit) this.aftermath(user, target, outcome, move, inflicts, wasScared);
      if (move.contact && target === this.enemy && target.hp <= 0) this.felledClose = true;
      // Chi lo abbatte non si punge.
      if (hit && move.contact && target === this.enemy && target.hp > 0 && this.enemy.thorns) this.hurt(side, this.enemy.thorns, 'Le spine pungono.');
    }
    if (move.drains && dealt) {
      const healed = Math.min(user.maxHp - user.hp, Math.ceil(dealt / 2));
      if (healed > 0) { user.hp += healed; this.say(`${user.name} beve la linfa e recupera ${healed} PF.`); }
    }
    // Dopo il colpo: tra il d20 e i dadi danno non si parla.
    if (side === 'hero' && target.hp > 0 && (outcome === 'crit' || outcome === 'fumble')) this.remark(outcome);
    if (move.pact && wasScared) {
      const healed = Math.min(user.maxHp - user.hp, Math.floor(dealt / 2));
      if (healed > 0) { user.hp += healed; this.say(`Il patto lo paga ${target.name}: ${user.name} recupera ${healed} PF.`); }
    } else if (move.recoil && user.hp > 1) this.hurt(side, Math.min(move.recoil, user.hp - 1), 'Il patto ha un prezzo.');
    if (!hit && target.passive === 'contropiede' && target.hp > 0 && user.hp > 0) {
      this.announce(other, 'Contropiede', `${target.name} risponde al volo!`, 'contropiede');
      this.strike(side, { rolls: this.throwDice(COUNTER), power: 0, factor: 1, crit: false }, '');
    }
    return outcome;
  }

  private rollToHit(side: Side, user: Fighter, target: Fighter, move: Move): { outcome: Outcome; die: number } {
    const dice = user.hidden ? [this.d(20), this.d(20)] : [this.d(20)];
    const die = Math.max(...dice);
    const known = user.passive === 'hoContato' && this.counted ? 1 : 0;
    const bonus = user.aim + known + (move.hitBonus ?? 0) - (user.scared ? 3 : 0) - (target.hidden ? 5 : 0);
    const defense = defenseOf(target);
    const critFrom = (user.hidden ? move.critFromHidden : undefined) ?? move.critFrom ?? 20;
    const outcome: Outcome = die === 1 ? 'fumble' : die >= critFrom ? 'crit' : die + bonus >= defense ? 'hit' : 'miss';
    const text = outcome === 'fumble'
      ? `${user.name} ${FUMBLES[Math.floor(this.rng() * FUMBLES.length)]!}`
      : { crit: 'Colpo critico!', hit: 'Colpito!', miss: move.halfOnMiss ? 'Mancato! Ma qualcosa arriva lo stesso.' : 'Mancato!' }[outcome];
    this.emit({ type: 'roll', side, die, other: dice.length > 1 ? Math.min(...dice) : undefined, bonus, target: defense, outcome, text });
    return { outcome, die };
  }

  /** Ciò che resta di un colpo andato a segno, oltre al danno. */
  private aftermath(user: Fighter, target: Fighter, outcome: Outcome, move: Move, inflicts: StatusKind | undefined, wasScared: boolean): void {
    if (target === this.enemy && this.enemy.rooted && target.hp > 0 && (outcome === 'crit' || inflicts === 'inFiamme')) {
      this.enemy.rooted = false;
      this.say(`${outcome === 'crit' ? 'Il colpo spezza i rovi' : 'I rovi prendono fuoco'}: ${target.name} non si cura più.`);
    }
    if (move.steals && !this.stolen) this.steal(user);
    if (target.hp <= 0) return;
    this.lowerDefense(target, move);
    if (move.tires && target.fatigue < target.maxFatigue) {
      target.fatigue = Math.min(target.maxFatigue, target.fatigue + move.tires);
      this.say(`Resta sullo stomaco: ${target.name} ha ${move.tires} Fatica in più.`);
    }
    if (move.powerDown) {
      if (!target.powerDown) this.say(`${target.name}: il Potere cala.`);
      target.powerDown = { amount: move.powerDown, turns: 2 };
    }
    if (move.petrifies && wasScared && !this.petrified && target === this.enemy) {
      this.petrified = true;
      this.enemy.stunned = true;
      this.say(`${target.name} guarda dietro ${user.name} e si blocca.`);
    }
    if (inflicts) this.inflict(target, inflicts, move.longer, move.inflicts ? undefined : 'sangueCaldo');
  }

  private steal(thief: Fighter): void {
    this.stolen = true;
    const luck = this.d(6);
    if (luck > 4) {
      const item: ItemId = luck === 6 ? 'miele' : 'infuso';
      this.bag.items[item] += 1;
      this.say(`${thief.name} sfila qualcosa: ${ITEMS[item].name}.`);
      return;
    }
    const coins = 2 + this.d(6);
    this.bag.coins += coins;
    this.say(`${thief.name} sfila ${coins} monete.`);
  }

  /** Non si somma e non sostituisce un calo più forte. */
  private lowerDefense(target: Fighter, move: Move): void {
    if (!move.defenseDown) return;
    const before = target.defenseDown?.amount ?? 0;
    if (move.defenseDown < before) return;
    target.defenseDown = { amount: move.defenseDown, turns: move.defenseDownTurns ?? 3 };
    if (move.defenseDown > before) this.say(`${target.name}: la Difesa cala.`);
  }

  private inflict(target: Fighter, kind: StatusKind, longer = 0, passive?: Passive): void {
    if (kind === 'spaventato') {
      // Chi ha già paura ne riprende la durata piena, senza sommarla.
      const news = !target.scared;
      target.scared = Math.max(target.scared, SCARED_FOR + longer);
      if (news) this.say(`${target.name} ${STATUS_TEXT[kind]}!`);
      return;
    }
    if (target.status) return;
    target.status = { kind, turns: STATUS_TURNS[kind] + longer };
    this.say(`${target.name} ${STATUS_TEXT[kind]}!`, passive);
  }

  private skin(f: Fighter): number { return f.passive !== 'pelleDura' || f.hp * 2 >= f.maxHp ? 1 : f.hp * 4 >= f.maxHp ? 7 / 8 : 3 / 4; }
  /** Quota di danno che passa: furia e Pelle Dura si applicano una dopo l'altra. */
  private guard(f: Fighter): number {
    return this.skin(f) * (f.fury ? 3 / 4 : 1);
  }
  /** Danno di un attacco: porta con sé i dadi, così lo schermo li mostra. Restituisce quanto ha fatto. */
  private strike(side: Side, roll: DamageRoll, note: string, after = ''): number {
    const factor = roll.factor * this.guard(this.fighter(side));
    const amount = Math.max(1, Math.round((total(roll.rolls) + roll.power) * factor));
    if (side === 'hero') this.heroHurt = true;
    this.lose(side, amount, note, after, { ...roll, factor });
    return amount;
  }
  /** Danno senza dadi in vista: veleno, fiamme, contraccolpi. */
  private hurt(side: Side, amount: number, note: string): void { this.lose(side, Math.max(1, Math.round(amount * this.guard(this.fighter(side)))), note); }
  private lose(side: Side, amount: number, note: string, after = '', roll?: DamageRoll): void {
    const target = this.fighter(side);
    const passive = this.skin(target) < 1 ? 'pelleDura' : undefined;
    target.hp = Math.max(0, target.hp - amount);
    this.emit({ type: 'damage', side, amount, roll, passive, text: `${note ? `${note} ` : ''}${target.name} perde ${amount} PF.${after && ` ${after}`}` });
    if (target.passive === 'pelleDura' && !this.toughened && target.hp > 0 && target.hp * 2 < target.maxHp) {
      this.toughened = true;
      this.say(`Pelle Dura: ${target.name} stringe i denti e subisce meno danni.`, 'pelleDura');
    }
  }

  private endRound(): void {
    for (const side of ['hero', 'enemy'] as const) {
      const f = this.fighter(side);
      if (this.hero.hp <= 0 || this.enemy.hp <= 0) break;
      if (f.status?.kind === 'avvelenato') this.hurt(side, Math.max(1, Math.floor(f.maxHp / 10)), 'Il veleno agisce.');
      else if (f.status?.kind === 'inFiamme') {
        this.hurt(side, this.d(4), 'Le fiamme bruciano.');
        if (--f.status.turns <= 0) f.status = undefined;
      } else if (f.status?.kind === 'avvinghiato' && this.d(20) >= 12) { f.status = undefined; this.say(`${f.name} si libera.`); }
      if (f.defenseDown && --f.defenseDown.turns <= 0) f.defenseDown = undefined;
      if (f.fury && --f.fury.turns <= 0) { f.fury = undefined; this.say(`La furia di ${f.name} si spegne.`); }
    }
    if (this.hero.passive === 'hoContato' && this.hero.hp > 0 && this.enemy.hp > 0 && !this.counted) {
      this.studied += 1;
      if (this.counted) this.say(`${this.hero.name} ha contato: la Difesa di ${this.enemy.name} è ${defenseOf(this.enemy)}.`, 'hoContato');
    }
    if (this.enemy.hp <= 0) this.win();
    else this.bossRound();
    if (this.hero.hp <= 0) {
      this.say(`${this.hero.name} è KO!`);
      this.hero.status = undefined;
      clearFieldEffects(this.hero);
      if (this.phase === 'won') return;
      this.phase = this.party.some((hero) => hero.hp > 0) ? 'replace' : 'lost';
      if (this.phase === 'lost') {
        const lost = Math.floor(this.bag.coins * this.penalty);
        this.bag.coins -= lost;
        this.say(lost ? `Il gruppo è sconfitto. Perdi ${lost} monete.` : 'Nessuno resta in piedi.');
      }
    }
  }

  /** Fine turno dei capi: cure di Suor Gramigna e tinta di Mastro Indaco. */
  private bossRound(): void {
    const enemy = this.enemy;
    enemy.rounds += 1;
    if (enemy.rooted && enemy.hp < enemy.maxHp) {
      const healed = Math.min(enemy.maxHp - enemy.hp, rootsHeal(enemy.level));
      enemy.hp += healed;
      this.say(`I rovi si richiudono sulle ferite: ${enemy.name} recupera ${healed} PF.`);
    }
    if (enemy.trait === 'dye' && enemy.rounds % DYE_EVERY === 0) {
      const essence = DYES[(DYES.indexOf(enemy.essence!) + 1) % DYES.length]!;
      enemy.essence = essence;
      enemy.moves = enemy.moves.map((move) => ({ ...move, essence }));
      this.say(`${enemy.name} si rovescia addosso un secchio: ${DYE_TEXT[essence]}!`);
    }
  }

  private win(): void {
    this.phase = 'won';
    this.say(`${this.enemy.name} è al tappeto!`);
    if (this.enemy.poisonOnDeath && this.hero.hp > 0) {
      this.say(this.felledClose ? 'Scoppia in una nuvola di spore.' : 'Scoppia in una nuvola di spore. Per fortuna, lontano.');
      if (this.felledClose) this.inflict(this.hero, 'avvelenato');
    }
    const { lesson } = this.enemy;
    const xp = this.enemy.level * 10 * (lesson ?? this.enemy.reward);
    const coins = this.enemy.level * 3 * this.enemy.reward;
    this.bag.coins += coins;
    this.say(`Ottieni ${xp} punti esperienza e ${coins} monete.`);
    this.party.forEach((hero, index) => {
      if (hero.hp > 0) hero.fatigue = Math.max(0, hero.fatigue - 1);
      else if (!lesson) return;
      for (const message of gainXp(hero, lesson || this.fought.has(index) ? xp : Math.floor(xp / 2))) this.say(message);
    });
    this.leaveField();
  }

  private leaveField(): void {
    for (const hero of this.party) {
      clearFieldEffects(hero);
      if (hero.status?.kind === 'inFiamme') hero.status = undefined;
    }
  }
}
