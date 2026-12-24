// Esporta l'animazione di una mossa come sequenza di fotogrammi, con i movimenti di Phaser simulati:
// node tools/preview-fx.mjs "<mossa>" <file.png> [chi la usa] [bersaglio] [hit|crit|half|miss|fumble|support] [ms tra i fotogrammi]
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { deflateSync, crc32 } from 'node:zlib';
import { createServer } from 'vite';

const [move, out, user = 'ludo', target = 'novizio', result = 'hit', stepArg = '80'] = process.argv.slice(2);
const HEROES = ['esau', 'sigrid', 'ludo', 'axel'];
const EASE = createRequire(import.meta.url)('../node_modules/phaser/src/math/easing/EaseMap.js');
const server = await createServer({ server: { middlewareMode: true, ws: false, hmr: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true }, cacheDir: `node_modules/.vite-preview-${process.pid}` });
const load = (path) => server.ssrLoadModule(path);
const { Stage, DEPTH, GROUND, HOME } = await load('/src/fx/stage.ts');
const art = { ...(await load('/src/art/heroArt.ts')).HERO_ART, ...(await load('/src/art/cultistArt.ts')).CULTIST_ART, ...(await load('/src/art/creatureArt.ts')).CREATURE_ART, ...(await load('/src/art/bossArt.ts')).BOSS_ART };
const sheets = {}; let fx;
for (const name of ['ludo', 'sigrid', 'axel', 'esau', 'foes', 'status']) { const pack = (await load(`/src/fx/${name}.ts`))[name]; Object.assign(sheets, pack.sheets); fx ??= pack.moves[move]; }
const back = (await load('/src/art/world.ts')).drawBackdrop();
await server.close();
if (!fx) throw new Error(`Mossa senza animazione: ${move}`);

// Scena finta: basta ciò che usa Stage.
const cache = {}; const objects = []; const tweens = new Set(); const timers = new Set(); let now = 0;
class Sprite {
  constructor(frames, x, y) { Object.assign(this, { frames, x, y, n: 0, alpha: 1, angle: 0, scaleX: 1, scaleY: 1, flipX: false, visible: true, depth: 0, ox: 0.5, oy: 0.5 }); objects.push(this); }
  set scale(v) { this.scaleX = v; this.scaleY = v; } get scale() { return this.scaleX; }
  setTexture(key) { const [, id, look] = key.split('-'); this.frames = [art[id](look)]; this.texture = { key }; return this; }
  setFrame(n) { if (!this.frames[n]) throw new Error(`Fotogramma ${n} mancante`); this.n = n; return this; }
  setAlpha(v) { this.alpha = v; return this; } setAngle(v) { this.angle = v; return this; } setDepth(v) { this.depth = v; return this; }
  setFlipX(v) { this.flipX = v; return this; } toggleFlipX() { this.flipX = !this.flipX; return this; } setVisible(v) { this.visible = v; return this; }
  setOrigin(x, y = x) { this.ox = x; this.oy = y; return this; } setScale(x, y = x) { this.scaleX = x; this.scaleY = y; return this; }
  setPosition(x, y) { this.x = x; this.y = y; return this; } setX(x) { this.x = x; return this; } setY(y) { this.y = y; return this; }
  destroy() { const i = objects.indexOf(this); if (i >= 0) objects.splice(i, 1); }
}
const scene = {
  add: {
    image: (x, y, key, frame) => { const name = key.replace('fx-', ''); if (!sheets[name]) throw new Error(`Disegno mancante: ${name}`); return new Sprite(cache[name] ??= sheets[name](), x, y).setFrame(frame ?? 0); },
    rectangle: (x, y, w, h, color) => { const s = new Sprite([], x, y); s.fill = { w, h, rgb: [color >> 16, (color >> 8) & 255, color & 255] }; return s; },
  },
  tweens: { add: ({ targets, duration, ease = 'Linear', onComplete, onStop, ...end }) => {
    if (!EASE[ease]) throw new Error(`Andamento sconosciuto: ${ease}`);
    const list = [targets].flat().map((t) => ({ t, from: Object.fromEntries(Object.keys(end).map((k) => [k, t[k]])) }));
    const tween = { start: now, duration, run(k) { for (const { t, from } of list) for (const key of Object.keys(end)) t[key] = from[key] + (end[key] - from[key]) * EASE[ease](k); }, done: onComplete, isActive: () => tweens.has(tween), stop() { tweens.delete(tween); onStop?.(); } };
    tweens.add(tween); return tween;
  } },
  time: { delayedCall: (ms, done) => { const timer = { at: now + ms, done, remove: () => timers.delete(timer) }; timers.add(timer); return timer; } },
};
const side = HEROES.includes(user) ? 'hero' : 'enemy'; const other = side === 'hero' ? 'enemy' : 'hero';
const fighter = (id, at) => new Sprite([], HOME[at], GROUND).setTexture(`fight-${id}`).setOrigin(0.5, 1).setDepth(DEPTH.fighter).setFlipX(at === 'enemy');
const actor = fighter(user, side); actor.x += side === 'hero' ? 10 : -10;
const victim = fighter(target, other);

const W = 240; const H = 130;
function shot() {
  const px = new Float32Array(W * H * 3);
  back.each((c, x, y) => { if (x < W && y < H) put(px, x, y, hex(c), 1); });
  for (const o of [...objects].sort((a, b) => a.depth - b.depth)) {
    if (!o.visible || o.alpha <= 0) continue;
    if (o.fill) { for (let y = 0; y < Math.min(H, o.fill.h); y += 1) for (let x = 0; x < o.fill.w; x += 1) put(px, x, y, o.fill.rgb, o.alpha); continue; }
    const pix = o.frames[o.n]; const a = (-o.angle * Math.PI) / 180; const r = Math.ceil(Math.hypot(pix.w * o.scaleX, pix.h * o.scaleY));
    for (let y = Math.max(0, Math.floor(o.y - r)); y < Math.min(H, o.y + r); y += 1) for (let x = Math.max(0, Math.floor(o.x - r)); x < Math.min(W, o.x + r); x += 1) {
      const dx = x + 0.5 - o.x; const dy = y + 0.5 - o.y;
      let u = Math.floor((dx * Math.cos(a) - dy * Math.sin(a)) / o.scaleX + pix.w * o.ox); const v = Math.floor((dx * Math.sin(a) + dy * Math.cos(a)) / o.scaleY + pix.h * o.oy);
      if (o.flipX) u = pix.w - 1 - u;
      const c = pix.get(u, v); if (c) put(px, x, y, hex(c), Math.min(1, o.alpha));
    }
  }
  return px;
}
const seen = new Map();
function hex(c) { let v = seen.get(c); if (!v) { const h = c.length === 4 ? [...c.slice(1)].map((d) => d + d).join('') : c.slice(1); v = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); seen.set(c, v); } return v; }
function put(px, x, y, rgb, a) { const i = (y * W + x) * 3; for (let k = 0; k < 3; k += 1) px[i + k] = px[i + k] * (1 - a) + rgb[k] * a; }

const stage = new Stage(scene, side, actor, victim, result);
const shots = []; let contact; let failure;
fx.play(stage).then(() => { contact ??= now; }, (error) => { failure = error; });
const every = Number(stepArg); const settle = () => new Promise((done) => { setImmediate(done); });
if (result === 'miss') scene.time.delayedCall(60, () => scene.tweens.add({ targets: victim, x: HOME[other] + (other === 'enemy' ? 14 : -14), duration: 130 }));
for (; now <= 4000; now += 10) {
  await settle();
  for (const t of [...timers]) if (t.at <= now) { timers.delete(t); t.done(); }
  for (const t of [...tweens]) { const k = Math.min(1, (now - t.start) / Math.max(1, t.duration)); t.run(k); if (k === 1) { tweens.delete(t); t.done?.(); } }
  await settle();
  if (failure) throw failure;
  if (now % every === 0) shots.push(shot());
  if (contact !== undefined && now >= contact + 400) break;
}
if (contact === undefined) throw new Error('La mossa non finisce entro 4 secondi');
stage.end();

const columns = 4; const scale = 2; const gap = 4; const rows = Math.ceil(shots.length / columns);
const w = columns * (W * scale + gap); const h = rows * (H * scale + gap);
const raw = Buffer.alloc((w * 3 + 1) * h, 255); for (let y = 0; y < h; y += 1) raw[y * (w * 3 + 1)] = 0;
shots.forEach((px, n) => { for (let y = 0; y < H * scale; y += 1) for (let x = 0; x < W * scale; x += 1) for (let k = 0; k < 3; k += 1) {
  raw[(Math.floor(n / columns) * (H * scale + gap) + y) * (w * 3 + 1) + 1 + ((n % columns) * (W * scale + gap) + x) * 3 + k] = px[(Math.floor(y / scale) * W + Math.floor(x / scale)) * 3 + k];
} });
const chunk = (type, data) => { const body = Buffer.concat([Buffer.from(type), data]); const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body)); return Buffer.concat([len, body, crc]); };
const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head.set([8, 2, 0, 0, 0], 8);
writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log(`${move}: contatto a ${contact} ms, ${shots.length} fotogrammi ogni ${every} ms`);
