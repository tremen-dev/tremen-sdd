// SPEC-042 CA-1 (ADR-025 §1 y §2): los hooks se declaran donde Antigravity los lee.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ADAPTADOR, ARTEFACTO, VIGENTES, RETIRADAS } from './_proyecto.mjs';

const GRUPOS = [
  ['tremen-sdd-require-spec', 'PreToolUse'],
  ['tremen-sdd-protege-verdad', 'PreToolUse'],
  ['tremen-sdd-calidad', 'PostToolUse'],
];
const lee = () => JSON.parse(fs.readFileSync(path.join(ARTEFACTO, 'hooks.json'), 'utf8'));

test('SPEC-042 CA-1.1: hooks.json está en la raíz del artefacto, con los tres grupos en su evento', () => {
  const doc = lee();
  assert.deepEqual(Object.keys(doc), GRUPOS.map(([g]) => g));
  for (const [grupo, evento] of GRUPOS) {
    assert.deepEqual(Object.keys(doc[grupo]), [evento], grupo);
    assert.equal(doc[grupo][evento].length, 1, grupo);
  }
});

test('SPEC-042 CA-1.2: hooks/hooks.json no existe, ni en el adaptador ni en el artefacto', () => {
  for (const base of [ADAPTADOR, ARTEFACTO]) assert.equal(fs.existsSync(path.join(base, 'hooks', 'hooks.json')), false, base);
});

test('SPEC-042 CA-1.3: cada matcher casa el nombre completo de las cinco herramientas, y no read_file ni run_command', () => {
  const doc = lee();
  for (const [grupo, evento] of GRUPOS) {
    const { matcher } = doc[grupo][evento][0];
    const completo = new RegExp(`^(?:${matcher})$`);
    for (const h of [...VIGENTES, ...RETIRADAS]) assert.match(h, completo, `${grupo} casa ${h}`);
    // Tampoco por una parte del nombre: la documentación no dice si ancla el matcher.
    for (const h of ['read_file', 'run_command']) assert.doesNotMatch(h, new RegExp(matcher), `${grupo} no casa ${h}`);
  }
});

test('SPEC-042 CA-1.4: cada command es una ruta relativa que existe en el artefacto, sin ${PLUGIN_ROOT}', () => {
  const doc = lee();
  assert.doesNotMatch(JSON.stringify(doc), /PLUGIN_ROOT/);
  for (const [grupo, evento] of GRUPOS) {
    for (const { command } of doc[grupo][evento][0].hooks) {
      const m = command.match(/^node (hooks\/[\w-]+\.mjs)$/);
      assert.ok(m, `${grupo}: ${command}`);
      assert.equal(m[1], `hooks/${grupo.replace('tremen-sdd-', '')}.mjs`);
      assert.ok(fs.existsSync(path.join(ARTEFACTO, m[1])), command);
    }
  }
});
