// Fixture de worktrees de SPEC-034 (no es un test: no lo recoge el glob
// *.test.mjs). La comparten el test de la función del núcleo (CA-1) y los de los
// gates de los cuatro adaptadores (tools/tests/). Se crea con `git worktree add`
// real, nunca simulándolo, en un directorio temporal: nunca el árbol real.
//
//   T/P   repo git en `main`, .sdd.json válido (rutasVigiladas: ["src/"]), src/,
//         docs/ y un commit, sin specs.
//   T/W1  worktree hermano en `ft/SPEC-001-x`. Solo aquí: EPIC-002 y SPEC-001 en
//         `aprobada`, coherentes (commiteadas en su rama).
//   T/W2  worktree hermano en `wip`.
//   P/.claude/worktrees/n (N)  worktree anidado en `wip2`.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

export function git(cwd, ...args) {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8', env: { ...process.env, LC_ALL: 'C' } });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')} (${cwd}): ${r.stderr}`);
  return r.stdout.trim();
}

export const SDD_JSON_VALIDO = { idioma: 'es', rutasVigiladas: ['src/'], linter: 'none', gates: { requireSpec: true, protegeVerdad: true, calidad: true } };

export const escribe = (fichero, contenido) => {
  fs.mkdirSync(path.dirname(fichero), { recursive: true });
  fs.writeFileSync(fichero, contenido);
};

export const escribeSddJson = (raiz, config) => escribe(path.join(raiz, '.sdd.json'),
  typeof config === 'string' ? config : JSON.stringify(config, null, 2) + '\n');

// Cambia campos del .sdd.json válido de `raiz` (sin commitear).
export const cambiaSddJson = (raiz, cambios) => escribeSddJson(raiz, { ...SDD_JSON_VALIDO, ...cambios });

export const EPICA = '---\nid: EPIC-002\ntipo: epica\nestado: aprobada\nhistorial:\n'
  + '  - {estado: borrador, fecha: 2026-12-01, por: sdd-producto}\n'
  + '  - {estado: aprobada, fecha: 2026-12-01, por: Alberto Fojo}\n---\n# EPIC-002\n';

// Spec coherente de EPIC-002 en `estado` (con su historial completo).
export function spec(id, estado = 'aprobada', cuerpo = `# ${id}\n`) {
  const h = ['  - {estado: borrador, fecha: 2026-12-01, por: sdd-arquitecto}'];
  if (estado !== 'borrador') h.push('  - {estado: aprobada, fecha: 2026-12-02, por: Alberto Fojo}');
  return `---\nid: ${id}\ntipo: spec\nepica: EPIC-002\nestado: ${estado}\nhistorial:\n${h.join('\n')}\n---\n${cuerpo}`;
}

// Directorio de la épica de W1 (dentro de un árbol).
export const dirEpica = (raiz) => path.join(raiz, 'docs', 'epicas', 'EPIC-002-x');

// Crea el fixture. `preparar(P)` añade ficheros a P antes del primer commit;
// `trasCommit(P)` se ejecuta tras él y antes de crear los worktrees (p. ej. para
// instalar el pre-commit).
export function fixtureWorktrees({ preparar, trasCommit } = {}) {
  const T = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-wt-')));
  const P = path.join(T, 'P');
  fs.mkdirSync(P);
  git(P, 'init', '-q', '-b', 'main');
  git(P, 'config', 'user.email', 't@t');
  git(P, 'config', 'user.name', 't');
  escribeSddJson(P, SDD_JSON_VALIDO);
  escribe(path.join(P, 'src', '.gitkeep'), '');
  escribe(path.join(P, 'docs', '.gitkeep'), '');
  preparar?.(P);
  git(P, 'add', '-A');
  git(P, 'commit', '-q', '--no-verify', '-m', 'base');
  trasCommit?.(P);

  const W1 = path.join(T, 'W1');
  const W2 = path.join(T, 'W2');
  const N = path.join(P, '.claude', 'worktrees', 'n');
  git(P, 'worktree', 'add', '-q', '-b', 'ft/SPEC-001-x', W1);
  git(P, 'worktree', 'add', '-q', '-b', 'wip', W2);
  git(P, 'worktree', 'add', '-q', '-b', 'wip2', N);

  escribe(path.join(dirEpica(W1), '_epica.md'), EPICA);
  escribe(path.join(dirEpica(W1), 'SPEC-001-x.md'), spec('SPEC-001'));
  git(W1, 'add', '-A');
  git(W1, 'commit', '-q', '--no-verify', '-m', 'EPIC-002 y SPEC-001');
  return { T, P, W1, W2, N };
}
