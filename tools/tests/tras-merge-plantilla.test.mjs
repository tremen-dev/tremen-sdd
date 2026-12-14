import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { REPO_ROOT } from '../checks/_util.mjs';
import { normalizaProsa, checkPlantillasLedger } from '../checks/prosa-gates.mjs';
import { leerLedger, titulosLedger, MARCAS_SECCION, seccionesLedger } from '../../core/lib/ca-manual.mjs';

// SPEC-037 CA-1 (ADR-023 §2): la plantilla del ledger trae la sección «Pendiente
// del humano tras el merge», con su marca `tras-merge` y la regla de las casillas
// en un comentario. Proyectos y árboles temporales; el real solo se lee.
const TPL_LEDGER = path.join(REPO_ROOT, 'core', 'templates', 'es', 'artefactos', 'SPEC.ledger.md');
const plantilla = () => fs.readFileSync(TPL_LEDGER, 'utf8').replace(/\r\n/g, '\n');
const TITULO = 'Pendiente del humano tras el merge';
const MARCA = '<!-- sdd-seccion: tras-merge -->';

function proyectoConScaffold() {
  const raiz = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-spec037-sc-')));
  fs.writeFileSync(path.join(raiz, '.sdd.json'), '{}');
  fs.mkdirSync(path.join(raiz, 'docs'));
  const cli = (script, args) => spawnSync(process.execPath, [path.join(REPO_ROOT, 'core', 'scripts', script), ...args],
    { cwd: raiz, encoding: 'utf8' });
  assert.equal(cli('scaffold.mjs', ['epica', 'Facturas', '--dir', 'docs']).status, 0);
  const r = cli('scaffold.mjs', ['spec', 'Alta de factura', '--epica', 'EPIC-001', '--dir', 'docs']);
  assert.equal(r.status, 0, r.stderr);
  const dir = path.join(raiz, 'docs', 'epicas', fs.readdirSync(path.join(raiz, 'docs', 'epicas'))[0]);
  const spec = path.join(dir, fs.readdirSync(dir).find((n) => /^SPEC-001-.*(?<!\.ledger)\.md$/.test(n)));
  return { raiz, cli, spec, ledger: spec.replace(/\.md$/, '.ledger.md') };
}

// Texto de la sección de nivel 2 `titulo` (hasta el siguiente ##).
const seccion = (texto, titulo) => {
  const i = texto.indexOf(`\n## ${titulo}\n`);
  assert.ok(i >= 0, `no está la sección «${titulo}»`);
  const fin = texto.indexOf('\n## ', i + 1);
  return texto.slice(i + 1, fin === -1 ? texto.length : fin);
};

test('CA-1.1: el ledger recién creado trae la sección, entre la evidencia y el veredicto, con la marca debajo y sin casillas', () => {
  const p = proyectoConScaffold();
  const texto = fs.readFileSync(p.ledger, 'utf8').replace(/\r\n/g, '\n');
  const i = (t) => texto.indexOf(`\n## ${t}\n`);
  assert.ok(i('Evidencia de CA manuales') >= 0 && i(TITULO) >= 0 && i('Veredicto del verificador') >= 0);
  assert.ok(i('Evidencia de CA manuales') < i(TITULO), 'va detrás de la evidencia');
  assert.ok(i(TITULO) < i('Veredicto del verificador'), 'va delante del veredicto');
  const lineas = texto.split('\n');
  assert.equal(lineas[lineas.indexOf(`## ${TITULO}`) + 1], MARCA, 'la marca va justo debajo del título');
  assert.equal(lineas.filter((l) => l === MARCA).length, 1);
  const l = leerLedger(texto);
  assert.deepEqual(l.errores, []);
  assert.equal(l.trasMerge.seccion, true);
  assert.deepEqual(l.trasMerge.casillas, [], 'la sección no trae ninguna casilla');
});

test('CA-1.2: un comentario de la sección dice la regla de ADR-023 §2', () => {
  const sec = seccion(plantilla(), TITULO);
  const comentarios = normalizaProsa((sec.match(/<!--[\s\S]*?-->/g) ?? []).join(' '));
  for (const frase of [
    'adr-023 §2',
    // qué es un paso
    'un paso es un ca [manual] con `bloquea-hecho: no`',
    // la forma de la casilla, con un ejemplo con desde
    '- [ ] ca-4 (`desde 2026-12-20`) — texto libre',
    // [x] si y solo si el CA está cerrado en la matriz
    '[x] si y solo si el ca esta cerrado en la matriz',
    // sin desde vale la fecha de hecho
    'sin `desde`, vale la fecha de `hecho`',
    // quién escribe
    'las casillas las escribe el verificador',
    'el orquestador solo toca el `desde`',
  ].map(normalizaProsa)) {
    assert.ok(comentarios.includes(frase), `el comentario no dice «${frase}»:\n${comentarios}`);
  }
});

test('CA-1.3: tras-merge entra en MARCAS_SECCION y titulosLedger da el título de la sección por su marca', () => {
  assert.deepEqual([...MARCAS_SECCION], ['matriz', 'evidencia', 'veredicto', 'tras-merge']);
  const t = titulosLedger('es');
  assert.equal(t.trasMerge, TITULO);
  const conMarca = seccionesLedger(plantilla()).filter((s) => s.marcas.includes('tras-merge'));
  assert.deepEqual(conMarca.map((s) => s.titulo), [t.trasMerge]);
});

// --- CA-1.4: el check de forma de las plantillas del ledger ---
const PLANTILLA_ZZ = 'core/templates/zz/artefactos/SPEC.ledger.md';
const traducida = () => plantilla()
  .replace('## Matriz de criterios de aceptación\n', '## Zz matriz de criterios\n')
  .replace('## Evidencia de CA manuales\n', '## Zz probas manuais\n')
  .replace(`## ${TITULO}\n`, '## Zz pendente tras a fusión\n')
  .replace('## Veredicto del verificador\n', '## Zz veredito\n');
function arbol(plantillaZz) {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-spec037-tpl-'));
  fs.cpSync(path.join(REPO_ROOT, 'core', 'roles', 'es'), path.join(raiz, 'core', 'roles', 'es'), { recursive: true });
  fs.cpSync(path.join(REPO_ROOT, 'core', 'templates', 'es'), path.join(raiz, 'core', 'templates', 'es'), { recursive: true });
  fs.mkdirSync(path.join(raiz, 'core', 'templates', 'zz', 'artefactos'), { recursive: true });
  fs.writeFileSync(path.join(raiz, PLANTILLA_ZZ), plantillaZz);
  return raiz;
}
const cli = (raiz) => spawnSync(process.execPath, [path.join(REPO_ROOT, 'tools', 'checks', 'prosa-gates.mjs'), '--raiz', raiz], { encoding: 'utf8' });

test('CA-1.4: en el árbol real el check de forma pasa', () => {
  const r = checkPlantillasLedger(REPO_ROOT);
  assert.equal(r.ok, true, JSON.stringify(r.fallos));
});

test('CA-1.4: la plantilla zz traducida, con la marca tras-merge, pasa', () => {
  const r = checkPlantillasLedger(arbol(traducida()));
  assert.equal(r.ok, true, JSON.stringify(r.fallos));
});

for (const [caso, variante, nombra] of [
  ['sin la marca tras-merge', () => traducida().replace(`${MARCA}\n`, ''), /sdd-seccion: tras-merge/],
  ['con la marca tras-merge en dos secciones', () => traducida().replace('## Resumen\n', `## Resumen\n${MARCA}\n`), /sdd-seccion: tras-merge[^\n]*más de una/],
]) {
  test(`CA-1.4: ${caso}, el check sale con código distinto de 0 y nombra el idioma, la plantilla y la marca`, () => {
    const raiz = arbol(variante());
    assert.equal(checkPlantillasLedger(raiz).ok, false);
    const salida = cli(raiz);
    assert.notEqual(salida.status, 0, salida.stdout);
    const linea = salida.stderr.split('\n').find((l) => l.includes(PLANTILLA_ZZ));
    assert.ok(linea, salida.stderr);
    assert.match(linea, /\bzz\b/);
    assert.match(linea, nombra);
    assert.doesNotMatch(salida.stderr, /templates\/es\//, 'la plantilla es está bien');
  });
}

test('CA-1.5: la spec y el ledger recién creados pasan valida', () => {
  const p = proyectoConScaffold();
  const v = p.cli('valida.mjs', ['--dir', 'docs']);
  assert.equal(v.status, 0, v.stdout + v.stderr);
});

test('CA-1.6: la entrada del ledger del golden de scaffold es la plantilla con los placeholders sustituidos', () => {
  const golden = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'tools', 'tests', 'golden', 'scaffold-es.json'), 'utf8'));
  const clave = Object.keys(golden).find((k) => k.endsWith('.ledger.md'));
  assert.ok(golden[clave].includes(`## ${TITULO}\n${MARCA}\n`));
});
