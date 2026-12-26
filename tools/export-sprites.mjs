// Esporta nemici ed eroi da battaglia, un PNG ciascuno, ingranditi e su fondo magenta: node tools/export-sprites.mjs [cartella]
import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';
import { createServer } from 'vite';

const out = process.argv[2] ?? 'img';
const server = await createServer({ server: { middlewareMode: true, ws: false, hmr: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true }, cacheDir: `node_modules/.vite-preview-${process.pid}` });
const load = (path) => server.ssrLoadModule(path);
const { DRAWN_CREATURES } = await load('/src/art/creatureArt.ts'); const { DRAWN_CULTISTS } = await load('/src/art/cultistArt.ts'); const { DRAWN_BOSSES: BOSS_ART } = await load('/src/art/bossArt.ts'); const { DRAWN_GOBLINS } = await load('/src/art/goblinArt.ts'); const { DRAWN_HEROES: HERO_ART } = await load('/src/art/heroArt.ts');
const sprites = Object.entries({ ...DRAWN_CREATURES, ...DRAWN_CULTISTS, ...BOSS_ART, ...DRAWN_GOBLINS }).map(([id, draw]) => [`nemici/${id}`, draw()]);
sprites.push(['nemici/cocciniglia-rovo', BOSS_ART.cocciniglia('rovo')], ['nemici/cocciniglia-ossa', BOSS_ART.cocciniglia('ossa')], ['nemici/broumotto-riposo', BOSS_ART.broumotto('riposo')], ['nemici/gramigna-spoglia', BOSS_ART.gramigna('spoglia')], ['nemici/bandecus-offeso', BOSS_ART.bandecus('offeso')]);
for (const [id, draw] of Object.entries(HERO_ART)) sprites.push([`eroi/${id}`, draw()], [`eroi/${id}-oggetto`, draw(true)]);
await server.close();

const chunk = (type, data) => { const body = Buffer.concat([Buffer.from(type), data]); const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body)); return Buffer.concat([len, body, crc]); };
const rgb = (c) => { const h = c.length === 4 ? [...c.slice(1)].map((d) => d + d).join('') : c.slice(1); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); };
for (const dir of ['nemici', 'eroi']) mkdirSync(`${out}/${dir}`, { recursive: true });
for (const [id, pix] of sprites) {
  const scale = Math.floor(1024 / Math.max(pix.w, pix.h)); const [w, h] = [pix.w * scale, pix.h * scale];
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) raw.set(rgb(pix.get(Math.floor(x / scale), Math.floor(y / scale)) ?? '#ff00ff'), y * (w * 3 + 1) + 1 + x * 3);
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head.set([8, 2, 0, 0, 0], 8);
  writeFileSync(`${out}/${id}.png`, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
  console.log(`${id}.png ${w}x${h}`);
}
