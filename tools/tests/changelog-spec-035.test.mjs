import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { REPO_ROOT } from '../checks/_util.mjs';

// SPEC-035 CA-8: la sección «[Sin publicar]» vigente (la primera del fichero) tiene
// una entrada que cita SPEC-035 y dice qué cambia en estado.mjs.
function entrada() {
  const s = fs.readFileSync(path.join(REPO_ROOT, 'CHANGELOG.md'), 'utf8');
  const ini = s.indexOf('\n## [Sin publicar]');
  assert.ok(ini >= 0, 'hay una sección «[Sin publicar]»');
  assert.equal(s.slice(0, ini).includes('\n## '), false, 'es la sección vigente (la primera)');
  const fin = s.indexOf('\n## ', ini + 1);
  const seccion = s.slice(ini, fin === -1 ? undefined : fin);
  const i = seccion.indexOf('(SPEC-035');
  assert.ok(i >= 0, 'hay una entrada de SPEC-035');
  const desde = seccion.lastIndexOf('\n- **', i);
  const hasta = [seccion.indexOf('\n- **', i), seccion.indexOf('\n### ', i)].filter((n) => n >= 0);
  return seccion.slice(desde, hasta.length ? Math.min(...hasta) : undefined).replace(/\s+/g, ' ');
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
