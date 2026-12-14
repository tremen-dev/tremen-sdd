#!/usr/bin/env node
// PostToolUse: valida coherencia de frontmatters en artefactos SDD editados,
// ledgers incluidos (SPEC-034 CA-5), contra el proyecto del FICHERO (ADR-022).
import fs from 'node:fs';
import path from 'node:path';
import { readPayload, readConfig, raizSddDelFichero, extractFilePath, extractCwd, mensajes, mensajeSddJsonIlegible } from './_comun.mjs';
import { validateTouched } from '../core/scripts/valida.mjs';

const ES_ARTEFACTO = /(^|[\\/])((SPEC|TASK|ADR)-[^\\/]+\.md|_epica\.md)$/;

try {
  const payload = readPayload();
  const sesion = extractCwd(payload);
  const fichero = extractFilePath(payload);
  if (!fichero) process.exit(0);
  // La raíz es la del FICHERO (ADR-022): la sesión solo hace absoluta una ruta
  // relativa. Sin raíz, el fichero no es de un proyecto tremen-sdd (ADR-022 §3).
  const ruta = path.resolve(sesion, fichero);
  const raiz = raizSddDelFichero(ruta);
  if (!raiz) process.exit(0);
  const lectura = readConfig(raiz);
  if (lectura.estado === 'ilegible') {
    // .sdd.json sigue ilegible (ADR-017 §2): avisa sin bloquear, como con los artefactos.
    console.error(mensajeSddJsonIlegible(lectura));
    console.log(JSON.stringify({}));
    process.exit(0);
  }
  if (lectura.estado === 'ausente' || lectura.config.gates?.calidad === false) process.exit(0);
  if (!fs.existsSync(ruta)) process.exit(0);

  if (ES_ARTEFACTO.test(ruta)) {
    const errores = validateTouched(ruta, path.join(raiz, 'docs'));
    if (errores.length) {
      console.error(mensajes(raiz)('calidad.artefacto-inconsistente') + '\n' + errores.map((e) => ` - ${e}`).join('\n'));
    }
  }
  console.log(JSON.stringify({}));
  process.exit(0);
} catch {
  console.log(JSON.stringify({}));
  process.exit(0);
}
