import { toCode } from '../core/saveCode';
import type { SavedGame } from '../core/save';
import { HEROES } from '../data/heroes';
import { placeName } from '../data/zones';
import { readCode, readSave, writeSave } from '../storage';
import type { Option } from './battleUi';

type Ask = <T>(options: Option<T>[], canCancel: boolean) => Promise<T | undefined>;

export const CODE_TEXTS = {
  export: 'Copia questo codice. Sull\'altro dispositivo si incolla da Codice, Importa.',
  copied: 'Copiato. Sull\'altro dispositivo si incolla da Codice, Importa.',
  denied: 'Il browser non permette di copiare da qui. Il codice è selezionato: copialo a mano.',
  import: 'Incolla qui il codice, poi scegli Importa.',
  empty: 'Il riquadro è vuoto. Prima incolla il codice.',
  broken: 'Il codice è rovinato o incompleto. Non è cambiato niente.',
  full: 'Il browser non permette di salvare. Non è cambiato niente.',
  done: 'Partita importata.',
} as const;

/** «Ludo, livello 9 · Rovoscuro · 26 dic, 12:30». */
export function summary({ session, map, at, savedAt }: SavedGame): string {
  const leader = session.party[0]!;
  const when = new Date(savedAt).toLocaleString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  return `${HEROES.find(({ id }) => id === leader.id)!.name}, livello ${leader.level} · ${placeName(map, at)} · ${when}`;
}

/** Il foglio con il riquadro del testo, sopra al menu. */
export interface CodePanel {
  readonly text: string;
  say(message: string): void;
  /** Falso se gli appunti sono negati: allora il testo resta selezionato. */
  copy(): Promise<boolean>;
  close(): void;
}

/** Con `code` si legge soltanto, senza si scrive. */
export function openPanel(message: string, code?: string): CodePanel {
  const menu = document.querySelector<HTMLElement>('#menu')!;
  const root = document.createElement('div');
  root.id = 'code';
  const note = document.createElement('p');
  note.setAttribute('role', 'status');
  note.textContent = message;
  const field = document.createElement('textarea');
  Object.assign(field, { rows: 3, value: code ?? '', readOnly: code !== undefined, spellcheck: false, autocapitalize: 'off', autocomplete: 'off' });
  field.setAttribute('autocorrect', 'off');
  field.setAttribute('aria-label', 'Codice della partita');
  // Mentre si scrive i tasti non comandano il gioco, M compreso. Invio ed Esc riportano al menu.
  field.addEventListener('keydown', (event) => {
    event.stopPropagation();
    if (event.key !== 'Escape' && (event.key !== 'Enter' || event.isComposing)) return;
    event.preventDefault();
    field.blur();
  });
  // Altrove il menu del tasto destro è spento: qui serve per incollare.
  field.addEventListener('contextmenu', (event) => event.stopPropagation());
  if (code !== undefined) field.addEventListener('focus', () => field.select());
  root.append(note, field);
  menu.before(root);
  // Il foglio finisce dove comincia il menu, che cambia altezza con le voci e con lo schermo.
  const room = new ResizeObserver(() => root.style.setProperty('--menu', `${menu.offsetHeight}px`));
  room.observe(menu);
  // Con il dito no: si aprirebbe subito la tastiera, che copre il menu.
  if (code === undefined && window.matchMedia('(pointer: fine)').matches) field.focus();
  return {
    get text() { return field.value; },
    say(text) { note.textContent = text; },
    async copy() {
      try { await navigator.clipboard.writeText(field.value); field.blur(); return true; } catch { /* Negati, o assenti fuori da https. */ }
      field.focus();
      field.setSelectionRange(0, field.value.length);
      let done = false;
      try { done = document.execCommand('copy'); } catch { /* Resta da copiare a mano. */ }
      if (done) field.blur();
      return done;
    },
    close() { room.disconnect(); root.remove(); },
  };
}

async function exportCode(ask: Ask, open: typeof openPanel, game: SavedGame): Promise<void> {
  const panel = open(CODE_TEXTS.export, toCode(game));
  while (await ask([{ label: 'Copia', detail: 'Tutto il codice, in una riga sola.', value: true }], true)) panel.say(await panel.copy() ? CODE_TEXTS.copied : CODE_TEXTS.denied);
  panel.close();
}

async function importCode(ask: Ask, open: typeof openPanel): Promise<boolean> {
  const panel = open(CODE_TEXTS.import);
  try {
    while (await ask([{ label: 'Importa', detail: 'Da tastiera, Invio esce dal riquadro e torna qui.', value: true }], true)) {
      const { text } = panel;
      if (!text.trim()) { panel.say(CODE_TEXTS.empty); continue; }
      const game = readCode(text);
      if (!game) { panel.say(CODE_TEXTS.broken); continue; }
      if (readSave() !== 'none') {
        panel.say(`Nel codice: ${summary(game)}.`);
        const detail = 'La partita salvata qui va persa.';
        const sure = await ask([{ label: 'No, torna indietro', detail: 'La partita salvata resta dov\'è.', value: false }, { label: 'Sì, sostituisci', detail, value: true }], true);
        if (!sure) { panel.say(CODE_TEXTS.import); continue; }
      }
      if (!writeSave(game)) { panel.say(CODE_TEXTS.full); continue; }
      panel.say(CODE_TEXTS.done);
      await ask([{ label: 'Va bene', detail: `${summary(game)}.`, value: true }], false);
      return true;
    }
    return false;
  } finally { panel.close(); }
}

/** Esporta e importa la partita salvata: si apre dal titolo. */
export async function codeMenu(ask: Ask, open = openPanel): Promise<void> {
  for (;;) {
    const save = readSave();
    const chosen = await ask<'export' | 'import'>([
      { label: 'Esporta', detail: 'La partita salvata diventa un codice da copiare.', value: 'export',
        disabled: save === 'none' ? 'Non c\'è nessuna partita salvata.' : save === 'broken' ? 'Il salvataggio è rovinato o di una versione diversa.' : undefined },
      { label: 'Importa', detail: 'Riprende qui una partita di un altro dispositivo.', value: 'import' },
    ], true);
    if (!chosen) return;
    if (chosen === 'export' && typeof save === 'object') await exportCode(ask, open, save);
    if (chosen === 'import' && await importCode(ask, open)) return;
  }
}
