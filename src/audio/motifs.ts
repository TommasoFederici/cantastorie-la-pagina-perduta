/**
 * I temi che tornano da un brano all'altro. Si possono trasportare, rallentare e armonizzare,
 * ma devono restare riconoscibili.
 */
/** Il Cantastorie: la minore, 3/4. Domanda e risposta, quattro battute ciascuna. */
export const TELLER = [
  'a4:4 e5:6 d5:2', 'c5:4 b4 a4', 'g4:4 b4:6 c5:2', 'a4:12',
  'a4:4 e5:6 f5:2', 'e5:4 d5 c5', 'b4:4 g#4:6 b4:2', 'a4:12',
] as const;
/** Bandecus: grave, scende a semitoni e poi salta. 4/4. */
export const DRAGON = ['e2:6 f2:2 e2:4 eb2', 'd2:6 bb2:2 a2:8'] as const;
