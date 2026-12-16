// SPEC-016 CA-3 — el árbol publicable se ensambla y valida EN LOCAL, sin publicar
// nada. El layout es el de ADR-010 §2, con los árboles por harness en la RAÍZ (no
// bajo dist/, para que el .gitignore de la fuente no interfiera) y el catálogo de
// Claude Code apuntando al hermano relativo ./claude-code.
//
// Cubre además, en local, la parte comprobable de CA-4b (el árbol publicado es
// byte-idéntico al de dist/ del mismo commit) y de CA-6a (los ficheros de una
// publicación no activan ninguna capa del pre-commit: publicar no necesita
// --no-verify ni SDD_SKIP_GATE=1, ADR-010 §9).
//
// SPEC-041 (ADR-024): el árbol lleva los cuatro adaptadores, y HARNESSES tiene que
// coincidir con los directorios de adapters/.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { ensambla, verificaLayout, readme, LAYOUT_RAIZ, HARNESSES } from '../publica.mjs';
import { walk } from '../checks/_util.mjs';

const REPO = path.dirname(path.dirname(path.dirname(fileURLToPath(import.meta.url))));
const leeJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

function snapshot(dir) {
  return walk(dir).map((f) => {
    const rel = path.relative(dir, f).replaceAll('\\', '/');
    return `${rel}:${crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')}`;
  }).sort();
}

const tmp = (etiqueta) => fs.mkdtempSync(path.join(os.tmpdir(), `sdd-pub-${etiqueta}-`));

// El árbol se ensambla una vez y se reutiliza: copiar los adaptadores es caro.
const OUT = ensambla({ outDir: tmp('layout') });

test('CA-3: el árbol de publicación contiene EXACTAMENTE el layout de ADR-010 §2', () => {
  assert.deepEqual(fs.readdirSync(OUT).sort(), [...LAYOUT_RAIZ].sort());
});

test('CA-3: verificaLayout acepta el árbol y no confunde el .git del worktree con contenido', () => {
  assert.deepEqual(verificaLayout(OUT), { ok: true, errores: [] });
  // Un worktree trae un fichero-puntero .git: es infraestructura, no publicación.
  fs.writeFileSync(path.join(OUT, '.git'), 'gitdir: /ruta/al/repo\n');
  try {
    assert.deepEqual(verificaLayout(OUT), { ok: true, errores: [] });
  } finally {
    fs.rmSync(path.join(OUT, '.git'));
  }
});

test('CA-3: verificaLayout FALLA si sobra o falta algo en la raíz', () => {
  fs.writeFileSync(path.join(OUT, 'intruso.txt'), 'x');
  try {
    const { ok, errores } = verificaLayout(OUT);
    assert.equal(ok, false);
    assert.match(errores.join('\n'), /sobra 'intruso\.txt'/);
  } finally {
    fs.rmSync(path.join(OUT, 'intruso.txt'));
  }
});

test('CA-3: los árboles por harness cuelgan de la RAÍZ, no de dist/', () => {
  assert.ok(!fs.existsSync(path.join(OUT, 'dist')), 'el árbol publicado no debe tener dist/');
  for (const h of HARNESSES) {
    assert.ok(fs.existsSync(path.join(OUT, h)), `falta ${h}/ en la raíz del árbol publicado`);
    assert.ok(fs.existsSync(path.join(OUT, h, 'core', 'roles', 'es', 'sdd-implementador.md')),
      `${h}: el núcleo no viaja dentro del árbol publicado`);
  }
});

test('CA-3: el marketplace.json declara source "./claude-code" y NO declara version', () => {
  const mk = leeJson(path.join(OUT, '.claude-plugin', 'marketplace.json'));
  const plugin = (mk.plugins ?? []).find((p) => p.name === 'tremen-sdd');
  assert.ok(plugin, 'el catálogo no declara el plugin tremen-sdd');
  assert.equal(plugin.source, './claude-code');
  assert.equal(plugin.version, undefined, 'la entrada del marketplace no debe declarar version (ADR-010 §4)');
  // El source relativo tiene que resolver DENTRO del mismo ref.
  assert.ok(fs.existsSync(path.join(OUT, plugin.source, '.claude-plugin', 'plugin.json')),
    'el source relativo no resuelve a un plugin dentro del ref publicado');
  // `claude plugin validate` avisa si el catálogo no se describe: el consumidor
  // no debe recibir warnings del CLI al añadir el marketplace publicado.
  assert.ok(mk.description, 'el catálogo publicado no declara description (warning de claude plugin validate)');
});

test('CA-3: hay un PROVENANCE.json en la raíz y otro dentro de cada árbol por harness', () => {
  const raiz = leeJson(path.join(OUT, 'PROVENANCE.json'));
  assert.equal(raiz.version, leeJson(path.join(REPO, 'package.json')).version);
  assert.match(raiz.commit, /^[0-9a-f]{40}$/);
  assert.match(raiz.fecha, /Z$/);
  assert.deepEqual(raiz.harnesses, HARNESSES);
  for (const h of HARNESSES) {
    const prov = leeJson(path.join(OUT, h, 'PROVENANCE.json'));
    assert.equal(prov.harness, h);
    assert.equal(prov.commit, raiz.commit);
    assert.equal(prov.version, raiz.version);
  }
});

test('CA-3: el README.md es generado y declara que la rama no se edita a mano', () => {
  const readme = fs.readFileSync(path.join(OUT, 'README.md'), 'utf8');
  assert.match(readme, /generad/i, 'el README no declara que el ref es generado');
  assert.match(readme, /no se edita a mano/i, 'el README no declara que no se edita a mano');
  assert.ok(readme.includes(leeJson(path.join(OUT, 'PROVENANCE.json')).commit), 'el README no cita el commit de fuente');
  // El ref es obligatorio: sin `#ref` se apunta a main, cuyo catálogo referencia
  // una ruta de build inexistente en un clon (hazard conocido, ADR-010 §6).
  assert.match(readme, /marketplace add [^\n]*#v/, 'el README documenta marketplace add sin #ref');
  // Hallazgo ejercido: en Windows core.autocrlf reescribe el checkout y la
  // comparación byte a byte deja de cuadrar si no se desactiva.
  assert.match(readme, /core\.autocrlf=false/, 'el README no avisa de la conversión de finales de línea');
});

test('CA-4b: cada árbol publicado es byte-idéntico a su dist/<harness> del mismo commit', () => {
  for (const h of HARNESSES) {
    assert.deepEqual(snapshot(path.join(OUT, h)), snapshot(path.join(REPO, 'dist', h)), `${h} difiere de dist/${h}`);
  }
});

test('CA-3: ensamblar dos veces da un árbol byte-idéntico (el ensamblado no aporta no-determinismo)', () => {
  const a = ensambla({ outDir: tmp('det') });
  const b = ensambla({ outDir: tmp('det') });
  assert.deepEqual(snapshot(b), snapshot(a));
});

test('CA-3: ensambla FALLA si falta el build de algún harness (no publica un árbol a medias)', () => {
  const repoFalso = tmp('sinbuild');
  fs.mkdirSync(path.join(repoFalso, 'dist'), { recursive: true });
  fs.writeFileSync(path.join(repoFalso, 'package.json'), '{"version":"0.0.1"}');
  assert.throws(() => ensambla({ repoRoot: repoFalso, outDir: tmp('sinbuild-out') }), /build/i);
});

// --- SPEC-041 CA-1 / ADR-024: un árbol por adaptador ---

// Escrita aquí a propósito, sin importarla de publica.mjs: si se importara, quitar un
// harness de la lista dejaría el test en verde.
const CUATRO = ['antigravity', 'claude-code', 'kimi-code', 'opencode'];

test('SPEC-041 CA-1.1: la raíz contiene exactamente el catálogo, la procedencia, el README y los cuatro adaptadores', () => {
  assert.deepEqual(fs.readdirSync(OUT).sort(), ['.claude-plugin', 'PROVENANCE.json', 'README.md', ...CUATRO].sort());
});

test('SPEC-041 CA-1.2: la procedencia de la raíz lista los cuatro y la de antigravity/ lleva la misma version y commit', () => {
  const raiz = leeJson(path.join(OUT, 'PROVENANCE.json'));
  assert.deepEqual([...raiz.harnesses].sort(), CUATRO);
  const prov = leeJson(path.join(OUT, 'antigravity', 'PROVENANCE.json'));
  assert.equal(prov.harness, 'antigravity');
  assert.equal(prov.version, raiz.version);
  assert.equal(prov.commit, raiz.commit);
});

test('SPEC-041 CA-1.3: antigravity/ es byte-idéntico a dist/antigravity/', () => {
  assert.deepEqual(snapshot(path.join(OUT, 'antigravity')), snapshot(path.join(REPO, 'dist', 'antigravity')));
});

test('SPEC-041 CA-1.4: verificaLayout falla si falta antigravity/ en la raíz, y lo nombra', () => {
  const dir = tmp('sin-antigravity');
  for (const e of fs.readdirSync(OUT)) {
    if (e !== 'antigravity') fs.cpSync(path.join(OUT, e), path.join(dir, e), { recursive: true });
  }
  assert.deepEqual(verificaLayout(dir), { ok: false, errores: ["falta 'antigravity' en la raíz del árbol publicado"] });
});

// Diferencias entre la lista de publica.mjs y los directorios de adapters/ (ADR-024 §2).
function erroresHarnesses(lista, adaptadores) {
  return [
    ...adaptadores.filter((a) => !lista.includes(a)).map((a) => `adapters/${a} no está en HARNESSES de tools/publica.mjs: no se publicaría (ADR-024 §2)`),
    ...lista.filter((h) => !adaptadores.includes(h)).map((h) => `HARNESSES de tools/publica.mjs nombra '${h}', que no existe en adapters/ (ADR-024 §2)`),
  ];
}

test('SPEC-041 CA-1.5: HARNESSES coincide con los directorios de adapters/', () => {
  const adaptadores = fs.readdirSync(path.join(REPO, 'adapters'), { withFileTypes: true })
    .filter((e) => e.isDirectory()).map((e) => e.name);
  assert.deepEqual(erroresHarnesses(HARNESSES, adaptadores), []);
  // Control: la comparación nombra el que falta y el que sobra.
  assert.match(erroresHarnesses(HARNESSES, [...adaptadores, 'quinto']).join('\n'), /adapters\/quinto no está/);
  assert.match(erroresHarnesses([...HARNESSES, 'fantasma'], adaptadores).join('\n'), /nombra 'fantasma'/);
});

test('SPEC-041 CA-1.6: el catálogo sigue declarando un solo plugin, con source ./claude-code', () => {
  const mk = leeJson(path.join(OUT, '.claude-plugin', 'marketplace.json'));
  assert.deepEqual(mk.plugins.map((p) => p.source), ['./claude-code']);
});

// --- SPEC-041 CA-2: el README publicado explica cómo se instala Antigravity ---

const README = readme({ version: '9.8.7', commit: 'c'.repeat(40), fecha: '2026-01-01T00:00:00.000Z' });

// El bloque de Antigravity: desde su título en negrita hasta el párrafo que cierra «Cómo se instala».
function bloqueAntigravity() {
  const instala = README.slice(README.indexOf('## Cómo se instala'), README.indexOf('## Comparar bytes'));
  const i = instala.indexOf('**Google Antigravity**');
  assert.ok(i >= 0, '«Cómo se instala» no tiene un bloque para Google Antigravity');
  const fin = instala.indexOf('No hace falta `npm install`', i);
  assert.ok(fin > i, 'el bloque de Antigravity tiene que ir antes del párrafo final de «Cómo se instala»');
  return instala.slice(i, fin);
}

test('SPEC-041 CA-2.1: la tabla «Qué hay aquí» tiene una fila para antigravity/', () => {
  const tabla = README.slice(README.indexOf('## Qué hay aquí'), README.indexOf('## Cómo se instala'));
  assert.match(tabla, /^\| `antigravity\/` \| [^|\n]*Google Antigravity[^|\n]* \|$/m);
});

test('SPEC-041 CA-2.2 y CA-2.3: clona el tag, crea cada destino de ADR-013 §1 y copia en él <tmp>/antigravity/.', () => {
  const b = bloqueAntigravity();
  assert.match(b, /git clone --depth 1 --single-branch --branch v9\.8\.7 \\\n\s+https:\/\/github\.com\/tremen-dev\/tremen-sdd\.git <tmp>/);
  for (const destino of ['<proyecto>/.agents/plugins/tremen-sdd', '~/.gemini/config/plugins/tremen-sdd']) {
    const crea = b.indexOf(`mkdir -p ${destino}\n`);
    const copia = b.indexOf(`cp -r <tmp>/antigravity/. ${destino}/\n`);
    assert.ok(crea >= 0, `no crea ${destino}`);
    assert.ok(copia > crea, `no copia en ${destino} después de crearlo`);
  }
});

test('SPEC-041 CA-2.4: el bloque de Antigravity no pide npm install ni npm run build', () => {
  assert.doesNotMatch(bloqueAntigravity(), /npm (install|run)/);
});

test('SPEC-041 CA-2.5 (cambiado por SPEC-042 CA-9): el bloque dice dónde está comprobado que los hooks bloquean', () => {
  const b = bloqueAntigravity().replace(/\s+/g, ' ');
  // SPEC-042 CA-9.1: fuera el aviso.
  assert.doesNotMatch(b, /límite conocido|hooks\/hooks\.json|no está comprobado que bloqueen/i);
  // SPEC-042 CA-9.2: la versión y la fecha de la prueba real, y lo que no cubrió.
  assert.match(b, /Los hooks bloquean [^.]*CLI `agy` 1\.5\.32[^.]*2026-12-16/);
  assert.match(b, /La App y el IDE no están comprobados/);
  // SPEC-042 CA-9.3: cómo se actualiza.
  assert.match(b, /Al actualizar, borra antes la carpeta `tremen-sdd\/` del destino/);
});

test('SPEC-041 CA-2.6: las instrucciones de Claude Code, Kimi Code y opencode son las de v0.6.1', () => {
  // Copiado del README del tag v0.6.1; solo cambia la versión.
  const anterior = `## Cómo se instala

**Claude Code** (el \`#ref\` es obligatorio: sin él se apunta a \`main\`, cuyo
catálogo referencia una ruta de build que no existe en un clon):

\`\`\`
claude plugin marketplace add https://github.com/tremen-dev/tremen-sdd.git#v9.8.7
claude plugin install tremen-sdd@tremen-sdd
\`\`\`

**Kimi Code y opencode** (sin marketplace: se obtiene el ref por git plano y se
copia el árbol a su destino nativo, ADR-003 §6 y ADR-007):

\`\`\`
git clone --depth 1 --single-branch --branch v9.8.7 \\
  https://github.com/tremen-dev/tremen-sdd.git <tmp>
cp -r <tmp>/opencode/. <proyecto>/.opencode/
\`\`\`
`;
  assert.ok(README.includes(anterior), 'han cambiado las instrucciones de Claude Code, Kimi Code u opencode');
});

// --- CA-6a / ADR-010 §9: los gates no se DISPARAN sobre un commit de publicación ---

test('CA-6a: ningún fichero de la publicación cae bajo las rutasVigiladas (require-spec no se activa)', () => {
  const vigiladas = (leeJson(path.join(REPO, '.sdd.json')).rutasVigiladas ?? [])
    .map((r) => (r.endsWith('/') ? r : r + '/'));
  const infractores = walk(OUT)
    .map((f) => path.relative(OUT, f).replaceAll('\\', '/'))
    .filter((rel) => vigiladas.some((v) => rel.startsWith(v)));
  assert.deepEqual(infractores, [], 'hay ficheros publicados bajo rutasVigiladas: require-spec se activaría');
});

test('CA-6a: ningún fichero de la publicación es un artefacto SDD bajo docs/ (la capa de coherencia no se activa)', () => {
  const esArtefacto = (rel) => rel.startsWith('docs/') && rel.endsWith('.md')
    && (path.basename(rel) === '_epica.md' || /^(EPIC|SPEC|TASK|ADR)-(\d{3}|FIX|INFRA|MANT|MEJORA)/.test(path.basename(rel)));
  const infractores = walk(OUT)
    .map((f) => path.relative(OUT, f).replaceAll('\\', '/'))
    .filter(esArtefacto);
  assert.deepEqual(infractores, [], 'hay artefactos SDD en la publicación: la capa de coherencia se activaría');
});
