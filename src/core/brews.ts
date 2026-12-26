/** Pozioni rare: si bevono in battaglia senza spendere il turno, una a testa, e durano fino alla fine. */
export type BrewId = 'potenziante' | 'corteccia' | 'fumo' | 'sorso';
export const BREWS: Record<BrewId, { name: string; note: string; found: string }> = {
  potenziante: { name: 'Pozione Potenziante', note: '+1 a colpire e +2 ai danni per tutta la battaglia.', found: 'C\'era una boccetta che tremava da sola. L\'etichetta diceva «solo adulti convinti».' },
  corteccia: { name: 'Pozione di Corteccia', note: '+2 Difesa per tutta la battaglia.', found: 'C\'era un liquido denso, con dentro un ramoscello. Il ramoscello aveva una foglia nuova.' },
  fumo: { name: 'Fumo in Bottiglia', note: 'Si diventa subito Nascosti.', found: 'C\'era una bottiglia piena di fumo. A guardarla troppo, non la si trovava più.' },
  sorso: { name: 'Ultimo Sorso', note: 'La prima volta che si va KO in questa battaglia si resta a 1 PF.', found: 'C\'era una fiaschetta con un sorso solo. Qualcuno lo aveva lasciato con molta forza di volontà.' },
};
export const BREW_IDS = Object.keys(BREWS) as BrewId[];
export const BREW_BONUS = { potenziante: { aim: 1, power: 2 }, corteccia: 2 } as const;
