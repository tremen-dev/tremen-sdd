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
| CA-1 | `core/scripts/ronda-acotada.mjs` (`primerosConVeredicto`, la misma función para las dos rondas; `evaluarAcotada` se queda con los commits que descienden de H; `compararConTodos` compara con cada P en las dos rondas; `ledger-sin-leer` si git no puede leer el ledger de un commit) | `core/tests/ronda-acotada-p.test.mjs`: (a), (b) y (c) con los dos órdenes de merge, (d) y (e) con cada commit como el más antiguo; más el PARCIAL quitado y restaurado, y el PARCIAL que llega de una rama que no desciende de H | Reproducido en `c62d95a`: con Y fechado antes que P, la fila con un Commit inexistente se admite en la raíz. En `16a0eb7` se rechaza y nombra el Commit, también con todas las fechas iguales. (a) a (e) pasan con los dos órdenes de merge y cada commit como el más antiguo. CA-1.3, leído en el código: `evaluarAcotada` y `evaluarTardia` llaman a `primerosConVeredicto`, y ya no hay otra búsqueda de P | ✅ |
| CA-2 | `core/scripts/ronda-acotada.mjs` (`repoDe`: todo git corre en la raíz del repo git, con rutas literales y las mayúsculas del disco; `ficherosCambiados` devuelve `null` si `git diff` falla); `core/mensajes/es/mensajes.json` (`frontera-sin-comparar`, `trabajo-sin-comparar`, `commit-sin-comparar`, `ledger-sin-leer`) | `core/tests/ronda-acotada-subdirectorio.test.mjs`: (a) a (i), los fallos de git de CA-2.2, un fichero llamado `HEAD` en la raíz de git y la huella del árbol y de `.git` de CA-2.3. (g) se salta en Windows | (a) a (f), (h) e (i) en Windows. (g) en la CI de Linux, run 49586775078 sobre `16a0eb7`: `ok 459`, sin saltar. Con el índice corrupto y código cambiado, `c62d95a` admite en la raíz y `16a0eb7` rechaza. CA-2.2: los tres `git diff` distinguen el fallo. CA-2.3: `COMANDOS_GIT` no cambia; árbol, spec y ledger quedan igual byte a byte, también cuando git refresca `.git/index` (F-SPEC-040-4) | ✅ |
| CA-3 | `core/scripts/ronda-acotada.mjs` (`specFrenteAP`: mismo blob en P y en `HEAD`; el árbol, con `git diff <blob de P> -- <spec>`, que no mira el índice, o con los mismos bytes); `core/mensajes/es/mensajes.json` (`tardia-spec-sin-p`) | `core/tests/ronda-tardia-spec.test.mjs`: (a) a (g); más la spec que entra en git tras el cierre, la que sale de git, el cambio con el mismo tamaño y fecha, el que es solo de fin de línea, el bit de ejecución y los objetos que git no puede leer (CA-3.3) | (a) a (g) pasan. Reproducidos en `c62d95a` (admite) y en `16a0eb7` (rechaza, nombra la spec y P): `HEAD` cambiado con el árbol de P, y `skip-worktree`, este también en un clon con `autocrlf`. El caso (e) y los objetos ilegibles de CA-3.3 fallan con el script viejo y pasan con el nuevo | ✅ |
| CA-4 | `core/scripts/ronda-acotada.mjs` (`specFrenteAP`, `blobDe`: los mismos bytes valen aunque la spec esté commiteada en CRLF; `repoDe`) | `core/tests/ronda-legitima.test.mjs`: (a) a (f); más la spec commiteada en CRLF con `autocrlf`, la fila nueva sin commitear en un clon en CRLF, `HEAD` suelto y la carpeta con otras mayúsculas en el disco que en git | (a) a (f) pasan en A y en R. Además, 19 situaciones legítimas fuera de la tabla, en las dos rondas, en la raíz y en `app/` (76 ejecuciones): todas se admiten. Entre ellas: sparse-checkout, clon parcial, `.gitattributes`, `safecrlf`, submódulos, junction, repo empaquetado y ledger en CRLF. Único rechazo de una ronda buena: F-SPEC-040-3, anterior a esta spec y fuera de la tabla | ✅ |
| CA-5 | Sin código propio. Fixture nueva: `core/tests/_rondas-fixtures.mjs`; ningún test ni fixture existente cambia | En `ff1912a`: `npm test` 1657 tests, 1655 pasan, 0 fallan y 2 se saltan en Windows (rutas con `:`); `npm run check` y `node core/scripts/valida.mjs` con código 0 | En `16a0eb7`: `npm test` 1657 tests, 1655 pasan, 0 fallan, 2 se saltan (rutas con `:`); `npm run check` y `valida.mjs` con código 0. La CI, en verde: 1650 pasan, 0 fallan, 7 se saltan (mayúsculas). El diff `c62d95a..16a0eb7` no modifica ningún test ni fixture existente y solo toca los ficheros que admite CA-5.3 | ✅ |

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

**GREEN — 2026-12-15 — sdd-verificador** (`commit 16a0eb7e05ffc2b57434e83e6c9ff95cd57e1172`)

Los cinco CA están cumplidos. Evidencia propia, con los scripts del repo:
- **Los tres fallos**, reproducidos en repos temporales con el script de `c62d95a` y corregidos en `16a0eb7`.
- **Los tests nuevos no son vacíos**: contra el script de `c62d95a` fallan 79 de 143.
- **Escenarios propios**: solo se admite de más en los casos de F-SPEC-040-1. El único rechazo de una ronda buena es F-SPEC-040-3.
- **CA-2 (g)** no se puede ejecutar en Windows. Lo ejecutó la CI de Linux, run 49586775078, sobre `16a0eb7`.

Un hallazgo, que no incumple ningún CA:
- **F-SPEC-040-4 (baja).** El comentario del script dice que `git diff` «no refresca el índice, así que no escribe», y es falso: si un fichero seguido tiene otra fecha y el mismo contenido, git reescribe `.git/index`. No es RED porque CA-2.3 concreta qué tiene que quedar igual, «el árbol, la spec y el ledger», y los tres quedan igual byte a byte. Las entradas del índice tampoco cambian: solo los datos de fecha y tamaño. El script de `c62d95a` ya lo hacía, aunque el nuevo lo hace en dos casos más.

Los follow-ups del implementador:
- **F-SPEC-040-1**: bien fuera. Los casos ya se admitían con `c62d95a` en la raíz; en `app/` se admiten ahora porque antes allí no se admitía ninguna ronda acotada. En ellos `git diff` no falla, así que no entran en CA-2.2, y la spec deja sin cambios la frontera, que ADR-020 §7 define con `git diff`.
- **F-SPEC-040-2**: bien cerrado. Esa nota es una ayuda, no un CA, y lo implementado cumple CA-3.2.
- **F-SPEC-040-3**: bien fuera. No está en las tablas de CA-2 ni de CA-4, ya pasaba en las dos rondas y falla cerrando (ADR-017).

## Evidencia visual
<!-- Tabla CA → captura en _qa/SPEC-040/. Informe HTML opcional: _qa/SPEC-040/informe.html -->

## Salvedades / follow-ups
<!-- IDs F-SPEC-040-1, F-SPEC-040-2… con destino (spec futura o EPIC-MEJORA). -->
| ID | Qué | Estado |
|---|---|---|
| F-SPEC-040-1 | **Cambios que `git diff` no muestra en la ronda acotada.** Además de `skip-worktree` (aparcado en la spec), hay dos casos reproducidos en los que la ronda se admite: un fichero de código cambiado sin commitear que conserva el tamaño y la fecha, y un submódulo con `ignore = all` en `.gitmodules` que pasa a otro commit, aunque el cambio esté commiteado. Los dos existían antes de esta spec. SPEC-032 CA-6.2 define la frontera con `git diff`. Conviene tratarlos junto con `skip-worktree`. | Abierto (EPIC-FIX) |
| F-SPEC-040-2 | **El comando de las «Notas para el gate» de la spec no basta por sí solo.** `git diff <P>:<spec> -- <spec>` rechaza dos rondas buenas: con la spec commiteada en CRLF y `core.autocrlf` en `true` o `input`, y en Windows con la spec commiteada con el bit de ejecución. Implementado: se compara el blob por su id, sin el modo, y los mismos bytes que en P valen siempre. El comportamiento es el que pide CA-3.2. | Cerrado (resuelto en la implementación; tests en CA-3 y CA-4) |
| F-SPEC-040-3 | **`GIT_DIR=.git` en el entorno con el proyecto en un subdirectorio.** Las dos rondas dicen que no hay repositorio git y no se admiten. Ya pasaba antes. Puede darse si se lanza el script desde un hook o un alias de git. | Abierto (EPIC-MEJORA) |
| F-SPEC-040-4 | **`git diff` puede reescribir `.git/index`.** Hallazgo del verificador. Pasa si un fichero seguido tiene otra fecha y el mismo contenido, porque git refresca el índice aunque `GIT_OPTIONAL_LOCKS` sea `0`. El árbol, la spec, el ledger y las entradas del índice no cambian. Ya pasaba en `c62d95a`; ahora pasa también con solo el ledger tocado en la ronda tardía y con `diff.autoRefreshIndex=false` en la configuración. El comentario de `git()` en `ronda-acotada.mjs` y el título de los dos tests que dicen que `.git` queda igual afirman de más. En un clon parcial, los dos scripts hacen además que git descargue objetos en `.git`. Quitar el refresco sin más rechazaría rondas buenas. | Abierto (EPIC-MEJORA) |

## Cómo retomar (handoff)
<!-- Estado real del trabajo para la siguiente sesión: qué está hecho, qué falta, dónde seguir. -->
- Implementados CA-1 a CA-5 en la rama de la spec (base `c62d95a`). Verificada: GREEN el 2026-12-15 sobre `16a0eb7`, y la spec está en `hecho`. El siguiente paso es el PR de implementación.
- Las dos rondas comparten el repo git (`repoDe`), la búsqueda de P (`primerosConVeredicto`) y la comparación con cada P (`compararConTodos`). Solo difieren en la frontera (`evaluarAcotada`) y en la spec frente a P (`evaluarTardia`, `specFrenteAP`).
- Para ver en rojo los casos: copia los cuatro tests nuevos y `_rondas-fixtures.mjs` sobre un `git archive c62d95a` y ejecútalos allí.
- CA-2 (g), que se salta en Windows, pasó en la CI de Linux (run 49586775078, sobre `16a0eb7`).
