import type { BattleEvent, FighterView, View } from '../core/battle';
import { WORLD } from '../core/save';
import type { Cell } from '../core/grid';
import type { TileKind } from '../engine/grid';
import type { Line } from '../data/dialogues';
import { zoneAt } from '../data/zones';
import type { JingleId, SoundId, TrackId } from './ids';

// Quale suono per cosa. Solo regole: chi suona è `player.ts`.

const PLACES: Readonly<Record<string, TrackId>> = {
  campo: 'campo', cantina: 'campo', ponte: 'villaggio', piazza: 'villaggio', frutteto: 'frutteto', tintorie: 'filanda', tintoria: 'filanda', sartoria: 'filanda',
  mulino: 'mulino', caserma: 'mulino', cimitero: 'cimitero', cripta: 'cimitero', ortica: 'ortica', caverna: 'caverna', sentiero: 'sentiero', torre: 'torre',
};
/** Il brano di un luogo. Le case senza un brano loro hanno quello degli interni; tra una zona e l'altra resta quello di prima. */
export function trackAt(map: string, cell: Cell): TrackId | undefined {
  const place = zoneAt(cell, map)?.id ?? (map === WORLD ? undefined : map);
  return place ? PLACES[place] ?? 'interno' : undefined;
}

/** Il brano di uno scontro: i capi e i goblin hanno il loro. */
export const fightTrack = (foe: string, led: boolean): TrackId => (foe === 'bandecus' ? 'bandecus' : foe === 'gozzo' || foe.startsWith('goblin') ? 'goblin' : led ? 'capo' : 'duello');

const WOOD: ReadonlySet<TileKind> = new Set(['bridge', 'bridgeAcross', 'planks', 'door']);
const STONE: ReadonlySet<TileKind> = new Set(['tile', 'cave']);
export function stepSound(kind: TileKind | undefined, ground?: string): SoundId {
  if (kind && WOOD.has(kind)) return 'passo-legno';
  if (kind && STONE.has(kind)) return 'passo-pietra';
  if (kind !== 'floor') return 'passo';
  return ground === 'stone' || ground === 'cave' ? 'passo-pietra' : ground === 'earth' ? 'passo' : 'passo-legno';
}

/** Le righe di servizio, senza chi parla, dicono cosa si è ottenuto o perso. I sigilli hanno la loro fanfara. */
export function lineSound([speaker, text]: Line): SoundId | undefined {
  if (speaker) return undefined;
  if (/^Ottieni: Sigillo/.test(text)) return undefined;
  if (/^Ottieni: \d+ monete\.$/.test(text)) return 'monete';
  if (/^Ottieni/.test(text)) return 'oggetto';
  if (/ (perde|graffia:) \d+ PF/.test(text)) return 'colpo';
  if (/Partita salvata\.$/.test(text)) return 'salvato';
  return undefined;
}

const everyone = ({ hero, enemy, group }: View): { side: 'hero' | 'enemy'; view: FighterView; guarding?: boolean }[] => (group
  ? [...group.heroes.map((view) => ({ side: 'hero' as const, view, guarding: view.guarding })), ...group.foes.map((view) => ({ side: 'enemy' as const, view }))]
  : [{ side: 'hero', view: hero }, { side: 'enemy', view: enemy }]);
const GOOD = new Set(['nascosto', 'furia', 'mira', 'pozione', 'guardia']);

/** Cosa si sente quando un evento compare a schermo: si ricava da ciò che è cambiato. I dadi e le mosse stanno nella scena. */
export function eventSounds(event: BattleEvent, before: View): SoundId[] {
  if (event.type === 'roll') return [];
  if (event.type === 'switch') return ['cambio'];
  const found = new Set<SoundId>();
  if (event.type === 'damage') found.add(event.text.startsWith('Botto!') ? 'esplosione' : !event.roll ? 'veleno' : event.roll.crit ? 'colpo-critico' : 'colpo');
  const [then, now] = [everyone(before), everyone(event.view)];
  now.forEach(({ side, view, guarding }, i) => {
    const old = then[i];
    // Nel duello può essere entrato un altro eroe.
    if (!old || old.view.id !== view.id || old.view.name !== view.name) return;
    if (view.hp <= 0 && old.view.hp > 0) found.add(side === 'hero' ? 'ko' : 'nemico-ko');
    if (view.hp > old.view.hp) found.add('cura');
    if (guarding && !old.guarding) found.add('guardia');
    if (view.hp <= 0) return;
    for (const { kind, amount = 0 } of view.effects) if (!old.view.effects.some((effect) => effect.kind === kind)) found.add(GOOD.has(kind) || amount > 0 ? 'potenziato' : 'stato');
  });
  return [...found];
}
/** Il gruppo cresce: lo dice il testo, che è l'unico a saperlo. */
export const eventJingle = (event: BattleEvent): JingleId | undefined => (event.type === 'text' && / sale al livello \d+!/.test(event.text) ? 'livello' : undefined);
/** Vero dall'evento in cui l'ultimo di una parte cade. */
export function fallen({ hero, enemy, group }: View, side: 'hero' | 'enemy'): boolean {
  return group ? (side === 'hero' ? group.heroes : group.foes).every(({ hp }) => hp <= 0) : (side === 'hero' ? hero : enemy).hp <= 0;
}
