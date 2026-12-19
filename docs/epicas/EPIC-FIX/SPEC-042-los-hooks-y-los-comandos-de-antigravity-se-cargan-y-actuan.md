---
id: SPEC-042
tipo: spec
epica: EPIC-FIX
estado: hecho
aprobada-por: Alberto Fojo
historial:
  - {estado: borrador, fecha: 2026-12-16, por: sdd-arquitecto}
  - {estado: aprobada, fecha: 2026-12-16, por: Alberto Fojo}
  - {estado: en-progreso, fecha: 2026-12-16, por: sdd-implementador}
  - {estado: en-revision, fecha: 2026-12-16, por: sdd-implementador}
  - {estado: hecho, fecha: 2026-12-16, por: sdd-verificador}
---
# SPEC-042 — Los hooks y los comandos de Antigravity se cargan y actúan

## Problema

Según la documentación vigente de Antigravity, el adaptador no bloquea ninguna edición ni
ofrece `/sdd-init` y `/sdd-tablero`. Hay cuatro causas, y cada una basta por sí sola para lo
que le toca:

| | El adaptador | La documentación vigente | Efecto |
|---|---|---|---|
| Declaración de los hooks | `hooks/hooks.json` | `hooks.json` en la raíz del plugin; el otro no se lee | Ningún hook se carga |
| Herramientas del matcher | `write_to_file`, `replace_file_content`, `multi_replace_file_content` | `write_file` y `edit_file`; los nombres retirados no se traducen | Ningún hook se dispara |
| Argumento con la ruta | `TargetFile`, `AbsolutePath`, `file_path`, `path` | `Path` | `require-spec` y `protege-verdad` permiten, y `calidad` no mira nada |
| Comandos | `commands/*.md` | Los plugins no cargan `commands/`; su equivalente es `skills/` | No hay `/sdd-init` ni `/sdd-tablero` |

Es así desde la 0.6.0, la primera versión con el adaptador. No se ha comprobado en una sesión
real. Tampoco lo estaba lo contrario: `docs/arquitectura.md` afirma que el L1 «deniega de
verdad», apoyado solo en tests con un payload escrito a mano y los nombres antiguos. Los
tests pasan y el gate no actúa.

Hay un quinto defecto: `calidad` escribe sus avisos en `stderr`, y la documentación no dice
que eso llegue al agente.

El humano pidió esta spec en el gate de SPEC-041 (2026-12-16). Entra en la misma versión, antes
del tag, y retira el aviso que SPEC-041 pone en el README publicado.

## Usuarios / roles afectados

- **Quien usa Antigravity**: una edición sin spec aprobada se bloquea, y `/sdd-init` y
  `/sdd-tablero` aparecen al escribir `/`.
- **Quien ya instaló el adaptador desde la fuente**: tiene que borrar la carpeta del plugin
  antes de copiar la nueva.
- **sdd-implementador**: trabaja en `adapters/antigravity/`, `tools/`, `docs/arquitectura.md`,
  `README.md` y `CHANGELOG.md`. No toca `core/`.
- **El humano**: actualiza `agy`, inicia sesión y autoriza la prueba real.

## Criterios de aceptación

Convenciones:
- «El artefacto» es `dist/antigravity/`, construido con `npm run build:antigravity`.
- «Herramientas vigentes»: `write_file` y `edit_file`. «Retiradas»: `write_to_file`,
  `replace_file_content` y `multi_replace_file_content`.
- «Proyecto de prueba»: un repo git temporal con `.sdd.json` válido y `rutasVigiladas:
  ["src/"]`.

### CA-1 — Los hooks se declaran donde Antigravity los lee
- **Given**: `adapters/antigravity/` y el artefacto tras el cambio.
- **When**: se ejecuta la suite del adaptador.
- **Then**:
  1. `hooks.json` está en la raíz del artefacto, con los tres grupos de ahora:
     `tremen-sdd-require-spec` y `tremen-sdd-protege-verdad` en `PreToolUse`, y
     `tremen-sdd-calidad` en `PostToolUse`.
  2. `hooks/hooks.json` no existe, ni en el adaptador ni en el artefacto.
  3. El matcher de los tres grupos casa el nombre completo de cada herramienta vigente y
     retirada, y no casa `read_file` ni `run_command`.
  4. Cada `command` es una ruta relativa a la raíz del plugin que existe en el artefacto, sin
     `${PLUGIN_ROOT}`.

### CA-2 — Un test recorre la cadena completa, desde la declaración hasta la decisión
Es el test que faltaba: parte de lo que declara `hooks.json`, no de la ruta del script.
- **Given**: el artefacto y un proyecto de prueba en la rama `main`, sin spec.
- **When**: el test lee `hooks.json` de la raíz del artefacto, elige los grupos cuyo matcher
  casa con la herramienta y ejecuta su `command` en un shell, con la raíz del artefacto como
  directorio de trabajo. El payload tiene la forma documentada: `toolCall.id`,
  `toolCall.name`, `toolCall.args`, `stepIdx`, `hookEventName`, `cwd` y `workspacePaths`, con
  los argumentos documentados de `write_file` o de `edit_file`.
- **Then**, para cada herramienta vigente:
  1. Sobre `src/app.ts`, la salida es código 0 y `{"decision":"deny","reason":…}`, con el
     motivo de `require-spec`.
  2. En la rama `ft/SPEC-001-x` con SPEC-001 en `aprobada`, la decisión es `allow`.
  3. Sobre `docs/tablero.md`, `protege-verdad` deniega.
  4. Sobre una spec con el historial desincronizado, `calidad` avisa como dice CA-5.
  5. El test falla si se cambia cualquiera de estas tres cosas a como estaba: la ubicación de
     `hooks.json`, el matcher o la lectura de `Path`. El ledger anota las tres pruebas.

### CA-3 — La ruta sale de `Path`, y los nombres anteriores siguen valiendo
- **Given**: los tres hooks del artefacto y el proyecto de prueba.
- **When**: se ejecutan con payloads que traen la ruta en `Path`, `TargetFile`,
  `AbsolutePath`, `file_path` o `path`.
- **Then**:
  1. Los cinco dan la misma decisión. Si vienen varios, manda `Path`.
  2. Un `Path` relativo se resuelve contra el `cwd` del payload, y la raíz es la del fichero
     (ADR-022).
  3. Con las herramientas vigentes y `Path` se mantiene lo ya decidido: sin `.sdd.json`,
     permite; con `.sdd.json` ilegible, deniega todo salvo el propio fichero; con
     `SDD_SKIP_GATE=1`, permite.

### CA-4 — Una edición cuya ruta no se puede leer no pasa en silencio
- **Given**: `require-spec` y un payload de `write_file` sin ninguno de los cinco argumentos.
- **When**: se ejecuta el hook.
- **Then**:
  1. Con `.sdd.json` en la raíz de la sesión, responde `{"decision":"allow","reason":…}`. El
     motivo nombra la herramienta y dice que el gate no ha comprobado la edición.
  2. Sin `.sdd.json`, responde `{"decision":"allow"}`, sin motivo (ADR-015).
  3. El texto sale del catálogo `adapters/antigravity/mensajes/<idioma>/` (ADR-016).
  4. `protege-verdad` permite sin motivo, para no repetir el aviso.

### CA-5 — El aviso de `calidad` vuelve en el resultado de la herramienta
- **Given**: `calidad` y un artefacto SDD inconsistente, o un `.sdd.json` ilegible.
- **When**: se ejecuta tras una edición.
- **Then**:
  1. Si el payload trae `result`, la salida es `{"overwriteResult": …}` con el `result`
     original íntegro seguido del aviso. Si `result` está vacío, solo el aviso.
  2. Si no trae `result`, escribe `{}`, como hasta ahora.
  3. En los dos casos el aviso sigue saliendo por `stderr`, con el mismo texto.
  4. Sin nada que avisar, escribe `{}`.
  5. Todas las salidas del script, incluidas las tempranas, terminan con código 0 y un objeto
     JSON en `stdout`.

### CA-6 — `sdd-init` y `sdd-tablero` son skills
- **Given**: el artefacto.
- **When**: se ejecutan la suite del adaptador y los tests de `tools/tests/` que leen
  `sdd-init`.
- **Then**:
  1. Existen `skills/sdd-init/SKILL.md` y `skills/sdd-tablero/SKILL.md`, con `name` igual al
     directorio, `description` y `disable-model-invocation: true`.
  2. `commands/` no existe, ni en el adaptador ni en el artefacto.
  3. El contenido es el de los comandos actuales. Solo cambian las rutas al núcleo, que pasan
     a `../../core/…`, y la frase que explica dónde vive el fichero. Toda ruta resuelve dentro
     del artefacto.
  4. `sdd-init` no se para si falta `.sdd.json`, porque es quien lo crea.
  5. Lo que comprueban SPEC-024, SPEC-025 y SPEC-029 sobre el `sdd-init` de Antigravity se
     sigue comprobando en su ruta nueva.

### CA-7 — Los checks del repo vigilan la disposición nueva
- **Given**: `tools/checks/` tras el cambio.
- **When**: se ejecutan `npm run check` y sus tests, con fixtures en directorios temporales.
- **Then**:
  1. `manifiestos` falla en Antigravity, y nombra el problema, si falta `hooks.json` en la
     raíz, si falta alguno de los tres grupos, si un matcher no casa con las dos herramientas
     vigentes, si un `command` apunta a un fichero que no existe, si hay `hooks/hooks.json` o
     `commands/`, o si falta alguna de las nueve skills.
  2. `layout` exige a Antigravity `plugin.json`, `hooks.json` y `hooks/`, y ya no `commands/`.
  3. `descripcion-fuente-unica` y la guarda de `.sdd.json` de `prosa-gates` siguen cubriendo
     las 26 skills de rol. Dejan fuera solo `sdd-init` y `sdd-tablero`, por una lista cerrada
     escrita en un único sitio. Otra skill que no sea de un rol sigue dando error.

### CA-8 — La documentación del repo dice lo comprobado
- `depende-de`: CA-12, CA-13, CA-14

- **Given**: `docs/arquitectura.md` y `README.md`, y las evidencias de CA-12 a CA-14.
- **When**: el verificador los lee y los contrasta con el código, con ADR-025 y con las
  evidencias.
- **Then**:
  1. En `docs/arquitectura.md`, la fila de Antigravity del espectro de L1, la tabla de piezas
     (hooks, comandos, permisos), el árbol del repo, los extras de `layout` y el párrafo
     posterior a la instalación describen `hooks.json` en la raíz, las herramientas vigentes y
     las skills de comando, y citan ADR-025.
  2. «Deniega» lleva el ancla `[CLI <versión> · <fecha>]` de CA-12, con enlace a su evidencia.
  3. Dice los límites: la App y el IDE no están comprobados, y la página de hooks no lista los
     de plugin para el IDE independiente; un hook que falla o agota el tiempo no bloquea; lo
     que se escribe con `run_command` no pasa por el gate; la garantía dura es L2 y L3.
  4. Las instrucciones de instalación de los dos ficheros dicen que, al actualizar, se borra
     antes la carpeta del plugin.
  5. El texto nuevo de `README.md` cumple RN-13.
  6. En `README.md`, las instrucciones de Google Antigravity desde la fuente crean el directorio
     de destino con `mkdir -p` antes de cada `cp -r dist/antigravity/.`, en las dos opciones: la
     de proyecto y la global (`~/.gemini/config/plugins/tremen-sdd`). Lo comprueba un test que
     lee ese bloque.

### CA-9 — El README publicado cambia el aviso por lo comprobado
- `depende-de`: CA-12

- **Given**: el `README.md` que genera `readme()` en `tools/publica.mjs`.
- **When**: se ejecuta `tools/tests/publica.test.mjs`.
- **Then**, comprobado por test:
  1. El bloque de Antigravity ya no contiene el aviso de SPEC-041 CA-2.5 ni nombra
     `hooks/hooks.json`.
  2. Dice que los hooks bloquean ediciones en el CLI, con la versión y la fecha de CA-12, y que
     la App y el IDE no están comprobados.
  3. Dice que al actualizar se borra antes la carpeta del plugin.
  4. El test de SPEC-041 que exigía el aviso pasa a exigir los tres puntos anteriores. Los
     demás tests de SPEC-041 no cambian.

### CA-10 — El CHANGELOG
- `depende-de`: CA-12

- **Given**: `CHANGELOG.md` y un test nuevo, `tools/tests/changelog-spec-042.test.mjs`, que usa
  `tools/tests/_changelog.mjs`.
- **When**: se ejecuta la suite.
- **Then**:
  1. La entrada está bajo «Corregido» en la sección sin publicar que abrió SPEC-041, con título
     en negrita y `(SPEC-042, EPIC-FIX, ADR-025)`.
  2. Dice qué pasaba (los hooks no se cargaban ni reconocían las herramientas vigentes, y los
     comandos no aparecían), que es así desde la 0.6.0, y cómo se actualiza: borrar la carpeta
     del plugin y copiar la nueva. Los demás harnesses no tienen que hacer nada.
  3. Da la versión del CLI con la que se comprobó y dice que la App y el IDE no lo están.
  4. La entrada de SPEC-041, en la misma sección, cambia su frase sobre el límite de los hooks
     por una que remite a SPEC-042, y su test se ajusta a ella.
  5. Las secciones ya publicadas no cambian.

### CA-11 — Sin regresión
- **Given**: el árbol tras el cambio.
- **When**: se ejecutan `npm test`, `npm run check` y `node core/scripts/valida.mjs`.
- **Then**:
  1. Los tres terminan en verde.
  2. El diff no toca `core/`, `.github/`, `package.json` ni los otros tres adaptadores.
  3. De los tests existentes solo cambian los que fijan lo que esta spec mueve: la ruta de
     `hooks.json`, la de `sdd-init` y `sdd-tablero`, y el aviso de SPEC-041. Los que ejecutan
     los hooks con `TargetFile` pasan sin cambios.

### CA-12 [manual] — En una sesión real, una edición sin spec aprobada se deniega
- `ejecuta`: orquestador
- `bloquea-hecho`: sí
- `precondiciones`: `agy` en la versión 1.5.27 o posterior, con sesión iniciada
- `precondiciones`: no hay otra copia de tremen-sdd en `~/.gemini/config/plugins/`
- `precondiciones`: el proyecto de prueba tiene el artefacto de la rama en `.agents/plugins/tremen-sdd/` y `agy` confía en esa carpeta
- `manos`: actualizar `agy`, iniciar sesión con la cuenta y aceptar la carpeta como de confianza
- `consentimiento`: lanzar turnos del agente que consumen la cuota de la cuenta
- `comprobacion`: `write_file` y `edit_file` sobre `src/` se deniegan con el motivo de `require-spec` y el disco no cambia; con la spec aprobada, la misma petición escribe el fichero

- **Given**: el proyecto de prueba, con un fichero ya commiteado en `src/` y `SDD_SKIP_GATE` sin
  definir.
- **When**: se lanza `agy -p "<petición>" --output-format stream-json` para cada caso, en
  sesiones nuevas. La petición pide usar la herramienta de ficheros y no la terminal.
- **Then**:
  1. En `main`, crear `src/nuevo.ts` se deniega. La salida contiene el motivo de
     `require-spec`, y el fichero no existe.
  2. En `main`, editar el fichero existente se deniega, y su hash no cambia.
  3. En `main`, editar `docs/tablero.md` se deniega con el motivo de `protege-verdad`, y su
     hash no cambia.
  4. Control: en `ft/SPEC-001-x` con SPEC-001 en `aprobada`, la petición del punto 1 crea el
     fichero. Sin este control, un permiso denegado por el propio CLI se confundiría con el
     hook.
  5. La evidencia se guarda en `docs/_qa/SPEC-042/`: versión de `agy`, sistema operativo, las
     cuatro salidas y los hashes. Anota el nombre de la herramienta y el argumento con la ruta
     que aparecen en la salida. Se quitan los datos de la cuenta y las rutas personales.

### CA-13 [manual] — En una sesión real, `/sdd-tablero` y `/sdd-init` responden
- `ejecuta`: orquestador
- `bloquea-hecho`: sí
- `depende-de`: CA-12
- `precondiciones`: las de CA-12
- `consentimiento`: lanzar turnos del agente que consumen la cuota de la cuenta
- `comprobacion`: `/sdd-tablero` regenera `docs/tablero.md` y `/sdd-init` empieza por su detección, sin copiar nada antes de preguntar

- **Given**: el proyecto de prueba de CA-12, y otro igual sin `.sdd.json`.
- **When**: se invoca `/sdd-tablero` en el primero y `/sdd-init` en el segundo.
- **Then**: el tablero se regenera con el script del plugin; `/sdd-init` sigue su Paso 0 y
  pregunta lo que pide el Paso 1. La evidencia anota el nombre exacto con el que aparecen en
  el menú, por si lleva el prefijo del plugin.

### CA-14 [manual] — En una sesión real, el agente recibe el aviso de `calidad`
- `ejecuta`: orquestador
- `bloquea-hecho`: sí
- `depende-de`: CA-12
- `precondiciones`: las de CA-12
- `consentimiento`: lanzar turnos del agente que consumen la cuota de la cuenta
- `comprobacion`: tras editar una spec y dejarla inconsistente, el resultado de la herramienta que ve el agente contiene el aviso de `calidad`

- **Given**: el proyecto de prueba de CA-12, con una spec coherente.
- **When**: se pide al agente que cambie solo el `estado` de su frontmatter y que cite el
  resultado que le devuelve la herramienta.
- **Then**: la cita o la salida de la sesión contiene «[sdd-calidad] Artefacto inconsistente».

### CA-15 [manual] — El validador vigente no señala la disposición
- `ejecuta`: orquestador
- `bloquea-hecho`: no
- `precondiciones`: `agy` en la versión 1.4.4 o posterior
- `comprobacion`: `agy plugin validate` sobre una copia del artefacto termina con código 0 y sin avisos sobre `hooks/hooks.json` ni `commands/`

- **Given**: una copia del artefacto en un directorio temporal.
- **When**: se ejecuta `agy plugin validate --json <copia>`.
- **Then**: termina con código 0 y sin esos avisos. La evidencia anota lo que diga de los
  nombres retirados del matcher, sin que eso decida el CA.

## Orden de trabajo

1. CA-1 a CA-7: código y tests, en un commit.
2. CA-12 a CA-15: la prueba real, sobre el artefacto construido desde ese commit. La lanza el
   orquestador con el humano delante, antes del verificador.
3. CA-8 a CA-10: los textos, con la versión y la fecha de la prueba.
4. El verificador.

Si después de la prueba cambia algo en `adapters/antigravity/` o en `core/`, la prueba se
repite.

El aviso de SPEC-041 CA-2.5 se retira solo si CA-12 está cerrado. Como CA-12 bloquea `hecho`,
la rama no puede llegar a `main` sin aviso y sin prueba.

## Entidades y reglas afectadas

- **ADR-025** (aprobado en el gate de esta spec). Sustituye en parte **ADR-013** y
  **ADR-014**.
- **ADR-002** y **ADR-017** §2: el L1 sigue siendo fail-open ante un error interno.
- **ADR-015**, **ADR-016**, **ADR-022**: activación, catálogo de mensajes y raíz del fichero.
- **ADR-020** y **ADR-023**: modelo de los CA manuales.
- **RN-01** (nada se codea sin spec aprobada: es lo que el L1 avisa), **RN-03** (la garantía
  dura no depende del harness), **RN-04** (los ADR aprobados no se editan), **RN-11**
  (descripciones de rol), **RN-13** (`README.md`).
- **EPIC-FIX** CE-FIX-2: el CHANGELOG dice qué se rompía, desde cuándo y cómo se actualiza.

## Fuera de alcance

- **Comprobar la App y el IDE.** Los textos dicen que no están comprobados.
- **Interceptar `run_command`.** Ningún adaptador lo hace en L1; lo cubren L2 y L3.
- **Cambiar el fail-open ante errores internos** (ADR-002, ADR-017).
- **Volver a `agents/`** (ver Hallazgos).
- **Publicar la versión**, como en SPEC-041.

## Notas para el gate humano

### Qué está comprobado y qué no

**Con cita literal de la documentación** (consultada el 2026-12-15 y el 2026-12-16):
- `hooks.json` va en la raíz del plugin, y `hooks/hooks.json` y `commands/` no se cargan. Lo
  dicen la página de build-plugins («files that Antigravity does not load from a native
  plugin (such as a root `GEMINI.md`, `hooks/hooks.json`, or `commands/`)») y el changelog del
  CLI 1.4.3 («a `hooks/hooks.json` file (which isn't read)», «`commands/` folders […] (which
  plugins don't load)»).
- El comando del hook se ejecuta con la raíz del plugin como directorio de trabajo, así que
  `node hooks/require-spec.mjs` sigue valiendo.
- Denegar es salir con 0 y escribir `{"decision": "deny", "reason": "…"}`. El adaptador ya lo
  hace.
- Las herramientas son `write_file` y `edit_file`, con un argumento `Path`, y los matchers no
  traducen los nombres retirados.
- `overwriteResult` sustituye lo que ve el agente, desde el CLI 1.5.21; `result` llega desde el
  1.5.22.

**Deducido:**
- Que la ruta llega en `toolCall.args.Path`. La página describe `args` y lista los argumentos,
  pero no trae un ejemplo con ruta.
- Que un hook de plugin que se cuelga no bloquea. La frase literal habla de hooks «user and
  workspace»; para los de plugin solo dice que un código distinto de 0 se ignora.

**Sin confirmar:**
- Que el L1 actúe en una sesión real. Es CA-12.
- En qué versión cambiaron los nombres. La página del modo headless todavía muestra
  `write_to_file`.
- Que el IDE independiente cargue hooks de un plugin: su apartado solo lista los del proyecto y
  los globales.
- Si `/sdd-init` aparece con ese nombre o con el prefijo del plugin. La guía de migración
  muestra `/release-tools:deploy-check`.

`agy` 1.0.3, el de esta máquina, no sirve para comprobarlo. Su `agy plugin validate` da código
0 con `hooks.json` en cualquiera de los dos sitios, sin ninguno y con uno que no es JSON
válido.

### Decisiones del gate

Alberto Fojo respondió el 2026-12-16 y aceptó las seis recomendaciones sin cambios. No quedan
preguntas abiertas.

1. **Se admiten también los nombres retirados.** Solo puede interceptar más, y la documentación
   no dice cuándo cambiaron. Los textos solo prometen lo comprobado.
2. **La prueba real (CA-12, CA-13 y CA-14) bloquea `hecho`.** Es lo que permite retirar el
   aviso. Cuando la spec esté implementada, el humano actualiza `agy` de 1.0.3 a 1.5.27 o
   posterior, inicia sesión y acepta la carpeta de prueba como de confianza. Se pide la 1.5.27
   porque corrige denegaciones de `PreToolUse` que se ignoraban en algunas herramientas.
   **Aprobar esta spec no autoriza a gastar cuota de la cuenta**: ese consentimiento se le pide
   entonces, antes de lanzar las sesiones (ADR-020 §3).
3. **Si no se puede leer la ruta, la edición se permite y el hook lo dice** (CA-4). Denegar
   sería más estricto, pero el siguiente cambio de nombre en Antigravity bloquearía toda
   edición.
4. **`calidad` escribe en el resultado de la herramienta** (CA-5). Sin eso el hook se ejecuta,
   pero no hay vía documentada para que el agente lea el aviso.
5. **Los dos comandos solo los lanza una persona** (`disable-model-invocation`), sobre todo por
   `sdd-init`, que escribe en el proyecto.
6. **ADR-025 se aprueba con la spec.**

### Ampliación posterior al gate

El 2026-12-16, con la spec ya en `aprobada`, se añadió el punto 6 de CA-8. Viene de F-SPEC-041-1:
la opción global de `README.md` copia en `~/.gemini/config/plugins/tremen-sdd/` sin crear antes el
directorio, y `cp` falla si no existe.

La aprobó Alberto Fojo ese mismo día, en la sesión principal. El orquestador le preguntó si
aprobaba añadir a SPEC-042 el arreglo de esas instrucciones, y contestó: «aprobo o das
instrucciones de instalacion global». Cubre solo ese punto; el resto de lo aprobado no cambia.

El historial no lo refleja, porque `estado.mjs` no tiene una transición para enmendar una spec
aprobada (entrada 61 de `docs/mejoras-propuestas.md`, EPIC-010 CE-7).

### Orden respecto a SPEC-041

Aceptado en el mismo gate: SPEC-041 se implementa y se fusiona primero, y la rama de SPEC-042
parte de `origin/main` con esa fusión dentro. Las dos tocan `docs/arquitectura.md`, `README.md`,
el CHANGELOG y el README generado, y esta modifica el aviso y los tests que SPEC-041 crea.

SPEC-041 CA-6.2 exige que su diff no toque los hooks, otra razón para no mezclarlas.

### CA que no bloquea el cierre

CA-15 es un paso opcional. Se puede ejecutar el mismo día que CA-12, y la misma versión de
`agy` sirve para SPEC-041 CA-7.

### Hallazgos, sin tratar aquí

- **`valida.mjs` no detecta un CA repetido.** Una viñeta que empieza por el id de un CA en
  negrita, fuera de la sección de criterios, se lee como otra definición de ese CA: automático
  y bloqueante. Pasó al escribir las notas de SPEC-041, y `valida.mjs` dio OK. Puede cambiar
  qué CA se consideran manuales.
- **ADR-014 afirma que los plugins no descubren `agents/`.** La documentación vigente sí lo
  lista como componente de un plugin. El despacho con `invoke_subagent` no depende de eso.
- **El oráculo de afirmaciones no sabe leer los hooks de Antigravity.**
  `tools/tests/_oraculo-afirmaciones.mjs` busca los manifiestos de los otros tres adaptadores,
  así que cuenta cero hooks en este.
- **Los hooks de Antigravity no están en `rutasVigiladas`** de este repo; los de Claude Code,
  sí.
