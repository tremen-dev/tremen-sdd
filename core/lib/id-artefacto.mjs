// SPEC-035 CA-1: resolver el id de un artefacto (SPEC-NNN, TASK-NNN, ADR-NNN,
// EPIC-NNN o una épica bucket como EPIC-FIX) a su fichero dentro de un docs/.
// Función pura de lectura: no escribe, no lanza procesos y solo usa node:* (RN-02).
//
// El id se busca por NOMBRE de fichero, no por el `id` del frontmatter, con la
// disposición que crea scaffold.mjs (si un nombre y su id no coinciden, ya lo
// detecta valida.mjs):
//   - specs y tasks: docs/epicas/<épica>/<ID>-<slug>.md (el ledger, no);
//   - ADR:           docs/adr/<ID>-<slug>.md;
//   - épicas:        docs/epicas/<ID>-<slug>/_epica.md o docs/epicas/<ID>/_epica.md.
// No elige: devuelve todas las rutas que casan, y quien llama decide qué hacer con
// una lista vacía o con más de una. No se unifica con buscarSpec (require-spec),
// que devuelve la primera coincidencia (SPEC-035, Decisiones del gate, 3).
import fs from 'node:fs';
import path from 'node:path';

// Forma de id: prefijo en mayúsculas, guion y un sufijo de cifras o letras mayúsculas.
const FORMA_ID = /^(SPEC|TASK|ADR|EPIC)-[0-9A-Z]+$/;

export function esFormaId(s) {
  return typeof s === 'string' && FORMA_ID.test(s);
}

// Entradas de `dir` (vacío si no existe o no es un directorio).
function entradas(dir) {
  try {
    return fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
}

const esFichero = (p) => {
  try {
    return fs.statSync(p).isFile();
  } catch {
    return false;
  }
};

// El nombre casa con el id entero, seguido de '-': SPEC-01 no casa con SPEC-010-x.
const casaNombre = (nombre, id) => nombre.startsWith(`${id}-`) && nombre.endsWith('.md') && !nombre.endsWith('.ledger.md');

// Rutas (absolutas si `docs` lo es) de los ficheros de `docs` que casan con `id`,
// ordenadas. Un id sin forma de id da una lista vacía.
export function resolverId(docs, id) {
  if (!esFormaId(id)) return [];
  const tipo = id.slice(0, id.indexOf('-'));
  const epicas = path.join(docs, 'epicas');
  const out = [];
  if (tipo === 'EPIC') {
    for (const e of entradas(epicas)) {
      if (!e.isDirectory() || (e.name !== id && !e.name.startsWith(`${id}-`))) continue;
      const f = path.join(epicas, e.name, '_epica.md');
      if (esFichero(f)) out.push(f);
    }
  } else if (tipo === 'ADR') {
    const adr = path.join(docs, 'adr');
    for (const e of entradas(adr)) if (e.isFile() && casaNombre(e.name, id)) out.push(path.join(adr, e.name));
  } else {
    for (const ep of entradas(epicas)) {
      if (!ep.isDirectory()) continue;
      const dir = path.join(epicas, ep.name);
      for (const e of entradas(dir)) if (e.isFile() && casaNombre(e.name, id)) out.push(path.join(dir, e.name));
    }
  }
  return out.sort();
}
