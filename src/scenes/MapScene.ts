import * as Phaser from 'phaser';
import { heroTexture } from '../art/fighters';
import { closeOn, plain, type Entrance } from '../fx/entrance';
import { KO_FRAME, walkerFrame } from '../art/walkers';
import { createGround, TILE } from '../art/world';
import { applyItem, ITEMS, type ItemId, type Phase } from '../core/battle';
import { BREW_IDS, BREWS, type BrewId } from '../core/brews';
import { attempt, breakOne, bruise, decipher, doer, emptied, hasKey, jam, jammed, openLock, pickPocket, search, stealthTarget, wasForced, type Skill } from '../core/checks';
import { EncounterTracker, type EncounterGroup } from '../core/encounters';
import { restore } from '../core/fighter';
import { directionBetween, Grid, neighbour, type Cell, type Direction } from '../core/grid';
import { arm, MAX_LEVEL, xpToNext } from '../core/heroState';
import { advanceParty } from '../core/party';
import { STAKES, wager, WELL_CHEAT } from '../core/pastimes';
import { createRng, type Rng } from '../core/rng';
import { createSession, freeCaptive, regroup, type Session } from '../core/session';
import { approachBonus, approachRefusal, tryApproach, type Approach, type Check } from '../core/finale';
import type { SavedGame } from '../core/save';
import { lineOfSight } from '../core/sight';
import type { Barrier, CultistPost, Prison } from '../data/camp';
import { BOSS_FOES, BOSS_IDS, BOSSES, bossLevel, DRAGON_LEVEL, LEDGER_HINT, LEDGER_LINES, LEDGER_VAT, sealCount, type BossFate, type BossId } from '../data/bosses';
import { VIGILS } from '../data/campfire';
import { asRead, GRAVE_REMARKS, luckyRemark, luckyWord, readingRemark, SIGN_REMARKS } from '../data/reading';
import { creaturesIn, type FoeId } from '../data/creatures';
import { RESCUES, type Line } from '../data/dialogues';
import { DRAGON_LINES, type EndingId } from '../data/finale';
import { passiveLine, RELICS } from '../data/heroCombat';
import { HEROES, type HeroId } from '../data/heroes';
import { BORGIA_GRAVE, EPITAPHS, DOME_FALLS, DOME_HINT, GATE_LINES, GATE_OPENING, GATE_WAITING, GATEWAY, HOUSES, LOOT, RELIC_SPOTS, RUNES, SHELVES, SHORTCUTS, VILLAGE_MAP, WELL, WELL_NOTE, type LockedHouse, type Loot, type Rune, type Shortcut } from '../data/village';
import { BARRIERS, CELLAR_DOOR, ORTICA, ORTICA_DOOR, POSTS, PRISONS, SIGNS, START, WORLD_MAP } from '../data/world';
import { zoneAt } from '../data/zones';
import { controls } from '../input/controls';
import { writeSave } from '../storage';
import { ChoiceMenu, Die, type Option } from '../ui/battleUi';
import { hideDialog, hidePlace, showDialog, showPlace } from '../ui/dialog';
import { MapProps, placeImage } from './MapProps';

const WALK_MS = 190;
const RUN_MS = 105;
const FLEE_GRACE_STEPS = 6;
const PRICES: Record<ItemId, number> = { infuso: 8, miele: 12 };
const CELLAR = 'cantina';
const STONE_GATE = 'porta-di-pietra';
/** Biglietto già letto, salvato insieme ai passaggi aperti. */
const NOTE = 'biglietto-graele';
const NOTE_DISTANCE = 6;
const doorId = (id: BossId): string => `porta-${id}`;
/** Una partita nuova con l'eroe scelto, oppure quella salvata. */
export type MapData = { leader: HeroId } | { save: SavedGame };

interface Member { id: HeroId; sprite: Phaser.GameObjects.Image; from: Cell; to: Cell; facing: Direction }
interface Guard { post: CultistPost; cell: Cell; sprite: Phaser.GameObjects.Image; sleep: Phaser.GameObjects.Image | undefined }
interface Chief { id: BossId; sprite: Phaser.GameObjects.Image }
interface Relic { id: HeroId; cell: Cell; sprite: Phaser.GameObjects.Image }
interface Captive { id: HeroId; prison: Prison; parts: Phaser.GameObjects.Image[] }

const same = (a: Cell, b: Cell): boolean => a.x === b.x && a.y === b.y;
const nameOf = (id: HeroId): string => HEROES.find((hero) => hero.id === id)!.name;

/** I tre capi si affrontano in gruppo. */
const isBoss = (foe: FoeId): boolean => BOSS_IDS.some((id) => id === foe);

export class MapScene extends Phaser.Scene {
  private grid!: Grid;
  private session!: Session;
  private rng!: Rng;
  private encounters!: EncounterTracker;
  private members: Member[] = [];
  private guards: Guard[] = [];
  private captives: Captive[] = [];
  private relics: Relic[] = [];
  /** Capi da affrontare o risparmiati. */
  private chiefs: Chief[] = [];
  /** Con chi si è già parlato da quando si è aperto il gioco: la seconda volta si taglia corto. */
  private met = new Set<BossId | 'bandecus'>();
  private die: Die | undefined;
  private props!: MapProps;
  private zone: string | undefined;
  private lantern!: Phaser.GameObjects.Image;
  private menu!: ChoiceMenu;
  /** Avanzamento del passo in corso, da 0 a 1; undefined da fermi. */
  private progress: number | undefined;
  private stepCount = 0;
  private graceSteps = 0;
  private respawn: Cell = START;
  /** Una scena parlata o un menu è in corso: il gruppo non si muove. */
  private busy = false;
  private advance: (() => void) | undefined;
  private battleOver: ((result: Phase) => void) | undefined;

  constructor() { super('Map'); }

  create(data: MapData): void {
    const save = 'save' in data ? data.save : undefined;
    this.grid = new Grid(WORLD_MAP);
    this.rng = createRng(Date.now());
    this.encounters = new EncounterTracker(this.rng);
    this.session = 'save' in data ? data.save.session : createSession(data.leader);
    // Salvataggi di prima che il capogruppo a terra lasciasse il posto.
    regroup(this.session);
    this.menu = new ChoiceMenu();
    this.progress = undefined;
    this.stepCount = 0;
    this.graceSteps = 0;
    this.respawn = save && this.grid.isWalkable(save.respawn) ? save.respawn : START;
    this.zone = undefined;
    this.busy = false;
    this.advance = undefined;
    this.battleOver = undefined;
    this.members = [];
    this.met = new Set();
    this.die = undefined;
    controls.flush();

    // Terreno e arredi nascono dalla mappa intatta, poi si toglie ciò che il gruppo ha già aperto.
    // Case frugate quando non erano ancora chiuse.
    for (const { id, crate } of HOUSES) if (this.session.looted.has(crate)) this.session.opened.add(id);
    createGround(this, 'ground', this.grid);
    this.add.image(0, 0, 'ground').setOrigin(0);
    this.props = new MapProps(this, this.grid);
    for (const { id, cells } of this.passages()) if (this.session.opened.has(id)) this.openCells(cells);
    for (const key of Object.keys(RUNES)) if (this.session.looted.has(key)) this.dim(key);
    const at = save && this.grid.isWalkable(save.at) ? save.at : this.respawn;
    for (const { id } of this.session.party) this.addMember(id, at);
    if (save) this.members[0]!.facing = save.facing;
    placeImage(this, 'walk-ortica', ORTICA, walkerFrame('down', 0));
    this.guards = POSTS.filter((post) => !this.session.defeated.has(post.id)).map((post) => ({
      post, cell: post.cell, sprite: placeImage(this, `walk-${post.foe}`, post.cell, walkerFrame(post.facing, 0)),
      sleep: post.asleep ? placeImage(this, 'sleep', { x: post.cell.x, y: post.cell.y - 1 }, 0, 0.9, 5) : undefined,
    }));
    this.captives = this.session.captives.map((id, index) => {
      // Le prigioni si aprono in ordine: chi manca all'appello occupa le ultime.
      const prison = PRISONS[PRISONS.length - this.session.captives.length + index]!;
      const parts = [placeImage(this, `walk-${id}`, prison.cell, walkerFrame('down', 0))];
      if (prison.caged) parts.push(placeImage(this, 'cage', prison.cell, 0, 0.1));
      return { id, prison, parts };
    });
    this.relics = HEROES.filter(({ id }) => !this.session.party.some((hero) => hero.id === id && hero.armed))
      .map(({ id }) => ({ id, cell: RELIC_SPOTS[id].cell, sprite: placeImage(this, `relic-${id}`, RELIC_SPOTS[id].cell) }));
    this.chiefs = BOSS_IDS.filter((id) => BOSSES[id].freed || this.session.bosses[id] !== 'banished').map((id) => ({ id, sprite: placeImage(this, `walk-${(this.session.bosses[id] && BOSSES[id].freed) ?? id}`, BOSSES[id].cell, walkerFrame('down', 0)) }));
    this.props.setGate(this.session.bosses, this.session.opened.has(STONE_GATE));
    this.lantern = this.add.image(0, 0, 'lantern').setDepth(1000);
    this.cameras.main.setBounds(0, 0, this.grid.width * TILE, this.grid.height * TILE);
    this.draw(0);

    const onWake = (_systems: unknown, wake: { result: Phase }) => {
      controls.flush();
      const done = this.battleOver;
      this.battleOver = undefined;
      done?.(wake.result);
    };
    this.events.on(Phaser.Scenes.Events.WAKE, onWake);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.WAKE, onWake);
      this.menu.destroy();
      this.die?.destroy();
      hideDialog();
      hidePlace();
    });
    this.enterZone();
    if (!('leader' in data)) return;

    const others = this.session.captives.map(nameOf);
    void this.script(() => this.talk([
      ['', "L'imboscata è durata meno di un minuto. La Congrega della Linfa Nera vi aspettava sul ponte."],
      ['', `${others[0]}, ${others[1]} e ${others[2]} sono prigionieri nel campo. ${nameOf(data.leader)} no.`],
      ['', 'Vanno liberati. Il primo è vicino: segui il sentiero a sinistra.'],
    ]));
  }

  override update(time: number, delta: number): void {
    this.menu.update();
    this.die?.spin();
    if (this.busy) {
      if (this.advance && (controls.take('confirm') || controls.take('cancel'))) {
        const next = this.advance;
        this.advance = undefined;
        next();
      }
      this.draw(time);
      return;
    }
    if (this.progress !== undefined) {
      this.progress += delta / (controls.isHeld('cancel') ? RUN_MS : WALK_MS);
      if (this.progress >= 1) {
        const extra = Math.min(this.progress - 1, 0.99);
        this.finishStep();
        // Se il movimento continua, il tempo avanzato passa al passo dopo: niente scatti.
        if (!this.busy && this.tryStep()) this.progress = extra;
      }
    } else if (controls.take('menu')) void this.script(() => this.partyMenu());
    else if (controls.take('confirm')) this.interact();
    else this.tryStep();
    controls.take('cancel');
    this.draw(time);
  }

  // --- Allestimento ---

  /** Tutto ciò che si apre una volta per tutte, con il nome usato nei salvataggi. */
  private passages(): { id: string; cells: readonly Cell[] }[] {
    return [
      ...BARRIERS.map(({ id, xs, y }) => ({ id, cells: xs.map((x) => ({ x, y })) })),
      ...SHORTCUTS,
      { id: CELLAR, cells: [CELLAR_DOOR] },
      ...BOSS_IDS.map((id) => ({ id: doorId(id), cells: [BOSSES[id].door] })),
      ...HOUSES.map(({ id, door }) => ({ id, cells: [door] })),
      { id: STONE_GATE, cells: GATEWAY },
    ];
  }
  private openCells(cells: readonly Cell[]): void {
    for (const cell of cells) {
      this.grid.set(cell, this.grid.at(cell) === 'lockedDoor' ? 'floor' : 'path');
      this.props.at(cell)?.setAlpha(0);
    }
  }

  private addMember(id: HeroId, cell: Cell): void {
    this.members.push({ id, sprite: this.add.image(0, 0, heroTexture('walk', this.session.party.find((hero) => hero.id === id)!)).setOrigin(0.5, 1), from: cell, to: cell, facing: 'down' });
  }

  /** Rimette in fila il gruppo: i posti restano dove sono, cambia chi li occupa. */
  private regroup(): void {
    regroup(this.session);
    const places = this.members.map(({ from, to, facing }) => ({ from, to, facing }));
    this.members = this.session.party.map(({ id }, index) => ({ ...this.members.find((member) => member.id === id)!, ...places[index]! }));
  }
  private restoreAll(): void {
    this.session.party.forEach(restore);
    this.regroup();
  }

  // --- Movimento ---

  private isFree(cell: Cell): boolean {
    return this.grid.isWalkable(cell) && !same(cell, ORTICA)
      && !this.guards.some((guard) => same(guard.cell, cell)) && !this.captives.some((captive) => same(captive.prison.cell, cell))
      && !this.relics.some((relic) => same(relic.cell, cell)) && !this.chiefs.some(({ id }) => same(BOSSES[id].cell, cell));
  }

  private tryStep(): boolean {
    const tapped = controls.takeDirection();
    const direction = controls.direction ?? tapped;
    if (!direction) return false;
    const leader = this.members[0]!;
    leader.facing = direction;
    const next = neighbour(leader.to, direction);
    if (!this.isFree(next)) return false;
    const positions = advanceParty(this.members.map((member) => member.to), next);
    this.members.forEach((member, index) => {
      member.from = member.to;
      member.to = positions[index]!;
      member.facing = directionBetween(member.from, member.to) ?? member.facing;
    });
    this.progress = 0;
    this.stepCount += 1;
    return true;
  }

  private finishStep(): void {
    this.progress = undefined;
    for (const member of this.members) member.from = member.to;
    if (this.graceSteps > 0) this.graceSteps -= 1;
    const at = this.members[0]!.to;
    this.enterZone();
    if (this.graceSteps === 0) for (const guard of this.guards) {
      if (guard.post.asleep) continue;
      const path = lineOfSight(guard.cell, guard.post.facing, at, (cell) => this.isFree(cell));
      if (path) { void this.script(() => this.spotted(guard, path)); return; }
    }
    if (this.canReadNote(at)) {
      this.session.opened.add(NOTE);
      void this.script(() => this.talk(WELL_NOTE));
      return;
    }
    const found = this.encounters.step(this.grid.at(at) === 'tallGrass' && !!zoneAt(at)?.encounters, zoneAt(at)?.encounters);
    if (found) void this.script(() => this.ambush(found));
  }

  /** Il biglietto di Graele, finché ha senso cercarla. */
  private canReadNote({ x, y }: Cell): boolean {
    return Math.max(Math.abs(x - WELL.x), Math.abs(y - WELL.y)) <= NOTE_DISTANCE && this.session.party.length === HEROES.length
      && !this.session.bosses.gramigna && !this.session.opened.has(NOTE);
  }

  private enterZone(): void {
    const zone = zoneAt(this.members[0]!.to);
    if (!zone || zone.id === this.zone) return;
    this.zone = zone.id;
    showPlace(zone.name);
  }

  private teleport(cell: Cell): void {
    for (const member of this.members) { member.from = cell; member.to = cell; member.facing = 'down'; }
    this.enterZone();
  }

  // --- Scene parlate ---

  /** Esegue una sequenza bloccando il movimento finché non finisce. */
  private async script(run: () => Promise<void>): Promise<void> {
    this.busy = true;
    controls.flush();
    await run();
    hideDialog();
    controls.flush();
    this.busy = false;
  }

  private async talk(lines: readonly Line[]): Promise<void> {
    for (const line of lines) {
      const [speaker, text] = asRead(this.session.party[0]!.id, line);
      showDialog(speaker, text);
      controls.flush();
      await new Promise<void>((next) => { this.advance = next; });
    }
    hideDialog();
  }

  private async fight(foe: FoeId, level: number, { hint, entrance = foe === 'bandecus' || isBoss(foe) ? 'boss' : 'duel', surprise }: { hint?: string | undefined; entrance?: Entrance; surprise?: boolean } = {}): Promise<Phase> {
    // Il vantaggio del falò vale per una battaglia sola, comunque finisca.
    const { boon } = this.session;
    delete this.session.boon;
    hidePlace();
    const moving = !plain();
    if (moving) {
      const { sprite } = this.members[0]!;
      // Va in campo il primo ancora in piedi, come in battaglia.
      await closeOn(this, entrance, { hero: this.session.party.find((hero) => hero.hp > 0)!, foe }, sprite.x, sprite.y - 8);
    }
    const result = await new Promise<Phase>((done) => {
      this.battleOver = done;
      this.scene.sleep();
      // Prima di conoscere Nonna Ortica la sconfitta non costa nulla.
      this.scene.run(isBoss(foe) ? 'Skirmish' : 'Battle', { session: this.session, foe, level, rng: this.rng, hint, boon, surprise, entrance: moving ? entrance : undefined, penalty: this.session.metOrtica ? 0.1 : 0 });
    });
    this.regroup();
    return result;
  }

  private async defeat(): Promise<void> {
    this.restoreAll();
    this.teleport(this.respawn);
    if (this.session.metOrtica) await this.talk([['Nonna Ortica', 'Di nuovo. Vi ho ricuciti. Le macchie sul tappeto restano vostre.']]);
    else await this.talk([['', 'Vi svegliate poco lontano, ammaccati ma interi. I cultisti non hanno guardato bene.']]);
  }

  private async ambush(group: EncounterGroup, entrance: Entrance = 'grass'): Promise<void> {
    const ids = creaturesIn(group);
    const [min, max] = zoneAt(this.members[0]!.to)!.levels;
    const level = min + Math.floor(this.rng() * (max - min + 1));
    if (await this.fight(ids[Math.floor(this.rng() * ids.length)]!, level, { entrance }) === 'lost') await this.defeat();
  }

  private async spotted(guard: Guard, path: readonly Cell[]): Promise<void> {
    const alert = placeImage(this, 'alert', { x: guard.cell.x, y: guard.cell.y - 1 }, 0, 5).setY(guard.cell.y * TILE - 9);
    await this.pause(450);
    alert.destroy();
    for (const [i, cell] of path.entries()) {
      guard.sprite.setFrame(walkerFrame(guard.post.facing, 1 + (i % 2)));
      await this.tween(guard.sprite, { x: (cell.x + 0.5) * TILE, y: (cell.y + 1) * TILE }, 170);
      guard.sprite.setDepth(1 + cell.y);
      guard.cell = cell;
    }
    guard.sprite.setFrame(walkerFrame(guard.post.facing, 0));
    await this.challenge(guard);
  }

  /** Chi non le sta davanti può provare altro, se c'è Ludo. */
  private async approach(guard: Guard): Promise<void> {
    const { post } = guard;
    const { party } = this.session;
    const seen = same(neighbour(guard.cell, post.facing), this.members[0]!.to);
    if (seen || post.asleep || !party.some(({ id, hp }) => id === 'ludo' && hp > 0)) { await this.challenge(guard); return; }
    const detail = `Ludo: d20 + ${doer(party, 'sorprendere').bonus}.`;
    const chosen = await this.menu.ask<'affronta' | 'sorprendere' | 'borseggiare'>([
      { label: 'Agguato', detail: `Coglierlo di sorpresa. ${detail}`, value: 'sorprendere' },
      { label: 'Borseggia', detail: `Vedere cos'ha in tasca. ${detail}`, value: 'borseggiare', disabled: emptied(this.session, post.id) ? 'Tasche vuote.' : undefined },
      { label: 'Affronta', detail: 'Un colpetto sulla spalla, e via.', value: 'affronta' },
    ], true);
    if (!chosen) return;
    if (chosen === 'affronta') { await this.challenge(guard); return; }
    const success = await this.showRoll(attempt(party, chosen, stealthTarget(post.level), this.rng));
    if (!success) {
      await this.talk([['', chosen === 'sorprendere' ? 'Un rametto. C\'è sempre un rametto.' : 'La tasca era già occupata: c\'era la sua mano.']]);
      await this.challenge(guard);
    } else if (chosen === 'sorprendere') {
      await this.talk([['', 'Ludo gli è alle spalle. Non se n\'è accorto nessuno, lui compreso.']]);
      await this.challenge(guard, true);
    } else {
      const house = HOUSES.find(({ id, keeper }) => keeper === post.id && !this.session.opened.has(id));
      const coins = pickPocket(this.session, post.id, house?.id, this.rng);
      await this.talk([['', coins ? `Ludo sfila ${coins} monete.` : `Ludo sfila una chiave: ${house!.name}.`], ['Ludo', 'Mi ha pure sorriso.']]);
    }
  }

  private async challenge(guard: Guard, surprise = false): Promise<void> {
    const { post } = guard;
    const leader = this.members[0]!;
    guard.sleep?.destroy();
    guard.sleep = undefined;
    if (!surprise) guard.sprite.setFrame(walkerFrame(directionBetween(guard.cell, leader.to) ?? post.facing, 0));
    leader.facing = directionBetween(leader.to, guard.cell) ?? leader.facing;
    if (!surprise) await this.talk(post.before);
    const result = await this.fight(post.foe, post.level, { hint: post.hint, surprise });
    if (result !== 'won') {
      guard.cell = post.cell;
      guard.sprite.setPosition((post.cell.x + 0.5) * TILE, (post.cell.y + 1) * TILE).setDepth(1 + post.cell.y).setFrame(walkerFrame(post.facing, 0));
      this.graceSteps = FLEE_GRACE_STEPS;
      if (result === 'lost') await this.defeat();
      return;
    }
    const house = HOUSES.find((other) => other.keeper === post.id && !this.session.opened.has(other.id) && !hasKey(this.session, other));
    this.session.defeated.add(post.id);
    await this.talk(post.after);
    this.guards = this.guards.filter((other) => other !== guard);
    await this.tween(guard.sprite, { alpha: 0 }, 400);
    guard.sprite.destroy();
    if (house) await this.talk([['', `Ottieni la chiave: ${house.name}.`]]);
    if (post.id === 'balestriere') await this.talk([['', 'Ottieni la chiave della cantina.']]);
  }

  private async rescue(captive: Captive): Promise<void> {
    const guard = captive.prison.guard;
    if (!this.session.defeated.has(guard)) { await this.talk([[nameOf(captive.id), 'Prima la guardia. Io non mi muovo, evidentemente.']]); return; }
    const [body, cage] = captive.parts;
    if (cage) { await this.tween(cage, { alpha: 0 }, 350); cage.destroy(); }
    body!.setFrame(walkerFrame(directionBetween(captive.prison.cell, this.members[0]!.to) ?? 'down', 0));
    await this.talk(RESCUES[captive.id][this.session.party[0]!.id] ?? []);
    body!.destroy();
    this.captives = this.captives.filter((other) => other !== captive);
    freeCaptive(this.session, captive.id);
    this.addMember(captive.id, captive.prison.cell);
    this.restoreAll();
    this.respawn = captive.prison.respawn;
    const count = this.session.party.length;
    await this.talk([
      ['', `${nameOf(captive.id)} si unisce al gruppo! Tutti riprendono fiato.`],
      ['', count < 4 ? `Ora siete in ${count}: abbastanza per spostare il prossimo sbarramento.` : 'Il gruppo è al completo. Lo sbarramento a nord porta al ponte.'],
    ]);
  }

  private async pushBarrier(barrier: Barrier): Promise<void> {
    const count = this.session.party.length;
    if (count < barrier.heroes) {
      await this.talk([['', `Tronchi pesanti. Servono almeno ${barrier.heroes} persone, e siete ${count === 1 ? 'una' : count}.`]]);
      return;
    }
    if (barrier.id === 'tronchi-villaggio' && !this.session.metOrtica) {
      await this.talk([['', 'Dalla casa sotto la palizzata arriva una voce: «Prima vi fate vedere da me. Poi andate a farvi rovinare».']]);
      return;
    }
    const cells = barrier.xs.map((x) => ({ x, y: barrier.y }));
    await Promise.all(cells.map((cell, i) => { const image = this.props.at(cell)!; return this.tween(image, { x: image.x + (i ? 14 : -14), alpha: 0 }, 450); }));
    this.openCells(cells);
    this.session.opened.add(barrier.id);
    await this.talk([['', `In ${count} i tronchi si spostano. Il sentiero è libero.`]]);
  }

  private async visitOrtica(): Promise<void> {
    if (!this.session.metOrtica) {
      this.session.metOrtica = true;
      this.respawn = ORTICA_DOOR;
      await this.talk([
        ['Nonna Ortica', 'Quattro eroi, otto stivali infangati. Il tappeto era pulito.'],
        ['Nonna Ortica', 'Sedetevi. La Congrega ha preso le vostre cose e le ha sparse per Rovoscuro. Bandecus colleziona, loro perdono.'],
        ['Nonna Ortica', 'Quando cadrete, vi riporteranno qui. Ho detto quando.'],
      ]);
    } else await this.talk([['Nonna Ortica', 'Ancora vivi. Bene. Fermi, che brucia.']]);
    this.restoreAll();
    await this.talk([['', this.save() ? 'Il gruppo recupera i PF e smaltisce la Fatica. Partita salvata.' : 'Il gruppo recupera i PF e smaltisce la Fatica.']]);
    const { bag } = this.session;
    for (;;) {
      const options: Option<ItemId>[] = (Object.keys(ITEMS) as ItemId[]).map((item) => ({
        label: `${ITEMS[item].name} · ${PRICES[item]} monete`, detail: `${ITEMS[item].note} Ne hai ${bag.items[item]}. Monete: ${bag.coins}.`, value: item,
        disabled: bag.coins < PRICES[item] ? 'Monete insufficienti.' : undefined,
      }));
      const bought = await this.menu.ask(options, true);
      if (!bought) return;
      bag.coins -= PRICES[bought];
      bag.items[bought] += 1;
    }
  }

  private async partyMenu(): Promise<void> {
    const { bag, party } = this.session;
    for (;;) {
      const seals = BOSS_IDS.filter((id) => this.session.bosses[id]).map((id) => BOSSES[id].seal);
      const options: Option<number | 'seals' | 'save' | 'title'>[] = party.map((hero, index) => ({
        label: hero.name, value: index, disabled: hero.hp <= 0 ? 'KO.' : undefined,
        detail: `Liv. ${hero.level} · PF ${hero.hp}/${hero.maxHp} · Fatica ${hero.fatigue}/${hero.maxFatigue} · Esp. ${hero.level < MAX_LEVEL ? `${hero.xp}/${xpToNext(hero.level)}` : 'al massimo'}${hero.status ? ' · Avvelenato' : ''}${hero.armed ? ` · ${RELICS[hero.id].name}` : ''}. ${passiveLine(hero.id)}`,
      }));
      options.push(
        { label: `Sigilli ${seals.length}/${BOSS_IDS.length}`, value: 'seals', detail: `${seals.join(', ') || 'Nessuno, per ora'}.${this.session.ledger ? ' Nello zaino: il registro delle offerte.' : ''}` },
        { label: 'Salva', detail: `${zoneAt(this.members[0]!.to)?.name ?? 'Rovoscuro'} · Monete: ${bag.coins}. Sostituisce il salvataggio precedente.`, value: 'save' },
        { label: 'Esci', detail: 'Torna al titolo. Da lì si continua o si ricomincia.', value: 'title' },
      );
      const chosen = await this.menu.ask(options, true);
      if (chosen === undefined) return;
      if (chosen === 'seals') continue;
      if (chosen === 'save') {
        await this.talk([['', this.save() ? 'Partita salvata.' : 'Il browser non permette di salvare. Succede in navigazione privata o se lo spazio è finito.']]);
        return;
      }
      if (chosen === 'title') {
        const detail = 'Ciò che non hai salvato va perso.';
        const sure = await this.menu.ask([{ label: 'No, resta', detail, value: false }, { label: 'Sì, esci', detail, value: true }], true);
        if (sure) { this.scene.start('Title'); return; }
        continue;
      }
      const hero = party[chosen]!;
      const rare: Option<ItemId | BrewId>[] = BREW_IDS.filter((id) => bag.brews?.[id]).map((id) => ({ label: `${BREWS[id].name} ×${bag.brews![id]}`, detail: BREWS[id].note, value: id, disabled: 'Si beve in battaglia.' }));
      const item = await this.menu.ask([...(Object.keys(ITEMS) as ItemId[]).map((id) => ({
        label: `${ITEMS[id].name} ×${bag.items[id]}`, detail: `${ITEMS[id].note} Per ${hero.name}.`, value: id, disabled: bag.items[id] > 0 ? undefined : 'Finito.',
      })), ...rare], true);
      if (item && item in ITEMS) applyItem(bag, item as ItemId, hero);
    }
  }

  private save(): boolean {
    const leader = this.members[0]!;
    return writeSave({ session: this.session, at: leader.to, facing: leader.facing, respawn: this.respawn, savedAt: Date.now() });
  }

  private async clearBrambles(shortcut: Shortcut): Promise<void> {
    if (this.members[0]!.facing !== shortcut.push) { await this.talk([['', "Rovi vivi, e di cattivo umore. Dall'altro lato i rami sembrano secchi."]]); return; }
    await Promise.all(shortcut.cells.map((cell) => this.tween(this.props.at(cell)!, { alpha: 0 }, 450)));
    this.openCells(shortcut.cells);
    this.session.opened.add(shortcut.id);
    await this.talk([['', 'Da questa parte i rami sono secchi e si spezzano. La scorciatoia resta aperta.']]);
  }

  private async recover(relic: Relic): Promise<void> {
    const { guardian, before, found } = RELIC_SPOTS[relic.id];
    await this.talk(before);
    if (guardian) {
      const result = await this.fight(guardian.foe, guardian.level);
      if (result === 'lost') await this.defeat();
      if (result !== 'won') return;
    }
    const index = this.session.party.findIndex((hero) => hero.id === relic.id);
    const hero = this.session.party[index]!;
    this.relics = this.relics.filter((other) => other !== relic);
    await this.tween(relic.sprite, { y: relic.sprite.y - 10, alpha: 0 }, 500);
    relic.sprite.destroy();
    arm(hero);
    this.members[index]!.sprite.setTexture(heroTexture('walk', hero));
    await this.talk([['', `${hero.name} ritrova: ${RELICS[hero.id].name}!`], ...found, ['', RELICS[hero.id].effect]]);
  }

  // --- Capi, Porta di Pietra e finali ---

  private async openBossDoor(id: BossId): Promise<void> {
    const { door, doorLines } = BOSSES[id];
    await this.talk(doorLines);
    await this.tween(this.props.at(door)!, { alpha: 0 }, 300);
    this.openCells([door]);
    this.session.opened.add(doorId(id));
  }

  private async meetBoss(chief: Chief): Promise<void> {
    const { id, sprite } = chief;
    const boss = BOSSES[id];
    const { bosses, ledger } = this.session;
    const name = BOSS_FOES[id].name;
    sprite.setFrame(walkerFrame(directionBetween(boss.cell, this.members[0]!.to) ?? 'down', 0));
    if (bosses[id]) { await this.talk((ledger && boss.laterWithLedger) || boss.later); return; }
    await this.talk(this.met.has(id) ? boss.again : boss.before);
    this.met.add(id);
    const level = bossLevel(bosses);
    const ready = await this.menu.ask([
      { label: 'Combatti', detail: `${name}, livello ${level}. Da questo scontro non si scappa.`, value: true },
      { label: 'Non ancora', detail: 'Il gruppo ricorda di avere un impegno altrove.', value: false },
    ], true);
    if (!ready) return;
    if (await this.fight(id, level) !== 'won') { await this.defeat(); return; }

    if (boss.freed) sprite.setTexture(`walk-${boss.freed}`, sprite.frame.name);
    await this.talk(boss.beaten);
    if (id === 'broumotto') await this.talk(LEDGER_HINT[ledger ? 'found' : 'missing']);
    const seal = placeImage(this, `seal-${id}`, boss.cell, 0, 5);
    await this.tween(seal, { y: seal.y - 22 }, 600);
    await this.talk([['', `Ottieni: ${boss.seal}!`]]);
    await this.tween(seal, { alpha: 0 }, 300);
    seal.destroy();
    const fate = (await this.menu.ask<BossFate>([
      { ...(boss.choice?.spared ?? { label: 'Risparmia', detail: `${name} resta a Rovoscuro. Bandecus potrebbe tenerne conto.` }), value: 'spared' },
      { ...(boss.choice?.banished ?? { label: 'Caccia', detail: `${name} lascia Rovoscuro per sempre.` }), value: 'banished' },
    ], false))!;
    bosses[id] = fate;
    this.props.setGate(bosses, false);
    await this.talk(boss[fate]);
    if (fate === 'banished' && !boss.freed) {
      this.chiefs = this.chiefs.filter((other) => other !== chief);
      await this.tween(sprite, { alpha: 0 }, 400);
      sprite.destroy();
    }
    const left = BOSS_IDS.length - sealCount(bosses);
    await this.talk([
      ['', left ? `Lontano, sulla Porta di Pietra, si accende un incavo. ${left === 1 ? 'Ne manca uno.' : 'Ne mancano due.'}` : 'Lontano, la Porta di Pietra emette un suono lungo e basso. I tre incavi sono accesi.'],
      ['', this.save() ? 'Partita salvata.' : 'Il browser non permette di salvare.'],
    ]);
  }

  private async approachGate(): Promise<void> {
    const { bosses, opened, party } = this.session;
    const seals = sealCount(bosses);
    const leader = party[0]!.id;
    if (opened.has(STONE_GATE)) { await this.talk([['', 'La porta è aperta. Da vicino si sente che ha fatto uno sforzo.']]); return; }
    if (seals < BOSS_IDS.length) { await this.talk(seals ? GATE_WAITING(seals) : [...GATE_LINES[leader], DOME_HINT]); return; }
    await this.talk(GATE_OPENING[leader]);
    this.cameras.main.shake(900, 0.008);
    await this.pause(900);
    this.props.setGate(bosses, true);
    this.openCells(GATEWAY);
    opened.add(STONE_GATE);
    this.cameras.main.flash(700, 143, 174, 90);
    await this.talk(DOME_FALLS);
  }

  private async takeLedger(): Promise<void> {
    this.session.ledger = true;
    await this.talk(LEDGER_LINES);
  }

  private async meetDragon(): Promise<void> {
    await this.talk(this.met.has('bandecus') ? DRAGON_LINES.again : DRAGON_LINES.before);
    this.met.add('bandecus');
    const attempt = (approach: Approach, what: string) => ({
      detail: `${what} Prova: d20 + ${approachBonus(approach, this.session)}. Se fallisce, si combatte.`, value: approach,
      disabled: approachRefusal(approach, this.session),
    });
    const chosen = await this.menu.ask<EndingId | 'leave'>([
      { label: 'Combatti', detail: `Bandecus, livello ${DRAGON_LEVEL}. Da questo scontro non si scappa.`, value: 'combattere' },
      { label: 'Tratta', ...attempt('trattare', 'Convincerlo ad andarsene.') },
      { label: 'Inganna', ...attempt('ingannare', 'Mostrargli i conti della Congrega.') },
      { label: 'Non ancora', detail: 'Uscire in punta di piedi.', value: 'leave' },
    ], true);
    if (!chosen || chosen === 'leave') { await this.talk(DRAGON_LINES.leave); return; }
    if (chosen === 'combattere') await this.talk(DRAGON_LINES.fight);
    else {
      const [plea, won, lost] = chosen === 'trattare' ? [DRAGON_LINES.treat, DRAGON_LINES.treatWon, DRAGON_LINES.treatLost] : [DRAGON_LINES.trick, DRAGON_LINES.trickWon, DRAGON_LINES.trickLost];
      await this.talk(plea);
      const success = await this.roll(chosen);
      await this.talk(success ? won : lost);
      if (success) { this.end(chosen); return; }
    }
    if (await this.fight('bandecus', DRAGON_LEVEL) !== 'won') { await this.defeat(); return; }
    await this.talk(DRAGON_LINES.won);
    this.end('combattere');
  }

  /** Prova di d20 davanti a tutti. */
  private async roll(approach: Approach): Promise<boolean> { return this.showRoll(tryApproach(approach, this.session, this.rng)); }
  private async showRoll(check: Check, text = check.success ? 'La prova riesce!' : 'La prova fallisce.'): Promise<boolean> {
    const die = new Die();
    this.die = die;
    await this.pause(900);
    this.die = undefined;
    // La difficoltà la sa solo il master: si vedono il totale e l'esito.
    die.land({ ...check, target: undefined, outcome: check.success ? check.die === 20 ? 'crit' : 'hit' : check.die === 1 ? 'fumble' : 'miss' });
    await this.talk([['', text]]);
    die.destroy();
    return check.success;
  }

  private end(ending: EndingId): void { this.scene.start('Ending', { ending, session: this.session }); }

  /** Cassa o scaffale: una volta sola, comunque vada. */
  private async search(key: string, loot: Loot): Promise<void> {
    if (this.session.looted.has(key)) { await this.talk([['', 'Già frugata. Resta la polvere, che lasciate per educazione.']]); return; }
    const { hero, bonus } = doer(this.session.party, 'investigare');
    await this.talk([['', `${hero.name} fruga. Prova: d20 + ${bonus}.`]]);
    const smashed = HOUSES.some(({ id, crate }) => crate === key && wasForced(this.session, id));
    const { check, result, gains } = search(this.session, key, smashed ? breakOne(loot) : loot, this.rng);
    await this.showRoll(check, { ragno: 'Qualcosa si muove, e ha più gambe di voi.', trappola: 'Clic. Non è un bel clic.', poco: 'La prova fallisce.', bottino: 'La prova riesce!', raro: 'Colpo di fortuna!' }[result]);
    if (result === 'ragno') {
      const [min] = zoneAt(this.members[0]!.to)!.levels;
      if (await this.fight('ragno', min) === 'lost') await this.defeat();
      return;
    }
    if (result === 'trappola') { await this.talk([['', `Una trappola per topi, taglia unica. ${hero.name} perde ${bruise(hero, this.rng, 'trap')} PF.`]]); return; }
    const found = [...(gains.coins ? [`${gains.coins} monete`] : []), ...(Object.entries(gains.items) as [ItemId, number][]).filter(([, count]) => count > 0).map(([item, count]) => `${ITEMS[item].name} ×${count}`)];
    const lines: Line[] = [['', result === 'poco' ? 'Solo spiccioli. Il resto, se c\'era, è rimasto ben nascosto.' : loot.text]];
    if (smashed && result !== 'poco') lines.push(['', 'Qualcosa si è rotto quando la porta è caduta. Nessuno guarda Sigrid.']);
    if (found.length) lines.push(['', `Ottieni: ${found.join(', ')}.`]);
    if (gains.brew) lines.push(['', BREWS[gains.brew].found], ['', `Ottieni: ${BREWS[gains.brew].name}! ${BREWS[gains.brew].note} Si beve in battaglia.`]);
    await this.talk(lines);
  }

  /** Una runa già toccata non brilla più. */
  private dim(key: string): void {
    const [x, y] = key.split(',').map(Number);
    this.props.at({ x: x!, y: y! })?.setTint(0x6a6a88);
  }
  private async readRune(key: string, rune: Rune): Promise<void> {
    if (this.session.looted.has(key)) { await this.talk([['', 'La runa è spenta. La pietra ha detto tutto quello che aveva da dire.']]); return; }
    const { hero, bonus } = doer(this.session.party, 'decifrare');
    await this.talk([['', `Una pietra incisa, tiepida. ${hero.name} prova a leggerla. Prova: d20 + ${bonus}.`]]);
    const { check, gains } = decipher(this.session, key, rune, this.rng);
    await this.showRoll(check);
    this.dim(key);
    // Le battute sono di Axel: se è a terra resta solo il narratore.
    const mine = (lines: readonly Line[]) => (hero.id === 'axel' ? lines : lines.filter(([who]) => !who));
    if (!check.success) { await this.talk([...mine(rune.missed), ['', `${hero.name} perde ${bruise(hero, this.rng, 'rune')} PF.`]]); return; }
    const lines: Line[] = [...mine(rune.read), ['', 'Un calore gentile passa da uno all\'altro: la Fatica svanisce.']];
    if (gains.coins) lines.push(['', `Ottieni: ${gains.coins} monete.`]);
    if (gains.brew) lines.push(['', `Ottieni: ${BREWS[gains.brew].name}! ${BREWS[gains.brew].note} Si beve in battaglia.`]);
    await this.talk(lines);
  }

  /** Riposo, e una volta per eroe una veglia. */
  private async rest(target: Cell): Promise<void> {
    const { party, opened } = this.session;
    this.restoreAll();
    await this.talk([['', 'Un falò lasciato acceso. Il gruppo riposa: recupera i PF e smaltisce la Fatica.']]);
    const spot = `falo-${target.x},${target.y}`;
    const awake = party.filter(({ id }) => !opened.has(`veglia-${id}`));
    if (party.length < HEROES.length || opened.has(spot) || this.session.boon || !awake.length) return;
    const chosen = await this.menu.ask<HeroId>(awake.map(({ id }) => ({ label: VIGILS[id].label, detail: VIGILS[id].detail, value: id })), true);
    if (!chosen) return;
    opened.add(spot).add(`veglia-${chosen}`);
    this.session.boon = chosen;
    await this.talk([...VIGILS[chosen].lines, ['', VIGILS[chosen].boon]]);
  }

  /** Il pozzo scommette. Male, ma volentieri. */
  private async gamble(): Promise<void> {
    const { bag, party } = this.session;
    await this.talk([['', 'Il pozzo è profondo. Dal fondo sale una voce, e un rumore di dadi.'], ['Il pozzo', 'Un tiro a testa, vince il più alto. Pago il doppio. A pari vinco io: è casa mia.']]);
    for (;;) {
      const stake = await this.menu.ask<number>([
        ...STAKES.map((value) => ({ label: `${value} monete`, detail: `Monete: ${bag.coins}.`, value, disabled: bag.coins < value ? 'Monete insufficienti.' : undefined })),
        { label: 'Lascia stare', detail: 'Il pozzo ha tutto il tempo.', value: 0 },
      ], true);
      if (!stake) return;
      const { mine, his, won } = wager(bag, stake, this.rng);
      await this.showRoll({ die: mine, bonus: 0, target: 0, success: true }, `Il vostro dado: ${mine}.`);
      const lines: Line[] = [['Il pozzo', his === WELL_CHEAT ? 'Ventuno.' : `Io ${his}.`]];
      if (his === WELL_CHEAT) {
        if (party.some(({ id }) => id === 'esau')) lines.push(['Esau', 'Un dado a venti facce non fa ventuno.']);
        lines.push(['Il pozzo', 'Volete scendere a controllare?']);
      }
      lines.push(['', won ? `Dal buio volano fuori ${stake * 2} monete. Una è bagnata.` : `${stake} monete cadono nel pozzo. Il tonfo arriva dopo un po'.`]);
      await this.talk(lines);
    }
  }

  /** Cartelli e lapidi. Se guida Sigrid, ogni tanto una parola è quella giusta. */
  private async readWriting(lines: readonly Line[]): Promise<void> {
    const [[speaker, text]] = lines as [Line];
    const ids = this.session.party.map(({ id }) => id);
    const lucky = ids[0] === 'sigrid' && this.rng() >= 0.95 ? luckyWord(text, this.rng()) : undefined;
    if (!lucky) { await this.talk(lines); return; }
    await this.showRoll({ die: 20, bonus: 0, target: 0, success: true }, 'Sigrid si concentra.');
    await this.talk([[`${speaker}, secondo Sigrid`, lucky.text], ...luckyRemark(lucky.word, ids)]);
  }

  /** Casa chiusa: chiave, arnesi o spalla. */
  private async tryDoor(house: LockedHouse): Promise<void> {
    const { id, name, door, target, note } = house;
    const key = hasKey(this.session, house);
    await this.talk([['', key ? `Chiusa. Avete la chiave: ${name}.` : note]]);
    const way = (skill: Skill) => { const { hero, bonus } = doer(this.session.party, skill); return `${hero.name}: d20 + ${bonus}.`; };
    const chosen = await this.menu.ask<'chiave' | Skill>([
      { label: 'Chiave', detail: 'Si apre e basta.', value: 'chiave', disabled: key ? undefined : 'Non ce l\'avete.' },
      { label: 'Scassina', detail: way('scassinare'), value: 'scassinare', disabled: jammed(this.session, id) ? 'Serratura bloccata.' : undefined },
      { label: 'Abbatti', detail: `${way('abbattere')} Farà rumore.`, value: 'abbattere' },
    ], true);
    if (!chosen) return;
    if (chosen !== 'chiave') {
      const check = attempt(this.session.party, chosen, target, this.rng);
      if (!await this.showRoll(check)) {
        if (chosen === 'scassinare') { jam(this.session, id); await this.talk([['', 'Qualcosa si spezza nella serratura. Restano la chiave, o le maniere forti.']]); return; }
        const lost = bruise(check.hero, this.rng, 'door');
        await this.talk([['', `La porta regge. ${check.hero.name}${lost ? ` perde ${lost} PF e` : ''} sostiene che stia per cedere.`], ['', 'Il rumore, intanto, ha attirato qualcuno.']]);
        const groups = Object.keys(zoneAt(this.members[0]!.to)!.encounters!).filter((group) => group !== 'ragni') as EncounterGroup[];
        await this.ambush(groups[Math.floor(this.rng() * groups.length)]!, 'duel');
        return;
      }
    }
    const forced = chosen === 'abbattere';
    if (forced) this.cameras.main.shake(200, 0.01);
    await this.tween(this.props.at(door)!, { alpha: 0 }, forced ? 120 : 300);
    this.openCells([door]);
    openLock(this.session, id, forced);
    await this.talk([['', chosen === 'chiave' ? 'La chiave gira. La porta è aperta.' : forced ? 'La porta cade. Dentro, qualcosa di fragile smette di esserlo.' : 'Uno scatto, e la porta si apre. Senza un graffio.']]);
  }

  private interact(): void {
    const leader = this.members[0]!;
    const target = neighbour(leader.to, leader.facing);
    const guard = this.guards.find((other) => same(other.cell, target));
    if (guard) { void this.script(() => this.approach(guard)); return; }
    const captive = this.captives.find((other) => same(other.prison.cell, target));
    if (captive) { void this.script(() => this.rescue(captive)); return; }
    const chief = this.chiefs.find(({ id }) => same(BOSSES[id].cell, target));
    if (chief) { void this.script(() => this.meetBoss(chief)); return; }
    const relic = this.relics.find((other) => same(other.cell, target));
    if (relic) { void this.script(() => this.recover(relic)); return; }
    if (same(target, ORTICA)) { void this.script(() => this.visitOrtica()); return; }
    const barrier = BARRIERS.find((b) => b.y === target.y && b.xs.includes(target.x));
    const kind = this.grid.at(target);
    if (barrier && kind === 'barrier') { void this.script(() => this.pushBarrier(barrier)); return; }
    const shortcut = SHORTCUTS.find(({ cells }) => cells.some((cell) => same(cell, target)));
    if (shortcut && kind === 'bramble') { void this.script(() => this.clearBrambles(shortcut)); return; }
    if (same(target, CELLAR_DOOR) && kind === 'lockedDoor') { void this.script(() => this.openCellar()); return; }
    const bossDoor = kind === 'lockedDoor' ? BOSS_IDS.find((id) => same(BOSSES[id].door, target)) : undefined;
    if (bossDoor) { void this.script(() => this.openBossDoor(bossDoor)); return; }
    const house = kind === 'lockedDoor' ? HOUSES.find(({ door }) => same(door, target)) : undefined;
    if (house) { void this.script(() => this.tryDoor(house)); return; }
    if (kind === 'gate') { void this.script(() => this.approachGate()); return; }
    if (kind === 'dragon') { void this.script(() => this.meetDragon()); return; }
    if (same(target, LEDGER_VAT) && !this.session.ledger) { void this.script(() => this.takeLedger()); return; }
    if (kind === 'fire') { void this.script(() => this.rest(target)); return; }
    if (kind === 'well') { void this.script(() => this.gamble()); return; }
    const key = `${target.x},${target.y}`;
    const loot = LOOT[key] ?? SHELVES[key];
    if (loot) { void this.script(() => this.search(key, loot)); return; }
    const rune = RUNES[key];
    if (rune) { void this.script(() => this.readRune(key, rune)); return; }
    const lines = this.describe(target, key);
    if (lines) void this.script(() => (kind === 'sign' || kind === 'grave' ? this.readWriting(lines) : this.talk(lines)));
  }

  /** Cose che si guardano e basta. */
  private describe(target: Cell, key: string): readonly Line[] | undefined {
    const sign = SIGNS[key];
    const readers = this.session.party.map(({ id }) => id);
    if (sign) return [['Cartello', sign], ...readingRemark(SIGN_REMARKS, readers, target.x + target.y)];
    switch (this.grid.at(target)) {
      case 'cauldron': return [['', 'Bolle. Meglio non chiedere.']];
      case 'vat': return [['', 'Tinta verde, da tuniche. Sul bordo, a gesso: quaranta. Sotto, più grande: DA PAGARE.']];
      case 'planter': return [['', 'Piante carnivore, ben nutrite. Una si lecca un petalo e vi guarda le caviglie.']];
      case 'hoard': return [['', 'Offerte per Bandecus: monete, candelabri, un formaggio con una dedica. Il formaggio è stato assaggiato e respinto.']];
      case 'cloth': return [['', 'Panni stesi. Uno si scosta per farvi passare, poi finge di essere un panno.']];
      case 'doubleGrave': return BORGIA_GRAVE;
      case 'grave': return [['Lapide', EPITAPHS[(target.x * 5 + target.y * 3) % EPITAPHS.length]!], ...readingRemark(GRAVE_REMARKS, readers, target.x + target.y)];
      case 'shelf': return target.y < VILLAGE_MAP.length ? [['', 'Scaffale vuoto. La polvere, però, è in ordine di altezza.']] : undefined;
      // Nel campo le casse sono solo arredo.
      case 'crates': return target.y < VILLAGE_MAP.length ? [['', 'Sacchi vuoti e un topo che non intende collaborare.']] : undefined;
      default: return undefined;
    }
  }

  private async openCellar(): Promise<void> {
    if (!this.session.defeated.has('balestriere')) { await this.talk([['', 'Chiusa a chiave. Dentro qualcuno si schiarisce la voce.']]); return; }
    await this.tween(this.props.at(CELLAR_DOOR)!, { alpha: 0 }, 300);
    this.openCells([CELLAR_DOOR]);
    this.session.opened.add(CELLAR);
    await this.talk([['', 'La chiave gira. La cantina è aperta.']]);
  }

  // --- Disegno ---

  private pause(ms: number): Promise<void> { return new Promise((done) => { this.time.delayedCall(ms, done); }); }
  private tween(target: Phaser.GameObjects.Image, to: { x?: number; y?: number; alpha?: number }, duration: number): Promise<void> {
    return new Promise((done) => { this.tweens.add({ targets: target, ...to, duration, onComplete: () => done() }); });
  }

  private draw(time: number): void {
    const t = this.progress ?? 0;
    this.members.forEach((member, index) => {
      const x = Phaser.Math.Linear(member.from.x, member.to.x, t);
      const y = Phaser.Math.Linear(member.from.y, member.to.y, t);
      const walking = this.progress !== undefined && member.from !== member.to;
      const frame = walking && t < 0.6 ? 1 + ((this.stepCount + index) % 2) : 0;
      const ko = this.session.party[index]!.hp <= 0;
      member.sprite
        .setPosition(Math.round((x + 0.5) * TILE), Math.round((y + 1) * TILE))
        .setFrame(ko ? KO_FRAME : walkerFrame(member.facing, frame))
        // Chi sta più in basso copre gli altri; a parità, chi è più avanti nel gruppo.
        .setDepth(1 + y + (this.members.length - index) * 0.01);
    });
    const leader = this.members[0]!.sprite;
    this.props.update(time, this.members[0]!.to);
    this.cameras.main.centerOn(leader.x, leader.y - 8);
    this.lantern.setPosition(leader.x, leader.y - 10).setScale(1 + Math.sin(time / 400) * 0.012);
  }
}
