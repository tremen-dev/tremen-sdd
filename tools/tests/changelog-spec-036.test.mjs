import test from 'node:test';
import assert from 'node:assert/strict';
import { leerChangelog, entradaDe } from './_changelog.mjs';

// SPEC-036 CA-4 (CE-FIX-2): el CHANGELOG dice qué se rompía, desde cuándo y qué
// cambia para quien actualiza, bajo «Corregido» de la sección que contiene la entrada
// (SPEC-039: el localizador la busca, sea o no la primera del fichero). No se ata al
// título de la sección para que renombrarla al publicar no rompa este test.
function entrada() {
  return entradaDe(leerChangelog(), 'SPEC-036', { subseccion: 'Corregido' }).texto;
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
