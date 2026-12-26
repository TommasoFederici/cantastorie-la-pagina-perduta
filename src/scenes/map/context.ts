import type * as Phaser from 'phaser';
import type { Phase } from '../../core/battle';
import type { Check } from '../../core/finale';
import type { Cell, Direction, Grid, TileKind } from '../../core/grid';
import type { MapDef, Warp } from '../../engine/maps';
import type { Rng } from '../../core/rng';
import type { HeroState } from '../../core/heroState';
import type { Session } from '../../core/session';
import type { BossId } from '../../data/bosses';
import type { CultistPost, Prison } from '../../data/camp';
import type { Shot } from '../../data/cutscenes';
import type { FoeId } from '../../data/creatures';
import type { Line } from '../../data/dialogues';
import type { Outcome } from '../../data/finale';
import type { CaveGuard } from '../../data/cave';
import type { GroupId } from '../../data/gangs';
import { HEROES, type HeroId } from '../../data/heroes';
import type { CurioId } from '../../data/trail';
import type { Entrance } from '../../fx/entrance';
import type { Option } from '../../ui/battleUi';
import type { MapProps } from '../MapProps';
import type { Director } from './director';

type Image = Phaser.GameObjects.Image;
export interface Member { id: HeroId; sprite: Image; from: Cell; to: Cell; facing: Direction; /** Altezza in pixel del saltello. */ lift?: number; /** A terra solo per scena: i PF non c'entrano. */ down?: boolean }
export interface Guard { post: CultistPost; cell: Cell; sprite: Image; sleep: Image | undefined }
export interface Chief { id: BossId; sprite: Image }
export interface Relic { id: HeroId; cell: Cell; sprite: Image }
export interface Captive { id: HeroId; prison: Prison; parts: Image[] }
/** Chi abita qui e non si muove, per esempio Nonna Ortica. */
export interface Resident { cell: Cell; sprite: Image }
export interface Goblin { id: CaveGuard['id']; fight: GroupId; cell: Cell; sprite: Image }
/** Un novizio che si allena. `cell` è già la casella verso cui va; `step`, da 0 a 1, è il passo in corso. */
export interface Drilling { id: string; round: readonly Cell[]; lap: number; from: Cell; cell: Cell; facing: Direction; step: number | undefined; rest: number; sprite: Image }
/** Un oggetto lungo il sentiero della torre. */
export interface Curio { id: CurioId; cell: Cell; sprite: Image }
export interface FightOptions { hint?: string | undefined; entrance?: Entrance; surprise?: boolean; /** Bandecus comincia offeso e col fiato trattenuto. */ angry?: boolean | undefined; /** Comparse sulla mappa: spariscono quando il sipario si è chiuso. */ extras?: readonly Image[] }
/** `frame`: chiamata a ogni fotogramma con i millisecondi passati, e alla fine con `Infinity`, anche se la scena si salta. `still`: si va subito all'ultima tappa; se non si dice, decide chi gioca. */
export interface FilmOptions { frame?: (ms: number) => void; still?: boolean }

/** Chi e che cosa c'è sulla mappa in questo momento. */
export interface MapCast {
  /** Il gruppo in fila: il primo guida. */
  members: Member[];
  residents: Resident[];
  guards: Guard[];
  captives: Captive[];
  relics: Relic[];
  /** Capi da affrontare o risparmiati. */
  chiefs: Chief[];
  goblins: Goblin[];
  /** Pastoperlupi, nella prigione della caverna. */
  jailer: Resident | undefined;
  curios: Curio[];
  /** I novizi della caserma. */
  trainees: Drilling[];
}

/** Ciò che un evento della mappa può leggere e fare. Lo realizza `MapScene`. */
export interface MapContext extends MapCast {
  readonly session: Session;
  readonly rng: Rng;
  readonly map: MapDef;
  readonly grid: Grid;
  readonly props: Pick<MapProps, 'at' | 'setGate'>;
  readonly director: Director;
  /** Con chi si è già parlato da quando si è aperto il gioco: la seconda volta si taglia corto. */
  readonly met: Set<BossId | GroupId>;
  /** Dove ci si risveglia dopo una sconfitta. */
  respawn: Cell;
  respawnMap: string;
  /** Passi durante i quali le guardie non notano il gruppo. */
  graceSteps: number;

  talk(lines: readonly Line[]): Promise<void>;
  ask<T>(options: readonly Option<T>[], canCancel: boolean): Promise<T | undefined>;
  /** Un tiro davanti a tutti: si vedono il totale e l'esito, mai la difficoltà. */
  showRoll(check: Check, text?: string | Line): Promise<boolean>;
  fight(foe: FoeId | GroupId, level: number, options?: FightOptions): Promise<Phase>;
  defeat(): Promise<void>;
  /** Dissolvenza, cambio di mappa, dissolvenza. */
  travel(to: Warp['to']): Promise<void>;
  /** Tutti sulla stessa casella, senza dissolvenze. */
  arrive(map: string, cell: Cell, facing?: Direction): void;
  /** Porta l'inquadratura su una casella; senza, torna sul gruppo. */
  look(cell?: Cell): void;
  /** Una breve scena senza parole, che si salta con A o B. Resta sull'ultima tappa finché un'altra non torna sul gruppo. */
  film(shots: readonly Shot[], options?: FilmOptions): Promise<void>;
  /** Una scena su un'altra mappa senza andarci, tra due dissolvenze: gruppo, zona, risveglio e musica restano dove sono. `frame` come in `film`, con gli arredi di là. */
  glimpse(map: string, shots: readonly Shot[], frame: (ms: number, props: Pick<MapProps, 'at' | 'setGate'>) => void): Promise<void>;
  /** Falso se il browser non permette di salvare. */
  save(): boolean;
  /** Ricorda la partita com'è adesso senza salvarla: `end` riparte da qui. */
  remember(): void;
  /** Libera le caselle e nasconde ciò che le occupava. */
  openCells(cells: readonly Cell[]): void;
  /** PF pieni, Fatica a zero e fila rimessa in ordine. */
  restoreAll(): void;
  /** Rimette in fila il gruppo dopo che qualcuno si è rialzato. */
  regroup(): void;
  addMember(id: HeroId, cell: Cell): void;
  /** Mette in testa un eroe in piedi. */
  setLeader(id: HeroId): void;
  /** Apre la scheda di un eroe sopra la mappa; senza, la chiude. */
  showHero(hero?: HeroState): void;
  place(texture: string, cell: Cell, frame?: number, depthBonus?: number): Image;
  tween(target: Image, to: { x?: number; y?: number; alpha?: number; angle?: number }, ms: number): Promise<void>;
  /** Il finale. Solo ora la partita ricordata prende il posto di quella salvata. */
  end(outcome: Outcome): void;
  toTitle(): void;
}

export interface Interaction {
  id: string;
  /** La prima che risponde vince: l'ordine dell'elenco conta. */
  matches(target: Cell, kind: TileKind | undefined, context: MapContext): boolean;
  run(target: Cell, context: MapContext): Promise<void>;
}

export const same = (a: Cell, b: Cell): boolean => a.x === b.x && a.y === b.y;
/** Toglie le battute di chi è a terra: chi è KO tace. */
export const spoken = (lines: readonly Line[], party: Session['party']): Line[] => lines.filter(([who]) => !party.some(({ name, hp }) => name === who && hp <= 0));
export const nameOf = (id: HeroId): string => HEROES.find((hero) => hero.id === id)!.name;
