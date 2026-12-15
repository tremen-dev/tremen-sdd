---
id: SPEC-040
tipo: spec
epica: EPIC-FIX
estado: hecho
aprobada-por: Alberto Fojo
historial:
  - {estado: borrador, fecha: 2026-12-15, por: sdd-arquitecto}
  - {estado: aprobada, fecha: 2026-12-15, por: Alberto Fojo}
  - {estado: en-progreso, fecha: 2026-12-15, por: sdd-implementador}
  - {estado: en-revision, fecha: 2026-12-15, por: sdd-implementador}
  - {estado: hecho, fecha: 2026-12-15, por: sdd-verificador}
---
# SPEC-040 — La ronda acotada y la tardía calculan bien P y comparan la spec commiteada

## Problema

`core/scripts/ronda-acotada.mjs` dice al verificador si puede hacer una ronda acotada (spec
en `en-revision`, tras un PARCIAL) o una ronda tardía (spec en `hecho`). Tiene tres fallos,
anotados en el ledger de SPEC-038 y reproducidos otra vez para esta spec en repos git
temporales, con el script de `bc1faa3`:

1. **La ronda acotada elige P por las fechas de los commits** (F-SPEC-038-6). P es el commit
   que trae el PARCIAL, y contra él se comparan la matriz y la evidencia. El script toma el
   primero que lista `git rev-list --reverse`, que ordena por fecha. Con dos ramas tras el
   PARCIAL y un commit Y fechado antes que su padre (un reloj desfasado), P sale Y. La fila
   de evidencia que añade Y cuenta entonces como antigua y nadie la comprueba: la ronda se
   admite aunque su Commit no exista.
2. **La ronda acotada no funciona con el proyecto en un subdirectorio del repo git**
   (F-SPEC-038-8). Nunca es admisible: el script no encuentra P. En el mismo código hay dos
   defectos más, que el ledger daba por leídos y no por reproducidos:
   - **Reproducido: un `git diff` que falla se lee como «sin cambios».** Con el índice de git
     corrupto, un cambio de código sin commitear deja de verse y la ronda se admite. Lo mismo
     si git no puede leer el commit de una fila de evidencia hecha sobre otro código.
   - **Reproducido solo en parte: la ruta del ledger no es literal.** Hoy no da ningún
     resultado malo con el proyecto en la raíz, ni con `[ab]` en la ruta ni con las variables
     `GIT_*_PATHSPECS`. Pero, al buscar desde la raíz de git, la ruta de un subdirectorio
     `:app` se toma como un patrón y no casa (comprobado con los comandos de git, no con el
     script). Hay que cubrirlo al corregir lo anterior.
3. **La ronda tardía solo mira la spec del árbol de trabajo, y a través del índice**
   (F-SPEC-038-11). Se admite en tres casos en los que la spec no es la del cierre: en `HEAD`
   está cambiada y el árbol la devuelve a la de P sin commitear; está marcada
   `skip-worktree` (o `assume-unchanged`) y cambia; o el commit del cierre no la incluye.

Los fallos 1 y 2 están en la versión 0.6.0 publicada. El 3 llegó con SPEC-038, que no se ha
publicado. Es un fix: el script no cumple lo que ya dicen SPEC-033 CA-3.3 (el 1 y el 2),
ADR-020 §7 (el 2) y ADR-023 §3, punto 3 (el 3).

## Usuarios / roles afectados

- **sdd-verificador**: puede fiarse del «admisible» del script. En un proyecto en un
  subdirectorio deja de tener que repetir la pasada completa.
- **sdd-implementador**: implementa los CA en `ft/SPEC-040-…`, con TDD.

## Criterios de aceptación

Convenciones de los tests:
- Repos git temporales, nunca el árbol real. Cada caso es un test aparte.
- **Cada caso se ejecuta dos veces**: con el proyecto en la raíz del repo git y en un
  subdirectorio, `app/`, como `enLasDos` en `core/tests/ronda-tardia.test.mjs`. Las
  excepciones se dicen en el caso.
- «No admisible» es código de salida distinto de 0, con **todos** los motivos. «Admisible» es
  código 0. «Hoy» es el script de `bc1faa3`.
- **El repo A** (ronda acotada) es el de SPEC-033 CA-3 (a): H, el código con la spec en
  `en-revision`; P, el ledger con el PARCIAL que nombra H y `CA-2` en `⏳`; y E, una fila de
  evidencia de `CA-2` con Commit H.
- **El repo R** (ronda tardía) es el de SPEC-038: H, G (el cierre), M y E.

### CA-1 — P de la ronda acotada no depende de las fechas
- **Given**: H y P del repo A y, según el caso, estos commits, con todas las
  fechas fijadas (también las de los merges, posteriores a las demás):

  | Caso | Situación | Resultado |
  |---|---|---|
  | (a) | desde P, una rama con X (cambia el «Resumen» del ledger) y otra con Y (una fila de `CA-2` con un Commit que no existe), fusionadas. El commit Y se fecha antes que P | no admisible: nombra el Commit que no existe. Hoy, en la raíz, se admite |
  | (b) | (a), con Y fechado después de P | no admisible, con el mismo motivo que (a) |
  | (c) | (a), con Commit H en la fila de Y | admisible: la salida nombra P y lista `CA-2` con 1 fila nueva |
  | (d) | dos ramas desde H traen por separado el mismo PARCIAL con el mismo ledger, y se fusionan; después, E | admisible: la salida nombra los dos commits, por orden de SHA |
  | (e) | (d), y la fila de `CA-1` es distinta en uno de los dos | no admisible: nombra `CA-1`. Hoy, en la raíz, se admite si el más antiguo es el que coincide |

  (a), (b) y (c) se prueban con los dos órdenes de merge. (d) y (e), con cada uno de los dos
  commits como el más antiguo.
- **When**: se ejecuta `node core/scripts/ronda-acotada.mjs <ruta de la spec>`.
- **Then**:
  1. Cada caso da el resultado de la tabla, sea cual sea el orden de las fechas y de los
     merges.
  2. P es el commit, entre los que descienden de H, que trae el PARCIAL vigente sin que lo
     traiga ninguno de sus antepasados. Si hay varios paralelos, la ronda tiene que cumplir
     las condiciones contra todos, igual que en la tardía (F-SPEC-038-5).
  3. Las dos rondas buscan P con la misma función (hoy, `primerosConVeredicto`). Lo juzga el
     verificador leyendo el código.

### CA-2 — La ronda acotada funciona en un subdirectorio y se cierra si git no puede comparar
- **Given**: el repo A y, según el caso, estos cambios:

  | Caso | Situación | Resultado |
  |---|---|---|
  | (a) | A tal cual | admisible: la salida nombra P y lista `CA-2` con su fila. Hoy, en `app/` no se admite |
  | (b) | un cambio de `core/lib/x.mjs` bajo el proyecto, commiteado o sin commitear | no admisible: nombra el fichero, con la ruta desde la raíz de git, y es el único motivo |
  | (c) | un PNG en `docs/_qa/SPEC-001/` y una línea en el registro declarado en `registroManuales`, los dos commiteados | admisible |
  | (d) | el índice de git corrupto, con y sin un cambio de código sin commitear | no admisible: dice que git no ha podido comparar. Hoy, en la raíz se admite |
  | (e) | la fila nueva lleva el Commit W, de otra rama con otro código, y al repo le falta el objeto árbol de W | no admisible: dice que git no ha podido comparar y nombra W. Hoy, en la raíz se admite |
  | (f) | el proyecto en `mi añadido [ab]/`, y al lado otro proyecto en `mi añadido a/` con sus propios cambios del ledger anteriores a H | admisible, igual que (a) |
  | (g) | el proyecto en `:app/` | admisible, igual que (a). Solo fuera de Windows |
  | (h) | la ruta de la spec escrita con otras mayúsculas | admisible, igual que (a). Solo donde el sistema de ficheros no las distingue. Hoy no se admite |
  | (i) | A, con cada variable `GIT_{GLOB,NOGLOB,ICASE,LITERAL}_PATHSPECS=1` en el entorno | admisible, igual que (a) |

  (f) y (g) fijan su propio directorio y se ejecutan una vez.
- **When**: se ejecuta el script desde la raíz del proyecto y, en (a), también desde la raíz
  del repo git y con la ruta relativa.
- **Then**:
  1. Cada caso da el resultado de la tabla.
  2. Ningún `git diff` que falle se lee como «sin cambios»: ni el de H con `HEAD`, ni el de lo
     no commiteado, ni el de H con el Commit de cada fila. El motivo sale del catálogo
     (`core/mensajes/es/mensajes.json`) y nombra lo que no se pudo comparar.
  3. El script sigue usando solo subcomandos de git de lectura y no escribe nada: el árbol, la
     spec y el ledger quedan igual, byte a byte.

### CA-3 — La ronda tardía exige la misma spec en P, en `HEAD` y en el árbol de trabajo
- **Given**: el repo R y, según el caso, estos cambios:

  | Caso | Situación | Resultado |
  |---|---|---|
  | (a) | R tal cual | admisible: lista `CA-3` con su fila y `CA-4` sin filas |
  | (b) | un commit cambia la spec, y el árbol la devuelve a la de P, sin commitear o solo en el índice | no admisible: la spec cambió desde P. Hoy se admite |
  | (c) | la spec marcada `skip-worktree`, y cambiada en el árbol | no admisible: la spec cambió desde P. Hoy se admite |
  | (d) | (c), con `assume-unchanged` | no admisible: la spec cambió desde P. Hoy se admite |
  | (e) | G no incluye la spec (git no la sigue), y `CA-3` y `CA-4` pasan a `n-a` sin filas nuevas | no admisible: la spec no está en P. Hoy se admite |
  | (f) | (c) sin cambiar la spec | admisible, igual que (a) |
  | (g) | un commit cambia la spec y otro la devuelve a la de P | admisible, igual que (a) |

- **When**: se ejecuta el script.
- **Then**:
  1. Cada caso da el resultado de la tabla. El motivo nombra la spec y P.
  2. La de P y la de `HEAD` se comparan byte a byte, tal como están commiteadas. La del árbol
     se compara con la de P sin fiarse del índice y con la conversión de fin de línea de git:
     cuenta el contenido que git commitearía.
  3. Si git no puede hacer alguna de las comparaciones, la ronda no es admisible
     (`tardia-spec-sin-comparar`, como hoy).

### CA-4 — Las rondas legítimas se siguen admitiendo
- **Given**: el repo A y el repo R, cada uno en estas situaciones:

  | Caso | Situación | Resultado |
  |---|---|---|
  | (a) | un clon con `core.autocrlf=true`, con la spec y el ledger en CRLF en el árbol | admisible |
  | (b) | un clon con `core.autocrlf=input` | admisible |
  | (c) | un worktree de git enlazado, en otra rama | admisible |
  | (d) | solo R: H y G en un único commit (squash) | admisible: P es ese commit |
  | (e) | solo R: el cierre en su rama y su squash en la rama por defecto, y después se fusiona la rama | admisible |
  | (f) | (a), y la spec cambia en un byte que no es de fin de línea | no admisible: nombra la spec |

- **When**: se ejecuta el script.
- **Then**: cada caso da el resultado de la tabla. En (a) el test comprueba antes que la spec
  tiene CRLF en el árbol: sin eso, el caso no prueba nada.

### CA-5 — Sin regresión
- **Given**: el árbol tras el cambio.
- **When**: se ejecutan `npm test`, `npm run check` y `node core/scripts/valida.mjs`.
- **Then**:
  1. Los tres pasan en verde.
  2. Los tests de SPEC-032, SPEC-033 y SPEC-038 pasan sin cambiar sus aserciones. El diff no
     toca `ronda-acotada.test.mjs`, `ronda-acotada-parcial.test.mjs`,
     `ronda-tardia.test.mjs` ni los demás tests que ya existen: los casos nuevos van en
     ficheros de test nuevos. Las fixtures compartidas (`_*.mjs`) solo pueden crecer.
  3. Fuera de `core/scripts/ronda-acotada.mjs`, el catálogo de mensajes, `core/tests/` y la
     spec y el ledger de SPEC-040, no cambia ningún fichero, salvo el tablero regenerado.

## Qué cambia de lo observable

- **Ronda acotada**: en un subdirectorio pasa a admitirse si cumple lo demás. Se rechaza, con
  un motivo nuevo, si git no puede comparar. P deja de depender de las fechas; si hay varios
  paralelos, la salida los nombra todos, separados por comas, y la ronda tiene que cumplir
  contra todos.
- **Ronda tardía**: se rechaza en los casos (b) a (e) de CA-3. Es nuevo el motivo de una spec
  que no está en P.
- **No cambia**: la forma de invocar el script, los códigos de salida, la frontera de la ronda
  acotada, los demás textos ni lo que sale cuando hay un solo P. Los roles tampoco.

## Entidades y reglas afectadas

- **No hace falta ningún ADR.** Basta con cumplir lo que ya está decidido:
  - **ADR-020 §7**: la frontera de la ronda acotada. Si git no la puede calcular, no se sabe
    si se cumple. Cerrar ahí es el criterio de **ADR-017**.
  - **ADR-023 §3**, puntos 2 y 3: qué es P y que la spec es idéntica a la de P. Comparar el
    árbol con la conversión de fin de línea de git es lo que ya hace SPEC-038. Sin ella, un
    clon con `autocrlf` se rechazaría sin que nadie hubiera tocado la spec.
  - **ADR-021**: no le afecta. Su guarda es de `estado.mjs`, y el registro sigue dentro de la
    frontera.
- **SPEC-033 CA-3.3**: la definición de P en la ronda acotada. CA-1 la precisa para ramas
  paralelas, con el criterio que el verificador ya dio por bueno en F-SPEC-038-5.
- **SPEC-032 CA-6 y CA-7** y **SPEC-038 CA-1**: sus casos siguen valiendo tal cual.
- Al cerrar esta spec quedan resueltos F-SPEC-038-6, F-SPEC-038-8 y F-SPEC-038-11. El ledger
  de SPEC-038, ya en `hecho`, no se edita.

## Fuera de alcance

Aparcado a propósito, no por descuido:
- **F-SPEC-038-4**: exigir que el Commit de una fila sea antepasado de `HEAD`.
- **F-SPEC-038-7**: mover la carpeta de la spec cambia P. CA-1 reutiliza la misma búsqueda,
  así que la ronda acotada conserva ese mismo límite.
- **F-SPEC-038-9**: el GREEN y el `hecho` en commits distintos.
- **F-SPEC-038-10**: un clon superficial.
- **F-SPEC-038-12**: un paso sin fila en la matriz.
- **`skip-worktree` en la ronda acotada.** Comprobado al escribir esta spec: un fichero de
  código marcado así y cambiado sin commitear no aparece en la frontera, hoy ni después de
  este cambio. Hay que ocultárselo a git a propósito, y SPEC-032 CA-6.2 define la frontera
  con `git diff`. Si se quiere cerrar, va en otra spec.
- **El CHANGELOG.** Se aplica el criterio de la decisión 4 del gate de SPEC-039 (P-4): la
  entrada la escribe quien prepare la publicación de 0.6.1, y así se cumple CE-FIX-2. Esa
  decisión nombra solo a SPEC-038 y no fija una regla general; aquí se sigue el mismo
  criterio. La entrada tiene que decir que los fallos 1 y 2 están en 0.6.0.

## Notas para el gate humano

- **No hay preguntas abiertas** y ningún CA es `[manual]`: todo se observa antes del merge.
- **Qué no se puede verificar en Windows**: CA-2 (g), el subdirectorio `:app/`, porque Windows
  no admite `:` en un nombre. Lo ejecuta la CI de Linux en el PR. Al revés, CA-2 (h) se salta
  en la CI y solo corre donde el sistema de ficheros no distingue mayúsculas. Todo lo demás
  corre en los dos sitios.
- **Lo que más conviene mirar**: CA-4. Las dos rondas se vuelven más estrictas, y esa tabla es
  la que impide rechazar una ronda buena.
- **Para el implementador.** `git diff <P>:<spec> -- <spec>`, ejecutado en la raíz del repo
  git, compara el árbol con P sin fiarse del índice y respeta `autocrlf`: probado con git 2.51
  en todos los casos de CA-3 y CA-4. `git hash-object` no vale: el test de SPEC-033 CA-3.5 no
  lo tiene en su lista de subcomandos de lectura.
