import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { CLI_NUCLEO, clisDelNucleo, clisSinCobertura } from './_cli-barrera.mjs';

const REPO_ROOT = path.dirname(path.dirname(path.dirname(fileURLToPath(import.meta.url))));
const SCRIPTS = {
  scaffold: path.join(REPO_ROOT, 'core', 'scripts', 'scaffold.mjs'),
  estado: path.join(REPO_ROOT, 'core', 'scripts', 'estado.mjs'),
  tablero: path.join(REPO_ROOT, 'core', 'scripts', 'tablero.mjs'),
  valida: path.join(REPO_ROOT, 'core', 'scripts', 'valida.mjs'),
  informeQa: path.join(REPO_ROOT, 'core', 'scripts', 'informe-qa.mjs'),
};

// SPEC-024 CA-6: Barrera mecánica fail-closed en el CLI de los scripts de core/scripts/
// (SPEC-033 CA-5.5: el título no depende del número de scripts).
test('SPEC-024 CA-6: los scripts del núcleo terminan con exit != 0 en proyecto sin .sdd.json y no crean ficheros', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-no-sdd-'));
  try {
    const docs = path.join(tmp, 'docs');

    // 1. scaffold.mjs
    const rScaffold = spawnSync(process.execPath, [SCRIPTS.scaffold, 'epica', 'Mi Epica', '--dir', docs], {
      cwd: tmp,
      encoding: 'utf8',
    });
    assert.notEqual(rScaffold.status, 0, 'scaffold debe fallar sin .sdd.json');
    assert.match(rScaffold.stderr, /\.sdd\.json/, 'scaffold stderr debe mencionar .sdd.json');
    assert.equal(fs.existsSync(docs), false, 'scaffold no debe crear la carpeta docs');

    // 2. tablero.mjs
    const rTablero = spawnSync(process.execPath, [SCRIPTS.tablero, '--dir', docs], {
      cwd: tmp,
      encoding: 'utf8',
    });
    assert.notEqual(rTablero.status, 0, 'tablero debe fallar sin .sdd.json');
    assert.match(rTablero.stderr, /\.sdd\.json/, 'tablero stderr debe mencionar .sdd.json');
    assert.equal(fs.existsSync(path.join(docs, 'tablero.md')), false, 'tablero no debe crear tablero.md');

    // 3. valida.mjs
    const rValida = spawnSync(process.execPath, [SCRIPTS.valida, '--dir', docs], {
      cwd: tmp,
      encoding: 'utf8',
    });
    assert.notEqual(rValida.status, 0, 'valida debe fallar sin .sdd.json');
    assert.match(rValida.stderr, /\.sdd\.json/, 'valida stderr debe mencionar .sdd.json');

    // 4. estado.mjs
    const rEstado = spawnSync(process.execPath, [SCRIPTS.estado, path.join(docs, 'SPEC-001.md'), 'en-progreso'], {
      cwd: tmp,
      encoding: 'utf8',
    });
    assert.notEqual(rEstado.status, 0, 'estado debe fallar sin .sdd.json');
    assert.match(rEstado.stderr, /\.sdd\.json/, 'estado stderr debe mencionar .sdd.json');

    // 5. informe-qa.mjs
    const rInforme = spawnSync(process.execPath, [SCRIPTS.informeQa, path.join(docs, 'SPEC-001.ledger.md')], {
      cwd: tmp,
      encoding: 'utf8',
    });
    assert.notEqual(rInforme.status, 0, 'informe-qa debe fallar sin .sdd.json');
    assert.match(rInforme.stderr, /\.sdd\.json/, 'informe-qa stderr debe mencionar .sdd.json');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('SPEC-024 CA-6: los scripts completan con exit 0 cuando existe .sdd.json en el proyecto', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-con-sdd-'));
  try {
    fs.writeFileSync(path.join(tmp, '.sdd.json'), JSON.stringify({ idioma: 'es' }));
    const docs = path.join(tmp, 'docs');
    fs.mkdirSync(path.join(docs, 'epicas'), { recursive: true });

    // 1. scaffold.mjs epica
    const rScaffold = spawnSync(process.execPath, [SCRIPTS.scaffold, 'epica', 'Mi Epica', '--id', 'EPIC-FIX', '--dir', docs], {
      cwd: tmp,
      encoding: 'utf8',
    });
    assert.equal(rScaffold.status, 0, `scaffold falló: ${rScaffold.stderr}`);
    assert.ok(fs.existsSync(path.join(docs, 'epicas', 'EPIC-FIX', '_epica.md')));

    // 2. tablero.mjs
    const rTablero = spawnSync(process.execPath, [SCRIPTS.tablero, '--dir', docs], {
      cwd: tmp,
      encoding: 'utf8',
    });
    assert.equal(rTablero.status, 0, `tablero falló: ${rTablero.stderr}`);
    assert.ok(fs.existsSync(path.join(docs, 'tablero.md')));

    // 3. estado.mjs (aprobar la épica)
    const epicaMd = path.join(docs, 'epicas', 'EPIC-FIX', '_epica.md');
    const rEstado = spawnSync(process.execPath, [SCRIPTS.estado, epicaMd, 'aprobada', '--por', 'Alberto'], {
      cwd: tmp,
      encoding: 'utf8',
    });
    assert.equal(rEstado.status, 0, `estado falló: ${rEstado.stderr}`);

    // 4. valida.mjs
    const rValida = spawnSync(process.execPath, [SCRIPTS.valida, '--dir', docs], {
      cwd: tmp,
      encoding: 'utf8',
    });
    assert.equal(rValida.status, 0, `valida falló: ${rValida.stderr}`);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

// SPEC-033 CA-5 (F-SPEC-032-7): ronda-acotada.mjs es un CLI más del núcleo. La
// barrera se comprueba para cada CLI de CLI_NUCLEO, y un test de cobertura exige
// que todo CLI autodescubierto en core/scripts/ esté en la lista.
const CORE = path.join(REPO_ROOT, 'core');
const listado = (dir) => fs.readdirSync(dir, { recursive: true }).map(String).sort();

for (const [script, args] of Object.entries(CLI_NUCLEO)) {
  test(`SPEC-033 CA-5.1: sin .sdd.json, ${script} sale con exit != 0, menciona .sdd.json y no crea ningún fichero`, () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-no-sdd-'));
    try {
      const docs = path.join(tmp, 'docs');
      const antes = listado(tmp);
      const r = spawnSync(process.execPath, [path.join(CORE, 'scripts', script), ...args(docs)], { cwd: tmp, encoding: 'utf8' });
      assert.notEqual(r.status, 0, `${script} debe fallar sin .sdd.json`);
      assert.match(r.stderr, /\.sdd\.json/, `${script}: stderr debe mencionar .sdd.json`);
      assert.deepEqual(listado(tmp), antes, `${script} no debe crear ficheros`);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
}

test('SPEC-033 CA-5.2: con .sdd.json, la salida de ronda-acotada.mjs no es el mensaje de la barrera', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-con-sdd-'));
  try {
    fs.writeFileSync(path.join(tmp, '.sdd.json'), JSON.stringify({ idioma: 'es' }));
    const r = spawnSync(process.execPath, [path.join(CORE, 'scripts', 'ronda-acotada.mjs'), path.join(tmp, 'docs', 'SPEC-001.md')], { cwd: tmp, encoding: 'utf8' });
    assert.doesNotMatch(r.stdout + r.stderr, /No se encontró '\.sdd\.json'/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('SPEC-033 CA-5.4: todo CLI de core/scripts/ (autodescubierto) está en la barrera de cli-sdd-guard', () => {
  assert.ok(clisDelNucleo(CORE).includes('ronda-acotada.mjs'));
  assert.deepEqual(clisSinCobertura(CORE, Object.keys(CLI_NUCLEO)), [], 'hay CLI del núcleo sin barrera en cli-sdd-guard');
});

test('SPEC-033 CA-5.4 (control): un CLI más en core/scripts/ de un árbol temporal queda sin cobertura y se nombra', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-cli-extra-'));
  try {
    fs.cpSync(path.join(CORE, 'scripts'), path.join(tmp, 'scripts'), { recursive: true });
    fs.writeFileSync(path.join(tmp, 'scripts', 'septimo.mjs'), '#!/usr/bin/env node\nconsole.log(1);\n');
    fs.writeFileSync(path.join(tmp, 'scripts', '_ayuda.mjs'), 'export const x = 1;\n');
    assert.deepEqual(clisSinCobertura(tmp, Object.keys(CLI_NUCLEO)), ['septimo.mjs']);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
