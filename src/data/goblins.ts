import type { Foe } from './creatures';

export type GoblinId = 'sgherro' | 'corazzato' | 'gozzo';

/** Livello di tutti i goblin della caverna. */
export const GOBLIN_LEVEL = 10;

// Numeri fissati col simulatore in tests/goblins.test.ts.
export const GOBLINS: Record<GoblinId, Foe> = {
  sgherro: { name: 'Sgherro', speed: 9, hp: 0.9, defense: 1, power: 2, noFlee: true, reward: 0.5, trait: 'courage', dice: { 10: [2, 8] }, attack: 'Gamba di Tavolo',
    intro: 'Coraggioso, finché siete in minoranza.' },
  corazzato: { name: 'Corazzato', speed: 3, hp: 1.7, defense: 1, power: 1, noFlee: true, reward: 1, trait: 'pot', dice: { 10: [2, 10] }, attack: 'Mestolata',
    intro: 'Sotto la pentola c\'è qualcuno. La pentola è la parte sveglia.' },
  gozzo: { name: 'Gozzo', speed: 6, hp: 4, power: 11, noFlee: true, reward: 4, lesson: 6, trait: 'plural', dice: { 10: [3, 6] }, attack: 'Scettrata',
    intro: '«Nuje simmo Gozzo. Tutti e uno.»' },
};
