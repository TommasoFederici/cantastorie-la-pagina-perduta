// Esporta i disegni in PNG: node tools/preview-art.mjs <heroes|cultists|creatures|walkers|props|ground|backdrop> <file.png> [scala]
import { writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';
import { createServer } from 'vite';

const [what, out, scaleArg] = process.argv.slice(2);
const server = await createServer({ server: { middlewareMode: true, ws: false, hmr: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true }, cacheDir: `node_modules/.vite-preview-${process.pid}` });
const load = (path) => server.ssrLoadModule(path);
let sprites; let columns = 5; let scale = 4;
if (what === 'heroes') { sprites = Object.values((await load('/src/art/heroArt.ts')).HERO_ART).map((f) => f()); columns = 4; scale = 6; }
else if (what === 'cultists') { sprites = Object.values((await load('/src/art/cultistArt.ts')).CULTIST_ART).map((f) => f()); scale = 6; }
else if (what === 'creatures') { sprites = Object.values((await load('/src/art/creatureArt.ts')).CREATURE_ART).map((f) => f()); columns = 4; scale = 6; }
else if (what === 'walkers') { const m = await load('/src/art/walkers.ts'); sprites = m.WALKER_IDS.flatMap((id) => m.walkerFrames(id)); columns = 13; scale = 5; }
else if (what === 'props') { sprites = Object.values((await load('/src/art/world.ts')).drawProps()).flat(); columns = 8; scale = 6; }
else if (what === 'backdrop') { sprites = [(await load('/src/art/world.ts')).drawBackdrop()]; columns = 1; }
else if (what === 'ground') {
  const { Grid } = await load('/src/core/grid.ts'); const { CAMP_MAP } = await load('/src/data/camp.ts');
  sprites = [(await load('/src/art/world.ts')).drawGround(new Grid(CAMP_MAP))]; columns = 1; scale = 2;
} else throw new Error('Cosa esporto?');
await server.close();
if (scaleArg) scale = Number(scaleArg);

const cw = Math.max(...sprites.map((s) => s.w)) + 2; const ch = Math.max(...sprites.map((s) => s.h)) + 2;
const w = cw * columns * scale; const h = ch * Math.ceil(sprites.length / columns) * scale;
const rgb = Buffer.alloc((w * 3 + 1) * h);
const put = (x, y, r, g, b) => { for (let j = 0; j < scale; j += 1) for (let i = 0; i < scale; i += 1) { const o = (y * scale + j) * (w * 3 + 1) + 1 + (x * scale + i) * 3; rgb[o] = r; rgb[o + 1] = g; rgb[o + 2] = b; } };
for (let y = 0; y < h / scale; y += 1) for (let x = 0; x < w / scale; x += 1) put(x, y, 77, 90, 76);
sprites.forEach((s, n) => s.each((c, x, y) => {
  const hex = c.length === 4 ? [...c.slice(1)].map((d) => d + d).join('') : c.slice(1);
  put((n % columns) * cw + 1 + x, Math.floor(n / columns) * ch + 1 + y, ...[0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)));
}));
const chunk = (type, data) => { const body = Buffer.concat([Buffer.from(type), data]); const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body)); return Buffer.concat([len, body, crc]); };
const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head.set([8, 2, 0, 0, 0], 8);
writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(rgb)), chunk('IEND', Buffer.alloc(0))]));
console.log(out, `${w}x${h}`);
