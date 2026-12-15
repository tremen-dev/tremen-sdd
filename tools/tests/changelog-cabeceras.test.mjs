import test from 'node:test';
import assert from 'node:assert/strict';
import { leerChangelog, entradaDe, erroresCabeceras, conSiguienteVersion } from './_changelog.mjs';

// SPEC-039 CA-3: forma y orden de las cabeceras de versión del CHANGELOG. Las fixtures
// son texto en memoria; el CHANGELOG.md real solo se lee.

const BASE = [
  '# Changelog',
  '',
  'Introducción.',
  '',
  '## [0.6.0] — 2026-12-14',
  '',
  '### Añadido',
  '',
  '- **Algo** (SPEC-001, EPIC-001).',
  '',
  '## [0.5.0] — 2026-07-28',
  '',
  '### Añadido',
  '',
  '- **Otra cosa** (SPEC-002, EPIC-001).',
  '',
  '## [Sin publicar] — 0.4.0',
  '',
  '### Corregido',
  '',
  '- **Suelta** (SPEC-003, EPIC-FIX).',
  '',
].join('\n');

const encima = (texto, cabeceras) => texto.replace('## [0.6.0] — 2026-12-14', `${cabeceras.map((c) => `${c}\n\n### Añadido\n\n- **X** (SPEC-009).\n\n`).join('')}## [0.6.0] — 2026-12-14`);

function unError(texto, cabecera) {
  const errores = erroresCabeceras(texto);
  assert.equal(errores.length, 1, errores.join('\n'));
  assert.ok(errores[0].includes(`«${cabecera}»`), errores[0]);
}

test('SPEC-039 CA-3.3: el CHANGELOG real no da errores de cabecera', () => {
  assert.deepEqual(erroresCabeceras(leerChangelog()), []);
});

test('SPEC-039 CA-3.3: no fija la versión: la sección sin publicar encima y renombrada al publicar pasan', () => {
  assert.deepEqual(erroresCabeceras(BASE), [], 'sin sección sin publicar encima');
  assert.deepEqual(erroresCabeceras(encima(BASE, ['## [Sin publicar] — 0.6.1'])), []);
  assert.deepEqual(erroresCabeceras(encima(BASE, ['## [Sin publicar] — 0.7.0'])), []);
  assert.deepEqual(erroresCabeceras(encima(BASE, ['## [0.6.1] — 2026-12-20'])), []);
  const real = leerChangelog();
  const renombrado = real.replace(/^## \[Sin publicar\] — (\d+\.\d+\.\d+)$/m, '## [$1] — 2026-12-31');
  assert.deepEqual(erroresCabeceras(renombrado), []);
});

test('SPEC-039 CA-3.3: al publicar la versión y abrir la siguiente, sin errores y con las entradas en su sitio', () => {
  const real = leerChangelog();
  const texto = conSiguienteVersion(real);
  assert.deepEqual(erroresCabeceras(texto), []);
  const [primera, segunda] = texto.split(/\r?\n/).filter((l) => l.startsWith('## '));
  assert.match(primera, /^## \[Sin publicar\] — /, 'la sección nueva, sin publicar, es la primera');
  assert.match(segunda, /^## \[\d+\.\d+\.\d+\] — /, 'la que era primera ya está publicada');
  for (const [spec, subseccion] of [['SPEC-034', 'Corregido'], ['SPEC-035'], ['SPEC-036', 'Corregido'], ['SPEC-037', 'Añadido']]) {
    const antes = entradaDe(real, spec, { subseccion });
    const despues = entradaDe(texto, spec, { subseccion });
    assert.equal(despues.version, antes.version, spec);
    assert.equal(despues.texto, antes.texto, spec);
    assert.equal(despues.publicada, true, `${spec}: su sección ya está publicada`);
  }
});

test('SPEC-039 CA-3.4: «## [0.6.1]» sin fecha es error y lo nombra', () => {
  unError(encima(BASE, ['## [0.6.1]']), '## [0.6.1]');
});

test('SPEC-039 CA-3.4: «## Notas» suelta es error y la nombra', () => {
  unError(BASE.replace('## [0.5.0] — 2026-07-28', '## Notas\n\nTexto.\n\n## [0.5.0] — 2026-07-28'), '## Notas');
});

test('SPEC-039 CA-3.4: una sección sin publicar con la versión de la primera publicada es error y la nombra', () => {
  unError(encima(BASE, ['## [Sin publicar] — 0.6.0']), '## [Sin publicar] — 0.6.0');
});

test('SPEC-039 CA-3.4: una sección sin publicar con versión menor que la primera publicada es error', () => {
  unError(encima(BASE, ['## [Sin publicar] — 0.5.9']), '## [Sin publicar] — 0.5.9');
  // Se comparan X, Y y Z como números, no como texto.
  assert.deepEqual(erroresCabeceras(encima(BASE, ['## [Sin publicar] — 0.10.0'])), []);
});

test('SPEC-039 CA-3.4: dos secciones sin publicar seguidas encima de la primera publicada es error y la nombra', () => {
  unError(encima(BASE, ['## [Sin publicar] — 0.6.2', '## [Sin publicar] — 0.6.1']), '## [Sin publicar] — 0.6.1');
});

test('SPEC-039 CA-3.4: una sección sin publicar por debajo de la primera publicada no es error', () => {
  assert.ok(BASE.includes('## [Sin publicar] — 0.4.0'));
  assert.ok(leerChangelog().includes('## [Sin publicar] — 0.4.0'));
  assert.deepEqual(erroresCabeceras(BASE), []);
});
