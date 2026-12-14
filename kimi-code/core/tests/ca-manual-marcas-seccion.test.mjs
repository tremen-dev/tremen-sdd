import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { proyecto } from './_evidencia-fixtures.mjs';

// SPEC-033 CA-1 (F-SPEC-032-5): las secciones del ledger que leen los scripts se
// reconocen por una marca `<!-- sdd-seccion: … -->` de la plantilla, no por su
// posición. Árbol temporal con la fixture de idioma `zz` (SPEC-025): una copia de
// core/ con core/roles/zz/ y una plantilla de ledger zz por variante.
const CORE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const TPL_ES = fs.readFileSync(path.join(CORE, 'templates', 'es', 'artefactos', 'SPEC.ledger.md'), 'utf8').replace(/\r\n/g, '\n');
const MARCAS = { matriz: 'Matriz de criterios de aceptación', evidencia: 'Evidencia de CA manuales', veredicto: 'Veredicto del verificador' };
const marca = (m) => `<!-- sdd-seccion: ${m} -->`;

test('CA-1.1: en la plantilla es cada sección que leen los scripts lleva su marca justo debajo del título', () => {
  const lineas = TPL_ES.split('\n');
  for (const [m, titulo] of Object.entries(MARCAS)) {
    const i = lineas.indexOf(`## ${titulo}`);
    assert.ok(i >= 0, `la plantilla no tiene «## ${titulo}»`);
    assert.equal(lineas[i + 1], marca(m), `«${titulo}» no lleva la marca ${marca(m)} debajo`);
    assert.equal(lineas.filter((l) => l === marca(m)).length, 1, `${marca(m)} aparece más de una vez`);
  }
});

// --- Variantes de la plantilla zz ---

const ZZ = { matriz: 'Zz matriz de criterios', evidencia: 'Zz probas manuais', veredicto: 'Zz veredito' };
// (a): los títulos de `es`, traducidos (también los demás, para que nada coincida con es).
const traducida = () => TPL_ES
  .replace(`## ${MARCAS.matriz}\n`, `## ${ZZ.matriz}\n`)
  .replace(`## ${MARCAS.evidencia}\n`, `## ${ZZ.evidencia}\n`)
  .replace(`## ${MARCAS.veredicto}\n`, `## ${ZZ.veredicto}\n`)
  .replace('## Resumen\n', '## Zz resumo\n');
// Texto de la sección de nivel 2 que empieza en `## titulo` (hasta el siguiente ##).
const seccion = (texto, titulo) => {
  const i = texto.indexOf(`\n## ${titulo}\n`);
  const fin = texto.indexOf('\n## ', i + 1);
  return texto.slice(i + 1, fin + 1);
};
const VARIANTES = {
  a: traducida,
  // (b): la sección de evidencia, delante de la de la matriz.
  b: () => {
    const t = traducida();
    const ev = seccion(t, ZZ.evidencia);
    const ma = seccion(t, ZZ.matriz);
    return t.replace(ev, '').replace(ma, ev + ma);
  },
  // (c): sin la marca de la sección de evidencia.
  c: () => traducida().replace(`${marca('evidencia')}\n`, ''),
  // (d): cabecera de evidencia de 6 columnas.
  d: () => traducida().replace('| Fecha | Notas |', '| Fecha |').replace('|---|---|---|---|---|---|---|', '|---|---|---|---|---|---|'),
  // (e): la marca de la matriz repetida en dos secciones.
  e: () => traducida().replace('## Zz resumo\n', `## Zz resumo\n${marca('matriz')}\n`),
};

async function arbolZz(plantilla) {
  const raiz = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-spec033-zz-')));
  const core = path.join(raiz, 'core');
  for (const d of ['lib', 'scripts', 'templates', 'mensajes', 'roles']) fs.cpSync(path.join(CORE, d), path.join(core, d), { recursive: true });
  fs.cpSync(path.join(core, 'roles', 'es'), path.join(core, 'roles', 'zz'), { recursive: true });
  fs.mkdirSync(path.join(core, 'templates', 'zz', 'artefactos'), { recursive: true });
  fs.writeFileSync(path.join(core, 'templates', 'zz', 'artefactos', 'SPEC.ledger.md'), plantilla);
  return {
    core,
    lector: await import(pathToFileURL(path.join(core, 'lib', 'ca-manual.mjs')).href),
    estado: await import(pathToFileURL(path.join(core, 'scripts', 'estado.mjs')).href),
  };
}

// Un ledger escrito con la plantilla: CA-1 automático y CA-2 manual, los dos ✅,
// y la fila de evidencia de CA-2.
const FILA_EVIDENCIA = '| CA-2 | | Alberto Fojo | el panel muestra el recurso | 1a2b3c4 | 2026-11-26 | |';
function ledgerDe(plantilla) {
  const separadorEvidencia = plantilla.match(/^\|---\|---\|---\|---\|---\|---\|(?:---\|)?$/m)[0];
  return plantilla
    .replaceAll('{{ID}}', 'SPEC-001').replaceAll('{{EPICA}}', 'EPIC-001').replaceAll('{{TITULO}}', 'x').replaceAll('{{SLUG}}', 'x')
    .replace('| CA-1 | | | | ❌ |', '| CA-1 | x.mjs | x.test.mjs | ok | ✅ |\n| CA-2 | x.mjs | x.test.mjs | ok | ✅ |')
    .replace(`${separadorEvidencia}\n`, `${separadorEvidencia}\n${FILA_EVIDENCIA}\n`);
}

const SPEC = ['# SPEC-001', '',
  '### CA-1 — Automático', '- **Given**: …', '',
  '### CA-2 [manual] — Recorrido', '- `ejecuta`: humano', '- `bloquea-hecho`: sí', '- `comprobacion`: el panel muestra el recurso', ''].join('\n');

function proyectoZz(arbol, textoLedger) {
  const p = proyecto(SPEC, { estado: 'en-revision', ledger: textoLedger });
  fs.writeFileSync(path.join(p.raiz, '.sdd.json'), JSON.stringify({ idioma: 'zz' }));
  return p;
}
const validaZz = (arbol, p) => {
  const r = spawnSync(process.execPath, [path.join(arbol.core, 'scripts', 'valida.mjs'), '--dir', p.docs], { cwd: p.raiz, encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr };
};

for (const v of ['a', 'b']) {
  test(`CA-1.2 (${v}): el lector devuelve los títulos traducidos de las tres secciones y lee la matriz y la evidencia zz`, async () => {
    const arbol = await arbolZz(VARIANTES[v]());
    const t = arbol.lector.titulosLedger('zz');
    assert.equal(t.matriz, ZZ.matriz);
    assert.equal(t.evidencia, ZZ.evidencia);
    assert.equal(t.veredicto, ZZ.veredicto);
    const l = arbol.lector.leerLedger(ledgerDe(VARIANTES[v]()), 'zz');
    assert.deepEqual(l.errores, []);
    assert.deepEqual(l.matriz.filas.map((f) => [f.id, f.celda]), [['CA-1', '✅'], ['CA-2', '✅']]);
    assert.deepEqual(l.evidencia.filas.map((f) => [f.ca, f.commit]), [['CA-2', '1a2b3c4']]);
    // Y el proyecto zz con ese ledger valida y cierra.
    const p = proyectoZz(arbol, ledgerDe(VARIANTES[v]()));
    const r = validaZz(arbol, p);
    assert.equal(r.code, 0, r.out);
    arbol.estado.transition(p.spec, 'hecho', 'sdd-verificador', '2026-12-14');
  });
}

for (const [v, campo, nombra] of [['c', 'evidencia', /CA-2.*sin evidencia/], ['e', 'matriz', /sin la sección/]]) {
  test(`CA-1.3 (${v}): titulosLedger no adivina la ${campo}; valida da el error que ya existe y hecho se niega`, async () => {
    const arbol = await arbolZz(VARIANTES[v]());
    assert.equal(arbol.lector.titulosLedger('zz')[campo], null);
    const p = proyectoZz(arbol, ledgerDe(VARIANTES[v]()));
    const r = validaZz(arbol, p);
    assert.notEqual(r.code, 0, r.out);
    assert.match(r.out, /SPEC-001-x\.ledger\.md/);
    const antes = fs.readFileSync(p.spec);
    assert.throws(() => arbol.estado.transition(p.spec, 'hecho', 'sdd-verificador', '2026-12-14'), nombra);
    assert.ok(fs.readFileSync(p.spec).equals(antes), 'la spec no cambia byte a byte');
  });
}
