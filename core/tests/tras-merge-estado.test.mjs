import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { transition } from '../scripts/estado.mjs';
import { parseFrontmatter } from '../lib/frontmatter.mjs';
import { CASILLAS_F, CUERPO_SIN_MODELO, ESTADOS_F, EVIDENCIA_F, ledgerF, proyectoF, estadoCli } from './_tras-merge-fixtures.mjs';

// SPEC-037 CA-4 (ADR-023 §2, RN-07): estado.mjs no da `hecho` a una spec del
// modelo si algún paso abierto no tiene su casilla [ ], o si alguna casilla es
// incoherente. F en en-revision, aprobada por una persona, con todos los CA
// bloqueantes cerrados y con su evidencia.
const TITULO = /«Pendiente del humano tras el merge»/;
const enRevision = (ledger, cuerpo) => proyectoF({ estado: 'en-revision', ledger, ...(cuerpo ? { cuerpo } : {}) });
const leeEstado = (f) => parseFrontmatter(fs.readFileSync(f, 'utf8')).data.estado;

const pasa = (p) => {
  transition(p.spec, 'hecho', 'sdd-verificador', '2026-12-14');
  assert.equal(leeEstado(p.spec), 'hecho');
};
const seNiega = (p, nombra, noNombra = []) => {
  const antes = fs.readFileSync(p.spec);
  let error;
  assert.throws(() => transition(p.spec, 'hecho', 'sdd-verificador', '2026-12-14'), (e) => { error = e; return true; });
  for (const re of [...nombra, TITULO]) assert.match(error.message, re);
  for (const re of noNombra) assert.doesNotMatch(error.message, re);
  assert.ok(fs.readFileSync(p.spec).equals(antes), 'la spec no cambia byte a byte');
  return error;
};

test('CA-4 (a): con la sección de casillas de F pasa a hecho', () => {
  pasa(enRevision(ledgerF()));
});

test('CA-4 (b): falta la casilla de CA-4: se niega y nombra CA-4 y la sección', () => {
  seNiega(enRevision(ledgerF({ casillas: CASILLAS_F.filter((l) => !l.includes('CA-4')) })), [/CA-4/], [/CA-3/]);
});

test('CA-4 (b): el CLI de estado.mjs sale con código distinto de 0, nombra CA-4 y no toca la spec', () => {
  const p = enRevision(ledgerF({ casillas: CASILLAS_F.filter((l) => !l.includes('CA-4')) }));
  const antes = fs.readFileSync(p.spec);
  const r = estadoCli(p, 'hecho', 'sdd-verificador');
  assert.notEqual(r.code, 0, r.out);
  assert.match(r.out, /CA-4/);
  assert.match(r.out, TITULO);
  assert.ok(fs.readFileSync(p.spec).equals(antes));
});

test('CA-4 (c): sin la sección de casillas se niega, nombra CA-3 y CA-4 y dice qué añadir', () => {
  const e = seNiega(enRevision(ledgerF({ casillas: null })), [/CA-3/, /CA-4/]);
  assert.match(e.message, /- \[ \]/, 'el mensaje dice qué añadir');
  assert.doesNotMatch(e.message, /CA-5/, 'CA-5 está cerrado: no necesita casilla');
});

test('CA-4 (d): CA-3 y CA-4 en ✅ con su evidencia, y sin la sección, pasa a hecho', () => {
  pasa(enRevision(ledgerF({
    casillas: null,
    estados: { ...ESTADOS_F, 'CA-3': '✅', 'CA-4': '✅' },
    evidencia: [...EVIDENCIA_F,
      '| CA-3 | | Alberto Fojo | la consulta de usuarios de prueba devuelve 0 | 1a2b3c4 | 2026-12-09 | |',
      '| CA-4 | | sdd-orquestador | la tasa de errores es 0,05 % | 1a2b3c4 | 2026-12-09 | |'],
  })));
});

test('CA-4 (e): una casilla incoherente ([x] con CA-3 en ⏳) se niega y nombra el CA', () => {
  seNiega(enRevision(ledgerF({ casillas: CASILLAS_F.map((l) => l.replace('- [ ] CA-3', '- [x] CA-3')) })), [/CA-3/, /no coincide/]);
});

test('CA-4 (e): una casilla incoherente ([ ] con CA-5 en ✅) se niega y nombra el CA', () => {
  seNiega(enRevision(ledgerF({ casillas: CASILLAS_F.map((l) => l.replace('- [x] CA-5', '- [ ] CA-5')) })), [/CA-5/, /no coincide/]);
});

test('CA-4 (f): una spec que no es del modelo pasa, como hoy', () => {
  pasa(enRevision(ledgerF({ casillas: null, estados: { 'CA-1': '✅', 'CA-2': '⚠️' }, evidencia: [] }), CUERPO_SIN_MODELO));
});

test('CA-4.2: la firma se comprueba antes: --por sdd-implementador se niega por la firma, no por las casillas', () => {
  const p = enRevision(ledgerF({ casillas: null }));
  assert.throws(() => transition(p.spec, 'hecho', 'sdd-implementador'), /Firma inválida/);
});

test('CA-4.2: las guardas anteriores van antes: un CA bloqueante abierto se nombra como hoy', () => {
  const p = enRevision(ledgerF({ casillas: null, estados: { ...ESTADOS_F, 'CA-2': '⏳' } }));
  assert.throws(() => transition(p.spec, 'hecho', 'sdd-verificador'), /CA-2 en '⏳'/);
});

test('CA-4.3: la guarda solo mira el hecho de specs: en-progreso y bloqueada no cambian', () => {
  const p = enRevision(ledgerF({ casillas: null }));
  transition(p.spec, 'bloqueada', 'sdd-orquestador', '2026-12-14');
  transition(p.spec, 'en-revision', 'sdd-orquestador', '2026-12-14');
  transition(p.spec, 'en-progreso', 'sdd-verificador', '2026-12-14');
  assert.equal(leeEstado(p.spec), 'en-progreso');
});
