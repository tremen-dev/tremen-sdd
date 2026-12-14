#!/usr/bin/env node
// Protege los documentos generados (docs/tablero.md) de ediciones manuales.
import path from 'node:path';
import { readPayload, readConfig, raizSddDelFichero, extractFilePath, extractCwd, deny, allow, mensajes } from './_comun.mjs';

try {
  if (process.env.SDD_SKIP_GATE === '1') allow();
  const payload = readPayload();
  const sesion = extractCwd(payload);
  const fichero = extractFilePath(payload);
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
  if (rel === 'docs/tablero.md') {
    deny(mensajes(raiz)('protege-verdad.tablero-generado'));
  }
  allow();
} catch { allow(); }
