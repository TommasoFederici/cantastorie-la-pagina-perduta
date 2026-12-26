import type { Cell, TileKind } from '../../core/grid';
import { WORLD } from '../../core/save';
import type { Line } from '../../data/dialogues';
import { GRAVE_REMARKS, luckyRemark, luckyWord, readingRemark, SIGN_REMARKS } from '../../data/reading';
import { borgiaGrave, EPITAPHS, VILLAGE_MAP } from '../../data/village';
import { TRAIL_SIGNS } from '../../data/trail';
import { ORTICA_MAP, SIGNS } from '../../data/world';
import { spotName } from '../../data/maps';
import type { Interaction, MapContext } from './context';

/** Cose che si guardano e basta. */
function describe(target: Cell, kind: TileKind | undefined, { session, map }: MapContext): readonly Line[] | undefined {
  const spot = spotName(map.id, target);
  const sign = SIGNS[spot] ?? TRAIL_SIGNS[spot];
  const up = session.party.filter(({ hp }) => hp > 0);
  const readers = up.map(({ id }) => id);
  if (sign) return [['Cartello', sign], ...readingRemark(SIGN_REMARKS, readers, target.x + target.y)];
  switch (kind) {
    case 'cauldron': return [['Cantastorie', 'Bolliva. Nessuno chiese che cosa.']];
    case 'vat': return [['Cantastorie', 'Era tinta verde, da tuniche. Sul bordo, a gesso: quaranta. Sotto, più grande: DA PAGARE.']];
    case 'planter': return [['Cantastorie', 'Erano piante carnivore, ben nutrite. Una si leccò un petalo e guardò le caviglie dei presenti.']];
    case 'hoard': return [['Cantastorie', 'Erano offerte per Bandecus: monete, candelabri, un formaggio con una dedica. Il formaggio era stato assaggiato e respinto.']];
    case 'cloth': return [['Cantastorie', 'C\'erano dei panni stesi. Uno si scostò per farli passare, poi finse di essere un panno.']];
    case 'mud': return [['Cantastorie', 'C\'era del fango secco. Sul muro, il segno dell\'acqua arrivava più in alto di Ludo.']];
    case 'doubleGrave': return borgiaGrave(session.party[0]!.id, up.map(({ name }) => name));
    case 'grave': return [['Lapide', EPITAPHS[(target.x * 5 + target.y * 3) % EPITAPHS.length]!], ...readingRemark(GRAVE_REMARKS, readers, target.x + target.y)];
    // Quelli di Nonna Ortica sono pieni, e nessuno osa.
    case 'shelf': return map.id !== ORTICA_MAP ? [['Cantastorie', 'Lo scaffale era vuoto. La polvere, però, era in ordine di altezza.']] : undefined;
    // Nel campo e da Nonna Ortica le casse sono solo arredo.
    case 'crates': return map.id !== ORTICA_MAP && (map.id !== WORLD || target.y < VILLAGE_MAP.length) ? [['Cantastorie', 'C\'erano sacchi vuoti e un topo che non intendeva collaborare.']] : undefined;
    default: return undefined;
  }
}

/** Cartelli e lapidi. Se guida Sigrid, ogni tanto una parola è quella giusta. */
async function readWriting(lines: readonly Line[], context: MapContext): Promise<void> {
  const { session, rng } = context;
  const [[speaker, text]] = lines as [Line];
  const ids = session.party.filter(({ hp }) => hp > 0).map(({ id }) => id);
  const lucky = ids[0] === 'sigrid' && rng() >= 0.95 ? luckyWord(text, rng()) : undefined;
  if (!lucky) { await context.talk(lines); return; }
  await context.showRoll({ die: 20, bonus: 0, target: 0, success: true }, ['Cantastorie', 'Sigrid si concentrò.']);
  await context.talk([[`${speaker}, secondo Sigrid`, lucky.text], ...luckyRemark(lucky.word, ids)]);
}

export const LOOK: Interaction = {
  id: 'descrizione',
  matches: (target, kind, context) => !!describe(target, kind, context),
  run: (target, context) => {
    const kind = context.grid.at(target);
    const lines = describe(target, kind, context)!;
    return kind === 'sign' || kind === 'grave' ? readWriting(lines, context) : context.talk(lines);
  },
};
