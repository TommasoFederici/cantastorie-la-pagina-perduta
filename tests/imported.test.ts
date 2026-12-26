import { describe, expect, it } from 'vitest';
import { BOSS_ART, DRAWN_BOSSES } from '../src/art/bossArt';
import { CREATURE_ART, DRAWN_CREATURES } from '../src/art/creatureArt';
import { CULTIST_ART, DRAWN_CULTISTS } from '../src/art/cultistArt';
import { DRAWN_GOBLINS, GOBLIN_ART } from '../src/art/goblinArt';
import { DRAWN_HEROES, DRAWN_OUTFITS, HERO_ART, OUTFIT_ART } from '../src/art/heroArt';
import { IMPORTED } from '../src/art/imported';
import { Pix } from '../src/art/pixels';
import { heroesWithImported } from '../src/art/withImported';

const bottom = (p: Pix) => { let low = 0; p.each((_, __, y) => { low = Math.max(low, y); }); return low; };
const LOOKS = { cocciniglia: ['rovo', 'ossa'], broumotto: ['riposo'], gramigna: ['spoglia'], bandecus: ['offeso'] } as const;
type Draw = (look?: string) => Pix;
/** Nome, disegno usato dal gioco, disegno da codice. */
const PAIRS: [string, () => Pix, () => Pix][] = ([[CREATURE_ART, DRAWN_CREATURES], [CULTIST_ART, DRAWN_CULTISTS], [BOSS_ART, DRAWN_BOSSES], [GOBLIN_ART, DRAWN_GOBLINS]] as unknown as [Record<string, Draw>, Record<string, Draw>][])
  .flatMap(([used, drawn]) => Object.keys(drawn).flatMap((id) => [undefined, ...(LOOKS[id as keyof typeof LOOKS] ?? [])]
    .map((look): [string, () => Pix, () => Pix] => [look ? `${id}-${look}` : id, () => used[id]!(look), () => drawn[id]!(look)])));
type HeroDraw = (armed?: boolean) => Pix;
/** Gli eroi: con e senza l'oggetto personale, anche con la tutina. */
const USED: Record<string, HeroDraw> = { ...HERO_ART, ...OUTFIT_ART }; const CODED: Record<string, HeroDraw> = { ...DRAWN_HEROES, ...DRAWN_OUTFITS };
const HEROES: [string, () => Pix, () => Pix][] = Object.keys(CODED)
  .flatMap((id) => [false, true].map((armed): [string, () => Pix, () => Pix] => [armed ? `${id}-oggetto` : id, () => USED[id]!(armed), () => CODED[id]!(armed)]));

describe('Sprite importati', () => {
  it.each(Object.entries(IMPORTED))('%s ha la misura giusta, con al massimo 24 colori tutti validi', (id, { colors, rows }) => {
    const [w, h] = id.startsWith('bandecus') ? [104, 92] : [64, 64];
    expect(rows.length).toBe(h);
    expect(rows.every((row) => row.length === w && /^[0-9a-z.]+$/.test(row))).toBe(true);
    expect(colors.length).toBeLessThanOrEqual(24);
    expect(colors.every((c) => /^#[0-9a-f]{6}$/.test(c))).toBe(true);
    for (const row of rows) for (const c of row) if (c !== '.') expect(colors[parseInt(c, 36)]).toBeDefined();
  });
  it.each([...PAIRS, ...HEROES])('%s poggia a terra dove poggiava il disegno da codice', (_, used, drawn) => {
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
    const names = [...PAIRS, ...HEROES].map(([id]) => id);
    expect(Object.keys(IMPORTED).filter((id) => !names.includes(id))).toEqual([]);
    expect(names.filter((id) => !(id in IMPORTED))).toEqual([]);
  });
  it.each(HEROES)('eroe %s: il gioco usa proprio la sua immagine', (id, used) => {
    expect(used()).toEqual(Pix.of(IMPORTED[id]!));
  });
  it('se a un eroe manca una delle due immagini, restano tutti e due i disegni da codice', () => {
    // Axel ha le sue due; «spinello» c'è, ma senza l'altra metà.
    const coded = new Pix(1, 1); const art = heroesWithImported({ spinello: () => coded, axel: () => coded });
    for (const armed of [false, true]) { expect(art.spinello(armed)).toBe(coded); expect(art.axel(armed)).not.toBe(coded); }
  });
  it.each(['axel', 'esau', 'ludo', 'sigrid'])('%s ha lo stesso volto con e senza oggetto', (id) => {
    const FACE = { axel: [28, 8, 39, 18], esau: [25, 0, 40, 17], ludo: [27, 14, 38, 31], sigrid: [28, 5, 39, 16] }[id]!;
    const [bare, held] = [USED[id]!(), USED[id]!(true)]; const other: string[] = [];
    // Ludo con l'arco fonde due toni quasi uguali: conta la tinta, non il codice esatto.
    const near = (a = '#000000', b = '#000000') => [1, 3, 5].every((i) => Math.abs(parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)) <= 12);
    for (let y = FACE[1]!; y < FACE[3]!; y += 1) for (let x = FACE[0]!; x < FACE[2]!; x += 1) if (!near(bare.get(x, y), held.get(x, y))) other.push(`${x},${y}`);
    expect(other).toEqual([]);
  });
});
