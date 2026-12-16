---
id: SPEC-041
tipo: spec
epica: EPIC-FIX
estado: hecho
aprobada-por: Alberto Fojo
historial:
  - {estado: borrador, fecha: 2026-12-15, por: sdd-arquitecto}
  - {estado: aprobada, fecha: 2026-12-16, por: Alberto Fojo}
  - {estado: en-progreso, fecha: 2026-12-16, por: sdd-implementador}
  - {estado: en-revision, fecha: 2026-12-16, por: sdd-implementador}
  - {estado: hecho, fecha: 2026-12-16, por: sdd-verificador}
---
# SPEC-041 — El adaptador de Antigravity viaja en el artefacto publicado

## Problema

El adaptador de Google Antigravity está en `main` desde EPIC-006, pero no se publica: los
tags `v0.6.0` y `v0.6.1` llevan `claude-code/`, `kimi-code/` y `opencode/`, y no
`antigravity/`. Quien usa Antigravity tiene que clonar la fuente y construir, que es lo que
EPIC-004 quitó a los demás. El humano decidió el 2026-12-15 que entre en la versión
siguiente a 0.6.1 (`docs/roadmap.md`, «Publicar 0.6.0»).

Es un fix porque hay tres defectos observados:

1. **La publicación se deja un adaptador sin avisar.** `HARNESSES`, en
   `tools/publica.mjs:33`, es una lista de tres escrita a mano. Ningún test la compara con
   `adapters/`, y la guía «Añadir un harness» de `docs/arquitectura.md` no menciona
   `publica.mjs` entre lo que hay que tocar.
2. **La versión del manifiesto está desfasada y nadie lo detecta.**
   `adapters/antigravity/plugin.json` dice 0.5.0 y `package.json`, 0.6.1.
   `tools/checks/version-unica.mjs:28` solo busca `.claude-plugin/plugin.json`, y el de
   Antigravity está en la raíz del adaptador. El artefacto construido sí sale bien, porque
   el build reescribe la versión (`tools/build-adapter.mjs:88-91`).
3. **La documentación dice cosas falsas.** `docs/arquitectura.md:147-148` afirma que la rama
   publicada contiene `antigravity/`. `README.md:52-55` afirma que la distribución no está
   resuelta, cuando hay versiones publicadas desde `v0.5.0`.

El build, CI y la procedencia ya cubren Antigravity y no hay que tocarlos: `build:all` lo
construye, `npm test` y `npm run check` lo ejercen en CI, y `dist/antigravity/` lleva su
`PROVENANCE.json`.

## Usuarios / roles afectados

- **Quien usa Antigravity**: instala desde el tag publicado, sin clonar la fuente ni
  construir.
- **Quien publica una versión**: usa el mismo procedimiento. Al cortar la versión sube
  también `adapters/antigravity/plugin.json`; si se olvida, `npm run check` falla.
- **Quien añada un quinto adaptador**: un test en rojo le dice que falta publicarlo.
- **sdd-implementador**: trabaja en `tools/`, `adapters/antigravity/plugin.json`,
  `README.md`, `docs/arquitectura.md` y `CHANGELOG.md`. No toca `core/`.

## Criterios de aceptación

Convenciones:
- «Los cuatro» son `claude-code`, `kimi-code`, `opencode` y `antigravity`.
- Los casos con fixture usan directorios temporales, no el árbol real.

### CA-1 — El árbol publicado lleva los cuatro adaptadores
- **Given**: `dist/` construido con `npm run build:all` y `tools/publica.mjs` tras el cambio.
- **When**: se ejecuta `node tools/publica.mjs --dry-run --out <dir>` y la suite
  `tools/tests/publica.test.mjs`.
- **Then**:
  1. La raíz de `<dir>` contiene exactamente `.claude-plugin`, `PROVENANCE.json`,
     `README.md` y los cuatro. Un test lo comprueba con la lista escrita en el propio test,
     no importada de `publica.mjs`.
  2. `<dir>/PROVENANCE.json` lista los cuatro en `harnesses`, y
     `<dir>/antigravity/PROVENANCE.json` lleva `harness: antigravity` con la misma `version`
     y el mismo `commit` que el de la raíz.
  3. `<dir>/antigravity/` es byte-idéntico a `dist/antigravity/`.
  4. `verificaLayout` da error si falta `antigravity/` en la raíz, y el mensaje lo nombra.
  5. Un test compara `HARNESSES` con los directorios de `adapters/`. Si falta o sobra uno,
     falla y lo nombra (ADR-024 §2).
  6. `.claude-plugin/marketplace.json` sigue declarando un solo plugin, con `source`
     `./claude-code`.
  7. Los comentarios de `publica.mjs` ya no dicen que son tres harnesses, y citan ADR-024
     junto a ADR-010 §2.

### CA-2 — El README publicado explica cómo se instala Antigravity
- **Given**: el `README.md` que genera `readme()`.
- **When**: se ejecuta `tools/tests/publica.test.mjs`.
- **Then**, comprobado por test:
  1. La tabla «Qué hay aquí» tiene una fila para `antigravity/`.
  2. «Cómo se instala» tiene un bloque para Google Antigravity. Clona el tag de la versión
     con `--depth 1 --single-branch --branch v<version>`, crea el directorio de destino y
     copia en él `<tmp>/antigravity/.`.
  3. El bloque da los dos destinos de ADR-013 §1: `<proyecto>/.agents/plugins/tremen-sdd/` y
     `~/.gemini/config/plugins/tremen-sdd/`.
  4. El bloque no pide `npm install` ni `npm run build`.
  5. El bloque dice el límite conocido de los hooks: el árbol los declara en
     `hooks/hooks.json`, la documentación de Antigravity consultada el 2026-12-15 los carga
     de `hooks.json` en la raíz del plugin, y no está comprobado que bloqueen ediciones una
     vez instalados (ver Decisiones del gate, 1).
  6. Las instrucciones de Claude Code, Kimi Code y opencode no cambian.

### CA-3 — La versión de todo `plugin.json` sale de `package.json`
- **Given**: `adapters/antigravity/plugin.json` y `tools/checks/version-unica.mjs` tras el
  cambio.
- **When**: se ejecutan `npm run check` y `tools/tests/version-unica.test.mjs`.
- **Then**:
  1. `adapters/antigravity/plugin.json` declara la misma `version` que `package.json`.
  2. El check recorre `adapters/` y mira, en cada adaptador,
     `.claude-plugin/plugin.json` y `plugin.json`. No nombra ningún harness (ADR-011 §1).
  3. Sobre el repo real encuentra exactamente
     `adapters/claude-code/.claude-plugin/plugin.json` y `adapters/antigravity/plugin.json`.
     Un test lo comprueba.
  4. Con fixtures, para un `plugin.json` en la raíz del adaptador: si su versión difiere, el
     error nombra el fichero y las dos versiones; si no declara versión o el JSON es
     inválido, hay error y nombra el fichero. Un adaptador sin ninguno de los dos ficheros
     no da error. Si tiene los dos, se comprueban los dos.
  5. El mensaje de éxito nombra los manifiestos que ha mirado (ADR-011 §6).
  6. `tools/tests/provenance.test.mjs` cubre los cuatro en CA-1a, y comprueba que
     `dist/antigravity/plugin.json` lleva la versión de `package.json`, como ya hace con el
     de Claude Code.

### CA-4 — La documentación del repo dice la verdad sobre la publicación
- **Given**: `docs/arquitectura.md` y `README.md` tras el cambio.
- **When**: el verificador los lee y los contrasta con `tools/publica.mjs`, con ADR-024 y con
  los tags.
- **Then**:
  1. «La rama de publicación `release`» de `docs/arquitectura.md` cita ADR-024 y dice que
     `antigravity/` viaja en las versiones posteriores a `v0.6.1`. La frase es cierta tanto
     al fusionar como después de publicar.
  2. La instalación de Antigravity de `docs/arquitectura.md` empieza por la vía publicada,
     con los mismos comandos que CA-2. La construcción desde la fuente queda después, como
     vía de desarrollo.
  3. La tabla «Lo que hay que tocar FUERA de `adapters/<harness>/`» tiene una fila para
     `tools/publica.mjs` (la lista de harnesses y el README generado) y cita ADR-024.
  4. El bloque de Antigravity de `README.md` da también la vía publicada, o enlaza a la de
     `docs/arquitectura.md`.
  5. `README.md` deja de decir que la distribución no está resuelta y que es trabajo de
     EPIC-001. Dice que el artefacto se publica en la rama `release` y en tags `v<version>`,
     y remite a `docs/arquitectura.md`. El texto nuevo cumple RN-13: sin «hoy», «aún no» ni
     promesas.

### CA-5 — La entrada del CHANGELOG
- **Given**: `CHANGELOG.md` tras el cambio y un test nuevo,
  `tools/tests/changelog-spec-041.test.mjs`, que localiza la entrada con
  `tools/tests/_changelog.mjs` (SPEC-039).
- **When**: se ejecuta la suite.
- **Then**:
  1. La primera sección es `## [Sin publicar] — 0.6.2`, encima de
     `## [0.6.1] — 2026-12-15`. Ningún test fija ese número, que puede cambiar al cortar la
     versión (Decisiones del gate, 3).
  2. La entrada está bajo «Añadido», con título en negrita y `(SPEC-041, EPIC-FIX, ADR-024)`.
  3. Dice que `antigravity/` viaja en el artefacto publicado; que 0.6.0 y 0.6.1 no lo llevan
     y había que construirlo; los dos destinos de instalación, y el límite de los hooks de
     CA-2.5. El test comprueba cada uno de estos puntos.
  4. Dice qué hacer al actualizar: quien lo construyó desde la fuente puede sustituir su copia
     por la publicada; los demás harnesses no tienen que tocar nada.
  5. Las secciones de 0.6.1 y anteriores no cambian. Lo que dice la de 0.6.0 sobre
     Antigravity era cierto en esa versión.

### CA-6 — Sin regresión
- **Given**: el árbol tras el cambio.
- **When**: se ejecutan `npm test`, `npm run check` y `node core/scripts/valida.mjs`.
- **Then**:
  1. Los tres terminan en verde.
  2. El diff no toca `core/`, `.github/`, ni nada de `adapters/` salvo
     `adapters/antigravity/plugin.json`, del que solo cambia `version`. `package.json` no
     cambia: la versión se sube al cortarla, como en 0.6.0 y 0.6.1.
  3. Los tests de CA-6a de SPEC-016 (`publica.test.mjs`) pasan sin modificarse: publicar el
     árbol nuevo tampoco activa los gates del repo (ADR-010 §9).

### CA-7 [manual] — El CLI de Antigravity acepta el árbol que se va a publicar
- `ejecuta`: verificador
- `bloquea-hecho`: no
- `precondiciones`: el CLI `agy` está instalado en la máquina
- `comprobacion`: `agy plugin validate` sobre el `antigravity/` del dry-run termina con código 0 y cuenta 7 skills

- **Given**: el árbol de CA-1, copiado a un directorio temporal.
- **When**: se ejecuta `agy plugin validate <copia>/antigravity`.
- **Then**: termina con código 0 y cuenta 7 skills. La fila de evidencia anota la versión de
  `agy` y lo que dice de `hooks` y de `commands`, sin que eso decida el CA.

### CA-8 [manual] — El tag publicado lleva `antigravity/`
- `ejecuta`: orquestador
- `bloquea-hecho`: no
- `cuando`: tras-merge
- `comprobacion`: el tag de la primera versión publicada con esta spec, leído del remoto, tiene `antigravity/` en la raíz, y su `PROVENANCE.json` y su `plugin.json` llevan la versión del tag

- **Given**: una persona ha publicado la primera versión que contiene esta spec. Se puede
  observar en cuanto el tag está en el remoto.
- **When**: se clona el tag en un directorio temporal, con el comando del README publicado.
- **Then**: la raíz contiene los cuatro árboles; `antigravity/PROVENANCE.json` y
  `antigravity/plugin.json` llevan la versión del tag, y el `commit` coincide con el del
  `PROVENANCE.json` de la raíz.

### CA-9 [manual] — Instalar desde el tag deja las skills disponibles
- `ejecuta`: humano
- `bloquea-hecho`: no
- `cuando`: tras-merge
- `depende-de`: CA-8
- `precondiciones`: un proyecto de prueba sin otra copia de tremen-sdd, ni en el proyecto ni en `~/.gemini/config/plugins/`
- `comprobacion`: Antigravity muestra el plugin tremen-sdd con las 7 skills `sdd-*` en el proyecto de prueba

- **Given**: el tag de CA-8 y el proyecto de prueba.
- **When**: se siguen las instrucciones del README publicado para el destino de proyecto y se
  abre el proyecto en Antigravity.
- **Then**: el plugin aparece con las 7 skills `sdd-*`. La evidencia anota la superficie
  (App, IDE o CLI) y su versión.

## Entidades y reglas afectadas

- **ADR-024** (aprobado en el gate de esta spec): un árbol por adaptador, la lista
  con su test, el consumo desde Antigravity y la versión de todo `plugin.json`. Sustituye
  parcialmente **ADR-010** (§2, §4 y §6).
- **ADR-010** §3 y §9: el procedimiento de publicación y la ausencia de válvulas no cambian.
- **ADR-011** §1 y §6: el check de versión autodescubre y dice a quién ha mirado.
- **ADR-013** §1: destinos de instalación. **ADR-014**: el árbol no lleva `agents/`.
- **ADR-020** y **ADR-023**: modelo de los CA-7, CA-8 y CA-9.
- **RN-04** (ADR-010 no se edita), **RN-05** (lo publicado es generado), **RN-13** (texto
  nuevo de `README.md`).
- **EPIC-FIX** CE-FIX-2: el CHANGELOG dice qué pasaba, desde cuándo y cómo se actualiza.

## Fuera de alcance

- **Publicar la versión**, subir `package.json` y renombrar la sección del CHANGELOG. Lo hace
  una persona al cortarla.
- **Cambiar los hooks, las skills o los comandos de Antigravity.** Los hooks y los comandos
  van en otra spec de EPIC-FIX (Decisiones del gate, 1).
- **El resto de EPIC-004**: publicar desde CI, los procedimientos de los demás harnesses y su
  ciclo de actualización.
- **Instalar con `agy plugin install`.** Está documentado, pero no se ha comprobado cómo deja
  las rutas relativas de los comandos (`../core/…`). El README da la copia a mano.
- **`docs/roadmap.md`**: la nota de «Publicar 0.6.0» la actualiza sdd-producto al cerrar.
- **Los demás hallazgos de las notas.**

## Notas para el gate humano

### Hallazgo que afecta a esta decisión: los hooks de Antigravity

La documentación oficial de Antigravity, consultada el 2026-12-15, no coincide con el
adaptador en tres puntos:

| | El adaptador | La documentación |
|---|---|---|
| Dónde están los hooks | `hooks/hooks.json` | `hooks.json` en la raíz del plugin; `hooks/hooks.json` y `commands/` están entre los ficheros que Antigravity no carga |
| Qué herramientas interceptan | `write_to_file`, `replace_file_content`, `multi_replace_file_content` | `write_file` y `edit_file`; `write_to_file` y `replace_file_content` son nombres retirados que no se traducen |
| De dónde sale la ruta del fichero | `TargetFile`, `AbsolutePath`, `file_path` o `path` | `Path` |

Fuentes: <https://antigravity.google/docs/build-plugins> («Directory structure», «Warnings in
multi-tool repositories») y <https://antigravity.google/docs/hooks> («Schema and file
format», «Supported tools»).

Si la documentación describe la versión que se usa, `require-spec` y `protege-verdad` no
bloquean nada en Antigravity, y `/sdd-init` y `/sdd-tablero` pueden no aparecer. No está
comprobado en una sesión real. La única prueba hecha es `agy plugin validate` con `agy` 1.0.3
sobre `dist/antigravity/` de la 0.6.0: código 0, 7 skills, 2 comandos convertidos en skills y
5 elementos en hooks. La documentación de hooks describe campos de versiones posteriores
del CLI (1.5.22), así que el resultado puede ser otro con una versión actual.

No es un fallo de la publicación, y arreglarlo cambia los hooks, que están fuera de esta
spec. Pero publicar lleva ese árbol a quien hoy no lo tiene.

### Decisiones del gate

Alberto Fojo respondió el 2026-12-16. No quedan preguntas abiertas.

1. **Los hooks van en otra spec.** SPEC-041 se aprueba como está. Los hooks y los comandos de
   Antigravity tendrán su propia spec en EPIC-FIX, que entra en la misma versión, antes del
   tag. Esa spec retira el aviso de CA-2.5 al cerrarse.
2. **La versión de `plugin.json` se alinea con `package.json`** y el check la vigila (CA-3).
3. **La versión siguiente es, de momento, la 0.6.2.** CA-5.1 abre la sección del CHANGELOG
   con ese número, que puede cambiar al cortar la versión.
4. **ADR-024 se aprueba con la spec.**
5. **CA-7 es recomendable y no bloquea.** Lleva `bloquea-hecho: no`. La intención es
   ejecutarlo antes del merge; la máquina del repo tiene `agy` 1.0.3.
6. **Todavía no se publica**: la versión siguiente llevará más cambios. CA-8 y CA-9 quedan
   como pasos tras publicar, sin fecha.

### CA que no bloquean el cierre

La spec puede llegar a `hecho` sin los tres CA manuales. El que siga pendiente queda como paso
abierto en el tablero (ADR-023 §1), con su casilla en el ledger.

CA-7 se puede observar antes del merge. Si se queda pendiente, su evidencia entra después por
la ronda tardía (ADR-023 §3). CA-8 y CA-9 solo se pueden observar cuando se publique la
versión.

### Otros hallazgos, sin tratar aquí

- `docs/arquitectura.md:373` y `:487-488` afirman que los hooks de Antigravity deniegan y que
  los comandos se descubren solos. Dependen del hallazgo de los hooks y van con su spec.
- `site/index.html:177` da `claude plugin marketplace add tremen-dev/tremen-sdd`, sin `#ref`.
  ADR-010 §6 dice que esa forma falla, porque apunta a `main`.
- `docs/fundacion/contexto.md:85` mantiene como abierto «Distribución para usuarios finales
  sin resolver». Su cierre está asignado a EPIC-004.
- El tag `v0.5.1` apunta al árbol de fuentes, no al artefacto.
- `docs/arquitectura.md` sigue hablando de tres adaptadores en pasajes ajenos a la
  publicación (por ejemplo, `:119` y `:360`), y los tests de SPEC-017 en `check.test.mjs` y
  `layout.test.mjs` solo nombran tres.
