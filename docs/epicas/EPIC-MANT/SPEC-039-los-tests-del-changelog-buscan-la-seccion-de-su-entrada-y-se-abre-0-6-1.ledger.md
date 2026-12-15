---
id: SPEC-039
tipo: ledger
epica: EPIC-MANT
---
# Ledger — SPEC-039 Los tests del CHANGELOG buscan la sección de su entrada y se abre 0.6.1

## Resumen
- Fase: <!-- refleja el estado de la spec; la fuente de verdad es el frontmatter de la spec -->
- Rama: `ft/SPEC-039-los-tests-del-changelog-buscan-la-seccion-de-su-entrada-y-se-abre-0-6-1`

## Matriz de criterios de aceptación
<!-- sdd-seccion: matriz -->
<!-- Escritores: sdd-implementador rellena Implementado y Test; sdd-verificador rellena Verif. y Estado. Nunca al revés. -->
<!-- Estados por CA: ✅ cerrado · ⚠️ parcial/salvedad sin aceptar · 🚧 en curso · ❌ sin empezar · n-a · ⏳ CA manual pendiente (solo en un CA [manual]) -->
<!-- Calificadores de ✅ (ADR-020 §4 de tremen-sdd), cada uno como mucho una vez: ✅ [desviación] (se cumplió la comprobación con otro medio) · ✅ [salvedad: <persona>, <AAAA-MM-DD>] (una persona aceptó la diferencia ese día) · ✅ [confirmado: <persona>, <AAAA-MM-DD>] (lo ejecutó un agente y la persona confirmó el resultado). -->
<!-- Un CA está ✅ solo cuando Implementado + Test + Verif. aplicables están en verde. Una salvedad no aceptada por una persona nunca es ✅ (RN-12 de tremen-sdd): queda en ⚠️ hasta que una persona la acepta. -->
| CA | Implementado (fichero) | Test (fichero/caso) | Verif. | Estado |
|---|---|---|---|---|
| CA-1 | `tools/tests/_changelog.mjs` (`entradaDe`, `leerChangelog`, `conSeccionNueva`) | `tools/tests/changelog-localizador.test.mjs`: «CA-1.1 (a)», «CA-1.1 (b)», «CA-1.2 (c)», «CA-1.3 (d)», «CA-1.4 (e)», «CA-1.5 (f)» | | ❌ |
| CA-2 | `tools/tests/changelog-spec-034.test.mjs`, `changelog-spec-035.test.mjs`, `changelog-spec-036.test.mjs` (función `entrada()` y su comentario; import del localizador) | los tres sobre el CHANGELOG real; `tools/tests/changelog-localizador.test.mjs`: «CA-2.4» (los ejecuta sobre el texto de CA-1 (b), con control negativo) | | ❌ |
| CA-3 | `CHANGELOG.md` (sección `## [Sin publicar] — 0.6.1` con `### Añadido`); `tools/tests/_changelog.mjs` (`erroresCabeceras`) | `tools/tests/changelog-cabeceras.test.mjs`: «CA-3.3» (real y sin fijar la versión, también renombrada), «CA-3.4» (una fixture por caso: sin fecha, `## Notas`, `0.6.0` sin publicar, versión menor, dos sin publicar; `0.4.0` por debajo no es error), «CA-3.1» (la sección de SPEC-037 es la primera, justo encima de 0.6.0). CA-3.2: `git diff 6776c6d -- CHANGELOG.md` solo añade líneas (35) | | ❌ |
| CA-4 | `CHANGELOG.md` (entrada de SPEC-037 bajo «Añadido» de 0.6.1) | `tools/tests/changelog-spec-037.test.mjs`: «CA-4.1» a «CA-4.4» (identificador literal + frase por concepto) | | ❌ |
| CA-5 | sin código propio: solo cambian `CHANGELOG.md`, `tools/tests/` y la spec y el ledger de SPEC-039 | `npm test`, `npm run check`, `node core/scripts/valida.mjs`; `git diff a80bfb7 --stat` | | ❌ |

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
<!-- Lo escribe SOLO sdd-verificador. Los veredictos se añaden arriba: el primero de la sección es el vigente. Cada uno empieza por una línea de cabecera: **GREEN — AAAA-MM-DD — sdd-verificador**, **RED — AAAA-MM-DD — sdd-verificador** o **PARCIAL — AAAA-MM-DD — sdd-verificador**, y detrás, entre paréntesis, tokens entre backticks: `commit <SHA de 7 a 40 hex>` (el commit verificado; obligatorio en el PARCIAL) y, en una ronda acotada, `acotada`. Ejemplo: **PARCIAL — 2026-11-27 — sdd-verificador** (`commit 1a2b3c4`). GREEN, RED, PARCIAL, commit y acotada no se traducen. Debajo de la cabecera, el resumen en prosa libre. -->

## Evidencia visual
<!-- Tabla CA → captura en _qa/SPEC-039/. Informe HTML opcional: _qa/SPEC-039/informe.html -->

## Salvedades / follow-ups
<!-- IDs F-SPEC-039-1, F-SPEC-039-2… con destino (spec futura o EPIC-MEJORA). -->
| ID | Qué | Destino |
|---|---|---|
| F-SPEC-039-1 | **CA-2.3 («el diff de cada fichero solo toca la función que localiza la entrada y su comentario») frente a CA-2.1 («los tres toman su entrada del localizador»).** Tomar la entrada del localizador exige importarlo, así que el diff de los tres tests toca también las líneas de import: las tres de `fs`, `path` y `REPO_ROOT`, que la función ya no usa, se cambian por una, `import { leerChangelog, entradaDe } from './_changelog.mjs';`. Nada más cambia fuera de `entrada()` y su comentario; las aserciones y los títulos de los tests no cambian. Alternativa descartada: dejar los tres imports sin uso y añadir el nuevo (el diff tocaría igualmente una línea de import, y quedaría código muerto). **Pregunta para el humano**: ¿se acepta el cambio de imports como parte de CA-2.3? Recomendación: aceptarlo. **Decidido por Alberto Fojo el 2026-12-15:** se acepta; el cambio de imports en los tres tests es válido respecto a CA-2.3. | Cerrado (decisión del humano) |
| F-SPEC-039-2 | **Título de un test de SPEC-036.** `tools/tests/changelog-spec-036.test.mjs` conserva el título «la entrada cita SPEC-036 y está bajo «Corregido» de la sección vigente»: desde 0.6.1 la entrada ya no está en la sección vigente. CA-2.3 impide cambiar nada fuera de la función, así que se deja. Es solo texto; la aserción es correcta. | EPIC-MANT, si se quiere (cosmético) |

## Cómo retomar (handoff)
<!-- Estado real del trabajo para la siguiente sesión: qué está hecho, qué falta, dónde seguir. -->
- Implementados CA-1 a CA-5 con sus tests. Base a80bfb7; rama `ft/SPEC-039-los-tests-del-changelog-buscan-la-seccion-de-su-entrada-y-se-abre-0-6-1`, sin push. Dos commits: CA-1 y CA-2 primero (la rama queda en verde), CA-3 y CA-4 después.
- `npm test` 1349/1349 en verde, `npm run check` OK y `node core/scripts/valida.mjs` OK.
- **Decisión del humano (Alberto Fojo, 2026-12-15):** F-SPEC-039-1 aceptado. El código y los tests no cambian, y la spec pasa a `en-revision`. Siguiente paso: el verificador.
- El localizador es `tools/tests/_changelog.mjs`: `leerChangelog`, `entradaDe(texto, spec, { subseccion })` (devuelve `cabecera`, `version`, `publicada`, `texto`), `erroresCabeceras(texto)` y la fixture `conSeccionNueva(texto)` de CA-1 (b).
- CA-2.4: `leerChangelog` lee la ruta de la variable `SDD_TEST_CHANGELOG` si está definida. El test «CA-2.4» de `changelog-localizador.test.mjs` escribe el texto de CA-1 (b) en un directorio temporal y ejecuta los tres tests tal cual (`node --test`) contra él. Lleva un control negativo: contra un CHANGELOG sin sus entradas tienen que fallar, para probar que leen la copia.
- CA-3.1: el test «CA-3.1» de `changelog-cabeceras.test.mjs` fija que la sección de SPEC-037 es la primera del fichero, en 0.6.1 y justo encima de `## [0.6.0] — 2026-12-14`. Que hoy solo tenga `### Añadido` no lo fija ningún test, a propósito: la entrada de SPEC-038 puede ir en otra subsección al preparar la publicación. Se ve en el diff. CA-3.2: `git diff 6776c6d -- CHANGELOG.md` solo añade líneas (35).
- Para reproducir: `node --test tools/tests/changelog-*.test.mjs`, y después `npm test` y `npm run check` (no a la vez: los dos reconstruyen `dist/`).
- No se ejecutó `git config` en el repositorio ni en el worktree.
