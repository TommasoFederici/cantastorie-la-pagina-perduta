import { describe, expect, it } from 'vitest';
import { heroTexture } from '../src/art/fighters';
import { DRAWN_HEROES, DRAWN_OUTFITS, HERO_ART, OUTFIT_ART } from '../src/art/heroArt';
import type { Pix } from '../src/art/pixels';
import { walkerFrames } from '../src/art/walkers';

const colors = (frames: readonly Pix[]): Set<string> => {
  const used = new Set<string>();
  for (const frame of frames) frame.each((c) => used.add(c));
  return used;
};
const sizes = (frames: readonly Pix[]) => frames.map((frame) => [frame.w, frame.h]);
const RED = ['#8c2a3a', '#c8402f', '#e0644a'];
/** Cappotto, pelo, camicia e foulard dei disegni normali. */
const WALK_COAT = ['#2a2033', '#493a50', '#6a5668', '#9a8c7c', '#cfc3b2', '#ece2d0', '#c23c40'];
// Il pelo del cappotto non c'è: ha i colori del teschio e della punta del corno.
const DRAWN_COAT = ['#2b1f2b', '#46333f', '#6d5260', '#1b3a4c', '#2d5c70', '#8c2a2e'];
/** Gli stessi, nell'immagine importata: camicia e foulard; il cappotto ha i colori degli stivali. */
const FIGHT_COAT = ['#1a394d', '#2c5b6f', '#90272b', '#c94447'];

describe.each([false, true])('La tutina di Esau (teschio: %s)', (armed) => {
  const cases: [string, Pix[], Pix[], string[]][] = [
    ['sulla mappa', walkerFrames('esau', armed, 'fantino'), walkerFrames('esau', armed), WALK_COAT],
    ['in battaglia', [OUTFIT_ART['esau-fantino'](armed)], [HERO_ART.esau(armed)], FIGHT_COAT],
    ['in battaglia, disegnato da codice', [DRAWN_OUTFITS['esau-fantino'](armed)], [DRAWN_HEROES.esau(armed)], DRAWN_COAT],
  ];
  it.each(cases)('%s ha le misure di sempre, è rossa e non ha il cappotto', (_, suit, coat, coatColors) => {
    expect(sizes(suit)).toEqual(sizes(coat));
    const used = colors(suit);
    for (const c of RED) expect(used).toContain(c);
    for (const c of coatColors) expect(used).not.toContain(c);
    // Il confronto ha senso solo se quei colori sono davvero quelli del disegno normale.
    const usual = colors(coat);
    expect(coatColors.some((c) => usual.has(c))).toBe(true);
  });
});

describe('heroTexture', () => {
  it.each(['walk', 'fight'] as const)('%s: senza vestito i nomi restano quelli', (kind) => {
    expect(heroTexture(kind, { id: 'esau', armed: false })).toBe(`${kind}-esau`);
    expect(heroTexture(kind, { id: 'esau', armed: true, outfit: undefined })).toBe(`${kind}-esau-armed`);
  });
  it('con la tutina dà i quattro nomi nuovi', () => {
    const names = (['walk', 'fight'] as const).flatMap((kind) => [false, true].map((armed) => heroTexture(kind, { id: 'esau', armed, outfit: 'fantino' })));
    expect(names).toEqual(['walk-esau-fantino', 'walk-esau-fantino-armed', 'fight-esau-fantino', 'fight-esau-fantino-armed']);
  });
});
