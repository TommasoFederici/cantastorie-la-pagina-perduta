import type { Cell } from '../core/grid';
import type { BossFate } from './bosses';
import type { Line } from './dialogues';

// I tre novizi di Broumotto. Si allenano camminando per la caserma e non sfidano nessuno.

export interface Trainee {
  id: string;
  /** Il giro, una casella alla volta; finito, ricomincia. Non passa mai dalla corsia davanti alla porta. */
  round: readonly Cell[];
  /** Prima dello scontro con Broumotto, e dopo, secondo la sua sorte. */
  lines: Record<'training' | BossFate, readonly Line[]>;
}
const path = (...cells: [number, number][]): Cell[] => cells.map(([x, y]) => ({ x, y }));
const says = (who: string, training: string, spared: string, banished: string): Trainee['lines'] => ({ training: [[who, training]], spared: [[who, spared]], banished: [[who, banished]] });

export const BARRACKS = 'caserma';
export const TRAINEES: readonly Trainee[] = [
  // Tra le brande e la corsia.
  { id: 'primo-novizio', round: path([4, 4], [5, 4], [5, 5], [5, 6], [4, 6], [4, 5]),
    lines: says('Primo Novizio', 'Destro, sinistro, destro. Poi c\'è un altro destro, e lì mi perdo.',
      'Adesso siamo la guardia del villaggio. Mia madre non lo deve sapere.', 'L\'ultimo ordine era «fermi». Nessuno ha detto fino a quando.') },
  // Attorno a un manichino.
  { id: 'secondo-novizio', round: path([8, 4], [9, 4], [10, 4], [10, 5], [10, 6], [9, 6], [8, 6], [8, 5]),
    lines: says('Secondo Novizio', 'Il manichino mi ha battuto due volte. Oggi mi sembra stanco.',
      'Ho parato! Cioè, il falcetto era lì, e il colpo è arrivato.', 'Il manichino chiede quando torna il sergente. Non so cosa dirgli.') },
  // Avanti e indietro lungo la parete in fondo.
  { id: 'terzo-novizio', round: path([11, 2], [10, 2], [9, 2], [8, 2], [9, 2], [10, 2]),
    lines: says('Terzo Novizio', 'Non posso parlare, sono in marcia. Da martedì.',
      'Il sergente dice che miglioro. Prima diceva solo «no».', 'Abbiamo provato a darci gli ordini da soli. Ha vinto «riposo».') },
];
