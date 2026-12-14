---
id: SPEC-039
tipo: spec
epica: EPIC-MANT
estado: borrador
aprobada-por:
historial:
  - {estado: borrador, fecha: 2026-12-15, por: sdd-arquitecto}
---
# SPEC-039 — Los tests del CHANGELOG buscan la sección de su entrada y se abre 0.6.1

## Problema

`CHANGELOG.md` empieza hoy por `## [0.6.0] — 2026-12-14`, ya publicada (rama `release`,
etiqueta `v0.6.0`). El humano decidió el 2026-12-15 que la siguiente versión es **0.6.1**,
y hay que abrir su sección sin publicar con lo que ya está en `main` y no sale en el
CHANGELOG: SPEC-037 (pasos tras el merge, PR #53).

Abrirla rompe tres tests. `tools/tests/changelog-spec-034.test.mjs`,
`changelog-spec-035.test.mjs` y `changelog-spec-036.test.mjs` buscan su entrada en la
**primera** sección del fichero (`s.indexOf('\n## [')`); los de SPEC-034 y SPEC-035
además afirman «es la sección vigente (la primera)». Con `## [Sin publicar] — 0.6.1`
encima, sus entradas quedan en la segunda sección y los tres fallan. Es la entrada
«Tests de CHANGELOG atados a la primera sección» del roadmap (EPIC-MANT): hay que
llevarlos al modelo de `tools/tests/changelog-sdd-json-esquema.test.mjs` (SPEC-029 CA-6.3),
que busca la entrada y mira la cabecera de **la sección que la contiene**.

Además, nada comprueba la forma de las cabeceras de versión salvo ese test de SPEC-029, y
solo para su sección. Una sección sin publicar abierta con una versión que ya existe, o
dos sin publicar seguidas, no la detecta nadie.

Por qué es mantenimiento y no un fix: no hay ningún flujo publicado roto. Son tests del
repo que se rompen con un paso rutinario (abrir la sección de la siguiente versión), y una
entrada que falta en el CHANGELOG.

## Usuarios / roles afectados

- **sdd-implementador**: implementa los CA en `ft/SPEC-039-…`, con TDD. Escribe también la
  entrada de SPEC-037 (CA-4; ver Notas para el gate humano, «Quién escribe la entrada»).
- **Quien publica**: al cortar 0.6.1, renombrar la cabecera a `## [0.6.1] — fecha` no rompe
  ningún test.
- **Quien escriba la entrada de una spec futura** (SPEC-038, la primera): la pone en la
  sección sin publicar vigente y su test usa el mismo localizador.

## Criterios de aceptación

Convenciones:
- «El localizador» es un módulo de apoyo de los tests, `tools/tests/_changelog.mjs` (el
  guion bajo lo deja fuera del glob `tools/tests/*.test.mjs`). Lo importan los tests de
  CHANGELOG. Los nombres de sus funciones los elige el implementador.
- «Cabecera de versión válida» es la de SPEC-029 CA-6.3:
  `## [Sin publicar] — X.Y.Z` o `## [X.Y.Z] — AAAA-MM-DD`. «Publicada» es la segunda forma.
- «La entrada de SPEC-NNN» es la viñeta de primer nivel (`- **…`) que contiene `(SPEC-NNN`.
  Termina en la siguiente viñeta de primer nivel, `### ` o `## `, lo que llegue antes. Su
  texto se compara sin los saltos de línea del ajuste (espacios en blanco seguidos → uno),
  como hacen hoy los tres tests.
- Los casos con fixture trabajan sobre texto en memoria o en un directorio temporal. Nunca
  escriben el `CHANGELOG.md` real.

### CA-1 — El localizador encuentra la entrada en la sección que la contiene
- **Given**: el localizador, y estos textos:
  - (a) el `CHANGELOG.md` real (antes de CA-3 empieza por `[0.6.0]`; después, por
    `[Sin publicar] — 0.6.1`);
  - (b) el texto de (a) con una sección nueva encima de la primera cabecera `## [`:
    `## [Sin publicar] — 9.9.9`, con `### Añadido` y una entrada `(SPEC-999, EPIC-MANT)`;
  - (c) el texto de (a) sin la entrada de SPEC-035;
  - (d) el texto de (a) con una segunda viñeta `(SPEC-034` en la sección de 0.5.0;
  - (e) el texto de (a), pidiendo la entrada de SPEC-035 bajo «Corregido»;
  - (f) el texto de (a) con la cabecera de 0.6.0 cambiada a `## [0.6.0]` (sin fecha).
- **When**: se le pide la entrada de SPEC-034, SPEC-035 y SPEC-036, con la subsección que
  exige cada test (CA-2.2), y en (e) con «Corregido».
- **Then**:
  1. En (a) y (b), antes y después de CA-3, devuelve, para cada una, la cabecera de su sección
     (`## [0.6.0] — 2026-12-14`), su versión (`0.6.0`), si está publicada (sí) y el texto
     de la entrada. El texto es el mismo en (a) y en (b).
  2. En (c) falla y el mensaje nombra `SPEC-035`.
  3. En (d) falla y el mensaje nombra `SPEC-034` y las dos cabeceras. No elige una.
  4. En (e) falla y el mensaje nombra `SPEC-035`, la subsección pedida («Corregido») y la
     sección.
  5. En (f) falla y el mensaje nombra la cabecera que no es válida.
  6. Cada caso es un test aparte, en `tools/tests/changelog-localizador.test.mjs`.

### CA-2 — Los tests de SPEC-034, SPEC-035 y SPEC-036 usan el localizador
- **Given**: los tres tests tras el cambio.
- **When**: se ejecutan sobre el `CHANGELOG.md` real y, en un test aparte, sobre el texto de
  CA-1 (b).
- **Then**:
  1. Los tres toman su entrada del localizador. Ninguno busca ya `'\n## ['` ni afirma «es la
     sección vigente (la primera)».
  2. Conservan la subsección que exigen hoy: «Corregido» en SPEC-034 y SPEC-036; ninguna en
     SPEC-035.
  3. Las aserciones de contenido (los `assert.match` y `assert.ok` sobre el texto de la
     entrada) no cambian, ni en número ni en patrón. El diff de cada fichero solo toca la
     función que localiza la entrada y su comentario.
  4. Los tres pasan sobre el CHANGELOG real, antes y después de CA-3, y sobre el texto de
     CA-1 (b). Esto último lo comprueba un test que ejecuta la misma localización con ese
     texto (por ejemplo, exportando de cada test la función que lee la entrada, o
     parametrizando el localizador por texto); el implementador elige cómo.
  5. `tools/tests/changelog-sdd-json-esquema.test.mjs` (SPEC-029) no cambia.

### CA-3 — Se abre `## [Sin publicar] — 0.6.1` y se comprueban las cabeceras
- **Given**: `CHANGELOG.md` tras el cambio y un test nuevo,
  `tools/tests/changelog-cabeceras.test.mjs`, que usa una función del localizador que
  devuelve los errores de cabecera de un texto.
- **When**: se ejecuta el test sobre el CHANGELOG real y sobre fixtures.
- **Then**:
  1. La primera sección del CHANGELOG es `## [Sin publicar] — 0.6.1`, justo encima de
     `## [0.6.0] — 2026-12-14`, con una sola subsección, `### Añadido`, que contiene la
     entrada de CA-4. Como en Keep a Changelog, no hay subsecciones vacías.
  2. Fuera de la sección `[Sin publicar] — 0.6.1`, el diff del CHANGELOG contra `6776c6d` no
     tiene cambios.
  3. Sobre el CHANGELOG real, la función no da errores. Comprueba:
     - que toda línea que empieza por `## ` es una cabecera de versión válida;
     - que, si hay secciones sin publicar por encima de la primera publicada, son una sola,
       es la primera del fichero, y su versión es mayor (comparando X, Y y Z como números)
       que la de la primera publicada.
     El test no fija `0.6.1`: al renombrar la cabecera a `## [0.6.1] — fecha` sigue
     pasando.
  4. Da un error, que nombra la cabecera, en cada una de estas fixtures, probadas por
     separado: `## [0.6.1]` sin fecha; `## Notas` suelta; `## [Sin publicar] — 0.6.0`
     encima de `## [0.6.0] — 2026-12-14`; dos secciones `[Sin publicar]` seguidas encima de
     la primera publicada. Una sección sin publicar por debajo de la primera publicada (la
     `## [Sin publicar] — 0.4.0` de hoy) no es error.

### CA-4 — La entrada de SPEC-037 en «Añadido» de 0.6.1
- **Given**: `CHANGELOG.md` tras el cambio y un test nuevo,
  `tools/tests/changelog-spec-037.test.mjs`, que toma la entrada con el localizador, bajo
  «Añadido».
- **When**: se ejecuta el test.
- **Then**:
  1. La entrada tiene el formato de las de 0.6.0: título en negrita, que dice lo que gana
     quien actualiza; entre paréntesis `SPEC-037`, `EPIC-008` y `ADR-023`; detrás, prosa o
     subviñetas.
  2. Dice, con estos identificadores literales, que el test comprueba:
     - que solo afecta a las specs con algún CA `[manual]`, y las demás no cambian;
     - que la plantilla del ledger trae la sección «Pendiente del humano tras el merge»
       (marca `tras-merge`), con una casilla por paso, y que `valida.mjs` comprueba que las
       casillas cuadran con la matriz;
     - que `estado.mjs` niega `hecho` si falta la casilla de un paso abierto, también si el
       ledger no trae la sección;
     - que el tablero marca las specs en `hecho` con pasos abiertos y los lista en orden, y
       que `tablero.mjs --stdout` escribe en la salida estándar sin tocar
       `docs/tablero.md`;
     - que `sdd-como-vamos` tiene el grupo «Pasos tras el merge», con la fecha de cada paso;
     - que `sdd-arquitecto` se pregunta si cada CA se puede observar antes del merge, y no
       escribe pasos condicionales dentro de un CA.
  3. Dice qué cambia al actualizar: una spec del modelo en curso, escrita con la plantilla
     anterior, necesita la sección antes de pasar a `hecho`; las specs ya cerradas no se
     tocan.
  4. Dice el límite conocido de Kimi: allí `sdd-como-vamos` no tiene shell y no puede
     ejecutar `tablero.mjs --stdout` (F-SPEC-037-4 del ledger de SPEC-037).
  5. Para cada concepto de 2, 3 y 4, el test comprueba el identificador literal y una frase
     o patrón que elige el implementador, como en los tests de SPEC-034 a SPEC-036. El
     verificador juzga, leyendo la entrada, que lo que dice es cierto contra el código de
     `main` y contra la spec y el ledger de SPEC-037.

### CA-5 — Sin regresión
- **Given**: el árbol tras el cambio.
- **When**: se ejecutan `npm test`, `npm run check` y `node core/scripts/valida.mjs`.
- **Then**:
  1. Los tres pasan en verde.
  2. Ningún fichero fuera de `CHANGELOG.md`, `tools/tests/` y la spec y el ledger de
     SPEC-039 cambia. En particular, `package.json` y
     `adapters/claude-code/.claude-plugin/plugin.json` siguen en `0.6.0` (ver Fuera de
     alcance), y la spec y el ledger de SPEC-037 no se tocan.

## Entidades y reglas afectadas

- **SPEC-029 CA-6.3**: su test es el modelo del localizador y su regex, la de «cabecera de
  versión válida». No cambia.
- **SPEC-034 CA-9, SPEC-035 CA-8 y SPEC-036 CA-4**: sus tests cambian el localizador, no lo
  que exigen.
- **SPEC-037** y **ADR-023**: la entrada de CA-4 resume lo que materializó SPEC-037. No
  repite ADR-023; lo cita.
- **ADR-010 §4**: una sola fuente de versión (`package.json`). Esta spec no la toca.
- **EPIC-MANT**: CE-MANT-1. **EPIC-FIX CE-FIX-2** es el origen de los tests de CHANGELOG de
  SPEC-034 y SPEC-036.
- Términos de `docs/fundacion/dominio.md`: spec, CA, ledger, tablero.

## Fuera de alcance

Aparcado a propósito, no por descuido:
- **La sección suelta `## [Sin publicar] — 0.4.0`** (línea 236, debajo de `[0.5.0]`). La
  etiqueta `v0.4.0` no existe, y la sección remite a una «entrada de 0.3.1» que el
  CHANGELOG no tiene. Arreglarla no es mecánico: hay que decidir si 0.4.0 se publicó dentro
  de 0.5.0 o no se publicó nunca, y qué se dice de 0.3.1. CA-3.4 la deja pasar a propósito.
  Ver P-2.
- **Subir `package.json` y `plugin.json` a 0.6.1.** En 0.6.0 se hizo al cortar la versión
  (commit `22020e4`), no al abrir la sección, y `tools/publica.mjs` toma la versión de ahí.
  Ver P-3.
- **La entrada de SPEC-038.** SPEC-038 no tiene CA de CHANGELOG; su entrada irá en esta
  misma sección cuando se integre. Ver P-4.
- **Una regla general sobre quién escribe la entrada del CHANGELOG de cada spec.** SPEC-037
  se cerró sin entrada porque su spec no la pedía. Ver P-4.
- **Pasar el test de SPEC-029 al localizador.** Ya hace lo que se pide; tocarlo no aporta.

## Notas para el gate humano

- **Quién escribe la entrada de SPEC-037: el implementador, como CA-4.** Es lo que se hizo
  con SPEC-034 (CA-9), SPEC-035 (CA-8) y SPEC-036 (CA-4): la entrada queda cubierta por un
  test y pasa por el verificador. El documentalista no encaja: su rol hace trabajo mecánico
  y solo propone (no escribe contenido), y su agente no tiene herramientas de escritura. El
  roadmap tampoco lo nombra dueño del CHANGELOG.
- **Orden de los commits.** CA-1 y CA-2 van antes que CA-3 y CA-4: si la sección se abre
  primero, la rama queda en rojo entre commits. CA-1 (b) es el test que falla con los
  localizadores de hoy.
- **CA-3 añade un test que antes no existía** (forma y orden de las cabeceras). Es pequeño
  y es lo que hoy no comprueba nadie al abrir una sección. Si el humano no lo quiere, CA-3
  se queda en el punto 1 y 2 (abrir la sección) y CA-3.3 y 3.4 salen.
- Ningún CA es `[manual]`: todo se observa antes del merge.

### Preguntas para el humano

- **P-1 — ¿0.6.1 o 0.7.0?** SPEC-037 añade funcionalidad y una guarda nueva en
  `hecho`. Con el criterio que se ha seguido (0.5.0 → 0.6.0 por funcionalidad nueva),
  Versionado Semántico pide 0.7.0; en 0.y.z cualquier cambio vale, así que 0.6.1 no es un
  error. **Recomendación**: mantener lo que decidiste (0.6.1) si es a propósito; si no, la
  spec solo cambia en la cabecera de CA-3.1, porque los tests no fijan la versión.
- **P-2 — La sección suelta de 0.4.0.** **Recomendación**: dejarla fuera de esta spec y
  abrir una entrada de EPIC-MANT para decidir su historia (renombrarla o fundirla en 0.5.0
  y quitar la referencia a 0.3.1).
- **P-3 — ¿Cuándo sube `package.json` a 0.6.1?** **Recomendación**: al cortar la versión,
  como en 0.6.0, no en esta spec. Así `main` no dice 0.6.1 mientras no esté publicada.
- **P-4 — La entrada de SPEC-038 y las siguientes.** **Recomendación**: que el
  orquestador, al integrar SPEC-038, pida su entrada en esta sección; y, aparte, una
  entrada de EPIC-MANT para que el arquitecto incluya un CA de CHANGELOG en toda spec que
  cambie algo para quien actualiza, como se hizo en SPEC-034 a SPEC-036.
