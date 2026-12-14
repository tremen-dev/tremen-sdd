import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { REPO_ROOT } from '../checks/_util.mjs';
import { checkPlantillasLedger } from '../checks/prosa-gates.mjs';

// SPEC-033 CA-1.4: un check de forma recorre la plantilla del ledger de CADA
// idioma (autodescubrimiento, ADR-011 §1) y exige las tres marcas `sdd-seccion`,
// cada una en una sola sección, la tabla de la matriz con las columnas de la de
// `es` y la cabecera de evidencia de 7 columnas (ADR-020 §8). Árbol temporal con
// la fixture de idioma `zz`; nunca el árbol real, salvo para leerlo.
const TPL_ES = fs.readFileSync(path.join(REPO_ROOT, 'core', 'templates', 'es', 'artefactos', 'SPEC.ledger.md'), 'utf8').replace(/\r\n/g, '\n');
const traducida = () => TPL_ES
  .replace('## Matriz de criterios de aceptación\n', '## Zz matriz de criterios\n')
  .replace('## Evidencia de CA manuales\n', '## Zz probas manuais\n')
  .replace('## Veredicto del verificador\n', '## Zz veredito\n');
const VARIANTES = {
  a: traducida,
  c: () => traducida().replace('<!-- sdd-seccion: evidencia -->\n', ''),
  d: () => traducida().replace('| Fecha | Notas |', '| Fecha |').replace('|---|---|---|---|---|---|---|', '|---|---|---|---|---|---|'),
  e: () => traducida().replace('## Resumen\n', '## Resumen\n<!-- sdd-seccion: matriz -->\n'),
};
const PLANTILLA_ZZ = 'core/templates/zz/artefactos/SPEC.ledger.md';

// Árbol con core/roles/es (para el resto de prosa-gates), la plantilla es real y la zz de la variante.
function arbol(plantillaZz) {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-spec033-tpl-'));
  fs.cpSync(path.join(REPO_ROOT, 'core', 'roles', 'es'), path.join(raiz, 'core', 'roles', 'es'), { recursive: true });
  fs.cpSync(path.join(REPO_ROOT, 'core', 'templates', 'es'), path.join(raiz, 'core', 'templates', 'es'), { recursive: true });
  fs.mkdirSync(path.join(raiz, 'core', 'templates', 'zz', 'artefactos'), { recursive: true });
  fs.writeFileSync(path.join(raiz, PLANTILLA_ZZ), plantillaZz);
  return raiz;
}
const cli = (raiz) => spawnSync(process.execPath, [path.join(REPO_ROOT, 'tools', 'checks', 'prosa-gates.mjs'), '--raiz', raiz], { encoding: 'utf8' });

test('CA-1.4: en el árbol real pasa y nombra los idiomas que ha recorrido', () => {
  const r = checkPlantillasLedger(REPO_ROOT);
  assert.equal(r.ok, true, JSON.stringify(r.fallos));
  assert.ok(r.idiomas.includes('es'));
  const salida = spawnSync(process.execPath, [path.join(REPO_ROOT, 'tools', 'checks', 'prosa-gates.mjs')], { encoding: 'utf8' });
  assert.equal(salida.status, 0, salida.stderr);
  assert.match(salida.stdout, /plantillas del ledger[^\n]*\bes\b/);
});

test('CA-1.4 (a): la plantilla zz traducida pasa; el éxito nombra es y zz', () => {
  const raiz = arbol(VARIANTES.a());
  const r = checkPlantillasLedger(raiz);
  assert.equal(r.ok, true, JSON.stringify(r.fallos));
  assert.deepEqual(r.idiomas, ['es', 'zz']);
  const salida = cli(raiz);
  assert.equal(salida.status, 0, salida.stderr);
  assert.match(salida.stdout, /plantillas del ledger[^\n]*es, zz/);
});

for (const [v, nombra] of [
  ['c', /sdd-seccion: evidencia/],
  ['d', /evidencia[^\n]*7 columnas/],
  ['e', /sdd-seccion: matriz[^\n]*(Resumen|más de una)/],
]) {
  test(`CA-1.4 (${v}): sale con código distinto de 0 y nombra el idioma, la plantilla y lo que falla`, () => {
    const raiz = arbol(VARIANTES[v]());
    const r = checkPlantillasLedger(raiz);
    assert.equal(r.ok, false);
    const salida = cli(raiz);
    assert.notEqual(salida.status, 0, salida.stdout);
    const linea = salida.stderr.split('\n').find((l) => l.includes(PLANTILLA_ZZ));
    assert.ok(linea, salida.stderr);
    assert.match(linea, /\bzz\b/);
    assert.match(linea, nombra);
    assert.doesNotMatch(salida.stderr, /templates\/es\//, 'la plantilla es está bien');
  });
}

test('CA-1.4: la matriz de otro idioma con otro número de columnas que la de es falla', () => {
  const raiz = arbol(traducida().replace('| CA | Implementado (fichero) | Test (fichero/caso) | Verif. | Estado |', '| CA | Implementado | Estado |').replace('|---|---|---|---|---|\n| CA-1 | | | | ❌ |', '|---|---|---|\n| CA-1 | | ❌ |'));
  const r = checkPlantillasLedger(raiz);
  assert.equal(r.ok, false);
  assert.ok(r.fallos.some((f) => f.idioma === 'zz' && /matriz/.test(f.motivo)), JSON.stringify(r.fallos));
});
