import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { REPO_ROOT, walk } from '../checks/_util.mjs';

// SPEC-034 CA-10.3: calidad deja de excluir los ledgers (CA-5), y eso no puede
// dar avisos nuevos en los ledgers que ya existen. Cada *.ledger.md del repo pasa
// por el hook de calidad CONSTRUIDO de claude-code sobre una copia temporal de
// docs/ y .sdd.json (nunca el árbol real), y todos salen con 0.
const HOOK = path.join(REPO_ROOT, 'dist', 'claude-code', 'hooks', 'calidad.mjs');

test('SPEC-034 CA-10.3: ningún ledger existente da avisos con el hook de calidad', () => {
  const copia = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-ledgers-')));
  fs.cpSync(path.join(REPO_ROOT, 'docs'), path.join(copia, 'docs'), { recursive: true });
  fs.copyFileSync(path.join(REPO_ROOT, '.sdd.json'), path.join(copia, '.sdd.json'));
  const ledgers = walk(path.join(copia, 'docs'), (n) => n.endsWith('.ledger.md'));
  assert.ok(ledgers.length > 0, 'hay ledgers en docs/');
  const fallos = [];
  for (const ledger of ledgers) {
    const r = spawnSync('node', [HOOK], {
      input: JSON.stringify({ cwd: copia, tool_name: 'Edit', tool_input: { file_path: ledger } }), encoding: 'utf8',
    });
    if (r.status !== 0 || r.stderr) fallos.push(`${path.relative(copia, ledger)} (exit ${r.status}):\n${r.stderr}`);
  }
  assert.deepEqual(fallos, [], fallos.join('\n'));
});
