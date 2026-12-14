import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { REPO_ROOT } from '../checks/_util.mjs';

// SPEC-034 CA-9 (CE-FIX-2): el CHANGELOG dice qué se rompía, desde cuándo y qué
// cambia para quien actualiza, bajo «Corregido» de la sección «[Sin publicar]»
// vigente (la primera del fichero).
function entrada() {
  const s = fs.readFileSync(path.join(REPO_ROOT, 'CHANGELOG.md'), 'utf8');
  const ini = s.indexOf('\n## [Sin publicar]');
  assert.ok(ini >= 0, 'hay una sección «[Sin publicar]»');
  const fin = s.indexOf('\n## ', ini + 1);
  const seccion = s.slice(ini, fin === -1 ? undefined : fin);
  assert.equal(s.slice(0, ini).includes('\n## '), false, 'es la sección vigente (la primera)');
  const corregido = seccion.indexOf('\n### Corregido');
  assert.ok(corregido >= 0, 'la sección tiene «Corregido»');
  const finCorregido = seccion.indexOf('\n### ', corregido + 1);
  const bloque = seccion.slice(corregido, finCorregido === -1 ? undefined : finCorregido);
  const i = bloque.indexOf('(SPEC-034');
  assert.ok(i >= 0, 'bajo «Corregido» hay una entrada de SPEC-034');
  const desde = bloque.lastIndexOf('\n- **', i);
  const hasta = bloque.indexOf('\n- **', i);
  // Sin los saltos de línea del ajuste de la prosa.
  return bloque.slice(desde, hasta === -1 ? undefined : hasta).replace(/\s+/g, ' ');
}

test('SPEC-034 CA-9: la entrada cita SPEC-034 y ADR-022', () => {
  const e = entrada();
  assert.match(e, /SPEC-034/);
  assert.match(e, /ADR-022/);
});

test('SPEC-034 CA-9.1: dice qué se rompía (los tres efectos y el ledger sin validar en calidad)', () => {
  const e = entrada();
  assert.match(e, /árbol de la sesión/);
  assert.match(e, /fail-open|fallaban abiertos|dejaban pasar/);
  assert.match(e, /ilegible/);
  assert.match(e, /avisos falsos|aviso falso/);
  assert.match(e, /ledger/);
  assert.match(e, /valida\.mjs/);
  assert.match(e, /pre-commit/);
});

test('SPEC-034 CA-9.2: dice desde cuándo (todas las versiones publicadas hasta 0.5.0)', () => {
  assert.match(entrada(), /todas las versiones publicadas hasta 0\.5\.0/);
});

test('SPEC-034 CA-9.3: dice qué cambia para quien actualiza y que solo hay que actualizar el plugin', () => {
  const e = entrada();
  assert.match(e, /aunque la sesión se abra fuera/);
  assert.match(e, /ya no bloquea escrituras en otro/);
  assert.match(e, /exit 2/);
  assert.match(e, /stderr/);
  assert.match(e, /No hay que tocar nada más que actualizar el plugin/);
});
