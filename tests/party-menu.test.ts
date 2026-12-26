import { describe, expect, it, vi } from 'vitest';
import { WORLD } from '../src/core/save';
import { createSession, freeCaptive, lead, regroup, type Session } from '../src/core/session';
import type { HeroId } from '../src/data/heroes';
import { mapById } from '../src/data/maps';
import { SUIT } from '../src/data/outfits';
import { START } from '../src/data/world';
import type { MapContext } from '../src/scenes/map/context';
import { partyMenu } from '../src/scenes/map/partyMenu';
import type { Option } from '../src/ui/battleUi';

function full(): Session {
  const session = createSession('esau');
  for (const id of [...session.captives]) freeCaptive(session, id);
  return session;
}
/** Apre il menu e sceglie le voci per nome; finite quelle, torna sempre indietro. Rende ciò che si è visto. */
async function open(session: Session, ...picks: string[]) {
  const seen: Option<unknown>[][] = [];
  const shown: (HeroId | undefined)[] = [];
  const context = {
    session, map: mapById(WORLD), members: [{ to: START }], save: vi.fn(() => true), toTitle: vi.fn(), talk: vi.fn(async () => {}),
    showHero: (hero?: { id: HeroId }) => { shown.push(hero?.id); }, setLeader: (id: HeroId) => { lead(session, id); }, regroup: () => { regroup(session); },
    ask: async (options: Option<unknown>[]) => {
      seen.push(options);
      const pick = picks.shift();
      if (pick === undefined || pick === 'Indietro') return undefined;
      const option = options.find(({ label }) => label.startsWith(pick));
      if (!option || option.disabled) throw new Error(`non si può scegliere ${pick}`);
      return option.value;
    },
  };
  const left = await partyMenu(context as unknown as MapContext);
  return { seen, shown, left, context };
}
const labels = (options: Option<unknown>[]) => options.map(({ label }) => label);

describe('menu del gruppo', () => {
  it('ha cinque voci, con capogruppo e sigilli scritti', async () => {
    const session = full();
    session.bosses = { broumotto: 'spared' };
    const { seen, left } = await open(session);
    expect(labels(seen[0]!)).toEqual(['Eroi', 'Zaino', 'Salva', 'Audio', 'Esci']);
    expect(seen[0]![0]!.detail).toBe('In testa: Esau. Sigilli: 1/3.');
    expect(left).toBe(false);
  });
  it('dalla scheda si cambia capogruppo, poi il pulsante si spegne', async () => {
    const session = full();
    const { seen, shown } = await open(session, 'Eroi', 'Ludo', 'Imposta');
    expect(session.party.map(({ id }) => id)).toEqual(['ludo', 'esau', 'sigrid', 'axel']);
    expect(seen[3]![0]!.disabled).toBe('È già in testa.');
    expect(shown.at(-1)).toBeUndefined();
  });
  it('chi è KO ha la scheda ma non i pulsanti', async () => {
    const session = full();
    session.party[1]!.hp = 0;
    const { seen } = await open(session, 'Eroi', 'Sigrid');
    expect(seen[2]!.map(({ disabled }) => disabled)).toEqual(['È KO.', 'È KO.']);
  });
  it('chi fa le veci del capogruppo può prendergli il posto', async () => {
    const session = full();
    session.party[0]!.hp = 0;
    regroup(session);
    await open(session, 'Eroi', 'Sigrid', 'Imposta');
    session.party.forEach((hero) => { hero.hp = hero.maxHp; });
    regroup(session);
    expect(session.party[0]!.id).toBe('sigrid');
  });
  it('un oggetto si usa dallo zaino o dalla scheda', async () => {
    const session = full();
    const [esau, , ludo] = session.party;
    esau!.hp = 1; ludo!.hp = 1;
    await open(session, 'Zaino', 'Infuso', 'Ludo');
    await open(session, 'Eroi', 'Esau', 'Usa', 'Infuso');
    expect([esau!.hp, ludo!.hp, session.bag.items.infuso]).toEqual([16, 16, 0]);
  });
  it('i sali rialzano chi è KO, dallo zaino o dalla scheda, e il capogruppo torna in testa', async () => {
    const session = full();
    session.bag.items.sali = 2; session.bag.items.petardo = 1;
    expect((await open(session, 'Zaino')).seen[1]!.slice(2).map(({ disabled }) => disabled)).toEqual(['Nessuno è KO.', 'Si lancia in battaglia.']);
    session.party[0]!.hp = 0; session.party[2]!.hp = 0;
    regroup(session);
    const { seen } = await open(session, 'Zaino', 'Sali', 'Esau');
    expect(Object.fromEntries(seen[2]!.map(({ label, disabled }) => [label, disabled]))).toEqual({ Sigrid: 'È in piedi.', Axel: 'È in piedi.', Esau: undefined, Ludo: undefined });
    expect(session.party[0]).toMatchObject({ id: 'esau', hp: Math.floor(session.party[0]!.maxHp / 3) });
    await open(session, 'Eroi', 'Ludo', 'Usa', 'Sali');
    expect(session.party.every(({ hp }) => hp > 0)).toBe(true);
    expect(session.bag.items.sali).toBe(0);
  });
  it('lo zaino mostra anche ciò che si tiene, ma non lo usa', async () => {
    const session = full();
    session.ledger = true;
    session.opened.add('ultima-pagina').add('anello-scarico');
    session.bag.brews = { fumo: 1 };
    const { seen } = await open(session, 'Zaino');
    expect(labels(seen[1]!).slice(2)).toEqual(['Fumo in Bottiglia ×1', 'Registro delle offerte', 'L\'ultima pagina', 'Anello scarico']);
    expect(seen[1]!.slice(2).every(({ disabled }) => disabled)).toBe(true);
  });
  it('la tutina è solo nella scheda di Esau, una volta trovata', async () => {
    const session = full();
    session.looted.add(SUIT.crate);
    expect(labels((await open(session, 'Eroi', 'Esau')).seen[2]!)).toContain('Vesti la tutina');
    expect(labels((await open(session, 'Eroi', 'Ludo')).seen[2]!)).not.toContain('Vesti la tutina');
  });
  it('uscire chiede conferma', async () => {
    const stay = await open(full(), 'Esci', 'No');
    expect([stay.left, stay.context.toTitle.mock.calls.length]).toEqual([false, 0]);
    const leave = await open(full(), 'Esci', 'Sì');
    expect([leave.left, leave.context.toTitle.mock.calls.length]).toEqual([true, 1]);
  });
});
