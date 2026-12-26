import { trackAt } from '../../audio/cues';
import { audio } from '../../audio/player';
import type { MapContext } from './context';

/** Il brano del luogo in cui si trova il gruppo: dopo uno scontro, una scena o un cambio di mappa. */
export function placeMusic({ map, members }: Pick<MapContext, 'map' | 'members'>): void {
  const leader = members[0];
  const track = leader && trackAt(map.id, leader.to);
  if (track) audio.music(track);
}
