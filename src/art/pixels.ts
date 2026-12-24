import type * as Phaser from 'phaser';

/** Scuro, medio, chiaro. */
export type Ramp = readonly [string, string, string];
export type Point = readonly [x: number, y: number];
export const INK = '#140e20';

/** Piccola tela a pixel: niente sfumature, bordi netti. */
export class Pix {
  private readonly data: (string | undefined)[];
  constructor(readonly w: number, readonly h: number) { this.data = new Array<string | undefined>(w * h); }

  /** Da righe di testo: una lettera per colore, il punto è trasparente. */
  static of({ colors, rows }: { colors: readonly string[]; rows: readonly string[] }): Pix {
    const p = new Pix(rows[0]!.length, rows.length);
    rows.forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.') p.dot(colors[parseInt(c, 36)]!, x, y); }));
    return p;
  }

  get(x: number, y: number): string | undefined { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.data[y * this.w + x] : undefined; }
  dot(c: string, x: number, y: number): this {
    const px = Math.round(x); const py = Math.round(y);
    if (px >= 0 && py >= 0 && px < this.w && py < this.h) this.data[py * this.w + px] = c;
    return this;
  }
  rect(c: string, x: number, y: number, w = 1, h = 1): this {
    for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) this.dot(c, x + i, y + j);
    return this;
  }
  ellipse(c: string, cx: number, cy: number, rx: number, ry: number): this {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y += 1) for (let x = Math.floor(cx - rx); x <= cx + rx; x += 1) {
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) this.dot(c, x, y);
    }
    return this;
  }
  /** Volume tondo con luce da in alto a sinistra. */
  ball([dark, mid, light]: Ramp, cx: number, cy: number, rx: number, ry: number): this {
    return this.ellipse(dark, cx, cy, rx, ry).ellipse(mid, cx - rx * 0.14, cy - ry * 0.14, rx * 0.84, ry * 0.84)
      .ellipse(light, cx - rx * 0.34, cy - ry * 0.38, rx * 0.4, ry * 0.36);
  }
  poly(c: string, points: readonly Point[]): this {
    const ys = points.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y += 1) {
      const hits: number[] = [];
      points.forEach(([x1, y1], i) => {
        const [x2, y2] = points[(i + 1) % points.length]!;
        if ((y1 <= y + 0.5) !== (y2 <= y + 0.5)) hits.push(x1 + ((y + 0.5 - y1) / (y2 - y1)) * (x2 - x1));
      });
      hits.sort((a, b) => a - b);
      for (let i = 0; i + 1 < hits.length; i += 2) for (let x = Math.round(hits[i]!); x < Math.round(hits[i + 1]!); x += 1) this.dot(c, x, y);
    }
    return this;
  }
  line(c: string, points: readonly Point[], thick = 1): this {
    for (let i = 0; i + 1 < points.length; i += 1) {
      const [x1, y1] = points[i]!; const [x2, y2] = points[i + 1]!;
      const steps = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) * 1.5));
      for (let s = 0; s <= steps; s += 1) {
        const x = x1 + ((x2 - x1) * s) / steps; const y = y1 + ((y2 - y1) * s) / steps;
        if (thick === 1) this.dot(c, x, y); else this.ellipse(c, x, y, thick / 2, thick / 2);
      }
    }
    return this;
  }
  /** Arto o ramo con ombra e luce. */
  limb([dark, mid, light]: Ramp, points: readonly Point[], thick: number): this {
    this.line(dark, points, thick);
    this.line(mid, points.map(([x, y]) => [x - 0.6, y - 0.6] as const), thick - 1.6);
    return this.line(light, points.map(([x, y]) => [x - thick / 4, y - thick / 4] as const));
  }
  outline(c: string = INK): this {
    const edge: number[] = [];
    for (let y = 0; y < this.h; y += 1) for (let x = 0; x < this.w; x += 1) {
      if (!this.get(x, y) && (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1))) edge.push(y * this.w + x);
    }
    for (const i of edge) this.data[i] = c;
    return this;
  }
  mirrored(): Pix {
    const out = new Pix(this.w, this.h);
    this.each((c, x, y) => out.dot(c, this.w - 1 - x, y));
    return out;
  }
  each(visit: (c: string, x: number, y: number) => void): void {
    this.data.forEach((c, i) => { if (c) visit(c, i % this.w, Math.floor(i / this.w)); });
  }
}

/** Crea una texture con un fotogramma per ogni tela, affiancate. */
export function addTexture(scene: Phaser.Scene, key: string, frames: readonly Pix[]): void {
  if (scene.textures.exists(key)) return;
  const { w, h } = frames[0]!;
  const texture = scene.textures.createCanvas(key, w * frames.length, h);
  if (!texture) throw new Error(`Texture ${key} non creata`);
  // Scrivere i pixel tutti insieme è molto più veloce: conta per il terreno, che ne ha milioni.
  const rgb = new Map<string, number>();
  const image = texture.context.createImageData(w * frames.length, h);
  frames.forEach((frame, i) => {
    frame.each((c, x, y) => {
      let value = rgb.get(c);
      if (value === undefined) { value = parseInt(c.length === 4 ? [...c.slice(1)].map((d) => d + d).join('') : c.slice(1), 16); rgb.set(c, value); }
      image.data.set([value >> 16, (value >> 8) & 255, value & 255, 255], (y * w * frames.length + i * w + x) * 4);
    });
    texture.add(i, 0, i * w, 0, w, h);
  });
  texture.context.putImageData(image, 0, 0);
  texture.refresh();
}

/** Rumore ripetibile in [0, 1) per variare le caselle. */
export function noise(x: number, y: number, salt = 0): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + salt * 74.7) * 43758.5453;
  return n - Math.floor(n);
}
