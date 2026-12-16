---
id: SPEC-043
tipo: ledger
epica: EPIC-MANT
---
# Ledger — SPEC-043 El test del tablero sobre el árbol real no caduca con los CA manuales

## Resumen
- Fase: <!-- refleja el estado de la spec; la fuente de verdad es el frontmatter de la spec -->
- Rama: `ft/SPEC-043-el-test-del-tablero-sobre-el-arbol-real-no-caduca`

## Matriz de criterios de aceptación
<!-- sdd-seccion: matriz -->
<!-- Escritores: sdd-implementador rellena Implementado y Test; sdd-verificador rellena Verif. y Estado. Nunca al revés. -->
<!-- Estados por CA: ✅ cerrado · ⚠️ parcial/salvedad sin aceptar · 🚧 en curso · ❌ sin empezar · n-a · ⏳ CA manual pendiente (solo en un CA [manual]) -->
<!-- Calificadores de ✅ (ADR-020 §4 de tremen-sdd), cada uno como mucho una vez: ✅ [desviación] (se cumplió la comprobación con otro medio) · ✅ [salvedad: <persona>, <AAAA-MM-DD>] (una persona aceptó la diferencia ese día) · ✅ [confirmado: <persona>, <AAAA-MM-DD>] (lo ejecutó un agente y la persona confirmó el resultado). -->
<!-- Un CA está ✅ solo cuando Implementado + Test + Verif. aplicables están en verde. Una salvedad no aceptada por una persona nunca es ✅ (RN-12 de tremen-sdd): queda en ⚠️ hasta que una persona la acepta. -->
| CA | Implementado (fichero) | Test (fichero/caso) | Verif. | Estado |
|---|---|---|---|---|
| CA-1 | `core/tests/tras-merge-tablero.test.mjs` (`ANTERIORES_AL_MODELO`, `compruebaAnteriores`) | `core/tests/tras-merge-tablero.test.mjs`: «SPEC-043 CA-1»; exige haber mirado las 38, y nombra aparte SPEC-030 y SPEC-037 | Los 12 tests del fichero pasan y mira las 38 specs, contrastadas con las que estaban en `hecho` en 4ad508c. Mutantes en un clon: falla si SPEC-012 cambia su celda Estado, si SPEC-010 gana un CA `[manual]` (tres errores) o si falta SPEC-037 | ✅ |
| CA-2 | `core/tests/tras-merge-tablero.test.mjs` (`compruebaAnteriores`) | `core/tests/tras-merge-tablero.test.mjs`: «SPEC-043 CA-2» (árboles (a) y (b); en (a), un paso de SPEC-041 nombra SPEC-001 en su título) | (a) sin errores y solo mira SPEC-001, con marca y 4 pasos en el tablero; (b) tres errores, todos de SPEC-002. Mutante: si el paso se atribuye por cualquier id de su línea, el test falla | ✅ |
| CA-3 | sin código propio: lo cumple el cambio de CA-1 | receta de las Notas, en cuatro clones temporales sobre 18e8d11: ver «Cómo retomar» | Cuatro clones en 8fe0525: `npm test` (1656 pasan, 0 fallan, 2 omitidos) y `valida.mjs` en verde en (a), (b), (c) y (d). En (d), SPEC-041 llega a `hecho` con `estado.mjs` y el tablero la marca con 3 pasos y lista CA-7, CA-8 y CA-9. Clones borrados | ✅ |
| CA-4 | sin código propio: fuera de `docs/` solo cambia `core/tests/tras-merge-tablero.test.mjs` | `npm test`, `npm run check`, `node core/scripts/valida.mjs`; `git diff 4ad508c --stat`; mutación de `lineasVisibles` en un clon: falla «SPEC-043 CA-1» y nombra SPEC-030 y SPEC-037 | `npm test` (1656 pasan, 0 fallan, 2 omitidos), `npm run check` y `valida.mjs` en verde. Fuera de `docs/`, el diff solo toca el test. Sin excluir los bloques de código en `lineasVisibles`, falla solo «SPEC-043 CA-1» y nombra SPEC-030 y SPEC-037 | ✅ |

## Evidencia de CA manuales
<!-- sdd-seccion: evidencia -->
<!-- ADR-020 §8 de tremen-sdd. Solo se añaden filas, una por CA [manual] y entorno (Entorno vacío o - si su comprobacion no tiene etiqueta). La escribe quien ejecutó: el orquestador si ejecutó el humano, con lo que el humano aportó. Observado es el resultado de la `comprobacion`, no la salida del comando. Commit es el SHA del código sobre el que se ejecutó (7 a 40 hex). Fecha en AAAA-MM-DD. Notas: desviación, consentimiento confirmado y por quién, precondiciones. Añadir filas no toca Verif., Estado ni el veredicto: el paso de ⏳ a ✅ lo da siempre el verificador. -->
| CA | Entorno | Ejecutó | Observado | Commit | Fecha | Notas |
|---|---|---|---|---|---|---|

## Pendiente del humano tras el merge
<!-- sdd-seccion: tras-merge -->
<!-- ADR-023 §2 de tremen-sdd. Un paso es un CA [manual] con `bloquea-hecho: no` (los de `cuando: tras-merge` y los opcionales); está abierto mientras no está cerrado en la matriz. Una casilla por paso, con esta forma: - [ ] CA-4 (`desde 2026-12-20`) — texto libre. [x] si y solo si el CA está cerrado en la matriz; [ ] si sigue abierto. `desde` es opcional: la fecha a partir de la cual tiene sentido observar; sin `desde`, vale la fecha de `hecho`. Quién ejecuta, la comprobación y `depende-de` ya están en la ficha del CA. Las casillas las escribe el verificador, al dar el GREEN que cierra la spec con pasos abiertos; el orquestador solo toca el `desde` de una casilla abierta. Las demás líneas de la sección son prosa libre. -->

## Veredicto del verificador
<!-- sdd-seccion: veredicto -->
<!-- Lo escribe SOLO sdd-verificador. Los veredictos se añaden arriba: el primero de la sección es el vigente. Cada uno empieza por una línea de cabecera: **GREEN — AAAA-MM-DD — sdd-verificador**, **RED — AAAA-MM-DD — sdd-verificador** o **PARCIAL — AAAA-MM-DD — sdd-verificador**, y detrás, entre paréntesis, tokens entre backticks: `commit <SHA de 7 a 40 hex>` (el commit verificado; obligatorio en el PARCIAL) y, en una ronda acotada, `acotada`. En una ronda tardía (ADR-023 §3), `tardia`: la que juzga los pasos tras el merge de una spec en hecho; lleva `commit`, no va con `acotada` y ningún veredicto `tardia` transiciona (la spec sigue en hecho). Ejemplo: **PARCIAL — 2026-11-27 — sdd-verificador** (`commit 1a2b3c4`). GREEN, RED, PARCIAL, commit, acotada y tardia no se traducen. Debajo de la cabecera, el resumen en prosa libre. -->

**GREEN — 2026-12-16 — sdd-verificador** (`commit 8fe0525`)

Pasada completa sobre `8fe0525` (base `4ad508c`). CA-1 a CA-4 en ✅, sin hallazgos.

- **El test anterior caducaba y el nuevo no.** Control en un clon: el fichero de `4ad508c` falla con los documentos de (b), (c) y (d); el nuevo pasa con los cuatro.
- **Orden de la aprobación.** `be00685` (aprobada) va antes de `18e8d11`, el único commit que toca el test.
- **Para el cierre:** `docs/tablero.md` todavía muestra SPEC-043 en `aprobada`; falta regenerarlo.

## Evidencia visual
<!-- Tabla CA → captura en _qa/SPEC-043/. Informe HTML opcional: _qa/SPEC-043/informe.html -->

## Salvedades / follow-ups
<!-- IDs F-SPEC-043-1, F-SPEC-043-2… con destino (spec futura o EPIC-MEJORA). -->

## Cómo retomar (handoff)
<!-- Estado real del trabajo para la siguiente sesión: qué está hecho, qué falta, dónde seguir. -->
- Implementados CA-1 a CA-4. Base 4ad508c; el cambio del test es 18e8d11, posterior a la aprobación (be00685). Sin push. Siguiente paso: la verificación.
- `compruebaAnteriores(docs)` devuelve `{ mirados, errores }`. Solo mira las specs de la lista fija que existan en `docs`. Da hasta tres errores por spec (el lector, la celda Estado y la sección de pasos), cada uno con el id delante.
- CA-3, sobre 18e8d11, en clones fuera del repo ya borrados: `npm test` (1658 tests, 0 fallos, 2 omitidos por ser Windows) y `valida.mjs` en verde en (a), (b), (c) y (d). En (d), SPEC-041 llegó a `hecho` con `estado.mjs`, y `tablero.mjs --stdout` la marcó con «pasos humanos abiertos: 3» y listó CA-7, CA-8 y CA-9. Control: el test de 4ad508c falla con los documentos de (b) y de (d). `git status` del worktree, igual antes y después.
- CA-4.4, en otro clon: con `if (apertura)` cambiado por `if (false)` en `lineasVisibles`, de los 12 tests del fichero solo falla «SPEC-043 CA-1», con un error de SPEC-030 y otro de SPEC-037.
- `docs/tablero.md` no se ha regenerado: lo hace el cierre.
- `npm test` y `npm run check` reconstruyen `dist/`: no lanzarlos a la vez en el mismo árbol.
- No se ejecutó `git config` para escribir en ningún repositorio.
