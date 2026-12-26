import { describe, expect, it } from 'vitest';
import { restore } from '../src/core/fighter';
import { createSession, freeCaptive, regroup } from '../src/core/session';
import { TRACKS } from '../src/audio/library';
import { lengthOf } from '../src/audio/score';
import { VIGILS } from '../src/data/campfire';
import type { HeroId } from '../src/data/heroes';
import { FIRE } from '../src/scenes/map/camp';
import type { MapContext } from '../src/scenes/map/context';

type Spoken = readonly [string, string];
/** Un falò finto: `steps` dice cosa succede e in che ordine, `choice` chi veglia. */
function camp(size: number, choice?: HeroId) {
  const session = createSession('esau');
  for (const id of session.captives.slice(0, size - 1)) freeCaptive(session, id);
  const steps: string[] = []; const said: Spoken[] = [];
  let dark = false;
  const context = {
    session, map: { id: 'mondo' },
    director: { pause: async () => {}, fadeOut: async () => { dark = true; }, fadeIn: async () => { dark = false; } },
    regroup: () => { regroup(session); },
    restoreAll: () => { steps.push(`ristoro ${dark}`); session.party.forEach(restore); },
    talk: async (lines: readonly Spoken[]) => { for (const line of lines) { said.push(line); steps.push(`${line[0] || 'riga'} ${dark}`); } },
    ask: async (options: { value: HeroId }[]) => {
      steps.push(`scelta ${options.map(({ value }) => value).join()} ${session.party.every(({ hp }) => hp > 0) ? 'in piedi' : 'a terra'} ${dark}`);
      return choice;
    },
  };
  const at = (x: number) => FIRE.run({ x, y: 1 }, context as unknown as MapContext);
  return { session, steps, said, at, dark: () => dark };
}
const NIGHT = ['ristoro true', 'Cantastorie true', 'riga false'];
const ALL = 'esau,ludo,sigrid,axel'.split(',').sort();

describe('riposo al falò', () => {
  it('si dorme a schermo nero, e i PF tornano prima che torni la luce', async () => {
    const { at, steps, dark } = camp(1);
    await at(1);
    expect(steps).toEqual(['Cantastorie false', ...NIGHT]);
    expect(dark()).toBe(false);
  });
  it('la veglia e la sua scena vengono prima del riposo, e il vantaggio resta', async () => {
    const { at, steps, said, session } = camp(4, 'ludo');
    session.party[1]!.hp = 3; session.party[1]!.fatigue = 4;
    await at(1);
    expect(steps[1]).toMatch(/^scelta .* false$/);
    expect(steps.slice(-3)).toEqual(NIGHT);
    expect(said.slice(1, -2)).toEqual([...VIGILS.ludo.lines, ['', VIGILS.ludo.boon]]);
    expect(session.boon).toBe('ludo');
    expect(session.party.every(({ hp, maxHp, fatigue }) => hp === maxHp && !fatigue)).toBe(true);
  });
  it('chi è a terra si rialza prima della veglia, anche se guidava, e solo allora lo si racconta', async () => {
    const { at, steps, said, session } = camp(4, 'esau');
    session.party[0]!.hp = 0; regroup(session);
    expect(session.party[0]!.id).not.toBe('esau');
    await at(1);
    expect(steps.slice(0, 3)).toEqual(['Cantastorie false', 'Cantastorie false', expect.stringMatching(/in piedi false$/)]);
    expect(said[1]![1]).toContain('si rialzò');
    expect(session.party[0]!.id).toBe('esau');
    expect(session.line).toBeUndefined();
    const healthy = camp(4, 'esau');
    await healthy.at(1);
    expect(healthy.said.some(([, text]) => text.includes('si rialzò'))).toBe(false);
  });
  it('chi è a terra si rialza anche senza una veglia da scegliere', async () => {
    const { at, steps, session } = camp(2);
    session.party[1]!.hp = 0;
    await at(1);
    expect(steps).toEqual(['Cantastorie false', 'Cantastorie false', ...NIGHT]);
    expect(session.party[1]!.hp).toBe(session.party[1]!.maxHp);
  });
  it('chi non sceglie nessuna veglia si riposa lo stesso, e può sceglierla la volta dopo', async () => {
    const { at, steps, session } = camp(4);
    await at(1); await at(1);
    const once = ['Cantastorie false', expect.stringMatching(/^scelta/), ...NIGHT];
    expect(steps).toEqual([...once, ...once]);
    expect([session.boon, session.opened.size]).toEqual([undefined, 0]);
  });
  it('allo stesso falò, con un vantaggio in tasca o a veglie finite non si sceglie più, ma si riposa sempre', async () => {
    const { at, steps, session } = camp(4, 'axel');
    await at(1);
    const quiet = async (x: number) => { steps.length = 0; await at(x); expect(steps).toEqual(['Cantastorie false', ...NIGHT]); };
    await quiet(2);
    delete session.boon;
    await quiet(1);
    for (const { id } of session.party) session.opened.add(`veglia-${id}`);
    await quiet(3);
  });
  it('a ogni falò si offre solo chi non ha ancora vegliato', async () => {
    const { at, steps, session } = camp(4, 'axel');
    await at(1); delete session.boon; await at(2);
    const offered = steps.filter((step) => step.startsWith('scelta')).map((step) => step.split(' ')[1]!.split(',').sort());
    expect(offered).toEqual([ALL, ALL.filter((id) => id !== 'axel')]);
  });
});

describe('dalla locanda alla scelta dell\'eroe', () => {
  it('i due brani vanno di pari passo: si cambia a metà senza perdere il segno', () => {
    const { locanda, scelta } = TRACKS;
    expect([scelta.bpm, scelta.bar, lengthOf(scelta)]).toEqual([locanda.bpm, locanda.bar, lengthOf(locanda)]);
  });
});
