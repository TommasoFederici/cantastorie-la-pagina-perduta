import { GRAELE_WAKES } from '../data/bosses';
import { FREEZES, FREEZES_AGAIN, type Enemy, type FoeId, type Remark } from '../data/creatures';
import { BREW_BONUS, BREWS, type BrewId } from './brews';
import { clearFieldEffects, effectiveness, SPREAD, type Dice, type Essence, type Fighter, type Move, type Passive, type StatusKind } from './fighter';
import { gainXp, type HeroState } from './heroState';
import type { HeroId } from '../data/heroes';
import type { Rng } from './rng';

export type Side = 'hero' | 'enemy';
export type ItemId = 'infuso' | 'nonna' | 'miele' | 'sali' | 'petardo';
/** Infuso e miele ci sono dall'inizio, gli altri solo una volta trovati o comprati. */
export type Items = Record<'infuso' | 'miele', number> & Partial<Record<ItemId, number>>;
export interface Bag { coins: number; items: Items; brews?: Partial<Record<BrewId, number>> }
/** `on`: a chi serve. Chi è in piedi, chi è KO, oppure i nemici: quest'ultimi solo in battaglia. */
export const ITEMS: Record<ItemId, { name: string; note: string; on: 'standing' | 'fallen' | 'foes' }> = {
  infuso: { name: "Infuso d'ortica", note: '+15 PF e cura il veleno.', on: 'standing' },
  nonna: { name: 'Infuso della Nonna', note: '+35 PF e cura il veleno.', on: 'standing' },
  miele: { name: 'Miele amaro', note: '-4 Fatica.', on: 'standing' },
  sali: { name: 'Sali da Morto', note: 'Rialzano chi è KO con un terzo dei PF.', on: 'fallen' },
  petardo: { name: 'Petardo della Filanda', note: '2d6 danni a ogni nemico, senza tirare per colpire.', on: 'foes' },
};
export const ITEM_IDS = Object.keys(ITEMS) as ItemId[];
/** Quelli da elencare: i due di sempre anche finiti, gli altri solo se ci sono. */
export const listed = ({ items }: Bag): ItemId[] => ITEM_IDS.filter((id) => id === 'infuso' || id === 'miele' || items[id]);
const HEALS: Partial<Record<ItemId, number>> = { infuso: 15, nonna: 35 };
const BLAST: Dice = [2, 6];

export function applyItem(bag: Bag, item: ItemId, hero: Fighter): void {
  bag.items[item]! -= 1;
  const heal = HEALS[item];
  if (heal) {
    hero.hp = Math.min(hero.maxHp, hero.hp + heal);
    if (hero.status?.kind === 'avvelenato') hero.status = undefined;
  } else if (item === 'miele') hero.fatigue = Math.max(0, hero.fatigue - 4);
  else if (item === 'sali') hero.hp = Math.floor(hero.maxHp / 3);
}

export type Action =
  | { type: 'move'; index: number }
  /** `target`: chi rialzare, per i sali. Il resto va all'eroe in campo o al nemico. */
  | { type: 'item'; item: ItemId; target?: number }
  /** Pozione rara: non spende il turno. */
  | { type: 'brew'; brew: BrewId }
  | { type: 'switch'; index: number }
  | { type: 'flee' };
/** Solo in gruppo: il bersaglio è l'indice di un nemico, per gli oggetti di un compagno. Il petardo prende tutti. */
export type GroupAction =
  | { type: 'move'; index: number; target: number }
  | { type: 'item'; item: ItemId; target: number }
  | { type: 'brew'; brew: BrewId }
  | { type: 'guard' };

export type Outcome = 'hit' | 'miss' | 'crit' | 'fumble';
export type Phase = 'choose' | 'replace' | 'won' | 'lost' | 'fled';

export type EffectKind = StatusKind | 'nascosto' | 'furia' | 'esposto' | 'difesa' | 'mira' | 'bloccato' | 'guardia' | 'pozione';
/** `left`: turni o attacchi rimasti, se finisce da solo. */
export interface Effect { kind: EffectKind; amount?: number; left?: number }
export interface FighterView {
  id: string; name: string; level: number; hp: number; maxHp: number; fatigue: number; maxFatigue: number;
  status: Exclude<StatusKind, 'spaventato'> | undefined; scared: boolean; hidden: boolean; furious: boolean;
  /** Il Balestriere lo tiene di mira. */
  targeted: boolean;
  /** Lo Zelota urla e sente i colpi a metà. */
  shouting: boolean;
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
  look: 'rovo' | 'ossa' | 'offeso' | 'riposo' | 'spoglia' | 'spentolato' | 'svanito' | undefined;
}
/** Un posto nell'ordine dei turni: chi è, tra gli eroi o tra i nemici. */
export interface Seat { side: Side; index: number }
/** Il campo intero, negli scontri di gruppo. `queue`: chi agisce ora e chi manca in questo giro. */
export interface GroupView { heroes: (FighterView & { guarding: boolean })[]; foes: EnemyView[]; foe: number; round: number; queue: Seat[] }
export interface View { hero: FighterView; enemy: EnemyView; active: number; group?: GroupView }
/** Come si arriva al danno di un attacco: (dadi + power) × factor, arrotondato. */
export interface DamageRoll { rolls: readonly { sides: number; value: number }[]; power: number; factor: number; crit: boolean }
type EventBody =
  /** `by` e `move`: annuncio di una mossa, con chi la usa. */
  | { type: 'text'; text: string; by?: Side; move?: string; passive?: Passive | undefined; /** I gregari scappano. */ rout?: boolean }
  | { type: 'roll'; side: Side; die: number; /** Il dado scartato di un tiro con vantaggio. */ other?: number | undefined; bonus: number; target: number; outcome: Outcome; text: string }
  /** `roll` c'è solo per gli attacchi: veleno, fiamme e contraccolpi non mostrano dadi. */
  | { type: 'damage'; side: Side; amount: number; roll?: DamageRoll | undefined; text: string; passive?: Passive | undefined }
  | { type: 'switch'; text: string };
/** Ogni evento porta con sé la situazione in quel momento: l'interfaccia la mostra e basta. */
export type BattleEvent = EventBody & { view: View; /** Fa parte di un attacco a più bersagli. */ spread?: true | undefined };

/** Difesa in più del Corazzato finché ha la pentola in testa. */
export const POT = 3;
/** Uno sgherro che ne ha un altro accanto colpisce meglio. */
export const COURAGE = 2;
/** Ogni quanti turni Gozzo sparisce. */
export const VANISH_EVERY = 3;
/**
 * La paura. `lasts`: attacchi che dura. `aim`: quanto toglie al tiro per colpire.
 * `freeze`: quanto spesso un nemico esita e perde l'azione, tra i comuni e tra i capi. Gli eroi non esitano mai.
 */
export const FEAR = { lasts: 2, aim: { hero: 3, enemy: 2 }, freeze: { common: 0.3, chief: 0.15 } } as const;
const STATUS_TURNS: Record<Exclude<StatusKind, 'spaventato'>, number> = { avvelenato: Infinity, inFiamme: 3, avvinghiato: Infinity };
const STATUS_TEXT: Record<StatusKind, string> = {
  avvelenato: 'ha il veleno in corpo', inFiamme: 'va a fuoco', spaventato: 'ha paura', avvinghiato: 'resta in trappola',
};
const DRESSES: readonly Essence[] = ['miasma', 'rovo', 'ossa'];
const DRESS_TEXT: Partial<Record<Essence, string>> = {
  miasma: 'Tunica della Congrega: essenza Miasma! Mai pagata.', rovo: 'Abito di rose: essenza Rovo! Le spine sono comprese.', ossa: 'Corsetto d\'osso: essenza Ossa! Non si respira, ma si nota.',
};
const titled = (word: string): string => word[0]!.toUpperCase() + word.slice(1);
const nextDress = (worn: Essence): Essence => DRESSES[(DRESSES.indexOf(worn) + 1) % DRESSES.length]!;
/** Broumotto ripete sempre questi tre ordini, uno per turno, e li grida alla fine del turno prima. */
export const ORDERS = [
  { name: 'Guardia', defense: 4, note: 'Guardia: Difesa +4', shout: '«In guardia!» Broumotto si mette il bastone davanti.' },
  { name: 'Carica', defense: 0, note: 'Carica: danni doppi', shout: '«Carica!» Broumotto arretra e punta dritto davanti a sé.' },
  { name: 'Riposo', defense: -2, note: 'Riposo: Difesa -2', shout: '«Riposo!» Broumotto tira fuori la pipa.' },
] as const;
export const orderOf = ({ trait, rounds }: Pick<Enemy, 'trait' | 'rounds'>): (typeof ORDERS)[number] | undefined => (trait === 'orders' ? ORDERS[rounds % ORDERS.length] : undefined);
/**
 * Ha già fatto vedere cosa farà, o perde già l'azione da sé: la paura non gliela toglie.
 * Soffio (tutta l'attesa), Carica e Riposo, Dardo Mirato, Gozzo sparito, Badilata Memorabile, filo perso.
 */
const committed = (e: Enemy): boolean => e.inhaling || (orderOf(e)?.name ?? 'Guardia') !== 'Guardia' || !!e.aiming || e.hidden || e.remembering || e.lostThread;
/** PF che Suor Gramigna recupera a fine turno. */
export const rootsHeal = (level: number): number => Math.floor(level / 2) + 1;
const BREATH: Move = { name: 'Soffio di Miasma', cost: 0, dice: [4, 8], damageFactor: 1.5, essence: 'miasma', note: '', sureHit: true, targets: 4, sheltered: true };
/** I colpi larghi di Bandecus, un'azione sì e una no: prima e dopo che si offende. */
const SWEEPS: Record<'bored' | 'offended', Partial<Move> & { name: string }> = {
  bored: { name: 'Colpo di Coda', targets: 2 },
  offended: { name: 'Colpo d\'Ala', targets: 2, defenseDown: 1, defenseDownTurns: 2 },
};
/** Attacchi normali tra un Soffio di Miasma e l'annuncio del successivo. */
const BREATH_PAUSE = 2;
/** Attacco Furtivo: dadi in più al primo attacco di chi è nascosto. */
const SNEAK: Dice = [2, 6];
/** Fervore: conta anche il turno in cui urla. */
const SHOUT_TURNS = 3;
/** Sermone: una mossa per pagina, l'ultima è la parte bella. */
const PAGES: readonly { name: string; dice: Dice }[] = [
  { name: 'Sermone', dice: [1, 4] }, { name: 'Sermone, pagina 2', dice: [1, 8] }, { name: 'Sermone, la parte bella', dice: [2, 10] },
];
const COUNTER: Dice = [1, 6];
/** Critico di Axel e di Sigrid. */
const CRIT = { rest: 2, crack: { defenseDown: 2 } } as const;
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
  if (f.defenseDown) list.push({ kind: 'difesa', amount: -f.defenseDown.amount, left: f.defenseDown.turns });
  if (f.exposed) list.push({ kind: 'esposto' });
  // Il Fumo si vede già come Nascosto.
  if (f.brew && !f.brew.spent && f.brew.id !== 'fumo') list.push({ kind: 'pozione' });
  return list;
}
export const viewOf = (f: Fighter): FighterView => ({
  id: f.id, name: f.name, level: f.level, hp: f.hp, maxHp: f.maxHp, fatigue: f.fatigue, maxFatigue: f.maxFatigue,
  status: f.status?.kind, scared: f.scared > 0, hidden: f.hidden, furious: !!f.fury, targeted: false, shouting: false, effects: effectsOf(f),
});
const poisonOf = (f: Fighter): number => Math.max(1, Math.floor(f.maxHp / 10));
export const defenseOf = (f: Fighter | Enemy): number => f.defense - (f.defenseDown?.amount ?? 0) + (f.brew?.id === 'corteccia' ? BREW_BONUS.corteccia : 0) + (('trait' in f && orderOf(f)?.defense) || 0) + ('trait' in f && f.potted ? POT : 0);
/** `defense`: assente finché Esau non l'ha contata. */
export function enemyView(e: Enemy, defense: number | undefined): EnemyView {
  const left = e.dressEvery - (e.rounds % e.dressEvery);
  const note = {
    dress: e.trait === 'dress' ? `Poi ${titled(nextDress(e.essence!))}, ${left === 1 ? 'a fine turno' : `tra ${left} turni`}` : '', orders: orderOf(e)?.note ?? '',
    roots: e.rooted ? 'I rovi la curano' : 'Rovi spezzati', dragon: e.inhaling ? 'Trattiene il fiato' : '',
    sermon: e.page < PAGES.length ? `Sermone: pagina ${e.page}` : 'Sermone: la parte bella',
    pot: e.potted ? 'Pentola in testa' : 'Senza pentola', plural: e.hidden ? 'Non c\'è. Dice lui' : '',
    fervor: e.shouting ? 'Urla: danni dimezzati' : e.hoarse ? 'Senza voce' : '',
  }[e.trait as string] ?? (e.remembering ? 'Sta per ricordarsi' : e.vials === undefined ? '' : e.vials ? `Fiale: ${e.vials}` : 'Fiale finite');
  const look = e.trait === 'dress' && (e.essence === 'rovo' || e.essence === 'ossa') ? e.essence : e.offended ? 'offeso' : e.trait === 'roots' && !e.rooted ? 'spoglia' : orderOf(e)?.name === 'Riposo' ? 'riposo'
    : e.trait === 'pot' && !e.potted ? 'spentolato' : e.trait === 'plural' && e.hidden ? 'svanito' : undefined;
  const view = viewOf(e);
  if (e.aiming) view.effects.push({ kind: 'mira' });
  if (e.stunned || e.surprised || e.lostThread) view.effects.push({ kind: 'bloccato', left: 1 });
  return { ...view, shouting: e.shouting > 0, essence: e.essence, note, look, defense };
}

export const total = (rolls: DamageRoll['rolls']): number => rolls.reduce((sum, { value }) => sum + value, 0);

export class Battle {
  phase: Phase = 'choose';
  active: number;
  protected events: BattleEvent[] = [];
  /** È in corso un attacco a più bersagli. */
  private spreading = false;
  private petrified = false;
  /** Eroi colpiti in questo turno. */
  protected readonly struck = new Set<string>();
  private toughened = false;
  /** Sigrid ha allenato tutti: +1 a colpire e ai danni degli eroi. */
  private trained = false;
  private purse = 1;
  /** Chi ha vegliato, finché non lo si è ricordato. */
  private keeper: HeroId | undefined;
  protected studied = 0;
  /** Tipi di nemico che hanno già detto la loro battuta sulla paura, e quante di quelle comuni sono uscite. */
  private readonly frozen = new Set<FoeId>();
  private freezes = 0;
  /** Il colpo che ha abbattuto il nemico era a contatto. */
  protected felledClose = false;

  constructor(readonly party: HeroState[], public enemy: Enemy, readonly bag: Bag, protected readonly rng: Rng,
    /** Quota di monete persa in caso di sconfitta. */
    private readonly penalty = 0.1) {
    this.active = party.findIndex((hero) => hero.hp > 0);
    if (this.active < 0) throw new Error('Nessun eroe può combattere');
  }

  /** Vantaggio del falò, prima di cominciare. Contro un gruppo le fiamme prendono il capo. */
  bless(by: HeroId): void {
    this.keeper = by;
    if (by === 'esau') this.studied = COUNT_TURNS;
    else if (by === 'sigrid') this.trained = true;
    else if (by === 'ludo') this.purse = 2;
    else this.enemy.status = { kind: 'inFiamme', turns: STATUS_TURNS.inFiamme };
  }
  /** Di chi è la veglia da ricordare a inizio scontro, una volta sola: la frase è in data/campfire.ts, `opening`. */
  recall(): HeroId | undefined {
    const { keeper } = this;
    this.keeper = undefined;
    return keeper;
  }
  private training(f: Fighter): number { return this.trained && !('trait' in f) ? 1 : 0; }

  get hero(): HeroState { return this.party[this.active]!; }
  view(): View { return { hero: { ...viewOf(this.hero), targeted: this.targeted }, enemy: enemyView(this.enemy, this.counted ? this.defenseFor(this.enemy) : undefined), active: this.active }; }

  /** Chi è uscito o si è nascosto non è più sotto tiro. */
  private get targeted(): boolean { return this.enemy.aiming === this.hero.id && !this.hero.hidden; }
  protected get counted(): boolean { return this.studied >= COUNT_TURNS; }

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
      case 'item': {
        if (!this.bag.items[action.item]) return 'Finito.';
        if (ITEMS[action.item].on !== 'fallen') return undefined;
        if (this.party.every(({ hp }) => hp > 0)) return 'Nessuno è KO.';
        return action.target === undefined || this.party[action.target]?.hp === 0 ? undefined : 'È già in piedi.';
      }
      case 'brew': return this.hero.brew ? 'Una pozione rara a testa per battaglia.' : (this.bag.brews?.[action.brew] ?? 0) > 0 ? undefined : 'Finita.';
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
    if (action.type === 'brew') { this.drink(action.brew); return this.events; }
    this.struck.clear();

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
      if (action.type === 'item') { this.remark('item'); this.useItem(action); }
      else if (action.type === 'switch') { clearFieldEffects(this.hero); this.enter(action.index); }
      else if (this.tryFlee()) return this.events;
      this.enemyTurn();
    }
    this.endRound();
    return this.events;
  }

  /** Danno della Carica di Broumotto. */
  protected get charge(): number { return 2; }
  /** Difesa contro cui si tira adesso. */
  protected defenseFor(f: Fighter | Enemy): number { return defenseOf(f); }
  /** PF che i rovi vivi restituiscono a fine turno. */
  protected healing(enemy: Enemy): number { return rootsHeal(enemy.level); }
  protected shoutOf(order: (typeof ORDERS)[number]): string { return order.shout; }
  protected d(sides: number): number { return 1 + Math.floor(this.rng() * sides); }
  private throwDice([count, sides]: Dice): DamageRoll['rolls'] { return Array.from({ length: count }, () => ({ sides, value: this.d(sides) })); }
  protected sum(dice: Dice): number { return total(this.throwDice(dice)); }
  protected emit(event: EventBody): void { this.events.push({ ...event, view: this.view(), spread: this.spreading || undefined }); }
  /** `passive`: la passiva dell'eroe che ha appena fatto effetto. */
  protected say(text: string, passive?: Passive): void { this.emit({ type: 'text', text, passive }); }
  protected announce(by: Side, move: string, text = `${this.fighter(by).name} usa ${move}!`, passive?: Passive): void { this.emit({ type: 'text', text, by, move, passive }); }
  private fighter(side: Side): Fighter { return side === 'hero' ? this.hero : this.enemy; }

  private enter(index: number): void {
    this.active = index;
    this.emit({ type: 'switch', text: `Tocca a ${this.hero.name}!` });
    if (this.enemy.page > 1) {
      this.enemy.page = 1;
      this.announce('enemy', 'Da Capo', '«Un volto nuovo! Ricominciamo dalla pagina uno.»');
    }
  }

  private useItem({ item, target }: Action & { type: 'item' }): void {
    if (item === 'petardo') { this.throwPetard(); return; }
    const user = this.hero;
    const hero = item === 'sali' ? this.party[target ?? this.party.findIndex(({ hp }) => hp <= 0)]! : user;
    applyItem(this.bag, item, hero);
    this.say(`${user.name} usa ${ITEMS[item].name}${hero === user ? `. ${ITEMS[item].note}` : `: ${hero.name} si rialza con ${hero.hp} PF.`}`);
  }
  protected throwPetard(): void {
    this.bag.items.petardo! -= 1;
    this.say(`${this.hero.name} lancia un ${ITEMS.petardo.name}!`);
    this.blast();
  }
  /** Lo scoppio, contro il nemico di fronte. */
  protected blast(): void { this.hurt('enemy', this.sum(BLAST), 'Botto!'); }
  /** C'è ancora qualcuno contro cui combattere. */
  protected get goesOn(): boolean { return this.enemy.hp > 0; }

  protected drink(id: BrewId): void {
    const hero = this.hero;
    this.bag.brews![id]! -= 1;
    hero.brew = { id, spent: false };
    if (id === 'fumo') hero.hidden = true;
    this.say(`${hero.name} beve: ${BREWS[id].name}. ${BREWS[id].note}`);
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

  /**
   * Chi ha paura a volte perde l'azione. Mai due di fila, contando anche quella tolta da Quello Dietro di Me.
   * Si tira a ogni azione, anche per chi ne ha più d'una per giro. Esitare non consuma la paura, che si conta in attacchi.
   */
  private hesitates(): boolean {
    const { enemy } = this;
    const again = enemy.hesitated;
    enemy.hesitated = false;
    if (!enemy.scared || again || committed(enemy) || this.rng() >= FEAR.freeze[enemy.chief ? 'chief' : 'common']) return false;
    enemy.hesitated = true;
    // La prima volta ogni tipo di nemico ha la sua battuta, poi girano quelle comuni.
    const line = this.frozen.has(enemy.id) ? FREEZES_AGAIN[this.freezes++ % FREEZES_AGAIN.length]! : FREEZES[enemy.id];
    this.frozen.add(enemy.id);
    this.say(line(enemy.name));
    return true;
  }

  protected enemyTurn(): void {
    if (this.enemy.hp <= 0 || this.hero.hp <= 0) return;
    const enemy = this.enemy;
    if (enemy.surprised) { enemy.surprised = false; this.say(`${enemy.name} guarda ancora dall'altra parte.`); return; }
    if (enemy.stunned) { enemy.stunned = false; enemy.hesitated = true; this.say(`${enemy.name} non osa muoversi.`); return; }
    if (this.hesitates()) return;
    if (enemy.trait === 'roots' && !enemy.rooted && !enemy.bloomed && enemy.hp * 2 < enemy.maxHp) {
      enemy.rooted = enemy.bloomed = true;
      this.announce('enemy', 'Rifiorisce', `${enemy.name} canta piano. I rovi rifioriscono.`);
      return;
    }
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
    if (enemy.trait === 'plural') {
      if (enemy.hidden) { this.useMove('enemy', { ...attack, name: 'Stammo Ccà' }); return; }
      if (enemy.rounds % VANISH_EVERY === VANISH_EVERY - 1) {
        this.announce('enemy', 'Nun Ce Simmo', `${enemy.name} si toglie l'orecchino e lo mette al dito. «Nun ce simmo. Nun guradate.»`);
        enemy.hidden = true;
        this.say(`${enemy.name} sparisce alla vista.`);
        return;
      }
    }
    if (enemy.trait === 'courage') { this.useMove('enemy', { ...attack, hitBonus: this.courage() }); return; }
    if (enemy.trait === 'sermon') { this.preach(attack); return; }
    const order = orderOf(enemy)?.name;
    if (order === 'Riposo') { this.announce('enemy', 'Riposo', `${enemy.name} tira una boccata. Gli ordini sono ordini.`); return; }
    if (order === 'Carica') { this.useMove('enemy', { ...attack, name: 'Carica', damageFactor: this.charge }); return; }
    if (enemy.aiming) {
      if (this.targeted) this.useMove('enemy', { ...attack, name: 'Dardo Mirato', hitBonus: 5, damageFactor: 2 });
      else {
        const lost = this.party.find(({ id }) => id === enemy.aiming)!;
        enemy.aiming = undefined;
        this.say(lost === this.hero ? 'Non lo vede più. Tira lo stesso.' : `Mirava a${lost.name.startsWith('A') ? 'd' : ''} ${lost.name}. Tira lo stesso.`);
        this.useMove('enemy', attack);
      }
      enemy.aiming = undefined;
      return;
    }
    if (enemy.trait === 'aim') {
      this.announce('enemy', 'Mira con Calma', `${enemy.name} prende di mira ${this.hero.name}. Con calma.`);
      enemy.aiming = this.hero.id;
      return;
    }
    if (enemy.trait === 'prayer') {
      // Sempre al primo turno, poi ogni tanto, mai due volte di fila.
      enemy.prayed = !enemy.prayed && (enemy.prayed === undefined || this.rng() < 0.3);
      if (enemy.prayed) { this.wrongPrayer(); return; }
    }
    if (enemy.trait === 'fervor') {
      if (enemy.shouting || enemy.hoarse) { this.useMove('enemy', attack); enemy.hoarse = false; return; }
      this.announce('enemy', 'Fervore', '«LA LINFA SCORRE!» Non sente più i colpi.');
      enemy.shouting = SHOUT_TURNS;
      return;
    }
    if (enemy.trait === 'dragon') { this.dragonTurn(); return; }
    if (enemy.vials) { this.throwVial(enemy.special!); return; }
    const special = enemy.vials === undefined ? enemy.special : undefined;
    const useSpecial = special && !this.hero.status && this.rng() < 0.4;
    const held = this.hero.status?.kind === 'avvinghiato';
    this.useMove('enemy', useSpecial ? special : (held && enemy.drain) || attack);
  }

  /** Quanto colpisce meglio uno sgherro in compagnia. */
  protected courage(): number { return 0; }
  /** Sermone e Bastonata, a turno. Ogni pagina ascoltata porta alla successiva; se manca perde il filo. */
  private preach(blow: Move): void {
    const enemy = this.enemy;
    if (enemy.lostThread) {
      enemy.lostThread = false;
      this.announce('enemy', 'Filo Perso', `${enemy.name} ha perso il filo. Sfoglia le pagine.`);
      return;
    }
    enemy.preached = !enemy.preached;
    if (!enemy.preached) { this.useMove('enemy', blow); return; }
    const outcome = this.useMove('enemy', { ...blow, ...PAGES[enemy.page - 1]!, inflicts: 'spaventato' });
    enemy.lostThread = outcome === 'miss' || outcome === 'fumble';
    enemy.page = enemy.lostThread ? 1 : Math.min(PAGES.length, enemy.page + 1);
  }

  /** Su chi è già avvelenato il veleno agisce subito, oltre che a fine turno. */
  private throwVial(vial: Move): void {
    const { enemy, hero } = this;
    const poisoned = hero.status?.kind === 'avvelenato';
    enemy.vials! -= 1;
    const outcome = this.useMove('enemy', vial);
    if (poisoned && hero.hp > 0 && (outcome === 'hit' || outcome === 'crit')) {
      this.announce('enemy', 'Doppia Dose', 'Doppia dose: il veleno agisce subito.');
      this.hurt('hero', poisonOf(hero), '');
    }
    if (!enemy.vials && hero.hp > 0 && enemy.hp > 0) this.say('Ha finito le fiale. Le altre erano tinta.');
  }

  /** Azioni del nemico tra l'annuncio del Soffio e il Soffio: ogni eroe deve avere un turno per ripararsi. */
  protected get windup(): number { return 1; }
  private offend(): void {
    this.enemy.offended = true;
    this.enemy.moves = [{ ...this.enemy.moves[0]!, name: 'Artigliata Offesa' }];
  }
  /** Bandecus a cui hanno rivelato il finale: offeso da subito, e il primo Soffio è già in arrivo. Resta a tutti un turno per ripararsi. */
  provoke(): void {
    this.offend();
    this.enemy.inhaling = true;
    this.enemy.untilBreath = this.windup + 1;
    this.enemy.intro = 'Il libro è già chiuso. Trattiene il fiato, e le pietre tremano: sta per soffiare!';
  }
  /** Zampata e colpo largo a turno. Da offeso prende fiato, continua a colpire a bocca chiusa e poi soffia. */
  private dragonTurn(): void {
    const dragon = this.enemy;
    if (!dragon.offended && dragon.hp * 2 < dragon.maxHp) {
      this.offend();
      this.say('Bandecus chiude il libro. «Adesso basta.»');
    }
    if (dragon.inhaling) {
      dragon.untilBreath -= 1;
      if (!dragon.untilBreath) {
        dragon.inhaling = false;
        dragon.untilBreath = BREATH_PAUSE;
        this.useMove('enemy', BREATH);
        return;
      }
    } else if (dragon.offended) {
      if (!dragon.untilBreath) {
        dragon.inhaling = true;
        dragon.untilBreath = this.windup;
        this.say('Bandecus trattiene il fiato. Le pietre tremano: sta per soffiare!');
        return;
      }
      dragon.untilBreath -= 1;
    }
    this.useMove('enemy', dragon.sweeping ? { ...dragon.moves[0]!, ...SWEEPS[dragon.offended ? 'offended' : 'bored'] } : dragon.moves[0]!);
    dragon.sweeping = !dragon.sweeping;
  }
  /** Un commento per ogni tipo di scelta, una volta sola e solo da annoiato. */
  protected remark(kind: Remark): void {
    const text = this.enemy.remarks[kind];
    if (!text || this.enemy.offended) return;
    delete this.enemy.remarks[kind];
    this.say(`Bandecus: «${text}»`);
  }

  /** Tre esiti, due contro di sé. Chi ha già paura non può averne ancora: allora il Novizio si ferisce. */
  private wrongPrayer(): void {
    const { enemy, hero } = this;
    const roll = this.d(3);
    const works = roll === 3 && !hero.scared;
    this.announce('enemy', works ? 'Preghiera Riuscita' : 'Preghiera Sbagliata', `${enemy.name} recita una Preghiera Sbagliata!`);
    if (works) { this.say('Funziona. Il più sorpreso è lui.'); this.inflict(hero, 'spaventato'); }
    else if (roll === 2 && !enemy.scared) { this.say('Ha letto la pagina sbagliata.'); this.inflict(enemy, 'spaventato'); }
    else { this.say('Era quella per i nemici.'); this.hurt('enemy', this.d(4), ''); }
  }

  private powerOf(f: Fighter): number { return f.power + this.training(f) + (f.brew?.id === 'potenziante' ? BREW_BONUS.potenziante.power : 0) + (f.fury?.power ?? 0); }

  /** Riparo dai colpi che lo permettono: basta uno dei due modi, non si sommano. */
  protected shelter(f: Fighter): string { return f.hidden ? 'Nascosto: il grosso passa sopra.' : ''; }
  /** Un attacco è andato a segno: da che parte veniva, e se era da vicino. Contro o da parte di `hero`. */
  protected landed(_by: Side, _close: boolean): void { /* Conta solo in gruppo. */ }
  /** Eroi colpiti da una mossa nemica, per indice. Nel duello è sempre quello in campo. */
  protected reach(_move: Move): number[] { return [this.active]; }

  /**
   * Annuncia e risolve una mossa. Per colpire più eroi basta che la mossa di un nemico abbia `targets`:
   * un tiro e un danno a testa. Restituisce l'esito contro l'eroe scelto per primo.
   */
  protected useMove(side: Side, move: Move): Outcome | undefined {
    const user = this.fighter(side);
    const other: Side = side === 'hero' ? 'enemy' : 'hero';
    if (user.hp <= 0 || this.fighter(other).hp <= 0) return undefined;
    const targets = side === 'enemy' && move.dice ? this.reach(move) : [this.active];
    this.spreading = targets.length > 1;
    // Chi è stato stancato in questo turno usa lo stesso la mossa scelta, ma non supera il massimo.
    user.fatigue = Math.min(user.maxFatigue, user.fatigue + move.cost);
    this.announce(side, move.name);

    if (!move.dice) {
      // Il turno in cui si usa non conta.
      if (move.fury) { user.fury = { power: move.fury, turns: FURY_TURNS + 1 }; this.say(`${user.name} è in preda alla furia!`); }
      if (move.hides) { user.hidden = true; this.say(`${user.name} sparisce alla vista.`); }
      return undefined;
    }

    const main = this.active;
    const blow = { ...move, dice: move.dice, damageFactor: (move.damageFactor ?? 1) * SPREAD[targets.length as keyof typeof SPREAD] };
    let outcome: Outcome | undefined;
    for (const [i, index] of targets.entries()) {
      // Un Contropiede può averlo abbattuto a metà.
      if (user.hp <= 0) break;
      this.active = index;
      const result = this.blow(side, blow, i === targets.length - 1);
      if (index === main) outcome = result;
    }
    this.active = main;
    this.spreading = false;
    return outcome;
  }

  /** Un colpo contro un bersaglio. `last`: chiude l'attacco e consuma ciò che dura un certo numero di attacchi. */
  private blow(side: Side, move: Move & { dice: Dice }, last: boolean): Outcome {
    const user = this.fighter(side);
    const other: Side = side === 'hero' ? 'enemy' : 'hero';
    const target = this.fighter(other);
    const sneaky = user.hidden;
    const { outcome, die } = move.sureHit ? { outcome: 'hit' as const, die: 0 } : this.rollToHit(side, user, target, move);
    const power = this.powerOf(user);
    const wasScared = target.scared > 0;
    if (last) { user.hidden = false; if (user.scared) user.scared -= 1; }
    // Vale per un attacco solo, anche se manca.
    if (target.exposed?.by === user.id) target.exposed = undefined;

    if (outcome === 'fumble' && move.fumbleDice) this.hurt(side, this.sum(move.fumbleDice), 'La magia sfugge di mano.');
    const hit = outcome === 'hit' || outcome === 'crit';
    let dealt = 0;
    if (hit || (outcome === 'miss' && move.halfOnMiss)) {
      const dice = [move.dice, sneaky && SNEAK, move.bonusDice, target.status?.kind === 'avvinghiato' && move.bonusVsGrappled,
        target.status?.kind === 'inFiamme' && move.bonusVsBurning, this.struck.has(user.id) && move.bonusIfHurt].filter((d) => !!d);
      const rolls = Array.from({ length: outcome === 'crit' ? 2 : 1 }, () => dice.flatMap((d) => this.throwDice(d))).flat();
      const factor = effectiveness(move.essence, target.essence);
      const cover = move.sheltered ? this.shelter(target) : '';
      const notes = cover || (factor > 1 ? 'È molto efficace!' : factor < 1 ? 'Fa poco effetto.' : '');
      dealt = this.strike(other, { rolls, power, factor: factor * (move.damageFactor ?? 1) * (hit ? 1 : 0.5) * (cover ? 0.5 : 1), crit: outcome === 'crit' }, notes);
      // Sangue Caldo: 19-20 sul d20, oppure 8 sul dado di una mossa che non tira.
      const ignites = hit && user.passive === 'sangueCaldo' && (move.sureHit ? rolls[0]!.value === 8 : die >= 19);
      const inflicts = move.inflicts ?? (ignites ? 'inFiamme' : undefined);
      if (hit) this.landed(side, !!move.contact);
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
      this.landed(other, true);
    }
    return outcome;
  }

  private rollToHit(side: Side, user: Fighter, target: Fighter, move: Move): { outcome: Outcome; die: number } {
    const dice = user.hidden ? [this.d(20), this.d(20)] : [this.d(20)];
    const die = Math.max(...dice);
    const known = user.passive === 'hoContato' && this.counted ? 1 : 0;
    const bonus = user.aim + known + this.training(user) + (user.brew?.id === 'potenziante' ? BREW_BONUS.potenziante.aim : 0) + (move.hitBonus ?? 0) - (user.scared ? FEAR.aim[side] : 0) - (target.hidden ? 5 : 0);
    const defense = this.defenseFor(target);
    const critFrom = ((user.hidden ? move.critFromHidden : undefined) ?? move.critFrom ?? 20) - (target.exposed?.by === user.id ? target.exposed.amount : 0);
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
      const crit = outcome === 'crit';
      this.announce('enemy', crit ? 'Rovi Spezzati' : 'Rovi in Fiamme', `${crit ? 'Il colpo spezza i rovi' : 'I rovi prendono fuoco'}: ${target.name} non si cura più.${this.enemy.bloomed ? '' : ' Per ora.'}`);
      if (!this.enemy.bloomed) for (const [who, text] of GRAELE_WAKES) {
        if (who !== 'Graele' && !this.party.some((hero) => hero.name === who && hero.hp > 0)) break;
        this.say(`${who}: «${text}»`);
      }
    }
    if (outcome === 'crit' && target === this.enemy && this.enemy.potted) {
      this.enemy.potted = false;
      this.announce('enemy', 'Pentola Caduta', `La pentola vola via. Sotto, ${target.name} ha un bernoccolo e meno certezze.`);
    }
    if (outcome === 'crit' && user === this.hero) this.flourish(target);
    if (target.hp <= 0) return;
    this.lowerDefense(target, move);
    if (move.tires && target.fatigue < target.maxFatigue) {
      target.fatigue = Math.min(target.maxFatigue, target.fatigue + move.tires);
      this.say(`Resta sullo stomaco: ${target.name} ha ${move.tires} Fatica in più.`);
    }
    if (move.exposes) {
      target.exposed = { by: user.id, amount: move.exposes };
      this.say(`${user.name} ha visto dove fa male.`);
    }
    if (move.petrifies && wasScared && !this.petrified && target === this.enemy) {
      this.petrified = true;
      this.enemy.stunned = true;
      this.say(`${target.name} guarda dietro ${user.name} e si blocca.`);
    }
    if (inflicts) this.inflict(target, inflicts, move.longer, move.inflicts ? undefined : 'sangueCaldo');
  }

  /** Il critico di ogni eroe, oltre ai dadi doppi: docs/04-eroi.md. */
  private flourish(target: Fighter): void {
    const { hero } = this;
    if (hero.id === 'ludo' && this.goesOn) { hero.hidden = true; this.say(`${hero.name} sparisce alla vista.`); }
    if (hero.id === 'axel' && hero.fatigue && this.goesOn) { hero.fatigue = Math.max(0, hero.fatigue - CRIT.rest); this.say(`${hero.name} riprende fiato: -${CRIT.rest} Fatica.`); }
    if (target.hp <= 0) return;
    if (hero.id === 'sigrid') this.lowerDefense(target, CRIT.crack);
    // Il Teschio allunga la paura anche qui.
    if (hero.id === 'esau') this.inflict(target, 'spaventato', hero.armed ? 1 : 0);
  }

  /** Non si somma e non sostituisce un calo più forte. */
  private lowerDefense(target: Fighter, move: Pick<Move, 'defenseDown' | 'defenseDownTurns'>): void {
    if (!move.defenseDown) return;
    const before = target.defenseDown?.amount ?? 0;
    if (move.defenseDown < before) return;
    target.defenseDown = { amount: move.defenseDown, turns: move.defenseDownTurns ?? 3 };
    if (move.defenseDown > before) this.say(`${target.name}: la Difesa cala.`);
  }

  protected inflict(target: Fighter, kind: StatusKind, longer = 0, passive?: Passive): void {
    if (kind === 'spaventato') {
      // Chi ha già paura ne riprende la durata piena, senza sommarla.
      const news = !target.scared;
      target.scared = Math.max(target.scared, FEAR.lasts + longer);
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
    const factor = roll.factor * this.guard(this.fighter(side)) * (side === 'enemy' && this.enemy.shouting ? 0.5 : 1);
    const amount = Math.max(1, Math.round((total(roll.rolls) + roll.power) * factor));
    if (side === 'hero') this.struck.add(this.hero.id);
    this.lose(side, amount, note, after, { ...roll, factor });
    return amount;
  }
  /** Danno senza dadi in vista: veleno, fiamme, contraccolpi. */
  protected hurt(side: Side, amount: number, note: string): void { this.lose(side, Math.max(1, Math.round(amount * this.guard(this.fighter(side)))), note); }
  private lose(side: Side, amount: number, note: string, after = '', roll?: DamageRoll): void {
    const target = this.fighter(side);
    const passive = this.skin(target) < 1 ? 'pelleDura' : undefined;
    target.hp = Math.max(0, target.hp - amount);
    const saved = target.hp <= 0 && target.brew?.id === 'sorso' && !target.brew.spent;
    if (saved) { target.hp = 1; target.brew!.spent = true; }
    this.emit({ type: 'damage', side, amount, roll, passive, text: `${note ? `${note} ` : ''}${target.name} perde ${amount} PF.${after && ` ${after}`}` });
    if (saved) this.say(`Ultimo Sorso: ${target.name} resta in piedi, per principio.`);
    if (target.passive === 'pelleDura' && !this.toughened && target.hp > 0 && target.hp * 2 < target.maxHp) {
      this.toughened = true;
      this.say(`Pelle Dura: ${target.name} stringe i denti e subisce meno danni.`, 'pelleDura');
    }
  }

  /** Stati e durate di chi ha finito il turno. */
  protected upkeep(side: Side): void {
    const f = this.fighter(side);
    if (f.status?.kind === 'avvelenato') this.hurt(side, poisonOf(f), 'Il veleno agisce.');
    else if (f.status?.kind === 'inFiamme') {
      this.hurt(side, this.d(4), 'Le fiamme bruciano.');
      if (--f.status.turns <= 0) f.status = undefined;
    } else if (f.status?.kind === 'avvinghiato' && this.d(20) >= 12) { f.status = undefined; this.say(`${f.name} si libera.`); }
    if (f.defenseDown && --f.defenseDown.turns <= 0) f.defenseDown = undefined;
    if (f.fury && --f.fury.turns <= 0) { f.fury = undefined; this.say(`La furia di ${f.name} si spegne.`); }
  }
  /** Esau conta i suoi turni in campo, poi svela la Difesa. */
  protected study(): void {
    if (this.hero.passive !== 'hoContato' || this.hero.hp <= 0 || this.counted) return;
    this.studied += 1;
    if (this.counted) this.say(this.reveal(), 'hoContato');
  }
  protected reveal(): string { return `${this.hero.name} ha contato: la Difesa di ${this.enemy.name} è ${this.defenseFor(this.enemy)}.`; }
  protected knockOut(): void {
    this.say(`${this.hero.name} è KO!`);
    this.hero.status = undefined;
    clearFieldEffects(this.hero);
  }
  protected defeat(): void {
    this.phase = 'lost';
    const lost = Math.floor(this.bag.coins * this.penalty);
    this.bag.coins -= lost;
    this.say(lost ? `Il gruppo è sconfitto. Perdi ${lost} monete.` : 'Nessuno resta in piedi.');
  }

  private endRound(): void {
    for (const side of ['hero', 'enemy'] as const) {
      if (this.hero.hp <= 0 || this.enemy.hp <= 0) break;
      this.upkeep(side);
    }
    if (this.enemy.hp <= 0) this.win();
    else { this.study(); this.bossRound(); }
    if (this.hero.hp > 0) return;
    this.knockOut();
    if (this.phase === 'won') return;
    if (this.party.some((hero) => hero.hp > 0)) this.phase = 'replace';
    else this.defeat();
  }

  /** Fine turno: voce dello Zelota, ordini di Broumotto, cure di Suor Gramigna e abiti di Madama Cocciniglia. */
  protected bossRound(): void {
    const enemy = this.enemy;
    const changing = enemy.trait === 'dress' && (enemy.rounds + 1) % enemy.dressEvery === 0;
    if (changing) this.announce('enemy', 'Cambio d\'Abito', `${enemy.name} si cambia d'abito.`);
    enemy.rounds += 1;
    const order = orderOf(enemy);
    if (order) this.announce('enemy', `Ordine: ${order.name}`, this.shoutOf(order));
    if (enemy.shouting && --enemy.shouting === 0) {
      enemy.hoarse = true;
      this.announce('enemy', 'Senza Voce', `${enemy.name} è rimasto senza voce.`);
    }
    if (enemy.rooted && enemy.hp < enemy.maxHp) {
      const healed = Math.min(enemy.maxHp - enemy.hp, this.healing(enemy));
      enemy.hp += healed;
      this.announce('enemy', 'Rovi Vivi', `I rovi si richiudono sulle ferite: ${enemy.name} recupera ${healed} PF.`);
    }
    if (changing) {
      const essence = nextDress(enemy.essence!);
      enemy.essence = essence;
      enemy.moves = enemy.moves.map((move) => ({ ...move, essence }));
      this.say(DRESS_TEXT[essence]!);
    }
  }

  /** Lo Sporone abbattuto da vicino avvelena. */
  protected burst(): void {
    if (!this.enemy.poisonOnDeath || this.hero.hp <= 0) return;
    this.say(this.felledClose ? 'Scoppia in una nuvola di spore.' : 'Scoppia in una nuvola di spore. Per fortuna, lontano.');
    if (this.felledClose) this.inflict(this.hero, 'avvelenato');
  }

  protected win(): void {
    this.phase = 'won';
    this.say(`${this.enemy.name} è al tappeto!`);
    this.burst();
    this.collect([this.enemy]);
  }
  /** Esperienza e monete di chi è stato battuto, poi si lascia il campo. */
  protected collect(beaten: readonly Enemy[]): void {
    const xp = beaten.reduce((sum, foe) => sum + foe.level * 10 * (foe.lesson ?? foe.reward), 0);
    const coins = beaten.reduce((sum, foe) => sum + foe.level * 3 * foe.reward, 0) * this.purse;
    this.bag.coins += coins;
    this.say(`Ottieni ${xp} punti esperienza e ${coins} monete.`);
    for (const hero of this.party) if (hero.hp > 0) hero.fatigue = Math.max(0, hero.fatigue - 1);
    for (const message of gainXp(this.party, xp)) this.say(message);
    this.leaveField();
  }

  private leaveField(): void {
    for (const hero of this.party) {
      clearFieldEffects(hero);
      hero.brew = undefined;
      if (hero.status?.kind === 'inFiamme') hero.status = undefined;
    }
  }
}
