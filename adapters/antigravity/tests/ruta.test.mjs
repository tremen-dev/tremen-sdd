// SPEC-042 CA-3 y CA-4 (ADR-025 §2 y §4): de dónde sale la ruta, y qué pasa si no está.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ARTEFACTO, NOMBRES_DE_RUTA, RUTA_SPEC, SDD_JSON, VIGENTES,
  correHook, escribe, payload, proyecto, spec, tmp,
} from './_proyecto.mjs';
import { traductor } from '../../../core/lib/mensajes.mjs';

const ALLOW = { decision: 'allow' };
const pre = (hook, cwd, ruta, { herramienta, ...op } = {}) => {
  const r = correHook(hook, payload({ cwd, ruta, herramienta }), op);
  assert.equal(r.code, 0, r.err);
  return r.doc;
};

// --- CA-3 ---

test('SPEC-042 CA-3.1: los cinco nombres del argumento dan la misma decisión en los tres hooks', () => {
  const dir = proyecto({ estadoSpec: 'borrador' });
  const mal = escribe(dir, RUTA_SPEC, spec('aprobada', 'borrador'));
  for (const n of NOMBRES_DE_RUTA) {
    assert.equal(pre('require-spec', dir, { [n]: path.join(dir, 'src', 'app.ts') }).decision, 'deny', `require-spec ${n}`);
    assert.deepEqual(pre('require-spec', dir, { [n]: path.join(dir, 'docs', 'notas.md') }), ALLOW, `require-spec ${n}`);
    assert.equal(pre('protege-verdad', dir, { [n]: path.join(dir, 'docs', 'tablero.md') }).decision, 'deny', `protege-verdad ${n}`);
    const c = correHook('calidad', payload({ evento: 'PostToolUse', cwd: dir, ruta: { [n]: mal }, result: 'ok' }));
    assert.match(c.doc.overwriteResult, /\[sdd-calidad\]/, `calidad ${n}`);
  }
});

test('SPEC-042 CA-3.1: si vienen varios, manda Path', () => {
  const dir = proyecto();
  const vigilada = path.join(dir, 'src', 'app.ts');
  const libre = path.join(dir, 'docs', 'notas.md');
  const otros = (f) => Object.fromEntries(NOMBRES_DE_RUTA.filter((n) => n !== 'Path').map((n) => [n, f]));
  assert.equal(pre('require-spec', dir, { ...otros(libre), Path: vigilada }).decision, 'deny');
  assert.deepEqual(pre('require-spec', dir, { ...otros(vigilada), Path: libre }), ALLOW);
});

test('SPEC-042 CA-3.2: un Path relativo se resuelve contra el cwd del payload', () => {
  const dir = proyecto();
  assert.equal(pre('require-spec', dir, { Path: 'src/app.ts' }).decision, 'deny');
  assert.equal(pre('require-spec', path.join(dir, 'src'), { Path: 'app.ts' }).decision, 'deny');
  assert.equal(pre('protege-verdad', dir, { Path: 'docs/tablero.md' }).decision, 'deny');
});

test('SPEC-042 CA-3.2: la raíz es la del fichero, no la de la sesión (ADR-022)', () => {
  const sesion = proyecto({ rama: 'ft/SPEC-001-x', estadoSpec: 'aprobada' });
  const otro = proyecto();
  assert.equal(pre('require-spec', sesion, { Path: path.join(otro, 'src', 'app.ts') }).decision, 'deny');
  assert.equal(pre('require-spec', sesion, { Path: path.relative(sesion, path.join(otro, 'src', 'app.ts')) }).decision, 'deny');
  assert.deepEqual(pre('require-spec', otro, { Path: path.join(sesion, 'src', 'app.ts') }), ALLOW);
});

for (const herramienta of VIGENTES) {
  test(`SPEC-042 CA-3.3 [${herramienta}]: sin .sdd.json permite; ilegible deniega salvo el propio fichero; SDD_SKIP_GATE=1 permite`, () => {
    const sin = proyecto({ sddJson: null });
    assert.deepEqual(pre('require-spec', sin, { Path: path.join(sin, 'src', 'app.ts') }, { herramienta }), ALLOW);
    const ilegible = proyecto({ sddJson: '{ roto' });
    for (const rel of ['src/app.ts', 'docs/notas.md']) {
      assert.equal(pre('require-spec', ilegible, { Path: path.join(ilegible, rel) }, { herramienta }).decision, 'deny', rel);
    }
    assert.deepEqual(pre('require-spec', ilegible, { Path: path.join(ilegible, '.sdd.json') }, { herramienta }), ALLOW);
    const dir = proyecto();
    const env = { SDD_SKIP_GATE: '1' };
    assert.deepEqual(pre('require-spec', dir, { Path: path.join(dir, 'src', 'app.ts') }, { herramienta, env }), ALLOW);
    assert.deepEqual(pre('protege-verdad', dir, { Path: path.join(dir, 'docs', 'tablero.md') }, { herramienta, env }), ALLOW);
  });
}

// --- CA-4 ---

const CLAVE = 'require-spec.ruta-desconocida';

test('SPEC-042 CA-4.1 y CA-4.3: sin ruta y con .sdd.json, permite con el motivo del catálogo, que nombra la herramienta', () => {
  const esperado = traductor(path.join(ARTEFACTO, 'mensajes'), 'es')(CLAVE, { herramienta: 'write_file' });
  assert.match(esperado, /write_file/);
  assert.match(esperado, /no ha comprobado/);
  const dir = proyecto();
  // También con la sesión en un subdirectorio, y con un argumento que no es una ruta.
  for (const [cwd, ruta] of [[dir, {}], [path.join(dir, 'src'), {}], [dir, { Path: '' }], [dir, { Path: 7 }], [dir, { FilePath: 'src/app.ts' }]]) {
    assert.deepEqual(pre('require-spec', cwd, ruta), { decision: 'allow', reason: esperado }, JSON.stringify(ruta));
  }
});

test('SPEC-042 CA-4.1: con .sdd.json ilegible también lo dice', () => {
  const r = pre('require-spec', proyecto({ sddJson: '{ roto' }), {});
  assert.equal(r.decision, 'allow');
  assert.match(r.reason, /write_file/);
});

test('SPEC-042 CA-4.2: sin .sdd.json, permite sin motivo', () => {
  assert.deepEqual(pre('require-spec', proyecto({ sddJson: null }), {}), ALLOW);
});

test('SPEC-042 CA-4: con gates.requireSpec en false no hay gate que avise', () => {
  const dir = proyecto({ sddJson: { ...SDD_JSON, gates: { ...SDD_JSON.gates, requireSpec: false } } });
  assert.deepEqual(pre('require-spec', dir, {}), ALLOW);
});

test('SPEC-042 CA-4.3: el motivo sale en el idioma del proyecto', () => {
  const artefacto = tmp('zz');
  fs.cpSync(ARTEFACTO, artefacto, { recursive: true });
  fs.mkdirSync(path.join(artefacto, 'core', 'roles', 'zz')); // hace de zz un idioma soportado
  escribe(artefacto, 'mensajes/zz/mensajes.json', JSON.stringify({ [CLAVE]: '[zz] {herramienta}' }));
  const dir = proyecto({ sddJson: { ...SDD_JSON, idioma: 'zz' } });
  assert.deepEqual(pre('require-spec', dir, {}, { artefacto }), { decision: 'allow', reason: '[zz] write_file' });
});

test('SPEC-042 CA-4.4: protege-verdad, sin ruta, permite sin motivo', () => {
  assert.deepEqual(pre('protege-verdad', proyecto(), {}), ALLOW);
});
