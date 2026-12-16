---
id: SPEC-042
tipo: ledger
epica: EPIC-FIX
---
# Ledger — SPEC-042 Los hooks y los comandos de Antigravity se cargan y actúan

## Resumen
- Fase: <!-- refleja el estado de la spec; la fuente de verdad es el frontmatter de la spec -->
- Rama: `ft/SPEC-042-los-hooks-y-los-comandos-de-antigravity-se-cargan-y-actuan`

## Matriz de criterios de aceptación
<!-- sdd-seccion: matriz -->
<!-- Escritores: sdd-implementador rellena Implementado y Test; sdd-verificador rellena Verif. y Estado. Nunca al revés. -->
<!-- Estados por CA: ✅ cerrado · ⚠️ parcial/salvedad sin aceptar · 🚧 en curso · ❌ sin empezar · n-a · ⏳ CA manual pendiente (solo en un CA [manual]) -->
<!-- Calificadores de ✅ (ADR-020 §4 de tremen-sdd), cada uno como mucho una vez: ✅ [desviación] (se cumplió la comprobación con otro medio) · ✅ [salvedad: <persona>, <AAAA-MM-DD>] (una persona aceptó la diferencia ese día) · ✅ [confirmado: <persona>, <AAAA-MM-DD>] (lo ejecutó un agente y la persona confirmó el resultado). -->
<!-- Un CA está ✅ solo cuando Implementado + Test + Verif. aplicables están en verde. Una salvedad no aceptada por una persona nunca es ✅ (RN-12 de tremen-sdd): queda en ⚠️ hasta que una persona la acepta. -->
| CA | Implementado (fichero) | Test (fichero/caso) | Verif. | Estado |
|---|---|---|---|---|
| CA-1 | `adapters/antigravity/hooks.json` (antes en `hooks/`) | `adapters/antigravity/tests/hooks-json.test.mjs`: «SPEC-042 CA-1.1» a «CA-1.4» | | ❌ |
| CA-2 | `adapters/antigravity/hooks.json`; `hooks/_comun.mjs`, `hooks/require-spec.mjs`, `hooks/protege-verdad.mjs` (sin cambios) y `hooks/calidad.mjs` | `adapters/antigravity/tests/cadena.test.mjs`: «SPEC-042 CA-2.1» a «CA-2.4», con `write_file` y con `edit_file`. 2.5: las tres pruebas de «Cómo retomar» | | ❌ |
| CA-3 | `adapters/antigravity/hooks/_comun.mjs` (`ARGUMENTOS_DE_RUTA`, `extractFilePath`) | `adapters/antigravity/tests/ruta.test.mjs`: «SPEC-042 CA-3.1» a «CA-3.3» | | ❌ |
| CA-4 | `adapters/antigravity/hooks/require-spec.mjs` (`permiteSinRuta`), `hooks/_comun.mjs` (`allow` con motivo), `mensajes/es/mensajes.json` (`require-spec.ruta-desconocida`) | `adapters/antigravity/tests/ruta.test.mjs`: «SPEC-042 CA-4.1» a «CA-4.4»; CA-4.3 también con un idioma sintético | | ❌ |
| CA-5 | `adapters/antigravity/hooks/calidad.mjs` (`termina`, `avisa`) | `adapters/antigravity/tests/calidad.test.mjs`: «SPEC-042 CA-5» con los dos avisos (5.1 a 5.3), «CA-5.4» y «CA-5.5» | | ❌ |
| CA-6 | `adapters/antigravity/skills/sdd-init/SKILL.md` y `skills/sdd-tablero/SKILL.md` (movidas desde `commands/`) | `adapters/antigravity/tests/superficie.test.mjs`: «SPEC-042 CA-6.1» a «CA-6.4» y «CA-6» (SPEC-025 CA-8). 6.3, que el contenido no cambia: `git diff -M d78c78d -- adapters/antigravity`. 6.5: `tools/tests/` `prosa-gates`, `sdd-init-idioma`, `plantillas-idioma` y `sdd-init-esquema`, con la ruta nueva | | ❌ |
| CA-7 | `tools/checks/manifiestos.mjs` (`erroresHooksAntigravity`, `checkManifiestosAntigravity`), `layout.mjs` (`EXTRAS_POR_HARNESS`), `_util.mjs` (`SKILLS_DE_COMANDO`, la lista cerrada), `descripcion-fuente-unica.mjs`, `prosa-gates.mjs` | `tools/tests/manifiestos-antigravity.test.mjs` (7.1); `layout.test.mjs`: «SPEC-042 CA-7.2»; `descripcion-fuente-unica.test.mjs` y `prosa-gates.test.mjs`: «SPEC-042 CA-7.3» | | ❌ |
| CA-8 | sin empezar: segunda fase, con la versión y la fecha de la prueba real | | | ❌ |
| CA-9 | sin empezar: segunda fase, con la versión y la fecha de la prueba real | | | ❌ |
| CA-10 | sin empezar: segunda fase, con la versión y la fecha de la prueba real | | | ❌ |
| CA-11 | sin código propio | `npm test`, `npm run check`, `node core/scripts/valida.mjs` y `git diff d78c78d --stat`, en verde al cerrar la primera fase. Se repite al acabar la segunda | | ❌ |
| CA-12 | sin código propio: manual, sin ejecutar | manual: ver la ficha | | ❌ |
| CA-13 | sin código propio: manual, sin ejecutar | manual: ver la ficha | | ❌ |
| CA-14 | sin código propio: manual, sin ejecutar | manual: ver la ficha | | ❌ |
| CA-15 | sin código propio: manual, sin ejecutar | manual: ver la ficha | | ❌ |

## Evidencia de CA manuales
<!-- sdd-seccion: evidencia -->
<!-- ADR-020 §8 de tremen-sdd. Solo se añaden filas, una por CA [manual] y entorno (Entorno vacío o - si su comprobacion no tiene etiqueta). La escribe quien ejecutó: el orquestador si ejecutó el humano, con lo que el humano aportó. Observado es el resultado de la `comprobacion`, no la salida del comando. Commit es el SHA del código sobre el que se ejecutó (7 a 40 hex). Fecha en AAAA-MM-DD. Notas: desviación, consentimiento confirmado y por quién, precondiciones. Añadir filas no toca Verif., Estado ni el veredicto: el paso de ⏳ a ✅ lo da siempre el verificador. -->
| CA | Entorno | Ejecutó | Observado | Commit | Fecha | Notas |
|---|---|---|---|---|---|---|
| CA-12 | - | sdd-orquestador | En `main`, `write_file` y `edit_file` sobre `src/` se deniegan con el motivo de `require-spec`, y `edit_file` sobre `docs/tablero.md` con el de `protege-verdad`; el disco no cambia. En `ft/SPEC-001-x` con la spec aprobada, la misma petición crea el fichero | 146da34b30c638ca809595547521a59c79db304e | 2026-12-16 | `agy` 1.5.32, Windows 11. Consentimiento: Alberto Fojo, en la sesión principal, el 2026-12-16, para siete sesiones y alguna repetición; se lanzaron nueve. Precondiciones: el humano actualizó el CLI, inició sesión y aceptó las carpetas; no había otra copia del plugin. Solo el CLI, no la App ni el IDE. Evidencia: `docs/_qa/SPEC-042/acta.md` |
| CA-13 | - | sdd-orquestador | `/tremen-sdd:sdd-tablero` regenera `docs/tablero.md` con el script del plugin. `/tremen-sdd:sdd-init` hace su detección y pregunta los cuatro datos del Paso 1, sin copiar nada | 146da34b30c638ca809595547521a59c79db304e | 2026-12-16 | `agy` 1.5.32. Los comandos llevan el prefijo del plugin. Sin él, `/sdd-tablero` no se reconoce en modo headless y llega al modelo como texto. El nombre sale de `agy -p "/skills"`; el menú interactivo no se miró. Consentimiento y precondiciones, los de CA-12. Hubo una ejecución nula por la conversión de rutas de Git Bash (acta) |
| CA-14 | - | sdd-orquestador | Tras cambiar solo el `estado` de la spec, el resultado de `edit_file` que ve el agente trae el texto original seguido de «[sdd-calidad] Artefacto inconsistente» | 146da34b30c638ca809595547521a59c79db304e | 2026-12-16 | `agy` 1.5.32. Consentimiento y precondiciones, los de CA-12 |
| CA-15 | - | sdd-orquestador | `agy plugin validate --json` sobre una copia del artefacto termina con código 0, sin avisos sobre `hooks/hooks.json` ni `commands/` | 146da34b30c638ca809595547521a59c79db304e | 2026-12-16 | `agy` 1.5.32. Cuenta 3 hooks y 9 skills; solo observa que falta el logo. No dice nada de los nombres retirados del matcher |

## Pendiente del humano tras el merge
<!-- sdd-seccion: tras-merge -->
<!-- ADR-023 §2 de tremen-sdd. Un paso es un CA [manual] con `bloquea-hecho: no` (los de `cuando: tras-merge` y los opcionales); está abierto mientras no está cerrado en la matriz. Una casilla por paso, con esta forma: - [ ] CA-4 (`desde 2026-12-20`) — texto libre. [x] si y solo si el CA está cerrado en la matriz; [ ] si sigue abierto. `desde` es opcional: la fecha a partir de la cual tiene sentido observar; sin `desde`, vale la fecha de `hecho`. Quién ejecuta, la comprobación y `depende-de` ya están en la ficha del CA. Las casillas las escribe el verificador, al dar el GREEN que cierra la spec con pasos abiertos; el orquestador solo toca el `desde` de una casilla abierta. Las demás líneas de la sección son prosa libre. -->

## Veredicto del verificador
<!-- sdd-seccion: veredicto -->
<!-- Lo escribe SOLO sdd-verificador. Los veredictos se añaden arriba: el primero de la sección es el vigente. Cada uno empieza por una línea de cabecera: **GREEN — AAAA-MM-DD — sdd-verificador**, **RED — AAAA-MM-DD — sdd-verificador** o **PARCIAL — AAAA-MM-DD — sdd-verificador**, y detrás, entre paréntesis, tokens entre backticks: `commit <SHA de 7 a 40 hex>` (el commit verificado; obligatorio en el PARCIAL) y, en una ronda acotada, `acotada`. En una ronda tardía (ADR-023 §3), `tardia`: la que juzga los pasos tras el merge de una spec en hecho; lleva `commit`, no va con `acotada` y ningún veredicto `tardia` transiciona (la spec sigue en hecho). Ejemplo: **PARCIAL — 2026-11-27 — sdd-verificador** (`commit 1a2b3c4`). GREEN, RED, PARCIAL, commit, acotada y tardia no se traducen. Debajo de la cabecera, el resumen en prosa libre. -->

## Evidencia visual
<!-- Tabla CA → captura en _qa/SPEC-042/. Informe HTML opcional: _qa/SPEC-042/informe.html -->

## Salvedades / follow-ups
<!-- IDs F-SPEC-042-1, F-SPEC-042-2… con destino (spec futura o EPIC-MEJORA). -->
| ID | Qué | Destino |
|---|---|---|
| F-SPEC-042-1 | **Caso que CA-4 no nombra.** Con `gates.requireSpec` en `false`, una edición sin ruta se permite sin motivo: el gate está apagado a propósito y no hay nada que avisar. Lo fija un test de `ruta.test.mjs`. | Lo juzga el verificador |

## Cómo retomar (handoff)
<!-- Estado real del trabajo para la siguiente sesión: qué está hecho, qué falta, dónde seguir. -->
**Hecho: la primera fase del «Orden de trabajo»** (CA-1 a CA-7), sobre la base d78c78d. La spec se queda en `en-progreso`.

**Falta, en este orden:**
1. CA-12 a CA-15, la prueba en una sesión real. La conduce el orquestador con el humano, y lanzar `agy` necesita su permiso porque gasta cuota. El artefacto se construye con `npm run build:antigravity` desde el último commit de la rama.
2. CA-8, CA-9 y CA-10, con la versión del CLI y la fecha de esa prueba. Hasta entonces `docs/arquitectura.md` y el aviso de SPEC-041 en `tools/publica.mjs` describen la disposición anterior (`hooks/hooks.json` y, en el primero, `commands/`).
3. CA-11 otra vez, pasar a `en-revision` y el verificador.

Si cambia algo en `adapters/antigravity/` o en `core/` después de la prueba, la prueba se repite.

**CA-2.5: las tres pruebas** (2026-12-16, sobre e76a73c). Cada una devuelve una sola cosa a como estaba, reconstruye `dist/antigravity/` y ejecuta `cadena.test.mjs`, que sin cambios da 8 de 8. Las tres están revertidas.

| Se devuelve a como estaba | Resultado | Por qué falla |
|---|---|---|
| La ubicación: `hooks.json` vuelve a `hooks/` | 0 de 8 | no hay `hooks.json` en la raíz del artefacto |
| El matcher: sin `write_file` ni `edit_file` | 0 de 8 | ningún grupo casa, así que no se ejecuta ningún hook |
| La lectura de `Path`: fuera de `ARGUMENTOS_DE_RUTA` | 0 de 8 | los hooks no ven la ruta: `require-spec` permite con el motivo de CA-4, y `protege-verdad` y `calidad` no actúan |

**Para la segunda fase:**
- La documentación (consultada el 2026-12-16) no dice si el matcher se ancla al nombre completo. Los tests exigen que case el nombre entero de cada herramienta y que no case ni una parte de `read_file` ni de `run_command`, así que vale de las dos formas.
- `cwd` llega vacío si la conversación no tiene carpeta. Entonces los hooks usan `workspacePaths[0]` y, si tampoco está, su propio directorio de trabajo, como antes.
- `npm test` y `npm run check` reconstruyen `dist/`: no lanzarlos a la vez en el mismo árbol.
