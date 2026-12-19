# Changelog

Todas las novedades relevantes de este proyecto se documentan aquí.

El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/)
y el proyecto se adhiere a [Versionado Semántico](https://semver.org/lang/es/).

## [Sin publicar] — 0.6.2

### Añadido

- **El adaptador de Google Antigravity se instala desde la versión publicada**
  (SPEC-041, EPIC-FIX, ADR-024). El artefacto publicado (la rama `release` y su tag)
  lleva ahora `antigravity/`, junto a los árboles de los demás harnesses. 0.6.0 y 0.6.1
  no lo llevan: había que clonar la fuente y construirlo con `npm run build:antigravity`.
  - Se clona el tag y se copia `antigravity/` a `<proyecto>/.agents/plugins/tremen-sdd/`,
    para un proyecto, o a `~/.gemini/config/plugins/tremen-sdd/`, para todos los del
    usuario. Los comandos están en el `README.md` del propio tag.
  - Los hooks y los comandos del plugin cambian en esta misma versión: lo cuenta la
    entrada de SPEC-042, en «Corregido».

  **Al actualizar**: si lo construiste desde la fuente, puedes sustituir tu copia por la
  publicada. En los demás harnesses no hay que tocar nada.

### Corregido

- **Los hooks de Google Antigravity bloquean ediciones y sus comandos aparecen**
  (SPEC-042, EPIC-FIX, ADR-025). Desde la 0.6.0, la primera versión con el adaptador, los
  hooks no se cargaban ni reconocían las herramientas vigentes, `write_file` y `edit_file`,
  y los comandos no aparecían. El plugin seguía una disposición que Antigravity no lee,
  según su documentación consultada el 2026-12-16.
  - Editar con esas herramientas una ruta vigilada sin spec aprobada se deniega. Está
    comprobado en el CLI `agy` 1.5.32, en Windows 11, el 2026-12-16. La App y el IDE no
    están comprobados.
  - Los dos comandos son ahora skills, con el prefijo del plugin:
    `/tremen-sdd:sdd-init` y `/tremen-sdd:sdd-tablero`.
  - El aviso de un artefacto inconsistente llega al agente en el resultado de la
    herramienta.
  - Si una edición llega sin una ruta que el hook sepa leer, se permite, pero la respuesta
    dice que no se ha comprobado.

  **Al actualizar**: borra la carpeta del plugin, `<proyecto>/.agents/plugins/tremen-sdd/`
  o `~/.gemini/config/plugins/tremen-sdd/`, y copia la nueva. Si copias encima, quedan
  ficheros de la versión anterior. En los demás harnesses no hay que hacer nada.

## [0.6.1] — 2026-12-15

### Añadido

- **Los pasos humanos tras el merge se ven en el tablero y en `sdd-como-vamos`**
  (SPEC-037, EPIC-008, ADR-023). Un paso es un CA `[manual]` con
  `bloquea-hecho: no`: un borrado en producción, un despliegue tras publicar, una
  semana de métricas. Antes se perdían entre ledgers de specs ya en `hecho`. Solo
  afecta a las specs con algún CA `[manual]`; las demás no cambian.
  - La plantilla del ledger trae la sección «Pendiente del humano tras el merge»
    (marca `<!-- sdd-seccion: tras-merge -->`), con una casilla por paso:
    `- [ ] CA-N`, y opcionalmente (`desde AAAA-MM-DD`). Las escribe el verificador
    al dar el GREEN. `valida.mjs` comprueba que las casillas cuadran con la matriz:
    `[x]` si y solo si el CA está cerrado, sin casillas repetidas ni de CA que no son
    pasos.
  - `estado.mjs … hecho` se niega si falta la casilla de un paso abierto, también si
    el ledger no trae la sección. El mensaje dice qué añadir.
  - El tablero marca las specs en `hecho` con pasos abiertos (`hecho · pasos humanos
    abiertos: N`) y los lista en orden, con su fecha, en una sección propia. La marca
    no es un estado: el Resumen no la cuenta. `tablero.mjs --stdout` escribe el
    tablero en la salida estándar sin tocar `docs/tablero.md`.
  - `sdd-como-vamos` tiene el grupo «Pasos tras el merge», con la fecha de cada paso,
    los días que han pasado desde ella o los que faltan, y el paso abierto del que
    depende.
  - `sdd-arquitecto` se pregunta, para cada CA, si se puede observar antes del merge;
    si no, lo escribe como CA posmerge desde el principio. Y no escribe pasos
    condicionales dentro de un CA («si está a mano»): un paso opcional va como CA
    aparte.

  **Al actualizar**: una spec del modelo en curso, escrita con la plantilla anterior,
  necesita la sección antes de pasar a `hecho`; su verificador la añade con sus
  casillas. Las specs ya cerradas no se tocan. **Límite conocido en Kimi**: allí
  `sdd-como-vamos` no tiene shell y no puede ejecutar `tablero.mjs --stdout`
  (F-SPEC-037-4).

- **La evidencia que llega tras el merge se registra sin reabrir la spec**
  (SPEC-038, EPIC-008, ADR-023). Hasta ahora, un paso humano pendiente de una spec en
  `hecho` no se podía cerrar: no había forma de juzgar su evidencia. Solo afecta a las
  specs con algún CA `[manual]`; las demás no cambian.
  - Es la **ronda tardía**. Con la spec en `hecho`, `ronda-acotada.mjs <spec>` dice si
    cabe y qué pasos juzgar. Solo se admite si la spec es la misma que se cerró, no
    cambian los CA que ya estaban cerrados y la tabla de evidencia solo crece. Cada fila
    nueva tiene que ser de un paso abierto y apuntar a un commit en el que la spec ya
    esté en `hecho`.
  - El verificador juzga solo esos pasos, sin volver a pasar la suite, y firma con la
    marca `tardia`: `` **GREEN — AAAA-MM-DD — sdd-verificador** (`tardia`, `commit <SHA>`) ``.
    La spec sigue en `hecho`. `valida.mjs` da error si la marca va junto a `acotada` o
    en una spec que no está en `hecho`.
  - Un paso que no se va a hacer pasa a `n-a` solo si el veredicto recoge la decisión de
    una persona, con su nombre y la fecha.
  - El orquestador lleva esa evidencia en un PR solo de documentos, desde la rama
    `docs/tras-merge-SPEC-NNN` (o `docs/tras-merge-EPIC-NNN` para varias specs). El PR de
    la spec ya no espera a los pasos tras el merge.

  **Al actualizar**: no hay que tocar nada.

### Corregido

- **La ronda acotada ya no admite evidencia sin comprobar y funciona en un
  subdirectorio** (SPEC-040, EPIC-FIX). `ronda-acotada.mjs` dice al verificador si puede
  juzgar solo los CA manuales pendientes en vez de repetir la verificación completa.
  Fallaba así **en la 0.6.0**, la primera versión que lo trae:
  - con ramas fusionadas y un commit fechado antes que su padre (un reloj desfasado),
    podía tomar como antigua una fila de evidencia nueva y admitir la ronda sin
    comprobarla;
  - si `git diff` fallaba, por ejemplo con el índice corrupto, lo leía como «sin cambios»
    y podía admitir la ronda con código modificado;
  - con el proyecto en un subdirectorio del repo de git, la ronda no se admitía nunca y
    había que repetir la verificación completa.

  Ahora el commit de partida no depende de las fechas ni del orden de los merges, la
  ronda funciona en un subdirectorio y, si git no puede comparar, no se admite y el
  mensaje dice qué no se ha podido comparar. **Al actualizar**: no hay que tocar nada.
  Solo afecta a las specs con algún CA `[manual]`.

## [0.6.0] — 2026-12-14

### Añadido

- **Adaptador de Google Antigravity** (SPEC-019, SPEC-020, SPEC-022, EPIC-006,
  ADR-013). Cuarto harness sobre el mismo núcleo, construido en `dist/antigravity/`:
  - `plugin.json`, las skills de los roles y los comandos `sdd-init` y `sdd-tablero`.
    Leen el núcleo; no duplican su prosa.
  - Enforcement L1: `hooks.json` intercepta las escrituras (`write_to_file`,
    `replace_file_content`, `multi_replace_file_content`) en `PreToolUse`, y
    `require-spec` y `protege-verdad` deniegan las no autorizadas.
  - `/sdd-init` estampa un `AGENTS.md` con las reglas de trabajo. `README.md` y
    `docs/arquitectura.md` documentan la instalación.
  - Los otros harnesses no cambian. El despacho de subagentes con contexto aislado
    llegó después, con SPEC-023 (ver «Corregido»).
  - **Antigravity todavía no viaja en el artefacto publicado.** `tools/publica.mjs`
    solo empaqueta claude-code, kimi-code y opencode, así que la rama `release` y el
    tag `v0.6.0` no lo incluyen. Hoy se instala construyéndolo desde la fuente
    (`npm run build:antigravity`). Llegará en el artefacto con una versión
    posterior.
- **Ficha de CA manual** (SPEC-030, EPIC-008, ADR-020 §1–§5). Un CA puede llevar la
  marca `[manual]` con su ficha: quién lo ejecuta, qué necesita del humano, cómo se
  comprueba y si bloquea el cierre. `valida.mjs` comprueba el formato, y
  `estado.mjs … hecho` se niega mientras un CA manual bloqueante siga sin cerrar.
  Solo afecta a las specs con algún CA `[manual]`.
- **Evidencia de CA manuales y ronda acotada** (SPEC-032, EPIC-008, ADR-020 §7–§9,
  ADR-021). Solo afecta a las specs con algún CA `[manual]`; las demás no cambian.
  - La plantilla del ledger trae la sección «Evidencia de CA manuales». `valida.mjs`
    comprueba cada fila (CA manual existente, entorno, quién ejecutó, lo observado,
    commit y fecha).
  - Un CA manual en ✅ necesita su evidencia: sin ella, `valida.mjs` da error y, si el
    CA bloquea, `estado.mjs … hecho` se niega.
  - La matriz y la tabla de evidencia se localizan por el título de su sección: una
    tabla con cabecera `CA` en otro sitio ya no se toma por la matriz. Un CA con dos
    filas en la matriz es error de `valida.mjs` y niega `hecho`.
  - Nuevo script de solo lectura `core/scripts/ronda-acotada.mjs <spec> [--desde <SHA>]`:
    dice si cabe una ronda acotada desde el commit verificado y qué CA juzgar. El
    commit verificado lo lee del veredicto PARCIAL vigente del ledger (SPEC-033);
    `--desde`, si se da, tiene que coincidir con él.
  - `.sdd.json` admite dos claves opcionales, `recetaManuales` y `registroManuales`
    (strings no vacíos; entran en el esquema de ADR-019, así que otro tipo cierra los
    gates). Con `registroManuales` declarado, `estado.mjs … en-revision` se niega si
    un CA manual bloqueante sin cerrar no aparece en el registro, o si el fichero
    declarado no existe (ADR-021).
- **Los roles usan el modelo de CA manual** (SPEC-033, EPIC-008, ADR-020 §3, §6 y §8).
  Como SPEC-032, solo afecta a las specs con algún CA `[manual]`.
  - El verificador tiene un tercer veredicto, **PARCIAL**: todo cumple salvo un CA
    manual bloqueante en ⏳. No cambia el estado de la spec y su cabecera lleva el
    commit verificado: `` **PARCIAL — AAAA-MM-DD — sdd-verificador** (`commit <SHA>`) ``.
    `valida.mjs` da error en una cabecera de PARCIAL mal formada. La ronda acotada
    empieza siempre por `ronda-acotada.mjs`.
  - El orquestador reúne los CA manuales y confirma con el humano precondiciones y
    consentimiento antes de lanzar al verificador, y escribe la evidencia de lo que
    ejecutó el humano. Un PARCIAL no cuenta como iteración en rojo.
  - El implementador registra los CA manuales bloqueantes en `registroManuales` antes
    de `en-revision`, y ante una acción destructiva devuelve el comando exacto.
  - Las secciones del ledger se reconocen por una marca `<!-- sdd-seccion: … -->` y no
    por su posición, así que una plantilla traducida puede ordenarlas como quiera.
  - `ronda-acotada.mjs` valida el formato de las filas de evidencia nuevas, y entra en
    la barrera de los CLI sin `.sdd.json` como sexto CLI del núcleo.
  - Checks de prosa nuevos en `npm run check` comprueban que los tres roles dicen todo
    esto.
- **`estado.mjs` acepta el id del artefacto y explica su uso** (SPEC-035, EPIC-MANT).
  - Además de la ruta, el primer argumento puede ser el id: `SPEC-NNN`, `TASK-NNN`,
    `ADR-NNN` o `EPIC-…` (también las épicas bucket, como `EPIC-FIX`). El id se busca
    por nombre de fichero en el `docs/` de la raíz del directorio actual. Si casa con
    más de un fichero o con ninguno, falla sin cambiar nada y dice dónde ha buscado o
    qué ficheros casan.
  - `estado.mjs --help` (o `-h`) da la sintaxis, las formas de id, los estados y quién
    firma cada gate. Los errores de uso (falta la ruta o el id, el estado o el valor de
    `--por`, una opción desconocida, o un argumento que no es un fichero ni un id) dan
    la línea de uso en vez de un `ENOENT` de Node.
  - Las llamadas con ruta no cambian: misma transición y la misma salida.

### Cambiado

- **Skills, agentes, roles y scripts del núcleo no actúan sin `.sdd.json`**
  (SPEC-024, EPIC-FIX, ADR-015). Antes, sin `.sdd.json`, el arranque caía a `es` y el
  rol seguía. Ahora para. Si se invocó un rol o un comando SDD, avisa y sugiere
  `/sdd-init`. Si la skill se activó sola por una petición genérica, atiende la
  petición sin aplicar tremen-sdd. Los scripts del núcleo salen con error y no
  escriben nada. **Al actualizar**: en un repo sin `.sdd.json`, tremen-sdd deja de
  aplicarse; con `.sdd.json`, nada cambia.
- **Idioma por proyecto** (SPEC-025, EPIC-007, ADR-016). El campo `idioma` de
  `.sdd.json` elige el catálogo de mensajes del núcleo y de los adaptadores, y las
  plantillas de `core/templates/<idioma>/`. Hoy solo existe `es`, así que ningún
  texto cambia. **Al actualizar**: un `idioma` no soportado hace fallar a
  `valida.mjs` y a `/sdd-init`; con `es` o sin el campo, nada cambia.
- **Un `.sdd.json` con un campo mal tipado cierra los gates** (SPEC-029, EPIC-FIX,
  ADR-019). **A partir de 0.6.0**, el lector de `.sdd.json` aplica un esquema mínimo, y
  un objeto que no lo cumple cuenta como ilegible (ADR-017): los hooks deniegan las
  escrituras (salvo la del propio `.sdd.json`), el pre-commit bloquea y `valida.mjs`
  falla. El mensaje nombra cada campo que falla, con lo esperado y lo encontrado.
  **Pasan a cerrar los gates estos `.sdd.json` que antes se aceptaban**:
  - `rutasVigiladas` que no es un array (`"src/"`) o con elementos que no son strings
    no vacíos (`["src/", 3]`, `[""]`). Antes, require-spec dejaba pasar (fail-open).
  - `linter` fuera de `auto`, `none`, `ruff`, `eslint` o `dart` (`"biome"`, `1`).
    Antes, calidad no linteaba sin avisar.
  - `gates` que no es un objeto, o `requireSpec`, `protegeVerdad` o `calidad` que no
    son booleanos (`"false"`). Antes, el gate seguía activo en silencio.
  - `idioma` que no es un string (`42`). Antes, se usaba `es` sin avisar.
  - Cualquiera de esos campos a `null`.

  **Cómo se arregla**: ejecuta `node core/scripts/valida.mjs` (o `/sdd-init` en modo
  migración, que lo hace antes de tocar nada), corrige en `.sdd.json` los campos que
  nombra tomando como referencia la plantilla `core/templates/sdd.json`, o borra el
  campo para usar su valor por defecto. La escritura del propio `.sdd.json` sigue
  permitida, y `SDD_SKIP_GATE=1` sigue siendo la válvula de emergencia. Las claves
  desconocidas se siguen aceptando, y un `idioma` string no soportado sigue el
  comportamiento de ADR-016.

### Corregido

- **Un `.sdd.json` ilegible ya no apaga los gates** (SPEC-027, EPIC-FIX, ADR-017). Un
  `.sdd.json` que existe pero no se puede leer (JSON roto, vacío, `null`, un array,
  un número o un directorio) dejaba pasar todo en los hooks y en el pre-commit. Ahora
  `require-spec` deniega las escrituras (salvo la del propio `.sdd.json`), el
  pre-commit bloquea y `valida.mjs` falla, con un mensaje que dice qué pasa. Un BOM
  UTF-8 no cuenta como ilegible. **Al actualizar**: un `.sdd.json` roto cierra los
  gates hasta que se corrija o se borre.
- **Se trabaja sobre la base remota** (SPEC-028, EPIC-FIX, ADR-018). El orquestador
  hace `git fetch` y crea las ramas desde `origin/<rama por defecto>`, no desde el
  `HEAD` local. `scaffold` no reutiliza un id que ya exista en el remoto o en otra
  rama. Sin red o sin remoto, el orquestador avisa y solo sigue con el OK del humano.
  **Al actualizar**: si el `main` local va por detrás, las ramas nuevas parten de
  `origin/main`, y los ids nuevos pueden saltar números.
- **Los gates L1 juzgan el árbol del fichero que se escribe, no el de la sesión**
  (SPEC-034, EPIC-FIX, ADR-022). Los hooks y el plugin L1 tomaban como raíz del
  proyecto un directorio de la sesión (el `cwd` del payload, `workspacePaths[0]` en
  antigravity, el `worktree` del plugin en opencode) y con él leían `.sdd.json`,
  preguntaban la rama y buscaban la spec. Con worktrees, o con la sesión abierta en un
  subdirectorio, evaluaban el árbol de la sesión y no el del fichero:
  - require-spec y protege-verdad **fallaban abiertos** (fail-open) con un fichero de
    otro worktree o con la sesión en un subdirectorio: dejaban escribir lo que en su
    propio árbol habrían denegado;
  - un `.sdd.json` ilegible en la sesión **denegaba** escrituras en otro worktree con
    configuración válida, o en un proyecto que no es tremen-sdd;
  - calidad daba **avisos falsos** («épica inexistente») al validar contra el `docs/` de
    otra rama, y linteaba con la configuración del árbol de la sesión.

  Además, calidad no validaba los ledgers (`*.ledger.md`): un ledger roto solo aparecía
  en `valida.mjs` o en el pre-commit. Pasaba en **todas las versiones publicadas hasta
  0.5.0**. Ahora la raíz de cada gate L1 es la del fichero tocado (`buscarRaizSdd`
  aplicada a su ruta, ADR-015), y lo que cambia para quien actualiza es esto:
  - un fichero de un proyecto tremen-sdd pasa a estar gobernado por sus gates aunque la
    sesión se abra fuera de él;
  - el `.sdd.json` ilegible de un proyecto ya no bloquea escrituras en otro;
  - calidad informa de un ledger roto al editarlo (exit 2 en claude-code, aviso en
    `stderr` en antigravity).

  No hay que tocar nada más que actualizar el plugin. El pre-commit L2 no cambia: ya
  juzgaba el worktree del commit.

- **Las notas del historial con comas o dos puntos ya no se corrompen** (SPEC-031,
  EPIC-FIX). `estado.mjs` reescribe el frontmatter entero en cada transición, y el
  parser de `core/lib/frontmatter.mjs` partía cada entrada del `historial` por las comas
  sin mirar las comillas: una entrada como
  `{…, nota: "refinación tras CA-1; CA-10, CA-11 y CA-12 nuevos"}` se cortaba en la
  primera coma y quedaba con una comilla sin cerrar. Al serializar, un valor con `,`,
  `:`, `{` o `}` tampoco sobrevivía a la vuelta. Pasaba **desde la primera versión del
  núcleo** (SPEC-001), en cualquier transición sobre un artefacto cuyo historial tuviera
  una entrada así. Ahora el parser respeta las comillas dobles (con `\"` y `\\`) y
  simples (con `''`) dentro de un objeto inline, y la serialización entrecomilla solo
  los valores que lo necesitan; el resto se escribe tal cual, como antes.
  **No hace falta hacer nada para actualizar.** Las líneas que el defecto ya rompió no
  se reparan solas: arréglalas a mano una vez. Una `nota` entrecomillada sin caracteres
  especiales (`nota: "simple"`) se reescribirá sin comillas en la siguiente transición;
  el valor es el mismo.

- **Despacho real de subagentes en Google Antigravity con contexto aislado** (SPEC-023,
  EPIC-FIX, ADR-014). Resuelve el defecto arquitectónico por el cual los roles pesados
  (`sdd-arquitecto`, `sdd-implementador`, `sdd-verificador`, `sdd-documentalista`) se
  autoejecutaban en el hilo principal de conversación en Antigravity. Se adopta el despacho
  nativo con `invoke_subagent` (`TypeName: "self"`), se suprime el directorio fantasma
  `adapters/antigravity/agents/`, se adaptan las skills de roles pesados para delegar
  formalmente a subagentes aislados y se generaliza la prosa de delegación en
  `core/roles/es/sdd-orquestador.md`.

- **Los roles no escriben en la configuración de git del repositorio real** (SPEC-036,
  EPIC-FIX). Un rol que ejecutaba pruebas con repos git temporales podía escribir la
  identidad de git (`user.name`, `user.email`) en el `.git/config` del repositorio real,
  el que comparten todos los worktrees: bastaba un `cd` fallido para que el
  `git config` cayera allí, y cualquier commit de cualquier sesión saldría firmado con
  esa identidad. Pasaba desde siempre, porque los roles no lo decían. Ahora la regla
  está en los roles del implementador, del verificador y del orquestador: la identidad
  de un commit de prueba va en el propio comando (`git -c user.name=… commit`), nunca
  se escribe con `git config` en el repositorio real ni en la configuración global o de
  sistema, la escritura en un repo temporal nombra el repo y el ámbito, y si pasa, el
  rol lo deshace y lo dice. `npm run check` lo vigila. No hay nada que hacer en el
  proyecto: basta con actualizar el plugin.

## [0.5.0] — 2026-07-28

### Añadido

- **El artefacto se puede instalar sin clonar el repo ni construir** (SPEC-016,
  EPIC-004, ADR-010). El build de los tres adaptadores se publica en una rama
  **huérfana `release`** de este mismo repo —100% generada, un commit por
  publicación, sin force-push— con tag `v<version>` y Release con notas. Un solo
  ref sirve a los tres harnesses: Claude Code lo consume como marketplace git
  nativo (`marketplace add <url>#<ref>`, el `#ref` es **obligatorio**) y Kimi y
  opencode lo obtienen por git plano (`--depth 1 --single-branch --branch v<X>`)
  y copian el árbol a su destino nativo.
- **`tools/publica.mjs`**: ensambla el árbol publicable (modo `--dry-run`) y lo
  comitea sobre un **worktree aparte** con su tag (modo `--local`). No empuja: el
  último paso —`git push` de rama y tag, y el Release— lo ejecuta una persona,
  porque un tag publicado no se re-publica. El commit de publicación pasa el
  pre-commit **sin `--no-verify` ni `SDD_SKIP_GATE=1`**.
- **Trazabilidad de lo instalado** (semilla de "¿qué versión tengo?"): cada árbol
  construido lleva un **`PROVENANCE.json`** con `version`, `commit` de fuente,
  `harness`, `fecha` UTC y `sucio`, y viaja dentro del artefacto hasta la cache
  del harness instalado. La `fecha` es la del commit de fuente, no la hora de
  build, para no romper el determinismo.
- **Check `version-unica`**, cableado en `npm run check`: `package.json.version`
  es la única fuente de versión; falla si un manifiesto del árbol fuente diverge
  o si la entrada del marketplace declara `version`.

### Cambiado

- **CI ignora la rama `release` en el evento `push`** (`branches-ignore`), y solo
  eso: la rama publicada no contiene fuente y un run sobre ella solo podría
  fallar. `pull_request` **no** se filtra, así que un PR que intentara mezclar
  `release` sigue corriendo la suite completa y falla. Efecto colateral aceptado
  y argumentado en ADR-010 §8: los pushes de **tag** dejan de disparar CI, sin
  pérdida de cobertura (todo commit de fuente ya pasó por CI en su rama y su PR).
- El `marketplace.json` de la raíz declara `description`, para que el catálogo
  publicado pase `claude plugin validate` sin warnings.

## [Sin publicar] — 0.4.0

### Corregido

- **`protege-verdad`: cierre del hueco de cobertura del prefijo de plugin en el
  adaptador kimi-code** (SPEC-012, EPIC-FIX). El gate `protege-verdad` (RN-08:
  los documentos de verdad tienen dueño único) denegaba al **dueño legítimo**
  (arquitecto/PO) cuando su identidad de rol llegaba **prefijada por el harness**
  (p. ej. `tremen-sdd:sdd-arquitecto`), porque se comparaba el `agent_type` crudo
  contra la lista de dueños. La reparación de fondo —normalizar la identidad
  quitando el prefijo con la semántica `lastIndexOf(':')`— ya estaba en la fuente
  0.4.0 desde el commit `7323a1f` (`normalizaRol()` en claude-code y `sinPrefijo()`
  en kimi-code). Este cambio **añade la cobertura de test que faltaba** en
  `adapters/kimi-code/tests/protege-verdad.test.mjs` para la forma prefijada
  (dueño prefijado → permite; no-dueño prefijado → deniega), en paridad con los
  casos CA-8 ya existentes de claude-code. No se modifica el comportamiento del
  gate: solo se fija la regresión. El adaptador opencode no compara identidad de
  rol y no aplica (delega en git/CI L2/L3, ADR-007 [H3]).
- La política sobre qué prefijos se aceptan al normalizar queda registrada en
  **ADR-008** (aceptar cualquier prefijo, `lastIndexOf(':')`).

### Notas

- El mismo fix de fondo (`7323a1f`) se **backporta** a la línea publicada 0.3.x
  como **0.3.1** (rama de mantenimiento sobre el layout antiguo de un solo
  adaptador), para desbloquear a quienes hoy corren el plugin publicado 0.3.0.
  Consulta la entrada de 0.3.1 para el detalle del síntoma y la vía de
  actualización.
