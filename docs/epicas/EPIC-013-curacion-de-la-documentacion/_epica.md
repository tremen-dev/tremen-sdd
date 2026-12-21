---
id: EPIC-013
tipo: epica
estado: aprobada
historial:
  - {estado: borrador, fecha: 2026-12-20, por: sdd-producto}
  - {estado: aprobada, fecha: 2026-12-21, por: Alberto Fojo}
aprobada-por: Alberto Fojo
---
# EPIC-013 — Curación de la documentación

## Objetivo
Que quien lea un ADR encuentre **la decisión vigente, completa y en un solo
sitio**, y que los agentes gasten lo menos posible en leerla. Hoy una decisión se
corrige creando otro ADR, porque RN-04 prohíbe editar el aprobado. El original
sigue diciendo lo que ya no vale, y saber qué rige obliga a leer la cadena entera.

**Por qué ahora**: lo pide el humano (2026-12-20), que usa el método en muchos
proyectos y ve crecer la documentación a base de ficheros que corrigen a otros.
Medido en este repo ese día:
- 25 ADR que suman 317 KB, y el rol del arquitecto manda leer «los ADR
  existentes» antes de decidir.
- El encaje de Antigravity está repartido en tres: ADR-025 sustituye puntos de
  ADR-013 y de ADR-014, y ADR-014 sustituye el §2 de ADR-013. Suman 27 KB, y
  ADR-013 sigue nombrando `hooks/hooks.json`, que Antigravity no lee.
- ADR-010 anula parte de ADR-001 §5, y ADR-001 no lo dice.

En los proyectos se ha visto lo mismo: entradas 42, 53 y 64 de
`docs/mejoras-propuestas.md`.

**La regla que no se negocia**: la curación **mueve decisiones, nunca las toma**.
Solo aplica al original lo que otro artefacto ya aprobado dice que cambia.

## Criterios de éxito
- **CE-1 — El piloto demuestra que compensa.** Se consolidan a mano ADR-013,
  ADR-014 y ADR-025, como estudio y sin tocar `docs/adr/`. El estudio da el
  tamaño antes y después, y una tabla con cada regla de los tres y su destino:
  vigente, sustituida (y por cuál) o razonamiento que va al archivo. Ninguna
  regla vigente falta ni cambia de sentido. Con eso, el humano decide si la épica
  sigue.
- **CE-2 — Una decisión, un sitio.** Tras curar, el ADR original contiene la
  decisión vigente entera, y ningún ADR fuera del archivo contradice a otro que
  lo corrija.
- **CE-3 — Nada se pierde.** El texto original y los ADR absorbidos quedan en un
  archivo que los roles no leen por defecto. Una cita antigua («ADR-025 §2») se
  puede seguir hasta el texto que citaba y hasta el ADR vigente. Los ids
  absorbidos no se reutilizan.
- **CE-4 — Las referencias vivas apuntan a lo vigente.** Se actualizan las del
  código, la fundación, la arquitectura y los artefactos abiertos. Los artefactos
  cerrados no se tocan: son registro de su momento. Una comprobación automática
  falla si una referencia viva apunta a un ADR absorbido.
- **CE-5 — Cada curación pasa por el humano.** Termina en un PR que dice, regla a
  regla, qué se ha movido y adónde. Lo redacta un rol y lo comprueba otro. Si dos
  ADR chocan y ninguno dice corregir al otro, no se resuelve: se pregunta.
- **CE-6 — Se cura a tiempo y sin gasto en vacío.** La curación se propone al
  cerrar la spec que trae la corrección. Un repaso planificado, semanal por
  defecto, recoge lo que se escape. Antes de lanzar ningún agente, un script dice
  si hay algo que curar; si no lo hay, no se gasta nada.
- **CE-7 — Los agentes leen menos.** Los roles leen por defecto solo los ADR
  vigentes. Se mide en este repo y en un proyecto real, antes y después. La meta
  en cifras se fija con el resultado del piloto, no antes.

## Alcance
- Dentro:
  - Consolidar ADR que corrigen a otros, del todo o en parte.
  - Acortar los ADR vigentes, llevando al archivo el contexto largo y las
    alternativas rechazadas.
  - El cambio de RN-04 y de lo que FOUNDATION dice de los «ADR inmutables», con
    su ADR y aprobación humana.
  - Las entradas 42, 53 y 64 de `docs/mejoras-propuestas.md`, que vienen de
    EPIC-010 CE-5: sustitución y enmienda de ADR, también desde una spec.
- Fuera (aparcado a propósito, no por descuido):
  - **Reescribir specs, ledgers o evidencia cerrados**: dicen lo que se aprobó y
    se comprobó entonces.
  - **Fusionar sin un humano**, aunque la curación sea planificada.
  - **Curar specs, roadmap y `mejoras-propuestas.md`**: también crecen, pero
    primero hay que ver si el modelo funciona con los ADR.
  - **Drift entre la documentación y el código**: es de EPIC-005.
  - **Texto de estado anterior en artefactos cerrados**: sigue en EPIC-010 CE-4.

## Specs
<!-- El estado por spec vive en el frontmatter de cada spec; el tablero agregado se regenera con /sdd-tablero (docs/tablero.md). No mantengas listas de specs a mano aquí. -->
Desglose orientativo (lo decide sdd-arquitecto):
1. Piloto a mano con ADR-013, ADR-014 y ADR-025 (CE-1). **Punto de corte**: las
   demás no se escriben hasta que el humano vea el resultado.
2. ADR del modelo de curación, con el cambio de RN-04, el archivo y las
   referencias (CE-2, CE-3, CE-4).
3. Roles y gate de la curación (CE-5, CE-7).
4. Detección de lo pendiente y repaso planificado (CE-6).

## Riesgos
- **Cambiar una decisión sin querer al resumirla.** Es el riesgo principal. Lo
  cubren la tabla regla a regla, el segundo rol y el PR, y el piloto tiene que
  probar que basta.
- **El ahorro puede ser menor de lo esperado.** Hipótesis a validar: en este repo
  pesa más acortar los ADR vigentes que fusionarlos, porque pocos corrigen a
  otro. Por eso el piloto mide antes de construir.
- **Toca la constitución del método.** RN-04 está también en las plantillas que
  reciben los proyectos. Hay que decidir qué pasa con los que ya usan el método.
- **Conflictos con ramas abiertas** que citen o editen un ADR mientras se cura.
- **Planificar depende del harness.** No todos pueden lanzar tareas solos; el
  método no puede exigirlo (RN-03).
