#!/usr/bin/env node
// CA-8 (a): los manifiestos del artefacto construido son válidos y descubribles.
//  - .claude-plugin/marketplace.json (raíz) es válido y su source resuelve a
//    dist/<harness>/, que contiene un .claude-plugin/plugin.json válido;
//  - plugin.json tiene agents que resuelven a ficheros existentes;
//  - hooks.json es válido; skills/, commands/, hooks/ existen (auto-discovery).
import fs from 'node:fs';
import path from 'node:path';
import { REPO_ROOT, SKILLS_DE_COMANDO, dentroDe } from './_util.mjs';
import { parseYamlKimi } from './_yaml.mjs';
import { esEntrypoint } from '../../core/lib/entrypoint.mjs';

const leeJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

// Roles del pipeline Kimi (mapa subagents del raíz). El raíz ES el orquestador.
const ROLES_KIMI = ['sdd-producto', 'sdd-arquitecto', 'sdd-implementador', 'sdd-verificador', 'sdd-documentalista', 'sdd-como-vamos'];
const READONLY_KIMI = ['sdd-verificador', 'sdd-como-vamos'];
const TOOLS_ESCRITURA = ['Write', 'Edit'];

// opencode: el orquestador es un agente PRIMARY; los otros seis son SUBAGENTS
// (ADR-007 §Decisión punto 4). El manifiesto es opencode.json (bloque `agent`).
const SUBAGENTES_OPENCODE = ['sdd-producto', 'sdd-arquitecto', 'sdd-implementador', 'sdd-verificador', 'sdd-documentalista', 'sdd-como-vamos'];
const READONLY_OPENCODE = ['sdd-verificador', 'sdd-como-vamos'];

export function checkManifiestos(repoRoot = REPO_ROOT, harness = 'claude-code') {
  // Kimi no usa marketplace/plugin.json/hooks.json: su manifiesto son los agentes
  // YAML (raíz + subagentes) y el fragmento [[hooks]]. Ruta de validación propia.
  if (harness === 'kimi-code') return checkManifiestosKimi(path.join(repoRoot, 'dist', harness));
  // opencode: su manifiesto es opencode.json (bloque `agent` con mode + permisos
  // por agente + permission.task del orquestador). Ruta de validación propia.
  if (harness === 'opencode') return checkManifiestosOpencode(path.join(repoRoot, 'dist', harness));
  if (harness === 'antigravity') return checkManifiestosAntigravity(path.join(repoRoot, 'dist', harness));

  const errores = [];
  const distDir = path.join(repoRoot, 'dist', harness);

  // marketplace.json en la raíz
  const mkPath = path.join(repoRoot, '.claude-plugin', 'marketplace.json');
  let mk;
  try { mk = leeJson(mkPath); } catch { errores.push('.claude-plugin/marketplace.json inválido o ausente'); }
  if (mk) {
    const plugin = (mk.plugins ?? []).find((p) => (p.source ?? '').replace(/\/$/, '') === `./dist/${harness}`);
    if (!plugin) errores.push(`marketplace.json no tiene un plugin con source "./dist/${harness}"`);
    else {
      const src = path.join(repoRoot, plugin.source);
      if (!fs.existsSync(path.join(src, '.claude-plugin', 'plugin.json'))) {
        errores.push(`el source ${plugin.source} no resuelve a un plugin (falta .claude-plugin/plugin.json). ¿Falta el build?`);
      }
    }
  }

  // plugin.json del artefacto
  const plgPath = path.join(distDir, '.claude-plugin', 'plugin.json');
  let plg;
  try { plg = leeJson(plgPath); } catch { errores.push(`falta o es inválido ${path.relative(repoRoot, plgPath)} (¿falta el build?)`); }
  if (plg) {
    if (!Array.isArray(plg.agents) || plg.agents.length === 0) errores.push('plugin.json sin array agents');
    for (const a of plg.agents ?? []) {
      if (!fs.existsSync(path.join(distDir, a))) errores.push(`plugin.json: agent no existe en el artefacto: ${a}`);
    }
  }

  // hooks.json válido + dirs de auto-discovery
  const hooksJson = path.join(distDir, 'hooks', 'hooks.json');
  if (fs.existsSync(hooksJson)) { try { leeJson(hooksJson); } catch { errores.push('hooks/hooks.json inválido'); } }
  else errores.push('falta hooks/hooks.json en el artefacto');
  for (const d of ['skills', 'commands', 'hooks']) {
    if (!fs.existsSync(path.join(distDir, d))) errores.push(`falta ${d}/ en el artefacto (auto-discovery)`);
  }

  return { ok: errores.length === 0, errores };
}

// CA-11: valida los agentes YAML de Kimi (raíz + subagentes), su mapa subagents y
// los allowed_tools explícitos por rol (escritura para el implementador, read-only
// para verificador y como-vamos), más el fragmento [[hooks]].
export function checkManifiestosKimi(distDir) {
  const errores = [];
  if (!fs.existsSync(distDir)) { errores.push('falta dist/kimi-code (¿falta el build?)'); return { ok: false, errores }; }

  // Fragmento [[hooks]] con los dos hooks del adaptador.
  const toml = path.join(distDir, 'hooks', 'hooks.toml');
  if (!fs.existsSync(toml)) errores.push('falta hooks/hooks.toml en el artefacto');
  else {
    const s = fs.readFileSync(toml, 'utf8');
    for (const h of ['require-spec.mjs', 'protege-verdad.mjs']) {
      if (!s.includes(h)) errores.push(`hooks.toml no referencia el hook ${h}`);
    }
  }

  // Agente RAÍZ = orquestador, con el mapa subagents completo.
  const raizPath = path.join(distDir, 'agents', 'sdd-orquestador.yaml');
  let raiz;
  try { raiz = parseYamlKimi(fs.readFileSync(raizPath, 'utf8')); } catch (e) { errores.push(`raíz sdd-orquestador.yaml inválido: ${e.message}`); }
  if (raiz) {
    if (!raiz.version) errores.push('el raíz no declara version');
    if (raiz.agent?.name !== 'sdd-orquestador') errores.push('el raíz agent.name != sdd-orquestador');
    if (!raiz.system_prompt_path) errores.push('el raíz no declara system_prompt_path');
    const subs = raiz.subagents ?? {};
    for (const rol of ROLES_KIMI) {
      if (!subs[rol]) { errores.push(`el mapa subagents del raíz no declara ${rol}`); continue; }
      const p = subs[rol].path;
      if (!p) { errores.push(`subagents.${rol} sin path`); continue; }
      if (!fs.existsSync(path.resolve(path.dirname(raizPath), p))) errores.push(`subagents.${rol}: path no existe en el artefacto: ${p}`);
    }
  }

  // Subagentes: YAML válido, extend: default, system prompt, allowed_tools por rol.
  for (const rol of ROLES_KIMI) {
    const fp = path.join(distDir, 'agents', `${rol}.yaml`);
    if (!fs.existsSync(fp)) { errores.push(`falta agents/${rol}.yaml`); continue; }
    let doc;
    try { doc = parseYamlKimi(fs.readFileSync(fp, 'utf8')); } catch (e) { errores.push(`${rol}.yaml inválido: ${e.message}`); continue; }
    if (!doc.version) errores.push(`${rol}: sin version`);
    if (doc.agent?.name !== rol) errores.push(`${rol}: agent.name != ${rol}`);
    if (!doc.system_prompt_path) errores.push(`${rol}: sin system_prompt_path`);
    if (doc.extend !== 'default') errores.push(`${rol}: falta 'extend: default'`);
    const tools = doc.allowed_tools;
    if (!Array.isArray(tools) || tools.length === 0) {
      errores.push(`${rol}: allowed_tools ausente o vacío (herencia implícita prohibida — CA-11c)`);
    } else if (READONLY_KIMI.includes(rol)) {
      const escritura = tools.filter((t) => TOOLS_ESCRITURA.includes(t));
      if (escritura.length) errores.push(`${rol}: debe ser read-only y declara herramientas de escritura (${escritura.join(', ')})`);
    }
  }

  return { ok: errores.length === 0, errores };
}

// CA-6 (SPEC-010): valida opencode.json — el bloque `agent` registra los SIETE
// roles con su `mode` (orquestador primary; los seis sdd-* subagent) y sus
// permisos por agente; el orquestador declara estáticamente qué subagentes puede
// lanzar (permission.task) y los subagentes NO despachan (task deny); los roles
// read-only no tienen permiso de escritura (edit deny). Valida además (SPEC-011) el
// permission estático de los GENERADOS (docs/tablero.md, dist/**; RN-05) y que el
// plugin de enforcement L1 viaja EMPAQUETADO en plugins/. Se parsea con JSON.parse
// (loader mínimo, sin dependencias: ADR-007 §Decisión punto 5). También exige que
// los ficheros de agents/ (auto-discovery), commands/ y plugins/ existan.
export function checkManifiestosOpencode(distDir) {
  const errores = [];
  if (!fs.existsSync(distDir)) { errores.push('falta dist/opencode (¿falta el build?)'); return { ok: false, errores }; }

  // Manifiesto opencode.json válido.
  const manPath = path.join(distDir, 'opencode.json');
  let man;
  try { man = leeJson(manPath); } catch { errores.push('falta o es inválido opencode.json en el artefacto'); }
  if (man) {
    const agentes = man.agent ?? {};
    // El orquestador es PRIMARY y declara permission.task con los seis subagentes.
    const orq = agentes['sdd-orquestador'];
    if (!orq) errores.push('opencode.json: el bloque agent no declara sdd-orquestador');
    else {
      if (orq.mode !== 'primary') errores.push(`opencode.json: sdd-orquestador debe ser mode 'primary' (es '${orq.mode ?? ''}')`);
      const task = orq.permission?.task;
      if (!task || typeof task !== 'object') errores.push('opencode.json: sdd-orquestador no declara permission.task (qué subagentes puede lanzar)');
      else {
        for (const rol of SUBAGENTES_OPENCODE) {
          if (task[rol] !== 'allow') errores.push(`opencode.json: sdd-orquestador.permission.task no habilita ('allow') el subagente ${rol}`);
        }
      }
    }
    // Los seis roles son SUBAGENT, no despachan, y los read-only no editan.
    for (const rol of SUBAGENTES_OPENCODE) {
      const a = agentes[rol];
      if (!a) { errores.push(`opencode.json: el bloque agent no declara ${rol}`); continue; }
      if (a.mode !== 'subagent') errores.push(`opencode.json: ${rol} debe ser mode 'subagent' (es '${a.mode ?? ''}')`);
      // subagent_depth=1 ya lo impide, pero el manifiesto lo fija: solo el
      // orquestador despacha (task deny en los subagentes).
      if (a.permission?.task !== 'deny') errores.push(`opencode.json: ${rol} debe declarar permission.task 'deny' (solo el orquestador despacha)`);
      // ADR-009 (ejercido en runtime por SPEC-014 CA-3): `edit: "deny"` en seco
      // RETIRA la tool del agente en opencode, y el verificador DEBE poder
      // escribir su ledger de evidencia ("no escribe fuentes, SÍ el ledger").
      // Por eso el verificador declara edit GRANULAR: catch-all deny + allow
      // acotado a ledger/_qa. como-vamos sí es read-only en seco (ADR-009 §5).
      if (rol === 'sdd-verificador') {
        const edit = a.permission?.edit;
        if (!edit || typeof edit !== 'object') {
          errores.push(`opencode.json: ${rol} debe declarar edit granular ADR-009 (deny catch-all + allow del ledger; 'deny' en seco le retira la tool y no puede escribir su ledger)`);
        } else {
          if (edit['*'] !== 'deny') errores.push(`opencode.json: ${rol} debe denegar edit por defecto ('*': 'deny'; ADR-009: fuentes no)`);
          const allows = Object.entries(edit).filter(([, v]) => v === 'allow').map(([k]) => k);
          if (!allows.some((p) => p.includes('.ledger.md'))) errores.push(`opencode.json: ${rol} debe poder escribir su ledger de evidencia (ADR-009)`);
          if (!allows.some((p) => p.includes('_qa'))) errores.push(`opencode.json: ${rol} debe poder escribir docs/_qa (evidencia; ADR-009)`);
          for (const p of allows) {
            if (!p.includes('.ledger.md') && !p.includes('_qa')) errores.push(`opencode.json: ${rol} tiene edit allow fuera de ledger/_qa ('${p}'): el juez no toca las fuentes (ADR-009)`);
          }
        }
      } else if (READONLY_OPENCODE.includes(rol) && a.permission?.edit !== 'deny') {
        errores.push(`opencode.json: ${rol} debe ser read-only (permission.edit 'deny')`);
      }
    }
    // permission estático COMPLEMENTARIO (SPEC-011 CA-3, ADR-007 §Decisión punto 3):
    // cierra la escritura sobre los artefactos GENERADOS expresables genéricamente
    // (docs/tablero.md, dist/**; RN-05). La denegación dependiente del carril sobre
    // rutasVigiladas la aporta el PLUGIN dinámico (permission es estática y
    // bloquearía el carril legítimo del implementador), no se hornea aquí.
    const permEdit = man.permission?.edit;
    if (!permEdit || typeof permEdit !== 'object') {
      errores.push('opencode.json: falta permission.edit estático que deniegue los generados (docs/tablero.md, dist/**; RN-05)');
    } else {
      for (const gen of ['docs/tablero.md', 'dist/**']) {
        if (permEdit[gen] !== 'deny') errores.push(`opencode.json: permission.edit debe denegar el generado '${gen}' (RN-05)`);
      }
    }
    // El plugin de enforcement (L1) viaja EMPAQUETADO como fichero local
    // auto-descubierto (ADR-007 §Negativas: sin npm/Bun); ya NO se prohíbe su
    // registro (era la aserción de SPEC-010, actualizada por SPEC-011 CA-5).
  }

  // El plugin de enforcement L1 viaja empaquetado en el artefacto (SPEC-011 CA-4/CA-5).
  if (!fs.existsSync(path.join(distDir, 'plugins', 'require-spec.mjs'))) {
    errores.push('falta plugins/require-spec.mjs en el artefacto (enforcement L1, SPEC-011)');
  }

  // Los agentes markdown (auto-discovery) y los comandos existen en el artefacto.
  for (const rol of ['sdd-orquestador', ...SUBAGENTES_OPENCODE]) {
    if (!fs.existsSync(path.join(distDir, 'agents', `${rol}.md`))) errores.push(`falta agents/${rol}.md en el artefacto (auto-discovery)`);
  }
  for (const cmd of ['sdd-init', 'sdd-tablero']) {
    if (!fs.existsSync(path.join(distDir, 'commands', `${cmd}.md`))) errores.push(`falta commands/${cmd}.md en el artefacto`);
  }
  for (const d of ['skills', 'commands', 'agents', 'plugins']) {
    if (!fs.existsSync(path.join(distDir, d))) errores.push(`falta ${d}/ en el artefacto (auto-discovery)`);
  }

  return { ok: errores.length === 0, errores };
}


const ROLES_ANTIGRAVITY = [
  'sdd-producto', 'sdd-arquitecto', 'sdd-implementador',
  'sdd-verificador', 'sdd-documentalista', 'sdd-como-vamos', 'sdd-orquestador'
];

// Los tres grupos de hooks.json con su evento, y las herramientas vigentes que cada
// matcher tiene que casar (ADR-025 §1 y §2).
const GRUPOS_ANTIGRAVITY = {
  'tremen-sdd-require-spec': 'PreToolUse',
  'tremen-sdd-protege-verdad': 'PreToolUse',
  'tremen-sdd-calidad': 'PostToolUse',
};
const HERRAMIENTAS_ANTIGRAVITY = ['write_file', 'edit_file'];

function casaCompleto(matcher, nombre) {
  try { return typeof matcher === 'string' && new RegExp(`^(?:${matcher})$`).test(nombre); } catch { return false; }
}

function erroresHooksAntigravity(hooks, distDir) {
  const errores = [];
  for (const [grupo, evento] of Object.entries(GRUPOS_ANTIGRAVITY)) {
    const entradas = hooks[grupo]?.[evento];
    if (!Array.isArray(entradas) || !entradas.length) { errores.push(`hooks.json: falta ${grupo} en ${evento}`); continue; }
    for (const { matcher, hooks: comandos } of entradas) {
      for (const h of HERRAMIENTAS_ANTIGRAVITY) {
        if (!casaCompleto(matcher, h)) errores.push(`hooks.json: el matcher de ${grupo} no casa con ${h}`);
      }
      if (!Array.isArray(comandos) || !comandos.length) errores.push(`hooks.json: ${grupo} no declara ningún command`);
      for (const { command } of comandos ?? []) {
        // Antigravity lo ejecuta con la raíz del plugin como directorio de trabajo.
        const rel = String(command).match(/^node\s+(\S+\.mjs)$/)?.[1];
        const ruta = rel && path.resolve(distDir, rel);
        if (!ruta || !dentroDe(distDir, ruta) || !fs.existsSync(ruta)) {
          errores.push(`hooks.json: el command de ${grupo} no apunta a un fichero del artefacto: ${command}`);
        }
      }
    }
  }
  return errores;
}

// SPEC-042 CA-7.1 (ADR-025): hooks.json en la raíz y comandos como skills. Lo que
// Antigravity no carga (hooks/hooks.json, commands/) no puede volver.
export function checkManifiestosAntigravity(distDir) {
  const errores = [];
  if (!fs.existsSync(distDir)) { errores.push('falta dist/antigravity (¿falta el build?)'); return { ok: false, errores }; }

  const manPath = path.join(distDir, 'plugin.json');
  let man;
  try { man = leeJson(manPath); } catch { errores.push('falta o es inválido plugin.json en el artefacto'); }
  if (man) {
    if (man.name !== 'tremen-sdd') errores.push(`plugin.json: name debe ser 'tremen-sdd' (es '${man.name}')`);
    if (!man.description) errores.push('plugin.json: falta description');
  }

  let hooks;
  try { hooks = leeJson(path.join(distDir, 'hooks.json')); } catch { errores.push('falta o es inválido hooks.json en la raíz del artefacto'); }
  if (hooks) errores.push(...erroresHooksAntigravity(hooks, distDir));
  for (const p of ['hooks/hooks.json', 'commands/']) {
    if (fs.existsSync(path.join(distDir, p))) errores.push(`sobra ${p} en el artefacto: Antigravity no lo carga (ADR-025)`);
  }

  for (const skill of [...ROLES_ANTIGRAVITY, ...SKILLS_DE_COMANDO]) {
    if (!fs.existsSync(path.join(distDir, 'skills', skill, 'SKILL.md'))) errores.push(`falta skills/${skill}/SKILL.md en el artefacto`);
  }

  return { ok: errores.length === 0, errores };
}

if (esEntrypoint(import.meta.url, process.argv[1])) {
  const { ok, errores } = checkManifiestos(REPO_ROOT, process.argv[2] || 'claude-code');
  if (!ok) { console.error('[manifiestos] FALLA:\n' + errores.map((e) => ' - ' + e).join('\n')); process.exit(1); }
  console.log('[manifiestos] OK: manifiestos válidos y artefacto descubrible.');
}
