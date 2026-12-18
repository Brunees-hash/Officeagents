import { createRequire as __createRequire } from 'node:module';
const require = __createRequire(import.meta.url);

// src/server/live-web.ts
import fs3 from "node:fs";
import http from "node:http";
import os2 from "node:os";
import path3 from "node:path";
import { fileURLToPath } from "node:url";

// src/server/brain-watcher.ts
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// src/server/zone-classifier.ts
var ZONE_METADATA = {
  principal: {
    id: "principal",
    name: "Escritorio Principal",
    subtitle: "Orquestador Antigravity",
    accent: "#2563eb"
  },
  odoo: {
    id: "odoo",
    name: "Ala Odoo ERP",
    subtitle: "Browser QA, Auditor\xEDa, Reportes y Finanzas",
    accent: "#0d9488"
  },
  cisco: {
    id: "cisco",
    name: "Ala Redes / Cisco",
    subtitle: "analista_en_vivo \xB7 ejecutor_sandbox \xB7 revisor_tecnico",
    accent: "#d97706"
  },
  creativo: {
    id: "creativo",
    name: "Rinc\xF3n Creativo",
    subtitle: "Dise\xF1o Visual, Im\xE1genes & Videos",
    accent: "#e11d48"
  },
  automatizaciones: {
    id: "automatizaciones",
    name: "Anexo Automatizaciones",
    subtitle: "Estaciones din\xE1micas (/automation \xB7 /schedule)",
    accent: "#7c3aed"
  }
};
var DEFAULT_OFFICE_ROSTER = [
  {
    deskId: "desk-principal-boss",
    name: "Antigravity",
    role: "Orquestador Principal",
    zone: "principal",
    matchTokens: ["antigravity", "orchestrator", "principal", "self"],
    characterStyle: {
      shirt: "#f8fafc",
      hair: "#27272a",
      skin: "#f2c9a0",
      tie: "#1d4ed8",
      accessory: "coffee"
    }
  },
  {
    deskId: "desk-odoo-qa",
    name: "Browser QA Odoo",
    role: "QA & Auditor\xEDa ERP",
    zone: "odoo",
    matchTokens: ["browser", "odoo", "qa", "auditoria", "auditor\xEDa", "erp"],
    characterStyle: {
      shirt: "#d1fae5",
      hair: "#4a3222",
      skin: "#e8b892",
      tie: "#0f766e",
      accessory: "glasses"
    }
  },
  {
    deskId: "desk-odoo-finanzas",
    name: "Browser Finanzas",
    role: "Reportes & Finanzas Odoo",
    zone: "odoo",
    matchTokens: ["finanzas", "reportes", "contabilidad", "facturacion", "facturaci\xF3n", "invoice", "accounting", "balance", "produccion", "producci\xF3n", "mayor"],
    characterStyle: {
      shirt: "#e0f2fe",
      hair: "#1f2937",
      skin: "#f4ccb0",
      tie: "#0369a1",
      accessory: "badge"
    }
  },
  {
    deskId: "desk-cisco-analista",
    name: "analista_en_vivo",
    role: "Telemetr\xEDa & Diagn\xF3stico Cisco",
    zone: "cisco",
    matchTokens: ["analista_en_vivo", "analista", "telemetria", "diagnostico", "bgp", "ospf", "ping"],
    characterStyle: {
      shirt: "#fef3c7",
      hair: "#3f2e21",
      skin: "#eab991",
      tie: "#b45309",
      accessory: "headset"
    }
  },
  {
    deskId: "desk-cisco-sandbox",
    name: "ejecutor_sandbox",
    role: "Pruebas & Lab Sandbox",
    zone: "cisco",
    matchTokens: ["ejecutor_sandbox", "sandbox", "ejecutor", "ios-xe", "netmiko", "vlan", "switch", "router"],
    characterStyle: {
      shirt: "#ffedd5",
      hair: "#1e1b18",
      skin: "#d79e72",
      tie: "#c2410c",
      accessory: "badge"
    }
  },
  {
    deskId: "desk-cisco-revisor",
    name: "revisor_tecnico",
    role: "Auditor\xEDa T\xE9cnica & Seguridad Red",
    zone: "cisco",
    matchTokens: ["revisor_tecnico", "revisor", "acl", "firewall", "cisco", "redes", "network"],
    characterStyle: {
      shirt: "#f1f5f9",
      hair: "#52525b",
      skin: "#f3c7a1",
      tie: "#92400e",
      accessory: "glasses"
    }
  },
  {
    deskId: "desk-creativo-gen",
    name: "Generador de Im\xE1genes",
    role: "Dise\xF1o Visual, Im\xE1genes & Videos",
    zone: "creativo",
    matchTokens: [
      "generate_image",
      "generador",
      "imagen",
      "im\xE1genes",
      "imagenes",
      "video",
      "videos",
      "creador-videos",
      "ffmpeg",
      "remotion",
      "moviepy",
      "storyboard",
      "reel",
      "short",
      "motion",
      "creative",
      "mockup",
      "logo",
      "svg"
    ],
    characterStyle: {
      shirt: "#ffe4e6",
      hair: "#581c3a",
      skin: "#f0c29e",
      accessory: "beret"
    }
  }
];
var CODE_GITHUB_DEV_RE = /\b(github|git\s+(?:pull|push|commit|fetch|merge|rebase|checkout|clone|status|diff|log|branch)|officeagents|ai-office|plugin\.json|preferences\.json|sidecars?|mcp\s+server|servidor\s+mcp|npm\s+(?:test|run|install|ci)|pnpm|yarn|node\s+--check|typecheck|vite|esbuild|pull\s+request|commit\s+[0-9a-f]{6,}|rama\s+(?:main|master|dev|develop)|repositorio|repo\b|actualiz\w*\s+el\s+plugin|plugin\s+local|c[oó]digo\s+(?:fuente|del\s+repo|del\s+proyecto|del\s+plugin|en\s+github|ts|js|python|css|html)|(?:revisar|editar|corregir|subir)\s+(?:el\s+)?c[oó]digo|codebase|refactor|typescript)\b/i;
var BARE_FOLLOWUP_RE = /^(?:s[ií]|no|ok|oka|dale|listo|perfecto|gracias|buenas|hola|contin[uú]a|sigue|hazlo|adelante|aprobado|confirmado|por\s+favor|porfa)[!.,?\s]*$/i;
function classifyAgentZone(input) {
  const typeName = (input.typeName ?? "").toLowerCase();
  const role = (input.role ?? "").toLowerCase();
  const activeTool = (input.activeTool ?? "").toLowerCase();
  const currentTurnClean = (input.currentTurnText ?? "").trim();
  const hasSubstantiveCurrentTurn = !typeName && currentTurnClean.length > 0 && !BARE_FOLLOWUP_RE.test(currentTurnClean) && (currentTurnClean.length >= 16 || CODE_GITHUB_DEV_RE.test(currentTurnClean) || /\b(odoo|erp|facturaci[oó]n|contabilidad|finanzas|cisco|bgp|ospf|vlan|router|switch|firewall|v[ií]deo|imagen|mockup|logo)\b/i.test(
    currentTurnClean
  ));
  const effectiveTools = hasSubstantiveCurrentTurn ? input.currentTurnTools ?? (activeTool ? [activeTool] : []) : input.recentTools ?? [];
  const toolsText = effectiveTools.join(" ").toLowerCase();
  const textBody = hasSubstantiveCurrentTurn ? currentTurnClean : `${input.title ?? ""} ${input.contentSample ?? ""}`;
  const combined = `${typeName} ${role} ${activeTool} ${toolsText} ${textBody}`.toLowerCase();
  if (combined.includes("analista_en_vivo") || combined.includes("analista-en-vivo")) {
    return { zone: "cisco", preferredDeskId: "desk-cisco-analista", displayName: "analista_en_vivo", displayRole: "Telemetr\xEDa & Diagn\xF3stico Cisco" };
  }
  if (combined.includes("ejecutor_sandbox") || combined.includes("ejecutor-sandbox")) {
    return { zone: "cisco", preferredDeskId: "desk-cisco-sandbox", displayName: "ejecutor_sandbox", displayRole: "Pruebas & Lab Sandbox" };
  }
  if (combined.includes("revisor_tecnico") || combined.includes("revisor-tecnico")) {
    return { zone: "cisco", preferredDeskId: "desk-cisco-revisor", displayName: "revisor_tecnico", displayRole: "Auditor\xEDa T\xE9cnica & Seguridad Red" };
  }
  if (combined.includes("odoo-qa-auditor") || combined.includes("odoo_qa_auditor")) {
    return { zone: "odoo", preferredDeskId: "desk-odoo-qa", displayName: "Browser QA Odoo", displayRole: "QA & Auditor\xEDa ERP" };
  }
  if (combined.includes("odoo-finanzas") || combined.includes("odoo_finanzas")) {
    return { zone: "odoo", preferredDeskId: "desk-odoo-finanzas", displayName: "Browser Finanzas", displayRole: "Reportes & Finanzas Odoo" };
  }
  const hasExplicitCreativeToolOrAgent = combined.includes("generador-imagenes") || combined.includes("generador_imagenes") || combined.includes("creador-videos") || combined.includes("creador_videos") || activeTool.includes("generate_image") || toolsText.includes("generate_image") || activeTool.includes("generate_video") || toolsText.includes("generate_video");
  if (hasExplicitCreativeToolOrAgent) {
    return {
      zone: "creativo",
      preferredDeskId: "desk-creativo-gen",
      displayName: "Generador de Im\xE1genes",
      displayRole: "Dise\xF1o Visual, Im\xE1genes & Videos"
    };
  }
  if (typeName === "browser" || activeTool.includes("browser") || toolsText.includes("browser")) {
    if (/\b(finanzas|reporte|reportes|contabilidad|factura|balance|asiento|invoice|accounting)\b/.test(combined)) {
      return { zone: "odoo", preferredDeskId: "desk-odoo-finanzas", displayName: "Browser Finanzas", displayRole: "Reportes & Finanzas Odoo" };
    }
    return { zone: "odoo", preferredDeskId: "desk-odoo-qa", displayName: "Browser QA Odoo", displayRole: "QA & Auditor\xEDa ERP" };
  }
  if (!typeName && CODE_GITHUB_DEV_RE.test(combined)) {
    return {
      zone: "principal",
      preferredDeskId: "desk-principal-boss",
      displayName: "Antigravity",
      displayRole: "Orquestador Principal"
    };
  }
  if (/\b(generador\s+de\s+im[aá]genes|image[_-]?gen|generar\s+imagen|dise[ñn]o\s+gr[aá]fico|producci[oó]n\s+audiovisual|audiovisual|crear\s+v[ií]deos?|generar\s+v[ií]deos?|editar\s+v[ií]deos?|producir\s+v[ií]deos?|v[ií]deo\s+promocional|reel|locuci[oó]n|storyboard|motion\s+graphics|ffmpeg|remotion|moviepy)\b/.test(
    combined
  )) {
    return {
      zone: "creativo",
      preferredDeskId: "desk-creativo-gen",
      displayName: "Generador de Im\xE1genes",
      displayRole: "Dise\xF1o Visual, Im\xE1genes & Videos"
    };
  }
  if (/\b(odoo|erp|facturaci[oó]n|contabilidad|finanzas|auditor[ií]a\s+erp|qa\s+odoo|reportes\s+financieros)\b/.test(combined)) {
    if (/\b(finanzas|reporte|reportes|contabilidad|factura|balance|asiento|invoice|accounting)\b/.test(combined)) {
      return { zone: "odoo", preferredDeskId: "desk-odoo-finanzas", displayName: "Browser Finanzas", displayRole: "Reportes & Finanzas Odoo" };
    }
    return { zone: "odoo", preferredDeskId: "desk-odoo-qa", displayName: "Browser QA Odoo", displayRole: "QA & Auditor\xEDa ERP" };
  }
  if (/\b(cisco|ios-xe|nx-os|bgp|ospf|eigrp|vlan|vrf|netmiko|napalm|packet\s*tracer|gns3|eve-ng|firewall|acl|router|switch|subred)\b/.test(combined)) {
    if (/\b(sandbox|lab|simula|ejecut)\b/.test(combined)) {
      return { zone: "cisco", preferredDeskId: "desk-cisco-sandbox" };
    }
    if (/\b(revis|audit|pol[ií]tica|seguridad|acl|compliance)\b/.test(combined)) {
      return { zone: "cisco", preferredDeskId: "desk-cisco-revisor" };
    }
    return { zone: "cisco", preferredDeskId: "desk-cisco-analista" };
  }
  return { zone: "principal", preferredDeskId: "desk-principal-boss" };
}
function shortFileName(rawPath) {
  if (typeof rawPath !== "string" || !rawPath.trim()) return "";
  const noQuery = rawPath.split("#")[0].split("?")[0].trim();
  const normalized = noQuery.replace(/^(?:file|devbox):\/+/i, "").replace(/\\/g, "/");
  const parts = normalized.split("/").filter(Boolean);
  return parts[parts.length - 1] ?? "";
}
function cleanMarkdownForHumans(raw) {
  if (!raw) return "";
  return raw.replace(/```[\s\S]*?```/g, " [c\xF3digo] ").replace(/\[([^\]]+)\]\((?:https?:\/\/|file:\/\/|devbox:\/\/)[^)]+\)/gi, (_m, label) => {
    const cleanLabel = String(label || "").trim();
    if (/^(?:file|devbox):\/\//i.test(cleanLabel)) {
      return shortFileName(cleanLabel) || "archivo";
    }
    return cleanLabel;
  }).replace(/(?:file|devbox):\/\/\/[^\s)>\]]+/gi, (uri) => shortFileName(uri) || "archivo").replace(/^\s{0,3}#{1,6}\s+/gm, "").replace(/\*\*([^*]+)\*\*/g, "$1").replace(/__([^_]+)__/g, "$1").replace(/`([^`]+)`/g, "$1").replace(/<\/?[A-Z_]+>/g, " ").replace(/\s+/g, " ").trim();
}
function formatToolActionSpanish(toolName, args, contextHint) {
  if (!toolName) return "Preparando siguiente paso...";
  const t = toolName.toLowerCase();
  const ctxLower = (contextHint ?? "").toLowerCase();
  if (t === "invoke_subagent") {
    const subs = Array.isArray(args?.Subagents) ? args.Subagents : [];
    const roles = subs.map(
      (s) => typeof s === "object" && s !== null ? String(s.Role ?? s.TypeName ?? "") : ""
    ).filter(Boolean);
    return roles.length > 0 ? `Coordinando con ${roles.slice(0, 2).join(", ")}` : "Pidiendo apoyo a un agente del equipo";
  }
  if (t === "define_subagent") {
    return "Preparando especialista del equipo";
  }
  if (t === "swarm") {
    const act = typeof args?.action === "string" ? args.action.toLowerCase() : "";
    const wName = typeof args?.name === "string" && args.name.trim() ? args.name.trim() : "";
    if (act === "add") {
      return wName ? `\u{1F41D} Convocando agente Swarm (${wName})` : "\u{1F41D} Convocando refuerzos Swarm";
    }
    if (act === "kill") {
      return wName ? `\u{1F41D} Cerrando misi\xF3n de ${wName}` : "\u{1F41D} Cerrando misi\xF3n de agente Swarm";
    }
    if (act === "title") {
      return "\u{1F41D} Organizando misi\xF3n del equipo Swarm";
    }
    return "\u{1F41D} Coordinando equipo Swarm";
  }
  if (t === "post_message") {
    return "\u{1F4CB} Publicando tarea en pizarra Swarm";
  }
  if (t === "read_board") {
    return "\u{1F440} Revisando avances del equipo Swarm";
  }
  if (t === "swarm_wait") {
    return "\u23F3 Esperando reportes del equipo Swarm";
  }
  if (t === "generate_image") {
    return "Dise\xF1ando imagen en el Rinc\xF3n Creativo";
  }
  if (t === "generate_video") {
    return "\u{1F3AC} Generando video...";
  }
  if (t === "run_command") {
    const rawCmd = typeof args?.CommandLine === "string" ? args.CommandLine : "";
    if (/\b(ffmpeg|remotion|moviepy)\b/i.test(rawCmd)) {
      return "\u{1F3AC} Renderizando video...";
    }
    if (/\bgit\s+(?:push|pull|commit)\b/i.test(rawCmd)) {
      return "Guardando y sincronizando cambios en GitHub";
    }
    if (/\bgit\s+(?:status|diff|log|show|rev-parse)\b/i.test(rawCmd)) {
      return "Revisando \xFAltimos cambios del proyecto";
    }
    if (/\b(?:npm\s+test|pytest|vitest|node\s+--test)\b/i.test(rawCmd)) {
      return "Probando que todo funcione sin errores";
    }
    if (/\b(?:npm\s+run\s+build|typecheck|tsc|vite)\b/i.test(rawCmd)) {
      return "Preparando y compilando la actualizaci\xF3n";
    }
    if (/\b(?:npm\s+install|pip\s+install|pnpm|yarn)\b/i.test(rawCmd)) {
      return "Instalando componentes necesarios";
    }
    if (/\b(?:rg|grep|find|ls|dir)\b/i.test(rawCmd)) {
      return "Buscando informaci\xF3n en tus archivos";
    }
    if (/\b(?:odoo|psql|xmlrpc)\b/i.test(rawCmd) || ctxLower.includes("odoo")) {
      return "Consultando datos de Odoo";
    }
    if (/\b(?:ping|traceroute|bgp|ospf|vlan|netmiko|ssh)\b/i.test(rawCmd) || ctxLower.includes("cisco")) {
      return "Verificando conexi\xF3n de la red Cisco";
    }
    if (/\.(?:docx|pdf|xlsx|pptx)\b/i.test(rawCmd)) {
      return "Generando y verificando tu documento";
    }
    return "Ejecutando verificaci\xF3n autom\xE1tica en el sistema";
  }
  if (t === "view_file" || t === "read_file") {
    const fn = shortFileName(args?.AbsolutePath ?? args?.file_path ?? args?.path);
    const isOdoo = fn.toLowerCase().includes("odoo") || ctxLower.includes("odoo");
    if (isOdoo) {
      return fn ? `Revisando ${fn} de Odoo` : "Revisando archivos de Odoo";
    }
    return fn ? `Revisando el archivo ${fn}` : "Revisando archivos del proyecto";
  }
  if (t === "write_to_file" || t === "write_file" || t === "replace_file_content" || t === "multi_replace_file_content" || t === "edit_file") {
    const fn = shortFileName(args?.TargetFile ?? args?.file_path ?? args?.path);
    if (/\.(?:docx|pdf|xlsx|pptx)$/i.test(fn)) {
      return `Actualizando documento ${fn}`;
    }
    const isOdoo = fn.toLowerCase().includes("odoo") || ctxLower.includes("odoo");
    if (isOdoo) {
      return fn ? `Aplicando correcciones de Odoo en ${fn}` : "Aplicando correcciones en Odoo";
    }
    return fn ? `Aplicando mejoras en ${fn}` : "Aplicando mejoras en el proyecto";
  }
  if (t === "grep_search" || t === "find_by_name" || t === "list_dir" || t === "glob") {
    return "Buscando archivos relacionados en tu carpeta";
  }
  if (t === "google_search" || t === "search_web" || t === "browse" || t === "google:browse") {
    return "Buscando informaci\xF3n actualizada en internet";
  }
  if (t.includes("browser")) {
    const urlText = typeof args?.url === "string" ? args.url : "";
    const promptText = typeof args?.Prompt === "string" ? args.Prompt : "";
    const combinedBrowser = `${urlText} ${promptText} ${ctxLower}`.toLowerCase();
    return combinedBrowser.includes("odoo") ? "Revisando Odoo en el navegador para verificar datos" : "Revisando p\xE1gina web en el navegador";
  }
  if (t === "ask_question") return "Esperando tu respuesta para continuar";
  if (t === "exit_plan_mode") return "Plan listo \xB7 pasando a aplicar los cambios";
  if (t === "send_message") return "Coordinando avances con el equipo";
  if (t === "schedule") return "Configurando tarea autom\xE1tica";
  if (t.includes("odoo")) return "Consultando y revisando datos en Odoo";
  if (t.includes("github")) return "Consultando tu repositorio en GitHub";
  const friendlyName = toolName.replace(/^(?:mcp_|default_api:|google:)/i, "").replace(/[_-]+/g, " ").trim();
  return `Consultando ${friendlyName || "herramienta"}`;
}
function buildHumanThinkingAction(lastUserPrompt, zone, lastToolAction) {
  const cleanPrompt = cleanMarkdownForHumans(lastUserPrompt);
  const lower = cleanPrompt.toLowerCase();
  if (zone === "odoo") {
    return "Voy a revisar Odoo para atender tu consulta...";
  }
  if (zone === "cisco") {
    return "Analizando la red Cisco para diagnosticar...";
  }
  if (zone === "creativo") {
    return "Preparando propuesta visual en Rinc\xF3n Creativo...";
  }
  if (lastToolAction) {
    const shortAction = lastToolAction.replace(/[….]$/, "").toLowerCase().slice(0, 36);
    return `Analizando resultados (${shortAction})...`;
  }
  if (CODE_GITHUB_DEV_RE.test(lower)) {
    return "Revisando c\xF3digo y cambios en GitHub...";
  }
  const bareGreeting = /^(?:hola|hello|hi|hey|ok|oka|dale|si|sí|buenas|gracias|perfecto)[!.,?\s]*$/i.test(lower);
  if (cleanPrompt.length >= 4 && !bareGreeting) {
    const snippet = cleanPrompt.length > 38 ? `${cleanPrompt.slice(0, 38)}\u2026` : cleanPrompt;
    return `Analizando: \xAB${snippet}\xBB`;
  }
  return "Preparando respuesta a tu mensaje...";
}
function buildHumanIdleAction(lastToolAction) {
  if (lastToolAction) {
    const trimmed = lastToolAction.slice(0, 40);
    return `En pausa \xB7 \xFAltimo: ${trimmed}${lastToolAction.length > 40 ? "\u2026" : ""}`;
  }
  return "Tomando caf\xE9 \xB7 listo para ayudarte";
}
function classifyAutomationProp(text) {
  const lower = text.toLowerCase();
  if (/\b(correo|correos|gmail|email|mail|inbox|bandeja|mensaje|mensajes)\b/.test(lower)) {
    return "mail";
  }
  if (/\b(odoo|erp|factura|facturas|reporte|reportes|contabilidad|finanzas|sheets|excel|pdf)\b/.test(lower)) {
    return "erp";
  }
  if (/\b(cisco|ping|red|redes|router|switch|vlan|uptime|servidor|latencia|bgp|ospf|syslog)\b/.test(lower)) {
    return "network";
  }
  if (/\b(github|pr|pull\s*request|commit|deploy|ci|cd|test|build|repo|git)\b/.test(lower)) {
    return "code";
  }
  if (/\b(calendar|calendario|reuni[oó]n|agenda|recordatorio|cita|evento)\b/.test(lower)) {
    return "calendar";
  }
  return "general";
}
function formatCronSchedule(cronRaw) {
  const cleaned = cronRaw.replace(/^CRON_TZ=\S+\s+/i, "").trim();
  const parts = cleaned.split(/\s+/);
  if (parts.length < 5) return cleaned || "Programada";
  const [min, hour, dom, mon, dow] = parts;
  if (min.startsWith("*/") && hour === "*") {
    return `Cada ${min.slice(2)} min`;
  }
  if (/^\d+$/.test(min) && hour.startsWith("*/")) {
    return `Cada ${hour.slice(2)}h`;
  }
  if (/^\d+$/.test(min) && /^\d+$/.test(hour)) {
    const hh = hour.padStart(2, "0");
    const mm = min.padStart(2, "0");
    if (dom === "*" && mon === "*" && dow === "*") {
      return `Diario ${hh}:${mm}`;
    }
    if (dom === "*" && mon === "*" && dow !== "*") {
      return `Semanal ${hh}:${mm}`;
    }
    return `${hh}:${mm}`;
  }
  return cleaned;
}
function parseCronField(field, min, max) {
  const result = /* @__PURE__ */ new Set();
  const parts = field.split(",");
  for (const partRaw of parts) {
    const part = partRaw.trim();
    if (!part) continue;
    const [rangePart, stepPart] = part.split("/");
    const step = stepPart ? Math.max(1, Number.parseInt(stepPart, 10) || 1) : 1;
    let start = min;
    let end = max;
    if (rangePart !== "*") {
      if (rangePart.includes("-")) {
        const [a, b] = rangePart.split("-");
        const parsedA = Number.parseInt(a, 10);
        const parsedB = Number.parseInt(b, 10);
        if (!Number.isFinite(parsedA) || !Number.isFinite(parsedB)) return null;
        start = Math.max(min, parsedA);
        end = Math.min(max, parsedB);
      } else {
        const single = Number.parseInt(rangePart, 10);
        if (!Number.isFinite(single)) return null;
        if (stepPart) {
          start = Math.max(min, single);
          end = max;
        } else {
          if (single >= min && single <= max) {
            result.add(single);
          }
          continue;
        }
      }
    }
    for (let v = start; v <= end; v += step) {
      result.add(v);
    }
  }
  return result.size > 0 ? result : null;
}
function computeNextCronRun(cronRaw, paused = false, now = /* @__PURE__ */ new Date()) {
  if (paused) {
    return { nextRunAt: null, nextRunInLabel: "En pausa" };
  }
  const cleaned = cronRaw.replace(/^CRON_TZ=\S+\s+/i, "").trim();
  const parts = cleaned.split(/\s+/);
  if (parts.length < 5) {
    return { nextRunAt: null, nextRunInLabel: "Programada" };
  }
  const mins = parseCronField(parts[0], 0, 59);
  const hours = parseCronField(parts[1], 0, 23);
  const doms = parseCronField(parts[2], 1, 31);
  const months = parseCronField(parts[3], 1, 12);
  const rawDows = parseCronField(parts[4], 0, 7);
  if (!mins || !hours || !doms || !months || !rawDows) {
    return { nextRunAt: null, nextRunInLabel: "Programada" };
  }
  const dows = /* @__PURE__ */ new Set();
  for (const d of rawDows) {
    dows.add(d === 7 ? 0 : d);
  }
  const domWild = parts[2] === "*";
  const dowWild = parts[4] === "*";
  const startMs = Math.floor(now.getTime() / 6e4) * 6e4 + 6e4;
  const boOffsetMs = 4 * 36e5;
  for (let offsetMin = 0; offsetMin < 11520; offsetMin++) {
    const candidateMs = startMs + offsetMin * 6e4;
    const d = new Date(candidateMs - boOffsetMs);
    const min = d.getUTCMinutes();
    const hour = d.getUTCHours();
    const dom = d.getUTCDate();
    const mon = d.getUTCMonth() + 1;
    const dow = d.getUTCDay();
    if (!mins.has(min) || !hours.has(hour) || !months.has(mon)) continue;
    const domMatch = doms.has(dom);
    const dowMatch = dows.has(dow);
    const dayOk = domWild && dowWild ? true : domWild ? dowMatch : dowWild ? domMatch : domMatch || dowMatch;
    if (!dayOk) continue;
    const diffMin = Math.max(1, Math.round((candidateMs - now.getTime()) / 6e4));
    let nextRunInLabel;
    if (diffMin <= 1) {
      nextRunInLabel = "En < 1m";
    } else if (diffMin < 60) {
      nextRunInLabel = `En ${diffMin}m`;
    } else if (diffMin < 1440) {
      const h = Math.floor(diffMin / 60);
      const m = diffMin % 60;
      nextRunInLabel = m > 0 ? `En ${h}h ${m}m` : `En ${h}h`;
    } else {
      const days = Math.floor(diffMin / 1440);
      const h = Math.floor(diffMin % 1440 / 60);
      nextRunInLabel = h > 0 ? `En ${days}d ${h}h` : `En ${days}d`;
    }
    return { nextRunAt: new Date(candidateMs).toISOString(), nextRunInLabel };
  }
  return { nextRunAt: null, nextRunInLabel: "Programada" };
}
function getDefaultSkillsForAgent(deskIdOrName, zone) {
  const key = deskIdOrName.toLowerCase();
  if (key.includes("boss") || key === "antigravity") {
    return [
      { id: "orchestrate", label: "Orquestaci\xF3n & Swarm", icon: "\u{1F9ED}" },
      { id: "plan", label: "Arquitectura & Planes", icon: "\u{1F4CB}" },
      { id: "delegate", label: "Delegar Subagentes", icon: "\u{1F91D}" },
      { id: "code", label: "Edici\xF3n de C\xF3digo", icon: "\u{1F4BB}" }
    ];
  }
  if (key.includes("odoo-qa") || zone === "odoo" && key.includes("qa")) {
    return [
      { id: "odoo-qa", label: "Pruebas QA Odoo", icon: "\u{1F9EA}" },
      { id: "browser-erp", label: "Auditor\xEDa Web en Vivo", icon: "\u{1F310}" },
      { id: "invoices", label: "Facturas & Ventas", icon: "\u{1F9FE}" },
      { id: "permissions", label: "Permisos Multi-Compa\xF1\xEDa", icon: "\u{1F510}" }
    ];
  }
  if (key.includes("odoo-finanzas") || zone === "odoo") {
    return [
      { id: "odoo-finanzas", label: "Finanzas & Libro Mayor", icon: "\u{1F4CA}" },
      { id: "bank-recon", label: "Conciliaci\xF3n Bancaria", icon: "\u{1F3E6}" },
      { id: "taxes", label: "Impuestos & Retenciones", icon: "\u{1F4D1}" },
      { id: "reports", label: "Reportes Contables", icon: "\u{1F5A8}\uFE0F" }
    ];
  }
  if (key.includes("cisco-analista") || key.includes("analista")) {
    return [
      { id: "telemetry", label: "Telemetr\xEDa Cisco en Vivo", icon: "\u{1F4E1}" },
      { id: "routing", label: "BGP / OSPF / Latencia", icon: "\u{1F310}" },
      { id: "syslog", label: "Diagn\xF3stico Syslog", icon: "\u{1F4C8}" }
    ];
  }
  if (key.includes("cisco-sandbox") || key.includes("sandbox")) {
    return [
      { id: "sandbox-lab", label: "Lab & Pruebas Sandbox", icon: "\u{1F9F0}" },
      { id: "vlan", label: "Switch / Router IOS-XE", icon: "\u{1F500}" },
      { id: "rollback", label: "Validaci\xF3n Segura", icon: "\u2705" }
    ];
  }
  if (key.includes("cisco-revisor") || key.includes("revisor") || zone === "cisco") {
    return [
      { id: "acl-sec", label: "Auditor\xEDa ACL & Firewall", icon: "\u{1F6E1}\uFE0F" },
      { id: "compliance", label: "Hardening CIS Red", icon: "\u{1F512}" },
      { id: "review", label: "Revisi\xF3n T\xE9cnica", icon: "\u{1F50E}" }
    ];
  }
  if (key.includes("creativo") || key.includes("generador") || zone === "creativo") {
    return [
      { id: "design", label: "Dise\xF1o & Im\xE1genes", icon: "\u{1F3A8}" },
      { id: "creador-videos", label: "Videos & Reels (creador-videos)", icon: "\u{1F3AC}" },
      { id: "ui-mockups", label: "Mockups & Banners", icon: "\u{1F5BC}\uFE0F" },
      { id: "ffmpeg", label: "Storyboard & FFmpeg", icon: "\u{1F39E}\uFE0F" }
    ];
  }
  if (zone === "automatizaciones") {
    return [
      { id: "cron", label: "Ejecuci\xF3n Programada", icon: "\u23F0" },
      { id: "background", label: "Segundo Plano", icon: "\u2699\uFE0F" }
    ];
  }
  return [
    { id: "helper", label: "Apoyo Especializado", icon: "\u26A1" },
    { id: "research", label: "An\xE1lisis R\xE1pido", icon: "\u{1F50D}" }
  ];
}
function extractSkillTagsFromMarkdown(mdContent, fallbackZone) {
  const lower = mdContent.toLowerCase();
  const tags = [];
  const pushTag = (id, label, icon) => {
    if (!tags.some((t) => t.id === id)) {
      tags.push({ id, label, icon });
    }
  };
  if (/\bcreador-videos\b|video|ffmpeg|remotion|moviepy|storyboard/.test(lower)) {
    pushTag("creador-videos", "Videos (creador-videos)", "\u{1F3AC}");
  }
  if (/generate_image|im[aá]gen|mockup|banner|ilustraci[oó]n|dise[ñn]o/.test(lower)) {
    pushTag("design", "Dise\xF1o & Im\xE1genes", "\u{1F3A8}");
  }
  if (/odoo|contab|finanz|factura|balance|conciliaci[oó]n/.test(lower)) {
    pushTag("odoo", "Odoo ERP & Contabilidad", "\u{1F4CA}");
  }
  if (/qa|auditor|permiso|staging|browser/.test(lower)) {
    pushTag("qa", "QA & Auditor\xEDa Web", "\u{1F9EA}");
  }
  if (/cisco|bgp|ospf|vlan|acl|firewall|ios-xe|sandbox|telemetr[ií]a/.test(lower)) {
    pushTag("cisco", "Redes & Seguridad Cisco", "\u{1F6E1}\uFE0F");
  }
  if (/ai-office|oficina|subagente|swarm/.test(lower)) {
    pushTag("office", "Monitoreo AI Office", "\u{1F3E2}");
  }
  const defaults = getDefaultSkillsForAgent("", fallbackZone);
  for (const d of defaults) {
    if (tags.length >= 4) break;
    pushTag(d.id, d.label, d.icon);
  }
  return tags.slice(0, 5);
}

// src/server/brain-watcher.ts
var ACTIVE_RECENCY_MS = 18e4;
var BARE_USER_INPUT_RECENCY_MS = 9e4;
var HOOK_WORKING_STALE_MS = 18e4;
var HOOK_CACHE_FALLBACK_TTL_MS = 1e4;
var BETWEEN_STEPS_STALL_MS = 2200;
var SUBAGENT_TEMP_TTL_MS = 24e4;
var CANCELED_DISPLAY_TTL_MS = 22e3;
var RECENT_CONVERSATION_LIMIT = 36;
var DIR_SCAN_CACHE_TTL_MS = 3500;
var SIDECARS_SCAN_CACHE_TTL_MS = 6e3;
var CUSTOM_AGENTS_CACHE_TTL_MS = 15e3;
var WSL_HOMES_CACHE_TTL_MS = 3e4;
var SWARM_TOOL_NAMES = /* @__PURE__ */ new Set(["swarm", "post_message", "read_board", "swarm_wait"]);
var GENERIC_WORKSPACE_NAMES = /* @__PURE__ */ new Set([
  "users",
  "home",
  "hp",
  "antigravity",
  ".gemini",
  "brain",
  "logs",
  ".system_generated",
  "tmp",
  "temp",
  "upload",
  "uploads",
  "scratch",
  "desktop",
  "documents",
  "downloads",
  "appdata",
  "local",
  "roaming",
  "mnt",
  "c",
  "d",
  "src",
  "dist",
  "ui",
  "server",
  "tests",
  "scripts",
  "agents",
  "skills",
  "hooks",
  ".plugin-data",
  "sidecars",
  "tasks",
  "chunks",
  "config",
  "plugins"
]);
var SKIP_SCAN_DIRS = /* @__PURE__ */ new Set([
  "browser_sandbox",
  "scratch",
  "uploads",
  "upload",
  "artifacts",
  ".agents",
  "node_modules",
  ".git",
  "tasks",
  "chunks"
]);
var INTERNAL_TIMER_RE = /\[monitor\]|\bswarm_monitor\b|\bstall\s+monitor\b|\bcheck\s+task-\d+|\btask-\d+\s+status\b|\bpoll\s+task\b/i;
function readTextResilient(filePath) {
  try {
    return fs.readFileSync(filePath, "utf8");
  } catch (err) {
    const code = err?.code;
    if (code === "EBUSY" || code === "EPERM" || code === "EACCES") {
      let fd = null;
      try {
        fd = fs.openSync(filePath, "r");
        const stat = fs.fstatSync(fd);
        if (stat.size <= 0) return "";
        const buf = Buffer.allocUnsafe(stat.size);
        let offset = 0;
        while (offset < stat.size) {
          const bytesRead = fs.readSync(fd, buf, offset, stat.size - offset, offset);
          if (bytesRead <= 0) break;
          offset += bytesRead;
        }
        return buf.subarray(0, offset).toString("utf8");
      } catch {
        return null;
      } finally {
        if (fd !== null) {
          try {
            fs.closeSync(fd);
          } catch {
          }
        }
      }
    }
    return null;
  }
}
function parseIsoMs(iso) {
  if (!iso) return null;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : null;
}
function shortConvKey(rawId) {
  const clean = String(rawId || "conv").replace(/[^a-zA-Z0-9_-]/g, "");
  let hash = 2166136261;
  for (let i = 0; i < rawId.length; i++) {
    hash ^= rawId.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const hex = (hash >>> 0).toString(36).slice(0, 4);
  const tail = clean.slice(-6) || "id";
  return `${tail}-${hex}`;
}
function mergeSubagentLists(transcriptSubs, hookSubs) {
  if (hookSubs.length === 0) return transcriptSubs;
  if (transcriptSubs.length === 0) return [...hookSubs];
  const merged = transcriptSubs.map((s) => ({ ...s }));
  const matchedIdx = /* @__PURE__ */ new Set();
  for (const hsSub of hookSubs) {
    let foundIdx = -1;
    if (hsSub.conversationId) {
      foundIdx = merged.findIndex(
        (m, i) => !matchedIdx.has(i) && m.conversationId?.toLowerCase() === hsSub.conversationId?.toLowerCase()
      );
    }
    if (foundIdx < 0) {
      const hsType = hsSub.typeName.toLowerCase();
      const hsRole = hsSub.role.toLowerCase();
      const hsSnippet = (hsSub.promptSnippet || "").slice(0, 32).toLowerCase();
      foundIdx = merged.findIndex((m, i) => {
        if (matchedIdx.has(i)) return false;
        if (m.typeName.toLowerCase() !== hsType || m.role.toLowerCase() !== hsRole) return false;
        if (hsType === "swarm-worker") return true;
        if (hsSnippet && m.promptSnippet) {
          return m.promptSnippet.slice(0, 32).toLowerCase() === hsSnippet;
        }
        return true;
      });
    }
    if (foundIdx >= 0) {
      matchedIdx.add(foundIdx);
      const existing = merged[foundIdx];
      merged[foundIdx] = {
        ...existing,
        status: hsSub.status,
        promptSnippet: existing.promptSnippet || hsSub.promptSnippet,
        zone: existing.zone || hsSub.zone
      };
    } else {
      merged.push({ ...hsSub });
    }
  }
  return merged;
}
function buildTurnTimeline(steps, nowMs = Date.now()) {
  if (!steps || steps.length === 0) {
    return { turnTimeline: [], totalTurnDurationMs: 0 };
  }
  const turnTimeline = [];
  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    const nextStep = i + 1 < steps.length ? steps[i + 1] : null;
    const stepStartMs = parseIsoMs(step.createdAt);
    const nextStartMs = nextStep ? parseIsoMs(nextStep.createdAt) : null;
    let durationMs = 0;
    if (stepStartMs !== null) {
      if (nextStartMs !== null) {
        durationMs = Math.max(0, nextStartMs - stepStartMs);
      } else if (step.status.toUpperCase() === "RUNNING") {
        durationMs = Math.max(0, nowMs - stepStartMs);
      }
    }
    const upperType = step.type.toUpperCase();
    const upperStatus = step.status.toUpperCase();
    const isCancel = upperStatus === "CANCELLED" || upperStatus === "CANCELED" || upperStatus === "ABORTED" || upperStatus === "INTERRUPTED" || upperStatus === "STOPPED" || upperStatus === "STEP_STATUS_CANCELED" || upperStatus === "STEP_STATUS_CANCELLED" || /(?:CANCEL|ABORT|INTERRUPT)/i.test(upperType) || /user[_\s-]*cancell?ed(?:\s+agent\s+execution)?/i.test(step.summary);
    let kind = "thinking";
    let label = "\u{1F4AD} Analizando soluci\xF3n";
    if (upperType === "USER_INPUT" || step.source.toUpperCase() === "USER_EXPLICIT" && upperType === "GENERIC" && !isCancel) {
      kind = "thinking";
      label = "\u{1F4E9} Recibi\xF3 tu mensaje";
    } else if (isCancel) {
      kind = "canceled";
      label = "\u{1F4A5} Solicitud cancelada";
    } else if (step.isError || upperType === "ERROR_MESSAGE" || upperStatus === "ERROR" || upperStatus === "FAILED") {
      kind = "error";
      label = step.toolNames.length > 0 ? `\u274C Problema (${truncateText(formatToolActionSpanish(step.toolNames[0]), 28)})` : "\u274C Problema detectado";
    } else if (step.toolNames.includes("invoke_subagent")) {
      kind = "subagent";
      label = "\u{1F91D} Coordinando con equipo";
    } else if (step.toolNames.length > 0) {
      kind = "tool";
      label = `\u{1F527} ${truncateText(formatToolActionSpanish(step.toolNames[0]), 36)}`;
    } else if (upperType === "PLANNER_RESPONSE") {
      const isFinalReply = i === steps.length - 1 && upperStatus === "DONE";
      if (isFinalReply) {
        kind = "reply";
        label = "\u2705 Respuesta entregada";
      } else {
        kind = "thinking";
        label = "\u{1F4AD} Analizando soluci\xF3n";
      }
    } else if (upperType !== "GENERIC" && upperType !== "SYSTEM_MESSAGE" && upperType !== "THINKING") {
      kind = "tool";
      label = `\u{1F527} ${truncateText(formatToolActionSpanish(upperType), 36)}`;
    } else {
      kind = "thinking";
      label = "\u{1F4AD} Analizando soluci\xF3n";
    }
    turnTimeline.push({
      id: `phase-${step.stepIndex}-${i}`,
      label,
      kind,
      durationMs,
      startedAt: step.createdAt
    });
  }
  const totalTurnDurationMs = turnTimeline.reduce((sum, item) => sum + item.durationMs, 0);
  return { turnTimeline, totalTurnDurationMs };
}
function stripEnvelopeTags(raw) {
  if (!raw) return "";
  const reqMatch = raw.match(/<USER_REQUEST>([\s\S]*?)<\/USER_REQUEST>/i);
  const cleaned = (reqMatch ? reqMatch[1] : raw).replace(/<ADDITIONAL_METADATA>[\s\S]*?<\/ADDITIONAL_METADATA>/gi, "").replace(/<USER_SETTINGS_CHANGE>[\s\S]*?<\/USER_SETTINGS_CHANGE>/gi, "").replace(/<\/?[A-Z_]+>/g, "").replace(/\s+/g, " ").trim();
  return cleaned;
}
function contentToString(content) {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content.map((item) => {
      if (typeof item === "string") return item;
      if (item && typeof item === "object" && "text" in item) {
        return String(item.text ?? "");
      }
      return "";
    }).filter(Boolean).join(" ");
  }
  if (content && typeof content === "object") {
    try {
      return JSON.stringify(content);
    } catch {
      return "";
    }
  }
  return "";
}
function extractFieldString(value) {
  if (!value) return "";
  if (typeof value === "string") return value;
  if (typeof value === "object" && !Array.isArray(value) && "message" in value) {
    const msg = value.message;
    if (typeof msg === "string") return msg;
  }
  return contentToString(value);
}
function truncateText(text, maxLen) {
  const oneLine = text.replace(/\s+/g, " ").trim();
  if (oneLine.length <= maxLen) return oneLine;
  return `${oneLine.slice(0, maxLen - 1)}\u2026`;
}
var TEMP_SHIRT_PALETTE = ["#dbeafe", "#fef3c7", "#dcfce7", "#fce7f3", "#e0e7ff", "#ffedd5"];
function tempCharacterStyle(seed, fallback) {
  return {
    shirt: TEMP_SHIRT_PALETTE[seed % TEMP_SHIRT_PALETTE.length],
    hair: fallback.hair,
    skin: fallback.skin,
    tie: fallback.tie ?? "#1d4ed8",
    accessory: "badge"
  };
}
function humanizeStepSummary(type, cleanedText, stepToolNames, firstToolArgs, contextHint, wasCanceledRecord = false) {
  if (wasCanceledRecord) {
    return "Solicitud cancelada por el usuario";
  }
  if (/^(?:Created At|Completed At):/i.test(cleanedText) || /^(?:File Path:|Terminal ID:|The command exited with code)/i.test(cleanedText)) {
    const fileMatch = cleanedText.match(/File Path:\s*[`'"]?(?:devbox:\/\/|file:\/\/)?([^\s\r\n`'"]+)/i) || cleanedText.match(/(?:Created file|Updated file|changes were made.*to:)\s*[`'"]?(?:devbox:\/\/|file:\/\/)?([^\s\r\n`'"]+)/i);
    const rawFile = fileMatch?.[1]?.split("#")[0]?.replace(/\\/g, "/").replace(/^[`'"]+|[`'"]+$/g, "") ?? "";
    const fileParts = rawFile.split("/").filter(Boolean);
    const fn = fileParts[fileParts.length - 1] ?? "";
    if (/changes were made|Created file|Updated file/i.test(cleanedText)) {
      return fn ? `Cambios guardados en ${fn}` : "Cambios guardados correctamente";
    }
    if (/File Path:/i.test(cleanedText)) {
      return fn ? `Revis\xF3 el contenido de ${fn}` : "Revis\xF3 archivo del proyecto";
    }
    if (/exited with code 0/i.test(cleanedText)) {
      return "Verificaci\xF3n en el sistema completada sin errores";
    }
    if (/exited with code [1-9]/i.test(cleanedText)) {
      return "La prueba o comando report\xF3 un error para revisar";
    }
    if (/Plan mode is off/i.test(cleanedText)) {
      return "Plan aprobado \xB7 iniciando ejecuci\xF3n";
    }
    const stripped = cleanMarkdownForHumans(
      cleanedText.replace(/Created At:\s*\S+/gi, "").replace(/Completed At:\s*\S+/gi, "").replace(/Terminal ID:\s*\S+/gi, "").replace(/Total Lines:\s*\d+/gi, "").replace(/Total Bytes:\s*\d+/gi, "").replace(/Showing lines \d+ to \d+/gi, "").replace(/The following code has been modified[\s\S]*/i, "")
    );
    return stripped ? truncateText(stripped, 140) : "Revisi\xF3n interna completada";
  }
  if (stepToolNames.length > 0 && !cleanedText) {
    return formatToolActionSpanish(stepToolNames[0], firstToolArgs, contextHint);
  }
  const humanized = cleanMarkdownForHumans(cleanedText);
  return humanized ? truncateText(humanized, 140) : type;
}
function extractWorkspaceLabel(pathOrText) {
  if (!pathOrText) return null;
  const raw = String(pathOrText).trim();
  if (!raw) return null;
  const withoutUrls = raw.replace(/https?:\/\/[^\s"'`<>|\r\n]+/gi, " ").trim();
  if (!withoutUrls) return null;
  const winOrPosix = withoutUrls.match(
    /(?:(?:file|devbox):\/\/\/|[A-Za-z]:[\\/]|\/(?:home|Users|mnt|workspace|repos?|projects?|opt)\/)[^\s"'`<>|\r\n]+/i
  );
  let candidate = "";
  if (winOrPosix) {
    candidate = winOrPosix[0];
  } else if (!/\s/.test(withoutUrls) && !/^[a-z][a-z0-9+.-]*:\/\//i.test(withoutUrls) && /[\\/]/.test(withoutUrls)) {
    candidate = withoutUrls;
  } else {
    return null;
  }
  candidate = candidate.replace(/^(?:file|devbox):\/\//i, "").replace(/\\/g, "/");
  const segments = candidate.split("/").filter(Boolean);
  for (let i = segments.length - 1; i >= 0; i--) {
    const seg = segments[i].replace(/[,.;:]+$/, "");
    if (!seg || seg.length < 2) continue;
    if (/^[A-Za-z]:$/.test(seg)) continue;
    if (seg.includes(":") || /\s/.test(seg)) continue;
    if (/^task-\d+$/i.test(seg)) continue;
    if (/^[0-9a-f]{8}-[0-9a-f-]{12,}$/i.test(seg)) continue;
    if (seg.includes(".") && i === segments.length - 1) continue;
    if (GENERIC_WORKSPACE_NAMES.has(seg.toLowerCase())) continue;
    return truncateText(seg, 24);
  }
  return null;
}
function computeContextHealth(stepsCount, fileSizeBytes, turnTimeline, totalTurnDurationMs) {
  const fileSizeKb = Math.max(1, Math.round(fileSizeBytes / 1024));
  const phasesCount = turnTimeline && turnTimeline.length > 0 ? turnTimeline.length : 1;
  const avgStepMs = totalTurnDurationMs && totalTurnDurationMs > 0 ? Math.round(totalTurnDurationMs / phasesCount) : 1200;
  let level = "green";
  let label = "Conversaci\xF3n liviana y \xE1gil";
  let recommendation = "Buen margen de memoria. Puedes seguir trabajando con rapidez en este chat.";
  if (stepsCount > 75 || fileSizeKb > 450) {
    level = "orange";
    label = "Conversaci\xF3n extensa";
    recommendation = "Ya acumul\xF3 bastantes pasos; conviene abrir un chat nuevo pronto para mantener respuestas r\xE1pidas.";
  } else if (stepsCount >= 35 || fileSizeKb >= 180) {
    level = "yellow";
    label = "Conversaci\xF3n intermedia";
    recommendation = "Ritmo estable. A\xFAn hay espacio c\xF3modo antes de cambiar a una conversaci\xF3n nueva.";
  }
  return {
    level,
    stepsCount,
    fileSizeKb,
    avgStepMs,
    label,
    recommendation
  };
}
function parseTranscriptContent(rawText, meta, nowMs = Date.now()) {
  const sanitized = rawText.replace(/\u0000/g, "");
  const lines = sanitized.split(/\r?\n/);
  let title = "";
  let latestSummary = "";
  let lastUserPromptClean = "";
  let activeTool = null;
  let lastToolActionHuman = null;
  let currentAction = "Tomando caf\xE9 \xB7 listo para ayudarte";
  let lastStatusRaw = "DONE";
  let errorMessage = null;
  let wasCanceled = false;
  let hasHumanTurn = false;
  let lastCreatedAt = new Date(meta.mtimeMs).toISOString();
  let lastPlannerHadToolCalls = false;
  let lastPlannerHadFinalText = false;
  let lastFinalReplyText = "";
  let waitingOnSubagents = false;
  let currentTurnSubagentStart = 0;
  let turnStartStepIndex = 0;
  let isSwarmTurn = false;
  let workspaceLabel = null;
  const recentTools = [];
  const currentTurnTools = [];
  const definedSubagents = /* @__PURE__ */ new Set();
  const invokedSubagents = [];
  const completedSubagentIds = /* @__PURE__ */ new Set();
  const activeSwarmWorkers = /* @__PURE__ */ new Map();
  let swarmRosterMaterializedInTurn = false;
  const scheduledTasks = [];
  const steps = [];
  const contentParts = [];
  const currentTurnParts = [];
  const upsertSwarmSubagentInCurrentTurn = (workerName, briefText, zone) => {
    const swarmConvId = `swarm-${shortConvKey(meta.conversationId)}-${workerName.toLowerCase()}`;
    completedSubagentIds.delete(swarmConvId.toLowerCase());
    const promptSnippet = truncateText(
      cleanMarkdownForHumans(briefText) || `Misi\xF3n Swarm (${workerName})`,
      110
    );
    for (let k = currentTurnSubagentStart; k < invokedSubagents.length; k++) {
      if (invokedSubagents[k].conversationId?.toLowerCase() === swarmConvId.toLowerCase()) {
        invokedSubagents[k].promptSnippet = promptSnippet;
        invokedSubagents[k].zone = zone;
        invokedSubagents[k].status = "working";
        return;
      }
    }
    invokedSubagents.push({
      conversationId: swarmConvId,
      typeName: "swarm-worker",
      role: workerName,
      promptSnippet,
      zone,
      status: "working"
    });
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    let record;
    try {
      record = JSON.parse(line);
    } catch {
      continue;
    }
    const type = String(record.type ?? "GENERIC").toUpperCase();
    const source = String(record.source ?? "SYSTEM").toUpperCase();
    const status = String(record.status ?? "DONE").toUpperCase();
    const createdAt = typeof record.created_at === "string" ? record.created_at : lastCreatedAt;
    lastCreatedAt = createdAt;
    lastStatusRaw = status;
    const text = contentToString(record.content);
    const recordError = extractFieldString(record.error);
    const errorMessageField = extractFieldString(record.error_message);
    const messageField = extractFieldString(record.message);
    const statusMessageField = extractFieldString(record.status_message);
    const detailsField = extractFieldString(record.details);
    const terminationReason = extractFieldString(record.termination_reason);
    const stopReason = extractFieldString(record.stop_reason);
    const finishReason = extractFieldString(record.finish_reason);
    const reasonCombined = [terminationReason, stopReason, finishReason].filter(Boolean).join(" ");
    const textAndErrorCombined = [
      text,
      recordError,
      errorMessageField,
      messageField,
      statusMessageField,
      detailsField
    ].filter(Boolean).join(" ");
    const cleaned = type === "USER_INPUT" ? stripEnvelopeTags(text) : text.trim() || [recordError, errorMessageField, messageField, statusMessageField, detailsField].filter(Boolean).join(" ").trim();
    const isCancelStatusOrType = status === "CANCELLED" || status === "CANCELED" || status === "ABORTED" || status === "INTERRUPTED" || status === "STOPPED" || status === "STEP_STATUS_CANCELED" || status === "STEP_STATUS_CANCELLED" || /(?:CANCEL|ABORT|INTERRUPT)/i.test(type);
    const isUserTurnStart = type === "USER_INPUT" || source === "USER_EXPLICIT" && type === "GENERIC" && !isCancelStatusOrType;
    if (isUserTurnStart) {
      turnStartStepIndex = steps.length;
      wasCanceled = false;
      errorMessage = null;
      lastPlannerHadFinalText = false;
      lastPlannerHadToolCalls = false;
      lastFinalReplyText = "";
      waitingOnSubagents = false;
      activeTool = null;
      lastToolActionHuman = null;
      currentTurnSubagentStart = invokedSubagents.length;
      swarmRosterMaterializedInTurn = false;
      currentTurnParts.length = 0;
      currentTurnTools.length = 0;
      isSwarmTurn = /(?:^|\s)\/swarm\b/i.test(cleaned);
      if (isSwarmTurn && activeSwarmWorkers.size > 0) {
        for (const worker of activeSwarmWorkers.values()) {
          upsertSwarmSubagentInCurrentTurn(worker.name, worker.brief, worker.zone);
        }
        swarmRosterMaterializedInTurn = true;
      }
      if (cleaned) {
        hasHumanTurn = true;
        const cleanHumanPrompt = cleanMarkdownForHumans(cleaned);
        lastUserPromptClean = cleanHumanPrompt;
        if (!title) title = truncateText(cleanHumanPrompt, 72);
        contentParts.push(cleaned.slice(0, 240));
        currentTurnParts.push(cleaned.slice(0, 320));
        const promptWorkspace = extractWorkspaceLabel(cleaned);
        if (promptWorkspace) workspaceLabel = promptWorkspace;
      }
    } else if (cleaned && contentParts.length < 8) {
      contentParts.push(cleaned.slice(0, 180));
    }
    const recordCanceled = type !== "USER_INPUT" && !isUserTurnStart && (isCancelStatusOrType || /cancell?ed|abort|interrupt|stopped_by_user|user_stop|step_status_cancell?ed/i.test(reasonCombined) || !/^(VIEW_FILE|READ_FILE|GREP)$/i.test(type) && /user[_\s-]*cancell?ed(?:\s+agent\s+execution)?|cancell?ed\s+agent\s+execution|agent\s+execution\s+(?:was\s+)?cancell?ed|execution\s+(?:was\s+)?(?:cancell?ed|aborted|interrupted)|cancell?ed\s+by\s+user|request\s+aborted|context\s+cancell?ed|code\s*=\s*cancell?ed|operation\s+was\s+aborted|aborterror|the\s+user\s+aborted|step_status_cancell?ed/i.test(
      textAndErrorCombined
    ));
    if (type === "SYSTEM_MESSAGE" && /sender=([0-9a-f-]{16,64})/i.test(text)) {
      const m = text.match(/sender=([0-9a-f-]{16,64})/i);
      if (m) completedSubagentIds.add(m[1].toLowerCase());
    }
    const toolCalls = Array.isArray(record.tool_calls) ? record.tool_calls : [];
    const stepToolNames = [];
    let firstToolArgs;
    for (const tc of toolCalls) {
      if (!tc?.name) continue;
      const tcLower = tc.name.toLowerCase();
      if (!recordCanceled) {
        wasCanceled = false;
      }
      if (!firstToolArgs && tc.args) {
        firstToolArgs = tc.args;
      }
      if (tc.args) {
        const pathCandidate = typeof tc.args.Cwd === "string" && tc.args.Cwd || typeof tc.args.cwd === "string" && tc.args.cwd || typeof tc.args.TargetFile === "string" && tc.args.TargetFile || typeof tc.args.AbsolutePath === "string" && tc.args.AbsolutePath || typeof tc.args.SearchPath === "string" && tc.args.SearchPath || typeof tc.args.path === "string" && tc.args.path || "";
        if (pathCandidate) {
          const detectedWs = extractWorkspaceLabel(pathCandidate);
          if (detectedWs) workspaceLabel = detectedWs;
        }
        if (currentTurnParts.length < 6) {
          const cmdOrPath = typeof tc.args.CommandLine === "string" && tc.args.CommandLine || typeof tc.args.command === "string" && tc.args.command || pathCandidate;
          if (cmdOrPath) {
            currentTurnParts.push(cmdOrPath.slice(0, 140));
          }
        }
      }
      stepToolNames.push(tc.name);
      recentTools.push(tc.name);
      currentTurnTools.push(tc.name);
      activeTool = tc.name;
      currentAction = formatToolActionSpanish(tc.name, tc.args, lastUserPromptClean);
      lastToolActionHuman = currentAction;
      if (SWARM_TOOL_NAMES.has(tcLower)) {
        isSwarmTurn = true;
        if (!swarmRosterMaterializedInTurn && activeSwarmWorkers.size > 0) {
          for (const worker of activeSwarmWorkers.values()) {
            upsertSwarmSubagentInCurrentTurn(worker.name, worker.brief, worker.zone);
          }
          swarmRosterMaterializedInTurn = true;
        }
      }
      if (tcLower === "swarm_wait") {
        waitingOnSubagents = true;
      }
      if (tcLower === "swarm" && tc.args) {
        const action = String(tc.args.action ?? "").toLowerCase();
        if (action === "add") {
          waitingOnSubagents = true;
          swarmRosterMaterializedInTurn = true;
          const rawName = String(tc.args.name ?? "swarm").trim() || "swarm";
          const brief = String(tc.args.brief ?? "").trim();
          const tasks = Array.isArray(tc.args.tasks) ? tc.args.tasks.map((x) => String(x ?? "").trim()).filter(Boolean) : [];
          const n = typeof tc.args.n === "number" && Number.isFinite(tc.args.n) && tc.args.n > 1 ? Math.min(20, Math.floor(tc.args.n)) : 1;
          const entries = [];
          if (tasks.length > 0) {
            for (let idx = 0; idx < tasks.length; idx++) {
              const wName = tasks.length > 1 || n > 1 ? `${rawName}-${idx + 1}` : rawName;
              const wBrief = brief ? `${tasks[idx]} \xB7 ${brief}` : tasks[idx];
              entries.push({ wName, wBrief });
            }
          } else if (n > 1) {
            for (let k = 1; k <= n; k++) {
              entries.push({ wName: `${rawName}-${k}`, wBrief: brief });
            }
          } else {
            entries.push({ wName: rawName, wBrief: brief });
          }
          for (const { wName, wBrief } of entries) {
            const classified = classifyAgentZone({
              typeName: wName,
              role: wName,
              contentSample: `${wName} ${wBrief}`.slice(0, 280)
            });
            activeSwarmWorkers.set(wName.toLowerCase(), {
              name: wName,
              brief: wBrief,
              zone: classified.zone
            });
            upsertSwarmSubagentInCurrentTurn(wName, wBrief, classified.zone);
          }
        } else if (action === "kill") {
          const killName = String(tc.args.name ?? "").trim().toLowerCase();
          if (killName) {
            activeSwarmWorkers.delete(killName);
            completedSubagentIds.add(`swarm-${shortConvKey(meta.conversationId)}-${killName}`.toLowerCase());
          }
        }
      }
      if (tcLower === "manage_subagents" && tc.args) {
        const subAct = String(tc.args.Action ?? "").toLowerCase();
        if (subAct === "kill_all") {
          for (let k = currentTurnSubagentStart; k < invokedSubagents.length; k++) {
            const cid = invokedSubagents[k].conversationId;
            if (cid) completedSubagentIds.add(cid.toLowerCase());
          }
        } else if (subAct === "kill" && Array.isArray(tc.args.ConversationIds)) {
          for (const cid of tc.args.ConversationIds) {
            if (typeof cid === "string" && cid.trim()) {
              completedSubagentIds.add(cid.trim().toLowerCase());
            }
          }
        }
      }
      if (tc.name === "define_subagent" && tc.args && typeof tc.args.name === "string") {
        definedSubagents.add(tc.args.name);
      }
      if (tc.name === "schedule" && tc.args) {
        const rawCron = typeof tc.args.CronExpression === "string" ? tc.args.CronExpression.trim() : "";
        const cleanedCron = rawCron.replace(/^CRON_TZ=\S+\s+/i, "").trim();
        const cronParts = cleanedCron ? cleanedCron.split(/\s+/) : [];
        const promptText = String(tc.args.Prompt ?? "Tarea programada").trim();
        if (rawCron && cronParts.length === 5 && promptText && !INTERNAL_TIMER_RE.test(promptText)) {
          scheduledTasks.push({ prompt: promptText, cron: rawCron, createdAt });
        }
      }
      if (tc.name === "invoke_subagent" && tc.args && Array.isArray(tc.args.Subagents)) {
        waitingOnSubagents = true;
        for (const sub of tc.args.Subagents) {
          if (!sub || typeof sub !== "object") continue;
          const subObj = sub;
          const typeName = String(subObj.TypeName ?? "self");
          const role = String(subObj.Role ?? typeName);
          const prompt = String(subObj.Prompt ?? "");
          const classified = classifyAgentZone({
            typeName,
            role,
            contentSample: prompt.slice(0, 240)
          });
          invokedSubagents.push({
            typeName,
            role,
            promptSnippet: truncateText(cleanMarkdownForHumans(prompt), 110),
            zone: classified.zone,
            status: "working"
          });
        }
      }
    }
    if (cleaned && invokedSubagents.length > 0 && /conversationId/i.test(cleaned)) {
      const idMatches = cleaned.match(/"conversationId"\s*:\s*"([^"]+)"/gi);
      if (idMatches) {
        const unassignedIndices = [];
        for (let k = 0; k < invokedSubagents.length; k++) {
          if (invokedSubagents[k].typeName !== "swarm-worker" && !invokedSubagents[k].conversationId) {
            unassignedIndices.push(k);
          }
        }
        const sliceStart = Math.max(0, unassignedIndices.length - idMatches.length);
        for (let mIdx = 0; mIdx < idMatches.length && sliceStart + mIdx < unassignedIndices.length; mIdx++) {
          const val = idMatches[mIdx].replace(/"conversationId"\s*:\s*"/i, "").replace(/"$/, "");
          if (val) {
            invokedSubagents[unassignedIndices[sliceStart + mIdx]].conversationId = val;
          }
        }
      }
    }
    const extractedErr = recordError || errorMessageField || statusMessageField || detailsField;
    let isStepError = false;
    if (recordCanceled) {
      wasCanceled = true;
      errorMessage = null;
      isStepError = false;
    } else {
      isStepError = !wasCanceled && (type === "ERROR_MESSAGE" || status === "ERROR" || status === "FAILED" || Boolean(recordError) || Boolean(errorMessageField) || type === "RUN_COMMAND" && /exited with code [1-9]/i.test(cleaned));
      if (isStepError) {
        errorMessage = truncateText(
          cleanMarkdownForHumans(extractedErr || cleaned) || `Problema en paso ${record.step_index ?? steps.length}`,
          140
        );
      } else if (status === "RUNNING" || type === "PLANNER_RESPONSE" && cleaned) {
        errorMessage = null;
      }
    }
    if (type === "PLANNER_RESPONSE") {
      lastPlannerHadToolCalls = toolCalls.length > 0;
      lastPlannerHadFinalText = toolCalls.length === 0 && Boolean(text.trim()) && !recordCanceled && !isStepError;
      lastFinalReplyText = lastPlannerHadFinalText ? stripEnvelopeTags(text) : "";
      if (text.trim() && !recordCanceled && !isStepError) {
        latestSummary = truncateText(cleanMarkdownForHumans(text.trim()), 190);
        const currentTurnSubs = invokedSubagents.slice(currentTurnSubagentStart);
        const allCurrentSubsDone = currentTurnSubs.every(
          (s) => s.conversationId && completedSubagentIds.has(s.conversationId.toLowerCase()) || s.typeName === "swarm-worker"
        );
        if (toolCalls.length === 0 && allCurrentSubsDone) {
          waitingOnSubagents = false;
        }
      }
    }
    steps.push({
      stepIndex: typeof record.step_index === "number" ? record.step_index : steps.length,
      type,
      source,
      status,
      createdAt,
      summary: humanizeStepSummary(type, cleaned, stepToolNames, firstToolArgs, lastUserPromptClean, recordCanceled),
      toolNames: stepToolNames,
      isError: isStepError
    });
  }
  const ageMs = Math.max(0, nowMs - meta.mtimeMs);
  const lastStep = steps[steps.length - 1];
  const turnDeliveredFinalReply = Boolean(lastStep) && lastStep.type === "PLANNER_RESPONSE" && lastStep.status === "DONE" && !lastPlannerHadToolCalls && lastPlannerHadFinalText && !waitingOnSubagents;
  const isBareUserInputTail = lastStep?.type === "USER_INPUT" && !waitingOnSubagents && lastStatusRaw !== "RUNNING";
  const inFlightRecencyCapMs = isBareUserInputTail ? BARE_USER_INPUT_RECENCY_MS : ACTIVE_RECENCY_MS;
  const turnStillInFlight = !wasCanceled && !turnDeliveredFinalReply && Boolean(lastStep) && (lastStatusRaw === "RUNNING" || lastStep.status === "RUNNING" || ageMs < inFlightRecencyCapMs && !lastStep.isError);
  for (let idx = 0; idx < invokedSubagents.length; idx++) {
    const sub = invokedSubagents[idx];
    const inCurrentTurn = idx >= currentTurnSubagentStart;
    const isCompleted = Boolean(sub.conversationId && completedSubagentIds.has(sub.conversationId.toLowerCase()));
    if (!inCurrentTurn) {
      sub.status = "idle";
    } else if (wasCanceled) {
      sub.status = ageMs < CANCELED_DISPLAY_TTL_MS ? "canceled" : "idle";
    } else if (isCompleted || turnDeliveredFinalReply || Boolean(lastStep?.isError) || !turnStillInFlight && ageMs > SUBAGENT_TEMP_TTL_MS) {
      sub.status = "idle";
    } else if (turnStillInFlight || !turnDeliveredFinalReply && waitingOnSubagents) {
      sub.status = "working";
    } else {
      sub.status = "idle";
    }
  }
  const anySubagentStillWorking = invokedSubagents.some((s) => s.status === "working");
  const currentTurnSample = currentTurnParts.join(" ").slice(0, 600);
  const currentTurnToolsSlice = currentTurnTools.slice(-10);
  const zoneForAction = classifyAgentZone({
    title,
    activeTool,
    recentTools,
    contentSample: contentParts.join(" ").slice(0, 400),
    currentTurnText: currentTurnSample,
    currentTurnTools: currentTurnToolsSlice
  }).zone;
  let computedStatus = "idle";
  let turnState = "idle";
  if (wasCanceled) {
    if (ageMs < CANCELED_DISPLAY_TTL_MS) {
      computedStatus = "canceled";
      turnState = "canceled";
      currentAction = "\u{1F4A5} Solicitud cancelada";
    } else {
      computedStatus = "idle";
      turnState = "idle";
      currentAction = "En pausa \xB7 \xFAltima consulta cancelada";
    }
  } else if (errorMessage && lastStep?.isError) {
    computedStatus = "error";
    turnState = "error";
    currentAction = `Alerta: ${truncateText(errorMessage, 48)}`;
  } else if (lastStatusRaw === "RUNNING" || lastStep?.status === "RUNNING") {
    computedStatus = "working";
    turnState = lastStep?.type === "PLANNER_RESPONSE" && waitingOnSubagents ? "waiting_subagents" : "tool";
  } else if (anySubagentStillWorking && ageMs < SUBAGENT_TEMP_TTL_MS) {
    computedStatus = "working";
    turnState = "waiting_subagents";
    currentAction = lastToolActionHuman ? lastToolActionHuman : "Esperando reporte del equipo...";
  } else if (turnStillInFlight) {
    computedStatus = "working";
    turnState = "thinking";
    currentAction = buildHumanThinkingAction(lastUserPromptClean, zoneForAction, lastToolActionHuman);
  } else {
    computedStatus = "idle";
    turnState = "idle";
    currentAction = isBareUserInputTail && !turnDeliveredFinalReply ? "En pausa \xB7 sin respuesta registrada" : buildHumanIdleAction(lastToolActionHuman);
  }
  const isConfirmationTool = activeTool === "ask_question" || activeTool === "exit_plan_mode";
  const isWaitingStatus = /^(WAITING|WAITING_FOR_USER|WAITING_FOR_INPUT|PENDING_APPROVAL)$/.test(lastStatusRaw);
  const finalReplyEndsWithQuestion = turnDeliveredFinalReply && ageMs < 45e3 && lastFinalReplyText.endsWith("?");
  const awaitingConfirmation = !wasCanceled && !(errorMessage && lastStep?.isError) && (isConfirmationTool && !turnDeliveredFinalReply || isWaitingStatus || finalReplyEndsWithQuestion);
  const lastTurnSteps = steps.slice(turnStartStepIndex);
  const fallbackWorkspace = workspaceLabel || extractWorkspaceLabel(currentTurnSample) || extractWorkspaceLabel(contentParts.join(" ")) || extractWorkspaceLabel(meta.transcriptPath);
  return {
    conversationId: meta.conversationId,
    sourceApp: meta.conversationId ? meta.sourceApp : "antigravity",
    transcriptPath: meta.transcriptPath,
    mtimeMs: meta.mtimeMs,
    fileSize: meta.fileSize,
    title: title || `Sesi\xF3n ${meta.conversationId.slice(0, 8)}`,
    summary: latestSummary || title || "Conversaci\xF3n detectada en brain local.",
    status: computedStatus,
    turnState,
    turnDeliveredFinalReply,
    activeTool,
    currentAction,
    recentTools: recentTools.slice(-10),
    definedSubagents: Array.from(definedSubagents),
    invokedSubagents,
    scheduledTasks,
    errorMessage,
    stepsCount: steps.length,
    steps: steps.slice(-25),
    lastTurnSteps,
    hasHumanTurn,
    lastUpdatedAt: lastCreatedAt,
    contentSample: contentParts.join(" ").slice(0, 600),
    lastUserPrompt: lastUserPromptClean,
    currentTurnSample,
    currentTurnTools: currentTurnToolsSlice,
    awaitingConfirmation,
    thinkingSinceMs: null,
    isSwarm: isSwarmTurn,
    workspaceLabel: fallbackWorkspace
  };
}
var BrainWatcher = class {
  dataDir;
  cache = /* @__PURE__ */ new Map();
  dirScanCache = /* @__PURE__ */ new Map();
  siblingTailCache = /* @__PURE__ */ new Map();
  customAgentDefsCache = null;
  sidecarAutomationsCache = null;
  wslHomesCache = null;
  lastGoodHookSessions = [];
  hookFileCache = /* @__PURE__ */ new Map();
  thinkingStartByConv = /* @__PURE__ */ new Map();
  watchers = [];
  watchedPaths = /* @__PURE__ */ new Set();
  lastParsed = [];
  constructor(dataDir2) {
    this.dataDir = dataDir2;
  }
  getWslWindowsHomes() {
    if (process.platform !== "linux") return [];
    const nowMs = Date.now();
    if (this.wslHomesCache && nowMs - this.wslHomesCache.scannedAtMs < WSL_HOMES_CACHE_TTL_MS) {
      return this.wslHomesCache.homes;
    }
    if (!fs.existsSync("/mnt/c/Users")) {
      this.wslHomesCache = { scannedAtMs: nowMs, homes: [] };
      return [];
    }
    const skip = /* @__PURE__ */ new Set(["Public", "Default", "Default User", "All Users"]);
    try {
      const homes = fs.readdirSync("/mnt/c/Users", { withFileTypes: true }).filter((e) => e.isDirectory() && !skip.has(e.name) && !e.name.startsWith(".")).map((e) => path.join("/mnt/c/Users", e.name)).filter((homeDir) => fs.existsSync(path.join(homeDir, ".gemini")));
      this.wslHomesCache = { scannedAtMs: nowMs, homes };
      return homes;
    } catch {
      return [];
    }
  }
  getCandidateBrainDirs(preferences2) {
    const dirs = [];
    const customDir = preferences2.customBrainDir?.trim() || process.env.BRAIN_DIR?.trim();
    if (customDir) {
      dirs.push({
        label: "Custom Brain Dir",
        sourceApp: "antigravity",
        dirPath: customDir
      });
      return dirs;
    }
    const homes = [os.homedir(), ...this.getWslWindowsHomes()];
    for (const home of homes) {
      const suffix = home.startsWith("/mnt/c/") ? " (Windows via WSL)" : "";
      dirs.push({
        label: `Antigravity App${suffix}`,
        sourceApp: "antigravity",
        dirPath: path.join(home, ".gemini", "antigravity", "brain")
      });
      if (preferences2.watchAllApps) {
        dirs.push(
          {
            label: `Antigravity IDE${suffix}`,
            sourceApp: "antigravity-ide",
            dirPath: path.join(home, ".gemini", "antigravity-ide", "brain")
          },
          {
            label: `Antigravity CLI${suffix}`,
            sourceApp: "antigravity-cli",
            dirPath: path.join(home, ".gemini", "antigravity-cli", "brain")
          },
          {
            label: `Antigravity Remote${suffix}`,
            sourceApp: "antigravity",
            dirPath: path.join(home, ".gemini", "jetski", "brain")
          }
        );
      }
    }
    return dirs;
  }
  readHookTelemetrySessions(nowMs = Date.now()) {
    const homes = [os.homedir(), ...this.getWslWindowsHomes()];
    const byConv = /* @__PURE__ */ new Map();
    const normalizeSession = (sess) => {
      const age = nowMs - (sess.updatedAtMs || 0);
      let effectiveStatus = sess.status;
      let effectiveTurnActive = Boolean(sess.turnActive);
      if (effectiveStatus === "canceled" && nowMs - (sess.canceledAtMs || sess.updatedAtMs || 0) > CANCELED_DISPLAY_TTL_MS) {
        effectiveStatus = "idle";
        effectiveTurnActive = false;
      } else if (effectiveStatus === "working" && age > HOOK_WORKING_STALE_MS) {
        effectiveStatus = "idle";
        effectiveTurnActive = false;
      }
      return {
        ...sess,
        status: effectiveStatus,
        turnActive: effectiveTurnActive,
        isSwarm: Boolean(sess.isSwarm ?? sess.isSwarmTurn)
      };
    };
    for (const home of homes) {
      const file = path.join(home, ".gemini", "ai-office-telemetry", "live-sessions.json");
      if (!fs.existsSync(file)) {
        this.hookFileCache.delete(file);
        continue;
      }
      let rawSessions = null;
      const text = readTextResilient(file);
      if (text !== null) {
        const trimmed = text.trim();
        if (trimmed.length > 0) {
          try {
            const parsed = JSON.parse(trimmed);
            if (parsed && typeof parsed === "object" && parsed.sessions && typeof parsed.sessions === "object") {
              const list = Object.values(parsed.sessions).filter(
                (s) => Boolean(s?.conversationId)
              );
              if (list.length > 0) {
                rawSessions = list;
                this.hookFileCache.set(file, {
                  sessions: list.map((s) => ({ ...s })),
                  cachedAtMs: nowMs
                });
              } else {
                const cachedFile = this.hookFileCache.get(file);
                if (cachedFile && cachedFile.sessions.length > 0 && nowMs - cachedFile.cachedAtMs <= HOOK_CACHE_FALLBACK_TTL_MS) {
                  rawSessions = cachedFile.sessions;
                } else {
                  this.hookFileCache.delete(file);
                  rawSessions = [];
                }
              }
            }
          } catch {
          }
        }
      }
      if (rawSessions === null) {
        const cachedFile = this.hookFileCache.get(file);
        if (cachedFile && nowMs - cachedFile.cachedAtMs <= HOOK_CACHE_FALLBACK_TTL_MS) {
          rawSessions = cachedFile.sessions;
        } else {
          continue;
        }
      }
      for (const sess of rawSessions) {
        const normalized = normalizeSession(sess);
        const prev = byConv.get(sess.conversationId);
        if (!prev || (sess.updatedAtMs || 0) > (prev.updatedAtMs || 0)) {
          byConv.set(sess.conversationId, normalized);
        }
      }
    }
    const resolved = Array.from(byConv.values());
    if (resolved.length > 0) {
      this.lastGoodHookSessions = resolved.map((s) => ({ ...s }));
    } else if (this.hookFileCache.size === 0) {
      this.lastGoodHookSessions = [];
    }
    return resolved;
  }
  getCandidateSidecarDirs(preferences2, overrideDataDir) {
    const customSidecarsDir = process.env.SIDECARS_DIR?.trim() ?? "";
    if (customSidecarsDir) {
      return [customSidecarsDir];
    }
    const effectiveDataDir = overrideDataDir || this.dataDir || process.env.PLUGIN_DATA?.trim() || "";
    const homes = [os.homedir(), ...this.getWslWindowsHomes()];
    return [
      effectiveDataDir ? path.join(effectiveDataDir, "sidecars") : "",
      ...homes.map((h) => path.join(h, ".gemini", "config", "sidecars")),
      ...preferences2.customBrainDir ? [path.resolve(preferences2.customBrainDir, "..", "sidecars")] : []
    ].filter(Boolean);
  }
  loadAutomationOverrides(overrideDataDir) {
    const dir = overrideDataDir || this.dataDir || process.env.PLUGIN_DATA?.trim() || "";
    if (!dir) return {};
    const filePath = path.join(dir, "automation-overrides.json");
    try {
      if (fs.existsSync(filePath)) {
        const raw = JSON.parse(fs.readFileSync(filePath, "utf8"));
        const out = {};
        if (raw && typeof raw === "object") {
          for (const [k, v] of Object.entries(raw)) {
            if (typeof v === "boolean") out[k] = v;
          }
        }
        return out;
      }
    } catch {
    }
    return {};
  }
  loadDismissedAutomations(overrideDataDir) {
    const dir = overrideDataDir || this.dataDir || process.env.PLUGIN_DATA?.trim() || "";
    if (!dir) return /* @__PURE__ */ new Set();
    const filePath = path.join(dir, "automation-dismissed.json");
    try {
      if (fs.existsSync(filePath)) {
        const raw = JSON.parse(fs.readFileSync(filePath, "utf8"));
        if (Array.isArray(raw)) {
          return new Set(raw.filter((v) => typeof v === "string" && v.length > 0));
        }
      }
    } catch {
    }
    return /* @__PURE__ */ new Set();
  }
  createAutomation(input, dataDir2, preferences2) {
    const rawName = input.name.trim() || "Automatizaci\xF3n";
    const cron = input.cron.trim() || "0 8 * * *";
    const prompt = input.prompt.trim() || rawName;
    const slugBase = rawName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 28) || "auto";
    const id = `${slugBase}-${Date.now().toString(36).slice(-4)}`;
    const customSidecarsDir = process.env.SIDECARS_DIR?.trim() || "";
    const preferredRoot = customSidecarsDir || path.join(os.homedir(), ".gemini", "config", "sidecars");
    const fallbackRoot = path.join(dataDir2, "sidecars");
    const sidecarPayload = {
      id,
      displayName: rawName,
      name: rawName,
      schedule: cron,
      cron,
      prompt,
      enabled: true,
      paused: false,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    try {
      const targetDir = path.join(preferredRoot, id);
      fs.mkdirSync(targetDir, { recursive: true });
      fs.writeFileSync(path.join(targetDir, "sidecar.json"), JSON.stringify(sidecarPayload, null, 2), "utf8");
    } catch {
      const targetDir = path.join(fallbackRoot, id);
      fs.mkdirSync(targetDir, { recursive: true });
      fs.writeFileSync(path.join(targetDir, "sidecar.json"), JSON.stringify(sidecarPayload, null, 2), "utf8");
    }
    this.sidecarAutomationsCache = null;
    return {
      id,
      name: rawName,
      prompt,
      cron,
      scheduleLabel: formatCronSchedule(cron),
      paused: false,
      source: "sidecar",
      lastRunAt: null
    };
  }
  toggleAutomation(id, paused, dataDir2, preferences2) {
    let updatedFile = false;
    const dirs = this.getCandidateSidecarDirs(preferences2, dataDir2);
    for (const root of dirs) {
      const jsonPath = path.join(root, id, "sidecar.json");
      if (!fs.existsSync(jsonPath)) continue;
      try {
        const raw = readTextResilient(jsonPath);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        parsed.enabled = !paused;
        parsed.paused = paused;
        fs.writeFileSync(jsonPath, JSON.stringify(parsed, null, 2), "utf8");
        updatedFile = true;
      } catch {
      }
    }
    const effectiveDir = dataDir2 || this.dataDir || "";
    if (effectiveDir) {
      try {
        const overrides = this.loadAutomationOverrides(effectiveDir);
        overrides[id] = paused;
        fs.mkdirSync(effectiveDir, { recursive: true });
        fs.writeFileSync(path.join(effectiveDir, "automation-overrides.json"), JSON.stringify(overrides, null, 2), "utf8");
      } catch {
      }
    }
    this.sidecarAutomationsCache = null;
    return updatedFile || Boolean(effectiveDir);
  }
  deleteAutomation(id, dataDir2, preferences2) {
    const cleanId = id.trim();
    if (!cleanId || cleanId.includes("..") || cleanId.includes("/") || cleanId.includes("\\")) {
      return false;
    }
    let removedFile = false;
    const dirs = this.getCandidateSidecarDirs(preferences2, dataDir2);
    for (const root of dirs) {
      if (!fs.existsSync(root)) continue;
      const directDir = path.join(root, cleanId);
      const directJson = path.join(directDir, "sidecar.json");
      if (fs.existsSync(directJson)) {
        try {
          fs.rmSync(directDir, { recursive: true, force: true });
          removedFile = true;
          continue;
        } catch {
        }
      }
      try {
        const entries = fs.readdirSync(root, { withFileTypes: true });
        for (const entry of entries) {
          if (!entry.isDirectory()) continue;
          const entryDir = path.join(root, entry.name);
          const jsonPath = path.join(entryDir, "sidecar.json");
          if (!fs.existsSync(jsonPath)) continue;
          const raw = readTextResilient(jsonPath);
          if (!raw) continue;
          const parsed = JSON.parse(raw);
          if (String(parsed.id ?? entry.name) === cleanId) {
            fs.rmSync(entryDir, { recursive: true, force: true });
            removedFile = true;
          }
        }
      } catch {
      }
    }
    const effectiveDir = dataDir2 || this.dataDir || "";
    if (effectiveDir) {
      try {
        fs.mkdirSync(effectiveDir, { recursive: true });
        const overrides = this.loadAutomationOverrides(effectiveDir);
        if (cleanId in overrides) {
          delete overrides[cleanId];
          fs.writeFileSync(path.join(effectiveDir, "automation-overrides.json"), JSON.stringify(overrides, null, 2), "utf8");
        }
        if (!removedFile) {
          const dismissed = this.loadDismissedAutomations(effectiveDir);
          dismissed.add(cleanId);
          fs.writeFileSync(
            path.join(effectiveDir, "automation-dismissed.json"),
            JSON.stringify(Array.from(dismissed), null, 2),
            "utf8"
          );
        }
      } catch {
      }
    }
    this.sidecarAutomationsCache = null;
    return removedFile || Boolean(effectiveDir);
  }
  /**
   * Discovers real Antigravity scheduled automations (~/.gemini/config/sidecars/<id>/sidecar.json)
   * plus any active /schedule cron jobs from recent conversations.
   * Returns an empty array if the user has created 0 automations (zero clutter!).
   */
  discoverAutomations(preferences2, transcripts, nowMs = Date.now()) {
    const customSidecarsDir = process.env.SIDECARS_DIR?.trim() ?? "";
    const customBrainKey = preferences2.customBrainDir?.trim() ?? "";
    const sidecarCacheKey = `${customSidecarsDir}::${customBrainKey}::${this.dataDir ?? ""}`;
    const overrides = this.loadAutomationOverrides();
    const dismissed = this.loadDismissedAutomations();
    let sidecarItems;
    if (this.sidecarAutomationsCache && this.sidecarAutomationsCache.key === sidecarCacheKey && nowMs - this.sidecarAutomationsCache.scannedAtMs < SIDECARS_SCAN_CACHE_TTL_MS) {
      sidecarItems = this.sidecarAutomationsCache.items;
    } else {
      const candidateDirs = this.getCandidateSidecarDirs(preferences2);
      const seenSidecarIds = /* @__PURE__ */ new Set();
      sidecarItems = [];
      for (const sidecarsRoot of candidateDirs) {
        if (!fs.existsSync(sidecarsRoot)) continue;
        let entries;
        try {
          entries = fs.readdirSync(sidecarsRoot, { withFileTypes: true });
        } catch {
          continue;
        }
        for (const entry of entries) {
          if (!entry.isDirectory()) continue;
          const jsonPath = path.join(sidecarsRoot, entry.name, "sidecar.json");
          if (!fs.existsSync(jsonPath)) continue;
          try {
            const rawSidecar = readTextResilient(jsonPath);
            if (!rawSidecar) continue;
            const data = JSON.parse(rawSidecar);
            const id = String(data.id ?? entry.name);
            if (seenSidecarIds.has(id) || dismissed.has(id)) continue;
            const rawCron = String(
              data.schedule ?? data.cron ?? (typeof data.trigger === "object" && data.trigger !== null ? data.trigger.cron ?? "" : "")
            ).trim();
            const prompt = String(
              data.prompt ?? (typeof data.arguments === "object" && data.arguments !== null ? data.arguments.prompt ?? "" : "")
            ).trim();
            const name = String(data.displayName ?? data.name ?? entry.name).trim();
            const enabled = data.enabled !== void 0 ? Boolean(data.enabled) : data.paused !== void 0 ? !data.paused : true;
            const paused = overrides[id] !== void 0 ? overrides[id] : !enabled;
            const lastRunAt = typeof data.lastRunAt === "string" ? data.lastRunAt : null;
            if (!rawCron) continue;
            if (INTERNAL_TIMER_RE.test(`${id} ${name} ${prompt}`)) continue;
            seenSidecarIds.add(id);
            sidecarItems.push({
              id,
              name: name || entry.name,
              prompt: prompt || name || entry.name,
              cron: rawCron,
              scheduleLabel: formatCronSchedule(rawCron),
              paused,
              source: "sidecar",
              lastRunAt
            });
          } catch {
          }
        }
      }
      this.sidecarAutomationsCache = {
        key: sidecarCacheKey,
        scannedAtMs: nowMs,
        items: sidecarItems
      };
    }
    const seen = new Set(sidecarItems.map((item) => item.id));
    const results = sidecarItems.filter((item) => !dismissed.has(item.id)).map(
      (item) => overrides[item.id] !== void 0 ? { ...item, paused: overrides[item.id] } : item
    );
    for (const t of transcripts) {
      if (t.scheduledTasks.length === 0) continue;
      if (INTERNAL_TIMER_RE.test(`${t.title} ${t.summary} ${t.contentSample}`)) continue;
      if (t.status !== "working" && nowMs - t.mtimeMs > ACTIVE_RECENCY_MS) continue;
      for (let i = 0; i < t.scheduledTasks.length; i++) {
        const st = t.scheduledTasks[i];
        if (INTERNAL_TIMER_RE.test(st.prompt)) continue;
        const schedId = `sched-${t.conversationId.slice(0, 6)}-${i}`;
        if (seen.has(schedId) || dismissed.has(schedId)) continue;
        seen.add(schedId);
        results.push({
          id: schedId,
          name: truncateText(st.prompt, 26),
          prompt: st.prompt,
          cron: st.cron,
          scheduleLabel: formatCronSchedule(st.cron),
          paused: overrides[schedId] ?? false,
          source: "schedule",
          lastRunAt: st.createdAt
        });
      }
    }
    return results;
  }
  getHookTelemetryHealth(hookSessions, nowMs = Date.now()) {
    const homes = [os.homedir(), ...this.getWslWindowsHomes()];
    const hooksCandidates = [
      process.env.PLUGIN_ROOT ? path.join(process.env.PLUGIN_ROOT, "hooks.json") : "",
      path.resolve(process.cwd(), "hooks.json"),
      ...homes.map((h) => path.join(h, ".gemini", "config", "plugins", "ai-office", "hooks.json"))
    ].filter(Boolean);
    const hooksFileExists = hooksCandidates.some((p) => fs.existsSync(p));
    let maxUpdatedMs = 0;
    let activeHookSessions = 0;
    for (const sess of hookSessions) {
      if (sess.updatedAtMs && sess.updatedAtMs > maxUpdatedMs) {
        maxUpdatedMs = sess.updatedAtMs;
      }
      if (sess.status === "working" && sess.turnActive) {
        activeHookSessions++;
      }
    }
    for (const home of homes) {
      const telemetryFile = path.join(home, ".gemini", "ai-office-telemetry", "live-sessions.json");
      try {
        if (fs.existsSync(telemetryFile)) {
          const st = fs.statSync(telemetryFile);
          if (st.mtimeMs > maxUpdatedMs) maxUpdatedMs = st.mtimeMs;
        }
      } catch {
      }
    }
    return {
      hooksFileExists,
      lastHookEventAt: maxUpdatedMs > 0 ? new Date(maxUpdatedMs).toISOString() : null,
      lastHookAgeSec: maxUpdatedMs > 0 ? Math.max(0, Math.round((nowMs - maxUpdatedMs) / 1e3)) : null,
      activeHookSessions
    };
  }
  discoverCustomAgentDefinitions() {
    const nowMs = Date.now();
    const cacheKey = `${process.env.PLUGIN_ROOT ?? ""}::${process.cwd()}`;
    if (this.customAgentDefsCache && this.customAgentDefsCache.key === cacheKey && nowMs - this.customAgentDefsCache.scannedAtMs < CUSTOM_AGENTS_CACHE_TTL_MS) {
      return this.customAgentDefsCache.defs;
    }
    const homes = [os.homedir(), ...this.getWslWindowsHomes()];
    const candidateDirs = [
      process.env.PLUGIN_ROOT ? path.join(process.env.PLUGIN_ROOT, "agents") : "",
      path.resolve(process.cwd(), "agents"),
      path.resolve(process.cwd(), ".agents", "agents"),
      ...homes.flatMap((h) => [
        path.join(h, ".gemini", "config", "agents"),
        path.join(h, ".gemini", "antigravity", "agents"),
        path.join(h, ".gemini", "antigravity-cli", "agents")
      ])
    ].filter(Boolean);
    const installedSkillIds = /* @__PURE__ */ new Set();
    const skillDirs = [
      process.env.PLUGIN_ROOT ? path.join(process.env.PLUGIN_ROOT, "skills") : "",
      path.resolve(process.cwd(), "skills"),
      ...homes.flatMap((h) => [
        path.join(h, ".gemini", "skills"),
        path.join(h, ".gemini", "config", "skills")
      ])
    ].filter(Boolean);
    for (const sDir of skillDirs) {
      if (!fs.existsSync(sDir)) continue;
      try {
        for (const entry of fs.readdirSync(sDir, { withFileTypes: true })) {
          if (entry.isDirectory() && fs.existsSync(path.join(sDir, entry.name, "SKILL.md"))) {
            installedSkillIds.add(entry.name.toLowerCase());
          }
        }
      } catch {
      }
    }
    const seenNames = /* @__PURE__ */ new Set();
    const discovered = [];
    for (const dir of candidateDirs) {
      if (!fs.existsSync(dir)) continue;
      let entries;
      try {
        entries = fs.readdirSync(dir, { withFileTypes: true });
      } catch {
        continue;
      }
      for (const entry of entries) {
        let mdPath = null;
        if (entry.isFile() && entry.name.endsWith(".md")) {
          mdPath = path.join(dir, entry.name);
        } else if (entry.isDirectory()) {
          const nested = path.join(dir, entry.name, "agent.md");
          if (fs.existsSync(nested)) mdPath = nested;
        }
        if (!mdPath) continue;
        try {
          const raw = readTextResilient(mdPath);
          if (raw === null) continue;
          const fm = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
          const fallbackName = path.basename(mdPath, ".md");
          let name = fallbackName;
          let description = "Agente personalizado registrado en Antigravity.";
          if (fm) {
            const nameMatch = fm[1].match(/^name:\s*(.+)$/m);
            if (nameMatch) name = nameMatch[1].trim().replace(/^["']|["']$/g, "");
            const descInline = fm[1].match(/^description:\s*(?!>-|>|\|)(.+)$/m);
            if (descInline) {
              description = descInline[1].trim().replace(/^["']|["']$/g, "");
            } else {
              const descBlock = fm[1].match(/^description:\s*[>|]-?\r?\n((?:[ \t]+.+\r?\n?)+)/m);
              if (descBlock) {
                description = descBlock[1].replace(/\s+/g, " ").trim();
              }
            }
          }
          const normKey = name.toLowerCase().replace(/_/g, "-");
          if (!seenNames.has(normKey)) {
            seenNames.add(normKey);
            const cl = classifyAgentZone({ typeName: name, role: name, contentSample: description });
            const skills = extractSkillTagsFromMarkdown(raw, cl.zone);
            if (normKey.includes("generador") && installedSkillIds.has("creador-videos") && !skills.some((s) => s.id === "creador-videos")) {
              skills.unshift({ id: "creador-videos", label: "Videos (creador-videos)", icon: "\u{1F3AC}" });
            }
            discovered.push({ name, description, filePath: mdPath, skills: skills.slice(0, 5) });
          }
        } catch {
        }
      }
    }
    this.customAgentDefsCache = {
      key: cacheKey,
      scannedAtMs: nowMs,
      defs: discovered
    };
    return discovered;
  }
  ensureWatchers(dirPaths) {
    const desired = new Set(dirPaths.filter((p) => fs.existsSync(p)));
    let changed = desired.size !== this.watchedPaths.size;
    if (!changed) {
      for (const p of desired) {
        if (!this.watchedPaths.has(p)) {
          changed = true;
          break;
        }
      }
    }
    if (!changed) return;
    this.closeWatchers();
    for (const dirPath of desired) {
      try {
        const watcher2 = fs.watch(dirPath, { recursive: process.platform !== "linux" }, () => {
        });
        watcher2.on("error", () => {
        });
        this.watchers.push(watcher2);
        this.watchedPaths.add(dirPath);
      } catch {
      }
    }
  }
  closeWatchers() {
    for (const w of this.watchers) {
      try {
        w.close();
      } catch {
      }
    }
    this.watchers = [];
    this.watchedPaths.clear();
  }
  resolveConversationLogSource(convDir) {
    const logsDir = path.join(convDir, ".system_generated", "logs");
    if (!fs.existsSync(logsDir)) return null;
    const compact = path.join(logsDir, "transcript.jsonl");
    const full = path.join(logsDir, "transcript_full.jsonl");
    if (fs.existsSync(compact) && fs.existsSync(full)) {
      try {
        const cStat = fs.statSync(compact);
        const fStat = fs.statSync(full);
        const preferFull = fStat.mtimeMs > cStat.mtimeMs || fStat.mtimeMs >= cStat.mtimeMs - 50 && fStat.size >= cStat.size;
        return { primaryPath: preferFull ? full : compact };
      } catch {
        return { primaryPath: compact };
      }
    }
    if (fs.existsSync(compact)) return { primaryPath: compact };
    if (fs.existsSync(full)) return { primaryPath: full };
    for (const sub of ["transcript", "transcript_full"]) {
      const chunkDir = path.join(logsDir, "chunks", sub);
      if (fs.existsSync(chunkDir)) {
        try {
          const files = fs.readdirSync(chunkDir).filter((f) => f.endsWith(".jsonl")).sort().map((f) => path.join(chunkDir, f));
          if (files.length > 0) {
            return { primaryPath: files[files.length - 1], chunkPaths: files };
          }
        } catch {
        }
      }
    }
    return null;
  }
  findTranscriptFiles(rootDir2, maxDepth = 7) {
    if (!fs.existsSync(rootDir2)) {
      this.dirScanCache.delete(rootDir2);
      return [];
    }
    let rootMtimeMs = 0;
    try {
      rootMtimeMs = fs.statSync(rootDir2).mtimeMs;
    } catch {
      this.dirScanCache.delete(rootDir2);
      return [];
    }
    const nowMs = Date.now();
    const cachedScan = this.dirScanCache.get(rootDir2);
    if (cachedScan && cachedScan.rootMtimeMs === rootMtimeMs && nowMs - cachedScan.scannedAtMs < DIR_SCAN_CACHE_TTL_MS) {
      return cachedScan.files;
    }
    const results = [];
    const seenPaths = /* @__PURE__ */ new Set();
    const seenConvIds = /* @__PURE__ */ new Set();
    const visit = (dir, depth) => {
      if (depth > maxDepth) return;
      let entries;
      try {
        entries = fs.readdirSync(dir, { withFileTypes: true });
      } catch {
        return;
      }
      for (const entry of entries) {
        if (!entry.isDirectory()) continue;
        if (SKIP_SCAN_DIRS.has(entry.name) || SKIP_SCAN_DIRS.has(entry.name.toLowerCase())) continue;
        if (entry.name.startsWith(".")) continue;
        const fullDir = path.join(dir, entry.name);
        const logSource = this.resolveConversationLogSource(fullDir);
        if (logSource && !seenPaths.has(logSource.primaryPath)) {
          seenPaths.add(logSource.primaryPath);
          let convId = entry.name;
          if (seenConvIds.has(convId)) {
            convId = path.relative(rootDir2, fullDir).replace(/\\/g, "/");
          }
          seenConvIds.add(convId);
          results.push({
            conversationId: convId,
            transcriptPath: logSource.primaryPath,
            chunkPaths: logSource.chunkPaths
          });
        }
        if (depth < maxDepth) {
          visit(fullDir, depth + 1);
        }
      }
    };
    visit(rootDir2, 0);
    this.dirScanCache.set(rootDir2, {
      rootMtimeMs,
      scannedAtMs: nowMs,
      files: results
    });
    return results;
  }
  applySiblingCancelCheck(parsed, item, nowMs, _hs) {
    if (parsed.status !== "working" || item.siblings.length === 0) return;
    for (const sib of item.siblings) {
      if (nowMs - sib.mtimeMs < CANCELED_DISPLAY_TTL_MS && sib.mtimeMs >= item.transcriptMtimeMs - 500 && sib.size > 0) {
        let lastUserAnchor = "";
        for (let si = parsed.steps.length - 1; si >= 0; si--) {
          if (parsed.steps[si].type === "USER_INPUT" && parsed.steps[si].summary) {
            lastUserAnchor = parsed.steps[si].summary.slice(0, 20);
            break;
          }
        }
        const titleSlice = lastUserAnchor || parsed.title.slice(0, 20);
        const cachedTail = this.siblingTailCache.get(sib.path);
        let tailMatched = false;
        if (cachedTail && cachedTail.mtimeMs === sib.mtimeMs && cachedTail.size === sib.size && cachedTail.titlePrefix === titleSlice) {
          tailMatched = cachedTail.matched;
        } else {
          try {
            const tailSize = Math.min(16384, sib.size);
            const startOffset = Math.max(0, sib.size - tailSize);
            const buf = Buffer.alloc(tailSize);
            const fd = fs.openSync(sib.path, "r");
            try {
              fs.readSync(fd, buf, 0, tailSize, startOffset);
            } finally {
              fs.closeSync(fd);
            }
            const tailText = buf.toString("latin1").replace(/\u0000/g, "");
            let titleIdx = -1;
            if (titleSlice.length >= 4) {
              const rawIdx = tailText.lastIndexOf(titleSlice);
              const utf8AsLatin1 = Buffer.from(titleSlice, "utf8").toString("latin1");
              const utf8Idx = tailText.lastIndexOf(utf8AsLatin1);
              titleIdx = Math.max(rawIdx, utf8Idx);
            }
            const cancelRe = /User cancell?ed agent execution|USER_CANCELL?ED|CORTEX_STEP_STATUS_CANCELL?ED|STEP_STATUS_CANCELL?ED|context cancell?ed/gi;
            let lastCancelIdx = -1;
            let m;
            while ((m = cancelRe.exec(tailText)) !== null) {
              lastCancelIdx = m.index;
            }
            tailMatched = lastCancelIdx > titleIdx;
            this.siblingTailCache.set(sib.path, {
              mtimeMs: sib.mtimeMs,
              size: sib.size,
              titlePrefix: titleSlice,
              matched: tailMatched
            });
          } catch {
          }
        }
        if (tailMatched) {
          parsed.status = "canceled";
          parsed.turnState = "canceled";
          parsed.awaitingConfirmation = false;
          parsed.currentAction = "\u{1F4A5} Solicitud cancelada";
          parsed.lastUpdatedAt = new Date(sib.mtimeMs).toISOString();
          for (const sub of parsed.invokedSubagents) {
            if (sub.status === "working") sub.status = "canceled";
          }
          return;
        }
      }
    }
  }
  scanLiveTranscripts(preferences2, nowMs = Date.now(), hookById) {
    const candidates = this.getCandidateBrainDirs(preferences2);
    this.ensureWatchers(candidates.map((c) => c.dirPath));
    const brainDirs = [];
    const found = [];
    for (const candidate of candidates) {
      const exists = fs.existsSync(candidate.dirPath);
      if (!exists) {
        brainDirs.push({
          label: candidate.label,
          path: candidate.dirPath,
          exists: false,
          conversationsFound: 0
        });
        continue;
      }
      const files = this.findTranscriptFiles(candidate.dirPath);
      brainDirs.push({
        label: candidate.label,
        path: candidate.dirPath,
        exists: true,
        conversationsFound: files.length
      });
      for (const file of files) {
        try {
          const stat = fs.statSync(file.transcriptPath);
          const transcriptMtimeMs = stat.mtimeMs;
          let effectiveMtime = stat.mtimeMs;
          const siblingPaths = [
            path.resolve(candidate.dirPath, "..", "conversations", `${file.conversationId}.db`),
            path.resolve(candidate.dirPath, "..", "conversations", `${file.conversationId}.pb`),
            path.resolve(candidate.dirPath, "..", "implicit", `${file.conversationId}.pb`)
          ];
          const siblings = [];
          for (const siblingPath of siblingPaths) {
            if (!fs.existsSync(siblingPath)) continue;
            try {
              const dbStat = fs.statSync(siblingPath);
              if (dbStat.mtimeMs > effectiveMtime) effectiveMtime = dbStat.mtimeMs;
              siblings.push({ path: siblingPath, mtimeMs: dbStat.mtimeMs, size: dbStat.size });
            } catch {
            }
          }
          found.push({
            conversationId: file.conversationId,
            transcriptPath: file.transcriptPath,
            chunkPaths: file.chunkPaths,
            sourceApp: candidate.sourceApp,
            mtimeMs: effectiveMtime,
            transcriptMtimeMs,
            size: stat.size,
            siblings
          });
        } catch (err) {
          const code = err?.code;
          const cached = this.cache.get(file.transcriptPath);
          if ((code === "EBUSY" || code === "EPERM" || code === "EACCES") && cached) {
            found.push({
              conversationId: file.conversationId,
              transcriptPath: file.transcriptPath,
              chunkPaths: file.chunkPaths,
              sourceApp: candidate.sourceApp,
              mtimeMs: cached.mtimeMs,
              transcriptMtimeMs: cached.mtimeMs,
              size: cached.size,
              siblings: []
            });
          }
        }
      }
    }
    found.sort((a, b) => b.mtimeMs - a.mtimeMs);
    const recent = found.slice(0, RECENT_CONVERSATION_LIMIT);
    const parsedList = [];
    for (const item of recent) {
      const matchingHook = hookById?.get(item.conversationId);
      const cached = this.cache.get(item.transcriptPath);
      const refreshCachedParsed = (cachedParsed) => {
        const refreshed = {
          ...cachedParsed,
          invokedSubagents: cachedParsed.invokedSubagents.map((s) => ({ ...s }))
        };
        if (refreshed.status === "working") {
          this.applySiblingCancelCheck(refreshed, item, nowMs, matchingHook);
        }
        const lastStep = refreshed.steps[refreshed.steps.length - 1];
        const isBareUserTail = lastStep?.type === "USER_INPUT" && refreshed.invokedSubagents.every((s) => s.status !== "working") && lastStep?.status !== "RUNNING";
        const recencyCapMs = isBareUserTail ? BARE_USER_INPUT_RECENCY_MS : ACTIVE_RECENCY_MS;
        if (refreshed.status === "canceled") {
          if (nowMs - item.mtimeMs > CANCELED_DISPLAY_TTL_MS) {
            refreshed.status = "idle";
            refreshed.turnState = "idle";
            refreshed.awaitingConfirmation = false;
            refreshed.currentAction = "En pausa \xB7 \xFAltima consulta cancelada";
            for (const sub of refreshed.invokedSubagents) {
              if (sub.status === "canceled") sub.status = "idle";
            }
          }
        } else if (refreshed.status === "working" && nowMs - item.mtimeMs >= recencyCapMs && lastStep?.status !== "RUNNING") {
          refreshed.status = "idle";
          refreshed.turnState = "idle";
          refreshed.currentAction = isBareUserTail && !refreshed.turnDeliveredFinalReply ? "En pausa \xB7 sin respuesta registrada" : buildHumanIdleAction(refreshed.activeTool ? formatToolActionSpanish(refreshed.activeTool) : null);
          if (nowMs - item.mtimeMs > SUBAGENT_TEMP_TTL_MS) {
            for (const sub of refreshed.invokedSubagents) {
              if (sub.status === "working") sub.status = "idle";
            }
          }
        }
        if (refreshed.awaitingConfirmation && refreshed.turnDeliveredFinalReply && refreshed.activeTool !== "ask_question" && refreshed.activeTool !== "exit_plan_mode" && !/^(WAITING|WAITING_FOR_USER|WAITING_FOR_INPUT|PENDING_APPROVAL)$/.test(lastStep?.status ?? "") && nowMs - item.mtimeMs >= 45e3) {
          refreshed.awaitingConfirmation = false;
        }
        return refreshed;
      };
      if (cached && cached.mtimeMs === item.mtimeMs && cached.size === item.size) {
        parsedList.push(refreshCachedParsed(cached.parsed));
        continue;
      }
      try {
        let rawText = null;
        if (item.chunkPaths) {
          const chunkTexts = item.chunkPaths.map((cp) => readTextResilient(cp));
          if (chunkTexts.every((ct) => ct !== null)) {
            rawText = chunkTexts.join("\n");
          }
        } else {
          rawText = readTextResilient(item.transcriptPath);
        }
        if (rawText === null) {
          if (cached?.parsed) {
            parsedList.push(refreshCachedParsed(cached.parsed));
          }
          continue;
        }
        const parsed = parseTranscriptContent(
          rawText,
          {
            conversationId: item.conversationId,
            sourceApp: item.sourceApp,
            transcriptPath: item.transcriptPath,
            mtimeMs: item.mtimeMs,
            fileSize: item.size
          },
          nowMs
        );
        this.cache.set(item.transcriptPath, {
          mtimeMs: item.mtimeMs,
          size: item.size,
          parsed: {
            ...parsed,
            invokedSubagents: parsed.invokedSubagents.map((s) => ({ ...s }))
          }
        });
        this.applySiblingCancelCheck(parsed, item, nowMs, matchingHook);
        parsedList.push(parsed);
      } catch {
        if (cached?.parsed) {
          parsedList.push(refreshCachedParsed(cached.parsed));
        }
      }
    }
    this.lastParsed = parsedList;
    return { brainDirs, transcripts: parsedList };
  }
  buildLiveSnapshot(preferences2) {
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const hookSessions = this.readHookTelemetrySessions(nowMs);
    const hookById = /* @__PURE__ */ new Map();
    for (const hs of hookSessions) {
      hookById.set(hs.conversationId, hs);
    }
    const { brainDirs, transcripts } = this.scanLiveTranscripts(preferences2, nowMs, hookById);
    const transcriptById = /* @__PURE__ */ new Map();
    for (const t of transcripts) {
      transcriptById.set(t.conversationId, { ...t });
    }
    for (const rawHs of hookSessions) {
      const existing = transcriptById.get(rawHs.conversationId);
      let hs = rawHs;
      const stallAnchorMs = hs.lastPostAtMs || hs.updatedAtMs;
      if (hs.status === "working" && hs.phase === "between_steps" && nowMs - stallAnchorMs >= BETWEEN_STEPS_STALL_MS) {
        if (existing?.turnDeliveredFinalReply) {
          hs = {
            ...hs,
            status: "idle",
            turnActive: false,
            activeTool: null
          };
        } else if (existing?.status === "error") {
          hs = {
            ...hs,
            status: "error",
            turnActive: false,
            activeTool: null
          };
        } else if (existing?.status === "canceled") {
          hs = {
            ...hs,
            status: "canceled",
            turnActive: false,
            activeTool: null,
            canceledAtMs: stallAnchorMs
          };
        }
      }
      const cleanHookPrompt = hs.lastUserInput ? cleanMarkdownForHumans(stripEnvelopeTags(hs.lastUserInput)) : "";
      const hookToolArgs = hs.toolArgs ?? void 0;
      const hookToolPath = typeof hookToolArgs?.Cwd === "string" && hookToolArgs.Cwd || typeof hookToolArgs?.cwd === "string" && hookToolArgs.cwd || typeof hookToolArgs?.TargetFile === "string" && hookToolArgs.TargetFile || typeof hookToolArgs?.AbsolutePath === "string" && hookToolArgs.AbsolutePath || typeof hookToolArgs?.SearchPath === "string" && hookToolArgs.SearchPath || typeof hookToolArgs?.path === "string" && hookToolArgs.path || "";
      const hookToolCmd = typeof hookToolArgs?.CommandLine === "string" && hookToolArgs.CommandLine || typeof hookToolArgs?.command === "string" && hookToolArgs.command || "";
      const hookTurnText = [cleanHookPrompt, hookToolCmd, hookToolPath, hs.cwd].filter(Boolean).join(" ").slice(0, 600);
      const isNewerHookTurn = existing ? (hs.turnStartedAtMs || 0) > existing.mtimeMs + 1e3 || hs.updatedAtMs > existing.mtimeMs : true;
      const hookZoneTools = hs.activeTool ? [hs.activeTool] : isNewerHookTurn ? [] : existing?.currentTurnTools ?? existing?.recentTools ?? [];
      const existingZone = classifyAgentZone({
        title: existing?.title,
        activeTool: isNewerHookTurn ? hs.activeTool : hs.activeTool ?? existing?.activeTool,
        recentTools: existing?.recentTools,
        contentSample: existing?.contentSample,
        currentTurnText: isNewerHookTurn && hookTurnText ? hookTurnText : existing?.currentTurnSample || hookTurnText,
        currentTurnTools: hookZoneTools
      }).zone;
      const hookAction = hs.activeTool ? formatToolActionSpanish(hs.activeTool, hookToolArgs, cleanHookPrompt || existing?.lastUserPrompt || existing?.title) : hs.status === "canceled" ? "\u{1F4A5} Solicitud cancelada" : hs.status === "working" ? buildHumanThinkingAction(cleanHookPrompt || existing?.lastUserPrompt || existing?.title || "", existingZone) : buildHumanIdleAction(null);
      const hookSubs = (hs.spawnedSubagents ?? []).map((s) => {
        const cl = classifyAgentZone({ typeName: s.typeName, role: s.role, contentSample: s.prompt });
        return {
          conversationId: s.tempId,
          typeName: s.typeName,
          role: s.role,
          promptSnippet: truncateText(cleanMarkdownForHumans(s.prompt), 110),
          zone: cl.zone,
          status: s.status
        };
      });
      const refreshExistingTurnFromHook = (target) => {
        if (isNewerHookTurn) {
          if ((hs.turnStartedAtMs || 0) > target.mtimeMs + 1e3 || cleanHookPrompt) {
            target.activeTool = hs.activeTool;
          }
          if (cleanHookPrompt) {
            target.lastUserPrompt = cleanHookPrompt;
            target.currentTurnSample = hookTurnText;
            target.currentTurnTools = hs.activeTool ? [hs.activeTool] : [];
            target.summary = truncateText(cleanHookPrompt, 160);
          } else if (hookTurnText) {
            target.currentTurnSample = [target.currentTurnSample, hookToolCmd, hookToolPath].filter(Boolean).join(" ").slice(0, 600);
            if (hs.activeTool) {
              target.currentTurnTools = [...target.currentTurnTools ?? [], hs.activeTool].slice(-10);
            }
          }
        } else if (hs.activeTool) {
          target.currentTurnTools = [...target.currentTurnTools ?? [], hs.activeTool].slice(-10);
        }
        const freshWs = extractWorkspaceLabel(hookToolPath || hs.cwd);
        if (freshWs) {
          target.workspaceLabel = freshWs;
        }
      };
      if (existing) {
        const hookIsFresh = hs.updatedAtMs >= existing.mtimeMs - 8e3;
        const transcriptAlreadyFinished = existing.status === "idle" && Boolean(existing.turnDeliveredFinalReply) && existing.mtimeMs >= hs.updatedAtMs;
        const hookResumedAfterCancel = hs.status === "working" && ((hs.turnStartedAtMs || 0) > existing.mtimeMs + 1e3 || hs.updatedAtMs > existing.mtimeMs);
        if (hs.status === "canceled" && (hookIsFresh || existing.status !== "idle")) {
          existing.status = "canceled";
          existing.turnState = "canceled";
          existing.turnDeliveredFinalReply = false;
          existing.activeTool = null;
          existing.awaitingConfirmation = false;
          existing.currentAction = "\u{1F4A5} Solicitud cancelada";
          existing.lastUpdatedAt = new Date(hs.canceledAtMs || hs.updatedAtMs).toISOString();
          refreshExistingTurnFromHook(existing);
          if (hs.error) existing.errorMessage = hs.error;
          for (const sub of existing.invokedSubagents) {
            if (sub.status === "working") sub.status = "canceled";
          }
          if (hookSubs.length > 0) {
            existing.invokedSubagents = mergeSubagentLists(existing.invokedSubagents, hookSubs);
          }
        } else if (existing.status === "canceled") {
          if (hookResumedAfterCancel) {
            existing.status = "working";
            existing.turnState = hs.activeTool ? "tool" : "thinking";
            existing.turnDeliveredFinalReply = false;
            existing.activeTool = hs.activeTool;
            existing.awaitingConfirmation = Boolean(hs.awaitingConfirmation);
            existing.isSwarm = Boolean(hs.isSwarm ?? hs.isSwarmTurn);
            existing.currentAction = hookAction;
            existing.errorMessage = hs.error;
            refreshExistingTurnFromHook(existing);
            if (hookSubs.length > 0) {
              existing.invokedSubagents = mergeSubagentLists(existing.invokedSubagents, hookSubs);
            }
          }
        } else if (transcriptAlreadyFinished) {
          if (hs.awaitingConfirmation === true) {
            existing.awaitingConfirmation = true;
          }
        } else if (hookIsFresh || hs.turnActive && hs.updatedAtMs > existing.mtimeMs) {
          existing.status = hs.status;
          existing.turnState = hs.status === "error" ? "error" : hs.turnActive ? hs.activeTool ? "tool" : "thinking" : "idle";
          if (hs.status === "working") {
            existing.turnDeliveredFinalReply = false;
          }
          if (hs.activeTool) existing.activeTool = hs.activeTool;
          refreshExistingTurnFromHook(existing);
          if (hs.status === "working") {
            existing.currentAction = hookAction;
          } else if (hs.status === "idle") {
            existing.currentAction = buildHumanIdleAction(
              existing.activeTool ? formatToolActionSpanish(existing.activeTool, void 0, existing.lastUserPrompt || existing.title) : null
            );
          }
          if (hs.status === "error") {
            existing.awaitingConfirmation = false;
          } else if (hs.awaitingConfirmation === true) {
            existing.awaitingConfirmation = true;
          } else if (hs.phase === "in_invocation" && hs.updatedAtMs > existing.mtimeMs) {
            existing.awaitingConfirmation = false;
          }
          if ((hs.turnStartedAtMs || 0) > existing.mtimeMs + 1e3 && hs.isSwarm === false) {
            existing.isSwarm = false;
          } else if (hs.isSwarm) {
            existing.isSwarm = true;
          }
          if (hs.error) existing.errorMessage = hs.error;
          if (hookSubs.length > 0) {
            existing.invokedSubagents = mergeSubagentLists(existing.invokedSubagents, hookSubs);
          }
        }
      } else {
        transcriptById.set(hs.conversationId, {
          conversationId: hs.conversationId,
          sourceApp: "antigravity",
          transcriptPath: hs.transcriptPath || "",
          mtimeMs: hs.updatedAtMs,
          fileSize: 0,
          title: cleanHookPrompt ? truncateText(cleanHookPrompt, 72) : `Sesi\xF3n ${hs.conversationId.slice(0, 8)}`,
          summary: cleanHookPrompt ? truncateText(cleanHookPrompt, 160) : "Sesi\xF3n activa capturada en vivo.",
          status: hs.status,
          turnState: hs.status === "canceled" ? "canceled" : hs.status === "error" ? "error" : hs.turnActive ? hs.activeTool ? "tool" : "thinking" : "idle",
          turnDeliveredFinalReply: false,
          activeTool: hs.activeTool,
          currentAction: hookAction,
          recentTools: hs.activeTool ? [hs.activeTool] : [],
          definedSubagents: hs.definedSubagents ?? [],
          invokedSubagents: hookSubs,
          scheduledTasks: [],
          errorMessage: hs.error,
          stepsCount: 1,
          steps: [],
          lastTurnSteps: [],
          hasHumanTurn: Boolean(hs.lastUserInput),
          lastUpdatedAt: hs.status === "canceled" ? new Date(hs.canceledAtMs || hs.updatedAtMs).toISOString() : hs.updatedAt || nowIso,
          contentSample: hs.lastUserInput || "",
          lastUserPrompt: cleanHookPrompt,
          currentTurnSample: hookTurnText,
          currentTurnTools: hs.activeTool ? [hs.activeTool] : [],
          awaitingConfirmation: Boolean(hs.awaitingConfirmation) && hs.status !== "canceled" && hs.status !== "error",
          thinkingSinceMs: null,
          isSwarm: Boolean(hs.isSwarm ?? hs.isSwarmTurn),
          workspaceLabel: extractWorkspaceLabel(hookToolPath || hs.cwd || hs.transcriptPath)
        });
      }
    }
    const mergedTranscripts = Array.from(transcriptById.values());
    const envStallMs = Number(process.env.AI_OFFICE_STALL_MS);
    const stallThresholdMs = Number.isFinite(envStallMs) && envStallMs > 0 ? envStallMs : 135e3;
    for (const t of mergedTranscripts) {
      const hs = hookById.get(t.conversationId);
      if (!t.workspaceLabel && hs?.cwd) {
        t.workspaceLabel = extractWorkspaceLabel(hs.cwd);
      }
      if (t.status === "working") {
        const lastActMs = Math.max(t.mtimeMs || 0, hs?.updatedAtMs || 0);
        if (lastActMs > 0 && nowMs - lastActMs >= stallThresholdMs) {
          t.isStalled = true;
          t.stalledSeconds = Math.round((nowMs - lastActMs) / 1e3);
        }
      }
      if (t.turnState === "thinking") {
        const hookSince = typeof hs?.thinkingStartedAtMs === "number" && hs.thinkingStartedAtMs > 0 ? hs.thinkingStartedAtMs : null;
        let since = hookSince ?? this.thinkingStartByConv.get(t.conversationId) ?? null;
        if (since === null) {
          since = nowMs;
        }
        this.thinkingStartByConv.set(t.conversationId, since);
        t.thinkingSinceMs = since;
      } else {
        this.thinkingStartByConv.delete(t.conversationId);
        t.thinkingSinceMs = null;
      }
    }
    for (const convId of this.thinkingStartByConv.keys()) {
      if (!transcriptById.has(convId)) {
        this.thinkingStartByConv.delete(convId);
      }
    }
    const automations = this.discoverAutomations(preferences2, mergedTranscripts, nowMs);
    const matchedAutoConvIds = /* @__PURE__ */ new Set();
    const subagentHintsById = /* @__PURE__ */ new Map();
    for (const t of mergedTranscripts) {
      for (const sub of t.invokedSubagents) {
        if (sub.conversationId) {
          subagentHintsById.set(sub.conversationId, { parentId: t.conversationId, ref: sub });
        }
      }
    }
    for (const t of mergedTranscripts) {
      if (!t.isSwarm) {
        const hint = subagentHintsById.get(t.conversationId);
        if (hint && transcriptById.get(hint.parentId)?.isSwarm) {
          t.isSwarm = true;
        }
      }
    }
    const deskAssignments = /* @__PURE__ */ new Map();
    for (const desk of DEFAULT_OFFICE_ROSTER) {
      deskAssignments.set(desk.deskId, {
        id: desk.deskId,
        deskId: desk.deskId,
        name: desk.name,
        role: desk.role,
        zone: desk.zone,
        status: "idle",
        turnState: "idle",
        currentAction: "Tomando caf\xE9 \xB7 listo para orden",
        activeTool: null,
        conversationId: null,
        parentConversationId: null,
        conversationTitle: "Agente registrado \xB7 en espera",
        summary: "Este escritorio se activar\xE1 autom\xE1ticamente cuando una conversaci\xF3n o subagente use esta zona.",
        subagentsCount: 0,
        subagents: [],
        lastUpdatedAt: nowIso,
        sourceApp: "antigravity",
        errorMessage: null,
        stepsCount: 0,
        isSubagent: desk.zone !== "principal",
        awaitingConfirmation: false,
        thinkingSinceMs: null,
        isSwarm: false,
        skills: getDefaultSkillsForAgent(desk.deskId, desk.zone),
        characterStyle: desk.characterStyle
      });
    }
    const dynamicAgents = [];
    const automationAgents = [];
    const claimedCustomDesks = /* @__PURE__ */ new Set();
    const customSkillsByDesk = /* @__PURE__ */ new Map();
    let autoSeed = 0;
    for (const auto of automations) {
      if (preferences2.hidePausedAutomations && auto.paused) continue;
      autoSeed++;
      const autoTokens = auto.prompt.toLowerCase().split(/\W+/).filter((w) => w.length > 4).slice(0, 6);
      const matchingRun = mergedTranscripts.find((t) => {
        if (matchedAutoConvIds.has(t.conversationId)) return false;
        const hay = `${t.title} ${t.summary} ${t.contentSample}`.toLowerCase();
        const hits = autoTokens.filter((tok) => hay.includes(tok)).length;
        return hits >= 2 || auto.name.length > 4 && hay.includes(auto.name.toLowerCase());
      });
      if (matchingRun) {
        matchedAutoConvIds.add(matchingRun.conversationId);
      }
      const propType = classifyAutomationProp(`${auto.name} ${auto.prompt}`);
      const nextCron = computeNextCronRun(auto.cron, auto.paused, new Date(nowMs));
      const autoMeta = {
        id: auto.id,
        cron: auto.cron,
        scheduleLabel: auto.scheduleLabel,
        paused: auto.paused,
        propType,
        lastRunAt: matchingRun?.lastUpdatedAt ?? auto.lastRunAt,
        nextRunAt: nextCron.nextRunAt,
        nextRunInLabel: nextCron.nextRunInLabel,
        source: auto.source,
        prompt: auto.prompt
      };
      const status = auto.paused ? "idle" : matchingRun?.status ?? "idle";
      automationAgents.push({
        id: matchingRun?.conversationId ?? `auto-${auto.id}`,
        deskId: `desk-auto-${auto.id}`,
        name: truncateText(auto.name, 22),
        role: `Automatizaci\xF3n \xB7 ${auto.scheduleLabel}`,
        zone: "automatizaciones",
        status,
        turnState: matchingRun?.turnState ?? "idle",
        turnDeliveredFinalReply: matchingRun?.turnDeliveredFinalReply,
        currentAction: auto.paused ? "\u23F8 Automatizaci\xF3n pausada" : status === "working" ? matchingRun?.currentAction || `\u23F0 Ejecutando (${auto.scheduleLabel})` : status === "error" ? matchingRun?.currentAction || "Alerta en automatizaci\xF3n" : status === "canceled" ? "\u{1F4A5} Automatizaci\xF3n cancelada" : `\u23F0 ${auto.scheduleLabel} \xB7 en espera`,
        activeTool: matchingRun?.activeTool ?? null,
        conversationId: matchingRun?.conversationId ?? null,
        parentConversationId: null,
        conversationTitle: matchingRun?.title ?? `Cron: ${auto.cron}`,
        summary: matchingRun?.summary ?? auto.prompt,
        subagentsCount: 0,
        subagents: [],
        lastUpdatedAt: matchingRun?.lastUpdatedAt ?? auto.lastRunAt ?? nowIso,
        sourceApp: matchingRun?.sourceApp ?? "antigravity",
        errorMessage: matchingRun?.errorMessage ?? null,
        stepsCount: matchingRun?.stepsCount ?? 0,
        isSubagent: false,
        awaitingConfirmation: Boolean(matchingRun?.awaitingConfirmation),
        thinkingSinceMs: matchingRun?.thinkingSinceMs ?? null,
        isSwarm: Boolean(matchingRun?.isSwarm),
        workspaceLabel: matchingRun?.workspaceLabel ?? null,
        isStalled: matchingRun?.isStalled,
        stalledSeconds: matchingRun?.stalledSeconds,
        skills: getDefaultSkillsForAgent(auto.name, "automatizaciones"),
        automationMeta: autoMeta,
        characterStyle: tempCharacterStyle(autoSeed + 2, DEFAULT_OFFICE_ROSTER[0].characterStyle)
      });
    }
    const customDefs = this.discoverCustomAgentDefinitions();
    for (const def of customDefs) {
      const classified = classifyAgentZone({
        typeName: def.name,
        role: def.name,
        contentSample: def.description
      });
      if (def.skills.length > 0) {
        customSkillsByDesk.set(classified.preferredDeskId, def.skills);
      }
      const existing = deskAssignments.get(classified.preferredDeskId);
      if (existing && !claimedCustomDesks.has(classified.preferredDeskId) && classified.preferredDeskId !== "desk-principal-boss") {
        claimedCustomDesks.add(classified.preferredDeskId);
        existing.summary = def.description;
        existing.conversationTitle = `Agente instalado: ${def.name}`;
        existing.skills = def.skills;
      } else if (!claimedCustomDesks.has(`custom-${def.name}`)) {
        claimedCustomDesks.add(`custom-${def.name}`);
        const baseDesk = DEFAULT_OFFICE_ROSTER.find((d) => d.deskId === classified.preferredDeskId) ?? DEFAULT_OFFICE_ROSTER[0];
        dynamicAgents.push({
          id: `custom-${def.name}`,
          deskId: `desk-custom-${def.name}`,
          name: def.name,
          role: classified.displayRole || "Subagente Personalizado",
          zone: classified.zone,
          status: "idle",
          turnState: "idle",
          currentAction: "En cafeter\xEDa \xB7 agente listo",
          activeTool: null,
          conversationId: null,
          parentConversationId: null,
          conversationTitle: `Agente personalizado: ${def.name}`,
          summary: def.description,
          subagentsCount: 0,
          subagents: [],
          lastUpdatedAt: nowIso,
          sourceApp: "antigravity",
          errorMessage: null,
          stepsCount: 0,
          isSubagent: true,
          awaitingConfirmation: false,
          thinkingSinceMs: null,
          isSwarm: false,
          skills: def.skills,
          characterStyle: baseDesk.characterStyle
        });
      }
    }
    const boundDesks = /* @__PURE__ */ new Set();
    const busyDesks = /* @__PURE__ */ new Set();
    const deskCloneCount = /* @__PURE__ */ new Map();
    const representedChildIds = /* @__PURE__ */ new Set();
    const prioritized = [...mergedTranscripts].filter((t) => !matchedAutoConvIds.has(t.conversationId)).sort((a, b) => {
      const rank = (s) => s === "canceled" ? 0 : s === "error" ? 1 : s === "working" ? 2 : 3;
      const diff = rank(a.status) - rank(b.status);
      return diff !== 0 ? diff : b.mtimeMs - a.mtimeMs;
    });
    for (const t of prioritized) {
      const hint = subagentHintsById.get(t.conversationId);
      if (hint) representedChildIds.add(t.conversationId);
      const isMainOrchestratorChat = t.hasHumanTurn && !hint && t.invokedSubagents.length > 0;
      const classified = isMainOrchestratorChat ? { zone: "principal", preferredDeskId: "desk-principal-boss", displayName: "Antigravity", displayRole: "Orquestador Principal" } : classifyAgentZone({
        typeName: hint?.ref.typeName,
        role: hint?.ref.role,
        title: t.title,
        activeTool: t.activeTool,
        recentTools: t.recentTools,
        contentSample: t.contentSample,
        currentTurnText: t.currentTurnSample,
        currentTurnTools: t.currentTurnTools
      });
      const targetDesk = DEFAULT_OFFICE_ROSTER.find((d) => d.deskId === classified.preferredDeskId) ?? DEFAULT_OFFICE_ROSTER[0];
      const baseName = hint?.ref.role || classified.displayName || targetDesk.name;
      const parentTranscript = hint ? transcriptById.get(hint.parentId) : void 0;
      const agentSkills = customSkillsByDesk.get(targetDesk.deskId) ?? getDefaultSkillsForAgent(targetDesk.deskId, classified.zone);
      const baseAgent = {
        id: t.conversationId,
        deskId: targetDesk.deskId,
        name: baseName,
        role: classified.displayRole || hint?.ref.typeName || targetDesk.role,
        zone: classified.zone,
        status: t.status,
        turnState: t.turnState,
        turnDeliveredFinalReply: t.turnDeliveredFinalReply,
        currentAction: t.currentAction,
        activeTool: t.activeTool,
        conversationId: t.conversationId,
        parentConversationId: hint?.parentId ?? null,
        conversationTitle: t.title,
        summary: t.summary,
        subagentsCount: t.invokedSubagents.length,
        subagents: t.invokedSubagents,
        lastUpdatedAt: t.lastUpdatedAt,
        sourceApp: t.sourceApp,
        errorMessage: t.errorMessage,
        stepsCount: t.stepsCount,
        isSubagent: Boolean(hint) || !t.hasHumanTurn,
        awaitingConfirmation: Boolean(t.awaitingConfirmation),
        thinkingSinceMs: t.thinkingSinceMs ?? null,
        isSwarm: Boolean(t.isSwarm || parentTranscript?.isSwarm),
        workspaceLabel: t.workspaceLabel ?? parentTranscript?.workspaceLabel ?? null,
        isStalled: t.isStalled,
        stalledSeconds: t.stalledSeconds,
        contextLevel: computeContextHealth(t.stepsCount, t.fileSize).level,
        skills: agentSkills,
        characterStyle: targetDesk.characterStyle
      };
      const isActiveConv = t.status === "working" || t.status === "error" || t.status === "canceled";
      if (!boundDesks.has(targetDesk.deskId)) {
        boundDesks.add(targetDesk.deskId);
        if (isActiveConv) busyDesks.add(targetDesk.deskId);
        deskCloneCount.set(targetDesk.deskId, 1);
        deskAssignments.set(targetDesk.deskId, baseAgent);
      } else if (isActiveConv) {
        if (!busyDesks.has(targetDesk.deskId)) {
          busyDesks.add(targetDesk.deskId);
          deskAssignments.set(targetDesk.deskId, baseAgent);
        } else {
          const nextNum = (deskCloneCount.get(targetDesk.deskId) ?? 1) + 1;
          deskCloneCount.set(targetDesk.deskId, nextNum);
          dynamicAgents.push({
            ...baseAgent,
            deskId: `${targetDesk.deskId}-clone-${nextNum}-${shortConvKey(t.conversationId)}`,
            name: `${baseName} #${nextNum}`,
            role: `Refuerzo Chat #${nextNum} \xB7 ${baseAgent.role}`,
            isTemporary: true,
            cloneIndex: nextNum,
            characterStyle: tempCharacterStyle(nextNum, targetDesk.characterStyle)
          });
        }
      }
    }
    let tempVisitorSeed = 0;
    for (const parent of prioritized) {
      if (parent.invokedSubagents.length === 0) continue;
      const isRecentParent = parent.status === "working" || parent.status === "canceled" || nowMs - parent.mtimeMs < SUBAGENT_TEMP_TTL_MS;
      if (!isRecentParent) continue;
      for (let idx = 0; idx < parent.invokedSubagents.length; idx++) {
        const sub = parent.invokedSubagents[idx];
        if (sub.conversationId && representedChildIds.has(sub.conversationId)) {
          continue;
        }
        const subClassified = classifyAgentZone({
          typeName: sub.typeName,
          role: sub.role,
          contentSample: sub.promptSnippet
        });
        const targetDesk = DEFAULT_OFFICE_ROSTER.find((d) => d.deskId === subClassified.preferredDeskId) ?? DEFAULT_OFFICE_ROSTER[0];
        const isSwarmWorker = sub.typeName === "swarm-worker";
        const subIsActive = sub.status === "working" || sub.status === "canceled";
        const isKnownPermanentType = [
          "analista-en-vivo",
          "analista_en_vivo",
          "ejecutor-sandbox",
          "ejecutor_sandbox",
          "revisor-tecnico",
          "revisor_tecnico",
          "odoo-qa-auditor",
          "odoo_qa_auditor",
          "odoo-finanzas",
          "odoo_finanzas",
          "generador-imagenes",
          "generador_imagenes"
        ].includes(sub.typeName.toLowerCase());
        const subId = sub.conversationId || `temp-${shortConvKey(parent.conversationId)}-${idx}`;
        const subSkills = customSkillsByDesk.get(targetDesk.deskId) ?? getDefaultSkillsForAgent(targetDesk.deskId, subClassified.zone);
        if (targetDesk.deskId !== "desk-principal-boss" && !busyDesks.has(targetDesk.deskId) && (subIsActive || !boundDesks.has(targetDesk.deskId)) && (isKnownPermanentType || sub.typeName === "browser" || isSwarmWorker)) {
          boundDesks.add(targetDesk.deskId);
          if (subIsActive) busyDesks.add(targetDesk.deskId);
          deskCloneCount.set(targetDesk.deskId, 1);
          deskAssignments.set(targetDesk.deskId, {
            id: subId,
            deskId: targetDesk.deskId,
            name: isSwarmWorker ? `${targetDesk.name} (\u{1F41D} ${truncateText(sub.role, 16)})` : sub.role && sub.role !== sub.typeName ? `${targetDesk.name} (${truncateText(sub.role, 18)})` : targetDesk.name,
            role: subClassified.displayRole || targetDesk.role,
            zone: subClassified.zone,
            status: sub.status,
            turnState: sub.status === "working" ? "tool" : sub.status === "canceled" ? "canceled" : "idle",
            currentAction: sub.status === "canceled" ? "\u{1F4A5} Subagente cancelado" : sub.promptSnippet || `Subagente ${sub.typeName} trabajando`,
            activeTool: sub.typeName,
            conversationId: sub.conversationId ?? parent.conversationId,
            parentConversationId: parent.conversationId,
            conversationTitle: `Convocado por: ${parent.title}`,
            summary: sub.promptSnippet || `Subagente ${sub.typeName} ejecut\xE1ndose en paralelo.`,
            subagentsCount: 0,
            subagents: [],
            lastUpdatedAt: parent.lastUpdatedAt,
            sourceApp: parent.sourceApp,
            errorMessage: null,
            stepsCount: 1,
            isSubagent: true,
            awaitingConfirmation: false,
            thinkingSinceMs: null,
            isSwarm: Boolean(parent.isSwarm || isSwarmWorker),
            workspaceLabel: parent.workspaceLabel ?? null,
            isStalled: parent.isStalled,
            stalledSeconds: parent.stalledSeconds,
            skills: subSkills,
            characterStyle: targetDesk.characterStyle
          });
        } else if (subIsActive) {
          tempVisitorSeed++;
          const nextNum = (deskCloneCount.get(targetDesk.deskId) ?? 1) + 1;
          deskCloneCount.set(targetDesk.deskId, nextNum);
          const cleanLabel = isSwarmWorker ? `\u{1F41D} ${truncateText(sub.role, 20)}` : isKnownPermanentType ? `${subClassified.displayName || sub.typeName} #${nextNum}` : sub.role && sub.role.toLowerCase() !== sub.typeName.toLowerCase() ? `${truncateText(sub.role, 18)} [Temp]` : `${sub.typeName} [Temp #${tempVisitorSeed}]`;
          const roleLabel = isSwarmWorker ? `Agente Swarm \xB7 ${subClassified.displayRole || targetDesk.role}` : isKnownPermanentType ? `Refuerzo Paralelo #${nextNum}` : `Auxiliar Temporal (${sub.typeName})`;
          const safeTypeSlug = sub.typeName.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 16) || "sub";
          dynamicAgents.push({
            id: subId,
            deskId: `desk-temp-${shortConvKey(parent.conversationId)}-${safeTypeSlug}-${idx}`,
            name: cleanLabel,
            role: roleLabel,
            zone: subClassified.zone,
            status: sub.status,
            turnState: sub.status === "canceled" ? "canceled" : "tool",
            currentAction: sub.status === "canceled" ? "\u{1F4A5} Cancelado" : sub.promptSnippet || `Ejecutando tarea (${sub.typeName})`,
            activeTool: sub.typeName,
            conversationId: sub.conversationId ?? parent.conversationId,
            parentConversationId: parent.conversationId,
            conversationTitle: `${isSwarmWorker ? "Equipo Swarm" : "Subagente"} de: ${parent.title}`,
            summary: sub.promptSnippet || `Agente paralelo invocado con TypeName="${sub.typeName}".`,
            subagentsCount: 0,
            subagents: [],
            lastUpdatedAt: parent.lastUpdatedAt,
            sourceApp: parent.sourceApp,
            errorMessage: null,
            stepsCount: 1,
            isSubagent: true,
            isTemporary: true,
            cloneIndex: nextNum,
            awaitingConfirmation: false,
            thinkingSinceMs: null,
            isSwarm: Boolean(parent.isSwarm || isSwarmWorker),
            workspaceLabel: parent.workspaceLabel ?? null,
            skills: subSkills,
            characterStyle: tempCharacterStyle(tempVisitorSeed, targetDesk.characterStyle)
          });
        }
      }
    }
    const agents = [...deskAssignments.values(), ...dynamicAgents];
    const counts = {
      total: agents.length,
      working: agents.filter((a) => a.status === "working").length,
      idle: agents.filter((a) => a.status === "idle").length,
      error: agents.filter((a) => a.status === "error").length,
      canceled: agents.filter((a) => a.status === "canceled").length
    };
    const agentWingZones = ["principal", "odoo", "cisco", "creativo"];
    const zones = agentWingZones.map((zoneId) => {
      const meta = ZONE_METADATA[zoneId];
      const inZone = agents.filter((a) => a.zone === zoneId);
      return {
        ...meta,
        total: inZone.length,
        working: inZone.filter((a) => a.status === "working").length,
        idle: inZone.filter((a) => a.status === "idle").length,
        error: inZone.filter((a) => a.status === "error").length,
        canceled: inZone.filter((a) => a.status === "canceled").length
      };
    });
    const recentEvents = mergedTranscripts.slice(0, 8).map((t) => {
      const classified = classifyAgentZone({
        title: t.title,
        activeTool: t.activeTool,
        recentTools: t.recentTools,
        contentSample: t.contentSample,
        currentTurnText: t.currentTurnSample,
        currentTurnTools: t.currentTurnTools
      });
      return {
        id: `live-${t.conversationId}-${t.stepsCount}`,
        timestamp: t.lastUpdatedAt,
        agentName: classified.displayName || ZONE_METADATA[classified.zone].name,
        zone: classified.zone,
        message: `${t.currentAction} (${t.title})`,
        level: t.status === "canceled" ? "canceled" : t.status === "error" ? "error" : t.status === "working" ? "work" : "info"
      };
    });
    const dailyLog = [...mergedTranscripts].sort((a, b) => b.mtimeMs - a.mtimeMs).filter((t) => t.hasHumanTurn || t.status !== "idle").slice(0, 15).map((t) => {
      const classified = classifyAgentZone({
        title: t.title,
        activeTool: t.activeTool,
        recentTools: t.recentTools,
        contentSample: t.contentSample,
        currentTurnText: t.currentTurnSample,
        currentTurnTools: t.currentTurnTools
      });
      const timeline = buildTurnTimeline(t.lastTurnSteps ?? t.steps, nowMs);
      const outcome = t.status === "canceled" ? "canceled" : t.status === "error" ? "error" : t.status === "working" ? "working" : "done";
      return {
        id: `day-${t.conversationId}`,
        timestamp: t.lastUpdatedAt,
        agentName: classified.displayName || ZONE_METADATA[classified.zone].name,
        zone: classified.zone,
        title: t.title,
        actionSummary: t.currentAction,
        durationMs: timeline.totalTurnDurationMs,
        outcome,
        workspaceLabel: t.workspaceLabel ?? null
      };
    });
    const hookHealth = this.getHookTelemetryHealth(hookSessions, nowMs);
    const pluginHealth = {
      version: "1.5.0",
      hooksFileExists: hookHealth.hooksFileExists,
      lastHookEventAt: hookHealth.lastHookEventAt,
      lastHookAgeSec: hookHealth.lastHookAgeSec,
      activeHookSessions: hookHealth.activeHookSessions,
      brainDirsConnected: brainDirs.filter((d) => d.exists).length,
      transcriptsCount: mergedTranscripts.length,
      sidecarsCount: automations.length,
      customAgentsCount: customDefs.length,
      sseSupported: false
    };
    return {
      generatedAt: nowIso,
      dataMode: "live",
      liveAvailable: mergedTranscripts.length > 0 || automations.length > 0 || customDefs.length > 0 || brainDirs.some((d) => d.exists),
      brainDirs,
      preferences: preferences2,
      counts,
      zones,
      agents,
      automations: automationAgents,
      recentEvents,
      dailyLog,
      pluginHealth
    };
  }
  getConversationDetail(agentId, preferences2) {
    const snapshot = this.buildLiveSnapshot(preferences2);
    const agent = [...snapshot.agents, ...snapshot.automations].find(
      (a) => a.id === agentId || a.conversationId === agentId || a.deskId === agentId
    );
    if (!agent) return null;
    const parsed = this.lastParsed.find(
      (t) => t.conversationId === agent.conversationId || t.conversationId === agent.parentConversationId
    );
    const customNames = this.discoverCustomAgentDefinitions().map((d) => d.name);
    const mergedDefined = Array.from(/* @__PURE__ */ new Set([...parsed?.definedSubagents ?? [], ...customNames]));
    const timelineSteps = parsed?.lastTurnSteps ?? parsed?.steps ?? [];
    const { turnTimeline, totalTurnDurationMs } = buildTurnTimeline(timelineSteps);
    const contextHealth = computeContextHealth(
      parsed?.stepsCount ?? agent.stepsCount,
      parsed?.fileSize ?? 0,
      turnTimeline,
      totalTurnDurationMs
    );
    const skills = agent.skills ?? getDefaultSkillsForAgent(agent.deskId, agent.zone);
    return {
      agent,
      transcriptPath: parsed?.transcriptPath ?? null,
      steps: parsed?.steps ?? [],
      turnTimeline,
      totalTurnDurationMs,
      contextHealth,
      skills,
      definedSubagents: mergedDefined,
      invokedSubagents: parsed?.invokedSubagents ?? agent.subagents
    };
  }
};

// src/server/demo-simulator.ts
var customDemoAutomations = [];
var demoAutomationPausedOverrides = /* @__PURE__ */ new Map();
var demoAutomationDeletedIds = /* @__PURE__ */ new Set();
var DEMO_SCRIPTS = {
  "desk-principal-boss": [
    {
      status: "working",
      action: "Delegando auditor\xEDa Odoo y revisi\xF3n Cisco",
      tool: "invoke_subagent",
      title: "Orquestaci\xF3n diaria: ERP + Red + Branding",
      summary: "Coordinando 3 flujos en paralelo: cierre contable Odoo, validaci\xF3n de rutas BGP en Cisco y banner de release."
    },
    {
      status: "working",
      action: "Editando plan de despliegue en workspace",
      tool: "replace_file_content",
      title: "Orquestaci\xF3n diaria: ERP + Red + Branding",
      summary: "Consolidando resultados de los subagentes y preparando checklist final para producci\xF3n."
    },
    {
      status: "idle",
      action: "Tomando caf\xE9 \xB7 esperando nuevas \xF3rdenes",
      tool: null,
      title: "Orquestaci\xF3n diaria: ERP + Red + Branding",
      summary: "Todas las tareas delegadas reportaron avance. Listo para el siguiente prompt."
    }
  ],
  "desk-odoo-qa": [
    {
      status: "working",
      action: "Browser QA: verificando flujo de facturaci\xF3n",
      tool: "browser",
      title: "Auditor\xEDa QA m\xF3dulo account_move Odoo 18",
      summary: "Recorriendo creaci\xF3n de factura, notas de cr\xE9dito y validaci\xF3n fiscal en entorno staging."
    },
    {
      status: "working",
      action: "Capturando evidencia de permisos contables",
      tool: "browser",
      title: "Auditor\xEDa QA m\xF3dulo account_move Odoo 18",
      summary: "Comprobando reglas de registro multi-compa\xF1\xEDa y roles de usuario auditor."
    },
    {
      status: "idle",
      action: "Pausa de caf\xE9 \xB7 14/14 pruebas QA verdes",
      tool: null,
      title: "Auditor\xEDa QA m\xF3dulo account_move Odoo 18",
      summary: "Suite QA completada sin regresiones visuales ni errores RPC."
    }
  ],
  "desk-odoo-finanzas": [
    {
      status: "working",
      action: "Generando reporte flujo de caja Q4",
      tool: "browser",
      title: "Reportes Financieros & Conciliaci\xF3n Bancaria",
      summary: "Exportando libro mayor y validando descuadres en cuentas por cobrar de noviembre-diciembre."
    },
    {
      status: "idle",
      action: "En espera \xB7 reporte financiero listo",
      tool: null,
      title: "Reportes Financieros & Conciliaci\xF3n Bancaria",
      summary: "Conciliaci\xF3n completada al 100%. Balance cuadrado y listo para revisi\xF3n gerencial."
    },
    {
      status: "working",
      action: "Auditando impuestos retenidos en Odoo",
      tool: "browser",
      title: "Reportes Financieros & Conciliaci\xF3n Bancaria",
      summary: "Contrastando retenciones de IVA frente al reporte mensual oficial."
    }
  ],
  "desk-cisco-analista": [
    {
      status: "working",
      action: "Analizando vecinos BGP y latencia WAN",
      tool: "run_command",
      title: "Monitoreo en vivo Core Cisco IOS-XE",
      summary: "Inspeccionando tablas de enrutamiento, utilizaci\xF3n de CPU y estado de interfaces trunk."
    },
    {
      status: "working",
      action: "Correlacionando logs syslog de enlace backup",
      tool: "view_file",
      title: "Monitoreo en vivo Core Cisco IOS-XE",
      summary: "Revisando flaps intermitentes en GigabitEthernet0/0/2 durante ventana de tr\xE1fico pico."
    },
    {
      status: "working",
      action: "Validando SLA IP hacia sucursal norte",
      tool: "run_command",
      title: "Monitoreo en vivo Core Cisco IOS-XE",
      summary: "Latencia estable en 11ms, 0% p\xE9rdida de paquetes tras ajuste de QoS."
    }
  ],
  "desk-cisco-sandbox": [
    {
      status: "working",
      action: "Ejecutando playbook VLAN en sandbox",
      tool: "run_command",
      title: "Laboratorio Sandbox: segmentaci\xF3n VLAN 40",
      summary: "Aplicando plantilla Netmiko en entorno aislado antes de ventana de mantenimiento."
    },
    {
      status: "error",
      action: "Alerta: conflicto de subred en VLAN 40",
      tool: "run_command",
      title: "Laboratorio Sandbox: segmentaci\xF3n VLAN 40",
      summary: "Se detect\xF3 solapamiento con 10.40.0.0/24 en router R2-LAB. Rollback autom\xE1tico ejecutado.",
      errorMessage: "Cisco IOS % 10.40.0.0 overlaps with Vlan14 (exit code 1)"
    },
    {
      status: "working",
      action: "Re-probando subred 10.42.0.0/24 limpia",
      tool: "run_command",
      title: "Laboratorio Sandbox: segmentaci\xF3n VLAN 40",
      summary: "Corregido direccionamiento en laboratorio; pruebas de conectividad ping/traceroute en curso."
    }
  ],
  "desk-cisco-revisor": [
    {
      status: "idle",
      action: "Tomando caf\xE9 \xB7 aguardando diff de ACL",
      tool: null,
      title: "Revisi\xF3n T\xE9cnica de Hardening Cisco",
      summary: "Esperando salida del ejecutor_sandbox para auditar listas de control de acceso y SSH v2."
    },
    {
      status: "working",
      action: "Auditando ACL perimetral y zero-trust",
      tool: "view_file",
      title: "Revisi\xF3n T\xE9cnica de Hardening Cisco",
      summary: "Verificando que no existan reglas permit any any ni puertos de gesti\xF3n expuestos."
    },
    {
      status: "idle",
      action: "Revisi\xF3n aprobada \xB7 reporte firmado",
      tool: null,
      title: "Revisi\xF3n T\xE9cnica de Hardening Cisco",
      summary: "Cumplimiento 98/100 con gu\xEDa CIS Cisco IOS-XE."
    }
  ],
  "desk-creativo-gen": [
    {
      status: "working",
      action: "Generando mockup dashboard ejecutivo",
      tool: "generate_image",
      title: "Assets visuales para presentaci\xF3n Q4",
      summary: "Renderizando ilustraci\xF3n isom\xE9trica y banners limpios para el portal interno."
    },
    {
      status: "idle",
      action: "En rinc\xF3n creativo \xB7 bocetando ideas",
      tool: null,
      title: "Assets visuales para presentaci\xF3n Q4",
      summary: "3 variaciones exportadas en alta resoluci\xF3n listas para elegir."
    },
    {
      status: "working",
      action: "Generando \xEDconos de estado para m\xF3dulos",
      tool: "generate_image",
      title: "Assets visuales para presentaci\xF3n Q4",
      summary: "Creando set consistente de ilustraciones para Odoo y topolog\xEDa de red."
    }
  ]
};
var WORKSPACE_BY_ZONE = {
  principal: "Officeagents",
  odoo: "Odoo-18-Prod",
  cisco: "Cisco-Core-BO",
  creativo: "Brand-Studio",
  automatizaciones: "Cron-Workers"
};
function buildDemoSnapshot(preferences2, nowMs = Date.now()) {
  const tick = Math.floor(nowMs / 7e3);
  const nowIso = new Date(nowMs).toISOString();
  const agents = DEFAULT_OFFICE_ROSTER.map((desk, idx) => {
    const phases = DEMO_SCRIPTS[desk.deskId] ?? [];
    const phase = phases[(tick + idx) % Math.max(phases.length, 1)] ?? {
      status: "idle",
      action: "En espera",
      tool: null,
      title: desk.role,
      summary: "Listo para trabajar."
    };
    const isBoss = desk.zone === "principal";
    const stepsCount = 14 + (tick + idx * 3) % 28;
    return {
      id: `demo-${desk.deskId}`,
      deskId: desk.deskId,
      name: desk.name,
      role: desk.role,
      zone: desk.zone,
      status: phase.status,
      turnState: phase.status === "working" ? "tool" : phase.status === "error" ? "error" : "idle",
      currentAction: phase.action,
      activeTool: phase.tool,
      conversationId: `demo-conv-${desk.deskId}`,
      parentConversationId: isBoss ? null : "demo-conv-desk-principal-boss",
      conversationTitle: phase.title,
      summary: phase.summary,
      subagentsCount: isBoss ? 6 : 0,
      subagents: isBoss ? DEFAULT_OFFICE_ROSTER.slice(1).map((sub) => ({
        conversationId: `demo-conv-${sub.deskId}`,
        typeName: sub.zone === "odoo" ? "browser" : sub.name,
        role: sub.role,
        promptSnippet: `Subagente activo en ${ZONE_METADATA[sub.zone].name}`,
        zone: sub.zone,
        status: "working"
      })) : [],
      lastUpdatedAt: nowIso,
      sourceApp: "demo",
      errorMessage: phase.errorMessage ?? null,
      stepsCount,
      isSubagent: !isBoss,
      awaitingConfirmation: desk.deskId === "desk-odoo-finanzas" && phase.status === "working" && tick % 2 === 0,
      thinkingSinceMs: null,
      isSwarm: false,
      workspaceLabel: WORKSPACE_BY_ZONE[desk.zone],
      contextLevel: computeContextHealth(stepsCount, stepsCount * 4200).level,
      skills: getDefaultSkillsForAgent(desk.deskId, desk.zone),
      characterStyle: desk.characterStyle
    };
  });
  const mailPaused = demoAutomationPausedOverrides.get("demo-mail") ?? false;
  const ciscoPaused = demoAutomationPausedOverrides.get("demo-cisco") ?? false;
  const mailWorking = !mailPaused && tick % 3 === 0;
  const netWorking = !ciscoPaused && tick % 4 === 1;
  const mailNext = computeNextCronRun("0 8 * * *", mailPaused, new Date(nowMs));
  const netNext = computeNextCronRun("*/30 * * * *", ciscoPaused, new Date(nowMs));
  const customAutoAgents = customDemoAutomations.map((c, cIdx) => {
    const paused = demoAutomationPausedOverrides.get(c.id) ?? c.paused;
    const schedLabel = formatCronSchedule(c.cron);
    const next = computeNextCronRun(c.cron, paused, new Date(nowMs));
    return {
      id: `auto-${c.id}`,
      deskId: `desk-auto-${c.id}`,
      name: c.name,
      role: `Automatizaci\xF3n \xB7 ${schedLabel}`,
      zone: "automatizaciones",
      status: "idle",
      turnState: "idle",
      currentAction: paused ? "\u23F8 Automatizaci\xF3n pausada" : `\u23F0 ${schedLabel} \xB7 en espera`,
      activeTool: null,
      conversationId: null,
      parentConversationId: null,
      conversationTitle: `Cron: ${c.cron}`,
      summary: c.prompt,
      subagentsCount: 0,
      subagents: [],
      lastUpdatedAt: c.createdAt,
      sourceApp: "demo",
      errorMessage: null,
      stepsCount: 1,
      isSubagent: false,
      awaitingConfirmation: false,
      thinkingSinceMs: null,
      isSwarm: false,
      workspaceLabel: "Anexo-Local",
      skills: getDefaultSkillsForAgent(c.name, "automatizaciones"),
      automationMeta: {
        id: c.id,
        cron: c.cron,
        scheduleLabel: schedLabel,
        paused,
        propType: classifyAutomationProp(`${c.name} ${c.prompt}`),
        lastRunAt: null,
        nextRunAt: next.nextRunAt,
        nextRunInLabel: next.nextRunInLabel,
        source: "local",
        prompt: c.prompt
      },
      characterStyle: {
        shirt: cIdx % 2 === 0 ? "#dbeafe" : "#dcfce7",
        hair: "#3f2e21",
        skin: "#f2c9a0",
        tie: "#7c3aed",
        accessory: "badge"
      }
    };
  });
  const rawAutomations = [
    {
      id: "demo-auto-mail",
      deskId: "desk-auto-demo-mail",
      name: "Resumen Correos",
      role: "Automatizaci\xF3n \xB7 Diario 08:00",
      zone: "automatizaciones",
      status: mailWorking ? "working" : "idle",
      turnState: mailWorking ? "tool" : "idle",
      currentAction: mailPaused ? "\u23F8 Automatizaci\xF3n pausada" : mailWorking ? "\u23F0 Resumiendo bandeja de entrada" : "\u23F0 Diario 08:00 \xB7 en espera",
      activeTool: mailWorking ? "schedule" : null,
      conversationId: "demo-conv-auto-mail",
      parentConversationId: null,
      conversationTitle: "Cron: 0 8 * * * (Gmail)",
      summary: "Lee los correos prioritarios de las \xFAltimas 24h y entrega resumen ejecutivo al Escritorio Principal.",
      subagentsCount: 0,
      subagents: [],
      lastUpdatedAt: nowIso,
      sourceApp: "demo",
      errorMessage: null,
      stepsCount: 6,
      isSubagent: false,
      awaitingConfirmation: false,
      thinkingSinceMs: null,
      isSwarm: false,
      workspaceLabel: "Gmail-Digest",
      skills: getDefaultSkillsForAgent("Resumen Correos", "automatizaciones"),
      automationMeta: {
        id: "demo-mail",
        cron: "0 8 * * *",
        scheduleLabel: "Diario 08:00",
        paused: mailPaused,
        propType: "mail",
        lastRunAt: nowIso,
        nextRunAt: mailNext.nextRunAt,
        nextRunInLabel: mailNext.nextRunInLabel,
        source: "local",
        prompt: "Resumir correos urgentes diarios a las 08:00"
      },
      characterStyle: {
        shirt: "#e0e7ff",
        hair: "#3f2e21",
        skin: "#f2c9a0",
        tie: "#6d28d9",
        accessory: "badge"
      }
    },
    {
      id: "demo-auto-cisco",
      deskId: "desk-auto-demo-cisco",
      name: "Salud Red WAN",
      role: "Automatizaci\xF3n \xB7 Cada 30 min",
      zone: "automatizaciones",
      status: netWorking ? "working" : "idle",
      turnState: netWorking ? "tool" : "idle",
      currentAction: ciscoPaused ? "\u23F8 Automatizaci\xF3n pausada" : netWorking ? "\u23F0 Verificando latencia routers" : "\u23F0 Cada 30 min \xB7 en espera",
      activeTool: netWorking ? "run_command" : null,
      conversationId: "demo-conv-auto-cisco",
      parentConversationId: null,
      conversationTitle: "Cron: */30 * * * * (Cisco)",
      summary: "Ejecuta ping/BGP check peri\xF3dico sobre los enlaces troncales y alerta ante p\xE9rdidas.",
      subagentsCount: 0,
      subagents: [],
      lastUpdatedAt: nowIso,
      sourceApp: "demo",
      errorMessage: null,
      stepsCount: 9,
      isSubagent: false,
      awaitingConfirmation: false,
      thinkingSinceMs: null,
      isSwarm: false,
      workspaceLabel: "Cisco-Core-BO",
      skills: getDefaultSkillsForAgent("Salud Red WAN", "automatizaciones"),
      automationMeta: {
        id: "demo-cisco",
        cron: "*/30 * * * *",
        scheduleLabel: "Cada 30 min",
        paused: ciscoPaused,
        propType: "network",
        lastRunAt: nowIso,
        nextRunAt: netNext.nextRunAt,
        nextRunInLabel: netNext.nextRunInLabel,
        source: "local",
        prompt: "Verificar latencia WAN y vecinos BGP cada 30 minutos"
      },
      characterStyle: {
        shirt: "#fef3c7",
        hair: "#1f2937",
        skin: "#e8b892",
        tie: "#b45309",
        accessory: "glasses"
      }
    },
    ...customAutoAgents
  ];
  const activeRawAutomations = rawAutomations.filter(
    (a) => !demoAutomationDeletedIds.has(a.automationMeta?.id ?? a.id)
  );
  const automations = preferences2.hidePausedAutomations ? activeRawAutomations.filter((a) => !a.automationMeta?.paused) : activeRawAutomations;
  const counts = {
    total: agents.length,
    working: agents.filter((a) => a.status === "working").length,
    idle: agents.filter((a) => a.status === "idle").length,
    error: agents.filter((a) => a.status === "error").length,
    canceled: agents.filter((a) => a.status === "canceled").length
  };
  const agentWingZones = ["principal", "odoo", "cisco", "creativo"];
  const zones = agentWingZones.map((zoneId) => {
    const meta = ZONE_METADATA[zoneId];
    const inZone = agents.filter((a) => a.zone === zoneId);
    return {
      ...meta,
      total: inZone.length,
      working: inZone.filter((a) => a.status === "working").length,
      idle: inZone.filter((a) => a.status === "idle").length,
      error: inZone.filter((a) => a.status === "error").length,
      canceled: inZone.filter((a) => a.status === "canceled").length
    };
  });
  const recentEvents = agents.slice(0, 6).map((a, i) => ({
    id: `demo-ev-${tick}-${i}`,
    timestamp: new Date(nowMs - i * 18e3).toISOString(),
    agentName: a.name,
    zone: a.zone,
    message: a.currentAction,
    level: a.status === "error" ? "error" : a.status === "working" ? "work" : "info"
  }));
  const dailyLog = agents.slice(0, 6).map((a, i) => ({
    id: `demo-day-${a.deskId}`,
    timestamp: new Date(nowMs - i * 42e4).toISOString(),
    agentName: a.name,
    zone: a.zone,
    title: a.conversationTitle,
    actionSummary: a.currentAction,
    durationMs: (i + 1) * 18500,
    outcome: a.status === "error" ? "error" : a.status === "working" ? "working" : "done",
    workspaceLabel: a.workspaceLabel ?? null
  }));
  return {
    generatedAt: nowIso,
    dataMode: "demo",
    liveAvailable: false,
    brainDirs: [],
    preferences: preferences2,
    counts,
    zones,
    agents,
    automations,
    recentEvents,
    dailyLog,
    pluginHealth: {
      version: "1.5.0",
      hooksFileExists: true,
      lastHookEventAt: nowIso,
      lastHookAgeSec: 2,
      activeHookSessions: counts.working,
      brainDirsConnected: 0,
      transcriptsCount: agents.length,
      sidecarsCount: automations.length,
      customAgentsCount: 6,
      sseSupported: false
    }
  };
}
function buildDemoConversationDetail(agentId, preferences2) {
  const snapshot = buildDemoSnapshot(preferences2);
  const agent = [...snapshot.agents, ...snapshot.automations].find(
    (a) => a.id === agentId || a.conversationId === agentId || a.deskId === agentId
  );
  if (!agent) return null;
  const now = Date.now();
  const steps = [
    {
      stepIndex: 0,
      type: "USER_INPUT",
      source: "USER_EXPLICIT",
      status: "DONE",
      createdAt: new Date(now - 24e4).toISOString(),
      summary: agent.conversationTitle,
      toolNames: [],
      isError: false
    },
    {
      stepIndex: 1,
      type: "PLANNER_RESPONSE",
      source: "MODEL",
      status: "DONE",
      createdAt: new Date(now - 18e4).toISOString(),
      summary: "Plan inicial trazado y contexto verificado.",
      toolNames: agent.activeTool ? [agent.activeTool] : ["view_file"],
      isError: false
    },
    {
      stepIndex: 2,
      type: agent.activeTool ? agent.activeTool.toUpperCase() : agent.status === "idle" ? "PLANNER_RESPONSE" : "GENERIC",
      source: agent.activeTool || agent.status !== "idle" ? "SYSTEM" : "MODEL",
      status: agent.status === "error" ? "ERROR" : agent.status === "working" ? "RUNNING" : "DONE",
      createdAt: new Date(now - 25e3).toISOString(),
      summary: agent.errorMessage ?? agent.summary,
      toolNames: agent.activeTool ? [agent.activeTool] : [],
      isError: agent.status === "error"
    }
  ];
  const { turnTimeline, totalTurnDurationMs } = buildTurnTimeline(steps, now);
  const contextHealth = computeContextHealth(agent.stepsCount, agent.stepsCount * 4200, turnTimeline, totalTurnDurationMs);
  const skills = agent.skills ?? getDefaultSkillsForAgent(agent.deskId, agent.zone);
  return {
    agent,
    transcriptPath: null,
    steps,
    turnTimeline,
    totalTurnDurationMs,
    contextHealth,
    skills,
    definedSubagents: ["analista_en_vivo", "ejecutor_sandbox", "revisor_tecnico"],
    invokedSubagents: agent.subagents
  };
}

// src/server/environment-service.ts
import fs2 from "node:fs";
import path2 from "node:path";
var BOLIVIA_OFFSET_MS = 4 * 36e5;
var WEATHER_REFRESH_INTERVAL_MS = 30 * 6e4;
var NETWORK_TIMEOUT_MS = 2500;
var MAX_SEEN_TURN_KEYS = 200;
var MAX_PERSISTED_EVENTS = 20;
var MAX_PERSISTED_DAILY_LOG = 15;
var SANTA_CRUZ_GEO = {
  lat: -17.7833,
  lon: -63.1821,
  cityLabel: "Santa Cruz, BO"
};
var SEASONAL_EVENT_NAMES = {
  none: "Normal",
  ano_nuevo: "A\xF1o Nuevo",
  carnaval_bo: "Carnaval Cruce\xF1o",
  dia_trabajo: "D\xEDa del Trabajo",
  ano_nuevo_andino: "A\xF1o Nuevo Andino Amaz\xF3nico Chaque\xF1o",
  patria_bo_6ago: "Fiestas Patrias Bolivia",
  santa_cruz_24sep: "Efem\xE9rides de Santa Cruz \xB7 Estilo Camba",
  halloween: "Halloween",
  navidad: "Navidad"
};
var DUNDIE_DEFINITIONS = [
  {
    id: "dundie-orchestrator",
    title: "Primer Subagente",
    description: "Invocaste o activaste tu primer subagente en la oficina.",
    target: 1,
    getProgress: (s) => s.subagentsSummonedCount
  },
  {
    id: "dundie-odoo",
    title: "Maestro Contable Odoo",
    description: "Completaste 5 tareas en el Ala Odoo ERP.",
    target: 5,
    getProgress: (s) => s.odooTasksCount
  },
  {
    id: "dundie-cisco",
    title: "Guardi\xE1n Cisco IOS",
    description: "Completaste 5 tareas en el Ala Redes / Cisco.",
    target: 5,
    getProgress: (s) => s.ciscoTasksCount
  },
  {
    id: "dundie-survivor",
    title: "Sobreviviente de Explosiones",
    description: "Sobreviviste a 3 explosiones de monitor por cancelaci\xF3n.",
    target: 3,
    getProgress: (s) => s.totalExplosions
  },
  {
    id: "dundie-swarm",
    title: "Director de Enjambre",
    description: "Completaste una misi\xF3n coordinada en modo Swarm.",
    target: 1,
    getProgress: (s) => s.swarmsCompletedCount
  },
  {
    id: "dundie-nightowl",
    title: "B\xFAho Nocturno",
    description: "Trabajaste con agentes en horario nocturno Bolivia (22:00\u201305:00).",
    target: 1,
    getProgress: (s) => s.nightOwlCount
  }
];
function getBoliviaClock(now) {
  const boDate = new Date(now.getTime() - BOLIVIA_OFFSET_MS);
  const year = boDate.getUTCFullYear();
  const month = boDate.getUTCMonth() + 1;
  const day = boDate.getUTCDate();
  const dow = boDate.getUTCDay();
  const hour = boDate.getUTCHours();
  const minute = boDate.getUTCMinutes();
  const minutesOfDay = hour * 60 + minute;
  const boliviaTimeHHMM = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
  const dateStrBo = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const isBoliviaLunchHour = minutesOfDay >= 12 * 60 + 30 && minutesOfDay < 14 * 60;
  const dayPeriod = minutesOfDay >= 6 * 60 && minutesOfDay < 12 * 60 + 30 ? "morning" : minutesOfDay >= 12 * 60 + 30 && minutesOfDay < 19 * 60 ? "afternoon" : "night";
  const isCasualFriday = dow === 5;
  return {
    year,
    month,
    day,
    dow,
    hour,
    minute,
    boliviaTimeHHMM,
    dateStrBo,
    isBoliviaLunchHour,
    dayPeriod,
    isCasualFriday
  };
}
function diffCalendarDaysBo(fromDateStr, toDateStr) {
  const parseUtcMidnight = (dateStr) => {
    const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return null;
    return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  };
  const fromMs = parseUtcMidnight(fromDateStr);
  const toMs = parseUtcMidnight(toDateStr);
  if (fromMs === null || toMs === null) return 0;
  return Math.max(0, Math.round((toMs - fromMs) / 864e5));
}
function resolveCalendarEvent(month, day) {
  if (month === 12 && day >= 18 && day <= 19) return { eventId: "navidad", phase: "decorating" };
  if (month === 12 && day >= 20 && day <= 26) return { eventId: "navidad", phase: "decorated" };
  if (month === 12 && day >= 27 && day <= 28) return { eventId: "ano_nuevo", phase: "decorating" };
  if (month === 12 && day >= 29 && day <= 31 || month === 1 && day >= 1 && day <= 2) {
    return { eventId: "ano_nuevo", phase: "decorated" };
  }
  if (month === 2 && day >= 10 && day <= 11) return { eventId: "carnaval_bo", phase: "decorating" };
  if (month === 2 && day >= 12 && day <= 19) return { eventId: "carnaval_bo", phase: "decorated" };
  if (month === 4 && day >= 24 && day <= 25) return { eventId: "dia_trabajo", phase: "decorating" };
  if (month === 4 && day >= 26 && day <= 30 || month === 5 && day === 1) {
    return { eventId: "dia_trabajo", phase: "decorated" };
  }
  if (month === 6 && day >= 14 && day <= 15) return { eventId: "ano_nuevo_andino", phase: "decorating" };
  if (month === 6 && day >= 16 && day <= 22) return { eventId: "ano_nuevo_andino", phase: "decorated" };
  if (month === 7 && day >= 30 && day <= 31) return { eventId: "patria_bo_6ago", phase: "decorating" };
  if (month === 8 && day >= 1 && day <= 7) return { eventId: "patria_bo_6ago", phase: "decorated" };
  if (month === 9 && day >= 17 && day <= 18) return { eventId: "santa_cruz_24sep", phase: "decorating" };
  if (month === 9 && day >= 19 && day <= 25) return { eventId: "santa_cruz_24sep", phase: "decorated" };
  if (month === 10 && day >= 24 && day <= 25) return { eventId: "halloween", phase: "decorating" };
  if (month === 10 && day >= 26 && day <= 31 || month === 11 && day === 1) {
    return { eventId: "halloween", phase: "decorated" };
  }
  return { eventId: "none", phase: "none" };
}
var OVERRIDE_DEFAULT_TEMPS = {
  clear: 28,
  partly_cloudy: 26,
  cloudy: 23,
  windy: 17,
  drizzle: 21,
  rain: 19,
  storm: 17,
  hail: 14,
  fog: 15,
  snow: 1,
  rainbow: 24,
  heatwave: 40,
  apocalypse: 45,
  tornado: 16,
  meteor_shower: 18,
  ice_age: -8,
  eclipse: 20,
  snow_fog: 12
};
function mapWmoWeatherCode(code, opts) {
  const temp = opts?.temperatureC;
  const wind = opts?.windSpeedKmh ?? 0;
  const isDay = opts?.isDay ?? true;
  if (wind >= 52) return "tornado";
  if (code === 96 || code === 99) return "hail";
  if (code === 95) return "storm";
  if (code >= 71 && code <= 77 || code === 85 || code === 86) {
    if (typeof temp === "number" && temp <= 0 || wind >= 30) return "ice_age";
    return "snow";
  }
  if (code >= 61 && code <= 67 || code >= 80 && code <= 82) return "rain";
  if (code >= 51 && code <= 57) return "drizzle";
  if (code === 45 || code === 48) return "fog";
  if (wind >= 28) return "windy";
  if (code === 3) return "cloudy";
  if (code === 2) return "partly_cloudy";
  if (code === 0 || code === 1) {
    if (typeof temp === "number" && temp >= 37 && isDay) return "heatwave";
    const wasWet = opts?.prevCondition === "rain" || opts?.prevCondition === "storm" || opts?.prevCondition === "drizzle" || opts?.prevCondition === "hail";
    if (wasWet && isDay) return "rainbow";
    return "clear";
  }
  return "cloudy";
}
function createEmptyStats() {
  return {
    firstSeenDateBo: "",
    lastExplosionDateBo: null,
    bestDaysWithoutExplosion: 0,
    totalExplosions: 0,
    principalTasksCount: 0,
    odooTasksCount: 0,
    ciscoTasksCount: 0,
    creativeTasksCount: 0,
    automationTasksCount: 0,
    swarmsCompletedCount: 0,
    subagentsSummonedCount: 0,
    nightOwlCount: 0,
    dundieUnlockedAt: {},
    seenTurnKeys: [],
    dailyZoneCountsBo: {},
    deskTaskCounts: {},
    hourlyCountsBo: Array.from({ length: 24 }, () => 0)
  };
}
var EnvironmentService = class {
  dataDir;
  weatherCachePath;
  statsPath;
  historyPath;
  weatherCache = {};
  weatherRefreshInFlight = null;
  lastWeatherAttemptMs = 0;
  lastWeatherAttemptKey = "";
  stats = createEmptyStats();
  activityHistory = { recentEvents: [], dailyLog: [] };
  constructor(dataDir2) {
    this.dataDir = dataDir2;
    this.weatherCachePath = path2.join(dataDir2, "weather-cache.json");
    this.statsPath = path2.join(dataDir2, "office-stats.json");
    this.historyPath = path2.join(dataDir2, "recent-history.json");
    this.loadWeatherCache();
    this.loadStats();
    this.loadActivityHistory();
  }
  isNetworkDisabled() {
    return process.env.AI_OFFICE_DISABLE_NET === "1" || process.env.NODE_ENV === "test";
  }
  loadWeatherCache() {
    try {
      if (fs2.existsSync(this.weatherCachePath)) {
        const raw = JSON.parse(fs2.readFileSync(this.weatherCachePath, "utf8"));
        if (raw && typeof raw === "object") {
          this.weatherCache = raw;
        }
      }
    } catch {
      this.weatherCache = {};
    }
  }
  saveWeatherCache() {
    try {
      fs2.mkdirSync(this.dataDir, { recursive: true });
      fs2.writeFileSync(this.weatherCachePath, JSON.stringify(this.weatherCache, null, 2), "utf8");
    } catch {
    }
  }
  loadActivityHistory() {
    try {
      if (fs2.existsSync(this.historyPath)) {
        const raw = JSON.parse(fs2.readFileSync(this.historyPath, "utf8"));
        if (raw && typeof raw === "object") {
          this.activityHistory = {
            recentEvents: Array.isArray(raw.recentEvents) ? raw.recentEvents.slice(0, MAX_PERSISTED_EVENTS) : [],
            dailyLog: Array.isArray(raw.dailyLog) ? raw.dailyLog.slice(0, MAX_PERSISTED_DAILY_LOG) : []
          };
        }
      }
    } catch {
      this.activityHistory = { recentEvents: [], dailyLog: [] };
    }
  }
  saveActivityHistory() {
    try {
      fs2.mkdirSync(this.dataDir, { recursive: true });
      fs2.writeFileSync(this.historyPath, JSON.stringify(this.activityHistory, null, 2), "utf8");
    } catch {
    }
  }
  loadStats() {
    try {
      if (fs2.existsSync(this.statsPath)) {
        const raw = JSON.parse(fs2.readFileSync(this.statsPath, "utf8"));
        if (raw && typeof raw === "object") {
          this.stats = {
            firstSeenDateBo: typeof raw.firstSeenDateBo === "string" ? raw.firstSeenDateBo : "",
            lastExplosionDateBo: typeof raw.lastExplosionDateBo === "string" ? raw.lastExplosionDateBo : null,
            bestDaysWithoutExplosion: typeof raw.bestDaysWithoutExplosion === "number" && Number.isFinite(raw.bestDaysWithoutExplosion) ? Math.max(0, raw.bestDaysWithoutExplosion) : 0,
            totalExplosions: typeof raw.totalExplosions === "number" && Number.isFinite(raw.totalExplosions) ? Math.max(0, raw.totalExplosions) : 0,
            principalTasksCount: typeof raw.principalTasksCount === "number" && Number.isFinite(raw.principalTasksCount) ? Math.max(0, raw.principalTasksCount) : 0,
            odooTasksCount: typeof raw.odooTasksCount === "number" && Number.isFinite(raw.odooTasksCount) ? Math.max(0, raw.odooTasksCount) : 0,
            ciscoTasksCount: typeof raw.ciscoTasksCount === "number" && Number.isFinite(raw.ciscoTasksCount) ? Math.max(0, raw.ciscoTasksCount) : 0,
            creativeTasksCount: typeof raw.creativeTasksCount === "number" && Number.isFinite(raw.creativeTasksCount) ? Math.max(0, raw.creativeTasksCount) : 0,
            automationTasksCount: typeof raw.automationTasksCount === "number" && Number.isFinite(raw.automationTasksCount) ? Math.max(0, raw.automationTasksCount) : 0,
            swarmsCompletedCount: typeof raw.swarmsCompletedCount === "number" && Number.isFinite(raw.swarmsCompletedCount) ? Math.max(0, raw.swarmsCompletedCount) : 0,
            subagentsSummonedCount: typeof raw.subagentsSummonedCount === "number" && Number.isFinite(raw.subagentsSummonedCount) ? Math.max(0, raw.subagentsSummonedCount) : 0,
            nightOwlCount: typeof raw.nightOwlCount === "number" && Number.isFinite(raw.nightOwlCount) ? Math.max(0, raw.nightOwlCount) : 0,
            dundieUnlockedAt: raw.dundieUnlockedAt && typeof raw.dundieUnlockedAt === "object" ? { ...raw.dundieUnlockedAt } : {},
            seenTurnKeys: Array.isArray(raw.seenTurnKeys) ? raw.seenTurnKeys.filter((k) => typeof k === "string").slice(-MAX_SEEN_TURN_KEYS) : [],
            dailyZoneCountsBo: raw.dailyZoneCountsBo && typeof raw.dailyZoneCountsBo === "object" ? { ...raw.dailyZoneCountsBo } : {},
            deskTaskCounts: raw.deskTaskCounts && typeof raw.deskTaskCounts === "object" ? { ...raw.deskTaskCounts } : {},
            hourlyCountsBo: Array.isArray(raw.hourlyCountsBo) && raw.hourlyCountsBo.length === 24 ? raw.hourlyCountsBo.map((v) => typeof v === "number" && Number.isFinite(v) ? Math.max(0, v) : 0) : Array.from({ length: 24 }, () => 0)
          };
        }
      }
    } catch {
      this.stats = createEmptyStats();
    }
  }
  saveStats() {
    try {
      fs2.mkdirSync(this.dataDir, { recursive: true });
      fs2.writeFileSync(this.statsPath, JSON.stringify(this.stats, null, 2), "utf8");
    } catch {
    }
  }
  ensureStatsInitialized(now) {
    if (!this.stats.firstSeenDateBo) {
      this.stats.firstSeenDateBo = getBoliviaClock(now).dateStrBo;
      return true;
    }
    return false;
  }
  evaluateDundies(now) {
    let changed = false;
    const nowIso = now.toISOString();
    for (const def of DUNDIE_DEFINITIONS) {
      const progress = def.getProgress(this.stats);
      if (progress >= def.target && !this.stats.dundieUnlockedAt[def.id]) {
        this.stats.dundieUnlockedAt[def.id] = nowIso;
        changed = true;
      }
    }
    return changed;
  }
  computeWeeklyByZone(todayBo) {
    const totals = {
      principal: 0,
      odoo: 0,
      cisco: 0,
      creativo: 0,
      automatizaciones: 0
    };
    const dayKeys = Object.keys(this.stats.dailyZoneCountsBo || {});
    for (const dayKey of dayKeys) {
      const ageDays = diffCalendarDaysBo(dayKey, todayBo);
      if (ageDays > 6) continue;
      const bucket = this.stats.dailyZoneCountsBo[dayKey];
      if (!bucket) continue;
      totals.principal += bucket.principal ?? 0;
      totals.odoo += bucket.odoo ?? 0;
      totals.cisco += bucket.cisco ?? 0;
      totals.creativo += bucket.creativo ?? 0;
      totals.automatizaciones += bucket.automatizaciones ?? 0;
    }
    const sumWeekly = totals.principal + totals.odoo + totals.cisco + totals.creativo + totals.automatizaciones;
    if (sumWeekly === 0) {
      totals.principal = this.stats.principalTasksCount;
      totals.odoo = this.stats.odooTasksCount;
      totals.cisco = this.stats.ciscoTasksCount;
      totals.creativo = this.stats.creativeTasksCount;
      totals.automatizaciones = this.stats.automationTasksCount;
    }
    return totals;
  }
  pickEmployeeOfMonth() {
    const entries = Object.entries(this.stats.deskTaskCounts || {});
    let bestDeskId = "";
    let bestRec = null;
    for (const [deskId, rec] of entries) {
      if (!rec || rec.count <= 0) continue;
      if (!bestRec || rec.count > bestRec.count) {
        bestDeskId = deskId;
        bestRec = rec;
      }
    }
    if (!bestRec) {
      return {
        deskId: "desk-principal-boss",
        name: "Antigravity",
        role: "Orquestador Principal",
        zone: "principal",
        tasksCompleted: 0
      };
    }
    return {
      deskId: bestDeskId,
      name: bestRec.name,
      role: bestRec.role,
      zone: bestRec.zone,
      tasksCompleted: bestRec.count
    };
  }
  buildOfficeStats(now) {
    const todayBo = getBoliviaClock(now).dateStrBo;
    const anchor = this.stats.lastExplosionDateBo ?? (this.stats.firstSeenDateBo || todayBo);
    const daysWithoutExplosion = diffCalendarDaysBo(anchor, todayBo);
    const bestDaysWithoutExplosion = Math.max(this.stats.bestDaysWithoutExplosion, daysWithoutExplosion);
    const dundies = DUNDIE_DEFINITIONS.map((def) => {
      const progress = def.getProgress(this.stats);
      const unlockedAt = this.stats.dundieUnlockedAt[def.id] ?? null;
      const unlocked = Boolean(unlockedAt) || progress >= def.target;
      return {
        id: def.id,
        title: def.title,
        description: def.description,
        unlocked,
        unlockedAt,
        progress,
        target: def.target
      };
    });
    return {
      daysWithoutExplosion,
      bestDaysWithoutExplosion,
      lastExplosionDateBo: this.stats.lastExplosionDateBo,
      totalExplosions: this.stats.totalExplosions,
      odooTasksCount: this.stats.odooTasksCount,
      ciscoTasksCount: this.stats.ciscoTasksCount,
      creativeTasksCount: this.stats.creativeTasksCount,
      swarmsCompletedCount: this.stats.swarmsCompletedCount,
      subagentsSummonedCount: this.stats.subagentsSummonedCount,
      nightOwlCount: this.stats.nightOwlCount,
      dundies,
      weeklyByZone: this.computeWeeklyByZone(todayBo),
      hourlyActivity: [...this.stats.hourlyCountsBo],
      employeeOfTheMonth: this.pickEmployeeOfMonth()
    };
  }
  getSeasonalState(preferences2, now = /* @__PURE__ */ new Date()) {
    const clock = getBoliviaClock(now);
    const mode = preferences2?.seasonalMode ?? "auto";
    let eventId = "none";
    let phase = "none";
    if (mode === "none") {
      eventId = "none";
      phase = "none";
    } else if (mode === "preview_decorators") {
      eventId = clock.month === 12 ? "navidad" : "santa_cruz_24sep";
      phase = "decorating";
    } else if (mode !== "auto" && mode in SEASONAL_EVENT_NAMES) {
      eventId = mode;
      phase = "decorated";
    } else {
      const resolved = resolveCalendarEvent(clock.month, clock.day);
      eventId = resolved.eventId;
      phase = resolved.phase;
    }
    return {
      eventId,
      eventName: SEASONAL_EVENT_NAMES[eventId] ?? "Normal",
      phase,
      isCasualFriday: clock.isCasualFriday,
      isBoliviaLunchHour: clock.isBoliviaLunchHour,
      boliviaTimeHHMM: clock.boliviaTimeHHMM,
      dayPeriod: clock.dayPeriod
    };
  }
  getWeatherState(preferences2, now = /* @__PURE__ */ new Date()) {
    const clock = getBoliviaClock(now);
    const fallback = {
      condition: "clear",
      temperatureC: 28,
      cityLabel: SANTA_CRUZ_GEO.cityLabel,
      isDay: clock.dayPeriod !== "night",
      updatedAt: now.toISOString(),
      source: "fallback-bo"
    };
    const rawMode = preferences2?.weatherLocationMode ?? "auto";
    const customCity = (preferences2?.weatherCustomCity ?? "").trim();
    const effectiveMode = rawMode === "custom" && !customCity ? "bo" : rawMode;
    const requestKey = effectiveMode === "custom" ? `custom:${customCity.toLowerCase()}` : effectiveMode;
    const cachedEntry = this.weatherCache.weatherByKey?.[requestKey];
    const nowMs = now.getTime();
    const cacheAgeMs = cachedEntry ? nowMs - cachedEntry.fetchedAtMs : Infinity;
    if (!this.isNetworkDisabled() && !this.weatherRefreshInFlight && cacheAgeMs >= WEATHER_REFRESH_INTERVAL_MS && (requestKey !== this.lastWeatherAttemptKey || nowMs - this.lastWeatherAttemptMs >= WEATHER_REFRESH_INTERVAL_MS)) {
      this.lastWeatherAttemptMs = nowMs;
      this.lastWeatherAttemptKey = requestKey;
      this.weatherRefreshInFlight = this.refreshWeatherAsync(effectiveMode, customCity, requestKey, clock.dayPeriod).finally(
        () => {
          this.weatherRefreshInFlight = null;
        }
      );
    }
    const baseWeather = cachedEntry ? { ...cachedEntry.state } : fallback;
    const override = preferences2?.weatherOverride;
    if (override && override !== "auto") {
      return {
        ...baseWeather,
        condition: override,
        temperatureC: OVERRIDE_DEFAULT_TEMPS[override] ?? baseWeather.temperatureC,
        source: "override"
      };
    }
    return baseWeather;
  }
  async refreshWeatherAsync(mode, customCity, requestKey, dayPeriod) {
    try {
      let lat = SANTA_CRUZ_GEO.lat;
      let lon = SANTA_CRUZ_GEO.lon;
      let cityLabel = SANTA_CRUZ_GEO.cityLabel;
      let cacheDirty = false;
      if (mode === "auto") {
        if (this.weatherCache.ipGeo) {
          lat = this.weatherCache.ipGeo.lat;
          lon = this.weatherCache.ipGeo.lon;
          cityLabel = this.weatherCache.ipGeo.cityLabel;
        } else {
          try {
            const res = await fetch("https://ipwho.is/", { signal: AbortSignal.timeout(NETWORK_TIMEOUT_MS) });
            if (res.ok) {
              const data = await res.json();
              if (data && data.success !== false && typeof data.latitude === "number" && Number.isFinite(data.latitude) && typeof data.longitude === "number" && Number.isFinite(data.longitude)) {
                const city = typeof data.city === "string" ? data.city.trim() : "";
                const cc = typeof data.country_code === "string" ? data.country_code.trim() : "";
                cityLabel = city && cc ? `${city}, ${cc}` : city || SANTA_CRUZ_GEO.cityLabel;
                lat = data.latitude;
                lon = data.longitude;
                this.weatherCache.ipGeo = {
                  lat,
                  lon,
                  cityLabel,
                  fetchedAt: (/* @__PURE__ */ new Date()).toISOString()
                };
                cacheDirty = true;
              }
            }
          } catch {
          }
        }
      } else if (mode === "custom" && customCity) {
        const cityKey = customCity.toLowerCase();
        const existingGeo = this.weatherCache.customGeos?.[cityKey];
        if (existingGeo) {
          lat = existingGeo.lat;
          lon = existingGeo.lon;
          cityLabel = existingGeo.cityLabel;
        } else {
          try {
            const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(customCity)}&count=1&language=es&format=json`;
            const res = await fetch(url, { signal: AbortSignal.timeout(NETWORK_TIMEOUT_MS) });
            if (res.ok) {
              const data = await res.json();
              const first = data?.results?.[0];
              if (first && typeof first.latitude === "number" && Number.isFinite(first.latitude) && typeof first.longitude === "number" && Number.isFinite(first.longitude)) {
                const name = typeof first.name === "string" ? first.name.trim() : customCity;
                const cc = typeof first.country_code === "string" ? first.country_code.trim() : "";
                cityLabel = cc ? `${name}, ${cc}` : name;
                lat = first.latitude;
                lon = first.longitude;
                this.weatherCache.customGeos = {
                  ...this.weatherCache.customGeos ?? {},
                  [cityKey]: {
                    lat,
                    lon,
                    cityLabel,
                    fetchedAt: (/* @__PURE__ */ new Date()).toISOString()
                  }
                };
                cacheDirty = true;
              }
            }
          } catch {
          }
        }
      }
      const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,wind_speed_10m,is_day`;
      const weatherRes = await fetch(forecastUrl, { signal: AbortSignal.timeout(NETWORK_TIMEOUT_MS) });
      if (!weatherRes.ok) {
        if (cacheDirty) this.saveWeatherCache();
        return;
      }
      const forecastData = await weatherRes.json();
      const current = forecastData?.current;
      if (!current || typeof current !== "object") {
        if (cacheDirty) this.saveWeatherCache();
        return;
      }
      const temperatureC = typeof current.temperature_2m === "number" && Number.isFinite(current.temperature_2m) ? Math.round(current.temperature_2m) : 28;
      const weatherCode = typeof current.weather_code === "number" && Number.isFinite(current.weather_code) ? current.weather_code : 0;
      const windSpeedKmh = typeof current.wind_speed_10m === "number" && Number.isFinite(current.wind_speed_10m) ? Math.round(current.wind_speed_10m) : 0;
      const isDay = typeof current.is_day === "number" ? current.is_day === 1 : dayPeriod !== "night";
      const prevCondition = this.weatherCache.weatherByKey?.[requestKey]?.state?.condition ?? null;
      const nextState = {
        condition: mapWmoWeatherCode(weatherCode, {
          temperatureC,
          windSpeedKmh,
          isDay,
          prevCondition
        }),
        temperatureC,
        windSpeedKmh,
        cityLabel,
        isDay,
        updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
        source: "open-meteo"
      };
      this.weatherCache.weatherByKey = {
        ...this.weatherCache.weatherByKey ?? {},
        [requestKey]: {
          state: nextState,
          fetchedAtMs: Date.now()
        }
      };
      this.saveWeatherCache();
    } catch {
    }
  }
  recordExplosion(now = /* @__PURE__ */ new Date()) {
    this.ensureStatsInitialized(now);
    const todayBo = getBoliviaClock(now).dateStrBo;
    const prevAnchor = this.stats.lastExplosionDateBo ?? this.stats.firstSeenDateBo;
    const prevStreak = diffCalendarDaysBo(prevAnchor, todayBo);
    if (prevStreak > this.stats.bestDaysWithoutExplosion) {
      this.stats.bestDaysWithoutExplosion = prevStreak;
    }
    this.stats.lastExplosionDateBo = todayBo;
    this.stats.totalExplosions += 1;
    this.evaluateDundies(now);
    this.saveStats();
    return this.buildOfficeStats(now);
  }
  syncSnapshotStats(snapshot, now = /* @__PURE__ */ new Date()) {
    let dirty = this.ensureStatsInitialized(now);
    const clock = getBoliviaClock(now);
    const todayBo = clock.dateStrBo;
    const isNightBo = clock.hour >= 22 || clock.hour <= 4;
    if (snapshot.dataMode === "live") {
      const seenSet = new Set(this.stats.seenTurnKeys);
      for (const agent of snapshot.agents) {
        if (agent.sourceApp === "demo") continue;
        if (!agent.conversationId && agent.stepsCount <= 0) continue;
        const turnKey = `${agent.conversationId || agent.id}:${agent.stepsCount}:${agent.status}`;
        if (seenSet.has(turnKey)) continue;
        seenSet.add(turnKey);
        this.stats.seenTurnKeys.push(turnKey);
        if (this.stats.seenTurnKeys.length > MAX_SEEN_TURN_KEYS) {
          this.stats.seenTurnKeys = this.stats.seenTurnKeys.slice(-MAX_SEEN_TURN_KEYS);
        }
        dirty = true;
        if (agent.status === "canceled") {
          const prevAnchor = this.stats.lastExplosionDateBo ?? this.stats.firstSeenDateBo;
          const prevStreak = diffCalendarDaysBo(prevAnchor, todayBo);
          if (prevStreak > this.stats.bestDaysWithoutExplosion) {
            this.stats.bestDaysWithoutExplosion = prevStreak;
          }
          this.stats.lastExplosionDateBo = todayBo;
          this.stats.totalExplosions += 1;
        } else if (agent.status === "working" || agent.status === "idle") {
          if (agent.zone === "principal") {
            this.stats.principalTasksCount += 1;
          } else if (agent.zone === "odoo") {
            this.stats.odooTasksCount += 1;
          } else if (agent.zone === "cisco") {
            this.stats.ciscoTasksCount += 1;
          } else if (agent.zone === "creativo") {
            this.stats.creativeTasksCount += 1;
          } else if (agent.zone === "automatizaciones") {
            this.stats.automationTasksCount += 1;
          }
          if (!this.stats.dailyZoneCountsBo[todayBo]) {
            this.stats.dailyZoneCountsBo[todayBo] = {};
          }
          const dayBucket = this.stats.dailyZoneCountsBo[todayBo];
          dayBucket[agent.zone] = (dayBucket[agent.zone] ?? 0) + 1;
          if (clock.hour >= 0 && clock.hour < 24) {
            this.stats.hourlyCountsBo[clock.hour] = (this.stats.hourlyCountsBo[clock.hour] ?? 0) + 1;
          }
          for (const k of Object.keys(this.stats.dailyZoneCountsBo)) {
            if (diffCalendarDaysBo(k, todayBo) > 14) {
              delete this.stats.dailyZoneCountsBo[k];
            }
          }
          if (agent.zone !== "automatizaciones" && !agent.isTemporary) {
            const normDeskId = agent.deskId.replace(/-clone-\d+.*$/, "");
            const existingPerf = this.stats.deskTaskCounts[normDeskId];
            this.stats.deskTaskCounts[normDeskId] = {
              name: agent.name.replace(/\s+#\d+$/, ""),
              role: agent.role.replace(/^Refuerzo Chat #\d+\s+·\s+/, ""),
              zone: agent.zone,
              count: (existingPerf?.count ?? 0) + 1
            };
          }
          if (agent.isSwarm) {
            this.stats.swarmsCompletedCount += 1;
          }
          if (agent.isSubagent || agent.subagentsCount > 0) {
            this.stats.subagentsSummonedCount += 1;
          }
          if (isNightBo) {
            this.stats.nightOwlCount += 1;
          }
        }
      }
    }
    const anchor = this.stats.lastExplosionDateBo ?? this.stats.firstSeenDateBo;
    const currentStreak = diffCalendarDaysBo(anchor, todayBo);
    if (currentStreak > this.stats.bestDaysWithoutExplosion) {
      this.stats.bestDaysWithoutExplosion = currentStreak;
      dirty = true;
    }
    if (this.evaluateDundies(now)) {
      dirty = true;
    }
    if (dirty) {
      this.saveStats();
    }
    return this.buildOfficeStats(now);
  }
  mergeAndPersistActivity(liveEvents, liveDailyLog) {
    const prevSerialized = JSON.stringify(this.activityHistory);
    const evMap = /* @__PURE__ */ new Map();
    for (const ev of this.activityHistory.recentEvents) {
      evMap.set(ev.id, ev);
    }
    for (const ev of liveEvents) {
      evMap.set(ev.id, ev);
    }
    const mergedEvents = Array.from(evMap.values()).sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp)).slice(0, MAX_PERSISTED_EVENTS);
    const logMap = /* @__PURE__ */ new Map();
    for (const item of this.activityHistory.dailyLog) {
      logMap.set(item.id, item);
    }
    for (const item of liveDailyLog) {
      logMap.set(item.id, item);
    }
    const mergedLog = Array.from(logMap.values()).sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp)).slice(0, MAX_PERSISTED_DAILY_LOG);
    this.activityHistory = {
      recentEvents: mergedEvents,
      dailyLog: mergedLog
    };
    if (JSON.stringify(this.activityHistory) !== prevSerialized) {
      this.saveActivityHistory();
    }
    return {
      recentEvents: [...this.activityHistory.recentEvents],
      dailyLog: [...this.activityHistory.dailyLog]
    };
  }
};

// src/server/live-web.ts
var __dirname = path3.dirname(fileURLToPath(import.meta.url));
var rootDir = path3.resolve(__dirname, "..");
var port = Number(process.env.PORT || 4173);
var dataDir = process.env.PLUGIN_DATA || path3.resolve(rootDir, ".plugin-data");
var DEFAULT_PREFERENCES = {
  viewMode: "expanded",
  dataMode: "live",
  watchAllApps: true,
  customBrainDir: process.env.BRAIN_DIR?.trim() || null,
  activeZoneFilter: "all",
  hidePausedAutomations: false,
  soundAlerts: false,
  zoomed: false,
  themeMode: "auto",
  officeSkin: "scranton",
  weatherLocationMode: "auto",
  weatherCustomCity: null,
  weatherOverride: "auto",
  seasonalMode: "auto",
  autoFollowCamera: false,
  ecoMode: true,
  desktopNotifications: false,
  ambientSound: false,
  officePet: "dog",
  agentCustomizations: {},
  userBirthdayMMDD: null
};
var preferences = { ...DEFAULT_PREFERENCES };
var watcher = new BrainWatcher(dataDir);
var envService = new EnvironmentService(dataDir);
var sseClients = /* @__PURE__ */ new Set();
var lastBroadcastSignature = "";
function getSnapshot() {
  let snap;
  if (preferences.dataMode === "demo") {
    const check = watcher.scanLiveTranscripts(preferences);
    const demo = buildDemoSnapshot(preferences);
    demo.brainDirs = check.brainDirs;
    demo.liveAvailable = check.transcripts.length > 0 || watcher.discoverCustomAgentDefinitions().length > 0;
    snap = demo;
  } else {
    snap = watcher.buildLiveSnapshot(preferences);
    const persisted = envService.mergeAndPersistActivity(snap.recentEvents, snap.dailyLog ?? []);
    snap.recentEvents = persisted.recentEvents;
    snap.dailyLog = persisted.dailyLog;
  }
  if (snap.pluginHealth) {
    snap.pluginHealth.sseSupported = true;
  }
  snap.weather = envService.getWeatherState(preferences);
  snap.seasonal = envService.getSeasonalState(preferences);
  snap.stats = envService.syncSnapshotStats(snap);
  return snap;
}
function buildSnapshotSignature(snap) {
  return JSON.stringify({
    dataMode: snap.dataMode,
    prefs: snap.preferences,
    counts: snap.counts,
    agents: snap.agents.map((a) => [a.id, a.status, a.currentAction, a.awaitingConfirmation, a.isStalled, a.stepsCount]),
    autos: snap.automations.map((a) => [a.id, a.status, a.automationMeta?.paused, a.currentAction])
  });
}
function broadcastSseSnapshot(force = false) {
  if (sseClients.size === 0) return;
  const snap = getSnapshot();
  const sig = buildSnapshotSignature(snap);
  if (!force && sig === lastBroadcastSignature) return;
  lastBroadcastSignature = sig;
  const payload = `event: snapshot
data: ${JSON.stringify(snap)}

`;
  for (const client of Array.from(sseClients)) {
    try {
      client.write(payload);
    } catch {
      sseClients.delete(client);
    }
  }
}
function getHtml() {
  const htmlPath = path3.join(rootDir, "dist", "office.html");
  if (fs3.existsSync(htmlPath)) {
    return fs3.readFileSync(htmlPath, "utf8");
  }
  return "<!doctype html><html><body>Run npm run build first.</body></html>";
}
function sendJson(res, status, payload) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(JSON.stringify(payload));
}
function readJsonBody(req) {
  return new Promise((resolve) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
    });
    req.on("end", () => {
      try {
        const parsed = JSON.parse(body || "{}");
        resolve(parsed && typeof parsed === "object" ? parsed : {});
      } catch {
        resolve({});
      }
    });
  });
}
var server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", `http://localhost:${port}`);
  if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/office.html")) {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(getHtml());
    return;
  }
  if (req.method === "GET" && url.pathname === "/api/events") {
    res.writeHead(200, {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no"
    });
    sseClients.add(res);
    const initial = getSnapshot();
    lastBroadcastSignature = buildSnapshotSignature(initial);
    res.write(`event: snapshot
data: ${JSON.stringify(initial)}

`);
    req.on("close", () => {
      sseClients.delete(res);
    });
    return;
  }
  if (req.method === "GET" && url.pathname === "/api/snapshot") {
    sendJson(res, 200, getSnapshot());
    return;
  }
  if (req.method === "GET" && url.pathname === "/api/detail") {
    const agentId = url.searchParams.get("agentId") ?? "";
    const detail = preferences.dataMode === "demo" ? buildDemoConversationDetail(agentId, preferences) : watcher.getConversationDetail(agentId, preferences);
    if (!detail) {
      sendJson(res, 404, { found: false, agentId });
      return;
    }
    sendJson(res, 200, { found: true, ...detail });
    return;
  }
  if (req.method === "POST" && url.pathname === "/api/preferences") {
    const patch = await readJsonBody(req);
    preferences = {
      ...preferences,
      ...patch,
      ...patch.customBrainDir !== void 0 ? { customBrainDir: patch.customBrainDir?.trim() || null } : {},
      ...patch.weatherCustomCity !== void 0 ? { weatherCustomCity: patch.weatherCustomCity?.trim() || null } : {}
    };
    const snap = getSnapshot();
    sendJson(res, 200, snap);
    broadcastSseSnapshot(true);
    return;
  }
  if (req.method === "POST" && url.pathname === "/api/explosion") {
    envService.recordExplosion();
    const snap = getSnapshot();
    sendJson(res, 200, snap);
    broadcastSseSnapshot(true);
    return;
  }
  if (req.method === "POST" && url.pathname === "/api/automations") {
    const body = await readJsonBody(req);
    const name = String(body.name ?? "").trim();
    const cron = String(body.cron ?? "0 8 * * *").trim();
    const prompt = String(body.prompt ?? name).trim();
    if (!name) {
      sendJson(res, 400, { ok: false, error: "El nombre es obligatorio" });
      return;
    }
    watcher.createAutomation({ name, cron, prompt }, dataDir, preferences);
    const snap = getSnapshot();
    sendJson(res, 200, snap);
    broadcastSseSnapshot(true);
    return;
  }
  if (req.method === "POST" && url.pathname === "/api/automations/toggle") {
    const body = await readJsonBody(req);
    const id = String(body.id ?? "").trim();
    const paused = Boolean(body.paused);
    if (!id) {
      sendJson(res, 400, { ok: false, error: "Falta ID de automatizaci\xF3n" });
      return;
    }
    watcher.toggleAutomation(id, paused, dataDir, preferences);
    const snap = getSnapshot();
    sendJson(res, 200, snap);
    broadcastSseSnapshot(true);
    return;
  }
  if (req.method === "POST" && url.pathname === "/api/automations/delete") {
    const body = await readJsonBody(req);
    const id = String(body.id ?? "").trim();
    if (!id) {
      sendJson(res, 400, { ok: false, error: "Falta ID de automatizaci\xF3n" });
      return;
    }
    watcher.deleteAutomation(id, dataDir, preferences);
    const snap = getSnapshot();
    sendJson(res, 200, snap);
    broadcastSseSnapshot(true);
    return;
  }
  res.writeHead(404, { "Content-Type": "text/plain" });
  res.end("Not found");
});
var lastHookMtime = 0;
var sseWatchTick = 0;
var sseTimer = setInterval(() => {
  if (sseClients.size === 0) return;
  sseWatchTick++;
  let shouldCheck = sseWatchTick % 3 === 0;
  try {
    const hookFile = path3.join(os2.homedir(), ".gemini", "ai-office-telemetry", "live-sessions.json");
    if (fs3.existsSync(hookFile)) {
      const m = fs3.statSync(hookFile).mtimeMs;
      if (m !== lastHookMtime) {
        lastHookMtime = m;
        shouldCheck = true;
      }
    }
  } catch {
  }
  if (shouldCheck) {
    broadcastSseSnapshot(false);
  }
  if (sseWatchTick % 30 === 0) {
    for (const client of Array.from(sseClients)) {
      try {
        client.write(": keepalive\n\n");
      } catch {
        sseClients.delete(client);
      }
    }
  }
}, 450);
server.on("close", () => {
  clearInterval(sseTimer);
});
server.listen(port, "0.0.0.0", () => {
  const customAgents = watcher.discoverCustomAgentDefinitions();
  console.log(`[antigravity-ai-office] Live 2D Pixel Office running at http://localhost:${port}`);
  console.log(`[antigravity-ai-office] Discovered ${customAgents.length} custom agents: ${customAgents.map((a) => a.name).join(", ")}`);
});
