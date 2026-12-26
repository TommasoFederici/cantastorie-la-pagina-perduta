import { describe, expect, it } from 'vitest';
import { eventJingle, eventSounds, fallen, fightTrack, lineSound, stepSound, trackAt } from '../src/audio/cues';
import { MOVE_SOUNDS, PLACE_TRACKS, SOUNDS, type SoundId } from '../src/audio/ids';
import { SOUND_BANK } from '../src/audio/library';
import { lengthOf, parse, pitch, stepSeconds, type Track } from '../src/audio/score';
import { decodeSettings, DEFAULTS } from '../src/audio/settings';
import { MOVE_CUES } from '../src/audio/sounds/moves';
import { RATE, renderSound, renderTrack } from '../src/audio/synth';
import { Battle, type BattleEvent } from '../src/core/battle';
import { gainXp } from '../src/core/heroState';
import { createRng } from '../src/core/rng';
import { WORLD } from '../src/core/save';
import { createSession, freeCaptive } from '../src/core/session';
import { Skirmish } from '../src/core/skirmish';
import { BOSS_IDS, BOSSES } from '../src/data/bosses';
import { createFoe } from '../src/data/creatures';
import { GROUPS } from '../src/data/gangs';
import { ZONES } from '../src/data/zones';
import { MOVE_FX } from '../src/fx';

const peak = (samples: Float32Array): number => samples.reduce((top, v) => Math.max(top, Math.abs(v)), 0);
const clean = (samples: Float32Array): boolean => samples.every(Number.isFinite);

describe('notazione', () => {
  it('legge note, accordi, legature, pause e accenti', () => {
    expect(pitch('a4')).toBe(69);
    expect(pitch('bb3')).toBe(pitch('a#3'));
    expect(parse({ wave: 'pluck', notes: 'a4:4 - c5+e5!:8 | r:12 g4:4' }, 16)).toEqual({ length: 32, notes: [
      { at: 0, length: 8, pitches: [69], force: 1 }, { at: 8, length: 8, pitches: [72, 76], force: 1.3 }, { at: 28, length: 4, pitches: [67], force: 1 },
    ] });
  });
  it('rifiuta battute della durata sbagliata, note inventate e voci che non finiscono insieme', () => {
    expect(() => parse({ wave: 'pluck', notes: 'a4:4 | a4:16' }, 16)).toThrow('Battuta 0');
    expect(() => parse({ wave: 'pluck', notes: 'x4:16' }, 16)).toThrow('Nota sconosciuta');
    expect(() => parse({ wave: 'drums', notes: 'a4:16' }, 16)).toThrow('tamburo');
    expect(() => lengthOf({ bpm: 100, bar: 4, voices: [{ wave: 'sine', gain: 1, notes: 'a4:4' }, { wave: 'sine', gain: 1, notes: 'a4:4 | a4' }] })).toThrow('durano');
  });
  it('un ciclo dura quanto le sue battute, una fanfara ha la coda', () => {
    const track: Track = { bpm: 150, bar: 16, loopFrom: 1, voices: [{ wave: 'pluck', gain: 1, notes: 'a4:16 | c5:16' }] };
    const { left, loop } = renderTrack(track);
    expect(left.length).toBe(Math.round(32 * stepSeconds(150) * RATE));
    expect(loop!.start).toBeCloseTo(1.6);
    expect(renderTrack({ ...track, once: true }).loop).toBeUndefined();
  });
});

describe('effetti', () => {
  it.each([...SOUNDS, ...MOVE_SOUNDS] as SoundId[])('%s esiste e non supera il suo volume', (id) => {
    const sound = SOUND_BANK[id];
    expect(sound).toBeDefined();
    const samples = renderSound(sound);
    expect(clean(samples)).toBe(true);
    expect(peak(samples)).toBeCloseTo(sound.gain, 2);
    expect(sound.gain).toBeLessThanOrEqual(0.7);
  });
  it('ogni mossa animata ha i suoi suoni', () => {
    expect(Object.keys(MOVE_CUES).sort()).toEqual(Object.keys(MOVE_FX).sort());
    for (const cues of Object.values(MOVE_CUES)) { expect(cues.length).toBeGreaterThan(0); for (const [ms, sound] of cues) { expect(ms).toBeGreaterThanOrEqual(0); expect(SOUND_BANK[sound]).toBeDefined(); } }
  });
});

describe('cosa si sente', () => {
  it('ogni zona ha un brano', () => {
    for (const { map = WORLD, area: [x, y] } of ZONES) expect(PLACE_TRACKS).toContain(trackAt(map, { x, y }));
    expect(trackAt('casa-libri', { x: 1, y: 1 })).toBe('interno');
    expect(trackAt('ortica', { x: 1, y: 1 })).toBe('ortica');
    expect(trackAt('caverna', { x: 1, y: 1 })).toBe('caverna');
  });
  it('ogni scontro di gruppo ha il suo', () => {
    expect(Object.entries(GROUPS).map(([id, { led }]) => [id, fightTrack(id, led)])).toEqual(Object.keys(GROUPS).map((id) => [id, id === 'bandecus' ? 'bandecus' : /^go/.test(id) ? 'goblin' : 'capo']));
    expect(fightTrack('ragno', false)).toBe('duello');
  });
  it('i passi seguono il pavimento', () => {
    expect([stepSound('path'), stepSound('bridge'), stepSound('floor', 'stone'), stepSound('floor', 'wood'), stepSound('cave', 'cave')]).toEqual(['passo', 'passo-legno', 'passo-pietra', 'passo-legno', 'passo-pietra']);
  });
  it('le righe di servizio suonano, le battute no', () => {
    expect(lineSound(['', 'Ottieni: 12 monete.'])).toBe('monete');
    expect(lineSound(['', 'Ottieni la chiave: Casa dei libri.'])).toBe('oggetto');
    expect(lineSound(['', 'Esau perde 3 PF.'])).toBe('colpo');
    expect(lineSound(['', 'Esau si graffia: 1 PF.'])).toBe('colpo');
    expect(lineSound(['', 'Il gruppo recupera i PF e smaltisce la Fatica. Partita salvata.'])).toBe('salvato');
    expect(lineSound(['Esau', 'Ottieni: 12 monete.'])).toBeUndefined();
    for (const id of BOSS_IDS) expect(lineSound(['', `Ottieni: ${BOSSES[id].seal}!`])).toBeUndefined();
  });
  it('riconosce la crescita dal testo vero', () => {
    const { party } = createSession('esau');
    const [text] = gainXp(party, 10000);
    expect(eventJingle({ type: 'text', text: text!, view: undefined as never })).toBe('livello');
  });
  /** Gioca con la prima mossa finché dura, e raccoglie ciò che si sente. */
  const listen = (act: () => BattleEvent[], first: BattleEvent['view'], over: () => boolean) => {
    const heard = new Set<SoundId>(); let before = first; let last = first;
    for (let i = 0; i < 400 && !over(); i += 1) for (const event of act()) { for (const sound of eventSounds(event, before)) heard.add(sound); before = last = event.view; }
    return { heard, last };
  };
  it('in un duello si sentono colpi e cadute, fino alla fine', () => {
    const session = createSession('sigrid');
    const battle = new Battle(session.party, createFoe('spinello', 1), session.bag, createRng(5), 0);
    const { heard, last } = listen(() => battle.act({ type: 'move', index: 0 }), battle.view(), () => battle.phase !== 'choose');
    expect(heard).toContain('colpo');
    expect(['won', 'lost']).toContain(battle.phase);
    expect(fallen(last, battle.phase === 'won' ? 'enemy' : 'hero')).toBe(true);
  });
  it('in gruppo si sente anche chi non duella', () => {
    const session = createSession('esau');
    for (const id of [...session.captives]) freeCaptive(session, id);
    const group = GROUPS.broumotto;
    const battle = new Skirmish(session.party, group.foes(10), session.bag, createRng(3), 0, group);
    const first = battle.view(); battle.start();
    const { heard } = listen(() => battle.actInGroup({ type: 'guard' }), first, () => battle.phase !== 'choose');
    expect(heard).toContain('guardia');
    expect(heard).toContain('ko');
  });
  it('le preferenze rovinate tornano quelle di partenza', () => {
    expect(decodeSettings(null)).toEqual(DEFAULTS);
    expect(decodeSettings('{')).toEqual(DEFAULTS);
    expect(decodeSettings('null')).toEqual(DEFAULTS);
    expect(decodeSettings('{"music":0,"sounds":900,"muted":true}')).toEqual({ music: 0, sounds: DEFAULTS.sounds, muted: true });
  });
});
