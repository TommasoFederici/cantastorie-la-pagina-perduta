import type { Interior } from './interior';

// La torre di Bandecus: due ali coltivate e, in fondo, la tana. Muri V, lastre :, aiuole P, offerte m, Bandecus B.
// Le ali comunicano sia con la tana sia con l'atrio: si gira in tondo.
const rows = [
  'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
  'Vb:""""""::Vmm::mmmm::mmV::"""""""bV',
  'V::""""""::V::::BBBB::::V::""""""::V',
  'V""""::""""V::::BBBB::::V""""::""""V',
  'V""""::""""VF::::::::::FV""::::""""V',
  'VPPPP::PPPPV::::::::::::VPPPP::PPPPV',
  'V::::::::::::::::::::::::::::::::::V',
  'V::::::::::::::::::::::::::::::::::V',
  'V"""::::"""VPP::::::::PPV""::::""""V',
  'VPP::""::PPVVVVV::::VVVVVPP::""::PPV',
  'V"::""""::"VF::::::::::FV"::""""::"V',
  'V""::::::::::::::::::::::::::::::""V',
  'VPPPP::""""::PPP::::PPP::""""::PPPPV',
  'V""::::::::V::::::::::::V::::::::""V',
  'V""""::""""V::::::::::::V""""::""""V',
  'VVVVVVVVVVVVVVVVVUVVVVVVVVVVVVVVVVVV',
];
const door = { x: 47, y: 6 };
const exit = { x: 17, y: rows.length - 1 };

export const TOWER: readonly Interior[] = [{
  map: {
    id: 'torre', name: 'Torre di Bandecus', rows, look: { ground: 'stone', cold: true },
    warps: [{ at: exit, to: { map: 'mondo', cell: { x: door.x, y: door.y + 1 }, facing: 'down' } }],
  },
  // Il portone è doppio.
  door, alsoDoor: { x: 48, y: 6 }, needs: 'ultima-pagina',
  entry: { x: exit.x, y: exit.y - 1 }, exit,
  spots: { '1,1': '34,2', '34,1': '61,2' },
  people: {},
}];
