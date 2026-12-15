import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import {
  CUERPO_F, CUERPO_SIN_MODELO, ESTADOS_F, EVIDENCIA_F, CASILLAS_F, CODIGO_F, ledgerF, raizTemporal, escribeSpec, valida,
} from './_tras-merge-fixtures.mjs';
import { repo, commitTodo, escribe, git, ronda, cabeceraVeredicto, filaEvidencia, RONDA } from './_evidencia-fixtures.mjs';

// SPEC-038 CA-1 (ADR-023 §3): con la spec en `hecho`, ronda-acotada.mjs aplica la
// ronda tardía: sin frontera de diff; la referencia es P, el primer commit de la
// historia del ledger alcanzable desde HEAD que trae el veredicto vigente. Repos git temporales con la fixture F de SPEC-037; nunca el árbol real.
//
// El repo R: H (código y ledger del implementador, spec en en-revision), G (el
// cierre: spec en hecho, GREEN vigente, CA-3 y CA-4 en ⏳ y las casillas de F),
// M (core/lib/x.mjs, trabajo de otra spec) y E (una fila de evidencia de CA-3,
// con Commit M).
//
// Cada caso se ejecuta con el proyecto en la raíz del repo git y en un
// subdirectorio, `app/` (F-V-2): `enLasDos` registra un test por disposición.
let subdirectorio = '';
function enLasDos(nombre, fn) {
  for (const sub of ['', 'app']) {
    test(sub ? `${nombre} [proyecto en ${sub}/]` : nombre, () => {
      subdirectorio = sub;
      try { fn(); } finally { subdirectorio = ''; }
    });
  }
}
// Un proyecto temporal en `subdirectorio` de un directorio nuevo, que será la raíz
// del repo git (`raizGit`).
function raizEnRepo() {
  const r = raizTemporal();
  if (!subdirectorio) return { ...r, raizGit: r.raiz };
  const raizGit = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-spec038-')));
  const raiz = path.join(raizGit, subdirectorio);
  fs.renameSync(r.raiz, raiz);
  const enSub = (p) => path.join(raiz, path.relative(r.raiz, p));
  return { raizGit, raiz, docs: enSub(r.docs), epica: enSub(r.epica) };
}

const IMPLEMENTADOR = Object.fromEntries(Object.keys(ESTADOS_F).map((ca) => [ca, '❌']));
const GREEN = (H) => cabeceraVeredicto('GREEN', [`commit ${H}`], { fecha: '2026-12-10' });
const RESUMEN_G = 'Pasada completa sin hallazgos; CA-3 y CA-4 quedan como pasos tras el merge.';
const fila = (ca, commit, { ejecuto = 'Alberto Fojo', observado = 'la consulta devuelve 0', fecha = '2026-12-15', entorno = '' } = {}) =>
  filaEvidencia(ca, entorno, ejecuto, observado, commit, fecha, '');

// Ledger tras G con cambios: `estados`, `evidencia` (filas que van detrás de las
// de F), `casillas` y `veredicto` (por defecto, el GREEN de G).
function ledgerR(R, { estados = {}, evidencia = [], casillas = CASILLAS_F, veredicto = R.veredicto, base = EVIDENCIA_F } = {}) {
  return ledgerF({ estados: { ...ESTADOS_F, ...estados }, evidencia: [...base, ...evidencia], casillas, codigo: CODIGO_F, veredicto });
}

// Construye R. `squash`: H y G en un único commit S. `cuerpo`: la spec (F por
// defecto). `vigente`: la cabecera del veredicto de G (por defecto, el GREEN).
// `estadosG`: la matriz de G.
function repoR({ squash = false, cuerpo = CUERPO_F, vigente, estadosG = {}, conE = true } = {}) {
  const r = raizEnRepo();
  const R = { ...r };
  escribe(r.raiz, 'core/lib/x.mjs', 'export const x = 1;\n');
  if (!squash) {
    Object.assign(R, escribeSpec(r, { estado: 'en-revision', cuerpo, ledger: ledgerF({ estados: IMPLEMENTADOR, evidencia: [], casillas: [], codigo: [] }) }));
    R.H = repo(r.raizGit);
  }
  Object.assign(R, escribeSpec(r, { estado: 'hecho', cuerpo }));
  R.veredicto = [vigente ?? GREEN(R.H ?? '1a2b3c4'), RESUMEN_G];
  fs.writeFileSync(R.ledger, ledgerR(R, { estados: estadosG }));
  if (squash) R.S = repo(r.raizGit);
  else R.G = commitTodo(r.raiz, 'G: cierre del verificador');
  escribe(r.raiz, 'core/lib/x.mjs', 'export const x = 2;\n');
  R.M = commitTodo(r.raiz, 'M: trabajo de otra spec');
  if (conE) {
    R.filaE = fila('CA-3', R.M);
    fs.writeFileSync(R.ledger, ledgerR(R, { estados: estadosG, evidencia: [R.filaE] }));
    R.E = commitTodo(r.raiz, 'E: evidencia de CA-3');
  }
  R.spec = R.spec ?? path.join(r.epica, 'SPEC-001-x.md');
  return R;
}
// El ledger de trabajo de R tras E, con cambios.
const trabajo = (R, opciones = {}) => fs.writeFileSync(R.ledger, ledgerR(R, { evidencia: [R.filaE], ...opciones }));

const admisible = (r) => assert.equal(r.code, 0, r.out);
function noAdmisible(r, ...nombra) {
  assert.notEqual(r.code, 0, r.out);
  for (const re of nombra) assert.match(r.out, re);
}
// La lista de pasos a juzgar de la salida: { CA: n filas }.
const juzgar = (out) => Object.fromEntries([...out.matchAll(/^ - (CA-\d+): (\d+) fila/gm)].map((m) => [m[1], Number(m[2])]));

// --- CA-1.1 y CA-1.2 ---

enLasDos('CA-1 (a): R tal cual es admisible: lista CA-3 con su fila nueva y CA-4 sin filas, aunque M cambie core/lib/x.mjs', () => {
  const R = repoR();
  const r = ronda(R);
  admisible(r);
  assert.match(r.out, /ronda tardía admisible/);
  assert.deepEqual(juzgar(r.out), { 'CA-3': 1, 'CA-4': 0 });
  assert.ok(r.out.includes(R.filaE), `muestra la fila nueva:\n${r.out}`);
  assert.ok(r.out.includes(R.G), 'P es G');
  assert.doesNotMatch(r.out, /core\/lib\/x\.mjs/);
});

enLasDos('CA-1 (b): en el ledger de trabajo CA-3 pasa a ✅ y su casilla a [x]: admisible', () => {
  const R = repoR();
  trabajo(R, { estados: { 'CA-3': '✅' }, casillas: CASILLAS_F.map((l) => l.replace('- [ ] CA-3', '- [x] CA-3')) });
  admisible(ronda(R));
  assert.equal(valida(R).code, 0, valida(R).out);
});

for (const [ca, celda] of [['CA-1', '✅ [desviación]'], ['CA-5', '⏳']]) {
  enLasDos(`CA-1 (c): cambia la fila de ${ca} en la matriz: no admisible y nombra el CA`, () => {
    const R = repoR();
    trabajo(R, { estados: { [ca]: celda } });
    noAdmisible(ronda(R), new RegExp(`${ca}\\b`), /tardía NO admisible/);
  });
}

enLasDos('CA-1 (c): cambia la celda Verif. de CA-5 (cerrado en G): no admisible', () => {
  const R = repoR();
  fs.writeFileSync(R.ledger, ledgerR(R, { evidencia: [R.filaE] }).replace('| CA-5 | x.mjs | x.test.mjs | ok |', '| CA-5 | x.mjs | x.test.mjs | ok, revisado |'));
  noAdmisible(ronda(R), /CA-5/, /ok, revisado/);
});

enLasDos('CA-1 (d): se añade una fila a la matriz: no admisible', () => {
  const R = repoR();
  trabajo(R, { estados: { 'CA-7': '✅' } });
  noAdmisible(ronda(R), /CA-7/);
});

enLasDos('CA-1 (d): se borra una fila de la matriz: no admisible', () => {
  const R = repoR();
  const { 'CA-6': _, ...sin } = ESTADOS_F;
  fs.writeFileSync(R.ledger, ledgerF({ estados: sin, evidencia: [...EVIDENCIA_F, R.filaE], casillas: CASILLAS_F, veredicto: R.veredicto }));
  noAdmisible(ronda(R), /CA-6/);
});

enLasDos('CA-1 (e): se cambia una fila de evidencia que ya estaba en G: no admisible', () => {
  const R = repoR();
  trabajo(R, { base: [EVIDENCIA_F[0].replace('el panel muestra el recurso', 'otra cosa'), EVIDENCIA_F[1]] });
  noAdmisible(ronda(R), /CA-2/, /evidencia/);
});

enLasDos('CA-1 (e): se borra una fila de evidencia que ya estaba en G: no admisible', () => {
  const R = repoR();
  trabajo(R, { base: [EVIDENCIA_F[1]] });
  noAdmisible(ronda(R), /evidencia/);
});

for (const [ca, motivo] of [['CA-5', /cerrado/], ['CA-2', /no es un paso/]]) {
  enLasDos(`CA-1 (f): una fila nueva de ${ca}: no admisible y nombra el CA`, () => {
    const R = repoR();
    trabajo(R, { evidencia: [R.filaE, fila(ca, R.M, { observado: 'algo observado' })] });
    noAdmisible(ronda(R), new RegExp(`${ca}\\b`), motivo);
  });
}

enLasDos('CA-1 (g): la fila nueva con Commit H (la spec no está en hecho en H): no admisible y dice por qué', () => {
  const R = repoR({ conE: false });
  R.filaE = fila('CA-3', R.H);
  trabajo(R);
  noAdmisible(ronda(R), new RegExp(R.H), /en-revision/, /hecho/);
});

enLasDos('CA-1 (g): la fila nueva con un SHA que no existe: no admisible y dice por qué', () => {
  const R = repoR({ conE: false });
  R.filaE = fila('CA-3', 'abcdef1234567');
  trabajo(R);
  noAdmisible(ronda(R), /abcdef1234567/, /no existe/);
});

// El texto de cada error de evidencia que da valida, desde «línea N:».
const erroresDeValida = (R) => valida(R).out.split('\n').filter((l) => /ledger\.md: línea \d+: CA-/.test(l)).map((l) => l.slice(l.indexOf('línea ')));

for (const [caso, opciones, columna] of [
  ['Fecha 20/12/2026', { fecha: '20/12/2026' }, /columna Fecha/],
  ['Ejecutó vacío', { ejecuto: '' }, /columna Ejecutó/],
]) {
  enLasDos(`CA-1 (h): la fila nueva con ${caso}: no admisible, con el texto del catálogo de valida.mjs`, () => {
    const R = repoR({ conE: false });
    R.filaE = fila('CA-3', R.M, opciones);
    trabajo(R);
    const r = ronda(R);
    noAdmisible(r, /SPEC-001-x\.ledger\.md: línea \d+: CA-3: /, columna);
    const esperados = erroresDeValida(R);
    assert.equal(esperados.length, 1, valida(R).out);
    for (const e of esperados) assert.ok(r.out.includes(e), `la ronda no da «${e}»:\n${r.out}`);
  });
}

enLasDos('CA-1 (i): la spec cambia en un byte: no admisible y nombra la spec', () => {
  const R = repoR();
  fs.appendFileSync(R.spec, ' ');
  noAdmisible(ronda(R), /docs\/epicas\/EPIC-001-x\/SPEC-001-x\.md/);
});

enLasDos('CA-1 (i): la spec cambia en un commit después de G: no admisible y nombra la spec', () => {
  const R = repoR();
  fs.appendFileSync(R.spec, '\nNota.\n');
  commitTodo(R.raiz, 'spec cambiada');
  noAdmisible(ronda(R), /docs\/epicas\/EPIC-001-x\/SPEC-001-x\.md/);
});

enLasDos('CA-1 (j): en el ledger de trabajo cambia la cabecera del veredicto vigente: no admisible', () => {
  const R = repoR();
  trabajo(R, { veredicto: [GREEN(R.H).replace('2026-12-10', '2026-12-11'), RESUMEN_G] });
  noAdmisible(ronda(R), /veredicto vigente cambió/);
});

for (const [caso, vigente, re] of [
  ['un RED', cabeceraVeredicto('RED', ['commit 1a2b3c4'], { fecha: '2026-12-10' }), /vigente es un RED/],
  ['un PARCIAL sin `tardia`', cabeceraVeredicto('PARCIAL', ['commit 1a2b3c4'], { fecha: '2026-12-10' }), /vigente es un PARCIAL/],
]) {
  enLasDos(`CA-1 (k): en G, el veredicto vigente es ${caso}: no admisible y dice cuál es`, () => {
    const R = repoR({ vigente });
    noAdmisible(ronda(R), re, /tardia/);
  });
}

enLasDos('CA-1 (k): sin ningún veredicto en el ledger: no admisible', () => {
  const R = repoR();
  trabajo(R, { veredicto: [] });
  commitTodo(R.raiz, 'sin veredicto');
  noAdmisible(ronda(R), /ningún veredicto/);
});

enLasDos('CA-1 (l): en G, CA-3 y CA-4 ya están en ✅: no admisible, no hay nada pendiente', () => {
  const R = repoR({ estadosG: { 'CA-3': '✅', 'CA-4': '✅' }, conE: false });
  noAdmisible(ronda(R), /nada pendiente/);
});

enLasDos('CA-1 (m): H y G como un único commit S (squash), y después M y E: admisible como (a); P es S', () => {
  const R = repoR({ squash: true });
  const r = ronda(R);
  admisible(r);
  assert.deepEqual(juzgar(r.out), { 'CA-3': 1, 'CA-4': 0 });
  assert.ok(r.out.includes(R.S), `P es S:\n${r.out}`);
});

enLasDos('CA-1.3: con un merge real (G en la rama de la spec, M en la rama por defecto): admisible; P es G', () => {
  const R = repoR({ conE: false });
  // R: H, G y M lineales en main; se rehace como merge: la rama ft tiene H y G, main tiene M.
  git(R.raiz, 'checkout', '-q', '-b', 'ft', R.G);
  git(R.raiz, 'checkout', '-q', 'main');
  git(R.raiz, 'reset', '-q', '--hard', R.H);
  escribe(R.raiz, 'core/lib/x.mjs', 'export const x = 2;\n');
  const M = commitTodo(R.raiz, 'M en main');
  git(R.raiz, 'merge', '-q', '--no-ff', '-m', 'merge ft', 'ft');
  const merge = git(R.raiz, 'rev-parse', 'HEAD');
  // La evidencia se produjo sobre el merge, que ya trae la spec en hecho.
  R.filaE = fila('CA-3', merge);
  trabajo(R);
  commitTodo(R.raiz, 'E');
  const r = ronda(R);
  admisible(r);
  assert.deepEqual(juzgar(r.out), { 'CA-3': 1, 'CA-4': 0 });
  assert.ok(r.out.includes(R.G), `P es G:\n${r.out}`);
  // M, en la rama por defecto antes del merge, no trae la spec cerrada.
  R.filaE = fila('CA-3', M);
  trabajo(R);
  noAdmisible(ronda(R), new RegExp(M), /en-revision/);
});

enLasDos('CA-1 (n): tras (b), un commit T con un veredicto de ronda tardía vigente; después una fila nueva de CA-4: admisible, lista solo CA-4 y P es T', () => {
  const R = repoR();
  const casillasB = CASILLAS_F.map((l) => l.replace('- [ ] CA-3', '- [x] CA-3'));
  const T_VEREDICTO = [cabeceraVeredicto('PARCIAL', ['tardia', `commit ${R.E}`], { fecha: '2026-12-16' }), 'Ronda tardía: CA-3 pasa a ✅.', '', ...R.veredicto];
  trabajo(R, { estados: { 'CA-3': '✅' }, casillas: casillasB, veredicto: T_VEREDICTO });
  const T = commitTodo(R.raiz, 'T: ronda tardía');
  const fila4 = fila('CA-4', T, { ejecuto: 'sdd-orquestador', observado: 'tasa de errores 0,05 %', fecha: '2026-12-23' });
  trabajo(R, { estados: { 'CA-3': '✅' }, casillas: casillasB, veredicto: T_VEREDICTO, evidencia: [R.filaE, fila4] });
  const r = ronda(R);
  admisible(r);
  assert.deepEqual(juzgar(r.out), { 'CA-4': 1 });
  assert.ok(r.out.includes(T), `P es T:\n${r.out}`);
  // La fila de CA-3, cerrado en T, queda congelada.
  trabajo(R, { estados: { 'CA-3': '✅ [desviación]' }, casillas: casillasB, veredicto: T_VEREDICTO, evidencia: [R.filaE, fila4] });
  noAdmisible(ronda(R), /CA-3/);
});

enLasDos('CA-1 (o): invocado con --desde <SHA>: no admisible, --desde no aplica a una spec en hecho', () => {
  const R = repoR();
  for (const desde of [R.G, R.H]) noAdmisible(ronda(R, desde), /--desde/, /hecho/);
});

enLasDos('CA-1 (p): con .sdd.json ilegible: no admisible (ADR-017)', () => {
  const R = repoR();
  fs.writeFileSync(path.join(R.raiz, '.sdd.json'), '{ no es json');
  noAdmisible(ronda(R), /\.sdd\.json/);
});

enLasDos('CA-1 (q): la spec en en-progreso: no admisible; hace falta en-revision o hecho', () => {
  const R = repoR();
  fs.writeFileSync(R.spec, fs.readFileSync(R.spec, 'utf8').replace('estado: hecho', 'estado: en-progreso'));
  commitTodo(R.raiz, 'otra vez en-progreso');
  noAdmisible(ronda(R), /en-progreso/, /en-revision/, /hecho/);
});

enLasDos('CA-1 (q): una spec en hecho que no es del modelo: no admisible; hace falta una spec del modelo', () => {
  const R = repoR({ cuerpo: CUERPO_SIN_MODELO, conE: false });
  noAdmisible(ronda(R), /CA \[manual\]/);
});

enLasDos('CA-1 (r): CA-4 pasa a n-a sin ninguna fila de evidencia y su casilla a [x]: admisible; lista CA-3 y CA-4', () => {
  const R = repoR();
  trabajo(R, { estados: { 'CA-4': 'n-a' }, casillas: CASILLAS_F.map((l) => l.replace('- [ ] **CA-4**', '- [x] **CA-4**')) });
  const r = ronda(R);
  admisible(r);
  assert.deepEqual(juzgar(r.out), { 'CA-3': 1, 'CA-4': 0 });
});

enLasDos('CA-1.1: no admisible lista todos los motivos', () => {
  const R = repoR();
  trabajo(R, { estados: { 'CA-1': '✅ [desviación]' }, evidencia: [R.filaE, fila('CA-2', R.M), fila('CA-3', R.H)] });
  fs.appendFileSync(R.spec, ' ');
  const r = ronda(R);
  noAdmisible(r, /CA-1/, /CA-2/, new RegExp(R.H), /SPEC-001-x\.md/);
  assert.match(r.out, /4 motivo/);
});

// --- F-V-1: P con ramas paralelas fusionadas ---

const CASILLAS_T = CASILLAS_F.map((l) => l.replace('- [ ] CA-3', '- [x] CA-3'));
// El P que nombra la salida de una ronda admisible.
const pDe = (out) => out.match(/desde P \(([^)]*)\)/)?.[1];

// R hasta E y dos ramas desde E: `rt` con T (ronda tardía PARCIAL, CA-3 en ✅) y
// `re` con E4 (una fila nueva de CA-4, con `commit`; `tocaSpec`: cambia también la
// spec). Después, los merges en el orden dado. Devuelve R con T y E4.
function repoRamas(orden, { commit = (R) => R.M, tocaSpec = false } = {}) {
  const R = repoR();
  git(R.raiz, 'checkout', '-q', '-b', 'rt');
  trabajo(R, {
    estados: { 'CA-3': '✅' }, casillas: CASILLAS_T,
    veredicto: [cabeceraVeredicto('PARCIAL', ['tardia', `commit ${R.E}`], { fecha: '2026-12-16' }), 'Ronda tardía: CA-3 pasa a ✅.', '', ...R.veredicto],
  });
  R.T = commitTodo(R.raiz, 'T: ronda tardía');
  git(R.raiz, 'checkout', '-q', '-b', 're', R.E);
  R.fila4 = fila('CA-4', commit(R), { ejecuto: 'sdd-orquestador', observado: 'tasa de errores 0,05 %', fecha: '2026-12-23' });
  trabajo(R, { evidencia: [R.filaE, R.fila4] });
  if (tocaSpec) fs.appendFileSync(R.spec, '\nNota.\n');
  R.E4 = commitTodo(R.raiz, 'E4: evidencia de CA-4');
  git(R.raiz, 'checkout', '-q', 'main');
  for (const rama of orden) git(R.raiz, 'merge', '-q', '--no-ff', '-m', `merge ${rama}`, rama);
  return R;
}
const ORDENES = [['rt', 're'], ['re', 'rt']];

for (const orden of ORDENES) {
  const en = orden.join(' y después ');
  enLasDos(`CA-1.3 (F-V-1): ronda tardía y evidencia en dos ramas, fusionadas ${en}: P es T y la fila de CA-4 es nueva`, () => {
    const R = repoRamas(orden);
    const r = ronda(R);
    admisible(r);
    assert.equal(pDe(r.out), R.T);
    assert.deepEqual(juzgar(r.out), { 'CA-4': 1 });
    assert.ok(r.out.includes(R.fila4), r.out);
  });

  enLasDos(`CA-1.3 (F-V-1): fusionadas ${en}, la fila de CA-4 con Commit H: no admisible`, () => {
    const R = repoRamas(orden, { commit: (x) => x.H });
    noAdmisible(ronda(R), new RegExp(R.H), /CA-4/, /en-revision/);
  });

  enLasDos(`CA-1.3 (F-V-1): fusionadas ${en}, con un cambio de la spec en la rama de la evidencia: no admisible y nombra la spec`, () => {
    noAdmisible(ronda(repoRamas(orden, { tocaSpec: true })), /SPEC-001-x\.md cambió desde P/);
  });
}

enLasDos('CA-1.3 (F-V-1): un commit quita la cabecera del veredicto y otro la restaura cambiando la fila de CA-1: P sigue siendo G y no es admisible', () => {
  const R = repoR();
  trabajo(R, { veredicto: [] });
  commitTodo(R.raiz, 'quita la cabecera');
  trabajo(R);
  commitTodo(R.raiz, 'la restaura');
  const r = ronda(R);
  admisible(r);
  assert.equal(pDe(r.out), R.G);
  trabajo(R, { veredicto: [] });
  commitTodo(R.raiz, 'la quita otra vez');
  trabajo(R, { estados: { 'CA-1': '✅ [desviación]' } });
  commitTodo(R.raiz, 'la restaura y cambia CA-1');
  noAdmisible(ronda(R), /CA-1\b/, /1 motivo/);
});

// Dos commits paralelos traen el mismo veredicto vigente y ninguno es anterior al
// otro: el cierre G en la rama de la spec y su squash S en la rama por defecto, y
// después se fusiona también la rama. `cambiaS`: opciones del ledger de S. Las
// fechas de los commits se fijan para que el orden cronológico no decida.
function repoParalelo({ principal, cambiaS = {}, primero }) {
  const R = repoR({ conE: false });
  const fechado = (mensaje, fecha) => {
    git(R.raiz, 'add', '-A');
    git(R.raiz, 'commit', '-q', '--allow-empty', '-m', mensaje, '--date', fecha);
    return git(R.raiz, 'rev-parse', 'HEAD');
  };
  const entorno = (fecha, hacer) => {
    process.env.GIT_COMMITTER_DATE = fecha;
    try { return hacer(); } finally { delete process.env.GIT_COMMITTER_DATE; }
  };
  const [fechaG, fechaS] = primero === 'G' ? ['2026-12-10T10:00:00Z', '2026-12-11T10:00:00Z'] : ['2026-12-11T10:00:00Z', '2026-12-10T10:00:00Z'];
  for (const [rama, fecha, opciones] of [['g', fechaG, {}], ['s', fechaS, cambiaS]]) {
    git(R.raiz, 'checkout', '-q', '-b', rama, R.H);
    escribeSpec(R, { estado: 'hecho' });
    fs.writeFileSync(R.ledger, ledgerR(R, opciones));
    R[rama] = entorno(fecha, () => fechado(`cierre en ${rama}`, fecha));
  }
  const otra = principal === 'g' ? 's' : 'g';
  git(R.raiz, 'checkout', '-q', principal);
  // El ledger fusionado es el de G, sea cual sea la rama principal.
  git(R.raiz, 'merge', '-q', '--no-ff', '-s', 'ours', '-m', 'merge', otra);
  R.filaE = fila('CA-3', R.g);
  trabajo(R);
  commitTodo(R.raiz, 'E: evidencia de CA-3 sobre el ledger de G');
  return R;
}

for (const principal of ['g', 's']) {
  for (const primero of ['G', 'S']) {
    const caso = `rama principal ${principal}, más antiguo ${primero}`;
    enLasDos(`CA-1.3 (F-V-1): dos primeros commits paralelos con el mismo ledger (${caso}): admisible; nombra los dos, en un orden fijo`, () => {
      const R = repoParalelo({ principal, primero });
      const r = ronda(R);
      admisible(r);
      assert.equal(pDe(r.out), [R.g, R.s].sort().join(', '));
      assert.deepEqual(juzgar(r.out), { 'CA-3': 1, 'CA-4': 0 });
    });

    enLasDos(`CA-1.3 (F-V-1): dos primeros commits paralelos que difieren en la fila de CA-1 (${caso}): no admisible en cualquier orden`, () => {
      const R = repoParalelo({ principal, primero, cambiaS: { estados: { 'CA-1': '✅ [desviación]' } } });
      noAdmisible(ronda(R), /CA-1\b/, /1 motivo/);
    });
  }
}

// --- F-V-2 y su familia: de dónde se ejecuta y qué caracteres lleva la ruta ---

// Ejecuta `fn` con el proyecto en `sub`.
function enSub(sub, fn) {
  subdirectorio = sub;
  try { return fn(); } finally { subdirectorio = ''; }
}
const rondaDesde = (cwd, ruta, env = {}) => {
  const r = spawnSync(process.execPath, [RONDA, ruta], { cwd, encoding: 'utf8', env: { ...process.env, ...env } });
  return { code: r.status, out: r.stdout + r.stderr };
};
const esA = (R, r) => {
  admisible(r);
  assert.equal(pDe(r.out), R.G);
  assert.deepEqual(juzgar(r.out), { 'CA-3': 1, 'CA-4': 0 });
};
// No `fs.cpSync`: en Node 22 para Windows estropea las rutas con tildes.
function copia(de, a) {
  fs.mkdirSync(a, { recursive: true });
  for (const e of fs.readdirSync(de, { withFileTypes: true })) {
    const [x, y] = [path.join(de, e.name), path.join(a, e.name)];
    if (e.isDirectory()) copia(x, y); else fs.writeFileSync(y, fs.readFileSync(x));
  }
}
const SPEC_CAMBIADA = /SPEC-001-x\.md cambió desde P/;

enLasDos('CA-1.3 (F-V-2): P es G y la spec cambiada se rechaza, también con `diff.relative` activo', () => {
  const R = repoR();
  const env = { GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: 'diff.relative', GIT_CONFIG_VALUE_0: 'true' };
  esA(R, rondaDesde(R.raiz, R.spec, env));
  fs.appendFileSync(R.spec, ' ');
  noAdmisible(rondaDesde(R.raiz, R.spec, env), SPEC_CAMBIADA, /1 motivo/);
});

enLasDos('CA-1.1 (F-V-2): el resultado no depende del directorio desde el que se ejecuta ni de que la ruta sea relativa', () => {
  const R = repoR();
  const sitios = [[os.tmpdir(), R.spec], [R.raizGit, path.relative(R.raizGit, R.spec)], [R.raiz, path.relative(R.raiz, R.spec)], [R.epica, path.basename(R.spec)]];
  for (const [cwd, ruta] of sitios) esA(R, rondaDesde(cwd, ruta));
  fs.appendFileSync(R.spec, ' ');
  for (const [cwd, ruta] of sitios) noAdmisible(rondaDesde(cwd, ruta), SPEC_CAMBIADA, /1 motivo/);
});

test('CA-1.3 (F-V-2): la ruta es literal: con espacios, tildes y `[ab]`, otro proyecto que casa con el patrón no cuenta', () => {
  const R = enSub('mi añadido [ab]', () => repoR());
  esA(R, ronda(R));
  // Un proyecto vecino cuya ruta casa con `[ab]` como patrón, con su spec cambiada.
  const vecino = path.join(R.raizGit, 'mi añadido a');
  copia(R.raiz, vecino);
  commitTodo(R.raizGit, 'vecino');
  fs.appendFileSync(path.join(vecino, path.relative(R.raiz, R.spec)), '\nNota.\n');
  commitTodo(R.raizGit, 'el vecino cambia su spec');
  esA(R, ronda(R));
  fs.appendFileSync(R.spec, ' ');
  noAdmisible(ronda(R), SPEC_CAMBIADA, /1 motivo/);
});

test('CA-1.3 (F-V-2): una ruta que empieza por `:` o por `!` tampoco es un patrón', { skip: process.platform === 'win32' && 'Windows no admite `:` en un nombre' }, () => {
  for (const sub of [':app', ':!app', '!app']) {
    const R = enSub(sub, () => repoR());
    esA(R, ronda(R));
    fs.appendFileSync(R.spec, ' ');
    noAdmisible(ronda(R), SPEC_CAMBIADA);
  }
});

enLasDos('CA-1.3 (F-V-2): las variables de git sobre patrones de ruta, en el entorno, no cambian el resultado', () => {
  const R = repoR();
  const entornos = ['GLOB', 'NOGLOB', 'ICASE', 'LITERAL'].map((x) => ({ [`GIT_${x}_PATHSPECS`]: '1' }));
  for (const env of entornos) esA(R, rondaDesde(R.raiz, R.spec, env));
  fs.appendFileSync(R.spec, ' ');
  for (const env of entornos) noAdmisible(rondaDesde(R.raiz, R.spec, env), SPEC_CAMBIADA, /1 motivo/);
});

const sinMayusculas = fs.existsSync(RONDA.toUpperCase()) && fs.existsSync(RONDA.toLowerCase());
test('CA-1.1 (F-V-2): donde el sistema de ficheros no distingue mayúsculas, la ruta escrita con otras sirve igual', { skip: !sinMayusculas && 'el sistema de ficheros distingue mayúsculas' }, () => {
  const R = enSub('app', () => repoR());
  const otra = path.join(R.raizGit, 'APP', 'Docs', 'Epicas', 'epic-001-X', 'SPEC-001-x.md');
  esA(R, rondaDesde(R.raiz, otra));
  fs.appendFileSync(R.spec, ' ');
  noAdmisible(rondaDesde(R.raiz, otra), SPEC_CAMBIADA, /1 motivo/);
});

enLasDos('CA-1 (i): si git no puede comparar la spec con P (índice corrupto), no es admisible y lo dice', () => {
  const R = repoR();
  fs.writeFileSync(path.join(R.raizGit, '.git', 'index'), 'no es un índice');
  noAdmisible(ronda(R), /git no ha podido comparar/, /SPEC-001-x\.md/, /1 motivo/);
});

// --- CA-1.5: no escribe nada ---

function huella(raiz) {
  const h = crypto.createHash('sha256');
  const pila = [raiz];
  const ficheros = [];
  while (pila.length) {
    const d = pila.pop();
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.name === '.git') continue;
      const f = path.join(d, e.name);
      if (e.isDirectory()) pila.push(f); else ficheros.push(f);
    }
  }
  for (const f of ficheros.sort()) h.update(f).update(fs.readFileSync(f));
  return h.digest('hex') + git(raiz, 'status', '--porcelain') + git(raiz, 'rev-parse', 'HEAD');
}

enLasDos('CA-1.5: el script no escribe nada, admisible o no: árbol, spec y ledger quedan igual byte a byte', () => {
  const R = repoR();
  let antes = huella(R.raiz);
  admisible(ronda(R));
  assert.equal(huella(R.raiz), antes);
  trabajo(R, { estados: { 'CA-1': '❌' } });
  antes = huella(R.raiz);
  noAdmisible(ronda(R));
  assert.equal(huella(R.raiz), antes);
});
