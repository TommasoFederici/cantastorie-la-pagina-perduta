import { audio } from '../audio/player';
import { LEVELS } from '../audio/settings';
import type { Option } from './battleUi';

type Ask = <T>(options: Option<T>[], canCancel: boolean) => Promise<T | undefined>;
type Knob = 'music' | 'sounds';
const NAMES: Record<Knob, string> = { music: 'Musica', sounds: 'Effetti' };

/** Volumi e silenzio: si apre dal titolo e dal menu del gruppo. */
export async function audioMenu(ask: Ask): Promise<void> {
  for (;;) {
    const { music, sounds, muted } = audio.options;
    const chosen = await ask<Knob | 'muted'>([
      { label: `Musica: ${music}%`, detail: 'Il volume dei brani.', value: 'music' },
      { label: `Effetti: ${sounds}%`, detail: 'Il volume di passi, dadi e colpi.', value: 'sounds' },
      { label: muted ? 'Riattiva l\'audio' : 'Silenzio', detail: 'Da tastiera basta il tasto M.', value: 'muted' },
    ], true);
    if (!chosen) return;
    if (chosen === 'muted') { audio.set({ muted: !muted }); continue; }
    const level = await ask(LEVELS.map((value): Option<number> => ({ label: `${value}%`, detail: `${NAMES[chosen]}: ora è al ${audio.options[chosen]}%.`, value })), true);
    if (level !== undefined) audio.set({ [chosen]: level });
  }
}
