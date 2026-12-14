import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  proyecto, valida, ledgerSecciones, filaEvidencia, repo, commitTodo, escribe, git, ronda,
  cabeceraVeredicto, cabeceraParcial,
} from './_evidencia-fixtures.mjs';
import { COMANDOS_GIT } from '../scripts/ronda-acotada.mjs';

// SPEC-033 CA-3 y CA-4: la ronda acotada toma el commit verificado H del
// veredicto PARCIAL vigente (CA-2), no de quien la invoca; la frontera se calcula
// desde H y la matriz y la evidencia de referencia se leen en P, el commit que
// trae ese PARCIAL. Las filas de evidencia nuevas pasan erroresEvidencia.
// CA-1 automático y bloqueante; CA-2 manual y bloqueante.
const SPEC = ['# SPEC-001', '',
  '### CA-1 — Automático', '- **Given**: …', '',
  '### CA-2 [manual] — Bloquea', '- `ejecuta`: humano', '- `bloquea-hecho`: sí', '- `comprobacion`: el panel muestra el recurso', ''].join('\n');
const DEL_IMPLEMENTADOR = { 'CA-1': '❌', 'CA-2': '❌' };
const PARCIAL = { 'CA-1': '✅', 'CA-2': '⏳' };
const RESUMEN = 'Pasada completa sin hallazgos; falta CA-2, que ejecuta el humano.';
const fila = (ca, commit, { entorno = '', ejecuto = 'Alberto Fojo', observado = 'el panel muestra el recurso', fecha = '2026-11-28' } = {}) =>
  filaEvidencia(ca, entorno, ejecuto, observado, commit, fecha, '');

// H: código y ledger del implementador. P: solo el ledger, con CA-1 ✅, CA-2 ⏳ y
// el PARCIAL vigente que nombra `nombra` (por defecto, H). `tocaCodigo`: P cambia
// también core/lib/x.mjs (caso (g)).
function historia({ nombra, tocaCodigo = false } = {}) {
  const p = proyecto(SPEC, { estado: 'en-revision', ledger: ledgerSecciones({ matriz: DEL_IMPLEMENTADOR, evidencia: [] }) });
  fs.writeFileSync(path.join(p.raiz, '.sdd.json'), '{}');
  escribe(p.raiz, 'core/lib/x.mjs', 'export const x = 1;\n');
  const H = repo(p.raiz);
  p.veredicto = [cabeceraParcial(nombra ?? H), RESUMEN];
  ledgerDeTrabajo(p, {});
  if (tocaCodigo) escribe(p.raiz, 'core/lib/x.mjs', 'export const x = 2;\n');
  const P = commitTodo(p.raiz, 'PARCIAL');
  return { p, H, P };
}
function ledgerDeTrabajo(p, { matriz = PARCIAL, evidencia = [], veredicto = p.veredicto }) {
  fs.writeFileSync(p.ledger, ledgerSecciones({ matriz, evidencia, veredicto }));
}
// (a): una fila de evidencia de CA-2 con Commit H, commiteada.
function casoA(p, H, { commit = true, filas = [fila('CA-2', H)] } = {}) {
  ledgerDeTrabajo(p, { evidencia: filas });
  return commit ? commitTodo(p.raiz, 'evidencia') : null;
}
const admisible = (r) => assert.equal(r.code, 0, r.out);
function noAdmisible(r, ...nombra) {
  assert.notEqual(r.code, 0, r.out);
  for (const re of nombra) assert.match(r.out, re);
}

// --- CA-3 ---

test('CA-3 (a): sin --desde, admisible; lista CA-2 con su fila nueva y el commit H', () => {
  const { p, H } = historia();
  casoA(p, H);
  const r = ronda(p);
  admisible(r);
  assert.match(r.out, /CA-2: 1 fila/);
  assert.ok(r.out.includes(`| CA-2 |  | Alberto Fojo | el panel muestra el recurso | ${H} |`), r.out);
  assert.ok(r.out.includes(H), 'nombra el commit verificado');
});

test('CA-3 (b): con --desde H (o su SHA corto), admisible igual que (a)', () => {
  const { p, H } = historia();
  casoA(p, H);
  admisible(ronda(p, H));
  admisible(ronda(p, H.slice(0, 7)));
});

test('CA-3 (c): con --desde P, o con otro SHA, no admisible: no es el commit del PARCIAL vigente', () => {
  const { p, H, P } = historia();
  const E = casoA(p, H);
  for (const otro of [P, E]) noAdmisible(ronda(p, otro), new RegExp(otro.slice(0, 7)), /no es el commit verificado del PARCIAL vigente/, new RegExp(H.slice(0, 7)));
});

test('CA-3 (d): un commit C de código después de P no admite ninguna invocación y nombra core/lib/x.mjs', () => {
  const { p, H } = historia();
  escribe(p.raiz, 'core/lib/x.mjs', 'export const x = 2;\n');
  const C = commitTodo(p.raiz, 'código después del PARCIAL');
  casoA(p, H);
  noAdmisible(ronda(p), /core\/lib\/x\.mjs/);
  noAdmisible(ronda(p, C), /core\/lib\/x\.mjs/);
});

for (const tipo of ['RED', 'GREEN']) {
  test(`CA-3 (e): el veredicto vigente es un ${tipo}: no admisible, no es un PARCIAL`, () => {
    const { p, H } = historia();
    casoA(p, H, { commit: false });
    ledgerDeTrabajo(p, { evidencia: [fila('CA-2', H)], veredicto: [cabeceraVeredicto(tipo, [`commit ${H}`], { fecha: '2026-11-28' }), '', ...p.veredicto] });
    commitTodo(p.raiz, `${tipo} encima`);
    noAdmisible(ronda(p), new RegExp(`vigente es un ${tipo}`), /PARCIAL/);
  });
}

test('CA-3 (e): sin ningún veredicto en el ledger: no admisible', () => {
  const { p, H } = historia();
  casoA(p, H, { commit: false });
  ledgerDeTrabajo(p, { evidencia: [fila('CA-2', H)], veredicto: [] });
  commitTodo(p.raiz, 'sin veredicto');
  noAdmisible(ronda(p), /PARCIAL/);
});

test('CA-3 (f): el PARCIAL nombra un SHA que no existe: no admisible y dice por qué', () => {
  const { p } = historia({ nombra: 'abcdef1234567' });
  casoA(p, 'abcdef1234567');
  noAdmisible(ronda(p), /abcdef1234567/, /no existe/);
});

test('CA-3 (f): el PARCIAL nombra un commit que no es antepasado de HEAD: no admisible y dice por qué', () => {
  const p = proyecto(SPEC, { estado: 'en-revision', ledger: ledgerSecciones({ matriz: DEL_IMPLEMENTADOR, evidencia: [] }) });
  fs.writeFileSync(path.join(p.raiz, '.sdd.json'), '{}');
  repo(p.raiz);
  git(p.raiz, 'checkout', '-q', '-b', 'otra');
  escribe(p.raiz, 'otra.txt', 'x');
  const W = commitTodo(p.raiz, 'otra rama');
  git(p.raiz, 'checkout', '-q', 'main');
  p.veredicto = [cabeceraParcial(W), RESUMEN];
  ledgerDeTrabajo(p, {});
  commitTodo(p.raiz, 'PARCIAL');
  noAdmisible(ronda(p), new RegExp(W.slice(0, 7)), /antepasado/);
});

test('CA-3 (f): la cabecera del PARCIAL vigente sin un `commit <SHA>` válido: no admisible', () => {
  const { p } = historia({ nombra: 'main' });
  noAdmisible(ronda(p), /commit <SHA>/);
});

test('CA-3 (g): el PARCIAL aparece en un commit que también cambia core/lib/x.mjs: no admisible y lo nombra', () => {
  const { p, H } = historia({ tocaCodigo: true });
  casoA(p, H);
  noAdmisible(ronda(p), /core\/lib\/x\.mjs/);
});

test('CA-3 (h): en el ledger de trabajo la cabecera del PARCIAL dice otro SHA: no admisible, el veredicto cambió desde P', () => {
  const { p, H, P } = historia();
  casoA(p, H);
  ledgerDeTrabajo(p, { evidencia: [fila('CA-2', H)], veredicto: [cabeceraParcial(P), RESUMEN] });
  noAdmisible(ronda(p), /veredicto PARCIAL cambió/);
});

test('CA-3.3: la matriz y la evidencia de referencia se leen en P (en H CA-2 estaba en ❌)', () => {
  const { p, H } = historia();
  casoA(p, H);
  // En H la matriz del implementador no es un PARCIAL; si la referencia fuera H, saldría «no era un PARCIAL».
  const r = ronda(p);
  admisible(r);
  assert.doesNotMatch(r.out, /no era un PARCIAL/);
});

test('CA-3.3: una fila de CA-1 que cambia después de P (no estaba en ⏳ en P): no admisible', () => {
  const { p, H } = historia();
  ledgerDeTrabajo(p, { matriz: { ...PARCIAL, 'CA-1': '✅ [desviación]' }, evidencia: [fila('CA-2', H)] });
  noAdmisible(ronda(p), /CA-1/);
});

test('CA-3.5: el script solo usa subcomandos de git de lectura', () => {
  const LECTURA = ['rev-parse', 'merge-base', 'diff', 'show', 'rev-list', 'log', 'cat-file', 'ls-files'];
  for (const c of COMANDOS_GIT) assert.ok(LECTURA.includes(c), `${c} no es un subcomando de lectura`);
});

test('CA-3.5: sin --desde el script no escribe nada', () => {
  const { p, H } = historia();
  casoA(p, H);
  const estado = () => git(p.raiz, 'status', '--porcelain') + fs.readFileSync(p.ledger, 'utf8') + git(p.raiz, 'rev-parse', 'HEAD');
  const antes = estado();
  admisible(ronda(p));
  assert.equal(estado(), antes);
});

// --- CA-4: las filas nuevas pasan erroresEvidencia, con el texto del catálogo de valida ---

// Texto de cada error de evidencia que da valida, desde «línea N:» (la ruta del ledger
// es relativa a docs/ en valida y a la raíz del repo en la ronda).
function erroresDeValida(p) {
  const { out } = valida(p);
  return out.split('\n').filter((l) => /ledger\.md: línea \d+: CA-/.test(l)).map((l) => l.slice(l.indexOf('línea ')));
}

for (const [caso, defectuosa, columna] of [
  ['(c) CA no manual', (H) => fila('CA-1', H), /columna CA/],
  ['(d) CA inexistente', (H) => fila('CA-9', H), /columna CA/],
  ['(e) entorno que no es de ese CA', (H) => fila('CA-2', H, { entorno: 'staging' }), /columna Entorno/],
  ['(f) Ejecutó vacío', (H) => fila('CA-2', H, { ejecuto: '' }), /columna Ejecutó/],
  ['(f) Ejecutó desconocido', (H) => fila('CA-2', H, { ejecuto: 'desconocido' }), /columna Ejecutó/],
  ['(g) Observado vacío', (H) => fila('CA-2', H, { observado: '' }), /columna Observado/],
  ['(h) Commit que no es un SHA', () => fila('CA-2', 'main'), /columna Commit/],
  ['(i) Fecha que no es AAAA-MM-DD', (H) => fila('CA-2', H, { fecha: '28/11/2026' }), /columna Fecha/],
]) {
  test(`CA-4 ${caso}: no admisible; el motivo es el texto de valida (ledger, línea, CA, columna y lo esperado)`, () => {
    const { p, H } = historia();
    casoA(p, H, { filas: [defectuosa(H)] });
    const r = ronda(p);
    noAdmisible(r, /SPEC-001-x\.ledger\.md: línea \d+: CA-\d+: /, columna);
    const esperados = erroresDeValida(p);
    assert.ok(esperados.length >= 1, 'valida ve el defecto');
    for (const e of esperados) assert.ok(r.out.includes(e), `la ronda no da «${e}»:\n${r.out}`);
  });
}

test('CA-4.2: con dos filas nuevas defectuosas aparecen los dos motivos', () => {
  const { p, H } = historia();
  casoA(p, H, { filas: [fila('CA-2', H, { fecha: '28/11/2026' }), fila('CA-2', H, { ejecuto: '' })] });
  const r = ronda(p);
  noAdmisible(r, /columna Fecha/, /columna Ejecutó/);
  const esperados = erroresDeValida(p);
  assert.equal(esperados.length, 2);
  for (const e of esperados) assert.ok(r.out.includes(e), r.out);
});

test('CA-4.4: una fila nueva correcta sigue siendo admisible', () => {
  const { p, H } = historia();
  casoA(p, H);
  admisible(ronda(p));
  assert.deepEqual(erroresDeValida(p), []);
});
