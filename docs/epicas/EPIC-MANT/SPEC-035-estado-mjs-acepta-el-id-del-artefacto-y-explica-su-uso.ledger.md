---
id: SPEC-035
tipo: ledger
epica: EPIC-MANT
---
# Ledger — SPEC-035 estado.mjs acepta el id del artefacto y explica su uso

## Resumen
- Fase: <!-- refleja el estado de la spec; la fuente de verdad es el frontmatter de la spec -->
- Rama: `ft/SPEC-035-estado-mjs-acepta-el-id-del-artefacto`

## Matriz de criterios de aceptación
<!-- sdd-seccion: matriz -->
<!-- Escritores: sdd-implementador rellena Implementado y Test; sdd-verificador rellena Verif. y Estado. Nunca al revés. -->
<!-- Estados por CA: ✅ cerrado · ⚠️ parcial/salvedad sin aceptar · 🚧 en curso · ❌ sin empezar · n-a · ⏳ CA manual pendiente (solo en un CA [manual]) -->
<!-- Calificadores de ✅ (ADR-020 §4 de tremen-sdd), cada uno como mucho una vez: ✅ [desviación] (se cumplió la comprobación con otro medio) · ✅ [salvedad: <persona>, <AAAA-MM-DD>] (una persona aceptó la diferencia ese día) · ✅ [confirmado: <persona>, <AAAA-MM-DD>] (lo ejecutó un agente y la persona confirmó el resultado). -->
<!-- Un CA está ✅ solo cuando Implementado + Test + Verif. aplicables están en verde. Una salvedad no aceptada por una persona nunca es ✅ (RN-12 de tremen-sdd): queda en ⚠️ hasta que una persona la acepta. -->
| CA | Implementado (fichero) | Test (fichero/caso) | Verif. | Estado |
|---|---|---|---|---|
| CA-1 | `core/lib/id-artefacto.mjs` (`resolverId`, `esFormaId`) | `core/tests/estado-id-resolver.test.mjs` (CA-1.1…CA-1.5, forma de id, cierre de imports) | Tests leídos (no vacíos) y en verde; `resolverId` sobre el `docs/` real: 72/72 artefactos (spec, task, ADR, épica) resuelven a su único fichero; `SPEC-01`/`EPIC-01`/`ADR-001` vs `ADR-0001` casan entero; el ledger nunca casa | ✅ |
| CA-2 | `core/scripts/estado.mjs` (`cli`, `analizaArgumentos`) | `core/tests/estado-cli-id.test.mjs` (CA-2 (a)…(e), guardas con el id) | Tests en verde; CLI real en temporales: id desde la raíz, desde `docs/epicas/` y desde la carpeta de la épica; solo cambia el fichero resuelto; firmas y guardas idénticas con id y con ruta | ✅ |
| CA-3 | `core/scripts/estado.mjs` (`cli`); `core/mensajes/es/mensajes.json` (`estado.cli-id-*`, `estado.cli-ni-fichero-ni-id`) | `core/tests/estado-cli-id.test.mjs` (CA-3.1…CA-3.4) | Tests en verde; CLI real: ambiguo (también `EPIC-MANT` con dos carpetas) lista las rutas sin elegir; inexistente y solo-ledger nombran el `docs/`; `spec-001`, `SPEC-001-alta`, `-`, un directorio y una ruta inexistente dan el error con la línea de uso, sin `ENOENT` | ✅ |
| CA-4 | `core/scripts/estado.mjs` (barrera y búsqueda desde el cwd) | `core/tests/estado-cli-id.test.mjs` (CA-4, fixture `_worktrees-fixtures.mjs`) | Test en verde; propio con `git worktree` real: desde `W1/docs/epicas` cambia solo `W1`; desde `P` y `W2` error de CA-3.2 sin tocar nada; desde el worktree anidado `N` cambia solo `N` | ✅ |
| CA-5 | `core/scripts/estado.mjs` (`textoAyuda`); `core/mensajes/es/mensajes.json` (`estado.cli-ayuda*`, `estado.cli-uso`) | `core/tests/estado-cli-id.test.mjs` (CA-5 (a)…(c), CA-5.4) | Tests en verde; `--help`/`-h` reales: uso en la primera línea, formas de id, estados de `TRANSITIONS`, firmas de `MOTIVO_FIRMA` (mismas claves de catálogo); con `--help` no hay transición | ✅ |
| CA-6 | `core/scripts/estado.mjs` (`ErrorDeUso`); `core/mensajes/es/mensajes.json` (`estado.cli-falta-*`, `estado.cli-opcion-desconocida`, `estado.cli-linea-uso`) | `core/tests/estado-cli-id.test.mjs` (CA-6 (a)…(e)); golden `estado.firma-aprobada-sin-por` (`tools/tests/golden-es.test.mjs`) | Tests en verde; CLI real: sin argumentos, solo id, solo `--por X`, `--por` sin valor, `--nota x`, `--force` delante y `--por=X` dan el error con la línea de uso; sin `--por` firma `desconocido` (golden intacto) | ✅ |
| CA-7 | `core/scripts/estado.mjs`; `core/mensajes/es/mensajes.json`; sin cambios en `tools/tests/golden/` ni `core/roles/es/` | `core/tests/estado-cli-id.test.mjs` (CA-7.1, CA-7.3 zz); `tools/tests/golden-es.test.mjs`, `tools/tests/idioma-emisores.test.mjs`, `core/tests/estado.test.mjs`, `frontmatter-comillas`, `cli-sdd-guard`, `ca-manual-*` sin cambios; `npm test` y `npm run check` | `npm test` 1181/1181, `npm run check` y `valida.mjs` OK; `git diff 9238c5e..HEAD -- tools/tests/golden/ core/roles/` vacío; solo tests nuevos (ninguna aserción previa cambia); con ruta, 29 invocaciones old (`9238c5e`) vs new (26 dentro del proyecto y 3 fuera) byte a byte iguales (exit, stdout, stderr y ficheros); barrera antes de `--help`, del id y sin argumentos; textos nuevos en el catálogo y test zz en verde | ✅ |
| CA-8 | `CHANGELOG.md` («[Sin publicar]», «Añadido», al final) | `tools/tests/changelog-spec-035.test.mjs` | Entrada en «[Sin publicar] — 0.5.1», «Añadido», cita SPEC-035 y dice las tres cosas; test en verde | ✅ |

## Evidencia de CA manuales
<!-- sdd-seccion: evidencia -->
<!-- ADR-020 §8 de tremen-sdd. Solo se añaden filas, una por CA [manual] y entorno (Entorno vacío o - si su comprobacion no tiene etiqueta). La escribe quien ejecutó: el orquestador si ejecutó el humano, con lo que el humano aportó. Observado es el resultado de la `comprobacion`, no la salida del comando. Commit es el SHA del código sobre el que se ejecutó (7 a 40 hex). Fecha en AAAA-MM-DD. Notas: desviación, consentimiento confirmado y por quién, precondiciones. Añadir filas no toca Verif., Estado ni el veredicto: el paso de ⏳ a ✅ lo da siempre el verificador. -->
| CA | Entorno | Ejecutó | Observado | Commit | Fecha | Notas |
|---|---|---|---|---|---|---|

## Veredicto del verificador
<!-- sdd-seccion: veredicto -->
<!-- Lo escribe SOLO sdd-verificador. Los veredictos se añaden arriba: el primero de la sección es el vigente. Cada uno empieza por una línea de cabecera: **GREEN — AAAA-MM-DD — sdd-verificador**, **RED — AAAA-MM-DD — sdd-verificador** o **PARCIAL — AAAA-MM-DD — sdd-verificador**, y detrás, entre paréntesis, tokens entre backticks: `commit <SHA de 7 a 40 hex>` (el commit verificado; obligatorio en el PARCIAL) y, en una ronda acotada, `acotada`. Ejemplo: **PARCIAL — 2026-11-27 — sdd-verificador** (`commit 1a2b3c4`). GREEN, RED, PARCIAL, commit y acotada no se traducen. Debajo de la cabecera, el resumen en prosa libre. -->

**GREEN — 2026-12-14 — sdd-verificador** (`commit d9ba98b`)

Pasada completa sobre `d9ba98b` (base `9238c5e`; lo de SPEC-036 en el diff no se juzga). Gates: `npm test` 1181/1181 (0 fail, 0 skipped), `npm run check` OK, `node core/scripts/valida.mjs` OK. Los 8 CA en ✅ con su test leído y no vacío. Comprobaciones propias contra el CLI real en árboles temporales: prefijos (`SPEC-01`/`SPEC-010`, `EPIC-01`/`EPIC-010`, `ADR-001`/`ADR-0001`), ids ambiguos e inexistentes, id con solo ledger, épicas bucket, desde subdirectorios, worktrees reales (W1, P, W2 y el anidado N: cada uno solo toca su árbol), `--help`/`-h` dentro y fuera de un proyecto (fuera, la barrera de `.sdd.json` va primero), opciones desconocidas, `--por` sin valor y argumentos que faltan. Byte a byte: `estado.mjs` de `9238c5e` frente al de HEAD con ruta (válidas, firma inválida, sin `--por`, transición no permitida, guardas, ruta absoluta, ledger, posicional de más, desde `docs/`, y fuera de proyecto): 29/29 idénticos. `resolverId` sobre el `docs/` real: 72/72 artefactos resuelven a su único fichero. Golden y `core/roles/` sin diff; ningún test previo cambia. Desviaciones y follow-ups: F-SPEC-035-1 (posicional de más ignorado) no contradice la letra (CA-6 no lo lista) y es el comportamiento de hoy; F-SPEC-035-2 (`--por=X` ahora es error) es consecuencia directa de la decisión 4 del gate. Observaciones no bloqueantes: (1) con ruta, solo cambian las llamadas que la spec manda cambiar (ruta inexistente o directorio, CA-3.3; `--por` sin valor u opción desconocida, CA-6); la frase del CHANGELOG «las llamadas con ruta no cambian» es la que pide CA-8 y vale para las llamadas válidas; (2) `--help` gana a una opción desconocida (`--nota x --help` da la ayuda con 0), que la spec no regula.

## Evidencia visual
<!-- Tabla CA → captura en _qa/SPEC-035/. Informe HTML opcional: _qa/SPEC-035/informe.html -->

## Salvedades / follow-ups
<!-- IDs F-SPEC-035-1, F-SPEC-035-2… con destino (spec futura o EPIC-MEJORA). -->
- **F-SPEC-035-1** (destino: EPIC-MANT, `docs/mejoras-propuestas.md`). Un tercer argumento posicional (`estado.mjs SPEC-001 aprobada extra`) se sigue ignorando sin avisar, como antes de SPEC-035. La spec solo convierte en error la opción desconocida (Decisiones del gate, 4); tratar los posicionales de más como error de uso sería un cambio aparte.
- **F-SPEC-035-2** (informativo, sin destino). `--por=X` (con `=`) es ahora una opción desconocida y da error de uso; antes se ignoraba y la firma quedaba en `desconocido`. Es la consecuencia directa de la decisión 4 del gate.

## Cómo retomar (handoff)
<!-- Estado real del trabajo para la siguiente sesión: qué está hecho, qué falta, dónde seguir. -->
- Implementados CA-1…CA-8 en la rama `ft/SPEC-035-estado-mjs-acepta-el-id-del-artefacto`; spec en `en-revision`.
- Resolvedor: `core/lib/id-artefacto.mjs` (`resolverId(docs, id)` devuelve todas las rutas que casan; `esFormaId`). CLI: bloque final de `core/scripts/estado.mjs` (`analizaArgumentos`, `textoAyuda`, `cli`). `transition(ruta, …)` no cambia.
- Orden del CLI: barrera de `.sdd.json` (desde el cwd si el argumento es un id que no es fichero; si no, desde el argumento, como antes) → `--help` → opción desconocida → `--por` sin valor → falta ruta/id → falta estado → fichero existente (ruta) / id / error de CA-3.3.
- Con un id, el mensaje de éxito y la lista del id ambiguo dan la ruta relativa al directorio actual; el error de id inexistente da el `docs/` absoluto de la raíz.
- Para el verificador: `git diff origin/main -- tools/tests/golden/ core/roles/` debe salir vacío (CA-7.2, CA-7.5).
