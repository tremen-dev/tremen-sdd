import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { renderBoard } from '../scripts/tablero.mjs';
import { mensajesNucleo } from '../lib/mensajes.mjs';
import { parseFrontmatter } from '../lib/frontmatter.mjs';
import { leerCAs, esSpecDelModelo } from '../lib/ca-manual.mjs';
import { CASILLAS_F, CUERPO_SIN_MODELO, ESTADOS_F, EVIDENCIA_F, TABLERO, escribeSpec, ledgerF, raizTemporal } from './_tras-merge-fixtures.mjs';

// SPEC-037 CA-5 (ADR-023 §1): el tablero marca las specs en `hecho` con pasos
// tras el merge abiertos y lista esos pasos en orden. Árbol docs/ temporal.
const t = mensajesNucleo('es');
const FECHA = '2026-12-14';

// B: del modelo, en hecho, con todos sus pasos cerrados.
const CUERPO_B = ['# SPEC-002', '', '### CA-1 [manual] — Paso cerrado', '- `ejecuta`: humano', '- `bloquea-hecho`: no',
  '- `cuando`: tras-merge', '- `comprobacion`: x', ''].join('\n');
// C: del modelo, en hecho, con el paso CA-2 en ⏳ y sin sección de casillas.
const CUERPO_C = ['# SPEC-003', '', '### CA-1 — Automático', '- **Given**: …', '',
  '### CA-2 [manual] — Limpieza programada', '- `ejecuta`: humano', '- `bloquea-hecho`: no', '- `cuando`: tras-merge',
  '- `comprobacion`: la tarea aparece activa', ''].join('\n');

function arbol({ casillasA = CASILLAS_F } = {}) {
  const r = raizTemporal();
  escribeSpec(r, { id: 'SPEC-001', slug: 'fixture-f', ledger: ledgerF({ casillas: casillasA }) });
  escribeSpec(r, { id: 'SPEC-002', slug: 'todo-cerrado', cuerpo: CUERPO_B, ledger: ledgerF({ estados: { 'CA-1': 'n-a' }, evidencia: [], casillas: ['- [x] CA-1'] }) });
  escribeSpec(r, { id: 'SPEC-003', slug: 'sin-casillas', fechaHecho: '2026-12-01', cuerpo: CUERPO_C,
    ledger: ledgerF({ estados: { 'CA-1': '✅', 'CA-2': '⏳' }, evidencia: [], casillas: null }) });
  escribeSpec(r, { id: 'SPEC-004', slug: 'no-modelo', cuerpo: CUERPO_SIN_MODELO, ledger: ledgerF({ estados: { 'CA-1': '✅', 'CA-2': '⚠️' }, evidencia: [], casillas: null }) });
  escribeSpec(r, { id: 'SPEC-005', slug: 'en-revision', estado: 'en-revision', cuerpo: CUERPO_C,
    ledger: ledgerF({ estados: { 'CA-1': '✅', 'CA-2': '⏳' }, evidencia: [], casillas: null }) });
  return r;
}
const fila = (md, id) => md.split('\n').find((l) => l.startsWith(`| ${id} — `));
const estadoDeFila = (l) => l.split('|')[2].trim();
const MARCA = (n) => t('tablero.estado-con-pasos', { estado: 'hecho', n });
const TITULO = t('tablero.titulo-pasos');
// Las líneas de la sección de pasos.
const lineasPasos = (md) => {
  const lineas = md.split('\n');
  const i = lineas.indexOf(TITULO);
  assert.ok(i >= 0, `no está la sección «${TITULO}»:\n${md}`);
  const out = [];
  for (let j = i + 1; j < lineas.length && !lineas[j].startsWith('## '); j++) if (lineas[j].trim()) out.push(lineas[j]);
  return out;
};

test('CA-5.1: las filas de A y C dicen hecho y la marca con su número; B, D y E como hoy', () => {
  const md = renderBoard(arbol().docs, FECHA);
  assert.equal(estadoDeFila(fila(md, 'SPEC-001')), MARCA(2));
  assert.equal(estadoDeFila(fila(md, 'SPEC-003')), MARCA(1));
  assert.match(MARCA(2), /^hecho\b.*\b2\b/);
  assert.equal(estadoDeFila(fila(md, 'SPEC-002')), 'hecho');
  assert.equal(estadoDeFila(fila(md, 'SPEC-004')), 'hecho');
  assert.equal(estadoDeFila(fila(md, 'SPEC-005')), 'en-revision');
});

test('CA-5.2: entre las épicas y los ADRs, la lista de pasos abiertos en orden, cada uno con lo de CA-2.4', () => {
  const r = arbol();
  const adr = path.join(r.docs, 'adr');
  fs.mkdirSync(adr);
  fs.writeFileSync(path.join(adr, 'ADR-001-x.md'), '---\nid: ADR-001\ntipo: adr\nestado: aprobada\nhistorial:\n  - {estado: aprobada, fecha: 2026-07-02, por: Alberto}\n---\n# ADR-001\n');
  const md = renderBoard(r.docs, FECHA);
  assert.ok(md.indexOf('## EPIC-001') < md.indexOf(TITULO), 'va detrás de las épicas');
  assert.ok(md.indexOf(TITULO) < md.indexOf('## ADRs'), 'va delante de los ADRs');
  assert.deepEqual(lineasPasos(md), [
    t('tablero.paso', { n: 1, spec: 'SPEC-003', ca: 'CA-2', titulo: 'Limpieza programada', ejecuta: 'humano', fecha: '2026-12-01', espera: '' }),
    t('tablero.paso', { n: 2, spec: 'SPEC-001', ca: 'CA-3', titulo: 'Borrado en producción', ejecuta: 'humano', fecha: '2026-12-10', espera: '' }),
    t('tablero.paso', { n: 3, spec: 'SPEC-001', ca: 'CA-4', titulo: 'Una semana de métricas', ejecuta: 'orquestador', fecha: '2026-12-20',
      espera: t('tablero.paso-espera', { lista: 'CA-3' }) }),
  ]);
  const ultima = lineasPasos(md)[2];
  for (const x of ['SPEC-001', 'CA-4', 'Una semana de métricas', 'orquestador', '2026-12-20', 'CA-3']) assert.ok(ultima.includes(x), `${x} en «${ultima}»`);
});

test('CA-5.3: con desde 2026-12-05 en la casilla de CA-4, sigue detrás de CA-3 porque depende de él', () => {
  const casillas = CASILLAS_F.map((l) => l.replace('2026-12-20', '2026-12-05'));
  const md = renderBoard(arbol({ casillasA: casillas }).docs, FECHA);
  const orden = lineasPasos(md).map((l) => l.match(/(SPEC-\d+)\D+(CA-\d+)/).slice(1).join('/'));
  assert.deepEqual(orden, ['SPEC-003/CA-2', 'SPEC-001/CA-3', 'SPEC-001/CA-4']);
  assert.ok(lineasPasos(md)[2].includes('2026-12-05'));
});

test('CA-5.4: sin pasos abiertos no hay sección', () => {
  const r = raizTemporal();
  escribeSpec(r, { id: 'SPEC-001', slug: 'cerrado', ledger: ledgerF({
    estados: { ...ESTADOS_F, 'CA-3': '✅', 'CA-4': 'n-a' },
    evidencia: [...EVIDENCIA_F, '| CA-3 | | Alberto Fojo | 0 usuarios | 1a2b3c4 | 2026-12-11 | |'],
    casillas: ['- [x] CA-3', '- [x] CA-4', '- [x] CA-5'],
  }) });
  const md = renderBoard(r.docs, FECHA);
  assert.ok(!md.includes(TITULO));
  assert.equal(estadoDeFila(fila(md, 'SPEC-001')), 'hecho');
});

test('CA-5.4: un árbol sin specs del modelo da la salida de antes: sin marca ni sección', () => {
  const r = raizTemporal();
  escribeSpec(r, { id: 'SPEC-001', slug: 'no-modelo', cuerpo: CUERPO_SIN_MODELO, ledger: ledgerF({ estados: { 'CA-1': '✅', 'CA-2': '⚠️' }, evidencia: [], casillas: null }) });
  const md = renderBoard(r.docs, FECHA);
  assert.equal(md, [
    t('tablero.aviso-generado'), t('tablero.titulo'), '', t('tablero.actualizado', { fecha: FECHA }), '',
    '## EPIC-001 — x (aprobada)', '', t('tablero.cabecera-specs'), '|---|---|---|',
    '| SPEC-001 — no-modelo | hecho | 2026-12-10 (sdd-verificador) |', '',
    t('tablero.titulo-resumen'), '', '- hecho: 1', '',
  ].join('\n'));
});

// El árbol real, solo lectura: no tiene specs del modelo, así que su tablero no cambia (CA-9.4).
const REPO = path.dirname(path.dirname(path.dirname(fileURLToPath(import.meta.url))));
test('CA-5.4: el árbol real no tiene specs del modelo, y su tablero no lleva marca ni sección de pasos', () => {
  const epicas = path.join(REPO, 'docs', 'epicas');
  const delModelo = [];
  for (const e of fs.readdirSync(epicas)) {
    const dir = path.join(epicas, e);
    if (!fs.statSync(dir).isDirectory()) continue;
    for (const f of fs.readdirSync(dir).filter((n) => /^SPEC-.*\.md$/.test(n) && !n.endsWith('.ledger.md'))) {
      if (esSpecDelModelo(leerCAs(parseFrontmatter(fs.readFileSync(path.join(dir, f), 'utf8')).body))) delModelo.push(f);
    }
  }
  assert.deepEqual(delModelo, []);
  const md = renderBoard(path.join(REPO, 'docs'), FECHA);
  assert.ok(!md.includes(TITULO));
  assert.ok(!md.includes(MARCA(1).replace(/\d+/, '')));
});

test('CA-5.5: el Resumen sigue contando specs por estado y no cuenta las de hecho con pasos abiertos', () => {
  const md = renderBoard(arbol().docs, FECHA);
  const resumen = md.slice(md.indexOf(t('tablero.titulo-resumen'))).split('\n').filter((l) => l.startsWith('- '));
  assert.deepEqual(resumen.sort(), ['- en-revision: 1', '- hecho: 4']);
});

test('CA-5.6: con --stdout escribe lo mismo que renderBoard y no escribe docs/tablero.md', () => {
  const r = arbol();
  const tablero = path.join(r.docs, 'tablero.md');
  fs.writeFileSync(tablero, 'antes\n');
  const s = spawnSync(process.execPath, [TABLERO, '--stdout'], { cwd: r.raiz, encoding: 'utf8' });
  assert.equal(s.status, 0, s.stderr);
  assert.equal(s.stdout, renderBoard(r.docs));
  assert.equal(fs.readFileSync(tablero, 'utf8'), 'antes\n', 'docs/tablero.md queda igual byte a byte');
  const conDir = spawnSync(process.execPath, [TABLERO, '--dir', 'docs', '--stdout'], { cwd: r.raiz, encoding: 'utf8' });
  assert.equal(conDir.stdout, renderBoard(r.docs));
});

test('CA-5.6: sin --stdout escribe docs/tablero.md como hoy', () => {
  const r = arbol();
  const s = spawnSync(process.execPath, [TABLERO], { cwd: r.raiz, encoding: 'utf8' });
  assert.equal(s.status, 0, s.stderr);
  assert.equal(fs.readFileSync(path.join(r.docs, 'tablero.md'), 'utf8'), renderBoard(r.docs));
});

test('CA-5.6: sin .sdd.json, con --stdout la barrera actúa igual que sin él', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-spec037-barrera-'));
  try {
    fs.mkdirSync(path.join(tmp, 'docs'));
    const sin = spawnSync(process.execPath, [TABLERO, '--dir', 'docs'], { cwd: tmp, encoding: 'utf8' });
    const con = spawnSync(process.execPath, [TABLERO, '--dir', 'docs', '--stdout'], { cwd: tmp, encoding: 'utf8' });
    assert.notEqual(con.status, 0);
    assert.equal(con.status, sin.status);
    assert.equal(con.stderr, sin.stderr);
    assert.equal(con.stdout, '');
    assert.match(con.stderr, /\.sdd\.json/);
    assert.equal(fs.existsSync(path.join(tmp, 'docs', 'tablero.md')), false);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('CA-5.7: los textos nuevos salen del catálogo; los ids y hecho no se traducen', () => {
  const src = fs.readFileSync(TABLERO, 'utf8').replace(/^\s*\/\/.*$/gm, '');
  for (const clave of ['tablero.estado-con-pasos', 'tablero.titulo-pasos', 'tablero.paso', 'tablero.paso-espera']) {
    assert.ok(src.includes(`'${clave}'`), `tablero.mjs no usa la clave ${clave}`);
  }
  // Ningún literal de cadena (salvo las claves del catálogo) con los textos nuevos.
  const literales = [...src.matchAll(/'([^'\n]*)'|"([^"\n]*)"|`([^`]*)`/g)].map((m) => m[1] ?? m[2] ?? m[3])
    .filter((x) => !/^tablero\.[a-z-]+$/.test(x));
  for (const palabra of ['Pendiente', 'pasos', 'abiertos', 'espera a', 'ejecuta:', 'desde ']) {
    const con = literales.filter((x) => x.includes(palabra));
    assert.deepEqual(con, [], `tablero.mjs tiene literales con «${palabra}»`);
  }
  const md = renderBoard(arbol().docs, FECHA);
  assert.ok(md.includes(TITULO));
  assert.match(fila(md, 'SPEC-001'), /\| hecho\b/);
});
