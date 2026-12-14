---
id: SPEC-033
tipo: ledger
epica: EPIC-008
---
# Ledger — SPEC-033 Roles del orquestador y del verificador en el modelo de CA manual

## Resumen
- Fase: <!-- refleja el estado de la spec; la fuente de verdad es el frontmatter de la spec -->
- Rama: `ft/SPEC-033-roles-del-orquestador-y-del-verificador-en-el-modelo-de-ca-manual`

## Matriz de criterios de aceptación
<!-- Escritores: sdd-implementador rellena Implementado y Test; sdd-verificador rellena Verif. y Estado. Nunca al revés. -->
<!-- Estados por CA: ✅ cerrado · ⚠️ parcial/salvedad sin aceptar · 🚧 en curso · ❌ sin empezar · n-a · ⏳ CA manual pendiente (solo en un CA [manual]) -->
<!-- Calificadores de ✅ (ADR-020 §4 de tremen-sdd), cada uno como mucho una vez: ✅ [desviación] (se cumplió la comprobación con otro medio) · ✅ [salvedad: <persona>, <AAAA-MM-DD>] (una persona aceptó la diferencia ese día) · ✅ [confirmado: <persona>, <AAAA-MM-DD>] (lo ejecutó un agente y la persona confirmó el resultado). -->
<!-- Un CA está ✅ solo cuando Implementado + Test + Verif. aplicables están en verde. Una salvedad no aceptada por una persona nunca es ✅ (RN-12 de tremen-sdd): queda en ⚠️ hasta que una persona la acepta. -->
| CA | Implementado (fichero) | Test (fichero/caso) | Verif. | Estado |
|---|---|---|---|---|
| CA-1 | `core/templates/es/artefactos/SPEC.ledger.md` (marcas `<!-- sdd-seccion: matriz|evidencia|veredicto -->` bajo cada título); `core/lib/ca-manual.mjs` (`seccionesLedger`, `MARCAS_SECCION`; `titulosLedger` saca cada título de la única sección con su marca, null si falta o se repite; `sin-matriz` con la marca como título si no hay título); `tools/checks/prosa-gates.mjs` (`checkPlantillasLedger`, cableado en `npm run check` vía prosa-gates); `tools/tests/golden/scaffold-es.json` (solo la entrada del ledger) | `core/tests/ca-manual-marcas-seccion.test.mjs`: 1.1 marcas en la plantilla es; 1.2 (a) y (b) títulos traducidos, lector, valida y hecho en árbol zz; 1.3 (c) y (e) título null, valida ≠0 y hecho negado con la spec intacta. `tools/tests/plantillas-ledger.test.mjs`: 1.4 árbol real, (a) zz pasa y nombra es, zz; (c), (d), (e) y matriz de otras columnas fallan nombrando idioma, plantilla y marca/tabla. 1.5: `ledger-evidencia-plantilla` CA-3.5 y `golden-es` sin cambios. 1.6: `ca-manual-secciones` sin cambios | | ❌ |
| CA-2 | | | | ❌ |
| CA-3 | | | | ❌ |
| CA-4 | | | | ❌ |
| CA-5 | | | | ❌ |
| CA-6 | | | | ❌ |
| CA-7 | | | | ❌ |
| CA-8 | | | | ❌ |
| CA-9 | | | | ❌ |
| CA-10 | | | | ❌ |

## Evidencia de CA manuales
<!-- ADR-020 §8 de tremen-sdd. Solo se añaden filas, una por CA [manual] y entorno (Entorno vacío o - si su comprobacion no tiene etiqueta). La escribe quien ejecutó: el orquestador si ejecutó el humano, con lo que el humano aportó. Observado es el resultado de la `comprobacion`, no la salida del comando. Commit es el SHA del código sobre el que se ejecutó (7 a 40 hex). Fecha en AAAA-MM-DD. Notas: desviación, consentimiento confirmado y por quién, precondiciones. Añadir filas no toca Verif., Estado ni el veredicto: el paso de ⏳ a ✅ lo da siempre el verificador. -->
| CA | Entorno | Ejecutó | Observado | Commit | Fecha | Notas |
|---|---|---|---|---|---|---|

## Veredicto del verificador
<!-- GREEN/RED + fecha + resumen. Lo escribe SOLO sdd-verificador. -->

## Evidencia visual
<!-- Tabla CA → captura en _qa/SPEC-033/. Informe HTML opcional: _qa/SPEC-033/informe.html -->

## Salvedades / follow-ups
<!-- IDs F-SPEC-033-1, F-SPEC-033-2… con destino (spec futura o EPIC-MEJORA). -->

## Cómo retomar (handoff)
<!-- Estado real del trabajo para la siguiente sesión: qué está hecho, qué falta, dónde seguir. -->
