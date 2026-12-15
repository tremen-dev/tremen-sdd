import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { clisDelNucleo } from './_cli-barrera.mjs';
import { leerLedger, erroresVeredicto, rutaLedger } from '../lib/ca-manual.mjs';
import { parseFrontmatter } from '../lib/frontmatter.mjs';

// SPEC-038 CA-5: sin regresión. El árbol real solo se lee.
const CORE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const REPO = path.dirname(CORE);

test('CA-5.3: no hay un CLI nuevo: la ronda tardía es el mismo ronda-acotada.mjs', () => {
  assert.deepEqual(clisDelNucleo(CORE), ['estado.mjs', 'informe-qa.mjs', 'ronda-acotada.mjs', 'scaffold.mjs', 'tablero.mjs', 'valida.mjs']);
});

test('CA-5.1: valida.mjs sobre el árbol real sale OK', () => {
  const r = spawnSync(process.execPath, [path.join(CORE, 'scripts', 'valida.mjs')], { cwd: REPO, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('CA-5.4: ningún ledger del árbol real da un error de cabecera por la regla nueva (ninguno tiene que llevar `tardia`)', () => {
  const pila = [path.join(REPO, 'docs', 'epicas')];
  let vistos = 0;
  while (pila.length) {
    const d = pila.pop();
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const f = path.join(d, e.name);
      if (e.isDirectory()) { pila.push(f); continue; }
      if (!/^SPEC-\d+.*(?<!\.ledger)\.md$/.test(e.name) || !fs.existsSync(rutaLedger(f))) continue;
      const { data } = parseFrontmatter(fs.readFileSync(f, 'utf8'));
      vistos++;
      const errores = erroresVeredicto(leerLedger(fs.readFileSync(rutaLedger(f), 'utf8')), data.estado);
      assert.deepEqual(errores.filter((x) => x.codigo.startsWith('veredicto-tardia')), [], e.name);
    }
  }
  assert.ok(vistos > 0, 'hay ledgers en el árbol real');
});
