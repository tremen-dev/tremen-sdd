// SPEC-041 CA-4 — lo que docs/arquitectura.md y README.md dicen de la publicación
// coincide con tools/publica.mjs y con ADR-024. Que el resto de la prosa sea cierta lo
// juzga el verificador al leerla; aquí se fija lo que se puede comparar.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { REPO_ROOT } from '../checks/_util.mjs';
import { readme } from '../publica.mjs';

const lee = (rel) => fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8').replace(/\r\n/g, '\n');
const ARQUITECTURA = lee('docs/arquitectura.md');
const README = lee('README.md');

// Desde una cabecera hasta la siguiente del mismo nivel o superior. Un `# …` dentro de
// un bloque de código es un comentario de shell, no una cabecera.
function seccion(texto, cabecera) {
  const lineas = texto.split('\n');
  const i = lineas.findIndex((l) => l.startsWith(cabecera));
  assert.ok(i >= 0, `falta la sección «${cabecera}»`);
  const limite = new RegExp(`^#{1,${cabecera.match(/^#+/)[0].length}} `);
  let enCodigo = false;
  let fin = i + 1;
  for (; fin < lineas.length; fin++) {
    if (lineas[fin].trimStart().startsWith('```')) enCodigo = !enCodigo;
    else if (!enCodigo && limite.test(lineas[fin])) break;
  }
  return lineas.slice(i, fin).join('\n');
}

// Comandos de un texto: las líneas que empiezan por git, mkdir, cp o npm, con las
// continuaciones `\` unidas y sin sangría.
const comandos = (texto) => texto.replace(/\\\n\s*/g, '').split('\n')
  .map((l) => l.trim()).filter((l) => /^(git|mkdir|cp|npm) /.test(l));

test('SPEC-041 CA-4.1: la sección de la rama release cita ADR-024 y dice desde qué versión viaja antigravity/', () => {
  const s = seccion(ARQUITECTURA, '## La rama de publicación `release`').replace(/\s+/g, ' ');
  assert.match(s, /ADR-024/);
  assert.match(s, /`antigravity\/` viaja en las versiones posteriores a `v0\.6\.1`/);
});

test('SPEC-041 CA-4.2: la instalación de Antigravity empieza por la vía publicada, con los comandos del README publicado', () => {
  const s = seccion(ARQUITECTURA, '### Procedimiento de instalación (Google Antigravity');
  const publicado = readme({ version: '<version>', commit: '', fecha: '' });
  const esperados = comandos(publicado.slice(publicado.indexOf('**Google Antigravity**')).split('## ')[0]);
  assert.equal(esperados.length, 5, 'el README publicado tiene que dar clonado, dos mkdir y dos cp');
  const reales = comandos(s);
  assert.deepEqual(reales.slice(0, esperados.length), esperados);
  assert.ok(reales.slice(esperados.length).some((c) => c.startsWith('npm run build:antigravity')),
    'la construcción desde la fuente tiene que quedar después de la vía publicada');
});

test('SPEC-041 CA-4.3: la tabla de lo que hay que tocar fuera del adaptador tiene una fila para tools/publica.mjs', () => {
  const fila = seccion(ARQUITECTURA, '### Lo que hay que tocar FUERA de `adapters/<harness>/`')
    .split('\n').find((l) => l.startsWith('| `tools/publica.mjs`'));
  assert.ok(fila, 'falta la fila de tools/publica.mjs');
  for (const t of ['`HARNESSES`', 'README', 'ADR-024']) assert.ok(fila.includes(t), `la fila no nombra ${t}`);
});

test('SPEC-041 CA-4.4: el bloque de Antigravity de README.md enlaza a la vía publicada de docs/arquitectura.md', () => {
  const s = seccion(README, '### Google Antigravity');
  const enlace = s.match(/\]\(docs\/arquitectura\.md#([^)]+)\)/);
  assert.ok(enlace, 'no enlaza a la sección de docs/arquitectura.md');
  // El ancla que GitHub genera para esa cabecera: minúsculas, sin puntuación y con guiones.
  const cabecera = ARQUITECTURA.match(/^### (Procedimiento de instalación \(Google Antigravity.*)$/m)[1];
  assert.equal(enlace[1], cabecera.toLowerCase().replace(/[^\p{L}\p{N} -]/gu, '').replace(/ /g, '-'));
});

test('SPEC-041 CA-4.5: README.md dice dónde se publica el artefacto y no que la distribución esté sin resolver', () => {
  const s = seccion(README, '## Instalación').replace(/\s+/g, ' ');
  assert.doesNotMatch(s, /no está resuelta|EPIC-001/);
  assert.match(s, /se publica en la rama `release` y en tags `v<version>`/);
  assert.match(s, /\]\(docs\/arquitectura\.md/);
});
