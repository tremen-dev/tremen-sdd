# Reglas de negocio — tremen-sdd

> Numeradas y estables: las specs y ADRs las citan como RN-xx. No se borran;
> se marcan derogadas con fecha y motivo.
>
> Una RN propuesta en una spec o en un ADR no tiene número hasta que se escribe
> en este fichero: mientras tanto se cita como `RN-NN`, y toma el siguiente
> número libre el día que se aplica, tras la firma del gate. Su texto nombra el
> ADR o la spec que la propuso, que es como se la encuentra desde ellos.
>
> El "negocio" de este repo es el propio método SDD. Estas RN codifican los
> invariantes ya vigentes del método y de su repo; no son propuestas nuevas.
> Cada una está redactada para ser verificable (por un hook, un check de CI o
> una inspección del árbol).

- **RN-01 — Nada se codea sin spec aprobada.** Ningún cambio de código bajo las
  rutas vigiladas (`.sdd.json.rutasVigiladas`) es admisible salvo en una rama
  `ft/SPEC-NNN-slug` cuya spec esté `aprobada` o `en-progreso`. Es el no-negociable
  central (decisión humana D-1). Verificable: el hook `require-spec` deniega la
  edición; en el destino final (RN-03) lo guarda git pre-commit + CI.

- **RN-02 — La dependencia va solo adaptador → núcleo.** Ningún fichero bajo
  `core/` importa, referencia ni resuelve una ruta que escape de `core/`; solo
  depende de `node:*` y de otros ficheros de `core/`. El acoplamiento en sentido
  núcleo → adaptador está prohibido. Verificable: `tools/checks/nucleo-aislado.mjs`
  (análisis de imports/rutas, no grep) falla si el núcleo se contamina; y el
  núcleo pasa sus tests con `adapters/` y `dist/` ausentes. Materializa CE-1 de
  EPIC-001 y la regla de dependencia de ADR-001.

- **RN-03 — El enforcement es independiente del harness.** Las garantías duras
  (nada sin spec, coherencia frontmatter/estado, calidad) deben sostenerse aunque
  el harness no tenga hooks: se cumplen vía git pre-commit + CI, no solo vía los
  hooks de Claude Code. Verificable: el check corre en CI y en pre-commit sin
  ningún harness instalado; ambas capas reutilizan la lógica compartida de
  `core/lib/require-spec.mjs`. Implementado en SPEC-002 (CE-4): pre-commit en
  `tools/githooks/` (L2) y CI en `.github/workflows/ci.yml` (L3).

- **RN-04 — Un ADR aceptado es inmutable.** Una decisión registrada como ADR en
  estado `aprobada` no se edita: para cambiarla se escribe otro ADR que la
  supersede (el viejo pasa a `bloqueada` con nota "superseded por ADR-NNN").
  Verificable: inspección de `docs/adr/`; el historial del ADR no muta tras
  `aprobada`. Recogido en la regla de pie de cada plantilla de ADR.

- **RN-05 — El tablero y `dist/` son generados: no se editan a mano.**
  `docs/tablero.md` solo lo produce `core/scripts/tablero.mjs` (`/sdd-tablero`);
  el artefacto de build `dist/<harness>/` solo lo produce `tools/build-adapter.mjs`.
  Editar a mano cualquiera de los dos está prohibido. En las ramas de fuente el
  artefacto no se comitea: `dist/` está gitignored. **Solo** se comitea en la rama
  de publicación `release`, que es 100% generada, tampoco se edita a mano y nunca
  se mezcla con ramas de fuente (ADR-010 §1 y §7). Verificable: el
  hook `protege-verdad` deniega escribir `docs/tablero.md`;
  `tools/checks/fuente-unica.mjs` falla si hay algún fichero trackeado bajo
  `dist/` —opera sobre `git ls-files` del checkout, así que verifica la rama de
  fuente en la que corre y no ve `release`.

- **RN-06 — La prosa de cada rol tiene una única fuente.** El cuerpo del system
  prompt de cada rol vive solo en `core/roles/<idioma>/<rol>.md`; los agents de
  cada adaptador lo REFERENCIAN (`${CLAUDE_PLUGIN_ROOT}/core/roles/…`), nunca
  copian sus secciones (`## Misión`, `## Flujo`, `## Reglas duras`). Verificable:
  `tools/checks/roles-fuente-unica.mjs` falla si un agent embebe el cuerpo del
  rol. Materializa CE-3 de EPIC-001.

- **RN-07 — El estado de un artefacto solo cambia por la máquina de estados.**
  Toda transición de `estado` (spec, épica, tarea) pasa por
  `core/scripts/estado.mjs` (`TRANSITIONS`); es ilegal cualquier transición fuera
  del grafo, y cada transición añade una entrada `{estado, fecha, por}` a
  `historial`. `hecho` es terminal. Verificable: `core/scripts/valida.mjs`
  comprueba que la última entrada del historial coincide con el `estado`
  declarado; el hook `calidad` lo reporta.

- **RN-08 — Los documentos de verdad tienen dueño único.** `FOUNDATION.md` y
  `docs/fundacion/` (dominio, reglas, contexto, visión) solo los escriben sus
  dueños (sdd-arquitecto y sdd-producto); el resto de roles PROPONEN el cambio en
  su informe al gate, no lo escriben. Verificable: el hook `protege-verdad`
  deniega la escritura a quien no sea dueño.

- **RN-09 — Ningún rol aprueba su propio trabajo.** La transición a `aprobada` de
  una épica, spec o ADR la realiza el humano en el gate, no el rol que la redactó.
  Verificable: en el `historial`, el `por` de la entrada `aprobada` es una persona,
  distinta del autor del `borrador`. No-negociable operativo del pipeline.

- **RN-10 — El repo se autogestiona con su propio estándar (dogfooding).** El
  desarrollo de tremen-sdd sigue el método tremen-sdd: cambios bajo rutas
  vigiladas entran por rama `ft/SPEC-NNN` con su spec. Verificable: el historial
  git muestra ramas `ft/SPEC-NNN-slug` para el trabajo de código vigilado; los
  propios hooks del repo disparan sobre sus rutas vigiladas.

- **RN-11 — La `description` de disparo de cada rol tiene una fuente canónica
  única.** La prosa de "qué hace este rol y cuándo invocarlo" (con sus frases-gatillo)
  vive como dato canónico en `core/roles/es/_descripciones.json`, con una forma
  `larga` (superficie de disparo: `description:` de agents y skills) y una forma
  `corta` (blurb de una frase: mapa `subagents:` de Kimi) por rol. A diferencia del
  cuerpo del system prompt (RN-06, referenciado via `Read`), el harness lee la
  `description` de forma LITERAL y no puede referenciar un fichero; por eso las
  copias en la superficie de cada adaptador —agents y skills de Claude Code; skills
  y mapa `subagents:` de Kimi Code— siguen autoradas pero deben COINCIDIR (tras
  normalizar el plegado YAML) con la forma canónica que les toca. La garantia es
  "canonica unica + copias verificadas", no fuente fisica unica. Materializa CE-3 de
  EPIC-001 para la description (no solo para el cuerpo) y la fija ADR-005. Verificable:
  `tools/checks/descripcion-fuente-unica.mjs` falla, nombrando rol y superficie, si
  alguna description de adaptador diverge de la canonica o falta.

- **RN-12 — Una salvedad no aceptada por una persona nunca es ✅.** En la columna
  Estado de la matriz del ledger, un CA cuyo resultado no cumple todo su texto queda en
  `⚠️` mientras ninguna persona haya aceptado la diferencia. Con la aceptación, pasa a
  `✅ [salvedad: <persona>, <AAAA-MM-DD>]`, con el nombre de quien la aceptó y la fecha.
  El verificador no acepta una salvedad por su cuenta: transcribe la aceptación del
  humano, igual que el orquestador transcribe una aprobación con `estado.mjs … aprobada
  --por <humano>`. `<persona>` cumple el predicado de persona de `estado.mjs` (ADR-006).
  Decidida en ADR-020 §4, que sustituye a la regla anterior («una salvedad nunca es ✅»)
  de la plantilla del ledger y del rol del verificador; la decidió Alberto Fojo el
  2026-11-26. Verificable: `valida.mjs` rechaza un calificador `salvedad` sin persona o
  sin fecha, y `estado.mjs` niega `hecho` a una spec con un CA bloqueante en `⚠️`, en
  las specs con algún CA `[manual]` (SPEC-030). La plantilla del ledger y el rol del
  verificador dicen esta misma regla.

- **RN-13 — Un documento de verdad solo afirma lo verificable o lo remitido.** Toda
  afirmación de `FOUNDATION.md`, `docs/fundacion/` y `README.md` pertenece a una de tres
  clases (ADR-012):
  **(a) verificable** — referencia a un artefacto (`RN-NN`, `ADR-NNN`, `SPEC-NNN`,
  `EPIC-NNN`) o ruta anclada desde la raíz del repo; cifra o enumeración de un inventario
  **con su marcador** (gramática: anexo B de SPEC-018); o cita literal de un dato de
  fuente canónica única;
  **(b) remitida a su fuente** — enuncia la forma y **apunta** al artefacto que es
  autoridad, sin reproducir su contenido (el estado de una spec vive en su frontmatter, no
  narrado aquí). Toda afirmación sobre una herramienta externa es de esta clase: se ancla
  con **versión y fecha** o se marca explícitamente como **hipótesis**;
  <!-- sdd:volatil-ok RN-13 cita el léxico de la clase (c) como ejemplo, no lo afirma -->
  **(c) prohibida por volátil** — estado de progreso ("aún no", "pendiente", "en curso"),
  futuros ("migrará a", "está en el roadmap"), presentes sin datar ("hoy instalar
  exige…", "por ahora…") y cifras sin marcador. **No se escribe**: vive en la épica,
  spec, ADR, ledger o roadmap que la posee, y desde aquí se toma en forma (b).
  Las afirmaciones de juicio, intención o motivación quedan **fuera** de esta regla y no
  se verifican. Los ADRs, las specs, los ledgers y las épicas quedan fuera del ámbito por
  ser registro fechado de su momento (ADR-012 §4); los ADRs, además, son inmutables
  (RN-04).
  Verificable: por inspección, al escribir o revisar el documento: su dueño (RN-08) no
  escribe, y el gate humano no acepta, una afirmación que no sea de clase (a) ni (b); se
  rechaza citando esta regla y la clase. Los casos ejecutables de
  `tools/tests/fixtures/afirmaciones/` (SPEC-018) ejemplifican cada clase. Automatizar
  esta comprobación es el criterio de éxito CE-2 de EPIC-005, y su estado vive en esa
  épica.
  Fijada por ADR-012 §5 y redactada en SPEC-018 (anexo A); la firmó Alberto Fojo el
  2026-12-14. ADR-012 §5 y ADR-016 la citan como «RN-12», el número con el que se
  redactó: antes de su firma, la regla de la salvedad de ADR-020 se aplicó como RN-12
  (2026-11-26). Los ADRs no se editan (RN-04); en ellos, «la RN-12 de SPEC-018» es esta
  regla.
