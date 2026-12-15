// Lector ÚNICO del modelo de CA manual (ADR-020, SPEC-030). Es el único módulo
// del núcleo que reconoce los CA de una spec, la marca `[manual]`, la ficha de
// cada CA y las marcas de la columna Estado del ledger. valida.mjs y estado.mjs
// lo importan; ninguno de los dos tiene su propio reconocimiento.
//
// Devuelve datos y errores con CÓDIGO, no texto: el texto lo pone quien informa,
// desde su catálogo de mensajes (ADR-016).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { esPersona } from './persona.mjs';

// --- Texto que no cuenta: comentarios HTML y bloques de código (ADR-020 §2) ---

// Devuelve las líneas de `texto` con el contenido de los comentarios HTML y de
// los bloques de código (``` o ~~~, también sangrados) sustituido por blancos.
// Conserva el número de líneas, para que los errores puedan dar la línea real.
export function lineasVisibles(texto) {
  const lineas = texto.split(/\r?\n/);
  const out = [];
  let enComentario = false;
  let valla = null; // la valla que abrió el bloque de código, p. ej. '```'
  for (const linea of lineas) {
    if (valla) {
      const cierre = linea.match(/^\s*(`{3,}|~{3,})\s*$/);
      if (cierre && cierre[1][0] === valla[0] && cierre[1].length >= valla.length) valla = null;
      out.push('');
      continue;
    }
    if (!enComentario) {
      const apertura = linea.match(/^\s*(`{3,}|~{3,})/);
      if (apertura) {
        valla = apertura[1];
        out.push('');
        continue;
      }
    }
    let visible = '';
    let resto = linea;
    while (resto.length) {
      if (enComentario) {
        const fin = resto.indexOf('-->');
        if (fin === -1) { resto = ''; break; }
        resto = resto.slice(fin + 3);
        enComentario = false;
      } else {
        const ini = resto.indexOf('<!--');
        if (ini === -1) { visible += resto; break; }
        visible += resto.slice(0, ini);
        resto = resto.slice(ini + 4);
        enComentario = true;
      }
    }
    out.push(visible);
  }
  return out;
}

// --- CA y ficha (ADR-020 §1, §2) ---

// Las dos formas de la línea de un CA: encabezado (`### CA-3 [manual] — …`) y
// viñeta (`- **CA-3** [manual]: …`). En la viñeta, el id puede ir solo en la
// negrita o abrir un texto en negrita (`- **CA-3 — Título**`).
const CA_ENCABEZADO = /^\s{0,3}#{1,6}\s+(CA-M?\d+)(?![\w-])(\s*\[manual\])?/;
const CA_VINETA = /^\s*[-*+]\s+\*\*(CA-M?\d+)(?![\w-])[^*]*\*\*(\s*\[manual\])?/;
// Una línea de ficha: `` - `clave`: valor `` o `` - `clave` [entorno]: valor ``.
const LINEA_FICHA = /^\s*[-*+]\s+`([^`]+)`\s*(?:\[([^\]]*)\])?\s*:(.*)$/;

export const ID_CA_M = /^CA-M\d+$/;

export const EJECUTA = ['humano', 'orquestador', 'implementador', 'verificador'];
export const BLOQUEA_HECHO = ['sí', 'si', 'no'];
export const CUANDO = ['codigo', 'tras-merge'];
// Claves de la ficha (lista cerrada) y en qué CA se admiten.
const CLAVES = {
  ejecuta: { manual: true, automatico: false, repetible: false },
  'bloquea-hecho': { manual: true, automatico: true, repetible: false },
  comprobacion: { manual: true, automatico: false, repetible: true },
  precondiciones: { manual: true, automatico: false, repetible: true },
  consentimiento: { manual: true, automatico: false, repetible: true },
  manos: { manual: true, automatico: false, repetible: true },
  cuando: { manual: true, automatico: false, repetible: false },
  'depende-de': { manual: true, automatico: true, repetible: false },
};
const OBLIGATORIAS_MANUAL = ['ejecuta', 'bloquea-hecho', 'comprobacion'];

function reconocerCA(linea) {
  const m = linea.match(CA_ENCABEZADO) ?? linea.match(CA_VINETA);
  return m ? { id: m[1], manual: Boolean(m[2]), titulo: tituloDe(linea, m[1]) } : null;
}

// El título de un CA: el texto de su línea sin el prefijo (encabezado o viñeta),
// sin la negrita, sin el id ni la marca, y sin el separador que los sigue.
function tituloDe(linea, id) {
  const s = linea.replace(/^\s{0,3}#{1,6}\s+/, '').replace(/^\s*[-*+]\s+/, '').replace(/\*\*/g, '')
    .replace(id, '').replace(/\[manual\]/, '');
  return s.replace(/^[\s—–:-]+/, '').replace(/\s+/g, ' ').trim();
}

// Lee los CA del cuerpo de una spec, en orden. Cada CA trae su ficha ya
// interpretada (con los valores por defecto de ADR-020 §2) y sus entradas en
// crudo, que son lo que valida erroresFicha.
export function leerCAs(texto) {
  const lineas = lineasVisibles(texto);
  const cas = [];
  for (let i = 0; i < lineas.length; i++) {
    const ca = reconocerCA(lineas[i]);
    if (!ca) continue;
    const entradas = [];
    let j = i + 1;
    while (j < lineas.length && !lineas[j].trim()) j++;
    for (; j < lineas.length; j++) {
      const m = lineas[j].match(LINEA_FICHA);
      if (!m || reconocerCA(lineas[j])) break;
      entradas.push({ clave: m[1].trim(), entorno: m[2] === undefined ? null : m[2].trim(), valor: m[3].trim(), linea: j + 1 });
    }
    cas.push(interpretar({ ...ca, linea: i + 1, entradas }));
  }
  return cas;
}

function interpretar(ca) {
  const valores = (clave) => ca.entradas.filter((e) => e.clave === clave);
  const primero = (clave) => valores(clave)[0]?.valor;
  const bloquea = primero('bloquea-hecho')?.toLowerCase();
  const cuando = primero('cuando');
  const depende = primero('depende-de');
  return {
    ...ca,
    ejecuta: primero('ejecuta') ?? null,
    // Lo que no es `no` bloquea: el valor por defecto es el seguro (ADR-020 §2).
    bloqueaHecho: bloquea !== 'no',
    cuando: cuando ?? 'codigo',
    precondiciones: valores('precondiciones').map((e) => e.valor),
    consentimiento: valores('consentimiento').map((e) => e.valor),
    manos: valores('manos').map((e) => e.valor),
    comprobaciones: valores('comprobacion').map((e) => ({ entorno: e.entorno, texto: e.valor })),
    dependeDe: depende ? depende.split(',').map((s) => s.trim()).filter(Boolean) : [],
  };
}

// «Una spec del modelo»: al menos un CA marcado `[manual]` (ADR-020 §11).
export function esSpecDelModelo(cas) {
  return cas.some((c) => c.manual);
}

// Errores de ficha de una spec del modelo: { ca, clave, codigo, vars }. No para
// en el primero. Solo tiene sentido en una spec del modelo (ADR-020 §11): quien
// llama decide si aplicarlo.
export function erroresFicha(cas) {
  const errores = [];
  const err = (ca, clave, codigo, vars = {}) => errores.push({ ca: ca.id, clave, codigo, vars });
  const ids = new Set(cas.map((c) => c.id));
  for (const ca of cas) {
    if (!ca.manual && ID_CA_M.test(ca.id)) err(ca, '[manual]', 'ca-m-sin-marca');
    const vistas = new Set();
    for (const e of ca.entradas) {
      const def = CLAVES[e.clave];
      if (!def) { err(ca, e.clave, 'clave-desconocida', { admitidas: Object.keys(CLAVES).join(', ') }); continue; }
      if (!(ca.manual ? def.manual : def.automatico)) { err(ca, e.clave, 'solo-manual'); continue; }
      if (!def.repetible && vistas.has(e.clave)) { err(ca, e.clave, 'repetida'); continue; }
      vistas.add(e.clave);
      const lista = { ejecuta: EJECUTA, 'bloquea-hecho': BLOQUEA_HECHO, cuando: CUANDO }[e.clave];
      if (lista && !lista.includes(e.valor.toLowerCase())) {
        err(ca, e.clave, 'valor-no-admitido', { valor: e.valor, admitidos: lista.join(', ') });
      }
    }
    if (ca.manual) {
      for (const clave of OBLIGATORIAS_MANUAL) {
        if (!ca.entradas.some((e) => e.clave === clave)) err(ca, clave, 'falta');
      }
      if (ca.consentimiento.length && ca.ejecuta && !['humano', 'orquestador'].includes(ca.ejecuta)) {
        err(ca, 'consentimiento', 'consentimiento-ejecuta', { valor: ca.ejecuta });
      }
      if (ca.cuando === 'tras-merge' && ca.bloqueaHecho) err(ca, 'cuando', 'tras-merge-bloquea');
      const entornos = new Set();
      let sinEntorno = 0;
      for (const c of ca.comprobaciones) {
        if (!c.texto) err(ca, 'comprobacion', 'comprobacion-vacia', { entorno: c.entorno ?? '' });
        if (c.entorno === null) {
          if (++sinEntorno === 2) err(ca, 'comprobacion', 'comprobacion-ambigua');
        } else if (entornos.has(c.entorno)) {
          err(ca, 'comprobacion', 'comprobacion-repetida', { entorno: c.entorno });
        } else entornos.add(c.entorno);
      }
    }
    for (const dep of ca.dependeDe) {
      if (dep === ca.id) err(ca, 'depende-de', 'dependencia-propia', { dep });
      else if (!ids.has(dep)) err(ca, 'depende-de', 'dependencia-inexistente', { dep });
    }
  }
  for (const ciclo of ciclos(cas)) {
    err({ id: ciclo[0] }, 'depende-de', 'dependencia-ciclo', { ciclo: ciclo.join(' → ') });
  }
  return errores;
}

// Ciclos de depende-de (sin contar la autodependencia, que tiene su error).
// Cada ciclo se informa una vez, empezando por el CA que aparece antes.
function ciclos(cas) {
  const grafo = new Map(cas.map((c) => [c.id, c.dependeDe.filter((d) => d !== c.id)]));
  const orden = new Map(cas.map((c, i) => [c.id, i]));
  const encontrados = new Map();
  const visitar = (id, camino) => {
    for (const dep of grafo.get(id) ?? []) {
      const k = camino.indexOf(dep);
      if (k !== -1) {
        const ciclo = camino.slice(k);
        const inicio = ciclo.reduce((a, b) => (orden.get(a) <= orden.get(b) ? a : b));
        const rot = [...ciclo.slice(ciclo.indexOf(inicio)), ...ciclo.slice(0, ciclo.indexOf(inicio))];
        const clave = [...rot].sort().join(',');
        if (!encontrados.has(clave)) encontrados.set(clave, [...rot, inicio]);
      } else if (grafo.has(dep)) visitar(dep, [...camino, dep]);
    }
  };
  for (const c of cas) visitar(c.id, [c.id]);
  return [...encontrados.values()];
}

// --- Matriz del ledger y marcas de Estado (ADR-020 §4) ---

// El ledger de una spec vive a su lado: SPEC-NNN-slug.md -> SPEC-NNN-slug.ledger.md.
export const rutaLedger = (rutaSpec) => rutaSpec.replace(/\.md$/, '.ledger.md');

const celdas = (linea) => linea.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((s) => s.trim());
const ID_CA = /^CA-M?\d+$/;
const idDeCelda = (celda) => (celda ?? '').replace(/\*/g, '').trim();

// --- Secciones del ledger (SPEC-032 CA-1, F-SPEC-030-2; SPEC-033 CA-1) ---
//
// La matriz y la tabla de evidencia se localizan por el título de su sección de
// nivel 2, no por el orden de las tablas. Una sección acaba en el siguiente
// encabezado de nivel 1 o 2. Los títulos (y la cabecera de la evidencia) salen
// de la plantilla del ledger de cada idioma: aquí no hay una segunda copia. En la
// plantilla, cada sección que leen los scripts lleva una marca que no se traduce,
// `<!-- sdd-seccion: <nombre> -->` (F-SPEC-032-5): el título sale de la marca, no
// del orden de las secciones ni de cuál trae una tabla.

const PLANTILLAS = path.join(path.dirname(path.dirname(fileURLToPath(import.meta.url))), 'templates');
const IDIOMA_ORIGEN = 'es';
const ENCABEZADO = /^\s{0,3}(#{1,6})\s+(.*?)(?:\s+#+)?\s*$/;
const esLineaTabla = (l) => /^\s*\|/.test(l);
// Las marcas de sección que leen los scripts (identificadores: no se traducen).
export const MARCAS_SECCION = Object.freeze(['matriz', 'evidencia', 'veredicto', 'tras-merge']);
const MARCA_SECCION = /<!--\s*sdd-seccion:\s*([a-z-]+)\s*-->/g;
// Centinela con el que la marca sobrevive a lineasVisibles (que borra los
// comentarios) y sigue sin contar dentro de un bloque de código.
const CENTINELA = '\u0000sdd-seccion:';
const CENTINELA_RE = /\u0000sdd-seccion:([a-z-]+)\u0000/g;

// Secciones de nivel 2: [{ titulo, desde, hasta }] (índices de línea, hasta exclusivo).
function secciones(lineas) {
  const out = [];
  let actual = null;
  lineas.forEach((l, i) => {
    const m = l.match(ENCABEZADO);
    if (!m || m[1].length > 2) return;
    if (actual) actual.hasta = i;
    actual = m[1].length === 2 ? { titulo: m[2].trim(), desde: i + 1, hasta: lineas.length } : null;
    if (actual) out.push(actual);
  });
  return out;
}

// Tablas de [desde, hasta): { linea (1-based, la cabecera), cabecera, filas: [{ celdas, linea }] }.
// La segunda línea de cada tabla es el separador.
function tablas(lineas, desde, hasta) {
  const out = [];
  for (let i = desde; i < hasta; i++) {
    if (!esLineaTabla(lineas[i])) continue;
    const t = { linea: i + 1, cabecera: celdas(lineas[i]), filas: [] };
    let j = i + 1;
    for (; j < hasta && esLineaTabla(lineas[j]); j++) {
      if (j > i + 1) t.filas.push({ celdas: celdas(lineas[j]), linea: j + 1 });
    }
    out.push(t);
    i = j;
  }
  return out;
}

// Secciones de nivel 2 de un texto de ledger (o de su plantilla), con sus marcas
// `sdd-seccion` y sus tablas: [{ titulo, linea, marcas: [nombre], tablas }]. Las
// marcas dentro de un bloque de código no cuentan.
export function seccionesLedger(texto) {
  const marcado = texto.replace(MARCA_SECCION, (_, m) => `${CENTINELA}${m}\u0000`);
  const lineas = lineasVisibles(marcado);
  return secciones(lineas).map((s) => ({
    titulo: s.titulo,
    linea: s.desde,
    marcas: lineas.slice(s.desde, s.hasta).flatMap((l) => [...l.matchAll(CENTINELA_RE)].map((m) => m[1])),
    tablas: tablas(lineas, s.desde, s.hasta),
  }));
}

const cacheTitulos = new Map();

// { matriz, evidencia, veredicto, trasMerge, cabeceraEvidencia } de la plantilla del ledger
// del idioma (core/templates/<idioma>/artefactos/SPEC.ledger.md; si no existe, la
// de `es`). El título de cada sección es el de la única sección de la plantilla
// que lleva su marca. Sin la marca, o con la marca en más de una sección, el
// título es null: el lector no adivina, y quien lo usa falla del lado seguro.
export function titulosLedger(idioma = IDIOMA_ORIGEN) {
  if (cacheTitulos.has(idioma)) return cacheTitulos.get(idioma);
  const ruta = (i) => path.join(PLANTILLAS, i, 'artefactos', 'SPEC.ledger.md');
  const fichero = fs.existsSync(ruta(idioma)) ? ruta(idioma) : ruta(IDIOMA_ORIGEN);
  const secs = seccionesLedger(fs.readFileSync(fichero, 'utf8'));
  const unica = (marca) => {
    const con = secs.filter((s) => s.marcas.includes(marca));
    return con.length === 1 ? con[0] : null;
  };
  const evidencia = unica('evidencia');
  const titulos = {
    matriz: unica('matriz')?.titulo ?? null,
    evidencia: evidencia?.titulo ?? null,
    veredicto: unica('veredicto')?.titulo ?? null,
    trasMerge: unica('tras-merge')?.titulo ?? null,
    cabeceraEvidencia: evidencia?.tablas[0]?.cabecera ?? [],
  };
  cacheTitulos.set(idioma, titulos);
  return titulos;
}

// Columnas de una fila de evidencia, en el orden de la cabecera (ADR-020 §8).
const CAMPOS_EVIDENCIA = ['ca', 'entorno', 'ejecuto', 'observado', 'commit', 'fecha', 'notas'];

// Lee un ledger: { matriz, evidencia, errores }.
//   matriz:    { linea, filas: [{ id, celdas, celda, linea }] } o null si no hay
//              una única tabla `CA` en la sección de la matriz. El Estado es la
//              última columna.
//   evidencia: { linea, filas: [{ ca, entorno, ejecuto, observado, commit,
//              fecha, notas, celdas, linea }] } o null si no hay sección, hay
//              más de una tabla o su cabecera no es la de la plantilla.
//   errores:   [{ codigo, vars }] del ledger: sin-matriz, matriz-ambigua,
//              fila-repetida, evidencia-ambigua, evidencia-cabecera.
export function leerLedger(texto, idioma = IDIOMA_ORIGEN) {
  const t = titulosLedger(idioma);
  const lineas = lineasVisibles(texto);
  const secs = secciones(lineas);
  const tablasDe = (titulo) => secs.filter((s) => s.titulo === titulo).flatMap((s) => tablas(lineas, s.desde, s.hasta));
  const errores = [];

  let matriz = null;
  const tablasMatriz = tablasDe(t.matriz).filter((x) => x.cabecera[0] === 'CA');
  if (!tablasMatriz.length) errores.push({ codigo: 'sin-matriz', vars: { titulo: t.matriz ?? '<!-- sdd-seccion: matriz -->' } });
  else if (tablasMatriz.length > 1) {
    errores.push({ codigo: 'matriz-ambigua', vars: { titulo: t.matriz, lineas: tablasMatriz.map((x) => x.linea).join(', ') } });
  } else {
    const filas = tablasMatriz[0].filas
      .map((f) => ({ id: idDeCelda(f.celdas[0]), celdas: f.celdas, celda: f.celdas.at(-1), linea: f.linea }))
      .filter((f) => ID_CA.test(f.id));
    matriz = { linea: tablasMatriz[0].linea, filas };
    for (const [id, repetidas] of agrupar(filas, (f) => f.id)) {
      if (repetidas.length > 1) errores.push({ codigo: 'fila-repetida', vars: { ca: id, lineas: repetidas.map((f) => f.linea).join(', ') } });
    }
  }

  let evidencia = null;
  const tablasEvidencia = tablasDe(t.evidencia);
  const esperada = `| ${t.cabeceraEvidencia.join(' | ')} |`;
  if (tablasEvidencia.length > 1) {
    errores.push({ codigo: 'evidencia-ambigua', vars: { titulo: t.evidencia, lineas: tablasEvidencia.map((x) => x.linea).join(', ') } });
  } else if (tablasEvidencia.length === 1) {
    const tabla = tablasEvidencia[0];
    if (tabla.cabecera.join('|') !== t.cabeceraEvidencia.join('|')) {
      errores.push({ codigo: 'evidencia-cabecera', vars: { linea: tabla.linea, esperada, encontrada: `| ${tabla.cabecera.join(' | ')} |` } });
    } else {
      evidencia = {
        linea: tabla.linea,
        filas: tabla.filas.map((f) => ({
          ...Object.fromEntries(CAMPOS_EVIDENCIA.map((c, i) => [c, f.celdas[i] ?? ''])),
          ca: idDeCelda(f.celdas[0]), celdas: f.celdas, linea: f.linea,
        })),
      };
    }
  }
  return {
    matriz, evidencia, errores, columnasEvidencia: t.cabeceraEvidencia, veredictos: veredictosDe(secs, lineas, t),
    trasMerge: trasMergeDe(secs, lineas, t),
  };
}

// --- Pasos tras el merge y sus casillas (ADR-023 §1, §2; SPEC-037) ---
//
// Una casilla es una línea de lista de la sección «tras-merge» con esta forma:
//   - [ ] CA-4 (`desde 2026-12-20`) — texto libre
// `[ ]`, `[x]` o `[X]`; el id del CA, con o sin negrita; opcional, entre
// paréntesis, el token `desde AAAA-MM-DD` entre backticks; detrás, texto libre.
// Las demás líneas de la sección (y lo que va en comentarios o en bloques de
// código) no son casillas.
const CASILLA = /^\s*[-*+]\s+\[([ xX])\]\s+(?:\*\*)?(CA-M?\d+)(?![\w-])(?:\*\*)?(.*)$/;

function casillaDe(linea, numero) {
  const m = linea.match(CASILLA);
  if (!m) return null;
  const tokens = [...(m[3].match(/^\s*\(([^)]*)\)/)?.[1] ?? '').matchAll(/`([^`]*)`/g)].map((x) => x[1].trim());
  const desde = tokens.find((x) => /^desde(\s|$)/.test(x));
  return { ca: m[2], marcada: m[1] !== ' ', desde: desde === undefined ? null : desde.slice('desde'.length).trim(), linea: numero };
}

// { titulo, seccion, casillas }: `seccion` dice si el ledger trae la sección.
function trasMergeDe(secs, lineas, t) {
  const sec = t.trasMerge ? secs.filter((s) => s.titulo === t.trasMerge) : [];
  const casillas = [];
  for (const s of sec) {
    for (let i = s.desde; i < s.hasta; i++) {
      const c = casillaDe(lineas[i], i + 1);
      if (c) casillas.push(c);
    }
  }
  return { titulo: t.trasMerge, seccion: sec.length > 0, casillas };
}

// ¿Es el CA un paso tras el merge? Un CA [manual] con `bloquea-hecho: no` (ADR-023 §1).
export const esPaso = (ca) => ca.manual && !ca.bloqueaHecho;

// La fecha de la última entrada `hecho` del historial (AAAA-MM-DD), o null.
export function fechaHecho(historial) {
  const h = (historial ?? []).filter((x) => x?.estado === 'hecho').at(-1);
  return h?.fecha === undefined || h.fecha === null ? null : String(h.fecha);
}

// Los pasos tras el merge de una spec, en el orden de la spec (ADR-023 §1, §2):
//   [{ spec, ca, titulo, ejecuta, orden, abierto, casilla, fecha, dependeDe, dependenciasAbiertas }]
// `abierto`: no está cerrado en la matriz (estadoCierra), también sin fila o sin
// matriz. `casilla`: { marcada, desde, linea } o null. `fecha`: la fecha efectiva,
// el `desde` válido de su casilla o, sin él, la de la última entrada `hecho` del
// historial. `dependenciasAbiertas`: las de `depende-de` que no están cerradas.
export function pasosTrasMerge(cas, ledger, historial = [], spec = null) {
  const hecho = fechaHecho(historial);
  const casillas = ledger.trasMerge?.casillas ?? [];
  return cas.filter(esPaso).map((ca) => {
    const c = casillas.find((x) => x.ca === ca.id) ?? null;
    const desde = c?.desde && FECHA.test(c.desde) ? c.desde : null;
    return {
      spec, ca: ca.id, titulo: ca.titulo, ejecuta: ca.ejecuta, orden: cas.indexOf(ca),
      abierto: !caCerrado(ledger, ca.id),
      casilla: c ? { marcada: c.marcada, desde: c.desde, linea: c.linea } : null,
      fecha: desde ?? hecho,
      dependeDe: ca.dependeDe,
      dependenciasAbiertas: ca.dependeDe.filter((d) => !caCerrado(ledger, d)),
    };
  });
}

// Ordena pasos (de una o varias specs) como pide ADR-023 §1: un paso va siempre
// detrás de los pasos de la lista de los que depende; después, por fecha
// efectiva, por id de spec y por el orden del CA en la spec. Sin fecha, al final.
export function ordenarPasos(pasos) {
  const clave = (p) => `${p.spec ?? ''}\u0000${p.ca}`;
  const enLista = new Set(pasos.map(clave));
  const antes = (a, b) => {
    const fa = a.fecha ?? '￿';
    const fb = b.fecha ?? '￿';
    if (fa !== fb) return fa < fb ? -1 : 1;
    const sa = a.spec ?? '';
    const sb = b.spec ?? '';
    if (sa !== sb) return sa < sb ? -1 : 1;
    return a.orden - b.orden;
  };
  const pendientes = [...pasos];
  const hechos = new Set();
  const out = [];
  while (pendientes.length) {
    const listos = pendientes.filter((p) => (p.dependenciasAbiertas ?? [])
      .map((d) => `${p.spec ?? ''}\u0000${d}`).every((k) => !enLista.has(k) || hechos.has(k)));
    // Un ciclo de depende-de (ya es un error de valida.mjs) no deja a nadie listo:
    // entonces se toma el primero por fecha, para no perder ningún paso.
    const siguiente = (listos.length ? listos : pendientes).sort(antes)[0];
    pendientes.splice(pendientes.indexOf(siguiente), 1);
    hechos.add(clave(siguiente));
    out.push(siguiente);
  }
  return out;
}

// Errores de las casillas de un ledger de una spec del modelo (ADR-023 §2):
//   [{ ca, linea, codigo, vars }] con codigo casilla-ca-inexistente |
//   casilla-bloquea | casilla-no-manual | casilla-repetida | casilla-no-coincide |
//   casilla-desde. No para en el primero.
export function erroresCasillas(cas, ledger) {
  const porId = new Map(cas.map((c) => [c.id, c]));
  const casillas = ledger.trasMerge?.casillas ?? [];
  const errores = [];
  for (const c of casillas) {
    const err = (codigo, vars = {}) => errores.push({ ca: c.ca, linea: c.linea, codigo, vars });
    const ca = porId.get(c.ca);
    if (!ca) err('casilla-ca-inexistente');
    else if (!ca.manual) err('casilla-no-manual');
    else if (ca.bloqueaHecho) err('casilla-bloquea');
    else {
      const cerrado = caCerrado(ledger, c.ca);
      if (c.marcada !== cerrado) {
        err('casilla-no-coincide', {
          marca: c.marcada ? '[x]' : '[ ]', esperada: cerrado ? '[x]' : '[ ]', celda: filasDe(ledger, c.ca)[0]?.celda ?? '',
        });
      }
    }
    if (c.desde !== null && !FECHA.test(c.desde)) err('casilla-desde', { valor: c.desde });
  }
  for (const [id, repetidas] of agrupar(casillas, (c) => c.ca)) {
    if (repetidas.length > 1) {
      errores.push({ ca: id, linea: repetidas[1].linea, codigo: 'casilla-repetida', vars: { lineas: repetidas.map((c) => c.linea).join(', ') } });
    }
  }
  return errores;
}

// Pasos abiertos sin casilla (ADR-023 §2, la guarda de `hecho`): ids, en el orden de la spec.
export function pasosSinCasilla(cas, ledger) {
  const conCasilla = new Set((ledger.trasMerge?.casillas ?? []).map((c) => c.ca));
  return pasosTrasMerge(cas, ledger).filter((p) => p.abierto && !conCasilla.has(p.ca)).map((p) => p.ca);
}

// --- Cabecera del veredicto (ADR-020 §6, SPEC-033 CA-2) ---
//
// Una línea `**TIPO — AAAA-MM-DD — firma**` y, detrás, entre paréntesis, tokens
// entre backticks: `commit <SHA>` y, en una ronda acotada, `acotada`; en una
// ronda tardía (ADR-023 §3, SPEC-038 CA-2), `tardia`. TIPO, `commit`, `acotada`
// y `tardia` son identificadores (no se traducen). Los veredictos se añaden
// arriba: el primero de la sección es el vigente.
export const TIPOS_VEREDICTO = Object.freeze(['GREEN', 'RED', 'PARCIAL']);
const INICIO_VEREDICTO = new RegExp(`^\\*\\*(${TIPOS_VEREDICTO.join('|')}) — `);
const FORMA_VEREDICTO = /^\*\*([A-Z]+) — (.+?) — (.+?)\*\*(.*)$/;
export const FIRMA_VEREDICTO = 'sdd-verificador';

function veredictosDe(secs, lineas, t) {
  const sec = secs.filter((s) => s.titulo === t.veredicto);
  if (!t.veredicto || sec.length !== 1) return [];
  const out = [];
  for (let i = sec[0].desde; i < sec[0].hasta; i++) {
    const l = lineas[i].trim();
    const inicio = l.match(INICIO_VEREDICTO);
    if (!inicio) continue;
    const v = { tipo: inicio[1], fecha: null, firma: null, commit: null, acotada: false, tardia: false, linea: i + 1, forma: false, valorCommit: null, texto: l };
    const m = l.match(FORMA_VEREDICTO);
    if (m) {
      v.forma = true;
      v.fecha = m[2].trim();
      v.firma = m[3].trim();
      const tokens = [...(m[4].match(/^\s*\(([^)]*)\)/)?.[1] ?? '').matchAll(/`([^`]*)`/g)].map((x) => x[1].trim());
      const commit = tokens.find((x) => /^commit(\s|$)/.test(x));
      if (commit !== undefined) {
        v.valorCommit = commit.slice('commit'.length).trim();
        if (COMMIT.test(v.valorCommit)) v.commit = v.valorCommit;
      }
      v.acotada = tokens.includes('acotada');
      v.tardia = tokens.includes('tardia');
    }
    out.push(v);
  }
  return out;
}

// `tardia` solo aparece cuando la cabecera lleva el token (SPEC-038 CA-2.1): así
// la forma del veredicto que no es de ronda tardía no cambia (SPEC-033 CA-2.2).
const publico = ({ tipo, fecha, firma, commit, acotada, tardia, linea }) =>
  ({ tipo, fecha, firma, commit, acotada, ...(tardia ? { tardia } : {}), linea });

// El veredicto vigente de un ledger (texto): { tipo, fecha, firma, commit, acotada,
// tardia?, linea } o null. `tardia: true` si es de una ronda tardía.
export function leerVeredicto(texto, idioma = IDIOMA_ORIGEN) {
  return veredictoVigente(leerLedger(texto, idioma));
}

// El veredicto vigente de lo que devuelve leerLedger, o null.
export function veredictoVigente(ledger) {
  const v = ledger.veredictos?.[0];
  return v ? publico(v) : null;
}

// Errores de las cabeceras de PARCIAL y de ronda tardía (SPEC-033 CA-2.3, SPEC-038
// CA-2.3): { linea, codigo, vars } con codigo veredicto-forma | veredicto-fecha |
// veredicto-firma | veredicto-commit | veredicto-tardia-acotada |
// veredicto-tardia-estado. Una cabecera con `tardia` se valida como la del
// PARCIAL; además no va con `acotada` y solo vale si la spec está en `hecho`
// (`estadoSpec`, el de su frontmatter). GREEN y RED sin `tardia` no se exigen con
// este formato (no rompe ledgers antiguos).
export function erroresVeredicto(ledger, estadoSpec) {
  const errores = [];
  for (const v of ledger.veredictos ?? []) {
    if (v.tipo !== 'PARCIAL' && !v.tardia) continue;
    const err = (codigo, vars = {}) => errores.push({ linea: v.linea, codigo, vars: { tipo: v.tipo, ...vars } });
    if (!v.forma) { err('veredicto-forma', { texto: v.texto }); continue; }
    if (!FECHA.test(v.fecha)) err('veredicto-fecha', { valor: v.fecha });
    if (v.firma !== FIRMA_VEREDICTO) err('veredicto-firma', { valor: v.firma, firma: FIRMA_VEREDICTO });
    if (!v.commit) err('veredicto-commit', { valor: v.valorCommit ?? '' });
    if (v.tardia && v.acotada) err('veredicto-tardia-acotada');
    if (v.tardia && estadoSpec !== 'hecho') err('veredicto-tardia-estado', { estado: estadoSpec ?? '' });
  }
  return errores;
}

function agrupar(lista, clave) {
  const m = new Map();
  for (const x of lista) m.set(clave(x), [...(m.get(clave(x)) ?? []), x]);
  return m;
}

const BASES = ['✅', '⚠️', '🚧', '❌', 'n-a', '⏳'];
const FECHA = /^\d{4}-\d{2}-\d{2}$/;

// Analiza una celda de Estado: { base, calificadores, errores: [{codigo, vars}] }.
export function analizarEstado(celda) {
  const errores = [];
  const texto = (celda ?? '').trim().replace(/^⚠(?!️)/, '⚠️');
  const base = BASES.find((b) => texto.startsWith(b)) ?? null;
  if (!base) return { base: null, calificadores: [], errores: [{ codigo: 'marca-desconocida', vars: {} }] };
  let resto = texto.slice(base.length);
  const calificadores = [];
  for (;;) {
    const m = resto.match(/^\s*\[([^\]]*)\]/);
    if (!m) break;
    calificadores.push(m[1].trim());
    resto = resto.slice(m[0].length);
  }
  if (resto.trim()) errores.push({ codigo: 'texto-suelto', vars: { texto: resto.trim() } });
  const vistos = new Set();
  const leidos = [];
  for (const raw of calificadores) {
    const m = raw.match(/^([^:]+?)\s*(?::\s*(.*))?$/);
    const tipo = (m?.[1] ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const args = m?.[2];
    if (!['desviacion', 'salvedad', 'confirmado'].includes(tipo) || (tipo === 'desviacion' && args !== undefined)) {
      errores.push({ codigo: 'calificador-desconocido', vars: { calificador: raw } });
      continue;
    }
    if (base !== '✅') errores.push({ codigo: 'calificador-sin-cierre', vars: { calificador: raw } });
    if (vistos.has(tipo)) errores.push({ codigo: 'calificador-repetido', vars: { calificador: raw } });
    vistos.add(tipo);
    const cal = { tipo };
    if (tipo !== 'desviacion') {
      const coma = (args ?? '').lastIndexOf(',');
      cal.persona = (coma === -1 ? args ?? '' : args.slice(0, coma)).trim();
      cal.fecha = coma === -1 ? '' : args.slice(coma + 1).trim();
      if (!esPersona(cal.persona)) errores.push({ codigo: 'no-persona', vars: { calificador: raw, persona: cal.persona } });
      if (!FECHA.test(cal.fecha)) errores.push({ codigo: 'fecha', vars: { calificador: raw } });
    }
    leidos.push(cal);
  }
  return { base, calificadores: leidos, errores };
}

// Errores de marcas de un ledger de una spec del modelo: { ca, celda, codigo, vars }.
// `ledger` es lo que devuelve leerLedger.
export function erroresMarcas(cas, ledger) {
  const manuales = new Set(cas.filter((c) => c.manual).map((c) => c.id));
  const errores = [];
  for (const { id, celda } of ledger.matriz?.filas ?? []) {
    const a = analizarEstado(celda);
    for (const e of a.errores) errores.push({ ca: id, celda, ...e });
    if (a.base === '⏳' && !manuales.has(id)) errores.push({ ca: id, celda, codigo: 'pendiente-no-manual', vars: {} });
  }
  return errores;
}

// ¿Cierra la celda un CA bloqueante? ✅ (con calificadores válidos) o n-a (ADR-020 §5).
export function estadoCierra(celda) {
  const a = analizarEstado(celda);
  return a.errores.length === 0 && (a.base === '✅' || a.base === 'n-a');
}

// --- Evidencia de los CA manuales (ADR-020 §8, SPEC-032 CA-4, CA-5) ---

const COMMIT = /^[0-9a-f]{7,40}$/i;
// El entorno de una fila: vacío o `-` es la comprobación sin etiqueta (null).
const entornoDeFila = (e) => (e === '' || e === '-' ? null : e);
const etiquetaDe = (e) => (e === null ? '(vacío o -)' : e);

// Errores de las filas de evidencia: { ca, linea, columna, codigo, vars }. No para
// en el primero. `columna` es el nombre de la columna en la plantilla del idioma.
export function erroresEvidencia(cas, ledger) {
  const porId = new Map(cas.map((c) => [c.id, c]));
  const col = (i) => ledger.columnasEvidencia?.[i] ?? CAMPOS_EVIDENCIA[i];
  const errores = [];
  for (const f of ledger.evidencia?.filas ?? []) {
    const err = (i, codigo, vars = {}) => errores.push({ ca: f.ca, linea: f.linea, columna: col(i), codigo, vars });
    const ca = porId.get(f.ca);
    if (!ca) err(0, 'ca-inexistente');
    else if (!ca.manual) err(0, 'ca-no-manual');
    else {
      const admitidos = ca.comprobaciones.map((c) => c.entorno);
      if (!admitidos.includes(entornoDeFila(f.entorno))) {
        err(1, 'entorno', { valor: f.entorno, admitidos: admitidos.map(etiquetaDe).join(', ') });
      }
    }
    if (!f.ejecuto || f.ejecuto === 'desconocido') err(2, 'ejecuto', { valor: f.ejecuto });
    if (!f.observado) err(3, 'observado');
    if (!COMMIT.test(f.commit)) err(4, 'commit', { valor: f.commit });
    if (!FECHA.test(f.fecha)) err(5, 'fecha', { valor: f.fecha });
  }
  return errores;
}

// CA manuales en ✅ sin su evidencia: [{ ca, entorno }], uno por comprobación sin
// una fila de evidencia válida (ADR-020 §4: «se cumplió cada comprobación y su
// evidencia está registrada»). Un CA en otro Estado no exige evidencia.
export function faltaEvidencia(cas, ledger) {
  const conError = new Set(erroresEvidencia(cas, ledger).map((e) => e.linea));
  const validas = (ledger.evidencia?.filas ?? []).filter((f) => !conError.has(f.linea));
  const faltan = [];
  const vistos = new Set();
  for (const ca of cas.filter((c) => c.manual)) {
    const enCierre = (ledger.matriz?.filas ?? []).some((f) => f.id === ca.id && analizarEstado(f.celda).base === '✅');
    if (!enCierre || vistos.has(ca.id)) continue;
    vistos.add(ca.id);
    for (const { entorno } of ca.comprobaciones) {
      if (!validas.some((f) => f.ca === ca.id && entornoDeFila(f.entorno) === entorno)) faltan.push({ ca: ca.id, entorno: etiquetaDe(entorno) });
    }
  }
  return faltan;
}

// Filas de la matriz de un CA (vacío si no hay matriz).
const filasDe = (ledger, id) => (ledger.matriz?.filas ?? []).filter((f) => f.id === id);

// ¿Está cerrado el CA en la matriz? Una sola fila y su celda cierra.
export function caCerrado(ledger, id) {
  const filas = filasDe(ledger, id);
  return filas.length === 1 && estadoCierra(filas[0].celda);
}

// Lo que impide `hecho` a una spec del modelo (ADR-020 §5, SPEC-032 CA-1, CA-2,
// CA-5): [{ codigo, ca?, celda?, entorno?, vars? }] con codigo
//   sin-matriz | matriz-ambigua (del ledger) · repetida (un id con varias filas)
//   sin-fila | abierto (un CA bloqueante sin cerrar) · sin-evidencia (un CA
//   manual bloqueante en ✅ sin evidencia de una comprobación).
export function bloqueosHecho(cas, ledger) {
  const deLedger = ledger.errores.filter((e) => ['sin-matriz', 'matriz-ambigua'].includes(e.codigo));
  if (deLedger.length) return deLedger.map((e) => ({ codigo: e.codigo, vars: e.vars }));
  const bloqueos = ledger.errores.filter((e) => e.codigo === 'fila-repetida')
    .map((e) => ({ codigo: 'repetida', ca: e.vars.ca, vars: e.vars }));
  const repetidos = new Set(bloqueos.map((b) => b.ca));
  const bloqueantes = cas.filter((c) => c.bloqueaHecho);
  for (const c of bloqueantes) {
    if (repetidos.has(c.id)) continue;
    const filas = filasDe(ledger, c.id);
    if (!filas.length) bloqueos.push({ codigo: 'sin-fila', ca: c.id, celda: null });
    else if (!estadoCierra(filas[0].celda)) bloqueos.push({ codigo: 'abierto', ca: c.id, celda: filas[0].celda });
  }
  const ids = new Set(bloqueantes.map((c) => c.id));
  for (const f of faltaEvidencia(cas, ledger)) {
    if (ids.has(f.ca) && !repetidos.has(f.ca)) bloqueos.push({ codigo: 'sin-evidencia', ca: f.ca, entorno: f.entorno });
  }
  return bloqueos;
}

// CA manuales bloqueantes sin cerrar (ADR-021): cualquier Estado que no cierre
// según estadoCierra, también sin fila o con la fila repetida. Ids, en orden.
export function manualesSinCerrar(cas, ledger) {
  return cas.filter((c) => c.manual && c.bloqueaHecho && !caCerrado(ledger, c.id)).map((c) => c.id);
}

// ¿Tiene el CA entrada en el registro externo? Una misma línea con el id de la
// spec y el del CA, los dos como palabras completas (ADR-021 §2).
export function enRegistro(texto, idSpec, idCa) {
  // Los ids son letras, dígitos y guiones: no llevan metacaracteres de regex.
  const palabra = (id) => new RegExp(`(?<![A-Za-z0-9_])${id}(?![A-Za-z0-9_])`);
  const reSpec = palabra(idSpec);
  const reCa = palabra(idCa);
  return texto.split(/\r?\n/).some((l) => reSpec.test(l) && reCa.test(l));
}

// --- Ronda acotada (ADR-020 §6, §7; SPEC-032 CA-7) ---

const esPendiente = (celda) => analizarEstado(celda).base === '⏳';
const mismasCeldas = (a, b) => a.length === b.length && a.every((c, i) => c === b[i]);

// Compara la matriz y la evidencia del ledger en P, el commit que trae el PARCIAL
// vigente (`enV`; SPEC-033 CA-3.3, antes el commit verificado V de SPEC-032),
// con las del ledger de trabajo (`hoy`), los dos de leerLedger. Devuelve
//   { motivos: [{ codigo, ...vars }], pendientes: [ids en ⏳ en V], nuevas: [filas de evidencia nuevas] }.
// No mira git: qué commit es cada fila nueva lo comprueba quien llama.
export function compararRonda(cas, enV, hoy) {
  const motivos = [];
  for (const [nombre, l] of [['P', enV], ['hoy', hoy]]) {
    for (const e of l.errores) motivos.push({ codigo: 'ledger', donde: nombre, error: e.codigo, ...e.vars });
  }
  if (!enV.matriz || !hoy.matriz) return { motivos, pendientes: [], nuevas: [] };

  // En V, la forma de un PARCIAL (ADR-020 §6): todo CA bloqueante cerrado salvo
  // los manuales en ⏳, y al menos un CA en ⏳.
  const pendientes = enV.matriz.filas.filter((f) => esPendiente(f.celda)).map((f) => f.id);
  if (!pendientes.length) motivos.push({ codigo: 'nada-pendiente' });
  for (const c of cas.filter((x) => x.bloqueaHecho)) {
    const filas = filasDe(enV, c.id);
    const celda = filas[0]?.celda ?? null;
    if (filas.length === 1 && (estadoCierra(celda) || (c.manual && esPendiente(celda)))) continue;
    motivos.push({ codigo: 'no-parcial', ca: c.id, celda: celda ?? '' });
  }

  // La matriz: mismas filas, y las que no estaban en ⏳, idénticas.
  const idsV = enV.matriz.filas.map((f) => f.id);
  const idsHoy = hoy.matriz.filas.map((f) => f.id);
  for (const f of enV.matriz.filas) {
    const ahora = filasDe(hoy, f.id);
    if (!ahora.length) motivos.push({ codigo: 'fila-borrada', ca: f.id });
    else if (!esPendiente(f.celda) && !mismasCeldas(f.celdas, ahora[0].celdas)) {
      motivos.push({ codigo: 'fila-cambiada', ca: f.id, antes: f.celdas.join(' | '), ahora: ahora[0].celdas.join(' | ') });
    }
  }
  for (const id of idsHoy.filter((x) => !idsV.includes(x))) motivos.push({ codigo: 'fila-nueva', ca: id });

  // La evidencia: las filas de V, iguales y en el mismo orden, delante de las nuevas.
  const filasV = enV.evidencia?.filas ?? [];
  const filasHoy = hoy.evidencia?.filas ?? [];
  filasV.forEach((f, i) => {
    if (!filasHoy[i] || !mismasCeldas(f.celdas, filasHoy[i].celdas)) {
      motivos.push({ codigo: 'evidencia-cambiada', ca: f.ca, fila: f.celdas.join(' | ') });
    }
  });
  return { motivos, pendientes, nuevas: filasHoy.slice(filasV.length) };
}

// --- Ronda tardía (ADR-023 §3; SPEC-038 CA-1) ---

// Compara el ledger en P, el primer commit desde el que el veredicto vigente no
// ha cambiado (`enP`), con el ledger de trabajo (`hoy`), los dos de leerLedger,
// para una spec en `hecho`. Devuelve
//   { motivos: [{ codigo, ...vars }], pendientes: [pasos abiertos en P, en el
//     orden de la spec], nuevas: [filas de evidencia nuevas] }.
// ADR-023 §3, puntos 4 a 6 (sin git): las filas de la matriz de los CA que en P no
// eran pasos abiertos no cambian, no se añaden ni se borran filas, en P había al
// menos un paso abierto, la evidencia solo crece y cada fila nueva es de un paso
// abierto en P. Un paso abierto puede cambiar como quiera (a ✅, a n-a…): eso lo
// juzga el verificador. Qué commit es cada fila nueva lo comprueba quien llama.
export function compararRondaTardia(cas, enP, hoy) {
  const motivos = [];
  for (const [nombre, l] of [['P', enP], ['hoy', hoy]]) {
    for (const e of l.errores) motivos.push({ codigo: 'ledger', donde: nombre, error: e.codigo, ...e.vars });
  }
  if (!enP.matriz || !hoy.matriz) return { motivos, pendientes: [], nuevas: [] };

  const pasos = new Set(cas.filter(esPaso).map((c) => c.id));
  const abiertos = cas.filter((c) => pasos.has(c.id) && !caCerrado(enP, c.id)).map((c) => c.id);
  if (!abiertos.length) motivos.push({ codigo: 'tardia-nada-abierto' });

  // La matriz: mismas filas; las que no eran pasos abiertos en P, idénticas.
  const idsP = enP.matriz.filas.map((f) => f.id);
  for (const f of enP.matriz.filas) {
    const ahora = filasDe(hoy, f.id);
    if (!ahora.length) motivos.push({ codigo: 'tardia-fila-borrada', ca: f.id });
    else if (!abiertos.includes(f.id) && !mismasCeldas(f.celdas, ahora[0].celdas)) {
      motivos.push({ codigo: 'tardia-fila-cambiada', ca: f.id, antes: f.celdas.join(' | '), ahora: ahora[0].celdas.join(' | ') });
    }
  }
  for (const f of hoy.matriz.filas.filter((x) => !idsP.includes(x.id))) motivos.push({ codigo: 'tardia-fila-nueva', ca: f.id });

  // La evidencia: las filas de P, iguales y en el mismo orden, delante de las nuevas.
  const filasP = enP.evidencia?.filas ?? [];
  const filasHoy = hoy.evidencia?.filas ?? [];
  filasP.forEach((f, i) => {
    if (!filasHoy[i] || !mismasCeldas(f.celdas, filasHoy[i].celdas)) {
      motivos.push({ codigo: 'tardia-evidencia-cambiada', ca: f.ca, fila: f.celdas.join(' | ') });
    }
  });
  const nuevas = filasHoy.slice(filasP.length);
  for (const f of nuevas) {
    if (abiertos.includes(f.ca)) continue;
    motivos.push({ codigo: pasos.has(f.ca) ? 'tardia-evidencia-cerrado' : 'tardia-evidencia-no-paso', ca: f.ca, linea: f.linea });
  }
  return { motivos, pendientes: abiertos, nuevas };
}
