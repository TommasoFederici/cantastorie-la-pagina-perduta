// Esporta i disegni in PNG: node tools/preview-art.mjs <heroes|cultists|bosses|creatures|goblins|walkers|props|relics|seals|curios|dragon|ground|world|mappa|stanze:modulo|backdrop|torre|endings|fx:ludo|fx:sigrid|fx:axel|fx:esau|fx:foes|fx:status|fx:entrance> <file.png> [scala]
import { writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';
import { createServer } from 'vite';

const [what, out, scaleArg] = process.argv.slice(2);
const server = await createServer({ server: { middlewareMode: true, ws: false, hmr: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true }, cacheDir: `node_modules/.vite-preview-${process.pid}` });
const load = (path) => server.ssrLoadModule(path);
let sprites; let columns = 5; let scale = 4;
if (what === 'heroes') { const art = await load('/src/art/heroArt.ts'); sprites = Object.values({ ...art.HERO_ART, ...art.OUTFIT_ART }).flatMap((f) => [f(), f(true)]); columns = 4; scale = 6; }
else if (what === 'cultists') { sprites = Object.values((await load('/src/art/cultistArt.ts')).CULTIST_ART).map((f) => f()); scale = 6; }
else if (what === 'bosses') { const { BOSS_ART } = await load('/src/art/bossArt.ts'); sprites = [BOSS_ART.cocciniglia(), BOSS_ART.cocciniglia('rovo'), BOSS_ART.cocciniglia('ossa'), BOSS_ART.broumotto(), BOSS_ART.broumotto('riposo'), BOSS_ART.gramigna(), BOSS_ART.gramigna('spoglia'), BOSS_ART.bandecus(), BOSS_ART.bandecus('offeso')]; columns = 4; scale = 5; }
else if (what === 'goblins') { sprites = Object.values((await load('/src/art/goblinArt.ts')).GOBLIN_ART).map((f) => f()); scale = 6; }
else if (what === 'frana') { const art = await load('/src/art/caveBackdrop.ts'); sprites = [art.drawLandslide(), art.drawFallenTrunk()]; columns = 2; scale = 8; }
else if (what === 'dragon') { sprites = (await load('/src/art/bossArt.ts')).drawMapDragon(); columns = 2; scale = 6; }
else if (what === 'seals') { sprites = Object.values((await load('/src/art/world.ts')).drawSeals()); columns = 3; scale = 8; }
else if (what === 'curios') { // su erba e su terra di collina: in alto a misura reale, sotto ingranditi 4 volte
  const { Grid } = await load('/src/core/grid.ts'); const { drawGround } = await load('/src/art/world.ts'); const { Pix } = await load('/src/art/pixels.ts');
  const curios = Object.values((await load('/src/art/curios.ts')).drawCurios()).flat();
  const strip = (look, from) => { // l'erba in basso, la collina viola in alto
    const ground = drawGround(new Grid(Array.from({ length: 12 }, () => '.'.repeat(curios.length * 2))), look);
    const out = new Pix(ground.w, 40);
    for (let y = 0; y < out.h; y += 1) for (let x = 0; x < out.w; x += 1) out.dot(ground.get(x, from + y), x, y);
    curios.forEach((pix, i) => pix.each((c, x, y) => out.dot(c, i * 32 + 16 - pix.w / 2 + x, 36 - pix.h + y)));
    return out;
  };
  const strips = [strip({}, 0), strip({ hill: true }, 8)];
  const sheet = new Pix(strips[0].w * 4, strips.length * strips[0].h * 5);
  strips.forEach((s, n) => s.each((c, x, y) => { sheet.dot(c, x, n * s.h + y); sheet.rect(c, x * 4, strips.length * s.h + n * s.h * 4 + y * 4, 4, 4); }));
  sprites = [sheet]; columns = 1; scale = 1;
}
else if (what === 'torre') { sprites = [(await load('/src/art/backdrops.ts')).drawTowerBackdrop()]; columns = 1; }
else if (what === 'endings') { sprites = Object.values((await load('/src/art/backdrops.ts')).drawEndings()); columns = 1; scale = 3; }
else if (what === 'creatures') { sprites = Object.values((await load('/src/art/creatureArt.ts')).CREATURE_ART).map((f) => f()); columns = 4; scale = 6; }
else if (what === 'walkers') { const m = await load('/src/art/walkers.ts'); sprites = m.WALKER_IDS.flatMap((id) => [...m.walkerFrames(id), ...(['esau', 'sigrid', 'ludo', 'axel'].includes(id) ? m.walkerFrames(id, true) : [])]); columns = 13; scale = 5; }
else if (what === 'props') { sprites = Object.values((await load('/src/art/world.ts')).drawProps()).flat(); columns = 8; scale = 6; }
else if (what?.startsWith('fx:')) { const name = what.slice(3); sprites = Object.values((await load(`/src/fx/${name}.ts`))[name].sheets).flatMap((draw) => draw()); columns = 6; scale = 4; }
else if (what === 'relics') { sprites = Object.values((await load('/src/art/world.ts')).drawRelics()); columns = 4; scale = 6; }
else if (what === 'backdrop') { sprites = [(await load('/src/art/world.ts')).drawBackdrop()]; columns = 1; }
else if (what === 'world' || what === 'mappa') { // la mappa intera con gli arredi, come nel gioco; 'mappa' aggiunge chi ci abita a inizio partita
  const { Grid } = await load('/src/core/grid.ts'); const { WORLD_MAP } = await load('/src/data/world.ts'); const art = await load('/src/art/world.ts');
  const { GATE } = await load('/src/data/village.ts'); const { MAPS } = await load('/src/data/maps.ts');
  const grid = new Grid(WORLD_MAP); const ground = art.drawGround(grid, MAPS[0].look); const props = art.drawProps(); const visible = art.visibleTiles(grid);
  const stamp = (pix, cx, bottom) => pix.each((c, x, y) => ground.dot(c, Math.round(cx - pix.w / 2) + x, bottom - pix.h + y));
  for (let y = 0; y < grid.height; y += 1) for (let x = 0; x < grid.width; x += 1) {
    const kind = grid.at({ x, y }); const prop = art.PROPS[kind];
    if (prop && visible(x, y)) stamp(props[prop.key][prop.frames ? (x * 7 + y * 13) % prop.frames : 0], x * 16 + 8 + (prop.dx ?? 0), y * 16 + 16);
    if (kind === 'well' && grid.at({ x: x - 1, y }) !== 'well') stamp(props.well[0], x * 16 + 16, y * 16 + 16);
    if (x === GATE.x && y === GATE.y) stamp(props.gate[0], x * 16 + 48, y * 16 + 16);
  }
  if (what === 'mappa') {
    const { walkerFrames, walkerFrame } = await load('/src/art/walkers.ts'); const world = await load('/src/data/world.ts');
    const { BOSS_IDS, BOSSES } = await load('/src/data/bosses.ts'); const { RELIC_SPOTS } = await load('/src/data/village.ts');
    const people = [[world.ORTICA, 'ortica'], ...world.POSTS.map((post) => [post.cell, post.foe, post.facing]), ...BOSS_IDS.map((id) => [BOSSES[id].cell, id]), [world.START, 'sigrid'],
      ...world.PRISONS.map(({ cell }, i) => [cell, ['ludo', 'axel', 'esau'][i]])];
    for (const [cell, id, facing = 'down'] of people.sort((a, b) => a[0].y - b[0].y)) stamp(walkerFrames(id)[walkerFrame(facing, 0)], cell.x * 16 + 8, cell.y * 16 + 16);
    for (const [id, pix] of Object.entries(art.drawRelics())) stamp(pix, RELIC_SPOTS[id].cell.x * 16 + 8, RELIC_SPOTS[id].cell.y * 16 + 16);
  }
  sprites = [ground]; columns = 1; scale = 1;
}
else if (what?.startsWith('stanze:')) { // tutte le mappe esportate da un modulo, con gli arredi: stanze:src/data/interiors/west.ts
  const { Grid } = await load('/src/core/grid.ts'); const art = await load('/src/art/world.ts'); const { propFrame } = await load('/src/art/terrain.ts'); const props = art.drawProps(); const { drawMapDragon } = await load('/src/art/bossArt.ts');
  const { WITH_PAPERS } = await load('/src/art/tiles/interior.ts'); const { BOOKS } = await load('/src/data/books.ts');
  const maps = Object.values(await load('/' + what.slice(7))).flat().map((v) => v?.map ?? v).filter((v) => v?.rows);
  sprites = maps.map(({ id, rows, look }) => {
    const papers = BOOKS.find((book) => book.map === id)?.at;
    const grid = new Grid(rows); const ground = art.drawGround(grid, look);
    for (let y = 0; y < grid.height; y += 1) for (let x = 0; x < grid.width; x += 1) {
      const kind = grid.at({ x, y }); const prop = art.PROPS[kind]; if (!prop) continue;
      const frame = propFrame(prop, kind, x, y, (a, b) => grid.at({ x: a, y: b })); if (frame === undefined) continue;
      const read = papers?.x === x && papers.y === y ? WITH_PAPERS[kind] : undefined;
      const pix = props[read ?? prop.key][frame]; const cx = x * 16 + 8 + (prop.dx ?? (prop.wide ? 8 : 0));
      pix.each((c, a, b) => ground.dot(c, Math.round(cx - pix.w / 2) + a, y * 16 + 16 - pix.h + b));
    }
    // Bandecus è un disegno solo, dall'angolo in basso a sinistra.
    const lair = rows.flatMap((row, y) => (row.includes('B') ? [{ x: row.indexOf('B'), y }] : [])).pop();
    if (lair) { const pix = drawMapDragon()[0]; pix.each((c, a, b) => ground.dot(c, lair.x * 16 + 32 - pix.w / 2 + a, lair.y * 16 + 16 - pix.h + b)); }
    return ground;
  }); columns = 3; scale = 2;
}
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
