#!/usr/bin/env node
// Regenera docs/tablero.md desde los frontmatters y, para las specs del modelo de
// CA manual en `hecho`, desde su ficha y su ledger (ADR-023 §1), siempre a través
// del lector único. Único escritor autorizado del tablero; editarlo a mano lo
// bloquea el hook protege-verdad. Con --stdout, lo escribe en la salida estándar
// y no toca docs/tablero.md (lo usa sdd-como-vamos, que es read-only).
import fs from 'node:fs';
import path from 'node:path';
import { parseFrontmatter } from '../lib/frontmatter.mjs';
import { esEntrypoint, exigirProyectoSdd } from '../lib/entrypoint.mjs';
import { hoy } from '../lib/fecha.mjs';
import { idiomaDesde, resolverIdioma } from '../lib/idioma.mjs';
import { mensajesNucleo } from '../lib/mensajes.mjs';
import { leerCAs, esSpecDelModelo, leerLedger, pasosTrasMerge, ordenarPasos, rutaLedger } from '../lib/ca-manual.mjs';

function leer(ruta) {
  return parseFrontmatter(fs.readFileSync(ruta, 'utf8')).data;
}

// SPEC-037 CA-5 (ADR-023 §1): los pasos tras el merge abiertos de una spec en
// `hecho`. Una spec que no es del modelo no tiene pasos: se pinta como siempre.
// La marca se calcula aquí, no se guarda en ningún sitio.
function pasosAbiertos(ruta, idioma) {
  const { data, body } = parseFrontmatter(fs.readFileSync(ruta, 'utf8'));
  if (data.estado !== 'hecho') return [];
  const cas = leerCAs(body);
  if (!esSpecDelModelo(cas)) return [];
  const ledger = rutaLedger(ruta);
  const leido = leerLedger(fs.existsSync(ledger) ? fs.readFileSync(ledger, 'utf8') : '', idioma);
  return pasosTrasMerge(cas, leido, data.historial, data.id).filter((p) => p.abierto);
}

export function renderBoard(docsDir, fecha) {
  fecha ??= hoy();
  // Etiquetas en el idioma del proyecto; los identificadores (estados, IDs) no
  // se traducen (ADR-016 §4).
  const idioma = idiomaDesde(docsDir);
  const t = mensajesNucleo(idioma);
  const base = path.join(docsDir, 'epicas');
  const lineas = [
    t('tablero.aviso-generado'),
    t('tablero.titulo'), '', t('tablero.actualizado', { fecha }), '',
  ];
  const recuento = {};
  const abiertos = [];
  for (const epDir of (fs.existsSync(base) ? fs.readdirSync(base).sort() : [])) {
    const dir = path.join(base, epDir);
    if (!fs.statSync(dir).isDirectory()) continue;
    const epica = fs.existsSync(path.join(dir, '_epica.md')) ? leer(path.join(dir, '_epica.md')) : { id: epDir, estado: '?' };
    const slugDir = epDir.replace(/^EPIC-[^-]+-?/, '');
    const titulo = slugDir ? `${epica.id} — ${slugDir}` : epica.id;
    lineas.push(`## ${titulo} (${epica.estado})`, '');
    lineas.push(t('tablero.cabecera-specs'), '|---|---|---|');
    for (const f of fs.readdirSync(dir).filter((n) => /^SPEC-.*\.md$/.test(n) && !n.endsWith('.ledger.md')).sort()) {
      const d = leer(path.join(dir, f));
      recuento[d.estado] = (recuento[d.estado] ?? 0) + 1;
      const ultimo = d.historial?.at(-1);
      // La marca no es un estado: el Resumen sigue contando `hecho` (Decisiones del gate, 3).
      const pasos = pasosAbiertos(path.join(dir, f), idioma);
      abiertos.push(...pasos);
      const estado = pasos.length ? t('tablero.estado-con-pasos', { estado: d.estado, n: pasos.length }) : d.estado;
      lineas.push(`| ${d.id} — ${f.replace(/^SPEC-\d{3}-/, '').replace(/\.md$/, '')} | ${estado} | ${ultimo ? `${ultimo.fecha} (${ultimo.por})` : '—'} |`);
    }
    lineas.push('');
  }
  // SPEC-037 CA-5.2: la lista ordenada de los pasos abiertos de todas las specs en
  // `hecho`, entre las épicas y los ADRs. Sin pasos abiertos no hay sección.
  if (abiertos.length) {
    lineas.push(t('tablero.titulo-pasos'), '');
    ordenarPasos(abiertos).forEach((p, i) => lineas.push(t('tablero.paso', {
      n: i + 1, spec: p.spec, ca: p.ca, titulo: p.titulo, ejecuta: p.ejecuta ?? '?', fecha: p.fecha ?? '?',
      espera: p.dependenciasAbiertas.length ? t('tablero.paso-espera', { lista: p.dependenciasAbiertas.join(', ') }) : '',
    })));
    lineas.push('');
  }
  // Sección global de ADRs: entre las épicas y el Resumen. Se OMITE si no hay
  // docs/adr/ (o está vacío), para no alterar la salida existente. Los ADRs NO
  // se cuentan en el Resumen (semántica del recuento = specs por estado).
  const adrDir = path.join(docsDir, 'adr');
  const adrs = (fs.existsSync(adrDir) ? fs.readdirSync(adrDir) : [])
    .filter((n) => /^ADR-.*\.md$/.test(n)).sort();
  if (adrs.length) {
    lineas.push(t('tablero.titulo-adrs'), '');
    lineas.push(t('tablero.cabecera-adrs'), '|---|---|---|---|');
    for (const f of adrs) {
      const d = leer(path.join(adrDir, f));
      const titulo = f.replace(/^ADR-\d{3}-/, '').replace(/\.md$/, '');
      const ultimo = d.historial?.at(-1);
      lineas.push(`| ${d.id} | ${d.estado} | ${titulo} | ${ultimo ? `${ultimo.fecha} (${ultimo.por})` : '—'} |`);
    }
    lineas.push('');
  }
  lineas.push(t('tablero.titulo-resumen'), '',...Object.entries(recuento).map(([e, n]) => `- ${e}: ${n}`), '');
  return lineas.join('\n');
}

if (esEntrypoint(import.meta.url, process.argv[1])) {
  try {
    const dir = path.resolve(process.argv.includes('--dir') ? process.argv[process.argv.indexOf('--dir') + 1] : 'docs');
    const raiz = exigirProyectoSdd(dir);
    if (process.argv.includes('--stdout')) {
      process.stdout.write(renderBoard(dir));
    } else {
      fs.writeFileSync(path.join(dir, 'tablero.md'), renderBoard(dir));
      console.log(mensajesNucleo(resolverIdioma(raiz))('tablero.cli-regenerado', { ruta: path.join(dir, 'tablero.md') }));
    }
  } catch (e) {
    console.error(`[tablero] ${e.message}`);
    process.exit(1);
  }
}
