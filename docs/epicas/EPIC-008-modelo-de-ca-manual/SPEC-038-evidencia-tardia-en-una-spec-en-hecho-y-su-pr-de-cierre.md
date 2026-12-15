---
id: SPEC-038
tipo: spec
epica: EPIC-008
estado: hecho
aprobada-por: Alberto Fojo
historial:
  - {estado: borrador, fecha: 2026-12-14, por: sdd-arquitecto}
  - {estado: aprobada, fecha: 2026-12-14, por: Alberto Fojo}
  - {estado: en-progreso, fecha: 2026-12-15, por: sdd-implementador}
  - {estado: en-revision, fecha: 2026-12-15, por: sdd-implementador}
  - {estado: en-progreso, fecha: 2026-12-15, por: sdd-verificador}
  - {estado: en-revision, fecha: 2026-12-15, por: sdd-implementador}
  - {estado: en-progreso, fecha: 2026-12-15, por: sdd-verificador}
  - {estado: en-revision, fecha: 2026-12-15, por: sdd-implementador}
  - {estado: hecho, fecha: 2026-12-15, por: sdd-verificador}
---
# SPEC-038 — Evidencia tardía en una spec en hecho y su PR de cierre

## Problema

Con SPEC-037, una spec del modelo puede llegar a `hecho` con pasos tras el merge abiertos:
el tablero los marca, `sdd-como-vamos` los lista y el ledger tiene una casilla por paso.
Pero cuando el paso se ejecuta, por fin, no hay forma de cerrarlo:

- **Nadie puede pasar el CA a `✅`** (entrada 85 de `docs/mejoras-propuestas.md`).
  ADR-020 §8 reserva ese paso al verificador, en una pasada completa o en una ronda
  acotada. La ronda acotada exige `en-revision` y una frontera de diff desde el commit
  verificado, y `hecho` es terminal. En la 85, el móvil volvió horas después del `hecho`,
  la prueba pasó y su evidencia tuvo que viajar en el PR de otra spec (un cherry-pick),
  porque la rama de la primera ya estaba fusionada.
- **No hay camino para lo que llega después del merge** (entrada 92). El `hecho`, las
  notas del verificador y el tablero quedaron fuera de los tres PR de las specs y
  necesitaron un cuarto PR solo de documentos. El mandato del dueño no lo cubría, así que
  se quedó abierto esperándole. En la recurrencia de la 18, la evidencia de un paso
  urgente llegó en otro PR, editando a mano el ledger de una spec ya cerrada.

**ADR-023** (aprobado el 2026-12-14) decide las dos cosas: la ronda tardía, con sus condiciones de
admisión y sin frontera de diff (§3), y el PR de documentos con nombre fijo (§4). Esta
spec lo materializa en el script de la ronda, en el lector y en la prosa del verificador
y del orquestador.

Depende de **SPEC-037**: usa sus pasos, sus casillas y la marca del tablero.

## Usuarios / roles afectados

- **sdd-verificador**: hace la ronda tardía con el script y juzga solo los pasos
  abiertos. Pasa a `✅` los que tienen evidencia y marca sus casillas, sin reabrir la spec.
- **sdd-orquestador**: deja el cierre dentro del PR de la spec. Lleva lo que llega
  después por una rama `docs/tras-merge-…`, registra la evidencia de lo que ejecutó el
  humano, lanza la ronda tardía y abre el PR.
- **El humano**: ejecuta el paso y fusiona el PR de cierre. Ve desaparecer la marca del
  tablero.
- **sdd-implementador**: implementa los CA en `ft/SPEC-038-…`, con TDD.

## Criterios de aceptación

Convenciones de los tests:
- Directorios temporales, fixtures y repos git temporales. Nunca el árbol real, salvo en
  CA-5, que lo lee sin escribirlo.
- «El lector», «spec del modelo», «cerrado» y «check de prosa» son los de SPEC-033 y
  SPEC-037. «Paso», «paso abierto» y «casilla» son los de ADR-023 §1 y §2.
- **La fixture F** es la de SPEC-037: `CA-3` y `CA-4` son pasos abiertos (`CA-4` depende
  de `CA-3`), `CA-5` es un paso cerrado, `CA-1` y `CA-2` bloquean.
- **El repo R** es un repo git temporal con la fixture F y esta historia:
  1. **H**: el código y el ledger del implementador, con la spec en `en-revision`;
  2. **G**: el cierre del verificador. La spec pasa a `hecho`, y el ledger trae el
     veredicto GREEN vigente, `CA-3` y `CA-4` en `⏳` y las casillas de F;
  3. **M**: un cambio de `core/lib/x.mjs` que no tiene que ver con la spec (el trabajo de
     otra spec en la rama por defecto);
  4. **E**: un commit que solo añade al ledger una fila de evidencia de `CA-3`, con
     Commit M.

### CA-1 — `ronda-acotada.mjs` admite una ronda tardía en una spec en `hecho`
- **Given**: el repo R y, según el caso, estos cambios:

  | Caso | Situación | Resultado |
  |---|---|---|
  | (a) | R tal cual | admisible: lista `CA-3`, con su fila nueva, y `CA-4`, sin filas |
  | (b) | (a), y en el ledger de trabajo `CA-3` pasa a `✅` y su casilla a `[x]` | admisible |
  | (c) | (a), y cambia la fila de `CA-1` o la de `CA-5` en la matriz | no admisible: nombra el CA |
  | (d) | (a), y se añade o se borra una fila de la matriz | no admisible |
  | (e) | (a), y se cambia o se borra una fila de evidencia que ya estaba en G | no admisible |
  | (f) | una fila nueva de `CA-5` (cerrado en G) o de `CA-2` (no es un paso) | no admisible: nombra el CA |
  | (g) | la fila nueva con Commit H (la spec no está en `hecho` en H), o con un SHA que no existe | no admisible: dice por qué |
  | (h) | la fila nueva con Fecha `20/12/2026`, o con Ejecutó vacío | no admisible, con el texto del catálogo de `valida.mjs` |
  | (i) | (a), y la spec cambia en un byte | no admisible: nombra la spec |
  | (j) | (a), y en el ledger de trabajo cambia la cabecera del veredicto vigente | no admisible |
  | (k) | en G, el veredicto vigente es un RED, o un PARCIAL sin `tardia` | no admisible: dice cuál es |
  | (l) | en G, `CA-3` y `CA-4` ya están en `✅`: no hay pasos abiertos | no admisible: no hay nada pendiente |
  | (m) | H y G llegan a la rama como un único commit S (squash), y después M y E | admisible, como (a); P es S |
  | (n) | tras (b), un commit T con un veredicto de ronda tardía (PARCIAL, `tardia`) vigente; después, una fila nueva de `CA-4` | admisible: lista solo `CA-4`. P es T, y la fila de `CA-3` (cerrado en T) queda congelada |
  | (o) | (a), invocado con `--desde <SHA>` | no admisible: `--desde` no aplica a una spec en `hecho` |
  | (p) | (a), con `.sdd.json` ilegible | no admisible (ADR-017) |
  | (q) | la spec en `en-progreso`, o una spec que no es del modelo | no admisible: dice que hace falta `en-revision` o `hecho`, y spec del modelo |
  | (r) | (a), y en el ledger de trabajo `CA-4` pasa a `n-a`, sin ninguna fila de evidencia, y su casilla a `[x]` | admisible: lista `CA-3` y `CA-4` |

  Cada variante se prueba por separado.
- **When**: se ejecuta `node core/scripts/ronda-acotada.mjs <ruta de la spec>
  [--desde <SHA>]`.
- **Then**:
  1. Con la spec en `hecho`, el script aplica las condiciones de ADR-023 §3 y no las de
     la ronda acotada. En los casos admisibles sale con código 0 y lista los pasos
     abiertos en P, cada uno con sus filas de evidencia nuevas. En los no admisibles sale
     con código distinto de 0 y lista **todos** los motivos.
  2. No hay frontera de diff: (a) es admisible aunque M cambie `core/lib/x.mjs`.
     Un paso abierto en P puede pasar a `n-a` sin evidencia (caso (r)). Que lo respalde
     la decisión de una persona no lo comprueba el script: es del verificador (CA-3.4).
  3. P se busca en la historia del ledger alcanzable desde `HEAD`, como dice ADR-023
     §3.2. Sirve con merge y con squash ((a) y (m)).
  4. El formato de cada fila nueva lo da `erroresEvidencia` del lector, con el mismo texto
     de catálogo que `valida.mjs` (como SPEC-033 CA-4). El script no reconoce por su
     cuenta columnas, secciones ni marcas: sigue en verde el test de fuente única de
     SPEC-032 CA-10.3.
  5. «La spec está en `hecho` en el commit X» se lee del frontmatter de la spec en X, con
     los subcomandos de git de lectura de `COMANDOS_GIT`. El script no escribe nada: el
     árbol, la spec y el ledger quedan igual, byte a byte.
  6. Con la spec en `en-revision`, la ronda acotada no cambia: los tests de
     `core/tests/ronda-acotada.test.mjs` y `core/tests/ronda-acotada-parcial.test.mjs`
     pasan sin cambiar sus aserciones.

### CA-2 — La cabecera del veredicto de una ronda tardía
- **Given**: el ledger de una spec del modelo con una de estas cabeceras arriba de la
  sección del veredicto:
  - (a) `` **PARCIAL — 2026-12-20 — sdd-verificador** (`tardia`, `commit 1a2b3c4`) ``, con
    la spec en `hecho`;
  - (b) como (a), con GREEN y con RED;
  - (c) como (a), sin `` `commit …` ``, con la fecha `20/12/2026` o firmada por
    `Alberto Fojo`;
  - (d) como (a), con `tardia` y `acotada` a la vez;
  - (e) como (a), con la spec en `en-revision`;
  - (f) el texto de (c), en el ledger de una spec que no es del modelo.
- **When**: se llama a la función del lector que lee el veredicto vigente y se ejecuta el
  CLI de `valida.mjs`.
- **Then**:
  1. `tardia` es un token más de la cabecera de SPEC-033 CA-2. Es un identificador, sin
     tilde, y no se traduce. El veredicto vigente lo devuelve, igual que `acotada`.
  2. (a) y (b) no dan error.
  3. En (c), (d) y (e), `valida.mjs` da error y sale con código distinto de 0. Una
     cabecera con `tardia` se valida como la del PARCIAL: forma, fecha, firma de
     `sdd-verificador` y `commit`. Además, `tardia` no va con `acotada` y solo vale en una
     spec en `hecho`. El mensaje nombra el ledger, la línea y lo que falta.
  4. (f) no da ningún error nuevo (ADR-020 §11).
  5. El comentario de la sección «Veredicto del verificador» de la plantilla del ledger
     nombra `tardia`: cuándo se usa y que no transiciona. La entrada del ledger de
     `tools/tests/golden/scaffold-es.json` se actualiza como en SPEC-037 CA-1.6.

### CA-3 — La prosa del verificador: la ronda tardía
- **Given**: `core/roles/es/sdd-verificador.md` tras el cambio.
- **When**: se ejecutan el check de prosa del verificador (`REGLAS_VERIFICADOR`,
  ampliado) y sus tests negativos.
- **Then**: el rol nombra cada uno de estos conceptos, y el check falla si falta alguno.
  Los de SPEC-033 CA-6 y SPEC-037 CA-7 siguen exigidos.
  1. **La ronda tardía empieza por el script.** Si te lanzan para los pasos tras el merge
     de una spec en `hecho`, ejecutas `ronda-acotada.mjs` antes de juzgar nada. Si no es
     admisible, devuelves los motivos y paras. No hay pasada completa, porque la spec
     está cerrada.
  2. **Solo los pasos que lista.** Juzgas esos pasos con sus filas nuevas, sin volver a
     pasar la suite. Un paso pasa a `✅` solo si cada una de sus comprobaciones tiene
     evidencia registrada que juzgas observable (la regla de `⏳` a `✅` de SPEC-033). Su
     casilla pasa a `[x]`.
  3. **`hecho` es terminal.** No ejecutas `estado.mjs` y no reabres la spec. Escribes la
     cabecera con `tardia` y `commit` el SHA de `HEAD`. Es GREEN si ya no queda ningún
     paso abierto, PARCIAL si quedan sin ningún hallazgo, y RED si rechazas alguna
     evidencia. Ninguna transiciona.
  4. **Descartar un paso solo por decisión de una persona.** Pasas a `n-a` un paso que no
     se va a hacer (por ejemplo, un paso opcional sin los medios a mano) solo si
     transcribes la decisión de una persona, con su nombre y la fecha, en el resumen del
     veredicto. Igual que una salvedad (RN-12), no lo decides tú. Su casilla pasa a `[x]`,
     y el paso no necesita evidencia.

### CA-4 — La prosa del orquestador: el cierre en su PR y lo que llega después
- **Given**: `core/roles/es/sdd-orquestador.md` tras el cambio.
- **When**: se ejecutan el check de prosa del orquestador (`REGLAS_ORQUESTADOR_MANUALES`,
  ampliado) y sus tests negativos.
- **Then**: el rol nombra cada uno de estos conceptos, y el check falla si falta alguno.
  Los de SPEC-028 y SPEC-033 CA-7 siguen exigidos.
  1. **El cierre va en el PR de la spec** (entrada 92). El `hecho`, el veredicto y el
     tablero van en el PR de la spec. Un paso tras el merge no lo retrasa, porque no
     bloquea `hecho`.
  2. **En el PR, el enlace a la sección.** El PR enlaza «Pendiente del humano tras el
     merge» del ledger y no copia el estado de cada paso.
  3. **Lo que llega después, por una rama fija.** La evidencia de un paso tras el merge, su
     ronda tardía y el tablero regenerado entran por un PR solo de documentos. La rama es
     `docs/tras-merge-SPEC-NNN`, o `docs/tras-merge-EPIC-NNN` para varias specs de una
     épica, con un commit por spec: valen las dos. Se crea desde `origin/<rama por defecto>` («Sincronizar
     con el remoto»). En ella:
     - registras la evidencia de lo que ejecutó el humano, como en «CA manuales», punto 3,
       con Commit = el SHA de la rama por defecto sobre el que se ejecutó;
     - la commiteas;
     - lanzas al verificador para la ronda tardía con el id de la spec y la rama;
     - después, el documentalista regenera el tablero;
     - haces push y abres el PR con `Refs: SPEC-NNN`. El merge es humano.
  4. **El `desde` es lo único tuyo en las casillas.** Cuando ocurre el suceso que empieza
     la espera (un despliegue, una publicación), añades o cambias el `desde` de la casilla
     abierta. No tocas `[ ]`/`[x]`, Estado ni el veredicto.
  5. **Consentimiento y precondiciones**, como antes del merge. Un paso tras el merge con
     `consentimiento` o `precondiciones` se confirma con el humano en tu sesión, y no se
     delega en un subagente (ADR-020 §3).

### CA-5 — Sin regresión
- **Given**: el árbol tras el cambio.
- **When**: se ejecutan `npm test`, `npm run check` y `node core/scripts/valida.mjs`.
- **Then**:
  1. Los tres pasan en verde.
  2. Los tests que ya existían pasan sin cambiar sus aserciones. El motivo de una spec
     que no está en `en-revision` puede nombrar también `hecho`. El test de SPEC-032
     CA-6.5 sigue pasando tal cual, porque busca `en-progreso` y `en-revision` en el
     mensaje.
  3. No hay un CLI nuevo: la barrera de SPEC-033 CA-5 no cambia.
  4. Ningún ledger ni spec cerrada del repo se modifica, y en el árbol real ninguna pasa
     a dar error (CE-7). Ningún veredicto antiguo tiene que llevar `tardia`.

## Entidades y reglas afectadas

- **ADR-023**: §3 (ronda tardía) y §4 (PR de cierre). Supersede
  parcialmente ADR-020 §8, solo en la frase que enumera las vías de `⏳` a `✅`. Esta spec
  lo aplica y no lo repite.
- **ADR-020**: §3 (consentimiento), §4 (calificadores de ✅), §7 (ronda acotada, que no
  cambia), §8 (evidencia) y §10.
- **ADR-009**: Estado, casillas y veredicto siguen siendo del verificador. La evidencia es
  de quien ejecutó, y el `desde` del orquestador.
- **ADR-017**: un `.sdd.json` ilegible cierra. **ADR-018**: la rama sale de
  `origin/<rama por defecto>`.
- **RN-01**: `require-spec` impide código en las rutas vigiladas desde una rama `docs/`.
  **RN-07**: `hecho` sigue siendo terminal; la ronda tardía no transiciona.
- **SPEC-032** y **SPEC-033**: el script de la ronda, `compararRonda`,
  `erroresEvidencia` y la cabecera del veredicto, que esta spec amplía. **SPEC-037**: los
  pasos, las casillas y el tablero.
- Términos de `docs/fundacion/dominio.md`: spec, CA, ledger, veredicto, gate, máquina de
  estados.

## Fuera de alcance

Aparcado a propósito, no por descuido:
- **Las specs que no son del modelo.** Su evidencia tardía sigue entrando a mano, como
  hoy (ADR-023 §5; CE-7).
- **La plantilla de mandato** (entrada 17) que nombraría la rama `docs/tras-merge-…` para
  que el humano la autorice de una vez: es de EPIC-010.
- **La descripción del PR que se queda vieja** (entrada 93): EPIC-010. CA-4.2 solo cubre
  la lista de pasos.
- **Un modo de cierre con un modelo barato** (entrada 91): el modelo de cada subagente
  no lo fija el método (entrada 20). La ronda tardía ya es corta.
- **Roles en gl y ca**: no existen. SPEC-026 está `aprobada` y sin empezar, así que hoy no
  obliga a nada. Cuando entre, `tardia` es un identificador más.

## Notas para el gate humano

- **Se aprueba después de SPEC-037**, o a la vez, y con ADR-023. Lo que más conviene
  revisar:
  - **La ronda tardía no tiene frontera de diff** (ADR-023 §3). Tras el merge, la rama por
    defecto cambia por otras specs y una frontera no se cumpliría nunca. La garantía es el
    contenido del ledger comparado con P (puntos 3 a 5) y que cada fila nueva se produjo
    sobre un commit en el que la spec ya está en `hecho`. Que el PR de cierre no traiga
    código lo garantiza `require-spec` en las rutas vigiladas; fuera de ellas, lo ve quien
    revisa el PR.
  - **Una ronda tardía puede dar RED sin transicionar.** RED quiere decir aquí «esta
    evidencia no prueba el paso»: el paso sigue abierto y la spec sigue en `hecho`.
  - **El mismo script** decide qué ronda aplica según el estado de la spec. No hay un
    séptimo CLI, y la barrera de SPEC-033 CA-5 no cambia.
- **Por qué se parte de SPEC-037**: ver las notas del gate de SPEC-037.

## Decisiones del gate

El humano (Alberto Fojo) respondió el 2026-12-14 a las preguntas del arquitecto y aceptó
las dos recomendaciones. Quedan cerradas así; no hay preguntas abiertas. El humano
aprobó la spec el mismo día (historial del frontmatter).

1. **Un paso que no se va a hacer se descarta con `n-a`** en una ronda tardía, solo si el
   verificador transcribe la decisión de una persona, con su nombre y la fecha, en el
   resumen del veredicto, igual que una salvedad (RN-12). Su casilla pasa a `[x]` y no
   necesita evidencia. Entra en CA-1 (caso (r) y CA-1.2) y en CA-3.4, y en ADR-023 §3.
2. **Se admiten las dos ramas de cierre** (CA-4.3): `docs/tras-merge-SPEC-NNN` por spec y
   `docs/tras-merge-EPIC-NNN` por épica, con un commit por spec. La de épica casa con un
   mandato por épica (entrada 92), y la ronda tardía de cada spec solo mira su propio
   ledger.
