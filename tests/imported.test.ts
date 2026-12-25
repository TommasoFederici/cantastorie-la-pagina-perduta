import { describe, expect, it } from 'vitest';
import { BOSS_ART, DRAWN_BOSSES } from '../src/art/bossArt';
import { CREATURE_ART, DRAWN_CREATURES } from '../src/art/creatureArt';
import { CULTIST_ART, DRAWN_CULTISTS } from '../src/art/cultistArt';
import { DRAWN_GOBLINS, GOBLIN_ART } from '../src/art/goblinArt';
import { IMPORTED } from '../src/art/imported';
import { Pix } from '../src/art/pixels';

const bottom = (p: Pix) => { let low = 0; p.each((_, __, y) => { low = Math.max(low, y); }); return low; };
const LOOKS = { cocciniglia: ['rovo', 'ossa'], broumotto: ['riposo'], gramigna: ['spoglia'], bandecus: ['offeso'] } as const;
type Draw = (look?: string) => Pix;
/** Nome, disegno usato dal gioco, disegno da codice. */
const PAIRS: [string, () => Pix, () => Pix][] = ([[CREATURE_ART, DRAWN_CREATURES], [CULTIST_ART, DRAWN_CULTISTS], [BOSS_ART, DRAWN_BOSSES], [GOBLIN_ART, DRAWN_GOBLINS]] as unknown as [Record<string, Draw>, Record<string, Draw>][])
  .flatMap(([used, drawn]) => Object.keys(drawn).flatMap((id) => [undefined, ...(LOOKS[id as keyof typeof LOOKS] ?? [])]
    .map((look): [string, () => Pix, () => Pix] => [look ? `${id}-${look}` : id, () => used[id]!(look), () => drawn[id]!(look)])));

describe('Sprite importati', () => {
  it.each(Object.entries(IMPORTED))('%s ha la misura giusta, con al massimo 24 colori tutti validi', (id, { colors, rows }) => {
    const [w, h] = id.startsWith('bandecus') ? [104, 92] : [64, 64];
    expect(rows.length).toBe(h);
    expect(rows.every((row) => row.length === w && /^[0-9a-z.]+$/.test(row))).toBe(true);
    expect(colors.length).toBeLessThanOrEqual(24);
    expect(colors.every((c) => /^#[0-9a-f]{6}$/.test(c))).toBe(true);
    for (const row of rows) for (const c of row) if (c !== '.') expect(colors[parseInt(c, 36)]).toBeDefined();
  });
  it.each(PAIRS)('%s poggia a terra dove poggiava il disegno da codice', (_, used, drawn) => {
    expect(Math.abs(bottom(used()) - bottom(drawn()))).toBeLessThanOrEqual(2);
  });
  it.each(['bandecus', 'bandecus-offeso'])('%s è intero: riempie quasi tutto il suo riquadro', (id) => {
    let [left, right] = [999, 0]; let top = 999;
    Pix.of(IMPORTED[id]!).each((_, x, y) => { left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); });
    expect(right - left).toBeGreaterThan(85);
    expect(top).toBeLessThan(4);
  });
  it('Bandecus, nel disegno da codice, da annoiato legge, da offeso ha chiuso il libro', () => {
    // Carta chiara nel riquadro del libro, davanti alle zampe.
    const paper = (p: Pix) => { let n = 0; p.each((c, x, y) => { if (c === '#f3ecd6' && x >= 72 && y >= 67 && y < 80) n += 1; }); return n; };
    expect(paper(DRAWN_BOSSES.bandecus())).toBeGreaterThan(100);
    expect(paper(DRAWN_BOSSES.bandecus('offeso'))).toBeLessThan(20);
  });
  it('ogni immagine importata ha un personaggio, e non manca nessuno', () => {
    const names = PAIRS.map(([id]) => id);
    expect(Object.keys(IMPORTED).filter((id) => !names.includes(id))).toEqual([]);
    expect(names.filter((id) => !(id in IMPORTED))).toEqual([]);
  });
});
