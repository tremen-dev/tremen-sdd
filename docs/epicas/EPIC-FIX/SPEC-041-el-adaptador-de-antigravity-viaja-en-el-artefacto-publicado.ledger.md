---
id: SPEC-041
tipo: ledger
epica: EPIC-FIX
---
# Ledger — SPEC-041 El adaptador de Antigravity viaja en el artefacto publicado

## Resumen
- Fase: <!-- refleja el estado de la spec; la fuente de verdad es el frontmatter de la spec -->
- Rama: `ft/SPEC-041-el-adaptador-de-antigravity-viaja-en-el-artefacto-publicado`

## Matriz de criterios de aceptación
<!-- sdd-seccion: matriz -->
<!-- Escritores: sdd-implementador rellena Implementado y Test; sdd-verificador rellena Verif. y Estado. Nunca al revés. -->
<!-- Estados por CA: ✅ cerrado · ⚠️ parcial/salvedad sin aceptar · 🚧 en curso · ❌ sin empezar · n-a · ⏳ CA manual pendiente (solo en un CA [manual]) -->
<!-- Calificadores de ✅ (ADR-020 §4 de tremen-sdd), cada uno como mucho una vez: ✅ [desviación] (se cumplió la comprobación con otro medio) · ✅ [salvedad: <persona>, <AAAA-MM-DD>] (una persona aceptó la diferencia ese día) · ✅ [confirmado: <persona>, <AAAA-MM-DD>] (lo ejecutó un agente y la persona confirmó el resultado). -->
<!-- Un CA está ✅ solo cuando Implementado + Test + Verif. aplicables están en verde. Una salvedad no aceptada por una persona nunca es ✅ (RN-12 de tremen-sdd): queda en ⚠️ hasta que una persona la acepta. -->
| CA | Implementado (fichero) | Test (fichero/caso) | Verif. | Estado |
|---|---|---|---|---|
| CA-1 | `tools/publica.mjs` (`HARNESSES`, `LAYOUT_RAIZ`, comentarios) | `tools/tests/publica.test.mjs`: «SPEC-041 CA-1.1» a «CA-1.6»; 1.7 se comprueba leyendo los comentarios | `--dry-run --out` propio: las siete entradas exactas, procedencia con los cuatro y mismo commit, `diff -r` idéntico con `dist/antigravity/`. Los tests fallan al quitar `antigravity` de `HARNESSES` y al crear `adapters/quinto`. Comentarios leídos (1.7) | ✅ |
| CA-2 | `tools/publica.mjs` (`readme`) | `tools/tests/publica.test.mjs`: «SPEC-041 CA-2.1» a «CA-2.6» (2.6 compara con el texto del README de `v0.6.1`) | README del dry-run comparado con el del tag `v0.6.1`: solo añade la fila y el bloque de Antigravity. Los tests fallan al meter `npm run build`, quitar un `mkdir`, quitar el aviso o cambiar la línea de opencode | ✅ |
| CA-3 | `tools/checks/version-unica.mjs` (`RUTAS_MANIFIESTO`, `declaraciones`, mensaje de éxito); `adapters/antigravity/plugin.json` (solo `version`) | `tools/tests/version-unica.test.mjs`: «SPEC-041 CA-3.1» a «CA-3.5»; `tools/tests/provenance.test.mjs`: CA-1a con los cuatro y «SPEC-041 CA-3.6» | `npm run check` nombra los dos manifiestos. Con 0.5.0 en el de Antigravity, el check sale con 1 y nombra fichero y versiones. Los tests fallan si el check deja de mirar `plugin.json` en la raíz | ✅ |
| CA-4 | `docs/arquitectura.md` (rama `release`, tabla de fuera de `adapters/`, instalación de Antigravity); `README.md` (Instalación) | `tools/tests/docs-publicacion.test.mjs`: «SPEC-041 CA-4.1» a «CA-4.5»; 4.2 compara los comandos con los de `readme()`. Que la prosa sea cierta y cumpla RN-13 lo juzga el verificador | Leídos los dos documentos y contrastados con `publica.mjs`, ADR-024, ADR-013 §1 y `git ls-tree` de los tags. RN-13 respetada en el texto nuevo. Los cinco tests fallan con los documentos de la base | ✅ |
| CA-5 | `CHANGELOG.md` (sección `[Sin publicar] — 0.6.2`) | `tools/tests/changelog-spec-041.test.mjs` (5.2, 5.3 y 5.4). 5.1 y 5.5, con `git diff 5a29df4 -- CHANGELOG.md`: solo añade líneas | `git diff 5a29df4 -- CHANGELOG.md`: 0 líneas borradas, sección nueva encima de 0.6.1. Ningún test fija 0.6.2 para esta entrada. Los cinco tests fallan con el CHANGELOG de la base | ✅ |
| CA-6 | sin código propio | `npm test`, `npm run check`, `node core/scripts/valida.mjs`; `git diff 5a29df4 --stat`; los dos tests de CA-6a de `tools/tests/publica.test.mjs`, sin cambios | `npm test`: 1688 tests, 1686 pass, 0 fail, 2 skipped (`:` en nombres, Windows). `npm run check` y `valida.mjs`: 0. En `adapters/` solo cambia `version` de `antigravity/plugin.json`; `core/`, `.github/` y `package.json`, sin cambios; CA-6a, sin modificar | ✅ |
| CA-7 | sin código propio: manual, sin ejecutar | manual: ver la ficha | Ejecutado sobre una copia del dry-run: código 0 y 7 skills (ver la evidencia) | ✅ |
| CA-8 | sin código propio: manual, tras publicar | manual: ver la ficha | Sin ejecutar: espera a que se publique la versión | ⏳ |
| CA-9 | sin código propio: manual, tras publicar | manual: ver la ficha | Sin ejecutar: depende de CA-8 | ⏳ |

## Evidencia de CA manuales
<!-- sdd-seccion: evidencia -->
<!-- ADR-020 §8 de tremen-sdd. Solo se añaden filas, una por CA [manual] y entorno (Entorno vacío o - si su comprobacion no tiene etiqueta). La escribe quien ejecutó: el orquestador si ejecutó el humano, con lo que el humano aportó. Observado es el resultado de la `comprobacion`, no la salida del comando. Commit es el SHA del código sobre el que se ejecutó (7 a 40 hex). Fecha en AAAA-MM-DD. Notas: desviación, consentimiento confirmado y por quién, precondiciones. Añadir filas no toca Verif., Estado ni el veredicto: el paso de ⏳ a ✅ lo da siempre el verificador. -->
| CA | Entorno | Ejecutó | Observado | Commit | Fecha | Notas |
|---|---|---|---|---|---|---|
| CA-7 | - | sdd-verificador | `agy plugin validate <copia>/antigravity` termina con código 0 y cuenta `skills: 7 processed` | b1d71619997e5872f1f72df6bad0f78e14a64f1b | 2026-12-16 | `agy` 1.0.3, la misma antes y después. Hooks: `5 processed`. Commands: `2 processed (converted to skills)`. Agents y mcpServers: `skipped (not found)`. No pidió iniciar sesión ni actualizar. Contar los hooks no demuestra que bloqueen |

## Pendiente del humano tras el merge
<!-- sdd-seccion: tras-merge -->
<!-- ADR-023 §2 de tremen-sdd. Un paso es un CA [manual] con `bloquea-hecho: no` (los de `cuando: tras-merge` y los opcionales); está abierto mientras no está cerrado en la matriz. Una casilla por paso, con esta forma: - [ ] CA-4 (`desde 2026-12-20`) — texto libre. [x] si y solo si el CA está cerrado en la matriz; [ ] si sigue abierto. `desde` es opcional: la fecha a partir de la cual tiene sentido observar; sin `desde`, vale la fecha de `hecho`. Quién ejecuta, la comprobación y `depende-de` ya están en la ficha del CA. Las casillas las escribe el verificador, al dar el GREEN que cierra la spec con pasos abiertos; el orquestador solo toca el `desde` de una casilla abierta. Las demás líneas de la sección son prosa libre. -->

- [ ] CA-8 — al publicar la primera versión que contenga esta spec: clonar el tag y comprobar `antigravity/`, su versión y su `commit`.
- [ ] CA-9 — después de CA-8: instalar desde el tag en un proyecto de prueba y ver las 7 skills en Antigravity.

## Veredicto del verificador
<!-- sdd-seccion: veredicto -->
<!-- Lo escribe SOLO sdd-verificador. Los veredictos se añaden arriba: el primero de la sección es el vigente. Cada uno empieza por una línea de cabecera: **GREEN — AAAA-MM-DD — sdd-verificador**, **RED — AAAA-MM-DD — sdd-verificador** o **PARCIAL — AAAA-MM-DD — sdd-verificador**, y detrás, entre paréntesis, tokens entre backticks: `commit <SHA de 7 a 40 hex>` (el commit verificado; obligatorio en el PARCIAL) y, en una ronda acotada, `acotada`. En una ronda tardía (ADR-023 §3), `tardia`: la que juzga los pasos tras el merge de una spec en hecho; lleva `commit`, no va con `acotada` y ningún veredicto `tardia` transiciona (la spec sigue en hecho). Ejemplo: **PARCIAL — 2026-11-27 — sdd-verificador** (`commit 1a2b3c4`). GREEN, RED, PARCIAL, commit, acotada y tardia no se traducen. Debajo de la cabecera, el resumen en prosa libre. -->

**GREEN — 2026-12-16 — sdd-verificador** (`commit b1d71619997e5872f1f72df6bad0f78e14a64f1b`)

CA-1 a CA-7 están cumplidos, sin hallazgos que bloqueen. CA-8 y CA-9 quedan abiertos hasta que se publique la versión.

- **Gates**: `npm test` (1688 tests, 1686 pass, 0 fail, 2 skipped), `npm run check` y `valida.mjs`, en verde y en serie sobre `b1d7161`.
- **Tests que fallan cuando deben**: siete alteraciones en un clon temporal (harness quitado, adaptador de más, versión vieja, check sin la ruta de la raíz, dos cambios del README generado y los documentos de la base). Cada una dejó en rojo los tests de su CA.
- **Sin comprobar**: que los hooks de Antigravity bloqueen ediciones una vez instalados, que el plugin cargue en una sesión real y el comportamiento con una versión de `agy` posterior a la 1.0.3. La spec deja los hooks para otra spec, y la carga, para CA-9.
- **Menor, ya anotado**: F-SPEC-041-1 es cierto y anterior a esta spec (la opción global de `README.md` desde la fuente no crea el directorio).

## Evidencia visual
<!-- Tabla CA → captura en _qa/SPEC-041/. Informe HTML opcional: _qa/SPEC-041/informe.html -->

## Salvedades / follow-ups
<!-- IDs F-SPEC-041-1, F-SPEC-041-2… con destino (spec futura o EPIC-MEJORA). -->
| ID | Qué | Destino |
|---|---|---|
| F-SPEC-041-1 | **`README.md`, instalación global de Antigravity desde la fuente.** La opción B copia en `~/.gemini/config/plugins/tremen-sdd/` sin crear antes el directorio, así que `cp` falla si no existe. Ya pasaba antes. La vía publicada sí lo crea, en el README generado y en `docs/arquitectura.md`. | Sin decidir: cabe en la spec de los hooks de Antigravity (SPEC-042) |

## Cómo retomar (handoff)
<!-- Estado real del trabajo para la siguiente sesión: qué está hecho, qué falta, dónde seguir. -->
- Implementados CA-1 a CA-6 sobre la base 5a29df4. Sin push y sin publicar nada. Siguiente paso: la verificación.
- CA-7, CA-8 y CA-9 están sin ejecutar. No bloquean `hecho`; sus casillas las escribe el verificador al cerrar.
- Cuatro tests pasaron desde el principio porque fijan lo que ya se cumplía: CA-1.6 (catálogo), CA-2.6 (instrucciones de los demás harnesses), el caso de CA-3.4 sin manifiestos y CA-3.6 (el build ya reescribía la versión). CA-3.6 se vio fallar cambiando a mano la versión en `dist/antigravity/plugin.json`.
- En los documentos hay dos cambios que la spec no pide a la letra y que evitan contradicciones: el principio de «Instalación» de `README.md` ya no dice que siempre haga falta construir, y el paso 6 de «Abordar un harness nuevo» de `docs/arquitectura.md` nombra también `tools/publica.mjs`.
- `docs/arquitectura.md` sigue afirmando que los hooks de Antigravity se activan y deniegan. La spec lo deja para la de los hooks, que también retira el aviso de CA-2.5 (en `readme()`, en su test y en el CHANGELOG).
- Al cortar la versión hay que subir también `adapters/antigravity/plugin.json`; si se olvida, falla `npm run check`.
- `npm test` y `npm run check` reconstruyen `dist/`, y los tests de publicación exigen que sea del commit de `HEAD`: no lanzarlos a la vez en el mismo árbol.
- `docs/tablero.md` no se ha regenerado: lo hace el cierre.
