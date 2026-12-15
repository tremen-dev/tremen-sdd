// Fixtures compartidas de los tests de SPEC-040 (no es un test: no lo recoge el
// glob *.test.mjs). El repo A (ronda acotada, SPEC-033 CA-3 (a)) y el repo R
// (ronda tardía, SPEC-038), con el proyecto en la raíz del repo git o en un
// subdirectorio y con las fechas de los commits fijadas. Nunca el árbol real.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { RONDA, escribe, filaEvidencia, cabeceraParcial, cabeceraVeredicto, ledgerSecciones } from './_evidencia-fixtures.mjs';
import { raizTemporal, escribeSpec, ledgerF, ESTADOS_F, EVIDENCIA_F, CASILLAS_F } from './_tras-merge-fixtures.mjs';

// Registra el caso dos veces: con el proyecto en la raíz del repo git y en `app/`.
export function enLasDos(nombre, fn) {
  for (const sub of ['', 'app']) test(`${nombre} [proyecto en ${sub ? `${sub}/` : 'la raíz'}]`, () => fn(sub));
}

// --- git, sin escribir configuración: la identidad y las fechas van en el entorno ---

const IDENTIDAD = { GIT_AUTHOR_NAME: 'Test', GIT_AUTHOR_EMAIL: 'test@example.com', GIT_COMMITTER_NAME: 'Test', GIT_COMMITTER_EMAIL: 'test@example.com' };
export function git(cwd, args, { fecha, autocrlf = 'false' } = {}) {
  const fechas = fecha ? { GIT_AUTHOR_DATE: fecha, GIT_COMMITTER_DATE: fecha } : {};
  const r = spawnSync('git', [...(autocrlf === null ? [] : ['-c', `core.autocrlf=${autocrlf}`]), ...args],
    { cwd, encoding: 'utf8', env: { ...process.env, LC_ALL: 'C', ...IDENTIDAD, ...fechas } });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout.trim();
}
export const dia = (n) => `2026-12-${String(n).padStart(2, '0')}T10:00:00Z`;
export function commit(raizGit, mensaje, fecha) {
  git(raizGit, ['add', '-A']);
  git(raizGit, ['commit', '-q', '--allow-empty', '-m', mensaje], { fecha });
  return git(raizGit, ['rev-parse', 'HEAD']);
}
export const rama = (R, nombre, desde) => git(R.raizGit, ['checkout', '-q', '-b', nombre, desde]);
export const cambiaA = (R, nombre) => git(R.raizGit, ['checkout', '-q', nombre]);
export const fusiona = (R, otra, fecha, ...opciones) => git(R.raizGit, ['merge', '-q', '--no-ff', ...opciones, '-m', `merge ${otra}`, otra], { fecha });

// --- El proyecto, en `sub` de un repo git temporal ---

function proyectoEn(sub) {
  const r = raizTemporal();
  if (!sub) return { ...r, raizGit: r.raiz, sub };
  const raizGit = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-spec040-')));
  const raiz = path.join(raizGit, sub);
  fs.renameSync(r.raiz, raiz);
  const enSub = (p) => path.join(raiz, path.relative(r.raiz, p));
  return { raizGit, raiz, sub, docs: enSub(r.docs), epica: enSub(r.epica) };
}
// Los ficheros del proyecto `R` vistos en otra copia del mismo repo (un clon o un worktree).
export function enCopia(R, raizGit) {
  const a = (p) => path.join(raizGit, path.relative(R.raizGit, p));
  return { ...R, raizGit, raiz: a(R.raiz), docs: a(R.docs), epica: a(R.epica), spec: a(R.spec), ledger: a(R.ledger) };
}
export const nuevoDir = () => path.join(fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-spec040-'))), 'copia');
export const desdeGit = (R, rel) => (R.sub ? `${R.sub}/${rel}` : rel);
export const SPEC_REL = 'docs/epicas/EPIC-001-x/SPEC-001-x.md';
export const X_REL = 'core/lib/x.mjs';
export const escribeX = (R, n) => escribe(R.raiz, X_REL, `export const x = ${n};\n`);

const aCRLF = (f) => fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replaceAll('\n', '\r\n'));

// --- El repo A ---

const CUERPO_A = ['# SPEC-001', '',
  '### CA-1 — Automático', '- **Given**: …', '',
  '### CA-2 [manual] — Bloquea', '- `ejecuta`: humano', '- `bloquea-hecho`: sí', '- `comprobacion`: el panel muestra el recurso', ''].join('\n');
export const MATRIZ_P = { 'CA-1': '✅', 'CA-2': '⏳' };
export const filaA = (sha) => filaEvidencia('CA-2', '', 'Alberto Fojo', 'el panel muestra el recurso', sha, '2026-12-21', '');
export const RESUMEN_X = ['- Nota: una línea más en el Resumen'];

// El ledger de trabajo de A, con el PARCIAL que nombra H.
export function ledgerA(R, { matriz = MATRIZ_P, evidencia = [], antes = [] } = {}) {
  fs.writeFileSync(R.ledger, ledgerSecciones({ matriz, evidencia, antes, veredicto: [cabeceraParcial(R.H, { fecha: '2026-12-20' }), 'Falta CA-2, que ejecuta el humano.'] }));
}
// H (día 10), P (día 20) y, salvo `hasta`, E (día 24): una fila de CA-2 con Commit H.
// `previo(R)` corre antes del primer commit. `enCRLF`: la spec se commitea en CRLF.
export function repoA(sub, { sdd = {}, hasta = 'E', previo, enCRLF = false } = {}) {
  const R = proyectoEn(sub);
  fs.writeFileSync(path.join(R.raiz, '.sdd.json'), JSON.stringify(sdd));
  escribeX(R, 1);
  Object.assign(R, escribeSpec(R, { estado: 'en-revision', cuerpo: CUERPO_A, ledger: ledgerSecciones({ matriz: { 'CA-1': '❌', 'CA-2': '❌' } }) }));
  if (enCRLF) aCRLF(R.spec);
  git(R.raizGit, ['init', '-q', '-b', 'main']);
  previo?.(R);
  R.H = commit(R.raizGit, 'H: código', dia(10));
  if (hasta === 'H') return R;
  ledgerA(R);
  R.P = commit(R.raizGit, 'P: PARCIAL', dia(20));
  if (hasta === 'P') return R;
  ledgerA(R, { evidencia: [filaA(R.H)] });
  R.E = commit(R.raizGit, 'E: evidencia de CA-2', dia(24));
  return R;
}

// --- El repo R ---

export const filaR = (ca, sha) => filaEvidencia(ca, '', 'Alberto Fojo', 'la consulta devuelve 0', sha, '2026-12-15', '');
export function ledgerR(R, { estados = {}, evidencia = [], casillas = CASILLAS_F } = {}) {
  fs.writeFileSync(R.ledger, ledgerF({
    estados: { ...ESTADOS_F, ...estados }, evidencia: [...EVIDENCIA_F, ...evidencia], casillas,
    veredicto: [cabeceraVeredicto('GREEN', [`commit ${R.H ?? '1a2b3c4'}`], { fecha: '2026-12-10' }), 'Pasada completa sin hallazgos.'],
  }));
}
// H (día 8), G (día 10), M (día 12) y E (día 14): una fila de CA-3 con Commit M.
// `squash`: H y G en un único commit, G. `hasta`: 'H', 'G' o 'M'. `previo(R)` corre
// antes del primer commit. `enCRLF`: la spec del cierre se commitea en CRLF.
export function repoR(sub, { squash = false, hasta = 'E', previo, enCRLF = false } = {}) {
  const R = proyectoEn(sub);
  escribeX(R, 1);
  git(R.raizGit, ['init', '-q', '-b', 'main']);
  previo?.(R);
  if (!squash) {
    Object.assign(R, escribeSpec(R, { estado: 'en-revision', ledger: ledgerF({ estados: { 'CA-1': '❌' }, evidencia: [], casillas: [], codigo: [] }) }));
    R.H = commit(R.raizGit, 'H: código', dia(8));
    if (hasta === 'H') return R;
  }
  cierra(R);
  if (enCRLF) aCRLF(R.spec);
  R.G = commit(R.raizGit, 'G: cierre del verificador', dia(10));
  if (hasta === 'G') return R;
  escribeX(R, 2);
  R.M = commit(R.raizGit, 'M: trabajo de otra spec', dia(12));
  if (hasta === 'M') return R;
  return conE(R, R.M);
}
// El cierre: la spec en hecho y el ledger con el GREEN.
export function cierra(R) {
  Object.assign(R, escribeSpec(R, { estado: 'hecho' }));
  ledgerR(R);
}
export function conE(R, sha) {
  R.filaE = filaR('CA-3', sha);
  ledgerR(R, { evidencia: [R.filaE] });
  R.E = commit(R.raizGit, 'E: evidencia de CA-3', dia(14));
  return R;
}

// --- La ronda y lo que dice ---

export function ronda(R, { cwd = R.raiz, ruta = R.spec, env = {} } = {}) {
  const r = spawnSync(process.execPath, [RONDA, ruta], { cwd, encoding: 'utf8', env: { ...process.env, ...env } });
  return { code: r.status, out: r.stdout + r.stderr };
}
// La lista de CA a juzgar de la salida: { CA: n filas }.
export const juzgar = (out) => Object.fromEntries([...out.matchAll(/^ - (CA-\d+): (\d+) fila/gm)].map((m) => [m[1], Number(m[2])]));
// El P que nombra la salida de una ronda admisible, acotada o tardía.
export const pDe = (out) => out.match(/PARCIAL registrado en ([^)]*)\)/)?.[1] ?? out.match(/desde P \(([^)]*)\)/)?.[1];
export function admisible(r, { p, filas } = {}) {
  assert.equal(r.code, 0, r.out);
  if (p) assert.equal(pDe(r.out), p, r.out);
  if (filas) assert.deepEqual(juzgar(r.out), filas, r.out);
}
// No admisible, con exactamente `n` motivos y todos los textos dados.
export function noAdmisible(r, n, ...nombra) {
  assert.notEqual(r.code, 0, r.out);
  for (const que of nombra) {
    if (que instanceof RegExp) assert.match(r.out, que); else assert.ok(r.out.includes(que), `no nombra «${que}»:\n${r.out}`);
  }
  assert.match(r.out, /NO admisible/);
  assert.equal(r.out.split('\n').filter((l) => l.startsWith(' - ')).length, n, r.out);
}
// (a) de A y (a) de R: lo que da la ronda con el repo tal cual.
export const esA = (R, r) => admisible(r, { p: R.P, filas: { 'CA-2': 1 } });
export const esR = (R, r) => admisible(r, { p: R.G, filas: { 'CA-3': 1, 'CA-4': 0 } });

// Huella del árbol y de `.git` (índice y refs incluidos): el script no escribe nada.
export function huella(raizGit) {
  const h = crypto.createHash('sha256');
  const ver = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      const f = path.join(d, e.name);
      if (e.isDirectory()) ver(f); else h.update(f).update(fs.readFileSync(f));
    }
  };
  ver(raizGit);
  return h.digest('hex');
}
