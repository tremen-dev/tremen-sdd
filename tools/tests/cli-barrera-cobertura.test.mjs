import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { REPO_ROOT } from '../checks/_util.mjs';
import { SCRIPTS_BARRERA } from './golden/_casos.mjs';
import { CLI_NUCLEO, clisDelNucleo, clisSinCobertura } from '../../core/tests/_cli-barrera.mjs';

// SPEC-033 CA-5.4 (F-SPEC-032-7): cada CLI de core/scripts/ (autodescubierto,
// ADR-011 §1) está cubierto por la barrera de cli-sdd-guard (CLI_NUCLEO) y por
// el golden de la barrera (ejecutaBarrera, SCRIPTS_BARRERA).
const CORE = path.join(REPO_ROOT, 'core');
const COBERTURAS = { 'cli-sdd-guard': Object.keys(CLI_NUCLEO), ejecutaBarrera: SCRIPTS_BARRERA };

// Los fallos de cobertura de un árbol: «<script>: sin barrera en <dónde>».
const fallos = (coreDir) => Object.entries(COBERTURAS)
  .flatMap(([donde, lista]) => clisSinCobertura(coreDir, lista).map((s) => `${s}: sin barrera en ${donde}`));

test('CA-5.4: todo CLI de core/scripts/ está en cli-sdd-guard y en ejecutaBarrera', () => {
  const clis = clisDelNucleo(CORE);
  assert.ok(clis.includes('ronda-acotada.mjs'), clis.join(', '));
  assert.deepEqual(fallos(CORE), []);
});

test('CA-5.4 (control): un séptimo script en un árbol temporal hace fallar la cobertura y se nombra', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-spec033-cli-'));
  try {
    fs.cpSync(path.join(CORE, 'scripts'), path.join(tmp, 'scripts'), { recursive: true });
    fs.writeFileSync(path.join(tmp, 'scripts', 'septimo.mjs'), '#!/usr/bin/env node\nconsole.log(1);\n');
    assert.deepEqual(fallos(tmp), ['septimo.mjs: sin barrera en cli-sdd-guard', 'septimo.mjs: sin barrera en ejecutaBarrera']);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
