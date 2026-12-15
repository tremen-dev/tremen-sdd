#!/usr/bin/env node
// Ronda acotada después de un PARCIAL (ADR-020 §7, SPEC-032 CA-6 y CA-7, SPEC-033 CA-3 y CA-4):
//   node core/scripts/ronda-acotada.mjs <ruta de la spec> [--desde <commit verificado>]
// El commit verificado H sale de la cabecera del veredicto PARCIAL vigente del
// ledger en HEAD; `--desde`, si se da, solo se contrasta con H.
// Dice si la ronda cabe y qué CA juzgar. SOLO LEE: no cambia ningún estado ni
// ninguna celda, y no escribe nada (el paso de ⏳ a ✅ lo da el verificador).
//
// Con la spec en `hecho`, el mismo script aplica la ronda tardía (ADR-023 §3,
// SPEC-038 CA-1): sin frontera de diff y sin `--desde`. La referencia es P, el
// primer commit de la historia del ledger alcanzable desde HEAD cuyo ledger trae
// el veredicto vigente (un GREEN o uno de ronda tardía); la spec es la de P byte a
// byte, en HEAD y en el árbol de trabajo, y cada fila nueva de evidencia se produjo sobre un commit en el que la
// spec ya estaba en `hecho`.
//
// La frontera es mecánica: el ledger de la spec, `_qa/<id>/` bajo el directorio
// de docs y el fichero de `registroManuales`, si está declarado. Los ficheros
// cambiados son los de `git diff --name-only --no-renames <H>..HEAD` más los
// seguidos con cambios sin commitear; un renombrado cuenta origen y destino. Lo que dice el ledger (secciones, filas, Estado) lo lee
// el lector único, core/lib/ca-manual.mjs; aquí solo hay git y rutas.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { esEntrypoint, exigirProyectoSdd } from '../lib/entrypoint.mjs';
import { idiomaDesde, resolverIdioma } from '../lib/idioma.mjs';
import { mensajesNucleo } from '../lib/mensajes.mjs';
import { parseFrontmatter } from '../lib/frontmatter.mjs';
import { leerSddJson } from '../lib/sdd-json.mjs';
import { mensajeSddJsonIlegible } from '../lib/sdd-json-mensaje.mjs';
import {
  leerCAs, esSpecDelModelo, leerLedger, compararRonda, compararRondaTardia, erroresEvidencia, rutaLedger,
} from '../lib/ca-manual.mjs';

// Subcomandos de git que usa el script: todos de lectura.
export const COMANDOS_GIT = Object.freeze(['rev-parse', 'merge-base', 'diff', 'show', 'rev-list']);
const SHA = /^[0-9a-f]{7,40}$/i;
// En `-- <ruta>`, git toma la ruta como un patrón (`[ab]`, `*`, `:!`). Con esto es
// literal; las otras variables son incompatibles con ella si el entorno las trae.
const RUTA_LITERAL = Object.freeze({ GIT_LITERAL_PATHSPECS: '1', GIT_GLOB_PATHSPECS: '0', GIT_NOGLOB_PATHSPECS: '0', GIT_ICASE_PATHSPECS: '0' });

function git(args, cwd) {
  if (!COMANDOS_GIT.includes(args[0])) throw new Error(`ronda-acotada: subcomando de git no permitido: ${args[0]}`);
  // `diff.autoRefreshIndex=false` haría que git diera por cambiado un fichero solo tocado.
  const r = spawnSync('git', ['-c', 'core.quotepath=off', '-c', 'diff.autoRefreshIndex=true', ...args], {
    cwd,
    encoding: 'utf8',
    windowsHide: true,
    maxBuffer: 256 * 1024 * 1024,
    // Sin locks opcionales: `git diff` no refresca el índice, así que no escribe.
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_OPTIONAL_LOCKS: '0', LC_ALL: 'C', LANGUAGE: 'C', ...RUTA_LITERAL },
  });
  return { ok: !r.error && r.status === 0, out: r.stdout ?? '' };
}
const nombres = (r) => r.out.split('\0').filter(Boolean);
// Ficheros que cambian entre dos árboles, con rutas desde la raíz del repo git.
// `--no-renames` (F-V-1): con la detección de renombrados (por defecto o por
// `diff.renames`), `--name-only` solo lista el destino y el origen borrado
// escaparía de la frontera. `--no-relative`: con `diff.relative` y el proyecto
// en un subdirectorio del repo, git callaría lo de fuera del subdirectorio.
// null si git no ha podido comparar: no es lo mismo que «sin cambios» (ADR-017).
// `--` separa siempre los commits de `rutas`: sin él, un fichero llamado HEAD hace
// ambigua la orden y git falla.
const ficherosCambiados = (gitTop, refs, ...rutas) => {
  const r = gitTop('diff', '--name-only', '-z', '--no-renames', '--no-relative', ...refs, '--', ...rutas);
  return r.ok ? nombres(r) : null;
};

// Directorio de docs de la spec: el padre del `epicas/` que la contiene.
function dirDocs(spec, raiz) {
  for (let d = path.dirname(spec); d !== path.dirname(d); d = path.dirname(d)) {
    if (path.basename(d) === 'epicas') return path.dirname(d);
    if (d === raiz) break;
  }
  return path.join(raiz, 'docs');
}

// { admisible, tipo, motivos: [{ codigo, ...vars }], desde, parcial, pendientes, nuevas, ledger }
//   tipo:    'acotada' (spec en en-revision u otro estado) o 'tardia' (spec en hecho).
//   desde:   H, el commit verificado que nombra el PARCIAL vigente (SPEC-033 CA-3).
//   parcial: P, el primer commit que trae el veredicto vigente; en la ronda acotada,
//            entre los que descienden de H (si hay varios paralelos, todos, separados
//            por comas).
// `desde` (opcional) es solo una comprobación: si se da, tiene que ser H.
export function evaluarRonda(rutaSpec, desde) {
  const motivos = [];
  const escrita = fs.realpathSync(path.resolve(rutaSpec));
  const idioma = idiomaDesde(path.dirname(escrita));
  const repo = repoDe(escrita, idioma);
  const spec = repo?.spec ?? escrita;
  const raiz = exigirProyectoSdd(spec);
  const { data, body } = parseFrontmatter(fs.readFileSync(spec, 'utf8'));
  const cas = leerCAs(body);
  // El estado de la spec decide la ronda (ADR-023 §3): hecho, la tardía.
  const tipo = data.estado === 'hecho' ? 'tardia' : 'acotada';
  if (!esSpecDelModelo(cas)) motivos.push({ codigo: 'spec-no-modelo' });
  if (tipo === 'acotada' && data.estado !== 'en-revision') motivos.push({ codigo: 'spec-no-en-revision', estado: data.estado });

  // ADR-017: un .sdd.json ilegible cierra; no se sabe si declara el registro.
  const lectura = leerSddJson(raiz);
  let registro = null;
  if (lectura.estado === 'ilegible') motivos.push({ codigo: 'sdd-json-ilegible', motivo: mensajeSddJsonIlegible(lectura) });
  else if (lectura.estado === 'valida' && Object.hasOwn(lectura.config, 'registroManuales')) {
    registro = path.resolve(raiz, lectura.config.registroManuales);
  }

  const resultado = { tipo, motivos, desde: null, parcial: null, pendientes: [], nuevas: [] };
  if (!repo) {
    motivos.push({ codigo: 'sin-repo' });
    return { ...resultado, admisible: false };
  }
  resultado.ledger = repo.ledgerRel;
  if (tipo === 'tardia') return evaluarTardia({ resultado, desde, repo, cas });
  return evaluarAcotada({ resultado, desde, repo, cas, docs: dirDocs(spec, raiz), id: data.id, registro });
}

// El repo git de la spec, para las dos rondas. null si no hay repo.
//
// Todo git corre en la raíz del repo git (`gitTop`), no en la del proyecto
// (F-SPEC-038-8): git resuelve `-- <ruta>` desde el directorio en el que corre y
// `<commit>:<ruta>` desde la raíz del repo. Con el proyecto en un subdirectorio, la
// misma ruta no vale para las dos formas, y la que no casa no da error: no ve nada.
//
// Git distingue mayúsculas aunque el sistema de ficheros no lo haga. `spec` es la
// ruta real nativa, con las mayúsculas del disco, se escriba como se escriba; si el
// ledger no está en HEAD con ellas (el disco y git no coinciden), la ruta escrita.
function repoDe(escrita, idioma) {
  const r = git(['rev-parse', '--show-toplevel'], exigirProyectoSdd(escrita));
  if (!r.ok) return null;
  const top = fs.realpathSync.native(r.out.replace(/\r?\n$/, ''));
  const gitTop = (...args) => git(args, top);
  const rel = (p) => path.relative(top, p).split(path.sep).join('/');
  // El id del blob de `ruta` en `commit`, o null si no está. No lee su contenido.
  const oid = (commit, ruta) => {
    const o = gitTop('rev-parse', '--verify', '-q', `${commit}:${ruta}`);
    return o.ok ? o.out.trim() : null;
  };
  const nativa = fs.realpathSync.native(escrita);
  const spec = [nativa, escrita].find((s) => oid('HEAD', rel(rutaLedger(s)))) ?? nativa;
  const ledger = rutaLedger(spec);
  const ledgerRel = rel(ledger);
  return {
    gitTop,
    rel,
    spec,
    specRel: rel(spec),
    ledgerRel,
    commitDe: (ref) => {
      if (!ref || ref.startsWith('-')) return null;
      const c = gitTop('rev-parse', '--verify', '-q', `${ref}^{commit}`);
      return c.ok ? c.out.trim() : null;
    },
    oid,
    esAntepasado: (a, b) => gitTop('merge-base', '--is-ancestor', a, b).ok,
    ledgerEn: (commit) => {
      const l = gitTop('show', `${commit}:${ledgerRel}`);
      return l.ok ? leerLedger(l.out, idioma) : null;
    },
    ledgerDeTrabajo: () => leerLedger(fs.existsSync(ledger) ? fs.readFileSync(ledger, 'utf8') : '', idioma),
  };
}

// La ronda acotada (ADR-020 §7), tras un PARCIAL. Lista todos los motivos.
function evaluarAcotada({ resultado, desde, repo, cas, docs, id, registro }) {
  const { motivos } = resultado;
  const { gitTop, rel, ledgerRel, commitDe, esAntepasado, ledgerEn } = repo;
  const qa = `${rel(docs)}/_qa/${id}/`.replace(/^\//, '');
  const registroRel = registro ? rel(registro) : null;
  const enFrontera = (f) => f === ledgerRel || f.startsWith(qa) || (registroRel !== null && f === registroRel);

  // CA-3.1: H sale del veredicto PARCIAL vigente del ledger en HEAD (CA-2).
  const enHead = ledgerEn('HEAD');
  const vigente = enHead?.veredictos[0] ?? null;
  let h = null;
  if (!enHead) motivos.push({ codigo: 'ledger-sin-head', ledger: ledgerRel });
  else if (!vigente) motivos.push({ codigo: 'sin-veredicto' });
  else if (vigente.tipo !== 'PARCIAL') motivos.push({ codigo: 'vigente-no-parcial', tipo: vigente.tipo, linea: vigente.linea });
  else if (!vigente.commit) motivos.push({ codigo: 'parcial-sin-commit', linea: vigente.linea });
  else if (!(h = commitDe(vigente.commit))) motivos.push({ codigo: 'parcial-inexistente', commit: vigente.commit });
  else if (!esAntepasado(h, 'HEAD')) {
    motivos.push({ codigo: 'parcial-no-antepasado', commit: vigente.commit });
    h = null;
  }

  // `--desde` es opcional; si se da, tiene que resolver a H.
  if (desde !== undefined) {
    const d = commitDe(desde);
    if (!d) motivos.push({ codigo: 'desde-inexistente', desde: desde ?? '' });
    else if (!esAntepasado(d, 'HEAD')) motivos.push({ codigo: 'desde-no-antepasado', desde });
    else if (h && d !== h) motivos.push({ codigo: 'desde-distinto', desde, commit: h });
  }
  if (!h) return { ...resultado, admisible: false };
  resultado.desde = h;

  // CA-3.2: la frontera de ADR-020 §7 se calcula desde H (H..HEAD y lo no commiteado).
  const enCommits = ficherosCambiados(gitTop, [h, 'HEAD']);
  const enTrabajo = ficherosCambiados(gitTop, ['HEAD']);
  if (!enCommits) motivos.push({ codigo: 'frontera-sin-comparar', commit: h });
  if (!enTrabajo) motivos.push({ codigo: 'trabajo-sin-comparar' });
  const cambiados = new Set([...enCommits ?? [], ...enTrabajo ?? []]);
  for (const f of [...cambiados].sort()) if (!enFrontera(f)) motivos.push({ codigo: 'fuera-de-frontera', fichero: f });

  // CA-3.3: P, el primer commit que trae ese PARCIAL (la misma cabecera) como
  // vigente, entre los que descienden de H. Si hay varios paralelos, contra todos.
  const busqueda = primerosConVeredicto(repo, vigente.texto);
  if (busqueda.ilegibles.length) {
    motivos.push(...busqueda.ilegibles);
    return { ...resultado, admisible: false };
  }
  const primeros = busqueda.primeros.filter(({ commit }) => esAntepasado(h, commit));
  if (!primeros.length) {
    motivos.push({ codigo: 'sin-p', commit: h });
    return { ...resultado, admisible: false };
  }
  resultado.parcial = primeros.map((x) => x.commit).join(', ');

  // CA-3.4: la ronda no admite reescribir el veredicto que la justifica.
  const hoy = repo.ledgerDeTrabajo();
  if (hoy.veredictos[0]?.texto !== vigente.texto) motivos.push({ codigo: 'veredicto-cambiado', commit: resultado.parcial });

  // SPEC-032 CA-7: matriz y evidencia, contra las de P.
  compararConTodos({ resultado, primeros, comparar: compararRonda, cas, hoy });
  // ADR-020 §7: la evidencia nueva se produjo sobre H o sobre un commit al que
  // solo separan de H cambios dentro de la frontera.
  for (const fila of resultado.nuevas) {
    const c = commitDeFila(repo, fila, motivos);
    if (!c) continue;
    const fuera = ficherosCambiados(gitTop, [h, c])?.filter((f) => !enFrontera(f));
    if (!fuera) motivos.push({ codigo: 'commit-sin-comparar', ca: fila.ca, commit: fila.commit, linea: fila.linea });
    else if (fuera.length) motivos.push({ codigo: 'commit-otro-codigo', ca: fila.ca, commit: fila.commit, linea: fila.linea, ficheros: fuera.join(', ') });
  }
  return { ...resultado, admisible: motivos.length === 0 };
}

// Matriz y evidencia de trabajo contra las de cada P, con `comparar` (compararRonda
// o compararRondaTardia, del lector): motivos sin repetir, CA pendientes y filas
// nuevas. Las filas nuevas pasan además la validación de evidencia del lector, con
// el mismo catálogo que valida.mjs (F-SPEC-032-8).
function compararConTodos({ resultado, primeros, comparar, cas, hoy }) {
  const distintos = new Map();
  const pendientes = new Set();
  for (const { ledger } of primeros) {
    const r = comparar(cas, ledger, hoy);
    for (const m of r.motivos) distintos.set(JSON.stringify(m), m);
    for (const ca of r.pendientes) pendientes.add(ca);
    // Las filas nuevas son las del final de la tabla: la lista más larga trae a las demás.
    if (r.nuevas.length > resultado.nuevas.length) resultado.nuevas = r.nuevas;
  }
  resultado.motivos.push(...distintos.values());
  resultado.pendientes = cas.map((c) => c.id).filter((id) => pendientes.has(id));
  for (const e of erroresEvidencia(cas, { ...hoy, evidencia: { filas: resultado.nuevas } })) {
    resultado.motivos.push({ codigo: 'evidencia', error: e.codigo, ca: e.ca, linea: e.linea, columna: e.columna, vars: e.vars });
  }
}

// El commit de una fila de evidencia; si no existe, null y su motivo.
function commitDeFila(repo, fila, motivos) {
  const c = SHA.test(fila.commit) ? repo.commitDe(fila.commit) : null;
  if (!c) motivos.push({ codigo: 'commit-inexistente', ca: fila.ca, commit: fila.commit, linea: fila.linea });
  return c;
}

// Los primeros commits de la historia del ledger alcanzable desde HEAD cuyo ledger
// trae `texto` como cabecera del veredicto vigente (ADR-023 §3, punto 2, y SPEC-033
// CA-3.3): los que lo traen sin que lo traiga ninguno de sus antepasados. Van en
// `primeros`, [{ commit, ledger }], por SHA. Casi siempre es uno; son varios si ramas
// paralelas lo traen por separado (por ejemplo, el cierre en su rama y su squash).
// «Primero» sale de la relación de antepasados, no del orden en que git lista los
// commits: no depende del orden de los merges ni de las fechas.
//
// Con `--full-history`: sin él, en un merge cuyo ledger es igual al de un padre, git
// solo sigue a ese padre y puede ocultar el commit buscado. La primera lista son
// los commits que cambian el ledger, los únicos que pueden ser el primero; la
// segunda añade los merges (`--parents`), que hacen falta para saber quién
// desciende de quién, con los antepasados delante (`--topo-order --reverse`).
//
// `ilegibles`: un motivo por cada commit que tiene el ledger y cuyo contenido git no
// puede leer. Podría ser el primero, así que no se sabe cuál es P: la ronda se cierra.
function primerosConVeredicto({ gitTop, oid, ledgerRel, ledgerEn }, texto) {
  const historia = (...opciones) => {
    const r = gitTop('rev-list', '--full-history', ...opciones, 'HEAD', '--', ledgerRel);
    return r.ok ? r.out.split('\n').filter(Boolean) : [];
  };
  const cambian = new Set(historia());
  const desciende = new Set(); // commits que traen el veredicto o descienden de uno que lo trae
  const primeros = [];
  const ilegibles = [];
  for (const linea of historia('--parents', '--topo-order', '--reverse')) {
    const [commit, ...padres] = linea.split(' ');
    if (padres.some((x) => desciende.has(x))) { desciende.add(commit); continue; }
    if (!cambian.has(commit)) continue;
    const l = ledgerEn(commit);
    if (!l && oid(commit, ledgerRel)) ilegibles.push({ codigo: 'ledger-sin-leer', ledger: ledgerRel, commit });
    if (l?.veredictos[0]?.texto !== texto) continue;
    desciende.add(commit);
    primeros.push({ commit, ledger: l });
  }
  return { primeros: primeros.sort((a, b) => (a.commit < b.commit ? -1 : 1)), ilegibles };
}

// El motivo por el que la spec no es la de P (`commit`), o null si lo es (SPEC-040 CA-3).
//   - P y HEAD: los bytes commiteados, es decir, el mismo blob. El modo no cuenta.
//   - El árbol de trabajo: el contenido que git commitearía. `git diff <blob> -- <ruta>`
//     aplica la conversión de fin de línea y no mira el índice, así que ve el cambio
//     aunque esté marcado `skip-worktree` o conserve tamaño y fecha. Se da el blob por
//     su id: con `<commit>:<ruta>`, git compara también el modo.
//     Con `core.autocrlf` y la spec commiteada en CRLF, git no la convierte al
//     commitearla, pero ese `git diff` sí: por eso los mismos bytes valen siempre.
// Si git no puede compararla, no se sabe: la ronda no es admisible.
function specFrenteAP({ gitTop, oid, spec, specRel }, commit) {
  const enP = oid(commit, specRel);
  if (!enP) return 'tardia-spec-sin-p';
  if (oid('HEAD', specRel) !== enP) return 'tardia-spec-cambiada';
  const cambios = ficherosCambiados(gitTop, [enP], specRel);
  if (!cambios) return 'tardia-spec-sin-comparar';
  return cambios.length && blobDe(fs.readFileSync(spec), enP.length) !== enP ? 'tardia-spec-cambiada' : null;
}
// El id que git da a un blob con estos bytes, sin convertir nada. `largo`: el de los
// ids del repo (40 en sha1, 64 en sha256).
const blobDe = (bytes, largo) => crypto.createHash(largo === 64 ? 'sha256' : 'sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');

// La ronda tardía (ADR-023 §3), para una spec en `hecho`. Lista todos los motivos.
function evaluarTardia({ resultado, desde, repo, cas }) {
  const { motivos } = resultado;
  const { gitTop, specRel, ledgerRel, ledgerEn } = repo;
  // `--desde` no aplica: no hay commit verificado ni frontera.
  if (desde !== undefined) motivos.push({ codigo: 'tardia-desde', desde: desde ?? '' });

  // Punto 2: el veredicto vigente del ledger en HEAD es un GREEN o uno de ronda tardía.
  const enHead = ledgerEn('HEAD');
  const vigente = enHead?.veredictos[0] ?? null;
  if (!enHead) motivos.push({ codigo: 'tardia-ledger-sin-head', ledger: ledgerRel });
  else if (!vigente) motivos.push({ codigo: 'tardia-sin-veredicto' });
  else if (vigente.tipo !== 'GREEN' && !vigente.tardia) motivos.push({ codigo: 'tardia-vigente', tipo: vigente.tipo, linea: vigente.linea });
  if (!vigente || (vigente.tipo !== 'GREEN' && !vigente.tardia)) return { ...resultado, admisible: false };

  // P: el primer commit de la historia del ledger que trae ese veredicto. Si hay
  // varios paralelos, la ronda tiene que cumplir las condiciones contra todos.
  const { primeros, ilegibles } = primerosConVeredicto(repo, vigente.texto);
  if (ilegibles.length) {
    motivos.push(...ilegibles);
    return { ...resultado, admisible: false };
  }
  if (!primeros.length) {
    motivos.push({ codigo: 'tardia-sin-p' });
    return { ...resultado, admisible: false };
  }
  resultado.parcial = primeros.map((x) => x.commit).join(', ');

  // Punto 2: la cabecera del veredicto vigente no ha cambiado en el ledger de trabajo.
  const hoy = repo.ledgerDeTrabajo();
  if (hoy.veredictos[0]?.texto !== vigente.texto) motivos.push({ codigo: 'tardia-veredicto-cambiado', commit: resultado.parcial });

  for (const { commit } of primeros) {
    // Punto 3: la spec es la de P, byte a byte, en HEAD y en el árbol de trabajo.
    const codigo = specFrenteAP(repo, commit);
    if (codigo) motivos.push({ codigo, spec: specRel, commit });
  }
  // Puntos 4 a 6: matriz y evidencia contra P, del lector.
  compararConTodos({ resultado, primeros, comparar: compararRondaTardia, cas, hoy });
  // Punto 6: el Commit de cada fila nueva existe y en él la spec ya está en hecho.
  for (const fila of resultado.nuevas) {
    const c = commitDeFila(repo, fila, motivos);
    if (!c) continue;
    const enC = gitTop('show', `${c}:${specRel}`);
    const estado = enC.ok ? parseFrontmatter(enC.out).data.estado : null;
    if (!enC.ok) motivos.push({ codigo: 'tardia-commit-sin-spec', ca: fila.ca, commit: fila.commit, linea: fila.linea, spec: specRel });
    else if (estado !== 'hecho') motivos.push({ codigo: 'tardia-commit-no-hecho', ca: fila.ca, commit: fila.commit, linea: fila.linea, estado: estado ?? '' });
  }
  return { ...resultado, admisible: motivos.length === 0 };
}

// Texto de un motivo, desde el catálogo del núcleo.
function textoMotivo(t, m, ledger) {
  if (m.codigo === 'ledger') {
    return t('ronda.motivo.ledger', { donde: m.donde, detalle: t(`valida.ledger.${m.error}`, { rel: ledger, ...m }) });
  }
  // CA-4.1: el mismo texto del catálogo que da valida.mjs, no una segunda redacción.
  if (m.codigo === 'evidencia') {
    return t(`valida.evidencia.${m.error}`, { rel: ledger, linea: m.linea, ca: m.ca, columna: m.columna, ...m.vars });
  }
  return t(`ronda.motivo.${m.codigo}`, m);
}

if (esEntrypoint(import.meta.url, process.argv[1])) {
  const [ruta] = process.argv.slice(2);
  const i = process.argv.indexOf('--desde');
  const desde = i === -1 ? undefined : process.argv[i + 1];
  try {
    const raiz = exigirProyectoSdd(ruta ?? process.cwd());
    const t = mensajesNucleo(resolverIdioma(raiz));
    if (!ruta || ruta.startsWith('--') || (i !== -1 && (!desde || desde.startsWith('--')))) {
      console.error(t('ronda.uso'));
      process.exit(1);
    }
    const r = evaluarRonda(ruta, desde);
    const tardia = r.tipo === 'tardia';
    if (!r.admisible) {
      console.error(t(tardia ? 'ronda.tardia.no-admisible' : 'ronda.no-admisible', { n: r.motivos.length }) + '\n'
        + r.motivos.map((m) => ` - ${textoMotivo(t, m, r.ledger)}`).join('\n'));
      process.exit(1);
    }
    const lineas = [tardia
      ? t('ronda.tardia.admisible', { ruta, parcial: r.parcial })
      : t('ronda.admisible', { ruta, desde: r.desde, parcial: r.parcial })];
    for (const ca of r.pendientes) {
      const filas = r.nuevas.filter((f) => f.ca === ca);
      lineas.push(` - ${t('ronda.juzgar', { ca, n: filas.length })}`);
      for (const f of filas) lineas.push(`     ${t('ronda.fila', { linea: f.linea, fila: `| ${f.celdas.join(' | ')} |` })}`);
    }
    console.log(lineas.join('\n'));
  } catch (e) {
    console.error(`[ronda-acotada] ${e.message}`);
    process.exit(1);
  }
}
