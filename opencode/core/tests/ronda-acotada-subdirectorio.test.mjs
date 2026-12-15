import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { RONDA, escribe } from './_evidencia-fixtures.mjs';
import {
  enLasDos, repoA, ledgerA, filaA, git, commit, dia, rama, cambiaA, desdeGit, escribeX, X_REL, SPEC_REL, ronda, esA, noAdmisible, huella,
} from './_rondas-fixtures.mjs';

// SPEC-040 CA-2: la ronda acotada funciona con el proyecto en un subdirectorio del
// repo git y se cierra si git no puede comparar.

enLasDos('CA-2 (a): A tal cual: admisible; nombra P y lista CA-2 con su fila', (sub) => {
  const R = repoA(sub);
  const r = ronda(R);
  esA(R, r);
  assert.ok(r.out.includes(filaA(R.H)), r.out);
});

enLasDos('CA-2 (a): desde la raíz del repo git y con la ruta relativa: admisible', (sub) => {
  const R = repoA(sub);
  esA(R, ronda(R, { cwd: R.raizGit }));
  esA(R, ronda(R, { cwd: R.raizGit, ruta: path.relative(R.raizGit, R.spec) }));
  esA(R, ronda(R, { ruta: path.relative(R.raiz, R.spec) }));
});

for (const [caso, guarda] of [
  ['commiteado', (R) => commit(R.raizGit, 'código', dia(26))],
  ['sin commitear', () => {}],
  ['solo en el índice', (R) => git(R.raizGit, ['add', '-A'])],
]) {
  enLasDos(`CA-2 (b): un cambio de core/lib/x.mjs ${caso}: no admisible; lo nombra con la ruta desde la raíz de git y es el único motivo`, (sub) => {
    const R = repoA(sub);
    escribeX(R, 2);
    guarda(R);
    noAdmisible(ronda(R), 1, ` - ${desdeGit(R, X_REL)} cambió desde el commit verificado`);
  });
}

enLasDos('CA-2 (c): un PNG en docs/_qa/SPEC-001/ y una línea en el registro declarado, commiteados: admisible', (sub) => {
  const REGISTRO = 'docs/manuales/registro.md';
  const R = repoA(sub, { sdd: { registroManuales: REGISTRO }, previo: (x) => escribe(x.raiz, REGISTRO, '# Registro\n') });
  escribe(R.raiz, 'docs/_qa/SPEC-001/ca-2.png', 'PNG');
  fs.appendFileSync(path.join(R.raiz, REGISTRO), '- SPEC-001 CA-2\n');
  commit(R.raizGit, 'captura y registro', dia(26));
  esA(R, ronda(R));
});

const corrompeIndice = (R) => fs.writeFileSync(path.join(R.raizGit, '.git', 'index'), 'no es un índice');
for (const conCambio of [true, false]) {
  enLasDos(`CA-2 (d): el índice de git corrupto, ${conCambio ? 'con' : 'sin'} un cambio de código sin commitear: no admisible; git no ha podido comparar`, (sub) => {
    const R = repoA(sub);
    if (conCambio) escribeX(R, 2);
    corrompeIndice(R);
    noAdmisible(ronda(R), 1, /git no ha podido comparar HEAD con los cambios sin commitear/);
  });
}

// W, en otra rama, con otro código; la fila nueva de CA-2 lleva su Commit.
function conW(sub) {
  const R = repoA(sub, { hasta: 'P' });
  rama(R, 'otra', R.H);
  escribeX(R, 3);
  R.W = commit(R.raizGit, 'W: otro código', dia(21));
  R.arbolW = git(R.raizGit, ['rev-parse', `${R.W}^{tree}`]);
  cambiaA(R, 'main');
  ledgerA(R, { evidencia: [filaA(R.W)] });
  commit(R.raizGit, 'E: evidencia sobre W', dia(24));
  return R;
}
// Borra un objeto suelto del repo: git ya no lo puede leer.
const borraObjeto = (R, sha) => fs.rmSync(path.join(R.raizGit, '.git', 'objects', sha.slice(0, 2), sha.slice(2)), { force: true });

enLasDos('CA-2 (e): la fila nueva lleva el Commit W y falta el árbol de W: no admisible; git no ha podido comparar y nombra W', (sub) => {
  const R = conW(sub);
  noAdmisible(ronda(R), 1, /otro código/, R.W);
  borraObjeto(R, R.arbolW);
  noAdmisible(ronda(R), 1, /git no ha podido comparar/, `CA-2: git no ha podido comparar el Commit ${R.W}`);
});

test('CA-2 (f): el proyecto en `mi añadido [ab]/`, con otro en `mi añadido a/` que cambia su ledger antes de H: admisible', () => {
  const vecino = (R) => {
    const otro = { ...R, raiz: path.join(R.raizGit, 'mi añadido a') };
    otro.ledger = path.join(otro.raiz, path.relative(R.raiz, R.ledger));
    for (const f of ['.sdd.json', path.relative(R.raiz, R.spec)]) escribe(otro.raiz, f, fs.readFileSync(path.join(R.raiz, f), 'utf8'));
    for (const [i, H] of [[0, '1a2b3c4'], [1, '2b3c4d5']]) {
      otro.H = H;
      ledgerA(otro, { evidencia: [filaA(H)] });
      commit(R.raizGit, `el vecino cambia su ledger (${i})`, dia(5 + i));
    }
  };
  const R = repoA('mi añadido [ab]', { previo: vecino });
  esA(R, ronda(R));
});

test('CA-2 (g): el proyecto en `:app/`: admisible', { skip: process.platform === 'win32' && 'Windows no admite `:` en un nombre' }, () => {
  const R = repoA(':app');
  esA(R, ronda(R));
});

const sinMayusculas = fs.existsSync(RONDA.toUpperCase()) && fs.existsSync(RONDA.toLowerCase());
for (const sub of ['', 'app']) {
  test(`CA-2 (h): la ruta de la spec escrita con otras mayúsculas: admisible [proyecto en ${sub ? `${sub}/` : 'la raíz'}]`, { skip: !sinMayusculas && 'el sistema de ficheros distingue mayúsculas' }, () => {
    const R = repoA(sub);
    esA(R, ronda(R, { ruta: path.join(R.raizGit, sub.toUpperCase(), 'Docs', 'Epicas', 'epic-001-X', 'SPEC-001-x.md') }));
    esA(R, ronda(R, { ruta: path.join(R.raizGit, sub, 'docs', 'epicas', 'EPIC-001-x', 'spec-001-X.MD') }));
  });
}

for (const x of ['GLOB', 'NOGLOB', 'ICASE', 'LITERAL']) {
  enLasDos(`CA-2 (i): con GIT_${x}_PATHSPECS=1 en el entorno: admisible`, (sub) => {
    const R = repoA(sub);
    esA(R, ronda(R, { env: { [`GIT_${x}_PATHSPECS`]: '1' } }));
  });
}

// --- CA-2, Then 2 y 3 ---

enLasDos('CA-2.2: si git no puede comparar H con HEAD, no es admisible y nombra H', (sub) => {
  // Falta un subárbol de H que HEAD ya no tiene: git recorre la historia del ledger
  // sin leerlo, pero no puede comparar los dos árboles.
  const R = repoA(sub);
  const arbol = git(R.raizGit, ['rev-parse', `${R.H}:${desdeGit(R, 'core')}`]);
  escribeX(R, 2);
  commit(R.raizGit, 'código', dia(26));
  borraObjeto(R, arbol);
  noAdmisible(ronda(R), 1, `git no ha podido comparar el commit verificado ${R.H} con HEAD`);
});

enLasDos('CA-2.3: el script no escribe nada, admisible o no: el árbol, la spec, el ledger y `.git` quedan igual byte a byte', (sub) => {
  const R = repoA(sub);
  let antes = huella(R.raizGit);
  esA(R, ronda(R));
  assert.equal(huella(R.raizGit), antes);
  escribeX(R, 2);
  antes = huella(R.raizGit);
  noAdmisible(ronda(R), 1);
  assert.equal(huella(R.raizGit), antes);
});

// --- Casos de la misma familia que no están en la tabla ---

enLasDos('CA-2 (b): un cambio en la propia spec: no admisible y la nombra', (sub) => {
  const R = repoA(sub);
  fs.appendFileSync(R.spec, ' ');
  noAdmisible(ronda(R), 1, ` - ${desdeGit(R, SPEC_REL)} cambió desde el commit verificado`);
});

test('CA-2 (b): con el proyecto en app/, un cambio fuera de app/, o en el `docs/` de la raíz de git, cuenta', () => {
  const R = repoA('app', { previo: (x) => escribe(x.raizGit, 'docs/_qa/SPEC-001/a.txt', 'x\n') });
  escribe(R.raizGit, 'docs/_qa/SPEC-001/a.txt', 'y\n');
  noAdmisible(ronda(R), 1, / - docs\/_qa\/SPEC-001\/a\.txt cambió/);
});

enLasDos('CA-2 (a): un fichero tocado sin cambiar su contenido no cuenta, tampoco con `diff.autoRefreshIndex=false`', (sub) => {
  const R = repoA(sub);
  const env = { GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: 'diff.autoRefreshIndex', GIT_CONFIG_VALUE_0: 'false' };
  fs.utimesSync(path.join(R.raiz, X_REL), new Date(), new Date(Date.now() - 3600e3));
  esA(R, ronda(R));
  esA(R, ronda(R, { env }));
});

enLasDos('CA-1.2 y CA-2.2: si git no puede leer el ledger de P, no toma como P un commit posterior: no es admisible y nombra el commit', (sub) => {
  const R = repoA(sub, { hasta: 'P' });
  ledgerA(R, { evidencia: [filaA('abcdef1234567')] });
  commit(R.raizGit, 'E con un Commit que no existe', dia(24));
  borraObjeto(R, git(R.raizGit, ['rev-parse', `${R.P}:${desdeGit(R, SPEC_REL).replace(/\.md$/, '.ledger.md')}`]));
  noAdmisible(ronda(R), 1, /git no ha podido leer/, R.P);
});

enLasDos('CA-2.2: con un fichero llamado HEAD en la raíz de git, `git diff` sigue comparando con el commit: admisible, y un cambio de código cuenta', (sub) => {
  const R = repoA(sub, { previo: (x) => escribe(x.raizGit, 'HEAD', 'x\n') });
  esA(R, ronda(R));
  escribeX(R, 2);
  noAdmisible(ronda(R), 1, ` - ${desdeGit(R, X_REL)} cambió desde el commit verificado`);
});
