/** Pozioni rare: si bevono in battaglia senza spendere il turno, una a testa, e durano fino alla fine. */
export type BrewId = 'potenziante' | 'corteccia' | 'fumo' | 'sorso';
export const BREWS: Record<BrewId, { name: string; note: string; found: string }> = {
  potenziante: { name: 'Pozione Potenziante', note: '+1 a colpire e ai danni per tutta la battaglia.', found: 'Una boccetta che trema da sola. L\'etichetta dice «solo adulti convinti».' },
  corteccia: { name: 'Pozione di Corteccia', note: '+2 Difesa per tutta la battaglia.', found: 'Un liquido denso, con dentro un ramoscello. Il ramoscello ha una foglia nuova.' },
  fumo: { name: 'Fumo in Bottiglia', note: 'Si diventa subito Nascosti.', found: 'Una bottiglia piena di fumo. Se la si guarda troppo, non la si trova più.' },
  sorso: { name: 'Ultimo Sorso', note: 'La prima volta che si va KO in questa battaglia si resta a 1 PF.', found: 'Una fiaschetta con un sorso solo. Qualcuno lo ha lasciato con molta forza di volontà.' },
};
export const BREW_IDS = Object.keys(BREWS) as BrewId[];
export const BREW_BONUS = { potenziante: 1, corteccia: 2 } as const;
