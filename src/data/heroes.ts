export type HeroId = 'esau' | 'sigrid' | 'ludo' | 'axel';

export interface Hero { id: HeroId; name: string; role: string; line: string }

export const HEROES: readonly Hero[] = [
  { id: 'esau', name: 'Esau', role: 'Tiefling warlock', line: 'La voce è ancora con me?' },
  { id: 'sigrid', name: 'Sigrid', role: 'Barbara', line: 'Non mi serve aiuto. A voi invece...' },
  { id: 'ludo', name: 'Ludo', role: 'Gnomo ladro', line: 'Hai detto qualcosa?' },
  { id: 'axel', name: 'Axel', role: 'Stregone draconico', line: 'Se solo Graele mi vedesse combattere.' },
];
