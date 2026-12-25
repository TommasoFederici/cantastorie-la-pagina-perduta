import * as Phaser from 'phaser';
import { heroTexture } from '../art/fighters';
import { KO_FRAME, walkerFrame } from '../art/walkers';
import { createGround, TILE } from '../art/world';
import type { Phase } from '../core/battle';
import { EncounterTracker } from '../core/encounters';
import { restore } from '../core/fighter';
import type { Check } from '../core/finale';
import { directionBetween, Grid, neighbour, type Cell } from '../core/grid';
import { advanceParty } from '../core/party';
import { createRng, type Rng } from '../core/rng';
import { WORLD, type SavedGame } from '../core/save';
import { createSession, regroup, type Session } from '../core/session';
import { lineOfSight } from '../core/sight';
import { BOSS_IDS, type BossId } from '../data/bosses';
import type { FoeId } from '../data/creatures';
import type { Line } from '../data/dialogues';
import type { EndingId } from '../data/finale';
import type { HeroId } from '../data/heroes';
import { asRead } from '../data/reading';
import { HOUSES, RUNES } from '../data/village';
import { START, WORLD_MAP } from '../data/world';
import { zoneAt } from '../data/zones';
import { closeOn, plain } from '../fx/entrance';
import { controls } from '../input/controls';
import { writeSave } from '../storage';
import { ChoiceMenu, Die, type Option } from '../ui/battleUi';
import { hideDialog, hidePlace, showDialog, showPlace } from '../ui/dialog';
import { wellNote } from './map/camp';
import { createCast, isTaken } from './map/cast';
import { nameOf, type Captive, type Chief, type FightOptions, type Guard, type MapContext, type Member, type Relic } from './map/context';
import { createDirector, type Director } from './map/director';
import { passages, STONE_GATE } from './map/doors';
import { ambush, spotted } from './map/guards';
import { interactionAt } from './map/interactions';
import { partyMenu } from './map/partyMenu';
import { dim } from './map/search';
import { MapProps, placeImage } from './MapProps';

const WALK_MS = 190;
const RUN_MS = 105;
/** Una partita nuova con l'eroe scelto, oppure quella salvata. */
export type MapData = { leader: HeroId } | { save: SavedGame };

/** I tre capi si affrontano in gruppo. */
const isBoss = (foe: FoeId): boolean => BOSS_IDS.some((id) => id === foe);

/** Movimento, disegno e strumenti per gli eventi. Gli eventi stanno in `map/`, un file per argomento. */
export class MapScene extends Phaser.Scene implements MapContext {
  grid!: Grid;
  session!: Session;
  rng!: Rng;
  props!: MapProps;
  director!: Director;
  members: Member[] = [];
  guards: Guard[] = [];
  captives: Captive[] = [];
  relics: Relic[] = [];
  chiefs: Chief[] = [];
  met = new Set<BossId | 'bandecus'>();
  respawn: Cell = START;
  graceSteps = 0;
  private encounters!: EncounterTracker;
  private die: Die | undefined;
  private zone: string | undefined;
  private lantern!: Phaser.GameObjects.Image;
  private menu!: ChoiceMenu;
  /** Avanzamento del passo in corso, da 0 a 1; undefined da fermi. */
  private progress: number | undefined;
  private stepCount = 0;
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
    this.director = createDirector(this, () => this.members);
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
    for (const { id, cells } of passages()) if (this.session.opened.has(id)) this.openCells(cells);
    for (const key of Object.keys(RUNES)) if (this.session.looted.has(key)) dim(key, this);
    const at = save && this.grid.isWalkable(save.at) ? save.at : this.respawn;
    for (const { id } of this.session.party) this.addMember(id, at);
    if (save) this.members[0]!.facing = save.facing;
    Object.assign(this, createCast(this, this.session));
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
    } else if (controls.take('menu')) void this.script(() => partyMenu(this));
    else if (controls.take('confirm')) this.interact();
    else this.tryStep();
    controls.take('cancel');
    this.draw(time);
  }

  // --- Mappa e gruppo ---

  openCells(cells: readonly Cell[]): void {
    for (const cell of cells) {
      this.grid.set(cell, this.grid.at(cell) === 'lockedDoor' ? 'floor' : 'path');
      this.props.at(cell)?.setAlpha(0);
    }
  }
  addMember(id: HeroId, cell: Cell): void {
    this.members.push({ id, sprite: this.add.image(0, 0, heroTexture('walk', this.session.party.find((hero) => hero.id === id)!)).setOrigin(0.5, 1), from: cell, to: cell, facing: 'down' });
  }
  restoreAll(): void {
    this.session.party.forEach(restore);
    this.regroup();
  }
  save(): boolean {
    const leader = this.members[0]!;
    return writeSave({ session: this.session, map: WORLD, at: leader.to, facing: leader.facing, respawnMap: WORLD, respawn: this.respawn, savedAt: Date.now() });
  }

  /** Rimette in fila il gruppo: i posti restano dove sono, cambia chi li occupa. */
  private regroup(): void {
    regroup(this.session);
    const places = this.members.map(({ from, to, facing }) => ({ from, to, facing }));
    this.members = this.session.party.map(({ id }, index) => ({ ...this.members.find((member) => member.id === id)!, ...places[index]! }));
  }

  // --- Movimento ---

  private isFree(cell: Cell): boolean { return this.grid.isWalkable(cell) && !isTaken(cell, this); }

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
      if (path) { void this.script(() => spotted(guard, path, this)); return; }
    }
    const note = wellNote(at, this);
    if (note) { void this.script(() => this.talk(note)); return; }
    const found = this.encounters.step(this.grid.at(at) === 'tallGrass' && !!zoneAt(at)?.encounters, zoneAt(at)?.encounters);
    if (found) void this.script(() => ambush(found, this));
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

  private interact(): void {
    const leader = this.members[0]!;
    const target = neighbour(leader.to, leader.facing);
    const found = interactionAt(target, this.grid.at(target), this);
    if (found) void this.script(() => found.run(target, this));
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

  async talk(lines: readonly Line[]): Promise<void> {
    for (const line of lines) {
      const [speaker, text] = asRead(this.session.party[0]!.id, line);
      showDialog(speaker, text);
      controls.flush();
      await new Promise<void>((next) => { this.advance = next; });
    }
    hideDialog();
  }
  ask<T>(options: readonly Option<T>[], canCancel: boolean): Promise<T | undefined> { return this.menu.ask([...options], canCancel); }

  async showRoll(check: Check, text = check.success ? 'La prova riesce!' : 'La prova fallisce.'): Promise<boolean> {
    const die = new Die();
    this.die = die;
    await this.director.pause(900);
    this.die = undefined;
    // La difficoltà la sa solo il master: si vedono il totale e l'esito.
    die.land({ ...check, target: undefined, outcome: check.success ? check.die === 20 ? 'crit' : 'hit' : check.die === 1 ? 'fumble' : 'miss' });
    await this.talk([['', text]]);
    die.destroy();
    return check.success;
  }

  async fight(foe: FoeId, level: number, { hint, entrance = foe === 'bandecus' || isBoss(foe) ? 'boss' : 'duel', surprise }: FightOptions = {}): Promise<Phase> {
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

  async defeat(): Promise<void> {
    this.restoreAll();
    this.teleport(this.respawn);
    if (this.session.metOrtica) await this.talk([['Nonna Ortica', 'Di nuovo. Vi ho ricuciti. Le macchie sul tappeto restano vostre.']]);
    else await this.talk([['', 'Vi svegliate poco lontano, ammaccati ma interi. I cultisti non hanno guardato bene.']]);
  }

  end(ending: EndingId): void { this.scene.start('Ending', { ending, session: this.session }); }
  toTitle(): void { this.scene.start('Title'); }

  // --- Disegno ---

  place(texture: string, cell: Cell, frame = 0, depthBonus = 0): Phaser.GameObjects.Image { return placeImage(this, texture, cell, frame, depthBonus); }
  tween(target: Phaser.GameObjects.Image, to: { x?: number; y?: number; alpha?: number }, duration: number): Promise<void> {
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
