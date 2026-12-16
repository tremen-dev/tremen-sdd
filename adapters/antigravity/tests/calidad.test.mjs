// SPEC-042 CA-5 (ADR-025 §5): el aviso de calidad vuelve en el resultado de la herramienta.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { RUTA_SPEC, SDD_JSON, correHook, escribe, payload, proyecto, spec } from './_proyecto.mjs';

const calidad = (cwd, ruta, result) =>
  correHook('calidad', payload({ evento: 'PostToolUse', cwd, ruta: ruta && { Path: ruta }, result }));

function conSpecInconsistente(sddJson) {
  const dir = proyecto({ estadoSpec: 'borrador', sddJson });
  return [dir, escribe(dir, RUTA_SPEC, spec('aprobada', 'borrador'))];
}
const ilegible = () => {
  const dir = proyecto({ sddJson: '{ roto' });
  return [dir, path.join(dir, '.sdd.json')];
};

for (const [caso, prepara, texto] of [
  ['artefacto inconsistente', conSpecInconsistente, /^\[sdd-calidad\] Artefacto inconsistente:\n - .*historial/],
  ['.sdd.json ilegible', ilegible, /\.sdd\.json/],
]) {
  test(`SPEC-042 CA-5 [${caso}]: el aviso va detrás del result original íntegro, y por stderr con el mismo texto`, () => {
    const [dir, f] = prepara();
    const sin = calidad(dir, f);
    assert.match(sin.err, texto);
    // CA-5.2: sin `result`, la salida es {} como hasta ahora.
    assert.deepEqual([sin.code, sin.doc], [0, {}]);
    // CA-5.1: con result, original + aviso; con result vacío, solo el aviso.
    const original = 'Línea 1\n  línea 2 — con «tildes»\n';
    const con = calidad(dir, f, original);
    assert.equal(con.code, 0);
    assert.deepEqual(Object.keys(con.doc), ['overwriteResult']);
    assert.ok(con.doc.overwriteResult.startsWith(original), con.doc.overwriteResult);
    assert.equal(con.doc.overwriteResult.slice(original.length).trim(), sin.err);
    const vacio = calidad(dir, f, '');
    assert.deepEqual([vacio.code, vacio.doc], [0, { overwriteResult: sin.err }]);
    // CA-5.3: stderr no cambia.
    assert.equal(con.err, sin.err);
    assert.equal(vacio.err, sin.err);
  });
}

test('SPEC-042 CA-5.4: sin nada que avisar, {} aunque venga result', () => {
  const dir = proyecto({ estadoSpec: 'aprobada' });
  for (const rel of [RUTA_SPEC, 'src/existente.ts']) {
    assert.deepEqual(calidad(dir, path.join(dir, rel), 'ok'), { code: 0, out: '{}', err: '', doc: {} }, rel);
  }
});

test('SPEC-042 CA-5.5: las salidas tempranas también terminan con 0 y un objeto JSON', () => {
  const [apagado, f] = conSpecInconsistente({ ...SDD_JSON, gates: { ...SDD_JSON.gates, calidad: false } });
  const dir = proyecto();
  const sinProyecto = proyecto({ sddJson: null });
  const casos = {
    'sin ruta': [dir, null],
    'fichero fuera de un proyecto SDD': [sinProyecto, path.join(sinProyecto, 'src', 'existente.ts')],
    'gates.calidad en false': [apagado, f],
    'fichero que no existe': [dir, path.join(dir, 'docs', 'no-existe.md')],
  };
  for (const [caso, [cwd, ruta]] of Object.entries(casos)) {
    assert.deepEqual(calidad(cwd, ruta, 'ok'), { code: 0, out: '{}', err: '', doc: {} }, caso);
  }
  assert.ok(fs.existsSync(f));
});
