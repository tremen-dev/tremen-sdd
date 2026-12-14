import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { TRANSITIONS } from '../scripts/estado.mjs';
import { parseFrontmatter } from '../lib/frontmatter.mjs';
import { fixtureWorktrees, dirEpica } from './_worktrees-fixtures.mjs';

// SPEC-035 CA-2…CA-7: el CLI de estado.mjs acepta el id del artefacto, tiene
// --help y da la sintaxis en sus errores de uso. Proyectos temporales con la
// disposición de scaffold.mjs; nunca el árbol real.
const CORE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const ESTADO = path.join(CORE, 'scripts', 'estado.mjs');
const CAT = JSON.parse(fs.readFileSync(path.join(CORE, 'mensajes', 'es', 'mensajes.json'), 'utf8'));
const USO = 'estado.mjs <ruta|ID> <estado> [--por <quién>]';
const SDD_JSON = { idioma: 'es', rutasVigiladas: ['src/'], linter: 'none', gates: { requireSpec: true, protegeVerdad: true, calidad: true } };

const fm = (id, tipo, extra = '') => `---\nid: ${id}\ntipo: ${tipo}\n${extra}estado: borrador\nhistorial:\n`
  + `  - {estado: borrador, fecha: 2026-12-01, por: sdd-arquitecto}\n---\n# ${id}\n`;

const ARTEFACTOS = {
  'docs/epicas/EPIC-001-x/_epica.md': fm('EPIC-001', 'epica'),
  'docs/epicas/EPIC-FIX/_epica.md': fm('EPIC-FIX', 'epica'),
  'docs/epicas/EPIC-001-x/SPEC-001-alta.md': fm('SPEC-001', 'spec', 'epica: EPIC-001\n'),
  'docs/epicas/EPIC-001-x/SPEC-001-alta.ledger.md': '---\nid: SPEC-001\ntipo: ledger\nepica: EPIC-001\n---\n# Ledger\n',
  'docs/epicas/EPIC-001-x/SPEC-010-diez.md': fm('SPEC-010', 'spec', 'epica: EPIC-001\n'),
  'docs/epicas/EPIC-001-x/TASK-001-logo.md': fm('TASK-001', 'task', 'epica: EPIC-001\n'),
  'docs/adr/ADR-001-usar-x.md': fm('ADR-001', 'adr'),
};
const DUPLICADO = {
  'docs/epicas/EPIC-001-x/SPEC-002-a.md': fm('SPEC-002', 'spec', 'epica: EPIC-001\n'),
  'docs/epicas/EPIC-FIX/SPEC-002-b.md': fm('SPEC-002', 'spec', 'epica: EPIC-FIX\n'),
};

function proyecto({ duplicado = false, sddJson = SDD_JSON } = {}) {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-estado-id-')));
  if (sddJson) fs.writeFileSync(path.join(dir, '.sdd.json'), JSON.stringify(sddJson));
  for (const [rel, txt] of Object.entries({ ...ARTEFACTOS, ...(duplicado ? DUPLICADO : {}) })) {
    const f = path.join(dir, ...rel.split('/'));
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, txt);
  }
  return dir;
}

const abs = (dir, rel) => path.join(dir, ...rel.split('/'));

// Contenido de todos los ficheros bajo `dir`, sin .git (para «sin cambios en disco»).
function foto(dir) {
  const out = {};
  for (const e of fs.readdirSync(dir, { recursive: true, withFileTypes: true })) {
    const p = path.join(e.parentPath ?? e.path, e.name);
    if (p.split(path.sep).includes('.git')) continue;
    if (e.isFile()) out[path.relative(dir, p)] = fs.readFileSync(p, 'utf8');
  }
  return out;
}

const corre = (args, cwd, script = ESTADO) => spawnSync(process.execPath, [script, ...args], { cwd, encoding: 'utf8' });

// Los ficheros que han cambiado entre dos fotos.
const cambiados = (antes, despues) => Object.keys({ ...antes, ...despues }).filter((k) => antes[k] !== despues[k]).sort();

// --- CA-2 ---------------------------------------------------------------------

const CASOS_CA2 = [
  ['(a) SPEC-001 desde la raíz', ['SPEC-001', 'aprobada', '--por', 'Alberto'], '', 'docs/epicas/EPIC-001-x/SPEC-001-alta.md'],
  ['(b) SPEC-001 desde docs/epicas/', ['SPEC-001', 'aprobada', '--por', 'Alberto'], 'docs/epicas', 'docs/epicas/EPIC-001-x/SPEC-001-alta.md'],
  ['(c) ADR-001', ['ADR-001', 'aprobada', '--por', 'Alberto'], '', 'docs/adr/ADR-001-usar-x.md'],
  ['(c) EPIC-FIX', ['EPIC-FIX', 'aprobada', '--por', 'Alberto'], '', 'docs/epicas/EPIC-FIX/_epica.md'],
  ['(c) EPIC-001', ['EPIC-001', 'aprobada', '--por', 'Alberto'], '', 'docs/epicas/EPIC-001-x/_epica.md'],
  ['(c) TASK-001', ['TASK-001', 'aprobada', '--por', 'Alberto'], '', 'docs/epicas/EPIC-001-x/TASK-001-logo.md'],
  ['(d) --por delante', ['--por', 'Alberto', 'SPEC-001', 'aprobada'], '', 'docs/epicas/EPIC-001-x/SPEC-001-alta.md'],
];

for (const [caso, args, sub, objetivo] of CASOS_CA2) {
  test(`SPEC-035 CA-2 ${caso}: con el id, la misma transición que con la ruta`, () => {
    const conId = proyecto();
    const conRuta = proyecto();
    const antes = foto(conId);
    const cwd = abs(conId, sub);
    const r = corre(args, cwd);
    assert.equal(r.status, 0, r.stderr);
    const rRuta = corre([abs(conRuta, objetivo), 'aprobada', '--por', 'Alberto'], conRuta);
    assert.equal(rRuta.status, 0, rRuta.stderr);
    const despues = foto(conId);
    const rel = path.relative(conId, abs(conId, objetivo));
    assert.deepEqual(cambiados(antes, despues), [rel], 'solo cambia el fichero resuelto (el ledger tampoco)');
    assert.equal(despues[rel], fs.readFileSync(abs(conRuta, objetivo), 'utf8'), 'igual que con la ruta');
    const { data } = parseFrontmatter(despues[rel]);
    assert.equal(data.estado, 'aprobada');
    assert.equal(data['aprobada-por'], 'Alberto');
    assert.equal(data.historial.at(-1).estado, 'aprobada');
    // CA-2.2: el mensaje de éxito nombra la ruta del fichero resuelto.
    assert.ok(r.stdout.includes(path.relative(cwd, abs(conId, objetivo))), r.stdout);
  });
}

test('SPEC-035 CA-2 (e): la firma inválida da el mismo error con el id y con la ruta, sin cambios', () => {
  const dir = proyecto();
  const antes = foto(dir);
  const rId = corre(['SPEC-001', 'aprobada', '--por', 'sdd-arquitecto'], dir);
  const rRuta = corre(['docs/epicas/EPIC-001-x/SPEC-001-alta.md', 'aprobada', '--por', 'sdd-arquitecto'], dir);
  assert.notEqual(rId.status, 0);
  assert.equal(rId.status, rRuta.status);
  assert.equal(rId.stderr, rRuta.stderr);
  assert.match(rId.stderr, /Firma inválida/);
  assert.deepEqual(foto(dir), antes);
});

test('SPEC-035 CA-2: las guardas de transition() se aplican igual con el id (sin aprobación humana)', () => {
  const dir = proyecto();
  const antes = foto(dir);
  const rId = corre(['SPEC-001', 'en-progreso', '--por', 'sdd-implementador'], dir);
  const rRuta = corre(['docs/epicas/EPIC-001-x/SPEC-001-alta.md', 'en-progreso', '--por', 'sdd-implementador'], dir);
  assert.notEqual(rId.status, 0);
  assert.equal(rId.status, rRuta.status);
  assert.equal(rId.stderr, rRuta.stderr);
  assert.deepEqual(foto(dir), antes);
});

// --- CA-3 ---------------------------------------------------------------------

test('SPEC-035 CA-3.1: un id ambiguo nombra el id y las dos rutas, y no elige', () => {
  const dir = proyecto({ duplicado: true });
  const antes = foto(dir);
  const r = corre(['SPEC-002', 'aprobada', '--por', 'Alberto'], dir);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /SPEC-002/);
  for (const rel of Object.keys(DUPLICADO)) assert.ok(r.stderr.includes(path.relative(dir, abs(dir, rel))), `${rel} en ${r.stderr}`);
  assert.deepEqual(foto(dir), antes);
});

test('SPEC-035 CA-3.2: un id inexistente nombra el id y el docs/ en el que lo ha buscado', () => {
  const dir = proyecto({ duplicado: true });
  const antes = foto(dir);
  const r = corre(['SPEC-999', 'aprobada', '--por', 'Alberto'], abs(dir, 'docs/epicas'));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /SPEC-999/);
  assert.ok(r.stderr.includes(path.join(dir, 'docs')), r.stderr);
  assert.doesNotMatch(r.stderr, /ENOENT/);
  assert.deepEqual(foto(dir), antes);
});

for (const arg of ['docs/no-existe.md', 'spec-001', 'docs/epicas']) {
  test(`SPEC-035 CA-3.3: '${arg}' no es un fichero que exista ni un id: error claro con la línea de uso`, () => {
    const dir = proyecto({ duplicado: true });
    const antes = foto(dir);
    const r = corre([arg, 'aprobada', '--por', 'Alberto'], dir);
    assert.notEqual(r.status, 0);
    assert.ok(r.stderr.includes(arg), r.stderr);
    assert.ok(r.stderr.includes(USO), r.stderr);
    assert.doesNotMatch(r.stderr, /ENOENT|EISDIR/);
    assert.deepEqual(foto(dir), antes);
  });
}

test('SPEC-035 CA-3.4: un fichero que existe se toma como ruta aunque tenga forma de id', () => {
  const dir = proyecto();
  fs.writeFileSync(path.join(dir, 'SPEC-001'), fm('SPEC-001', 'spec', 'epica: EPIC-001\n'));
  const antes = foto(dir);
  const r = corre(['SPEC-001', 'aprobada', '--por', 'Alberto'], dir);
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(cambiados(antes, foto(dir)), ['SPEC-001']);
});

// --- CA-4 ---------------------------------------------------------------------

test('SPEC-035 CA-4: el id se resuelve en el árbol del directorio actual, también en un worktree', () => {
  const { P, W1 } = fixtureWorktrees();
  const spec = path.join(dirEpica(W1), 'SPEC-001-x.md');
  const fotoP = foto(P);
  const fotoW1 = foto(W1);

  // (b) desde P, donde no hay ninguna spec: error de CA-3.2 y W1 no cambia.
  const rP = corre(['SPEC-001', 'en-progreso', '--por', 'sdd-implementador'], P);
  assert.notEqual(rP.status, 0);
  assert.match(rP.stderr, /SPEC-001/);
  assert.ok(rP.stderr.includes(path.join(P, 'docs')), rP.stderr);
  assert.doesNotMatch(rP.stderr, /ENOENT/);
  assert.deepEqual(foto(W1), fotoW1, '(b) W1 no cambia');
  assert.deepEqual(foto(P), fotoP, '(b) P no cambia');

  // (a) desde W1: cambia el fichero de W1 y ningún fichero de P.
  const rW1 = corre(['SPEC-001', 'en-progreso', '--por', 'sdd-implementador'], W1);
  assert.equal(rW1.status, 0, rW1.stderr);
  assert.equal(parseFrontmatter(fs.readFileSync(spec, 'utf8')).data.estado, 'en-progreso');
  assert.deepEqual(cambiados(fotoW1, foto(W1)), [path.relative(W1, spec)]);
  assert.deepEqual(foto(P), fotoP, '(a) ningún fichero de P cambia');
});

// --- CA-5 ---------------------------------------------------------------------

for (const [caso, args] of [['(a)', ['--help']], ['(b)', ['-h']], ['(c)', ['SPEC-001', 'aprobada', '--por', 'Alberto', '--help']]]) {
  test(`SPEC-035 CA-5 ${caso}: ${args.join(' ')} escribe la ayuda en stdout y no cambia nada`, () => {
    const dir = proyecto();
    const antes = foto(dir);
    const r = corre(args, dir);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stderr, '');
    assert.deepEqual(foto(dir), antes, 'con --help no hay transición');
    const ayuda = r.stdout;
    assert.ok(ayuda.startsWith(USO), `empieza por la línea de uso: ${JSON.stringify(ayuda.slice(0, 80))}`);
    for (const forma of ['SPEC-NNN', 'TASK-NNN', 'ADR-NNN', 'EPIC-NNN', 'EPIC-FIX']) assert.ok(ayuda.includes(forma), forma);
    assert.match(ayuda, /bucket/);
    for (const estado of Object.keys(TRANSITIONS)) assert.ok(ayuda.includes(estado), `nombra el estado ${estado}`);
    for (const clave of ['estado.motivo-firma-aprobada', 'estado.motivo-firma-hecho', 'estado.motivo-firma-hecho-epica']) {
      assert.ok(ayuda.includes(CAT[clave]), `reutiliza ${clave}`);
    }
  });
}

test('SPEC-035 CA-5.4: la ayuda da las transiciones permitidas de cada estado de TRANSITIONS', () => {
  const r = corre(['--help'], proyecto());
  for (const [actual, permitidas] of Object.entries(TRANSITIONS)) {
    const linea = r.stdout.split(/\r?\n/).find((l) => l.trim().startsWith(`${actual} -> `));
    assert.ok(linea, `línea de ${actual}`);
    for (const p of permitidas) assert.ok(linea.includes(p), `${actual} -> ${p}`);
  }
});

// --- CA-6 ---------------------------------------------------------------------

const CASOS_CA6 = [
  ['(a) sin argumentos', [], 'estado.cli-falta-ruta'],
  ['(b) solo SPEC-001', ['SPEC-001'], 'estado.cli-falta-estado'],
  ['(c) --por sin valor', ['SPEC-001', 'aprobada', '--por'], 'estado.cli-falta-por'],
  ['(d) opción desconocida', ['SPEC-001', 'aprobada', '--por', 'Alberto', '--nota', 'x'], 'estado.cli-opcion-desconocida'],
];

for (const [caso, args, clave] of CASOS_CA6) {
  test(`SPEC-035 CA-6 ${caso}: error con la sintaxis y sin cambios`, () => {
    const dir = proyecto();
    const antes = foto(dir);
    const r = corre(args, dir);
    assert.notEqual(r.status, 0);
    assert.ok(r.stderr.includes(USO), r.stderr);
    assert.ok(r.stderr.includes(CAT[clave].replace(/\{[^}]+\}.*$/s, '')), `dice qué falta (${clave}): ${r.stderr}`);
    if (clave === 'estado.cli-opcion-desconocida') assert.ok(r.stderr.includes('--nota'), 'nombra la opción desconocida');
    assert.deepEqual(foto(dir), antes);
  });
}

test('SPEC-035 CA-6 (e): sin --por se comporta como hoy (firma «desconocido»)', () => {
  const dir = proyecto();
  const antes = foto(dir);
  const r = corre(['SPEC-001', 'aprobada'], dir);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /--por 'desconocido'/);
  assert.doesNotMatch(r.stderr, /Uso:/);
  assert.deepEqual(foto(dir), antes);
});

// --- CA-7.1 -------------------------------------------------------------------

for (const args of [['SPEC-001', 'aprobada'], ['--help'], []]) {
  test(`SPEC-035 CA-7.1: sin .sdd.json, «estado.mjs ${args.join(' ')}» se para en la barrera`, () => {
    const dir = proyecto({ sddJson: null });
    const antes = foto(dir);
    const r = corre(args, dir);
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /\.sdd\.json/);
    assert.equal(r.stdout, '', 'ni ayuda ni transición');
    assert.deepEqual(foto(dir), antes, 'no crea ficheros');
  });
}

// --- CA-7.3 -------------------------------------------------------------------

test('SPEC-035 CA-7.3: con idioma zz, la ayuda y el error de id inexistente salen del catálogo zz', () => {
  const MARCA = '[zz] ';
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-zz-estado-'));
  const core = path.join(raiz, 'core');
  fs.cpSync(CORE, core, { recursive: true });
  fs.cpSync(path.join(core, 'roles', 'es'), path.join(core, 'roles', 'zz'), { recursive: true });
  fs.mkdirSync(path.join(core, 'mensajes', 'zz'), { recursive: true });
  fs.writeFileSync(path.join(core, 'mensajes', 'zz', 'mensajes.json'),
    JSON.stringify(Object.fromEntries(Object.entries(CAT).map(([k, v]) => [k, MARCA + v]))));
  const dir = proyecto({ sddJson: { ...SDD_JSON, idioma: 'zz' } });
  const script = path.join(core, 'scripts', 'estado.mjs');

  const ayuda = corre(['--help'], dir, script);
  assert.equal(ayuda.status, 0, ayuda.stderr);
  // La ayuda zz envuelve la línea de uso zz: las dos claves salen del catálogo zz.
  assert.ok(ayuda.stdout.startsWith(MARCA + MARCA + USO), ayuda.stdout.slice(0, 80));
  assert.ok(ayuda.stdout.includes(MARCA + CAT['estado.motivo-firma-aprobada']));

  const error = corre(['SPEC-999', 'aprobada', '--por', 'Alberto'], dir, script);
  assert.notEqual(error.status, 0);
  assert.ok(error.stderr.startsWith(`[estado] ${MARCA}`), error.stderr);
  assert.match(error.stderr, /SPEC-999/);
});
