---
id: SPEC-038
tipo: ledger
epica: EPIC-008
---
# Ledger — SPEC-038 Evidencia tardía en una spec en hecho y su PR de cierre

## Resumen
- Fase: <!-- refleja el estado de la spec; la fuente de verdad es el frontmatter de la spec -->
- Rama: `ft/SPEC-038-evidencia-tardia-en-una-spec-en-hecho-y-su-pr-de-cierre`

## Matriz de criterios de aceptación
<!-- sdd-seccion: matriz -->
<!-- Escritores: sdd-implementador rellena Implementado y Test; sdd-verificador rellena Verif. y Estado. Nunca al revés. -->
<!-- Estados por CA: ✅ cerrado · ⚠️ parcial/salvedad sin aceptar · 🚧 en curso · ❌ sin empezar · n-a · ⏳ CA manual pendiente (solo en un CA [manual]) -->
<!-- Calificadores de ✅ (ADR-020 §4 de tremen-sdd), cada uno como mucho una vez: ✅ [desviación] (se cumplió la comprobación con otro medio) · ✅ [salvedad: <persona>, <AAAA-MM-DD>] (una persona aceptó la diferencia ese día) · ✅ [confirmado: <persona>, <AAAA-MM-DD>] (lo ejecutó un agente y la persona confirmó el resultado). -->
<!-- Un CA está ✅ solo cuando Implementado + Test + Verif. aplicables están en verde. Una salvedad no aceptada por una persona nunca es ✅ (RN-12 de tremen-sdd): queda en ⚠️ hasta que una persona la acepta. -->
| CA | Implementado (fichero) | Test (fichero/caso) | Verif. | Estado |
|---|---|---|---|---|
| CA-1 | `core/scripts/ronda-acotada.mjs` (`evaluarRonda` elige la ronda por el estado de la spec; `primerosConVeredicto`: P, el primer commit que trae el veredicto vigente según la relación de antepasados, con `rev-list --full-history`, F-V-1; `evaluarTardia`: spec frente a P con `git diff`, estado de la spec en el Commit de cada fila con `git show`; F-V-2: todo git corre en la raíz del repo git (`gitTop`), con rutas literales (`RUTA_LITERAL`) y sacadas de las rutas reales nativas, y si git no puede comparar la spec la ronda no es admisible; salida `ronda.tardia.*`); `core/lib/ca-manual.mjs` (`compararRondaTardia`); `core/mensajes/es/mensajes.json` (`ronda.tardia.*`, `ronda.motivo.tardia-*`, `spec-no-modelo` y `spec-no-en-revision` nombran también la tardía y `hecho`, `ronda.uso`) | `core/tests/ronda-tardia.test.mjs` (casos (a)–(r) por separado, merge real además de squash en CA-1.3, F-V-1: dos ramas en los dos órdenes de merge, fila con Commit H, spec cambiada en la rama de la evidencia, cabecera quitada y restaurada, y dos primeros commits paralelos; F-V-2: todos los casos se ejecutan con el proyecto en la raíz de git y en `app/` (`enLasDos`), más `diff.relative` activo, otros directorios de ejecución y rutas relativas, ruta con espacios, tildes y `[ab]`, variables `GIT_*_PATHSPECS`, ruta escrita con otras mayúsculas e índice corrupto; CA-1.1 todos los motivos, CA-1.5 huella del árbol); siguen sin cambios y en verde `core/tests/ronda-acotada.test.mjs`, `core/tests/ronda-acotada-parcial.test.mjs` (CA-1.6) y `core/tests/ca-manual-fuente-unica-ledger.test.mjs` (CA-1.4, SPEC-032 CA-10.3) | Verificado en `3fc2c62`. (a) a (r): tests leídos, y los casos del ledger, la spec, la evidencia y `--desde` repetidos a mano en repos temporales, con el proyecto en la raíz, en `app/` y en `a/b c/ñ/`. F-V-1 (dos ramas en los dos órdenes, fila con Commit H, spec cambiada, cabecera restaurada) y F-V-2 (P = G; spec cambiada sin commitear, en el índice y commiteada) ya no se reproducen. También worktree de git, clones con los tres valores de `autocrlf`, junction y rutas `!app`, `a[b]`, `#x` y `-x`. CA-1.6: 48 ejecuciones frente al script de `6776c6d`: mismo código de salida en todas; solo cambian el texto de uso y el motivo de estado. Un test se salta en Windows (rutas con `:`). Límites: F-SPEC-038-11 y F-SPEC-038-12. | ✅ |
| CA-2 | `core/lib/ca-manual.mjs` (token `tardia` en `veredictosDe`; `veredictoVigente`/`leerVeredicto` devuelven `tardia: true`, ver F-SPEC-038-2; `erroresVeredicto(ledger, estadoSpec)` con `veredicto-tardia-acotada` y `veredicto-tardia-estado`); `core/scripts/valida.mjs` (pasa el estado de la spec); `core/mensajes/es/mensajes.json` (`valida.veredicto-tardia-*`); `core/templates/es/artefactos/SPEC.ledger.md` (comentario del veredicto); `tools/tests/golden/scaffold-es.json` (solo la entrada del ledger) | `core/tests/tardia-veredicto.test.mjs` (CA-2.1 a CA-2.5, casos (a)–(f)); fixture: `ledgerF({ veredicto })` en `core/tests/_tras-merge-fixtures.mjs` (parámetro nuevo, por defecto vacío); siguen sin cambios `core/tests/ca-manual-veredicto.test.mjs` y `tools/tests/ledger-evidencia-plantilla.test.mjs` (CA-3.5: golden = plantilla) | CLI de `valida.mjs` en un repo temporal, repetido en `3fc2c62`: (a), (b) y (f) sin error; (c), (d) y (e) con error, ledger, línea y lo que falta. `tardia: true` solo aparece con el token (F-SPEC-038-2). Plantilla y golden leídos en el diff. | ✅ |
| CA-3 | `core/roles/es/sdd-verificador.md` (sección «Pasos tras el merge: la ronda tardía»); `tools/checks/prosa-gates.mjs` (`REGLAS_VERIFICADOR_TARDIA`, `checkProsaVerificadorTardia`, `ROLES_RONDA_TARDIA`, exigidas por el CLI; ver F-SPEC-038-1) | `tools/tests/prosa-ronda-tardia.test.mjs` (CA-3: un negativo por concepto, función y CLI; los de SPEC-033 y SPEC-037 siguen exigidos y aparecen una vez) | Rol leído contra CA-3.1 a CA-3.4. `npm run check` en verde; un negativo por concepto, en función y CLI (F-SPEC-038-1). | ✅ |
| CA-4 | `core/roles/es/sdd-orquestador.md` (sección «El cierre y lo que llega tras el merge»); `tools/checks/prosa-gates.mjs` (`REGLAS_ORQUESTADOR_TRAS_MERGE`, `checkProsaOrquestadorTrasMerge`, exigidas por el CLI; ver F-SPEC-038-1) | `tools/tests/prosa-ronda-tardia.test.mjs` (CA-4: un negativo por concepto, función y CLI; los de SPEC-028 y SPEC-033 siguen exigidos y aparecen una vez) | Rol leído contra CA-4.1 a CA-4.5. `npm run check` en verde; un negativo por concepto, en función y CLI (F-SPEC-038-1). | ✅ |
| CA-5 | Sin código propio | `core/tests/tardia-sin-regresion.test.mjs` (CA-5.1 valida en el árbol real, CA-5.3 los seis CLI de siempre, CA-5.4 ningún ledger real da error por `tardia`); `npm test`, `npm run check`, `node core/scripts/valida.mjs`; `tools/tests/prosa-git-config.test.mjs` (huellas de SPEC-036 CA-2.4 sin cambiar); `tools/tests/cli-barrera-cobertura.test.mjs` | En `3fc2c62`: `npm test` 1488 tests, 1487 pasan, 0 fallan, 1 saltado (Windows); `npm run check` y `valida.mjs` con código 0. En el diff, ningún test anterior cambia sus aserciones y no se toca ningún otro ledger ni spec. | ✅ |

## Evidencia de CA manuales
<!-- sdd-seccion: evidencia -->
<!-- ADR-020 §8 de tremen-sdd. Solo se añaden filas, una por CA [manual] y entorno (Entorno vacío o - si su comprobacion no tiene etiqueta). La escribe quien ejecutó: el orquestador si ejecutó el humano, con lo que el humano aportó. Observado es el resultado de la `comprobacion`, no la salida del comando. Commit es el SHA del código sobre el que se ejecutó (7 a 40 hex). Fecha en AAAA-MM-DD. Notas: desviación, consentimiento confirmado y por quién, precondiciones. Añadir filas no toca Verif., Estado ni el veredicto: el paso de ⏳ a ✅ lo da siempre el verificador. -->
| CA | Entorno | Ejecutó | Observado | Commit | Fecha | Notas |
|---|---|---|---|---|---|---|

## Veredicto del verificador
<!-- sdd-seccion: veredicto -->
<!-- Lo escribe SOLO sdd-verificador. Los veredictos se añaden arriba: el primero de la sección es el vigente. Cada uno empieza por una línea de cabecera: **GREEN — AAAA-MM-DD — sdd-verificador**, **RED — AAAA-MM-DD — sdd-verificador** o **PARCIAL — AAAA-MM-DD — sdd-verificador**, y detrás, entre paréntesis, tokens entre backticks: `commit <SHA de 7 a 40 hex>` (el commit verificado; obligatorio en el PARCIAL) y, en una ronda acotada, `acotada`. Ejemplo: **PARCIAL — 2026-11-27 — sdd-verificador** (`commit 1a2b3c4`). GREEN, RED, PARCIAL, commit y acotada no se traducen. Debajo de la cabecera, el resumen en prosa libre. -->

**GREEN — 2026-12-15 — sdd-verificador** (`commit 3fc2c62`)

Tercera pasada completa. CA-1 a CA-5 cumplen. F-V-1 y F-V-2 están corregidos, reproducidos aparte en repos temporales. `npm test`: 1488 tests, 1487 pasan, 0 fallan, 1 saltado. `npm run check` y `valida.mjs` en verde.

- **Test sin ejecutar**: «una ruta que empieza por `:` o por `!` tampoco es un patrón» se salta en Windows, y aquí no hay un Linux con node (la única distribución de WSL es la de Docker Desktop, parado). Lo ejecutará la CI. Comprobado aquí: `!app` con el script, y las rutas con `:` solo con los comandos de git que usa (`rev-list`, `show` y `diff` entre commits).
- **Motivo nuevo, `ronda.motivo.tardia-spec-sin-comparar`**: está en el catálogo con los demás y solo lo usa la ronda tardía. No amplía el alcance: si git no puede comparar la spec, no se sabe si se cumple ADR-023 §3.3, y la ronda se cierra.
- **Ronda acotada**: igual que en `6776c6d`. Solo cambian dos textos, que nombran la ronda tardía y `hecho` (CA-5.2 lo admite para el motivo). Sigue sin ser admisible con el proyecto en un subdirectorio (F-SPEC-038-8).

Hallazgos nuevos que no bloquean:
- **F-SPEC-038-11 (baja)**: tres casos en los que la spec no es la de P y la ronda se admite. No es RED porque ninguno está en la tabla de CA-1. En el primero, la spec del árbol, que es la que lee el script, sí es la de P byte a byte. Los otros dos piden ocultar el fichero a git a propósito o cerrar la spec sin commitearla.
- **F-SPEC-038-12 (baja)**: un paso sin fila en la matriz no se puede cerrar en una ronda tardía. Es lo que piden CA-1 (d) y ADR-023 §3.4 al pie de la letra, así que no es un incumplimiento.

El cambio no altera F-SPEC-038-5, F-SPEC-038-6 ni F-SPEC-038-7: no se reabren.

**RED — 2026-12-15 — sdd-verificador** (`commit b52496f`)

Segunda pasada completa. Suite en verde (`npm test` 1430/1430, `npm run check`, `valida.mjs`). F-V-1 está corregido. CA-2 a CA-5 cumplen. CA-1 no, por un hallazgo nuevo que los tests no cubren.

- **F-V-2 (media, bloquea; CA-1.1 y CA-1.3, ADR-023 §3.2): si el proyecto está en un subdirectorio del repo git, ninguna ronda tardía es admisible.**
  - **Causa**: `primerosConVeredicto` (`core/scripts/ronda-acotada.mjs`) pasa a `git rev-list … -- <ledger>` una ruta relativa a la raíz de git, pero ejecuta git en la raíz del proyecto. Git resuelve esa ruta desde el directorio en el que corre, así que no encuentra nada.
  - **Reproducción** (repo temporal): el repo R con `.sdd.json` y `docs/` en `app/`.
  - **Observado**: no admisible, «ningún commit de la historia del ledger alcanzable desde HEAD trae como vigente el veredicto de HEAD». `rev-list` da 0 commits desde `app/` y 2 desde la raíz de git.
  - **Esperado**: admisible, con P = G, como con el proyecto en la raíz.
  - **Consecuencia**: en esos proyectos un paso tras el merge no se puede cerrar nunca, porque la ronda tardía no tiene pasada completa a la que recurrir. El script ya contempla esa disposición (`--no-relative`) y la ronda acotada tiene un test con ella, pero solo de un caso no admisible.
  - **Misma causa, hoy tapada**: la comparación de la spec con P (`ficherosCambiados(raiz, commit, '--', specRel)`) tampoco ve cambios desde `app/`. Si se corrige solo la búsqueda de P, una spec cambiada tras el cierre se admitiría.
  - **Para cerrarlo**: corregir las dos rutas, con tests del proyecto en un subdirectorio: (a) admisible con P = G, e (i) no admisible.

Juicio sobre los follow-ups:
- **F-SPEC-038-5**: compatible con ADR-023 §3.2 y con la spec; no hace falta decidir nada antes de cerrar. Si hay varios primeros commits, cumplir contra todos implica cumplir contra cualquiera que se elija, así que no admite nada que el ADR rechace. Solo puede rechazar de más si los dos cierres difieren en lo que la ronda protege.
- **F-SPEC-038-7**: no incumple ningún CA; fuera de alcance. Ni la spec ni ADR-023 dicen qué es la historia de un ledger que cambia de ruta. Reproducido: mover la carpeta y cambiar CA-1 en el mismo commit se admite. Además, una fila con un Commit anterior al movimiento se rechaza, porque la spec no existe en esa ruta. Para el arquitecto.
- **F-SPEC-038-6**: se reproduce, y es anterior a esta rama: mismo resultado con el script de `6776c6d`. Para EPIC-FIX.

Observaciones que no bloquean:
- **La ronda acotada tiene la misma causa que F-V-2** (SPEC-033, también en `6776c6d`): en un subdirectorio nunca es admisible. Ahí queda la pasada completa. Para EPIC-FIX, o junto con F-V-2 si el humano lo decide.
- **GREEN y `hecho` en commits distintos**: si el ledger con el GREEN se commitea antes que el `hecho`, P es ese commit, la spec difiere y la ronda no es admisible nunca (salvo squash). Es lo que dice ADR-023 §3.2 y §3.3 al pie de la letra, y en este repo los cierres van en un solo commit. Convendría que el rol del verificador lo dijera. Para el arquitecto.
- **Orden de las filas tras un conflicto**: si al fusionar dos ramas la fila nueva queda delante de una que ya estaba en P, la ronda se rechaza (§3.5). Se arregla poniéndola al final.
- **Clon superficial**: con `--depth 1`, P es el único commit que hay y la fila nueva no se lista ni se comprueba. Para EPIC-MEJORA.

**RED — 2026-12-15 — sdd-verificador** (`commit f18358f`)

Suite completa en verde (`npm test` 1415/1415, `npm run check`, `valida.mjs`). CA-2 a CA-5 cumplen. CA-1 no, por un hallazgo que los tests no cubren.

- **F-V-1 (alta, bloquea; CA-1.1 y CA-1.3, ADR-023 §3.2): P sale mal cuando el ledger cambió en dos ramas que se fusionan.** `evaluarTardia` (`core/scripts/ronda-acotada.mjs`) recorre `rev-list --topo-order HEAD -- <ledger>` y hace `break` en el primer commit con otro veredicto vigente. Con ramas paralelas ese commit puede ser de la otra rama, no anterior a P. El bucle para antes de llegar al primer commit con el veredicto y toma como P el merge.
  - **Reproducción** (repo temporal): G (GREEN, `hecho`) → E3 (evidencia de CA-3). Desde E3 salen dos ramas: T (ronda tardía, PARCIAL `tardia`, CA-3 en ✅) y E4 (fila nueva de CA-4). Se fusiona en `main` la de T y después la de E4, sin conflictos. `rev-list` da `m2 E4 T E3 G H`.
  - **Observado**: P = `m2` y «CA-4: 0 fila(s) de evidencia nueva(s)». La fila de E4 ya está en P, así que ni se lista ni se comprueba.
  - **Esperado**: P = T, con la fila de CA-4 como nueva. Es lo que sale si se fusiona primero E4 y después T.
  - **Consecuencia**: la ronda es admisible aunque la fila de E4 lleve Commit H (spec en `en-revision`), y también si la rama de E4 cambia además la spec. Con el otro orden de merge, la misma fila con Commit H se rechaza.
  - **Misma causa, sin ramas**: si un commit quita la cabecera del veredicto y otro la restaura cambiando la fila de CA-1, P es el commit que restaura y la ronda es admisible. El primer commit con ese veredicto es G, y contra G la fila de CA-1 ha cambiado.
  - **Para cerrarlo**: P es el primer commit de la historia con ese veredicto vigente, sea cual sea el orden de los merges. Hacen falta tests con las dos ramas en los dos órdenes, con la fila de Commit H y con la cabecera quitada y restaurada.

## Evidencia visual
<!-- Tabla CA → captura en _qa/SPEC-038/. Informe HTML opcional: _qa/SPEC-038/informe.html -->

## Salvedades / follow-ups
<!-- IDs F-SPEC-038-1, F-SPEC-038-2… con destino (spec futura o EPIC-MEJORA). -->
| ID | Qué | Estado |
|---|---|---|
| F-SPEC-038-1 | **Listas de prosa aparte (CA-3 y CA-4).** La spec dice «`REGLAS_VERIFICADOR`, ampliado» y «`REGLAS_ORQUESTADOR_MANUALES`, ampliado». Las dos listas y sus funciones las fija con una huella `tools/tests/prosa-git-config.test.mjs` (SPEC-036 CA-2.4). Con el precedente de F-SPEC-037-2 (decisión del humano), los conceptos nuevos van en listas aparte, `REGLAS_VERIFICADOR_TARDIA` y `REGLAS_ORQUESTADOR_TRAS_MERGE`, que el CLI de `prosa-gates.mjs` exige también a cada rol (`ROLES_RONDA_TARDIA`). Las huellas no cambian. **Decidido por Alberto Fojo el 2026-12-15:** se confirman las listas aparte. | Cerrado (decisión del humano) |
| F-SPEC-038-2 | **`tardia` en el veredicto vigente (CA-2.1 frente a CA-5.2).** CA-2.1 pide que el veredicto vigente devuelva `tardia` «igual que `acotada`», que siempre está (`true`/`false`). Pero `core/tests/ca-manual-veredicto.test.mjs` (SPEC-033 CA-2.2) compara el objeto entero con `deepEqual`, y CA-5.2 prohíbe cambiar sus aserciones. Implementado: la clave `tardia: true` solo aparece cuando la cabecera lleva el token; sin él, el objeto es el de antes (`v.tardia` vale `undefined`, falso). **Alternativa**: devolver siempre `tardia: false`/`true`, como `acotada`, y añadir `tardia: false` a las dos aserciones de SPEC-033 CA-2.2. Recomendación: la implementada. **Decidido por Alberto Fojo el 2026-12-15:** se queda la implementada; `tardia: true` solo aparece cuando la cabecera lleva el token y no se cambia ninguna aserción de SPEC-033. | Cerrado (decisión del humano) |
| F-SPEC-038-3 | **CHANGELOG.** No se ha tocado `CHANGELOG.md` (otra spec lo cambia en paralelo, por encargo del orquestador). Si se quiere una entrada de la ronda tardía y la cabecera `tardia`, va en la integración. | Abierto (destino: integración / orquestador) |
| F-SPEC-038-4 | **Commit de una fila nueva y `HEAD`.** ADR-023 §3.6 pide que el Commit exista y que en él la spec ya esté en `hecho`; no pide que sea antepasado de `HEAD`, y el script no lo exige (la evidencia puede venir de un despliegue de otra rama que ya trae la spec cerrada). Si se quiere exigir, es una decisión del arquitecto. | Abierto (EPIC-MEJORA) |
| F-SPEC-038-5 | **Varios primeros commits paralelos.** ADR-023 §3.2 habla de un solo P. Si dos ramas traen el mismo veredicto vigente por separado (el cierre en su rama y su squash en la rama por defecto, y después se fusiona la rama), ninguno es anterior al otro. Implementado: la ronda tiene que cumplir las condiciones contra todos, y la salida los nombra por orden de SHA. No depende del orden de los merges ni de las fechas. | Cerrado (el verificador lo juzgó compatible con ADR-023 §3.2 y con la spec, RED sobre `b52496f`) |
| F-SPEC-038-6 | **La búsqueda de P de la ronda acotada depende de las fechas (SPEC-033 CA-3.3).** `evaluarRonda` toma el primer resultado de `rev-list --reverse --ancestry-path H..HEAD -- <ledger>`, sin `--topo-order`. Comprobado en un repo temporal: P1 (PARCIAL, fechado el 20) con dos ramas, X (fechado el 22) e Y (una fila de CA-2 con un Commit que no existe), fusionadas. Con Y fechado el 21, P es P1 y la ronda no es admisible por esa fila. Con Y fechado el 1, antes que su padre, P es Y y la ronda es admisible con «CA-2: 0 fila(s)». Hace falta un reloj desfasado o una fecha puesta a mano. No se ha cambiado: está fuera de alcance. `primerosConVeredicto` serviría también ahí. | Abierto (EPIC-FIX) |
| F-SPEC-038-7 | **Mover la carpeta de la spec cambia P en la ronda tardía.** La historia se sigue por la ruta actual del ledger. Comprobado en un repo temporal: un commit que renombra la carpeta de la épica y cambia además la fila de CA-1 pasa a ser P, y la ronda es admisible; sin mover la carpeta, el mismo cambio se rechaza. Seguir renombrados en git es una heurística de parecido, y ADR-023 no dice nada de este caso. | Abierto (arquitecto; fuera de alcance) |
| F-SPEC-038-8 | **La ronda acotada no es admisible con el proyecto en un subdirectorio del repo git (SPEC-033).** Es la causa de F-V-2 en el otro camino: `evaluarRonda` pasa a `rev-list … -- <ledger>` una ruta relativa a la raíz de git, pero ejecuta git en la raíz del proyecto, y no encuentra P. Lo reprodujo el verificador, también con el script de `6776c6d`: es anterior a esta rama. Queda la pasada completa. No se ha cambiado: está fuera de alcance. Leído en el código, sin reproducir: ahí la ruta tampoco es literal, y `ficherosCambiados` no distingue un `git diff` que falla de uno sin cambios. Conviene corregirlo junto con F-SPEC-038-6. | Abierto (EPIC-FIX) |
| F-SPEC-038-9 | **GREEN y `hecho` en commits distintos.** Observación del verificador: si el ledger con el GREEN se commitea antes que el `hecho` de la spec, P es ese commit, la spec difiere de la de P y la ronda tardía no es admisible nunca (salvo squash). Es lo que dicen ADR-023 §3.2 y §3.3 al pie de la letra. En este repo los cierres van en un solo commit. Convendría que el rol del verificador lo dijera. | Abierto (arquitecto) |
| F-SPEC-038-10 | **Clon superficial.** Observación del verificador: con `--depth 1`, P es el único commit que hay, y la fila nueva ni se lista ni se comprueba. | Abierto (EPIC-MEJORA) |
| F-SPEC-038-11 | **La ronda tardía compara la spec del árbol de trabajo, con `git diff`.** Reproducido por el verificador; en los tres casos la ronda es admisible: (1) un commit cambia la spec y el árbol la devuelve a la de P sin commitear, así que la de `HEAD` sigue cambiada; (2) la spec está marcada `skip-worktree` y cambia; (3) el commit del cierre no incluye la spec (sin seguir por git) y el paso pasa a `n-a`, sin filas nuevas. Comparar los bytes de la spec en P, en `HEAD` y en el árbol cubriría los tres. | Abierto (EPIC-FIX) |
| F-SPEC-038-12 | **Un paso sin fila en la matriz no se puede cerrar en una ronda tardía.** `estado.mjs` deja pasar a `hecho` una spec con un paso sin fila si tiene su casilla (ADR-023 §1 lo cuenta como abierto), y la ronda tardía no admite añadir la fila (ADR-023 §3.4). Reproducido por el verificador. O la guarda de `hecho` exige la fila, o la ronda admite añadir la de un paso abierto. | Abierto (arquitecto) |

## Cómo retomar (handoff)
<!-- Estado real del trabajo para la siguiente sesión: qué está hecho, qué falta, dónde seguir. -->
- Implementados CA-1 a CA-5 en `ft/SPEC-038-evidencia-tardia-en-una-spec-en-hecho-y-su-pr-de-cierre` (base 6776c6d). La spec está en `hecho`.
- Corregido F-V-1 (RED del 2026-12-15): P es ahora el primer commit que trae el veredicto vigente, sea cual sea el orden de los merges.
- Corregido F-V-2 (segundo RED del 2026-12-15): la ronda tardía da el mismo resultado con el proyecto en la raíz del repo git o en un subdirectorio. La ronda acotada no se ha tocado (F-SPEC-038-8).
- Verificada: GREEN el 2026-12-15 sobre `3fc2c62`. Falta regenerar el tablero, el PR y que la CI (Linux) ejecute el test que se salta en Windows.
- F-SPEC-038-1 y F-SPEC-038-2 las decidió Alberto Fojo el 2026-12-15 (ver «Salvedades / follow-ups»); no cambian código ni tests.
- Para probar a mano la ronda tardía: `node core/scripts/ronda-acotada.mjs <spec en hecho>` (sin `--desde`). Los casos de CA-1 se construyen en `core/tests/ronda-tardia.test.mjs` (`repoR`).
