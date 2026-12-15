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
| CA-1 | `tools/tests/_changelog.mjs` (`entradaDe`, `leerChangelog`, `conSeccionNueva`) | `tools/tests/changelog-localizador.test.mjs`: «CA-1.1 (a)», «CA-1.1 (b)», «CA-1.2 (c)», «CA-1.3 (d)», «CA-1.4 (e)», «CA-1.5 (f)» | Los seis casos (a)-(f) en verde y con aserciones reales. Mutando copias del CHANGELOG fuera del repo: sin la entrada, en otra subsección, duplicada en 0.5.0 o con la cabecera de 0.6.0 sin fecha, el localizador falla con el mensaje que pide el CA | ✅ |
| CA-2 | `tools/tests/changelog-spec-034.test.mjs`, `changelog-spec-035.test.mjs`, `changelog-spec-036.test.mjs` (función `entrada()` y su comentario; import del localizador) | los tres sobre el CHANGELOG real; `tools/tests/changelog-localizador.test.mjs`: «CA-2.4» (los ejecuta sobre el texto de CA-1 (b), con control negativo) | Los tres pasan sobre el CHANGELOG real y sobre (b); con las versiones de a80bfb7 los tres fallan con el CHANGELOG nuevo. Desde el primer `test(` hasta el final, los tres ficheros son idénticos a los de a80bfb7 (mismo hash); fuera de `entrada()` y su comentario solo cambian los imports (F-SPEC-039-1, aceptado). El test de SPEC-029 no cambia | ✅ |
| CA-3 | `CHANGELOG.md` (sección `## [Sin publicar] — 0.6.1` con `### Añadido`); `tools/tests/_changelog.mjs` (`erroresCabeceras`, `conSiguienteVersion`) | `tools/tests/changelog-cabeceras.test.mjs`: «CA-3.3» (real; sin fijar la versión, también renombrada; y al publicar la versión y abrir la siguiente, sobre el texto real en memoria), «CA-3.4» (una fixture por caso: sin fecha, `## Notas`, `0.6.0` sin publicar, versión menor, dos sin publicar; `0.4.0` por debajo no es error); `tools/tests/changelog-localizador.test.mjs`: «CA-3.3» (ejecuta los tests de cabeceras y de SPEC-037 sobre ese mismo escenario). CA-3.1 y CA-3.2 describen el estado de este cambio y su evidencia es el diff, no un test: `git diff 6776c6d -- CHANGELOG.md` solo añade líneas (35), la sección `## [Sin publicar] — 0.6.1` justo encima de `## [0.6.0] — 2026-12-14`, con `### Añadido` como única subsección | 3.1 y 3.2 por el diff contra 6776c6d (+35/-0). 3.3: en una copia fuera del repo, los tests del CHANGELOG dan 39/39 con 0.6.1 publicada, con 0.6.2 sin publicar encima y con dos versiones más publicadas; si se repone el caso antiguo o se ata otra vez un test a la primera sección, falla el caso nuevo. 3.4: cada fixture da un error que nombra la cabecera | ✅ |
| CA-4 | `CHANGELOG.md` (entrada de SPEC-037 bajo «Añadido» de 0.6.1) | `tools/tests/changelog-spec-037.test.mjs`: «CA-4.1» a «CA-4.4» (identificador literal + frase por concepto) | Entrada leída y contrastada con `estado.mjs`, `valida.mjs`, `tablero.mjs`, `ca-manual.mjs`, la plantilla del ledger, los roles y el yaml de Kimi: es cierta. Ejecutado en proyectos temporales: `hecho` negado sin la sección, tablero con marca y lista ordenada, `--stdout` sin escribir `docs/tablero.md`, `valida.mjs` en verde con una spec cerrada sin la sección | ✅ |
| CA-5 | sin código propio: solo cambian `CHANGELOG.md`, `tools/tests/` y la spec y el ledger de SPEC-039 | `npm test`, `npm run check`, `node core/scripts/valida.mjs`; `git diff a80bfb7 --stat` | `npm test` 1350/1350, `npm run check` y `valida.mjs` en verde sobre 41eb870; el diff contra a80bfb7 solo toca lo permitido; `package.json` y `plugin.json` en 0.6.0 | ✅ |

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

**GREEN — 2026-12-15 — sdd-verificador** (`commit 41eb870`)

Pasada completa sobre `41eb870` (base `a80bfb7`), tras el RED sobre `7e6552b`. `npm test` 1350/1350, `npm run check` y `node core/scripts/valida.mjs` en verde. CA-1 a CA-5 en ✅.

- **F-SPEC-039-3, resuelto.** Reproducido en una copia fuera del repo con `node --test tools/tests/changelog-*.test.mjs`: 39 pasan y 0 fallan con `## [0.6.1] — 2026-12-20` y `## [Sin publicar] — 0.6.2` encima, con 0.6.1 publicada sin sección nueva, y con 0.6.1 y 0.7.0 publicadas y 0.7.1 encima.
- **Los casos nuevos detectan la recaída.** Mutantes en la copia, con el CHANGELOG de hoy: el `changelog-cabeceras.test.mjs` de `7e6552b`, un caso nuevo en ese fichero atado a la primera sección, y el test de SPEC-037 exigiendo la primera sección o que no esté publicada. Los cuatro fallan solo en el caso nuevo «CA-3.3» de `changelog-localizador.test.mjs`. Atar los de SPEC-034, SPEC-035 o SPEC-036 falla en «CA-2.4» y en el propio test; un localizador que solo mire la primera sección rompe 20 casos.
- **Sin restos.** No quedan directorios `sdd-changelog-*` en el temporal, ni siquiera tras los mutantes que fallan; `git status` limpio y `CHANGELOG.md` con el mismo hash que en `HEAD`.
- **CA-4** contrastado otra vez con el código: en un proyecto temporal, `estado.mjs` niega `hecho` sin la sección y sin la casilla, `valida.mjs` rechaza la casilla incoherente, la repetida y la de un CA que no es un paso, y `tablero.mjs --stdout` marca y lista el paso sin escribir `docs/tablero.md`.

Observación que no bloquea: los dos casos que ejecutan los tests contra una copia llevan la lista de ficheros escrita a mano. Un `changelog-spec-NNN.test.mjs` futuro, o el propio `changelog-localizador.test.mjs`, no quedan cubiertos si alguien los ata a la primera sección. Ningún CA lo pide.

**RED — 2026-12-15 — sdd-verificador** (`commit 7e6552b`)

Pasada completa sobre `7e6552b` (base `a80bfb7`). `npm test` 1349/1349, `npm run check` y `node core/scripts/valida.mjs` en verde. CA-1, CA-2, CA-4 y CA-5 en ✅. CA-3 en ⚠️ por un hallazgo.

- **F-SPEC-039-3 (alta, CA-3.3): `changelog-cabeceras.test.mjs` vuelve a atar un test a la primera sección.** CA-3.3 dice de ese test que «no fija `0.6.1`». El caso «SPEC-039 CA-3.1» (líneas 83 a 90) hace `assert.equal(version, '0.6.1')` y `assert.equal(cabeceras[0], cabecera, 'es la primera sección')`. Renombrar la cabecera a `## [0.6.1] — fecha` pasa, pero abrir después la siguiente sección lo rompe: es el defecto que describe «Problema» («se rompen con un paso rutinario, abrir la sección de la siguiente versión»).
  - **Reproducción** (en una copia, fuera del repo): cambiar `## [Sin publicar] — 0.6.1` por `## [0.6.1] — 2026-12-20`, poner encima `## [Sin publicar] — 0.6.2` con una entrada y ejecutar `node --test tools/tests/changelog-*.test.mjs`. Resultado: 37 pasan y 1 falla («CA-3.1», «es la primera sección»). `erroresCabeceras` no da errores con ese texto, que es correcto.
  - **Qué se espera**: que ningún test falle en ese escenario. CA-3.1 describe el CHANGELOG de este cambio y se comprueba con el diff, como ya se hace con «una sola subsección»: basta con quitar el caso, o con que no exija ser la primera sección ni fije la versión. Conviene un caso que pruebe el escenario sobre el texto real.

Observaciones que no cuentan para el RED: el título de SPEC-036 que sigue diciendo «la sección vigente» (F-SPEC-039-2) es cosmético. La frase «necesita la sección antes de pasar a `hecho`» de la entrada de SPEC-037 es la que pide CA-4.3; en el código solo hace falta si la spec tiene pasos abiertos, y la viñeta de `estado.mjs` de la misma entrada lo dice.

## Evidencia visual
<!-- Tabla CA → captura en _qa/SPEC-039/. Informe HTML opcional: _qa/SPEC-039/informe.html -->

## Salvedades / follow-ups
<!-- IDs F-SPEC-039-1, F-SPEC-039-2… con destino (spec futura o EPIC-MEJORA). -->
| ID | Qué | Destino |
|---|---|---|
| F-SPEC-039-1 | **CA-2.3 («el diff de cada fichero solo toca la función que localiza la entrada y su comentario») frente a CA-2.1 («los tres toman su entrada del localizador»).** Tomar la entrada del localizador exige importarlo, así que el diff de los tres tests toca también las líneas de import: las tres de `fs`, `path` y `REPO_ROOT`, que la función ya no usa, se cambian por una, `import { leerChangelog, entradaDe } from './_changelog.mjs';`. Nada más cambia fuera de `entrada()` y su comentario; las aserciones y los títulos de los tests no cambian. Alternativa descartada: dejar los tres imports sin uso y añadir el nuevo (el diff tocaría igualmente una línea de import, y quedaría código muerto). **Pregunta para el humano**: ¿se acepta el cambio de imports como parte de CA-2.3? Recomendación: aceptarlo. **Decidido por Alberto Fojo el 2026-12-15:** se acepta; el cambio de imports en los tres tests es válido respecto a CA-2.3. | Cerrado (decisión del humano) |
| F-SPEC-039-2 | **Título de un test de SPEC-036.** `tools/tests/changelog-spec-036.test.mjs` conserva el título «la entrada cita SPEC-036 y está bajo «Corregido» de la sección vigente»: desde 0.6.1 la entrada ya no está en la sección vigente. CA-2.3 impide cambiar nada fuera de la función, así que se deja. Es solo texto; la aserción es correcta. | EPIC-MANT, si se quiere (cosmético) |
| F-SPEC-039-3 | **RED del 2026-12-15 (CA-3.3): un caso de `changelog-cabeceras.test.mjs` fijaba `0.6.1` y exigía que su sección fuera la primera.** Corregido en `82dba03`: se quita el caso «CA-3.1» y se añaden dos de «CA-3.3» para el escenario «se publica la versión y se abre la siguiente» (`conSiguienteVersion`). El que ejecuta los tests contra una copia fallaba con el caso antiguo, por «es la primera sección». | Cerrado: corregido, y comprobado por el verificador en la segunda pasada (GREEN del 2026-12-15 sobre `41eb870`) |

## Cómo retomar (handoff)
<!-- Estado real del trabajo para la siguiente sesión: qué está hecho, qué falta, dónde seguir. -->
- Implementados CA-1 a CA-5 con sus tests. Base a80bfb7; rama `ft/SPEC-039-los-tests-del-changelog-buscan-la-seccion-de-su-entrada-y-se-abre-0-6-1`, sin push. Dos commits: CA-1 y CA-2 primero (la rama queda en verde), CA-3 y CA-4 después.
- `npm test` 1350/1350 en verde, `npm run check` OK y `node core/scripts/valida.mjs` OK, tras corregir F-SPEC-039-3.
- **Decisión del humano (Alberto Fojo, 2026-12-15):** F-SPEC-039-1 aceptado. El cambio no pidió tocar código ni tests.
- **RED del verificador (2026-12-15), corregido en `82dba03`:** F-SPEC-039-3. Comprobado en una copia fuera del repo con `node --test tools/tests/changelog-*.test.mjs`: con `## [0.6.1] — 2026-12-20` y `## [Sin publicar] — 0.6.2` encima, 39 pasan y 0 fallan; con 0.6.1 publicada y sin sección nueva, también 39 y 0. El verificador lo comprobó en la segunda pasada, sobre `41eb870`: GREEN, y la spec está en `hecho`. Siguiente paso: el cierre documental y el PR.
- El localizador es `tools/tests/_changelog.mjs`: `leerChangelog`, `entradaDe(texto, spec, { subseccion })` (devuelve `cabecera`, `version`, `publicada`, `texto`), `erroresCabeceras(texto)` y la fixture `conSeccionNueva(texto)` de CA-1 (b).
- CA-2.4: `leerChangelog` lee la ruta de la variable `SDD_TEST_CHANGELOG` si está definida. El test «CA-2.4» de `changelog-localizador.test.mjs` escribe el texto de CA-1 (b) en un directorio temporal y ejecuta los tres tests tal cual (`node --test`) contra él. Lleva un control negativo: contra un CHANGELOG sin sus entradas tienen que fallar, para probar que leen la copia.
- CA-3.1 y CA-3.2 no tienen test, a propósito: describen el CHANGELOG de este cambio, y un test que los fijara se rompería al abrir la sección siguiente. Se comprueban con `git diff 6776c6d -- CHANGELOG.md`: solo añade líneas (35).
- Para reproducir: `node --test tools/tests/changelog-*.test.mjs`, y después `npm test` y `npm run check` (no a la vez: los dos reconstruyen `dist/`).
- No se ejecutó `git config` en el repositorio ni en el worktree.
