import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { leerVeredicto, leerLedger, veredictoVigente } from '../lib/ca-manual.mjs';
import { CUERPO_SIN_MODELO, ledgerF, proyectoF, valida } from './_tras-merge-fixtures.mjs';
import { cabeceraVeredicto } from './_evidencia-fixtures.mjs';

// SPEC-038 CA-2 (ADR-023 §3): `tardia` es un token más de la cabecera del
// veredicto. Se valida como la del PARCIAL (forma, fecha, firma y commit), no va
// con `acotada` y solo vale en el ledger de una spec en `hecho`. Solo en una spec
// del modelo (ADR-020 §11). Proyectos temporales con la fixture F de SPEC-037.
const normalizaProsa = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[*`]/g, '').replace(/\s+/g, ' ');
const RESUMEN = 'Ronda tardía: CA-3 pasa a ✅; CA-4 sigue abierto.';
const GREEN_G = cabeceraVeredicto('GREEN', ['commit 9f8e7d6'], { fecha: '2026-12-10' });
const tardia = (tipo = 'PARCIAL', tokens = ['tardia', 'commit 1a2b3c4'], opciones = { fecha: '2026-12-20' }) =>
  cabeceraVeredicto(tipo, tokens, opciones);
const A = tardia();

const ledgerCon = (cabecera) => ledgerF({ veredicto: [cabecera, RESUMEN, '', GREEN_G, 'Pasada completa.'] });
const conCabecera = (cabecera, opciones = {}) => proyectoF({ ledger: ledgerCon(cabecera), ...opciones });
const lineaDe = (texto, cabecera) => texto.split('\n').indexOf(cabecera) + 1;

test('CA-2.1 (a): el veredicto vigente devuelve `tardia`, igual que `acotada`', () => {
  const texto = ledgerCon(A);
  assert.deepEqual(leerVeredicto(texto), {
    tipo: 'PARCIAL', fecha: '2026-12-20', firma: 'sdd-verificador', commit: '1a2b3c4', acotada: false, tardia: true, linea: lineaDe(texto, A),
  });
  assert.equal(veredictoVigente(leerLedger(texto)).tardia, true);
});

test('CA-2.1: sin el token, el vigente no es de ronda tardía', () => {
  const texto = ledgerF({ veredicto: [GREEN_G] });
  assert.ok(!leerVeredicto(texto).tardia);
});

test('CA-2.1: `tardía` con tilde o traducido no es el token', () => {
  for (const token of ['tardía', 'late', 'Tardia']) {
    assert.ok(!leerVeredicto(ledgerCon(tardia('PARCIAL', [token, 'commit 1a2b3c4']))).tardia, token);
  }
});

test('CA-2.2 (a): la cabecera PARCIAL tardía, con la spec en hecho, no da error', () => {
  const r = valida(conCabecera(A));
  assert.equal(r.code, 0, r.out);
});

for (const tipo of ['GREEN', 'RED']) {
  test(`CA-2.2 (b): la cabecera ${tipo} tardía, con la spec en hecho, no da error`, () => {
    const r = valida(conCabecera(tardia(tipo)));
    assert.equal(r.code, 0, r.out);
  });
}

// El error de la cabecera: nombra el ledger y la línea, y lo que falta.
function errorEn(p, cabecera, ...nombra) {
  const { code, out } = valida(p);
  assert.notEqual(code, 0, out);
  const n = lineaDe(fs.readFileSync(p.ledger, 'utf8').replace(/\r\n/g, '\n'), cabecera);
  assert.ok(n > 0);
  const linea = out.split('\n').find((l) => l.includes('SPEC-001-x.ledger.md') && l.includes(`línea ${n}:`));
  assert.ok(linea, out);
  for (const re of nombra) assert.match(linea, re);
}

for (const tipo of ['PARCIAL', 'GREEN', 'RED']) {
  test(`CA-2.3 (c): ${tipo} tardía sin \`commit …\`: error con el ledger, la línea y lo que falta`, () => {
    const c = tardia(tipo, ['tardia']);
    errorEn(conCabecera(c), c, /commit/, /SHA/);
  });

  test(`CA-2.3 (c): ${tipo} tardía con la fecha 20/12/2026: error de fecha`, () => {
    const c = tardia(tipo, undefined, { fecha: '20/12/2026' });
    errorEn(conCabecera(c), c, /20\/12\/2026/, /AAAA-MM-DD/);
  });

  test(`CA-2.3 (c): ${tipo} tardía firmada por Alberto Fojo: error de firma`, () => {
    const c = tardia(tipo, undefined, { fecha: '2026-12-20', firma: 'Alberto Fojo' });
    errorEn(conCabecera(c), c, /Alberto Fojo/, /sdd-verificador/);
  });
}

for (const tokens of [['tardia', 'acotada', 'commit 1a2b3c4'], ['acotada', 'tardia', 'commit 1a2b3c4']]) {
  test(`CA-2.3 (d): \`tardia\` y \`acotada\` a la vez (${tokens.join(', ')}): error`, () => {
    const c = tardia('PARCIAL', tokens);
    errorEn(conCabecera(c), c, /tardia/, /acotada/);
  });
}

test('CA-2.3 (e): cabecera tardía con la spec en en-revision: error, solo vale en hecho', () => {
  const c = tardia();
  errorEn(conCabecera(c, { estado: 'en-revision' }), c, /tardia/, /en-revision/, /hecho/);
});

test('CA-2.3: una cabecera tardía antigua (no vigente) también se valida', () => {
  const mala = tardia('GREEN', ['tardia', 'commit main'], { fecha: '2026-12-15' });
  const p = proyectoF({ ledger: ledgerF({ veredicto: [A, RESUMEN, '', mala, RESUMEN, '', GREEN_G] }) });
  errorEn(p, mala, /'main'/);
});

test('CA-2.4 (f): el texto de (c) en el ledger de una spec que no es del modelo no da ningún error', () => {
  for (const c of [tardia('PARCIAL', ['tardia']), tardia('GREEN', undefined, { fecha: '20/12/2026' }),
    tardia('RED', undefined, { fecha: '2026-12-20', firma: 'Alberto Fojo' }), tardia('PARCIAL', ['tardia', 'acotada', 'commit 1a2b3c4'])]) {
    for (const estado of ['hecho', 'en-revision']) {
      const p = proyectoF({
        cuerpo: CUERPO_SIN_MODELO, estado,
        ledger: ledgerF({ estados: { 'CA-1': '✅', 'CA-2': '⚠️' }, evidencia: [], casillas: null, veredicto: [c, RESUMEN] }),
      });
      const r = valida(p);
      assert.equal(r.code, 0, `${c} (${estado}): ${r.out}`);
    }
  }
});

test('CA-2.4: GREEN y RED antiguos sin `tardia` siguen sin exigirse con este formato', () => {
  const r = valida(proyectoF({ ledger: ledgerF({ veredicto: ['**GREEN — 2026-11-26 — sdd-verificador, ronda 2** (HEAD verificado dc4c18f)'] }) }));
  assert.equal(r.code, 0, r.out);
});

// CA-2.5: el comentario de la sección de la plantilla nombra `tardia`: cuándo se
// usa y que no transiciona. La entrada del ledger del golden de scaffold es la plantilla.
const CORE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const REPO = path.dirname(CORE);
const plantilla = () => fs.readFileSync(path.join(CORE, 'templates', 'es', 'artefactos', 'SPEC.ledger.md'), 'utf8').replace(/\r\n/g, '\n');
const comentarioVeredicto = (tpl) => {
  const i = tpl.indexOf('\n## Veredicto del verificador\n');
  const sec = tpl.slice(i + 1, tpl.indexOf('\n## ', i + 1));
  return normalizaProsa((sec.match(/<!--[\s\S]*?-->/g) ?? []).join(' '));
};

test('CA-2.5: el comentario de «Veredicto del verificador» nombra `tardia`, cuándo se usa y que no transiciona', () => {
  const c = comentarioVeredicto(plantilla());
  for (const frase of [
    'en una ronda tardia (adr-023 §3), tardia', 'los pasos tras el merge de una spec en hecho', 'no va con acotada', 'ningun veredicto tardia transiciona',
    'green, red, parcial, commit, acotada y tardia no se traducen',
  ].map(normalizaProsa)) {
    assert.ok(c.includes(frase), `el comentario no dice «${frase}»:\n${c}`);
  }
});

test('CA-2.5: la entrada del ledger del golden de scaffold trae el comentario nuevo', () => {
  const golden = JSON.parse(fs.readFileSync(path.join(REPO, 'tools', 'tests', 'golden', 'scaffold-es.json'), 'utf8'));
  const clave = Object.keys(golden).find((k) => k.endsWith('.ledger.md'));
  assert.equal(comentarioVeredicto(golden[clave]), comentarioVeredicto(plantilla()));
});
