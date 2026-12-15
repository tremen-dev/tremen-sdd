// Localizador de entradas del CHANGELOG para los tests (SPEC-039). El guion bajo lo
// deja fuera del glob tools/tests/*.test.mjs: no es un test, lo importan los tests
// de CHANGELOG.
//
// Busca la entrada de una spec y mira la cabecera de la sección que la contiene, como
// el test de SPEC-029 CA-6.3, así que abrir una sección nueva encima no rompe a nadie.
import fs from 'node:fs';
import path from 'node:path';
import { REPO_ROOT } from '../checks/_util.mjs';

// Variable de entorno con la ruta de otro CHANGELOG. Solo la usan los tests que
// ejecutan los de CHANGELOG sobre una fixture en un directorio temporal (SPEC-039
// CA-2.4 y CA-3.3).
export const ENV_CHANGELOG = 'SDD_TEST_CHANGELOG';

// «Cabecera de versión válida» (SPEC-029 CA-6.3): sin publicar o ya publicada.
const CABECERA = /^## \[(?:Sin publicar\] — (\d+\.\d+\.\d+)|(\d+\.\d+\.\d+)\] — \d{4}-\d{2}-\d{2})$/;

export function leerChangelog() {
  return fs.readFileSync(process.env[ENV_CHANGELOG] || path.join(REPO_ROOT, 'CHANGELOG.md'), 'utf8');
}

// Lee una cabecera `## …`: null si no es una cabecera de versión válida.
function cabeceraDeVersion(linea) {
  const m = linea.match(CABECERA);
  if (!m) return null;
  return { cabecera: linea, version: m[1] ?? m[2], publicada: m[2] !== undefined };
}

// Las viñetas de primer nivel (`- **…`) del texto, con la sección (`## `) y la
// subsección (`### `) que las contienen. Una viñeta termina en la siguiente viñeta de
// primer nivel, `### ` o `## `, lo que llegue antes.
function vinetas(texto) {
  const out = [];
  let seccion = null;
  let subseccion = null;
  let actual = null;
  const cerrar = () => { if (actual) out.push(actual); actual = null; };
  for (const linea of texto.split(/\r?\n/)) {
    if (linea.startsWith('## ')) { cerrar(); seccion = linea; subseccion = null; continue; }
    if (linea.startsWith('### ')) { cerrar(); subseccion = linea.slice(4).trim(); continue; }
    if (linea.startsWith('- **')) { cerrar(); actual = { seccion, subseccion, lineas: [linea] }; continue; }
    if (actual) actual.lineas.push(linea);
  }
  cerrar();
  return out;
}

// La entrada de `spec` (`SPEC-NNN`): la viñeta de primer nivel que contiene `(SPEC-NNN`.
// Devuelve la cabecera de su sección, su versión, si está publicada y el texto de la
// entrada, sin los saltos de línea del ajuste. Con `subseccion`, la entrada tiene que
// estar bajo `### <subseccion>`. Falla, con un mensaje que lo nombra, si no hay
// entrada, si hay más de una, si está en otra subsección o si la cabecera de su
// sección no es válida.
export function entradaDe(texto, spec, { subseccion } = {}) {
  const marca = new RegExp(`\\(${spec}(?!\\d)`);
  const halladas = vinetas(texto).filter((v) => marca.test(v.lineas.join('\n')));
  if (halladas.length === 0) throw new Error(`CHANGELOG: no hay ninguna entrada de ${spec} (una viñeta «- **…» con «(${spec}»)`);
  if (halladas.length > 1) {
    const donde = halladas.map((v) => `«${v.seccion ?? '(antes de la primera sección)'}»`).join(', ');
    throw new Error(`CHANGELOG: hay ${halladas.length} entradas de ${spec}, en ${donde}; tiene que haber una`);
  }
  const [v] = halladas;
  if (v.seccion === null) throw new Error(`CHANGELOG: la entrada de ${spec} está antes de la primera sección de versión`);
  const cab = cabeceraDeVersion(v.seccion);
  if (!cab) throw new Error(`CHANGELOG: la entrada de ${spec} está en una sección con una cabecera de versión no válida: «${v.seccion}»`);
  if (subseccion !== undefined && v.subseccion !== subseccion) {
    throw new Error(`CHANGELOG: la entrada de ${spec} está bajo «${v.subseccion ?? '(sin subsección)'}» de «${v.seccion}», no bajo «${subseccion}»`);
  }
  return { ...cab, texto: v.lineas.join('\n').replace(/\s+/g, ' ').trim() };
}

// a > b comparando X, Y y Z como números.
function mayor(a, b) {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number));
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i];
  return false;
}

// Errores de cabecera de un CHANGELOG (SPEC-039 CA-3), cada uno con la cabecera que lo
// causa entre «»:
// - toda línea que empieza por `## ` es una cabecera de versión válida;
// - por encima de la primera publicada hay como mucho una sección sin publicar, es la
//   primera del fichero, y su versión es mayor que la de la primera publicada.
// Una sección sin publicar por debajo de la primera publicada no es error.
export function erroresCabeceras(texto) {
  const errores = [];
  const secciones = [];
  for (const linea of texto.split(/\r?\n/)) {
    if (!linea.startsWith('## ')) continue;
    const cab = cabeceraDeVersion(linea);
    if (!cab) {
      errores.push(`«${linea}»: no es una cabecera de versión válida («## [Sin publicar] — X.Y.Z» o «## [X.Y.Z] — AAAA-MM-DD»)`);
    }
    secciones.push(cab ?? { cabecera: linea });
  }
  const iPublicada = secciones.findIndex((s) => s.publicada === true);
  const fin = iPublicada === -1 ? secciones.length : iPublicada;
  const publicada = secciones[iPublicada];
  for (let i = 0; i < fin; i++) {
    const s = secciones[i];
    if (s.publicada !== false) continue;
    if (i > 0) {
      errores.push(`«${s.cabecera}»: por encima de la primera versión publicada solo puede haber una sección sin publicar, y tiene que ser la primera del fichero`);
    } else if (publicada && !mayor(s.version, publicada.version)) {
      errores.push(`«${s.cabecera}»: su versión no es mayor que la de la primera publicada («${publicada.cabecera}»)`);
    }
  }
  return errores;
}

// Fixture de SPEC-039 CA-1 (b): el texto con una sección sin publicar nueva encima de la
// primera cabecera `## [`.
export function conSeccionNueva(texto) {
  const i = texto.indexOf('\n## [');
  const nueva = '\n## [Sin publicar] — 9.9.9\n\n### Añadido\n\n- **Una novedad de prueba** (SPEC-999, EPIC-MANT). Solo para los tests.\n';
  return texto.slice(0, i) + nueva + texto.slice(i);
}

// Fixture de SPEC-039 CA-3.3: el texto tras publicar una versión y abrir la siguiente. Si
// la primera sección está sin publicar, su cabecera pasa a la forma publicada; encima se
// abre otra sin publicar con la versión siguiente. No fija ninguna versión: sale de la
// primera cabecera del texto.
export function conSiguienteVersion(texto) {
  const i = texto.indexOf('\n## [') + 1;
  const fin = texto.indexOf('\n', i);
  const primera = cabeceraDeVersion(texto.slice(i, fin).trimEnd());
  const [x, y, z] = primera.version.split('.').map(Number);
  const publicada = primera.publicada ? primera.cabecera : `## [${primera.version}] — 2026-12-31`;
  const nueva = `## [Sin publicar] — ${x}.${y}.${z + 1}\n\n### Añadido\n\n- **Una novedad de prueba** (SPEC-999, EPIC-MANT). Solo para los tests.\n\n`;
  return texto.slice(0, i) + nueva + publicada + texto.slice(fin);
}
