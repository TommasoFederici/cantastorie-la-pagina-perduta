import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TALES, type Variant } from '../src/data/finale';
import { HEROES } from '../src/data/heroes';
import { closing, COMMENTS, OPENING } from '../src/data/tavern';
import { TavernScene } from '../src/scenes/TavernScene';

// La scena vera, con al posto di Phaser, pagina e tasti il minimo che serve a voltare le pagine.
const fake = vi.hoisted(() => ({ calm: false, pressed: new Set<string>(), save: 'none' as unknown, text: undefined as string | undefined }));
vi.mock('phaser', () => ({
  Scene: class {},
  Scenes: { Events: { SHUTDOWN: 'shutdown' } },
  Cameras: { Scene2D: { Events: { FADE_OUT_COMPLETE: 'out', FADE_IN_COMPLETE: 'in' } } },
}));
vi.mock('../src/audio/player', () => ({ audio: { play() {}, music() {}, prepare() {} } }));
vi.mock('../src/fx/entrance', () => ({ plain: () => fake.calm }));
vi.mock('../src/input/controls', () => ({ controls: { flush() {}, take: (action: string) => fake.pressed.delete(action) } }));
vi.mock('../src/storage', () => ({ readSave: () => fake.save }));
vi.mock('../src/ui/dialog', () => ({
  showDialog: (_who: string, text: string) => { fake.text = text; },
  hideDialog: () => { fake.text = undefined; },
}));

const VARIANTS = Object.keys(TALES) as Variant[];
const all = [...OPENING, ...VARIANTS.flatMap((v) => { const { before, gone } = closing(v); return [...before, ...gone]; })];

describe('cornice nella locanda', () => {
  it('ogni esito ha il suo commento, tutti diversi', () => {
    expect(new Set(VARIANTS.map((v) => COMMENTS[v][1])).size).toBe(VARIANTS.length);
    for (const v of VARIANTS) expect(closing(v).before).toContain(COMMENTS[v]);
  });
  it('nessuno dice chi è il Cantastorie, né che i ragazzini somigliano agli eroi', () => {
    for (const [who, text] of all) for (const { name } of HEROES) expect(`${who} ${text}`).not.toContain(name);
  });
  it('l\'inizio non rivela il drago né la pagina', () => {
    for (const [, text] of OPENING) expect(text).not.toMatch(/drago|Bandecus|pagina/i);
  });
  it('alla fine la sedia è vuota: dopo, il Cantastorie non parla più', () => {
    for (const v of VARIANTS) expect(closing(v).gone.some(([who]) => who === 'Cantastorie')).toBe(false);
  });
  it('ci sono le tre immagini', () => {
    const images = Object.keys(import.meta.glob('../src/art/cornice/*.png', { query: '?url' }));
    expect(images.map((path) => path.split('/').pop())).toEqual(['fine.png', 'racconto.png', 'vuota.png']);
  });
});

describe('nero tra il camino e la sedia vuota', () => {
  const { before, gone } = closing('battaglia');
  const camino = before.at(-1)![1];
  const vuota = gone[0]![1];
  const thanks = 'Grazie di aver giocato.';

  /** La scena alla fine del racconto, con una camera che finisce le dissolvenze solo quando lo si dice. */
  const play = () => {
    const waiting = new Map<string, () => void>();
    let running: string | undefined;
    const camera = {
      once(event: string, done: () => void) { waiting.set(event, done); return camera; },
      off(event: string) { waiting.delete(event); return camera; },
      fadeIn() { running = 'in'; }, fadeOut() { running = 'out'; }, resetFX() { running = undefined; },
    };
    const image = { setOrigin: () => image, setTexture: () => image };
    const air = { clear: () => air, fillStyle: () => air, fillRect: () => air };
    const starts: string[] = [];
    const scene = Object.assign(new TavernScene(), {
      textures: { getPixel: () => null },
      scale: { gameSize: { width: 240 }, zoom: 1, setGameSize() {}, setZoom() {} },
      add: { image: () => image, graphics: () => air },
      cameras: { main: camera }, events: { once() {} }, input: { on() {} },
      game: { config: { width: 240, height: 160 } }, scene: { start: (key: string) => starts.push(key) },
    });
    scene.create({ variant: 'battaglia' });
    camera.resetFX();
    const press = (action: string) => { fake.pressed.add(action); scene.update(0); };
    /** Finisce la dissolvenza in corso. */
    const finish = () => {
      const event = running!;
      running = undefined;
      const done = waiting.get(event);
      waiting.delete(event);
      done?.();
    };
    for (let i = 1; i < before.length; i += 1) press('confirm');
    return { press, finish, starts, running: () => running };
  };

  beforeEach(() => { fake.calm = false; fake.save = 'none'; fake.pressed.clear(); });

  it('si spegne senza testo, poi si riaccende con la frase dopo', () => {
    const { press, finish, running } = play();
    expect(fake.text).toBe(camino);
    press('confirm');
    expect(running()).toBe('out');
    expect(fake.text).toBeUndefined();
    finish();
    expect(running()).toBe('in');
    expect(fake.text).toBe(vuota);
  });
  it('premere avanti durante il nero non salta la frase dopo', () => {
    const { press, finish } = play();
    press('confirm');
    press('confirm'); press('cancel');
    finish();
    press('confirm'); press('cancel');
    expect(fake.text).toBe(vuota);
    finish();
    press('confirm');
    expect(fake.text).toContain(thanks);
  });
  it('il tasto Menu porta in fondo, prima, mentre si spegne e mentre si riaccende', () => {
    for (const steps of [0, 1, 2]) {
      const { press, finish, running, starts } = play();
      if (steps > 0) press('confirm');
      if (steps > 1) finish();
      press('menu');
      expect(fake.text).toContain(thanks);
      expect(running()).toBeUndefined();
      press('confirm');
      expect(starts).toEqual(['Title']);
    }
  });
  it('alla fine si promettono altri finali solo se la partita è stata scritta, e non si dice quanti', () => {
    const last = (save: unknown) => { fake.save = save; play().press('menu'); return fake.text!; };
    for (const save of ['none', 'broken', {}]) expect(last(save)).toBe(thanks);
    const text = last({ finished: true });
    expect(text).toMatch(/^Grazie di aver giocato\. .*altri finali\.$/);
    expect(text.length).toBeLessThanOrEqual(150);
    expect(text).not.toMatch(/\d|due|tre|quattro|otto/);
  });
  it('con le animazioni ridotte il cambio è secco', () => {
    fake.calm = true;
    const { press, running } = play();
    press('confirm');
    expect(running()).toBeUndefined();
    expect(fake.text).toBe(vuota);
  });
});
