#!/usr/bin/env node
// Los documentos de verdad tienen dueño único. Los demás roles PROPONEN el
// cambio en su informe; no lo escriben. El tablero solo lo escribe su script.
import path from 'node:path';
import { readPayload, readConfig, raizSddDelFichero, deny, allow, normalizaRol, mensajes } from './_comun.mjs';

const DUENOS_FUNDACION = ['main', 'sdd-arquitecto', 'sdd-producto'];

try {
  if (process.env.SDD_SKIP_GATE === '1') allow();
  const payload = readPayload();
  const sesion = payload.cwd || process.cwd();
  const fichero = payload.tool_input?.file_path ?? '';
  if (!fichero) allow();
  // La raíz es la del FICHERO, no la de la sesión (ADR-022): la sesión solo hace
  // absoluta una ruta relativa. Sin raíz, el fichero no es de un proyecto tremen-sdd.
  const ruta = path.resolve(sesion, fichero);
  const raiz = raizSddDelFichero(ruta);
  if (!raiz) allow();
  const lectura = readConfig(raiz);
  if (lectura.estado === 'ausente') allow(); // proyecto sin tremen-sdd (ADR-015)
  // Ilegible: el interruptor no se puede leer, así que no cuenta (ADR-017 §2).
  if (lectura.estado === 'valida' && lectura.config.gates?.protegeVerdad === false) allow();
  const rel = path.relative(raiz, ruta).replaceAll('\\', '/');
  const rol = normalizaRol(payload.agent_type ?? payload.agent_name ?? 'main');
  if (rel === 'docs/tablero.md') {
    deny(mensajes(raiz)('protege-verdad.tablero-generado'));
  }
  const esVerdad = rel === 'FOUNDATION.md' || rel.startsWith('docs/fundacion/');
  if (esVerdad && !DUENOS_FUNDACION.includes(rol)) {
    deny(mensajes(raiz)('protege-verdad.documento-de-verdad', { rel }));
  }
  allow();
} catch { allow(); }
