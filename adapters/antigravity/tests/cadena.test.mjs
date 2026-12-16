// SPEC-042 CA-2: la cadena completa, desde la declaración hasta la decisión. Parte de lo
// que declara hooks.json en la raíz del artefacto, no de la ruta del script: si la
// ubicación, el matcher o el argumento con la ruta no son los documentados, falla.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ARTEFACTO, VIGENTES, RUTA_SPEC, escribe, payload, proyecto, spec, correComando } from './_proyecto.mjs';
import { evaluarRequireSpec } from '../../../core/lib/require-spec.mjs';
import { traductor } from '../../../core/lib/mensajes.mjs';

// Lanza los hooks que hooks.json declara para ese evento y esa herramienta:
// { <grupo>: resultado }. Ninguno puede fallar (un código distinto de 0 no bloquea).
function dispara(evento, herramienta, cwd, rel, extra = {}) {
  const declarados = JSON.parse(fs.readFileSync(path.join(ARTEFACTO, 'hooks.json'), 'utf8'));
  const doc = payload({ evento, herramienta, cwd, ruta: { Path: path.join(cwd, rel) }, ...extra });
  const r = {};
  for (const [grupo, eventos] of Object.entries(declarados)) {
    for (const { matcher, hooks } of eventos[evento] ?? []) {
      if (!new RegExp(`^(?:${matcher})$`).test(herramienta)) continue;
      for (const { command } of hooks) {
        r[grupo] = correComando(command, doc);
        assert.equal(r[grupo].code, 0, `${grupo}: ${r[grupo].err}`);
      }
    }
  }
  return r;
}

const ALLOW = { decision: 'allow' };

for (const h of VIGENTES) {
  test(`SPEC-042 CA-2.1 [${h}]: en main, sin spec, src/app.ts se deniega con el motivo de require-spec`, () => {
    const dir = proyecto();
    const r = dispara('PreToolUse', h, dir, 'src/app.ts');
    assert.deepEqual(r['tremen-sdd-require-spec']?.doc,
      { decision: 'deny', reason: evaluarRequireSpec({ rama: 'main', cwd: dir }).motivo });
    assert.deepEqual(r['tremen-sdd-protege-verdad']?.doc, ALLOW);
  });

  test(`SPEC-042 CA-2.2 [${h}]: en ft/SPEC-001-x, con SPEC-001 en aprobada, se permite`, () => {
    const dir = proyecto({ rama: 'ft/SPEC-001-x', estadoSpec: 'aprobada' });
    const r = dispara('PreToolUse', h, dir, 'src/app.ts');
    assert.deepEqual(r['tremen-sdd-require-spec']?.doc, ALLOW);
    assert.deepEqual(r['tremen-sdd-protege-verdad']?.doc, ALLOW);
  });

  test(`SPEC-042 CA-2.3 [${h}]: docs/tablero.md lo deniega protege-verdad`, () => {
    const r = dispara('PreToolUse', h, proyecto(), 'docs/tablero.md');
    assert.deepEqual(r['tremen-sdd-protege-verdad']?.doc, {
      decision: 'deny', reason: traductor(path.join(ARTEFACTO, 'mensajes'), 'es')('protege-verdad.tablero-generado'),
    });
  });

  test(`SPEC-042 CA-2.4 [${h}]: una spec con el historial desincronizado llega como aviso de calidad al resultado`, () => {
    const dir = proyecto({ estadoSpec: 'borrador' });
    escribe(dir, RUTA_SPEC, spec('aprobada', 'borrador'));
    const r = dispara('PostToolUse', h, dir, RUTA_SPEC, { result: 'Fichero escrito.' });
    assert.deepEqual(Object.keys(r), ['tremen-sdd-calidad']);
    const { doc, err } = r['tremen-sdd-calidad'];
    assert.deepEqual(Object.keys(doc), ['overwriteResult']);
    assert.match(doc.overwriteResult, /^Fichero escrito\.\s+\[sdd-calidad\] Artefacto inconsistente:[\s\S]*historial/);
    assert.match(err, /\[sdd-calidad\] Artefacto inconsistente:/);
  });
}
