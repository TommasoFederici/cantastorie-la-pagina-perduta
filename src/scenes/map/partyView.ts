import { KO_FRAME, walkerFrame } from '../../art/walkers';
import { TILE } from '../../art/world';
import type { HeroState } from '../../core/heroState';
import type { Member } from './context';

/** Disegna la fila. `progress`: avanzamento del passo in corso, undefined da fermi. */
export function drawParty(members: readonly Member[], party: readonly HeroState[], progress: number | undefined, stepCount: number): void {
  const t = progress ?? 0;
  members.forEach(({ sprite, from, to, facing, lift = 0, down }, index) => {
    const x = from.x + (to.x - from.x) * t;
    const y = from.y + (to.y - from.y) * t;
    const frame = progress !== undefined && from !== to && t < 0.6 ? 1 + ((stepCount + index) % 2) : 0;
    sprite
      .setPosition(Math.round((x + 0.5) * TILE), Math.round((y + 1) * TILE - lift))
      .setFrame(down || party[index]!.hp <= 0 ? KO_FRAME : walkerFrame(facing, frame))
      // Chi sta più in basso copre gli altri; a parità, chi è più avanti nel gruppo.
      .setDepth(1 + y + (members.length - index) * 0.01);
  });
}
