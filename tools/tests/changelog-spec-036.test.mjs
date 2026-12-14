import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { REPO_ROOT } from '../checks/_util.mjs';

// SPEC-036 CA-4 (CE-FIX-2): el CHANGELOG dice qué se rompía, desde cuándo y qué
// cambia para quien actualiza, bajo «Corregido» de la sección vigente (la primera
// del fichero, hoy «[Sin publicar]»). No se ata al título de la sección para que
// renombrarla al publicar no rompa este test.
function entrada() {
  const s = fs.readFileSync(path.join(REPO_ROOT, 'CHANGELOG.md'), 'utf8');
  const ini = s.indexOf('\n## [');
  assert.ok(ini >= 0, 'hay una sección de versión');
  const fin = s.indexOf('\n## ', ini + 1);
  const seccion = s.slice(ini, fin === -1 ? undefined : fin);
  const corregido = seccion.indexOf('\n### Corregido');
  assert.ok(corregido >= 0, 'la sección vigente tiene «Corregido»');
  const finCorregido = seccion.indexOf('\n### ', corregido + 1);
  const bloque = seccion.slice(corregido, finCorregido === -1 ? undefined : finCorregido);
  const i = bloque.indexOf('(SPEC-036');
  assert.ok(i >= 0, 'bajo «Corregido» hay una entrada de SPEC-036');
  const desde = bloque.lastIndexOf('\n- **', i);
  const hasta = bloque.indexOf('\n- **', i);
  // Sin los saltos de línea del ajuste de la prosa.
  return bloque.slice(desde, hasta === -1 ? undefined : hasta).replace(/\s+/g, ' ');
}

test('SPEC-036 CA-4: la entrada cita SPEC-036 y está bajo «Corregido» de la sección vigente', () => {
  assert.match(entrada(), /SPEC-036/);
});

test('SPEC-036 CA-4: dice qué se rompía (la identidad de git en el .git/config que comparten los worktrees)', () => {
  const e = entrada();
  assert.match(e, /user\.name/);
  assert.match(e, /user\.email/);
  assert.match(e, /\.git\/config/);
  assert.match(e, /comparten todos los worktrees/);
});

test('SPEC-036 CA-4: dice desde cuándo (desde siempre: los roles no lo decían)', () => {
  const e = entrada();
  assert.match(e, /desde siempre/i);
  assert.match(e, /los roles no lo decían/);
});

test('SPEC-036 CA-4: dice qué cambia para quien actualiza (la regla en tres roles, nada que hacer en el proyecto)', () => {
  const e = entrada();
  assert.match(e, /implementador, del verificador y del orquestador/);
  assert.match(e, /no hay nada que hacer en el proyecto/i);
});
