<p align="center">
  <img src="site/assets/banner.svg" alt="tremen-sdd — nada se codea sin spec aprobada" width="100%" />
</p>

# tremen-sdd

El estándar SDD (spec-driven development) de tremen.dev: jerarquía épica →
spec → tarea, "nada se codea sin spec aprobada", ADRs inmutables y un pipeline
de roles producto → arquitecto → implementador → verificador — con hooks que lo
hacen cumplir y scripts que lo automatizan, en vez de dejarlo en prosa que cada
proyecto reimplementa a su manera.

Está organizado como un **núcleo agnóstico** (`core/`: scripts, plantillas,
máquina de estados, prosa de roles) y **adaptadores por harness** de agentes
(`adapters/<harness>/`). Cuenta con adaptadores para **Claude Code**, **Kimi Code**, **opencode** y **Google Antigravity** — ver [`docs/arquitectura.md`](docs/arquitectura.md) para el mapa del repo, el paso de build y cómo se ejerce el dogfooding.

**Documentación visual** (`site/`, con el design system de tremen.dev):

| Página | Qué cuenta |
|---|---|
| [`site/index.html`](site/index.html) | Qué es tremen-sdd, la filosofía y la instalación |
| [`site/equipo.html`](site/equipo.html) | **Este es tu equipo**: los 7 roles, como personas — qué hacen y a qué se niegan |
| [`site/flujos.html`](site/flujos.html) | **¿Cómo hago…?**: idea nueva, bug, feature, estado, "un hook me bloqueó", y la vida de una spec |

## Instalación

El artefacto construido se publica en la rama `release` y en tags `v<version>` de este
repo. Cómo se publica y qué lleva está en
[`docs/arquitectura.md`](docs/arquitectura.md#la-rama-de-publicación-release-as-built).

Para instalar desde la fuente, los adaptadores se **construyen** desde el núcleo (el
artefacto queda en `dist/`, gitignored), con un paso de build previo a su uso:

```bash
npm install
```

### Claude Code
```bash
npm run build          # ensambla dist/claude-code/ con el núcleo dentro
claude plugin marketplace add D:\ruta\a\tremen-sdd
claude plugin install tremen-sdd@tremen-sdd
```

### Google Antigravity
Desde una versión publicada posterior a `v0.6.1`, sin construir nada: ver el
[procedimiento de instalación](docs/arquitectura.md#procedimiento-de-instalación-google-antigravity-modelo-de-plugins).
Desde la fuente:

```bash
npm run build:antigravity  # ensambla dist/antigravity/ con el núcleo dentro

# Opción A: a nivel de workspace (.agents/plugins/ en tu proyecto)
mkdir -p <proyecto>/.agents/plugins/tremen-sdd
cp -r dist/antigravity/. <proyecto>/.agents/plugins/tremen-sdd/

# Opción B: instalación global
mkdir -p ~/.gemini/config/plugins/tremen-sdd
cp -r dist/antigravity/. ~/.gemini/config/plugins/tremen-sdd/
```

**Al actualizar**, borra antes la carpeta `tremen-sdd/` del destino y copia la nueva. `cp` no
quita los ficheros que la versión nueva ya no trae.

En el CLI `agy` 1.5.32, los hooks bloquean las ediciones sin spec aprobada que el agente
hace con `write_file` y `edit_file`, según la
[prueba del 2026-12-16](docs/_qa/SPEC-042/acta.md), que no cubrió la App ni el IDE. Sus
límites están en
[`docs/arquitectura.md`](docs/arquitectura.md#enforcement-l1-un-espectro-no-un-binario).

Para Kimi Code y opencode, ver los procedimientos detallados en
[`docs/arquitectura.md`](docs/arquitectura.md), que recoge también los detalles del
build y del dogfooding.

## Inicio rápido

```
/sdd-init          → estampa la estructura SDD en el proyecto (nuevo o migración)
/sdd-producto       → define la primera épica
                      (gate humano: aprobar épica/spec)
pipeline            → sdd-arquitecto (spec) → sdd-implementador (TDD) → sdd-verificador (GREEN/RED)
```

Los hooks no bloquean nada hasta que exista `.sdd.json` en la raíz del proyecto
(lo crea `/sdd-init`). Si existe pero es ilegible o no cumple el esquema mínimo,
los gates se cierran en vez de apagarse (ver [Hooks](#hooks)).

## Skills

| Skill | Rol |
|---|---|
| `sdd-orquestador` | Entrada y router de todo trabajo: clasifica la petición, localiza o encarga su spec y conduce el pipeline con sus gates humanos. |
| `sdd-producto` | Product Owner y guardián del roadmap: define o prioriza épicas, aclara visión y criterios de éxito. |
| `sdd-arquitecto` | Única autora de SPECs y ADRs: convierte una épica en spec testable o registra una decisión técnica. |
| `sdd-implementador` | Implementa una spec aprobada, CA a CA con TDD, y mantiene su mitad del ledger. |
| `sdd-verificador` | Gate adversarial: verifica la implementación contra los CA de la spec y emite GREEN/RED. Nunca edita código. |
| `sdd-documentalista` | Cierre mecánico del ciclo: regenera el tablero, valida artefactos y detecta drift docs↔código. Tier barato (haiku). |
| `sdd-como-vamos` | Informe read-only del estado del proyecto: qué espera al humano, qué está en curso o bloqueado. No escribe nada. |

## Comandos

| Comando | Qué hace |
|---|---|
| `/sdd-init` | Inicializa (modo nuevo) o migra (modo migración) un proyecto al estándar tremen-sdd. |
| `/sdd-tablero` | Regenera `docs/tablero.md` desde los frontmatters de los artefactos. |

En Google Antigravity llevan el prefijo del plugin: `/tremen-sdd:sdd-init` y
`/tremen-sdd:sdd-tablero` (CLI `agy` 1.5.32,
[prueba del 2026-12-16](docs/_qa/SPEC-042/acta.md)).

## Máquina de estados

Definida en `core/scripts/estado.mjs` (`TRANSITIONS`) y es la única vía sancionada
para cambiar el estado de un artefacto (spec, épica, task):

```
borrador ──────► aprobada ──────► en-progreso ──────► en-revision ──────► hecho
   │                 │                  │                    │
   │                 │                  │                    └──► en-progreso (rechazo)
   └─────────────────┴──────────────────┴──────► bloqueada
                                                       │
                                     bloqueada ────────┴──► borrador | aprobada | en-progreso | en-revision

hecho es terminal (sin transiciones salientes).
```

Cada transición añade una entrada a `historial` en el frontmatter
(`{estado, fecha, por}`); `core/scripts/valida.mjs` comprueba que la última
entrada del historial coincide con el `estado` declarado.

## Hooks

| Hook | Evento | Qué hace |
|---|---|---|
| `require-spec.mjs` | `PreToolUse` (Edit\|Write\|MultiEdit) | Deniega editar código bajo `rutasVigiladas` si la rama actual no es `ft/SPEC-NNN-slug` o la spec no está `aprobada`/`en-progreso`. |
| `protege-verdad.mjs` | `PreToolUse` (Edit\|Write\|MultiEdit) | Deniega escribir a mano documentos generados (`docs/tablero.md`) o documentos de verdad (`FOUNDATION.md`, `docs/fundacion/`) fuera de sus dueños (`sdd-arquitecto`, `sdd-producto`, `main`). |
| `calidad.mjs` | `PostToolUse` (Edit\|Write\|MultiEdit) | Valida coherencia frontmatter/estado/historial de artefactos SDD, o lanza el linter del proyecto sobre código (con `linter:auto`, solo si el linter tiene config presente en el proyecto); `exit 2` devuelve el problema como feedback accionable. |

Ante lo que no les toca (fichero no vigilado, `.sdd.json` ausente, linter no
instalado o sin su config presente...) permiten la operación en vez de bloquear.
Ante un **error interno** del propio hook (git ausente, payload raro) son
**fail-open**: permiten.

Un `.sdd.json` que existe pero es **ilegible** (JSON roto, no es un objeto) o
tiene un campo con **tipo inválido** para el esquema mínimo no se trata como
ausente: el proyecto se declara activo y su configuración no se puede aplicar,
así que los gates se **cierran** (ADR-017, ADR-019). `require-spec` deniega toda
escritura salvo la del propio `.sdd.json`, `protege-verdad` aplica sus reglas
aunque la config diga apagarlo, `calidad` avisa de que sigue ilegible y el
pre-commit L2 bloquea el commit. La salida es arreglar el fichero (o
`/sdd-init` en modo migración); la válvula de abajo sigue funcionando.

**Válvula de escape**: `SDD_SKIP_GATE=1` desactiva `require-spec.mjs` y
`protege-verdad.mjs` (no `calidad.mjs`, que solo informa). Uso puntual —
p. ej. depuración— nunca como hábito; `sdd-como-vamos` la reporta si la
detecta activa.

## Enforcement en capas (git + CI)

Los hooks del harness (L1) son *feedback* (fail-open ante error interno). La **garantía** dura vive en
dos capas fail-closed, independientes del harness (ADR-002):

- **L2 — git pre-commit** (`tools/githooks/pre-commit`): bloquea el commit
  (exit ≠ 0) si el conjunto *staged* viola `require-spec` (código vigilado sin
  rama `ft/SPEC-NNN` + spec aprobada/en-progreso, RN-01) o la coherencia de
  artefactos (`valida`, RN-07). Reutiliza la misma lógica de `core/` que L1
  (fuente única en `core/lib/require-spec.mjs`). Dos válvulas auditables:
  `git commit --no-verify` (nativa de git) y `SDD_SKIP_GATE=1` (coherente con L1).
- **L3 — GitHub Actions** (`.github/workflows/ci.yml`): en cada push/PR corre
  `npm test` (build + núcleo + tools + adaptador) y `npm run check` (los seis
  checks de invariantes contra el árbol real —incluido `nucleo-aislado`— y
  `valida` sobre `docs/`). No es evitable en local.

**Instalar el pre-commit (un paso por clon):**

```bash
npm run hooks:install     # git config core.hooksPath tools/githooks
```

Sin husky, sin symlinks, sin dependencias nuevas. Un clon fresco no tiene el
pre-commit activo hasta correr este comando (no hay `postinstall` porque el repo
es cero-deps). El runner agregado es reproducible en local:

```bash
npm run check             # build → 6 checks → valida (lo mismo que corre CI)
```

## Estructura que estampa `/sdd-init` en un proyecto

```
.sdd.json                  # config: idioma, rutasVigiladas, gates activos
FOUNDATION.md              # documento de verdad de alto nivel
CLAUDE.md                  # bloque tremen-sdd para Claude Code (no pisa el existente)
AGENTS.md                  # bloque tremen-sdd para Antigravity y agentes compatibles
docs/
  roadmap.md
  tablero.md                # GENERADO — solo por core/scripts/tablero.mjs
  fundacion/
    vision.md
    dominio.md
    reglas.md
    contexto.md
  epicas/
    EPIC-NNN-slug/
      _epica.md
      SPEC-NNN-slug.md
      SPEC-NNN-slug.ledger.md
  adr/
    ADR-NNN-slug.md
```

Las plantillas de origen viven en `core/templates/` (`FOUNDATION.md`, `CLAUDE.md`, `AGENTS.md`,
`sdd.json`, `roadmap.md`, `fundacion/*`, `artefactos/{_epica,SPEC,SPEC.ledger,TASK,ADR}.md`)
y `templates/rol-dominio.md` para generar roles de dominio a demanda.

## Diseño

El diseño completo del estándar y del plugin —convenciones canónicas,
alternativas consideradas, alcance de la v1 y fases futuras— está en
[`docs/superpowers/specs/2026-07-09-tremen-sdd-design.md`](docs/superpowers/specs/2026-07-09-tremen-sdd-design.md).
