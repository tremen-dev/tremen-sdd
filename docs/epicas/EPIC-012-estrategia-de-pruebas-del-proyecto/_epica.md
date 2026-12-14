---
id: EPIC-012
tipo: epica
estado: borrador
historial:
  - {estado: borrador, fecha: 2026-12-14, por: sdd-producto}
---
# EPIC-012 — Estrategia de pruebas del proyecto

## Objetivo
Que cada proyecto declare **cómo se prueba**, y que el implementador y el
verificador lo usen en lugar de suponer «la suite completa»:
- qué se ejecuta por CA, qué se ejecuta al final y qué es la suite completa;
- qué tests son críticos y cómo se marcan;
- cuándo basta una ejecución parcial.

**Por qué**: el rol del implementador dice «la suite completa una vez al
final» y el del verificador «la suite». xana-pensa ya no trabaja así
(`docs/mejoras-propuestas.md`, entrada 74, tremen-sdd 0.5.0):
- pasa los tests afectados por el diff más un conjunto crítico;
- la suite completa corre de noche;
- su marca local de árbol verificado acepta una ejecución parcial.

Todo eso tuvo que ir en el `CLAUDE.md` del proyecto, porque los roles no tienen
dónde leerlo. Era además lo que pedía el dueño de entrada: «que las skills de
tremen-sdd sean conscientes de esto y los tests nuevos tengan la marca de
crítico o no». Y la suite completa es la que tumba la máquina cuando corren dos
a la vez (16, 38, en EPIC-009).

**Por qué en "Después"**: toca el esquema de `.sdd.json` (ADR-019) y la prosa de
dos roles. Va detrás de EPIC-008, que está cambiando esos mismos roles. Va
también detrás de EPIC-009: su cerrojo de ejecuciones pesadas necesita saber
qué es «pesado», y esta épica lo puede declarar.

## Criterios de éxito
- **CE-1 — La estrategia se declara una vez.** `.sdd.json` admite una clave
  opcional con los comandos de prueba del proyecto (por CA, final, comprobación
  y completa) y la etiqueta de los tests críticos. Sin la clave, los roles se
  comportan como hoy.
- **CE-2 — Los roles la usan.** Con la clave declarada, el implementador y el
  verificador ejecutan lo que dice el proyecto en cada momento, no «la suite
  completa». El check de prosa lo comprueba, como en SPEC-006 y SPEC-033.
- **CE-3 — Un test nuevo nace clasificado.** Al crear un test, el implementador
  decide si es crítico según el criterio que el proyecto enlaza desde
  `.sdd.json` y lo anota en el ledger.
- **CE-4 — El veredicto dice qué se ejecutó.** El ledger del verificador nombra
  qué comandos de la estrategia pasó y cuáles no, para que un GREEN con
  ejecución parcial se distinga de uno con la suite completa.

## Alcance
- Dentro (las entradas de `docs/mejoras-propuestas.md` que cubre):
  - 74: estrategia de pruebas configurable y marca de test crítico.
- Fuera (aparcado a propósito, no por descuido):
  - **Elegir qué tests afecta un diff.** Es herramienta de cada proyecto y de
    cada lenguaje. El método recibe el comando, no lo calcula.
  - **El cerrojo de ejecuciones pesadas** (16, 38): es de EPIC-009.
  - **Suites que tocan entornos reales** (19): es de EPIC-011.
  - **Fallos intermitentes ajenos a la spec** (87): regla aparte en el rol del
    implementador. Va a EPIC-MANT.

## Specs
<!-- El estado por spec vive en el frontmatter de cada spec; el tablero agregado se regenera con /sdd-tablero (docs/tablero.md). No mantengas listas de specs a mano aquí. -->
Desglose orientativo (lo decide sdd-arquitecto):
1. La clave de `.sdd.json` y su esquema (CE-1). Probablemente con ADR.
2. Prosa del implementador y del verificador con su check (CE-2, CE-3, CE-4).

## Riesgos
- **Un solo proyecto.** La entrada viene de xana-pensa. Conviene contrastar el
  formato de la clave con artica antes de aprobar.
- **Un GREEN más débil.** Si el verificador puede pasar solo un subconjunto, el
  GREEN dice menos que hoy. CE-4 lo hace visible, pero la decisión de cuánto
  basta es del proyecto y tiene que estar escrita.
- **Esquema de `.sdd.json`.** Una clave nueva mal tipada cierra los gates
  (ADR-019). Es lo correcto, pero hay que diseñarla pensando en ello.
