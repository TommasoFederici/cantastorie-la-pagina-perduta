import type { Cell, TileKind } from '../../core/grid';
import { WORLD } from '../../core/save';
import type { Line } from '../../data/dialogues';
import { GRAVE_REMARKS, luckyRemark, luckyWord, readingRemark, SIGN_REMARKS } from '../../data/reading';
import { BORGIA_GRAVE, EPITAPHS, VILLAGE_MAP } from '../../data/village';
import { TRAIL_SIGNS } from '../../data/trail';
import { ORTICA_MAP, SIGNS } from '../../data/world';
import { spotName } from '../../data/maps';
import type { Interaction, MapContext } from './context';

/** Cose che si guardano e basta. */
function describe(target: Cell, kind: TileKind | undefined, { session, map }: MapContext): readonly Line[] | undefined {
  const spot = spotName(map.id, target);
  const sign = SIGNS[spot] ?? TRAIL_SIGNS[spot];
  const readers = session.party.map(({ id }) => id);
  if (sign) return [['Cartello', sign], ...readingRemark(SIGN_REMARKS, readers, target.x + target.y)];
  switch (kind) {
    case 'cauldron': return [['', 'Bolle. Meglio non chiedere.']];
    case 'vat': return [['', 'Tinta verde, da tuniche. Sul bordo, a gesso: quaranta. Sotto, più grande: DA PAGARE.']];
    case 'planter': return [['', 'Piante carnivore, ben nutrite. Una si lecca un petalo e vi guarda le caviglie.']];
    case 'hoard': return [['', 'Offerte per Bandecus: monete, candelabri, un formaggio con una dedica. Il formaggio è stato assaggiato e respinto.']];
    case 'cloth': return [['', 'Panni stesi. Uno si scosta per farvi passare, poi finge di essere un panno.']];
    case 'mud': return [['', 'Fango secco. Sul muro, il segno dell\'acqua arriva più in alto di Ludo.']];
    case 'doubleGrave': return BORGIA_GRAVE;
    case 'grave': return [['Lapide', EPITAPHS[(target.x * 5 + target.y * 3) % EPITAPHS.length]!], ...readingRemark(GRAVE_REMARKS, readers, target.x + target.y)];
    // Quelli di Nonna Ortica sono pieni, e nessuno osa.
    case 'shelf': return map.id !== ORTICA_MAP ? [['', 'Scaffale vuoto. La polvere, però, è in ordine di altezza.']] : undefined;
    // Nel campo e da Nonna Ortica le casse sono solo arredo.
    case 'crates': return map.id !== ORTICA_MAP && (map.id !== WORLD || target.y < VILLAGE_MAP.length) ? [['', 'Sacchi vuoti e un topo che non intende collaborare.']] : undefined;
    default: return undefined;
  }
}

/** Cartelli e lapidi. Se guida Sigrid, ogni tanto una parola è quella giusta. */
async function readWriting(lines: readonly Line[], context: MapContext): Promise<void> {
  const { session, rng } = context;
  const [[speaker, text]] = lines as [Line];
  const ids = session.party.map(({ id }) => id);
  const lucky = ids[0] === 'sigrid' && rng() >= 0.95 ? luckyWord(text, rng()) : undefined;
  if (!lucky) { await context.talk(lines); return; }
  await context.showRoll({ die: 20, bonus: 0, target: 0, success: true }, 'Sigrid si concentra.');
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
