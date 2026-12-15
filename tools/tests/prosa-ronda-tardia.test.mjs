import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { REPO_ROOT } from '../checks/_util.mjs';
import {
  normalizaProsa, checkProsaVerificador, checkProsaVerificadorTrasMerge, checkProsaVerificadorTardia,
  checkProsaOrquestador, checkProsaOrquestadorTrasMerge,
  REGLAS_VERIFICADOR, REGLAS_VERIFICADOR_TRAS_MERGE, REGLAS_VERIFICADOR_TARDIA,
  REGLAS_ORQUESTADOR, REGLAS_ORQUESTADOR_MANUALES, REGLAS_ORQUESTADOR_TRAS_MERGE, REGLAS_GIT_CONFIG,
  DOC_VERIFICADOR, DOC_ORQUESTADOR, ROLES_RONDA_TARDIA,
} from '../checks/prosa-gates.mjs';

// SPEC-038 CA-3 y CA-4 (ADR-023 §3, §4): la prosa del verificador (la ronda
// tardía) y la del orquestador (el cierre en su PR y lo que llega tras el merge).
// Check de presencia de conceptos (SPEC-033): cada concepto tiene su test
// negativo, que lo borra en una copia temporal del rol y espera que el check
// (función y CLI) falle nombrando el rol y el concepto.
const CLI = path.join(REPO_ROOT, 'tools', 'checks', 'prosa-gates.mjs');
const ROLES = [
  { rol: 'sdd-verificador', ca: 'CA-3', doc: DOC_VERIFICADOR, reglas: REGLAS_VERIFICADOR_TARDIA, check: checkProsaVerificadorTardia,
    previas: [[REGLAS_VERIFICADOR, checkProsaVerificador], [REGLAS_VERIFICADOR_TRAS_MERGE, checkProsaVerificadorTrasMerge]] },
  { rol: 'sdd-orquestador', ca: 'CA-4', doc: DOC_ORQUESTADOR, reglas: REGLAS_ORQUESTADOR_TRAS_MERGE, check: checkProsaOrquestadorTrasMerge,
    previas: [[[...REGLAS_ORQUESTADOR, ...REGLAS_ORQUESTADOR_MANUALES], checkProsaOrquestador]] },
];

function cliConRol(rol, texto) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-spec038-prosa-'));
  try {
    const roles = path.join(tmp, 'core', 'roles', 'es');
    fs.cpSync(path.join(REPO_ROOT, 'core', 'roles', 'es'), roles, { recursive: true });
    if (texto !== undefined) fs.writeFileSync(path.join(roles, `${rol}.md`), texto);
    return spawnSync(process.execPath, [CLI, '--raiz', tmp], { encoding: 'utf8' });
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

for (const { rol, ca, doc, reglas, check, previas } of ROLES) {
  const original = fs.readFileSync(path.join(REPO_ROOT, doc), 'utf8');
  const normalizado = normalizaProsa(original);

  test(`${ca}: la prosa real de ${rol} pasa su check`, () => {
    const r = check(original);
    assert.equal(r.ok, true, JSON.stringify(r.faltan.map((f) => f.id)));
  });

  test(`${ca}: los ids de los conceptos de ${rol} son únicos, no repiten los de otras listas y cada uno aparece una sola vez en el rol`, () => {
    assert.equal(new Set(reglas.map((r) => r.id)).size, reglas.length);
    const otros = new Set([...previas.flatMap(([l]) => l), ...REGLAS_GIT_CONFIG].map((r) => r.id));
    for (const r of reglas) {
      assert.equal(otros.has(r.id), false, r.id);
      const n = (normalizado.match(new RegExp(r.re.source, 'g')) ?? []).length;
      assert.equal(n, 1, `${r.id} aparece ${n} veces`);
    }
  });

  test(`${ca}: los conceptos anteriores siguen exigidos a ${rol} y siguen apareciendo una sola vez`, () => {
    assert.ok(ROLES_RONDA_TARDIA.some((x) => x.rol === rol && x.check === check));
    for (const [lista, previo] of previas) {
      assert.equal(previo(original).ok, true);
      for (const r of lista) {
        const n = (normalizado.match(new RegExp(r.re.source, 'g')) ?? []).length;
        assert.equal(n, 1, `${r.id} aparece ${n} veces`);
      }
      // Sin un concepto anterior, el CLI sigue fallando aunque estén los de SPEC-038.
      const sin = normalizado.replace(lista[0].re, '');
      assert.equal(check(sin).ok, true);
      assert.notEqual(cliConRol(rol, sin).status, 0);
    }
  });

  for (const regla of reglas) {
    test(`${ca}: sin el concepto '${regla.id}', el check de ${rol} falla y nombra el rol y el concepto`, () => {
      const sin = normalizado.replace(regla.re, '');
      assert.notEqual(sin, normalizado, 'el fixture debe quitar el concepto');
      const r = check(sin);
      assert.equal(r.ok, false);
      assert.deepEqual(r.faltan.map((f) => f.id), [regla.id]);
      for (const [, previo] of previas) assert.equal(previo(sin).ok, true, 'el concepto nuevo no es de una lista anterior');
      const salida = cliConRol(rol, sin);
      assert.notEqual(salida.status, 0, salida.stdout);
      assert.ok(salida.stderr.includes(rol), salida.stderr);
      assert.ok(salida.stderr.includes(regla.que), salida.stderr);
      assert.ok(salida.stderr.includes(`[${regla.id}]`), salida.stderr);
      assert.match(salida.stderr, /SPEC-038/);
    });
  }
}

test('CA-3 y CA-4: el éxito del check de prosa dice la ronda tardía y el PR de cierre', () => {
  const r = spawnSync(process.execPath, [CLI], { cwd: REPO_ROOT, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /ronda tardía y el PR de cierre/);
});
