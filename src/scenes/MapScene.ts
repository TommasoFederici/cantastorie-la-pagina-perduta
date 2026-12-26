import * as Phaser from 'phaser';
import { heroTexture } from '../art/fighters';
import { fightTrack, lineSound, stepSound } from '../audio/cues';
import { audio } from '../audio/player';
import type { Phase } from '../core/battle';
import { isCaptive } from '../core/captivity';
import { EncounterTracker } from '../core/encounters';
import { restore } from '../core/fighter';
import { retell, type Check } from '../core/finale';
import { directionBetween, neighbour, type Cell, type Direction, type Grid } from '../core/grid';
import { advanceParty } from '../core/party';
import { createRng, type Rng } from '../core/rng';
import { encodeSave, WORLD, type SavedGame } from '../core/save';
import type { HeroState } from '../core/heroState';
import { createSession, lead, regroup, type Session } from '../core/session';
import { lineOfSight } from '../core/sight';
import type { BossId } from '../data/bosses';
import { CAVE, WAKE } from '../data/cave';
import type { FoeId } from '../data/creatures';
import { OPENING, type Shot } from '../data/cutscenes';
import { prologue, type Line } from '../data/dialogues';
import type { Outcome } from '../data/finale';
import { GROUPS, type GroupDef, type GroupId } from '../data/gangs';
import type { HeroId } from '../data/heroes';
import { asRead } from '../data/reading';
import { HOUSES } from '../data/village';
import { TILE } from '../art/world';
import { BUILDINGS, canStand, mapById } from '../data/maps';
import { START } from '../data/world';
import { placeName, zoneAt } from '../data/zones';
import { warpAt, type MapDef, type Warp } from '../engine/maps';
import { closeOn, plain } from '../fx/entrance';
import { controls } from '../input/controls';
import { writeSave } from '../storage';
import { ChoiceMenu, Die, type Option } from '../ui/battleUi';
import { hideDialog, hidePlace, showDialog, showPlace } from '../ui/dialog';
import { hideHeroPage, showHeroPage } from '../ui/heroPage';
import { drill } from './map/barracks';
import { bridgeStep } from './map/bridge';
import { wellNote } from './map/camp';
import { captivity, caveStep, lieDown } from './map/cave';
import { canResume } from './map/doors';
import { isTaken } from './map/cast';
import { nameOf, type Captive, type Chief, type Curio, type Drilling, type FightOptions, type FilmOptions, type Goblin, type Guard, type MapContext, type Member, type Relic, type Resident } from './map/context';
import type { Darkness } from './map/darkness';
import { createDirector, type Director } from './map/director';
import { fall } from './map/fall';
import { ambush, spotted } from './map/guards';
import { interactionAt } from './map/interactions';
import { placeMusic } from './map/music';
import { placeTale, skipPlaceTale } from './map/narrator';
import { partyMenu } from './map/partyMenu';
import { drawParty } from './map/partyView';
import { Reel } from './map/reel';
import { onTrailWithoutPage, trailStep, turnAway, watchLeader } from './map/trail';
import { clearCell, closeMap, openMap, type LoadedMap } from './map/travel';
import { type MapProps, placeImage } from './MapProps';

const WALK_MS = 190;
const RUN_MS = 105;
/** Dal nero alla mappa, dopo uno scontro. */
const RETURN_MS = 300;
/** Il suono di ogni ingresso in battaglia, e dopo quanti millisecondi parte: il colpo cade quando le due metà si toccano. */
const CURTAIN = { grass: ['erba', 200], duel: ['sipario', 260], boss: ['sipario-capo', 400] } as const;
/** Una partita nuova con l'eroe scelto, oppure quella salvata. */
export type MapData = { leader: HeroId } | { save: SavedGame };

/** Movimento, disegno e strumenti per gli eventi. Gli eventi stanno in `map/`, un file per argomento. */
export class MapScene extends Phaser.Scene implements MapContext {
  map!: MapDef;
  grid!: Grid;
  session!: Session;
  rng!: Rng;
  props!: MapProps;
  director!: Director;
  members: Member[] = [];
  residents: Resident[] = [];
  guards: Guard[] = [];
  captives: Captive[] = [];
  relics: Relic[] = [];
  chiefs: Chief[] = [];
  goblins: Goblin[] = [];
  jailer: Resident | undefined;
  curios: Curio[] = [];
  trainees: Drilling[] = [];
  met = new Set<BossId | GroupId>();
  respawn: Cell = START;
  respawnMap = WORLD;
  graceSteps = 0;
  /** La partita com'era davanti a Bandecus, già scritta: vedi `remember`. */
  private arrival: string | undefined;
  private encounters!: EncounterTracker;
  private die: Die | undefined;
  /** Casella inquadrata al posto del gruppo, durante una scena. */
  private focus: Cell | undefined;
  private reel!: Reel;
  /** Cosa si muove insieme alla scena in corso. */
  private onFilm: ((delta: number) => void) | undefined;
  /** L'altra mappa che si sta guardando: vedi `glimpse`. */
  private elsewhere: LoadedMap | undefined;
  private zone: string | undefined;
  private ground: Phaser.GameObjects.Image | undefined;
  private darkness!: Darkness;
  private menu!: ChoiceMenu;
  /** Avanzamento del passo in corso, da 0 a 1; undefined da fermi. */
  private progress: number | undefined;
  private stepCount = 0;
  /** Una scena parlata o un menu è in corso: il gruppo non si muove. */
  private busy = false;
  private advance: (() => void) | undefined;
  /** Tasto rimasto premuto da prima di una scena: non vale finché non lo si preme di nuovo. */
  private stale: Direction | undefined;
  private battleOver: ((result: Phase) => void) | undefined;

  constructor() { super('Map'); }

  create(data: MapData): void {
    const save = 'save' in data ? data.save : undefined;
    this.rng = createRng(Date.now());
    this.encounters = new EncounterTracker(this.rng);
    this.session = 'save' in data ? data.save.session : createSession(data.leader);
    // Salvataggi di prima che il capogruppo a terra lasciasse il posto.
    regroup(this.session);
    this.menu = new ChoiceMenu();
    this.director = createDirector(this, () => this.members, ({ id, down }) => !down && this.session.party.some((hero) => hero.id === id && hero.hp > 0));
    this.progress = undefined;
    this.stepCount = this.graceSteps = 0;
    const safe = save && canStand(save.respawnMap, save.respawn);
    this.respawn = safe ? save.respawn : START;
    this.respawnMap = safe ? save.respawnMap : WORLD;
    this.ground = undefined;
    this.zone = undefined;
    this.arrival = undefined;
    this.busy = false;
    this.advance = undefined;
    this.stale = undefined;
    this.battleOver = undefined;
    this.members = [];
    this.focus = this.onFilm = this.elsewhere = undefined;
    this.reel = new Reel(() => { const { x, y } = this.members[0]?.sprite ?? { x: 0, y: 0 }; return { x, y: y - 8, zoom: 1 }; }, (way, ms) => {
      const { main } = this.cameras;
      if (way === 'none') main.resetFX(); else if (way === 'in') main.fadeIn(ms, 0, 0, 0); else main.fadeOut(ms, 0, 0, 0);
    });
    this.met = new Set();
    this.die = undefined;
    controls.flush();

    // Case frugate quando non erano ancora chiuse.
    for (const { id, crate } of HOUSES) if (this.session.looted.has(crate)) this.session.opened.add(id);
    // Dove prima si poteva stare e ora c'è la roccia dei prigionieri: si resta nella caverna.
    if (save?.map === CAVE.id && !canStand(save.map, save.at)) save.at = WAKE;
    const known = save && canResume(save.map, save.at, this.session.opened);
    this.loadMap(known ? save.map : this.respawnMap);
    const at = known ? save.at : this.respawn;
    for (const { id } of this.session.party) this.addMember(id, at);
    if (save) this.members[0]!.facing = save.facing;
    if (isCaptive(this.session)) lieDown(this);
    this.draw(0);

    const onWake = (_systems: unknown, wake: { result: Phase }) => {
      controls.flush();
      // Qui, e non dopo: un fotogramma più tardi si vedrebbe la mappa accesa.
      if (!plain()) this.director.blackout();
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
    if (save) skipPlaceTale(this);
    this.enterZone();
    // Chi ha salvato da legato riprende da legato.
    if (isCaptive(this.session)) void this.script(() => captivity(this));
    else if (onTrailWithoutPage(this)) void this.script(() => this.turnAway());
    if (!('leader' in data)) return;

    void this.script(async () => {
      await this.film(OPENING);
      await this.talk(prologue(nameOf(data.leader), this.session.captives.map(nameOf)));
      const touch = window.matchMedia('(pointer: coarse)').matches;
      await this.talk([['', `Per correre, tieni premuto ${touch ? 'B' : 'X o Shift'} mentre cammini.`]]);
    });
  }

  override update(time: number, delta: number): void {
    this.menu.update();
    this.die?.spin();
    drill(this, delta, this.busy);
    if (this.busy) {
      if (this.reel.playing) {
        if (controls.take('confirm') || controls.take('cancel')) this.reel.skip(); else { this.reel.update(delta); this.onFilm?.(delta); }
      } else if (this.advance && (controls.take('confirm') || controls.take('cancel'))) {
        const next = this.advance;
        this.advance = undefined;
        audio.play('pagina');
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
    } else if (controls.take('menu')) void this.script(async () => { await partyMenu(this); });
    else if (controls.take('confirm')) this.interact();
    else this.tryStep();
    controls.take('cancel');
    this.draw(time);
  }

  // --- Mappa e gruppo ---

  /** Cambia mappa: il gruppo resta in scena, tutto il resto si rifà. */
  private loadMap(id: string): void {
    if (this.ground) closeMap({ props: this.props, ground: this.ground, darkness: this.darkness }, this);
    const { cast, ...loaded } = openMap(this, mapById(id)!, this.session);
    Object.assign(this, loaded, cast);
  }
  async travel({ map, cell, facing }: Warp['to']): Promise<void> {
    // Le porte sono quelle degli edifici: sentiero e caverna sono all'aperto.
    if (map !== this.map.id && (BUILDINGS[map] || BUILDINGS[this.map.id])) audio.play('porta');
    await this.director.fadeOut();
    this.arrive(map, cell, facing);
    if (onTrailWithoutPage(this)) await this.turnAway();
    else await this.director.fadeIn();
  }
  /** Chi tiene premuto il tasto non deve rientrare da solo. Vale anche per il ponte del prologo, in `finishStep`. */
  private async turnAway(): Promise<void> {
    await turnAway(this);
    this.stale = controls.direction;
  }
  /** Tutti sulla stessa casella: la fila si allunga ai primi passi. */
  arrive(map: string, cell: Cell, facing: Direction = 'down'): void {
    if (map !== this.map.id) this.loadMap(map);
    for (const member of this.members) { member.from = cell; member.to = cell; member.facing = facing; }
    this.enterZone();
    // Anche se la zona è la stessa: chi si risveglia arriva dal silenzio.
    placeMusic(this);
    this.draw(this.time.now);
  }
  openCells(cells: readonly Cell[]): void { for (const cell of cells) clearCell(this.grid, this.props, cell); }
  addMember(id: HeroId, cell: Cell): void {
    this.members.push({ id, sprite: this.add.image(0, 0, heroTexture('walk', this.session.party.find((hero) => hero.id === id)!)).setOrigin(0.5, 1), from: cell, to: cell, facing: 'down' });
  }
  restoreAll(): void {
    this.session.party.forEach(restore);
    this.regroup();
  }
  setLeader(id: HeroId): void {
    lead(this.session, id);
    this.regroup();
  }
  showHero(hero?: HeroState): void {
    if (hero) showHeroPage(hero, this.textures.get(heroTexture('fight', hero)).getSourceImage() as HTMLCanvasElement);
    else hideHeroPage();
  }
  save(): boolean { return writeSave(this.snapshot()); }
  remember(): void { this.arrival = encodeSave(this.snapshot()); }
  private snapshot(): SavedGame {
    const leader = this.members[0]!;
    return { session: this.session, map: this.map.id, at: leader.to, facing: leader.facing, respawnMap: this.respawnMap, respawn: this.respawn, savedAt: Date.now() };
  }

  /** Rimette in fila il gruppo: i posti restano dove sono, cambia chi li occupa. */
  regroup(): void {
    regroup(this.session);
    const places = this.members.map(({ from, to, facing }) => ({ from, to, facing }));
    this.members = this.session.party.map(({ id }, index) => ({ ...this.members.find((member) => member.id === id)!, ...places[index]! }));
  }

  // --- Movimento ---

  private isFree(cell: Cell): boolean {
    const needs = warpAt(this.map, cell)?.needs;
    return this.grid.isWalkable(cell) && !isTaken(cell, this) && (!needs || this.session.opened.has(needs));
  }

  private tryStep(): boolean {
    const tapped = controls.takeDirection();
    const direction = controls.direction ?? tapped;
    if (direction !== this.stale || tapped) this.stale = undefined;
    if (!direction || direction === this.stale) return false;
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
    audio.play(stepSound(this.grid.at(next), this.map.look?.ground));
    this.stepCount += 1;
    return true;
  }

  private finishStep(): void {
    this.progress = undefined;
    for (const member of this.members) member.from = member.to;
    if (this.graceSteps > 0) this.graceSteps -= 1;
    const at = this.members[0]!.to;
    const warp = warpAt(this.map, at);
    if (warp) { void this.script(() => this.travel(warp.to)); return; }
    this.enterZone();
    const crossing = bridgeStep(at, this);
    if (crossing) { void this.script(async () => { await crossing(); this.stale = controls.direction; }); return; }
    const event = caveStep(at, this) ?? trailStep(at, this);
    if (event) { void this.script(event); return; }
    if (this.graceSteps === 0) for (const guard of this.guards) {
      if (guard.post.asleep) continue;
      const path = lineOfSight(guard.cell, guard.post.facing, at, (cell) => this.isFree(cell));
      if (path) { void this.script(() => spotted(guard, path, this)); return; }
    }
    const note = wellNote(at, this);
    if (note) { void this.script(() => this.talk(note)); return; }
    const tale = placeTale(this);
    if (tale) { void this.script(tale); return; }
    const encounters = zoneAt(at, this.map.id)?.encounters;
    const found = this.encounters.step(this.grid.at(at) === 'tallGrass' && !!encounters, encounters);
    if (found) void this.script(() => ambush(found, this));
  }

  private enterZone(): void {
    const { to } = this.members[0]!;
    const zone = zoneAt(to, this.map.id)?.id ?? (this.map.id === WORLD ? undefined : this.map.id);
    if (!zone || zone === this.zone) return;
    this.zone = zone;
    placeMusic(this);
    showPlace(placeName(this.map.id, to));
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
      const sound = lineSound(line);
      if (sound) audio.play(sound);
      controls.flush();
      await new Promise<void>((next) => { this.advance = next; });
    }
    hideDialog();
  }
  ask<T>(options: readonly Option<T>[], canCancel: boolean): Promise<T | undefined> { return this.menu.ask([...options], canCancel); }

  async showRoll(check: Check, text: string | Line = check.success ? 'La prova riesce!' : 'La prova fallisce.'): Promise<boolean> {
    const die = new Die();
    this.die = die;
    audio.play('dado');
    await this.director.pause(900);
    this.die = undefined;
    audio.play(check.die === 20 && check.success ? 'critico' : check.die === 1 && !check.success ? 'fallimento' : 'dado-fermo');
    // La difficoltà la sa solo il master: si vedono il totale e l'esito.
    die.land({ ...check, target: undefined, outcome: check.success ? check.die === 20 ? 'crit' : 'hit' : check.die === 1 ? 'fumble' : 'miss' });
    await this.talk([typeof text === 'string' ? ['', text] : text]);
    die.destroy();
    return check.success;
  }

  async fight(foe: FoeId | GroupId, level: number, { hint, entrance, surprise, angry, extras = [] }: FightOptions = {}): Promise<Phase> {
    const group = (GROUPS as Partial<Record<string, GroupDef>>)[foe];
    const curtain = entrance ?? (group?.led ? 'boss' : 'duel');
    // Il vantaggio del falò vale per una battaglia sola, comunque finisca.
    const { boon } = this.session;
    delete this.session.boon;
    hidePlace();
    const moving = !plain();
    audio.music(fightTrack(foe, !!group?.led));
    if (moving) {
      const [sound, after] = CURTAIN[curtain];
      this.time.delayedCall(after, () => audio.play(sound));
      const { sprite } = this.members[0]!;
      // Va in campo il primo ancora in piedi, come in battaglia.
      await closeOn(this, curtain, { hero: this.session.party.find((hero) => hero.hp > 0)!, foe: group?.foes(level)[0]!.id ?? (foe as FoeId) }, sprite.x, sprite.y - 8);
    }
    const result = await new Promise<Phase>((done) => {
      this.battleOver = done;
      this.events.once(Phaser.Scenes.Events.SLEEP, () => { for (const extra of extras) extra.destroy(); });
      this.scene.sleep();
      // Prima di conoscere Nonna Ortica la sconfitta non costa nulla, e nemmeno con la borsa sequestrata.
      this.scene.run(group ? 'Skirmish' : 'Battle', { session: this.session, foe, level, rng: this.rng, hint, boon, surprise, angry, entrance: moving ? curtain : undefined, penalty: this.session.metOrtica && !this.session.stash ? 0.1 : 0 });
    });
    this.regroup();
    // Chi ha perso si risveglia altrove: la musica riparte con `arrive`.
    if (result !== 'lost') placeMusic(this);
    // Chi ha perso resta al buio: lì comincia il risveglio.
    if (moving && result !== 'lost') await this.director.fadeIn(RETURN_MS);
    return result;
  }

  defeat(): Promise<void> { return fall(this); }

  end(outcome: Outcome): void {
    const again = this.arrival && retell(this.arrival, Date.now());
    // Se il browser non permette di salvare il finale si vede lo stesso, e resta il salvataggio di prima.
    if (again) writeSave(again);
    this.scene.start('Ending', { ...outcome, session: this.session });
  }
  toTitle(): void { this.scene.start('Title'); }

  // --- Disegno ---

  place(texture: string, cell: Cell, frame = 0, depthBonus = 0): Phaser.GameObjects.Image { return placeImage(this, texture, cell, frame, depthBonus); }
  tween(target: Phaser.GameObjects.Image, to: { x?: number; y?: number; alpha?: number; angle?: number }, duration: number): Promise<void> {
    return new Promise((done) => { this.tweens.add({ targets: target, ...to, duration, onComplete: () => done() }); });
  }

  look(cell?: Cell): void { this.focus = cell; }
  async film(shots: readonly Shot[], { frame, still = plain() }: FilmOptions = {}): Promise<void> {
    controls.flush();
    let ms = 0;
    this.onFilm = frame && ((delta) => { ms += delta; frame(ms); });
    await this.reel.play(shots, still);
    this.onFilm = undefined;
    frame?.(Infinity);
    // Lo zoom si tocca solo qui e mentre la scena va: durante l'ingresso in battaglia è di `closeOn`.
    if (!this.reel.view) this.cameras.main.setZoom(1);
    controls.flush();
  }

  async glimpse(map: string, shots: readonly Shot[], frame: (ms: number, props: MapProps) => void): Promise<void> {
    const { main } = this.cameras;
    await this.director.fadeOut();
    const bounds = main.getBounds();
    // Chi è qui resta com'è, solo nascosto: `map`, `grid` e il resto della partita non cambiano mai.
    const here = (this.children.list as Phaser.GameObjects.Image[]).filter(({ visible }) => visible);
    for (const thing of here) thing.setVisible(false);
    const there = this.elsewhere = openMap(this, mapById(map)!, this.session);
    frame(0, there.props);
    // L'inquadratura è ferma: va bene anche per chi preferisce meno movimento.
    await this.film(shots, { frame: (ms) => frame(ms, there.props), still: false });
    await this.director.fadeOut();
    this.elsewhere = undefined;
    closeMap(there, { ...there.cast, members: [] });
    for (const thing of here) thing.setVisible(true);
    this.reel.view = undefined;
    main.setBounds(bounds.x, bounds.y, bounds.width, bounds.height).setZoom(1);
    this.draw(this.time.now);
    await this.director.fadeIn();
  }

  private draw(time: number): void {
    drawParty(this.members, this.session.party, this.progress, this.stepCount);
    const leader = this.members[0]!.sprite;
    watchLeader(this);
    const { view } = this.reel;
    const { to } = this.members[0]!;
    if (view) {
      const props = this.elsewhere?.props ?? this.props; const darkness = this.elsewhere?.darkness ?? this.darkness;
      props.update(time, { x: Math.floor(view.x / TILE), y: Math.floor(view.y / TILE) }, this.elsewhere ? undefined : to);
      this.cameras.main.setZoom(view.zoom).centerOn(view.x, view.y);
      // La luce segue l'inquadratura, non il gruppo.
      darkness.update(time, view.x, view.y + 8);
      return;
    }
    this.props.update(time, this.focus ?? to, to);
    if (this.focus) this.cameras.main.centerOn((this.focus.x + 0.5) * TILE, this.focus.y * TILE);
    else this.cameras.main.centerOn(leader.x, leader.y - 8);
    this.darkness.update(time, leader.x, leader.y);
  }
}
