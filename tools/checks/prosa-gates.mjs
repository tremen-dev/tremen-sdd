#!/usr/bin/env node
// SPEC-006 CA-6: la prosa del documentalista debe contener la regla dura de que
// NO ejecuta transiciones de gate ni cierra/propone cerrar una épica — el cierre
// de épica es un gate humano. Este check verifica la PRESENCIA de la regla escrita
// (RN-06, fuente única). La garantía de comportamiento es la barrera estructural
// de estado.mjs (SPEC-006 CA-1..CA-4); esto solo refuerza en prosa.
import fs from 'node:fs';
import path from 'node:path';
import { REPO_ROOT, walk } from './_util.mjs';
import { esEntrypoint } from '../../core/lib/entrypoint.mjs';
import { seccionesLedger, MARCAS_SECCION } from '../../core/lib/ca-manual.mjs';

export const DOC_DOCUMENTALISTA = 'core/roles/es/sdd-documentalista.md';

// Normaliza para que la comprobación no sea frágil ante acentos, mayúsculas,
// marcas markdown (*, `) o espaciado: quita diacríticos y colapsa blancos.
const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[*`]/g, '').replace(/\s+/g, ' ');

// Marcadores que la prosa del documentalista DEBE contener (CA-6). No es un
// censo de wording exacto: son los tres conceptos irrenunciables.
export const REGLAS_REQUERIDAS = [
  { id: 'no-ejecuta-gate', re: /no ejecutas transiciones de gate/, que: 'que no ejecuta transiciones de gate humano' },
  { id: 'no-propone-cerrar-epica', re: /ni propones cerrar una epica/, que: 'que no cierra ni propone cerrar una épica' },
  { id: 'cierre-epica-es-humano', re: /cierre de epica es un gate humano/, que: 'que el cierre de épica es un gate humano' },
];

export function checkProsaGates(contenido) {
  const t = norm(contenido);
  const faltan = REGLAS_REQUERIDAS.filter((r) => !r.re.test(t));
  return { ok: faltan.length === 0, faltan };
}

export const normalizaProsa = norm;

// SPEC-028 CA-2 (ADR-018 §1, ADR-012): la prosa del orquestador DEBE contener la
// regla de sincronizar con el remoto antes de trabajar. Mismo estilo que el
// documentalista: presencia de los conceptos, no censo de wording.
export const DOC_ORQUESTADOR = 'core/roles/es/sdd-orquestador.md';
export const REGLAS_ORQUESTADOR = [
  { id: 'fetch-antes-de-leer', re: /git fetch antes de leer estado/,
    que: 'la orden de hacer git fetch antes de leer estado o crear artefactos' },
  { id: 'rama-por-defecto-frente-a-origin', re: /la rama por defecto local no va por detras de origin\/<rama por defecto>/,
    que: 'la comprobación de la rama por defecto local frente a origin/<rama por defecto>' },
  { id: 'parada-ante-divergencia', re: /divergencia[^.]*para y diselo al humano/,
    que: 'la parada ante divergencia' },
  { id: 'rama-desde-origin', re: /crea las ramas ft\/spec-nnn-slug desde origin\/<rama por defecto>/,
    que: 'la creación de ft/SPEC-NNN desde origin/<rama por defecto>' },
];

export function checkProsaOrquestador(contenido) {
  const t = norm(contenido);
  const faltan = REGLAS_ORQUESTADOR.filter((r) => !r.re.test(t));
  return { ok: faltan.length === 0, faltan };
}

// SPEC-024 CA-4 (ADR-015 §2.4): Autodescubrimiento y verificación de la guarda
// de precondición .sdd.json en roles, skills y agentes de todos los adaptadores.
export function checkPrecondicionSdd(repoRoot = REPO_ROOT) {
  const ficheros = [];
  const infractores = [];

  // 1. core/roles/es/sdd-*.md
  const rolesDir = path.join(repoRoot, 'core', 'roles', 'es');
  if (fs.existsSync(rolesDir)) {
    for (const f of fs.readdirSync(rolesDir).sort()) {
      if (f.startsWith('sdd-') && f.endsWith('.md')) ficheros.push(path.join(rolesDir, f));
    }
  }

  // 2. adapters/*/skills/sdd-*/SKILL.md y adapters/*/agents/**/*.md
  const adaptersDir = path.join(repoRoot, 'adapters');
  if (fs.existsSync(adaptersDir)) {
    for (const h of fs.readdirSync(adaptersDir).sort()) {
      const skillsDir = path.join(adaptersDir, h, 'skills');
      if (fs.existsSync(skillsDir)) {
        for (const d of fs.readdirSync(skillsDir).sort()) {
          if (!d.startsWith('sdd-')) continue;
          const skillFile = path.join(skillsDir, d, 'SKILL.md');
          if (fs.existsSync(skillFile)) ficheros.push(skillFile);
        }
      }
      const agentsDir = path.join(adaptersDir, h, 'agents');
      if (fs.existsSync(agentsDir)) {
        for (const a of walk(agentsDir, (n) => n.endsWith('.md')).sort()) {
          ficheros.push(a);
        }
      }
    }
  }

  const RE_ANTIPATRON = /si el fichero o el campo no existen/i;
  const RE_SDD_JSON = /\.sdd\.json/;
  const RE_PARADA = /para(?:r)?\s+inmediatamente/i;

  for (const f of ficheros) {
    const s = fs.readFileSync(f, 'utf8');
    const rel = path.relative(repoRoot, f);
    if (RE_ANTIPATRON.test(s)) {
      infractores.push({ fichero: rel, motivo: 'contiene antipatrón de fallback ante fichero ausente' });
    } else if (!RE_SDD_JSON.test(s)) {
      infractores.push({ fichero: rel, motivo: 'no menciona .sdd.json' });
    } else if (!RE_PARADA.test(s)) {
      infractores.push({ fichero: rel, motivo: 'no incluye instrucción de parada cuando .sdd.json no existe' });
    }
  }

  return { ok: infractores.length === 0, infractores, ficheros };
}

// SPEC-033 CA-1.4 (F-SPEC-032-5): forma de la plantilla del ledger de CADA idioma
// (autodescubrimiento de core/templates/<idioma>/, ADR-011 §1). El lector único
// (core/lib/ca-manual.mjs) localiza las secciones por su marca `sdd-seccion`, así
// que cada plantilla tiene que traer las tres marcas, cada una en una sola
// sección; la tabla de la matriz con las columnas de la de `es`, y la cabecera de
// evidencia de 7 columnas de ADR-020 §8. Las secciones las reconoce el lector.
const COLUMNAS_EVIDENCIA = 7;
export function checkPlantillasLedger(repoRoot = REPO_ROOT) {
  const dir = path.join(repoRoot, 'core', 'templates');
  const rel = (idioma) => `core/templates/${idioma}/artefactos/SPEC.ledger.md`;
  const idiomas = fs.existsSync(dir)
    ? fs.readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort()
    : [];
  const leer = (idioma) => {
    const f = path.join(repoRoot, rel(idioma));
    return fs.existsSync(f) ? seccionesLedger(fs.readFileSync(f, 'utf8')) : null;
  };
  const tablaDe = (secs, marca) => {
    const con = secs.filter((s) => s.marcas.includes(marca));
    return con.length === 1 ? con[0].tablas[0] ?? null : null;
  };
  const es = leer('es');
  const columnasMatriz = es ? tablaDe(es, 'matriz')?.cabecera.length ?? null : null;
  const fallos = [];
  for (const idioma of idiomas) {
    const falla = (motivo) => fallos.push({ idioma, plantilla: rel(idioma), motivo });
    const secs = leer(idioma);
    if (!secs) { falla('no existe la plantilla del ledger'); continue; }
    for (const marca of MARCAS_SECCION) {
      const con = secs.filter((s) => s.marcas.includes(marca));
      if (!con.length) falla(`falta la marca <!-- sdd-seccion: ${marca} --> en una sección de nivel 2`);
      else if (con.length > 1) falla(`la marca <!-- sdd-seccion: ${marca} --> está en más de una sección (${con.map((s) => `«${s.titulo}»`).join(', ')})`);
    }
    for (const s of secs) {
      if (new Set(s.marcas).size > 1) falla(`la sección «${s.titulo}» lleva más de una marca sdd-seccion (${s.marcas.join(', ')})`);
    }
    const matriz = tablaDe(secs, 'matriz');
    if (secs.filter((s) => s.marcas.includes('matriz')).length === 1) {
      if (!matriz || matriz.cabecera[0] !== 'CA') falla('la sección de la matriz no trae una tabla con cabecera CA');
      else if (columnasMatriz !== null && matriz.cabecera.length !== columnasMatriz) {
        falla(`la tabla de la matriz tiene ${matriz.cabecera.length} columnas; la de es tiene ${columnasMatriz}`);
      }
    }
    const evidencia = tablaDe(secs, 'evidencia');
    if (secs.filter((s) => s.marcas.includes('evidencia')).length === 1) {
      if (!evidencia || evidencia.cabecera[0] !== 'CA') falla('la sección de evidencia no trae una tabla con cabecera CA');
      else if (evidencia.cabecera.length !== COLUMNAS_EVIDENCIA) {
        falla(`la cabecera de evidencia tiene ${evidencia.cabecera.length} columnas; se esperan las ${COLUMNAS_EVIDENCIA} columnas de ADR-020 §8`);
      }
    }
  }
  return { ok: fallos.length === 0, fallos, idiomas };
}

if (esEntrypoint(import.meta.url, process.argv[1])) {
  // --raiz <dir>: comprueba otro árbol (fixtures de los tests); por defecto, el real.
  const i = process.argv.indexOf('--raiz');
  const raiz = i > -1 ? path.resolve(process.argv[i + 1]) : REPO_ROOT;
  const { ok: okDoc, faltan } = checkProsaGates(fs.readFileSync(path.join(raiz, DOC_DOCUMENTALISTA), 'utf8'));
  if (!okDoc) {
    console.error(`[prosa-gates] FALLA: la prosa de sdd-documentalista (${DOC_DOCUMENTALISTA}) no contiene la regla dura esperada:\n`
      + faltan.map((r) => ` - falta ${r.que}`).join('\n'));
    process.exit(1);
  }
  const { ok: okOrq, faltan: faltanOrq } = checkProsaOrquestador(fs.readFileSync(path.join(raiz, DOC_ORQUESTADOR), 'utf8'));
  if (!okOrq) {
    console.error(`[prosa-gates] FALLA: la prosa de sdd-orquestador (${DOC_ORQUESTADOR}) no contiene la regla de sincronizar con el remoto (SPEC-028):\n`
      + faltanOrq.map((r) => ` - falta ${r.que} [${r.id}]`).join('\n'));
    process.exit(1);
  }
  const { ok: okSdd, infractores } = checkPrecondicionSdd(raiz);
  if (!okSdd) {
    console.error('[prosa-gates] FALLA: guarda de precondicion .sdd.json no respetada:\n'
      + infractores.map((i) => ` - ${i.fichero}: ${i.motivo}`).join('\n'));
    process.exit(1);
  }
  const { ok: okTpl, fallos, idiomas } = checkPlantillasLedger(raiz);
  if (!okTpl) {
    console.error('[prosa-gates] FALLA: forma de las plantillas del ledger (SPEC-033 CA-1):\n'
      + fallos.map((f) => ` - ${f.idioma}: ${f.plantilla}: ${f.motivo}`).join('\n'));
    process.exit(1);
  }
  console.log('[prosa-gates] OK: sdd-documentalista prohíbe explícitamente cerrar/proponer cerrar épicas; sdd-orquestador sincroniza con el remoto antes de trabajar; guarda .sdd.json verificada; '
    + `plantillas del ledger con sus marcas de sección (${idiomas.join(', ')}).`);
}
