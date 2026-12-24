import { describe, expect, it } from 'vitest';
import type { Pix } from '../src/art/pixels';
import { BAR, cardFrame, fatigueBar, lifeBar, symbol, SYMBOL_KINDS } from '../src/art/uiArt';

const row = (p: Pix, y: number) => Array.from({ length: p.w }, (_, x) => p.get(x, y));
const lit = (p: Pix) => row(p, 4).filter((c, x, all) => c === '#3f74c0' && all[x - 1] !== c).length;

describe('Riquadro di chi combatte', () => {
  it('la barra dei PF va dal verde al rosso in cinque passi', () => {
    const colors = [1, 0.7, 0.45, 0.3, 0.1].map((life) => lifeBar(life).get(2, 6));
    expect(colors).toEqual(['#6fa83a', '#a8a83a', '#dc9c34', '#d9682c', '#b8322f']);
  });
  it('la barra è lunga quanto i PF rimasti, e con 1 PF si vede ancora', () => {
    const long = (life: number) => row(lifeBar(life), 1).filter((c) => c !== '#2c1d2b' && c !== undefined).length;
    expect(long(1) - long(0)).toBe(BAR - 2);
    expect(long(0.5) - long(0)).toBe(Math.round((BAR - 2) / 2));
    expect(long(0.001) - long(0)).toBe(1);
  });
  it('una tacca per punto di Fatica, accese quelle spese', () => {
    for (let most = 6; most <= 14; most += 1) for (let spent = 0; spent <= most; spent += 1) {
      const bar = fatigueBar(spent, most, 87);
      expect([bar.w, lit(bar)]).toEqual([87, spent]);
    }
  });
  it('eroi e nemici hanno la stessa pergamena e angoli diversi', () => {
    const [hero, enemy] = [cardFrame('hero'), cardFrame('enemy')];
    expect(hero.get(20, 16)).toBe(enemy.get(20, 16));
    expect(hero.get(1, 1)).not.toBe(enemy.get(1, 1));
  });
  it('ogni condizione ha un simbolo suo, tutti della stessa misura', () => {
    const seen = SYMBOL_KINDS.map((kind) => { const p = symbol(kind); expect([p.w, p.h]).toEqual([13, 13]); return Array.from({ length: 13 }, (_, y) => row(p, y).join()).join(); });
    expect(new Set(seen).size).toBe(SYMBOL_KINDS.length);
  });
});
