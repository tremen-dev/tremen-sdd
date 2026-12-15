import test from 'node:test';
import assert from 'node:assert/strict';
import { leerChangelog, entradaDe } from './_changelog.mjs';

// SPEC-035 CA-8: el CHANGELOG tiene una entrada que cita SPEC-035 y dice qué cambia en
// estado.mjs, en la sección que la contiene (SPEC-039: el localizador la busca, sea o
// no la primera del fichero).
function entrada() {
  return entradaDe(leerChangelog(), 'SPEC-035').texto;
}

test('SPEC-035 CA-8: acepta SPEC-NNN, TASK-NNN, ADR-NNN y EPIC-… además de la ruta', () => {
  const e = entrada();
  assert.match(e, /estado\.mjs/);
  for (const forma of ['`SPEC-NNN`', '`TASK-NNN`', '`ADR-NNN`', '`EPIC-…`']) assert.ok(e.includes(forma), forma);
  assert.match(e, /además de la ruta/i);
});

test('SPEC-035 CA-8: falla si el id casa con más de un fichero o con ninguno', () => {
  assert.match(entrada(), /más de un fichero o con ninguno, falla/);
});

test('SPEC-035 CA-8: tiene --help y los errores de uso dan la sintaxis', () => {
  const e = entrada();
  assert.match(e, /--help/);
  assert.match(e, /errores de uso/);
  assert.match(e, /línea de uso/);
});

test('SPEC-035 CA-8: las llamadas con ruta no cambian', () => {
  assert.match(entrada(), /llamadas con ruta no cambian/);
});
