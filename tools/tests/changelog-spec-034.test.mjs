import test from 'node:test';
import assert from 'node:assert/strict';
import { leerChangelog, entradaDe } from './_changelog.mjs';

// SPEC-034 CA-9 (CE-FIX-2): el CHANGELOG dice qué se rompía, desde cuándo y qué
// cambia para quien actualiza, bajo «Corregido» de la sección que contiene la entrada
// (SPEC-039: el localizador la busca, sea o no la primera del fichero).
function entrada() {
  return entradaDe(leerChangelog(), 'SPEC-034', { subseccion: 'Corregido' }).texto;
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
