import type { Enemy, Remark } from '../data/creatures';
import { clearFieldEffects, effectiveness, type Dice, type Essence, type Fighter, type Move, type StatusKind } from './fighter';
import { gainXp, type HeroState } from './heroState';
import type { Rng } from './rng';

export type Side = 'hero' | 'enemy';
export type ItemId = 'infuso' | 'miele';
export interface Bag { coins: number; items: Record<ItemId, number> }
export const ITEMS: Record<ItemId, { name: string; note: string }> = {
  infuso: { name: "Infuso d'ortica", note: '+15 PF e cura il veleno.' },
  miele: { name: 'Miele amaro', note: '+4 Fiato.' },
};

export function applyItem(bag: Bag, item: ItemId, hero: Fighter): void {
  bag.items[item] -= 1;
  if (item === 'infuso') {
    hero.hp = Math.min(hero.maxHp, hero.hp + 15);
    if (hero.status?.kind === 'avvelenato') hero.status = undefined;
  } else hero.breath = Math.min(hero.maxBreath, hero.breath + 4);
}

export type Action =
  | { type: 'move'; index: number }
  | { type: 'item'; item: ItemId }
  | { type: 'switch'; index: number }
  | { type: 'flee' };

export type Outcome = 'hit' | 'miss' | 'crit' | 'fumble';
export type Phase = 'choose' | 'replace' | 'won' | 'lost' | 'fled';

export interface FighterView {
  id: string; name: string; level: number; hp: number; maxHp: number; breath: number; maxBreath: number;
  status: StatusKind | undefined; hidden: boolean;
}
export interface EnemyView extends FighterView {
  essence: Essence | undefined;
  /** Ciò che serve sapere della meccanica di un capo. */
  note: string;
  /** Variante del disegno. */
  look: 'rovo' | 'ossa' | 'offeso' | undefined;
}
export interface View { hero: FighterView; enemy: EnemyView; active: number }
type EventBody =
  | { type: 'text'; text: string }
  | { type: 'roll'; side: Side; die: number; bonus: number; target: number; outcome: Outcome; text: string }
  | { type: 'damage'; side: Side; text: string }
  | { type: 'switch'; text: string };
/** Ogni evento porta con sé la situazione in quel momento: l'interfaccia la mostra e basta. */
export type BattleEvent = EventBody & { view: View };

const STATUS_TURNS: Record<StatusKind, number> = { avvelenato: Infinity, inFiamme: 3, spaventato: 2, avvinghiato: Infinity };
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
const FUMBLES = [
  'colpisce con decisione il punto sbagliato.',
  'inciampa su un sasso. Era lì da sempre.',
  'si distrae a guardare il dado.',
  'manca così tanto che il nemico quasi si scusa.',
];

const viewOf = (f: Fighter): FighterView => ({
  id: f.id, name: f.name, level: f.level, hp: f.hp, maxHp: f.maxHp, breath: f.breath, maxBreath: f.maxBreath,
  status: f.status?.kind, hidden: f.hidden,
});
function enemyView(e: Enemy): EnemyView {
  const left = DYE_EVERY - (e.rounds % DYE_EVERY);
  const note = {
    dye: left === 1 ? 'Si ritinge a fine turno' : `Si ritinge tra ${left} turni`, bill: e.bill ? `In conto: +${e.bill} danni` : '',
    roots: e.rooted ? 'I rovi la curano' : 'Rovi spezzati', dragon: e.inhaling ? 'Trattiene il fiato' : '',
  }[e.trait as string] ?? '';
  const look = e.trait === 'dye' && (e.essence === 'rovo' || e.essence === 'ossa') ? e.essence : e.offended ? 'offeso' : undefined;
  return { ...viewOf(e), essence: e.essence, note, look };
}

export class Battle {
  phase: Phase = 'choose';
  active: number;
  private events: BattleEvent[] = [];
  private readonly fought = new Set<number>();
  private stolen = false;

  constructor(readonly party: HeroState[], readonly enemy: Enemy, readonly bag: Bag, private readonly rng: Rng,
    /** Quota di monete persa in caso di sconfitta. */
    private readonly penalty = 0.1) {
    this.active = party.findIndex((hero) => hero.hp > 0);
    if (this.active < 0) throw new Error('Nessun eroe può combattere');
    this.fought.add(this.active);
  }

  get hero(): HeroState { return this.party[this.active]!; }
  view(): View { return { hero: viewOf(this.hero), enemy: enemyView(this.enemy), active: this.active }; }

  /** Motivo per cui l'azione non si può fare, oppure undefined. */
  refusal(action: Action): string | undefined {
    if (this.phase !== 'choose' && !(this.phase === 'replace' && action.type === 'switch')) return 'Non ora.';
    const grappled = this.phase === 'choose' && this.hero.status?.kind === 'avvinghiato';
    switch (action.type) {
      case 'move': {
        const move = this.hero.moves[action.index];
        if (!move) return 'Mossa sconosciuta.';
        return move.cost > this.hero.breath ? 'Fiato insufficiente.' : undefined;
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
  private sum([count, sides]: Dice): number { let t = 0; for (let i = 0; i < count; i += 1) t += this.d(sides); return t; }
  private emit(event: EventBody): void { this.events.push({ ...event, view: this.view() }); }
  private say(text: string): void { this.emit({ type: 'text', text }); }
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
    if (this.rng() < this.enemy.skipChance) { this.say(`${this.enemy.name} dimentica cosa stava facendo.`); return; }
    const enemy = this.enemy;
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
      enemy.powerUp = { amount: 2, turns: Infinity };
      this.say(`${enemy.name} è in preda al fervore: colpisce più forte!`);
    }
    if (enemy.trait === 'dragon' && this.dragonTurn()) return;
    const special = enemy.special;
    const useSpecial = special && !this.hero.status && this.rng() < 0.4;
    const outcome = this.useMove('enemy', useSpecial ? special : attack);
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
    this.say('Bandecus usa Soffio di Miasma!');
    const factor = effectiveness('miasma', this.hero.essence);
    const note = this.hero.hidden ? 'Nascosto: il grosso passa sopra.' : factor > 1 ? 'È molto efficace!' : factor < 1 ? 'Fa poco effetto.' : '';
    this.hurt('hero', Math.max(1, Math.round((this.sum(BREATH) + dragon.power) * factor * (this.hero.hidden ? 0.5 : 1))), note);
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
    else if (roll === 2 && !this.hero.status) this.inflict(this.hero, 'spaventato');
    else {
      this.enemy.hp = Math.min(this.enemy.maxHp, this.enemy.hp + 4);
      this.say(`Funziona, ma sembra sorpreso. ${this.enemy.name} recupera PF.`);
    }
  }

  private useMove(side: Side, move: Move): Outcome | undefined {
    const user = this.fighter(side);
    const other: Side = side === 'hero' ? 'enemy' : 'hero';
    const target = this.fighter(other);
    if (user.hp <= 0 || target.hp <= 0) return undefined;
    user.breath -= move.cost;
    this.say(`${user.name} usa ${move.name}!`);

    if (!move.dice) {
      if (move.powerUp) { user.powerUp = { amount: move.powerUp, turns: 3 }; this.say(`Il Potere di ${user.name} aumenta.`); }
      if (move.hides) { user.hidden = true; this.say(`${user.name} sparisce alla vista.`); }
      this.lowerDefense(target, move);
      return undefined;
    }

    const die = this.d(20);
    const scared = user.status?.kind === 'spaventato';
    const bonus = user.aim + (move.hitBonus ?? 0) - (scared ? 3 : 0) - (target.hidden ? 5 : 0);
    const defense = target.defense - (target.defenseDown?.amount ?? 0);
    const critFrom = (user.hidden ? move.critFromHidden : undefined) ?? move.critFrom ?? 20;
    const outcome: Outcome = die === 1 ? 'fumble' : die >= critFrom ? 'crit' : die + bonus >= defense ? 'hit' : 'miss';
    const text = outcome === 'fumble'
      ? `${user.name} ${FUMBLES[Math.floor(this.rng() * FUMBLES.length)]!}`
      : { crit: 'Colpo critico!', hit: 'Colpito!', miss: 'Mancato!' }[outcome];
    user.hidden = false;
    this.emit({ type: 'roll', side, die, bonus, target: defense, outcome, text });
    if (side === 'hero' && (outcome === 'crit' || outcome === 'fumble')) this.remark(outcome);
    const bill = side === 'enemy' ? this.enemy.bill : 0;
    const power = user.power + (user.powerUp?.amount ?? 0) + bill;
    if (scared && user.status && --user.status.turns <= 0) user.status = undefined;
    if (user.powerUp && --user.powerUp.turns <= 0) user.powerUp = undefined;

    if (outcome === 'fumble' && move.fumbleDice) this.hurt(side, this.sum(move.fumbleDice), 'La magia sfugge di mano.');
    if (outcome === 'hit' || outcome === 'crit') {
      const times = outcome === 'crit' ? 2 : 1;
      let rolled = 0;
      for (let i = 0; i < times; i += 1) {
        rolled += this.sum(move.dice);
        if (move.bonusVsGrappled && target.status?.kind === 'avvinghiato') rolled += this.sum(move.bonusVsGrappled);
      }
      const factor = effectiveness(move.essence, target.essence);
      const entry = side === 'hero' && this.enemy.trait === 'bill' ? billPerHit(this.enemy.level) : 0;
      this.enemy.bill = side === 'enemy' ? 0 : this.enemy.bill + entry;
      const notes = [bill && `Il conto è saldato: +${bill}.`, factor > 1 ? 'È molto efficace!' : factor < 1 && 'Fa poco effetto.'].filter(Boolean).join(' ');
      this.hurt(other, Math.max(1, Math.round((rolled + power) * factor * (move.damageFactor ?? 1))), notes, entry ? 'Lo mette in conto.' : '');
      if (side === 'hero' && this.enemy.rooted && target.hp > 0 && (outcome === 'crit' || move.inflicts === 'inFiamme')) {
        this.enemy.rooted = false;
        this.say(`${outcome === 'crit' ? 'Il colpo spezza i rovi' : 'I rovi prendono fuoco'}: ${target.name} non si cura più.`);
      }
      if (move.steals && !this.stolen) {
        this.stolen = true;
        const coins = 2 + this.d(6);
        this.bag.coins += coins;
        this.say(`${user.name} sfila ${coins} monete.`);
      }
      if (target.hp > 0) this.lowerDefense(target, move);
      if (move.inflicts && target.hp > 0) this.inflict(target, move.inflicts, move.longer);
    }
    if (move.recoil && user.hp > 1) this.hurt(side, Math.min(move.recoil, user.hp - 1), 'Il patto ha un prezzo.');
    return outcome;
  }

  /** Non si somma e non sostituisce un calo più forte. */
  private lowerDefense(target: Fighter, move: Move): void {
    if (!move.defenseDown) return;
    const before = target.defenseDown?.amount ?? 0;
    if (move.defenseDown < before) return;
    target.defenseDown = { amount: move.defenseDown, turns: move.defenseDownTurns ?? 3 };
    if (move.defenseDown > before) this.say(`${target.name}: la Difesa cala.`);
  }

  private inflict(target: Fighter, kind: StatusKind, longer = 0): void {
    if (target.status) return;
    target.status = { kind, turns: STATUS_TURNS[kind] + longer };
    this.say(`${target.name} ${STATUS_TEXT[kind]}!`);
  }

  private hurt(side: Side, amount: number, note: string, after = ''): void {
    const target = this.fighter(side);
    target.hp = Math.max(0, target.hp - amount);
    this.emit({ type: 'damage', side, text: `${note ? `${note} ` : ''}${target.name} perde ${amount} PF.${after && ` ${after}`}` });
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
      this.say('Scoppia in una nuvola di spore.');
      this.inflict(this.hero, 'avvelenato');
    }
    const { lesson } = this.enemy;
    const xp = this.enemy.level * 10 * (lesson ?? this.enemy.reward);
    const coins = this.enemy.level * 3 * this.enemy.reward;
    this.bag.coins += coins;
    this.say(`Ottieni ${xp} punti esperienza e ${coins} monete.`);
    this.party.forEach((hero, index) => {
      if (hero.hp > 0) hero.breath = Math.min(hero.maxBreath, hero.breath + 1);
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
