import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { REPO_ROOT } from '../checks/_util.mjs';
import {
  normalizaProsa, checkProsaOrquestador, checkProsaVerificador, checkProsaImplementador,
  REGLAS_ORQUESTADOR, REGLAS_ORQUESTADOR_MANUALES, REGLAS_VERIFICADOR, REGLAS_IMPLEMENTADOR,
  DOC_ORQUESTADOR, DOC_VERIFICADOR, DOC_IMPLEMENTADOR, ROLES_PROSA,
} from '../checks/prosa-gates.mjs';

// SPEC-033 CA-6, CA-7, CA-8 y CA-9: la prosa de los roles de `es` en el modelo de
// CA manual. Check de presencia de conceptos (estilo SPEC-006 CA-6 y SPEC-028
// CA-2): cada concepto tiene un test negativo que lo borra en una copia temporal
// del rol y comprueba que el check (función y CLI) falla y nombra rol y concepto.
const CLI = path.join(REPO_ROOT, 'tools', 'checks', 'prosa-gates.mjs');
const ROLES = [
  { rol: 'sdd-verificador', ca: 'CA-6', doc: DOC_VERIFICADOR, reglas: REGLAS_VERIFICADOR, check: checkProsaVerificador },
  { rol: 'sdd-orquestador', ca: 'CA-7', doc: DOC_ORQUESTADOR, reglas: REGLAS_ORQUESTADOR_MANUALES, check: checkProsaOrquestador },
  { rol: 'sdd-implementador', ca: 'CA-8', doc: DOC_IMPLEMENTADOR, reglas: REGLAS_IMPLEMENTADOR, check: checkProsaImplementador },
];

// Árbol temporal con una copia de core/roles/es/ y el rol `rol` sustituido por `texto`.
function cliConRol(rol, texto) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-spec033-prosa-'));
  try {
    const roles = path.join(tmp, 'core', 'roles', 'es');
    fs.cpSync(path.join(REPO_ROOT, 'core', 'roles', 'es'), roles, { recursive: true });
    if (texto !== undefined) fs.writeFileSync(path.join(roles, `${rol}.md`), texto);
    return spawnSync(process.execPath, [CLI, '--raiz', tmp], { encoding: 'utf8' });
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

for (const { rol, ca, doc, reglas, check } of ROLES) {
  const original = fs.readFileSync(path.join(REPO_ROOT, doc), 'utf8');
  const normalizado = normalizaProsa(original);

  test(`${ca}: la prosa real de ${rol} pasa su check`, () => {
    const r = check(original);
    assert.equal(r.ok, true, JSON.stringify(r.faltan.map((f) => f.id)));
  });

  test(`${ca}: los ids de los conceptos de ${rol} son únicos y cada uno aparece una sola vez en el rol`, () => {
    assert.equal(new Set(reglas.map((r) => r.id)).size, reglas.length);
    for (const r of reglas) {
      const global = new RegExp(r.re.source, 'g');
      assert.equal((normalizado.match(global) ?? []).length, 1, `${r.id} aparece ${(normalizado.match(global) ?? []).length} veces`);
    }
  });

  for (const regla of reglas) {
    test(`${ca}: sin el concepto '${regla.id}', el check de ${rol} falla y nombra el rol y el concepto`, () => {
      const sin = normalizado.replace(regla.re, '');
      assert.notEqual(sin, normalizado, 'el fixture debe quitar el concepto');
      const r = check(sin);
      assert.equal(r.ok, false);
      assert.deepEqual(r.faltan.map((f) => f.id), [regla.id]);
      const salida = cliConRol(rol, sin);
      assert.notEqual(salida.status, 0, salida.stdout);
      assert.ok(salida.stderr.includes(rol), salida.stderr);
      assert.ok(salida.stderr.includes(regla.que), salida.stderr);
      assert.ok(salida.stderr.includes(`[${regla.id}]`), salida.stderr);
    });
  }
}

test('CA-7: REGLAS_ORQUESTADOR (SPEC-028) no cambia y el check del orquestador exige también las del modelo de CA manual', () => {
  assert.equal(REGLAS_ORQUESTADOR.length, 4);
  const sinManuales = REGLAS_ORQUESTADOR_MANUALES.reduce((t, r) => t.replace(r.re, ''), normalizaProsa(fs.readFileSync(path.join(REPO_ROOT, DOC_ORQUESTADOR), 'utf8')));
  assert.deepEqual(checkProsaOrquestador(sinManuales).faltan.map((f) => f.id), REGLAS_ORQUESTADOR_MANUALES.map((r) => r.id));
});

test('CA-6.10: el rol del verificador conserva GREEN de ADR-020 §5, RN-12 y que nunca edita código', () => {
  const t = normalizaProsa(fs.readFileSync(path.join(REPO_ROOT, DOC_VERIFICADOR), 'utf8'));
  assert.match(t, /green[^.]*cada ca que bloquea hecho[^.]*✅[^.]*con o sin calificadores[^.]*n-a/);
  assert.match(t, /no arreglas nada: el que juzga no repara/);
  assert.match(t, /sin permiso de escritura sobre codigo, specs ni documentos de verdad/);
});

// --- CA-9 ---

test('CA-9.1: los checks de prosa forman parte de npm run check y su éxito nombra los roles que han mirado', () => {
  const r = spawnSync(process.execPath, [CLI], { cwd: REPO_ROOT, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  for (const { rol } of ROLES_PROSA) assert.ok(r.stdout.includes(rol), `el éxito no nombra ${rol}: ${r.stdout}`);
  assert.match(r.stdout, /core\/roles\/es\//);
});

test('CA-9.1: el runner npm run check cablea prosa-gates', async () => {
  const { PASOS } = await import('../check.mjs');
  assert.ok(PASOS.some((p) => p.cmd.join(' ') === 'node tools/checks/prosa-gates.mjs'));
});

test('CA-9.2: los checks miran core/roles/es/ y no hay roles en gl ni en ca', () => {
  for (const { doc } of ROLES_PROSA) assert.match(doc, /^core\/roles\/es\//);
  for (const idioma of ['gl', 'ca']) assert.equal(fs.existsSync(path.join(REPO_ROOT, 'core', 'roles', idioma)), false, `existe core/roles/${idioma}`);
});

test('CA-9.2: el CLI sobre una copia intacta de core/roles/es/ sale con 0', () => {
  const r = cliConRol('sdd-verificador');
  assert.equal(r.status, 0, r.stderr);
});
