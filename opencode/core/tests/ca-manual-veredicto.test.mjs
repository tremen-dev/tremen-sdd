import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { leerVeredicto } from '../lib/ca-manual.mjs';
import {
  proyecto, valida, ledgerSecciones, cabeceraVeredicto, cabeceraParcial,
} from './_evidencia-fixtures.mjs';

const normalizaProsa = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[*`]/g, '').replace(/\s+/g, ' ');

// SPEC-033 CA-2: la sección «Veredicto del verificador» tiene una cabecera por
// veredicto que el lector reconoce; los veredictos se añaden arriba y el primero
// es el vigente. valida exige el formato solo a las cabeceras de PARCIAL, y solo
// en una spec del modelo (ADR-020 §11).
const SPEC = ['# SPEC-001', '',
  '### CA-1 — Automático', '- **Given**: …', '',
  '### CA-2 [manual] — Recorrido', '- `ejecuta`: humano', '- `bloquea-hecho`: sí', '- `comprobacion`: el panel muestra el recurso', ''].join('\n');
const SIN_MODELO = SPEC.replace(' [manual]', '').replace(/^- `(ejecuta|bloquea-hecho|comprobacion)`.*$/gm, '- texto');
const RESUMEN = 'Suite en verde; falta CA-2, que ejecuta el humano.';
const MATRIZ = { 'CA-1': '✅', 'CA-2': '⏳' };
const ledgerCon = (veredicto) => ledgerSecciones({ matriz: MATRIZ, evidencia: [], veredicto });
const lineaDe = (texto, cabecera) => texto.split('\n').indexOf(cabecera) + 1;

const A = cabeceraParcial('1a2b3c4');
const B = cabeceraVeredicto('GREEN', ['acotada', 'commit 9f8e7d6'], { fecha: '2026-11-28' });

test('CA-2.2 (a): el veredicto vigente es el PARCIAL, con su commit', () => {
  const texto = ledgerCon([A, RESUMEN]);
  assert.deepEqual(leerVeredicto(texto), {
    tipo: 'PARCIAL', fecha: '2026-11-27', firma: 'sdd-verificador', commit: '1a2b3c4', acotada: false, linea: lineaDe(texto, A),
  });
});

test('CA-2.2 (b): con un GREEN acotado encima, el vigente es el GREEN acotado', () => {
  const texto = ledgerCon([B, 'Ronda acotada: CA-2 pasa a ✅.', '', A, RESUMEN]);
  assert.deepEqual(leerVeredicto(texto), {
    tipo: 'GREEN', fecha: '2026-11-28', firma: 'sdd-verificador', commit: '9f8e7d6', acotada: true, linea: lineaDe(texto, B),
  });
});

test('CA-2.2 (e): con la sección de veredicto vacía no hay veredicto vigente', () => {
  assert.equal(leerVeredicto(ledgerCon([])), null);
});

test('CA-2.2: una cabecera dentro de un comentario o de un bloque de código no cuenta', () => {
  assert.equal(leerVeredicto(ledgerCon([`<!-- ${A} -->`, '```', A, '```'])), null);
});

// --- valida.mjs ---

const enRevision = (spec, veredicto) => proyecto(spec, { estado: 'en-revision', ledger: ledgerCon(veredicto) });
function errorEn(p, cabecera, ...nombra) {
  const { code, out } = valida(p);
  assert.notEqual(code, 0, out);
  const n = lineaDe(fs.readFileSync(p.ledger, 'utf8').replace(/\r\n/g, '\n'), cabecera);
  const linea = out.split('\n').find((l) => l.includes('SPEC-001-x.ledger.md') && l.includes(`línea ${n}`));
  assert.ok(linea, out);
  for (const re of nombra) assert.match(linea, re);
}

for (const [caso, cabecera] of [
  ['sin `commit …`', cabeceraVeredicto('PARCIAL')],
  ['con `commit main`', cabeceraVeredicto('PARCIAL', ['commit main'])],
  ['con un SHA de 6 hex', cabeceraVeredicto('PARCIAL', ['commit 1a2b3c'])],
]) {
  test(`CA-2.3 (c): PARCIAL ${caso}: valida da error con el ledger, la línea y lo que falta`, () => {
    errorEn(enRevision(SPEC, [cabecera, RESUMEN]), cabecera, /commit/, /SHA/);
  });
}

test('CA-2.3 (d): PARCIAL con la fecha 27/11/2026: error de fecha', () => {
  const cabecera = cabeceraParcial('1a2b3c4', { fecha: '27/11/2026' });
  errorEn(enRevision(SPEC, [cabecera]), cabecera, /27\/11\/2026/, /AAAA-MM-DD/);
});

test('CA-2.3 (d): PARCIAL firmado por Alberto Fojo: error de firma', () => {
  const cabecera = cabeceraParcial('1a2b3c4', { firma: 'Alberto Fojo' });
  errorEn(enRevision(SPEC, [cabecera]), cabecera, /Alberto Fojo/, /sdd-verificador/);
});

test('CA-2.3: cada cabecera de PARCIAL mal formada da su error, también la que no es la vigente', () => {
  const mala = cabeceraVeredicto('PARCIAL', ['commit main'], { fecha: '2026-11-20' });
  const p = enRevision(SPEC, [A, RESUMEN, '', mala, RESUMEN]);
  errorEn(p, mala, /'main'/);
  const { out } = valida(p);
  assert.doesNotMatch(out, new RegExp(`línea ${lineaDe(fs.readFileSync(p.ledger, 'utf8'), A)}\\b`));
});

test('CA-2.4: cabeceras GREEN y RED sin el formato, o un ledger sin cabeceras, no dan ningún error nuevo', () => {
  for (const veredicto of [
    ['**GREEN — 2026-11-26 — sdd-verificador, ronda 2** (HEAD verificado dc4c18f)'],
    ['**RED (ronda 1) — 2026-11-26 — sdd-verificador**', '**RED — 26/11/2026 — Alberto**'],
    ['GREEN — todo en verde'],
    [],
  ]) {
    const { code, out } = valida(enRevision(SPEC, veredicto));
    assert.equal(code, 0, out);
  }
});

test('CA-2.4 (f): el texto de (c) en el ledger de una spec que no es del modelo no da error', () => {
  const p = proyecto(SIN_MODELO, { estado: 'en-revision', ledger: ledgerSecciones({ matriz: { 'CA-1': '✅', 'CA-2': '⚠️' }, evidencia: [], veredicto: [cabeceraVeredicto('PARCIAL', ['commit main'])] }) });
  const { code, out } = valida(p);
  assert.equal(code, 0, out);
});

// CA-2.5: el comentario de la sección de la plantilla describe el formato. Misma
// normalización que el check de prosa (acentos, mayúsculas, marcas markdown, blancos).
const CORE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
test('CA-2.5: el comentario de «Veredicto del verificador» de la plantilla describe la cabecera y dice que se añaden arriba', () => {
  const tpl = fs.readFileSync(path.join(CORE, 'templates', 'es', 'artefactos', 'SPEC.ledger.md'), 'utf8').replace(/\r\n/g, '\n');
  const i = tpl.indexOf('\n## Veredicto del verificador\n');
  const sec = tpl.slice(i + 1, tpl.indexOf('\n## ', i + 1));
  const comentario = normalizaProsa((sec.match(/<!--[\s\S]*?-->/g) ?? []).join(' '));
  for (const frase of [
    'se anaden arriba', 'el primero de la seccion es el vigente',
    '**green — aaaa-mm-dd — sdd-verificador**', '**red — ', '**parcial — ',
    'commit <sha de 7 a 40 hex>', 'acotada', 'no se traducen', 'lo escribe solo sdd-verificador',
  ].map((f) => normalizaProsa(f))) {
    assert.ok(comentario.includes(frase), `el comentario no dice «${frase}»:\n${comentario}`);
  }
});
