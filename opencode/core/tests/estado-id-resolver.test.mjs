import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolverId, esFormaId } from '../lib/id-artefacto.mjs';

// SPEC-035 CA-1: resolver un id es una función pura del núcleo. Un docs/ temporal
// con la disposición de scaffold.mjs (nunca el árbol real).
const LIB = path.join(path.dirname(path.dirname(fileURLToPath(import.meta.url))), 'lib');

function docsCa1() {
  const docs = path.join(fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-id-'))), 'docs');
  const pon = (rel) => {
    const f = path.join(docs, ...rel.split('/'));
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, `# ${rel}\n`);
    return f;
  };
  const f = {
    epica: pon('epicas/EPIC-001-x/_epica.md'),
    fix: pon('epicas/EPIC-FIX/_epica.md'),
    spec: pon('epicas/EPIC-001-x/SPEC-001-alta.md'),
    ledger: pon('epicas/EPIC-001-x/SPEC-001-alta.ledger.md'),
    diez: pon('epicas/EPIC-001-x/SPEC-010-diez.md'),
    task: pon('epicas/EPIC-001-x/TASK-001-logo.md'),
    adr: pon('adr/ADR-001-usar-x.md'),
    dosA: pon('epicas/EPIC-001-x/SPEC-002-a.md'),
    dosB: pon('epicas/EPIC-FIX/SPEC-002-b.md'),
  };
  return { docs, f };
}

// Contenido de todos los ficheros bajo `dir` (para «no escribe nada»).
function foto(dir) {
  const out = {};
  for (const e of fs.readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (e.isFile()) {
      const p = path.join(e.parentPath ?? e.path, e.name);
      out[p] = fs.readFileSync(p, 'utf8');
    }
  }
  return out;
}

test('SPEC-035 CA-1.2: cada id da exactamente su fichero; SPEC-001 no devuelve el ledger', () => {
  const { docs, f } = docsCa1();
  assert.deepEqual(resolverId(docs, 'SPEC-001'), [f.spec]);
  assert.deepEqual(resolverId(docs, 'TASK-001'), [f.task]);
  assert.deepEqual(resolverId(docs, 'ADR-001'), [f.adr]);
  assert.deepEqual(resolverId(docs, 'EPIC-001'), [f.epica]);
  assert.deepEqual(resolverId(docs, 'EPIC-FIX'), [f.fix]);
  assert.deepEqual(resolverId(docs, 'SPEC-010'), [f.diez]);
});

test('SPEC-035 CA-1.3: el id casa entero, seguido de «-»', () => {
  const { docs } = docsCa1();
  assert.deepEqual(resolverId(docs, 'SPEC-01'), [], 'SPEC-01 no devuelve SPEC-010');
  assert.deepEqual(resolverId(docs, 'SPEC-0010'), []);
  assert.deepEqual(resolverId(docs, 'EPIC-00'), []);
  assert.deepEqual(resolverId(docs, 'EPIC-FI'), []);
});

test('SPEC-035 CA-1.4: SPEC-002 devuelve las dos rutas; SPEC-999, una lista vacía', () => {
  const { docs, f } = docsCa1();
  assert.deepEqual([...resolverId(docs, 'SPEC-002')].sort(), [f.dosA, f.dosB].sort());
  assert.deepEqual(resolverId(docs, 'SPEC-999'), []);
});

test('SPEC-035 CA-1.1: cada tipo se busca en el sitio de su tipo', () => {
  const { docs, f } = docsCa1();
  // Un SPEC fuera de una épica, un ADR dentro de una y una épica sin _epica.md no casan.
  fs.writeFileSync(path.join(docs, 'SPEC-003-suelta.md'), 'x');
  fs.writeFileSync(path.join(docs, 'epicas', 'EPIC-001-x', 'ADR-002-mal.md'), 'x');
  fs.mkdirSync(path.join(docs, 'epicas', 'EPIC-003-vacia'));
  fs.mkdirSync(path.join(docs, 'adr', 'ADR-004-dir'));
  assert.deepEqual(resolverId(docs, 'SPEC-003'), []);
  assert.deepEqual(resolverId(docs, 'ADR-002'), []);
  assert.deepEqual(resolverId(docs, 'EPIC-003'), []);
  assert.deepEqual(resolverId(docs, 'ADR-004'), []);
  assert.deepEqual(resolverId(docs, 'ADR-001'), [f.adr]);
});

test('SPEC-035 CA-1.1: un docs/ sin epicas/ ni adr/, o que no existe, da una lista vacía', () => {
  const vacio = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-id-vacio-'));
  assert.deepEqual(resolverId(vacio, 'SPEC-001'), []);
  assert.deepEqual(resolverId(vacio, 'ADR-001'), []);
  assert.deepEqual(resolverId(vacio, 'EPIC-001'), []);
  assert.deepEqual(resolverId(path.join(vacio, 'no-existe'), 'SPEC-001'), []);
});

test('SPEC-035 CA-1.5: no escribe nada en el docs/', () => {
  const { docs } = docsCa1();
  const antes = foto(docs);
  for (const id of ['SPEC-001', 'SPEC-002', 'SPEC-999', 'TASK-001', 'ADR-001', 'EPIC-001', 'EPIC-FIX']) resolverId(docs, id);
  assert.deepEqual(foto(docs), antes);
});

test('SPEC-035: forma de id (prefijo en mayúsculas, guion y sufijo de cifras o letras mayúsculas)', () => {
  for (const s of ['SPEC-001', 'TASK-001', 'ADR-001', 'EPIC-001', 'EPIC-FIX', 'EPIC-MANT', 'SPEC-60']) assert.ok(esFormaId(s), s);
  for (const s of ['spec-001', 'SPEC-', 'SPEC001', 'FOO-001', 'SPEC-001-x', 'SPEC-00a', 'docs/SPEC-001.md', 'SPEC-001.md', '', undefined]) {
    assert.equal(esFormaId(s), false, String(s));
  }
});

// El cierre de imports del módulo: solo node:* y módulos de core/ (nucleo-aislado
// vigila además core/ entero); ninguno lanza procesos ni escribe.
function cierreDeImports(fichero, vistos = new Map()) {
  if (vistos.has(fichero)) return vistos;
  const src = fs.readFileSync(fichero, 'utf8');
  vistos.set(fichero, src);
  for (const [, spec] of src.matchAll(/^import\s[^;]*?from\s+['"]([^'"]+)['"]/gm)) {
    if (spec.startsWith('node:')) continue;
    assert.ok(spec.startsWith('./'), `${path.basename(fichero)} importa '${spec}': solo node:* o core/lib/`);
    cierreDeImports(path.join(path.dirname(fichero), spec), vistos);
  }
  return vistos;
}

test('SPEC-035 CA-1.5: el módulo solo importa node:* y core/, no lanza procesos ni escribe', () => {
  for (const [f, src] of cierreDeImports(path.join(LIB, 'id-artefacto.mjs'))) {
    assert.equal(path.dirname(f), LIB, `${f} está en core/lib/`);
    assert.doesNotMatch(src, /node:child_process|\bspawn(Sync)?\(|\bexec(Sync|File|FileSync)?\(/, `${path.basename(f)} no lanza procesos`);
    if (path.basename(f) === 'id-artefacto.mjs') {
      assert.doesNotMatch(src, /\b(write|append|mkdir|rm|rename|copy|unlink|cp)\w*\(/, 'id-artefacto.mjs no escribe');
    }
  }
});
