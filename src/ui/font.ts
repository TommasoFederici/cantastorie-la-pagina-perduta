import { DISPLAY_GLYPHS, TEXT_GLYPHS } from './glyphs';

// I caratteri del gioco sono disegnati a pixel in glyphs.ts e qui diventano un vero TrueType, costruito in memoria:
// così il testo resta testo, si seleziona, si legge ad alta voce e va a capo da solo.

/** Pixel di carattere in un corpo: con font-size: 16px un pixel disegnato misura 1px. */
export const EM = 16;
const ASCENT = 13;
const UNIT = 64;

interface Glyph { code: number; rows: string[]; descent: number }

function parse(source: string): Map<string, Glyph> {
  const glyphs = new Map<string, Glyph>();
  for (const line of source.trim().split('\n')) {
    const [char, art, descent] = line.trim().split(' ');
    const rows = art!.split('/').flatMap((row) => { const [cells, times] = row.split('*'); return new Array<string>(Number(times ?? 1)).fill(cells!); });
    // "/" da solo è anche un carattere: la riga comincia comunque con il carattere e uno spazio.
    glyphs.set(char!, { code: char!.codePointAt(0)!, rows, descent: Number(descent ?? 0) });
  }
  // Le accentate italiane si compongono: accento, una riga vuota, lettera.
  for (const [letter, mark, accented] of [['a', '`', 'à'], ['e', '`', 'è'], ['e', '´', 'é'], ['ı', '`', 'ì'], ['o', '`', 'ò'], ['u', '`', 'ù'],
    ['A', '`', 'À'], ['E', '`', 'È'], ['E', '´', 'É'], ['I', '`', 'Ì'], ['O', '`', 'Ò'], ['U', '`', 'Ù']] as const) {
    const base = glyphs.get(letter)!;
    const width = base.rows[0]!.length;
    const bold = glyphs.get('l')!.rows.length > 8;
    const stroke = bold ? ['##..', '.##.'] : ['#.', '.#'];
    const pad = Math.max(0, Math.floor((width - stroke[0]!.length) / 2));
    const rows = stroke.map((row) => ('.'.repeat(pad) + (mark === '`' ? row : [...row].reverse().join(''))).padEnd(width, '.').slice(0, width));
    glyphs.set(accented, { code: accented.codePointAt(0)!, rows: [...rows, '.'.repeat(width), ...base.rows], descent: base.descent });
  }
  glyphs.delete('ı');
  return glyphs;
}

class Bytes {
  readonly data: number[] = [];
  u8(...values: number[]): this { for (const v of values) this.data.push(v & 255); return this; }
  u16(...values: number[]): this { for (const v of values) this.data.push((v >> 8) & 255, v & 255); return this; }
  u32(...values: number[]): this { for (const v of values) this.data.push((v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255); return this; }
  pad(): this { while (this.data.length % 4) this.data.push(0); return this; }
}

/** Rettangoli dei pixel accesi, in unità del carattere: strisce orizzontali più quelle verticali, così non restano fessure. */
function boxes({ rows, descent }: Glyph): [number, number, number, number][] {
  const out: [number, number, number, number][] = [];
  const top = rows.length - descent;
  const width = Math.max(...rows.map((row) => row.length));
  const on = (x: number, y: number) => rows[y]?.[x] === '#';
  for (let y = 0; y < rows.length; y += 1) for (let x = 0; x < width; x += 1) {
    if (!on(x, y)) continue;
    if (!on(x - 1, y)) { let end = x; while (on(end, y)) end += 1; out.push([x, top - y - 1, end, top - y]); }
    if (!on(x, y - 1) && on(x, y + 1)) { let end = y; while (on(x, end)) end += 1; out.push([x, top - end, x + 1, top - y]); }
  }
  return out.map((box) => box.map((v) => v * UNIT) as [number, number, number, number]);
}

function buildFont(family: string, source: string, spaceWidth: number): ArrayBuffer {
  const glyphs = [...parse(source).values(), { code: 32, rows: [], descent: 0 }, { code: 160, rows: [], descent: 0 }].sort((a, b) => a.code - b.code);
  const glyf = new Bytes(); const loca = new Bytes(); const hmtx = new Bytes();
  let maxPoints = 0; let maxContours = 0; let maxAdvance = 0;
  const add = (glyph: Glyph) => {
    loca.u32(glyf.data.length);
    const shape = glyph.rows.length ? boxes(glyph) : [];
    const advance = (glyph.rows.length ? glyph.rows[0]!.length + 1 : spaceWidth) * UNIT;
    const xs = shape.flatMap(([x1, , x2]) => [x1, x2]); const ys = shape.flatMap(([, y1, , y2]) => [y1, y2]);
    maxAdvance = Math.max(maxAdvance, advance);
    hmtx.u16(advance, shape.length ? Math.min(...xs) : 0);
    if (!shape.length) return;
    maxPoints = Math.max(maxPoints, shape.length * 4); maxContours = Math.max(maxContours, shape.length);
    glyf.u16(shape.length, Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys));
    shape.forEach((_, i) => glyf.u16(i * 4 + 3));
    glyf.u16(0);
    for (let i = 0; i < shape.length * 4; i += 1) glyf.u8(1);
    // Ogni rettangolo in senso orario: giù a sinistra, su a sinistra, su a destra, giù a destra.
    const points = shape.flatMap(([x1, y1, x2, y2]) => [[x1, y1], [x1, y2], [x2, y2], [x2, y1]] as const);
    let last = 0; for (const [x] of points) { glyf.u16(x - last); last = x; }
    last = 0; for (const [, y] of points) { glyf.u16(y - last); last = y; }
    glyf.pad();
  };
  add({ code: 0, rows: ['####', '#..#', '#..#', '#..#', '#..#', '#..#', '####'], descent: 0 });
  glyphs.forEach(add);
  loca.u32(glyf.data.length);

  const count = glyphs.length + 1;
  const ascent = ASCENT * UNIT; const descent = (ASCENT - EM) * UNIT;
  const segments = glyphs.length + 1;
  const power = 2 ** Math.floor(Math.log2(segments));
  const cmap = new Bytes().u16(0, 1, 3, 1).u32(12).u16(4, 16 + segments * 8, 0, segments * 2, power * 2, Math.log2(power), (segments - power) * 2);
  cmap.u16(...glyphs.map(({ code }) => code), 0xffff, 0, ...glyphs.map(({ code }) => code), 0xffff);
  cmap.u16(...glyphs.map(({ code }, i) => i + 1 - code), 1, ...new Array<number>(segments).fill(0));

  const names = [[1, family], [2, 'Regular'], [3, family], [4, family], [5, 'Version 1.0'], [6, family]] as const;
  const name = new Bytes().u16(0, names.length, 6 + names.length * 12);
  let offset = 0;
  for (const [id, text] of names) { name.u16(3, 1, 0x409, id, text.length * 2, offset); offset += text.length * 2; }
  for (const [, text] of names) name.u16(...[...text].map((c) => c.charCodeAt(0)));

  const tables: [string, Bytes][] = [
    ['OS/2', new Bytes().u16(3, 6 * UNIT, 400, 5, 0, 512, 512, 0, 128, 512, 512, 0, 384, 64, 256, 0).u8(...new Array<number>(10).fill(0)).u32(0, 0, 0, 0)
      .u8(32, 32, 32, 32).u16(0x40, 32, glyphs.at(-1)!.code, ascent, descent, 0, ascent, -descent).u32(1, 0).u16(5 * UNIT, 7 * UNIT, 0, 32, 1)],
    ['cmap', cmap],
    ['glyf', glyf],
    ['head', new Bytes().u32(0x10000, 0x10000, 0, 0x5f0f3cf5).u16(3, EM * UNIT).u32(0, 0, 0, 0).u16(0, descent, maxAdvance, ascent, 0, 8, 2, 1, 0)],
    ['hhea', new Bytes().u32(0x10000).u16(ascent, descent, 0, maxAdvance, 0, 0, maxAdvance, 1, 0, 0, 0, 0, 0, 0, 0, count)],
    ['hmtx', hmtx],
    ['loca', loca],
    ['maxp', new Bytes().u32(0x10000).u16(count, maxPoints, maxContours, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0)],
    ['name', name],
    ['post', new Bytes().u32(0x30000, 0).u16(-UNIT, UNIT).u32(0, 0, 0, 0, 0)],
  ];
  const checksum = (data: readonly number[]) => { let sum = 0; for (let i = 0; i < data.length; i += 1) sum = (sum + data[i]! * 2 ** (8 * (3 - (i % 4)))) % 2 ** 32; return sum; };
  const file = new Bytes().u32(0x10000).u16(tables.length, 128, 3, tables.length * 16 - 128);
  let at = 12 + tables.length * 16;
  for (const [tag, table] of tables) {
    file.u8(...[...tag].map((c) => c.charCodeAt(0))).u32(checksum(table.data), at, table.data.length);
    at += Math.ceil(table.data.length / 4) * 4;
  }
  for (const [, table] of tables) { for (const byte of table.data) file.data.push(byte); file.pad(); }
  return new Uint8Array(file.data).buffer;
}

/** Se il browser rifiuta i caratteri restano quelli di riserva, scelti in style.css. */
export function installFonts(): void {
  for (const [family, source, space] of [['Rovoscuro Testo', TEXT_GLYPHS, 3], ['Rovoscuro Titoli', DISPLAY_GLYPHS, 4]] as const) {
    const face = new FontFace(family, buildFont(family, source, space));
    document.fonts.add(face);
    void face.load().catch((error: unknown) => console.warn(`Carattere ${family} non caricato`, error));
  }
}
