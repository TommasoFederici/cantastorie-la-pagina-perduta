import * as Phaser from 'phaser';
import { heroTexture } from '../art/fighters';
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
import type { SavedGame } from '../core/save';
import { lineOfSight } from '../core/sight';
import type { Barrier, CultistPost, Prison } from '../data/camp';
import { creaturesIn, type FoeId } from '../data/creatures';
import { RESCUES, type Line } from '../data/dialogues';
import { RELICS } from '../data/heroCombat';
import { HEROES, type HeroId } from '../data/heroes';
import { BOSS_DOORS, EPITAPHS, GATE_LINES, LOOT, RELIC_SPOTS, SHORTCUTS, VILLAGE_MAP, type Loot, type Shortcut } from '../data/village';
import { BARRIERS, CELLAR_DOOR, ORTICA, ORTICA_DOOR, POSTS, PRISONS, SIGNS, START, WORLD_MAP } from '../data/world';
import { zoneAt } from '../data/zones';
import { controls } from '../input/controls';
import { writeSave } from '../storage';
import { ChoiceMenu, type Option } from '../ui/battleUi';
import { hideDialog, hidePlace, showDialog, showPlace } from '../ui/dialog';
import { MapProps, placeImage } from './MapProps';

const WALK_MS = 190;
const RUN_MS = 105;
const FLEE_GRACE_STEPS = 6;
const PRICES: Record<ItemId, number> = { infuso: 8, miele: 12 };
const CELLAR = 'cantina';
/** Una partita nuova con l'eroe scelto, oppure quella salvata. */
export type MapData = { leader: HeroId } | { save: SavedGame };

interface Member { sprite: Phaser.GameObjects.Image; from: Cell; to: Cell; facing: Direction }
interface Guard { post: CultistPost; cell: Cell; sprite: Phaser.GameObjects.Image; sleep: Phaser.GameObjects.Image | undefined }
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
    ];
  }
  private openCells(cells: readonly Cell[]): void {
    for (const cell of cells) {
      this.grid.set(cell, same(cell, CELLAR_DOOR) ? 'floor' : 'path');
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
      && !this.relics.some((relic) => same(relic.cell, cell));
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
    const found = this.encounters.step(this.grid.at(at) === 'tallGrass' && !!zoneAt(at)?.encounters, zoneAt(at)?.encounters);
    if (found) void this.script(() => this.ambush(found));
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
    for (const [speaker, text] of lines) {
      showDialog(speaker, text);
      controls.flush();
      await new Promise<void>((next) => { this.advance = next; });
    }
    hideDialog();
  }

  private fight(foe: FoeId, level: number, hint?: string): Promise<Phase> {
    return new Promise((done) => {
      this.battleOver = done;
      hidePlace();
      this.scene.sleep();
      // Prima di conoscere Nonna Ortica la sconfitta non costa nulla.
      this.scene.run('Battle', { session: this.session, foe, level, rng: this.rng, hint, penalty: this.session.metOrtica ? 0.1 : 0 });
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
    if (await this.fight(ids[Math.floor(this.rng() * ids.length)]!, level) === 'lost') await this.defeat();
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
    const result = await this.fight(post.foe, post.level, post.hint);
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
    await this.talk([['', this.save() ? 'Il gruppo recupera PF e Fiato. Partita salvata.' : 'Il gruppo recupera PF e Fiato.']]);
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
      const options: Option<number | 'save' | 'title'>[] = party.map((hero, index) => ({
        label: hero.name, value: index, disabled: hero.hp <= 0 ? 'KO.' : undefined,
        detail: `Liv. ${hero.level} · PF ${hero.hp}/${hero.maxHp} · Fiato ${hero.breath}/${hero.maxBreath} · Esp. ${hero.level < MAX_LEVEL ? `${hero.xp}/${xpToNext(hero.level)}` : 'al massimo'}${hero.status ? ' · Avvelenato' : ''}${hero.armed ? ` · ${RELICS[hero.id].name}` : ''}`,
      }));
      options.push(
        { label: 'Salva', detail: `${zoneAt(this.members[0]!.to)?.name ?? 'Rovoscuro'} · Monete: ${bag.coins}. Sostituisce il salvataggio precedente.`, value: 'save' },
        { label: 'Esci', detail: 'Torna al titolo. Da lì si continua o si ricomincia.', value: 'title' },
      );
      const chosen = await this.menu.ask(options, true);
      if (chosen === undefined) return;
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
    const relic = this.relics.find((other) => same(other.cell, target));
    if (relic) { void this.script(() => this.recover(relic)); return; }
    if (same(target, ORTICA)) { void this.script(() => this.visitOrtica()); return; }
    const barrier = BARRIERS.find((b) => b.y === target.y && b.xs.includes(target.x));
    const kind = this.grid.at(target);
    if (barrier && kind === 'barrier') { void this.script(() => this.pushBarrier(barrier)); return; }
    const shortcut = SHORTCUTS.find(({ cells }) => cells.some((cell) => same(cell, target)));
    if (shortcut && kind === 'bramble') { void this.script(() => this.clearBrambles(shortcut)); return; }
    if (same(target, CELLAR_DOOR) && kind === 'lockedDoor') { void this.script(() => this.openCellar()); return; }
    if (kind === 'fire') {
      this.session.party.forEach(restore);
      void this.script(() => this.talk([['', 'Un falò lasciato acceso. Il gruppo riposa e recupera PF e Fiato.']]));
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
    if (sign) return [['Cartello', sign]];
    switch (this.grid.at(target)) {
      case 'gate': return GATE_LINES[this.session.party[0]!.id];
      case 'lockedDoor': return BOSS_DOORS[key];
      case 'cauldron': return [['', 'Bolle. Meglio non chiedere.']];
      case 'well': return [['', 'Il pozzo è profondo. Dal fondo qualcuno chiede se è già venerdì.']];
      case 'vat': return [['', 'Tinta verde. La settima prova di verde, dice il gesso sul bordo. Le altre sei sono cancellate con rabbia.']];
      case 'cloth': return [['', 'Panni stesi. Uno si scosta per farvi passare, poi finge di essere un panno.']];
      case 'grave': return [['Lapide', EPITAPHS[(target.x * 5 + target.y * 3) % EPITAPHS.length]!]];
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
