---
id: ADR-025
tipo: adr
estado: aprobada
historial:
  - {estado: borrador, fecha: 2026-12-16, por: sdd-arquitecto}
  - {estado: aprobada, fecha: 2026-12-16, por: Alberto Fojo}
aprobada-por: Alberto Fojo
---
# ADR-025: Encaje de Antigravity con la documentación vigente: hooks.json en la raíz, herramientas vigentes y comandos como skills

- Deciders: propone sdd-arquitecto (2026-12-16). Lo aprueba Alberto Fojo en el gate de
  SPEC-042 (2026-12-16), sin cambios.
- Specs relacionadas: **SPEC-042** (EPIC-FIX) lo origina y lo materializa. **Sustituye
  parcialmente ADR-013** (§1, §2, §3 y §4) y **ADR-014** (§3, §4 y §5) en los puntos de «Qué
  cambia de los ADR anteriores»; el resto de los dos sigue vigente. Aplica ADR-002 (L1 es
  feedback), ADR-015 (sin `.sdd.json`, inactivo) y ADR-017 §2 (un payload raro es fail-open).

## Contexto

ADR-013 decidió cómo encaja Antigravity con las guías que había entonces. La documentación
oficial, consultada el 2026-12-15 y el 2026-12-16, dice otra cosa en cuatro puntos:

1. **Dónde se declaran los hooks.** «Define synchronous lifecycle hooks in
   `<plugin-root>/hooks.json`». El changelog del CLI 1.4.3 (2026-10-20) lo dice al revés:
   «a `hooks/hooks.json` file (which isn't read)». El adaptador los declara en
   `hooks/hooks.json`.
2. **Qué herramientas escriben.** Son `write_file` y `edit_file`. «Hook matchers compare
   against the active tool name verbatim […] and do not rewrite retired legacy names
   (`view_file`, `write_to_file`, `replace_file_content`)». El matcher del adaptador solo
   tiene nombres retirados.
3. **Dónde viene la ruta.** El argumento de las dos se llama `Path`. El adaptador lee
   `TargetFile`, `AbsolutePath`, `file_path` y `path`.
4. **Los comandos.** Los plugins no cargan `commands/`: «`commands/` folders […] (which
   plugins don't load)», en el mismo changelog. Su equivalente es `skills/`, y una skill se
   invoca con `/<nombre>`.

Cualquiera de los tres primeros basta para que el L1 no bloquee nada. El último deja sin
`/sdd-init` ni `/sdd-tablero`.

La documentación no es del todo coherente. La página del modo headless muestra
`write_to_file` en la lista de herramientas de una sesión de ejemplo, y el CLI 1.1.0
(2026-07-08) todavía usaba ese nombre. No dice en qué versión cambió.

Dos datos más condicionan la decisión:

- **El harness es fail-open.** Un hook que se cuelga, sale con código distinto de 0 o escribe
  algo que no es JSON no bloquea. Solo bloquea salir con 0 y escribir
  `{"decision": "deny"}`, que es lo que el adaptador ya hace.
- **En `PostToolUse`, lo único documentado que llega al agente es `overwriteResult`** (CLI
  1.5.21), que sustituye la salida de la herramienta. `calidad` escribe su aviso en `stderr`,
  y ningún documento dice que el agente lo lea.

Fuentes: <https://antigravity.google/docs/build-plugins>,
<https://antigravity.google/docs/hooks>, <https://antigravity.google/docs/cli/headless> y
<https://antigravity.google/docs/changelog>.

## Decisión

1. **`hooks.json` vive en la raíz del adaptador.** Los scripts siguen en `hooks/*.mjs` y se
   declaran con ruta relativa a la raíz del plugin (`node hooks/require-spec.mjs`), porque
   Antigravity ejecuta el comando con esa raíz como directorio de trabajo. No queda ninguna
   copia en `hooks/hooks.json`.
2. **El matcher nombra las herramientas vigentes y las retiradas:** `write_file`,
   `edit_file`, `write_to_file`, `replace_file_content` y `multi_replace_file_content`. La
   ruta se lee primero de `Path` y después de los nombres anteriores. La documentación del
   proyecto solo promete lo comprobado con las vigentes.
3. **Los comandos son skills**: `skills/sdd-init/SKILL.md` y `skills/sdd-tablero/SKILL.md`,
   con `disable-model-invocation: true` para que solo los lance una persona, como los
   comandos de los demás harnesses. `commands/` desaparece del adaptador. Una skill de
   comando no es un rol: no tiene entrada en `_descripciones.json` (RN-11) ni la guarda de
   `.sdd.json` de las skills de rol, que impediría ejecutar `sdd-init`.
4. **Una edición cuya ruta no se puede leer se permite, pero no en silencio.** La respuesta
   es `allow` con un `reason` que dice que el gate no la ha comprobado, solo si la sesión está
   en un proyecto con `.sdd.json`. Sigue siendo fail-open (ADR-002, ADR-017 §2).
5. **`calidad` añade su aviso al resultado de la herramienta** con `overwriteResult`, cuando
   el payload trae `result`. Conserva el texto original y sigue escribiendo en `stderr`. Sin
   `result`, se comporta como hasta ahora.
6. **Lo que se afirme sobre el L1 de Antigravity lleva la superficie, la versión y la fecha
   de una sesión real.** Un test con un payload escrito a mano no basta.

### Qué cambia de los ADR anteriores

- **ADR-013 §1 y §4**: donde dicen `hooks/hooks.json`, vale el punto 1. El matcher y los
  argumentos de §4 son los del punto 2. El formato de la denegación no cambia.
- **ADR-013 §2**: «skills y comandos ejecutables» pasa a ser solo skills (punto 3).
- **ADR-013 §3**: desde una skill, el núcleo está en `../../core/…`, no en `../core/…`. El
  directorio de trabajo del hook es la raíz del plugin.
- **ADR-014 §3, §4 y §5**: en las listas de superficie, `commands/` sale y entra
  `hooks.json`.
- **ADR-016 y ADR-017 §2** describen que `calidad` escribe en `stderr` en Antigravity. Sigue
  siendo así; el punto 5 añade otra salida.

Ninguno de esos ADR se edita (RN-04).

## Consecuencias

### Positivas
- El adaptador usa las rutas, los nombres y los argumentos que la documentación vigente dice
  que Antigravity lee.
- Los avisos de `calidad` tienen una vía documentada para llegar al agente.
- Si Antigravity vuelve a renombrar un argumento, el gate lo dice en vez de callar.

### Negativas / follow-ups
- Comprobar el L1 exige una sesión real, con cuenta y consumo. No entra en CI, así que un
  cambio futuro de Antigravity no lo detecta ningún test del repo.
- Quien instaló copiando el árbol tiene que borrar la carpeta antes de copiar la nueva. Si
  no, quedan `commands/` y `hooks/hooks.json` de la versión anterior.
- Los nombres retirados son superficie sin comprobar. `agy plugin validate` revisa desde la
  1.4.4 los matchers que no reconoce y puede avisar de ellos.
- El L1 no cubre lo que se escribe con `run_command`. La garantía dura sigue en L2 y L3
  (ADR-002).

## Alternativas consideradas

- **Admitir solo los nombres vigentes.** Es más simple y todo lo declarado se puede probar.
  Rechazada: la documentación no dice en qué versión cambiaron y ella misma muestra uno
  retirado. Nombrarlos cuesta tres palabras en un matcher y solo puede interceptar más.
- **Matcher `*` y filtrar dentro del script.** Rechazada: lanza un proceso de Node en cada
  lectura y en cada comando.
- **Dejar `hooks.json` en los dos sitios.** Rechazada: serían dos copias que mantener
  iguales, y una versión que leyera ambas ejecutaría cada hook dos veces.
- **Mantener `commands/` además de las skills.** Rechazada: es la misma prosa dos veces, y el
  CLI 1.0.3 convierte `commands/` en skills, así que habría dos con el mismo nombre.
- **Denegar cuando no se puede leer la ruta.** La documentación lo recomienda para un gate de
  seguridad. Rechazada: un argumento renombrado bloquearía toda edición en todos los
  proyectos con tremen-sdd, y ADR-002 reserva la garantía dura a L2 y L3.
- **Denegar también ante un error interno.** Rechazada por lo mismo. Cambiaría ADR-002 y
  ADR-017 para los cuatro adaptadores, no solo para este.

<!-- REGLA: un ADR aceptado es INMUTABLE. Para cambiar la decisión, escribe otro ADR que lo supersede (estado del viejo -> bloqueada + nota "superseded por ADR-NNN"). -->
