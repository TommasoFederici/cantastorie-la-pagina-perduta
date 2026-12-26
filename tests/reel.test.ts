import { describe, expect, it, vi } from 'vitest';
import { BACK, closeUp, FAREWELL, GATE_LIGHTS, OPENING, TOWER_ROW, TOWER_VIEW, type Shot } from '../src/data/cutscenes';
import { TRAIL, TRAIL_TOWER } from '../src/data/trail';
import { Reel } from '../src/scenes/map/reel';

const home = { x: 100, y: 100, zoom: 1 };
const reel = () => { const fade = vi.fn(); return { fade, reel: new Reel(() => home, fade) }; };
const FILMS: Record<string, readonly Shot[]> = { inizio: OPENING, capo: closeUp({ x: 6, y: 2 }), ritorno: BACK, porta: GATE_LIGHTS, torre: TOWER_VIEW, finale: FAREWELL };
const length = (shots: readonly Shot[]) => shots.reduce((sum, { ms, hold = 0 }) => sum + ms + hold, 0);

describe('cutscene', () => {
  it('l\'inquadratura parte dal gruppo, arriva alla casella e ci resta', async () => {
    const { reel: r } = reel();
    let over = false;
    const end = r.play([{ to: { x: 10, y: 10 }, zoom: 2, ms: 100, hold: 50 }], false).then(() => { over = true; });
    r.update(50);
    expect(r.view).toEqual({ x: 134, y: 134, zoom: 1.5 });
    r.update(60);
    expect([r.view, r.playing]).toEqual([{ x: 168, y: 168, zoom: 2 }, true]);
    r.update(50); await end;
    expect([over, r.playing, r.view]).toEqual([true, false, { x: 168, y: 168, zoom: 2 }]);
    const back = r.play(BACK, false); r.update(9999); await back;
    expect(r.view).toBeUndefined();
  });
  it('un fotogramma lungo non perde tappe', async () => {
    const { reel: r, fade } = reel();
    const end = r.play(OPENING, false); r.update(60_000); await end;
    expect(r.view).toBeUndefined();
    expect(fade).toHaveBeenCalledWith('in', 700);
  });
  it.each(Object.entries(FILMS))('%s: è breve, si salta, e col movimento ridotto finisce subito nello stesso punto', async (_name, shots) => {
    expect(length(shots)).toBeLessThanOrEqual(5000);
    const full = reel(); const cut = reel(); const calm = reel();
    const end = full.reel.play(shots, false); full.reel.update(60_000); await end;
    const skipped = cut.reel.play(shots, false); cut.reel.update(100); cut.reel.skip(); await skipped;
    await calm.reel.play(shots, true);
    expect(cut.reel.view).toEqual(full.reel.view);
    expect(calm.reel.view).toEqual(full.reel.view);
    expect(cut.fade).toHaveBeenLastCalledWith('none', 0);
    expect(calm.fade).not.toHaveBeenCalled();
    expect([cut.reel.playing, calm.reel.playing]).toEqual([false, false]);
  });
  it('la riga della torre sta tra la strada e la porta, e nessuno la può evitare', () => {
    expect(TOWER_ROW).toBeGreaterThan(TRAIL_TOWER.door.y + 1);
    expect(TRAIL.rows[TOWER_ROW]).toMatch(/[.,]/);
  });
});
