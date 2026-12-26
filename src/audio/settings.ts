/** Preferenze di chi gioca, separate dalla partita: valgono anche ricominciando. */
export interface AudioSettings { /** Da 0 a 100. */ music: number; sounds: number; muted: boolean }
export const LEVELS = [0, 25, 50, 75, 100] as const;
export const DEFAULTS: AudioSettings = { music: 75, sounds: 75, muted: false };
const KEY = 'rovoscuro.audio';

const level = (value: unknown, or: number): number => (typeof value === 'number' && value >= 0 && value <= 100 ? value : or);
export function decodeSettings(text: string | null): AudioSettings {
  try {
    const data = JSON.parse(text ?? '{}') as Partial<Record<keyof AudioSettings, unknown>> | null;
    return { music: level(data?.music, DEFAULTS.music), sounds: level(data?.sounds, DEFAULTS.sounds), muted: data?.muted === true };
  } catch { return { ...DEFAULTS }; }
}
export function readSettings(): AudioSettings { try { return decodeSettings(localStorage.getItem(KEY)); } catch { return { ...DEFAULTS }; } }
export function writeSettings(settings: AudioSettings): void { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* Senza spazio valgono finché la pagina è aperta. */ } }
