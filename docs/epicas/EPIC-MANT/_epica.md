---
id: EPIC-MANT
tipo: epica
estado: aprobada
historial:
  - {estado: borrador, fecha: 2026-12-14, por: sdd-producto}
  - {estado: aprobada, fecha: 2026-12-14, por: Alberto Fojo}
aprobada-por: Alberto Fojo
---
# EPIC-MANT — Mantenimiento del metodo

## Objetivo
Épica **bucket** y permanente, como EPIC-FIX (vía sancionada
`scaffold --id EPIC-MANT`, `EPICAS_BUCKET` en `core/scripts/scaffold.mjs`). No
nace de una idea de producto: agrupa **mejoras pequeñas de uso** del método que
no son defectos y no justifican una épica propia, para que cada una entre por
el pipeline (spec, TDD, verificación, gate humano) sin inventar una épica cada
vez.

**Por qué ahora**: la triage de `docs/mejoras-propuestas.md` del 2026-11-23 ya
mandó aquí varias entradas, pero la épica no existía y se quedaron anotadas en
el roadmap. Algunas se repiten en cada sesión de los proyectos usuarios:
- la 20 (fijar el `model` de cada agente) volvió en las tres sesiones de
  diciembre de xana-pensa (79, 89, 97);
- la 41 (`estado.mjs` no acepta `SPEC-NNN`) volvió a fallar el 2026-11-24 y el
  2026-12-04 (68, 89), y sigue igual en el fuente.

## Criterios de éxito
- **CE-MANT-1**: cada entrada alojada aquí se cierra con su spec, sus CA
  testables y su ledger, sin degradar ningún invariante del método.
- **CE-MANT-2**: una entrada que se repite en dos triages seguidas sin spec se
  prioriza en la siguiente ola, en vez de seguir acumulando recurrencias.

## Alcance
- Dentro: mejoras de uso del método, del tooling y de la prosa de los roles con
  alcance claro, cada una gobernada por su spec. Primeros inquilinos (entradas de
  `docs/mejoras-propuestas.md`):
  - 10: `sdd-init` genera `.gitattributes` (saltos de línea en Windows).
  - 20: el `model` de cada agente, fijado en el adaptador o leído de
    `.sdd.json`.
  - 41 y 52: `estado.mjs` acepta `SPEC-NNN`/`ADR-NNN` y tiene `--help`.
  - 87: regla del implementador ante un test intermitente que la spec no toca
    (repetir aislado y con la suite; si pasa, follow-up y no bloquea).
- Fuera (aparcado a propósito, no por descuido): defectos (EPIC-FIX); features y
  cambios del modelo (sus épicas de producto); refactors de infraestructura sin
  uso detrás (EPIC-INFRA).

## Specs
<!-- El estado por spec vive en el frontmatter de cada spec; el tablero agregado se regenera con /sdd-tablero (docs/tablero.md). No mantengas listas de specs a mano aquí. -->

## Riesgos
- **Cajón de sastre.** Cada spec debe justificar por qué es mantenimiento (uso
  observado, alcance claro) y no una feature encubierta que merece épica.
- **Frontera con EPIC-FIX.** La 41 se repite tanto que roza el defecto. Si una
  entrada rompe un flujo documentado, es un fix y va a EPIC-FIX.
