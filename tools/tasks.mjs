// Aiuta il master a non far scontrare i task di ROADMAP.md. Legge tasks.json, non scrive niente.
//   node tools/tasks.mjs verifica               l'elenco è coerente e nessuna ondata si contende un file
//   node tools/tasks.mjs pronti                 cosa si può cominciare adesso
//   node tools/tasks.mjs controlla T10 <ramo>   i file toccati dal ramo sono tutti del task?
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const { base, tasks } = JSON.parse(readFileSync(new URL('../tasks.json', import.meta.url), 'utf8'));
const STATES = ['da-fare', 'in-corso', 'fatto', 'bloccato'];
const byId = new Map(tasks.map((task) => [task.id, task]));
const fail = (lines) => { console.error(lines.join('\n')); process.exit(1); };

/** `*` resta in una cartella, `**` scende anche nelle altre. `!` davanti toglie un file. */
const pattern = (glob) => new RegExp(`^${glob.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*|\*/g, (star) => (star === '**' ? '.*' : '[^/]*'))}$`);
const owns = (task, file) => !task.files.includes(`!${file}`) && task.files.some((glob) => pattern(glob).test(file));
/** File contesi. Basta che uno dei due sia un percorso esatto: due schemi diversi nella stessa ondata non sono ammessi. */
function contested(a, b) {
  const shared = [...a.files.filter((file) => owns(b, file)), ...b.files.filter((file) => owns(a, file))];
  if (a.files.some((file) => file.includes('*')) && b.files.some((file) => file.includes('*'))) shared.push('(schemi con * in entrambi)');
  return [...new Set(shared)];
}
const pairs = (list) => list.flatMap((a, i) => list.slice(i + 1).map((b) => [a, b]));

function check() {
  const errors = [];
  if (byId.size !== tasks.length) errors.push('Due task hanno lo stesso id.');
  for (const { id, wave, after, state, files } of tasks) {
    if (!STATES.includes(state)) errors.push(`${id}: stato sconosciuto "${state}".`);
    if (!files.length) errors.push(`${id}: nessun file assegnato.`);
    for (const other of after) {
      const needed = byId.get(other);
      if (!needed) errors.push(`${id}: dipende da ${other}, che non esiste.`);
      else if (needed.wave >= wave) errors.push(`${id}: dipende da ${other}, che non è in un'ondata precedente.`);
      else if (state !== 'da-fare' && state !== 'bloccato' && needed.state !== 'fatto') errors.push(`${id}: è "${state}" ma ${other} non è fatto.`);
    }
  }
  for (const [a, b] of pairs(tasks)) {
    if (a.wave !== b.wave && !(a.state === 'in-corso' && b.state === 'in-corso')) continue;
    const shared = contested(a, b);
    if (shared.length) errors.push(`${a.id} e ${b.id} si contendono: ${shared.join(', ')}`);
  }
  return errors;
}

const [command, id, branch] = process.argv.slice(2);
if (command === 'verifica') {
  const errors = check();
  if (errors.length) fail(errors);
  console.log(`${tasks.length} task, nessun conflitto.`);
} else if (command === 'pronti') {
  const running = tasks.filter(({ state }) => state === 'in-corso');
  const ready = tasks.filter(({ state, after }) => state === 'da-fare' && after.every((other) => byId.get(other)?.state === 'fatto'));
  if (running.length) console.log(`In corso: ${running.map((task) => task.id).join(', ')}`);
  for (const task of ready) {
    const busy = running.filter((other) => contested(task, other).length);
    console.log(`${busy.length ? 'aspetta' : 'pronto '}  ${task.id}  ondata ${task.wave}  ${task.model}  ${task.title}${busy.length ? `  (file in uso da ${busy.map((other) => other.id).join(', ')})` : ''}`);
  }
  if (!ready.length) console.log('Nessun task pronto.');
} else if (command === 'controlla' && id && branch) {
  const task = byId.get(id);
  if (!task) fail([`Task sconosciuto: ${id}`]);
  // Tre punti: solo ciò che il ramo ha cambiato da quando si è staccato. Senza rinomine si vedono entrambi i percorsi.
  const touched = execFileSync('git', ['diff', '--name-only', '--no-renames', '-z', `${base}...${branch}`], { encoding: 'utf8' }).split('\0').filter(Boolean);
  if (!touched.length) fail([`${branch} non cambia nessun file rispetto a ${base}.`]);
  const strangers = touched.filter((file) => !owns(task, file));
  if (strangers.length) fail([`${id} ha toccato file non suoi:`, ...strangers.map((file) => `  ${file}`)]);
  console.log(`${id}: ${touched.length} file, tutti permessi.`);
} else fail(['Uso: node tools/tasks.mjs verifica | pronti | controlla <task> <ramo>']);
