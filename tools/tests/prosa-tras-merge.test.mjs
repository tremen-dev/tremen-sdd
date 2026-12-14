import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { REPO_ROOT } from '../checks/_util.mjs';
import {
  normalizaProsa, checkProsaArquitecto, checkProsaVerificador, checkProsaVerificadorTrasMerge, checkProsaComoVamos,
  REGLAS_ARQUITECTO, REGLAS_VERIFICADOR, REGLAS_VERIFICADOR_TRAS_MERGE, REGLAS_COMO_VAMOS,
  DOC_ARQUITECTO, DOC_VERIFICADOR, DOC_COMO_VAMOS, ROLES_PROSA, ROLES_TRAS_MERGE,
} from '../checks/prosa-gates.mjs';
import { leerCAs, esSpecDelModelo, erroresFicha } from '../../core/lib/ca-manual.mjs';

// SPEC-037 CA-6, CA-7 y CA-8: la prosa del arquitecto, del verificador y de
// sdd-como-vamos sobre los pasos tras el merge. Check de presencia de conceptos
// (SPEC-033): cada concepto tiene su test negativo, que lo borra en una copia
// temporal del rol y espera que el check (función y CLI) falle nombrando el rol
// y el concepto.
const CLI = path.join(REPO_ROOT, 'tools', 'checks', 'prosa-gates.mjs');
const ROLES = [
  { rol: 'sdd-arquitecto', ca: 'CA-6', doc: DOC_ARQUITECTO, reglas: REGLAS_ARQUITECTO, check: checkProsaArquitecto },
  { rol: 'sdd-verificador', ca: 'CA-7', doc: DOC_VERIFICADOR, reglas: REGLAS_VERIFICADOR_TRAS_MERGE, check: checkProsaVerificadorTrasMerge },
  { rol: 'sdd-como-vamos', ca: 'CA-8', doc: DOC_COMO_VAMOS, reglas: REGLAS_COMO_VAMOS, check: checkProsaComoVamos },
];

function cliConRol(rol, texto) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-spec037-prosa-'));
  try {
    const roles = path.join(tmp, 'core', 'roles', 'es');
    fs.cpSync(path.join(REPO_ROOT, 'core', 'roles', 'es'), roles, { recursive: true });
    if (texto !== undefined) fs.writeFileSync(path.join(roles, `${rol}.md`), texto);
    return spawnSync(process.execPath, [CLI, '--raiz', tmp], { encoding: 'utf8' });
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

// REGLAS_VERIFICADOR la fija SPEC-036 CA-2.4 (huella), así que los conceptos de
// SPEC-037 van en una lista aparte que el CLI también le exige (F-SPEC-037-2).
test('CA-7: al verificador se le exigen los conceptos de SPEC-033 y, además, los de SPEC-037', () => {
  const ids = REGLAS_VERIFICADOR_TRAS_MERGE.map((r) => r.id);
  assert.deepEqual(ids, ['casillas-antes-del-hecho', 'casillas-las-corriges', 'casillas-no-rodea-la-guarda', 'desde-opcional', 'desde-por-defecto']);
  assert.ok(ROLES_TRAS_MERGE.some((x) => x.rol === 'sdd-verificador' && x.check === checkProsaVerificadorTrasMerge));
  assert.ok(ROLES_PROSA.some((x) => x.rol === 'sdd-verificador' && x.check === checkProsaVerificador));
  const ids033 = new Set(REGLAS_VERIFICADOR.map((r) => r.id));
  for (const id of ids) assert.equal(ids033.has(id), false, id);
  // Sin un concepto de SPEC-033, el CLI sigue fallando aunque estén los de SPEC-037.
  const sin = normalizaProsa(fs.readFileSync(path.join(REPO_ROOT, DOC_VERIFICADOR), 'utf8')).replace(REGLAS_VERIFICADOR[0].re, '');
  assert.equal(checkProsaVerificadorTrasMerge(sin).ok, true);
  assert.notEqual(cliConRol('sdd-verificador', sin).status, 0);
});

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
      const n = (normalizado.match(new RegExp(r.re.source, 'g')) ?? []).length;
      assert.equal(n, 1, `${r.id} aparece ${n} veces`);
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

// --- CA-6.5 y CA-6.6: la plantilla de spec ---
const TPL_SPEC = path.join(REPO_ROOT, 'core', 'templates', 'es', 'artefactos', 'SPEC.md');
const comentarioManual = () => [...fs.readFileSync(TPL_SPEC, 'utf8').matchAll(/<!--([\s\S]*?)-->/g)].map((m) => m[1]).find((c) => c.includes('[manual]'));

test('CA-6.5: el comentario de la ficha añade la regla 2 (posmerge desde que se escribe) y la 4 (sin pasos condicionales), y remite a ADR-023', () => {
  const c = normalizaProsa(comentarioManual());
  assert.match(c, /un ca que no se puede observar antes del merge es posmerge desde que se escribe: \[manual\], con cuando: tras-merge y bloquea-hecho: no/);
  assert.match(c, /un ca no lleva pasos condicionales \(«si esta a mano»\): un paso opcional va como ca aparte, \[manual\] y con bloquea-hecho: no/);
  assert.match(c, /adr-023/);
});

test('CA-6.6: el ejemplo del comentario sigue siendo válido para el lector', () => {
  const cas = leerCAs(comentarioManual());
  assert.equal(esSpecDelModelo(cas), true);
  assert.deepEqual(erroresFicha(cas), []);
  assert.deepEqual(cas.map((c) => c.id), ['CA-2'], 'las frases nuevas no son CA');
});

test('CA-6.6: la spec recién creada sigue sin ser del modelo y valida la da por buena', () => {
  const raiz = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-spec037-sc-')));
  fs.writeFileSync(path.join(raiz, '.sdd.json'), '{}');
  fs.mkdirSync(path.join(raiz, 'docs'));
  const cli = (script, args) => spawnSync(process.execPath, [path.join(REPO_ROOT, 'core', 'scripts', script), ...args], { cwd: raiz, encoding: 'utf8' });
  assert.equal(cli('scaffold.mjs', ['epica', 'Facturas', '--dir', 'docs']).status, 0);
  assert.equal(cli('scaffold.mjs', ['spec', 'Alta de factura', '--epica', 'EPIC-001', '--dir', 'docs']).status, 0);
  const dir = path.join(raiz, 'docs', 'epicas', fs.readdirSync(path.join(raiz, 'docs', 'epicas'))[0]);
  const spec = fs.readdirSync(dir).find((n) => /^SPEC-001-.*(?<!\.ledger)\.md$/.test(n));
  assert.equal(esSpecDelModelo(leerCAs(fs.readFileSync(path.join(dir, spec), 'utf8'))), false);
  const v = cli('valida.mjs', ['--dir', 'docs']);
  assert.equal(v.status, 0, v.stdout + v.stderr);
});

// --- CA-9.1 ---
test('CA-9.1: el éxito del check de prosa nombra los roles que ha mirado, también sdd-arquitecto y sdd-como-vamos', () => {
  const r = spawnSync(process.execPath, [CLI], { cwd: REPO_ROOT, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  for (const rol of ['sdd-arquitecto', 'sdd-verificador', 'sdd-como-vamos']) {
    assert.ok(ROLES_PROSA.some((x) => x.rol === rol), `${rol} no está en ROLES_PROSA`);
    assert.ok(r.stdout.includes(rol), `el éxito no nombra ${rol}: ${r.stdout}`);
  }
  assert.match(r.stdout, /pasos tras el merge/);
});
