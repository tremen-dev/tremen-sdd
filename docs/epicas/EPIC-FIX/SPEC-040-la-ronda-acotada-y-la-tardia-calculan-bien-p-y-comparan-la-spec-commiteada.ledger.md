---
id: SPEC-040
tipo: ledger
epica: EPIC-FIX
---
# Ledger — SPEC-040 La ronda acotada y la tardía calculan bien P y comparan la spec commiteada

## Resumen
- Fase: <!-- refleja el estado de la spec; la fuente de verdad es el frontmatter de la spec -->
- Rama: `ft/SPEC-040-la-ronda-acotada-y-la-tardia-calculan-bien-p-y-comparan-la-spec-commiteada`

## Matriz de criterios de aceptación
<!-- sdd-seccion: matriz -->
<!-- Escritores: sdd-implementador rellena Implementado y Test; sdd-verificador rellena Verif. y Estado. Nunca al revés. -->
<!-- Estados por CA: ✅ cerrado · ⚠️ parcial/salvedad sin aceptar · 🚧 en curso · ❌ sin empezar · n-a · ⏳ CA manual pendiente (solo en un CA [manual]) -->
<!-- Calificadores de ✅ (ADR-020 §4 de tremen-sdd), cada uno como mucho una vez: ✅ [desviación] (se cumplió la comprobación con otro medio) · ✅ [salvedad: <persona>, <AAAA-MM-DD>] (una persona aceptó la diferencia ese día) · ✅ [confirmado: <persona>, <AAAA-MM-DD>] (lo ejecutó un agente y la persona confirmó el resultado). -->
<!-- Un CA está ✅ solo cuando Implementado + Test + Verif. aplicables están en verde. Una salvedad no aceptada por una persona nunca es ✅ (RN-12 de tremen-sdd): queda en ⚠️ hasta que una persona la acepta. -->
| CA | Implementado (fichero) | Test (fichero/caso) | Verif. | Estado |
|---|---|---|---|---|
| CA-1 | `core/scripts/ronda-acotada.mjs` (`primerosConVeredicto`, la misma función para las dos rondas; `evaluarAcotada` se queda con los commits que descienden de H; `compararConTodos` compara con cada P en las dos rondas; `ledger-sin-leer` si git no puede leer el ledger de un commit) | `core/tests/ronda-acotada-p.test.mjs`: (a), (b) y (c) con los dos órdenes de merge, (d) y (e) con cada commit como el más antiguo; más el PARCIAL quitado y restaurado, y el PARCIAL que llega de una rama que no desciende de H | | ❌ |
| CA-2 | `core/scripts/ronda-acotada.mjs` (`repoDe`: todo git corre en la raíz del repo git, con rutas literales y las mayúsculas del disco; `ficherosCambiados` devuelve `null` si `git diff` falla); `core/mensajes/es/mensajes.json` (`frontera-sin-comparar`, `trabajo-sin-comparar`, `commit-sin-comparar`, `ledger-sin-leer`) | `core/tests/ronda-acotada-subdirectorio.test.mjs`: (a) a (i), los fallos de git de CA-2.2, un fichero llamado `HEAD` en la raíz de git y la huella del árbol y de `.git` de CA-2.3. (g) se salta en Windows | | ❌ |
| CA-3 | `core/scripts/ronda-acotada.mjs` (`specFrenteAP`: mismo blob en P y en `HEAD`; el árbol, con `git diff <blob de P> -- <spec>`, que no mira el índice, o con los mismos bytes); `core/mensajes/es/mensajes.json` (`tardia-spec-sin-p`) | `core/tests/ronda-tardia-spec.test.mjs`: (a) a (g); más la spec que entra en git tras el cierre, la que sale de git, el cambio con el mismo tamaño y fecha, el que es solo de fin de línea, el bit de ejecución y los objetos que git no puede leer (CA-3.3) | | ❌ |
| CA-4 | `core/scripts/ronda-acotada.mjs` (`specFrenteAP`, `blobDe`: los mismos bytes valen aunque la spec esté commiteada en CRLF; `repoDe`) | `core/tests/ronda-legitima.test.mjs`: (a) a (f); más la spec commiteada en CRLF con `autocrlf`, la fila nueva sin commitear en un clon en CRLF, `HEAD` suelto y la carpeta con otras mayúsculas en el disco que en git | | ❌ |
| CA-5 | Sin código propio. Fixture nueva: `core/tests/_rondas-fixtures.mjs`; ningún test ni fixture existente cambia | En `ff1912a`: `npm test` 1657 tests, 1655 pasan, 0 fallan y 2 se saltan en Windows (rutas con `:`); `npm run check` y `node core/scripts/valida.mjs` con código 0 | | ❌ |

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

## Evidencia visual
<!-- Tabla CA → captura en _qa/SPEC-040/. Informe HTML opcional: _qa/SPEC-040/informe.html -->

## Salvedades / follow-ups
<!-- IDs F-SPEC-040-1, F-SPEC-040-2… con destino (spec futura o EPIC-MEJORA). -->
| ID | Qué | Estado |
|---|---|---|
| F-SPEC-040-1 | **Cambios que `git diff` no muestra en la ronda acotada.** Además de `skip-worktree` (aparcado en la spec), hay dos casos reproducidos en los que la ronda se admite: un fichero de código cambiado sin commitear que conserva el tamaño y la fecha, y un submódulo con `ignore = all` en `.gitmodules` que pasa a otro commit, aunque el cambio esté commiteado. Los dos existían antes de esta spec. SPEC-032 CA-6.2 define la frontera con `git diff`. Conviene tratarlos junto con `skip-worktree`. | Abierto (EPIC-FIX) |
| F-SPEC-040-2 | **El comando de las «Notas para el gate» de la spec no basta por sí solo.** `git diff <P>:<spec> -- <spec>` rechaza dos rondas buenas: con la spec commiteada en CRLF y `core.autocrlf` en `true` o `input`, y en Windows con la spec commiteada con el bit de ejecución. Implementado: se compara el blob por su id, sin el modo, y los mismos bytes que en P valen siempre. El comportamiento es el que pide CA-3.2. | Cerrado (resuelto en la implementación; tests en CA-3 y CA-4) |
| F-SPEC-040-3 | **`GIT_DIR=.git` en el entorno con el proyecto en un subdirectorio.** Las dos rondas dicen que no hay repositorio git y no se admiten. Ya pasaba antes. Puede darse si se lanza el script desde un hook o un alias de git. | Abierto (EPIC-MEJORA) |

## Cómo retomar (handoff)
<!-- Estado real del trabajo para la siguiente sesión: qué está hecho, qué falta, dónde seguir. -->
- Implementados CA-1 a CA-5 en la rama de la spec (base `c62d95a`). Falta la verificación.
- Las dos rondas comparten el repo git (`repoDe`), la búsqueda de P (`primerosConVeredicto`) y la comparación con cada P (`compararConTodos`). Solo difieren en la frontera (`evaluarAcotada`) y en la spec frente a P (`evaluarTardia`, `specFrenteAP`).
- Para ver en rojo los casos: copia los cuatro tests nuevos y `_rondas-fixtures.mjs` sobre un `git archive c62d95a` y ejecútalos allí.
- Falta que la CI (Linux) ejecute CA-2 (g), que se salta en Windows. Aquí solo se ha comprobado que `rev-parse`, `show` y `rev-list` resuelven `:app/…` en un repo sin árbol de trabajo.
