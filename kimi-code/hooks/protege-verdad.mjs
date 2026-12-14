#!/usr/bin/env node
// Los documentos de verdad tienen dueño único; el tablero solo lo escribe su
// script. En Kimi (ADR-003, punto 5) este hook DEGRADA FAIL-OPEN cuando Kimi no
// aporta identidad de agente: sin saber quién edita, no puede aplicar la regla de
// dueño, así que permite y deja la garantía a git/CI (L2/L3). La regla del tablero
// generado NO necesita identidad y se aplica siempre.
import path from 'node:path';
import { readPayload, readConfig, raizSddDelFichero, normaliza, rolDe, deny, allow, mensajes } from './_comun.mjs';

const DUENOS_FUNDACION = ['main', 'sdd-arquitecto', 'sdd-producto'];
const sinPrefijo = (r) => (r == null ? r : r.slice(r.lastIndexOf(':') + 1));

try {
  if (process.env.SDD_SKIP_GATE === '1') allow();
  const payload = readPayload();
  const { cwd: sesion, filePath } = normaliza(payload);
  if (!filePath) allow();
  // La raíz es la del FICHERO, no la de la sesión (ADR-022): la sesión solo hace
  // absoluta una ruta relativa. Sin raíz, el fichero no es de un proyecto tremen-sdd.
  const ruta = path.resolve(sesion, filePath);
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
  const esVerdad = rel === 'FOUNDATION.md' || rel.startsWith('docs/fundacion/');
  if (esVerdad) {
    const rol = sinPrefijo(rolDe(payload));
    if (rol == null) allow(); // Kimi no aporta identidad: degrada fail-open.
    if (!DUENOS_FUNDACION.includes(rol)) {
      deny(mensajes(raiz)('protege-verdad.documento-de-verdad', { rel }));
    }
  }
  allow();
} catch { allow(); }
