---
id: ADR-024
tipo: adr
estado: aprobada
historial:
  - {estado: borrador, fecha: 2026-12-15, por: sdd-arquitecto}
  - {estado: aprobada, fecha: 2026-12-16, por: Alberto Fojo}
aprobada-por: Alberto Fojo
---
# ADR-024: El ref publicado lleva un árbol por adaptador: entra antigravity

- Deciders: propone sdd-arquitecto (2026-12-15). Lo aprueba Alberto Fojo en el gate de
  SPEC-041 (2026-12-16), sin cambios. Que Antigravity entre en la versión siguiente a 0.6.1
  ya lo decidió el humano el 2026-12-15 (`docs/roadmap.md`, «Publicar 0.6.0»). Este ADR
  decide cómo cambia el contrato del ref publicado.
- Specs relacionadas: **SPEC-041** (EPIC-FIX) lo origina y lo materializa. **Sustituye
  parcialmente ADR-010** en los tres puntos de «Qué cambia de ADR-010»; el resto de ADR-010
  sigue vigente. Aplica ADR-011 (autodescubrimiento frente a enumeración) y ADR-013 §1
  (dónde se instala Antigravity). No sustituye a ninguno de los dos.

## Contexto

ADR-010 §2 fija el contenido exacto de la raíz del ref publicado, con tres árboles:
`claude-code/`, `kimi-code/` y `opencode/`. `tools/publica.mjs` lo trata como contrato:
`verificaLayout` rechaza cualquier entrada de más o de menos.

EPIC-006 añadió el cuarto adaptador, `adapters/antigravity/`, y dejó la publicación fuera de
su alcance. Las versiones 0.6.0 y 0.6.1 se publicaron sin él. Nada falló: la lista de
harnesses de `publica.mjs` está escrita a mano y ningún test la compara con `adapters/`. Es
el fallo en silencio que ADR-011 describe para los checks enumerados.

La versión tiene el mismo hueco. ADR-010 §4 nombra «`version` de cada
`.claude-plugin/plugin.json`», y `tools/checks/version-unica.mjs` solo mira esa ruta. El
manifiesto de Antigravity está en `adapters/antigravity/plugin.json`, en la raíz del
adaptador, y sigue en 0.5.0 desde que se creó.

## Decisión

1. **El ref publicado lleva un árbol por cada adaptador de `adapters/`.** Con los
   adaptadores de hoy son cuatro: `claude-code/`, `kimi-code/`, `opencode/` y
   `antigravity/`.
2. **La lista de árboles sigue escrita a mano en `tools/publica.mjs`, y un test exige que
   coincida con los directorios de `adapters/`.** Un adaptador nuevo deja el test en rojo
   hasta que alguien lo añade a la publicación. Dejar uno fuera a propósito exige cambiar
   este ADR.
3. **Antigravity se instala desde el mismo ref que Kimi Code y opencode**: se clona el tag y
   se copia `antigravity/` al destino que fija ADR-013 §1, en el proyecto
   (`.agents/plugins/tremen-sdd/`) o en el usuario (`~/.gemini/config/plugins/tremen-sdd/`).
4. **`package.json` es la única fuente de versión para todo `plugin.json` de un adaptador**,
   esté en `.claude-plugin/` o en la raíz del adaptador. El check los descubre recorriendo
   `adapters/`, sin nombrar harnesses.

### Qué cambia de ADR-010

- **§2**: la lista de árboles de la raíz pasa a ser la del punto 1. El resto de la raíz
  (`.claude-plugin/marketplace.json`, `PROVENANCE.json`, `README.md`) no cambia, y el
  catálogo sigue siendo solo de Claude Code.
- **§4**: donde dice «cada `.claude-plugin/plugin.json`», vale lo del punto 4.
- **§6**: se añade Antigravity como consumidor, según el punto 3.

ADR-010 no se edita (RN-04).

## Consecuencias

### Positivas
- Quien usa Antigravity instala sin clonar la fuente ni construir, como el resto.
- Un quinto adaptador no puede quedarse fuera de la publicación sin que falle la suite.
- Una versión sin actualizar en un `plugin.json` falla en `npm run check`.

### Negativas / follow-ups
- Un adaptador a medio hacer no puede llegar a `main` sin publicarse en la versión
  siguiente. Es intencionado: si hace falta esperar, se queda en su rama.
- Cortar una versión toca un fichero más, `adapters/antigravity/plugin.json`. El check avisa
  si se olvida.
- Cada publicación crece con otra copia del núcleo.
- Publicar el árbol no demuestra que los hooks de Antigravity funcionen una vez instalados.
  SPEC-041 lo recoge como hallazgo, y el humano decidió en su gate que se trate en otra spec
  de EPIC-FIX, en la misma versión y antes del tag.

## Alternativas consideradas

- **Derivar la lista de `adapters/` al publicar, sin escribirla.** Rechazada: un directorio
  suelto en `adapters/` se publicaría solo, y un tag publicado no se corrige (ADR-010 §4).
  Con la lista y el test, el cambio pasa por una revisión.
- **Añadir `antigravity` a la lista sin ADR.** Rechazada: ADR-010 §2 es un contrato
  exacto y está aprobado. Cambiarlo solo en el código dejaría el ADR y el script en
  desacuerdo, y el hueco seguiría abierto para el quinto adaptador.
- **Publicar Antigravity en otra rama o en otro tag.** Rechazada: ADR-010 decide que una
  sola publicación sirve a todos los harnesses, y con dos refs habría dos versiones que
  mantener alineadas.
- **Quitar `version` del `plugin.json` fuente de Antigravity y dejar que la ponga el
  build.** Funciona, porque el build la escribe siempre. Rechazada: el check exige que el
  `plugin.json` de Claude Code la declare, y habría dos reglas para el mismo dato.

<!-- REGLA: un ADR aceptado es INMUTABLE. Para cambiar la decisión, escribe otro ADR que lo supersede (estado del viejo -> bloqueada + nota "superseded por ADR-NNN"). -->
