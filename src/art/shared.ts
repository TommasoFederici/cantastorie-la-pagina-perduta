import type { Pix, Point, Ramp } from './pixels';

// Materiali e parti comuni alle figure da battaglia.
export const STEEL: Ramp = ['#5b6478', '#98a3b8', '#e2e8f2'];
export const WOOD: Ramp = ['#4b3340', '#80594a', '#a87c5e'];
export const BONE: Ramp = ['#8c8474', '#c4bba4', '#ece5d0'];
export const LEAF: Ramp = ['#22382d', '#3f6640', '#6f9a4c'];
export const ROBE: Ramp = ['#16271f', '#2a4837', '#44704f'];
export const SKIN: Ramp = ['#a07a64', '#d3a88c', '#efcdb0'];
export const FUR: Ramp = ['#8c7c6a', '#c4b5a0', '#ece2d0'];

export function legs(p: Pix, pants: Ramp, boots: Ramp, top: number, spread = 5): void {
  p.limb(pants, [[29, top], [29 - spread + 1, 54]], 8).limb(pants, [[35, top], [35 + spread, 54]], 8);
  p.limb(boots, [[29 - spread, 52], [29 - spread, 59], [32 - spread, 60]], 7).limb(boots, [[35 + spread, 52], [35 + spread, 59], [39 + spread, 60]], 7);
}
export function face(p: Pix, skin: Ramp, x: number, y: number, eye = '#1b1430', r = 7): void {
  p.ball(skin, x, y, r, r + 1);
  p.rect(skin[0], x + r - 1, y + 1, 2, 2);
  p.rect('#f4efe6', x, y, 2, 2).rect('#f4efe6', x + 4, y, 2, 2).rect(eye, x + 1, y, 1, 2).rect(eye, x + 5, y, 1, 2);
  p.rect(skin[0], x + 1, y + 4, 4, 1);
}
export function flame(p: Pix, x: number, y: number, s = 1): void {
  p.ellipse('#c8402f', x, y, 6 * s, 6 * s).poly('#c8402f', [[x - 5 * s, y], [x - 1, y - 13 * s], [x + 5 * s, y]]);
  p.ellipse('#f2a541', x, y + 1, 4 * s, 4 * s).poly('#f2a541', [[x - 3 * s, y], [x, y - 8 * s], [x + 3 * s, y]]);
  p.ellipse('#fbe9a0', x, y + 2, 2 * s, 2 * s);
}
export function spark(p: Pix, points: readonly Point[], outer: string, inner: string): void { p.line(outer, points, 3).line(inner, points); }
