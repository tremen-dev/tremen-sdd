---
tipo: roadmap
---
# Roadmap — tremen-sdd

> Curado por sdd-producto. Secuencia de épicas, horizonte y criterios de corte.
> El estado fino por spec vive en el tablero; aquí vive la INTENCIÓN.

## Ahora (en curso)
- **EPIC-004 — Distribución del artefacto a runtime**: que un equipo de
  tremen.dev instale y actualice tremen-sdd en su harness **sin clonar el repo ni
  construir nada**. Sube de "Después" a "Ahora" (2026-07-27) y va **detrás del
  cierre de EPIC-003**: los tres adaptadores ya existen y son construibles, pero
  ninguno es *instalable* — el equipo interno que empujó EPIC-003 no tiene forma
  de usarlo salvo clonando. Es, además, la última pieza `[ABIERTO]` de
  `contexto.md` que no depende de terceros (SPEC-013 sí depende de la cuenta de
  Kimi). Audiencia decidida en el gate: **interna**; la apertura a terceros que
  la visión deja como puerta abierta no entra. Canal: GitHub de la organización.
  **Estado (2026-07-28)**: SPEC-016 `hecho` — el mecanismo existe, `v0.5.0` está
  construida y preparada, pendiente solo del push que la publica. Quedan las
  specs de automatización en CI, procedimientos por harness y trazabilidad.
  **Estado (2026-12-15)**: `v0.6.1` está publicada: la rama `release` de
  `origin` apunta a su commit (38bbb53, «publica: tremen-sdd v0.6.1»), con la
  etiqueta `v0.6.1` y su Release en GitHub. La anterior, `v0.6.0` (2026-12-14),
  salió como 0.6.0 y no como 0.5.1 por decisión del humano: SPEC-029 cambia
  comportamiento (un `.sdd.json` mal tipado cierra los gates).
  La etiqueta `v0.5.1` es el bump de SPEC-023 y nunca se publicó.
- **EPIC-005 — Fundación y documentación sin drift**: que la fundación, el
  glosario y la puerta de entrada digan lo que el repo es, y que dejar de
  decirlo vuelva a costar trabajo. Entra en "Ahora" (2026-07-28) **junto a
  EPIC-004, no por delante**: se alimenta de ella —CE-3 documenta la instalación
  que EPIC-004 acaba de hacer posible— y llega ahora porque por primera vez va a
  leer el README gente que no ha clonado el repo.
  El diagnóstico lo produjeron EPIC-003 y EPIC-004 al ejercerse: un inventario
  cerrado de discrepancias localizadas con fichero y línea, cinco de ellas en el
  glosario que define los términos del método. La causa raíz es estructural y es
  lo que
  convierte esto en épica y no en una tanda de correcciones: **`core/` tiene
  diez checks vigilándolo y la fundación no tiene ninguno**.
- **EPIC-007 — Multi-idioma: galego y catala** (`aprobada` 2026-10-26): que un proyecto
  trabaje con tremen-sdd entero en gl o en ca, con roles, plantillas y mensajes
  de scripts y hooks en su idioma, y que CI bloquee si las traducciones se
  desalinean del español. Entra en "Ahora" (2026-10-26) **en paralelo** a
  EPIC-004/005, por decisión del humano: lo pide un proyecto real. Galego va
  primero; català entra después como prueba de que añadir un idioma es barato.
  Levanta un aparcamiento de FOUNDATION ("multi-idioma de roles, solo `es`"),
  así que la primera spec trae un ADR.
  **Tensión que hay que vigilar**: EPIC-005 todavía está corrigiendo la prosa en
  es. Lo que se traduzca antes de que cierre habrá que corregirlo tres veces.
  Conviene que la traducción de roles vaya detrás de las correcciones de
  EPIC-005 que toquen roles, aunque el mecanismo pueda empezar ya.
- **EPIC-008 — Modelo de CA manual** (`aprobada` 2026-11-26): que un CA manual
  diga quién lo ejecuta, qué necesita del humano, cómo se comprueba su
  resultado y si bloquea el cierre, y que su evidencia se pueda registrar sin
  repetir la verificación completa.
  - **Origen**: la triage de `docs/mejoras-propuestas.md` (entradas de artica,
    xana-pensa y god-pain con 0.5.0; 1-60 triadas el 2026-11-23, 61-68 el
    2026-11-26 y 69-97 el 2026-12-14).
  - **Por qué entra en «Ahora» aunque ya hay tres épicas abiertas**: es la fuente
    de coste más repetida en los proyectos reales. Son 16 entradas, y cada una
    cuesta rondas completas del verificador o un fallo en producción que no se
    detectó (entrada 28).
  - **Tensión con EPIC-007**: si la paridad bloqueante (SPEC-026) entra antes,
    cada cambio de rol o de plantilla de esta épica se hace tres veces (es, gl y
    ca).
  - **Estado (2026-12-15)**: SPEC-030, SPEC-032 y SPEC-033 en `hecho` (la última,
    PR #39). Los roles ya usan el modelo: veredicto PARCIAL, ronda acotada que
    lee el commit verificado del ledger y orquestador que reúne los manuales.
    La cuarta pieza, pasos tras el merge (CE-6, con las entradas 75, 77, 85, 92
    y 94 de la triage del 2026-12-14), se partió en dos con ADR-023: SPEC-037
    (casillas del ledger, tablero y `sdd-como-vamos`) y SPEC-038 (evidencia
    tardía y PR de cierre), las dos en `hecho`. Con eso, todas las specs de la
    épica están en `hecho`; cerrarla es decisión del humano. Al despachar
    SPEC-026, el orquestador debe avisar de que su invariante respeta las
    marcas `sdd-seccion` de SPEC-033 (decisión del gate de SPEC-033).
- **Arreglos sueltos de la triage (sin épica, a EPIC-FIX/EPIC-MANT)**: lo que
  tiene alcance claro y no necesita épica va directo a sdd-arquitecto.
  - **EPIC-FIX**:
    - 11: resuelta por SPEC-031 (`hecho`): el historial conserva las notas con
      comas y comillas.
    - 69: resuelta por SPEC-034 (`hecho`): los hooks resuelven la raíz desde
      el fichero editado, no desde el directorio de la sesión, así que en un
      worktree `calidad.mjs` y `require-spec.mjs` juzgan su propio árbol y su
      propia rama.
    - 71: resuelta por SPEC-034 (`hecho`, CA-5): el hook de calidad ya no
      excluye los `.ledger.md` y valida el ledger tocado junto con su spec, así
      que un ledger roto se detecta al editarlo y no en el cierre del
      documentalista.
    - 70: resuelta por SPEC-036 (`hecho`): los roles no escriben en la
      configuración de git del repositorio real (`git -c` para commits
      desechables, `cd X && …` encadenado).
    - La 19 (suites sin credenciales de entornos reales) pasa a EPIC-011. Si
      vuelve a pasar antes de que entre esa épica, sube como spec suelta aquí.
  - **EPIC-MANT** (creada y `aprobada` el 2026-12-14, permanente como EPIC-FIX):
    - 10: `sdd-init` genera `.gitattributes`; se ha repetido 4 veces.
    - 20: el `model` se fija en el frontmatter de cada agente. Volvió en las
      tres sesiones de diciembre (79, 89 y 97).
    - 41 y 52: resueltas por SPEC-035 (`hecho`): `estado.mjs` acepta el id del
      artefacto y explica su uso.
    - 87: regla del implementador ante un test intermitente ajeno a la spec.
  - **Publicar 0.6.0** (2026-12-14): sale con SPEC-024 a SPEC-036. **Antigravity
    no viaja en el artefacto**: `tools/publica.mjs` (`HARNESSES`) solo empaqueta
    claude-code, kimi-code y opencode, porque EPIC-006 no tocó la publicación. El
    humano decidió publicar igualmente y decirlo en el CHANGELOG. Va a EPIC-FIX
    como spec propia para la versión siguiente a 0.6.1, que tampoco lo lleva
    (decisión del humano, 2026-12-15). Hay que tocar `publica.mjs`, sus
    tests y el README generado. `docs/arquitectura.md` ya dice que la rama
    publicada lo contiene, y hoy no es cierto.
  - **Publicar 0.6.1** (2026-12-15): sale con SPEC-037, SPEC-038 y SPEC-040.
    SPEC-039 solo cambia tests internos y no lleva entrada en el CHANGELOG.
  - **Tests de CHANGELOG atados a la primera sección** (EPIC-MANT): resuelto por
    SPEC-039 (`hecho`): buscan la sección que contiene su entrada, así que abrir
    la de la siguiente versión no los rompe.
  - La entrada más repetida (13, numeración entre ramas, 6 veces) la cubrió
    SPEC-028 (EPIC-FIX, ADR-018), en `hecho` y fusionada en `main` (PR #30),
    junto a SPEC-027 y SPEC-029 de la misma ola (PR #29 y #31).

## Cerradas
- **EPIC-003 — Adaptador opencode con paridad completa** — `hecho` 2026-07-27
  (Alberto Fojo), **cerrada limpia**: los 4 criterios cumplidos, 5 specs en
  `hecho`. CE-1/CE-2/CE-3 los cerró SPEC-014 ejerciendo el pipeline completo
  contra el CLI real de opencode 1.18.5, en dos rondas. CE-4 lo cierra SPEC-015:
  la guía "Añadir un harness" incorpora opencode y registra seis desviaciones.
  Tercer harness operativo sobre el mismo núcleo, sin que `core/` ganara una sola
  dependencia hacia opencode.
  **Lo que esta épica desmintió, y conviene no olvidar**: la promesa de EPIC-001
  CE-5 de que añadir un harness es "una lista cerrada de piezas de adaptador"
  nunca fue cierta — `package.json`, `tools/check.mjs`, `tools/checks/*` y
  `tools/tests/*` se tocaron **las tres veces**. La guía lo dice ahora por
  escrito, con una segunda lista explícita de puntos de integración. La promesa
  que sí aguanta, verificada tres veces por el check `nucleo-aislado`, es la
  otra: **sin tocar el núcleo**.
  Residual heredado, no creado aquí: la deuda de `layout.mjs` (F-SPEC-015-2) sale
  a EPIC-FIX con spec propia.
- **EPIC-002 — Higiene del proceso y tooling del método** — `hecho` 2026-07-27
  (Alberto Fojo), **cerrada limpia**: los 4 criterios cumplidos con evidencia.
  CE-1, barrera estructural de gates ejercida adversarialmente (SPEC-006); CE-2,
  el tablero indexa los 9 ADRs (SPEC-007); CE-3, `linter:"auto"` sin config ya no
  invoca al linter (SPEC-008, adversarial contra `dist/`); CE-4, verificado
  contra el run de CI 30250203839 en `main` — `checkout@v7`/`setup-node@v7`/node
  22, cero avisos de deprecación.
  **Matiz honesto sobre CE-3**: está arreglado en el **fuente**, no en el runtime
  instalado — el propio ledger de SPEC-008 anota que el hook `calidad.mjs`
  cacheado seguía ladrando durante la implementación. No es residual de esta
  épica (su alcance era el fuente): es precisamente la carencia que **EPIC-004**
  existe para eliminar. EPIC-002 ya declaraba la deuda de distribución fuera de
  alcance con la frase "mayor, su propia épica"; esa épica es EPIC-004.

## Cerradas (con residual)
- **EPIC-001 — tremen-sdd multi-harness** — `hecho` 2026-07-26 (Alberto Fojo),
  **cerrada con residual**. 5 specs en `hecho` y 4/5 criterios cumplidos; el
  adaptador Kimi está construido, aprobado y con smoke test (SPEC-003). **CE-2 NO
  se verificó en runtime**: ejercer el pipeline end-to-end contra el **CLI real de
  Kimi** quedó bloqueado por dependencia externa (no hay cuenta de Kimi Code; el
  plan gratuito no da acceso). No se marca como cumplido: es residual explícito,
  rastreado por **SPEC-013** (`bloqueada`) — ver follow-up abajo.

## Después (comprometido, sin empezar)
- **Verificación de CE-2 contra el CLI real de Kimi** (follow-up del cierre de
  EPIC-001): ejecutar **SPEC-013** (escrita y aprobada, hoy `bloqueada`) el día que
  haya una cuenta de Kimi Code disponible. Cierra el único residual con el que se
  cerró EPIC-001. Depende de: acceso a Kimi Code.
- **EPIC-009 — Trabajo en paralelo e integración** (`borrador` 2026-11-23): que
  trabajar varias specs a la vez no cueste integración manual.
  - Qué cubre: el tablero en conflicto (5 de 5 integraciones), suites pesadas
    que se tumban entre sí (3 veces), la integración tras el GREEN sin dueño,
    renumerar a mano, fusionar dos specs (62, desde el 2026-11-24) y el orden
    de fusión de una ola.
  - **Dependía de SPEC-028** (scaffold consulta los refs, ADR-018), ya en
    `hecho`. Antes de aprobarla hay que comprobar que su CE-4 encaja con el
    contrato de `scaffold.mjs` que dejó SPEC-028.
- **EPIC-010 — Dueños y artefactos sin drift** (`borrador` 2026-11-23): que cada
  fichero y cada acción tengan un dueño escrito, y que los artefactos cerrados
  no digan cosas falsas.
  - Qué cubre: quién hace commit, quién mantiene `CLAUDE.md`, el traspaso y el
    mandato del orquestador, el merge delegado, los trailers, «Cómo retomar»
    viejo. Desde el 2026-11-24 también: enmendar una spec en curso sin firmas
    prestadas (61), dónde va una decisión cuya spec ya está en `hecho` (63) y no
    entregar a revisión con un CA pendiente del dueño (67). Los ADR sustituidos
    o enmendados (42, 53 y 64) pasaron a EPIC-013 el 2026-12-20.
  - Casi todo es prosa y cuesta menos que EPIC-008, pero el impacto por
    incidente es menor.
  - **Va detrás de EPIC-008**, que fija quién ejecuta los CA manuales y quién
    registra su evidencia.
  - Desde la triage del 2026-12-14 cubre también la aprobación por delegación
    con herramienta (80), la marca de las decisiones delegadas (81), las
    acciones externas de la verificación aprobadas en el gate (72), la tabla de
    efectos externos de un subagente (86) y la descripción del PR que se queda
    vieja (93). Con el mandato delegado como forma habitual de trabajar en
    xana-pensa, gana peso frente a EPIC-009.
- **EPIC-009, ampliada en la triage del 2026-12-14**: un único push al final
  (73), no lanzar al verificador mientras espera la CI (78), dónde van los
  worktrees (90), un cerrojo con nombre para un recurso compartido (95) y
  cambiar el título de una spec sin moverla (88).
- **EPIC-011 — Entornos reales y efectos fuera del repo** (`borrador`
  2026-12-14): que lo que el método hace fuera del repo esté declarado, tenga
  dueño y se pueda auditar.
  - Qué cubre: suites sin credenciales de entornos reales (19, que ya causó un
    incidente en staging), inventario de cuentas y datos de prueba (83),
    despliegue pendiente por entorno (84) y pasos que siempre hace una persona
    (96).
  - **Va detrás de EPIC-008 y EPIC-010**: se apoya en la receta y el registro
    de manuales (EPIC-008) y en los efectos externos de un subagente
    (EPIC-010), y no debe duplicarlos.
  - Las cuatro entradas vienen de xana-pensa. Antes de aprobarla hay que
    contrastarla con un proyecto sin staging propio (artica).
- **EPIC-012 — Estrategia de pruebas del proyecto** (`borrador` 2026-12-14):
  que el proyecto declare cómo se prueba (por CA, al final, la suite completa,
  los tests críticos) y que el implementador y el verificador lo usen en lugar
  de «la suite completa» (74).
  - Toca el esquema de `.sdd.json` (ADR-019) y dos roles. **Va detrás de
    EPIC-008**, que está cambiando esos roles, **y de EPIC-009**, cuyo cerrojo
    de ejecuciones pesadas necesita saber qué es «pesado».
  - Un solo proyecto (xana-pensa), pero con coste en cada spec. El proyecto lo
    cubre mientras tanto con su `CLAUDE.md`.

- **EPIC-013 — Curación de la documentación** (`borrador` 2026-12-20): que cada
  ADR diga la decisión vigente completa y que los agentes lean menos. Las
  correcciones se llevan al ADR original, y lo absorbido pasa a un archivo.
  - **Origen**: petición del humano, que lo ve en muchos proyectos. Recoge además
    el CE-5 de EPIC-010 (entradas 42, 53 y 64).
  - **Empieza por un piloto** con los tres ADR de Antigravity (013, 014 y 025),
    que es un punto de corte: si no compensa, la épica se para ahí.
  - **Por qué en «Después»**: está en borrador y cambia RN-04, una regla base del
    método. El piloto no depende de otra épica y puede hacerse en cuanto se
    apruebe. El resto toca los roles, así que va tras el cierre de EPIC-008.

## Más adelante (idea, sin compromiso)
- **Aislamiento de la fuente para quien instala**: que quien recibe acceso para
  instalar tremen-sdd **no** pueda leer el árbol de fuentes. Nace el 2026-07-27
  al retirarse de CE-1 de EPIC-004: el humano eligió publicar en una rama del
  repo fuente (ADR-010), y GitHub concede lectura por repositorio, no por rama.
  Sube el día que haya audiencia externa —donde deja de ser higiene y pasa a ser
  requisito— o si un equipo interno necesita instalar sin ver el método por
  dentro. El mecanismo que lo resolvería (repo de distribución dedicado, 100%
  generado) está descrito y descartado en ADR-010: retomarlo es barato porque el
  análisis ya está hecho.
- **Bolsa de mejoras menores sin épica** (destino de follow-ups que se anotaron
  contra un "EPIC-MEJORA" que nunca existió). Hoy contiene: **F-SPEC-008-1** —
  `tieneConfig()` solo mira la raíz del proyecto, así que una config de linter
  heredada de un monorepo padre o en subdirectorio se trata como "sin config"
  (fail-safe silencioso, comportamiento deseado hoy). Sube a épica el día que un
  proyecto usuario lo necesite de verdad, no antes.
- **Entradas aparcadas en la triage de `docs/mejoras-propuestas.md`**
  (2026-11-23). Cada una sube con la condición que lleva al lado:
  - **9**: crear en `.env` las claves nuevas. Es preferencia de un proyecto;
    sube si lo pide un segundo proyecto.
  - **12**: la escalera de implementación mínima tipo ponytail. Primero va el
    experimento que propone la entrada.
  - **26**: referencias de diseño en el frontmatter. Un solo caso.
  - **48**: detectar un SDD propio. Sube si SPEC-024 publicada no basta.
  - **51**: modo «convivencia» parcial. Sube cuando lo pida un segundo
    proyecto.
  - **50**: que un rol invocado a propósito fuera de un proyecto tremen-sdd
    adopte las convenciones que encuentre. La guarda de SPEC-024 ya evita que
    imponga su layout: el rol para si no hay `.sdd.json`. Lo que queda es
    trabajar con las convenciones del proyecto en vez de parar, que es el modo
    convivencia de la 51. Sube con ella.
  - **65**: peso o `firmeza` en las decisiones (D-x) de la spec. Un solo caso
    (xana-pensa); va con la 26 y sube con ella.
  - **66**: sitio para el dictamen de un rol de dominio (p. ej.
    `docs/dictamenes/`). Un solo caso, y los roles de dominio son de cada
    proyecto. Sube si lo pide un segundo proyecto.
  - Aparcadas en la triage del 2026-12-14:
    - **82**: un artefacto `estudio` (competencia, fuente, ideas con destino),
      de sdd-producto. Un solo caso. Sube si lo pide un segundo proyecto o si
      vuelve a perderse un estudio fuera del repo.
    - **76**: que un CA con umbral de rendimiento diga la base medida y si la
      meta es medida o proyectada. Un solo caso. Sube si se repite, como regla
      del arquitecto en EPIC-MANT.
    - **77, la parte del estado de épica «hecha, midiendo»**: toca la máquina
      de estados de las épicas. Las comprobaciones posmerge de la 77 sí entran
      en EPIC-008. Sube si otra épica se mide después de cerrar sus specs.
- **Distribución pública / a terceros**: registro público, comercialización y
  soporte externo. La visión deja la puerta abierta explícitamente ("puerta
  abierta, no compromiso adquirido") y EPIC-004 la deja **fuera de alcance** a
  propósito. Sube el día que haya un tercero concreto pidiéndolo, no antes.

## Criterios de corte
<!-- Qué haría subir o bajar una épica de sección. -->
