import test from 'node:test';
import assert from 'node:assert/strict';
import { leerChangelog, entradaDe } from './_changelog.mjs';

// SPEC-039 CA-4: la entrada de SPEC-037 (pasos tras el merge), bajo «Añadido» de la
// sección que la contiene. Cada concepto se comprueba por su identificador literal y una
// frase, como en los tests de SPEC-034 a SPEC-036.
function entrada() {
  return entradaDe(leerChangelog(), 'SPEC-037', { subseccion: 'Añadido' }).texto;
}

test('SPEC-039 CA-4.1: formato de 0.6.0: título en negrita y SPEC-037, EPIC-008 y ADR-023 entre paréntesis', () => {
  const e = entrada();
  assert.match(e, /^- \*\*[^*]+\*\* \(SPEC-037, EPIC-008, ADR-023\)\. \S/);
  assert.match(e, /^- \*\*[^*]*pasos humanos tras el merge[^*]*\*\*/i, 'el título dice lo que gana quien actualiza');
});

test('SPEC-039 CA-4.2: solo afecta a las specs con algún CA [manual]', () => {
  assert.match(entrada(), /Solo afecta a las specs con algún CA `\[manual\]`; las demás no cambian/);
});

test('SPEC-039 CA-4.2: la plantilla del ledger trae la sección de casillas y valida.mjs las cuadra con la matriz', () => {
  const e = entrada();
  assert.match(e, /plantilla del ledger trae la sección «Pendiente del humano tras el merge»/);
  assert.ok(e.includes('`<!-- sdd-seccion: tras-merge -->`'), 'marca tras-merge');
  assert.match(e, /una casilla por paso/);
  assert.match(e, /`valida\.mjs` comprueba que las casillas cuadran con la matriz/);
});

test('SPEC-039 CA-4.2: estado.mjs niega hecho sin la casilla de un paso abierto, también sin la sección', () => {
  const e = entrada();
  assert.match(e, /`estado\.mjs … hecho` se niega si falta la casilla de un paso abierto/);
  assert.match(e, /también si el ledger no trae la sección/);
});

test('SPEC-039 CA-4.2: el tablero marca y lista los pasos; tablero.mjs --stdout no toca docs/tablero.md', () => {
  const e = entrada();
  assert.match(e, /tablero marca las specs en `hecho` con pasos abiertos/);
  assert.match(e, /y los lista en orden, con su fecha/);
  assert.match(e, /`tablero\.mjs --stdout` escribe el tablero en la salida estándar sin tocar `docs\/tablero\.md`/);
});

test('SPEC-039 CA-4.2: sdd-como-vamos tiene el grupo «Pasos tras el merge», con la fecha de cada paso', () => {
  assert.match(entrada(), /`sdd-como-vamos` tiene el grupo «Pasos tras el merge», con la fecha de cada paso/);
});

test('SPEC-039 CA-4.2: sdd-arquitecto pregunta si el CA se observa antes del merge y no escribe pasos condicionales', () => {
  const e = entrada();
  assert.match(e, /`sdd-arquitecto` se pregunta, para cada CA, si se puede observar antes del merge/);
  assert.match(e, /no escribe pasos condicionales dentro de un CA/);
});

test('SPEC-039 CA-4.3: al actualizar, una spec del modelo en curso necesita la sección antes de hecho; las cerradas no se tocan', () => {
  const e = entrada();
  assert.match(e, /\*\*Al actualizar\*\*/);
  assert.match(e, /spec del modelo en curso, escrita con la plantilla anterior, necesita la sección antes de pasar a `hecho`/);
  assert.match(e, /specs ya cerradas no se tocan/);
});

test('SPEC-039 CA-4.4: el límite conocido de Kimi (sdd-como-vamos sin shell, F-SPEC-037-4)', () => {
  const e = entrada();
  assert.match(e, /Kimi/);
  assert.match(e, /`sdd-como-vamos` no tiene shell y no puede ejecutar `tablero\.mjs --stdout`/);
  assert.match(e, /F-SPEC-037-4/);
});
