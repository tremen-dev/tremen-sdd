// SPEC-042 CA-7.1 (ADR-025): el check `manifiestos` vigila la disposición nueva de
// Antigravity. Cada caso rompe una cosa en una copia del artefacto, en un directorio
// temporal, y exige que el check la nombre.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { checkManifiestos } from '../checks/manifiestos.mjs';
import { REPO_ROOT } from '../checks/_util.mjs';

const ORIGEN = path.join(REPO_ROOT, 'dist', 'antigravity');
const base = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-mani-ag-'));
test.after(() => fs.rmSync(base, { recursive: true, force: true }));

// Copia sin core/, que este check no mira. Devuelve los errores tras `rompe(dist)`.
let n = 0;
function errores(rompe = () => {}) {
  const repo = path.join(base, String(n++));
  const dist = path.join(repo, 'dist', 'antigravity');
  fs.cpSync(ORIGEN, dist, { recursive: true, filter: (f) => path.relative(ORIGEN, f) !== 'core' });
  rompe(dist);
  const r = checkManifiestos(repo, 'antigravity');
  assert.equal(r.ok, r.errores.length === 0);
  return r.errores;
}
const editaHooks = (cambia) => (dist) => {
  const f = path.join(dist, 'hooks.json');
  const doc = JSON.parse(fs.readFileSync(f, 'utf8'));
  cambia(doc);
  fs.writeFileSync(f, JSON.stringify(doc));
};
const quita = (rel) => (dist) => fs.rmSync(path.join(dist, rel), { recursive: true });
const unico = (errs, re) => { assert.equal(errs.length, 1, JSON.stringify(errs)); assert.match(errs[0], re); };

const GRUPOS = { 'tremen-sdd-require-spec': 'PreToolUse', 'tremen-sdd-protege-verdad': 'PreToolUse', 'tremen-sdd-calidad': 'PostToolUse' };

test('SPEC-042 CA-7.1: el artefacto construido pasa', () => {
  assert.deepEqual(errores(), []);
});

test('SPEC-042 CA-7.1: falla si falta hooks.json en la raíz o no es JSON', () => {
  unico(errores(quita('hooks.json')), /hooks\.json en la raíz/);
  unico(errores((d) => fs.writeFileSync(path.join(d, 'hooks.json'), '{ roto')), /hooks\.json en la raíz/);
});

for (const [grupo, evento] of Object.entries(GRUPOS)) {
  test(`SPEC-042 CA-7.1: falla si falta ${grupo}, o si no está en ${evento}`, () => {
    unico(errores(editaHooks((d) => { delete d[grupo]; })), new RegExp(`falta ${grupo}.*${evento}`));
    unico(errores(editaHooks((d) => { d[grupo] = { Otro: d[grupo][evento] }; })), new RegExp(`falta ${grupo}.*${evento}`));
  });

  test(`SPEC-042 CA-7.1: falla si el matcher de ${grupo} no casa con las dos herramientas vigentes`, () => {
    const con = (matcher) => errores(editaHooks((d) => { d[grupo][evento][0].matcher = matcher; }));
    unico(con('write_file|write_to_file'), new RegExp(`${grupo}.*edit_file`));
    unico(con('edit_file'), new RegExp(`${grupo}.*write_file`));
    assert.equal(con('write_to_file|replace_file_content|multi_replace_file_content').length, 2);
    assert.ok(con('(').length > 0, 'un matcher que no es una expresión regular');
    assert.ok(con(undefined).length > 0, 'sin matcher');
  });

  test(`SPEC-042 CA-7.1: falla si el command de ${grupo} apunta a un fichero que no existe`, () => {
    const con = (command) => errores(editaHooks((d) => { d[grupo][evento][0].hooks[0].command = command; }));
    unico(con('node hooks/no-existe.mjs'), new RegExp(`${grupo}.*hooks/no-existe\\.mjs`));
    unico(con('node ${PLUGIN_ROOT}/hooks/calidad.mjs'), new RegExp(grupo));
    unico(con('node ../fuera.mjs'), new RegExp(grupo));
    unico(errores(editaHooks((d) => { d[grupo][evento][0].hooks = []; })), new RegExp(`${grupo}.*command`));
  });
}

test('SPEC-042 CA-7.1: falla si hay hooks/hooks.json o commands/', () => {
  unico(errores((d) => fs.writeFileSync(path.join(d, 'hooks', 'hooks.json'), '{}')), /hooks\/hooks\.json/);
  unico(errores((d) => fs.mkdirSync(path.join(d, 'commands'))), /commands\//);
});

test('SPEC-042 CA-7.1: falla si falta alguna de las nueve skills, y la nombra', () => {
  const skills = fs.readdirSync(path.join(ORIGEN, 'skills'));
  assert.equal(skills.length, 9);
  for (const s of skills) unico(errores(quita(`skills/${s}`)), new RegExp(`skills/${s}/SKILL\\.md`));
});
