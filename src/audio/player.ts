import { JINGLES, PLACE_TRACKS, type JingleId, type SoundId, type TrackId } from './ids';
import { SOUND_BANK } from './library';
import { readSettings, writeSettings, type AudioSettings } from './settings';
import { RATE } from './synth';
import type { Reply, Request } from './worker';

/** Secondi per passare da un brano all'altro, e per far tacere la musica sotto a una fanfara. */
const CROSS = 0.7; const DUCK = 0.12; const RETURN = 0.9;
/** Brani in ciclo tenuti in memoria: gli altri si ricalcolano quando servono. */
const KEPT = 4;
/** Lo stesso effetto non si ripete più fitto di così, in secondi. */
const GAP = 0.03;
/** Lo stesso brano con altri strumenti: si passa dall'uno all'altro senza perdere il segno. */
const TWINS: Partial<Record<TrackId, TrackId>> = { locanda: 'scelta', scelta: 'locanda' };
/** Chi accorcia l'attesa con A vede già l'esito: i dadi smettono di rotolare. */
const CUTS: Partial<Record<SoundId, SoundId>> = { 'dado-fermo': 'dado', critico: 'dado', fallimento: 'dado', colpo: 'dadi-danno', 'colpo-critico': 'dadi-danno' };

interface Piece { buffer: AudioBuffer; loop?: { start: number; end: number } | undefined }
interface Playing { id: TrackId; source: AudioBufferSourceNode; gain: GainNode; piece: Piece; since: number }

/**
 * Musica ed effetti. I browser fanno partire l'audio solo dopo un tasto o un tocco: fino ad allora si ricorda solo quale brano servirà.
 * Fuori dal browser, nei test, ogni chiamata non fa nulla.
 */
class Player {
  private settings: AudioSettings = readSettings();
  private context: AudioContext | undefined;
  private worker: Worker | undefined;
  private master!: GainNode; private musicBus!: GainNode; private duck!: GainNode; private soundBus!: GainNode;
  private readonly pieces = new Map<TrackId, Piece>();
  private readonly asked = new Set<TrackId>();
  private readonly sounds = new Map<SoundId, AudioBuffer>();
  private readonly last = new Map<SoundId, number>();
  /** Dadi che stanno rotolando. */
  private readonly rolling = new Map<SoundId, GainNode>();
  /** Dove si era interrotto un brano di luogo: tornando si riprende da lì. */
  private readonly places = new Map<TrackId, number>();
  private wanted: TrackId | undefined;
  private playing: Playing | undefined;
  /** Fanfara chiesta e non ancora pronta, con l'ora della richiesta. */
  private waiting: { id: JingleId; at: number } | undefined;
  private jingling: { source: AudioBufferSourceNode; gain: GainNode } | undefined;

  /** Una volta sola, all'avvio del gioco. */
  attach(): void {
    if (typeof Worker === 'undefined' || typeof AudioContext === 'undefined') return;
    this.worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    this.worker.onmessage = ({ data }: MessageEvent<Reply>) => this.receive(data);
    this.context = new AudioContext();
    const { context } = this;
    const bus = (to: AudioNode) => { const gain = context.createGain(); gain.connect(to); return gain; };
    this.master = bus(context.destination);
    this.duck = bus(this.master);
    this.musicBus = bus(this.duck);
    this.soundBus = bus(this.master);
    this.mix();
    this.worker.postMessage({ sounds: true } satisfies Request);
    for (const id of JINGLES) this.need(id);
    const wake = () => { if (!document.hidden && context.state !== 'running') void context.resume(); };
    for (const type of ['keydown', 'pointerdown', 'pointerup', 'touchend'] as const) window.addEventListener(type, wake, { capture: true });
    document.addEventListener('visibilitychange', () => { if (document.hidden) void context.suspend(); else wake(); });
    window.addEventListener('keydown', ({ code, repeat, ctrlKey, metaKey, altKey }) => { if (code === 'KeyM' && !repeat && !ctrlKey && !metaKey && !altKey) this.set({ muted: !this.settings.muted }); });
  }

  // --- Preferenze ---

  get options(): Readonly<AudioSettings> { return this.settings; }
  set(change: Partial<AudioSettings>): void {
    this.settings = { ...this.settings, ...change };
    writeSettings(this.settings);
    this.mix();
  }
  /** Al quadrato: a metà corsa deve sembrare metà volume. */
  private mix(): void {
    if (!this.context) return;
    const { music, sounds, muted } = this.settings; const now = this.context.currentTime;
    this.master.gain.setTargetAtTime(muted ? 0 : 1, now, 0.02);
    this.musicBus.gain.setTargetAtTime((music / 100) ** 2 * 1.5, now, 0.02);
    this.soundBus.gain.setTargetAtTime((sounds / 100) ** 2 * 1.5, now, 0.02);
  }

  // --- Musica ---

  /** Il brano da sentire adesso; senza, silenzio. Se suona già non riparte. */
  music(id?: TrackId): void {
    if (id === this.wanted) return;
    this.wanted = id;
    this.sync();
  }
  /** Calcola un brano prima che serva. */
  prepare(...ids: readonly TrackId[]): void { for (const id of ids) this.need(id); }

  private need(id: TrackId): Piece | undefined {
    const piece = this.pieces.get(id);
    // Rimesso in fondo: è il più recente.
    if (piece) { this.pieces.delete(id); this.pieces.set(id, piece); }
    else if (this.worker && !this.asked.has(id)) { this.asked.add(id); this.worker.postMessage({ track: id } satisfies Request); }
    return piece;
  }
  private receive(data: Reply): void {
    const context = this.context!;
    if ('sound' in data) {
      const buffer = context.createBuffer(1, data.samples.length, RATE);
      buffer.copyToChannel(data.samples as Float32Array<ArrayBuffer>, 0);
      this.sounds.set(data.sound, buffer);
      return;
    }
    const { left, right, loop } = data.music;
    const buffer = context.createBuffer(2, left.length, RATE);
    buffer.copyToChannel(left as Float32Array<ArrayBuffer>, 0);
    buffer.copyToChannel(right as Float32Array<ArrayBuffer>, 1);
    this.asked.delete(data.track);
    this.pieces.set(data.track, { buffer, loop });
    const loops = [...this.pieces].filter(([id, piece]) => piece.loop && id !== this.wanted && id !== this.playing?.id);
    for (const [id] of loops.slice(0, Math.max(0, loops.length - KEPT + 1))) this.pieces.delete(id);
    this.sync();
    // Arrivata tardi non accompagnerebbe più niente.
    if (this.waiting?.id === data.track) { const { id, at } = this.waiting; this.waiting = undefined; if (context.currentTime - at < 1) this.jingle(id); }
  }

  /** Porta ciò che suona a ciò che si vuole. Se il brano non è pronto, intanto quello di prima svanisce. */
  private sync(): void {
    const { context, playing, wanted } = this;
    if (!context || playing?.id === wanted) return;
    const now = context.currentTime;
    if (playing) {
      const { source, gain, piece, since, id } = playing;
      if ((PLACE_TRACKS as readonly string[]).includes(id) && piece.loop) {
        const { start, end } = piece.loop; const heard = now - since;
        const at = heard < end ? heard : start + ((heard - start) % (end - start));
        this.places.set(id, at);
        if (wanted && TWINS[id] === wanted) this.places.set(wanted, at);
      }
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0, now, CROSS / 4);
      source.stop(now + CROSS * 1.5);
      this.playing = undefined;
    }
    const piece = wanted && this.need(wanted);
    if (!wanted || !piece) return;
    const source = context.createBufferSource(); const gain = context.createGain();
    source.buffer = piece.buffer;
    if (piece.loop) { source.loop = true; source.loopStart = piece.loop.start; source.loopEnd = piece.loop.end; }
    source.connect(gain).connect(this.musicBus);
    const from = this.places.get(wanted) ?? 0;
    // Dall'inizio attacca subito; a metà entra piano.
    gain.gain.setValueAtTime(from ? 0 : 1, now);
    if (from) gain.gain.linearRampToValueAtTime(1, now + CROSS);
    source.start(now, from);
    this.playing = { id: wanted, source, gain, piece, since: now - from };
  }

  /** Un brano breve sopra a tutto: la musica tace e poi riprende. Uno nuovo prende il posto di quello in corso. */
  jingle(id: JingleId): void {
    const { context } = this;
    if (!context) return;
    const now = context.currentTime;
    const piece = this.need(id);
    if (!piece) { this.waiting = { id, at: now }; return; }
    if (this.jingling) { const { source, gain } = this.jingling; source.onended = null; gain.gain.setTargetAtTime(0, now, 0.03); source.stop(now + 0.2); }
    const source = context.createBufferSource(); const gain = context.createGain();
    source.buffer = piece.buffer;
    source.connect(gain).connect(this.master);
    gain.gain.value = (this.settings.music / 100) ** 2 * 1.5;
    this.duck.gain.cancelScheduledValues(now);
    this.duck.gain.setTargetAtTime(0, now, DUCK / 3);
    this.jingling = { source, gain };
    source.onended = () => { this.jingling = undefined; this.duck.gain.setTargetAtTime(1, context.currentTime, RETURN / 3); };
    source.start(now);
  }

  // --- Effetti ---

  play(id: SoundId): void {
    const { context } = this;
    // Ad audio ancora chiuso gli effetti si accumulerebbero, per partire tutti insieme.
    if (!context || context.state !== 'running') return;
    const buffer = this.sounds.get(id); const now = context.currentTime;
    if (!buffer || now - (this.last.get(id) ?? -1) < GAP) return;
    this.last.set(id, now);
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = 1 + (Math.random() * 2 - 1) * (SOUND_BANK[id].vary ?? 0);
    const gain = context.createGain();
    source.connect(gain).connect(this.soundBus);
    const cut = CUTS[id];
    if (cut) { this.rolling.get(cut)?.gain.setTargetAtTime(0, now, 0.012); this.rolling.delete(cut); }
    if (id === 'dado' || id === 'dadi-danno') this.rolling.set(id, gain);
    source.start(now);
  }

  /** Per le prove: cosa suona adesso. */
  get now(): { track: TrackId | undefined; wanted: TrackId | undefined; state: AudioContextState | undefined; sounds: number } {
    return { track: this.playing?.id, wanted: this.wanted, state: this.context?.state, sounds: this.sounds.size };
  }
}

export const audio = new Player();
