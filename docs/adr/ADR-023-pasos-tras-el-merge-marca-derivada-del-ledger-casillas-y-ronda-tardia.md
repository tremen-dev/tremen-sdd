---
id: ADR-023
tipo: adr
estado: aprobada
historial:
  - {estado: borrador, fecha: 2026-12-14, por: sdd-arquitecto}
  - {estado: aprobada, fecha: 2026-12-14, por: Alberto Fojo}
aprobada-por: Alberto Fojo
---
# ADR-023: Pasos tras el merge: marca derivada del ledger, casillas y ronda tardía

- Deciders: propone sdd-arquitecto el 2026-12-14, por encargo de EPIC-008 (CE-6 y las
  entradas 75, 77, 85, 92 y 94 que la triage del 2026-12-14 sumó a su alcance). Lo
  aprueba el humano en el gate de SPEC-037. Falta que el humano lo apruebe. El 2026-12-14
  Alberto Fojo respondió a las cinco preguntas del arquitecto en los gates de SPEC-037 y
  SPEC-038 y aceptó las cinco recomendaciones:
  - la guarda de casillas aplica siempre, traiga o no el ledger la sección (§2);
  - no hay aviso de `valida.mjs` para los pasos condicionales (Alternativas);
  - el Resumen del tablero no cuenta las specs «hecho con pasos abiertos» (§1);
  - un paso se descarta con `n-a` en una ronda tardía, transcribiendo la decisión de una
    persona (§3);
  - se admiten las dos ramas de cierre, por spec y por épica (§4).
- Specs relacionadas:
  - **SPEC-037** (EPIC-008): el paso tras el merge, la sección de casillas, la guarda de
    `hecho`, el tablero y `sdd-como-vamos` (§1, §2, §5).
  - **SPEC-038** (EPIC-008): la ronda tardía y el PR de cierre (§3, §4).

  Construye sobre **ADR-020** (modelo de CA manual) y lo completa en §5, §8 y §10.
  **Supersede parcialmente ADR-020 §8**, solo en la frase «El paso de `⏳` a `✅` lo da
  siempre el verificador, en una pasada completa o en una ronda acotada (§7)»: se añade
  un tercer camino, la ronda tardía (§3 de este ADR), solo para una spec en `hecho`. El
  resto de ADR-020 sigue vigente, §7 y §10 incluidos. ADR-020 queda como registro
  inmutable (RN-04) y no se edita, igual que con ADR-021. También se apoya en ADR-009
  (quién escribe cada parte del ledger), ADR-017 (un `.sdd.json` ilegible cierra) y
  ADR-018 (ramas desde `origin/<rama por defecto>`).

## Contexto

ADR-020 §2 permite que un CA manual espere al merge (`cuando: tras-merge`, que exige
`bloquea-hecho: no`), y §5 deja que un CA con `bloquea-hecho: no` cierre la spec en `⏳`
o en `⚠️`. §10 dice qué hay que ver: una sección estándar del ledger, «Pendiente del
humano tras el merge», con casillas y dependencias; `sdd-como-vamos` las agrega en una
lista ordenada, y el tablero distingue «hecho» de «hecho con pasos humanos abiertos».
También dice que la evidencia que llega después «entra por §8 aunque la spec ya esté en
`hecho`».

Lo que §10 no fija, y los proyectos reales han necesitado
(`docs/mejoras-propuestas.md`):

- **Dónde vive la marca** «hecho con pasos humanos abiertos». El tablero se genera hoy
  solo de los frontmatters (`core/scripts/tablero.mjs`), y `hecho` es terminal en
  `TRANSITIONS`: no hay transición que pueda apuntar «ya no quedan pasos».
- **Qué es exactamente un paso** y cuándo la sección está completa. Entrada 18: cinco
  ledgers con pasos repartidos y dependientes, y la spec ya en `hecho`.
- **Desde cuándo se espera** (entrada 77): comprobaciones que dependen de las próximas
  noches, de las próximas cinco PR o de una semana de métricas. Se apuntaron a mano en
  ledgers, en la épica y en la memoria de la sesión.
- **Quién pasa un CA de `⏳` a `✅` cuando la spec ya está en `hecho`** (entrada 85). §8
  solo admite una pasada completa o una ronda acotada (§7), y la ronda acotada exige
  `en-revision` y una frontera calculada desde el commit verificado. Tras el merge, la
  rama por defecto avanza con el trabajo de otras specs, así que esa frontera no se
  cumpliría nunca. Y una pasada completa sobre una spec cerrada no tiene sentido: no
  hay transición a la que llevar.
- **Cómo entra todo eso en la rama por defecto** cuando el PR de la spec ya está
  fusionado (entrada 92: el cierre necesitó un cuarto PR solo de documentos, que nadie
  había previsto).

## Decisión

### 1. El paso tras el merge y la marca se derivan; no se guardan

Un **paso tras el merge** de una spec del modelo (ADR-020 §11) es un CA `[manual]` con
`bloquea-hecho: no`. Está **abierto** mientras no está cerrado en la matriz del ledger
(`estadoCierra` del lector: `✅` con calificadores válidos, o `n-a`), incluida la falta de
fila. Los CA con `cuando: tras-merge` son pasos siempre (ADR-020 §2 les exige
`bloquea-hecho: no`). Los de `cuando: codigo` con `bloquea-hecho: no` también: un paso
opcional (entrada 94) que no se hizo antes del merge queda abierto y se ve.

Un CA no manual con `bloquea-hecho: no` sin cerrar **no** es un paso tras el merge: no
espera a un humano. Sigue siendo un residual, como hoy.

Una spec está **en `hecho` con pasos humanos abiertos** cuando su frontmatter dice
`hecho` y tiene al menos un paso abierto. La marca **se calcula** con el lector único
(`core/lib/ca-manual.mjs`) a partir del frontmatter, de la ficha y de la matriz. No se
escribe en el frontmatter ni en ningún otro campo: la matriz ya dice qué CA está cerrado,
y una segunda copia podría contradecirla. El estado de la spec sigue siendo `hecho`: la
marca no es un estado de la máquina de estados.

El tablero (`tablero.mjs`) pasa a leer, además de los frontmatters, la ficha y el ledger
de las specs del modelo en `hecho`, siempre a través del lector. Una spec sin `[manual]`
se pinta igual que hoy. El tablero pinta la marca en la fila de la spec y añade una
**lista ordenada** de los pasos abiertos de todas las specs en `hecho`. El orden: un paso va
siempre detrás de los pasos abiertos de los que depende (`depende-de`); después, por
fecha efectiva (§2), por id de spec y por el orden del CA en la spec. `sdd-como-vamos`
lee esa misma lista, sin escribir el tablero. El Resumen del tablero sigue contando
specs por estado y no cuenta las que están en `hecho` con pasos abiertos: la marca no es
un estado, y la lista ya da el detalle.

### 2. La sección «Pendiente del humano tras el merge» y sus casillas

La plantilla del ledger trae la sección **«Pendiente del humano tras el merge»** (el
nombre de ADR-020 §10), con la marca `<!-- sdd-seccion: tras-merge -->`. Es la cuarta
marca de sección que leen los scripts, junto a `matriz`, `evidencia` y `veredicto`
(SPEC-033 CA-1). Como las otras, es un identificador y no se traduce.

Cada paso es una **casilla**, una línea de lista con esta forma:

```
- [ ] CA-4 (`desde 2026-12-20`) — texto libre
```

- `[ ]` o `[x]` (también `[X]`), y detrás el id del CA, con o sin negrita.
- Opcional: entre paréntesis, el token `` `desde AAAA-MM-DD` ``. Es la fecha a partir de
  la cual tiene sentido observar (entrada 77). Sin el token, la fecha efectiva es la de
  la última entrada `hecho` del historial de la spec.
- Detrás, texto libre para quien lee.
- Las demás líneas de la sección son prosa libre: no son casillas.

Lo que **no** va en la casilla, porque ya está en la ficha del CA (ADR-020 §2): quién
ejecuta, las precondiciones, la comprobación y `depende-de`. El protocolo, es decir, qué
se observa, qué hay que esperar (cinco ejecuciones nocturnas, una semana de métricas) y
desde qué suceso (el merge, un despliegue, una publicación), lo escribe el arquitecto en
la `comprobacion` del CA cuando escribe la spec (entrada 75). La casilla solo añade la
fecha concreta. Las dependencias y la comprobación que ADR-020 §10 asocia a cada paso
se leen de la ficha, y la lista ordenada del tablero (§1) las muestra junto a cada paso;
el texto libre de la casilla puede repetirlas para quien lee, pero no cuenta.

Reglas de coherencia, en una spec del modelo:
- una casilla nombra un CA de la spec que es un paso (manual, `bloquea-hecho: no`);
- como mucho hay una casilla por CA;
- `[x]` si y solo si el CA está cerrado en la matriz; `[ ]` si y solo si está abierto;
- el `desde`, si está, es una fecha `AAAA-MM-DD`.

**Quién escribe**:
- el verificador crea las casillas, porque dependen de la columna Estado, que es suya
  (ADR-009). Las escribe al dar el GREEN que cierra la spec con pasos abiertos, y las
  marca `[x]` cuando cierra el paso (§3);
- el orquestador solo puede añadir o cambiar el `desde` de una casilla abierta, cuando
  ocurre el suceso que empieza la espera. Es un dato de calendario, no un juicio.

**La guarda.** `estado.mjs` niega `hecho` a una spec del modelo si algún paso abierto no
tiene su casilla `[ ]`, o si alguna casilla incumple las reglas de coherencia. Aplica
siempre, también cuando el ledger no trae la sección: entonces faltan todas las casillas
y la guarda las nombra. Completa la
guarda de ADR-020 §5 con el mismo criterio: la prosa del rol no detiene a un agente, la
máquina de estados sí (RN-07).

### 3. La ronda tardía: evidencia en una spec en `hecho`

La evidencia de un paso tras el merge entra por la tabla de ADR-020 §8, sin cambios: solo
se añaden filas, las escribe quien ejecutó (o el orquestador, si ejecutó el humano) y
Commit es el SHA del código sobre el que se ejecutó. **La spec no se reabre**: `hecho`
sigue siendo terminal.

El paso de `⏳` (o `⚠️`) a `✅` de un paso abierto lo da el verificador en una **ronda
tardía**: el mismo script de la ronda acotada (`ronda-acotada.mjs`), aplicado a una spec
en `hecho`. Es admisible solo si se cumple todo esto:

1. la spec es del modelo y está en `hecho`;
2. el veredicto vigente del ledger es un GREEN o un veredicto de ronda tardía. **P** es el
   primer commit, en la historia del ledger alcanzable desde `HEAD`, cuyo ledger trae ese
   mismo veredicto vigente. La cabecera del veredicto vigente no ha cambiado desde P;
3. la spec es idéntica, byte a byte, a la de P: tras el cierre, el contrato no cambia;
4. en la matriz, las filas de los CA que en P no eran pasos abiertos son idénticas a las
   de P; no se añaden ni se borran filas, y en P había al menos un paso abierto;
5. la tabla de evidencia solo crece: las filas de P siguen iguales y en el mismo orden,
   delante de las nuevas;
6. cada fila nueva de evidencia es de un paso abierto en P, pasa las comprobaciones de
   formato del lector (`erroresEvidencia`), y su Commit existe y es un commit en el que
   la spec ya está en `hecho`. Así la evidencia se produjo sobre código que contiene la
   spec cerrada, venga de un merge o de un squash.

**No hay frontera de diff**, a diferencia de §7 de ADR-020. Esa frontera protege el
código verificado antes del merge. Después del merge el código es el de la rama por
defecto, que cambia por otras specs con sus propios gates, y no hay nada pendiente de
verificar de esta spec salvo sus pasos. Lo que protege la ronda tardía es el contenido
del ledger (puntos 3 a 6), y lo que impide colar código en el PR de cierre es
`require-spec` (RN-01), porque ese PR no sale de una rama `ft/`.

El verificador, si la ronda es admisible:
- juzga solo los pasos que lista el script, con sus filas nuevas, sin volver a pasar la
  suite;
- pasa a `✅` (con los calificadores de ADR-020 §4) solo los que tienen evidencia
  observable, y marca sus casillas `[x]`;
- pasa a `n-a` un paso que no se va a hacer (por ejemplo, un paso opcional sin los medios
  a mano) solo si transcribe la decisión de una persona, con su nombre y la fecha, en el
  resumen del veredicto. Es el mismo nivel que una salvedad (RN-12): el verificador no lo
  decide por su cuenta. Su casilla pasa a `[x]`, y el paso no necesita evidencia;
- escribe arriba la cabecera del veredicto con el token `` `tardia` `` y
  `` `commit <SHA de HEAD>` ``. Usa GREEN si ya no queda ningún paso abierto, PARCIAL si
  quedan pasos abiertos sin ningún hallazgo, y RED si rechaza alguna evidencia (el CA
  sigue abierto). Ninguno de los tres transiciona: no ejecuta `estado.mjs`.

Si la ronda no es admisible, el verificador lo dice y para. No hay pasada completa que
hacer sobre una spec cerrada.

`tardia` es un identificador, sin tilde, como `acotada`, y no se traduce. Su cabecera se
valida como la del PARCIAL (SPEC-033 CA-2): forma, fecha, firma de `sdd-verificador` y
`commit`. No va junto a `acotada` y solo vale en el ledger de una spec en `hecho`.

El script decide qué ronda aplica por el estado de la spec: `en-revision`, la acotada de
ADR-020 §7, sin cambios; `hecho`, la tardía. `--desde` no aplica a la tardía.

### 4. El cierre tras el merge entra por un PR de documentos con nombre fijo

- **El cierre de la spec va en su propio PR.** El `hecho`, el veredicto y el tablero van
  en el PR de la spec. Un paso tras el merge nunca lo retrasa, porque no bloquea `hecho`
  (ADR-020 §2). Así desaparece la causa de la entrada 92: un cierre que solo podía
  llegar después del merge.
- **Lo que llega después** (evidencia de pasos, ronda tardía, casillas, el `desde` y el
  tablero regenerado) entra por un PR solo de documentos, desde una rama con nombre fijo
  creada desde `origin/<rama por defecto>` (ADR-018):
  - `docs/tras-merge-SPEC-NNN` para una spec;
  - `docs/tras-merge-EPIC-NNN` para varias specs de una misma épica, con un commit por
    spec.
- El PR lleva `Refs: SPEC-NNN` (uno por spec). El merge sigue siendo humano.

### 5. Compatibilidad

- Todo se aplica solo a las specs del modelo (ADR-020 §11).
- Un ledger sin la sección «Pendiente del humano tras el merge» (los de las specs que se
  cerraron con plantillas anteriores) no da ningún error en `valida.mjs`. La marca del
  tablero sale igual de la matriz: lo que falta son las casillas y el `desde`, no los
  pasos (EPIC-008 CE-7: no se migra nada).
- La exigencia de casillas es una guarda de la **transición** a `hecho` (SPEC-037), no un
  error de `valida.mjs`. Por eso no alcanza a las specs ya cerradas.
- La ronda tardía no existe para las specs que no son del modelo. Su evidencia tardía
  sigue entrando como hoy, a mano.

## Consecuencias
### Positivas
- «Hecho con pasos humanos abiertos» no puede contradecir a la matriz: se calcula de
  ella. Cerrar el último paso lo quita del tablero sin tocar ningún frontmatter.
- La lista ordenada de pasos (entrada 18) y su fecha (77) salen de un solo lector, y
  `sdd-como-vamos` la lee en vez de reconstruirla por precedente.
- Un CA cumplido después de `hecho` (entrada 85) pasa a `✅` sin reabrir la spec, por un
  camino con guardas mecánicas y con el verificador como único juez (ADR-009).
- El cierre de la spec deja de depender del merge (entrada 92), y lo que llega después
  tiene una rama con nombre fijo que se puede pedir de una vez en un mandato.

### Negativas / follow-ups
- **El tablero deja de salir solo de los frontmatters.** `docs/fundacion/dominio.md`
  (términos `frontmatter` y `tablero`) dice que el tablero se deriva del frontmatter.
  Cuando SPEC-037 esté implementada, el arquitecto actualiza esa nota (RN-08). No se
  escribe antes porque sería una afirmación de futuro (RN-13).
- **La ronda tardía no tiene frontera de diff.** Su garantía es el contenido del ledger
  comparado con P (puntos 3 a 5) y el commit de cada fila nueva (punto 6). Que el PR de
  cierre no traiga código lo garantiza `require-spec` solo en las rutas vigiladas del
  proyecto; fuera de ellas, lo ve quien revisa el PR.
- **Un ledger antiguo sin la sección** se ve en el tablero con sus pasos abiertos, pero
  sin `desde`, que vale la fecha de `hecho`.
- **Las dependencias entre pasos de specs distintas** no se expresan: `depende-de` solo
  admite CA de la misma spec (ADR-020 §2). Si hace falta, es de EPIC-009.
- **La plantilla de mandato** (entrada 17) que nombraría la rama `docs/tras-merge-…` es de
  EPIC-010, no de este ADR.
- **Paridad gl/ca**: la marca `tras-merge` es un identificador más que SPEC-026 tiene que
  respetar, como las tres de SPEC-033 (decisión 3 de su gate).

## Alternativas consideradas
- **Un campo en el frontmatter** (`pasos-abiertos: [CA-3]`, o `posmerge:` como proponía
  la entrada 77). Rechazada: es una segunda copia de lo que ya dice la matriz. Nadie la
  mantendría al cerrar un paso, porque `hecho` es terminal y `estado.mjs` no reescribe
  una spec cerrada, y `valida.mjs` tendría que cuadrarla con el ledger de todas formas.
- **Un estado nuevo** («hecho con pasos», o «hecha, midiendo» para la épica).
  Rechazada: cambia `TRANSITIONS`, todas las guardas y el tablero, y el estado de épica
  quedó aparcado en el roadmap (triage del 2026-12-14). Un paso abierto no es trabajo en
  curso de la spec.
- **Una sección derivada por completo** (sin casillas: el tablero lo calcula todo).
  Rechazada: ADR-020 §10 pide casillas, y quien lee el ledger necesita ver el paso y su
  fecha sin ejecutar nada. Con la regla de coherencia, las casillas no pueden
  contradecir a la matriz.
- **Una sección fechada nueva para la evidencia tardía** (como proponía la entrada 85).
  Rechazada: la tabla de evidencia ya tiene Fecha y Commit por fila, y la cabecera
  `tardia` del veredicto fecha el juicio. Otra sección sería una segunda tabla de
  evidencia.
- **Reabrir la spec** (`hecho` → `en-revision`). Rechazada: `hecho` es terminal, y
  reabrir para un paso que no bloquea cambiaría la máquina de estados por un caso que la
  ronda tardía resuelve sin tocarla.
- **La ronda tardía con la frontera de diff de ADR-020 §7.** Rechazada: tras el merge, la
  rama por defecto cambia por otras specs y la frontera no se cumpliría nunca.
- **Que el orquestador pase el paso a `✅` al registrar la evidencia** (entrada 91 con
  la spec cerrada). Rechazada: es la puerta trasera que ADR-020 cierra. El juicio sigue
  siendo del verificador, y la ronda tardía lo abarata.
- **Un PR de cierre único por épica, obligatorio** (como proponía la entrada 92).
  Rechazada como única forma: obliga a esperar a todas las specs de la épica. Se admite
  como opción (`docs/tras-merge-EPIC-NNN`), junto a la rama por spec; las dos valen
  (decisión del humano, 2026-12-14).
- **Un aviso de `valida.mjs` por pasos condicionales dentro de un CA** (entrada 94).
  Rechazada: detectar «si está a mano» es una heurística de idioma, daría falsos positivos
  que bloquean el pre-commit y habría que traducirla a cada idioma, y `valida.mjs` no
  tiene canal de avisos. La regla queda en la prosa del arquitecto y en la plantilla de
  spec (decisión del humano, 2026-12-14).
- **Contar en el Resumen del tablero las specs «hecho con pasos abiertos».** Rechazada:
  la marca no es un estado (decisión del humano, 2026-12-14).

<!-- REGLA: un ADR aceptado es INMUTABLE. Para cambiar la decisión, escribe otro ADR que lo supersede (estado del viejo -> bloqueada + nota "superseded por ADR-NNN"). -->
