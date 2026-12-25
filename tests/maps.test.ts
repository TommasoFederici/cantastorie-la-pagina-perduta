import { describe, expect, it } from 'vitest';
import { MAPS, spotName } from '../src/data/maps';
import { zoneAt } from '../src/data/zones';
import { checkMaps, warpAt, type MapDef } from '../src/engine/maps';

const outside: MapDef = { id: 'fuori', name: 'Fuori', rows: ['....', '.##.', '....'], warps: [{ at: { x: 0, y: 0 }, to: { map: 'dentro', cell: { x: 1, y: 2 }, facing: 'up' } }] };
const inside: MapDef = { id: 'dentro', name: 'Dentro', rows: ['####', '#__#', '#__#', '#_##'], warps: [{ at: { x: 1, y: 3 }, to: { map: 'fuori', cell: { x: 0, y: 1 }, facing: 'down' } }] };
/** La mappa interna con un passaggio diverso. */
const broken = (warp: Partial<MapDef['warps'][number]>): string[] => checkMaps([outside, { ...inside, warps: [{ ...inside.warps[0]!, ...warp }] }]);
const to = (x: number, y: number, map = 'fuori') => ({ to: { map, cell: { x, y }, facing: 'down' as const } });

describe('mappe e passaggi', () => {
  it('quelle del gioco sono a posto', () => { expect(checkMaps(MAPS)).toEqual([]); });
  it('due mappe collegate bene non danno errori', () => { expect(checkMaps([outside, inside])).toEqual([]); });
  it('trova i passaggi rotti', () => {
    expect(broken(to(9, 9))).toEqual([expect.stringContaining('fuori dalla mappa')]);
    expect(broken(to(1, 1))).toEqual([expect.stringContaining('non è camminabile')]);
    expect(broken(to(0, 0))).toEqual([expect.stringContaining('un altro passaggio')]);
    expect(broken(to(0, 1, 'altrove'))).toEqual([expect.stringContaining('non esiste')]);
    expect(broken({ at: { x: 0, y: 0 } })).toEqual([expect.stringContaining('mettere piede')]);
  });
  it('trova nomi doppi, righe storte e passaggi sovrapposti', () => {
    expect(checkMaps([outside, inside, inside])).toContainEqual(expect.stringContaining('due volte'));
    expect(checkMaps([{ ...outside, rows: ['..', '...'], warps: [] }])).toEqual([expect.stringContaining('larghezza')]);
    expect(checkMaps([outside, { ...inside, warps: [inside.warps[0]!, inside.warps[0]!] }])).toEqual([expect.stringContaining('due passaggi')]);
  });
  it('un passaggio si trova dalla sua casella', () => {
    expect(warpAt(inside, { x: 1, y: 3 })?.to.map).toBe('fuori');
    expect(warpAt(inside, { x: 1, y: 2 })).toBeUndefined();
  });
  it('fuori il nome di una cassa resta la coordinata, dentro dice anche la mappa', () => {
    expect([spotName('mondo', { x: 35, y: 16 }), spotName('prova', { x: 2, y: 3 })]).toEqual(['35,16', 'prova:2,3']);
  });
  it('le zone di fuori non valgono dentro', () => {
    expect(zoneAt({ x: 47, y: 24 })?.id).toBe('piazza');
    expect(zoneAt({ x: 47, y: 24 }, 'prova')).toBeUndefined();
  });
});
