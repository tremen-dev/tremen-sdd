# Changelog

Todas las novedades relevantes de este proyecto se documentan aquí.

El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/)
y el proyecto se adhiere a [Versionado Semántico](https://semver.org/lang/es/).

## [Sin publicar] — 0.5.1

### Añadido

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

### Cambiado

- **Un `.sdd.json` con un campo mal tipado cierra los gates** (SPEC-029, EPIC-FIX,
  ADR-019). **A partir de 0.5.1**, el lector de `.sdd.json` aplica un esquema mínimo, y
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

## [Sin publicar] — 0.5.0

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
