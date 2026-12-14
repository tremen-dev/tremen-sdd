// Fixtures de la barrera de ADR-015 en los CLI del núcleo (SPEC-024 CA-6,
// SPEC-033 CA-5). No es un test: no lo recoge el glob *.test.mjs.
//
// CLI_NUCLEO es la lista de los CLI de core/scripts/ que cli-sdd-guard lanza sin
// .sdd.json, con los argumentos de cada uno (`docs` es el directorio de docs del
// proyecto temporal). clisDelNucleo los autodescubre (ADR-011 §1): un fichero
// core/scripts/*.mjs es un CLI si empieza por el shebang de node.
import fs from 'node:fs';
import path from 'node:path';

export const CLI_NUCLEO = Object.freeze({
  'scaffold.mjs': (docs) => ['epica', 'Mi Epica', '--dir', docs],
  'tablero.mjs': (docs) => ['--dir', docs],
  'valida.mjs': (docs) => ['--dir', docs],
  'estado.mjs': (docs) => [path.join(docs, 'SPEC-001.md'), 'en-progreso'],
  'informe-qa.mjs': (docs) => [path.join(docs, 'SPEC-001.ledger.md')],
  'ronda-acotada.mjs': (docs) => [path.join(docs, 'SPEC-001.md')],
});

const SHEBANG = /^#!\/usr\/bin\/env node\r?\n/;

// Los core/scripts/*.mjs ejecutables de `coreDir`, ordenados.
export function clisDelNucleo(coreDir) {
  const dir = path.join(coreDir, 'scripts');
  return fs.readdirSync(dir).filter((f) => f.endsWith('.mjs') && SHEBANG.test(fs.readFileSync(path.join(dir, f), 'utf8'))).sort();
}

// Los CLI de `coreDir` que no están en `cubiertos` (nombres de fichero).
export function clisSinCobertura(coreDir, cubiertos) {
  const lista = new Set(cubiertos);
  return clisDelNucleo(coreDir).filter((f) => !lista.has(f));
}
