// SPEC-042 CA-8 — lo que docs/arquitectura.md y README.md dicen de los hooks, los comandos
// y la instalación de Google Antigravity. Que la prosa sea cierta lo juzga el verificador
// contra el acta de la prueba real; aquí se fija lo que se puede comparar.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { REPO_ROOT } from '../checks/_util.mjs';

const lee = (rel) => fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8').replace(/\r\n/g, '\n');
const plano = (t) => t.replace(/\s+/g, ' ');
const ARQUITECTURA = lee('docs/arquitectura.md');
const README = lee('README.md');
const ACTA = '_qa/SPEC-042/acta.md';
const ANCLA = '[CLI 1.5.32 · 2026-12-16]';

// El texto entre dos marcas literales; falla si falta alguna.
function entre(texto, desde, hasta) {
  const i = texto.indexOf(desde);
  assert.ok(i >= 0, `falta «${desde}»`);
  const fin = texto.indexOf(hasta, i + desde.length);
  assert.ok(fin > i, `falta «${hasta}» después de «${desde}»`);
  return texto.slice(i, fin);
}

// La última celda (la de Google Antigravity) de una fila de la tabla de piezas.
function pieza(nombre) {
  const tabla = entre(ARQUITECTURA, '### Lista cerrada de piezas del adaptador', '### Lo que hay que tocar FUERA');
  const fila = tabla.split('\n').find((l) => l.startsWith(`| **${nombre}** |`));
  assert.ok(fila, `falta la fila ${nombre}`);
  const celdas = fila.split(' | ');
  assert.equal(celdas.length, 5, `la fila ${nombre} tiene que tener cinco celdas`);
  return celdas[4];
}

const ESPECTRO = entre(ARQUITECTURA, '### Enforcement L1: un espectro', '### Procedimiento de instalación (Kimi');
const INSTALACION = entre(ARQUITECTURA, '### Procedimiento de instalación (Google Antigravity', '### Conducción no interactiva');
const BLOQUE_README = entre(README, '### Google Antigravity', 'Para Kimi Code y opencode, ver');

test('SPEC-042 CA-8.1: el árbol del repo y los extras de layout nombran hooks.json y no commands/', () => {
  const arbol = ARQUITECTURA.split('\n').find((l) => l.startsWith('  antigravity/ '));
  const extras = plano(ARQUITECTURA).match(/; antigravity: ([^)]*)\)/)[1];
  for (const t of [arbol, extras]) {
    assert.match(t, /plugin\.json/);
    assert.match(t, /(?<!\/)hooks\.json/);
    assert.match(t, /hooks\/(?!hooks\.json)/);
    assert.doesNotMatch(t, /commands\//);
  }
});

test('SPEC-042 CA-8.1: las filas de hooks, comandos y permisos describen la disposición de ADR-025', () => {
  for (const p of ['hooks / plugin', 'commands/', 'permisos declarativos']) {
    assert.match(pieza(p), /ADR-025/, `${p} no cita ADR-025`);
    assert.doesNotMatch(pieza(p), /hooks\/hooks\.json/, `${p} nombra la ubicación anterior`);
  }
  for (const p of ['hooks / plugin', 'permisos declarativos']) {
    assert.match(pieza(p), /`hooks\.json`/);
    assert.match(pieza(p), /`write_file` y `edit_file`/);
  }
  assert.match(pieza('commands/'), /`skills\/\{sdd-init,sdd-tablero\}\/SKILL\.md`/);
});

test('SPEC-042 CA-8.1: los comandos llevan el nombre comprobado en la prueba real', () => {
  for (const t of [pieza('commands/'), INSTALACION, entre(README, '## Comandos', '## Máquina de estados')]) {
    assert.ok(t.includes('`/tremen-sdd:sdd-init`') && t.includes('`/tremen-sdd:sdd-tablero`'));
    assert.ok(t.includes('1.5.32') && t.includes('2026-12-16'), 'falta la versión y la fecha');
  }
});

test('SPEC-042 CA-8.1: el párrafo posterior a la instalación', () => {
  const p = plano(INSTALACION.slice(INSTALACION.lastIndexOf('```')));
  assert.match(p, /`hooks\.json`, en la raíz del plugin/);
  assert.match(p, /ADR-025/);
  assert.doesNotMatch(p, /`commands\/`|`hooks\/hooks\.json`/);
});

test('SPEC-042 CA-8.2: «deniega» lleva el ancla de la prueba real y enlaza a su evidencia', () => {
  const fila = ESPECTRO.split('\n').find((l) => l.startsWith('| **Google Antigravity** |'));
  assert.ok(fila, 'falta la fila de Antigravity');
  assert.ok(fila.includes(`**deniega** \`${ANCLA}\``));
  assert.ok(fila.includes(`](${ACTA})`));
  assert.match(fila, /ADR-025/);
  assert.ok(pieza('hooks / plugin').includes(`\`${ANCLA}\``));
  // El ancla es la versión y la fecha del acta enlazada.
  const acta = lee(`docs/${ACTA}`);
  assert.match(acta, /\*\*CLI\*\*: `agy` 1\.5\.32 /);
  assert.match(acta, /\*\*Fecha\*\*: 2026-12-16\./);
});

test('SPEC-042 CA-8.3: los límites del L1 de Antigravity', () => {
  const l = plano(entre(ESPECTRO, '**Límites del L1 de Google Antigravity**', '**La constante'));
  assert.match(l, /La App y el IDE no están comprobados/);
  assert.match(l, /página de hooks[^.]*no lista los de un plugin para el IDE independiente/);
  assert.match(l, /Un hook que falla o agota el tiempo no bloquea/);
  assert.match(l, /lo que se escribe con `run_command` no pasa por el gate/i);
  assert.match(l, /`sed_file` y `notebook_edit`[^.]*no se comprobó/);
  assert.match(l, /garantía dura es L2 y L3/);
});

test('SPEC-042 CA-8.4: los dos ficheros dicen que al actualizar se borra antes la carpeta del plugin', () => {
  for (const t of [INSTALACION, BLOQUE_README]) {
    assert.match(plano(t), /\*\*Al actualizar\*\*, borra antes la carpeta `tremen-sdd\/` del destino/);
  }
});

test('SPEC-042 CA-8.6: README.md crea cada destino con mkdir -p antes de copiar dist/antigravity/.', () => {
  const lineas = entre(BLOQUE_README, '```bash', '\n```').split('\n');
  const copias = lineas.filter((l) => l.startsWith('cp -r dist/antigravity/. '));
  assert.deepEqual(copias.map((l) => l.split(' ').at(-1)),
    ['<proyecto>/.agents/plugins/tremen-sdd/', '~/.gemini/config/plugins/tremen-sdd/']);
  for (const copia of copias) {
    const destino = copia.split(' ').at(-1).replace(/\/$/, '');
    assert.equal(lineas[lineas.indexOf(copia) - 1], `mkdir -p ${destino}`, `no crea ${destino} justo antes de copiar`);
  }
});
