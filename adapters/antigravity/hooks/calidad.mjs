#!/usr/bin/env node
// PostToolUse: valida coherencia de frontmatters en artefactos SDD editados,
// ledgers incluidos (SPEC-034 CA-5), contra el proyecto del FICHERO (ADR-022).
// El aviso sale por stderr y, si el payload trae `result`, también detrás de él en
// `overwriteResult`, la vía documentada para que lo lea el agente (ADR-025 §5).
import fs from 'node:fs';
import path from 'node:path';
import { readPayload, readConfig, raizSddDelFichero, extractFilePath, extractCwd, mensajes, mensajeSddJsonIlegible } from './_comun.mjs';
import { validateTouched } from '../core/scripts/valida.mjs';

const ES_ARTEFACTO = /(^|[\\/])((SPEC|TASK|ADR)-[^\\/]+\.md|_epica\.md)$/;

function termina(salida = {}) {
  console.log(JSON.stringify(salida));
  process.exit(0);
}

function avisa({ result }, aviso) {
  console.error(aviso);
  if (typeof result !== 'string') termina();
  termina({ overwriteResult: result ? `${result}\n\n${aviso}` : aviso });
}

try {
  const payload = readPayload();
  const sesion = extractCwd(payload);
  const fichero = extractFilePath(payload);
  if (!fichero) termina();
  // La raíz es la del FICHERO (ADR-022): la sesión solo hace absoluta una ruta
  // relativa. Sin raíz, el fichero no es de un proyecto tremen-sdd (ADR-022 §3).
  const ruta = path.resolve(sesion, fichero);
  const raiz = raizSddDelFichero(ruta);
  if (!raiz) termina();
  const lectura = readConfig(raiz);
  // .sdd.json sigue ilegible (ADR-017 §2): avisa sin bloquear, como con los artefactos.
  if (lectura.estado === 'ilegible') avisa(payload, mensajeSddJsonIlegible(lectura));
  if (lectura.estado === 'ausente' || lectura.config.gates?.calidad === false) termina();
  if (!fs.existsSync(ruta)) termina();

  if (ES_ARTEFACTO.test(ruta)) {
    const errores = validateTouched(ruta, path.join(raiz, 'docs'));
    if (errores.length) {
      avisa(payload, mensajes(raiz)('calidad.artefacto-inconsistente') + '\n' + errores.map((e) => ` - ${e}`).join('\n'));
    }
  }
  termina();
} catch { termina(); }
