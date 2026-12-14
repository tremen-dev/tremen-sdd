import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { raizSddDelFichero } from '../lib/entrypoint.mjs';
import { fixtureWorktrees } from './_worktrees-fixtures.mjs';

// SPEC-034 CA-1 (ADR-022 §1–§2): una sola función del núcleo, junto a
// buscarRaizSdd, resuelve la raíz SDD del fichero tocado (absoluto, o relativo a
// una base) o devuelve null. Fixture de worktrees creado con `git worktree add`.
const LIB = path.join(path.dirname(path.dirname(fileURLToPath(import.meta.url))), 'lib');

test('SPEC-034 CA-1 (a)–(h): raizSddDelFichero resuelve la raíz del árbol del fichero', () => {
  const { P, W2, N } = fixtureWorktrees();
  const fuera = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-sin-raiz-')));
  const casos = [
    ['(a)', path.join(P, 'src', 'a.js'), P, P],
    ['(b)', path.join(W2, 'src', 'a.js'), P, W2],
    ['(c)', path.join(N, 'src', 'a.js'), P, N],
    ['(d)', path.join('src', 'a.js'), W2, W2],
    ['(e)', path.join(W2, 'src', 'nuevo', 'dir', 'x.js'), P, W2],
    ['(f)', path.join(P, 'src', 'a.js'), path.join(P, 'src'), P],
    ['(g)', path.join(fuera, 'x.js'), P, null],
  ];
  assert.ok(!fs.existsSync(path.join(W2, 'src', 'nuevo')), '(e) el directorio aún no existe');
  for (const [caso, fichero, base, esperado] of casos) {
    assert.equal(raizSddDelFichero(fichero, base), esperado, `caso ${caso}`);
  }
  fs.rmSync(path.join(N, '.sdd.json'));
  assert.equal(raizSddDelFichero(path.join(N, 'src', 'a.js'), P), null,
    'caso (h): corta en el .git de N y no hereda el .sdd.json de P');
});

// El cierre de imports del módulo: solo node:* y módulos de core/lib/ (que a su
// vez solo importan node:*); ninguno es node:child_process ni lanza procesos.
// nucleo-aislado (tools/tests/nucleo-aislado.test.mjs) vigila además core/ entero.
function cierreDeImports(fichero, vistos = new Map()) {
  if (vistos.has(fichero)) return vistos;
  const src = fs.readFileSync(fichero, 'utf8');
  vistos.set(fichero, src);
  for (const [, spec] of src.matchAll(/^import\s[^;]*?from\s+['"]([^'"]+)['"]/gm)) {
    if (spec.startsWith('node:')) continue;
    assert.ok(spec.startsWith('./'), `${path.basename(fichero)} importa '${spec}': solo node:* o core/lib/`);
    cierreDeImports(path.join(path.dirname(fichero), spec), vistos);
  }
  return vistos;
}

test('SPEC-034 CA-1: el módulo solo depende de node:* y no lanza procesos', () => {
  for (const [f, src] of cierreDeImports(path.join(LIB, 'entrypoint.mjs'))) {
    assert.equal(path.dirname(f), LIB, `${f} está en core/lib/`);
    assert.doesNotMatch(src, /node:child_process|\bspawn(Sync)?\(|\bexec(Sync|File|FileSync)?\(/, `${path.basename(f)} no lanza procesos`);
  }
});
