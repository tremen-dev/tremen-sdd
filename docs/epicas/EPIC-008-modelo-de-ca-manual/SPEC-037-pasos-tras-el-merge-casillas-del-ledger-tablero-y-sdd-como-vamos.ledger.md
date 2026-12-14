---
id: SPEC-037
tipo: ledger
epica: EPIC-008
---
# Ledger — SPEC-037 Pasos tras el merge: casillas del ledger, tablero y sdd-como-vamos

## Resumen
- Fase: <!-- refleja el estado de la spec; la fuente de verdad es el frontmatter de la spec -->
- Rama: `ft/SPEC-037-pasos-tras-el-merge-casillas-del-ledger-tablero-y-sdd-como-vamos`

## Matriz de criterios de aceptación
<!-- sdd-seccion: matriz -->
<!-- Escritores: sdd-implementador rellena Implementado y Test; sdd-verificador rellena Verif. y Estado. Nunca al revés. -->
<!-- Estados por CA: ✅ cerrado · ⚠️ parcial/salvedad sin aceptar · 🚧 en curso · ❌ sin empezar · n-a · ⏳ CA manual pendiente (solo en un CA [manual]) -->
<!-- Calificadores de ✅ (ADR-020 §4 de tremen-sdd), cada uno como mucho una vez: ✅ [desviación] (se cumplió la comprobación con otro medio) · ✅ [salvedad: <persona>, <AAAA-MM-DD>] (una persona aceptó la diferencia ese día) · ✅ [confirmado: <persona>, <AAAA-MM-DD>] (lo ejecutó un agente y la persona confirmó el resultado). -->
<!-- Un CA está ✅ solo cuando Implementado + Test + Verif. aplicables están en verde. Una salvedad no aceptada por una persona nunca es ✅ (RN-12 de tremen-sdd): queda en ⚠️ hasta que una persona la acepta. -->
| CA | Implementado (fichero) | Test (fichero/caso) | Verif. | Estado |
|---|---|---|---|---|
| CA-1 | `core/templates/es/artefactos/SPEC.ledger.md` (sección «Pendiente del humano tras el merge», marca `tras-merge`, comentario de ADR-023 §2); `core/lib/ca-manual.mjs` (`MARCAS_SECCION` con `tras-merge`, `titulosLedger().trasMerge`); `tools/checks/prosa-gates.mjs` (`checkPlantillasLedger` exige la marca por recorrer `MARCAS_SECCION`); `tools/tests/golden/scaffold-es.json` (solo la entrada del ledger, commit 2b97f6c) | `tools/tests/tras-merge-plantilla.test.mjs` (CA-1.1 a CA-1.6); siguen en verde `tools/tests/plantillas-ledger.test.mjs`, `tools/tests/ledger-evidencia-plantilla.test.mjs` (CA-3.5: el golden es la plantilla), `core/tests/ca-manual-secciones.test.mjs`, `core/tests/ca-manual-marcas-seccion.test.mjs`, `tools/tests/golden-es.test.mjs` | | ❌ |
| CA-2 | `core/lib/ca-manual.mjs`: `leerLedger().trasMerge` (casillas), `esPaso`, `fechaHecho`, `pasosTrasMerge`, `ordenarPasos`, título del CA en `leerCAs` | `core/tests/tras-merge-lector.test.mjs` (CA-2.1 a CA-2.5 (a)–(d)); fixture F en `core/tests/_tras-merge-fixtures.mjs` | | ❌ |
| CA-3 | `core/lib/ca-manual.mjs` (`erroresCasillas`); `core/scripts/valida.mjs`; `core/mensajes/es/mensajes.json` (`valida.casilla-*`) | `core/tests/tras-merge-valida.test.mjs` (casos (a) a (h), dos errores, CA-3.3) | | ❌ |
| CA-4 | `core/scripts/estado.mjs` (`guardaCasillas`, tras las guardas de SPEC-030 y SPEC-032); `core/lib/ca-manual.mjs` (`pasosSinCasilla`); `core/mensajes/es/mensajes.json` (`estado.hecho-casillas*`) | `core/tests/tras-merge-estado.test.mjs` (casos (a) a (f), CLI en (b), firma y guardas anteriores antes, solo hecho) | | ❌ |
| CA-5 | `core/scripts/tablero.mjs` (marca en la fila, sección de pasos entre épicas y ADRs, `--stdout`); `core/mensajes/es/mensajes.json` (`tablero.estado-con-pasos`, `tablero.titulo-pasos`, `tablero.paso`, `tablero.paso-espera`) | `core/tests/tras-merge-tablero.test.mjs` (CA-5.1 a CA-5.7); `core/tests/ca-manual-fuente-unica-ledger.test.mjs` (CA-10.3 ampliado a `tablero.mjs` y test propio de CA-5.8); `tools/tests/golden-es.test.mjs` (el caso del tablero no cambia) | | ❌ |
| CA-6 | `core/roles/es/sdd-arquitecto.md` (sección «CA posmerge y pasos opcionales»); `core/templates/es/artefactos/SPEC.md` (dos frases en el comentario de la ficha); `tools/checks/prosa-gates.mjs` (`REGLAS_ARQUITECTO`, `checkProsaArquitecto`); `tools/tests/golden/scaffold-es.json` (entrada de la spec, commit dbce063; ver F-SPEC-037-1) | `tools/tests/prosa-tras-merge.test.mjs` (CA-6: un negativo por concepto, función y CLI; CA-6.5; CA-6.6); sigue en verde `tools/tests/regla-salvedad.test.mjs` (SPEC-030 CA-6.1 y 6.2) | | ❌ |
| CA-7 | `core/roles/es/sdd-verificador.md` (sección «Pasos tras el merge: las casillas»); `tools/checks/prosa-gates.mjs` (`REGLAS_VERIFICADOR_TRAS_MERGE`, `checkProsaVerificadorTrasMerge`, exigidas por el CLI junto a `REGLAS_VERIFICADOR`; ver F-SPEC-037-2) | `tools/tests/prosa-tras-merge.test.mjs` (CA-7: un negativo por concepto; los de SPEC-033 siguen exigidos); sigue en verde `tools/tests/prosa-ca-manual.test.mjs` | | ❌ |
| CA-8 | `core/roles/es/sdd-como-vamos.md` (grupo «Pasos tras el merge», sin duplicar en residual, `--stdout`); `tools/checks/prosa-gates.mjs` (`REGLAS_COMO_VAMOS`, `checkProsaComoVamos`) | `tools/tests/prosa-tras-merge.test.mjs` (CA-8: un negativo por concepto, función y CLI) | | ❌ |
| CA-9 | Sin código propio. Cambio de fixture: `core/tests/_ca-manual-fixtures.mjs` (`ledger(estados, { casillas })`) y `core/tests/ca-manual-estado-hecho.test.mjs` (casos (a): casilla de CA-2) | `npm test`, `npm run check`, `node core/scripts/valida.mjs`; `tools/tests/prosa-tras-merge.test.mjs` (CA-9.1); `core/tests/tras-merge-tablero.test.mjs` (árbol real sin specs del modelo); comparación a mano del tablero real, base 32aea39 frente a la rama: idéntico (8515 bytes, misma fecha) | | ❌ |

## Evidencia de CA manuales
<!-- sdd-seccion: evidencia -->
<!-- ADR-020 §8 de tremen-sdd. Solo se añaden filas, una por CA [manual] y entorno (Entorno vacío o - si su comprobacion no tiene etiqueta). La escribe quien ejecutó: el orquestador si ejecutó el humano, con lo que el humano aportó. Observado es el resultado de la `comprobacion`, no la salida del comando. Commit es el SHA del código sobre el que se ejecutó (7 a 40 hex). Fecha en AAAA-MM-DD. Notas: desviación, consentimiento confirmado y por quién, precondiciones. Añadir filas no toca Verif., Estado ni el veredicto: el paso de ⏳ a ✅ lo da siempre el verificador. -->
| CA | Entorno | Ejecutó | Observado | Commit | Fecha | Notas |
|---|---|---|---|---|---|---|

## Veredicto del verificador
<!-- sdd-seccion: veredicto -->
<!-- Lo escribe SOLO sdd-verificador. Los veredictos se añaden arriba: el primero de la sección es el vigente. Cada uno empieza por una línea de cabecera: **GREEN — AAAA-MM-DD — sdd-verificador**, **RED — AAAA-MM-DD — sdd-verificador** o **PARCIAL — AAAA-MM-DD — sdd-verificador**, y detrás, entre paréntesis, tokens entre backticks: `commit <SHA de 7 a 40 hex>` (el commit verificado; obligatorio en el PARCIAL) y, en una ronda acotada, `acotada`. Ejemplo: **PARCIAL — 2026-11-27 — sdd-verificador** (`commit 1a2b3c4`). GREEN, RED, PARCIAL, commit y acotada no se traducen. Debajo de la cabecera, el resumen en prosa libre. -->

## Evidencia visual
<!-- Tabla CA → captura en _qa/SPEC-037/. Informe HTML opcional: _qa/SPEC-037/informe.html -->

## Salvedades / follow-ups
<!-- IDs F-SPEC-037-1, F-SPEC-037-2… con destino (spec futura o EPIC-MEJORA). -->
| ID | Qué | Destino |
|---|---|---|
| F-SPEC-037-1 | **Golden de scaffold en dos entradas (CA-1.6 frente a CA-6.5).** CA-1.6 dice que de `tools/tests/golden/scaffold-es.json` «solo cambia» la entrada del ledger. Eso se cumple para el cambio de CA-1 (commit 2b97f6c: solo la entrada del ledger). Pero CA-6.5 obliga a cambiar el comentario de `core/templates/es/artefactos/SPEC.md`, y scaffold copia la plantilla tal cual, así que la entrada de la spec también cambia (commit dbce063, solo esa entrada). Ninguna aserción de `tools/tests/golden-es.test.mjs` cambia. Leído en conjunto, la spec no se puede cumplir con una sola entrada; es lo mismo que pasó en SPEC-030 (F-SPEC-030-1, dos entradas). **Pregunta para el gate**: ¿se acepta? **Decidido por Alberto Fojo el 2026-12-14:** se acepta el cambio en la entrada de la spec del golden de scaffold, por CA-6.5, en su commit aparte (dbce063), con el precedente de F-SPEC-030-1. | Cerrado (decisión del humano) |
| F-SPEC-037-2 | **CA-7 «`REGLAS_VERIFICADOR`, ampliado» frente a CA-9.2.** `tools/tests/prosa-git-config.test.mjs` (SPEC-036 CA-2.4) fija con una huella `REGLAS_VERIFICADOR` y `checkProsaVerificador` tal como los dejó SPEC-033. Ampliar esa lista obliga a cambiar la huella esperada, que es cambiar una aserción de un test que ya existía, y CA-9.2 lo prohíbe. Lo implementado: los conceptos de CA-7 van en `REGLAS_VERIFICADOR_TRAS_MERGE` (`checkProsaVerificadorTrasMerge`) y el CLI de `prosa-gates.mjs` exige al verificador las dos listas; cada concepto tiene su negativo, y los de SPEC-033 siguen exigidos. **Pregunta abierta para el humano**: (a) aceptar la lista aparte, o (b) ampliar `REGLAS_VERIFICADOR` y actualizar la huella de SPEC-036 CA-2.4 como cambio justificado. Las dos son un cambio de pocas líneas. **Decidido por Alberto Fojo el 2026-12-14: opción (a).** Los conceptos nuevos van en la lista aparte `REGLAS_VERIFICADOR_TRAS_MERGE` y el check exige las dos listas; la huella de SPEC-036 CA-2.4 no cambia. | Cerrado (decisión del humano) |
| F-SPEC-037-3 | **Nota de `docs/fundacion/dominio.md`** (términos `frontmatter` y `tablero`): el tablero ya no sale solo de los frontmatters. ADR-023 (Consecuencias) y la spec dicen que la actualiza el arquitecto al cerrar SPEC-037 (RN-08, RN-13). No la toca el implementador. | sdd-arquitecto, al pasar SPEC-037 a hecho |
| F-SPEC-037-4 | **Kimi: sdd-como-vamos sin shell.** `adapters/kimi-code/agents/sdd-como-vamos.yaml` solo permite Read, Grep y Glob, así que en Kimi el rol no puede ejecutar `tablero.mjs --stdout` (CA-8.4). La prosa del rol es agnóstica y cumple CA-8; el permiso del adaptador está fuera de los CA. En Claude Code (skill en el contexto principal) y en opencode (sin `bash: deny`) no pasa. | EPIC-MANT o spec de adaptadores |
| F-SPEC-037-5 | **«Dependencias abiertas» de un paso.** `pasosTrasMerge` da como `dependenciasAbiertas` las de `depende-de` que no están cerradas en la matriz, sean pasos o no (CA-2.4: «cuáles de sus dependencias siguen abiertas»). El orden del tablero solo espera a las que son pasos de la lista (ADR-023 §1). En una spec en `hecho` los CA bloqueantes están cerrados, así que solo difiere si un paso depende de un CA automático con `bloquea-hecho: no` sin cerrar: el tablero diría «espera a» ese CA. | verificador (juicio) |

**Cambios de fixture (CA-9.2), uno a uno.** (1) `core/tests/_ca-manual-fixtures.mjs`: `ledger(estados)` admite un segundo argumento opcional `{ casillas }` que añade la sección «Pendiente del humano tras el merge»; sin él, el ledger es byte a byte el de antes. (2) `core/tests/ca-manual-estado-hecho.test.mjs`, los tres casos (a) de SPEC-030 CA-4: su spec tiene CA-2 `[manual]` con `bloquea-hecho: no` en ⏳, que es un paso abierto, y CA-4 de esta spec exige su casilla para dar `hecho`; la fixture añade `- [ ] CA-2`. No cambia ninguna aserción. Ningún test fijaba tres marcas de sección (CA-1.3): el de SPEC-033 CA-1.1 recorre sus tres marcas y sigue en verde con la cuarta.

## Cómo retomar (handoff)
<!-- Estado real del trabajo para la siguiente sesión: qué está hecho, qué falta, dónde seguir. -->
- Implementados CA-1 a CA-9 con sus tests. Base 32aea39; rama `ft/SPEC-037-pasos-tras-el-merge-casillas-del-ledger-tablero-y-sdd-como-vamos`, sin push. `npm test` 1324/1324 en verde, `npm run check` OK y `node core/scripts/valida.mjs` OK.
- **Decisiones del humano (Alberto Fojo, 2026-12-14):** F-SPEC-037-1 aceptado (dos entradas del golden de scaffold, en commits separados) y F-SPEC-037-2 con la opción (a) (lista aparte `REGLAS_VERIFICADOR_TRAS_MERGE`, la huella de SPEC-036 no cambia). Los dos follow-ups quedan cerrados y la spec pasa a `en-revision`; el código no cambia.
- Ningún CA de esta spec es `[manual]`; no aplica el registro de manuales.
- Todo reconocimiento nuevo vive en el lector (`core/lib/ca-manual.mjs`): `leerLedger().trasMerge`, `esPaso`, `pasosTrasMerge`, `ordenarPasos`, `erroresCasillas`, `pasosSinCasilla`. `valida.mjs`, `estado.mjs` y `tablero.mjs` solo los importan.
- Para reproducir: `node --test core/tests/tras-merge-*.test.mjs tools/tests/tras-merge-plantilla.test.mjs tools/tests/prosa-tras-merge.test.mjs`, y después `npm test` y `npm run check` (no a la vez: los dos reconstruyen `dist/`).
- Tablero del árbol real: `renderBoard` de la base 32aea39 y el de la rama dan la misma salida (8515 bytes) con la misma fecha.
- No se ejecutó `git config` en el repositorio ni en el worktree.
