---
id: EPIC-011
tipo: epica
estado: borrador
historial:
  - {estado: borrador, fecha: 2026-12-14, por: sdd-producto}
---
# EPIC-011 — Entornos reales y efectos fuera del repo

## Objetivo
Que lo que el método hace **fuera del repo** (en staging, en producción, en
cuentas de prueba, en un dispositivo) esté declarado, tenga dueño y se pueda
auditar, igual que ya lo está lo que pasa dentro del repo:
- que una suite no toque un entorno real por descuido;
- que las cuentas y los datos de prueba estén inventariados;
- que lo pendiente de desplegar por entorno se vea sin reconstruirlo a mano;
- que lo que solo puede hacer una persona esté escrito, para que la siguiente
  sesión no lo vuelva a intentar.

**Por qué**: xana-pensa (tremen-sdd 0.5.0) trabaja con staging y producción
reales, y el método no tiene vocabulario para ellos
(`docs/mejoras-propuestas.md`):
- Una prueba encontró credenciales en el entorno y escribió en el Firestore de
  staging (19, incidente F-SPEC-044-1).
- Cuatro specs seguidas escribieron sus CA manuales sobre una banda y unas
  cuentas que en staging no cumplían lo que suponían. Cada implementador y cada
  verificador lo descubrió de nuevo (83).
- Al autorizar el despliegue, hubo que reconstruir comparando entornos lo que
  faltaba en producción: 18 funciones y 4 políticas TTL que ningún ledger
  nombraba (84).
- Un paso autorizado por el dueño lo negó el harness al agente. Lo correcto fue
  parar y pedírselo al humano, pero no hay dónde dejarlo dicho (96).

**Por qué en "Después"**: va detrás de EPIC-008, EPIC-009 y EPIC-010.
- EPIC-008 deja la receta de los CA manuales (`recetaManuales`, ADR-020 §9) y el
  registro externo (ADR-021). Esta épica se apoya en ellos y no debe
  duplicarlos.
- EPIC-010 decide quién es dueño de cada acción hacia fuera y dónde se anotan
  los efectos externos de un subagente (86). Las dos épicas tienen que encajar.

Lo urgente de la 19 (que una suite no escriba en un entorno real) puede subir
como spec suelta de EPIC-FIX si vuelve a pasar antes de que esta épica entre.

## Criterios de éxito
- **CE-1 — Ninguna suite toca un entorno real sin declararlo.** Los roles del
  implementador y del verificador corren las suites sin credenciales de
  entornos reales. Si un CA las necesita, la spec lo declara como CA manual. El
  verificador comprueba la regla igual que el lint (19).
- **CE-2 — Las cuentas y los datos de prueba tienen inventario.** El proyecto
  puede declarar un documento con las cuentas, sus roles, en qué datos están y
  qué se puede tocar. El arquitecto lo cita en los CA manuales y quien lo
  encuentra desfasado lo corrige (83, amplía la 22).
- **CE-3 — Lo pendiente de desplegar se ve por entorno.** Una spec puede
  declarar qué despliega y en qué entorno está, y `sdd-como-vamos` lista lo
  pendiente por entorno sin comparar entornos a mano (84).
- **CE-4 — Lo que siempre hace una persona está escrito.** El proyecto puede
  declarar los pasos que son siempre del humano, con su receta, aunque estén
  autorizados. El arquitecto los lee al escribir los CA manuales y el
  orquestador al planificarlos (96, la 21 vista desde el orquestador).

## Alcance
- Dentro (las entradas de `docs/mejoras-propuestas.md` que cubre):
  - 19: suites sin credenciales de entornos reales.
  - 83: inventario de cuentas y datos de prueba.
  - 84: deuda de despliegue entre entornos.
  - 96: pasos que siempre hace el humano.
  - Las recurrencias de la 97 que caen aquí (la 83: cuentas y bandas
    desechables que se borraron a mano, sin inventario).
- Fuera (aparcado a propósito, no por descuido):
  - **Desplegar desde el método.** El método declara y lista; no despliega ni
    compara entornos por su cuenta.
  - **La tabla de efectos externos de un subagente** (86): es de EPIC-010, que
    decide quién es dueño de cada acción hacia fuera. Esta épica la usa.
  - **La receta y el registro de los CA manuales**: son de EPIC-008. Esta épica
    los amplía, no los rehace.
  - **Herramientas de cada plataforma** (Firebase, consolas, adb). El contrato es
    agnóstico.

## Specs
<!-- El estado por spec vive en el frontmatter de cada spec; el tablero agregado se regenera con /sdd-tablero (docs/tablero.md). No mantengas listas de specs a mano aquí. -->
Desglose orientativo (lo decide sdd-arquitecto):
1. Regla de suites sin credenciales y su comprobación por el verificador (CE-1).
2. Inventario de datos de prueba y pasos siempre humanos, como documentos del
   proyecto declarados en `.sdd.json` (CE-2, CE-4). Puede salir junto a la
   receta de EPIC-008.
3. Despliegue por entorno en el frontmatter y en `sdd-como-vamos` (CE-3).

## Riesgos
- **Sesgo de muestra.** Las cuatro entradas vienen de un único proyecto
  (xana-pensa) con una plataforma concreta. Antes de aprobar, conviene comprobar
  que el contrato sirve a un proyecto sin staging propio (artica).
- **Solape con EPIC-008 y EPIC-010.** La receta (22), las precondiciones (21) y
  los efectos externos (86) ya tienen destino. Si esta épica no se apoya en
  ellos, el método acabará con tres sitios para lo mismo.
- **Campos nuevos en `.sdd.json`.** Cualquier clave nueva entra en el esquema de
  ADR-019 y, mal tipada, cierra los gates. Es la decisión correcta, pero hay
  que tenerla en cuenta al diseñarlas.
