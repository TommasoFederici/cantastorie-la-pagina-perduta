import * as Phaser from 'phaser';
import { heroTexture } from '../art/fighters';
import { closeOn, plain, type Entrance } from '../fx/entrance';
import { KO_FRAME, walkerFrame } from '../art/walkers';
import { createGround, TILE } from '../art/world';
import { applyItem, ITEMS, type ItemId, type Phase } from '../core/battle';
import { EncounterTracker, type EncounterGroup } from '../core/encounters';
import { restore } from '../core/fighter';
import { directionBetween, Grid, neighbour, type Cell, type Direction } from '../core/grid';
import { arm, MAX_LEVEL, xpToNext } from '../core/heroState';
import { advanceParty } from '../core/party';
import { createRng, type Rng } from '../core/rng';
import { createSession, freeCaptive, type Session } from '../core/session';
import { approachBonus, approachRefusal, approachTarget, tryApproach, type Approach } from '../core/finale';
import type { SavedGame } from '../core/save';
import { lineOfSight } from '../core/sight';
import type { Barrier, CultistPost, Prison } from '../data/camp';
import { BOSS_FOES, BOSS_IDS, BOSSES, bossLevel, DRAGON_LEVEL, LEDGER_HINT, LEDGER_LINES, LEDGER_VAT, sealCount, type BossFate, type BossId } from '../data/bosses';
import { asRead, GRAVE_REMARKS, readingRemark, SIGN_REMARKS } from '../data/reading';
import { creaturesIn, type FoeId } from '../data/creatures';
import { RESCUES, type Line } from '../data/dialogues';
import { DRAGON_LINES, type EndingId } from '../data/finale';
import { passiveLine, RELICS } from '../data/heroCombat';
import { HEROES, type HeroId } from '../data/heroes';
import { BORGIA_GRAVE, EPITAPHS, DOME_FALLS, DOME_HINT, GATE_LINES, GATE_OPENING, GATE_WAITING, GATEWAY, LOOT, RELIC_SPOTS, SHORTCUTS, VILLAGE_MAP, WELL, WELL_NOTE, type Loot, type Shortcut } from '../data/village';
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

interface Member { sprite: Phaser.GameObjects.Image; from: Cell; to: Cell; facing: Direction }
interface Guard { post: CultistPost; cell: Cell; sprite: Phaser.GameObjects.Image; sleep: Phaser.GameObjects.Image | undefined }
interface Chief { id: BossId; sprite: Phaser.GameObjects.Image }
interface Relic { id: HeroId; cell: Cell; sprite: Phaser.GameObjects.Image }
interface Captive { id: HeroId; prison: Prison; parts: Phaser.GameObjects.Image[] }

const same = (a: Cell, b: Cell): boolean => a.x === b.x && a.y === b.y;
const nameOf = (id: HeroId): string => HEROES.find((hero) => hero.id === id)!.name;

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
    createGround(this, 'ground', this.grid);
    this.add.image(0, 0, 'ground').setOrigin(0);
    this.props = new MapProps(this, this.grid);
    for (const { id, cells } of this.passages()) if (this.session.opened.has(id)) this.openCells(cells);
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
    this.members.push({ sprite: this.add.image(0, 0, heroTexture('walk', this.session.party.find((hero) => hero.id === id)!)).setOrigin(0.5, 1), from: cell, to: cell, facing: 'down' });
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

  private async fight(foe: FoeId, level: number, { hint, entrance = foe === 'bandecus' || BOSS_IDS.some((id) => id === foe) ? 'boss' : 'duel' }: { hint?: string | undefined; entrance?: Entrance } = {}): Promise<Phase> {
    hidePlace();
    const moving = !plain();
    if (moving) {
      const { sprite } = this.members[0]!;
      // Va in campo il primo ancora in piedi, come in battaglia.
      await closeOn(this, entrance, { hero: this.session.party.find((hero) => hero.hp > 0)!, foe }, sprite.x, sprite.y - 8);
    }
    return new Promise((done) => {
      this.battleOver = done;
      this.scene.sleep();
      // Prima di conoscere Nonna Ortica la sconfitta non costa nulla.
      this.scene.run('Battle', { session: this.session, foe, level, rng: this.rng, hint, entrance: moving ? entrance : undefined, penalty: this.session.metOrtica ? 0.1 : 0 });
    });
  }

  private async defeat(): Promise<void> {
    this.session.party.forEach(restore);
    this.teleport(this.respawn);
    if (this.session.metOrtica) await this.talk([['Nonna Ortica', 'Di nuovo. Vi ho ricuciti. Le macchie sul tappeto restano vostre.']]);
    else await this.talk([['', 'Vi svegliate poco lontano, ammaccati ma interi. I cultisti non hanno guardato bene.']]);
  }

  private async ambush(group: EncounterGroup): Promise<void> {
    const ids = creaturesIn(group);
    const [min, max] = zoneAt(this.members[0]!.to)!.levels;
    const level = min + Math.floor(this.rng() * (max - min + 1));
    if (await this.fight(ids[Math.floor(this.rng() * ids.length)]!, level, { entrance: 'grass' }) === 'lost') await this.defeat();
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

  private async challenge(guard: Guard): Promise<void> {
    const { post } = guard;
    const leader = this.members[0]!;
    guard.sleep?.destroy();
    guard.sleep = undefined;
    guard.sprite.setFrame(walkerFrame(directionBetween(guard.cell, leader.to) ?? post.facing, 0));
    leader.facing = directionBetween(leader.to, guard.cell) ?? leader.facing;
    await this.talk(post.before);
    const result = await this.fight(post.foe, post.level, { hint: post.hint });
    if (result !== 'won') {
      guard.cell = post.cell;
      guard.sprite.setPosition((post.cell.x + 0.5) * TILE, (post.cell.y + 1) * TILE).setDepth(1 + post.cell.y).setFrame(walkerFrame(post.facing, 0));
      this.graceSteps = FLEE_GRACE_STEPS;
      if (result === 'lost') await this.defeat();
      return;
    }
    this.session.defeated.add(post.id);
    await this.talk(post.after);
    this.guards = this.guards.filter((other) => other !== guard);
    await this.tween(guard.sprite, { alpha: 0 }, 400);
    guard.sprite.destroy();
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
    this.session.party.forEach(restore);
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
    this.session.party.forEach(restore);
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
      const item = await this.menu.ask((Object.keys(ITEMS) as ItemId[]).map((id) => ({
        label: `${ITEMS[id].name} ×${bag.items[id]}`, detail: `${ITEMS[id].note} Per ${hero.name}.`, value: id, disabled: bag.items[id] > 0 ? undefined : 'Finito.',
      })), true);
      if (item) applyItem(bag, item, hero);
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
      detail: `${what} Prova: d20 + ${approachBonus(approach, this.session)} contro ${approachTarget(approach)}. Se fallisce, si combatte.`, value: approach,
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
  private async roll(approach: Approach): Promise<boolean> {
    const check = tryApproach(approach, this.session, this.rng);
    const die = new Die();
    this.die = die;
    await this.pause(900);
    this.die = undefined;
    die.land({ ...check, outcome: check.success ? check.die === 20 ? 'crit' : 'hit' : check.die === 1 ? 'fumble' : 'miss' });
    await this.talk([['', check.success ? 'La prova riesce!' : 'La prova fallisce.']]);
    die.destroy();
    return check.success;
  }

  private end(ending: EndingId): void { this.scene.start('Ending', { ending, session: this.session }); }

  private async search(key: string, loot: Loot): Promise<void> {
    if (this.session.looted.has(key)) { await this.talk([['', 'Già frugata. Resta la polvere, che lasciate per educazione.']]); return; }
    this.session.looted.add(key);
    const { bag } = this.session;
    const gains: string[] = [];
    if (loot.coins) { bag.coins += loot.coins; gains.push(`${loot.coins} monete`); }
    for (const [item, count] of Object.entries(loot.items ?? {}) as [ItemId, number][]) { bag.items[item] += count; gains.push(`${ITEMS[item].name} ×${count}`); }
    await this.talk([['', loot.text], ['', `Ottieni: ${gains.join(', ')}.`]]);
  }

  private interact(): void {
    const leader = this.members[0]!;
    const target = neighbour(leader.to, leader.facing);
    const guard = this.guards.find((other) => same(other.cell, target));
    if (guard) { void this.script(() => this.challenge(guard)); return; }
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
    if (kind === 'gate') { void this.script(() => this.approachGate()); return; }
    if (kind === 'dragon') { void this.script(() => this.meetDragon()); return; }
    if (same(target, LEDGER_VAT) && !this.session.ledger) { void this.script(() => this.takeLedger()); return; }
    if (kind === 'fire') {
      this.session.party.forEach(restore);
      void this.script(() => this.talk([['', 'Un falò lasciato acceso. Il gruppo riposa: recupera i PF e smaltisce la Fatica.']]));
      return;
    }
    const key = `${target.x},${target.y}`;
    const loot = LOOT[key];
    if (loot) { void this.script(() => this.search(key, loot)); return; }
    const lines = this.describe(target, key);
    if (lines) void this.script(() => this.talk(lines));
  }

  /** Cose che si guardano e basta. */
  private describe(target: Cell, key: string): readonly Line[] | undefined {
    const sign = SIGNS[key];
    const readers = this.session.party.map(({ id }) => id);
    if (sign) return [['Cartello', sign], ...readingRemark(SIGN_REMARKS, readers, target.x + target.y)];
    switch (this.grid.at(target)) {
      case 'cauldron': return [['', 'Bolle. Meglio non chiedere.']];
      case 'well': return [['', 'Il pozzo è profondo. Dal fondo qualcuno chiede se è già venerdì.']];
      case 'vat': return [['', 'Tinta verde, da tuniche. Sul bordo, a gesso: quaranta. Sotto, più grande: DA PAGARE.']];
      case 'planter': return [['', 'Piante carnivore, ben nutrite. Una si lecca un petalo e vi guarda le caviglie.']];
      case 'hoard': return [['', 'Offerte per Bandecus: monete, candelabri, un formaggio con una dedica. Il formaggio è stato assaggiato e respinto.']];
      case 'cloth': return [['', 'Panni stesi. Uno si scosta per farvi passare, poi finge di essere un panno.']];
      case 'doubleGrave': return BORGIA_GRAVE;
      case 'grave': return [['Lapide', EPITAPHS[(target.x * 5 + target.y * 3) % EPITAPHS.length]!], ...readingRemark(GRAVE_REMARKS, readers, target.x + target.y)];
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
