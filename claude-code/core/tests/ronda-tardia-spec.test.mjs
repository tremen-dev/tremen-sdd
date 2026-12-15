import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {
  enLasDos, repoR, ledgerR, cierra, git, commit, dia, desdeGit, SPEC_REL, ronda, esR, admisible, noAdmisible, huella,
} from './_rondas-fixtures.mjs';

// SPEC-040 CA-3: la ronda tardía exige la misma spec en P, en HEAD y en el árbol de
// trabajo (ADR-023 §3, punto 3), sin fiarse del índice de git.

const specRel = (R) => desdeGit(R, SPEC_REL);
const cambio = (R, p = R.G) => `la spec ${specRel(R)} cambió desde P (${p})`;
const NOTA = '\nNota.\n';

enLasDos('CA-3 (a): R tal cual: admisible; lista CA-3 con su fila y CA-4 sin filas', (sub) => {
  const R = repoR(sub);
  esR(R, ronda(R));
});

for (const [caso, enIndice] of [['sin commitear', false], ['solo en el índice', true]]) {
  enLasDos(`CA-3 (b): un commit cambia la spec y el árbol la devuelve a la de P, ${caso}: no admisible, la spec cambió desde P`, (sub) => {
    const R = repoR(sub);
    const original = fs.readFileSync(R.spec);
    fs.appendFileSync(R.spec, NOTA);
    commit(R.raizGit, 'cambia la spec', dia(16));
    fs.writeFileSync(R.spec, original);
    if (enIndice) git(R.raizGit, ['add', '-A']);
    noAdmisible(ronda(R), 1, cambio(R));
  });
}

for (const [caso, marca] of [['(c)', 'skip-worktree'], ['(d)', 'assume-unchanged']]) {
  enLasDos(`CA-3 ${caso}: la spec marcada \`${marca}\` y cambiada en el árbol: no admisible, la spec cambió desde P`, (sub) => {
    const R = repoR(sub);
    git(R.raizGit, ['update-index', `--${marca}`, specRel(R)]);
    fs.appendFileSync(R.spec, NOTA);
    assert.equal(git(R.raizGit, ['status', '--porcelain']), '', 'git no ve el cambio');
    noAdmisible(ronda(R), 1, cambio(R));
  });
  enLasDos(`CA-3 (f): la spec marcada \`${marca}\`, sin cambiar: admisible`, (sub) => {
    const R = repoR(sub);
    git(R.raizGit, ['update-index', `--${marca}`, specRel(R)]);
    esR(R, ronda(R));
  });
}

// La spec fuera de git desde el principio: ni H ni G la incluyen.
const sinSpecEnGit = (R) => fs.appendFileSync(path.join(R.raizGit, '.git', 'info', 'exclude'), 'SPEC-001-x.md\n');
const DESCARTADOS = { estados: { 'CA-3': 'n-a', 'CA-4': 'n-a' } };

enLasDos('CA-3 (e): G no incluye la spec, y CA-3 y CA-4 pasan a n-a sin filas nuevas: no admisible, la spec no está en P', (sub) => {
  const R = repoR(sub, { hasta: 'M', previo: sinSpecEnGit });
  ledgerR(R, DESCARTADOS);
  noAdmisible(ronda(R), 1, `la spec ${specRel(R)} no está en P (${R.G})`);
});

enLasDos('CA-3 (g): un commit cambia la spec y otro la devuelve a la de P: admisible', (sub) => {
  const R = repoR(sub);
  const original = fs.readFileSync(R.spec);
  fs.appendFileSync(R.spec, NOTA);
  commit(R.raizGit, 'cambia la spec', dia(16));
  fs.writeFileSync(R.spec, original);
  commit(R.raizGit, 'la devuelve', dia(17));
  esR(R, ronda(R));
});

// --- Casos de la misma familia que no están en la tabla ---

enLasDos('CA-3 (e): la spec entra en git después del cierre: sigue sin estar en P y no es admisible', (sub) => {
  const R = repoR(sub, { hasta: 'M', previo: sinSpecEnGit });
  git(R.raizGit, ['add', '-f', specRel(R)]);
  commit(R.raizGit, 'añade la spec', dia(13));
  ledgerR(R, DESCARTADOS);
  noAdmisible(ronda(R), 1, `la spec ${specRel(R)} no está en P (${R.G})`);
});

enLasDos('CA-3.2: un commit saca la spec de git y el árbol la conserva: no admisible, la spec cambió desde P', (sub) => {
  const R = repoR(sub);
  git(R.raizGit, ['rm', '-q', '--cached', specRel(R)]);
  sinSpecEnGit(R);
  commit(R.raizGit, 'saca la spec de git', dia(16));
  noAdmisible(ronda(R), 1, cambio(R));
});

enLasDos('CA-3.2: la spec cambiada en el árbol con el mismo tamaño y la misma fecha (git status no lo ve): no admisible', (sub) => {
  const R = repoR(sub);
  const ayer = new Date(Date.now() - 86400e3);
  fs.utimesSync(R.spec, ayer, ayer);
  git(R.raizGit, ['update-index', '--refresh']);
  const texto = fs.readFileSync(R.spec, 'utf8');
  fs.writeFileSync(R.spec, texto.replace('devuelve 0', 'devuelve 9'));
  fs.utimesSync(R.spec, ayer, ayer);
  noAdmisible(ronda(R), 1, cambio(R));
});

enLasDos('CA-3.2: la spec cambia solo en el fin de línea, sin conversión configurada: no admisible', (sub) => {
  const R = repoR(sub);
  fs.writeFileSync(R.spec, fs.readFileSync(R.spec, 'utf8').replaceAll('\n', '\r\n'));
  noAdmisible(ronda(R, { env: configEnv('core.autocrlf', 'false') }), 1, cambio(R));
});

enLasDos('CA-3.2: el bit de ejecución de la spec no es contenido: admisible, en P o cambiado después', (sub) => {
  const R = repoR(sub, { hasta: 'H' });
  cierra(R);
  git(R.raizGit, ['add', '-A']);
  git(R.raizGit, ['update-index', '--chmod=+x', specRel(R)]);
  git(R.raizGit, ['commit', '-q', '-m', 'G'], { fecha: dia(10) });
  R.G = git(R.raizGit, ['rev-parse', 'HEAD']);
  admisible(ronda(R), { p: R.G, filas: { 'CA-3': 0, 'CA-4': 0 } });
  git(R.raizGit, ['update-index', '--chmod=-x', specRel(R)]);
  git(R.raizGit, ['commit', '-q', '-m', 'chmod'], { fecha: dia(11) });
  admisible(ronda(R), { p: R.G, filas: { 'CA-3': 0, 'CA-4': 0 } });
});

function configEnv(clave, valor) {
  return { GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: clave, GIT_CONFIG_VALUE_0: valor };
}

enLasDos('CA-3 (a): con `diff.autoRefreshIndex=false` la spec sin cambios sigue siendo la de P: admisible', (sub) => {
  const R = repoR(sub);
  esR(R, ronda(R, { env: configEnv('diff.autoRefreshIndex', 'false') }));
});

// Borra un objeto suelto del repo: git ya no lo puede leer.
const borraObjeto = (R, sha) => fs.rmSync(path.join(R.raizGit, '.git', 'objects', sha.slice(0, 2), sha.slice(2)), { force: true });

enLasDos('CA-3.3: si git no puede leer la spec de P, la ronda no es admisible y lo dice', (sub) => {
  const R = repoR(sub, { hasta: 'M' }); // sin filas nuevas: el único motivo es la comparación
  borraObjeto(R, git(R.raizGit, ['rev-parse', `${R.G}:${specRel(R)}`]));
  noAdmisible(ronda(R), 1, `git no ha podido comparar la spec ${specRel(R)} con la de P (${R.G})`);
});

enLasDos('CA-3 y SPEC-038 CA-1.3: si git no puede leer el ledger de P, no toma como P un commit posterior: no admisible', (sub) => {
  const R = repoR(sub);
  borraObjeto(R, git(R.raizGit, ['rev-parse', `${R.G}:${specRel(R).replace(/\.md$/, '.ledger.md')}`]));
  noAdmisible(ronda(R), 1, /git no ha podido leer/, R.G);
});

enLasDos('CA-3: el script no escribe nada, admisible o no: el árbol y `.git` quedan igual byte a byte', (sub) => {
  const R = repoR(sub);
  let antes = huella(R.raizGit);
  esR(R, ronda(R));
  assert.equal(huella(R.raizGit), antes);
  fs.appendFileSync(R.spec, NOTA);
  antes = huella(R.raizGit);
  noAdmisible(ronda(R), 1);
  assert.equal(huella(R.raizGit), antes);
});
