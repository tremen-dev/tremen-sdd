// Fixtures compartidas de los tests de SPEC-037 (no es un test: no lo recoge el
// glob *.test.mjs). La fixture F de la spec y proyectos temporales con
// .sdd.json; nunca el árbol real.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const CORE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
export const VALIDA = path.join(CORE, 'scripts', 'valida.mjs');
export const ESTADO = path.join(CORE, 'scripts', 'estado.mjs');
export const TABLERO = path.join(CORE, 'scripts', 'tablero.mjs');

// El cuerpo de la fixture F (SPEC-037, «Criterios de aceptación»).
export const CUERPO_F = [
  '# SPEC-001 — Fixture F', '',
  '## Criterios de aceptación', '',
  '### CA-1 — Automático',
  '- **Given**: …', '',
  '### CA-2 [manual] — Bloquea',
  '- `ejecuta`: humano',
  '- `bloquea-hecho`: sí',
  '- `comprobacion`: el panel muestra el recurso', '',
  '### CA-3 [manual] — Borrado en producción',
  '- `ejecuta`: humano',
  '- `bloquea-hecho`: no',
  '- `cuando`: tras-merge',
  '- `comprobacion`: tras el merge, la consulta de usuarios de prueba devuelve 0', '',
  '### CA-4 [manual] — Una semana de métricas',
  '- `ejecuta`: orquestador',
  '- `bloquea-hecho`: no',
  '- `cuando`: tras-merge',
  '- `comprobacion`: 7 días después del borrado, la tasa de errores es menor que 0,1 %',
  '- `depende-de`: CA-3', '',
  '### CA-5 [manual] — Con una app anterior',
  '- `ejecuta`: humano',
  '- `bloquea-hecho`: no',
  '- `comprobacion`: la app anterior abre la pantalla nueva sin error', '',
  '### CA-6 — Automático que no bloquea',
  '- `bloquea-hecho`: no', '',
].join('\n');

// Una spec que no es del modelo (ningún CA [manual]).
export const CUERPO_SIN_MODELO = ['# SPEC-001', '', '### CA-1 — Automático', '- **Given**: …', '',
  '### CA-2 — Otro', '- `bloquea-hecho`: no', ''].join('\n');

export const ESTADOS_F = { 'CA-1': '✅', 'CA-2': '✅', 'CA-3': '⏳', 'CA-4': '⏳', 'CA-5': '✅', 'CA-6': '⚠️' };
export const EVIDENCIA_F = [
  '| CA-2 | | Alberto Fojo | el panel muestra el recurso | 1a2b3c4 | 2026-12-09 | |',
  '| CA-5 | | Alberto Fojo | la app anterior abre la pantalla nueva sin error | 1a2b3c4 | 2026-12-09 | |',
];
export const CASILLAS_F = [
  'Texto libre: no es una casilla.',
  '- [ ] CA-3 — borrar las cuentas de prueba',
  '- [ ] **CA-4** (`desde 2026-12-20`) — empieza a contar tras el borrado',
  '- [x] CA-5',
];
// La línea `- [ ] CA-6` dentro de un bloque de código de la sección.
export const CODIGO_F = ['', '```', '- [ ] CA-6', '```'];

// Ledger de F. `estados`: la matriz ({ CA: celda }) o null (sin matriz).
// `casillas`: líneas de la sección de casillas o null (sin la sección).
// `veredicto`: líneas de la sección del veredicto (SPEC-038; por defecto, vacía).
export function ledgerF({ estados = ESTADOS_F, evidencia = EVIDENCIA_F, casillas = CASILLAS_F, codigo = CODIGO_F, veredicto = [] } = {}) {
  const filas = Object.entries(estados ?? {}).map(([ca, e]) => `| ${ca} | x.mjs | x.test.mjs | ok | ${e} |`);
  return [
    '---', 'id: SPEC-001', 'tipo: ledger', 'epica: EPIC-001', '---', '# Ledger — SPEC-001', '',
    '## Resumen', '- Fase: x', '',
    ...(estados === null ? [] : ['## Matriz de criterios de aceptación', '<!-- sdd-seccion: matriz -->',
      '| CA | Implementado (fichero) | Test (fichero/caso) | Verif. | Estado |', '|---|---|---|---|---|', ...filas, '']),
    '## Evidencia de CA manuales', '<!-- sdd-seccion: evidencia -->',
    '| CA | Entorno | Ejecutó | Observado | Commit | Fecha | Notas |', '|---|---|---|---|---|---|---|', ...evidencia, '',
    ...(casillas === null ? [] : ['## Pendiente del humano tras el merge', '<!-- sdd-seccion: tras-merge -->',
      '<!-- comentario: - [ ] CA-6 no es una casilla -->', ...casillas, ...codigo, '']),
    '## Veredicto del verificador', '<!-- sdd-seccion: veredicto -->', ...veredicto, '',
    '## Salvedades / follow-ups', '',
  ].join('\n');
}

// Historial de F: en `hecho` (la última entrada hecho, del 2026-12-10) o en `en-revision`.
export const HISTORIAL_F = [
  { estado: 'borrador', fecha: '2026-12-01', por: 'sdd-arquitecto' },
  { estado: 'aprobada', fecha: '2026-12-02', por: 'Alberto Fojo' },
  { estado: 'en-progreso', fecha: '2026-12-03', por: 'sdd-implementador' },
  { estado: 'en-revision', fecha: '2026-12-09', por: 'sdd-implementador' },
  { estado: 'hecho', fecha: '2026-12-10', por: 'sdd-verificador' },
];

export function frontmatter({ id = 'SPEC-001', estado = 'hecho', fechaHecho = '2026-12-10', epica = 'EPIC-001' } = {}) {
  const h = HISTORIAL_F.filter((x) => x.estado !== 'hecho');
  if (estado === 'hecho') h.push({ estado: 'hecho', fecha: fechaHecho, por: 'sdd-verificador' });
  return `---\nid: ${id}\ntipo: spec\nepica: ${epica}\nestado: ${estado}\naprobada-por: Alberto Fojo\nhistorial:\n`
    + h.map((x) => `  - {estado: ${x.estado}, fecha: ${x.fecha}, por: ${x.por}}`).join('\n') + '\n---\n';
}

// Raíz temporal con .sdd.json y una épica EPIC-001.
export function raizTemporal() {
  const raiz = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-spec037-')));
  fs.writeFileSync(path.join(raiz, '.sdd.json'), '{}');
  const ep = path.join(raiz, 'docs', 'epicas', 'EPIC-001-x');
  fs.mkdirSync(ep, { recursive: true });
  fs.writeFileSync(path.join(ep, '_epica.md'),
    '---\nid: EPIC-001\ntipo: epica\nestado: aprobada\nhistorial:\n  - {estado: borrador, fecha: 2026-11-01, por: sdd-producto}\n  - {estado: aprobada, fecha: 2026-11-01, por: Alberto Fojo}\n---\n# E\n');
  return { raiz, docs: path.join(raiz, 'docs'), epica: ep };
}

// Escribe una spec (y su ledger, si se da) en la épica de `r`.
export function escribeSpec(r, { id = 'SPEC-001', slug = 'x', estado = 'hecho', fechaHecho, cuerpo = CUERPO_F, ledger } = {}) {
  const spec = path.join(r.epica, `${id}-${slug}.md`);
  fs.writeFileSync(spec, frontmatter({ id, estado, fechaHecho }) + cuerpo);
  const led = spec.replace(/\.md$/, '.ledger.md');
  if (ledger !== undefined) fs.writeFileSync(led, ledger.replaceAll('SPEC-001', id));
  return { spec, ledger: led };
}

// Proyecto con F (o la variante dada) en un solo paso.
export function proyectoF(opciones = {}) {
  const r = raizTemporal();
  return { ...r, ...escribeSpec(r, { ledger: ledgerF(), ...opciones }) };
}

export function valida(p) {
  const r = spawnSync(process.execPath, [VALIDA, '--dir', p.docs], { cwd: p.raiz, encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr };
}

export function estadoCli(p, nuevo, por) {
  const r = spawnSync(process.execPath, [ESTADO, p.spec, nuevo, '--por', por], { cwd: p.raiz, encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr };
}
