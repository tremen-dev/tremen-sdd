import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { REPO_ROOT } from '../checks/_util.mjs';
import * as prosa from '../checks/prosa-gates.mjs';

const {
  normalizaProsa, checkProsaGitConfig, REGLAS_GIT_CONFIG, ROLES_GIT_CONFIG,
  checkProsaOrquestador, checkProsaVerificador, checkProsaImplementador,
  checkPrecondicionSdd, DOC_ORQUESTADOR, DOC_VERIFICADOR, DOC_IMPLEMENTADOR,
} = prosa;

// SPEC-036 CA-1 y CA-2: la regla de la configuración de git está en los roles del
// implementador, del verificador y del orquestador. Check de presencia de
// conceptos (estilo SPEC-006 CA-6, SPEC-028 CA-2 y SPEC-033 CA-6 a CA-8): cada
// concepto tiene un test negativo que lo borra en una copia temporal de
// core/roles/es/ y comprueba que el check (función y CLI --raiz) falla y nombra
// el rol, el concepto y su id, citando SPEC-036.
const CLI = path.join(REPO_ROOT, 'tools', 'checks', 'prosa-gates.mjs');
const ROLES = [
  { rol: 'sdd-implementador', doc: DOC_IMPLEMENTADOR },
  { rol: 'sdd-verificador', doc: DOC_VERIFICADOR },
  { rol: 'sdd-orquestador', doc: DOC_ORQUESTADOR },
];

// Árbol temporal con una copia de core/roles/es/ y el rol `rol` sustituido por `texto`.
function cliConRol(rol, texto) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-spec036-prosa-'));
  try {
    const roles = path.join(tmp, 'core', 'roles', 'es');
    fs.cpSync(path.join(REPO_ROOT, 'core', 'roles', 'es'), roles, { recursive: true });
    if (texto !== undefined) fs.writeFileSync(path.join(roles, `${rol}.md`), texto);
    return spawnSync(process.execPath, [CLI, '--raiz', tmp], { encoding: 'utf8' });
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

const leer = (doc) => fs.readFileSync(path.join(REPO_ROOT, doc), 'utf8');

// --- CA-2: forma de la lista y de la función ---

test('CA-2: la lista nueva tiene los siete conceptos de CA-1, con ids únicos', () => {
  assert.equal(REGLAS_GIT_CONFIG.length, 7);
  assert.equal(new Set(REGLAS_GIT_CONFIG.map((r) => r.id)).size, REGLAS_GIT_CONFIG.length);
  for (const r of REGLAS_GIT_CONFIG) {
    assert.ok(r.re instanceof RegExp, r.id);
    assert.equal(typeof r.que, 'string', r.id);
  }
});

test('CA-2: la regla se exige a los tres roles, con una función propia', () => {
  assert.equal(typeof checkProsaGitConfig, 'function');
  assert.deepEqual(ROLES_GIT_CONFIG.map((r) => [r.rol, r.doc]).sort(), ROLES.map((r) => [r.rol, r.doc]).sort());
});

// --- CA-1 y CA-2.3: cada rol dice cada concepto una sola vez ---

for (const { rol, doc } of ROLES) {
  const original = leer(doc);
  const normalizado = normalizaProsa(original);

  test(`CA-1: la prosa real de ${rol} pasa el check de la configuración de git`, () => {
    const r = checkProsaGitConfig(original);
    assert.equal(r.ok, true, JSON.stringify(r.faltan.map((f) => f.id)));
  });

  test(`CA-2.3: cada concepto de la configuración de git aparece una sola vez en ${rol}`, () => {
    for (const r of REGLAS_GIT_CONFIG) {
      const global = new RegExp(r.re.source, 'g');
      const n = (normalizado.match(global) ?? []).length;
      assert.equal(n, 1, `${r.id} aparece ${n} veces en ${rol}`);
    }
  });

  // --- CA-2.2: negativos por rol y concepto, como función y como CLI ---
  for (const regla of REGLAS_GIT_CONFIG) {
    test(`CA-2.2: sin el concepto '${regla.id}', el check de ${rol} falla y nombra rol, concepto, id y SPEC-036`, () => {
      const sin = normalizado.replace(regla.re, '');
      assert.notEqual(sin, normalizado, 'el fixture debe quitar el concepto');
      const r = checkProsaGitConfig(sin);
      assert.equal(r.ok, false);
      assert.deepEqual(r.faltan.map((f) => f.id), [regla.id]);
      const salida = cliConRol(rol, sin);
      assert.notEqual(salida.status, 0, salida.stdout);
      assert.ok(salida.stderr.includes(rol), salida.stderr);
      assert.ok(salida.stderr.includes(regla.que), salida.stderr);
      assert.ok(salida.stderr.includes(`[${regla.id}]`), salida.stderr);
      assert.ok(salida.stderr.includes('SPEC-036'), salida.stderr);
      assert.equal(salida.stderr.includes('SPEC-033'), false, salida.stderr);
      assert.equal(salida.stderr.includes('SPEC-028'), false, salida.stderr);
    });
  }
}

// --- CA-1: cada rol conserva intactas sus reglas de hoy ---

test('CA-1: los tres roles conservan la precondición de .sdd.json (SPEC-024)', () => {
  const r = checkPrecondicionSdd();
  assert.equal(r.ok, true, JSON.stringify(r.infractores));
  for (const { doc } of ROLES) {
    assert.ok(r.ficheros.map((f) => path.relative(REPO_ROOT, f).replaceAll('\\', '/')).includes(doc), doc);
    assert.match(normalizaProsa(leer(doc)), /si no existe \.sdd\.json en la raiz del proyecto[^.]*no esta activo en este repositorio\. para inmediatamente/);
  }
});

test('CA-1: el verificador sigue sin permiso de escritura sobre código, specs ni documentos de verdad', () => {
  assert.match(normalizaProsa(leer(DOC_VERIFICADOR)), /sin permiso de escritura sobre codigo, specs ni documentos de verdad/);
  assert.equal(checkProsaVerificador(leer(DOC_VERIFICADOR)).ok, true);
});

test('CA-1: el orquestador conserva la prohibición de editar, la sincronización (SPEC-028) y el modelo de CA manual (SPEC-033)', () => {
  assert.match(normalizaProsa(leer(DOC_ORQUESTADOR)), /no edites specs, codigo ni documentos de verdad/);
  const r = checkProsaOrquestador(leer(DOC_ORQUESTADOR));
  assert.equal(r.ok, true, JSON.stringify(r.faltan.map((f) => f.id)));
});

test('CA-1: el implementador conserva sus reglas del modelo de CA manual (SPEC-033)', () => {
  assert.equal(checkProsaImplementador(leer(DOC_IMPLEMENTADOR)).ok, true);
});

// --- CA-2.1: el CLI sobre el árbol real ---

test('CA-2.1: sobre el árbol real el check sale con 0 y su éxito menciona la regla de git', () => {
  const r = spawnSync(process.execPath, [CLI], { cwd: REPO_ROOT, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /configuración de git/);
  for (const { rol } of ROLES) assert.ok(r.stdout.includes(rol), r.stdout);
});

test('CA-2.1: el CLI con --raiz sobre una copia intacta de core/roles/es/ sale con 0', () => {
  const r = cliConRol('sdd-orquestador');
  assert.equal(r.status, 0, r.stderr);
});

// --- CA-2.4: la lista va aparte; las de SPEC-006, SPEC-028 y SPEC-033 no cambian ---

// Huella de cada lista (id, regex y texto) y de cada función tal como estaban en
// la base de SPEC-036 (origin/main 9238c5e).
const huella = (s) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);
const huellaLista = (l) => huella(JSON.stringify(l.map((r) => [r.id, r.re.source, r.re.flags, r.que])));
const LISTAS_BASE = {
  REGLAS_REQUERIDAS: '99e9ac47e03db9ff',
  REGLAS_ORQUESTADOR: '89207c0cea97a9db',
  REGLAS_ORQUESTADOR_MANUALES: 'cb3715640badfb30',
  REGLAS_VERIFICADOR: '94e13ab5fa1d4789',
  REGLAS_IMPLEMENTADOR: '7f8ebeabac8e55ec',
};
const FUNCIONES_BASE = {
  checkProsaGates: '27075a5d8c0b0afa',
  checkProsaOrquestador: '9676c2644bf59e2a',
  checkProsaVerificador: 'c7d5334b2cb1224c',
  checkProsaImplementador: '5daced220bca48e4',
};

for (const [nombre, esperado] of Object.entries(LISTAS_BASE)) {
  test(`CA-2.4: ${nombre} no cambia`, () => {
    assert.equal(huellaLista(prosa[nombre]), esperado);
  });
}

for (const [nombre, esperado] of Object.entries(FUNCIONES_BASE)) {
  test(`CA-2.4: ${nombre} no cambia`, () => {
    assert.equal(huella(prosa[nombre].toString()), esperado);
  });
}

test('CA-2.4: los ids de la lista nueva no se repiten en las listas de SPEC-006, SPEC-028 y SPEC-033', () => {
  const otros = new Set(Object.keys(LISTAS_BASE).flatMap((n) => prosa[n].map((r) => r.id)));
  for (const r of REGLAS_GIT_CONFIG) assert.equal(otros.has(r.id), false, r.id);
});

test('CA-2.4: sin la regla de git, los checks de SPEC-028 y SPEC-033 siguen pasando (los negativos nombran solo su concepto)', () => {
  const quita = (doc) => REGLAS_GIT_CONFIG.reduce((t, r) => t.replace(r.re, ''), normalizaProsa(leer(doc)));
  assert.equal(checkProsaOrquestador(quita(DOC_ORQUESTADOR)).ok, true);
  assert.equal(checkProsaVerificador(quita(DOC_VERIFICADOR)).ok, true);
  assert.equal(checkProsaImplementador(quita(DOC_IMPLEMENTADOR)).ok, true);
  assert.deepEqual(checkProsaGitConfig(quita(DOC_ORQUESTADOR)).faltan.map((f) => f.id), REGLAS_GIT_CONFIG.map((r) => r.id));
});

test('CA-2.4: no hay ningún fichero nuevo en tools/checks/ (F-SPEC-033-3)', () => {
  const ficheros = fs.readdirSync(path.join(REPO_ROOT, 'tools', 'checks')).sort();
  assert.deepEqual(ficheros, [
    '_util.mjs', '_yaml.mjs', 'descripcion-fuente-unica.mjs', 'fuente-unica.mjs', 'layout.mjs',
    'manifiestos.mjs', 'nucleo-agnostico.mjs', 'nucleo-aislado.mjs', 'prosa-gates.mjs',
    'referencias.mjs', 'roles-fuente-unica.mjs', 'version-unica.mjs',
  ]);
});
