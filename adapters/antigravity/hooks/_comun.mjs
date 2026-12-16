import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { idiomaDesde } from '../core/lib/idioma.mjs';
import { raizSddDelFichero } from '../core/lib/entrypoint.mjs';
import { traductor } from '../core/lib/mensajes.mjs';
import { leerSddJson, esSddJsonDe } from '../core/lib/sdd-json.mjs';
import { mensajeSddJsonIlegible } from '../core/lib/sdd-json-mensaje.mjs';

export { esSddJsonDe, mensajeSddJsonIlegible };

// Raíz de los gates (ADR-022): la del FICHERO tocado, con la función única del
// núcleo (SPEC-034 CA-1). El cwd del payload solo hace absoluta una ruta relativa.
export { raizSddDelFichero };

// Catálogo propio del adaptador (ADR-016 §2): <adaptador>/mensajes/<idioma>/,
// leído con la función del núcleo en el idioma del proyecto (raíz de ADR-015
// desde el fichero tocado, ADR-022). El formato de salida de los hooks (ADR-013) no cambia.
const MENSAJES = path.join(path.dirname(path.dirname(fileURLToPath(import.meta.url))), 'mensajes');
export function mensajes(cwd) {
  return traductor(MENSAJES, idiomaDesde(cwd));
}

export function readPayload() {
  try { return JSON.parse(fs.readFileSync(0, 'utf8') || '{}'); } catch { return {}; }
}

// Estado de .sdd.json en la raíz `cwd` con el lector único del núcleo (ADR-017 §1):
// { estado: 'ausente' | 'valida' | 'ilegible', ruta, config?, motivo? }.
export function readConfig(cwd) {
  return leerSddJson(cwd);
}

// Argumento con la ruta: `Path` es el de las herramientas vigentes y manda; los demás
// son los de las retiradas (ADR-025 §2). Sin ninguno que sea un texto, ''.
const ARGUMENTOS_DE_RUTA = ['Path', 'TargetFile', 'AbsolutePath', 'file_path', 'path'];
export function extractFilePath(payload) {
  const args = payload.toolCall?.args ?? payload.tool_input ?? {};
  return ARGUMENTOS_DE_RUTA.map((n) => args[n]).find((v) => v && typeof v === 'string') ?? '';
}

export function extractCwd(payload) {
  return payload.cwd || payload.workspacePaths?.[0] || process.cwd();
}

export function deny(reason) {
  console.log(JSON.stringify({ decision: 'deny', reason }));
  process.exit(0);
}

// `reason` es opcional: sin él, la salida es {"decision":"allow"}.
export function allow(reason) {
  console.log(JSON.stringify({ decision: 'allow', reason }));
  process.exit(0);
}
