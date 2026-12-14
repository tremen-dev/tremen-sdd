// SPEC-018 CA-1 (anexo A, firmado el 2026-12-14 y aplicado como RN-13): la regla
// de qué puede afirmar un documento de verdad está en `docs/fundacion/reglas.md`
// con sus tres clases y la cláusula de herramienta externa.
//
// Se mira DENTRO del bloque de RN-13 (separado como en regla-salvedad.test.mjs),
// no en todo el fichero: «verificable» o «hipótesis» pueden aparecer en otras RN
// y harían pasar el test aunque RN-13 las perdiera. Y se exige que ningún número
// RN se repita: la regla se redactó como «RN-12» y ese número ya lo había tomado
// la regla de la salvedad (ADR-020); un duplicado así no lo notaba nadie.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { REPO_ROOT } from '../checks/_util.mjs';

const REGLAS = 'docs/fundacion/reglas.md';
const lee = (rel) => fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8').replace(/\r\n/g, '\n');

const CABECERA = /^- \*\*RN-13 —/m;
const CLASES = ['(a) verificable', '(b) remitida a su fuente', '(c) prohibida por volátil'];

// Bloques `- **RN-NN — …` de reglas.md, en orden.
export function bloquesRN(texto) {
  return texto.replace(/\r\n/g, '\n').split(/\n(?=- \*\*RN-)/).filter((p) => p.startsWith('- **RN-'));
}

// Prosa plana: sin negritas/código y con los saltos de línea e indentación plegados.
const plana = (s) => s.replace(/\*\*|`/g, '').replace(/\s+/g, ' ');

// Fallos del bloque de RN-13 frente al anexo A de SPEC-018.
export function fallosRN13(texto) {
  const fallos = [];
  if (!CABECERA.test(texto.replace(/\r\n/g, '\n'))) fallos.push(`${REGLAS}: no tiene la cabecera «- **RN-13 —»`);
  const rn13 = bloquesRN(texto).find((b) => b.startsWith('- **RN-13 —'));
  if (!rn13) return fallos;
  const t = plana(rn13);
  for (const clase of CLASES) {
    if (!t.includes(clase)) fallos.push(`${REGLAS}: RN-13 no nombra la clase «${clase}»`);
  }
  // La cláusula de herramienta externa pertenece a la clase (b): entre (b) y (c).
  const b = t.slice(t.indexOf('(b) remitida'), t.indexOf('(c) prohibida'));
  if (!/herramienta externa/.test(b)) fallos.push(`${REGLAS}: la clase (b) de RN-13 no habla de herramienta externa`);
  if (!/versión y fecha/.test(b)) fallos.push(`${REGLAS}: la clase (b) de RN-13 no ancla con «versión y fecha»`);
  if (!/hipótesis/.test(b)) fallos.push(`${REGLAS}: la clase (b) de RN-13 no admite marcar «hipótesis»`);
  return fallos;
}

// Números RN que aparecen como cabecera más de una vez.
export function rnDuplicadas(texto) {
  const vistos = new Map();
  for (const m of texto.replace(/\r\n/g, '\n').matchAll(/^- \*\*RN-(\d+) —/gm)) {
    vistos.set(m[1], (vistos.get(m[1]) ?? 0) + 1);
  }
  return [...vistos].filter(([, n]) => n > 1).map(([num]) => `RN-${num}`);
}

test('CA-1: reglas.md tiene la cabecera de RN-13', () => {
  assert.match(lee(REGLAS), CABECERA);
});

test('CA-1: el bloque de RN-13 nombra las tres clases y la cláusula de herramienta externa (versión y fecha / hipótesis)', () => {
  assert.deepEqual(fallosRN13(lee(REGLAS)), []);
});

test('CA-1: ningún número RN se repite en reglas.md', () => {
  const texto = lee(REGLAS);
  assert.ok(bloquesRN(texto).length >= 13, 'reglas.md tiene menos de 13 RN');
  assert.deepEqual(rnDuplicadas(texto), []);
});

test('CA-1: lo que la regla pide se busca en el bloque de RN-13, no en el resto del fichero', () => {
  const real = lee(REGLAS);
  // Quitar la cláusula de RN-13 y dejarla escrita en otra RN: debe fallar igual.
  const sinClausula = real.replace(/se ancla\s+con \*\*versión y fecha\*\* o se marca explícitamente como \*\*hipótesis\*\*/,
    'se cita');
  assert.notEqual(sinClausula, real, 'la mutación no encontró la cláusula');
  const trasladada = sinClausula.replace('- **RN-01 —',
    '- **RN-01 — (herramienta externa: versión y fecha o hipótesis)');
  const fallos = fallosRN13(trasladada);
  assert.ok(fallos.some((f) => /versión y fecha/.test(f)), fallos.join('\n'));
  assert.ok(fallos.some((f) => /hipótesis/.test(f)), fallos.join('\n'));

  const sinClase = real.replace('**(c) prohibida por volátil**', '**(c) otra cosa**');
  assert.ok(fallosRN13(sinClase).some((f) => /prohibida por volátil/.test(f)));

  const sinRN13 = real.replace('- **RN-13 —', '- **RN-XX —');
  assert.ok(fallosRN13(sinRN13).some((f) => /cabecera/.test(f)));
});

test('CA-1: un número RN repetido se caza y se nombra', () => {
  const real = lee(REGLAS);
  const repetida = real.replace('- **RN-13 —', '- **RN-12 —');
  assert.deepEqual(rnDuplicadas(repetida), ['RN-12']);
});
