import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { REPO_ROOT } from '../checks/_util.mjs';
import {
  fixtureWorktrees, cambiaSddJson, escribe, spec, dirEpica, SDD_JSON_VALIDO,
} from '../../core/tests/_worktrees-fixtures.mjs';

// SPEC-034 CA-4 y CA-5 (ADR-022 §2): calidad valida y lintea contra el árbol del
// FICHERO, y valida también el ledger tocado (entrada 71). Se ejercen los hooks
// CONSTRUIDOS de claude-code y antigravity como proceso, con el PostToolUse por
// stdin. Fixture de worktrees reales; salvo que el caso diga otra cosa, la sesión
// es P.
const DIST = path.join(REPO_ROOT, 'dist');

function claude(sesion, fichero, env = {}) {
  const r = spawnSync('node', [path.join(DIST, 'claude-code', 'hooks', 'calidad.mjs')], {
    input: JSON.stringify({ cwd: sesion, tool_name: 'Edit', tool_input: { file_path: fichero } }),
    encoding: 'utf8', env: { ...process.env, ...env },
  });
  return { code: r.status, err: r.stderr };
}

function antigravity(sesion, fichero) {
  const r = spawnSync('node', [path.join(DIST, 'antigravity', 'hooks', 'calidad.mjs')], {
    input: JSON.stringify({ workspacePaths: [sesion], cwd: sesion, toolCall: { name: 'write_to_file', args: { TargetFile: fichero } } }),
    encoding: 'utf8',
  });
  return { code: r.status, out: r.stdout.trim(), err: r.stderr };
}

// Spec de EPIC-002 con estado e historial desincronizados (CA-4 b).
const SPEC_002_MAL = '---\nid: SPEC-002\ntipo: spec\nepica: EPIC-002\nestado: aprobada\nhistorial:\n'
  + '  - {estado: borrador, fecha: 2026-12-01, por: sdd-arquitecto}\n---\n# SPEC-002\n';

// Ledger con las secciones de la plantilla (marcas sdd-seccion) y estas filas de matriz.
function ledger(id, filas, { antesDelFrontmatter = '' } = {}) {
  return [
    ...(antesDelFrontmatter ? [antesDelFrontmatter] : []),
    '---', `id: ${id}`, 'tipo: ledger', 'epica: EPIC-002', '---', `# Ledger — ${id}`, '',
    '## Resumen', '- Fase: x', '',
    '## Matriz de criterios de aceptación', '<!-- sdd-seccion: matriz -->',
    '| CA | Implementado (fichero) | Test (fichero/caso) | Verif. | Estado |', '|---|---|---|---|---|',
    ...filas.map(([ca, e]) => `| ${ca} | x.mjs | x.test.mjs | | ${e} |`), '',
    '## Evidencia de CA manuales', '<!-- sdd-seccion: evidencia -->',
    '| CA | Entorno | Ejecutó | Observado | Commit | Fecha | Notas |', '|---|---|---|---|---|---|---|', '',
    '## Veredicto del verificador', '<!-- sdd-seccion: veredicto -->', '',
    '## Salvedades / follow-ups', '',
  ].join('\n');
}

// Línea de celdas encima de `---`: el caso de la entrada 71.
const LEDGER_ROTO = ledger('SPEC-001', [['CA-1', '❌']], { antesDelFrontmatter: '| CA-1 | x.mjs | | | ❌ |' });

// Spec con un CA [manual] (CA-2) y su ledger con la fila de CA-2 repetida (CA-5 c).
const CUERPO_MANUAL = ['# SPEC-003', '',
  '### CA-1 — Automático', '- **Given**: …', '',
  '### CA-2 [manual] — Recorrido', '- `ejecuta`: humano', '- `bloquea-hecho`: sí', '- `comprobacion`: el panel muestra el recurso', ''].join('\n');

const sinCalidad = (raiz) => cambiaSddJson(raiz, { gates: { ...SDD_JSON_VALIDO.gates, calidad: false } });

// --- CA-4: calidad valida y lintea contra el árbol del fichero ---

test('SPEC-034 CA-4.1: (a) la SPEC-001 coherente de W1, con su épica solo en W1, no da «épica inexistente»', () => {
  const { P, W1 } = fixtureWorktrees();
  const f = path.join(dirEpica(W1), 'SPEC-001-x.md');
  assert.deepEqual(claude(P, f), { code: 0, err: '' });
  assert.deepEqual(antigravity(P, f), { code: 0, out: '{}', err: '' });
});

test('SPEC-034 CA-4.2: (b) una SPEC-002 desincronizada en W1 sigue dando el error de historial', () => {
  const { P, W1 } = fixtureWorktrees();
  const f = path.join(dirEpica(W1), 'SPEC-002-mal.md');
  escribe(f, SPEC_002_MAL);
  const c = claude(P, f);
  assert.equal(c.code, 2, c.err);
  assert.match(c.err, /historial/);
  assert.doesNotMatch(c.err, /épica inexistente/);
  const a = antigravity(P, f);
  assert.equal(a.out, '{}');
  assert.match(a.err, /historial/);
  assert.doesNotMatch(a.err, /épica inexistente/);
});

test('SPEC-034 CA-4.3: (c) [claude-code] con linter auto en W2, lintea con la configuración de W2 y no con la de P', () => {
  const { P, W2 } = fixtureWorktrees();
  cambiaSddJson(W2, { linter: 'auto' });
  const f = path.join(W2, 'src', 'app.py');
  escribe(f, 'x=1\n');
  // Stub de ruff que SIEMPRE sale con 2: si se invoca, el hook sale con 2.
  const stubDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-stub-'));
  if (process.platform === 'win32') {
    fs.writeFileSync(path.join(stubDir, 'ruff.cmd'), '@echo off\r\nexit /b 2\r\n');
  } else {
    fs.writeFileSync(path.join(stubDir, 'ruff'), '#!/bin/sh\nexit 2\n');
    fs.chmodSync(path.join(stubDir, 'ruff'), 0o755);
  }
  const env = { PATH: stubDir + path.delimiter + process.env.PATH };

  fs.writeFileSync(path.join(W2, 'ruff.toml'), '[lint]\n');
  const conW2 = claude(P, f, env);
  assert.equal(conW2.code, 2, 'con ruff.toml en W2 lintea: ' + conW2.err);
  assert.match(conW2.err, /ruff/);

  fs.rmSync(path.join(W2, 'ruff.toml'));
  fs.writeFileSync(path.join(P, 'ruff.toml'), '[lint]\n');
  assert.deepEqual(claude(P, f, env), { code: 0, err: '' }, 'con ruff.toml solo en P no invoca el stub');
});

test('SPEC-034 CA-4.4: (d) con gates.calidad false en W1, la SPEC-002 de (b) sale con 0 en los dos adaptadores', () => {
  const { P, W1 } = fixtureWorktrees();
  const f = path.join(dirEpica(W1), 'SPEC-002-mal.md');
  escribe(f, SPEC_002_MAL);
  sinCalidad(W1);
  assert.deepEqual(claude(P, f), { code: 0, err: '' });
  const a = antigravity(P, f);
  assert.equal(a.code, 0);
  assert.equal(a.err, '');
});

// --- CA-5: calidad valida también el ledger tocado ---

test('SPEC-034 CA-5.1: (a) un ledger con una línea encima de `---` da «sin frontmatter o sin \'id\'»', () => {
  const { P, W1 } = fixtureWorktrees();
  const f = path.join(dirEpica(W1), 'SPEC-001-x.ledger.md');
  escribe(f, LEDGER_ROTO);
  const c = claude(P, f);
  assert.equal(c.code, 2, c.err);
  assert.match(c.err, /SPEC-001-x\.ledger\.md: sin frontmatter o sin 'id'/);
  const a = antigravity(P, f);
  assert.equal(a.code, 0);
  assert.equal(a.out, '{}');
  assert.match(a.err, /SPEC-001-x\.ledger\.md: sin frontmatter o sin 'id'/);
});

test('SPEC-034 CA-5.2: (b) un ledger correcto de W1, con su spec y su épica solo en W1, no da ningún aviso', () => {
  const { P, W1 } = fixtureWorktrees();
  const f = path.join(dirEpica(W1), 'SPEC-001-x.ledger.md');
  escribe(f, ledger('SPEC-001', [['CA-1', '❌']]));
  assert.deepEqual(claude(P, f), { code: 0, err: '' });
  assert.deepEqual(antigravity(P, f), { code: 0, out: '{}', err: '' });
});

test('SPEC-034 CA-5.3: (c) el ledger de una spec con CA [manual] y la fila de ese CA repetida da el error de fila repetida', () => {
  const { P, W1 } = fixtureWorktrees();
  escribe(path.join(dirEpica(W1), 'SPEC-003-m.md'), spec('SPEC-003', 'aprobada', CUERPO_MANUAL));
  const f = path.join(dirEpica(W1), 'SPEC-003-m.ledger.md');
  escribe(f, ledger('SPEC-003', [['CA-1', '❌'], ['CA-2', '❌'], ['CA-2', '❌']]));
  const repetida = /SPEC-003-m\.ledger\.md: CA-2: fila repetida en la matriz/;
  const c = claude(P, f);
  assert.equal(c.code, 2, c.err);
  assert.match(c.err, repetida);
  const a = antigravity(P, f);
  assert.equal(a.code, 0);
  assert.equal(a.out, '{}');
  assert.match(a.err, repetida);
});

test('SPEC-034 CA-5.4: (d) el ledger roto de (a) con gates.calidad false en W1 sale con 0, sin aviso', () => {
  const { P, W1 } = fixtureWorktrees();
  const f = path.join(dirEpica(W1), 'SPEC-001-x.ledger.md');
  escribe(f, LEDGER_ROTO);
  sinCalidad(W1);
  assert.deepEqual(claude(P, f), { code: 0, err: '' });
  const a = antigravity(P, f);
  assert.equal(a.code, 0);
  assert.equal(a.err, '');
});
