import type { HeroId } from './heroes';

export type Line = readonly [speaker: string, text: string];

/** Dialoghi approvati in docs/12-dialoghi.md: RESCUES[prigioniero][salvatore]. */
export const RESCUES: Record<HeroId, Partial<Record<HeroId, readonly Line[]>>> = {
  axel: {
    esau: [
      ['Axel', 'Esau, amico mio, ti sono debitore.'],
      ['Esau', 'Non mi devi niente. La serratura era difettosa.'],
      ['Axel', 'Allora ringrazio te e la serratura. Andiamo, gli altri ci aspettano.'],
    ],
    sigrid: [
      ['Axel', 'Sigrid! Ti ringrazio di cuore.'],
      ['Sigrid', 'Ringraziami camminando.'],
      ['Axel', 'Con piacere. Fai strada.'],
    ],
    ludo: [
      ['Axel', 'Ludo, sei stato bravissimo!'],
      ['Ludo', 'Grazie, me lo dice sempre anche Graele!'],
      ['Axel', 'Cosa? Come? Smettila!'],
    ],
  },
  esau: {
    axel: [
      ['Axel', 'Esau! Stai bene? Posso aiutarti ad alzarti?'],
      ['Esau', 'Sì alla prima. No alla seconda, ma grazie di averlo chiesto.'],
      ['Esau', 'Le guardie cambiano ogni quaranta minuti. Ne restano undici.'],
    ],
    sigrid: [
      ['Sigrid', 'Pensavi che ti avremmo lasciato qui?'],
      ['Esau', 'No. Ho calcolato che saresti arrivata prima di sera. È quasi sera.'],
      ['Sigrid', '...È un complimento?'],
      ['Esau', 'È un orario. Però sono contento.'],
    ],
    ludo: [
      ['Ludo', 'Andiamo.'],
      ['Esau', 'Sì. Hanno preso il mio teschio. È il terzo in ordine di importanza, ma il primo per maledizioni.'],
      ['Ludo', 'Lo troviamo.'],
      ['Esau', 'Bene. Mi piace quando le frasi sono corte.'],
    ],
  },
  sigrid: {
    axel: [
      ['Axel', 'Sigrid, sono lieto di trovarti illesa.'],
      ['Sigrid', 'Mi stavo per liberare da sola.'],
      ['Axel', 'Non ne dubito. Ho solo anticipato l\'inevitabile.'],
    ],
    esau: [
      ['Sigrid', 'Mi stavo per liberare da sola.'],
      ['Esau', 'La corda ha quattro nodi. Ne avevi sciolto mezzo.'],
      ['Sigrid', 'Era il mezzo più difficile.'],
      ['Esau', 'Questo è possibile.'],
    ],
    ludo: [
      ['Sigrid', 'Mi stavo per liberare da sola.'],
      ['Ludo', 'Vedo. Torno più tardi?'],
      ['Sigrid', '...Slegami.'],
      ['Ludo', 'Si dice per favore.'],
    ],
  },
  ludo: {
    axel: [
      ['Axel', 'Ludo! Che gioia rivederti sano e salvo.'],
      ['Ludo', 'Grazie.'],
      ['Axel', 'Tutto qui?'],
      ['Ludo', 'Grazie mille?'],
    ],
    esau: [
      ['Ludo', 'Grazie.'],
      ['Esau', 'Prego. Sei rimasto zitto per tutta la prigionia?'],
      ['Ludo', 'Sì.'],
      ['Esau', 'Strategia efficace. Il predicatore ne è molto offeso.'],
    ],
    sigrid: [
      ['Sigrid', 'Farti catturare. Tu, che sei sempre nascosto.'],
      ['Ludo', 'Capita. Grazie.'],
      ['Sigrid', 'Io mi sarei liberata da sola.'],
      ['Ludo', 'Certo.'],
    ],
  },
};
