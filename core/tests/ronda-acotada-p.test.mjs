import fs from 'node:fs';
import {
  enLasDos, repoA, ledgerA, filaA, RESUMEN_X, MATRIZ_P, commit, dia, rama, cambiaA, fusiona, ronda, admisible, noAdmisible,
} from './_rondas-fixtures.mjs';

// SPEC-040 CA-1: P de la ronda acotada no depende de las fechas de los commits ni
// del orden de los merges. P es el commit, entre los que descienden de H, que trae
// el PARCIAL vigente sin que lo traiga ninguno de sus antepasados.
const NO_EXISTE = 'abcdef1234567';
const ORDENES = [['x', 'y'], ['y', 'x']];

// Desde P, X (cambia el Resumen del ledger, día 22) e Y (una fila de CA-2 con
// `commit`), en dos ramas fusionadas en el orden dado. P es del día 20.
function dosRamas(sub, orden, { fechaY, commitY }) {
  const R = repoA(sub, { hasta: 'P' });
  rama(R, 'x', R.P);
  ledgerA(R, { antes: RESUMEN_X });
  commit(R.raizGit, 'X: Resumen', dia(22));
  rama(R, 'y', R.P);
  ledgerA(R, { evidencia: [filaA(commitY ?? R.H)] });
  R.Y = commit(R.raizGit, 'Y: evidencia de CA-2', fechaY);
  cambiaA(R, 'main');
  orden.forEach((r, i) => fusiona(R, r, dia(25 + i)));
  return R;
}

for (const orden of ORDENES) {
  const en = `fusionadas ${orden.join(' y después ')}`;
  enLasDos(`CA-1 (a): Y, con un Commit que no existe, fechado antes que P; ${en}: no admisible y lo nombra`, (sub) => {
    const R = dosRamas(sub, orden, { fechaY: dia(1), commitY: NO_EXISTE });
    noAdmisible(ronda(R), 1, /CA-2: el Commit 'abcdef1234567' no existe/);
  });
  enLasDos(`CA-1 (b): (a) con Y fechado después de P; ${en}: no admisible, con el mismo motivo`, (sub) => {
    const R = dosRamas(sub, orden, { fechaY: dia(21), commitY: NO_EXISTE });
    noAdmisible(ronda(R), 1, /CA-2: el Commit 'abcdef1234567' no existe/);
  });
  enLasDos(`CA-1 (c): (a) con Commit H en la fila de Y; ${en}: admisible; nombra P y lista CA-2 con 1 fila nueva`, (sub) => {
    const R = dosRamas(sub, orden, { fechaY: dia(1) });
    admisible(ronda(R), { p: R.P, filas: { 'CA-2': 1 } });
  });
}

// Dos ramas desde H traen por separado el mismo PARCIAL (P1 y P2) y se fusionan;
// después, E. `antiguo`: cuál de los dos tiene la fecha más antigua. `matriz2`: la
// matriz de P2; el ledger fusionado es el de P1.
function paralelos(sub, antiguo, { matriz2 = MATRIZ_P } = {}) {
  const R = repoA(sub, { hasta: 'H' });
  for (const [nombre, matriz] of [['P1', MATRIZ_P], ['P2', matriz2]]) {
    rama(R, nombre.toLowerCase(), R.H);
    ledgerA(R, { matriz });
    R[nombre] = commit(R.raizGit, `${nombre}: PARCIAL`, dia(nombre === antiguo ? 18 : 20));
  }
  cambiaA(R, 'p1');
  fusiona(R, 'p2', dia(22), '-s', 'ours');
  ledgerA(R, { evidencia: [filaA(R.H)] });
  commit(R.raizGit, 'E: evidencia de CA-2', dia(24));
  return R;
}

for (const antiguo of ['P1', 'P2']) {
  enLasDos(`CA-1 (d): dos commits paralelos traen el mismo PARCIAL con el mismo ledger, el más antiguo ${antiguo}: admisible; nombra los dos, por orden de SHA`, (sub) => {
    const R = paralelos(sub, antiguo);
    admisible(ronda(R), { p: [R.P1, R.P2].sort().join(', '), filas: { 'CA-2': 1 } });
  });
  enLasDos(`CA-1 (e): (d) y la fila de CA-1 distinta en uno, el más antiguo ${antiguo}: no admisible y nombra CA-1`, (sub) => {
    const R = paralelos(sub, antiguo, { matriz2: { ...MATRIZ_P, 'CA-1': '✅ [desviación]' } });
    noAdmisible(ronda(R), 1, /la fila de CA-1 no estaba en ⏳ y cambió/);
  });
}

// --- Casos de la misma familia que no están en la tabla (CA-1, Then 2) ---

enLasDos('CA-1.2: un commit quita el PARCIAL y otro lo restaura cambiando la fila de CA-1: P sigue siendo el primero y no es admisible', (sub) => {
  const R = repoA(sub);
  const texto = fs.readFileSync(R.ledger, 'utf8');
  fs.writeFileSync(R.ledger, texto.replace(/^\*\*PARCIAL.*$/m, ''));
  commit(R.raizGit, 'quita el PARCIAL', dia(25));
  fs.writeFileSync(R.ledger, texto);
  commit(R.raizGit, 'lo restaura', dia(26));
  admisible(ronda(R), { p: R.P, filas: { 'CA-2': 1 } });
  ledgerA(R, { matriz: { ...MATRIZ_P, 'CA-1': '✅ [desviación]' }, evidencia: [filaA(R.H)] });
  commit(R.raizGit, 'cambia CA-1', dia(27));
  noAdmisible(ronda(R), 1, /la fila de CA-1 no estaba en ⏳ y cambió/);
});

enLasDos('CA-1.2: el primero que trae el PARCIAL no desciende de H: no es P, ni lo es el merge que lo recibe, y no es admisible', (sub) => {
  // Desde la raíz del repo, una rama que no contiene H trae el PARCIAL que nombra H y una fila.
  const R = repoA(sub, { hasta: 'H' });
  escribeHueco(R);
  const H2 = commit(R.raizGit, 'H de verdad', dia(12));
  rama(R, 'vieja', R.H);
  R.H = H2;
  ledgerA(R);
  commit(R.raizGit, 'PARCIAL fuera de H', dia(13));
  ledgerA(R, { evidencia: [filaA('abcdef1234567')] });
  commit(R.raizGit, 'fila con un Commit que no existe', dia(14));
  cambiaA(R, 'main');
  fusiona(R, 'vieja', dia(15));
  noAdmisible(ronda(R), 1, /ningún commit desde .* trae como vigente el veredicto PARCIAL/);
});
// Un cambio en la frontera (el _qa de la spec), para tener un commit más.
function escribeHueco(R) {
  fs.mkdirSync(`${R.docs}/_qa/SPEC-001`, { recursive: true });
  fs.writeFileSync(`${R.docs}/_qa/SPEC-001/a.txt`, 'x\n');
}
