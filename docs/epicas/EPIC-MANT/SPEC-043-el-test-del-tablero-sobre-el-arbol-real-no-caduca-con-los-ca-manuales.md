---
id: SPEC-043
tipo: spec
epica: EPIC-MANT
estado: hecho
aprobada-por: Alberto Fojo
historial:
  - {estado: borrador, fecha: 2026-12-16, por: sdd-arquitecto}
  - {estado: aprobada, fecha: 2026-12-16, por: Alberto Fojo}
  - {estado: en-progreso, fecha: 2026-12-16, por: sdd-implementador}
  - {estado: en-revision, fecha: 2026-12-16, por: sdd-implementador}
  - {estado: hecho, fecha: 2026-12-16, por: sdd-verificador}
---
# SPEC-043 — El test del tablero sobre el árbol real no caduca con los CA manuales

## Problema

`core/tests/tras-merge-tablero.test.mjs`, línea 114 («CA-5.4: el árbol real no tiene specs
del modelo, y su tablero no lleva marca ni sección de pasos»), recorre el `docs/epicas` de
este repo y exige que ninguna spec tenga un CA `[manual]` («spec del modelo», ADR-020 §11),
y que el tablero real no marque pasos abiertos. Era cierto cuando se escribió (SPEC-037), y
deja de serlo al usar el método:

- **SPEC-041 tiene CA `[manual]`** (PR #61). Solo con su documento, la CI falla en ese test:
  1 de 1657 (run 49746720900). Con SPEC-042 pasa lo mismo.
- **SPEC-041 se cerrará probablemente con pasos abiertos** (CA-8 y CA-9, que se observan
  tras publicar). Entonces el tablero real llevará la marca y la sección de pasos, y estará
  bien.

Las dos mitades del test caducan, así que no basta con quitar la primera.

**Qué protegía.** SPEC-037 CA-9.4 pedía que el tablero del árbol real no cambiara al entrar
los pasos tras el merge; «el árbol real no tiene specs del modelo» (CA-5.4) era la premisa
para comprobarlo. Lo que sigue valiendo es que **una spec sin la marca se pinta como
siempre** (ADR-020 §11, EPIC-008 CE-7). Si se borra el test:

| Qué comprobaba | ¿Queda cubierto sin él? |
|---|---|
| Un árbol sin specs del modelo da la salida de antes | Sí: el test vecino de CA-5.4, con árbol temporal |
| El lector no toma por marca un ejemplo en un bloque de código | En parte: los tests del lector, y SPEC-030 en `ca-manual-sin-marca.test.mjs`. **SPEC-037**, que también lleva uno, no |
| `renderBoard` sobre los documentos reales de las specs cerradas | **No**: es el único test que lo ejecuta sobre `docs/` |

Por qué es mantenimiento y no un fix: no hay ningún flujo publicado roto. Es un test interno
que falla con un paso normal del método, como los de SPEC-039.

## Usuarios / roles afectados

- **sdd-implementador**: cambia el test, en `ft/SPEC-043-…`.
- **Quien lleve SPEC-041, SPEC-042 y las siguientes specs con CA manuales**: su PR deja de
  fallar por un test ajeno.

## Criterios de aceptación

Convenciones:
- «Specs anteriores al modelo»: SPEC-001 a SPEC-040 **menos SPEC-013 y SPEC-026**. Son las
  38 que estaban en `hecho` en `4ad508c`, y ninguna tiene un CA `[manual]`. `hecho` es
  terminal (RN-07) y una spec cerrada no se reescribe, así que lo que se afirme de ellas no
  caduca. SPEC-013 (`bloqueada`) y SPEC-026 (`aprobada`) siguen vivas y podrían ganar un CA
  manual: por eso quedan fuera. La lista es fija y no se amplía al cerrar otras specs.
- «La comprobación»: una función del propio fichero de test que recibe un directorio `docs/`
  y devuelve los errores y los ids que ha mirado. El nombre lo elige el implementador.

### CA-1 — En el árbol real, las specs anteriores al modelo se pintan como siempre
- **Given**: el `docs/` de este repo, solo lectura, y el test de la línea 114 sustituido por
  uno que llama a la comprobación.
- **When**: se ejecuta `core/tests/tras-merge-tablero.test.mjs`.
- **Then**:
  1. Para cada spec anterior al modelo: el lector no la reconoce como spec del modelo, la
     celda Estado de su fila es exactamente `hecho`, y ninguna línea de la sección de pasos
     es de ella.
  2. Los ids mirados incluyen SPEC-030 y SPEC-037, las dos que llevan un CA `[manual]` de
     ejemplo en un bloque de código. Así el test no pasa sin haber mirado nada.
  3. No afirma nada de las demás specs, ni de que haya o no haya sección de pasos.
  4. Un comentario dice por qué la lista es fija y por qué faltan SPEC-013 y SPEC-026.

### CA-2 — La comprobación no caduca y detecta el fallo
- **Given**: árboles `docs/` temporales, con las fixtures de `_tras-merge-fixtures.mjs`:
  - (a) SPEC-001 sin CA manuales y en `hecho`; SPEC-041 y SPEC-026 del modelo, en `hecho` y
    con pasos abiertos;
  - (b) el árbol (a) más una SPEC-002 del modelo, en `hecho` y con pasos abiertos.
- **When**: un test aparte les pasa la comprobación.
- **Then**:
  1. En (a), el tablero lleva la marca y la sección de pasos, y la comprobación no da
     errores. Solo ha mirado SPEC-001.
  2. En (b), da errores que nombran SPEC-002, y ninguno de otra spec.

### CA-3 — La suite pasa con los documentos que vienen
- **Given**: un clon del repo en un directorio temporal, en el commit que se verifica, con
  su `docs/` sustituido por cada uno de estos, por separado:
  - (a) el de `origin/main` en `4ad508c`;
  - (b) el de `84133b0` (`origin/docs/EPIC-FIX-antigravity-en-el-artefacto`, con SPEC-041);
  - (c) el de `0af8bb0` (`docs/EPIC-FIX-hooks-de-antigravity`, con SPEC-041 y SPEC-042);
  - (d) el de (c), con SPEC-041 llevada a `hecho` con `estado.mjs` y todos sus CA `[manual]`
    en `⏳`, con su casilla sin marcar en el ledger.
- **When**: en cada caso se ejecutan `npm test` y `node core/scripts/valida.mjs`.
- **Then**:
  1. Los dos pasan en verde en los cuatro casos.
  2. En (d), `tablero.mjs --stdout` marca SPEC-041 y lista sus pasos abiertos. Si no, el
     caso no prueba lo que dice.
  3. El verificador lo hace entero en el clon y lo borra al acabar. `git status` del repo
     real es el mismo antes y después. La receta está en las Notas para el gate humano.

### CA-4 — Sin regresión
- **Given**: el árbol tras el cambio.
- **When**: se ejecutan `npm test`, `npm run check` y `node core/scripts/valida.mjs`.
- **Then**:
  1. Los tres pasan en verde.
  2. Fuera de `docs/`, el diff contra `4ad508c` solo toca
     `core/tests/tras-merge-tablero.test.mjs`, y en él solo el test de la línea 114, su
     comentario, lo que añade CA-2 y los imports que hagan falta. Los demás tests del
     fichero no cambian.
  3. En `docs/` solo cambian la spec y el ledger de SPEC-043 y, regenerado, `docs/tablero.md`.
  4. Si el lector deja de excluir los bloques de código (cambio hecho en un clon temporal,
     en `lineasVisibles` de `core/lib/ca-manual.mjs`), el test de CA-1 falla y nombra
     SPEC-030 y SPEC-037.

## Entidades y reglas afectadas

- **SPEC-037 CA-5.4 y CA-9.4**: su frase «el árbol real no tiene specs del modelo» describía
  el repo en su cierre. No se edita (está en `hecho`); esta spec cambia el test que la fijaba.
- **ADR-020 §11** y **EPIC-008 CE-7**: lo que CA-1 sigue comprobando. No cambian.
- **ADR-023 §1**: la marca y la lista de pasos. No cambia.
- **RN-07**: `hecho` es terminal; es lo que hace estable la lista fija.
- **EPIC-MANT**: CE-MANT-1. Precedente: SPEC-039.
- Términos de `docs/fundacion/dominio.md`: spec, CA, ledger, tablero.

## Fuera de alcance

Aparcado a propósito, no por descuido:
- **Los demás tests que leen el `docs/` real.** Comprueban reglas que valen en cualquier
  estado (`valida.mjs` en verde, los ledgers no dan avisos, el frontmatter se reescribe
  igual) o un dato de una spec cerrada (SPEC-030 en `ca-manual-sin-marca.test.mjs`). Pasan
  en los casos de CA-3 y no se tocan.
- **El código de `tablero.mjs` y del lector.** Funcionan bien; lo caducado es el test.
- **El CHANGELOG.** No lleva entrada: solo cambia un test interno, como SPEC-039.

## Notas para el gate humano

- **Sustituir el test o borrarlo** (decisión 1). Recomendación: sustituirlo (CA-1 y CA-2).
  Borrarlo es más corto, pero deja sin cubrir las dos filas de la tabla de «Problema».
- **Spec e implementación en el mismo PR** (decisión 2). Recomendación: sí, con una
  condición: la aprobación va en su propio commit, antes del primero que toque el test (D-1,
  RN-01, RN-09). `core/tests/` no es ruta vigilada, así que ningún hook comprueba ese orden:
  se ve en el historial. La implementación va en `ft/SPEC-043-…`, creada desde esta rama de
  documentos, y el PR sale de la `ft/`.
- **Después de fusionar**, la rama del PR #61 tiene que traer `main`: la CI del `push`
  ejecuta la rama sola, y seguiría fallando. Si `docs/tablero.md` da conflicto, se regenera.
- **Receta de CA-3**, desde fuera del repo:

  ```
  git clone --no-hardlinks <repo> <tmp>/clon && cd <tmp>/clon
  git checkout --detach <commit que se verifica>
  rm -rf docs && git checkout <commit de los documentos> -- docs
  npm test && node core/scripts/valida.mjs
  ```

  Para (d), además: rellenar en el clon la matriz del ledger de SPEC-041 (los automáticos en
  `✅`, los `[manual]` en `⏳`), poner una casilla `- [ ] CA-N` por cada `[manual]` y pasarla
  con `estado.mjs` por `en-progreso`, `en-revision` y `hecho`.
- Ningún CA es `[manual]`: todo se observa antes del merge.
