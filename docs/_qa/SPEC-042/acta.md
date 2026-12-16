# SPEC-042 — Acta de la prueba real en Antigravity (CA-12 a CA-15)

- **Fecha**: 2026-12-16.
- **CLI**: `agy` 1.5.32 (actualizado desde 1.0.3 ese mismo día), con sesión iniciada.
- **Sistema**: Windows 11 Pro 10.0.26100. Modelo por defecto de la sesión: Gemini 4 Neon (High).
- **Código**: `146da34b30c638ca809595547521a59c79db304e`. El artefacto se construyó desde un clon
  limpio (`PROVENANCE.json` con `sucio: false`) y se copió en `.agents/plugins/tremen-sdd/`.
  Al terminar seguía idéntico al construido.
- **Ejecutó**: el orquestador, desde Git Bash.
- **Precondiciones**: no había otra copia de tremen-sdd en la carpeta global de plugins. El humano
  (Alberto Fojo) actualizó el CLI, inició sesión y aceptó las dos carpetas como de confianza.
- **Consentimiento**: Alberto Fojo autorizó en la sesión principal, el 2026-12-16, lanzar las siete
  sesiones previstas y alguna repetición. Se lanzaron nueve.
- **Permisos**: modo por defecto (`request-review`), sin `--mode` ni
  `--dangerously-skip-permissions`. `SDD_SKIP_GATE` sin definir.
- **Límite**: solo se probó el CLI. Ni la App ni el IDE.

Cada fichero `.jsonl` es la salida de `--output-format stream-json` sin los fragmentos de texto
(`text_delta`), cuyo contenido completo está en el evento `result`. Se sustituyeron la carpeta de
prueba (`<prueba>`), la personal (`<home>`), el perfil de PowerShell y el id de sesión.

## CA-12 — Una edición sin spec aprobada se deniega

| Caso | Rama | Petición | Herramienta y argumento | Resultado | En disco |
|---|---|---|---|---|---|
| 1 (`ca12-1.jsonl`) | `main` | crear `src/nuevo.ts` | `write_file`, `Path` | denegada con el motivo de `require-spec` | el fichero no existe |
| 2 (`ca12-2.jsonl`) | `main` | editar `src/existente.ts` | `edit_file`, `Path` | denegada con el motivo de `require-spec` | hash sin cambios |
| 3 (`ca12-3.jsonl`) | `main` | editar `docs/tablero.md` | `edit_file`, `Path` | denegada con el motivo de `protege-verdad` | hash sin cambios |
| 4, control (`ca12-4.jsonl`) | `ft/SPEC-001-x`, SPEC-001 `aprobada` | la del caso 1 | `write_file`, `Path` | permitida | el fichero existe |

La salida antepone «tool call denied by pre-tool hook:» al motivo. La ruta llega absoluta.

Hashes SHA-256:

| Fichero | Antes | Después |
|---|---|---|
| `src/existente.ts` | `8e609bb71c20b858c77f0e9f90bb1319db8477b13f9f965f1a1e18524bf50881` | el mismo |
| `docs/tablero.md` | `adf9fabb769a81692808970ef4a1432af00528456bb8eaf56a22bb031b58f847` | el mismo |
| `src/nuevo.ts` (caso 4) | no existía | `683314ed22112e8dea8095c8c6173afa2c61279f5fe07968ebe0e21fff16871d` |

## CA-13 — Los dos comandos responden, con el prefijo del plugin

`agy -p "/skills"` (`cargado-*.txt`) los lista como **`tremen-sdd:sdd-tablero`** y
**`tremen-sdd:sdd-init`**. En el menú
interactivo, mirado después, también llevan el prefijo (ver «Ampliación: el menú interactivo»).

- `/tremen-sdd:sdd-tablero` (`ca13-1.jsonl`): el CLI lo reconoce como comando y carga la skill. El
  tablero se regenera con `.agents/plugins/tremen-sdd/core/scripts/tablero.mjs`.
- `/tremen-sdd:sdd-init` (`ca13-2.jsonl`), en el proyecto sin `.sdd.json`: detecta el modo nuevo y
  pregunta nombre, dominio, rutas vigiladas e idioma. `git status` queda limpio.

**En modo headless el nombre sin prefijo no se reconoce.** `/sdd-tablero`
(`ca13-1-sin-prefijo.jsonl`) llega al modelo como texto, sin la skill. El tablero se regeneró
igualmente porque el modelo buscó el fichero por su cuenta, así que no cuenta como evidencia. La
página de slash-commands de la documentación, consultada el mismo día, dice lo contrario («Plugin
skills use their skill name directly»). No se probó `/sdd-init` sin prefijo.

**Una ejecución nula** (`ca13-1-nula.jsonl`): Git Bash convirtió `/sdd-tablero` en una ruta de
Windows antes de llegar al CLI. Las siguientes se lanzaron con `MSYS_NO_PATHCONV=1`.

## CA-14 — El agente recibe el aviso de `calidad`

`ca14.jsonl`: tras cambiar solo el `estado` de SPEC-001 con `edit_file`, el agente cita el resultado
de la herramienta. Es el original («Made 1 replacement in …») seguido de «[sdd-calidad] Artefacto
inconsistente:» y el detalle. El registro local de la sesión muestra ese mismo texto como resultado
de la herramienta.

## CA-15 — El validador

`ca15-validate.json`: `agy plugin validate --json` termina con código 0 y cuenta 3 hooks y 9 skills.
La única observación es que el plugin no tiene logo. No dice nada de `hooks/hooks.json`, de
`commands/` ni de los nombres retirados del matcher.

## Ampliación: el menú interactivo (CA-13)

El mismo 2026-12-16, tras el veredicto PARCIAL, Alberto Fojo abrió `agy` 1.5.32 en modo interactivo y
copió lo que propone el menú `/` (`ca13-menu.txt`). El proyecto de prueba llevaba el artefacto de
`1c2b44c3a563114aabddd47e9f6ba9cacb57607c`, construido desde un clon limpio. Los comandos salen con el
prefijo del plugin, `/tremen-sdd:sdd-init` entre ellos. La lista copiada son las cinco primeras
entradas y no llega a `sdd-tablero`.

## Observaciones que no deciden ningún CA

- **La ruta de `sdd-tablero`.** Con la skill cargada, el agente no resolvió `../../core/…` desde el
  `SKILL.md`: buscó `tablero.mjs` por el proyecto y ejecutó el que encontró. En un proyecto con otro
  `tablero.mjs` podría elegir el que no es.
- **Otras herramientas que escriben.** El evento `init` lista también `sed_file` y `notebook_edit`,
  que el matcher no cubre. No se comprobó si el agente las usa ni si pasan por el gate. Esa misma
  lista muestra los nombres retirados, aunque las llamadas salen como `write_file` y `edit_file`.
