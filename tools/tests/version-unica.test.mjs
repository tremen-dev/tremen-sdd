// SPEC-016 CA-1c — hay UN check del repo, cableado en `npm run check`, que FALLA
// si alguna versión declarada en el árbol fuente diverge de package.json.version
// (ADR-010 §4: una sola fuente de versión), y que impide declarar `version` a la
// vez en el plugin.json y en la entrada del marketplace (regla de Claude Code:
// «Avoid setting version in both plugin.json and the marketplace entry»).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checkVersionUnica, declaraciones } from '../checks/version-unica.mjs';
import { PASOS } from '../check.mjs';

const REPO = path.dirname(path.dirname(path.dirname(fileURLToPath(import.meta.url))));

// Fixture: repo mínimo con package.json + un adaptador con plugin.json + marketplace.
function fixture({ pkgVersion = '1.0.0', pluginVersion = '1.0.0', entradaMarketplace = {} } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-verunica-'));
  fs.mkdirSync(path.join(dir, 'adapters', 'demo', '.claude-plugin'), { recursive: true });
  fs.mkdirSync(path.join(dir, '.claude-plugin'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', version: pkgVersion }));
  const plg = { name: 'demo' };
  if (pluginVersion !== null) plg.version = pluginVersion;
  fs.writeFileSync(path.join(dir, 'adapters', 'demo', '.claude-plugin', 'plugin.json'), JSON.stringify(plg));
  fs.writeFileSync(path.join(dir, '.claude-plugin', 'marketplace.json'), JSON.stringify({
    name: 'demo', plugins: [{ name: 'demo', source: './dist/demo', ...entradaMarketplace }],
  }));
  return dir;
}

test('CA-1c: el check pasa sobre el árbol fuente real del repo', () => {
  const { ok, errores } = checkVersionUnica(REPO);
  assert.ok(ok, 'version-unica falla en el repo:\n' + errores.join('\n'));
});

test('CA-1c: FALLA si un plugin.json del fuente declara una version distinta de package.json', () => {
  const { ok, errores } = checkVersionUnica(fixture({ pkgVersion: '0.5.0', pluginVersion: '0.4.0' }));
  assert.equal(ok, false);
  assert.ok(errores.join('\n').includes('0.4.0'), 'el error no nombra la versión divergente');
});

test('CA-1c: FALLA si un plugin.json del fuente no declara version', () => {
  const { ok, errores } = checkVersionUnica(fixture({ pluginVersion: null }));
  assert.equal(ok, false);
  assert.match(errores.join('\n'), /version/i);
});

test('CA-1c: FALLA si la entrada del marketplace declara version (ADR-010 §4b)', () => {
  const { ok, errores } = checkVersionUnica(fixture({ entradaMarketplace: { version: '1.0.0' } }));
  assert.equal(ok, false);
  assert.match(errores.join('\n'), /marketplace/i);
});

test('CA-1c: pasa cuando todo el árbol fuente declara la misma version que package.json', () => {
  const { ok } = checkVersionUnica(fixture({ pkgVersion: '2.3.4', pluginVersion: '2.3.4' }));
  assert.equal(ok, true);
});

// --- SPEC-041 CA-3 / ADR-024 §4: también el plugin.json de la raíz del adaptador ---

// Repo mínimo con la versión 2.0.0. `adaptadores` es { nombre: { rutaRelativa: contenido } }.
function fixtureAdaptadores(adaptadores) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-verunica-raiz-'));
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', version: '2.0.0' }));
  for (const [nombre, ficheros] of Object.entries(adaptadores)) {
    fs.mkdirSync(path.join(dir, 'adapters', nombre), { recursive: true });
    for (const [rel, contenido] of Object.entries(ficheros)) {
      const f = path.join(dir, 'adapters', nombre, rel);
      fs.mkdirSync(path.dirname(f), { recursive: true });
      fs.writeFileSync(f, contenido);
    }
  }
  return dir;
}

const manifiesto = (version) => JSON.stringify({ name: 'demo', version });

test('SPEC-041 CA-3.1: el plugin.json de Antigravity declara la version de package.json', () => {
  const version = (rel) => JSON.parse(fs.readFileSync(path.join(REPO, rel), 'utf8')).version;
  assert.equal(version('adapters/antigravity/plugin.json'), version('package.json'));
});

test('SPEC-041 CA-3.2: el check no nombra ningún harness', () => {
  const codigo = fs.readFileSync(path.join(REPO, 'tools', 'checks', 'version-unica.mjs'), 'utf8')
    .replace(/^\s*\/\/.*$/gm, '');
  for (const e of fs.readdirSync(path.join(REPO, 'adapters'))) assert.ok(!codigo.includes(e), `el check nombra '${e}'`);
});

test('SPEC-041 CA-3.3: en el repo real mira exactamente los manifiestos de claude-code y antigravity', () => {
  assert.deepEqual(declaraciones(REPO).map((d) => d.ubicacion).sort(), [
    'adapters/antigravity/plugin.json',
    'adapters/claude-code/.claude-plugin/plugin.json',
  ]);
});

test('SPEC-041 CA-3.4: FALLA si el plugin.json de la raíz del adaptador declara otra version, y nombra el fichero y las dos', () => {
  const { ok, errores } = checkVersionUnica(fixtureAdaptadores({ demo: { 'plugin.json': manifiesto('1.0.0') } }));
  assert.equal(ok, false);
  assert.equal(errores.length, 1);
  assert.match(errores[0], /^adapters\/demo\/plugin\.json: .*1\.0\.0.*2\.0\.0/);
});

test('SPEC-041 CA-3.4: FALLA si el plugin.json de la raíz no declara version o no es JSON válido, y nombra el fichero', () => {
  for (const contenido of ['{"name":"demo"}', '{roto']) {
    const { ok, errores } = checkVersionUnica(fixtureAdaptadores({ demo: { 'plugin.json': contenido } }));
    assert.equal(ok, false, contenido);
    assert.equal(errores.length, 1);
    assert.match(errores[0], /^adapters\/demo\/plugin\.json: /);
  }
});

test('SPEC-041 CA-3.4: un adaptador sin ninguno de los dos ficheros no da error', () => {
  const r = checkVersionUnica(fixtureAdaptadores({ demo: {} }));
  assert.deepEqual({ ok: r.ok, errores: r.errores, declaradas: r.declaradas }, { ok: true, errores: [], declaradas: [] });
});

test('SPEC-041 CA-3.4: si un adaptador tiene los dos ficheros, se comprueban los dos', () => {
  const dos = (a, b) => checkVersionUnica(fixtureAdaptadores({ demo: { '.claude-plugin/plugin.json': manifiesto(a), 'plugin.json': manifiesto(b) } }));
  assert.equal(dos('2.0.0', '2.0.0').ok, true);
  assert.equal(dos('2.0.0', '2.0.0').declaradas.length, 2);
  assert.match(dos('2.0.0', '1.0.0').errores.join('\n'), /^adapters\/demo\/plugin\.json: /);
  assert.match(dos('1.0.0', '2.0.0').errores.join('\n'), /^adapters\/demo\/\.claude-plugin\/plugin\.json: /);
  assert.equal(dos('1.0.0', '1.0.0').errores.length, 2);
});

test('SPEC-041 CA-3.5: el mensaje de éxito nombra los manifiestos que ha mirado', () => {
  const salida = execFileSync('node', ['tools/checks/version-unica.mjs'], { cwd: REPO, encoding: 'utf8' });
  assert.match(salida, /^\[version-unica\] OK: /);
  for (const { ubicacion } of declaraciones(REPO)) assert.ok(salida.includes(ubicacion), `no nombra ${ubicacion}`);
});

test('CA-1c: version-unica está cableado en el runner (lo ejerce `npm run check`)', () => {
  const paso = PASOS.find((p) => p.nombre === 'version-unica');
  assert.ok(paso, "falta el paso 'version-unica' en el runner");
  assert.deepEqual(paso.cmd, ['node', 'tools/checks/version-unica.mjs']);
});
