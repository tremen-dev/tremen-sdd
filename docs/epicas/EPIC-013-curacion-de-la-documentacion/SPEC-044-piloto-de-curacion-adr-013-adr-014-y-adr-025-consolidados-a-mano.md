---
id: SPEC-044
tipo: spec
epica: EPIC-013
estado: aprobada
aprobada-por: Alberto Fojo
historial:
  - {estado: borrador, fecha: 2026-12-21, por: sdd-arquitecto}
  - {estado: aprobada, fecha: 2026-12-21, por: Alberto Fojo}
---
# SPEC-044 — Piloto de curación: ADR-013, ADR-014 y ADR-025 consolidados a mano

## Problema

El encaje de Antigravity está repartido en tres ADR. ADR-014 sustituye el §2 de ADR-013.
ADR-025 sustituye partes de ADR-013 (§1 a §4) y de ADR-014 (§3 a §5). Los tres suman
26 972 bytes. Para saber qué rige hay que leerlos enteros y aplicar las sustituciones de
cabeza. ADR-013 sigue nombrando `hooks/hooks.json`, que Antigravity no lee, y nada en él
avisa de que ya no vale.

RN-04 impide editar un ADR aprobado, así que cada corrección añade un fichero. EPIC-013
quiere que la decisión vigente esté entera en un solo sitio. Antes de cambiar RN-04 y de
construir nada, hay que comprobar a mano que compensa (CE-1). Esta spec es ese piloto:

- consolida los tres ADR en un texto, fuera de `docs/adr/`;
- mide el tamaño antes y después;
- clasifica cada regla de los tres: vigente, sustituida (y por cuál) o razonamiento que va
  al archivo;
- mide cuánto pesa acortar frente a fusionar, que es la hipótesis del riesgo 2 de la épica.

La regla que no se negocia: la curación mueve decisiones, nunca las toma. Solo se aplica lo
que otro artefacto aprobado dice que cambia. Un choque que nadie declara se pregunta.

Es **punto de corte**: con el resultado, el humano decide si EPIC-013 sigue. Las demás specs
de la épica no se escriben hasta entonces.

## Usuarios / roles afectados

- **sdd-implementador**: escribe el estudio y el texto consolidado. Solo toca `docs/estudios/`
  y el ledger.
- **sdd-verificador**: es el segundo rol. Compara regla a regla el texto consolidado con los
  originales y con la tabla.
- **El humano**: contrasta el resultado (CA-9) y decide si la épica sigue.
- **sdd-arquitecto** (después): usa el resultado para el ADR del modelo de curación, punto 2
  del desglose de la épica.

## Criterios de aceptación

Convenciones:
- **«Los tres ADR»**: ADR-013, ADR-014 y ADR-025 tal como están en el commit `a0762e8`
  (`origin/main` al abrir la épica). Ninguno cambia en esta spec.
- **«El estudio»**: `docs/estudios/curacion-piloto.md`.
- **«El texto consolidado»**: `docs/estudios/curacion-piloto-consolidado.md`. Es lo que leería
  un rol si el modelo se adoptara: la decisión vigente de los tres, en un solo texto que sigue
  la estructura de un ADR (`## Contexto`, `## Decisión`, `## Consecuencias`), con un contexto
  breve. Sin frontmatter.
- **«Regla»**: una frase que prescribe o prohíbe algo, o que fija un nombre, una ruta, un
  valor, una lista o un responsable. Cuenta esté donde esté: en la Decisión, en las
  Consecuencias o en la cabecera.
- **«Nota de sustitución»**: una frase que dice que el ADR cambia otro. Son la cabecera de
  ADR-014 («Enmienda y supersede parcialmente el punto 2…») y de ADR-025, y las viñetas de
  «Qué cambia de los ADR anteriores» de ADR-025.
- **«Razonamiento»**: todo lo demás. Contexto, hallazgos, justificaciones, consecuencias que
  solo describen y alternativas rechazadas.
- **«Destinos»**: `vigente` (está en el texto consolidado), `sustituida` (otra regla aprobada
  la cambia), `aplicada` (nota de sustitución ya volcada en el texto consolidado), `archivo`
  (razonamiento que sale del texto consolidado y queda en el original) y `pregunta` (choque
  que no se resuelve, CA-6).
- **«Artefacto aprobado»**: un ADR o una spec con `estado` `aprobada` o `hecho`.
- El comentario de plantilla `<!-- REGLA: … -->` al pie de ADR-014 y ADR-025 no lleva fila.
  Sí cuenta en los bytes.

### CA-1 — Los ADR no se tocan y el estudio no se confunde con un artefacto
- **Given**: la rama de la spec en el commit verificado, y `<base>`, el commit en que la spec
  pasó a `aprobada`.
- **When**: se ejecutan `git diff --name-only <base>..HEAD`, `node core/scripts/valida.mjs`,
  `npm test` y `npm run check`.
- **Then**:
  1. El diff solo contiene el estudio, el texto consolidado, la spec, su ledger,
     `docs/tablero.md` y, si existe, `docs/_qa/SPEC-044/`. Nada bajo `docs/adr/`. El ledger
     anota qué commit es `<base>`.
  2. El nombre de ninguno de los dos ficheros nuevos empieza por un id de artefacto
     (`ADR-`, `SPEC-`…). `valida.mjs` trata como artefacto cualquier fichero de `docs/` que
     empiece así.
  3. Ninguno de los dos tiene frontmatter.
  4. Los cuatro comandos terminan en verde.

### CA-2 — Tamaño antes y después, reproducible
- **Given**: los tres ADR y el texto consolidado.
- **When**: el verificador ejecuta los comandos que da el estudio.
- **Then**:
  1. El estudio da los bytes de cada uno de los tres ADR y su suma, medidos con
     `git show a0762e8:<ruta> | wc -c`. Se espera 6 970 + 12 231 + 7 771 = 26 972.
  2. Da los bytes del texto consolidado con `wc -c`, y la reducción en bytes y en porcentaje.
  3. Cada cifra va junto al comando que la produce. Al repetirlo, el verificador obtiene el
     mismo número.

### CA-3 — Cada regla tiene una fila, y todo el texto de los tres está cubierto
- **Given**: la tabla del estudio, con una fila por regla, nota de sustitución o bloque de
  razonamiento, y estas columnas:
  - `Id`: `R-01`, `R-02`…
  - `Origen`: el ADR y su sección o punto (`ADR-013 §4`, `ADR-025 Contexto`).
  - `Texto`: un fragmento copiado literalmente del original, que basta para encontrarlo.
  - `Clase`: `regla`, `nota de sustitución` o `razonamiento`.
  - `Destino`: uno de los cinco destinos.
  - `Dónde / por qué`. Si es `vigente`, la sección del texto consolidado donde está. Si es
    `sustituida`, el id de la fila que la sustituye. Si es `aplicada`, las filas que cambia.
    Si es `pregunta`, su `P-n`.
- **When**: el verificador recorre la tabla contra los tres ADR.
- **Then**, comprobado sin juicio:
  1. Cada `Texto` aparece literalmente en el fichero de su `Origen`.
  2. Cada encabezado `##` y `###` de los tres, cada punto numerado de sus Decisiones y cada
     viñeta de «Qué cambia» tiene al menos una fila con ese origen.
  3. Una `regla` solo tiene destino `vigente`, `sustituida` o `pregunta`: una regla no va al
     archivo si nadie la sustituye. Un `razonamiento` solo tiene destino `archivo`. Una
     `nota de sustitución` solo tiene destino `aplicada`, o `vigente` si lo que cambia está
     fuera de los tres ADR (la viñeta de ADR-025 sobre ADR-016 y ADR-017 §2).
  4. Toda sección citada en `Dónde / por qué` existe en el texto consolidado, y todo id `R-n`
     o `P-n` citado existe en el estudio.

### CA-4 — Solo se aplica lo que un artefacto aprobado dice que cambia
- **Given**: las filas con destino `sustituida`.
- **When**: el verificador las comprueba.
- **Then**:
  1. Cada una apunta a una fila de un artefacto aprobado que nombra el ADR y la sección que
     cambia. Su texto contradice la regla sustituida, no solo la amplía.
  2. Si el artefacto nombra la sección, pero no es posible saber qué reglas de ella cambian
     sin interpretarlo, la fila no es `sustituida`: es `pregunta`.
  3. Como mínimo, la tabla recoge como `sustituidas`, por ADR-025, las reglas que dice su
     «Qué cambia»:
     - `hooks/hooks.json` en ADR-013 §1 y §4;
     - el matcher y los argumentos con la ruta de ADR-013 §4;
     - «skills y comandos ejecutables» de ADR-013 §2;
     - `../core/…` desde una skill y el directorio de trabajo del hook de ADR-013 §3;
     - `commands/` en las listas de superficie de ADR-014 §3, §4 y §5.

### CA-5 — El texto consolidado dice lo mismo que lo vigente, y nada más
Es el juicio del segundo rol.
- **Given**: la tabla, el texto consolidado y los tres ADR.
- **When**: el verificador compara regla a regla.
- **Then**:
  1. Cada regla `vigente` está en la sección que dice la tabla, con el mismo sentido: los
     mismos nombres, rutas, valores, listas y responsables, y la misma fuerza (debe, puede,
     no). Se puede acortar la redacción. Solo cambia el contenido de una regla donde la
     sustituye otra regla aprobada.
  2. Toda regla del texto consolidado viene de una fila `vigente`. No se añade ninguna.
  3. Ninguna regla `sustituida` sobrevive. `hooks/hooks.json` y `commands/` solo aparecen en
     frases que dicen que no existen o que desaparecen. `../core/` solo aparece dentro de
     `../../core/`.
  4. Una regla con destino `pregunta` sigue en el texto consolidado tal como la dice su
     original, marcada con su `P-n`.
  5. El ledger anota, en cada ronda, cuántas filas se comprobaron y cada discrepancia con su
     `R-n`. Si no hay ninguna, lo dice.

### CA-6 — Los choques que nadie declara se preguntan, no se resuelven
- **Given**: el perímetro de búsqueda. Son los tres ADR y todo artefacto aprobado que cite
  alguno de los tres. El estudio da el comando con el que obtiene la lista y la lista.
- **When**: el implementador busca reglas que se contradicen dentro del perímetro.
- **Then**:
  1. Cada choque sin nota de sustitución que lo resuelva tiene una entrada `P-n` en la sección
     «Preguntas para el humano». La entrada da los textos que chocan, copiados literalmente y
     con su origen, explica por qué chocan y lo que supone cada respuesta. No elige ninguna.
  2. Ni el texto consolidado ni la tabla dan por resuelta una pregunta.
  3. El estudio tiene una sección «Fuera de la curación». Recoge el razonamiento que la
     documentación externa ya contradice, sin corregirlo. Al menos un caso: ADR-014 dice que
     los plugins no descubren `agents/`, y la documentación vigente sí lo lista (SPEC-042,
     «Hallazgos»).
  4. Si no hay ningún choque, la sección de preguntas lo dice y da el perímetro revisado.

### CA-7 — Dato para la hipótesis: acortar frente a fusionar
- **Given**: los tres ADR, los 25 de `docs/adr/` en `a0762e8` y el texto consolidado.
- **When**: el verificador repite las cuentas con los comandos que da el estudio.
- **Then**:
  1. Para cada uno de los tres ADR, el estudio da los bytes de cada sección. «Cabecera» es todo
     lo que va antes del primer `##`. Además están `Contexto`, `Decisión`, `Consecuencias`,
     `Alternativas consideradas` y las otras secciones por su nombre. La suma da el total de
     CA-2.
  2. Da el mismo reparto sumado para los 25 ADR: bytes en `Decisión` frente al resto.
  3. Da cuántos de los 25 declaran en su cabecera que sustituyen o enmiendan a otro, con la
     lista de ids y el criterio de búsqueda. La lista no incluye los que lo niegan («No
     supersede», «No sustituye»).
  4. Divide el ahorro del piloto en dos partes, que suman la reducción de CA-2. Una es la
     fusión: los bytes de las Decisiones de los tres, menos los de la Decisión del texto
     consolidado. La otra es el acortado: el resto de las secciones de los tres, menos el resto
     del texto consolidado.
  5. Un párrafo dice qué indican estas cifras sobre la hipótesis del riesgo 2: en este repo
     pesa más acortar que fusionar. Se limita a los datos; la decisión es del humano.

### CA-8 — Las citas a una sección de los tres llevan a su sitio
- **Given**: la salida de
  `git grep -n -E "ADR-0(13|14|25)( |,)?(§|\(?punto)" a0762e8 -- . ':!docs/adr/ADR-013-*' ':!docs/adr/ADR-014-*' ':!docs/adr/ADR-025-*'`.
- **When**: el verificador la compara con el mapa de citas del estudio.
- **Then**:
  1. El mapa tiene una fila por línea de esa salida. Son 21 en `a0762e8`.
  2. Cada fila da el fichero y la línea, la cita y adónde lleva: la sección del texto
     consolidado o, si es razonamiento, el archivo.
  3. Cada fila dice si el fichero es un artefacto cerrado (spec o ledger en `hecho`) o vivo
     (código, tests, `docs/arquitectura.md`, ADR vigente).
  4. El estudio dice cuántas citas cambiarían de forma si los tres ADR se fusionaran. Por
     ejemplo, «ADR-025 §3» deja de existir como id.

### CA-9 [manual] — El humano contrasta el resultado con los originales
- `ejecuta`: humano
- `bloquea-hecho`: sí
- `depende-de`: CA-3, CA-5
- `comprobacion`: el ledger registra, con nombre y fecha, qué leyó el humano, cada discrepancia que encontró entre el texto consolidado y los tres ADR (o «ninguna») y, para cada una, si el verificador ya la había señalado

- **Given**: el estudio y el texto consolidado, después de la primera pasada del verificador.
- **When**: el humano lee el texto consolidado entero, con la tabla y los tres ADR al lado.
  Lee también todas las filas `sustituida` y `pregunta`.
- **Then**: el orquestador anota lo que el humano aporta en la evidencia de CA manuales del
  ledger. Una discrepancia que el verificador no vio es un hallazgo para el estudio y un dato
  para decidir si el segundo rol basta (riesgo 1 de la épica).

## Orden de trabajo

1. La tabla (CA-3, CA-4 y CA-6), antes de redactar nada.
2. El texto consolidado, a partir de las filas `vigente`.
3. Las cifras (CA-2 y CA-7) y el mapa de citas (CA-8).
4. El verificador. Dará PARCIAL, con CA-9 en `⏳`.
5. El humano (CA-9). Si no encuentra nada que cambiar, el verificador hace una ronda acotada.
   Si hay que corregir el estudio, toca una pasada completa (ADR-020 §7).

## Entidades y reglas afectadas

- **EPIC-013** CE-1, riesgo 1 (cambiar una decisión al resumirla) y riesgo 2 (acortar frente
  a fusionar).
- **ADR-013**, **ADR-014** y **ADR-025**: el material del piloto. No se editan.
- **ADR-016** y **ADR-024**: citan a ADR-013 y entran en el perímetro de CA-6.
- **ADR-020** y **ADR-023**: modelo de los CA manuales (CA-9).
- **RN-04** (un ADR aprobado no se edita): por eso el piloto vive fuera de `docs/adr/`.
- **RN-09** (ningún rol aprueba su propio trabajo): el texto lo escribe un rol y lo comprueba
  otro.
- Términos de `docs/fundacion/dominio.md`: ADR, ledger, gate.

## Fuera de alcance

- **Tocar `docs/adr/`**, cambiar RN-04 o FOUNDATION: es el punto 2 del desglose, con su ADR.
- **Escribir las demás specs de EPIC-013**: esperan a la decisión del humano.
- **Responder las preguntas `P-n`**: las responde el humano, después.
- **Actualizar las citas** del mapa de CA-8: es CE-4.
- **Crear el archivo**: en el piloto, los originales intactos en `docs/adr/` hacen de archivo.
- **Corregir hechos del contexto** que la documentación externa ya contradice: es drift, de
  EPIC-005.
- **Medir lo que leen los agentes en una sesión real** (CE-7): el piloto solo mide bytes.
- **Curar otros ADR**, como ADR-001 y ADR-010.

## Notas para el gate humano

### Decisiones que tomé y por qué

1. **Un solo texto consolidado para los tres.** El problema de la épica es que el encaje de
   Antigravity está repartido. La alternativa era curar ADR-013 y ADR-014 por separado y
   repartir ADR-025 entre los dos. Fusionar los tres prueba el caso más exigente. El ADR del
   modelo (punto 2) puede elegir la otra forma con este dato.
2. **El texto consolidado vive en un fichero aparte del estudio**, para medir su tamaño con
   `wc -c` sin descontar nada. Ninguno de los dos nombres empieza por `ADR-`: `valida.mjs`
   recorre todo `docs/` y validaría como artefacto cualquier fichero `ADR-NNN*`.
3. **Dos destinos más que los tres de la épica.** `aplicada` es para las notas de
   sustitución, que desaparecen al volcarlas. `pregunta` es para los choques. Sin ellos,
   esas filas no tendrían dónde ir.
4. **Una regla no va al archivo si nadie la sustituye.** Así, una regla no puede desaparecer
   por error en la clasificación.
5. **El reparto de los ahorros (CA-7) responde a la hipótesis del riesgo 2 casi gratis**: son
   cuentas por sección sobre ficheros que ya existen. Se añaden las cifras de los 25 ADR,
   porque en tres no se ve si el patrón se repite.
6. **El mapa de citas (CA-8)** comprueba si se puede cumplir CE-3 («una cita antigua se puede
   seguir»). En `a0762e8` hay 21 citas a una sección concreta de los tres, 14 de ellas a
   puntos de ADR-025, casi todas en código y tests. Si ADR-025 desaparece como id, son las
   primeras que se rompen.
7. **Quién comprueba qué.** CA-1 a CA-4, CA-7 y CA-8 son comprobaciones sin juicio: que el
   texto citado exista, la cobertura, que las cifras se repitan. CA-5 y CA-6 son juicio del
   verificador, que hace de segundo rol. CA-9 es el humano.
8. **Sin ADR.** Las convenciones de esta spec (qué es una regla, los destinos, cuándo se
   aplica una sustitución) solo valen para el piloto. Las fija para el método el ADR del
   punto 2, con lo aprendido aquí.

### Mirar con lupa

- **CA-9 bloquea `hecho`.** Te pide leer el texto consolidado entero contra los originales.
  Es la única forma de saber si el segundo rol basta, que es lo que el riesgo 1 dice que el
  piloto tiene que probar. Si prefieres que no bloquee, pasa a `bloquea-hecho: no`. Entonces
  la spec puede cerrarse sin tu contraste, y el dato del riesgo 1 queda pendiente.
- **La sustitución de ADR-013 §2 por ADR-014 es el caso difícil.** ADR-014 dice que sustituye
  «parcialmente» el punto 2, pero no qué frases. Su §6 cambia lo que hace la skill de los
  roles pesados: delegan en vez de cargar el rol. Para las demás, ADR-013 §2 sigue igual.
  CA-4.2 obliga a preguntar si eso no se puede leer sin interpretar.
- **Casos que el implementador tendrá que mirar**, sin que yo los resuelva aquí:
  - ADR-014 §6 y su Consecuencia fijan `core/roles/es/<rol>.md`. ADR-016 (multi-idioma) cita
    a ADR-013, dice que lo complementa y no sustituye a ninguno.
  - ADR-024 §3 amplía cómo se instala respecto a ADR-013 §1, y dice que no lo sustituye.

### Después del piloto

La decisión de si EPIC-013 sigue no es un CA: la toma el humano con el estudio, el ledger (lo
que encontró el verificador en cada ronda) y CA-9. Si sigue, sdd-producto la anota en la
épica y el arquitecto escribe el ADR del modelo de curación.
