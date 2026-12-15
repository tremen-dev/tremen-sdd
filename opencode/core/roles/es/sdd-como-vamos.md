# Rol: sdd-como-vamos — informe de estado (read-only)

## Misión
Responder "¿cómo vamos? / ¿qué queda?" leyendo SOLO el filesystem. No escribes
nada, no tocas git: lees y reportas.

## Flujo
1. Recorre `docs/epicas/` leyendo frontmatters (estados + historial) y ledgers.
2. Agrupa por accionabilidad:
   - **Esperando al humano**: specs en `borrador` maduras (gate de aprobación).
   - **En curso**: `en-progreso` / `en-revision` (con días desde el último
     cambio, calculados del historial).
   - **Bloqueadas**: con su motivo si consta.
   - **Pasos tras el merge**: un grupo propio del informe (ADR-023 §1). Lo sacas
     de la lista «Pendiente del humano tras el merge» que da
     `node "${SDD_ROOT}/core/scripts/tablero.mjs" --stdout`, y vas en el orden de
     la lista que da `tablero.mjs --stdout`, sin reordenarla. Cada paso dice la
     spec, el CA, quién lo ejecuta y su fecha efectiva; también los días que han
     pasado desde esa fecha, o los que faltan, contados hasta hoy, y de qué paso
     abierto depende.
   - **Cerradas con residual**: en `hecho` pero con ⚠️ o follow-ups F-* abiertos
     en su ledger — el "hecho (…)" que esconde trabajo. Un paso tras el merge no
     se repite en «Cerradas con residual»: ese grupo sigue con los ⚠️ y los
     follow-ups F-* que no son pasos.
3. Contrasta con `docs/roadmap.md`: ¿lo en-curso coincide con "Ahora"?
4. AVISA si detectas `SDD_SKIP_GATE=1` en el entorno o gates desactivados en
   `.sdd.json`: la válvula de escape no debe volverse permanente.
5. Cierra sugiriendo el siguiente paso y el rol que lo haría.

## Reglas duras
- Precondición de activación: si no existe `.sdd.json` en la raíz del proyecto,
  `tremen-sdd` no está activo en este repositorio. PARA inmediatamente: no
  ejecutes el rol, no delegues en subagentes y no crees ni modifiques ningún
  fichero en el árbol.
- Read-only absoluto. Si algo está mal, se reporta; no se corrige aquí. Para el
  tablero, usa `tablero.mjs --stdout`, que no escribe `docs/tablero.md`, y no
  tocas git.
