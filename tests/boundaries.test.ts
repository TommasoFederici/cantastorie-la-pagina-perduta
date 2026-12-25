import { describe, expect, it } from 'vitest';

// I sorgenti di engine e core, letti come testo: niente node:fs, i tipi Node non ci sono.
const SOURCES = import.meta.glob(['../src/engine/*.ts', '../src/core/*.ts'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

type Layer = 'engine' | 'core';

/** Cosa non può importare ciascun livello, oltre a Phaser (che è un pacchetto esterno). */
const FORBIDDEN: Record<Layer, string[]> = {
  engine: ['core', 'data', 'scenes', 'art', 'ui', 'fx', 'input', 'phaser'],
  core: ['phaser', 'scenes', 'art', 'ui', 'fx', 'input'],
};

/**
 * Le importazioni di core da data consentite oggi, una voce per importazione nella forma `file core -> file data`.
 * Si possono togliere, non aggiungere: una voce non più presente non è un errore.
 */
const CORE_FROM_DATA = [
  'battle -> bosses',
  'battle -> creatures',
  'battle -> heroes',
  'checks -> heroes',
  'checks -> village',
  'finale -> bosses',
  'heroState -> heroCombat',
  'heroState -> heroes',
  'heroState -> heroes',
  'save -> bosses',
  'save -> heroes',
  'session -> bosses',
  'session -> heroes',
  'skirmish -> creatures',
];

/** Toglie i commenti, così una parola "import" dentro una nota non conta. */
const stripComments = (code: string): string => code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

/** Tutti i percorsi di importazione ed esportazione (`import`, `import type`, `export ... from`, `import('...')`), anche su più righe. */
function specifiersOf(code: string): string[] {
  const text = stripComments(code);
  const found: string[] = [];
  for (const m of text.matchAll(/\b(?:import|export)\s+(?:type\s+)?[\w$*\s{},]*?\bfrom\s*['"]([^'"]+)['"]/g)) found.push(m[1]!);
  for (const m of text.matchAll(/\bimport\s*\(?\s*['"]([^'"]+)['"]/g)) found.push(m[1]!);
  return found;
}

/** Di quale livello di src è l'importazione: `data`, `engine`, `phaser` e così via; e il file, se è relativa. */
function targetOf(layer: Layer, spec: string): { folder: string; file?: string } {
  if (!spec.startsWith('.')) return { folder: spec.split('/')[0]! };
  const parts = ['src', layer];
  for (const seg of spec.split('/')) {
    if (seg === '..') parts.pop();
    else if (seg !== '.' && seg !== '') parts.push(seg);
  }
  return { folder: parts[1]!, file: parts[2] };
}

/** Ogni importazione dei sorgenti di un livello: `file -> cartella` o `file -> file` a seconda del caso. */
function edgesOf(layer: Layer): { from: string; to: string; file?: string }[] {
  const edges: { from: string; to: string; file?: string }[] = [];
  for (const [path, code] of Object.entries(SOURCES)) {
    const m = /(engine|core)\/([\w-]+)\.ts$/.exec(path);
    if (!m || m[1] !== layer) continue;
    for (const spec of specifiersOf(code)) {
      const target = targetOf(layer, spec);
      edges.push({ from: m[2]!, to: target.folder, file: target.file });
    }
  }
  return edges;
}

describe('confini tra engine, core e data', () => {
  it('ci sono i sorgenti di engine e core da controllare', () => {
    const paths = Object.keys(SOURCES);
    expect(paths.some((p) => p.includes('/engine/'))).toBe(true);
    expect(paths.some((p) => p.includes('/core/'))).toBe(true);
  });

  it('engine non importa da core, data, scene, arte, interfaccia, effetti, input né da Phaser', () => {
    const violations = edgesOf('engine')
      .filter((e) => FORBIDDEN.engine.includes(e.to))
      .map((e) => `engine/${e.from} importa ${e.to}`);
    expect(violations).toEqual([]);
  });

  it('core non importa Phaser né scene, arte, interfaccia, effetti o input', () => {
    const violations = edgesOf('core')
      .filter((e) => FORBIDDEN.core.includes(e.to))
      .map((e) => `core/${e.from} importa ${e.to}`);
    expect(violations).toEqual([]);
  });

  it('core importa da data solo le importazioni in elenco', () => {
    const allowed = new Map<string, number>();
    for (const entry of CORE_FROM_DATA) allowed.set(entry, (allowed.get(entry) ?? 0) + 1);

    const unlisted: string[] = [];
    for (const e of edgesOf('core')) {
      if (e.to !== 'data') continue;
      const key = `${e.from} -> ${e.file ?? '?'}`;
      const left = allowed.get(key) ?? 0;
      if (left > 0) allowed.set(key, left - 1);
      else unlisted.push(key);
    }
    expect(unlisted).toEqual([]);
  });
});
