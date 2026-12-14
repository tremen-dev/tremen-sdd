import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { REPO_ROOT } from '../checks/_util.mjs';
import { leerSddJson } from '../../core/lib/sdd-json.mjs';
import { mensajeSddJsonIlegible } from '../../core/lib/sdd-json-mensaje.mjs';
import { traductor } from '../../core/lib/mensajes.mjs';
import { fixtureWorktrees, escribeSddJson, cambiaSddJson, SDD_JSON_VALIDO } from '../../core/tests/_worktrees-fixtures.mjs';

// SPEC-034 CA-2, CA-3 y CA-6 (ADR-022): require-spec y protege-verdad juzgan el
// árbol del FICHERO, no el de la sesión, en los adaptadores que los tienen. Se
// ejercen los adaptadores CONSTRUIDOS (dist/): los hooks como proceso con el
// payload por stdin en el formato de su harness; el plugin de opencode llamando a
// su factory. Fixture de worktrees reales (core/tests/_worktrees-fixtures.mjs).
// Salvo que el caso diga otra cosa, la sesión es P.
const DIST = path.join(REPO_ROOT, 'dist');
const hook = (h, n) => path.join(DIST, h, 'hooks', `${n}.mjs`);
const ROTO = '{ roto';

// --- Formato de cada harness, normalizado a { decision: 'allow'|'deny', reason } ---

function ejecuta(script, payload) {
  const r = spawnSync('node', [script], {
    input: JSON.stringify(payload), encoding: 'utf8', env: { ...process.env, SDD_SKIP_GATE: '' },
  });
  assert.equal(r.status, 0, `${script}: ${r.stderr}`);
  return r.stdout.trim();
}

function estiloClaude(h) {
  return (n, sesion, fichero, { rol } = {}) => {
    const extra = rol ? { agent_type: rol } : {};
    const out = ejecuta(hook(h, n), { cwd: sesion, tool_name: 'Edit', tool_input: { file_path: fichero }, ...extra });
    if (!out) return { decision: 'allow' };
    const j = JSON.parse(out).hookSpecificOutput;
    return { decision: j.permissionDecision, reason: j.permissionDecisionReason };
  };
}

function antigravity(n, sesion, fichero) {
  return JSON.parse(ejecuta(hook('antigravity', n), {
    workspacePaths: [sesion], cwd: sesion, toolCall: { name: 'write_to_file', args: { TargetFile: fichero } },
  }));
}

async function opencode(n, sesion, fichero) {
  assert.equal(n, 'require-spec');
  const mod = await import(pathToFileURL(path.join(DIST, 'opencode', 'plugins', 'require-spec.mjs')).href);
  const before = (await mod.RequireSpecPlugin({ directory: sesion, worktree: sesion }))['tool.execute.before'];
  const prev = process.env.SDD_SKIP_GATE;
  delete process.env.SDD_SKIP_GATE;
  try {
    await before({ tool: 'write' }, { args: { filePath: fichero } });
    return { decision: 'allow' };
  } catch (e) {
    assert.equal(e.name, 'SddGateError', `opencode deniega con SddGateError, no con ${e.name}: ${e.message}`);
    return { decision: 'deny', reason: e.message };
  } finally {
    if (prev !== undefined) process.env.SDD_SKIP_GATE = prev;
  }
}

const ADAPTADORES = {
  'claude-code': estiloClaude('claude-code'),
  'kimi-code': estiloClaude('kimi-code'),
  antigravity,
  opencode,
};

// Fixtures por escenario, creados una vez y compartidos por los adaptadores.
const memo = (crea) => { let v; return () => (v ??= crea()); };
const base = memo(() => fixtureWorktrees());
const conPIlegible = memo(() => { const f = fixtureWorktrees(); escribeSddJson(f.P, ROTO); return f; });
const conW2Ilegible = memo(() => { const f = fixtureWorktrees(); escribeSddJson(f.W2, ROTO); return f; });
const conW2Lib = memo(() => { const f = fixtureWorktrees(); cambiaSddJson(f.W2, { rutasVigiladas: ['lib/'] }); return f; });
const conW2SinProtege = memo(() => {
  const f = fixtureWorktrees();
  cambiaSddJson(f.W2, { gates: { ...SDD_JSON_VALIDO.gates, protegeVerdad: false } });
  return f;
});
const sinRaiz = memo(() => fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-sin-raiz-'))));

const rama = (r) => `'${r}'`; // el motivo nombra la rama entre comillas
const bloque = (raiz) => mensajeSddJsonIlegible(leerSddJson(raiz));

// --- CA-2: require-spec juzga la rama y la spec del árbol del fichero ---

for (const [h, gate] of Object.entries(ADAPTADORES)) {
  test(`SPEC-034 CA-2.1 [${h}]: (a) W2, (c) P con sesión en W1, (d) N y (e) P con sesión en P/src se deniegan con la rama del fichero`, async () => {
    const { P, W1, W2, N } = base();
    const casos = [
      ['(a)', P, path.join(W2, 'src', 'a.js'), 'wip'],
      ['(c)', W1, path.join(P, 'src', 'a.js'), 'main'],
      ['(d)', P, path.join(N, 'src', 'a.js'), 'wip2'],
      ['(e)', path.join(P, 'src'), path.join(P, 'src', 'a.js'), 'main'],
    ];
    for (const [caso, sesion, fichero, esperada] of casos) {
      const r = await gate('require-spec', sesion, fichero);
      assert.equal(r.decision, 'deny', `caso ${caso}`);
      assert.ok(r.reason.includes(rama(esperada)), `caso ${caso}: el motivo nombra ${esperada}: ${r.reason}`);
    }
  });

  test(`SPEC-034 CA-2.2 [${h}]: (b) W1/src/a.js se permite con la spec aprobada de W1, aunque P esté en main sin ella`, async () => {
    const { W1 } = base();
    assert.equal((await gate('require-spec', base().P, path.join(W1, 'src', 'a.js'))).decision, 'allow');
  });

  test(`SPEC-034 CA-2.3 [${h}]: (f) W2/README.md se permite (no vigilada en W2)`, async () => {
    const { P, W2 } = base();
    assert.equal((await gate('require-spec', P, path.join(W2, 'README.md'))).decision, 'allow');
  });

  // --- CA-3: la configuración y su estado salen del .sdd.json del árbol del fichero ---

  test(`SPEC-034 CA-3.1 [${h}]: con el .sdd.json de P ilegible, (a) W2/README.md y (b) un fichero sin raíz se permiten`, async () => {
    const { P, W2 } = conPIlegible();
    assert.equal((await gate('require-spec', P, path.join(W2, 'README.md'))).decision, 'allow', '(a)');
    assert.equal((await gate('require-spec', P, path.join(sinRaiz(), 'x.js'))).decision, 'allow', '(b)');
  });

  test(`SPEC-034 CA-3.2 [${h}]: (c) P/README.md con P ilegible se deniega con el texto de SPEC-027 CA-4 (P/.sdd.json)`, async () => {
    const { P } = conPIlegible();
    const r = await gate('require-spec', P, path.join(P, 'README.md'));
    assert.equal(r.decision, 'deny');
    assert.ok(r.reason.includes(bloque(P)), r.reason);
    assert.ok(r.reason.includes(path.join(P, '.sdd.json')), r.reason);
  });

  test(`SPEC-034 CA-3.3 [${h}]: (d) con W2 ilegible, W2/README.md se deniega nombrando W2/.sdd.json y W2/.sdd.json se permite`, async () => {
    const { P, W2 } = conW2Ilegible();
    const r = await gate('require-spec', P, path.join(W2, 'README.md'));
    assert.equal(r.decision, 'deny');
    assert.ok(r.reason.includes(bloque(W2)), r.reason);
    assert.ok(r.reason.includes(path.join(W2, '.sdd.json')), r.reason);
    assert.equal((await gate('require-spec', P, path.join(W2, '.sdd.json'))).decision, 'allow');
  });

  test(`SPEC-034 CA-3.4 [${h}]: (e) con rutasVigiladas ["lib/"] en W2, W2/lib/x.js se deniega y W2/src/x.js se permite`, async () => {
    const { P, W2 } = conW2Lib();
    const r = await gate('require-spec', P, path.join(W2, 'lib', 'x.js'));
    assert.equal(r.decision, 'deny');
    assert.ok(r.reason.includes(rama('wip')), r.reason);
    assert.equal((await gate('require-spec', P, path.join(W2, 'src', 'x.js'))).decision, 'allow');
  });
}

// --- CA-6: protege-verdad juzga contra el árbol del fichero ---

const MENSAJES = (h) => traductor(path.join(REPO_ROOT, 'adapters', h, 'mensajes'), 'es');
const CON_PROTEGE = ['claude-code', 'kimi-code', 'antigravity'];
const CON_DUENO = ['claude-code', 'kimi-code'];
const verdad = (raiz) => [path.join(raiz, 'FOUNDATION.md'), path.join(raiz, 'docs', 'fundacion', 'reglas.md')];

for (const h of CON_PROTEGE) {
  const gate = ADAPTADORES[h];

  test(`SPEC-034 CA-6.1 [${h}]: (a) W2/docs/tablero.md se deniega con el mensaje de hoy`, async () => {
    const { P, W2 } = base();
    const r = await gate('protege-verdad', P, path.join(W2, 'docs', 'tablero.md'), { rol: 'sdd-implementador' });
    assert.equal(r.decision, 'deny');
    assert.equal(r.reason, MENSAJES(h)('protege-verdad.tablero-generado'));
  });

  test(`SPEC-034 CA-6.3 [${h}]: (c) los documentos de verdad de W2 con sdd-arquitecto y tremen-sdd:sdd-arquitecto se permiten`, async () => {
    const { P, W2 } = base();
    for (const rol of ['sdd-arquitecto', 'tremen-sdd:sdd-arquitecto']) {
      for (const f of verdad(W2)) {
        assert.equal((await gate('protege-verdad', P, f, { rol })).decision, 'allow', `${rol} ${f}`);
      }
    }
  });

  test(`SPEC-034 CA-6.3 [${h}]: (e) W2/docs/tablero.md con gates.protegeVerdad false en W2 se permite`, async () => {
    const { P, W2 } = conW2SinProtege();
    assert.equal((await gate('protege-verdad', P, path.join(W2, 'docs', 'tablero.md'), { rol: 'sdd-implementador' })).decision, 'allow');
  });
}

for (const h of CON_DUENO) {
  const gate = ADAPTADORES[h];
  test(`SPEC-034 CA-6.2 [${h}]: (b) los documentos de verdad de W2 y (d) P/FOUNDATION.md con sesión en P/src se deniegan a sdd-implementador`, async () => {
    const { P, W2 } = base();
    const casos = [
      ['(b)', P, W2, 'FOUNDATION.md'], ['(b)', P, W2, 'docs/fundacion/reglas.md'],
      ['(d)', path.join(P, 'src'), P, 'FOUNDATION.md'],
    ];
    for (const [caso, sesion, raiz, rel] of casos) {
      const r = await gate('protege-verdad', sesion, path.join(raiz, ...rel.split('/')), { rol: 'sdd-implementador' });
      assert.equal(r.decision, 'deny', `caso ${caso} ${rel}`);
      assert.equal(r.reason, MENSAJES(h)('protege-verdad.documento-de-verdad', { rel }), `caso ${caso}`);
    }
  });
}

test('SPEC-034 CA-6.2 [kimi-code]: sin identidad de rol se mantiene la degradación de ADR-003 punto 5', async () => {
  const { P, W2 } = base();
  for (const f of verdad(W2)) assert.equal((await ADAPTADORES['kimi-code']('protege-verdad', P, f)).decision, 'allow', f);
});

test('SPEC-034 CA-6.2 [antigravity]: no tiene la regla de dueño y no cambia: (b) y (d) se permiten', async () => {
  const { P, W2 } = base();
  for (const f of verdad(W2)) assert.equal((await antigravity('protege-verdad', P, f)).decision, 'allow', f);
  assert.equal((await antigravity('protege-verdad', path.join(P, 'src'), path.join(P, 'FOUNDATION.md'))).decision, 'allow');
});
