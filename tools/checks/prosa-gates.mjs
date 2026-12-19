#!/usr/bin/env node
// SPEC-006 CA-6: la prosa del documentalista debe contener la regla dura de que
// NO ejecuta transiciones de gate ni cierra/propone cerrar una épica — el cierre
// de épica es un gate humano. Este check verifica la PRESENCIA de la regla escrita
// (RN-06, fuente única). La garantía de comportamiento es la barrera estructural
// de estado.mjs (SPEC-006 CA-1..CA-4); esto solo refuerza en prosa.
import fs from 'node:fs';
import path from 'node:path';
import { REPO_ROOT, SKILLS_DE_COMANDO, walk } from './_util.mjs';
import { esEntrypoint } from '../../core/lib/entrypoint.mjs';
import { seccionesLedger, MARCAS_SECCION } from '../../core/lib/ca-manual.mjs';

export const DOC_DOCUMENTALISTA = 'core/roles/es/sdd-documentalista.md';

// Normaliza para que la comprobación no sea frágil ante acentos, mayúsculas,
// marcas markdown (*, `) o espaciado: quita diacríticos y colapsa blancos.
const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[*`]/g, '').replace(/\s+/g, ' ');

// Marcadores que la prosa del documentalista DEBE contener (CA-6). No es un
// censo de wording exacto: son los tres conceptos irrenunciables.
export const REGLAS_REQUERIDAS = [
  { id: 'no-ejecuta-gate', re: /no ejecutas transiciones de gate/, que: 'que no ejecuta transiciones de gate humano' },
  { id: 'no-propone-cerrar-epica', re: /ni propones cerrar una epica/, que: 'que no cierra ni propone cerrar una épica' },
  { id: 'cierre-epica-es-humano', re: /cierre de epica es un gate humano/, que: 'que el cierre de épica es un gate humano' },
];

export function checkProsaGates(contenido) {
  const t = norm(contenido);
  const faltan = REGLAS_REQUERIDAS.filter((r) => !r.re.test(t));
  return { ok: faltan.length === 0, faltan };
}

export const normalizaProsa = norm;

// SPEC-028 CA-2 (ADR-018 §1, ADR-012): la prosa del orquestador DEBE contener la
// regla de sincronizar con el remoto antes de trabajar. Mismo estilo que el
// documentalista: presencia de los conceptos, no censo de wording.
export const DOC_ORQUESTADOR = 'core/roles/es/sdd-orquestador.md';
export const REGLAS_ORQUESTADOR = [
  { id: 'fetch-antes-de-leer', re: /git fetch antes de leer estado/,
    que: 'la orden de hacer git fetch antes de leer estado o crear artefactos' },
  { id: 'rama-por-defecto-frente-a-origin', re: /la rama por defecto local no va por detras de origin\/<rama por defecto>/,
    que: 'la comprobación de la rama por defecto local frente a origin/<rama por defecto>' },
  { id: 'parada-ante-divergencia', re: /divergencia[^.]*para y diselo al humano/,
    que: 'la parada ante divergencia' },
  { id: 'rama-desde-origin', re: /crea las ramas ft\/spec-nnn-slug desde origin\/<rama por defecto>/,
    que: 'la creación de ft/SPEC-NNN desde origin/<rama por defecto>' },
];

// SPEC-033 CA-7 (ADR-020 §3, §6, §7, §8, §10): el orquestador reúne los CA
// manuales, confirma precondiciones y consentimiento en su sesión y conduce el
// PARCIAL. Amplía el check del orquestador: REGLAS_ORQUESTADOR (SPEC-028) sigue
// igual y checkProsaOrquestador exige las dos listas.
export const REGLAS_ORQUESTADOR_MANUALES = [
  { id: 'reunir-antes-del-verificador', re: /antes de lanzar al verificador lees la ficha de cada ca manual con cuando: codigo/,
    que: 'que antes de lanzar al verificador lee la ficha de cada CA manual con `cuando: codigo` (CA-7.1)' },
  { id: 'ejecutar-los-que-se-pueden', re: /los que se pueden ejecutar ya se ejecutan antes de lanzarlo/,
    que: 'que los CA manuales que se pueden ejecutar ya se ejecutan antes de lanzar al verificador (CA-7.1)' },
  { id: 'confirmar-en-tu-sesion', re: /las precondiciones y el consentimiento se confirman con el humano en tu sesion, antes de lanzar al verificador/,
    que: 'que precondiciones y consentimiento se confirman con el humano en su sesión (CA-7.2)' },
  { id: 'consentimiento-nunca-subagente', re: /las acciones de consentimiento las ejecutas tu o el humano tras su «si», nunca un subagente/,
    que: 'que las acciones de `consentimiento` las ejecuta él o el humano, nunca un subagente (CA-7.2)' },
  { id: 'consentimiento-no-en-prompt', re: /no le pasas el consentimiento a un subagente en el prompt/,
    que: 'que no pasa el consentimiento a un subagente en el prompt (CA-7.2)' },
  { id: 'evidencia-del-humano', re: /la evidencia de lo que ejecuto el humano la escribes tu/,
    que: 'que la evidencia de lo que ejecutó el humano la escribe él (CA-7.3)' },
  { id: 'fila-por-ca-y-entorno', re: /una fila nueva por ca y entorno en «evidencia de ca manuales», con lo que el humano aporto/,
    que: 'una fila nueva por CA y entorno, con lo que aportó el humano (CA-7.3)' },
  { id: 'commit-de-la-evidencia', re: /commit es el sha del codigo sobre el que se ejecuto/,
    que: 'que Commit es el SHA del código sobre el que se ejecutó (CA-7.3)' },
  { id: 'notas-consentimiento', re: /en notas van el consentimiento confirmado y por quien, y las precondiciones/,
    que: 'que en Notas van el consentimiento confirmado y por quién, y las precondiciones (CA-7.3)' },
  { id: 'no-toca-verif-estado-veredicto', re: /no tocas verif\., estado ni el veredicto/,
    que: 'que no toca Verif., Estado ni el veredicto (CA-7.3)' },
  { id: 'commitea-antes-del-verificador', re: /la commiteas antes de lanzar al verificador/,
    que: 'que commitea la evidencia antes de lanzar al verificador (CA-7.3)' },
  { id: 'receta-y-registro-por-ruta', re: /si \.sdd\.json declara recetamanuales o registromanuales, pasas la ruta en el encargo, no su contenido/,
    que: 'que pasa la ruta de `recetaManuales`/`registroManuales` en el encargo, no su contenido (CA-7.4)' },
  { id: 'parcial-no-transiciona', re: /ante un parcial: - no transicionas la spec y no lo cuentas como iteracion en rojo/,
    que: 'que ante un PARCIAL no transiciona ni lo cuenta como iteración en rojo (CA-7.5)' },
  { id: 'parcial-consigue-evidencia', re: /consigues la evidencia que falta segun la ficha de cada ca en ⏳, la registras/,
    que: 'que ante un PARCIAL consigue y registra la evidencia que falta según la ficha (CA-7.5)' },
  { id: 'parcial-lanza-ronda-acotada', re: /lanzas al verificador para una ronda acotada, con el id de la spec, la rama y el commit base/,
    que: 'que lanza al verificador para una ronda acotada con spec, rama y commit base (CA-7.5)' },
  { id: 'no-pasa-el-sha', re: /no le pasas el sha verificado: lo lee del veredicto/,
    que: 'que no le pasa el SHA verificado: lo lee del veredicto (CA-7.5)' },
  { id: 'ronda-no-admisible-no-la-rodeas', re: /si la ronda no es admisible, el verificador hace una pasada completa\. no la rodeas/,
    que: 'que si la ronda no es admisible no la rodea: pasada completa (CA-7.6)' },
  { id: 'tras-merge-no-impide', re: /un ca manual con cuando: tras-merge o bloquea-hecho: no no impide el green ni el pr/,
    que: 'que un CA manual tras el merge o que no bloquea no impide el GREEN ni el PR (CA-7.7)' },
  { id: 'tras-merge-en-el-pr', re: /lo dices en el pr como pendiente del humano/,
    que: 'que lo dice en el PR como pendiente del humano (CA-7.7)' },
];

export function checkProsaOrquestador(contenido) {
  const t = norm(contenido);
  const faltan = [...REGLAS_ORQUESTADOR, ...REGLAS_ORQUESTADOR_MANUALES].filter((r) => !r.re.test(t));
  return { ok: faltan.length === 0, faltan };
}

// SPEC-033 CA-6 (ADR-020 §3, §6, §7, §8, §9): el verificador emite PARCIAL,
// registra el commit verificado y hace la ronda acotada con el script.
export const DOC_VERIFICADOR = 'core/roles/es/sdd-verificador.md';
export const REGLAS_VERIFICADOR = [
  { id: 'tres-veredictos', re: /tres veredictos \(adr-020 §6\): green, red o parcial/,
    que: 'los tres veredictos GREEN, RED y PARCIAL (CA-6.1)' },
  { id: 'parcial-definicion', re: /parcial: una pasada completa sin ningun hallazgo en la que todo cumple la guarda de hecho salvo que algun ca manual bloqueante sigue en ⏳/,
    que: 'la definición del PARCIAL (CA-6.1)' },
  { id: 'un-hallazgo-es-red', re: /con un solo hallazgo es red/,
    que: 'que con un solo hallazgo es RED (CA-6.1)' },
  { id: 'parcial-no-cambia-estado', re: /si parcial, no ejecutas estado\.mjs: la spec sigue en en-revision/,
    que: 'que el PARCIAL no ejecuta estado.mjs y la spec sigue en en-revision (CA-6.2)' },
  { id: 'cabecera-arriba', re: /en un parcial escribes, arriba de la seccion «veredicto del verificador», la cabecera/,
    que: 'que en un PARCIAL escribe la cabecera arriba de la sección de veredicto (CA-6.3)' },
  { id: 'commit-verificado-en-cabecera', re: /parcial — aaaa-mm-dd — sdd-verificador \(commit <sha de head verificado>\)/,
    que: 'la cabecera del PARCIAL con el commit de HEAD verificado (CA-6.3)' },
  { id: 'pendientes-y-lista-al-orquestador', re: /pones en ⏳ los ca manuales pendientes y devuelves al orquestador la lista de lo que falta, con la ficha de cada ca/,
    que: 'que pone en ⏳ los manuales pendientes y devuelve al orquestador lo que falta con su ficha (CA-6.3)' },
  { id: 'ficha-completa', re: /quien ejecuta, precondiciones, consentimiento, manos y comprobaciones/,
    que: 'los campos de la ficha que devuelve (CA-6.3)' },
  { id: 'ronda-empieza-por-el-script', re: /ronda-acotada\.mjs" <spec> antes de juzgar nada/,
    que: 'que la ronda acotada empieza por ronda-acotada.mjs antes de juzgar nada (CA-6.4)' },
  { id: 'no-admisible-pasada-completa', re: /si no es admisible, haces una pasada completa: no la fuerzas ni la rodeas/,
    que: 'que si la ronda no es admisible hace una pasada completa sin forzarla ni rodearla (CA-6.4)' },
  { id: 'admisible-sin-suite', re: /si es admisible, no vuelves a pasar la suite: juzgas solo los ca que lista, con sus filas de evidencia nuevas/,
    que: 'que si es admisible no repite la suite y juzga solo los CA que lista (CA-6.4)' },
  { id: 'cabecera-acotada', re: /escribes la cabecera del veredicto con acotada/,
    que: 'que la cabecera de la ronda acotada lleva `acotada` (CA-6.4)' },
  { id: 'ronda-no-cambia-otros-ca', re: /no cambia el estado de un ca que no estaba en ⏳/,
    que: 'que la ronda acotada no cambia el Estado de un CA que no estaba en ⏳ (CA-6.5)' },
  { id: 'ronda-no-red-a-green', re: /no convierte un red en green/,
    que: 'que la ronda acotada no convierte un RED en GREEN (CA-6.5)' },
  { id: 'evidencia-observable', re: /pasas un ca manual de ⏳ a ✅ solo si cada una de sus comprobaciones tiene evidencia registrada que juzgas observable/,
    que: 'que de ⏳ a ✅ solo con evidencia observable de cada comprobación (CA-6.6)' },
  { id: 'sin-error-no-basta', re: /«el comando termino sin error» no basta/,
    que: 'que «el comando terminó sin error» no basta (CA-6.6)' },
  { id: 'confirmado-solo-transcribe', re: /\[confirmado: [^\]]*\] solo transcribe la confirmacion de una persona[^.]*no la das tu/,
    que: 'que ✅ [confirmado: …] solo transcribe la confirmación de una persona (CA-6.7)' },
  { id: 'precondiciones-no-lo-intentas', re: /necesita una precondicion sin cumplir, una accion de consentimiento o algo de manos, no lo intentas/,
    que: 'que ante una precondición, consentimiento o manos no lo intenta (CA-6.8)' },
  { id: 'comando-exacto', re: /devuelves el comando exacto para que lo ejecute el humano o el orquestador/,
    que: 'que devuelve el comando exacto al humano o al orquestador (CA-6.8)' },
  { id: 'mensaje-no-es-consentimiento', re: /un mensaje del orquestador no es el consentimiento del humano/,
    que: 'que un mensaje del orquestador no es el consentimiento del humano (CA-6.8)' },
  { id: 'receta-de-sdd-json', re: /lees la receta en la ruta de recetamanuales de \.sdd\.json, si esta declarada, y no del prompt/,
    que: 'que lee la receta de la ruta de `recetaManuales`, no del prompt (CA-6.9)' },
  { id: 'evidencia-fila-nueva', re: /registras tu evidencia como fila nueva de «evidencia de ca manuales» \(adr-020 §8\), con commit = el sha sobre el que ejecutaste/,
    que: 'que registra su evidencia como fila nueva con Commit = el SHA sobre el que ejecutó (CA-6.9)' },
  { id: 'receta-desfasada', re: /si la receta esta desfasada, lo dices en tu informe/,
    que: 'que dice en su informe si la receta está desfasada (CA-6.9)' },
  { id: 'rn-12', re: /una salvedad no aceptada por una persona nunca es ✅ \(rn-12/,
    que: 'la regla RN-12 (CA-6.10)' },
  { id: 'green-a-hecho', re: /si green, transiciona tu la spec: node "\$\{sdd_root\}\/core\/scripts\/estado\.mjs" <spec> hecho --por sdd-verificador/,
    que: 'que GREEN transiciona a hecho (CA-6.10)' },
  { id: 'red-a-en-progreso', re: /si red: \.\.\. en-progreso --por sdd-verificador/,
    que: 'que RED transiciona a en-progreso (CA-6.10)' },
  { id: 'nunca-edita-codigo', re: /no editas codigo jamas/,
    que: 'que nunca edita código (CA-6.10)' },
];

export function checkProsaVerificador(contenido) {
  const t = norm(contenido);
  const faltan = REGLAS_VERIFICADOR.filter((r) => !r.re.test(t));
  return { ok: faltan.length === 0, faltan };
}

// SPEC-037 CA-7 (ADR-023 §2): las casillas de los pasos tras el merge al dar el
// GREEN. Lista aparte: SPEC-036 CA-2.4 fija REGLAS_VERIFICADOR y
// checkProsaVerificador tal como los dejó SPEC-033 (ver F-SPEC-037-2). El CLI
// exige al verificador las dos listas.
export const REGLAS_VERIFICADOR_TRAS_MERGE = [
  { id: 'casillas-antes-del-hecho', re: /si das green a una spec del modelo con pasos abiertos, antes de ejecutar estado\.mjs … hecho escribes en «pendiente del humano tras el merge» una casilla \[ \] por cada paso abierto/,
    que: 'que antes de dar hecho a una spec del modelo con pasos abiertos escribe una casilla [ ] por cada paso abierto (SPEC-037 CA-7.1)' },
  { id: 'casillas-las-corriges', re: /si estado\.mjs niega hecho por las casillas, las corriges/,
    que: 'que si estado.mjs niega hecho por las casillas, las corrige (SPEC-037 CA-7.2)' },
  { id: 'casillas-no-rodea-la-guarda', re: /no quitas pasos ni cambias su estado para que pase/,
    que: 'que no quita pasos ni cambia su Estado para que pase la guarda (SPEC-037 CA-7.2)' },
  { id: 'desde-opcional', re: /el desde es opcional\. solo lo pones si conoces la fecha en que empieza la espera/,
    que: 'que el desde es opcional y solo lo pone si conoce la fecha en que empieza la espera (SPEC-037 CA-7.3)' },
  { id: 'desde-por-defecto', re: /si no, vale la fecha de hecho, y el orquestador puede anadirlo despues/,
    que: 'que sin desde vale la fecha de hecho y el orquestador puede añadirlo después (SPEC-037 CA-7.3)' },
];

export function checkProsaVerificadorTrasMerge(contenido) {
  const t = norm(contenido);
  const faltan = REGLAS_VERIFICADOR_TRAS_MERGE.filter((r) => !r.re.test(t));
  return { ok: faltan.length === 0, faltan };
}

// SPEC-038 CA-3 (ADR-023 §3): la ronda tardía del verificador. Lista aparte, como
// la de SPEC-037: SPEC-036 CA-2.4 fija REGLAS_VERIFICADOR y checkProsaVerificador
// con una huella (F-SPEC-037-2). El CLI exige al verificador las tres listas.
export const REGLAS_VERIFICADOR_TARDIA = [
  { id: 'tardia-empieza-por-el-script', re: /si te lanzan para los pasos tras el merge de una spec en hecho, lo primero es ejecutar el mismo script, ronda-acotada\.mjs, sin --desde, antes de juzgar ningun paso/,
    que: 'que la ronda tardía empieza por ronda-acotada.mjs antes de juzgar ningún paso (SPEC-038 CA-3.1)' },
  { id: 'tardia-no-admisible-para', re: /si no es admisible, devuelves los motivos y paras\. no hay pasada completa, porque la spec esta cerrada/,
    que: 'que si la ronda tardía no es admisible devuelve los motivos y para, sin pasada completa (SPEC-038 CA-3.1)' },
  { id: 'tardia-solo-los-pasos', re: /juzgas solo los pasos abiertos que lista el script, con sus filas nuevas, sin volver a pasar la suite/,
    que: 'que juzga solo los pasos que lista el script, con sus filas nuevas, sin volver a pasar la suite (SPEC-038 CA-3.2)' },
  { id: 'tardia-evidencia-observable', re: /un paso pasa a ✅ solo si cada una de sus comprobaciones tiene evidencia registrada que juzgas observable/,
    que: 'que un paso pasa a ✅ solo con evidencia observable de cada comprobación (SPEC-038 CA-3.2)' },
  { id: 'tardia-casilla-al-cerrar', re: /cuando un paso se cierra, su casilla pasa a \[x\]/,
    que: 'que la casilla de un paso que se cierra pasa a [x] (SPEC-038 CA-3.2)' },
  { id: 'tardia-hecho-terminal', re: /en la ronda tardia no ejecutas estado\.mjs y no reabres la spec/,
    que: 'que en la ronda tardía no ejecuta estado.mjs ni reabre la spec (SPEC-038 CA-3.3)' },
  { id: 'tardia-cabecera', re: /escribes arriba la cabecera del veredicto con tardia y, en commit, el sha de head/,
    que: 'que la cabecera lleva `tardia` y `commit` el SHA de HEAD (SPEC-038 CA-3.3)' },
  { id: 'tardia-tres-veredictos', re: /es green si ya no queda ningun paso abierto, parcial si quedan pasos abiertos sin ningun hallazgo, y red si rechazas alguna evidencia/,
    que: 'cuándo es GREEN, PARCIAL o RED en la ronda tardía (SPEC-038 CA-3.3)' },
  { id: 'tardia-no-transiciona', re: /ninguno de los tres transiciona/,
    que: 'que ningún veredicto de la ronda tardía transiciona (SPEC-038 CA-3.3)' },
  { id: 'tardia-n-a-por-persona', re: /pasas a n-a un paso que no se va a hacer[^.]*solo si transcribes la decision de una persona, con su nombre y la fecha, en el resumen del veredicto/,
    que: 'que pasa a n-a un paso que no se va a hacer solo transcribiendo la decisión de una persona, con su nombre y la fecha (SPEC-038 CA-3.4)' },
  { id: 'tardia-n-a-no-lo-decides', re: /igual que una salvedad \(rn-12\), no lo decides tu/,
    que: 'que, igual que una salvedad (RN-12), no lo decide él (SPEC-038 CA-3.4)' },
  { id: 'tardia-n-a-sin-evidencia', re: /su casilla pasa a \[x\], y ese paso no necesita evidencia/,
    que: 'que la casilla del paso descartado pasa a [x] y el paso no necesita evidencia (SPEC-038 CA-3.4)' },
];

export function checkProsaVerificadorTardia(contenido) {
  const t = norm(contenido);
  const faltan = REGLAS_VERIFICADOR_TARDIA.filter((r) => !r.re.test(t));
  return { ok: faltan.length === 0, faltan };
}

// SPEC-038 CA-4 (ADR-023 §4): el cierre en el PR de la spec y lo que llega tras el
// merge. Lista aparte: SPEC-036 CA-2.4 fija REGLAS_ORQUESTADOR_MANUALES y
// checkProsaOrquestador con una huella. El CLI exige al orquestador las tres listas.
export const REGLAS_ORQUESTADOR_TRAS_MERGE = [
  { id: 'cierre-en-el-pr-de-la-spec', re: /el hecho, el veredicto y el tablero van en el pr de la spec/,
    que: 'que el hecho, el veredicto y el tablero van en el PR de la spec (SPEC-038 CA-4.1)' },
  { id: 'paso-no-retrasa-el-cierre', re: /un paso tras el merge no lo retrasa, porque no bloquea hecho/,
    que: 'que un paso tras el merge no retrasa el cierre, porque no bloquea hecho (SPEC-038 CA-4.1)' },
  { id: 'pr-enlaza-la-seccion', re: /el pr enlaza «pendiente del humano tras el merge» del ledger y no copia el estado de cada paso/,
    que: 'que el PR enlaza «Pendiente del humano tras el merge» y no copia el estado de cada paso (SPEC-038 CA-4.2)' },
  { id: 'pr-solo-de-documentos', re: /la evidencia de un paso tras el merge, su ronda tardia y el tablero regenerado entran por un pr solo de documentos/,
    que: 'que la evidencia, la ronda tardía y el tablero entran por un PR solo de documentos (SPEC-038 CA-4.3)' },
  { id: 'rama-tras-merge', re: /la rama es docs\/tras-merge-spec-nnn, o docs\/tras-merge-epic-nnn para varias specs de una epica, con un commit por spec: valen las dos/,
    que: 'las ramas docs/tras-merge-SPEC-NNN y docs/tras-merge-EPIC-NNN, con un commit por spec (SPEC-038 CA-4.3)' },
  { id: 'rama-tras-merge-desde-origin', re: /se crea desde origin\/<rama por defecto>, como en «sincronizar con el remoto»/,
    que: 'que la rama se crea desde origin/<rama por defecto> (SPEC-038 CA-4.3)' },
  { id: 'tras-merge-registra-evidencia', re: /registras la evidencia de lo que ejecuto el humano, como en «ca manuales», punto 3, con commit = el sha de la rama por defecto sobre el que se ejecuto/,
    que: 'que registra la evidencia del humano con Commit = el SHA de la rama por defecto sobre el que se ejecutó (SPEC-038 CA-4.3)' },
  { id: 'tras-merge-commitea', re: /la commiteas en esa rama/,
    que: 'que commitea la evidencia en esa rama (SPEC-038 CA-4.3)' },
  { id: 'tras-merge-lanza-ronda-tardia', re: /lanzas al verificador para la ronda tardia con el id de la spec y la rama/,
    que: 'que lanza al verificador para la ronda tardía con el id de la spec y la rama (SPEC-038 CA-4.3)' },
  { id: 'tras-merge-documentalista', re: /despues, el documentalista regenera el tablero/,
    que: 'que después el documentalista regenera el tablero (SPEC-038 CA-4.3)' },
  { id: 'tras-merge-push-y-pr', re: /haces push y abres el pr con refs: spec-nnn\. el merge es humano/,
    que: 'que hace push, abre el PR con Refs: SPEC-NNN y el merge es humano (SPEC-038 CA-4.3)' },
  { id: 'desde-del-orquestador', re: /cuando ocurre el suceso que empieza la espera \(un despliegue, una publicacion\), anades o cambias el desde de la casilla abierta/,
    que: 'que añade o cambia el desde de la casilla abierta cuando ocurre el suceso que empieza la espera (SPEC-038 CA-4.4)' },
  { id: 'desde-no-toca-mas', re: /no tocas \[ \]\/\[x\], estado ni el veredicto/,
    que: 'que no toca [ ]/[x], Estado ni el veredicto (SPEC-038 CA-4.4)' },
  { id: 'tras-merge-consentimiento', re: /un paso tras el merge con consentimiento o precondiciones se confirma con el humano en tu sesion, y no se delega en un subagente/,
    que: 'que un paso tras el merge con consentimiento o precondiciones se confirma en su sesión y no se delega (SPEC-038 CA-4.5)' },
];

export function checkProsaOrquestadorTrasMerge(contenido) {
  const t = norm(contenido);
  const faltan = REGLAS_ORQUESTADOR_TRAS_MERGE.filter((r) => !r.re.test(t));
  return { ok: faltan.length === 0, faltan };
}

// SPEC-037 CA-6 (ADR-023, entradas 75 y 94): el arquitecto se pregunta si cada CA
// se puede observar antes del merge y no escribe pasos condicionales dentro de un CA.
export const DOC_ARQUITECTO = 'core/roles/es/sdd-arquitecto.md';
export const REGLAS_ARQUITECTO = [
  { id: 'pregunta-fija', re: /para cada ca te preguntas: «¿se puede observar este ca antes del merge\?»/,
    que: 'la pregunta fija: «¿se puede observar este CA antes del merge?» (CA-6.1)' },
  { id: 'posmerge-desde-que-se-escribe', re: /si no se puede, es posmerge desde que se escribe\. lleva la marca \[manual\], cuando: tras-merge y bloquea-hecho: no/,
    que: 'que si no se puede es posmerge desde que se escribe: [manual], cuando: tras-merge y bloquea-hecho: no (CA-6.2)' },
  { id: 'posmerge-protocolo', re: /su comprobacion es el protocolo: que se observa, que hay que esperar y desde que suceso/,
    que: 'que su comprobacion es el protocolo: qué se observa, qué hay que esperar y desde qué suceso (CA-6.2)' },
  { id: 'posmerge-en-el-gate', re: /los ca posmerge se listan en «notas para el gate humano»: quien aprueba la spec acepta que se cierre sin ellos/,
    que: 'que los CA posmerge se listan en «Notas para el gate humano» (CA-6.3)' },
  { id: 'sin-pasos-condicionales', re: /un ca no contiene pasos como «si esta a mano» o «si se puede»/,
    que: 'que un CA no contiene pasos condicionales (CA-6.4)' },
  { id: 'paso-opcional-ca-aparte', re: /un paso opcional va como ca aparte, \[manual\] y con bloquea-hecho: no/,
    que: 'que un paso opcional va como CA aparte, [manual] y con bloquea-hecho: no (CA-6.4)' },
  { id: 'paso-opcional-se-ve', re: /si no se hace antes del merge, queda como paso abierto y se ve/,
    que: 'que un paso opcional que no se hace antes del merge queda como paso abierto y se ve (CA-6.4)' },
];

export function checkProsaArquitecto(contenido) {
  const t = norm(contenido);
  const faltan = REGLAS_ARQUITECTO.filter((r) => !r.re.test(t));
  return { ok: faltan.length === 0, faltan };
}

// SPEC-037 CA-8 (ADR-023 §1, entrada 77): sdd-como-vamos lista los pasos tras el
// merge en el orden del tablero, con su fecha, sin duplicarlos y sin escribir nada.
export const DOC_COMO_VAMOS = 'core/roles/es/sdd-como-vamos.md';
export const REGLAS_COMO_VAMOS = [
  { id: 'grupo-propio', re: /pasos tras el merge: un grupo propio del informe/,
    que: 'que «Pasos tras el merge» es un grupo propio del informe (CA-8.1)' },
  { id: 'orden-del-tablero', re: /en el orden de la lista que da tablero\.mjs --stdout, sin reordenarla/,
    que: 'que va en el orden de la lista de tablero.mjs --stdout, sin reordenarla (CA-8.1)' },
  { id: 'paso-con-su-fecha', re: /cada paso dice la spec, el ca, quien lo ejecuta y su fecha efectiva/,
    que: 'que cada paso dice la spec, el CA, quién lo ejecuta y su fecha efectiva (CA-8.2)' },
  { id: 'dias-hasta-hoy', re: /los dias que han pasado desde esa fecha, o los que faltan, contados hasta hoy/,
    que: 'los días que han pasado desde esa fecha, o los que faltan, contados hasta hoy (CA-8.2)' },
  { id: 'de-que-depende', re: /y de que paso abierto depende/,
    que: 'de qué paso abierto depende (CA-8.2)' },
  { id: 'sin-duplicar', re: /un paso tras el merge no se repite en «cerradas con residual»/,
    que: 'que un paso tras el merge no se repite en «Cerradas con residual» (CA-8.3)' },
  { id: 'residual-sigue', re: /ese grupo sigue con los ⚠️ y los follow-ups f- que no son pasos/,
    que: 'que «Cerradas con residual» sigue con los ⚠️ y los follow-ups F-* que no son pasos (CA-8.3)' },
  { id: 'read-only-stdout', re: /usa tablero\.mjs --stdout, que no escribe docs\/tablero\.md, y no tocas git/,
    que: 'que sigue siendo read-only: usa --stdout, que no escribe docs/tablero.md, y no toca git (CA-8.4)' },
];

export function checkProsaComoVamos(contenido) {
  const t = norm(contenido);
  const faltan = REGLAS_COMO_VAMOS.filter((r) => !r.re.test(t));
  return { ok: faltan.length === 0, faltan };
}

// SPEC-033 CA-8 (ADR-021, ADR-020 §3, §8): el implementador registra los CA
// manuales bloqueantes antes de la revisión y devuelve el comando exacto.
export const DOC_IMPLEMENTADOR = 'core/roles/es/sdd-implementador.md';
export const REGLAS_IMPLEMENTADOR = [
  { id: 'registro-antes-de-revision', re: /si \.sdd\.json declara registromanuales, antes de pasar a en-revision registras en ese fichero cada ca manual bloqueante sin cerrar/,
    que: 'que con `registroManuales` registra cada CA manual bloqueante sin cerrar antes de en-revision (CA-8.1)' },
  { id: 'linea-spec-y-ca', re: /una linea con el id de la spec y el del ca/,
    que: 'que la entrada es una línea con el id de la spec y el del CA (CA-8.1)' },
  { id: 'registro-no-lo-rodeas', re: /si estado\.mjs se niega por el registro, no lo rodeas: lo dices en tu informe/,
    que: 'que si estado.mjs se niega por el registro no lo rodea (CA-8.1)' },
  { id: 'comando-exacto', re: /ante una precondicion sin cumplir o una accion destructiva, no la intentas: devuelves el comando exacto/,
    que: 'que ante una precondición o una acción destructiva devuelve el comando exacto (CA-8.2)' },
  { id: 'receta-del-implementador', re: /si un ca manual dice ejecuta: implementador, lees la receta en la ruta de recetamanuales/,
    que: 'que con `ejecuta: implementador` lee la receta en la ruta de `recetaManuales` (CA-8.3)' },
  { id: 'evidencia-fila-nueva', re: /registras tu evidencia como fila nueva de «evidencia de ca manuales»\. no tocas verif\. ni estado/,
    que: 'que registra su evidencia como fila nueva sin tocar Verif. ni Estado (CA-8.3)' },
];

export function checkProsaImplementador(contenido) {
  const t = norm(contenido);
  const faltan = REGLAS_IMPLEMENTADOR.filter((r) => !r.re.test(t));
  return { ok: faltan.length === 0, faltan };
}

// SPEC-036 CA-1 y CA-2 (entrada 70 de mejoras-propuestas): los roles que ejecutan
// pruebas, hacen commits o montan worktrees no escriben en la configuración de git
// del repositorio real. Lista aparte: las de SPEC-006, SPEC-028 y SPEC-033 y sus
// funciones no cambian (CA-2.4), así que sus negativos siguen nombrando solo su
// concepto. La exige checkProsaGitConfig a los tres roles de ROLES_GIT_CONFIG.
export const REGLAS_GIT_CONFIG = [
  { id: 'git-identidad-en-el-comando', re: /la identidad va en el propio comando: git -c user\.name=\S* -c user\.email=\S* commit\. no la escribes con git config user\.name ni git config user\.email/,
    que: 'que la identidad de un commit de usar y tirar va en el propio comando, git -c user.name=… -c user.email=… commit, y no con git config (CA-1.1)' },
  { id: 'git-nunca-en-el-repo-real', re: /no escribes con git config en el repositorio real ni en sus worktrees, porque comparten \.git\/config con las demas sesiones/,
    que: 'que no escribe con git config en el repositorio real ni en sus worktrees, que comparten .git/config (CA-1.2)' },
  { id: 'git-nunca-global-ni-sistema', re: /nunca en la configuracion global ni en la de sistema del humano \(--global, --system\)/,
    que: 'que nunca escribe en la configuración global ni en la de sistema del humano (CA-1.3)' },
  { id: 'git-destino-explicito', re: /si una prueba necesita configurar un repo temporal, la escritura nombra ese repo y el ambito: git -c <repo temporal> config --local …, o el cwd explicito del proceso\. nunca el directorio en el que haya quedado un cd/,
    que: 'que la escritura en un repo temporal nombra el repo y el ámbito (git -C <repo temporal> config --local o el cwd explícito), nunca el directorio de un cd (CA-1.4)' },
  { id: 'git-cd-encadenado', re: /encadenas cd x && …, o usas git -c x, para que un cd fallido pare el script en vez de seguir en otro directorio/,
    que: 'que encadena cd X && … o usa git -C X para que un cd fallido pare el script (CA-1.5)' },
  { id: 'git-repos-temporales-si', re: /configurar un repo temporal de prueba esta permitido, y eso incluye los fixtures de los tests del proyecto: la regla protege el repositorio real/,
    que: 'que configurar un repo temporal de prueba, incluidos los fixtures de los tests, está permitido (CA-1.6)' },
  { id: 'git-si-pasa-lo-dice', re: /si ves que se ha escrito algo en la configuracion de git del repositorio real, lo deshaces y lo dices en tu informe/,
    que: 'que si ve algo escrito en la configuración de git del repositorio real lo deshace y lo dice en su informe (CA-1.7)' },
];

export function checkProsaGitConfig(contenido) {
  const t = norm(contenido);
  const faltan = REGLAS_GIT_CONFIG.filter((r) => !r.re.test(t));
  return { ok: faltan.length === 0, faltan };
}

export const ROLES_GIT_CONFIG = [
  { rol: 'sdd-implementador', doc: DOC_IMPLEMENTADOR },
  { rol: 'sdd-verificador', doc: DOC_VERIFICADOR },
  { rol: 'sdd-orquestador', doc: DOC_ORQUESTADOR },
];

// Roles de core/roles/es/ que miran los checks de prosa (CA-9.1: el éxito los nombra).
export const ROLES_PROSA = [
  { rol: 'sdd-documentalista', doc: DOC_DOCUMENTALISTA, check: checkProsaGates },
  { rol: 'sdd-orquestador', doc: DOC_ORQUESTADOR, check: checkProsaOrquestador },
  { rol: 'sdd-verificador', doc: DOC_VERIFICADOR, check: checkProsaVerificador },
  { rol: 'sdd-implementador', doc: DOC_IMPLEMENTADOR, check: checkProsaImplementador },
  { rol: 'sdd-arquitecto', doc: DOC_ARQUITECTO, check: checkProsaArquitecto },
  { rol: 'sdd-como-vamos', doc: DOC_COMO_VAMOS, check: checkProsaComoVamos },
];

// SPEC-037 CA-6, CA-7 y CA-8: los roles que dicen los pasos tras el merge.
export const ROLES_TRAS_MERGE = [
  { rol: 'sdd-arquitecto', doc: DOC_ARQUITECTO, check: checkProsaArquitecto },
  { rol: 'sdd-verificador', doc: DOC_VERIFICADOR, check: checkProsaVerificadorTrasMerge },
  { rol: 'sdd-como-vamos', doc: DOC_COMO_VAMOS, check: checkProsaComoVamos },
];

// SPEC-038 CA-3 y CA-4: los roles que dicen la ronda tardía y el PR de cierre.
export const ROLES_RONDA_TARDIA = [
  { rol: 'sdd-verificador', doc: DOC_VERIFICADOR, check: checkProsaVerificadorTardia },
  { rol: 'sdd-orquestador', doc: DOC_ORQUESTADOR, check: checkProsaOrquestadorTrasMerge },
];

// SPEC-024 CA-4 (ADR-015 §2.4): Autodescubrimiento y verificación de la guarda
// de precondición .sdd.json en roles, skills y agentes de todos los adaptadores.
export function checkPrecondicionSdd(repoRoot = REPO_ROOT) {
  const ficheros = [];
  const infractores = [];

  // 1. core/roles/es/sdd-*.md
  const rolesDir = path.join(repoRoot, 'core', 'roles', 'es');
  if (fs.existsSync(rolesDir)) {
    for (const f of fs.readdirSync(rolesDir).sort()) {
      if (f.startsWith('sdd-') && f.endsWith('.md')) ficheros.push(path.join(rolesDir, f));
    }
  }

  // 2. adapters/*/skills/sdd-*/SKILL.md (salvo las de comando) y adapters/*/agents/**/*.md
  const adaptersDir = path.join(repoRoot, 'adapters');
  if (fs.existsSync(adaptersDir)) {
    for (const h of fs.readdirSync(adaptersDir).sort()) {
      const skillsDir = path.join(adaptersDir, h, 'skills');
      if (fs.existsSync(skillsDir)) {
        for (const d of fs.readdirSync(skillsDir).sort()) {
          if (!d.startsWith('sdd-') || SKILLS_DE_COMANDO.includes(d)) continue;
          const skillFile = path.join(skillsDir, d, 'SKILL.md');
          if (fs.existsSync(skillFile)) ficheros.push(skillFile);
        }
      }
      const agentsDir = path.join(adaptersDir, h, 'agents');
      if (fs.existsSync(agentsDir)) {
        for (const a of walk(agentsDir, (n) => n.endsWith('.md')).sort()) {
          ficheros.push(a);
        }
      }
    }
  }

  const RE_ANTIPATRON = /si el fichero o el campo no existen/i;
  const RE_SDD_JSON = /\.sdd\.json/;
  const RE_PARADA = /para(?:r)?\s+inmediatamente/i;

  for (const f of ficheros) {
    const s = fs.readFileSync(f, 'utf8');
    const rel = path.relative(repoRoot, f);
    if (RE_ANTIPATRON.test(s)) {
      infractores.push({ fichero: rel, motivo: 'contiene antipatrón de fallback ante fichero ausente' });
    } else if (!RE_SDD_JSON.test(s)) {
      infractores.push({ fichero: rel, motivo: 'no menciona .sdd.json' });
    } else if (!RE_PARADA.test(s)) {
      infractores.push({ fichero: rel, motivo: 'no incluye instrucción de parada cuando .sdd.json no existe' });
    }
  }

  return { ok: infractores.length === 0, infractores, ficheros };
}

// SPEC-033 CA-1.4 (F-SPEC-032-5): forma de la plantilla del ledger de CADA idioma
// (autodescubrimiento de core/templates/<idioma>/, ADR-011 §1). El lector único
// (core/lib/ca-manual.mjs) localiza las secciones por su marca `sdd-seccion`, así
// que cada plantilla tiene que traer las tres marcas, cada una en una sola
// sección; la tabla de la matriz con las columnas de la de `es`, y la cabecera de
// evidencia de 7 columnas de ADR-020 §8. Las secciones las reconoce el lector.
const COLUMNAS_EVIDENCIA = 7;
export function checkPlantillasLedger(repoRoot = REPO_ROOT) {
  const dir = path.join(repoRoot, 'core', 'templates');
  const rel = (idioma) => `core/templates/${idioma}/artefactos/SPEC.ledger.md`;
  const idiomas = fs.existsSync(dir)
    ? fs.readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort()
    : [];
  const leer = (idioma) => {
    const f = path.join(repoRoot, rel(idioma));
    return fs.existsSync(f) ? seccionesLedger(fs.readFileSync(f, 'utf8')) : null;
  };
  const tablaDe = (secs, marca) => {
    const con = secs.filter((s) => s.marcas.includes(marca));
    return con.length === 1 ? con[0].tablas[0] ?? null : null;
  };
  const es = leer('es');
  const columnasMatriz = es ? tablaDe(es, 'matriz')?.cabecera.length ?? null : null;
  const fallos = [];
  for (const idioma of idiomas) {
    const falla = (motivo) => fallos.push({ idioma, plantilla: rel(idioma), motivo });
    const secs = leer(idioma);
    if (!secs) { falla('no existe la plantilla del ledger'); continue; }
    for (const marca of MARCAS_SECCION) {
      const con = secs.filter((s) => s.marcas.includes(marca));
      if (!con.length) falla(`falta la marca <!-- sdd-seccion: ${marca} --> en una sección de nivel 2`);
      else if (con.length > 1) falla(`la marca <!-- sdd-seccion: ${marca} --> está en más de una sección (${con.map((s) => `«${s.titulo}»`).join(', ')})`);
    }
    for (const s of secs) {
      if (new Set(s.marcas).size > 1) falla(`la sección «${s.titulo}» lleva más de una marca sdd-seccion (${s.marcas.join(', ')})`);
    }
    const matriz = tablaDe(secs, 'matriz');
    if (secs.filter((s) => s.marcas.includes('matriz')).length === 1) {
      if (!matriz || matriz.cabecera[0] !== 'CA') falla('la sección de la matriz no trae una tabla con cabecera CA');
      else if (columnasMatriz !== null && matriz.cabecera.length !== columnasMatriz) {
        falla(`la tabla de la matriz tiene ${matriz.cabecera.length} columnas; la de es tiene ${columnasMatriz}`);
      }
    }
    const evidencia = tablaDe(secs, 'evidencia');
    if (secs.filter((s) => s.marcas.includes('evidencia')).length === 1) {
      if (!evidencia || evidencia.cabecera[0] !== 'CA') falla('la sección de evidencia no trae una tabla con cabecera CA');
      else if (evidencia.cabecera.length !== COLUMNAS_EVIDENCIA) {
        falla(`la cabecera de evidencia tiene ${evidencia.cabecera.length} columnas; se esperan las ${COLUMNAS_EVIDENCIA} columnas de ADR-020 §8`);
      }
    }
  }
  return { ok: fallos.length === 0, fallos, idiomas };
}

if (esEntrypoint(import.meta.url, process.argv[1])) {
  // --raiz <dir>: comprueba otro árbol (fixtures de los tests); por defecto, el real.
  const i = process.argv.indexOf('--raiz');
  const raiz = i > -1 ? path.resolve(process.argv[i + 1]) : REPO_ROOT;
  const { ok: okDoc, faltan } = checkProsaGates(fs.readFileSync(path.join(raiz, DOC_DOCUMENTALISTA), 'utf8'));
  if (!okDoc) {
    console.error(`[prosa-gates] FALLA: la prosa de sdd-documentalista (${DOC_DOCUMENTALISTA}) no contiene la regla dura esperada:\n`
      + faltan.map((r) => ` - falta ${r.que}`).join('\n'));
    process.exit(1);
  }
  const { ok: okOrq, faltan: faltanOrq } = checkProsaOrquestador(fs.readFileSync(path.join(raiz, DOC_ORQUESTADOR), 'utf8'));
  if (!okOrq) {
    const sync = faltanOrq.filter((r) => REGLAS_ORQUESTADOR.includes(r));
    const manuales = faltanOrq.filter((r) => !REGLAS_ORQUESTADOR.includes(r));
    if (sync.length) {
      console.error(`[prosa-gates] FALLA: la prosa de sdd-orquestador (${DOC_ORQUESTADOR}) no contiene la regla de sincronizar con el remoto (SPEC-028):\n`
        + sync.map((r) => ` - falta ${r.que} [${r.id}]`).join('\n'));
    }
    if (manuales.length) {
      console.error(`[prosa-gates] FALLA: la prosa de sdd-orquestador (${DOC_ORQUESTADOR}) no contiene las reglas del modelo de CA manual (SPEC-033):\n`
        + manuales.map((r) => ` - falta ${r.que} [${r.id}]`).join('\n'));
    }
    process.exit(1);
  }
  // SPEC-033 CA-6 y CA-8: verificador e implementador en el modelo de CA manual.
  for (const { rol, doc, check } of ROLES_PROSA.filter((x) => ['sdd-verificador', 'sdd-implementador'].includes(x.rol))) {
    const { ok, faltan } = check(fs.readFileSync(path.join(raiz, doc), 'utf8'));
    if (!ok) {
      console.error(`[prosa-gates] FALLA: la prosa de ${rol} (${doc}) no contiene las reglas del modelo de CA manual (SPEC-033):\n`
        + faltan.map((r) => ` - falta ${r.que} [${r.id}]`).join('\n'));
      process.exit(1);
    }
  }
  // SPEC-037 CA-6, CA-7 y CA-8: arquitecto, verificador y sdd-como-vamos, en los
  // pasos tras el merge.
  let okTras = true;
  for (const { rol, doc, check } of ROLES_TRAS_MERGE) {
    const { ok, faltan } = check(fs.readFileSync(path.join(raiz, doc), 'utf8'));
    if (!ok) {
      okTras = false;
      console.error(`[prosa-gates] FALLA: la prosa de ${rol} (${doc}) no contiene las reglas de los pasos tras el merge (SPEC-037):\n`
        + faltan.map((r) => ` - falta ${r.que} [${r.id}]`).join('\n'));
    }
  }
  if (!okTras) process.exit(1);
  // SPEC-038 CA-3 y CA-4: verificador y orquestador, en la ronda tardía y el PR de cierre.
  let okTardia = true;
  for (const { rol, doc, check } of ROLES_RONDA_TARDIA) {
    const { ok, faltan } = check(fs.readFileSync(path.join(raiz, doc), 'utf8'));
    if (!ok) {
      okTardia = false;
      console.error(`[prosa-gates] FALLA: la prosa de ${rol} (${doc}) no contiene las reglas de la ronda tardía y el PR de cierre (SPEC-038):\n`
        + faltan.map((r) => ` - falta ${r.que} [${r.id}]`).join('\n'));
    }
  }
  if (!okTardia) process.exit(1);
  // SPEC-036 CA-2: la regla de la configuración de git, en los tres roles.
  let okGit = true;
  for (const { rol, doc } of ROLES_GIT_CONFIG) {
    const { ok, faltan } = checkProsaGitConfig(fs.readFileSync(path.join(raiz, doc), 'utf8'));
    if (!ok) {
      okGit = false;
      console.error(`[prosa-gates] FALLA: la prosa de ${rol} (${doc}) no contiene la regla de la configuración de git (SPEC-036):\n`
        + faltan.map((r) => ` - falta ${r.que} [${r.id}]`).join('\n'));
    }
  }
  if (!okGit) process.exit(1);
  const { ok: okSdd, infractores } = checkPrecondicionSdd(raiz);
  if (!okSdd) {
    console.error('[prosa-gates] FALLA: guarda de precondicion .sdd.json no respetada:\n'
      + infractores.map((i) => ` - ${i.fichero}: ${i.motivo}`).join('\n'));
    process.exit(1);
  }
  const { ok: okTpl, fallos, idiomas } = checkPlantillasLedger(raiz);
  if (!okTpl) {
    console.error('[prosa-gates] FALLA: forma de las plantillas del ledger (SPEC-033 CA-1):\n'
      + fallos.map((f) => ` - ${f.idioma}: ${f.plantilla}: ${f.motivo}`).join('\n'));
    process.exit(1);
  }
  console.log('[prosa-gates] OK: sdd-documentalista prohíbe explícitamente cerrar/proponer cerrar épicas; sdd-orquestador sincroniza con el remoto antes de trabajar; '
    + 'sdd-orquestador, sdd-verificador y sdd-implementador dicen el modelo de CA manual; '
    + 'sdd-arquitecto, sdd-verificador y sdd-como-vamos dicen los pasos tras el merge; '
    + 'sdd-verificador y sdd-orquestador dicen la ronda tardía y el PR de cierre; '
    + `${ROLES_GIT_CONFIG.map((r) => r.rol).join(', ')} dicen la regla de la configuración de git (no escriben en la del repositorio real); `
    + 'guarda .sdd.json verificada; '
    + `plantillas del ledger con sus marcas de sección (${idiomas.join(', ')}). `
    + `Roles mirados en core/roles/es/: ${ROLES_PROSA.map((r) => r.rol).join(', ')}.`);
}
