---
id: SPEC-036
tipo: ledger
epica: EPIC-FIX
---
# Ledger — SPEC-036 Los roles no escriben en la configuración de git del repositorio real

## Resumen
- Fase: <!-- refleja el estado de la spec; la fuente de verdad es el frontmatter de la spec -->
- Rama: `ft/SPEC-036-los-roles-no-escriben-en-la-configuracion-de-git` (base origin/main `9238c5e`)

## Matriz de criterios de aceptación
<!-- sdd-seccion: matriz -->
<!-- Escritores: sdd-implementador rellena Implementado y Test; sdd-verificador rellena Verif. y Estado. Nunca al revés. -->
<!-- Estados por CA: ✅ cerrado · ⚠️ parcial/salvedad sin aceptar · 🚧 en curso · ❌ sin empezar · n-a · ⏳ CA manual pendiente (solo en un CA [manual]) -->
<!-- Calificadores de ✅ (ADR-020 §4 de tremen-sdd), cada uno como mucho una vez: ✅ [desviación] (se cumplió la comprobación con otro medio) · ✅ [salvedad: <persona>, <AAAA-MM-DD>] (una persona aceptó la diferencia ese día) · ✅ [confirmado: <persona>, <AAAA-MM-DD>] (lo ejecutó un agente y la persona confirmó el resultado). -->
<!-- Un CA está ✅ solo cuando Implementado + Test + Verif. aplicables están en verde. Una salvedad no aceptada por una persona nunca es ✅ (RN-12 de tremen-sdd): queda en ⚠️ hasta que una persona la acepta. -->
| CA | Implementado (fichero) | Test (fichero/caso) | Verif. | Estado |
|---|---|---|---|---|
| CA-1 | `core/roles/es/sdd-implementador.md`, `core/roles/es/sdd-verificador.md`, `core/roles/es/sdd-orquestador.md` (sección «La configuración de git», siete conceptos) | `tools/tests/prosa-git-config.test.mjs`: «CA-1: la prosa real de <rol> pasa…», «CA-2.3: cada concepto… una sola vez en <rol>», «CA-1: … conservan la precondición de .sdd.json», «CA-1: el verificador sigue sin permiso…», «CA-1: el orquestador conserva…», «CA-1: el implementador conserva…» | | ❌ |
| CA-2 | `tools/checks/prosa-gates.mjs`: `REGLAS_GIT_CONFIG`, `checkProsaGitConfig`, `ROLES_GIT_CONFIG` y su bloque en el CLI (mensaje cita SPEC-036; éxito menciona la configuración de git) | `tools/tests/prosa-git-config.test.mjs`: «CA-2.1» (árbol real y copia intacta con `--raiz`), «CA-2.2» (21 negativos, 3 roles × 7 conceptos, función y CLI), «CA-2.3», «CA-2.4» (huellas de las cinco listas y las cuatro funciones de la base, ids disjuntos, negativos de SPEC-028/033 intactos, `tools/checks/` sin ficheros nuevos) | | ❌ |
| CA-3 | Sin cambios en tests ni fixtures existentes: `git diff --name-status 9238c5e HEAD -- core/tests tools/tests adapters core/roles/es/_descripciones.json` solo lista los dos tests nuevos (A) | `npm test` (1191/1191), `npm run check` y `valida.mjs` en verde; `prosa-gates.test`, `prosa-ca-manual.test`, `regla-salvedad.test`, `check.test`, `roles-fuente-unica.test`, `descripcion-fuente-unica.test` sin tocar | | ❌ |
| CA-4 | `CHANGELOG.md`: entrada al final de «Corregido» de «[Sin publicar] — 0.5.1» | `tools/tests/changelog-spec-036.test.mjs` (qué se rompía, desde cuándo, qué cambia) | | ❌ |

## Evidencia de CA manuales
<!-- sdd-seccion: evidencia -->
<!-- ADR-020 §8 de tremen-sdd. Solo se añaden filas, una por CA [manual] y entorno (Entorno vacío o - si su comprobacion no tiene etiqueta). La escribe quien ejecutó: el orquestador si ejecutó el humano, con lo que el humano aportó. Observado es el resultado de la `comprobacion`, no la salida del comando. Commit es el SHA del código sobre el que se ejecutó (7 a 40 hex). Fecha en AAAA-MM-DD. Notas: desviación, consentimiento confirmado y por quién, precondiciones. Añadir filas no toca Verif., Estado ni el veredicto: el paso de ⏳ a ✅ lo da siempre el verificador. -->
| CA | Entorno | Ejecutó | Observado | Commit | Fecha | Notas |
|---|---|---|---|---|---|---|

## Veredicto del verificador
<!-- sdd-seccion: veredicto -->
<!-- Lo escribe SOLO sdd-verificador. Los veredictos se añaden arriba: el primero de la sección es el vigente. Cada uno empieza por una línea de cabecera: **GREEN — AAAA-MM-DD — sdd-verificador**, **RED — AAAA-MM-DD — sdd-verificador** o **PARCIAL — AAAA-MM-DD — sdd-verificador**, y detrás, entre paréntesis, tokens entre backticks: `commit <SHA de 7 a 40 hex>` (el commit verificado; obligatorio en el PARCIAL) y, en una ronda acotada, `acotada`. Ejemplo: **PARCIAL — 2026-11-27 — sdd-verificador** (`commit 1a2b3c4`). GREEN, RED, PARCIAL, commit y acotada no se traducen. Debajo de la cabecera, el resumen en prosa libre. -->

## Evidencia visual
<!-- Tabla CA → captura en _qa/SPEC-036/. Informe HTML opcional: _qa/SPEC-036/informe.html -->

## Salvedades / follow-ups
<!-- IDs F-SPEC-036-1, F-SPEC-036-2… con destino (spec futura o EPIC-MEJORA). -->
- **F-SPEC-036-1** (destino: quien integre la rama `docs/changelog-0.6.0`). `tools/tests/changelog-spec-034.test.mjs` busca la sección por el título `## [Sin publicar]`: al renombrarla a 0.6.0 fallará. `changelog-spec-036.test.mjs` toma la primera sección `## [` (la vigente) y no se rompe con ese renombrado.
- **F-SPEC-036-2** (destino: EPIC-MEJORA, si se quiere). Las huellas de CA-2.4 (sha256 de las listas `REGLAS_*` y de las funciones `checkProsa*` de la base) fijan literalmente que no cambian: una spec futura que las cambie a propósito tendrá que actualizar esas huellas en `prosa-git-config.test.mjs`.

## Cómo retomar (handoff)
<!-- Estado real del trabajo para la siguiente sesión: qué está hecho, qué falta, dónde seguir. -->
- Hechos los cuatro CA; la spec queda en `en-revision` para el verificador. Ningún CA es manual.
- La regla es la misma sección «La configuración de git» en los tres roles, justo antes de «Reglas duras».
- Para reproducir: `npm test`, `npm run check`, `node core/scripts/valida.mjs` y `node --test tools/tests/prosa-git-config.test.mjs tools/tests/changelog-spec-036.test.mjs`.
- Durante la implementación no se ejecutó `git config` en el repositorio ni en el worktree (`git config --local --get user.name` vacío).
