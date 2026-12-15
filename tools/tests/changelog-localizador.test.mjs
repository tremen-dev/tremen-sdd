import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { leerChangelog, entradaDe, conSeccionNueva, conSiguienteVersion, ENV_CHANGELOG } from './_changelog.mjs';

// SPEC-039 CA-1: el localizador encuentra la entrada de una spec en la sección que la
// contiene, sea o no la primera del fichero. Trabaja sobre texto en memoria: nunca
// escribe el CHANGELOG.md real.

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const PEDIDAS = [
  { spec: 'SPEC-034', subseccion: 'Corregido' },
  { spec: 'SPEC-035' },
  { spec: 'SPEC-036', subseccion: 'Corregido' },
];

function comprobarEn060(texto) {
  const res = {};
  for (const { spec, subseccion } of PEDIDAS) {
    const e = entradaDe(texto, spec, { subseccion });
    assert.equal(e.cabecera, '## [0.6.0] — 2026-12-14', spec);
    assert.equal(e.version, '0.6.0', spec);
    assert.equal(e.publicada, true, spec);
    assert.ok(e.texto.includes(`(${spec}`), `${spec}: el texto es su entrada`);
    assert.equal(/\n/.test(e.texto), false, `${spec}: sin saltos de línea del ajuste`);
    res[spec] = e.texto;
  }
  return res;
}

test('SPEC-039 CA-1.1 (a): en el CHANGELOG real da la sección, la versión y el texto de cada entrada', () => {
  comprobarEn060(leerChangelog());
});

test('SPEC-039 CA-1.1 (b): con una sección sin publicar nueva encima, da lo mismo y el mismo texto', () => {
  const real = leerChangelog();
  const b = conSeccionNueva(real);
  assert.ok(b.includes('## [Sin publicar] — 9.9.9'), 'la fixture abre la sección nueva');
  assert.equal(b.indexOf('\n## ['), b.indexOf('\n## [Sin publicar] — 9.9.9'), 'la sección nueva es la primera');
  assert.equal(entradaDe(b, 'SPEC-999').version, '9.9.9', 'la entrada nueva está en la sección nueva');
  assert.deepEqual(comprobarEn060(b), comprobarEn060(real));
});

test('SPEC-039 CA-1.2 (c): sin la entrada de SPEC-035, falla nombrando SPEC-035', () => {
  const real = leerChangelog();
  const ini = real.lastIndexOf('\n- **', real.indexOf('(SPEC-035'));
  const fin = real.indexOf('\n### ', ini + 1);
  const c = real.slice(0, ini) + real.slice(fin);
  assert.equal(c.includes('(SPEC-035'), false, 'la fixture quita la entrada');
  assert.throws(() => entradaDe(c, 'SPEC-035'), /SPEC-035/);
});

test('SPEC-039 CA-1.3 (d): con dos entradas de SPEC-034, falla nombrando las dos cabeceras sin elegir', () => {
  const real = leerChangelog();
  const i = real.indexOf('\n### Añadido', real.indexOf('\n## [0.5.0]'));
  const d = `${real.slice(0, i)}\n### Añadido\n\n- **Duplicada** (SPEC-034, EPIC-FIX). Otra.\n${real.slice(i + '\n### Añadido'.length)}`;
  assert.throws(() => entradaDe(d, 'SPEC-034', { subseccion: 'Corregido' }), (e) => {
    assert.match(e.message, /SPEC-034/);
    assert.ok(e.message.includes('## [0.6.0] — 2026-12-14'), e.message);
    assert.ok(e.message.includes('## [0.5.0] — 2026-07-28'), e.message);
    return true;
  });
});

test('SPEC-039 CA-1.4 (e): SPEC-035 pedida bajo «Corregido» falla nombrando la spec, la subsección y la sección', () => {
  assert.throws(() => entradaDe(leerChangelog(), 'SPEC-035', { subseccion: 'Corregido' }), (e) => {
    assert.match(e.message, /SPEC-035/);
    assert.match(e.message, /Corregido/);
    assert.ok(e.message.includes('## [0.6.0] — 2026-12-14'), e.message);
    return true;
  });
});

test('SPEC-039 CA-1.5 (f): con la cabecera de 0.6.0 sin fecha, falla nombrando la cabecera', () => {
  const f = leerChangelog().replace('## [0.6.0] — 2026-12-14', '## [0.6.0]');
  for (const { spec, subseccion } of PEDIDAS) {
    assert.throws(() => entradaDe(f, spec, { subseccion }), (e) => {
      assert.ok(e.message.includes('«## [0.6.0]»'), e.message);
      return true;
    });
  }
});

// Ejecuta un fichero de test tal cual, con el localizador leyendo `fichero`.
function ejecutar(t, fichero) {
  const env = { ...process.env, [ENV_CHANGELOG]: fichero };
  delete env.NODE_TEST_CONTEXT;
  return spawnSync(process.execPath, ['--test', '--test-reporter=tap', path.join(AQUI, `${t}.test.mjs`)], { env, encoding: 'utf8' });
}

function comprobarQuePasa(t, fichero) {
  const r = ejecutar(t, fichero);
  assert.equal(r.status, 0, `${t} falla:\n${r.stdout}\n${r.stderr}`);
  assert.match(r.stdout, /# pass [1-9]/, `${t} ejecuta sus tests`);
  assert.match(r.stdout, /# fail 0/, t);
}

// SPEC-039 CA-2.4: los tests de SPEC-034, SPEC-035 y SPEC-036 pasan también sobre el
// texto de CA-1 (b). Se ejecutan tal cual, con el localizador leyendo una copia en un
// directorio temporal (ENV_CHANGELOG); el CHANGELOG real no se escribe.
test('SPEC-039 CA-2.4: los tests de SPEC-034, SPEC-035 y SPEC-036 pasan sobre el texto de CA-1 (b)', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-changelog-'));
  try {
    const b = path.join(tmp, 'CHANGELOG.md');
    fs.writeFileSync(b, conSeccionNueva(leerChangelog()));
    // Control: sobre un CHANGELOG sin entradas tienen que fallar. Si no, no leen la copia.
    const vacio = path.join(tmp, 'VACIO.md');
    fs.writeFileSync(vacio, '# Changelog\n\n## [9.9.9] — 2026-01-01\n\n### Corregido\n\n- **Nada** (SPEC-999).\n');
    for (const t of ['changelog-spec-034', 'changelog-spec-035', 'changelog-spec-036']) {
      assert.notEqual(ejecutar(t, vacio).status, 0, `${t} no lee el CHANGELOG del localizador`);
      comprobarQuePasa(t, b);
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

// SPEC-039 CA-3.3 (F-SPEC-039-3): publicar la versión y abrir la siguiente no rompe el test
// de cabeceras ni el de SPEC-037. Los de SPEC-034 a SPEC-036 ya los cubre CA-2.4.
test('SPEC-039 CA-3.3: los tests de cabeceras y de SPEC-037 pasan al publicar la versión y abrir la siguiente', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-changelog-'));
  try {
    const siguiente = path.join(tmp, 'CHANGELOG.md');
    fs.writeFileSync(siguiente, conSiguienteVersion(leerChangelog()));
    for (const t of ['changelog-cabeceras', 'changelog-spec-037']) comprobarQuePasa(t, siguiente);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
