---
id: SPEC-036
tipo: spec
epica: EPIC-FIX
estado: hecho
aprobada-por: Alberto Fojo
historial:
  - {estado: borrador, fecha: 2026-12-14, por: sdd-arquitecto}
  - {estado: aprobada, fecha: 2026-12-14, por: Alberto Fojo}
  - {estado: en-progreso, fecha: 2026-12-14, por: sdd-implementador}
  - {estado: en-revision, fecha: 2026-12-14, por: sdd-implementador}
  - {estado: hecho, fecha: 2026-12-14, por: sdd-verificador}
---
# SPEC-036 — Los roles no escriben en la configuración de git del repositorio real

## Problema

Entrada 70 de `docs/mejoras-propuestas.md`, observada el 2026-12-04 en un proyecto
usuario con tremen-sdd 0.5.0:

- Un script de prueba del verificador hizo `cd` a un worktree temporal que no se había
  creado.
- Los comandos siguientes corrieron en el worktree de la spec, y uno de ellos escribió
  `user.name=verifier` / `user.email=v@local` en `.git/config`.
- Ese fichero lo comparten todos los worktrees del repositorio y la otra sesión que
  trabajaba en paralelo. Durante un rato, cualquier commit de cualquier sesión habría
  salido firmado con esa identidad.
- Lo deshizo el propio verificador y no llegó a haber commits así. Pero nada en los roles
  le impedía hacerlo, ni le decía que lo contase.

Los roles del implementador y del verificador mandan escribir tests y scripts de prueba
con repos git temporales. El orquestador hace commits, crea ramas y worktrees y ejecuta
CA manuales en el repositorio real. Ninguno de los tres roles dice dónde se puede
configurar git y dónde no, ni cómo evitar que un `cd` fallido lleve los comandos al
repositorio real. Es un defecto del método (EPIC-FIX): el flujo documentado deja hacer
esto sin aviso.

Los tests del propio repo hacen `git config user.*` en repos temporales
(`core/tests/_worktrees-fixtures.mjs`, `tools/tests/pre-commit.test.mjs`…). Eso es
correcto, y la regla no lo prohíbe.

## Usuarios / roles afectados

- **sdd-implementador, sdd-verificador y sdd-orquestador**: ganan la regla en su rol.
- **Quien trabaja con varios worktrees o sesiones en paralelo**: una sesión deja de poder
  cambiar la identidad de las demás.
- **El humano**: su configuración global de git no la toca ningún rol.

## Criterios de aceptación

Convenciones de los tests:
- «Check de prosa» es el estilo de `tools/checks/prosa-gates.mjs` (SPEC-006 CA-6,
  SPEC-028 CA-2, SPEC-033 CA-6 a CA-8). Comprueba que el rol nombra cada concepto de una
  lista, no un wording exacto, y normaliza acentos, mayúsculas, marcas markdown y
  blancos. Cada concepto tiene un test negativo: se borra en una copia temporal de
  `core/roles/es/` y el check, como función y como CLI con `--raiz`, sale con código
  distinto de 0 y nombra el rol, el concepto y su id.
- «El repositorio real» es el repositorio del proyecto en el que trabaja el rol y
  cualquiera de sus worktrees, que comparten `.git/config`. «Un repo temporal» es uno
  creado para una prueba fuera de ese repositorio.

### CA-1 — La regla está en los roles del implementador, del verificador y del orquestador
- **Given**: `core/roles/es/sdd-implementador.md`, `core/roles/es/sdd-verificador.md` y
  `core/roles/es/sdd-orquestador.md` tras el cambio.
- **When**: se inspecciona su texto.
- **Then**: cada uno de los tres roles dice, una sola vez, estos conceptos:
  1. **Identidad en el comando.** Para un commit de usar y tirar (fixtures, pruebas), la
     identidad va en el propio comando, `git -c user.name=… -c user.email=… commit`, y no
     con `git config user.name` ni `git config user.email`.
  2. **Nunca en el repositorio real.** No escribe con `git config` en el repositorio real
     ni en sus worktrees, porque comparten `.git/config` con las demás sesiones.
  3. **Nunca en la configuración global ni en la de sistema** del humano (`--global`,
     `--system`).
  4. **Destino explícito en un repo temporal.** Si una prueba necesita configurar un repo
     temporal, la escritura nombra ese repo y el ámbito:
     `git -C <repo temporal> config --local …`, o el `cwd` explícito del proceso. Nunca
     el directorio en el que haya quedado un `cd`.
  5. **`cd` encadenado.** Encadena `cd X && …`, o usa `git -C X`, para que un `cd`
     fallido pare el script en vez de seguir en otro directorio.
  6. **Los repos temporales sí.** Configurar un repo temporal de prueba está permitido,
     y eso incluye los fixtures de los tests del proyecto: la regla protege el
     repositorio real.
  7. **Si pasa, lo dice.** Si ve que se ha escrito algo en la configuración de git del
     repositorio real, lo deshace y lo dice en su informe.

  Además, cada rol conserva intactas sus reglas de hoy:
  - en los tres, la precondición de `.sdd.json` (SPEC-024);
  - en el verificador, que no tiene permiso de escritura sobre código, specs ni
    documentos de verdad;
  - en el orquestador, la prohibición de editar specs, código o documentos de verdad, la
    sincronización con el remoto (SPEC-028) y el modelo de CA manual (SPEC-033).

### CA-2 — La regla se vigila mecánicamente
- **Given**: `tools/checks/prosa-gates.mjs`, con una lista nueva de conceptos (los siete
  de CA-1) que se exige a los tres roles con una función propia. Lo lanza
  `npm run check`.
- **When**: se ejecuta sobre el árbol real y sobre fixtures en un test nuevo de
  `tools/tests/`.
- **Then**:
  1. Sobre el árbol real, sale con 0, y su mensaje de éxito menciona la regla de git.
  2. Para cada uno de los tres roles y cada concepto, una copia de `core/roles/es/` sin ese concepto hace
     salir el check (función y CLI `--raiz`) con código distinto de 0. El `stderr` nombra
     el rol, el concepto y su id, y cita SPEC-036, no SPEC-033 ni SPEC-028.
  3. Cada concepto aparece una sola vez en cada rol, y sus ids son únicos.
  4. La lista es nueva y va aparte: `REGLAS_IMPLEMENTADOR`, `REGLAS_VERIFICADOR`,
     `REGLAS_ORQUESTADOR`, `REGLAS_ORQUESTADOR_MANUALES` y `REGLAS_REQUERIDAS` no
     cambian, y tampoco `checkProsaOrquestador`, `checkProsaVerificador` ni
     `checkProsaImplementador`. Así, los negativos de SPEC-028 y SPEC-033 siguen
     nombrando solo su concepto. No hay ningún fichero nuevo en `tools/checks/`:
     `check.test.mjs` fija los pasos (F-SPEC-033-3).

### CA-3 — Sin regresión, y los fixtures del repo no cambian
- **Given**: el árbol tras el cambio.
- **When**: se ejecutan `npm test` y `npm run check`, y se mira `git diff` contra la base.
- **Then**:
  1. Los dos pasan en verde.
  2. `prosa-gates.test`, `prosa-ca-manual.test`, `regla-salvedad.test`, `check.test`,
     `roles-fuente-unica` y `descripcion-fuente-unica` pasan sin cambiar sus aserciones.
  3. Ningún test ni fixture existente de `core/tests/`, `tools/tests/` y
     `adapters/*/tests/` cambia. Los que hacen `git config` en repos temporales siguen
     igual, porque la regla los permite (CA-1.6).
  4. `core/roles/es/_descripciones.json` y los bootstraps de los adaptadores no cambian
     (RN-06, RN-11). Solo cambian los tres ficheros de rol de CA-1.

### CA-4 — CHANGELOG (CE-FIX-2)
- **Given**: `CHANGELOG.md` tras el cambio.
- **When**: el verificador lo inspecciona.
- **Then**: bajo «Corregido» de la sección «[Sin publicar]» hay una entrada que cita
  SPEC-036 y dice:
  - qué se rompía: un rol podía escribir la identidad de git en el `.git/config` que
    comparten todos los worktrees;
  - desde cuándo: desde siempre, porque los roles no lo decían;
  - qué cambia para quien actualiza: la regla está en los roles del implementador, del
    verificador y del orquestador, y no hay nada que hacer en el proyecto.

## Entidades y reglas afectadas

- **RN-06**: la regla vive solo en el cuerpo de `core/roles/es/sdd-implementador.md`,
  `core/roles/es/sdd-verificador.md` y `core/roles/es/sdd-orquestador.md`.
- **RN-11**: `_descripciones.json` no se toca.
- **RN-01 y RN-10**: ni `core/roles/` ni `tools/checks/` son rutas vigiladas, pero el
  trabajo va en `ft/SPEC-036-…` con la spec aprobada, como cualquier spec.
- **ADR-012** (verificabilidad de la prosa por presencia de conceptos). **ADR-009**
  (política de escritura del verificador) no cambia.
- Términos de `docs/fundacion/dominio.md`: rol, ledger, fuente única.

## Fuera de alcance

- **Una barrera mecánica** (un hook o el pre-commit que vigile `user.name` /
  `user.email` del repositorio). La garantía es de prosa, como en SPEC-006, SPEC-028 y
  SPEC-033.
- **La regla en los demás roles** (arquitecto, producto, documentalista, como-vamos):
  hacen commits de documentos o solo leen, y no ejecutan pruebas ni montan worktrees.
- **Reescribir los fixtures existentes** que usan `git config` sin `--local` en repos
  temporales: la regla los permite (CA-1.6, CA-3.3).
- **`npm run hooks:install`**, que escribe `core.hooksPath` en el repositorio real: lo
  ejecuta el humano al preparar el repo, no un rol.
- Los roles en gl y ca, que aún no existen.

## Decisiones del gate

Decididas por Alberto Fojo el 2026-12-14.

1. **También se prohíben `--global` y `--system`** (CA-1.3). La propuesta de la entrada
   70 dejaba pasar `--global`, pero la configuración global es la identidad del humano
   en todos sus repos y ningún rol la toca.
2. **La regla se aplica a tres roles**: implementador, verificador y orquestador. El
   orquestador hace commits, crea ramas y worktrees y ejecuta CA manuales en el
   repositorio real. Su lista nueva va aparte de `REGLAS_ORQUESTADOR` y
   `REGLAS_ORQUESTADOR_MANUALES`, que no cambian (CA-2.4).
3. **Los fixtures de hoy no se tocan.** Siguen escribiendo en repos temporales sin
   `--local`, porque ya fijan su `cwd` a un temporal creado con `mkdtemp`. La regla
   pide destino explícito (`-C` o `cwd` del proceso) y ámbito `--local` para lo que un
   rol escriba a partir de ahora.
4. **La garantía es de prosa**, como en SPEC-006, SPEC-028 y SPEC-033. Una barrera
   mecánica queda fuera de alcance.
