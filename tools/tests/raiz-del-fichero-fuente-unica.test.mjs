import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { REPO_ROOT, importSpecifiers } from '../checks/_util.mjs';

// SPEC-034 CA-7 (ADR-022 §2, RN-02): la raíz de los gates L1 sale de UNA función
// del núcleo (raizSddDelFichero, CA-1). Cada hook y plugin que decide con
// .sdd.json la importa de core/lib/ directamente o a través del _comun.mjs de su
// adaptador; ninguno pregunta a git por la raíz ni tiene su propia búsqueda.
const FUNCION = 'raizSddDelFichero';
const MODULO = 'core/lib/entrypoint.mjs';

const PIEZAS = [
  ['claude-code', 'hooks'], ['kimi-code', 'hooks'], ['antigravity', 'hooks'], ['opencode', 'plugins'],
];

// Hooks y plugins de un adaptador (los .mjs que no son el _comun.mjs).
const entradas = (dir) => fs.readdirSync(dir).filter((n) => n.endsWith('.mjs') && !n.startsWith('_')).sort();

// Código sin comentarios, para que una mención en prosa no cuente como código.
const sinComentarios = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

// Nombres importados de `spec` en `src`: import { a, b as c } from 'spec'.
function importa(src, spec) {
  const re = /import\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"]/g;
  return [...src.matchAll(re)].filter((m) => m[2] === spec).flatMap((m) => m[1].split(',').map((s) => s.trim().split(/\s+as\s+/)[0]));
}

for (const [h, sub] of PIEZAS) {
  const dir = path.join(REPO_ROOT, 'adapters', h, sub);
  const comun = fs.readFileSync(path.join(dir, '_comun.mjs'), 'utf8');

  test(`SPEC-034 CA-7.1 [${h}]: el _comun.mjs importa ${FUNCION} de ${MODULO} y lo reexporta`, () => {
    assert.ok(importa(comun, `../${MODULO}`).includes(FUNCION), `importa ${FUNCION} de ../${MODULO}`);
    assert.match(comun, new RegExp(`export\\s*\\{[^}]*\\b${FUNCION}\\b[^}]*\\}`), `reexporta ${FUNCION}`);
  });

  for (const n of entradas(dir)) {
    test(`SPEC-034 CA-7.1 [${h}/${n}]: obtiene la raíz con ${FUNCION}, del núcleo o vía _comun.mjs`, () => {
      const src = fs.readFileSync(path.join(dir, n), 'utf8');
      const codigo = sinComentarios(src);
      assert.match(codigo, /\breadConfig\(/, 'decide con .sdd.json (lector único)');
      const viaComun = importa(src, './_comun.mjs').includes(FUNCION);
      const directo = importa(src, `../${MODULO}`).includes(FUNCION);
      assert.ok(viaComun || directo, `importa ${FUNCION} de ./_comun.mjs o de ../${MODULO}`);
      assert.match(codigo, new RegExp(`\\b${FUNCION}\\(`), `llama a ${FUNCION}`);
      // readConfig se llama solo con la raíz resuelta, nunca con la sesión.
      for (const [, arg] of codigo.matchAll(/\breadConfig\(([^)]*)\)/g)) assert.equal(arg.trim(), 'raiz', `readConfig(${arg})`);
    });
  }

  test(`SPEC-034 CA-7.2 [${h}]: ningún hook ni plugin llama a git rev-parse --show-toplevel ni busca la raíz por su cuenta`, () => {
    for (const n of ['_comun.mjs', ...entradas(dir)]) {
      const codigo = sinComentarios(fs.readFileSync(path.join(dir, n), 'utf8'));
      assert.doesNotMatch(codigo, /show-toplevel/, `${n}: git rev-parse --show-toplevel`);
      assert.doesNotMatch(codigo, /['"`]\.git['"`]/, `${n}: busca .git por su cuenta`);
      assert.doesNotMatch(codigo, /['"`]\.sdd\.json['"`]/, `${n}: busca .sdd.json por su cuenta`);
      assert.doesNotMatch(codigo, /\bbuscarRaizSdd\b/, `${n}: usa ${FUNCION}, no la búsqueda desde un directorio de la sesión`);
      assert.doesNotMatch(codigo, /\bwhile\s*\(/, `${n}: un bucle que sube directorios`);
    }
  });

  test(`SPEC-034 CA-7.3 [${h}]: la copia construida en dist/${h}/ resuelve el import de ${FUNCION}`, async () => {
    const distDir = path.join(REPO_ROOT, 'dist', h, sub);
    for (const n of ['_comun.mjs', ...entradas(dir)]) {
      const f = path.join(distDir, n);
      assert.ok(fs.existsSync(f), `existe ${path.relative(REPO_ROOT, f)}`);
      for (const spec of importSpecifiers(fs.readFileSync(f, 'utf8')).filter((s) => s.startsWith('.'))) {
        assert.ok(fs.existsSync(path.resolve(distDir, spec)), `${n}: '${spec}' resuelve dentro de dist/${h}/`);
      }
    }
    const mod = await import(pathToFileURL(path.join(distDir, '_comun.mjs')).href);
    assert.equal(typeof mod[FUNCION], 'function', `dist/${h}/${sub}/_comun.mjs exporta ${FUNCION}`);
  });
}
