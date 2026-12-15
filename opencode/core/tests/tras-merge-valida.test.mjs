import test from 'node:test';
import assert from 'node:assert/strict';
import { CASILLAS_F, CODIGO_F, CUERPO_SIN_MODELO, ESTADOS_F, ledgerF, proyectoF, valida } from './_tras-merge-fixtures.mjs';

// SPEC-037 CA-3 (ADR-023 §2, §5): valida.mjs comprueba la coherencia de las
// casillas de una spec del modelo. Cada caso, con la sección de casillas de F
// cambiada, en un proyecto temporal y por el CLI.
const LEDGER = 'SPEC-001-x.ledger.md';
const conCasillas = (casillas, extra = {}) => proyectoF({ ledger: ledgerF({ casillas, ...extra }) });
// La línea (1-based) del ledger en la que está `texto`.
const lineaDe = (ledger, texto) => ledger.split('\n').indexOf(texto) + 1;

test('CA-3 (a): la sección de F no da error', () => {
  const r = valida(proyectoF());
  assert.equal(r.code, 0, r.out);
});

// [caso, casillas, matriz (o undefined), qué debe nombrar: [línea, CA, regex de lo que se esperaba]]
const ERRORES = [
  ['(b) CA inexistente', [...CASILLAS_F, '- [ ] CA-9'], undefined, [['- [ ] CA-9', 'CA-9', /no existe en la spec/]]],
  ['(c) CA-2 bloquea: no es un paso', [...CASILLAS_F, '- [ ] CA-2'], undefined, [['- [ ] CA-2', 'CA-2', /bloquea `hecho`[^\n]*no es un paso/]]],
  ['(c) CA-6 no es manual: no es un paso', [...CASILLAS_F, '- [ ] CA-6'], undefined, [['- [ ] CA-6', 'CA-6', /no es \[manual\][^\n]*no es un paso/]]],
  ['(e) [x] con CA-3 en ⏳', CASILLAS_F.map((l) => l.replace('- [ ] CA-3', '- [x] CA-3')), undefined,
    [['- [x] CA-3 — borrar las cuentas de prueba', 'CA-3', /\[x\] no coincide con la matriz[^\n]*'⏳'[^\n]*se espera \[ \]/]]],
  ['(e) [ ] con CA-5 en ✅', CASILLAS_F.map((l) => l.replace('- [x] CA-5', '- [ ] CA-5')), undefined,
    [['- [ ] CA-5', 'CA-5', /\[ \] no coincide con la matriz[^\n]*'✅'[^\n]*se espera \[x\]/]]],
  ['(f) desde 20/12/2026', CASILLAS_F.map((l) => l.replace('`desde 2026-12-20`', '`desde 20/12/2026`')), undefined,
    [['- [ ] **CA-4** (`desde 20/12/2026`) — empieza a contar tras el borrado', 'CA-4', /'20\/12\/2026' no es una fecha AAAA-MM-DD/]]],
  ['(f) desde sin fecha', CASILLAS_F.map((l) => l.replace('`desde 2026-12-20`', '`desde`')), undefined,
    [['- [ ] **CA-4** (`desde`) — empieza a contar tras el borrado', 'CA-4', /'' no es una fecha AAAA-MM-DD/]]],
];

for (const [caso, casillas, estados, esperados] of ERRORES) {
  test(`CA-3 ${caso}: sale con código distinto de 0 y nombra el ledger, la línea, el CA y lo que se esperaba`, () => {
    const texto = ledgerF({ casillas, ...(estados ? { estados } : {}) });
    const r = valida(proyectoF({ ledger: texto }));
    assert.notEqual(r.code, 0, r.out);
    for (const [linea, ca, que] of esperados) {
      const msg = r.out.split('\n').find((l) => l.includes(LEDGER) && l.includes(`línea ${lineaDe(texto, linea)}:`) && l.includes(`${ca}:`));
      assert.ok(msg, `no hay error con el ledger, la línea ${lineaDe(texto, linea)} y ${ca}:\n${r.out}`);
      assert.match(msg, que);
    }
    assert.match(r.out, /1 error\(es\)/, 'un solo error');
  });
}

test('CA-3 (d): dos casillas de CA-3: casilla repetida, con las dos líneas', () => {
  const casillas = [...CASILLAS_F, '- [ ] CA-3 — otra vez'];
  const texto = ledgerF({ casillas });
  const r = valida(proyectoF({ ledger: texto }));
  assert.notEqual(r.code, 0, r.out);
  const l1 = lineaDe(texto, '- [ ] CA-3 — borrar las cuentas de prueba');
  const l2 = lineaDe(texto, '- [ ] CA-3 — otra vez');
  assert.match(r.out, new RegExp(`${LEDGER}: línea ${l2}: CA-3: casilla repetida \\(líneas ${l1}, ${l2}\\)`));
  assert.match(r.out, /1 error\(es\)/);
});

test('CA-3: con dos casillas erróneas aparecen los dos errores', () => {
  const r = valida(conCasillas([...CASILLAS_F, '- [ ] CA-9', '- [ ] CA-2']));
  assert.notEqual(r.code, 0, r.out);
  assert.match(r.out, /2 error\(es\)/);
  assert.match(r.out, /CA-9: [^\n]*no existe/);
  assert.match(r.out, /CA-2: [^\n]*no es un paso/);
});

test('CA-3 (g): sin la sección no hay error', () => {
  const r = valida(conCasillas(null));
  assert.equal(r.code, 0, r.out);
});

test('CA-3 (g): con la sección y sin ninguna casilla no hay error', () => {
  const r = valida(conCasillas([], { codigo: [] }));
  assert.equal(r.code, 0, r.out);
});

test('CA-3 (h): las casillas de (e) en el ledger de una spec que no es del modelo no dan error', () => {
  const casillas = CASILLAS_F.map((l) => l.replace('- [ ] CA-3', '- [x] CA-3').replace('- [x] CA-5', '- [ ] CA-5'));
  const r = valida(proyectoF({ cuerpo: CUERPO_SIN_MODELO, ledger: ledgerF({ casillas, estados: { 'CA-1': '✅', 'CA-2': '⚠️' }, evidencia: [] }) }));
  assert.equal(r.code, 0, r.out);
});

test('CA-3.3: valida no exige una casilla por paso abierto: F sin la casilla de CA-4 no da error', () => {
  const r = valida(conCasillas(CASILLAS_F.filter((l) => !l.includes('CA-4'))));
  assert.equal(r.code, 0, r.out);
  assert.ok(CODIGO_F.length && ESTADOS_F['CA-4'] === '⏳');
});
