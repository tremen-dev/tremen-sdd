#!/usr/bin/env node
// Gate PreToolUse (L1): no se edita código vigilado sin rama ft/SPEC-NNN-slug y
// spec en 'aprobada' o 'en-progreso'. FAIL-OPEN ante un fallo interno; con un
// .sdd.json ilegible DENIEGA toda escritura salvo la del propio fichero (ADR-017).
// Válvula de escape: SDD_SKIP_GATE=1 (la reporta /sdd-como-vamos).
// La DECISIÓN require-spec (rama + spec + estado) NO vive aquí: es fuente única
// en core/lib/require-spec.mjs y la comparte el pre-commit L2 (RN-01, ADR-002).
import path from 'node:path';
import { execSync } from 'node:child_process';
import { readPayload, readConfig, raizSddDelFichero, extractFilePath, extractCwd, deny, allow, mensajes, esSddJsonDe, mensajeSddJsonIlegible } from './_comun.mjs';
import { evaluarRequireSpec } from '../core/lib/require-spec.mjs';

// Edición sin ruta legible (ADR-025 §4): se permite, pero si la sesión está en un
// proyecto con .sdd.json y el gate activo, la respuesta dice que no se ha comprobado.
function permiteSinRuta(payload, sesion) {
  const raiz = raizSddDelFichero(path.join(sesion, '_')); // no hay fichero: un hijo de la sesión
  if (!raiz || readConfig(raiz).config?.gates?.requireSpec === false) allow();
  allow(mensajes(raiz)('require-spec.ruta-desconocida', { herramienta: payload.toolCall?.name || '?' }));
}

try {
  if (process.env.SDD_SKIP_GATE === '1') allow();
  const payload = readPayload();
  const sesion = extractCwd(payload);
  const fichero = extractFilePath(payload);
  if (!fichero) permiteSinRuta(payload, sesion);
  // La raíz es la del FICHERO, no la de la sesión (ADR-022): la sesión solo hace
  // absoluta una ruta relativa. Sin raíz, el fichero no es de un proyecto
  // tremen-sdd (ADR-015, ADR-022 §3), esté donde esté la sesión.
  const ruta = path.resolve(sesion, fichero);
  const raiz = raizSddDelFichero(ruta);
  if (!raiz) allow();
  const lectura = readConfig(raiz);
  if (lectura.estado === 'ausente') allow(); // proyecto sin tremen-sdd (ADR-015)
  if (lectura.estado === 'ilegible') {
    if (esSddJsonDe(raiz, ruta)) allow(); // para poder arreglarlo
    deny(mensajeSddJsonIlegible(lectura));
  }
  const cfg = lectura.config;
  if (cfg.gates?.requireSpec === false) allow();
  const rel = path.relative(raiz, ruta).replaceAll('\\', '/');
  const vigiladas = (cfg.rutasVigiladas ?? []).map((r) => {
    r = r.replaceAll('\\', '/');
    return r.endsWith('/') ? r : r + '/';
  });
  if (rel.startsWith('..') || !vigiladas.some((r) => rel.startsWith(r) || rel + '/' === r)) allow();
  const rama = execSync('git rev-parse --abbrev-ref HEAD', { cwd: raiz, stdio: ['pipe', 'pipe', 'ignore'] }).toString().trim();
  const { permitido, motivo } = evaluarRequireSpec({ rama, cwd: raiz });
  if (!permitido) deny(motivo);
  allow();
} catch { allow(); } // fail-open
