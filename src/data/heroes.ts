export type HeroId = 'esau' | 'sigrid' | 'ludo' | 'axel';

export interface Hero { id: HeroId; name: string; role: string; line: string }

export const HEROES: readonly Hero[] = [
  { id: 'esau', name: 'Esau', role: 'Tiefling warlock', line: 'Il ponte ha trentadue assi. Ne mancano sei.' },
  { id: 'sigrid', name: 'Sigrid', role: 'Barbara', line: 'Non mi serve aiuto. Voi, invece...' },
  { id: 'ludo', name: 'Ludo', role: 'Gnomo ladro', line: 'Andiamo. Axel, non salutare nessuno.' },
  { id: 'axel', name: 'Axel', role: 'Stregone draconico', line: 'È un onore. Mettiamoci in marcia.' },
];
