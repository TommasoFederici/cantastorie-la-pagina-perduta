import { describe, expect, it, vi } from 'vitest';
import { decodeSave, encodeSave, WORLD } from '../src/core/save';
import { createSession } from '../src/core/session';
import type { Line } from '../src/data/dialogues';
import { MAPS, mapById } from '../src/data/maps';
import { EVENT_TALES, FALLS, HERO_TALES, leaderTale, PLACE_TALES, type EventTale } from '../src/data/narrator';
import { NOTES, POLITE, SMALL, SWORD, TELLER } from '../src/data/tavern';
import { START } from '../src/data/world';
import { zoneAt, ZONES } from '../src/data/zones';
import type { MapContext, Member } from '../src/scenes/map/context';
import { placeTale, skipPlaceTale, tell } from '../src/scenes/map/narrator';

const TALES: [string, readonly Line[]][] = [...Object.entries(PLACE_TALES), ...Object.entries(EVENT_TALES), ['capogruppo', leaderTale('Ludo')]];
/** Il gruppo in una zona o in una mappa, senza scena: serve solo sapere dov'è e che cosa si dice. */
function standIn(zoneId: string, session = createSession('axel')) {
  const zone = ZONES.find(({ id }) => id === zoneId);
  const map = zone ? zone.map ?? WORLD : zoneId;
  // Le zone si sovrappongono: serve una casella che sia proprio di questa.
  const [x1, y1, x2, y2] = zone?.area ?? [1, 1, 1, 1];
  const cells = Array.from({ length: (x2 - x1 + 1) * (y2 - y1 + 1) }, (_, i) => ({ x: x1 + (i % (x2 - x1 + 1)), y: y1 + Math.floor(i / (x2 - x1 + 1)) }));
  const to = cells.find((cell) => (zoneAt(cell, map)?.id ?? map) === zoneId)!;
  const talk = vi.fn(async (_lines: readonly Line[]) => {});
  const context = { session, talk, map: mapById(map), members: [{ to }] as Member[] } as unknown as MapContext;
  return { context, talk, session };
}

describe('Cantastorie durante il gioco', () => {
  it('ogni luogo raccontato esiste', () => {
    const places = new Set([...ZONES.map(({ id }) => id), ...MAPS.map(({ id }) => id)]);
    for (const id of Object.keys(PLACE_TALES)) expect(places, id).toContain(id);
  });
  it('parlano solo lui e i ragazzini: gli eroi non lo sentono', () => {
    for (const [id, lines] of TALES) {
      expect(lines.some(([who]) => who === TELLER), id).toBe(true);
      for (const [who] of lines) expect([TELLER, NOTES, SWORD, SMALL, POLITE], id).toContain(who);
    }
  });
  it('sono brevi e non svelano numeri del master', () => {
    for (const [id, lines] of TALES) {
      expect(lines.length, id).toBeLessThanOrEqual(5);
      for (const [, text] of lines) expect(text, id).not.toMatch(/\d|difficoltà|probabilità|Bandecus/i);
    }
  });
  it.each(Object.keys(PLACE_TALES))('%s: si racconta la prima volta, poi mai più, anche dopo un salvataggio', async (id) => {
    const { context, talk, session } = standIn(id);
    await placeTale(context)!();
    expect(talk).toHaveBeenCalledExactlyOnceWith(PLACE_TALES[id as keyof typeof PLACE_TALES]);
    expect(placeTale(context)).toBeUndefined();
    const back = decodeSave(encodeSave({ session, at: START, facing: 'up', map: WORLD, respawnMap: WORLD, respawn: START, savedAt: 1 }))!.session;
    expect(placeTale(standIn(id, back).context)).toBeUndefined();
  });
  it('chi riprende una partita non risente l\'arrivo dove si trova, ma altrove sì', () => {
    const { context, session, talk } = standIn('piazza');
    skipPlaceTale(context);
    expect(placeTale(context)).toBeUndefined();
    expect(talk).not.toHaveBeenCalled();
    expect(placeTale(standIn('frutteto', session).context)).toBeDefined();
  });
  it('ogni eroe ha la sua descrizione, senza numeri', () => {
    for (const text of Object.values(HERO_TALES)) expect(text).not.toMatch(/\d/);
    expect(new Set(Object.values(HERO_TALES)).size).toBe(4);
  });
  it('le battute approvate: la seconda sconfitta e la pagina dopo Gozzo', () => {
    expect(FALLS[1]!.at(-1)).toEqual([TELLER, 'Forse c\'era scritto, non ricordo. Cambiamolo.']);
    expect(EVENT_TALES.pagina[0]).toEqual([POLITE, 'Ma nella pagina cosa c\'era scritto?']);
  });
  it('un momento si racconta una volta sola', async () => {
    for (const id of Object.keys(EVENT_TALES) as EventTale[]) {
      const { context, talk } = standIn('piazza');
      await tell(id, context); await tell(id, context);
      expect(talk).toHaveBeenCalledExactlyOnceWith(EVENT_TALES[id]);
    }
  });
});
