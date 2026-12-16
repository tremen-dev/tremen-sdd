import test from 'node:test';
import assert from 'node:assert/strict';
import { leerChangelog, entradaDe } from './_changelog.mjs';

// SPEC-041 CA-5: la entrada de SPEC-041 (Antigravity en el artefacto publicado), bajo
// «Añadido» de la sección que la contiene. No fija el número de versión.
function entrada() {
  return entradaDe(leerChangelog(), 'SPEC-041', { subseccion: 'Añadido' }).texto;
}

test('SPEC-041 CA-5.2: título en negrita y SPEC-041, EPIC-FIX y ADR-024 entre paréntesis', () => {
  assert.match(entrada(), /^- \*\*[^*]*Antigravity[^*]*\*\* \(SPEC-041, EPIC-FIX, ADR-024\)\. \S/);
});

test('SPEC-041 CA-5.3: antigravity/ viaja en el artefacto; 0.6.0 y 0.6.1 no lo llevan y había que construirlo', () => {
  const e = entrada();
  assert.match(e, /artefacto publicado[^.]* lleva[^.]* `antigravity\/`/);
  assert.match(e, /0\.6\.0 y 0\.6\.1 no lo llevan/);
  assert.match(e, /había que clonar la fuente y construirlo con `npm run build:antigravity`/);
});

test('SPEC-041 CA-5.3: los dos destinos de instalación', () => {
  const e = entrada();
  assert.ok(e.includes('`<proyecto>/.agents/plugins/tremen-sdd/`'), 'destino de proyecto');
  assert.ok(e.includes('`~/.gemini/config/plugins/tremen-sdd/`'), 'destino de usuario');
});

test('SPEC-041 CA-5.3: el límite conocido de los hooks', () => {
  const e = entrada();
  assert.match(e, /Límite conocido/);
  assert.match(e, /`hooks\/hooks\.json`/);
  assert.match(e, /documentación de Antigravity consultada el 2026-12-15 los carga de `hooks\.json` en la raíz del plugin/);
  assert.match(e, /No está comprobado que bloqueen ediciones una vez instalados/);
});

test('SPEC-041 CA-5.4: al actualizar, la copia construida se puede sustituir por la publicada; los demás harnesses no tocan nada', () => {
  const e = entrada();
  assert.match(e, /\*\*Al actualizar\*\*: /);
  assert.match(e, /construiste desde la fuente, puedes sustituir tu copia por la publicada/);
  assert.match(e, /En los demás harnesses no hay que tocar nada/);
});
