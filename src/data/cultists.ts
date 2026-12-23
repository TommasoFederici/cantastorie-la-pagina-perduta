import type { Foe } from './creatures';

export type CultistId = 'novizio' | 'balestriere' | 'avvelenatrice' | 'zelota' | 'predicatore';

// Combattono di persona e non hanno essenza: contro di loro tutto vale x1.
export const CULTISTS: Record<CultistId, Foe> = {
  novizio: { name: 'Novizio', speed: 4, hp: 0.9, attack: 'Falcetto', trait: 'prayer', intro: 'Tiene il falcetto al contrario.' },
  balestriere: { name: 'Balestriere', speed: 5, hp: 0.85, aim: 1, attack: 'Dardo', trait: 'aim', intro: 'Chiude un occhio. Quello sbagliato.' },
  avvelenatrice: { name: 'Avvelenatrice', speed: 7, hp: 0.75, attack: 'Coltellino', intro: 'Le fiale tintinnano. Una perde.',
    special: { name: 'Fiala Torbida', dice: [1, 4], inflicts: 'avvelenato' } },
  zelota: { name: 'Zelota', speed: 2, hp: 1.2, attack: 'Mazza Chiodata', trait: 'fervor', intro: 'Urla qualcosa sulla linfa. Molto forte.' },
  predicatore: { name: 'Predicatore', speed: 4, hp: 1.5, attack: 'Bastonata', trait: 'sermon', noFlee: true, intro: '«Dalla pagina uno, dunque...»',
    special: { name: 'Sermone', dice: [1, 4], inflicts: 'spaventato' } },
};
