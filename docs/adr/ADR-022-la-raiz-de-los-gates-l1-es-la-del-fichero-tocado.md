---
id: ADR-022
tipo: adr
estado: aprobada
historial:
  - {estado: borrador, fecha: 2026-12-14, por: sdd-arquitecto}
  - {estado: aprobada, fecha: 2026-12-14, por: Alberto Fojo}
aprobada-por: Alberto Fojo
---
# ADR-022: La raíz de los gates L1 es la del fichero tocado

- Deciders: propone sdd-arquitecto; aprueba Alberto Fojo (pendiente, gate humano de
  SPEC-034). En la revisión del 2026-12-14, Alberto Fojo decidió que §3 es una precisión
  de ADR-017 §2 y no una supersesión, y que el follow-up del monorepo va a EPIC-FIX.
- Specs relacionadas: **SPEC-034** (EPIC-FIX) lo materializa. Origen: entrada 69 de
  `docs/mejoras-propuestas.md` (xana-pensa, 2026-12-04).
  - **Supersede parcialmente ADR-016 §2**, solo en la frase «Los hooks, que trabajan
    sobre el `cwd` del payload, usan la misma función desde ese `cwd`» (ver §5).
  - **Precisa ADR-017 §2** (a qué escrituras alcanza la denegación por `.sdd.json`
    ilegible) sin cambiar su decisión. ADR-017 §1 dejó abierta la localización de la
    raíz.
  - **Complementa ADR-015** (aplica su búsqueda de raíz a los hooks) y no toca ADR-002
    ni ADR-019.

## Contexto

Los gates L1 toman como raíz del proyecto un directorio de la **sesión**:
- claude-code y kimi-code: `payload.cwd`;
- antigravity: `payload.cwd` o `workspacePaths[0]`;
- opencode: el `worktree` (o `directory`) del contexto del plugin, fijado al cargarlo.

Con esa raíz leen `.sdd.json` con el lector único (`leerSddJson(cwd)`, que no sube
directorios), calculan la ruta relativa del fichero, preguntan la rama
(`git rev-parse --abbrev-ref HEAD` con ese `cwd`), buscan la spec
(`evaluarRequireSpec`), validan contra `<cwd>/docs`, eligen la configuración del linter
y resuelven el idioma. Nadie lo decidió como tal: venía de los primeros hooks. ADR-016
§2 lo dejó escrito al unificar el idioma, y ADR-017 §1 lo mantuvo sin cerrarlo («ADR-016
puede unificar eso con `buscarRaizSdd`, y este ADR no lo impide»).

Funciona mientras el fichero esté en el árbol de la sesión. Deja de funcionar con
worktrees, que el método ya usa (sesiones paralelas, subagentes que escriben por ruta
absoluta, worktrees de Claude Code en `.claude/worktrees/`), y con una sesión abierta en
un subdirectorio. Observado (entrada 69) y reproducido el 2026-12-14 contra
`dist/claude-code` (ver la tabla del Problema de SPEC-034):
- require-spec y protege-verdad **permiten** escribir en otro worktree lo que en ese
  worktree denegarían: la ruta relativa empieza por `..` o no casa con ninguna ruta
  vigilada. Con la sesión en un subdirectorio, `.sdd.json` no está en el `cwd` y el
  proyecto se da por ausente.
- Un `.sdd.json` ilegible en la sesión **deniega** escrituras en otro worktree con
  configuración válida, o en un proyecto que no es tremen-sdd.
- calidad **avisa en falso** («épica inexistente») al validar contra el `docs/` de otra
  rama, y los agentes aprenden a ignorarlo.

L2 no tiene el problema: git ejecuta el pre-commit en la raíz del worktree que hace el
commit, y el pre-commit lee `git rev-parse --show-toplevel` desde ahí.

La entrada 69 propone resolver la raíz con `git -C <dir del fichero> rev-parse
--show-toplevel`.

## Decisión

### 1. La raíz de un gate L1 es la raíz SDD del fichero tocado

La raíz es la de ADR-015 §3.1, `buscarRaizSdd`, aplicada a la ruta absoluta del fichero
que el gate juzga: sube desde el directorio del fichero buscando `.sdd.json` y corta en
`.git`. En un worktree, `.git` es un fichero en su raíz, así que la búsqueda se para en
el worktree y no hereda el `.sdd.json` del checkout que lo contiene. Los directorios que
aún no existen (una escritura que crea `src/nuevo/x.js`) se atraviesan sin error.

El directorio de la sesión solo sirve para una cosa: convertir en absoluta una ruta
relativa del payload.

### 2. Una sola función del núcleo, y todo sale de esa raíz

- La resolución es **una función de `core/lib/`**, junto a `buscarRaizSdd` (puede ser
  `buscarRaizSdd` aplicada al fichero o un envoltorio sobre ella). Solo importa
  `node:*`, no lanza procesos y los adaptadores la importan (RN-02). Sigue sin existir
  una segunda búsqueda de raíz (ADR-016 §2).
- Con esa raíz, y no con la de la sesión, cada gate:
  - lee `.sdd.json` con el lector único (ADR-017 §1): estado, interruptores de `gates`,
    `rutasVigiladas` y `linter`;
  - calcula la ruta relativa del fichero (rutas vigiladas, documentos de verdad,
    tablero);
  - pregunta la rama a git, con `cwd` en la raíz;
  - busca la spec (`evaluarRequireSpec({ rama, cwd: raíz })`) y valida contra
    `<raíz>/docs` el artefacto o el ledger tocado (SPEC-034 absorbe la entrada 71);
  - busca la configuración del linter y lo ejecuta con `cwd` en la raíz;
  - resuelve el idioma de sus mensajes.

### 3. Sin raíz, el fichero no es de un proyecto tremen-sdd

Si la función devuelve `null`, el gate trata el fichero como de un proyecto sin
tremen-sdd (`ausente`, ADR-015): permite en silencio, esté donde esté la sesión.

Esto acota ADR-017 §2. Su «deniega toda escritura que le llegue» se lee como **toda
escritura sobre ficheros del proyecto cuyo `.sdd.json` es ilegible**. La excepción
(escribir el propio `.sdd.json`) es la de la raíz del fichero. Un `.sdd.json` ilegible
en un proyecto no bloquea escrituras en otro, ni en otro worktree del mismo repo con su
propia configuración válida. Dentro de su proyecto, ADR-017 sigue igual: deniega
también fuera de las rutas vigiladas.

### 4. L2 no cambia

El pre-commit sigue resolviendo la raíz con `git rev-parse --show-toplevel` desde el
directorio en que git lo ejecuta. En worktrees ya es el árbol del commit. SPEC-034 lo
fija con un test, sin tocar el pre-commit.

### 5. Alcance exacto respecto a ADR-016 y ADR-017

- **ADR-016 §2, supersedido solo en esta frase**: «Los hooks, que trabajan sobre el
  `cwd` del payload, usan la misma función desde ese `cwd`». Pasa a ser: los hooks usan
  la misma función desde el fichero que juzgan. **Sigue vigente** todo lo demás de
  ADR-016, también en §2: un idioma por proyecto, resolución con fallback a `es` sin
  avisar, y la raíz de ADR-015 como única raíz.
- **ADR-017**: no se supersede. §1 dejó abierta la localización de la raíz; §3 de este
  ADR solo dice sobre qué proyecto actúa la denegación de §2.
- ADR-016 y ADR-017 **no se editan** (RN-04): el supersede y la precisión viven aquí.

## Consecuencias

### Positivas
- Los gates L1 juzgan el árbol donde de verdad se escribe: dejan de fallar abiertos con
  worktrees y con sesiones en subdirectorios (RN-01, RN-08).
- calidad deja de avisar en falso, y un aviso vuelve a significar algo.
- Una sola raíz para hooks, CLI del núcleo e idioma: la de ADR-015.
- Sin dependencia nueva de git para localizar la raíz. L1 sigue funcionando fuera de un
  repo (ADR-017 §2 lo exige para el caso ilegible).

### Negativas / follow-ups
- **Cambio visible**: una sesión abierta fuera de un proyecto tremen-sdd que escribe en
  uno pasa a estar gobernada por sus gates. Es lo que pide ADR-015 (la activación es
  del repositorio), pero hoy no pasa. Va al CHANGELOG (SPEC-034 CA-9).
- Cada escritura sube directorios hasta encontrar `.sdd.json` o `.git`. Son pocas
  llamadas a `fs.existsSync` por nivel, menos que el proceso de git que ya lanza
  require-spec.
- **L1 y L2 pueden ver raíces distintas en un monorepo** con `.sdd.json` en un
  subdirectorio: L1 lo encuentra y el pre-commit lo busca en la raíz de git. Ya pasaba
  antes de este ADR. Queda como follow-up F-SPEC-034-1, con destino EPIC-FIX.

## Alternativas consideradas

- **A. `git -C <dir del fichero> rev-parse --show-toplevel`** (la propuesta de la
  entrada 69). Rechazada:
  - es una segunda búsqueda de raíz, la que ADR-016 rechazó (alternativa a) por dar
    definiciones de «raíz del proyecto» que divergen;
  - devuelve la raíz de git, no la del proyecto SDD: en un monorepo con `.sdd.json` en
    un subdirectorio, no lo encuentra;
  - falla con un directorio que aún no existe (una escritura que crea carpetas) y fuera
    de un repo, y entonces el `catch` de los hooks deja pasar;
  - lanza un proceso por escritura en cada gate.

  Lo que la entrada pide, juzgar el árbol del fichero, se cumple igual con la decisión.
- **B. Mantener el `cwd` y subir desde él con `buscarRaizSdd`.** Arregla la sesión en un
  subdirectorio, pero no los worktrees: la raíz sigue siendo la de la sesión. Rechazada.
- **C. Raíz del fichero solo para calidad**, el síntoma observado. Rechazada: deja
  require-spec y protege-verdad fallando abiertos, que es lo grave.
- **D. Avisar o denegar cuando el fichero cae fuera del árbol de la sesión.** Rechazada:
  trabajar con worktrees es legítimo y el método lo usa. Hay que juzgar ese árbol, no
  prohibirlo.

<!-- REGLA: un ADR aceptado es INMUTABLE. Para cambiar la decisión, escribe otro ADR que lo supersede (estado del viejo -> bloqueada + nota "superseded por ADR-NNN"). -->
