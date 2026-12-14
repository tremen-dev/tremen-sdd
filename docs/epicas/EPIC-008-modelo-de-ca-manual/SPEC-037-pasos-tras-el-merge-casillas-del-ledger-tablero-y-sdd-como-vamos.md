---
id: SPEC-037
tipo: spec
epica: EPIC-008
estado: hecho
aprobada-por: Alberto Fojo
historial:
  - {estado: borrador, fecha: 2026-12-14, por: sdd-arquitecto}
  - {estado: aprobada, fecha: 2026-12-14, por: Alberto Fojo}
  - {estado: en-progreso, fecha: 2026-12-14, por: sdd-implementador}
  - {estado: en-revision, fecha: 2026-12-14, por: sdd-implementador}
  - {estado: hecho, fecha: 2026-12-15, por: sdd-verificador}
---
# SPEC-037 — Pasos tras el merge: casillas del ledger, tablero y sdd-como-vamos

## Problema

SPEC-030, SPEC-032 y SPEC-033 dejaron el modelo de CA manual de **ADR-020** funcionando
hasta el `hecho`. Lo que queda después del merge sigue sin forma (EPIC-008, CE-6):

- **Los pasos humanos tras el merge se pierden entre ledgers** (entrada 18 de
  `docs/mejoras-propuestas.md`). Cinco specs dejaron scripts de borrado, despliegues tras
  publicar en la tienda y una semana de métricas, repartidos en cinco ledgers, con
  dependencias entre sí y con las specs ya en `hecho`. En la recurrencia de la 18, uno de
  esos pasos era urgente (cerrar un bucket público) y solo se veía leyendo el ledger.
- **El tablero no distingue** una spec en `hecho` sin nada pendiente de una con pasos
  humanos abiertos. `tablero.mjs` lee solo frontmatters, y `hecho` es terminal.
- **Las comprobaciones que duran días o semanas no tienen fecha visible** (entrada 77,
  la parte posmerge): «las próximas noches», «las próximas cinco PR». Se apuntaron a mano
  en ledgers, en la épica y en la memoria de la sesión.
- **Un CA que solo se puede observar después del merge se descubre tarde** (entrada 75).
  Lo descubrió el implementador, y hubo que pasarlo a posmerge con una enmienda.
- **Un paso opcional dentro de un CA** («si está a mano») no deja rastro (entrada 94).
  No se hizo, el CA se cerró en ✅ con una nota, y mirando la marca nadie sabe si se
  hizo.

ADR-020 §10 decide qué hay que ver: la sección «Pendiente del humano tras el merge», una
lista ordenada en `sdd-como-vamos` y la marca en el tablero. **ADR-023** (aprobado con esta
spec el 2026-12-14) fija lo que §10 dejó abierto: qué es un paso, que la marca se
deriva y no se guarda, la forma de las casillas y la guarda de `hecho` (§1, §2 y §5).
Esta spec lo materializa y añade las reglas del arquitecto de las entradas 75 y 94.

La evidencia que llega después de `hecho` (entrada 85) y el PR de cierre (entrada 92) van
en **SPEC-038**, que materializa ADR-023 §3 y §4 (ver Notas para el gate humano).

## Usuarios / roles afectados

- **sdd-arquitecto**: se pregunta, para cada CA, si se puede observar antes del merge, y
  no escribe pasos condicionales dentro de un CA.
- **sdd-verificador**: al dar el GREEN que cierra una spec con pasos abiertos, escribe sus
  casillas. Sin ellas, `estado.mjs` no le deja pasar la spec a `hecho`.
- **sdd-como-vamos**: lista los pasos tras el merge en orden, con su fecha.
- **El humano**: ve en el tablero qué specs cerradas le esperan, y en qué orden.
- **sdd-implementador**: implementa los CA en `ft/SPEC-037-…`, con TDD.

## Criterios de aceptación

Convenciones de los tests:
- Directorios temporales y fixtures. Nunca el árbol real, salvo en CA-5.3 y CA-9, que lo
  leen sin escribirlo.
- «El lector» es `core/lib/ca-manual.mjs`, el lector único de SPEC-030, SPEC-032 y
  SPEC-033. Todo reconocimiento nuevo (la sección de casillas, las casillas, los pasos)
  vive ahí. `valida.mjs`, `estado.mjs` y `tablero.mjs` lo importan.
- «Spec del modelo» y «cerrado» (`estadoCierra`) son los de SPEC-030 y SPEC-032. Nada de
  lo que sigue se aplica a las demás specs (ADR-020 §11).
- «Paso», «paso abierto», «casilla», «fecha efectiva» y «la sección de casillas» son los
  de ADR-023 §1 y §2. Esta spec no los repite.
- «Check de prosa» es el de SPEC-033 (`tools/checks/prosa-gates.mjs`): comprueba
  conceptos, no un wording exacto. Cada concepto tiene su test negativo, que borra la
  frase en una copia temporal y espera que el check falle nombrando el rol y el concepto.
- **La fixture F** es una spec del modelo con este cuerpo (el bloque de código es solo de
  esta spec; en la fixture es texto normal):

  ```
  ### CA-1 — Automático
  - **Given**: …

  ### CA-2 [manual] — Bloquea
  - `ejecuta`: humano
  - `bloquea-hecho`: sí
  - `comprobacion`: el panel muestra el recurso

  ### CA-3 [manual] — Borrado en producción
  - `ejecuta`: humano
  - `bloquea-hecho`: no
  - `cuando`: tras-merge
  - `comprobacion`: tras el merge, la consulta de usuarios de prueba devuelve 0

  ### CA-4 [manual] — Una semana de métricas
  - `ejecuta`: orquestador
  - `bloquea-hecho`: no
  - `cuando`: tras-merge
  - `comprobacion`: 7 días después del borrado, la tasa de errores es menor que 0,1 %
  - `depende-de`: CA-3

  ### CA-5 [manual] — Con una app anterior
  - `ejecuta`: humano
  - `bloquea-hecho`: no
  - `comprobacion`: la app anterior abre la pantalla nueva sin error

  ### CA-6 — Automático que no bloquea
  - `bloquea-hecho`: no
  ```

  Está en `hecho`, y la última entrada `hecho` de su historial es del 2026-12-10. En la
  matriz de su ledger, CA-1 y CA-2 están en `✅`, CA-3 y CA-4 en `⏳`, CA-5 en `✅` (con su
  evidencia) y CA-6 en `⚠️`. Su sección de casillas contiene:

  ```
  Texto libre: no es una casilla.
  - [ ] CA-3 — borrar las cuentas de prueba
  - [ ] **CA-4** (`desde 2026-12-20`) — empieza a contar tras el borrado
  - [x] CA-5
  ```

  y, dentro de un bloque de código de la sección, una línea `- [ ] CA-6`.

### CA-1 — La plantilla del ledger trae la sección de casillas
- **Given**: `core/templates/es/artefactos/SPEC.ledger.md` tras el cambio.
- **When**: se ejecuta `scaffold.mjs spec` en un proyecto temporal, un test inspecciona
  la plantilla y se ejecuta el check de forma de las plantillas del ledger (SPEC-033
  CA-1.4).
- **Then**:
  1. El ledger tiene la sección «Pendiente del humano tras el merge», detrás de
     «Evidencia de CA manuales» y delante de «Veredicto del verificador», con la marca
     `<!-- sdd-seccion: tras-merge -->` justo debajo del título y ninguna casilla.
  2. Un comentario HTML en la sección dice, citando ADR-023 §2:
     - qué es un paso;
     - la forma de la casilla, con un ejemplo con `desde`;
     - que `[x]` va si y solo si el CA está cerrado en la matriz;
     - que sin `desde` vale la fecha de `hecho`;
     - que las casillas las escribe el verificador y que el orquestador solo toca el
       `desde`.
  3. `tras-merge` entra en `MARCAS_SECCION`, y `titulosLedger` devuelve el título de la
     sección por su marca, como los otros tres.
  4. El check de forma exige también la marca `tras-merge`, en una sola sección, en la
     plantilla de cada idioma que exista. Sin ella sale con código distinto de 0 y nombra
     el idioma, la plantilla y la marca. En el árbol real pasa.
  5. La spec y el ledger recién creados pasan `valida.mjs`.
  6. La entrada del ledger de `tools/tests/golden/scaffold-es.json` se actualiza como en
     SPEC-030, SPEC-032 y SPEC-033 (F-SPEC-030-1). Solo cambia esa entrada, y ninguna
     aserción de `tools/tests/golden-es.test.mjs` cambia.

### CA-2 — El lector reconoce los pasos y las casillas
- **Given**: la fixture F.
- **When**: se llama a la función del lector que devuelve los pasos de una spec, con la
  ficha, el ledger y el historial.
- **Then**:
  1. Devuelve exactamente tres pasos, en el orden de la spec:
     - `CA-3`: abierto; casilla `[ ]`; sin `desde`, así que su fecha efectiva es
       2026-12-10; sin dependencias;
     - `CA-4`: abierto; casilla `[ ]`; fecha efectiva 2026-12-20; depende de `CA-3`, que
       está abierto;
     - `CA-5`: cerrado; casilla `[x]`.
  2. `CA-2` no es un paso porque bloquea, y `CA-6` tampoco porque no es manual, aunque
     esté en `⚠️`. `CA-1` no lo es.
  3. La línea de texto libre y la línea `- [ ] CA-6` del bloque de código no son
     casillas.
  4. Cada paso trae lo que necesita la lista del tablero: id de spec y de CA, el título
     del CA (el texto de su línea, sin id ni marca), `ejecuta`, la fecha efectiva y
     cuáles de sus dependencias siguen abiertas.
  5. Variantes, probadas por separado:
     - (a) CA-3 sin fila en la matriz: es un paso abierto;
     - (b) el ledger sin la sección de casillas: los mismos tres pasos, sin casilla y
       con su fecha efectiva;
     - (c) el ledger sin matriz: los tres pasos cuentan como abiertos (del lado seguro:
       se ven);
     - (d) `CA-5` en `n-a`: cerrado.

### CA-3 — `valida.mjs` comprueba la coherencia de las casillas
- **Given**: la fixture F, con la sección de casillas cambiada en cada caso:

  | Caso | Sección de casillas | Resultado |
  |---|---|---|
  | (a) | la de F | sin error |
  | (b) | además, `- [ ] CA-9` (no existe) | error: CA inexistente |
  | (c) | además, `- [ ] CA-2`, y aparte `- [ ] CA-6` | error: no es un paso (bloquea; no es manual) |
  | (d) | dos casillas de `CA-3` | error: casilla repetida, con las dos líneas |
  | (e) | `- [x] CA-3` (CA-3 en `⏳`), y aparte `- [ ] CA-5` (CA-5 en `✅`) | error: la casilla no coincide con la matriz, con la celda Estado |
  | (f) | `` (`desde 20/12/2026`) `` y `` (`desde`) `` | error: `desde` no es AAAA-MM-DD |
  | (g) | sin la sección, o con la sección y sin ninguna casilla | sin error |
  | (h) | la de (e), en el ledger de una spec que no es del modelo | sin error |

  Cada variante se prueba por separado. Además, un caso con dos casillas erróneas.
- **When**: se ejecuta el CLI de `valida.mjs`.
- **Then**:
  1. Los casos con error salen con código distinto de 0. El mensaje nombra el ledger, la
     línea, el CA y lo que se esperaba.
  2. Los casos sin error salen con código 0. Con dos casillas erróneas aparecen los dos
     errores.
  3. `valida.mjs` no exige que cada paso abierto tenga su casilla, ni que exista la
     sección (caso (g)). Eso es de la guarda de `hecho` (CA-4), que solo actúa en la
     transición, así que las specs ya cerradas siguen validando (ADR-023 §5, EPIC-008
     CE-7).

### CA-4 — `estado.mjs` no da `hecho` sin una casilla por paso abierto
- **Given**: la fixture F en `en-revision`, aprobada por una persona, con todos los CA
  bloqueantes cerrados y con su evidencia, en estas variantes del ledger:

  | Caso | Situación | Resultado de `transition(spec, 'hecho', 'sdd-verificador')` |
  |---|---|---|
  | (a) | la sección de casillas de F | pasa a `hecho` |
  | (b) | falta la casilla de `CA-4` | se niega y nombra `CA-4` |
  | (c) | no hay sección de casillas | se niega y nombra `CA-3` y `CA-4` |
  | (d) | `CA-3` y `CA-4` en `✅` con su evidencia, y no hay sección | pasa a `hecho` |
  | (e) | una casilla incoherente, como en CA-3 (e) | se niega y nombra el CA |
  | (f) | la spec no es del modelo | pasa, como hoy |

- **When**: se llama a `transition` y, en (b), también al CLI de `estado.mjs`.
- **Then**:
  1. En (b), (c) y (e) lanza un error y el CLI sale con código distinto de 0. El mensaje
     nombra cada CA sin casilla o con la casilla incoherente, y el título de la sección.
     La spec no cambia, byte a byte.
  2. La comprobación de firmantes y de aprobación humana va antes, como hoy. Las demás
     guardas de `hecho` (SPEC-030 CA-4, SPEC-032 CA-1, CA-2 y CA-5) siguen igual.
  3. La guarda solo mira el `hecho` de specs, y aplica siempre, traiga o no el ledger la
     sección (caso (c); Decisiones del gate, 1).

### CA-5 — El tablero marca la spec y lista los pasos en orden
- **Given**: un árbol `docs/` temporal con una épica y estas specs:
  - A: la fixture F;
  - B: una spec del modelo en `hecho` con todos sus pasos cerrados;
  - C: una spec del modelo en `hecho` con un paso `CA-2` en `⏳`, un ledger sin sección de
    casillas y su `hecho` del 2026-12-01;
  - D: una spec que no es del modelo, en `hecho`, con un CA en `⚠️`;
  - E: una spec del modelo en `en-revision` con un CA `cuando: tras-merge` en `⏳`.
- **When**: se llama a `renderBoard` y se ejecuta `tablero.mjs`, con y sin `--stdout`.
- **Then**:
  1. Las filas de A y C dicen `hecho` seguido de la marca de pasos abiertos, con su
     número (2 y 1). Las de B, D y E se pintan como hoy.
  2. Entre las épicas y los ADRs aparece una sección con la lista de pasos abiertos, en
     este orden: C/`CA-2` (2026-12-01), A/`CA-3` (2026-12-10) y A/`CA-4` (2026-12-20,
     espera a `CA-3`). Cada línea lleva lo de CA-2.4.
  3. El orden es el de ADR-023 §1. Se prueba también con `desde 2026-12-05` en la casilla
     de `CA-4`: sigue detrás de `CA-3`, porque depende de él y `CA-3` está abierto.
  4. Sin pasos abiertos no hay sección. La salida de un árbol sin specs del modelo es
     idéntica, byte a byte, a la de antes del cambio: el caso del tablero de
     `tools/tests/golden/es.json` no cambia. El árbol real no tiene specs del modelo.
  5. El Resumen sigue contando specs por estado y no cuenta las que están en `hecho` con
     pasos abiertos: la marca no es un estado (Decisiones del gate, 3).
  6. Con `--stdout`, `tablero.mjs` escribe en la salida estándar lo mismo que
     `renderBoard` y no escribe `docs/tablero.md`, que queda igual byte a byte. Sin
     `.sdd.json`, la barrera actúa igual que sin `--stdout` (SPEC-024).
  7. Los textos nuevos (la marca, el título de la sección y la línea de cada paso) salen
     del catálogo de mensajes del idioma (`core/mensajes/es`). Los ids y `hecho` no se
     traducen (ADR-016).
  8. `tablero.mjs` lee la ficha, la matriz y las casillas solo a través del lector. Lo
     comprueba el test de fuente única de SPEC-032 CA-10.3, ampliado a `tablero.mjs`.

### CA-6 — La prosa del arquitecto: observable antes del merge y sin pasos condicionales
- **Given**: `core/roles/es/sdd-arquitecto.md` y `core/templates/es/artefactos/SPEC.md`
  tras el cambio.
- **When**: se ejecutan el check de prosa del arquitecto (nuevo) y sus tests negativos, y
  `scaffold.mjs spec` en un proyecto temporal.
- **Then**: el rol nombra cada uno de estos conceptos, y el check falla si falta alguno:
  1. **La pregunta fija** (entrada 75). Para cada CA te preguntas: «¿se puede observar
     este CA antes del merge?».
  2. **Si no se puede, es posmerge desde que se escribe.** Lleva la marca `[manual]`,
     `cuando: tras-merge` y `bloquea-hecho: no`. Su `comprobacion` es el protocolo: qué
     se observa, qué hay que esperar y desde qué suceso (el merge, un despliegue, una
     publicación).
  3. **Se dice en el gate.** Los CA posmerge se listan en «Notas para el gate humano»:
     quien aprueba la spec acepta que se cierre sin ellos.
  4. **Sin pasos condicionales** (entrada 94). Un CA no contiene pasos como «si está a
     mano» o «si se puede». Un paso opcional va como CA aparte, `[manual]` y con
     `bloquea-hecho: no`. Si no se hace antes del merge, queda como paso abierto y se ve.

  Y además:

  5. El comentario de la plantilla de spec que explica la ficha añade, en una frase cada
     una, la regla 2 y la regla 4, y remite a ADR-023.
  6. El ejemplo de ese comentario sigue siendo válido para el lector, y la spec recién
     creada sigue sin ser del modelo (SPEC-030 CA-6.1 y 6.2 en verde).

### CA-7 — La prosa del verificador: las casillas al dar el GREEN
- **Given**: `core/roles/es/sdd-verificador.md` tras el cambio.
- **When**: se ejecuta el check de prosa del verificador (`REGLAS_VERIFICADOR`,
  ampliado) y sus tests negativos.
- **Then**: el rol nombra cada uno de estos conceptos, y el check falla si falta alguno.
  Los conceptos de SPEC-033 CA-6 siguen exigidos.
  1. **Casillas antes del `hecho`.** Si das GREEN a una spec del modelo con pasos
     abiertos, antes de ejecutar `estado.mjs … hecho` escribes en «Pendiente del humano
     tras el merge» una casilla `[ ]` por cada paso abierto (ADR-023 §2).
  2. **No rodeas la guarda.** Si `estado.mjs` niega `hecho` por las casillas, las
     corriges. No quitas pasos ni cambias su Estado para que pase.
  3. **El `desde` es opcional.** Solo lo pones si conoces la fecha en que empieza la
     espera. Si no, vale la fecha de `hecho`, y el orquestador puede añadirlo después.

### CA-8 — La prosa de sdd-como-vamos: la lista de pasos tras el merge
- **Given**: `core/roles/es/sdd-como-vamos.md` tras el cambio.
- **When**: se ejecutan el check de prosa de sdd-como-vamos (nuevo) y sus tests negativos.
- **Then**: el rol nombra cada uno de estos conceptos, y el check falla si falta alguno:
  1. **Un grupo propio.** «Pasos tras el merge» es un grupo del informe. Va en el orden
     de la lista que da `tablero.mjs --stdout`, sin reordenarla.
  2. **Con su fecha.** Cada paso dice la spec, el CA, quién lo ejecuta y su fecha
     efectiva. También los días que han pasado desde esa fecha, o los que faltan, contados
     hasta hoy, y de qué paso abierto depende (entrada 77).
  3. **Sin duplicar.** Un paso tras el merge no se repite en «Cerradas con residual».
     Ese grupo sigue con los `⚠️` y los follow-ups F-* que no son pasos.
  4. **Sigue siendo read-only.** Usa `--stdout`, que no escribe `docs/tablero.md`, y no
     toca git.

### CA-9 — Sin regresión
- **Given**: el árbol tras el cambio.
- **When**: se ejecutan `npm test`, `npm run check` y `node core/scripts/valida.mjs`.
- **Then**:
  1. Los tres pasan en verde. Los checks de prosa de CA-6, CA-7 y CA-8 forman parte de
     `npm run check`, y su mensaje de éxito nombra los roles que han mirado (ADR-011 §6).
  2. Los tests que ya existían pasan sin cambiar sus aserciones. Si una fixture previa
     cierra en `hecho` una spec del modelo con un paso abierto (por ejemplo, SPEC-030
     CA-4 (a), con un manual `bloquea-hecho: no` en `⏳`), CA-4 le exige la casilla.
     Añadirla es un cambio de fixture y se justifica en el ledger, uno a uno, contra
     CA-4, como en SPEC-032 CA-10.2. Lo mismo para un test que fije tres marcas de
     sección (CA-1.3).
  3. Ningún ledger ni spec cerrada del repo se modifica, y en el árbol real ninguna pasa
     a dar error (CE-7).
  4. `tablero.mjs` sobre el árbol real da la misma salida que antes del cambio, salvo la
     línea de la fecha.

## Entidades y reglas afectadas

- **ADR-023**: §1 (paso, marca derivada, lista ordenada), §2 (sección,
  casillas, quién escribe, guarda) y §5 (compatibilidad). Esta spec los aplica y no los
  repite.
- **ADR-020**: §2 (`cuando`, `bloquea-hecho`, `depende-de`), §5 (guarda de `hecho`, que
  esta spec completa) y §10 (la sección y la marca), sobre la base de §11.
- **ADR-009**: las casillas las escribe el verificador, porque dependen de la columna
  Estado. El orquestador solo toca el `desde`.
- **ADR-011** §1 y §6: el check de forma recorre los idiomas que existen y nombra lo que
  mira.
- **ADR-016**: `tras-merge` y `desde` son identificadores; los textos del tablero salen
  del catálogo.
- **RN-05**: el tablero sigue siendo generado. **RN-07**: la guarda vive en
  `estado.mjs`. **RN-12**: no cambia.
- **SPEC-030**, **SPEC-032** y **SPEC-033**: el lector único, la guarda de `hecho`, el
  check de forma de las plantillas y los checks de prosa que esta spec amplía.
- Términos de `docs/fundacion/dominio.md`: spec, CA, ledger, tablero, frontmatter, gate,
  máquina de estados. La nota de `frontmatter` y `tablero` se actualiza al cerrar esta
  spec (ADR-023, Consecuencias).

## Fuera de alcance

Aparcado a propósito, no por descuido:
- **La evidencia tardía y el PR de cierre** (entradas 85 y 92, ADR-023 §3 y §4): la
  ronda tardía, la cabecera `tardia`, marcar `[x]` tras el merge y la rama
  `docs/tras-merge-…`. Van en **SPEC-038**. Hasta que entre, una casilla abierta se cierra
  con el camino que ya existe para el verificador, en una spec que aún no está en `hecho`.
- **El aviso de `valida.mjs` por pasos condicionales** (entrada 94). Detectar «si está a
  mano» en el texto de un CA es una heurística de idioma. En `valida.mjs` daría falsos
  positivos que bloquean el pre-commit, y habría que traducirla a cada idioma. La regla
  queda en la prosa del arquitecto (CA-6.4) y en la plantilla. Lo decidió el humano el
  2026-12-14 (Decisiones del gate, 2).
- **El estado de épica «hecha, midiendo»** y el campo `medir-hasta:` (parte de la 77):
  aparcados en el roadmap (triage del 2026-12-14).
- **Dependencias entre pasos de specs distintas** (la 18 las menciona): `depende-de` es
  de la misma spec (ADR-020 §2). Si hace falta, es de EPIC-009.
- **La deuda de despliegue por entorno** (entrada 84) y **la descripción del PR que se
  queda vieja** (93): de EPIC-011 y EPIC-010.
- **Migrar ledgers cerrados** para añadirles la sección (CE-7).
- **Roles y plantillas en gl y ca**: no existen. SPEC-026 (EPIC-007) está `aprobada` y
  sin empezar, así que hoy no obliga a nada. Cuando entre, la marca `tras-merge` es un
  identificador más que respetar, como las tres de SPEC-033 (decisión 3 de su gate), y
  los checks de prosa nuevos tendrán que cubrir cada idioma.

## Notas para el gate humano

- **Se aprueba junto con ADR-023**, que decide el modelo. Lo que más conviene revisar en
  el ADR:
  - §1: la marca se calcula de la matriz y no se guarda en el frontmatter. El tablero
    pasa a leer ledgers, no solo frontmatters.
  - §2: la guarda de `hecho` exige una casilla por paso abierto. Lo nota una spec del
    modelo en curso en otro proyecto, escrita con la plantilla anterior: su verificador
    tendrá que añadir la sección antes de cerrar. Las specs ya cerradas no se tocan.
  - §3: la ronda tardía no tiene frontera de diff. Es de SPEC-038, pero se decide en el
    mismo ADR.
- **La partición.** La cuarta spec del desglose de EPIC-008 queda en dos: esta (entradas
  18, 75, 77 y 94) y SPEC-038 (85 y 92). Juntas pasaban de catorce CA, y la de la ronda
  tardía toca la semántica del gate, que es el riesgo de la épica. Así esta se puede
  aprobar e implementar sin esperar a esa discusión. Las dos dependen de ADR-023, y
  SPEC-038 depende además de esta (las casillas y la lista).

## Decisiones del gate

El humano (Alberto Fojo) respondió el 2026-12-14 a las preguntas del arquitecto y aceptó
las tres recomendaciones. Quedan cerradas así; no hay preguntas abiertas. El humano
aprobó la spec el mismo día (historial del frontmatter).

1. **La guarda de casillas aplica siempre** (CA-4), también si el ledger no trae la
   sección. Una spec del modelo en curso con la plantilla anterior necesita que su
   verificador añada la sección antes de cerrar. El mensaje de la guarda dice qué añadir.
   Descartada: aplicarla solo si el ledger trae la sección, porque borrarla la esquivaría.
2. **Sin aviso de `valida.mjs` por pasos condicionales** (entrada 94). La regla queda en
   la prosa del arquitecto (CA-6.4) y en la plantilla de spec (CA-6.5). Ver Fuera de
   alcance.
3. **El Resumen del tablero no cuenta las specs «hecho con pasos abiertos»** (CA-5.5).
   La marca no es un estado, y la lista de pasos ya da el detalle.
