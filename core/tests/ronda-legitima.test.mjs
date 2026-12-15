import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { RONDA } from './_evidencia-fixtures.mjs';
import {
  enLasDos, repoA, repoR, ledgerA, ledgerR, filaA, filaR, cierra, conE, enCopia, nuevoDir, git, commit, dia, rama, cambiaA, fusiona, escribeX, desdeGit, SPEC_REL,
  ronda, esA, esR, admisible, noAdmisible,
} from './_rondas-fixtures.mjs';

// SPEC-040 CA-4: las rondas legítimas se siguen admitiendo en las dos rondas, con
// los repos A (acotada) y R (tardía).
const RONDAS = [['A', repoA, esA], ['R', repoR, esR]];

// Un clon de R con `core.autocrlf` dado, guardado en la configuración del clon.
function clon(R, autocrlf) {
  const destino = nuevoDir();
  git(path.dirname(destino), ['clone', '-q', '-c', `core.autocrlf=${autocrlf}`, R.raizGit, destino], { autocrlf: null });
  return enCopia(R, destino);
}
const tieneCRLF = (f) => /\r\n/.test(fs.readFileSync(f, 'utf8')) && !/[^\r]\n/.test(fs.readFileSync(f, 'utf8'));
function clonCRLF(R) {
  const C = clon(R, 'true');
  for (const f of [C.spec, C.ledger]) assert.ok(tieneCRLF(f), `${f} tiene que estar en CRLF`);
  return C;
}

for (const [repo, crea, esElDeSiempre] of RONDAS) {
  enLasDos(`CA-4 (a), repo ${repo}: un clon con core.autocrlf=true, con la spec y el ledger en CRLF: admisible`, (sub) => {
    const C = clonCRLF(crea(sub));
    esElDeSiempre(C, ronda(C));
  });

  enLasDos(`CA-4 (b), repo ${repo}: un clon con core.autocrlf=input: admisible`, (sub) => {
    const C = clon(crea(sub), 'input');
    esElDeSiempre(C, ronda(C));
  });

  enLasDos(`CA-4 (c), repo ${repo}: un worktree enlazado, en otra rama: admisible`, (sub) => {
    const R = crea(sub);
    const destino = nuevoDir();
    git(R.raizGit, ['worktree', 'add', '-q', '-b', 'otra', destino]);
    const C = enCopia(R, destino);
    esElDeSiempre(C, ronda(C));
  });

  enLasDos(`CA-4 (f), repo ${repo}: (a), y la spec cambia en un byte que no es de fin de línea: no admisible y la nombra`, (sub) => {
    const C = clonCRLF(crea(sub));
    fs.writeFileSync(C.spec, fs.readFileSync(C.spec, 'utf8').replace('Automático', 'Automátic0'));
    assert.ok(tieneCRLF(C.spec));
    noAdmisible(ronda(C), 1, `${desdeGit(C, SPEC_REL)} cambió desde`);
  });
}

enLasDos('CA-4 (d), repo R: H y G en un único commit (squash): admisible; P es ese commit', (sub) => {
  const R = repoR(sub, { squash: true });
  esR(R, ronda(R));
});

enLasDos('CA-4 (e), repo R: el cierre en su rama y su squash en la rama por defecto, y después se fusiona la rama: admisible; P son los dos', (sub) => {
  const R = repoR(sub, { hasta: 'H' });
  rama(R, 'ft', R.H);
  cierra(R);
  R.G = commit(R.raizGit, 'G: cierre en su rama', dia(10));
  cambiaA(R, 'main');
  cierra(R);
  R.S = commit(R.raizGit, 'S: squash', dia(11));
  escribeX(R, 2);
  R.M = commit(R.raizGit, 'M: trabajo de otra spec', dia(12));
  fusiona(R, 'ft', dia(13));
  conE(R, R.M);
  admisible(ronda(R), { p: [R.G, R.S].sort().join(', '), filas: { 'CA-3': 1, 'CA-4': 0 } });
});

// --- Casos de la misma familia que no están en la tabla ---

for (const [repo, crea, esElDeSiempre] of RONDAS) {
  for (const autocrlf of ['true', 'input']) {
    // Con la spec ya en CRLF en git, git no la convierte al commitearla.
    enLasDos(`CA-4, repo ${repo}: la spec commiteada en CRLF y un clon con core.autocrlf=${autocrlf}: admisible; un byte cambiado, no`, (sub) => {
      const C = clon(crea(sub, { enCRLF: true }), autocrlf);
      assert.ok(tieneCRLF(C.spec));
      esElDeSiempre(C, ronda(C));
      fs.writeFileSync(C.spec, fs.readFileSync(C.spec, 'utf8').replace('Automático', 'Automátic0'));
      noAdmisible(ronda(C), 1, `${desdeGit(C, SPEC_REL)} cambió desde`);
    });
  }

  enLasDos(`CA-4, repo ${repo}: en un clon en CRLF, la fila de evidencia nueva sin commitear: admisible`, (sub) => {
    const R = crea(sub, { hasta: repo === 'A' ? 'P' : 'M' });
    const C = clonCRLF(R);
    if (repo === 'A') ledgerA(C, { evidencia: [filaA(C.H)] });
    else ledgerR(C, { evidencia: [filaR('CA-3', R.M)] });
    fs.writeFileSync(C.ledger, fs.readFileSync(C.ledger, 'utf8').replaceAll('\n', '\r\n'));
    esElDeSiempre(C, ronda(C));
  });

  enLasDos(`CA-4, repo ${repo}: HEAD suelto (detached): admisible`, (sub) => {
    const R = crea(sub);
    git(R.raizGit, ['checkout', '-q', '--detach']);
    esElDeSiempre(R, ronda(R));
  });
}

// En un sistema de ficheros que no distingue mayúsculas, una carpeta del disco puede
// tener otras que las de git. Con la ruta escrita como la tiene git, la ronda vale.
const sinMayusculas = fs.existsSync(RONDA.toUpperCase()) && fs.existsSync(RONDA.toLowerCase());
for (const [repo, crea, esElDeSiempre] of RONDAS) {
  for (const sub of ['', 'app']) {
    test(`CA-4, repo ${repo}: la carpeta es Docs/ en el disco y docs/ en git: admisible [proyecto en ${sub ? `${sub}/` : 'la raíz'}]`, { skip: !sinMayusculas && 'el sistema de ficheros distingue mayúsculas' }, () => {
      const R = crea(sub);
      fs.renameSync(R.docs, path.join(R.raiz, 'otro'));
      fs.renameSync(path.join(R.raiz, 'otro'), path.join(R.raiz, 'Docs'));
      esElDeSiempre(R, ronda(R));
    });
  }
}
