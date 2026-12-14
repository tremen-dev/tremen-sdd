---
id: SPEC-034
tipo: ledger
epica: EPIC-FIX
---
# Ledger — SPEC-034 Los hooks resuelven la raiz desde el fichero editado, no desde el cwd de la sesion

## Resumen
- Fase: <!-- refleja el estado de la spec; la fuente de verdad es el frontmatter de la spec -->
- Rama: `ft/SPEC-034-los-hooks-resuelven-la-raiz-desde-el-fichero-editado`

## Matriz de criterios de aceptación
<!-- sdd-seccion: matriz -->
<!-- Escritores: sdd-implementador rellena Implementado y Test; sdd-verificador rellena Verif. y Estado. Nunca al revés. -->
<!-- Estados por CA: ✅ cerrado · ⚠️ parcial/salvedad sin aceptar · 🚧 en curso · ❌ sin empezar · n-a · ⏳ CA manual pendiente (solo en un CA [manual]) -->
<!-- Calificadores de ✅ (ADR-020 §4 de tremen-sdd), cada uno como mucho una vez: ✅ [desviación] (se cumplió la comprobación con otro medio) · ✅ [salvedad: <persona>, <AAAA-MM-DD>] (una persona aceptó la diferencia ese día) · ✅ [confirmado: <persona>, <AAAA-MM-DD>] (lo ejecutó un agente y la persona confirmó el resultado). -->
<!-- Un CA está ✅ solo cuando Implementado + Test + Verif. aplicables están en verde. Una salvedad no aceptada por una persona nunca es ✅ (RN-12 de tremen-sdd): queda en ⚠️ hasta que una persona la acepta. -->
| CA | Implementado (fichero) | Test (fichero/caso) | Verif. | Estado |
|---|---|---|---|---|
| CA-1 | `core/lib/entrypoint.mjs` (`raizSddDelFichero`, junto a `buscarRaizSdd`) | `core/tests/raiz-del-fichero.test.mjs` (casos (a)–(h); cierre de imports solo `node:*`/`core/lib`, sin procesos); fixture `core/tests/_worktrees-fixtures.mjs` | OK: casos (a)–(h) leídos y en verde, fixture con `git worktree add` real; (e) comprueba que `src/nuevo` no existe. Import: `entrypoint.mjs` ya importaba `./mensajes.mjs` en la base `de3b8d3` y ADR-022 §2 admite «`buscarRaizSdd` aplicada al fichero», que vive ahí (ADR-015): «solo importa `node:*`» se lee como lo comprueba la spec (`nucleo-aislado` en verde; cierre de imports solo `node:*` + `core/lib`, sin `child_process`). Sin procesos | ✅ |
| CA-2 | `adapters/{claude-code,kimi-code,antigravity}/hooks/require-spec.mjs`, `adapters/opencode/plugins/require-spec.mjs`, sus `_comun.mjs` | `tools/tests/raiz-del-fichero-hooks.test.mjs` (CA-2.1, CA-2.2, CA-2.3 × 4 adaptadores) | OK: test leído (4 adaptadores × (a)–(f), motivo con la rama del fichero). Reproducción propia contra `dist/` (repo temporal, worktrees reales): sesión en P → W `wip`, N anidado `wip2`, sesión en `P/src` → `main`, sesión fuera de todo proyecto, ruta relativa, `..`, barras `/`, directorio nuevo y antigravity con `workspacePaths [P, W]` sin `cwd`: todos deniegan con la rama del árbol del fichero en los cuatro adaptadores; W1 con spec aprobada y README no vigilado permiten | ✅ |
| CA-3 | los mismos de CA-2 (`.sdd.json`, excepción de ADR-017 §2 y rutas vigiladas de la raíz del fichero) | `tools/tests/raiz-del-fichero-hooks.test.mjs` (CA-3.1–CA-3.4 × 4 adaptadores) | OK: test leído (4 adaptadores; (c)/(d) comprueban el texto de SPEC-027 y la ruta del `.sdd.json` del fichero). Reproducción propia con P en `{ roto`: W/README.md y un fichero sin raíz permiten, P/README.md deniega, P/.sdd.json permite (claude-code, kimi-code) | ✅ |
| CA-4 | `adapters/claude-code/hooks/calidad.mjs`, `adapters/antigravity/hooks/calidad.mjs` | `tools/tests/raiz-del-fichero-calidad.test.mjs` (CA-4.1–CA-4.4) | OK: test leído; (c) con stub de `ruff` (exit 2) prueba que lintea con `ruff.toml` de W2 y no lo invoca con `ruff.toml` solo en P. Reproducción propia: spec coherente con épica solo en W1, sesión P → exit 0 sin stderr (claude-code) y `{}` sin aviso (antigravity); una épica de verdad inexistente sigue dando exit 2 con la sesión en `P/src` o en otro worktree | ✅ |
| CA-5 | `core/scripts/valida.mjs` (`validateTouched`), los dos `calidad.mjs` | `tools/tests/raiz-del-fichero-calidad.test.mjs` (CA-5.1–CA-5.4) | OK: test leído ((a)–(d), las dos ramas de `validateTouched`). Reproducción propia: ledger con línea encima de `---` en W1, sesión P → claude-code exit 2 «sin frontmatter o sin 'id'», antigravity `{}` + stderr, exit 0 | ✅ |
| CA-6 | `adapters/{claude-code,kimi-code,antigravity}/hooks/protege-verdad.mjs` | `tools/tests/raiz-del-fichero-hooks.test.mjs` (CA-6.1–CA-6.3; degradación de Kimi y antigravity sin regla de dueño) | OK: test leído ((a)–(e) en los tres adaptadores; Kimi sin rol degrada; antigravity sin regla de dueño). Reproducción propia: FOUNDATION.md de W y de N con `sdd-implementador` desde P, y de P desde `P/src`, deniegan (claude-code, kimi-code); tablero de W desde una sesión fuera de proyecto deniega; `tremen-sdd:sdd-arquitecto` permite | ✅ |
| CA-7 | los `_comun.mjs` de los cuatro adaptadores reexportan `raizSddDelFichero` | `tools/tests/raiz-del-fichero-fuente-unica.test.mjs` (CA-7.1–CA-7.3 × 4 adaptadores) | OK: test leído (inspección del fuente + import de `dist/`). Fuente única comprobada en ejecución: en los cuatro `dist/<h>/…/_comun.mjs`, `raizSddDelFichero` es el mismo objeto (`===`) que el de `dist/<h>/core/lib/entrypoint.mjs`, y ese fichero es idéntico byte a byte a `core/lib/entrypoint.mjs`. Ningún hook llama a `show-toplevel` | ✅ |
| CA-8 | — (test de fijación: `tools/githooks/pre-commit.mjs` sin cambios) | `tools/tests/pre-commit-worktrees.test.mjs` | OK: test leído (pre-commit instalado, commit real en W2 bloqueado con `'wip'` y RN-01; W1 pasa). `git diff de3b8d3..HEAD -- tools/githooks` vacío | ✅ |
| CA-9 | `CHANGELOG.md` («[Sin publicar] — 0.5.1» › «Corregido») | `tools/tests/changelog-spec-034.test.mjs` | OK: entrada leída bajo «[Sin publicar]» › «Corregido»: cita SPEC-034 y ADR-022, los tres efectos, el ledger, «todas las versiones publicadas hasta 0.5.0» y los tres cambios para quien actualiza; test en verde | ✅ |
| CA-10 | — (`npm test`, `npm run check`, `node core/scripts/valida.mjs` en verde) | suite completa; CA-10.3 en `tools/tests/ledgers-calidad.test.mjs` | OK (verificador, HEAD c7de4cf): `npm test` 1140/1140, 0 fail, 0 skipped; `npm run check` exit 0; `valida.mjs` OK. 10.2: `git diff --name-status de3b8d3..HEAD` solo añade tests; ningún test ni fixture previo modificado (`adapters/*/tests`, `core/tests`, `tools/tests`). 10.3: el test usa una copia en un temporal con su `.sdd.json`; comprobado no vacío: rompiendo un ledger en la copia, el hook construido sale con 2 aunque la sesión sea el repo real | ✅ |

## Evidencia de CA manuales
<!-- sdd-seccion: evidencia -->
<!-- ADR-020 §8 de tremen-sdd. Solo se añaden filas, una por CA [manual] y entorno (Entorno vacío o - si su comprobacion no tiene etiqueta). La escribe quien ejecutó: el orquestador si ejecutó el humano, con lo que el humano aportó. Observado es el resultado de la `comprobacion`, no la salida del comando. Commit es el SHA del código sobre el que se ejecutó (7 a 40 hex). Fecha en AAAA-MM-DD. Notas: desviación, consentimiento confirmado y por quién, precondiciones. Añadir filas no toca Verif., Estado ni el veredicto: el paso de ⏳ a ✅ lo da siempre el verificador. -->
| CA | Entorno | Ejecutó | Observado | Commit | Fecha | Notas |
|---|---|---|---|---|---|---|

## Veredicto del verificador
<!-- sdd-seccion: veredicto -->
<!-- Lo escribe SOLO sdd-verificador. Los veredictos se añaden arriba: el primero de la sección es el vigente. Cada uno empieza por una línea de cabecera: **GREEN — AAAA-MM-DD — sdd-verificador**, **RED — AAAA-MM-DD — sdd-verificador** o **PARCIAL — AAAA-MM-DD — sdd-verificador**, y detrás, entre paréntesis, tokens entre backticks: `commit <SHA de 7 a 40 hex>` (el commit verificado; obligatorio en el PARCIAL) y, en una ronda acotada, `acotada`. Ejemplo: **PARCIAL — 2026-11-27 — sdd-verificador** (`commit 1a2b3c4`). GREEN, RED, PARCIAL, commit y acotada no se traducen. Debajo de la cabecera, el resumen en prosa libre. -->
**GREEN — 2026-12-14 — sdd-verificador** (`commit c7de4cf`)

Pasada completa sobre `c7de4cf` (base `de3b8d3`). Gates: `npm test` 1140/1140 (0 fail, 0 skipped), `npm run check` OK (4 builds + 10 checks + valida), `node core/scripts/valida.mjs` OK. Los 10 CA en ✅ con su test leído y no vacío. Comprobaciones propias contra `dist/` en un repo temporal con `git worktree add` real: los fail-open del Problema (sesión en el checkout principal escribiendo en otro worktree, worktree anidado en `.claude/worktrees/`, sesión en un subdirectorio) ya deniegan en los cuatro adaptadores, también con sesión fuera de todo proyecto, rutas relativas, `..`, barras `/`, directorios nuevos y antigravity con varios workspaces; protege-verdad igual; calidad sin el aviso falso y con el verdadero intacto. Fuente única de CA-7 comprobada en ejecución (misma función en los cuatro `dist/`, copia idéntica al núcleo). CA-10.3 no depende del árbol real (copia con su `.sdd.json`; no vacío). Desviaciones declaradas: la nota de CA-1 (`entrypoint.mjs` importa `./mensajes.mjs`, previo a esta spec) se acepta como cumplimiento: ADR-022 §2 pide la función junto a `buscarRaizSdd` y admite aplicarla tal cual, y el cierre de imports es solo `node:*` y `core/lib`, con `nucleo-aislado` en verde. La nota de opencode (base `worktree || directory` para rutas relativas) es ADR-022 §1. Observación no bloqueante: un repo git anidado sin `.sdd.json` dentro de una ruta vigilada (p. ej. un submódulo) pasa a quedar fuera de los gates de P, porque la búsqueda corta en su `.git`; es el comportamiento que fija ADR-022 §1 y CA-1 (h), coherente con L2.

## Evidencia visual
<!-- Tabla CA → captura en _qa/SPEC-034/. Informe HTML opcional: _qa/SPEC-034/informe.html -->
n-a: la spec no tiene UI (hooks, plugin y scripts); la evidencia es la de los tests, los checks y la reproducción de la matriz.

## Salvedades / follow-ups
<!-- IDs F-SPEC-034-1, F-SPEC-034-2… con destino (spec futura o EPIC-MEJORA). -->
- **F-SPEC-034-1** — destino **EPIC-FIX**. L1 y L2 pueden ver raíces distintas en un
  monorepo con `.sdd.json` en un subdirectorio del repo git: L1 (con ADR-022) lo
  encuentra; el pre-commit lo busca en la raíz de git y lo da por ausente. Ya pasaba
  antes de esta spec (decisión 5 del gate; «Fuera de alcance» de la spec).
- **Nota para el verificador (CA-1, sin follow-up)**: `raizSddDelFichero` vive en
  `core/lib/entrypoint.mjs`, junto a `buscarRaizSdd` como pide ADR-022 §2. Ese módulo
  importa `node:*` y `./mensajes.mjs` (que a su vez solo importa `node:*`); el test
  comprueba el cierre de imports, no un único nivel. `nucleo-aislado` en verde.
- **Nota (opencode, sin follow-up)**: la base para hacer absoluta una ruta relativa
  sigue siendo `worktree || directory`, como antes; solo cambia la raíz.
- **Fixtures**: ningún test existente cambia (ni aserciones ni fixtures). Los tests
  nuevos comparten `core/tests/_worktrees-fixtures.mjs` (worktrees reales con
  `git worktree add`).

## Cómo retomar (handoff)
<!-- Estado real del trabajo para la siguiente sesión: qué está hecho, qué falta, dónde seguir. -->
- Implementación terminada (sdd-implementador, 2026-12-14): CA-1 a CA-10 con test. La
  raíz de los gates L1 sale de `raizSddDelFichero` (`core/lib/entrypoint.mjs`) en los
  cuatro adaptadores; calidad valida además el ledger tocado con `validateTouched`.
- CA-10.3: los ledgers existentes del repo pasan por el hook de calidad construido sin
  avisos (no hubo hallazgo que parar).
- Los tests de hooks ejercen `dist/<harness>/`: `npm test` los construye antes.
- Siguiente paso: sdd-verificador sobre la rama
  `ft/SPEC-034-los-hooks-resuelven-la-raiz-desde-el-fichero-editado`.
