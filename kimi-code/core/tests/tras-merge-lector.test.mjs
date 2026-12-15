import test from 'node:test';
import assert from 'node:assert/strict';
import { leerCAs, leerLedger, pasosTrasMerge } from '../lib/ca-manual.mjs';
import { CUERPO_F, ESTADOS_F, HISTORIAL_F, ledgerF } from './_tras-merge-fixtures.mjs';

// SPEC-037 CA-2 (ADR-023 §1, §2): el lector reconoce los pasos tras el merge y
// las casillas de la fixture F.
const pasos = (ledger, historial = HISTORIAL_F) => pasosTrasMerge(leerCAs(CUERPO_F), leerLedger(ledger), historial, 'SPEC-001');
const resumen = (p) => ({ ca: p.ca, abierto: p.abierto, marcada: p.casilla?.marcada ?? null, fecha: p.fecha, dependenciasAbiertas: p.dependenciasAbiertas });

test('CA-2.1: devuelve exactamente tres pasos, en el orden de la spec, con casilla, fecha efectiva y dependencias', () => {
  assert.deepEqual(pasos(ledgerF()).map(resumen), [
    { ca: 'CA-3', abierto: true, marcada: false, fecha: '2026-12-10', dependenciasAbiertas: [] },
    { ca: 'CA-4', abierto: true, marcada: false, fecha: '2026-12-20', dependenciasAbiertas: ['CA-3'] },
    { ca: 'CA-5', abierto: false, marcada: true, fecha: '2026-12-10', dependenciasAbiertas: [] },
  ]);
  const [ca3, ca4] = pasos(ledgerF());
  assert.equal(ca3.casilla.desde, null, 'CA-3 no tiene desde');
  assert.equal(ca4.casilla.desde, '2026-12-20');
  assert.deepEqual(ca4.dependeDe, ['CA-3']);
});

test('CA-2.2: CA-2 (bloquea), CA-6 (no es manual, aunque esté en ⚠️) y CA-1 no son pasos', () => {
  const ids = pasos(ledgerF()).map((p) => p.ca);
  for (const id of ['CA-1', 'CA-2', 'CA-6']) assert.ok(!ids.includes(id), `${id} es un paso`);
});

test('CA-2.3: la línea de texto libre, el comentario y la línea `- [ ] CA-6` del bloque de código no son casillas', () => {
  const l = leerLedger(ledgerF());
  assert.equal(l.trasMerge.seccion, true);
  assert.deepEqual(l.trasMerge.casillas.map((c) => [c.ca, c.marcada, c.desde]),
    [['CA-3', false, null], ['CA-4', false, '2026-12-20'], ['CA-5', true, null]]);
});

test('CA-2.4: cada paso trae id de spec y de CA, título, ejecuta, fecha efectiva y dependencias abiertas', () => {
  const [ca3, ca4, ca5] = pasos(ledgerF());
  assert.deepEqual([ca3.spec, ca3.ca, ca3.titulo, ca3.ejecuta, ca3.fecha], ['SPEC-001', 'CA-3', 'Borrado en producción', 'humano', '2026-12-10']);
  assert.deepEqual([ca4.titulo, ca4.ejecuta, ca4.fecha, ca4.dependenciasAbiertas], ['Una semana de métricas', 'orquestador', '2026-12-20', ['CA-3']]);
  assert.equal(ca5.titulo, 'Con una app anterior');
});

test('CA-2.4: el título sale también de un CA en viñeta, sin negrita, id ni marca', () => {
  const cas = leerCAs(['- **CA-3** [manual]: Dado un borrado cuando … entonces …', '  - `ejecuta`: humano',
    '  - `bloquea-hecho`: no', '  - `comprobacion`: x', '', '- **CA-4 — Paso opcional** [manual]', '  - `ejecuta`: humano',
    '  - `bloquea-hecho`: no', '  - `comprobacion`: y'].join('\n'));
  assert.deepEqual(cas.map((c) => c.titulo), ['Dado un borrado cuando … entonces …', 'Paso opcional']);
});

test('CA-2.5 (a): CA-3 sin fila en la matriz es un paso abierto', () => {
  const { 'CA-3': _, ...sin } = ESTADOS_F;
  const p = pasos(ledgerF({ estados: sin })).find((x) => x.ca === 'CA-3');
  assert.equal(p.abierto, true);
});

test('CA-2.5 (b): sin la sección de casillas, los mismos tres pasos, sin casilla y con su fecha efectiva', () => {
  assert.deepEqual(pasos(ledgerF({ casillas: null })).map(resumen), [
    { ca: 'CA-3', abierto: true, marcada: null, fecha: '2026-12-10', dependenciasAbiertas: [] },
    { ca: 'CA-4', abierto: true, marcada: null, fecha: '2026-12-10', dependenciasAbiertas: ['CA-3'] },
    { ca: 'CA-5', abierto: false, marcada: null, fecha: '2026-12-10', dependenciasAbiertas: [] },
  ]);
  assert.equal(leerLedger(ledgerF({ casillas: null })).trasMerge.seccion, false);
});

test('CA-2.5 (c): sin matriz, los tres pasos cuentan como abiertos', () => {
  assert.deepEqual(pasos(ledgerF({ estados: null })).map((p) => [p.ca, p.abierto]), [['CA-3', true], ['CA-4', true], ['CA-5', true]]);
});

test('CA-2.5 (d): CA-5 en n-a está cerrado', () => {
  const p = pasos(ledgerF({ estados: { ...ESTADOS_F, 'CA-5': 'n-a' } })).find((x) => x.ca === 'CA-5');
  assert.equal(p.abierto, false);
});
