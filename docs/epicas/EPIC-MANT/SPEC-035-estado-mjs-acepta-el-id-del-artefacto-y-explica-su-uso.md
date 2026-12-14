---
id: SPEC-035
tipo: spec
epica: EPIC-MANT
estado: hecho
aprobada-por: Alberto Fojo
historial:
  - {estado: borrador, fecha: 2026-12-14, por: sdd-arquitecto}
  - {estado: aprobada, fecha: 2026-12-14, por: Alberto Fojo}
  - {estado: en-progreso, fecha: 2026-12-14, por: sdd-implementador}
  - {estado: en-revision, fecha: 2026-12-14, por: sdd-implementador}
  - {estado: hecho, fecha: 2026-12-14, por: sdd-verificador}
---
# SPEC-035 — estado.mjs acepta el id del artefacto y explica su uso

## Problema

`core/scripts/estado.mjs` es la única vía para cambiar el estado de un artefacto (RN-07),
y su CLI hoy solo entiende una ruta de fichero:

- **El id no sirve** (entrada 41 de `docs/mejoras-propuestas.md`).
  `node estado.mjs SPEC-060 aprobada --por X` falla con un `ENOENT` crudo de Node, y hay
  que buscar y pegar la ruta completa. Con los ADR y las épicas pasa lo mismo. Los roles
  escriben `estado.mjs <spec> …`, y los agentes leen `<spec>` como el id. Ha vuelto a
  fallar el 2026-11-24 y el 2026-12-04 (entradas 68 y 89), y por eso EPIC-MANT
  (CE-MANT-2) la pone en la primera ola.
- **No hay ayuda ni error de uso** (entrada 52). `node estado.mjs --help` toma `--help`
  por una ruta y da otro `ENOENT`. Si faltan argumentos, el error no dice la sintaxis, y
  hay que leer el script para saberla.

Esta spec cambia solo el bloque CLI de `estado.mjs`. Las transiciones, las firmas
(`FIRMANTES`, ADR-006) y las guardas de `transition()` no cambian, y la API sigue
recibiendo una ruta (ADR-015 §3.2).

## Usuarios / roles afectados

- **sdd-orquestador**: aprueba con `estado.mjs SPEC-NNN aprobada --por <humano>` sin
  buscar la ruta.
- **sdd-implementador y sdd-verificador**: hacen sus transiciones (`en-progreso`,
  `en-revision`, `hecho`) con el id.
- **sdd-producto y quien cierra una épica**: también con el id, `EPIC-NNN` o una épica
  bucket (`EPIC-FIX`, `EPIC-MANT`…).
- **Quien mantiene un proyecto tremen-sdd**: tiene `--help` y errores de uso legibles.

## Criterios de aceptación

Convenciones de los tests:
- Proyectos temporales con `.sdd.json` (salvo donde el caso diga lo contrario), con la
  disposición que crea `scaffold.mjs`:
  - specs y tasks en `docs/epicas/<épica>/<ID>-<slug>.md`, con el ledger al lado;
  - ADR en `docs/adr/<ID>-<slug>.md`;
  - épicas en `docs/epicas/<ID>-<slug>/_epica.md`, o en `docs/epicas/<ID>/_epica.md` si
    son bucket.
  Nunca el árbol real.
- «Sin cambios en disco» se comprueba comparando el contenido de todos los ficheros del
  temporal antes y después.
- **Forma de id**: un argumento de la forma `SPEC-…`, `TASK-…`, `ADR-…` o `EPIC-…`
  (prefijo en mayúsculas, guion y un sufijo de cifras o letras mayúsculas).
- **Raíz**: la raíz SDD que encuentra la barrera de ADR-015 (`exigirProyectoSdd`) desde
  el directorio actual. Los ids se buscan en `<raíz>/docs`.

### CA-1 — Resolver un id es una función pura del núcleo
- **Given**: un `docs/` temporal con:
  - `EPIC-001-x/_epica.md`, `EPIC-FIX/_epica.md`;
  - `EPIC-001-x/SPEC-001-alta.md` y su `SPEC-001-alta.ledger.md`;
  - `EPIC-001-x/SPEC-010-diez.md`, `EPIC-001-x/TASK-001-logo.md`;
  - `adr/ADR-001-usar-x.md`;
  - `SPEC-002-a.md` en `EPIC-001-x/` y `SPEC-002-b.md` en `EPIC-FIX/`.
- **When**: se llama a la función exportada que resuelve un id dentro de un `docs/`.
- **Then**:
  1. Devuelve la lista de rutas que casan con el id: el fichero cuyo nombre empieza por
     `<ID>-` y acaba en `.md` en el sitio de su tipo (Convenciones), o el `_epica.md` del
     directorio `<ID>` o `<ID>-<slug>` en una épica.
  2. `SPEC-001`, `TASK-001`, `ADR-001`, `EPIC-001` y `EPIC-FIX` dan exactamente su
     fichero. `SPEC-001` no devuelve el ledger.
  3. `SPEC-01` y `SPEC-0010` no devuelven nada, y `SPEC-01` no devuelve `SPEC-010`: el id
     casa entero, seguido de `-`.
  4. `SPEC-002` devuelve las dos rutas, y `SPEC-999` una lista vacía.
  5. No escribe nada, no lanza procesos y solo importa `node:*` y módulos de `core/`
     (`nucleo-aislado` en verde, RN-02).

### CA-2 — El CLI acepta el id y hace la misma transición que con la ruta
- **Given**: un proyecto temporal con los artefactos de CA-1 (sin el `SPEC-002`
  duplicado), todos en `borrador`.
- **When**: se ejecuta el CLI:
  - (a) `estado.mjs SPEC-001 aprobada --por Alberto` desde la raíz;
  - (b) lo mismo desde `docs/epicas/`;
  - (c) `ADR-001 aprobada --por Alberto`, `EPIC-FIX aprobada --por Alberto` y
    `TASK-001 aprobada --por Alberto`;
  - (d) `--por Alberto SPEC-001 aprobada`, con la opción delante;
  - (e) `SPEC-001 aprobada --por sdd-arquitecto`, y lo mismo con la ruta del fichero.
- **Then**:
  1. En (a) a (d), sale con 0 y el fichero resuelto queda igual que si se hubiera pasado
     su ruta: nuevo `estado`, `aprobada-por` y la entrada nueva en `historial`. Ningún
     otro fichero cambia (el ledger tampoco).
  2. El mensaje de éxito nombra la ruta del fichero resuelto.
  3. En (e), las dos invocaciones salen con el mismo código distinto de 0 y el mismo
     `stderr` (la firma inválida de `FIRMANTES`), sin cambios en disco. Las firmas y las
     guardas de `transition()` se aplican igual con el id que con la ruta.

### CA-3 — Un id ambiguo o inexistente, y una ruta que no existe, dan un error claro
- **Given**: el proyecto de CA-1, con el `SPEC-002` duplicado.
- **When**: se ejecuta el CLI con:
  - (a) `SPEC-002 aprobada --por Alberto`;
  - (b) `SPEC-999 aprobada --por Alberto`;
  - (c) `docs/no-existe.md aprobada --por Alberto` y `spec-001 aprobada --por Alberto`
    (sin forma de id).
- **Then**, en los tres casos sale con código distinto de 0, sin cambios en disco, y:
  1. (a) `stderr` nombra el id y las dos rutas. No elige ninguna.
  2. (b) `stderr` nombra el id y el `docs/` en el que lo ha buscado.
  3. (c) `stderr` dice que el argumento no es un fichero que exista ni un id, y muestra la
     línea de uso de CA-5. No aparece el `ENOENT` crudo de Node.
  4. Si el argumento es un fichero que existe, se toma como ruta aunque tenga forma de id.
     Es el comportamiento de hoy.

### CA-4 — El id se resuelve en el árbol en el que se trabaja, también en un worktree
- **Given**: el fixture de worktrees de SPEC-034 (`core/tests/_worktrees-fixtures.mjs`):
  `SPEC-001` en `aprobada` solo en el worktree `W1`, y ninguna spec en el checkout
  principal `P`.
- **When**: se ejecuta `estado.mjs SPEC-001 en-progreso --por sdd-implementador`:
  - (a) desde `W1`;
  - (b) desde `P`.
- **Then**:
  1. (a) sale con 0 y cambia el fichero de `W1`. Ningún fichero de `P` cambia.
  2. (b) sale con código distinto de 0 con el error de CA-3.2, y `W1` no cambia. El id
     nunca se busca fuera de la raíz del directorio actual.

### CA-5 — `--help` dice la sintaxis, los estados y quién firma
- **Given**: el proyecto de CA-2.
- **When**: se ejecuta el CLI con:
  - (a) `--help`;
  - (b) `-h`;
  - (c) `SPEC-001 aprobada --por Alberto --help`.
- **Then**, en los tres casos:
  1. Sale con 0, escribe la ayuda en `stdout` y no cambia nada en disco. En (c) la spec
     sigue en `borrador`: con `--help` no hay transición.
  2. La ayuda empieza por la línea de uso:
     `estado.mjs <ruta|ID> <estado> [--por <quién>]`.
  3. Dice qué formas de id acepta: `SPEC-NNN`, `TASK-NNN`, `ADR-NNN`, `EPIC-NNN` y las
     épicas bucket.
  4. Nombra cada estado de `TRANSITIONS`. El test los saca de la constante, no de una
     lista propia.
  5. Dice quién firma los gates con los textos del catálogo que ya usa `FIRMANTES`
     (`estado.motivo-firma-aprobada`, `estado.motivo-firma-hecho` y
     `estado.motivo-firma-hecho-epica`), sin una segunda redacción.

### CA-6 — Si faltan argumentos o sobra una opción, el error da la sintaxis
- **Given**: el proyecto de CA-2.
- **When**: se ejecuta el CLI con:
  - (a) ningún argumento;
  - (b) solo `SPEC-001`;
  - (c) `SPEC-001 aprobada --por`, con `--por` sin valor;
  - (d) `SPEC-001 aprobada --por Alberto --nota x`, con una opción desconocida;
  - (e) `SPEC-001 aprobada`, sin `--por`.
- **Then**:
  1. De (a) a (d) sale con código distinto de 0 y sin cambios en disco. `stderr` lleva la
     línea de uso de CA-5.2 y dice qué falta: la ruta o el id, el estado o el valor de
     `--por`. En (d) nombra la opción desconocida.
  2. (e) se comporta como hoy: `--por` ausente vale `desconocido`, y el golden
     `estado.firma-aprobada-sin-por` no cambia.

### CA-7 — Barrera, idioma y sin regresión
- **Given**: el árbol tras el cambio.
- **When**: se ejecutan `npm test` y `npm run check`, y los casos siguientes.
- **Then**:
  1. **Barrera primero** (ADR-015 §3). Sin `.sdd.json`, `estado.mjs SPEC-001 aprobada`,
     `estado.mjs --help` y `estado.mjs` sin argumentos salen con código distinto de 0,
     mencionan `.sdd.json` y no crean ficheros, como hoy con la ruta. La barrera va
     antes de resolver el id y antes de la ayuda.
  2. **Golden intactos**. `tools/tests/golden/es.json`, `barrera-es.json` y
     `scaffold-es.json` no cambian (`git diff` vacío en `tools/tests/golden/`), y
     `golden-es` e `idioma-emisores` pasan. Con una ruta, toda salida de hoy es byte a
     byte la misma.
  3. **Catálogo** (ADR-016, SPEC-025). Los textos nuevos (ayuda, uso, id ambiguo o
     inexistente, argumento que no es fichero ni id, opción desconocida) viven en
     `core/mensajes/es/mensajes.json`, no como literales. En un árbol temporal con el
     idioma `zz` de SPEC-025, la ayuda y el error de CA-3.2 salen del catálogo `zz`.
  4. **Sin regresión**. `estado.test`, `frontmatter-comillas`, `cli-sdd-guard`, los
     `ca-manual-*` y los demás tests de `estado.mjs` pasan sin cambiar sus aserciones.
     `transition(ruta, …)` mantiene su firma.
  5. **Prosa de los roles**. `core/roles/es/` no cambia: `estado.mjs <spec> …` ya admite
     el id o la ruta.
  6. `npm test` y `npm run check` pasan en verde.

### CA-8 — CHANGELOG
- **Given**: `CHANGELOG.md` tras el cambio.
- **When**: el verificador lo inspecciona.
- **Then**: la sección «[Sin publicar]» tiene una entrada que cita SPEC-035 y dice:
  - que `estado.mjs` acepta `SPEC-NNN`, `TASK-NNN`, `ADR-NNN` y `EPIC-…` además de la
    ruta, y falla si el id casa con más de un fichero o con ninguno;
  - que tiene `--help` y que los errores de uso dan la sintaxis;
  - que las llamadas con ruta no cambian.

## Entidades y reglas afectadas

- **RN-07**: `estado.mjs` sigue siendo la única vía de transición. Esta spec solo cambia
  cómo se nombra el fichero.
- **RN-02**: la resolución vive en el núcleo y solo usa `node:*`.
- **RN-09 y ADR-006**: `FIRMANTES` no cambia, y la ayuda reutiliza sus textos.
- **RN-10**: `core/scripts/` y `core/lib/` son rutas vigiladas, así que el trabajo va en
  `ft/SPEC-035-…`.
- **ADR-015** (barrera de `.sdd.json`, que va antes), **ADR-016** (catálogo de mensajes),
  **ADR-022** (la raíz es la del árbol en el que se trabaja; aquí, la del directorio
  actual, porque todavía no hay fichero).
- Términos de `docs/fundacion/dominio.md`: núcleo, rol, gate.

## Fuera de alcance

- **Ids en minúsculas o sin ceros**: `spec-060` es el error de CA-3.3 y `SPEC-60`, el de
  CA-3.2.
- **Una opción `--dir`** para buscar en otro `docs/`: se busca siempre en el de la raíz.
- **Unificar con `buscarSpec`** de `core/lib/require-spec.mjs`, que localiza specs para
  `require-spec` y devuelve la primera coincidencia: ver Decisiones del gate, 3.
- **Cambiar la prosa de los roles**, `_descripciones.json` y los bootstraps de los
  adaptadores.
- **Un `--help` en los demás CLI del núcleo**, y una opción `--nota` para el historial.

## Decisiones del gate

Decididas por Alberto Fojo el 2026-12-14.

1. **La barrera va antes que `--help`** (CA-7.1). Fuera de un proyecto tremen-sdd,
   `estado.mjs --help` da el error de `.sdd.json` y no la ayuda. ADR-015 queda intacto,
   y es lo que ya hacen `informe-qa.mjs` y `ronda-acotada.mjs` con su error de uso.
2. **El id se busca por nombre de fichero, no por el `id` del frontmatter.** Es la
   disposición que crea `scaffold.mjs` y la que usa `require-spec`. Si un nombre y su
   `id` no coinciden, ya lo detecta `valida.mjs`.
3. **Dos localizadores.** `buscarSpec` (`require-spec`) sigue devolviendo la primera
   spec que encuentra, y el resolvedor nuevo detecta la ambigüedad. No se unifican, para
   no tocar los gates L1 en una spec de mantenimiento. Unificarlos sería una spec aparte.
4. **Una opción desconocida es un error** (CA-6.d). Hoy se ignora sin avisar, y con el
   nuevo análisis de argumentos su valor se tomaría por la ruta o el estado.
5. **La prosa de los roles no cambia** (CA-7.5): `estado.mjs <spec> …` ya admite el id o
   la ruta.
