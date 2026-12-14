import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { REPO_ROOT } from '../checks/_util.mjs';
import { fixtureWorktrees, git, escribe } from '../../core/tests/_worktrees-fixtures.mjs';

// SPEC-034 CA-8 (ADR-022 §4): test de fijación de L2. git ejecuta el pre-commit
// en la raíz del worktree que hace el commit, y el pre-commit lee
// `git rev-parse --show-toplevel` desde ahí: ya juzga el árbol del commit. Este
// test no cambia tools/githooks/pre-commit.mjs; si falla, es un hallazgo.
// Repo temporal con el pre-commit instalado (como en pre-commit.test.mjs) y el
// fixture de worktrees reales sobre él.
function conPreCommit() {
  return fixtureWorktrees({
    preparar: (P) => {
      fs.cpSync(path.join(REPO_ROOT, 'core'), path.join(P, 'core'), { recursive: true });
      fs.cpSync(path.join(REPO_ROOT, 'tools', 'githooks'), path.join(P, 'tools', 'githooks'), { recursive: true });
      fs.cpSync(path.join(REPO_ROOT, 'tools', 'install-hooks.mjs'), path.join(P, 'tools', 'install-hooks.mjs'));
    },
    trasCommit: (P) => {
      const r = spawnSync(process.execPath, ['tools/install-hooks.mjs'], { cwd: P, encoding: 'utf8' });
      assert.equal(r.status, 0, r.stderr);
    },
  });
}

// Escribe y stagea src/<nombre> en `arbol` e intenta commitear con el hook activo.
function commitEnSrc(arbol) {
  escribe(path.join(arbol, 'src', 'cambio.js'), 'export const x = 1;\n');
  git(arbol, 'add', 'src/cambio.js');
  const r = spawnSync('git', ['commit', '-m', 'cambio'], {
    cwd: arbol, encoding: 'utf8', env: { ...process.env, SDD_SKIP_GATE: '' },
  });
  return { code: r.status, out: (r.stdout || '') + (r.stderr || '') };
}

test('SPEC-034 CA-8: el pre-commit bloquea en W2 por la rama wip y deja pasar en W1 con su spec aprobada', () => {
  const { W1, W2 } = conPreCommit();
  assert.equal(git(W2, 'config', 'core.hooksPath'), 'tools/githooks', 'el pre-commit está instalado para los worktrees');

  const a = commitEnSrc(W2);
  assert.notEqual(a.code, 0, '(a) se bloquea: ' + a.out);
  assert.match(a.out, /RN-01/);
  assert.match(a.out, /'wip'/, '(a) el motivo nombra la rama wip');

  const b = commitEnSrc(W1);
  assert.equal(b.code, 0, '(b) pasa: ' + b.out);
});
