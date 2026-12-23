import type * as Phaser from 'phaser';
import type { Grid, TileKind } from '../core/grid';
import type { HeroId } from '../data/heroes';
import { addTexture, INK, noise, Pix, type Ramp } from './pixels';

export const TILE = 16;
const WOOD: Ramp = ['#4b3340', '#80594a', '#a87c5e'];
const CANDLE = '#f2a541';

/** Rumore morbido: macchie larghe circa `size` pixel. */
function blotch(x: number, y: number, size: number, salt: number): number {
  const gx = Math.floor(x / size); const gy = Math.floor(y / size);
  const fx = x / size - gx; const fy = y / size - gy;
  const u = fx * fx * (3 - 2 * fx); const v = fy * fy * (3 - 2 * fy);
  const top = noise(gx, gy, salt) * (1 - u) + noise(gx + 1, gy, salt) * u;
  const low = noise(gx, gy + 1, salt) * (1 - u) + noise(gx + 1, gy + 1, salt) * u;
  return top * (1 - v) + low * v;
}
const mixes = new Map<string, string>();
/** Porta un colore verso un altro: serve per ombre e aloni piatti. */
function mix(from: string, to: string, t: number): string {
  const key = from + to + t;
  let out = mixes.get(key);
  if (!out) {
    const channel = (c: string, i: number) => parseInt(c.slice(i, i + 2), 16);
    out = `#${[1, 3, 5].map((i) => Math.round(channel(from, i) * (1 - t) + channel(to, i) * t).toString(16).padStart(2, '0')).join('')}`;
    mixes.set(key, out);
  }
  return out;
}
function tint(p: Pix, to: string, t: number, cx: number, cy: number, rx: number, ry: number, inside: (x: number, y: number) => boolean = () => true): void {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y += 1) for (let x = Math.floor(cx - rx); x <= cx + rx; x += 1) {
    const c = p.get(x, y);
    if (c && ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 && inside(x, y)) p.dot(mix(c, to, t), x, y);
  }
}
/** Pietre irregolari: distanza dal bordo tra due pietre e identità della più vicina. */
function stones(x: number, y: number, size: number, salt: number): { edge: number; id: number; dy: number } {
  const gx = Math.floor(x / size); const gy = Math.floor(y / size);
  let first = 99; let second = 99; let id = 0; let dy = 0;
  for (let j = -1; j <= 1; j += 1) for (let i = -1; i <= 1; i += 1) {
    const sx = (gx + i + 0.15 + noise(gx + i, gy + j, salt) * 0.7) * size; const sy = (gy + j + 0.15 + noise(gx + i, gy + j, salt + 1) * 0.7) * size;
    const d = Math.hypot(x - sx, y - sy);
    if (d < first) { second = first; first = d; id = noise(gx + i, gy + j, salt + 2); dy = y - sy; } else if (d < second) second = d;
  }
  return { edge: second - first, id, dy };
}

const FLOORED: ReadonlySet<TileKind> = new Set(['floor', 'cauldron', 'shelf', 'bed', 'lockedDoor']);
const PATHLIKE: ReadonlySet<TileKind> = new Set(['path', 'bridge', 'bridgeAcross', 'barrier', 'bramble', 'well', 'gate', 'floor', 'planks', 'lockedDoor', 'tile']);
/** Serra Grande: caselle con le piastrelle, e vicini davanti ai quali le piastrelle non si sgretolano. */
const PAVED: ReadonlySet<TileKind> = new Set(['tile', 'planter', 'hoard', 'dragon']);
const TILE_EDGE: ReadonlySet<TileKind> = new Set([...PAVED, 'glass', 'crates', 'path', 'wall']);
const IRON: Ramp = ['#262331', '#4a4350', '#857a80'];
const PANE = { deep: '#2f5a62', mid: '#4f8a8c', light: '#7fb9b0', glare: '#c4e8da', hole: '#151a28' };
const GRASS: ReadonlySet<TileKind> = new Set(['tallGrass']);
const CANAL: ReadonlySet<TileKind> = new Set(['canal', 'bridge', 'bridgeAcross', 'water', 'wheel']);
const WET: ReadonlySet<TileKind> = new Set(['water', 'wheel']);
const EARTH = { dark: '#273a3c', mid: '#304a44', light: '#3b5a4a', tuft: '#4d7050' };

/** Quanto bosco si vede oltre le zone in cui si cammina: poco più di mezzo schermo. */
const FRINGE = 9;
/** Caselle che possono comparire sullo schermo. Le altre sono bosco fitto e non si disegnano. */
export function visibleTiles(grid: Grid): (x: number, y: number) => boolean {
  const seen = new Uint8Array(grid.width * grid.height);
  for (let y = 0; y < grid.height; y += 1) for (let x = 0; x < grid.width; x += 1) {
    if (grid.at({ x, y }) === 'tree') continue;
    for (let b = Math.max(0, y - FRINGE); b <= Math.min(grid.height - 1, y + FRINGE); b += 1) seen.fill(1, b * grid.width + Math.max(0, x - FRINGE), b * grid.width + Math.min(grid.width, x + FRINGE + 1));
  }
  return (x, y) => seen[y * grid.width + x] === 1;
}

/** Disegna tutto il terreno in una sola texture, tenendo conto delle caselle vicine. */
export function drawGround(grid: Grid): Pix {
  const p = new Pix(grid.width * TILE, grid.height * TILE);
  const tiles: { x: number; y: number; kind: TileKind }[] = [];
  const visible = visibleTiles(grid);
  for (let y = 0; y < grid.height; y += 1) for (let x = 0; x < grid.width; x += 1) if (visible(x, y)) tiles.push({ x, y, kind: grid.at({ x, y })! });

  // Stanze: pavimento più ingombri che lo toccano. Dove c'è un letto si vive, altrove è cantina.
  const indoor = new Map<number, { homely: boolean; x1: number; x2: number; y1: number; y2: number }>();
  const id = (x: number, y: number) => y * grid.width + x;
  const isRoom = (x: number, y: number): boolean => {
    const kind = grid.at({ x, y });
    if (!kind) return false;
    if (FLOORED.has(kind)) return true;
    return (kind === 'block' || kind === 'crates') && ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).some(([dx, dy]) => { const k = grid.at({ x: x + dx, y: y + dy }); return k !== undefined && FLOORED.has(k); });
  };
  for (const t of tiles) {
    if (indoor.has(id(t.x, t.y)) || !isRoom(t.x, t.y)) continue;
    const room = { homely: false, x1: t.x, x2: t.x, y1: t.y, y2: t.y };
    const queue = [t as { x: number; y: number }];
    indoor.set(id(t.x, t.y), room);
    for (let cell = queue.pop(); cell; cell = queue.pop()) {
      if (grid.at(cell) === 'bed') room.homely = true;
      room.x1 = Math.min(room.x1, cell.x); room.x2 = Math.max(room.x2, cell.x); room.y1 = Math.min(room.y1, cell.y); room.y2 = Math.max(room.y2, cell.y);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const next = { x: cell.x + dx, y: cell.y + dy };
        if (!indoor.has(id(next.x, next.y)) && isRoom(next.x, next.y)) { indoor.set(id(next.x, next.y), room); queue.push(next); }
      }
    }
  }

  // Il giaciglio di Bandecus: attorno le piastrelle si scuriscono e il miasma filtra dalle crepe.
  const lair = { x1: Infinity, x2: -Infinity, y1: Infinity, y2: -Infinity };
  for (const t of tiles) if (t.kind === 'dragon') { lair.x1 = Math.min(lair.x1, t.x * 16); lair.x2 = Math.max(lair.x2, t.x * 16 + 16); lair.y1 = Math.min(lair.y1, t.y * 16); lair.y2 = Math.max(lair.y2, t.y * 16 + 16); }
  const lairX = (lair.x1 + lair.x2) / 2; const lairY = (lair.y1 + lair.y2) / 2;
  const inLair = (px: number, py: number): boolean => Math.abs(px - lairX) < 97 && Math.abs(py - lairY) < 72;

  for (const { x, y, kind } of tiles) {
    const at = (dx: number, dy: number) => grid.at({ x: x + dx, y: y + dy });
    const ox = x * TILE; const oy = y * TILE;
    const r = (c: string, a: number, b: number, w = 1, h = 1) => p.rect(c, ox + a, oy + b, w, h);
    const each = (visit: (px: number, py: number, a: number, b: number) => string) => { for (let b = 0; b < 16; b += 1) for (let a = 0; a < 16; a += 1) p.dot(visit(ox + a, oy + b, a, b), ox + a, oy + b); };
    /** Distanza dal bordo della zona, con angoli tondi. */
    const inset = (zone: ReadonlySet<TileKind>, a: number, b: number): number => {
      let d = 99;
      for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) {
        const k = at(dx, dy);
        if (k !== undefined && zone.has(k)) continue;
        d = Math.min(d, Math.hypot(dx < 0 ? a + 1 : dx > 0 ? 16 - a : 0, dy < 0 ? b + 1 : dy > 0 ? 16 - b : 0));
      }
      return d;
    };
    const room = indoor.get(id(x, y));

    if (kind === 'wall') {
      if (at(0, 1) === 'wall') { // sommità del muro, in pietrame
        each((px, py, a) => {
          const s = stones(px, py, 7, 21);
          const c = s.edge < 1.3 ? '#423c52' : s.dy < -1.5 ? '#89839c' : s.id > 0.5 ? '#6f6a80' : '#645e76';
          return a === 0 && at(-1, 0) !== 'wall' ? '#8f89a2' : a === 15 && at(1, 0) !== 'wall' ? '#342e42' : c;
        });
        if (noise(x, y) > 0.62) { r('#35553f', 2, 5, 6, 4); r('#4d7a48', 3, 4, 4, 3); r('#6f9a4c', 4, 4, 2); }
        if (at(0, -1) !== 'wall') r('#8f89a2', 0, 0, 16, 1);
      } else {
        const below = indoor.get(id(x, y + 1));
        const inside = below && at(0, 1) !== 'lockedDoor';
        r('#3a3448', 0, 0, 16, 16);
        if (inside && below.homely) { // parete di casa: intonaco caldo, travi, candela o erbe
          r('#8f89a2', 0, 0, 16, 2); r('#4b3340', 0, 2, 16, 2); r('#80594a', 0, 2, 16, 1); r('#8a6a5c', 0, 4, 16, 9); r('#9c7a66', 0, 4, 16, 2); r('#5c4048', 0, 13, 16, 3); r('#80594a', 0, 13, 16, 1);
          if (x % 2) { r('#4b3340', 0, 4, 2, 9); r('#80594a', 0, 4, 1, 9); }
          if (x % 3 === 0) for (const [a, c] of [[5, '#6f9a4c'], [8, '#a87fb8'], [11, '#8fae4a']] as const) { r('#4b3340', a, 4, 1, 2); r(c, a - 1, 6, 3, 3); r(mix(c, '#1b1430', 0.35), a, 9, 1, 2); }
          else if (x % 3 === 1) { r('#e0ae48', 8, 10, 4, 1); r('#f1e8d6', 9, 7, 2, 3); r(CANDLE, 9, 5, 2, 2); r('#fbe9a0', 9, 6); }
        } else {
          r('#9a94ae', 0, 0, 16, 1); r('#7d778f', 0, 1, 16, 3); r('#4a4458', 0, 4, 16, 1); r('#5f596f', Math.floor(noise(x, y, 6) * 14), 1, 1, 3);
          for (let row = 0; row < 3; row += 1) for (let i = -1; i < 3; i += 1) {
            const left = Math.max(0, i * 8 + (row % 2) * 4); const right = Math.min(16, i * 8 + (row % 2) * 4 + 7);
            if (right <= left || noise(x * 3 + i, y * 3 + row, 8) > 0.92) continue; // mattone caduto
            const c = noise(x * 3 + i, y * 3 + row, 5) > 0.5 ? '#625c73' : '#575168';
            r(c, left, 5 + row * 4, right - left, 3); r('#7a748b', left, 5 + row * 4, right - left, 1);
          }
          if (inside) { r('#2a2438', 0, 14, 16, 2); if (x % 2) { r('#98a3b8', 7, 6, 2, 1); for (let i = 0; i < 3; i += 1) r(i % 2 ? '#98a3b8' : '#5b6478', 7 + (i % 2), 7 + i * 2, 1, 2); } }
          else {
            const home = indoor.get(id(x, y - 1))?.homely;
            if (home && x % 4 === 0) { r('#4b3340', 3, 4, 10, 10); r(CANDLE, 4, 5, 8, 7); r('#fbe9a0', 5, 7, 6, 4); r('#4b3340', 8, 5, 1, 7); r('#4b3340', 4, 8, 8, 1); r('#a87c5e', 2, 13, 12, 1); }
            else if (noise(x, y, 9) > 0.45) { // rampicante
              for (let i = 0; i < 9; i += 1) { const a = 10 + Math.round(Math.sin(i * 1.1 + x) * 1.6); r('#2f5238', a, 1 + i, 2); if (i % 2) r('#6f9a4c', a + (i % 4 === 1 ? -1 : 2), 1 + i); r('#4c7a48', a, 1 + i); }
            } else if (noise(x, y, 9) < 0.22) { r('#304a44', 4, 0, 7, 2); r('#4a4458', 5, 2, 5, 1); r('#89839c', 3, 1, 1, 2); r('#4a4458', 11, 0, 1, 3); } // merlo crollato
          }
        }
      }
      continue;
    }

    if (kind === 'glass') {
      const smashed = (pane: number) => noise(x * 4 + pane, y, 101) > 0.82;
      if (at(0, 1) === 'glass') { // sommità: colmo di ferro e due falde di vetro tra i cordoli
        r(IRON[0], 0, 0, 16, 16);
        for (let row = 0; row < 2; row += 1) for (const side of [0, 1]) {
          const a = side ? 9 : 2; const b = row * 8 + 1;
          if (smashed(row * 2 + side)) { r(PANE.hole, a, b, 5, 7); r(PANE.light, a, b, 2, 1); r(PANE.light, a, b + 1); r(PANE.mid, a + 3, b + 6, 2, 1); r(PANE.mid, a + 4, b + 5); continue; }
          r(side ? PANE.deep : PANE.mid, a, b, 5, 7); r(side ? PANE.mid : PANE.light, a, b, 5, 1); r(side ? PANE.mid : PANE.light, a, b, 1, 7);
          if (noise(x * 4 + side, y * 2 + row, 102) > 0.45) for (let i = 0; i < 3; i += 1) r(side ? PANE.light : PANE.glare, a + 1 + i, b + 5 - i);
        }
        r(IRON[1], 7, 0, 2, 16); r(IRON[2], 7, 0, 1, 16);
        for (const b of [0, 8]) { r(IRON[1], 2, b, 12, 1); r(IRON[2], 6, b, 3, 1); }
        if (at(-1, 0) !== 'glass') { r('#7d778f', 0, 0, 2, 16); r('#a8a2ba', 0, 0, 1, 16); r('#4a4458', 0, Math.floor(noise(x, y, 103) * 15), 2, 1); }
        if (at(1, 0) !== 'glass') { r('#6f6a80', 14, 0, 2, 16); r('#423c52', 15, 0, 1, 16); r('#4a4458', 14, Math.floor(noise(x, y, 104) * 15), 2, 1); }
        if (noise(x, y, 105) > 0.6) for (let i = 0; i < 14; i += 1) { // edera che scavalca il colmo
          const a = 3 + Math.floor(i * 0.6) + Math.round(Math.sin(i * 1.3 + y) * 1.4); const b = noise(x, y, 106) > 0.5 ? i : 15 - i;
          r('#2f5238', a - 1, b, 3); if (i % 3 !== 1) r('#4c7a48', a, b, 2); if (i % 4 === 0) r('#8fae4a', a + 1, b);
        }
      } else { // facciata: finestre a sesto acuto su un muretto
        const glow = inLair(ox + 8, oy);
        r(IRON[0], 0, 0, 16, 12);
        for (const side of [0, 1]) {
          const a = side * 8 + (side ? 1 : 2); const w = side ? 7 : 6;
          if (smashed(side)) {
            r(PANE.hole, a, 2, w, 10); r(PANE.light, a, 9, 1, 3); r(PANE.mid, a + 1, 10, 1, 2); r(PANE.mid, a + 2, 11); r(PANE.light, a + w - 1, 2, 1, 4); r(PANE.mid, a + w - 2, 2, 1, 2); r(PANE.light, a + w - 1, 10, 1, 2);
          } else {
            const c = (from: string) => (glow ? mix(from, '#a8c840', 0.32) : from);
            r(c(PANE.mid), a, 2, w, 10); r(c(PANE.deep), a, 2, w, 2);
            for (let i = 0; i < w; i += 1) r(c(PANE.light), a + i, 9 + Math.floor(noise(ox + a + i, y, 107) * 3), 1, 3); // condensa
            for (let i = 0; i < 4; i += 1) r(c(PANE.glare), a + 1 + i, 7 - i, i < 3 ? 2 : 1, 1);
            r(IRON[1], a, 8, w, 1);
          }
          r(IRON[0], a, 2); r(IRON[0], a + w - 1, 2);
        }
        r(IRON[2], 0, 0, 16, 1); r(IRON[1], 0, 1, 16, 1); r(IRON[1], 0, 1, 2, 11); r(IRON[2], 0, 1, 1, 11); r('#7a5048', 0, 5 + Math.floor(noise(x, y, 108) * 5), 1, 2);
        r('#a8a2ba', 0, 12, 16, 1); r('#6f6a80', 0, 13, 16, 2); r('#423c52', 0, 15, 16, 1); r('#4a4458', x % 2 ? 4 : 10, 13, 1, 2);
        if (noise(x, y, 109) > 0.52) for (let i = 0; i < 13; i += 1) { // edera
          const a = 8 + Math.round(noise(x, y, 110) * 5 + Math.sin(i * 0.8 + x) * 1.7);
          r('#2f5238', a - 1, 1 + i, 3); if (i % 3 !== 2) r('#4c7a48', a - (i % 2), 1 + i, 2); if (i % 3 === 0) r('#8fae4a', a + 1, 1 + i);
        }
      }
      continue;
    }

    if (PAVED.has(kind) || (kind === 'crates' && ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).some(([dx, dy]) => at(dx, dy) === 'tile'))) {
      each((px, py, a, b) => { // scacchi consumati, che l'erba solleva ai bordi
        const wear = inset(TILE_EDGE, a, b) + (blotch(px, py, 5, 3) - 0.5) * 5;
        if (wear < 0.9) return blotch(px, py, 24, 7) > 0.5 ? EARTH.light : EARTH.mid;
        const tx = px >> 3; const ty = py >> 3; const u = px & 7; const v = py & 7; const fate = noise(tx, ty, 111);
        const dim = inLair(px, py);
        if (wear < 2 || (fate > 0.95 && u && v)) return dim ? '#2a2f38' : '#33443f'; // piastrella mancante
        const crack = stones(px, py, 13, 113).edge < 0.9 && blotch(px, py, 19, 114) > 0.5;
        if (dim && crack) return blotch(px, py, 15, 115) > 0.42 ? '#7fb03a' : '#46602f';
        if (u === 7 || v === 7) return blotch(px, py, 11, 112) > 0.64 ? '#4d7050' : dim ? '#272a38' : '#3a4a4a';
        if (crack) return '#41504e';
        const pale = (tx + ty) % 2 === 0;
        const c = pale ? (fate > 0.5 ? '#9ba596' : '#8d988c') : fate > 0.5 ? '#50706c' : '#486462';
        const lit = v === 0 || u === 0 ? mix(c, '#c8d8c0', 0.16) : c;
        const moss = blotch(px, py, 11, 112) > 0.74 && noise(px, py >> 1, 116) > 0.4 ? '#4d7a48' : lit;
        return dim ? mix(moss, '#231c3c', 0.42) : moss;
      });
      const find = noise(x, y, 117); const a = 3 + Math.floor(noise(x, y, 118) * 8); const b = 4 + Math.floor(noise(x, y, 119) * 8);
      if (kind === 'tile' && find > 0.72) { r('#2f5238', a, b, 4, 2); r(find > 0.86 ? '#b08a48' : '#6f9a4c', a, b, 3, 1); r('#4c7a48', a + 3, b - 1); } // foglia
      else if (kind === 'tile' && find < 0.2) { r(PANE.light, a, b, 2, 1); r(PANE.glare, a + 1, b - 1); r(PANE.mid, a + 4, b + 2, 1, 1); } // schegge
      continue;
    }

    if (room) {
      if (room.homely) {
        for (let row = 0; row < 4; row += 1) {
          const c = noise(x >> 1, y * 4 + row, 2) > 0.5 ? '#8a6250' : '#7d584a';
          r(c, 0, row * 4, 16, 3); r(mix(c, '#d9a070', 0.25), 0, row * 4, 16, 1); r('#523a40', 0, row * 4 + 3, 16, 1);
          if ((x + row) % 2) { const a = 3 + Math.floor(noise(x, y * 4 + row, 3) * 10); r('#523a40', a, row * 4, 1, 3); r('#5f444a', a + 2, row * 4 + 1); }
        }
        const top = room.y1 * 16 + 34; const mid = ((room.x1 + room.x2 + 1) * 16) / 2;
        each((px, py, a, b) => { // tappeto
          const u = Math.abs(px + 0.5 - mid); const v = py - top;
          const base = p.get(ox + a, oy + b)!;
          if (u > 31 || v < 0 || v > 27) return base;
          if (u > 29) return py % 2 ? '#c4a888' : base;
          if (v < 1 || v > 26 || u > 28) return '#5a2438';
          if (v < 3 || v > 24 || u > 26) return '#d0983f';
          const lozenge = (u % 14) + Math.abs(v - 13.5);
          return lozenge < 4 ? '#d0983f' : lozenge < 6 ? '#5a2438' : Math.abs(lozenge - 11) < 1 ? '#a8464a' : '#84303f';
        });
      } else {
        each((px, py) => { // lastre umide di cantina
          const row = Math.floor(py / 8); const u = (px + (row % 2) * 6) % 12; const v = py % 8;
          if (u === 0 || v === 7) return '#2c273a';
          const c = noise(Math.floor((px + (row % 2) * 6) / 12), row, 4) > 0.5 ? '#4c465c' : '#453f55';
          return v === 0 ? '#5b556c' : c;
        });
        for (let i = 0; i < 5; i += 1) if (noise(x, y, i) > 0.55) r(i % 2 ? '#a8905a' : '#80704e', Math.floor(noise(x, y, i + 9) * 13), Math.floor(noise(x, y, i + 19) * 15), 3);
      }
      if (at(0, -1) === 'wall') { r(room.homely ? '#4a323c' : '#241f32', 0, 0, 16, 2); }
      if (at(-1, 0) === 'wall') r(room.homely ? '#4a323c' : '#241f32', 0, 0, 2, 16);
      if (kind === 'block' && at(0, -1) === 'bed') { // la coperta scende dal letto
        r('#140e20', 0, 0, 16, 13); r('#8c2a3a', 2, 0, 12, 9); r('#b04450', 2, 0, 1, 9); r('#e0ae48', 2, 6, 12, 1); r('#80594a', 1, 9, 14, 3); r('#a87c5e', 1, 9, 14, 1);
      }
      if (at(0, 1) !== undefined && !indoor.has(id(x, y + 1)) && at(0, 1) !== 'wall') { r('#6f6a80', 0, 13, 16, 3); r('#89839c', 0, 13, 16, 1); }
      continue;
    }

    if (CANAL.has(kind)) {
      const depth = at(0, -1) !== undefined && at(0, -1) !== 'planks' && !CANAL.has(at(0, -1)!) ? 0 : at(0, -2) !== undefined && !CANAL.has(at(0, -2)!) ? 1 : 2;
      if (WET.has(kind)) each((px, py) => { // acqua ferma e torbida del mulino
        const deep = blotch(px, py * 1.6, 22, 41);
        const ripple = (py + Math.round(Math.sin(px / 5 + py) * 1.2)) % 6 === 0 && noise(px >> 3, py, 44) > 0.6;
        return ripple ? '#5f8f86' : deep > 0.68 ? '#33584f' : deep < 0.32 ? '#1d3440' : '#274648';
      });
      else each((px, py) => { // fango secco e crepato
        const s = stones(px, py * 1.35, 9, 51);
        const damp = blotch(px, py, 26, 13);
        if (damp > 0.72) return damp > 0.79 ? (py % 4 === 1 && noise(px >> 2, py, 3) > 0.62 ? '#8fb848' : '#4d6a38') : '#3a4a38'; // pozze di linfa
        if (s.edge < 1.1) return '#2b2238';
        return s.dy < -2 ? '#6a5868' : s.id > 0.5 ? '#574860' : '#4d4057';
      });
      if (depth === 0) {
        r('#9a94ae', 0, 0, 16, 1); r('#7d778f', 0, 1, 16, 2); r('#3a3448', 0, 3, 16, 8);
        for (let row = 0; row < 2; row += 1) for (let i = -1; i < 3; i += 1) { const l = Math.max(0, i * 8 + row * 4); const e = Math.min(16, i * 8 + row * 4 + 7); if (e > l) r(row ? '#4c465c' : '#565068', l, 4 + row * 4, e - l, 3); }
        r('#2b2238', 0, 12, 16, 3); r('#352a42', 0, 15, 16, 1);
        if (noise(x, y, 31) > 0.6) { r('#4c7a48', 4, 2, 3, 2); r('#35553f', 5, 4, 1, 5); r('#4c7a48', 6, 4, 1, 3); }
      }
      if (at(0, 1) !== undefined && !CANAL.has(at(0, 1)!)) { r('#352a42', 0, 10, 16, 1); r('#9a94ae', 0, 11, 16, 1); r('#7d778f', 0, 12, 16, 3); r('#4a4458', 0, 15, 16, 1); r('#5f596f', Math.floor(noise(x, y, 6) * 14), 12, 1, 3); }
      const bank = (dx: number) => at(dx, 0) !== undefined && !CANAL.has(at(dx, 0)!) && at(dx, 0) !== 'planks';
      if (bank(-1)) { r('#9a94ae', 0, 0, 1, 16); r('#7d778f', 1, 0, 2, 16); r('#3a3448', 3, 0, 1, 16); r('#5f596f', 1, Math.floor(noise(x, y, 7) * 14), 2, 1); }
      if (bank(1)) { r('#3a3448', 12, 0, 1, 16); r('#7d778f', 13, 0, 2, 16); r('#9a94ae', 15, 0, 1, 16); r('#5f596f', 13, Math.floor(noise(x, y, 8) * 14), 2, 1); }
      if (kind === 'canal' && depth && at(0, 1) !== undefined && CANAL.has(at(0, 1)!) && noise(x, y, 33) > 0.86) { r('#c4bba4', 5, 6, 5, 1); r('#ece5d0', 4, 5, 2, 1); r('#8c8474', 9, 7, 2, 1); } // ossa
      if (kind === 'bridgeAcross') { // assi verticali, corrimano sopra e sotto
        const north = at(0, -1) !== 'bridgeAcross'; const south = at(0, 1) !== 'bridgeAcross';
        for (let col = 0; col < 4; col += 1) {
          const c = noise(x * 4 + col, y >> 1) > 0.5 ? '#8a6250' : '#7a5648';
          r('#1f182c', col * 4 + 3, 0, 1, 16); r(c, col * 4, 0, 3, 16); r('#b08464', col * 4, 0, 1, 16); r('#4b3340', col * 4 + 1, north ? 4 : 11);
        }
        for (const [edge, b] of [[north, 0], [south, 13]] as const) if (edge) {
          r('#33242e', 0, b, 16, 3); r('#80594a', 0, b, 16, 2); r('#c49670', 0, b, 16, 1);
          if (x % 2 === 0) { r('#33242e', 3, b, 7, 3); r('#a87c5e', 3, b, 5, 3); r('#d9b088', 3, b, 5, 1); }
        }
      }
      if (kind === 'bridge') {
        const west = at(-1, 0) !== 'bridge'; const east = at(1, 0) !== 'bridge';
        for (let row = 0; row < 4; row += 1) {
          const gap = noise(x, y * 4 + row, 2) > 0.84 ? 5 : 0; // assi spezzate
          const c = noise(x >> 1, y * 4 + row) > 0.5 ? '#8a6250' : '#7a5648';
          const from = east ? gap : 0; const w = 16 - gap;
          r('#1f182c', 0, row * 4 + 3, 16, 1); r(c, from, row * 4, w, 3); r('#b08464', from, row * 4, w, 1);
          r('#4b3340', west ? 4 : 11, row * 4 + 1);
        }
        if (west || east) { // corrimano con i pali
          const a = west ? 0 : 13;
          r('#33242e', a, 0, 3, 16); r('#80594a', a, 0, 2, 16); r('#c49670', a, 0, 1, 16);
          if (y % 2 === 0 || depth === 0) { r('#33242e', a, 2, 3, 7); r('#a87c5e', a, 2, 3, 4); r('#d9b088', a, 2, 3, 1); }
        }
      }
      continue;
    }

    // Terreno aperto: erba bassa a chiazze, sentiero e sottobosco con bordi mossi.
    const onPath = kind === 'path' || kind === 'barrier' || kind === 'bramble' || kind === 'well' || kind === 'gate';
    each((px, py, a, b) => {
      const wobble = (blotch(px, py, 5, 3) - 0.5) * 5;
      const patch = blotch(px, py, 24, 7) + ((px + py) % 2 ? 0.035 : -0.035);
      const soil = patch > 0.64 ? EARTH.light : patch < 0.34 ? EARTH.dark : EARTH.mid;
      if (onPath) {
        const d = inset(PATHLIKE, a, b) + wobble;
        if (d < 2) return soil;
        if (d < 3.4) return '#4d434e';
        const s = stones(px, py * 1.2, 8, 61);
        if (s.id > 0.8 && s.edge > 2.4) return s.dy < -1 ? '#a89a9c' : '#8d8088';
        if (s.id > 0.8 && s.edge > 1) return '#5e5058';
        const worn = blotch(px, py, 13, 17);
        return worn > 0.62 ? '#8a7872' : worn < 0.3 ? '#695a60' : '#7a6a69';
      }
      if (kind === 'tallGrass') return inset(GRASS, a, b) + wobble < 2.5 ? soil : noise(px, py >> 1, 5) > 0.7 ? '#3a6a3e' : noise(px, py >> 1, 6) > 0.5 ? '#2c5540' : '#23443a';
      return soil;
    });
    if (kind === 'planks') {
      const edge = (dx: number, dy: number) => at(dx, dy) !== 'planks';
      for (let row = 0; row < 4; row += 1) {
        const c = noise(x >> 1, y * 4 + row, 2) > 0.5 ? '#80594a' : '#735044';
        r(c, 0, row * 4, 16, 3); r('#9c7058', 0, row * 4, 16, 1); r('#4b3340', 0, row * 4 + 3, 16, 1);
        if ((x + row) % 2) { r('#4b3340', 7, row * 4, 1, 3); r('#3a2733', 5, row * 4 + 1); r('#3a2733', 9, row * 4 + 1); }
      }
      if (edge(0, -1)) r('#b98a68', 0, 0, 16, 1);
      if (edge(-1, 0)) { r('#4b3340', 0, 0, 2, 16); r('#b98a68', 0, 0, 1, 16); }
      if (edge(1, 0)) r('#4b3340', 14, 0, 2, 16);
      if (WET.has(at(0, 1)!)) { r('#4b3340', 0, 13, 16, 3); r('#33242e', 2, 13, 3, 3); r('#a87c5e', 2, 13, 2, 3); }
      else if (edge(0, 1) && at(0, 1) === 'path') r('#4b3340', 0, 14, 16, 2);
      else if (edge(0, 1)) { // fronte del palco con drappo
        r('#c49670', 0, 7, 16, 1); r('#3a2733', 0, 8, 16, 8); r('#2f5744', 0, 8, 16, 4);
        for (let a = 0; a < 16; a += 1) r(a % 4 === 0 ? '#1b352c' : '#2f5744', a, 8, 1, 4 + (a % 8 < 4 ? a % 4 : 3 - (a % 4)));
        r('#8fc040', 0, 8, 16, 1);
      }
      continue;
    }
    if (kind !== 'ground' && kind !== 'tree') continue;
    for (let i = 0; i < 3; i += 1) { // ciuffi
      if (noise(x, y, i + 70) < 0.5) continue;
      const a = 1 + Math.floor(noise(x, y, i + 80) * 12); const b = 2 + Math.floor(noise(x, y, i + 90) * 12);
      r(EARTH.tuft, a, b - 1); r(EARTH.tuft, a + 2, b - 2, 1, 2); r('#223336', a, b, 3); r(EARTH.tuft, a + 1, b);
    }
    const find = noise(x, y, 77);
    if (find > 0.95) { r('#d8b4e4', 6, 6, 3); r('#d8b4e4', 7, 5, 1, 3); r('#f2d9a0', 7, 6); r('#35553f', 7, 8, 1, 2); }
    else if (find > 0.91) { r('#1f2c33', 4, 11, 6, 1); r('#6f6a80', 4, 8, 5, 3); r('#928ca6', 5, 7, 3, 2); }
    else if (find > 0.89) { r('#ece5d0', 10, 7, 1, 3); r('#8c5a9c', 8, 5, 5, 2); r('#c08ad0', 9, 5, 2); } // fungo
  }

  // Ombre a terra e aloni di luce.
  const night = '#171128';
  const outside = (px: number, py: number) => { const k = grid.at({ x: Math.floor(px / 16), y: Math.floor(py / 16) }); return k !== 'wall' && k !== 'glass' && k !== undefined && !CANAL.has(k); };
  if (lair.x1 < Infinity) { // letto di monete e coperte, più largo di chi ci dorme
    const paved = (px: number, py: number) => PAVED.has(grid.at({ x: Math.floor(px / 16), y: Math.floor(py / 16) })!);
    tint(p, night, 0.5, lairX, lairY + 5, 53, 25, paved);
    for (let py = Math.floor(lairY - 24); py < lairY + 28; py += 1) for (let px = Math.floor(lairX - 50); px < lairX + 50; px += 1) {
      const d = ((px - lairX) / 45) ** 2 + ((py - lairY - 3) / 20) ** 2 + (blotch(px, py, 7, 121) - 0.5) * 0.45;
      if (!paved(px, py) || d > 1.12) continue;
      const coin = noise((px + (py % 3)) >> 1, py, 122) + (blotch(px, py, 9, 124) - 0.5) * 0.7;
      if (d > 0.95) { if (coin > 0.7) p.dot(coin > 0.85 ? '#e0ae48' : '#a8743a', px, py); continue; }
      const fold = Math.floor((px + Math.round(Math.sin(py / 5) * 3)) / 22);
      const quilt = blotch(px, py, 18, 123) > 0.5;
      if (quilt) p.dot(d > 0.88 ? '#3a1c30' : (px + py * 2) % 14 < 2 ? '#c09048' : (px - py) % 7 === 0 ? '#5a2438' : fold % 2 ? '#7a3044' : '#5b3a70', px, py);
      else p.dot(coin > 0.9 ? '#fbe9a0' : coin > 0.62 ? '#e0ae48' : coin > 0.3 ? '#b8813a' : '#7a5230', px, py);
    }
  }
  for (const { x, y, kind } of tiles) {
    const cx = x * 16 + 8; const cy = y * 16 + 14;
    if (kind === 'tree' || kind === 'fruitTree') tint(p, night, 0.42, cx + 2, cy - 1, 14, 5.5, outside);
    else if (kind === 'tent') tint(p, night, 0.45, cx + 10, cy - 1, 19, 6, outside);
    else if (kind === 'sign' || kind === 'crates' || kind === 'vat' || kind === 'grave' || kind === 'bramble') tint(p, night, 0.4, cx + 1, cy, 9, 3.5, outside);
    else if (kind === 'palisade') for (let a = 0; a < 16; a += 1) for (let b = 0; b < 3; b += 1) { const c = p.get(x * 16 + a, y * 16 + 16 + b); if (c) p.dot(mix(c, night, 0.4), x * 16 + a, y * 16 + 16 + b); }
    else if (kind === 'wall' && grid.at({ x, y: y + 1 }) !== 'wall' && !indoor.has(id(x, y + 1))) for (let a = 0; a < 16; a += 1) for (let b = 0; b < 3; b += 1) { const c = p.get(x * 16 + a, y * 16 + 16 + b); if (c) p.dot(mix(c, night, 0.4), x * 16 + a, y * 16 + 16 + b); }
    if (kind === 'glass') { // i vetri bucano l'ombra: riquadri di luce a terra
      const below = grid.at({ x, y: y + 1 }); const ox = x * 16; const oy = y * 16 + 16;
      const shade = (px: number, py: number, to: string, t: number) => { const c = p.get(px, py); if (c && outside(px, py)) p.dot(mix(c, to, t), px, py); };
      if (below !== 'glass' && below !== 'wall') {
        for (let a = 0; a < 16; a += 1) for (let b = 0; b < 3; b += 1) shade(ox + a, oy + b, night, 0.4);
        const beam = inLair(ox + 8, oy - 16) ? '#b4d860' : '#b8ecd8';
        for (let b = 4; b < 14; b += 1) for (let a = 0; a < 14; a += 1) if (a % 8 < 5 && b !== 8) shade(ox + a + 2 + (b >> 1), oy + b, beam, b < 8 ? 0.24 : 0.15);
      }
      if (below === 'glass' && !['glass', 'tree'].includes(grid.at({ x: x + 1, y })!)) for (let b = 0; b < 16; b += 1) for (let a = 0; a < 3; a += 1) shade(ox + 16 + a, oy - 16 + b, night, 0.36);
    }
    if (kind === 'planter' || kind === 'hoard') {
      for (let a = 0; a < 16; a += 1) for (let b = 0; b < 3; b += 1) { const c = p.get(x * 16 + a, y * 16 + 16 + b); if (c && outside(x * 16 + a, y * 16 + 16 + b)) p.dot(mix(c, night, 0.4), x * 16 + a, y * 16 + 16 + b); }
      // Le teste dell'aiuola: la figura non conosce i vicini, il terreno sì.
      if (kind === 'planter') for (const [side, a] of [[-1, -1], [1, 16]] as const) { const k = grid.at({ x: x + side, y }); if (k !== 'planter' && k !== 'glass') p.rect(INK, x * 16 + a, y * 16 + 5, 1, 11); }
    }
    if (kind === 'fire') { tint(p, CANDLE, 0.12, cx, cy - 2, 40, 27, (a, b) => (a + b) % 2 === 0); tint(p, CANDLE, 0.12, cx, cy - 2, 29, 19); tint(p, CANDLE, 0.16, cx, cy - 2, 17, 11); tint(p, '#1b1430', 0.6, cx, cy, 8, 4); }
    const room = indoor.get(id(x, y + 1));
    const roomOnly = (px: number, py: number) => indoor.get(id(Math.floor(px / 16), Math.floor(py / 16))) === room;
    if (kind === 'wall' && room?.homely && x % 3 === 1) { tint(p, CANDLE, 0.14, cx, cy + 6, 40, 30, roomOnly); tint(p, CANDLE, 0.16, cx, cy + 2, 22, 17, roomOnly); }
    if (kind === 'wall' && indoor.get(id(x, y - 1))?.homely && x % 4 === 0) { tint(p, CANDLE, 0.1, cx, cy + 7, 13, 9, (a, b) => b > y * 16 + 15 && outside(a, b)); tint(p, CANDLE, 0.12, cx, cy + 6, 8, 6, (a, b) => b > y * 16 + 15 && outside(a, b)); };
  }
  return p;
}

export function createGround(scene: Phaser.Scene, key: string, grid: Grid): void {
  // Il terreno di partenza è sempre lo stesso: basta disegnarlo una volta.
  if (scene.textures.exists(key)) return;
  addTexture(scene, key, [drawGround(grid)]);
}

/** Oggetti in piedi: ancorati alla base della casella, in ordine di profondità. */
export const PROPS: Partial<Record<TileKind, { key: string; dx?: number; frames?: number }>> = {
  vat: { key: 'vat', frames: 3 }, cloth: { key: 'cloth', frames: 3 }, grave: { key: 'grave', frames: 4 }, fruitTree: { key: 'fruit-tree', frames: 2 },
  bramble: { key: 'bramble' }, wheel: { key: 'wheel' }, planter: { key: 'planter', frames: 3 }, hoard: { key: 'hoard', frames: 3 },
  tree: { key: 'tree', frames: 3 }, tallGrass: { key: 'grass', frames: 3 }, sign: { key: 'sign' }, palisade: { key: 'palisade' }, barrier: { key: 'barrier' },
  tent: { key: 'tent', dx: 8 }, fire: { key: 'fire', frames: 2 }, crates: { key: 'crates' }, cauldron: { key: 'cauldron' }, shelf: { key: 'shelf' }, bed: { key: 'bed' }, lockedDoor: { key: 'door' },
};

type Tones = readonly [string, string, string, string];
const FOLIAGE: readonly Tones[] = [['#182b2c', '#25453a', '#3a6646', '#5c8a50'], ['#162733', '#1f4044', '#30605a', '#528578'], ['#231a38', '#3d2b58', '#5e437c', '#8a65a4']];
/** Chioma a ciuffi: ogni globo ha luce propria, il bordo è frastagliato. */
function canopy(p: Pix, tones: Tones, globes: readonly (readonly [x: number, y: number, r: number])[], seed: number): void {
  for (const [cx, cy, radius] of globes) for (let y = Math.floor(cy - radius); y <= cy + radius; y += 1) for (let x = Math.floor(cx - radius - 1); x <= cx + radius + 1; x += 1) {
    const nx = (x - cx) / (radius * 1.12); const ny = (y - cy) / radius; const leaf = noise(x >> 1, y, seed);
    if (nx * nx + ny * ny > 1 - leaf * 0.22) continue;
    const light = -nx * 0.42 - ny * 0.62 + (leaf - 0.5) * 0.5 - (cy - 14) * 0.022;
    p.dot(tones[light > 0.5 ? 3 : light > 0.1 ? 2 : light > -0.38 ? 1 : 0], x, y);
  }
}
const tree = (seed: number): Pix => {
  const p = new Pix(32, 40);
  const bark: Ramp = seed === 2 ? ['#2f2238', '#574058', '#7d6078'] : ['#3a2733', '#6a4a44', '#90694f'];
  p.limb(bark, [[16, 38], [16, 24]], 6).line(bark[0], [[11, 38], [14, 35]], 2).line(bark[0], [[21, 38], [18, 35]], 2).line(bark[1], [[11, 37], [14, 34]]);
  p.rect(bark[0], 15, 30, 2, 2);
  const globes = [
    [[9, 22, 7], [23, 22, 7], [16, 23, 7], [22, 14, 8], [10, 14, 8], [16, 9, 7.5], [13, 18, 6]],
    [[10, 25, 6], [22, 25, 6], [16, 25, 6.5], [11, 18, 7], [21, 18, 7], [16, 14, 7.5], [16, 7.5, 6]],
    [[8, 20, 6], [24, 21, 6], [19, 23, 6], [21, 13, 7], [12, 11, 8], [15, 19, 5.5]],
  ][seed]! as [number, number, number][];
  canopy(p, FOLIAGE[seed]!, globes, seed + 3);
  return p.outline();
};
/** Erba alta: base fitta e scura, punte chiare. Resta bassa per non coprire i volti. */
const grass = (seed: number): Pix => {
  const p = new Pix(16, 20);
  const rows = [['#2c5540', '#54864a', 11, 6], ['#3a6a3e', '#7ba648', 8, 6], ['#4a7c3c', '#b4d060', 4, 5]] as const;
  p.rect('#2c5540', 0, 13, 16, 7);
  rows.forEach(([stem, tip, height, count], row) => {
    for (let i = 0; i < count; i += 1) {
      const x = ((i + (row % 2) * 0.5) * 16) / count + noise(i, seed, row) * 2; const h = height + Math.floor(noise(i, seed, row + 5) * 6) - 1;
      const lean = noise(i, seed, row + 9) > 0.5 ? 2 : -1; const foot = 19 - Math.floor(noise(i, seed, row + 13) * 3);
      p.line(stem, [[x, foot], [x, foot - h * 0.6]], 2).line(stem, [[x, foot - h * 0.6], [x + lean * 0.5, foot - h + 1]]).line(tip, [[x + lean * 0.5, foot - h + 2], [x + lean, foot - h]]);
    }
  });
  if (seed === 1) p.rect('#e4dc8c', 11, 7, 1, 3).dot('#a89a50', 11, 10);
  return p;
};
const fire = (f: number): Pix => {
  const p = new Pix(16, 20);
  for (const [x, y] of [[2, 17], [5, 18], [9, 18], [13, 17]] as const) p.ellipse('#6f6a80', x, y, 1.6, 1.4).dot('#9a94ae', x - 1, y - 1);
  p.limb(WOOD, [[3, 16], [12, 13]], 3).limb(WOOD, [[12, 16], [3, 13]], 3);
  const s = f ? 1 : -1;
  p.poly('#c8402f', [[3, 14], [3 - (f ? 0 : 1), 9], [5, 10], [7 + s, 2 + f], [10, 7], [12 + f, 6 + f * 2], [13, 14], [10, 16], [6, 16]]);
  p.poly('#f2a541', [[5, 14], [5, 11], [8 + s, 6 + f], [10, 10], [11, 14], [9, 16], [7, 16]]).poly('#fbe9a0', [[6, 15], [8, 10 + f], [10, 15]]);
  p.outline();
  p.dot('#f2a541', f ? 4 : 12, f ? 4 : 2).dot('#f47a58', f ? 11 : 4, f ? 1 : 5);
  return p;
};

/** Aiuola di pietra larga quanto la casella: in fila diventa una sola. */
const planter = (kind: number): Pix => {
  const p = new Pix(16, 30);
  const stem: Ramp = ['#25453a', '#3f7046', '#78a24c'];
  if (kind === 0) { // ascidi: brocche a strisce col coperchio
    for (const [x, y, h] of [[4, 6, 9], [11, 10, 7]] as const) {
      p.limb(stem, [[x + 3, 20], [x + 2, y + h]], 2).poly('#6f8f3c', [[x - 2, y], [x + 3, y], [x + 2, y + h], [x - 1, y + h]]).rect('#a8c050', x - 1, y + 1, 1, h - 2).line('#8a3048', [[x + 1, y + 2], [x + 1, y + h - 2]]);
      p.ellipse('#d06a78', x, y, 3, 1.4).ellipse('#3a1428', x, y, 1.8, 0.8).line('#8a3048', [[x + 3, y - 1], [x, y - 4], [x - 2, y - 4]], 2).dot('#e898a0', x - 1, y - 4);
    }
  } else if (kind === 1) { // pigliamosche: una bocca sola, molto aperta
    p.limb(stem, [[8, 20], [10, 15], [8, 10]], 3);
    p.poly('#4c8a48', [[1, 8], [3, 3], [9, 1], [14, 4], [14, 7], [8, 8], [14, 11], [9, 14], [3, 12]]).poly('#c8405a', [[4, 8], [6, 4], [13, 5], [7, 8], [12, 11], [6, 11]]).line('#90c060', [[2, 6], [4, 3], [9, 1]]);
    for (const [x, y] of [[7, 5], [9, 5], [11, 6], [13, 6], [8, 10], [10, 10], [12, 11]] as const) p.dot('#f1e8d6', x, y);
    p.dot('#7a2038', 5, 8).dot('#fbe9a0', 6, 3).line('#4c7a48', [[3, 20], [2, 16]], 2).dot('#90c060', 2, 15);
  } else { // rampicante a ricciolo con campanule
    p.limb(stem, [[5, 20], [4, 14], [7, 9], [12, 7], [13, 3], [9, 2], [8, 5]], 2.6).limb(stem, [[10, 20], [12, 16], [11, 13]], 2);
    for (const [x, y] of [[2, 12], [6, 13], [10, 9], [13, 12]] as const) p.ellipse('#3f7046', x, y, 2.2, 1.4).dot('#8fb850', x - 1, y - 1);
    for (const [x, y] of [[3, 7], [13, 16]] as const) p.ellipse('#7a4a94', x, y, 2, 2).dot('#c89ae0', x - 1, y - 1).dot('#f2d9a0', x, y + 1);
  }
  // Fogliame basso che passa da una casella all'altra
  for (let x = 0; x < 16; x += 1) { const h = 2 + Math.floor(noise(x, kind, 131) * 4); p.rect('#25453a', x, 21 - h, 1, h).dot(x % 3 ? '#3f7046' : '#78a24c', x, 21 - h); }
  p.outline().rect('#a8a2ba', 0, 20, 16, 1).rect('#8f89a2', 0, 21, 16, 1).rect('#3a3448', 0, 22, 16, 1).rect('#6f6a80', 0, 23, 16, 6).rect('#7d778f', 0, 23, 16, 1).rect('#423c52', 0, 28, 16, 1).rect(INK, 0, 29, 16, 1);
  p.rect('#4a4458', kind * 5 + 2, 24, 1, 4).rect('#4d7a48', 12 - kind * 4, 20, 3, 3).rect('#35553f', 13 - kind * 4, 23, 1, 3).dot('#8fae4a', 12 - kind * 4, 20);
  return p;
};
/** Offerte per il drago, ammucchiate senza catalogarle. */
const hoard = (kind: number): Pix => {
  const p = new Pix(20, 26); const gold: Ramp = ['#8a5a30', '#d0983f', '#fbe9a0'];
  const candle = (x: number, y: number) => p.rect('#f1e8d6', x, y, 2, 4).rect('#c4b498', x + 1, y + 1, 1, 3).rect(CANDLE, x, y - 3, 2, 2).dot('#fbe9a0', x, y - 2);
  const cheese = (x: number, y: number) => p.poly('#e0b850', [[x, y + 3], [x + 8, y], [x + 9, y + 3], [x + 9, y + 7], [x, y + 7]]).poly('#f6dc88', [[x, y + 3], [x + 8, y], [x + 9, y + 3]]).rect('#a87a34', x, y + 6, 9, 1).dot('#a87a34', x + 3, y + 5).rect('#a87a34', x + 6, y + 4, 2, 1);
  if (kind === 0) { // candelabro a tre bracci
    p.rect(gold[1], 9, 7, 2, 12).rect(gold[2], 9, 7, 1, 11).line(gold[1], [[4, 8], [5, 11], [10, 12], [15, 11], [16, 8]], 2).line(gold[2], [[4, 9], [6, 11]]);
    candle(3, 4); candle(9, 3); candle(15, 4);
  } else if (kind === 1) { // libri contabili e una forma di formaggio
    for (const [x, y, w, c, l] of [[3, 14, 13, '#5b3a70', '#8a65a4'], [5, 11, 11, '#84303f', '#b85a60'], [3, 8, 12, '#2f5a62', '#5f9a98']] as const) p.rect(c, x, y, w, 3).rect(l, x, y, w, 1).rect('#e8dcc0', x + w - 2, y + 1, 2, 1).rect('#d0983f', x + 2, y, 1, 3);
    cheese(5, 1);
  } else { // secchio verde, pieno di monete
    p.line('#98a3b8', [[4, 8], [6, 3], [13, 3], [15, 8]]).poly('#3f8a48', [[3, 8], [17, 8], [15, 20], [5, 20]]).poly('#78c060', [[4, 8], [7, 8], [8, 20], [6, 20]]).poly('#28583a', [[14, 8], [17, 8], [15, 20], [13, 20]]).rect('#98a3b8', 4, 12, 12, 1).ellipse('#28583a', 9.5, 8, 6.6, 2).ellipse(gold[1], 9.5, 7, 5, 2).rect(gold[2], 7, 6, 3, 1).rect(gold[0], 11, 7, 2, 1);
  }
  for (const [x, y, rx, ry] of [[10, 22, 9, 3], [5, 20, 4, 3], [15, 20, 4, 2.6]] as const) p.ellipse(gold[0], x, y, rx, ry);
  for (let i = 0; i < 26; i += 1) { const x = 1 + Math.floor(noise(i, kind, 141) * 16); const y = 18 + Math.floor(noise(i, kind, 142) * 7); if (p.get(x, y) && p.get(x + 1, y)) p.rect(gold[1], x, y, 2, 1).dot(gold[2], x, y); }
  if (kind === 2) p.ellipse('#e0b850', 4, 20, 3, 2.4).ellipse('#f6dc88', 4, 19, 2.6, 1.2);
  return p.outline();
};

export function drawProps(): Record<string, Pix[]> {
  const out: Record<string, Pix[]> = {};
  out.tree = [tree(0), tree(1), tree(2)];
  out.grass = [grass(0), grass(1), grass(2)];
  out.fire = [fire(0), fire(1)];
  out.sign = [new Pix(16, 18).limb(WOOD, [[8, 16], [8, 9]], 3).poly(WOOD[1], [[1, 3], [13, 2], [15, 6], [13, 10], [1, 10]]).rect(WOOD[2], 1, 3, 12, 1).rect(WOOD[0], 1, 9, 12, 1).rect('#f1e8d6', 3, 5, 8, 1).rect('#f1e8d6', 3, 7, 5, 1).dot(INK, 2, 4).rect('#6f9a4c', 6, 16, 1, 1).outline()];
  const palisade = new Pix(16, 24);
  // Il palo di destra lascia un pixel scuro: così le caselle vicine si leggono come pali separati.
  for (const [x, h] of [[0, 3], [5, 1], [10, 4]] as const) palisade.poly(WOOD[1], [[x, 24], [x, h + 5], [x + 2.5, h], [x + 5, h + 5], [x + 5, 24]]).rect(WOOD[2], x + 1, h + 4, 1, 20 - h).rect(WOOD[0], x + 3, h + 4, 1, 20 - h).rect('#2b1e2e', x + 4, h + 5, 1, 19 - h).rect('#c49670', x + 2, h + 1, 1, 3).dot('#4b3340', x + 2, 20 - h);
  palisade.rect('#2b1e2e', 15, 8, 1, 16).rect('#b8a070', 0, 11, 16, 2).rect('#7c6a48', 0, 13, 16, 1);
  for (const x of [2, 7, 12]) palisade.line('#d8c494', [[x - 1, 13], [x + 1, 11]]);
  for (let x = 0; x < 16; x += 1) if (palisade.get(x, 9) === undefined) palisade.dot(INK, x, 9);
  out.palisade = [palisade];
  const barrier = new Pix(16, 20);
  for (const y of [5, 11, 17]) { barrier.rect(INK, 0, y - 3, 16, 6).rect(WOOD[0], 0, y - 2, 16, 4).rect(WOOD[1], 0, y - 2, 16, 3).rect(WOOD[2], 0, y - 2, 16, 1); for (let i = 0; i < 3; i += 1) barrier.rect(WOOD[0], Math.floor(noise(i, y) * 13), y, 3, 1); }
  // Linfa nera colata sul legno, con un chiarore verde.
  barrier.poly('#26331f', [[5, 1], [11, 1], [12, 9], [10, 15], [8, 11], [6, 13], [4, 7]]).poly('#5f8a34', [[6, 2], [10, 2], [10, 8], [9, 12], [8, 9], [6, 10], [5, 6]]).rect('#b4e050', 7, 3, 1, 4);
  out.barrier = [barrier];
  const tent = new Pix(36, 34);
  tent.poly('#2a4a40', [[2, 31], [9, 17], [18, 3], [27, 17], [34, 31]]).poly('#3f6c54', [[2, 31], [9, 17], [18, 3], [16, 18], [13, 31]]).poly('#5a8a62', [[3, 30], [10, 17], [17, 5], [12, 18], [7, 31]]).poly('#1d352f', [[27, 31], [24, 18], [19, 5], [27, 17], [34, 31]]);
  tent.poly('#1b1430', [[12, 32], [18, 12], [24, 32]]).poly('#5c3a34', [[15, 32], [18, 21], [21, 32]]).poly(CANDLE, [[16, 32], [18, 26], [20, 32]]).dot('#fbe9a0', 18, 30).dot('#fbe9a0', 17, 31);
  tent.line('#77a878', [[12, 31], [17, 13]]).line('#2f5744', [[24, 31], [19, 13]]);
  tent.rect('#8fc040', 3, 29, 8, 1).rect('#6a9438', 26, 29, 7, 1).ellipse('#8fc040', 28, 23, 1.4, 2.4).dot('#1d352f', 28, 23);
  tent.line(WOOD[2], [[16, 6], [20, 0]]).line(WOOD[1], [[20, 6], [16, 0]]);
  tent.outline().line('#b8a070', [[3, 28], [0, 33]]).line('#b8a070', [[33, 28], [35, 33]]);
  out.tent = [tent];
  const crates = new Pix(16, 24).rect(WOOD[1], 1, 11, 14, 12).rect(WOOD[2], 1, 11, 14, 2).rect(WOOD[0], 1, 13, 14, 1).rect(WOOD[0], 5, 14, 1, 9).rect(WOOD[0], 10, 14, 1, 9).line(WOOD[2], [[2, 21], [13, 15]], 2).rect(WOOD[0], 1, 22, 14, 1);
  crates.ellipse('#c4a888', 8, 9, 5.4, 2).poly('#a88a6c', [[4, 9], [5, 3], [8, 2], [11, 3], [13, 9]]).poly('#c9ac88', [[4, 9], [5, 4], [8, 3], [8, 9]]).rect('#c8484a', 6, 4, 5, 1).rect('#c9ac88', 7, 1, 3, 2);
  out.crates = [crates.outline()];
  out.cauldron = [new Pix(18, 22).ball(['#1b1826', '#38344a', '#5c5674'], 9, 13, 7, 7).ellipse('#5c5674', 9, 7, 7, 2.6).ellipse('#8fc040', 9, 7, 5.4, 1.6).rect('#d8f090', 6, 6, 2).rect('#38344a', 3, 19, 2, 2).rect('#38344a', 13, 19, 2, 2).outline()];
  const shelf = new Pix(16, 28).rect(WOOD[0], 1, 1, 14, 26).rect(WOOD[1], 1, 1, 1, 26).rect(WOOD[2], 1, 1, 14, 1);
  for (const [y, colors] of [[8, ['#c8402f', '#8fc040', '#d8d0e0']], [16, ['#5b9ad0', '#e0ae48', '#7d5a94']], [24, ['#8fc040', '#c9a0d8', '#c8402f']]] as const) { shelf.rect(WOOD[2], 2, y, 12, 1); colors.forEach((c, i) => shelf.rect(c, 3 + i * 4, y - 4, 2, 4).rect('#f1e8d6', 3 + i * 4, y - 5, 2, 1)); }
  out.shelf = [shelf.outline()];
  out.bed = [new Pix(16, 18).rect(INK, 0, 0, 16, 18).rect(WOOD[1], 1, 1, 14, 3).rect(WOOD[2], 1, 1, 14, 1).rect(WOOD[0], 1, 4, 1, 14).rect(WOOD[0], 14, 4, 1, 14).rect('#d8cfc0', 2, 4, 12, 6).rect('#f8f2e4', 3, 4, 10, 4).rect('#8c2a3a', 2, 10, 12, 8).rect('#c8585a', 2, 10, 12, 2).rect('#b04450', 2, 12, 1, 6).rect('#e0ae48', 6, 14, 3, 3).rect('#6f9a4c', 11, 13, 2, 2)];
  const door = new Pix(16, 20).rect('#89839c', 0, 0, 16, 20).rect('#5f596f', 1, 1, 15, 19).rect(INK, 2, 2, 12, 18);
  for (const x of [3, 6, 9, 12]) door.rect(WOOD[1], x, 3, x === 12 ? 1 : 2, 17).rect(WOOD[2], x, 3, 1, 17);
  out.door = [door.rect('#5b6478', 2, 6, 12, 2).rect('#98a3b8', 2, 6, 12, 1).rect('#5b6478', 2, 15, 12, 2).rect('#98a3b8', 2, 15, 12, 1).rect('#e0ae48', 9, 10, 3, 4).rect(INK, 10, 11, 1, 2)];
  const cage = new Pix(24, 30).rect(WOOD[0], 1, 1, 22, 4).rect(WOOD[1], 1, 1, 22, 3).rect(WOOD[2], 1, 1, 22, 1).rect(WOOD[0], 1, 21, 22, 4).rect(WOOD[1], 1, 21, 22, 3).rect(WOOD[2], 1, 21, 22, 1);
  // Sbarre rade al centro, per lasciare visibile il prigioniero.
  for (const x of [1, 6, 16, 21]) cage.rect('#b4bed0', x, 5, 1, 16).rect('#5b6478', x + 1, 5, 1, 16);
  for (const x of [5, 18]) cage.ellipse(WOOD[0], x, 26, 3.4, 3.4).ellipse(WOOD[1], x, 26, 2.4, 2.4).rect(WOOD[2], x, 24, 1, 5).rect(WOOD[2], x - 2, 26, 5, 1).dot(INK, x, 26);
  cage.rect('#e0ae48', 11, 21, 3, 4).rect(INK, 12, 22, 1, 2);
  out.cage = [cage.outline()];
  const vat = (liquid: Ramp): Pix => new Pix(16, 20).rect(WOOD[1], 1, 7, 14, 12).rect(WOOD[2], 2, 7, 2, 12).rect(WOOD[0], 11, 7, 4, 12).rect(WOOD[0], 5, 8, 1, 11).rect(WOOD[0], 8, 8, 1, 11)
    .rect('#98a3b8', 1, 10, 14, 1).rect('#5b6478', 1, 16, 14, 1).ellipse(WOOD[2], 7.5, 6, 7, 3).ellipse(liquid[0], 7.5, 6, 5.6, 2).ellipse(liquid[1], 7, 6, 4.4, 1.2).rect(liquid[2], 4, 5, 3, 1).rect(liquid[1], 12, 8, 1, 4).outline();
  out.vat = [vat(['#2f5a34', '#5f9a48', '#b4e050']), vat(['#2c4a2c', '#6a8a34', '#d0d860']), vat(['#1f4a48', '#3a8a78', '#8fe0c0'])];
  const cloth = ([dark, mid, light]: Ramp, hem: number): Pix => {
    const p = new Pix(16, 24).rect('#b8a070', 0, 4, 16, 1);
    p.poly(mid, [[2, 4], [14, 4], [14, 18 + hem], [10, 16], [6, 19], [2, 17 - hem]]);
    for (const a of [4, 8, 12]) p.line(dark, [[a, 6], [a, 15]]);
    for (const a of [3, 7, 11]) p.line(light, [[a, 5], [a, 12]]);
    return p.rect('#f1e8d6', 3, 3, 1, 3).rect('#f1e8d6', 12, 3, 1, 3).outline().rect('#b8a070', 0, 4, 2, 1).rect('#b8a070', 14, 4, 2, 1);
  };
  out.cloth = [cloth(['#33603a', '#5a9048', '#90c060'], 1), cloth(['#22585a', '#3f8a80', '#7cc8b0'], 0), cloth(['#5a6428', '#8f9a3c', '#ccd070'], -1)];
  const stone: Ramp = ['#4f495f', '#7d778f', '#a8a2ba'];
  const grave = (kind: number): Pix => {
    const p = new Pix(16, 20);
    if (kind === 0) p.rect(stone[1], 3, 6, 10, 12).ellipse(stone[1], 7.5, 6, 5, 4).line(stone[2], [[4, 6], [4, 16]]).line(stone[2], [[5, 3], [8, 2]]).rect(stone[0], 11, 6, 2, 12).rect(stone[0], 5, 8, 5, 1).rect(stone[0], 5, 10, 4, 1);
    else if (kind === 1) p.rect(stone[1], 6, 2, 4, 16).rect(stone[1], 3, 5, 10, 4).rect(stone[2], 6, 2, 1, 15).rect(stone[2], 3, 5, 10, 1).rect(stone[0], 9, 9, 1, 9).rect(stone[0], 3, 8, 10, 1);
    else if (kind === 2) p.poly(stone[1], [[3, 18], [5, 5], [13, 3], [14, 18]]).line(stone[2], [[4, 16], [6, 5]]).line(stone[2], [[6, 5], [12, 4]]).line(stone[0], [[12, 5], [9, 10], [11, 13]]).rect(stone[0], 6, 9, 3, 1);
    else p.poly(stone[1], [[3, 18], [3, 10], [6, 11], [8, 8], [11, 12], [13, 11], [13, 18]]).line(stone[2], [[4, 11], [4, 17]]).rect(stone[0], 11, 13, 2, 5);
    p.rect('#35553f', 2, 17, 12, 2).rect('#4d7a48', 3, 16, 3, 1).rect('#4d7a48', 10, 16, 2, 1);
    return p.outline();
  };
  out.grave = [grave(0), grave(1), grave(2), grave(3)];
  const fruitTree = (f: number): Pix => { // tronco contorto, poche foglie, frutti pallidi
    const p = new Pix(32, 34); const bark: Ramp = ['#33242e', '#5f4648', '#876458'];
    const s = f ? -1 : 1; const X = (v: number) => 16 + (v - 16) * s;
    p.limb(bark, [[X(16), 32], [X(13), 25], [X(18), 19], [X(15), 13]], 5).limb(bark, [[X(17), 20], [X(25), 15], [X(27), 9]], 3).limb(bark, [[X(15), 16], [X(7), 13], [X(4), 7]], 3).limb(bark, [[X(15), 14], [X(18), 6]], 3);
    p.line(bark[0], [[X(12), 32], [X(15), 28]], 2).line(bark[0], [[X(20), 32], [X(17), 28]], 2);
    canopy(p, ['#26331f', '#465a2c', '#6f8238', '#a4ac50'], [[X(26), 8, 5], [X(6), 7, 5], [X(18), 6, 5.5], [X(12), 11, 4]], f + 21);
    for (const [a, b] of [[25, 13], [6, 12], [20, 11], [12, 15]] as const) p.ellipse('#8a5a94', X(a), b, 1.6, 1.8).dot('#d8a8dc', X(a) - 1, b - 1);
    return p.outline();
  };
  out['fruit-tree'] = [fruitTree(0), fruitTree(1)];
  const bramble = new Pix(20, 22);
  for (const [pts, c] of [[[[1, 20], [4, 9], [11, 5], [17, 11], [18, 20]], 0], [[[2, 12], [8, 18], [15, 17], [19, 9]], 1], [[[4, 20], [9, 11], [15, 8], [16, 3]], 1], [[[1, 7], [6, 6], [10, 13], [13, 20]], 0]] as const) bramble.limb(c ? ['#2b2038', '#553c5c', '#83628a'] : ['#22302a', '#40583a', '#6c8648'], pts, 3);
  for (const [a, b] of [[4, 7], [12, 3], [18, 13], [7, 15], [13, 11], [2, 15], [10, 8]] as const) bramble.dot('#d8d0b0', a, b).dot('#d8d0b0', a + 1, b - 1);
  out.bramble = [bramble.outline()];
  const wheel = new Pix(32, 40);
  for (let i = 0; i < 12; i += 1) { const a = (i / 12) * Math.PI * 2; wheel.line(WOOD[0], [[16, 20], [16 + Math.cos(a) * 14, 20 + Math.sin(a) * 17]], 2); wheel.rect(WOOD[1], 14 + Math.cos(a) * 13, 18 + Math.sin(a) * 17, 4, 4).rect(WOOD[2], 14 + Math.cos(a) * 13, 18 + Math.sin(a) * 17, 4, 1); }
  for (let i = 0; i < 120; i += 1) { const a = (i / 120) * Math.PI * 2; wheel.dot(WOOD[2], 16 + Math.cos(a) * 11, 20 + Math.sin(a) * 14).dot(WOOD[1], 16 + Math.cos(a) * 10, 20 + Math.sin(a) * 13); }
  wheel.ball(['#4b3340', '#80594a', '#c49670'], 16, 20, 3.5, 3.5).rect('#4c7a48', 8, 33, 5, 2).rect('#6f9a4c', 20, 35, 4, 2);
  out.wheel = [wheel.outline()];
  const well = new Pix(34, 38).ellipse('#4f495f', 17, 29, 14, 8).rect('#645e76', 3, 22, 28, 8).ellipse('#7d778f', 17, 22, 14, 6).ellipse('#a8a2ba', 16, 21, 13, 5).ellipse('#1b1430', 17, 22, 10.5, 3.6).ellipse('#2f5744', 17, 23.4, 7, 1.8);
  for (let i = 0; i < 6; i += 1) well.rect('#4f495f', 5 + i * 5, 28 + (i > 0 && i < 5 ? 1 : 0), 1, 5).rect('#8f89a2', 6 + i * 5, 29, 3, 1);
  well.rect(WOOD[1], 4, 8, 3, 15).rect(WOOD[2], 4, 8, 1, 15).rect(WOOD[1], 27, 8, 3, 15).rect(WOOD[0], 29, 8, 1, 15).rect(WOOD[0], 6, 11, 22, 2).line('#b8a070', [[17, 12], [17, 21]]);
  well.poly('#5a2c3c', [[1, 9], [8, 1], [26, 1], [33, 9]]).poly('#84404c', [[1, 9], [8, 1], [16, 1], [11, 9]]).line('#a8606a', [[8, 2], [25, 2]]).line('#3c1c2c', [[1, 9], [32, 9]]);
  out.well = [well.outline()];
  out.planter = [planter(0), planter(1), planter(2)];
  out.hoard = [hoard(0), hoard(1), hoard(2)];
  out.gate = [0, 1, 2, 3, 4, 5, 6, 7].map((mask) => gate(mask)).concat(gate(7, true));
  out.alert = [new Pix(10, 13).ellipse('#f1e8d6', 5, 5, 4, 5).rect('#c8402f', 4, 2, 2, 4).rect('#c8402f', 4, 7, 2, 2).rect('#f1e8d6', 4, 10, 2, 2).outline()];
  out.sleep = [new Pix(12, 12).rect('#a9c8e0', 1, 5, 4, 1).rect('#a9c8e0', 3, 6).rect('#a9c8e0', 2, 7).rect('#a9c8e0', 1, 8, 4, 1).rect('#f1e8d6', 6, 1, 5, 1).rect('#f1e8d6', 9, 2).rect('#f1e8d6', 8, 3).rect('#f1e8d6', 7, 4).rect('#f1e8d6', 6, 5, 5, 1)];
  return out;
}

/** Goccia, ruota, radice: luce e alone, uguali negli incavi e sui sigilli. */
const SEALS = [['#7ee0c0', '#2f8a78'], ['#fbe9a0', '#d0983f'], ['#c8f070', '#5f8f34']] as const;
/** Il segno di un sigillo; `k` lo rimpicciolisce. */
function emblem(p: Pix, i: number, c: string, cx: number, cy: number, k = 1): void {
  const at = (dx: number, dy: number): readonly [number, number] => [cx + dx * k, cy + dy * k];
  if (i === 0) p.poly(c, [at(0, -5), at(4, 1), at(2, 4), at(-2, 4), at(-4, 1)]);
  else if (i === 1) { for (let n = 0; n < 8; n += 1) p.line(c, [[cx, cy], at(Math.cos(n * Math.PI / 4) * 5, Math.sin(n * Math.PI / 4) * 5)]); p.ellipse(c, cx, cy, 3.4 * k, 3.4 * k).dot('#2a2438', cx, cy); }
  else p.line(c, [at(0, -5), at(0, 0), at(-4, 4)]).line(c, [at(0, 0), at(4, 4)]).line(c, [at(0, -1), at(1, 5)]).line(c, [at(0, -3), at(3, -1)]);
}

/** Porta di Pietra, 6 caselle: due battenti e tre incavi (bit 0 goccia, 1 ruota, 2 radice). Aperta, il varco è trasparente. */
function gate(mask: number, open = false): Pix {
  const w = 104; const h = 84; const p = new Pix(w, h);
  const rock = (x: number, y: number): string => { const s = stones(x, y, 9, 71); return s.edge < 1.2 ? '#3a3448' : s.dy < -2 ? '#8f89a2' : s.id > 0.5 ? '#6f6a80' : '#625c73'; };
  // Arco di roccia, più largo dei battenti
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    const top = 26 - Math.sqrt(Math.max(0, 1 - ((x - 52) / 53) ** 2)) * 25 + (blotch(x, 0, 6, 72) - 0.5) * 4;
    if (y >= top) p.dot(rock(x, y), x, y);
  }
  // Battenti
  const inside = (x: number, y: number, m: number) => x >= 14 + m && x < 90 - m && y >= 34 - Math.sqrt(Math.max(0, 1 - ((x + 0.5 - 52) / (38 - m)) ** 2)) * (20 - m);
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    if (inside(x, y, -2)) p.dot('#1b1430', x, y);
    if (inside(x, y, 0)) p.dot(blotch(x, y * 2, 14, 73) + ((x + y) % 2 ? 0.04 : -0.04) > 0.55 ? '#57506a' : '#4c465c', x, y);
    if (inside(x, y, 0) && !inside(x, y - 1, 0)) p.dot('#8f89a2', x, y);
    if (inside(x, y, 5) && !inside(x, y, 6)) p.dot('#393249', x, y);
  }
  p.rect('#1b1430', 51, 15, 2, h).rect('#7d778f', 53, 15, 1, h);
  // Ali incise sui battenti, che si uniscono al centro
  for (const s of [-1, 1]) {
    const X = (v: number) => 52 + v * s;
    for (const [a, b] of [[30, 64], [24, 70], [17, 74], [10, 76]] as const) p.line('#2f293e', [[X(4), 56], [X(a), b]]).line('#6f6a80', [[X(4), 57], [X(a), b + 1]]);
    p.line('#2f293e', [[X(4), 56], [X(20), 55], [X(33), 60]], 2).line('#7fb03a', [[X(6), 55], [X(19), 54]]);
    for (const y of [48, 78]) p.rect('#98a3b8', s < 0 ? 14 : 78, y, 12, 1).rect('#5b6478', s < 0 ? 14 : 78, y + 1, 12, 2);
  }
  // Incavi: a porta aperta stanno sull'arco, più piccoli
  const socket = (i: number, cx: number, cy: number, k: number): void => {
    const [light, glow] = SEALS[i]!; const lit = (mask >> i) % 2 === 1;
    if (lit) { tint(p, glow, 0.3, cx, cy, 15 * k, 15 * k); tint(p, glow, 0.4, cx, cy, 11.5 * k, 11.5 * k); }
    p.ellipse(lit ? light : '#8f89a2', cx, cy, 8.4 * k, 8.4 * k).ellipse('#2a2438', cx, cy, 7.2 * k, 7.2 * k);
    if (lit) p.ellipse(glow, cx, cy, 6.4 * k, 6.4 * k);
    emblem(p, i, lit ? light : '#57506a', cx, cy, k);
    if (lit && i !== 1) p.dot('#ffffff', cx, cy - 2 * k);
  };
  if (!open) [32, 52, 72].forEach((cx, i) => socket(i, cx, 36, 1));
  // Edera sull'arco
  for (let i = 0; i < 16; i += 1) { const x = 3 + noise(i, 74) * 98; const y = 6 + Math.abs(x - 52) * 0.3 + noise(i, 75) * 8; p.line('#35553f', [[x, y], [x + 1, y + 5 + noise(i, 76) * 6]]).dot('#6f9a4c', x + 1, y + 2).dot('#4d7a48', x - 1, y + 4); }
  if (!open) return p.outline();
  // Un pixel in più per lato: lo riempie il contorno, e il varco resta di 64.
  const hole = (x: number, y: number) => x >= 19 && x < 85 && inside(x, y - 2, 0);
  for (const s of [-1, 1]) { // battenti ruotati verso l'interno, visti di taglio
    const a = s < 0 ? 14 : 85;
    p.rect('#1b1430', a, 28, 5, h).rect('#57506a', a + (s < 0 ? 1 : 0), 30, 4, h).rect('#8f89a2', s < 0 ? 18 : 85, 30, 1, h);
    for (const y of [48, 78]) p.rect('#98a3b8', a, y, 5, 1).rect('#5b6478', a, y + 1, 5, 2);
  }
  ([[25, 13], [52, 8], [79, 13]] as const).forEach(([cx, cy], i) => socket(i, cx, cy, 0.8));
  const out = new Pix(w, h);
  p.each((c, x, y) => { if (!hole(x, y)) out.dot(c, x, y); });
  return out.outline();
}

/** Contorno, alone e scintille di ciò che si raccoglie. */
const halo = (glow: string, light: string, draw: (p: Pix) => void): Pix => {
  const p = new Pix(24, 28); draw(p); p.outline();
  const shape = new Pix(24, 28); p.each((c, x, y) => shape.dot(c, x, y));
  shape.outline(glow).each((c, x, y) => { if (!p.get(x, y)) p.dot(c, x, y); });
  for (const [x, y] of [[2, 5], [21, 9], [4, 20], [19, 2]] as const) p.dot(light, x, y);
  return p;
};

/** Gli oggetti personali come si trovano nel villaggio, con un alone di luce. */
export function drawRelics(): Record<HeroId, Pix> {
  return {
    ludo: halo('#5b9ad0', '#d8f0ff', (p) => p.line('#7c5742', [[7, 3], [14, 6], [17, 14], [14, 22], [7, 25]], 2.4).line('#e0ae48', [[16, 11], [16, 17]], 2.4).line('#d8f0ff', [[7, 4], [7, 24]]).line('#9ad0f0', [[4, 14], [20, 14]]).rect('#ffffff', 19, 13, 2, 3)),
    axel: halo('#c8402f', '#f2a541', (p) => p.limb(['#1b1420', '#3a2b34', '#6a5058'], [[12, 26], [11, 18], [13, 11]], 3).line('#3a2b34', [[13, 11], [9, 7]], 2).line('#3a2b34', [[13, 11], [16, 7]], 2).ellipse('#c8402f', 12.5, 6, 3.6, 4).ellipse('#f2a541', 12.5, 6.4, 2.4, 3).ellipse('#fbe9a0', 12.5, 7, 1.2, 1.6)),
    esau: halo('#7a4cff', '#ecdcff', (p) => p.ellipse('#c4bba4', 12, 13, 7, 7).ellipse('#ece5d0', 11, 12, 6, 6).rect('#c4bba4', 8, 18, 8, 5).rect('#ece5d0', 8, 18, 6, 3).ellipse('#1b1430', 9, 14, 2, 2.2).ellipse('#1b1430', 15, 14, 2, 2.2).rect('#a87cff', 9, 14, 1, 1).rect('#a87cff', 15, 14, 1, 1).rect('#8c8474', 11, 17, 2, 1).rect('#8c8474', 9, 20, 1, 3).rect('#8c8474', 11, 20, 1, 3).rect('#8c8474', 13, 20, 1, 3).line('#8c8474', [[7, 8], [9, 11]])),
    sigrid: halo('#a9c8e0', '#ffffff', (p) => p.poly('#98a3b8', [[9, 25], [8, 16], [10, 11], [16, 11], [16, 17], [13, 25]]).poly('#e2e8f2', [[9, 24], [9, 16], [11, 11], [13, 11], [11, 17], [11, 25]]).rect('#d9a441', 7, 9, 11, 2).rect('#c4b5a0', 11, 3, 4, 6).rect('#8c7c6a', 11, 5, 4, 1).rect('#8c7c6a', 11, 7, 4, 1).rect('#d9a441', 11, 1, 4, 2).rect('#35553f', 5, 24, 13, 2)),
  };
}

/** I tre sigilli di pietra, con i colori degli incavi accesi. */
export function drawSeals(): Record<'indaco' | 'contabile' | 'gramigna', Pix> {
  const seal = (i: number): Pix => {
    const [light, glow] = SEALS[i]!;
    return halo(glow, light, (p) => {
      p.ellipse('#4f495f', 12, 15, 8.4, 8.4).ellipse('#7d778f', 12, 13, 8.4, 8.4).ellipse('#a8a2ba', 11.6, 12.6, 7.8, 7.8).ellipse('#2a2438', 12, 13, 6.8, 6.8).ellipse(glow, 12, 13, 6.2, 6.2);
      emblem(p, i, light, 12, 13);
      p.line('#4f495f', [[18, 18], [17, 21]]).rect('#d8d4e4', 6, 7, 2, 1);
      if (i !== 1) p.dot('#ffffff', 12, 11);
    });
  };
  return { indaco: seal(0), contabile: seal(1), gramigna: seal(2) };
}

export function createWorldArt(scene: Phaser.Scene): void {
  for (const [key, frames] of Object.entries(drawProps())) addTexture(scene, key, frames);
  for (const [id, relic] of Object.entries(drawRelics())) addTexture(scene, `relic-${id}`, [relic]);
  for (const [id, seal] of Object.entries(drawSeals())) addTexture(scene, `seal-${id}`, [seal]);
}

/** Penombra a gradini con la luce della lanterna al centro. */
export function createLantern(scene: Phaser.Scene, key = 'lantern'): void {
  if (scene.textures.exists(key)) return;
  const w = 520; const h = 360;
  const texture = scene.textures.createCanvas(key, w, h)!;
  const rings = [[400, 0.5], [118, 0.4], [96, 0.28], [76, 0.16], [56, 0.06], [40, 0]] as const;
  for (const [radius, alpha] of rings) {
    for (let y = -radius; y <= radius; y += 2) {
      const half = Math.round(Math.sqrt(radius * radius - y * y) / 2) * 2;
      texture.context.clearRect(w / 2 - half, h / 2 + y, half * 2, 2);
      if (alpha) { texture.context.fillStyle = `rgba(20,12,44,${alpha})`; texture.context.fillRect(w / 2 - half, h / 2 + y, half * 2, 2); }
    }
  }
  texture.refresh();
}

export function drawBackdrop(): Pix {
  const p = new Pix(240, 160);
  const order = [0, 2, 3, 1];
  /** Fasce di colore con passaggio a retino. */
  const bands = (colors: readonly string[], from: number, to: number) => {
    for (let y = from; y < to; y += 1) for (let x = 0; x < 240; x += 1) {
      const level = ((y - from) / (to - from)) * (colors.length - 1); const base = Math.floor(level);
      p.dot(colors[Math.min(colors.length - 1, base + ((level - base) * 4 > order[(x % 2) + (y % 2) * 2]! + 0.5 ? 1 : 0))]!, x, y);
    }
  };
  bands(['#1f1838', '#2b2250', '#3d2d66', '#5a3f7c', '#7c5688', '#94708e'], 0, 88);
  for (let i = 0; i < 34; i += 1) p.dot(i % 4 ? '#9a8cc0' : '#f1e8d6', noise(i, 1) * 240, noise(i, 2) * 40);
  // falce di luna velata
  for (let y = -10; y <= 10; y += 1) for (let x = -10; x <= 10; x += 1) if (x * x + y * y <= 90) p.dot((x - 5) ** 2 + (y + 3) ** 2 <= 74 ? '#3a2b62' : '#f2dcb0', 40 + x, 24 + y);
  // colline e, in alto al centro, la tana di Bandecus
  const ridge = (c: string, base: number, tall: number, size: number, salt: number) => { for (let x = 0; x < 240; x += 1) { const y = Math.round(base - blotch(x, 0, size, salt) * tall); p.rect(c, x, y, 1, 100 - y); } };
  ridge('#54407a', 76, 26, 58, 5);
  p.poly('#54407a', [[84, 80], [108, 52], [134, 52], [160, 80]]);
  // la Serra Grande: cupola di vetro con costole di ferro, lastre mancanti e luce verde all'interno
  p.rect('#473468', 96, 46, 50, 9).ellipse('#5f5288', 121, 46, 24, 20).poly('#54407a', [[84, 80], [105, 55], [137, 55], [160, 80]]).rect('#473468', 96, 47, 50, 8);
  for (let y = 27; y < 47; y += 1) for (let x = 97; x < 146; x += 1) {
    const d = ((x - 121) / 24) ** 2 + ((y - 46) / 20) ** 2;
    if (d <= 1 && ((x - 121) / 15) ** 2 + ((y - 47) / 11) ** 2 < 1 && (x + y) % 2) p.dot('#8fae5a', x, y);
    if (d <= 1 && ((x > 129 && x < 135 && y > 31 && y < 38) || (x > 106 && x < 111 && y > 36 && y < 41))) p.dot('#33254e', x, y);
  }
  for (const w of [24, 15, 5]) for (let y = 0; y <= 20; y += 1) { const half = w * Math.sqrt(1 - (y / 20) ** 2); p.dot('#3a2b58', 121 - half, 46 - y).dot('#3a2b58', 121 + half, 46 - y); }
  p.line('#3a2b58', [[99, 38], [143, 38]]).line('#3a2b58', [[106, 31], [136, 31]]).rect('#3a2b58', 97, 46, 49, 1).rect('#473468', 119, 23, 4, 4).rect('#a8d050', 118, 49, 6, 6);
  ridge('#4b3a6a', 84, 18, 34, 8);
  // case sfondate di Rovoscuro
  const house = (x: number, w: number, h: number, c: string, lit: boolean, ruined: boolean) => {
    const y = 88 - h; const roof = Math.round(w * 0.45);
    p.rect(c, x, y, w, h);
    if (ruined) p.poly(c, [[x - 2, y], [x + w * 0.3, y - roof], [x + w * 0.45, y - roof + 4], [x + w * 0.55, y - 2], [x + w * 0.8, y - 3], [x + w, y]]).line(c, [[x + w * 0.45, y - roof + 3], [x + w * 0.75, y - 4]]);
    else p.poly(c, [[x - 2, y], [x + w / 2, y - roof], [x + w + 2, y]]).rect(c, x + w - 6, y - roof - 1, 3, roof);
    p.rect(lit ? '#e0a050' : '#33254e', x + Math.floor(w * 0.3), y + 4, 3, 4);
    if (lit) p.dot('#fbe9a0', x + Math.floor(w * 0.3) + 1, y + 6);
  };
  for (const [x, w, h, lit, ruined] of [[2, 20, 20, false, true], [30, 16, 14, true, false], [54, 22, 17, false, false], [84, 15, 11, false, true], [146, 17, 13, true, false], [170, 22, 19, false, true], [200, 15, 13, false, false], [221, 20, 21, true, true]] as const) house(x, w, h, '#40305e', lit, ruined);
  // nebbia: schiarisce lo sfondo proprio dietro le figure
  for (let y = 66; y < 96; y += 1) for (let x = 0; x < 240; x += 1) {
    const mist = blotch(x, y * 3, 34, 15) + (y - 78) * 0.03;
    if (mist > 0.62 || (mist > 0.45 && (x + y) % 2 === 0)) p.dot(mix(p.get(x, y)!, y > 82 ? '#73907a' : '#8a7f9c', 0.4), x, y);
  }
  // terreno
  const soil = ['#48665a', '#3d5a4e', '#344e46', '#2b423f', '#243738'];
  for (let y = 90; y < 160; y += 1) for (let x = 0; x < 240; x += 1) p.dot(soil[Math.max(0, Math.min(4, Math.floor((y - 90) / 15 + blotch(x, y * 2.5, 22, 19) * 1.6 - 0.6)))]!, x, y);
  for (let x = 0; x < 240; x += 1) { const h = Math.floor(noise(x >> 1, 9) * 4); p.rect('#48665a', x, 90 - h, 1, h + 1); }
  for (let i = 0; i < 170; i += 1) {
    const y = 94 + Math.floor(noise(i, 3) ** 1.2 * 64); const x = Math.floor(noise(i, 4) * 240); const w = 2 + Math.floor((y - 90) / 16);
    const c = p.get(x, y)!; p.rect(mix(c, i % 2 ? '#6f9a6a' : '#171128', 0.22), x, y, w);
    if (i % 5 === 0) p.line(mix(c, '#7fa05a', 0.4), [[x, y], [x - 1, y - 2]]).line(mix(c, '#7fa05a', 0.4), [[x + 2, y], [x + 3, y - 3]]);
  }
  // spiazzi di terra battuta sotto i combattenti
  for (const cx of [66, 176]) {
    for (let y = 98; y <= 124; y += 1) for (let x = cx - 50; x <= cx + 50; x += 1) {
      const d = ((x - cx) / 46) ** 2 + ((y - 112) / 10.5) ** 2 + (blotch(x, y * 2, 6, 23) - 0.5) * 0.35;
      if (d < 1) p.dot(d > 0.84 ? '#4f4a50' : d > 0.5 ? '#7a6c6c' : (x + y) % 2 && d > 0.38 ? '#7a6c6c' : '#8b7b76', x, y);
    }
    for (let i = 0; i < 9; i += 1) p.rect(i % 2 ? '#6a5c60' : '#a09088', cx - 34 + Math.floor(noise(i, cx) * 66), 107 + Math.floor(noise(i, cx, 2) * 10), 3);
    tint(p, '#171128', 0.4, cx, 113, 25, 4);
  }
  // candele consumate ai margini
  for (const [x, y] of [[13, 124], [121, 101], [228, 124]] as const) {
    tint(p, CANDLE, 0.12, x, y, 13, 5); tint(p, CANDLE, 0.18, x, y, 7, 3);
    p.rect('#b8a888', x - 2, y, 5, 1).rect('#f1e8d6', x - 1, y - 5, 3, 5).rect('#c4b498', x + 1, y - 4, 1, 4).rect(CANDLE, x, y - 9, 1, 3).rect(CANDLE, x - 1, y - 8, 3, 2).dot('#fbe9a0', x, y - 7);
  }
  for (let i = 0; i < 46; i += 1) { const x = i * 5.3 + noise(i, 11) * 5; const h = 5 + noise(i, 12) * 9; p.line(i % 3 ? '#2a4a3c' : '#47703f', [[x, 159], [x + noise(i, 13) * 5 - 2, 159 - h]], i % 3 ? 2 : 1); }
  return p;
}
export const createBattleBackdrop = (scene: Phaser.Scene): void => addTexture(scene, 'battle-bg', [drawBackdrop()]);
