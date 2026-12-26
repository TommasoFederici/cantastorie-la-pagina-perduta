// Misura la difficoltà con migliaia di scontri simulati, un processo per gruppo di casi:
// node tools/measure.mjs [capi|bandecus|goblin|guardiani|duelli|strada ...]
// Stampa una tabella in Markdown per sezione. Senza argomenti le fa tutte.
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const load = async () => {
  const server = await createServer({ root, configFile: false, server: { middlewareMode: true, ws: false, hmr: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true }, cacheDir: `node_modules/.vite-measure-${process.pid}` });
  const { CASES } = await server.ssrLoadModule('/tests/measures.ts');
  return { server, CASES };
};
if (process.send) {
  const { server, CASES } = await load();
  process.on('message', (index) => { if (index === undefined || index === null) return void server.close().then(() => process.exit(0)); process.send({ index, row: CASES[index].run() }); });
  process.send({ ready: true });
} else {
  const { server, CASES } = await load();
  await server.close();
  const wanted = process.argv.slice(2);
  const queue = CASES.map((_, index) => index).filter((index) => !wanted.length || wanted.includes(CASES[index].section));
  // I casi lunghi per primi, così nessun processo resta indietro da solo.
  const weight = { strada: 0, bandecus: 1, capi: 2, goblin: 3 };
  queue.sort((a, b) => (weight[CASES[a].section] ?? 9) - (weight[CASES[b].section] ?? 9));
  const rows = [];
  const jobs = Math.max(1, Math.min(queue.length, Math.floor(availableParallelism() / 2)));
  await Promise.all(Array.from({ length: jobs }, () => new Promise((done, fail) => {
    const child = fork(fileURLToPath(import.meta.url));
    child.on('message', ({ index, row }) => { if (row) rows[index] = row; child.send(queue.length ? queue.shift() : null); });
    child.on('exit', (code) => (code ? fail(new Error(`Misura interrotta (${code})`)) : done()));
  })));
  for (const section of new Set(CASES.map((item) => item.section))) {
    const list = CASES.map((item, index) => ({ ...item, row: rows[index] })).filter((item) => item.section === section && item.row);
    if (!list.length) continue;
    const columns = Object.keys(list[0].row);
    console.log(`\n**${section}**\n\n| Caso | ${columns.join(' | ')} |\n|---|${columns.map(() => '---').join('|')}|`);
    for (const { name, row } of list) console.log(`| ${name} | ${columns.map((column) => row[column]).join(' | ')} |`);
  }
}
