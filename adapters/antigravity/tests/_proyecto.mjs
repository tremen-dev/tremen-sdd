// Fixtures de los tests de SPEC-042 (no es un test: no lo recoge el glob *.test.mjs).
// «Proyecto de prueba»: repo git temporal con .sdd.json válido y rutasVigiladas ["src/"].
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
export const ADAPTADOR = path.join(REPO, 'adapters', 'antigravity');
export const ARTEFACTO = path.join(REPO, 'dist', 'antigravity');
export const VIGENTES = ['write_file', 'edit_file'];
export const RETIRADAS = ['write_to_file', 'replace_file_content', 'multi_replace_file_content'];
export const NOMBRES_DE_RUTA = ['Path', 'TargetFile', 'AbsolutePath', 'file_path', 'path'];

const temporales = [];
process.on('exit', () => { for (const d of temporales) fs.rmSync(d, { recursive: true, force: true, maxRetries: 3 }); });
export function tmp(nombre) {
  const d = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), `sdd-042-${nombre}-`)));
  temporales.push(d);
  return d;
}

export function escribe(dir, rel, contenido) {
  const f = path.join(dir, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, contenido);
  return f;
}

function git(cwd, ...args) {
  const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr}`);
}

export const SDD_JSON = {
  idioma: 'es', rutasVigiladas: ['src/'], linter: 'none',
  gates: { requireSpec: true, protegeVerdad: true, calidad: true },
};

export const EPICA = '---\nid: EPIC-001\ntipo: epica\nestado: aprobada\nhistorial:\n'
  + '  - {estado: borrador, fecha: 2026-12-01, por: sdd-producto}\n'
  + '  - {estado: aprobada, fecha: 2026-12-01, por: Persona}\n---\n# EPIC-001\n';

// SPEC-001 con `estado` en el frontmatter y `historial` acabado en `ultimo`.
export function spec(estado, ultimo = estado) {
  const h = ['  - {estado: borrador, fecha: 2026-12-01, por: sdd-arquitecto}'];
  if (ultimo !== 'borrador') h.push(`  - {estado: ${ultimo}, fecha: 2026-12-02, por: Persona}`);
  return `---\nid: SPEC-001\ntipo: spec\nepica: EPIC-001\nestado: ${estado}\nhistorial:\n${h.join('\n')}\n---\n# SPEC-001\n`;
}
export const RUTA_SPEC = 'docs/epicas/EPIC-001-x/SPEC-001-x.md';

// `sddJson`: objeto, texto tal cual, o null para no escribirlo. `estadoSpec` crea
// EPIC-001 y SPEC-001; `rama` se crea tras el primer commit.
export function proyecto({ rama, estadoSpec, sddJson = SDD_JSON } = {}) {
  const dir = tmp('proy');
  git(dir, 'init', '-q', '-b', 'main');
  if (sddJson !== null) escribe(dir, '.sdd.json', typeof sddJson === 'string' ? sddJson : JSON.stringify(sddJson));
  escribe(dir, 'src/existente.ts', 'export {};\n');
  escribe(dir, 'docs/tablero.md', '# Tablero\n');
  if (estadoSpec) {
    escribe(dir, 'docs/epicas/EPIC-001-x/_epica.md', EPICA);
    escribe(dir, RUTA_SPEC, spec(estadoSpec));
  }
  git(dir, 'add', '.');
  git(dir, 'commit', '-q', '-m', 'base');
  if (rama) git(dir, 'checkout', '-q', '-b', rama);
  return dir;
}

// Argumentos documentados de cada herramienta vigente, salvo la ruta
// (https://antigravity.google/docs/hooks, consultada el 2026-12-16).
const ARGS = {
  write_file: { Content: 'export {};\n', Overwrite: true },
  edit_file: { Target: 'export {};', Replacement: 'export const a = 1;' },
};

// Payload con la forma documentada. `ruta` (argumentos que llevan la ruta) va aparte
// para poder variar su nombre; `result` solo se pone si se pide.
export function payload({ evento = 'PreToolUse', herramienta = 'write_file', ruta, cwd, result }) {
  return {
    hookEventName: evento,
    cwd,
    workspacePaths: [cwd],
    stepIdx: 3,
    toolCall: { id: 'call-1', name: herramienta, args: { ...ruta, ...ARGS[herramienta] } },
    ...(result === undefined ? {} : { result }),
  };
}

const entorno = (extra) => {
  const env = { ...process.env, ...extra };
  if (!extra?.SDD_SKIP_GATE) delete env.SDD_SKIP_GATE; // la válvula del humano no cuenta en los tests
  return env;
};

const resultado = (r) => {
  let doc = null;
  try { doc = JSON.parse(r.stdout); } catch { /* queda null: no es JSON */ }
  return { code: r.status, out: r.stdout.trim(), err: r.stderr.trim(), doc };
};

// Ejecuta un script de hooks/ del artefacto, con la raíz del plugin como cwd.
export function correHook(nombre, doc, { env, artefacto = ARTEFACTO } = {}) {
  return resultado(spawnSync('node', [path.join(artefacto, 'hooks', `${nombre}.mjs`)],
    { input: JSON.stringify(doc), cwd: artefacto, encoding: 'utf8', env: entorno(env) }));
}

// Ejecuta un `command` de hooks.json en un shell, como hace Antigravity.
export function correComando(command, doc) {
  return resultado(spawnSync(command, { shell: true, input: JSON.stringify(doc), cwd: ARTEFACTO, encoding: 'utf8', env: entorno() }));
}
