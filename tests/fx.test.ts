import { describe, expect, it } from 'vitest';
import { FOES } from '../src/data/creatures';
import { HERO_COMBAT, RELICS } from '../src/data/heroCombat';
import type { HeroId } from '../src/data/heroes';
import { MOVE_FX, SHEETS } from '../src/fx';

const heroMoves = (Object.keys(HERO_COMBAT) as HeroId[]).flatMap((id) => HERO_COMBAT[id].moves.flatMap((move) => [move.name, RELICS[id].improve(move).name]));
const foeMoves = Object.values(FOES).flatMap((foe) => [foe.attack, ...(foe.special ? [foe.special.name] : []), ...(foe.drain ? [foe.drain] : []), ...(foe.recall ? [foe.recall] : [])]);

describe('animazioni delle mosse', () => {
  // Nomi scritti solo in core/battle.ts
  it.each([...new Set([...heroMoves, ...foeMoves, 'Contropiede', 'Preghiera Sbagliata', 'Preghiera Riuscita', 'Mira con Calma', 'Doppia Dose', 'Fervore', 'Senza Voce', 'Sermone', 'Sermone, pagina 2', 'Sermone, la parte bella', 'Filo Perso', 'Da Capo', 'Cambio d\'Abito', 'Carica', 'Riposo', 'Ordine: Guardia', 'Ordine: Carica', 'Ordine: Riposo', 'Rovi Spezzati', 'Rovi in Fiamme', 'Rifiorisce', 'Rovi Vivi', 'Dardo Mirato', 'Artigliata Offesa', 'Zampata Svogliata', 'Colpo di Coda', 'Colpo d\'Ala', 'Soffio di Miasma', 'Chiude il Libro'])])('%s ne ha una', (name) => {
    expect(MOVE_FX[name]).toBeDefined();
  });
  it.each(Object.entries(SHEETS))('disegno %s: fotogrammi uguali e al massimo 16 colori', (_, draw) => {
    const frames = draw();
    const colors = new Set<string>();
    for (const frame of frames) {
      expect([frame.w, frame.h]).toEqual([frames[0]!.w, frames[0]!.h]);
      let drawn = 0;
      frame.each((c) => { colors.add(c); drawn += 1; });
      expect(drawn).toBeGreaterThan(0);
    }
    expect(colors.size).toBeGreaterThan(0);
    expect(colors.size).toBeLessThanOrEqual(16);
  });
});
