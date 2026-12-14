---
id: SPEC-033
tipo: ledger
epica: EPIC-008
---
# Ledger — SPEC-033 Roles del orquestador y del verificador en el modelo de CA manual

## Resumen
- Fase: <!-- refleja el estado de la spec; la fuente de verdad es el frontmatter de la spec -->
- Rama: `ft/SPEC-033-roles-del-orquestador-y-del-verificador-en-el-modelo-de-ca-manual`

## Matriz de criterios de aceptación
<!-- Escritores: sdd-implementador rellena Implementado y Test; sdd-verificador rellena Verif. y Estado. Nunca al revés. -->
<!-- Estados por CA: ✅ cerrado · ⚠️ parcial/salvedad sin aceptar · 🚧 en curso · ❌ sin empezar · n-a · ⏳ CA manual pendiente (solo en un CA [manual]) -->
<!-- Calificadores de ✅ (ADR-020 §4 de tremen-sdd), cada uno como mucho una vez: ✅ [desviación] (se cumplió la comprobación con otro medio) · ✅ [salvedad: <persona>, <AAAA-MM-DD>] (una persona aceptó la diferencia ese día) · ✅ [confirmado: <persona>, <AAAA-MM-DD>] (lo ejecutó un agente y la persona confirmó el resultado). -->
<!-- Un CA está ✅ solo cuando Implementado + Test + Verif. aplicables están en verde. Una salvedad no aceptada por una persona nunca es ✅ (RN-12 de tremen-sdd): queda en ⚠️ hasta que una persona la acepta. -->
| CA | Implementado (fichero) | Test (fichero/caso) | Verif. | Estado |
|---|---|---|---|---|
| CA-1 | `core/templates/es/artefactos/SPEC.ledger.md` (marcas `<!-- sdd-seccion: matriz|evidencia|veredicto -->` bajo cada título); `core/lib/ca-manual.mjs` (`seccionesLedger`, `MARCAS_SECCION`; `titulosLedger` saca cada título de la única sección con su marca, null si falta o se repite; `sin-matriz` con la marca como título si no hay título); `tools/checks/prosa-gates.mjs` (`checkPlantillasLedger`, cableado en `npm run check` vía prosa-gates); `tools/tests/golden/scaffold-es.json` (solo la entrada del ledger) | `core/tests/ca-manual-marcas-seccion.test.mjs`: 1.1 marcas en la plantilla es; 1.2 (a) y (b) títulos traducidos, lector, valida y hecho en árbol zz; 1.3 (c) y (e) título null, valida ≠0 y hecho negado con la spec intacta. `tools/tests/plantillas-ledger.test.mjs`: 1.4 árbol real, (a) zz pasa y nombra es, zz; (c), (d), (e) y matriz de otras columnas fallan nombrando idioma, plantilla y marca/tabla. 1.5: `ledger-evidencia-plantilla` CA-3.5 y `golden-es` sin cambios. 1.6: `ca-manual-secciones` sin cambios | | ❌ |
| CA-2 | `core/lib/ca-manual.mjs` (`leerLedger` devuelve `veredictos`; `leerVeredicto`, `veredictoVigente`, `erroresVeredicto`, `TIPOS_VEREDICTO`, `FIRMA_VEREDICTO`: cabecera `**TIPO — fecha — firma**` con tokens `commit <SHA>` y `acotada` entre paréntesis, solo en la sección con la marca `veredicto`, fuera de comentarios y bloques de código); `core/scripts/valida.mjs` (errores de cabecera de PARCIAL en una spec del modelo); textos `valida.veredicto-forma|fecha|firma|commit`; comentario de «Veredicto del verificador» en `core/templates/es/artefactos/SPEC.ledger.md` (y la entrada del ledger de `scaffold-es.json`); fixture `cabeceraVeredicto`/`cabeceraParcial` y opción `veredicto` de `ledgerSecciones` en `core/tests/_evidencia-fixtures.mjs` | `core/tests/ca-manual-veredicto.test.mjs`: 2.2 (a) PARCIAL vigente, (b) GREEN acotado encima, (e) vacía, cabecera en comentario/código no cuenta; 2.3 (c) ×3 (sin commit, `commit main`, SHA de 6 hex), (d) fecha y firma, cada cabecera de PARCIAL y no solo la vigente; 2.4 GREEN/RED sin formato y sin cabeceras sin error, (f) spec sin el modelo sin error; 2.5 comentario de la plantilla | | ❌ |
| CA-3 | `core/scripts/ronda-acotada.mjs` (`evaluarRonda`: H del PARCIAL vigente del ledger en HEAD vía el lector; `--desde` opcional, tiene que resolver a H; frontera `H..HEAD` + lo no commiteado; P = primer commit de `git rev-list --reverse --ancestry-path H..HEAD -- <ledger>` cuyo vigente es la misma cabecera; matriz y evidencia de referencia leídas en P; cabecera de trabajo igual a la de P; `COMANDOS_GIT` + `rev-list`); `core/lib/ca-manual.mjs` (`compararRonda` etiqueta P); textos `ronda.uso`, `ronda.admisible`, `ronda.motivo.*` (nuevos: `ledger-sin-head`, `sin-veredicto`, `vigente-no-parcial`, `parcial-sin-commit`, `parcial-inexistente`, `parcial-no-antepasado`, `desde-distinto`, `sin-p`, `veredicto-cambiado`; quitado `ledger-sin-v`) | `core/tests/ronda-acotada-parcial.test.mjs`: (a) sin `--desde` lista CA-2 con su fila; (b) `--desde H` y SHA corto; (c) `--desde P` y otro SHA; (d) C de código, sin y con `--desde C`; (e) RED, GREEN y sin veredicto; (f) SHA inexistente, no antepasado y sin `commit` válido; (g) PARCIAL en un commit con código; (h) cabecera de trabajo con otro SHA; 3.3 referencia en P (en H CA-2 en ❌) y fila de CA-1 cambiada; 3.5 `COMANDOS_GIT` de lectura y sin escritura. 3.6: `core/tests/ronda-acotada.test.mjs` (31 tests de SPEC-032) en verde sin cambiar aserciones; cambios de fixture en F-SPEC-033-1 | | ❌ |
| CA-4 | `core/scripts/ronda-acotada.mjs` (`erroresEvidencia` del lector sobre las filas nuevas de `compararRonda`; motivo `evidencia` con el texto `valida.evidencia.*` del catálogo, sin segunda redacción) | `core/tests/ronda-acotada-parcial.test.mjs`: (c)–(i) de SPEC-032 CA-4 (CA no manual, inexistente, entorno, Ejecutó vacío y `desconocido`, Observado vacío, Commit no SHA, Fecha) no admisibles y el motivo contiene, desde «línea N:», el mismo texto que da `valida`; 4.2 dos filas, dos motivos; 4.4 fila correcta admisible. 4.3: `core/tests/ca-manual-fuente-unica-ledger.test.mjs` (10.3) en verde | | ❌ |
| CA-5 | `core/tests/_cli-barrera.mjs` (`CLI_NUCLEO` con los seis CLI y sus argumentos; `clisDelNucleo` autodescubre los `core/scripts/*.mjs` con shebang de node; `clisSinCobertura`); `tools/tests/golden/_casos.mjs` (caso `barrera.ronda-acotada` y `SCRIPTS_BARRERA`); `tools/tests/golden/barrera-es.json` recapturado con `captura.mjs` desde el commit base `8795dc6` (`origin/main`): solo se añade `barrera.ronda-acotada`; `es.json` sale idéntico y `scaffold-es.json` idéntico al de la base | `core/tests/cli-sdd-guard.test.mjs`: 5.1 cada CLI de `CLI_NUCLEO` sin `.sdd.json` (≠0, `.sdd.json` en stderr, el temporal sin ficheros nuevos); 5.2 ronda con `.sdd.json` no da la barrera; 5.4 cobertura y control con `septimo.mjs`. `tools/tests/cli-barrera-cobertura.test.mjs`: 5.4 cobertura en `cli-sdd-guard` y `ejecutaBarrera`, control que nombra `septimo.mjs` en las dos. 5.3: `tools/tests/golden-es.test.mjs` y `tools/tests/idioma-emisores.test.mjs` CA-5(i) (zz) en verde. 5.5: títulos sin «cinco»/«5» en `cli-sdd-guard`, `golden-es` e `idioma-emisores` | | ❌ |
| CA-6 | | | | ❌ |
| CA-7 | | | | ❌ |
| CA-8 | | | | ❌ |
| CA-9 | | | | ❌ |
| CA-10 | | | | ❌ |

## Evidencia de CA manuales
<!-- ADR-020 §8 de tremen-sdd. Solo se añaden filas, una por CA [manual] y entorno (Entorno vacío o - si su comprobacion no tiene etiqueta). La escribe quien ejecutó: el orquestador si ejecutó el humano, con lo que el humano aportó. Observado es el resultado de la `comprobacion`, no la salida del comando. Commit es el SHA del código sobre el que se ejecutó (7 a 40 hex). Fecha en AAAA-MM-DD. Notas: desviación, consentimiento confirmado y por quién, precondiciones. Añadir filas no toca Verif., Estado ni el veredicto: el paso de ⏳ a ✅ lo da siempre el verificador. -->
| CA | Entorno | Ejecutó | Observado | Commit | Fecha | Notas |
|---|---|---|---|---|---|---|

## Veredicto del verificador
<!-- GREEN/RED + fecha + resumen. Lo escribe SOLO sdd-verificador. -->

## Evidencia visual
<!-- Tabla CA → captura en _qa/SPEC-033/. Informe HTML opcional: _qa/SPEC-033/informe.html -->

## Salvedades / follow-ups
<!-- IDs F-SPEC-033-1, F-SPEC-033-2… con destino (spec futura o EPIC-MEJORA). -->

## Cómo retomar (handoff)
<!-- Estado real del trabajo para la siguiente sesión: qué está hecho, qué falta, dónde seguir. -->
