import { POINTS_AT, TEMPERS, type Enemy } from '../data/creatures';
import { Battle, COURAGE, defenseOf, enemyView, ITEMS, applyItem, orderOf, rootsHeal, viewOf, type Bag, type BattleEvent, type GroupAction, type ORDERS, type Seat, type Side, type View } from './battle';
import { clearFieldEffects, effectiveness, type Essence, type Fighter, type Move } from './fighter';
import type { HeroState } from './heroState';
import type { Rng } from './rng';

/** Numeri degli scontri di gruppo, tarati in tests/skirmish.test.ts. */
const GUARD = 2;
/** Chi è avvinghiato non ha un cambio da perdere: è più facile da colpire. */
const HELD = -2;
/** PF in più che ogni pianta viva dà ai rovi di Suor Gramigna. */
const PLANT_HEAL = 2;
const CHARGE = 1.5;
const INITIATIVE = 6;
/** Quanto spesso un nemico sceglie secondo il suo carattere (`TEMPERS`). Le altre volte colpisce uno a caso. */
export const TEMPER_SHARE = 0.7;
/** Sotto questa quota di PF un eroe è ferito, per Suor Gramigna. */
const WOUNDED = 0.5;

const to = (name: string): string => `a${name.startsWith('A') ? 'd' : ''} ${name}`;

/** Regole dello scontro. `led`: caduto il primo nemico gli altri scappano. `turns`: azioni del primo nemico per giro. */
export interface Rules { led?: boolean; turns?: number }

/** Dà al primo nemico altri turni, a distanza regolare dal suo e lontani tra loro se c'è chi li separa. */
function encore(order: readonly Seat[], turns: number): Seat[] {
  const first = order.findIndex(({ side, index }) => side === 'enemy' && index === 0);
  const seat = order[first]!;
  const others = order.filter((other) => other !== seat);
  // Quante volte agisce prima di ognuno degli altri: il giro è un cerchio, tranne che per il posto tirato.
  const gaps = Array.from({ length: turns }, (_, i) => (i ? (first + Math.floor((i * others.length) / turns)) % others.length : first));
  return [...others, undefined].flatMap((other, gap) => [...gaps.filter((at) => at === gap).map(() => ({ ...seat })), ...(other ? [other] : [])]);
}

/**
 * Scontro di gruppo: tutti in campo, uno alla volta secondo l'iniziativa. Ogni azione resta un duello:
 * `active` e `enemy` indicano l'eroe e il nemico coinvolti in quel momento, il resto lo fa `Battle`.
 * Con `led` il primo dei nemici è il capo: caduto lui, gli altri scappano. Senza, si vince quando cadono tutti.
 */
export class Skirmish extends Battle {
  /** Ordine dei turni, uguale per tutto lo scontro. */
  readonly order: Seat[];
  /** Chi manca in questo giro. Il primo sta agendo. */
  private queue: Seat[] = [];
  private round = 0;
  private begun = false;
  private readonly guarding = new Set<string>();
  /** Mosse che aspettano la fine del giro, per eroe. */
  private readonly waiting = new Map<number, GroupAction & { type: 'move' }>();
  /** Chi è già caduto e annunciato. */
  private readonly down = new Set<Fighter>();
  /** Per ogni nemico, chi lo ha colpito per ultimo dal suo turno prima; `close`: da vicino. Braci e petardi non contano. */
  private readonly grudges = new Map<Enemy, { last: string; close?: string }>();
  /** Eroe indicato da Broumotto, fino al suo turno dopo. */
  private marked: string | undefined;
  /** L'ultimo nemico che ha agito e l'eroe che ha colpito. Vale anche se quel nemico è caduto subito dopo. */
  private trail: { by: Enemy; hit: string | undefined } | undefined;
  private readonly led: boolean;
  /** Azioni del primo nemico per giro. */
  private readonly turns: number;

  constructor(party: HeroState[], readonly foes: readonly Enemy[], bag: Bag, rng: Rng, penalty = 0.1, { led = true, turns = 1 }: Rules = {}) {
    super(party, foes[0]!, bag, rng, penalty);
    this.led = led;
    this.turns = turns;
    party.forEach((hero) => { if (hero.hp <= 0) this.down.add(hero); });
    this.order = encore([
      ...party.flatMap((hero, index) => (hero.hp > 0 ? [{ side: 'hero' as const, index, speed: hero.speed }] : [])),
      ...foes.map((foe, index) => ({ side: 'enemy' as const, index, speed: foe.speed })),
    ].map(({ side, index, speed }) => ({ side, index, score: speed + this.d(INITIATIVE), tie: this.d(20) }))
      .sort((a, b) => b.score - a.score || b.tie - a.tie).map(({ side, index }) => ({ side, index })), turns);
  }

  get boss(): Enemy { return this.foes[0]!; }
  /** Il primo nemico ancora in piedi: con un capo è sempre lui. */
  get lead(): Enemy { return this.foes.find(({ hp }) => hp > 0) ?? this.boss; }
  /** Gregari ancora in piedi. */
  get followers(): Enemy[] { return this.foes.slice(1).filter(({ hp }) => hp > 0); }

  override view(): View {
    // `Battle` può chiederla prima che questa classe sia pronta.
    const defense = (foe: Enemy) => (this.counted ? this.defenseFor(foe) : undefined);
    const heroes = this.party.map((hero) => {
      const view = { ...viewOf(hero), targeted: this.aimedAt(hero), guarding: this.guarding.has(hero.id) };
      if (view.guarding) view.effects.push({ kind: 'guardia' });
      return view;
    });
    const foes = this.foes.map((foe) => {
      const view = enemyView(foe, defense(foe));
      if (this.alone(foe)) return { ...view, note: 'Guardia: è solo' };
      if (foe.trait === 'courage') return { ...view, note: this.accompanied(foe) ? 'Si fa coraggio' : 'Il coraggio era dell\'altro' };
      const aim = orderOf(foe)?.name === 'Carica' && this.party.find(({ id }) => id === foe.aiming);
      return aim ? { ...view, note: `Carica: punta ${aim.name}` } : view;
    });
    const foe = this.foes.indexOf(this.enemy);
    return { hero: heroes[this.active]!, enemy: foes[foe]!, active: this.active, group: { heroes, foes, foe, round: this.round, queue: [...this.queue] } };
  }
  private aimedAt(hero: HeroState): boolean { return !hero.hidden && this.foes.some((foe) => foe.hp > 0 && foe.aiming === hero.id); }
  /** Broumotto ordina la guardia, ma non c'è più nessuno. */
  private alone(foe: Enemy): boolean { return orderOf(foe)?.name === 'Guardia' && !this.followers.length; }

  /** Tira l'iniziativa e gioca chi viene prima del primo eroe. */
  start(): BattleEvent[] {
    if (this.begun) throw new Error('Già iniziato');
    this.begun = true;
    this.events = [];
    this.say(`Iniziativa! Comincia: ${this.nameOf(this.order[0]!)}.`);
    this.advance();
    return this.events;
  }
  private nameOf({ side, index }: Seat): string { return (side === 'hero' ? this.party : this.foes)[index]!.name; }

  /** Motivo per cui l'azione non si può fare, oppure undefined. Senza bersaglio vale per la mossa in sé. */
  refusalInGroup(action: GroupAction | { type: 'move'; index: number }): string | undefined {
    if (!this.begun || this.phase !== 'choose') return 'Non ora.';
    if (action.type === 'guard') return this.hero.status?.kind === 'avvinghiato' ? 'Avvinghiato: niente difesa.' : undefined;
    if (action.type === 'brew') return super.refusal(action);
    if (action.type === 'item') {
      const { on } = ITEMS[action.item];
      if (on === 'standing' && !((this.party[action.target]?.hp ?? 0) > 0)) return 'Non è in piedi.';
      return super.refusal(action);
    }
    const refusal = super.refusal(action);
    if (refusal || !('target' in action) || !this.hero.moves[action.index]!.dice) return refusal;
    return (this.foes[action.target]?.hp ?? 0) > 0 ? undefined : 'È già a terra.';
  }

  /** Turno dell'eroe di turno, poi tutti gli altri fino al prossimo eroe. */
  actInGroup(action: GroupAction): BattleEvent[] {
    const refusal = this.refusalInGroup(action);
    if (refusal) throw new Error(refusal);
    this.events = [];
    if (action.type === 'brew') { this.drink(action.brew); return this.events; }
    const hero = this.hero;
    this.remark(action.type === 'move' && hero.moves[action.index]!.hides ? 'hide' : action.type);
    if (action.type === 'move' && hero.moves[action.index]!.actsLast && this.queue.length > 1) {
      this.say(`${hero.name} prende la rincorsa.`);
      this.waiting.set(this.active, action);
      this.queue.push(this.queue[0]!);
      this.queue.shift();
      this.play();
      return this.events;
    }
    if (action.type === 'move') this.attack(action);
    else if (action.type === 'item' && action.item === 'petardo') this.throwPetard();
    else if (action.type === 'item') {
      const ally = this.party[action.target]!;
      applyItem(this.bag, action.item, ally);
      if (action.item === 'sali') this.raise(ally, action.target);
      this.say(`${hero.name} ${ally === hero ? 'usa' : 'dà'} ${ITEMS[action.item].name}${ally === hero ? '' : ` ${to(ally.name)}`}. ${ITEMS[action.item].note}`);
    } else {
      this.guarding.add(hero.id);
      hero.fatigue = Math.max(0, hero.fatigue - 1);
      this.say(`${hero.name} si mette in guardia e riprende fiato.`);
    }
    this.closeHeroTurn();
    this.advance();
    return this.events;
  }

  /** Chi si rialza torna ad agire dal giro dopo, al suo posto; in fondo se era già KO all'inizio. */
  private raise(hero: HeroState, index: number): void {
    this.down.delete(hero);
    if (!this.order.some((seat) => seat.side === 'hero' && seat.index === index)) this.order.push({ side: 'hero', index });
  }
  protected override blast(): void {
    // Un nemico che cade così non è stato toccato da vicino.
    this.felledClose = false;
    for (const foe of this.foes) if (foe.hp > 0) { this.enemy = foe; super.blast(); }
    this.enemy = this.led ? this.boss : this.lead;
  }
  protected override get goesOn(): boolean { return this.led ? this.boss.hp > 0 : this.lead.hp > 0; }

  private attack({ index, target }: GroupAction & { type: 'move' }): void {
    const move = this.hero.moves[index]!;
    this.felledClose = false;
    // Il bersaglio può essere caduto mentre si prendeva la rincorsa.
    this.enemy = this.foes[target]?.hp ? this.foes[target]! : this.lead;
    const outcome = this.useMove('hero', move);
    if (move.splash && (outcome === 'hit' || outcome === 'crit')) this.scatter(move);
  }
  /** Ciò che di una mossa arriva agli altri nemici. */
  private scatter(move: Move): void {
    const main = this.enemy;
    for (const foe of this.foes) if (foe !== main && foe.hp > 0) {
      this.enemy = foe;
      this.hurt('enemy', this.sum(move.splash!) * effectiveness(move.essence, foe.essence), 'Le braci arrivano anche qui.');
    }
    this.enemy = main;
  }

  private closeHeroTurn(): void {
    this.struck.delete(this.hero.id);
    if (this.hero.hp > 0) this.upkeep('hero');
    this.sweep();
    // Contano i turni di Esau, chiunque abbia davanti, anche se l'ha appena abbattuto.
    if (this.phase === 'choose') this.study();
  }

  /** Passa la mano finché non tocca a un eroe o lo scontro finisce. */
  private advance(): void {
    this.queue.shift();
    this.play();
  }
  private play(): void {
    while (this.phase === 'choose') {
      this.queue = this.queue.filter(({ side, index }) => (side === 'hero' ? this.party : this.foes)[index]!.hp > 0);
      if (!this.queue.length) { this.round += 1; this.queue = this.order.filter(({ side, index }) => (side === 'hero' ? this.party : this.foes)[index]!.hp > 0); }
      const { side, index } = this.queue[0]!;
      if (side === 'enemy') this.foeTurn(this.foes[index]!);
      else {
        this.active = index;
        this.enemy = this.lead;
        const pending = this.waiting.get(index);
        if (!pending) { this.guarding.delete(this.hero.id); return; }
        this.waiting.delete(index);
        this.attack(pending);
        this.closeHeroTurn();
      }
      this.queue.shift();
    }
  }

  private foeTurn(foe: Enemy): void {
    this.enemy = foe;
    this.felledClose = false;
    this.active = this.party.indexOf(this.choose(foe));
    this.grudges.delete(foe);
    this.trail = { by: foe, hit: undefined };
    this.enemyTurn();
    if (foe.trait === 'orders') foe.aiming = undefined;
    // Prima si vede chi è caduto, poi il capo pensa al turno dopo.
    this.sweep();
    if (this.phase !== 'choose') return;
    // Con più azioni per giro, stati e fine turno contano una volta sola: all'ultima.
    if (this.queue.slice(1).some(({ side, index }) => side === 'enemy' && this.foes[index] === foe)) return;
    if (foe.hp > 0) this.upkeep('enemy');
    if (foe.hp > 0) this.bossRound();
    this.sweep();
  }
  protected override landed(by: Side, close: boolean): void {
    const { id } = this.hero;
    if (by === 'enemy') this.trail!.hit = id;
    else this.grudges.set(this.enemy, { ...this.grudges.get(this.enemy), last: id, ...(close && { close: id }) });
  }
  /** Chi si può scegliere. Chi è nascosto si salva finché c'è qualcun altro. */
  private get reachable(): HeroState[] {
    const standing = this.party.filter(({ hp }) => hp > 0);
    const seen = standing.filter(({ hidden }) => !hidden);
    return seen.length ? seen : standing;
  }
  private anyOf(heroes: readonly HeroState[]): HeroState { return heroes[Math.floor(this.rng() * heroes.length)]!; }
  /** Prima il Balestriere con chi ha di mira e il Radicante con chi ha già preso, poi il carattere, altrimenti uno a caso. */
  private choose(foe: Enemy): HeroState {
    const pool = this.reachable;
    const sure = pool.find(({ id }) => id === foe.aiming) ?? (foe.drain && pool.find(({ status }) => status?.kind === 'avvinghiato'));
    if (sure) return sure;
    const liked = this.preferred(foe, pool);
    return this.anyOf(liked.length && this.rng() < TEMPER_SHARE ? liked : pool);
  }
  /** Gli eroi che quel nemico colpirebbe per carattere. A pari merito ci sono tutti; nessuno se non ha preferenze o chi voleva non si può colpire. */
  private preferred(foe: Enemy, pool: readonly HeroState[]): HeroState[] {
    const only = (wanted: string | undefined) => pool.filter(({ id }) => id === wanted);
    switch (TEMPERS[foe.id]) {
      case 'lastHitter': return only(this.grudges.get(foe)?.last);
      case 'lastCloseHitter': return only(this.grudges.get(foe)?.close);
      case 'unpoisoned': return pool.filter(({ status }) => status?.kind !== 'avvelenato');
      case 'untouched': return pool.filter(({ status, scared }) => !status && !scared);
      case 'lowGuard': {
        const lowest = Math.min(...pool.map((hero) => this.defenseFor(hero)));
        return pool.filter((hero) => this.defenseFor(hero) === lowest);
      }
      case 'hurt': return pool.filter(({ status, hp, maxHp }) => status?.kind === 'avvinghiato' || hp < maxHp * WOUNDED);
      case 'ordered': return only(this.marked);
      case 'pack': return only(this.trail?.by === foe ? undefined : this.trail?.hit);
      default: return [];
    }
  }

  /** Il bersaglio scelto e altri a caso, in ordine di fila. Chi è nascosto sfugge, tranne agli attacchi che prendono tutti. */
  protected override reach({ targets = 1 }: Move): number[] {
    const standing = this.party.flatMap(({ hp }, index) => (hp > 0 ? [index] : []));
    const seen = standing.filter((index) => !this.party[index]!.hidden);
    const pool = (targets < 4 && seen.length ? seen : standing).filter((index) => index !== this.active);
    const hit = [this.active];
    while (hit.length < targets && pool.length) hit.push(...pool.splice(Math.floor(this.rng() * pool.length), 1));
    return hit.sort((a, b) => a - b);
  }

  protected override get windup(): number { return this.turns; }
  protected override shelter(f: Fighter): string { return super.shelter(f) || (this.guarding.has(f.id) ? 'In guardia: il peggio passa oltre.' : ''); }

  protected override bossRound(): void {
    const worn = this.enemy.essence;
    super.bossRound();
    const order = orderOf(this.enemy)?.name;
    if (order) {
      const charging = order === 'Carica';
      const squad = this.followers.length > 0;
      // Ogni volta uno nuovo a caso: chi indica vale per i novizi e per lui, fino al suo turno dopo.
      const target = charging || squad ? this.anyOf(this.reachable) : undefined;
      this.marked = target?.id;
      // Chi sta per essere travolto lo sa, e ha un turno per nascondersi o difendersi.
      if (charging) this.enemy.aiming = target!.id;
      if (target) this.say(squad ? POINTS_AT[order](target.name) : `Punta ${target.name}.`);
    }
    if (this.enemy.trait === 'dress' && this.enemy.essence !== worn && this.followers.length) {
      dressUp(this.followers, this.enemy.essence!);
      this.say('Un punto qui, uno là: anche i clienti cambiano abito.');
    }
  }
  private accompanied(goblin: Enemy): boolean { return this.foes.some((foe) => foe !== goblin && foe.hp > 0 && foe.trait === 'courage'); }
  protected override courage(): number { return this.accompanied(this.enemy) ? COURAGE : 0; }
  protected override get charge(): number { return CHARGE; }
  protected override defenseFor(f: Fighter | Enemy): number {
    const alone = 'trait' in f && this.alone(f) ? orderOf(f)!.defense : 0;
    return defenseOf(f) - alone + (this.guarding.has(f.id) ? GUARD : 0) + (!('trait' in f) && f.status?.kind === 'avvinghiato' ? HELD : 0);
  }
  protected override healing(enemy: Enemy): number { return rootsHeal(enemy.level) + PLANT_HEAL * this.followers.length; }
  protected override shoutOf(order: (typeof ORDERS)[number]): string {
    if (order.name !== 'Guardia') return order.shout;
    return this.followers.length ? '«In guardia!» I novizi si mettono davanti a Broumotto.' : '«In guardia!» Non risponde nessuno.';
  }
  protected override reveal(): string { return `${this.hero.name} ha contato: ora la Difesa di ogni nemico è in vista.`; }

  /** Chi è caduto in questo turno, da una parte e dall'altra, e se lo scontro è finito. */
  private sweep(): void {
    const { active, enemy } = this;
    for (const foe of this.foes) if (foe.hp <= 0 && !(this.led && foe === this.boss) && !this.down.has(foe)) {
      this.down.add(foe);
      this.enemy = foe;
      this.say(`${foe.name} è al tappeto!`);
      this.burst();
    }
    this.enemy = enemy;
    this.party.forEach((hero, index) => {
      if (hero.hp > 0 || this.down.has(hero)) return;
      this.down.add(hero);
      this.active = index;
      this.guarding.delete(hero.id);
      this.waiting.delete(index);
      this.knockOut();
    });
    this.active = active;
    if (!this.led && this.lead.hp <= 0) {
      this.phase = 'won';
      this.collect(this.foes);
    } else if (this.led && this.boss.hp <= 0) {
      this.enemy = this.boss;
      if (this.followers.length) this.emit({ type: 'text', rout: true, text: this.followers.length > 1 ? 'Senza un capo, gli altri scappano.' : `Senza un capo, ${this.followers[0]!.name} scappa.` });
      for (const hero of this.party) clearFieldEffects(hero);
      this.win();
    } else if (this.party.every(({ hp }) => hp <= 0)) this.defeat();
  }
}

/** I clienti della sarta prendono l'essenza dell'abito, in attacco e in difesa. */
export function dressUp(followers: readonly Enemy[], essence: Essence): void {
  for (const follower of followers) {
    follower.essence = essence;
    follower.moves = follower.moves.map((move) => ({ ...move, essence }));
    if (follower.special) follower.special = { ...follower.special, essence };
  }
}
