---
id: SPEC-034
tipo: spec
epica: EPIC-FIX
estado: borrador
aprobada-por:
historial:
  - {estado: borrador, fecha: 2026-12-14, por: sdd-arquitecto}
---
# SPEC-034 — Los hooks resuelven la raíz desde el fichero editado, no desde el cwd de la sesión

## Problema

Los gates L1 deciden con la raíz de la **sesión**, no con la del **fichero** que se
escribe. Cada hook toma un directorio de la sesión y lo usa como raíz del proyecto:
- claude-code y kimi-code: `payload.cwd`;
- antigravity: `payload.cwd` o `workspacePaths[0]`;
- opencode: el `worktree` (o `directory`) del contexto del plugin, fijado al cargarlo.

Con esa raíz leen `.sdd.json` (`readConfig(cwd)`, sin subir directorios), calculan la
ruta relativa del fichero, preguntan la rama a git, buscan la spec y validan contra
`docs/`. Si el fichero vive en otro árbol, todo eso se evalúa en el árbol equivocado.

El caso observado está en `docs/mejoras-propuestas.md`, entrada 69 (xana-pensa,
2026-12-04): con worktrees paralelos, el hook de calidad avisó de «épica inexistente
EPIC-025» en cada escritura, porque buscaba la épica en el checkout de la sesión (otra
rama). `valida.mjs` dentro del worktree daba OK. Los agentes aprendieron a ignorar el
aviso, y con él se ignora también un aviso verdadero.

El aviso falso es lo de menos. Reproducción del 2026-12-14 contra `dist/claude-code`
(0.5.0 + `main`): repo temporal con `.sdd.json` (`rutasVigiladas: ["src/"]`) y un
worktree real en la rama `wip`; la sesión, en el checkout principal.

| Gate | Escritura en el worktree, sesión en el checkout principal | Misma escritura, sesión en el worktree |
|---|---|---|
| require-spec | `src/a.js` en la rama `wip`: **permite** | deniega («la rama 'wip' no es una rama de spec») |
| require-spec | worktree anidado en `.claude/worktrees/n` (como los crea Claude Code): **permite** | deniega |
| protege-verdad | `FOUNDATION.md` como `sdd-implementador`: **permite** | deniega |
| calidad | spec coherente cuya épica solo existe en el worktree: **exit 2, «épica inexistente»** | exit 0 |

Y con la sesión en un **subdirectorio** del propio proyecto (`src/`), require-spec
permite escribir `src/a.js` en `main`: `readConfig` no encuentra `.sdd.json` en ese
directorio y trata el proyecto como ausente (ADR-015).

Es un defecto del método, no una mejora:
- **require-spec y protege-verdad fallan abiertos** en cuanto el fichero está fuera del
  árbol de la sesión: la ruta relativa empieza por `..` o no casa con ninguna ruta
  vigilada. Viola RN-01 y RN-08 en L1. El gate no solo puede equivocarse de rama: con el
  fichero fuera, ni siquiera llega a preguntarla.
- **Deniega lo que no debe** cuando el `.sdd.json` de la sesión es ilegible: ADR-017 §2
  deniega toda escritura, también en otro worktree con una configuración válida o en un
  proyecto que no es tremen-sdd. Lo mismo en antigravity con varios workspaces: el
  fichero del segundo se juzga con el `.sdd.json` del primero.
- **calidad da falsos positivos** que enseñan a ignorar el gate, y lintea con la
  configuración del árbol de la sesión.

L2 no tiene el defecto: git ejecuta el pre-commit en la raíz del worktree que hace el
commit, y el pre-commit lee `git rev-parse --show-toplevel` desde ahí. La garantía dura
(RN-03) se sostiene. Lo que falla es L1, que avisa tarde, mal o nunca.

La decisión de cómo se resuelve la raíz va en **ADR-022**: la raíz de un gate L1 es la
raíz SDD del fichero tocado, con la búsqueda de ADR-015 (`buscarRaizSdd`) aplicada a la
ruta del fichero. No se usa `git rev-parse --show-toplevel`, que propone la entrada 69
(ADR-022 explica por qué).

## Usuarios / roles afectados

- **Quien trabaja con worktrees** (sesiones paralelas, subagentes que escriben por ruta
  absoluta en un worktree, worktrees de Claude Code en `.claude/worktrees/`), en
  cualquiera de los cuatro harness: los gates juzgan el árbol donde de verdad escribe.
- **Quien abre la sesión en un subdirectorio** del proyecto: los gates dejan de apagarse.
- **sdd-implementador**: implementa los CA con TDD en `ft/SPEC-034-…`.
- **sdd-verificador**: verifica cada CA contra tests y fixtures.

## Criterios de aceptación

Convenciones de los tests:
- Directorios temporales, nunca el árbol real. Los hooks se ejecutan como proceso sobre
  el build (`dist/<harness>/`), con el payload por `stdin` en el formato de su harness;
  el plugin de opencode se prueba llamando a su factory, como en
  `adapters/opencode/tests/enforcement.test.mjs`.
- **Fixture de worktrees** (se crea con `git worktree add` real, no simulándolo):
  - `P`: repo git con `.sdd.json` válido (`rutasVigiladas: ["src/"]`), `src/`, `docs/`
    y un commit, en la rama `main`, sin specs.
  - `W1`: worktree hermano de `P` en la rama `ft/SPEC-001-x`. Solo en `W1`: la épica
    `EPIC-002` y `SPEC-001` en `aprobada`, coherentes.
  - `W2`: worktree hermano de `P` en la rama `wip`.
  - `N`: worktree anidado en `P/.claude/worktrees/n`, en la rama `wip2`.
  - Salvo que el CA diga otra cosa, **la sesión es `P`**: es el `cwd` del payload
    (claude-code, kimi-code, antigravity), y también `workspacePaths[0]` en
    antigravity y `worktree`/`directory` en la factory de opencode.
- "Deniega" es el formato de cada harness: `permissionDecision: deny` en claude-code y
  kimi-code, `{"decision":"deny"}` en antigravity, `SddGateError` lanzado en opencode.
  "Permite" es salir sin denegar.
- "La función de CA-1" es la función del núcleo que decide ADR-022 §2.

### CA-1 — Una sola función del núcleo resuelve la raíz del fichero
- **Given**: la función de `core/lib/` que, dada la ruta de un fichero (absoluta, o
  relativa a un directorio base), devuelve su raíz SDD o `null` (ADR-022 §1–§2).
- **When**: se llama con cada caso de esta tabla.
- **Then**:

  | Caso | Fichero | Base | Devuelve |
  |---|---|---|---|
  | (a) | `P/src/a.js` (absoluta) | `P` | `P` |
  | (b) | `W2/src/a.js` (absoluta) | `P` | `W2` |
  | (c) | `N/src/a.js` (absoluta) | `P` | `N`, no `P` |
  | (d) | `src/a.js` (relativa) | `W2` | `W2` |
  | (e) | `W2/src/nuevo/dir/x.js`, con `nuevo/dir/` sin crear | `P` | `W2` |
  | (f) | `P/src/a.js` | `P/src` (subdirectorio) | `P` |
  | (g) | un fichero en un directorio temporal sin `.sdd.json` ni `.git` | `P` | `null` |
  | (h) | `N/src/a.js`, con el `.sdd.json` de `N` borrado | `P` | `null`: corta en el `.git` de `N` y no hereda el de `P` |

  Además, el módulo solo importa `node:*` (`nucleo-aislado` en verde) y no lanza
  procesos.

### CA-2 — require-spec juzga la rama y la spec del árbol del fichero, en los cuatro adaptadores
- **Given**: el fixture de worktrees. Se repite para el hook `require-spec` de
  claude-code, kimi-code y antigravity, y para el plugin de opencode.
- **When**: el gate recibe una escritura sobre:
  - (a) `W2/src/a.js`;
  - (b) `W1/src/a.js`;
  - (c) `P/src/a.js`, con la sesión en `W1`;
  - (d) `N/src/a.js`;
  - (e) `P/src/a.js`, con la sesión en `P/src` (en antigravity, `cwd` en `P/src`; en
    opencode, `worktree` y `directory` en `P/src`);
  - (f) `W2/README.md`.
- **Then**:
  1. (a), (c), (d) y (e) se deniegan. El motivo nombra la rama del árbol del fichero
     (`wip`, `main`, `wip2` y `main`), no la de la sesión.
  2. (b) se permite: la spec aprobada de `W1` cuenta aunque `P` esté en `main` y no la
     tenga.
  3. (f) se permite: `README.md` no está vigilada en `W2`.

### CA-3 — La configuración y su estado salen del `.sdd.json` del árbol del fichero
- **Given**: el fixture de worktrees con estos cambios sin commitear, cada uno en su
  caso:
  - el `.sdd.json` de `P` ilegible (`{ roto`);
  - el `.sdd.json` de `W2` ilegible;
  - el `.sdd.json` de `W2` con `rutasVigiladas: ["lib/"]`.
- **When**: require-spec (los cuatro adaptadores) recibe una escritura sobre:
  - (a) `W2/README.md`, con `P` ilegible;
  - (b) un fichero de un directorio temporal sin `.sdd.json`, con `P` ilegible;
  - (c) `P/README.md`, con `P` ilegible;
  - (d) `W2/README.md` y `W2/.sdd.json`, con `W2` ilegible;
  - (e) `W2/lib/x.js` y `W2/src/x.js`, con `W2` en `rutasVigiladas: ["lib/"]`.
- **Then**:
  1. (a) y (b) se permiten: el `.sdd.json` ilegible de la sesión no alcanza a otro
     árbol (ADR-022 §3).
  2. (c) se deniega con el texto de SPEC-027 CA-4, que nombra la ruta de
     `P/.sdd.json`.
  3. En (d), `W2/README.md` se deniega con ese texto nombrando `W2/.sdd.json`, y
     `W2/.sdd.json` se permite (la excepción de ADR-017 §2 es la de la raíz del
     fichero).
  4. En (e), `W2/lib/x.js` se deniega y `W2/src/x.js` se permite: las rutas vigiladas
     son las de `W2`, no las de `P`.

### CA-4 — calidad valida y lintea contra el árbol del fichero
- **Given**: el fixture de worktrees. Calidad de claude-code y de antigravity recibe el
  `PostToolUse` de una edición.
- **When**:
  - (a) se edita la `SPEC-001` coherente de `W1`, cuya épica solo existe en `W1`;
  - (b) se edita en `W1` una `SPEC-002` de `EPIC-002` con estado e historial
    desincronizados;
  - (c) solo claude-code, con `linter: "auto"` en el `.sdd.json` de `W2`: se edita
    `W2/src/app.py`, con un stub de `ruff` en el `PATH` que sale con 2 (como en
    `adapters/claude-code/tests/calidad.test.mjs`), y `ruff.toml` primero solo en `W2`
    y después solo en `P`;
  - (d) se edita la `SPEC-002` de (b) con `gates.calidad: false` en el
    `.sdd.json` de `W1`.
- **Then**:
  1. (a): claude-code sale con 0 y `stderr` vacío; antigravity devuelve `{}` sin aviso
     en `stderr`. No hay «épica inexistente».
  2. (b): claude-code sale con 2 y el error de historial en `stderr`; antigravity lo
     escribe en `stderr`. El gate sigue detectando lo que de verdad está mal.
  3. (c): con `ruff.toml` en `W2`, sale con 2 (lintea con la configuración del árbol
     del fichero); con `ruff.toml` solo en `P`, sale con 0 sin invocar el stub.
  4. (d): sale con 0 en los dos adaptadores: el interruptor es el de `W1`.

### CA-5 — protege-verdad juzga contra el árbol del fichero
- **Given**: el fixture de worktrees. protege-verdad de claude-code, kimi-code y
  antigravity.
- **When**: el gate recibe una escritura sobre:
  - (a) `W2/docs/tablero.md`;
  - (b) `W2/FOUNDATION.md` y `W2/docs/fundacion/reglas.md`, con rol
    `sdd-implementador`;
  - (c) los mismos ficheros de (b), con rol `sdd-arquitecto` y con rol
    `tremen-sdd:sdd-arquitecto`;
  - (d) `P/FOUNDATION.md`, con rol `sdd-implementador` y la sesión en `P/src`;
  - (e) `W2/docs/tablero.md`, con `gates.protegeVerdad: false` en el `.sdd.json` de
    `W2`.
- **Then**:
  1. (a) se deniega en los tres adaptadores, con el mensaje de hoy.
  2. (b) y (d) se deniegan en claude-code y kimi-code, con el mensaje de hoy. En
     kimi-code, sin identidad de rol se mantiene la degradación de ADR-003 punto 5.
     Antigravity no tiene la regla de dueño y no cambia.
  3. (c) y (e) se permiten.

### CA-6 — Fuente única de la resolución
- **Given**: los hooks y plugins de los cuatro adaptadores:
  `adapters/{claude-code,kimi-code,antigravity}/hooks/*.mjs` y
  `adapters/opencode/plugins/*.mjs`.
- **When**: un test de `tools/tests/` inspecciona su código fuente, al estilo de
  `require-spec-una-logica.test.mjs`.
- **Then**:
  1. Cada hook y plugin que decide con `.sdd.json` (los `require-spec`, los
     `protege-verdad` y los `calidad`) obtiene la raíz con la función de CA-1, importada
     de `core/lib/` directamente o a través del `_comun.mjs` de su adaptador.
  2. Ninguno llama a `git rev-parse --show-toplevel` ni tiene su propia búsqueda de
     raíz.
  3. La copia construida en `dist/<harness>/` resuelve ese import.

### CA-7 — L2 ya juzga el worktree del commit (test de fijación)
- **Given**: un repo git temporal con el pre-commit instalado (como en
  `tools/tests/pre-commit.test.mjs`) y el fixture de worktrees sobre él.
- **When**:
  - (a) en `W2` se hace commit de un cambio en `src/`;
  - (b) en `W1` se hace commit de un cambio en `src/`.
- **Then**: (a) se bloquea con el motivo de la rama `wip`, y (b) pasa. Este CA no
  cambia `tools/githooks/pre-commit.mjs`: fija con un test lo que el Problema afirma de
  L2. Si falla, es un hallazgo y se para.

### CA-8 — CHANGELOG
- **Given**: `CHANGELOG.md`.
- **When**: se lee la sección «[Sin publicar]» vigente.
- **Then**: bajo «Corregido» hay una entrada que cita SPEC-034 y ADR-022 y dice
  (CE-FIX-2):
  1. qué se rompía: los gates L1 juzgaban el árbol de la sesión, con los tres efectos
     del Problema (fail-open, denegación indebida con un `.sdd.json` ilegible en otro
     árbol, avisos falsos de calidad);
  2. desde cuándo: en todas las versiones publicadas hasta 0.5.0;
  3. qué cambia para quien actualiza: un fichero de un proyecto tremen-sdd pasa a
     estar gobernado por sus gates aunque la sesión se abra fuera de él, y el
     `.sdd.json` ilegible de un proyecto ya no bloquea escrituras en otro. No hay que
     tocar nada más que actualizar el plugin.

### CA-9 — Sin regresión
- **Given**: el árbol tras el cambio.
- **When**: se ejecutan `npm test` y `npm run check`.
- **Then**: los dos pasan en verde, con los tests existentes de los hooks y plugins de
  los cuatro adaptadores y del pre-commit sin modificar sus aserciones. En esos tests
  la sesión y el fichero están en el mismo árbol, y el resultado no cambia.

## Entidades y reglas afectadas

- **RN-01**: require-spec deja de fallar abierto con ficheros fuera del árbol de la
  sesión (CA-2).
- **RN-08**: protege-verdad deja de fallar abierto en otro árbol (CA-5).
- **RN-02**: la resolución vive en `core/lib/` y los adaptadores la importan (CA-1,
  CA-6).
- **RN-03**: L2 no cambia y su comportamiento en worktrees queda fijado por test
  (CA-7).
- **RN-04**: ADR-022 es nuevo. **Supersede parcialmente ADR-016 §2** en una sola frase
  (los hooks resolvían la raíz desde el `cwd` del payload) y precisa el alcance de
  ADR-017 §2. No toca ADR-002, ADR-015 ni ADR-019.
- **RN-09**: la spec y ADR-022 quedan en `borrador` hasta el gate humano.
- **RN-10**: `core/lib/` y `adapters/claude-code/hooks/` son rutas vigiladas, así que
  el trabajo va en `ft/SPEC-034-…`.
- **ADR-002** (capas y modo de fallo), **ADR-015** §3.1 (`buscarRaizSdd`), **ADR-016**
  §2 (idioma por proyecto), **ADR-017** (lector único, ilegible cierra los gates),
  **ADR-019** (esquema), **ADR-003** punto 5 (degradación de identidad en Kimi),
  **ADR-007** y **ADR-013** (forma de denegar en opencode y en antigravity), **ADR-022**
  (esta decisión).
- Términos de `docs/fundacion/dominio.md`: hook, gate, adaptador, harness, núcleo.

## Fuera de alcance

- **Entrada 71** (calidad excluye `.ledger.md`) y **entrada 70** (`git config` en el
  repo real): van a EPIC-FIX como specs aparte. Ver la nota 4.
- **El pre-commit L2**: no tiene el defecto y no se toca (CA-7 solo lo fija). Su raíz es
  la de git, no la de ADR-015; ver la nota 5.
- **Unificar el cálculo de rutas vigiladas**, que hoy está repetido en los
  `_comun.mjs` y en los hooks. Esta spec cambia la raíz contra la que se calcula, no
  dónde vive el cálculo.
- **El idioma de los mensajes como CA propio**: sale de la misma raíz por construcción
  (ADR-022 §2). Con `es` como único idioma en `core/roles/` no es observable; cuando
  haya un segundo idioma, lo cubre la paridad de ADR-016.
- **Skills, roles y CLI del núcleo**: no deciden con el `cwd` del payload. Los CLI ya
  resuelven la raíz desde su ruta objetivo (ADR-015 §3).

## Notas para el gate humano

1. **Decisión a mirar con lupa: `buscarRaizSdd` sobre el fichero, no
   `git rev-parse --show-toplevel`** (ADR-022 §1, alternativa A). La entrada 69 propone
   lo segundo. Se elige lo primero porque ya es la raíz del método (ADR-015 y ADR-016:
   «no existe una segunda búsqueda de raíz»), funciona fuera de un repo y con
   directorios que aún no existen, no lanza un proceso por escritura y, en un worktree,
   corta en su `.git` (que es un fichero) igual que git. Lo que la entrada pide (juzgar
   el árbol del fichero) se cumple igual.
2. **Cambio de comportamiento visible: los gates siguen al fichero, no a la sesión.**
   Una sesión abierta fuera de un proyecto tremen-sdd que escribe dentro de uno pasa a
   estar gobernada por los gates de ese proyecto. Hoy no lo está. Es lo que pide
   ADR-015 (la activación es del repositorio), pero es nuevo y va al CHANGELOG (CA-8).
3. **ADR-017 §2 queda acotado al proyecto del fichero** (CA-3 a y b). Hoy un `.sdd.json`
   ilegible en la sesión deniega toda escritura, también en otro worktree o en un repo
   que no es tremen-sdd. Con esta spec deniega solo en su proyecto. ADR-022 §3 lo
   presenta como precisión de ADR-017, no como supersesión, porque ADR-017 §1 dejó
   expresamente abierta la localización de la raíz. Si lo lees como un cambio de
   ADR-017 que merece supersesión formal, dilo y lo reescribo.
4. **Pregunta (entrada 71): ¿la absorbemos?** Con esta spec hecha, que calidad valide
   también los ledgers es quitar la exclusión de `.ledger.md` en los dos hooks de
   calidad (`ES_ARTEFACTO` ya casa con ellos) y añadir sus tests. Antes de esta spec
   no conviene: en un worktree, cada ledger daría el mismo aviso falso que la entrada
   69. No la meto en los CA; decide si sigue como spec aparte (después de esta) o entra
   aquí.
5. **Pregunta (follow-up sin destino): L1 y L2 pueden ver raíces distintas en un
   monorepo** con `.sdd.json` en un subdirectorio del repo git. L1 (con ADR-022) lo
   encuentra; el pre-commit lo busca en la raíz de git y lo da por ausente. Ya pasa hoy
   y no es de esta spec. ¿Lo registro como follow-up de EPIC-FIX?
6. **Orden**: no depende de ninguna spec abierta. Toca los mismos ficheros que la
   spec de la entrada 71; si esa entra después, se rebasa sobre esta sin conflicto de
   fondo.
