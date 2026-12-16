import test from 'node:test';
import assert from 'node:assert/strict';
import { leerChangelog, entradaDe } from './_changelog.mjs';

// SPEC-042 CA-10: la entrada de SPEC-042 (hooks y comandos de Antigravity), bajo
// «Corregido» de la sección que la contiene. No fija el número de versión.
const entrada = () => entradaDe(leerChangelog(), 'SPEC-042', { subseccion: 'Corregido' });

test('SPEC-042 CA-10.1: título en negrita, SPEC-042, EPIC-FIX y ADR-025, en la misma sección que SPEC-041', () => {
  const { texto, cabecera } = entrada();
  assert.match(texto, /^- \*\*[^*]*Antigravity[^*]*\*\* \(SPEC-042, EPIC-FIX, ADR-025\)\. \S/);
  assert.equal(cabecera, entradaDe(leerChangelog(), 'SPEC-041').cabecera);
});

test('SPEC-042 CA-10.2: qué pasaba y desde cuándo', () => {
  const e = entrada().texto;
  assert.match(e, /Desde la 0\.6\.0/);
  assert.match(e, /hooks no se cargaban/);
  assert.match(e, /ni reconocían las herramientas vigentes, `write_file` y `edit_file`/);
  assert.match(e, /comandos no aparecían/);
});

test('SPEC-042 CA-10.2: al actualizar, se borra la carpeta del plugin y se copia la nueva; los demás harnesses no hacen nada', () => {
  const e = entrada().texto;
  assert.match(e, /\*\*Al actualizar\*\*: borra la carpeta del plugin/);
  assert.ok(e.includes('`<proyecto>/.agents/plugins/tremen-sdd/`'), 'destino de proyecto');
  assert.ok(e.includes('`~/.gemini/config/plugins/tremen-sdd/`'), 'destino de usuario');
  assert.match(e, /y copia la nueva/);
  assert.match(e, /En los demás harnesses no hay que hacer nada/);
});

test('SPEC-042 CA-10.3: la versión del CLI con la que se comprobó, y que la App y el IDE no lo están', () => {
  const e = entrada().texto;
  assert.match(e, /CLI `agy` 1\.5\.32[^.]*2026-12-16/);
  assert.match(e, /La App y el IDE no están comprobados/);
});
