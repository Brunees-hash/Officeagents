import { createRequire as __createRequire } from 'node:module';
const require = __createRequire(import.meta.url);

// src/server/live-web.ts
import fs2 from "node:fs";
import http from "node:http";
import path2 from "node:path";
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
    subtitle: "Generador de Im\xE1genes & Assets",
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
    role: "Dise\xF1o Visual & Mockups",
    zone: "creativo",
    matchTokens: ["generate_image", "generador", "imagen", "im\xE1genes", "imagenes", "creative", "mockup", "logo", "svg"],
    characterStyle: {
      shirt: "#ffe4e6",
      hair: "#581c3a",
      skin: "#f0c29e",
      accessory: "beret"
    }
  }
];
function classifyAgentZone(input) {
  const typeName = (input.typeName ?? "").toLowerCase();
  const role = (input.role ?? "").toLowerCase();
  const activeTool = (input.activeTool ?? "").toLowerCase();
  const toolsText = (input.recentTools ?? []).join(" ").toLowerCase();
  const combined = `${typeName} ${role} ${input.title ?? ""} ${activeTool} ${toolsText} ${input.contentSample ?? ""}`.toLowerCase();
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
  if (combined.includes("generador-imagenes") || combined.includes("generador_imagenes") || activeTool.includes("generate_image") || toolsText.includes("generate_image") || /\b(generador\s+de\s+im[aá]genes|image[_-]?gen|generar\s+imagen|dise[ñn]o\s+gr[aá]fico)\b/.test(combined)) {
    return { zone: "creativo", preferredDeskId: "desk-creativo-gen", displayName: "Generador de Im\xE1genes", displayRole: "Dise\xF1o Visual & Mockups" };
  }
  if (typeName === "browser" || activeTool.includes("browser") || /\b(odoo|erp|facturaci[oó]n|contabilidad|finanzas|auditor[ií]a\s+erp|qa\s+odoo|reportes\s+financieros)\b/.test(combined)) {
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
function formatToolActionSpanish(toolName, args) {
  if (!toolName) return "Pensando siguiente paso...";
  const t = toolName.toLowerCase();
  if (t === "invoke_subagent") {
    const subs = Array.isArray(args?.Subagents) ? args.Subagents : [];
    const roles = subs.map((s) => typeof s === "object" && s !== null ? String(s.Role ?? s.TypeName ?? "") : "").filter(Boolean);
    return roles.length > 0 ? `Delegando a ${roles.slice(0, 2).join(", ")}` : "Invocando subagente...";
  }
  if (t === "define_subagent") {
    const name = typeof args?.name === "string" ? args.name : "nuevo subagente";
    return `Definiendo agente ${name}`;
  }
  if (t === "generate_image") {
    const imgName = typeof args?.ImageName === "string" ? args.ImageName : "asset visual";
    return `Generando imagen: ${imgName}`;
  }
  if (t === "run_command") {
    const cmd = typeof args?.CommandLine === "string" ? args.CommandLine.slice(0, 34) : "comando";
    return `Terminal: ${cmd}${typeof args?.CommandLine === "string" && args.CommandLine.length > 34 ? "\u2026" : ""}`;
  }
  if (t === "view_file" || t === "read_file") return "Leyendo archivo del proyecto";
  if (t === "write_to_file" || t === "write_file" || t === "replace_file_content" || t === "multi_replace_file_content" || t === "edit_file") {
    return "Editando c\xF3digo fuente";
  }
  if (t === "google_search" || t === "search_web") return "Buscando documentaci\xF3n en web";
  if (t.includes("browser")) return "Navegando UI web en vivo";
  if (t === "send_message") return "Coordinando con subagente";
  if (t === "schedule") return "Programando automatizaci\xF3n";
  return `Usando ${toolName}`;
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

// src/server/brain-watcher.ts
var ACTIVE_RECENCY_MS = 18e4;
var BARE_USER_INPUT_RECENCY_MS = 4e4;
var HOOK_WORKING_STALE_MS = 45e3;
var BETWEEN_STEPS_STALL_MS = 2200;
var SUBAGENT_TEMP_TTL_MS = 24e4;
var CANCELED_DISPLAY_TTL_MS = 22e3;
var RECENT_CONVERSATION_LIMIT = 36;
var DIR_SCAN_CACHE_TTL_MS = 3500;
var SIDECARS_SCAN_CACHE_TTL_MS = 6e3;
var CUSTOM_AGENTS_CACHE_TTL_MS = 15e3;
var WSL_HOMES_CACHE_TTL_MS = 3e4;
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
function parseTranscriptContent(rawText, meta, nowMs = Date.now()) {
  const sanitized = rawText.replace(/\u0000/g, "");
  const lines = sanitized.split(/\r?\n/);
  let title = "";
  let latestSummary = "";
  let activeTool = null;
  let currentAction = "En espera";
  let lastStatusRaw = "DONE";
  let errorMessage = null;
  let wasCanceled = false;
  let hasHumanTurn = false;
  let lastCreatedAt = new Date(meta.mtimeMs).toISOString();
  let lastPlannerHadToolCalls = false;
  let lastPlannerHadFinalText = false;
  let waitingOnSubagents = false;
  let currentTurnSubagentStart = 0;
  const recentTools = [];
  const definedSubagents = /* @__PURE__ */ new Set();
  const invokedSubagents = [];
  const completedSubagentIds = /* @__PURE__ */ new Set();
  const scheduledTasks = [];
  const steps = [];
  const contentParts = [];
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
      wasCanceled = false;
      errorMessage = null;
      lastPlannerHadFinalText = false;
      lastPlannerHadToolCalls = false;
      waitingOnSubagents = false;
      activeTool = null;
      currentTurnSubagentStart = invokedSubagents.length;
      if (cleaned) {
        hasHumanTurn = true;
        if (!title) title = truncateText(cleaned, 72);
        contentParts.push(cleaned.slice(0, 240));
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
    for (const tc of toolCalls) {
      if (!tc?.name) continue;
      if (!recordCanceled) {
        wasCanceled = false;
      }
      stepToolNames.push(tc.name);
      recentTools.push(tc.name);
      activeTool = tc.name;
      currentAction = formatToolActionSpanish(tc.name, tc.args);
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
            promptSnippet: truncateText(prompt, 110),
            zone: classified.zone,
            status: "working"
          });
        }
      }
    }
    if (cleaned && invokedSubagents.length > 0 && /conversationId/i.test(cleaned)) {
      const idMatches = cleaned.match(/"conversationId"\s*:\s*"([^"]+)"/gi);
      if (idMatches) {
        let uIdx = Math.max(0, invokedSubagents.length - idMatches.length);
        for (const rawMatch of idMatches) {
          const val = rawMatch.replace(/"conversationId"\s*:\s*"/i, "").replace(/"$/, "");
          if (val && uIdx < invokedSubagents.length) {
            invokedSubagents[uIdx].conversationId = val;
            uIdx++;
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
          extractedErr || cleaned || `Error en paso ${record.step_index ?? steps.length}`,
          140
        );
      } else if (status === "RUNNING" || type === "PLANNER_RESPONSE" && cleaned) {
        errorMessage = null;
      }
    }
    if (type === "PLANNER_RESPONSE") {
      lastPlannerHadToolCalls = toolCalls.length > 0;
      lastPlannerHadFinalText = toolCalls.length === 0 && Boolean(text.trim()) && !recordCanceled && !isStepError;
      if (text.trim() && !recordCanceled && !isStepError) {
        latestSummary = truncateText(text.trim(), 180);
        const currentTurnSubs = invokedSubagents.slice(currentTurnSubagentStart);
        const allCurrentSubsDone = currentTurnSubs.every(
          (s) => s.conversationId && completedSubagentIds.has(s.conversationId.toLowerCase())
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
      summary: cleaned ? truncateText(cleaned, 140) : stepToolNames.length > 0 ? `Herramientas: ${stepToolNames.join(", ")}` : type,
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
      currentAction = "En espera \xB7 \xFAltimo turno cancelado";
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
    currentAction = activeTool ? currentAction : "Esperando reporte de subagentes...";
  } else if (turnStillInFlight) {
    computedStatus = "working";
    turnState = "thinking";
    currentAction = activeTool ? `\u{1F4AD} Analizando (${activeTool})...` : "\u{1F4AD} Pensando respuesta...";
  } else {
    computedStatus = "idle";
    turnState = "idle";
    currentAction = activeTool ? `En espera \xB7 \xFAltimo: ${activeTool}` : "Tomando caf\xE9 \xB7 en espera";
  }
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
    hasHumanTurn,
    lastUpdatedAt: lastCreatedAt,
    contentSample: contentParts.join(" ").slice(0, 600)
  };
}
var BrainWatcher = class {
  cache = /* @__PURE__ */ new Map();
  dirScanCache = /* @__PURE__ */ new Map();
  siblingTailCache = /* @__PURE__ */ new Map();
  customAgentDefsCache = null;
  sidecarAutomationsCache = null;
  wslHomesCache = null;
  watchers = [];
  watchedPaths = /* @__PURE__ */ new Set();
  lastParsed = [];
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
    for (const home of homes) {
      const file = path.join(home, ".gemini", "ai-office-telemetry", "live-sessions.json");
      if (!fs.existsSync(file)) continue;
      try {
        const raw = JSON.parse(fs.readFileSync(file, "utf8"));
        if (!raw?.sessions) continue;
        for (const sess of Object.values(raw.sessions)) {
          if (!sess?.conversationId) continue;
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
          const normalized = {
            ...sess,
            status: effectiveStatus,
            turnActive: effectiveTurnActive
          };
          const prev = byConv.get(sess.conversationId);
          if (!prev || (sess.updatedAtMs || 0) > (prev.updatedAtMs || 0)) {
            byConv.set(sess.conversationId, normalized);
          }
        }
      } catch {
      }
    }
    return Array.from(byConv.values());
  }
  /**
   * Discovers real Antigravity scheduled automations (~/.gemini/config/sidecars/<id>/sidecar.json)
   * plus any active /schedule cron jobs from recent conversations.
   * Returns an empty array if the user has created 0 automations (zero clutter!).
   */
  discoverAutomations(preferences2, transcripts, nowMs = Date.now()) {
    const customSidecarsDir = process.env.SIDECARS_DIR?.trim() ?? "";
    const customBrainKey = preferences2.customBrainDir?.trim() ?? "";
    const sidecarCacheKey = `${customSidecarsDir}::${customBrainKey}`;
    let sidecarItems;
    if (this.sidecarAutomationsCache && this.sidecarAutomationsCache.key === sidecarCacheKey && nowMs - this.sidecarAutomationsCache.scannedAtMs < SIDECARS_SCAN_CACHE_TTL_MS) {
      sidecarItems = this.sidecarAutomationsCache.items;
    } else {
      const homes = [os.homedir(), ...this.getWslWindowsHomes()];
      const candidateDirs = [
        customSidecarsDir,
        ...homes.map((h) => path.join(h, ".gemini", "config", "sidecars")),
        ...preferences2.customBrainDir ? [path.resolve(preferences2.customBrainDir, "..", "sidecars")] : []
      ].filter(Boolean);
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
            const data = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
            const id = String(data.id ?? entry.name);
            if (seenSidecarIds.has(id)) continue;
            const rawCron = String(
              data.schedule ?? data.cron ?? (typeof data.trigger === "object" && data.trigger !== null ? data.trigger.cron ?? "" : "")
            ).trim();
            const prompt = String(
              data.prompt ?? (typeof data.arguments === "object" && data.arguments !== null ? data.arguments.prompt ?? "" : "")
            ).trim();
            const name = String(data.displayName ?? data.name ?? entry.name).trim();
            const enabled = data.enabled !== void 0 ? Boolean(data.enabled) : data.paused !== void 0 ? !data.paused : true;
            const paused = !enabled;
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
    const results = [...sidecarItems];
    for (const t of transcripts) {
      if (t.scheduledTasks.length === 0) continue;
      if (INTERNAL_TIMER_RE.test(`${t.title} ${t.summary} ${t.contentSample}`)) continue;
      if (t.status !== "working" && nowMs - t.mtimeMs > ACTIVE_RECENCY_MS) continue;
      for (let i = 0; i < t.scheduledTasks.length; i++) {
        const st = t.scheduledTasks[i];
        if (INTERNAL_TIMER_RE.test(st.prompt)) continue;
        const schedId = `sched-${t.conversationId.slice(0, 6)}-${i}`;
        if (seen.has(schedId)) continue;
        seen.add(schedId);
        results.push({
          id: schedId,
          name: truncateText(st.prompt, 26),
          prompt: st.prompt,
          cron: st.cron,
          scheduleLabel: formatCronSchedule(st.cron),
          paused: false,
          source: "schedule",
          lastRunAt: st.createdAt
        });
      }
    }
    return results;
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
          const raw = fs.readFileSync(mdPath, "utf8");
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
            discovered.push({ name, description, filePath: mdPath });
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
  findTranscriptFiles(rootDir2, maxDepth = 4) {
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
        if (entry.name.startsWith(".") && entry.name !== ".system_generated") continue;
        const fullDir = path.join(dir, entry.name);
        const logSource = this.resolveConversationLogSource(fullDir);
        if (logSource) {
          results.push({
            conversationId: entry.name,
            transcriptPath: logSource.primaryPath,
            chunkPaths: logSource.chunkPaths
          });
          continue;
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
  applySiblingCancelCheck(parsed, item, nowMs, hs) {
    if (parsed.status !== "working" || item.siblings.length === 0) return;
    const endsOnBareUserInput = parsed.steps.length > 0 && parsed.steps[parsed.steps.length - 1]?.type === "USER_INPUT";
    for (const sib of item.siblings) {
      if (nowMs - sib.mtimeMs < CANCELED_DISPLAY_TTL_MS && sib.mtimeMs >= item.transcriptMtimeMs - 500 && sib.size > 0) {
        const titleSlice = parsed.title.slice(0, 20);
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
            const tailText = buf.toString("latin1");
            let titleIdx = -1;
            if (parsed.title.length >= 6 && titleSlice) {
              const rawIdx = tailText.lastIndexOf(titleSlice);
              const utf8AsLatin1 = Buffer.from(titleSlice, "utf8").toString("latin1");
              const utf8Idx = tailText.lastIndexOf(utf8AsLatin1);
              titleIdx = Math.max(rawIdx, utf8Idx);
            }
            const cancelRe = /User cancell?ed agent execution|USER_CANCELL?ED/gi;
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
          parsed.currentAction = "\u{1F4A5} Solicitud cancelada";
          parsed.lastUpdatedAt = new Date(sib.mtimeMs).toISOString();
          for (const sub of parsed.invokedSubagents) {
            if (sub.status === "working") sub.status = "canceled";
          }
          return;
        }
      }
      if (endsOnBareUserInput && sib.mtimeMs > item.transcriptMtimeMs + 450 && (!hs || hs.phase !== "in_tool" && sib.mtimeMs > (hs.preInvocationAtMs || hs.turnStartedAtMs || 0) + 450) && nowMs - sib.mtimeMs >= 2600 && nowMs - sib.mtimeMs < CANCELED_DISPLAY_TTL_MS) {
        parsed.status = "canceled";
        parsed.turnState = "canceled";
        parsed.currentAction = "\u{1F4A5} Solicitud cancelada";
        parsed.lastUpdatedAt = new Date(sib.mtimeMs).toISOString();
        for (const sub of parsed.invokedSubagents) {
          if (sub.status === "working") sub.status = "canceled";
        }
        return;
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
        } catch {
        }
      }
    }
    found.sort((a, b) => b.mtimeMs - a.mtimeMs);
    const recent = found.slice(0, RECENT_CONVERSATION_LIMIT);
    const parsedList = [];
    for (const item of recent) {
      const matchingHook = hookById?.get(item.conversationId);
      const cached = this.cache.get(item.transcriptPath);
      if (cached && cached.mtimeMs === item.mtimeMs && cached.size === item.size) {
        const refreshed = {
          ...cached.parsed,
          invokedSubagents: cached.parsed.invokedSubagents.map((s) => ({ ...s }))
        };
        if (refreshed.status === "working") {
          this.applySiblingCancelCheck(refreshed, item, nowMs, matchingHook);
        }
        const lastStep = refreshed.steps[refreshed.steps.length - 1];
        const recencyCapMs = lastStep?.type === "USER_INPUT" ? BARE_USER_INPUT_RECENCY_MS : ACTIVE_RECENCY_MS;
        if (refreshed.status === "canceled" && nowMs - item.mtimeMs > CANCELED_DISPLAY_TTL_MS) {
          refreshed.status = "idle";
          refreshed.turnState = "idle";
          refreshed.currentAction = "En espera \xB7 \xFAltimo turno cancelado";
          for (const sub of refreshed.invokedSubagents) {
            if (sub.status === "canceled") sub.status = "idle";
          }
        } else if (refreshed.status === "working" && nowMs - item.mtimeMs > recencyCapMs && lastStep?.status !== "RUNNING") {
          refreshed.status = "idle";
          refreshed.turnState = "idle";
          refreshed.currentAction = refreshed.activeTool ? `En espera \xB7 \xFAltimo: ${refreshed.activeTool}` : "Tomando caf\xE9 \xB7 en espera";
          if (nowMs - item.mtimeMs > SUBAGENT_TEMP_TTL_MS) {
            for (const sub of refreshed.invokedSubagents) {
              if (sub.status === "working") sub.status = "idle";
            }
          }
        }
        parsedList.push(refreshed);
        continue;
      }
      try {
        const rawText = item.chunkPaths ? item.chunkPaths.map((cp) => fs.readFileSync(cp, "utf8")).join("\n") : fs.readFileSync(item.transcriptPath, "utf8");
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
        } else if (nowMs - stallAnchorMs < CANCELED_DISPLAY_TTL_MS) {
          hs = {
            ...hs,
            status: "canceled",
            turnActive: false,
            activeTool: null,
            canceledAtMs: stallAnchorMs,
            error: hs.error || "Solicitud cancelada por el usuario",
            spawnedSubagents: (hs.spawnedSubagents ?? []).map((s) => ({
              ...s,
              status: "canceled"
            }))
          };
        } else {
          hs = {
            ...hs,
            status: "idle",
            turnActive: false,
            activeTool: null,
            spawnedSubagents: (hs.spawnedSubagents ?? []).map((s) => ({
              ...s,
              status: "idle"
            }))
          };
        }
      }
      const hookAction = hs.activeTool ? formatToolActionSpanish(hs.activeTool, hs.toolArgs ?? void 0) : hs.status === "canceled" ? "\u{1F4A5} Solicitud cancelada" : hs.status === "working" ? "\u{1F4AD} Procesando consulta..." : "Tomando caf\xE9 \xB7 en espera";
      const hookSubs = (hs.spawnedSubagents ?? []).map((s) => {
        const cl = classifyAgentZone({ typeName: s.typeName, role: s.role, contentSample: s.prompt });
        return {
          conversationId: s.tempId,
          typeName: s.typeName,
          role: s.role,
          promptSnippet: truncateText(s.prompt, 110),
          zone: cl.zone,
          status: s.status
        };
      });
      if (existing) {
        const hookIsFresh = hs.updatedAtMs >= existing.mtimeMs - 8e3;
        const transcriptAlreadyFinished = existing.status === "idle" && existing.mtimeMs >= hs.updatedAtMs;
        const hookResumedAfterCancel = hs.status === "working" && (hs.turnStartedAtMs || 0) > existing.mtimeMs + 1e3;
        if (hs.status === "canceled" && (hookIsFresh || existing.status !== "idle")) {
          existing.status = "canceled";
          existing.turnState = "canceled";
          existing.activeTool = null;
          existing.currentAction = "\u{1F4A5} Solicitud cancelada";
          existing.lastUpdatedAt = new Date(hs.canceledAtMs || hs.updatedAtMs).toISOString();
          if (hs.error) existing.errorMessage = hs.error;
          for (const sub of existing.invokedSubagents) {
            if (sub.status === "working") sub.status = "canceled";
          }
          if (hookSubs.length >= existing.invokedSubagents.length && hookSubs.length > 0) {
            existing.invokedSubagents = hookSubs;
          }
        } else if (existing.status === "canceled") {
          if (hookResumedAfterCancel) {
            existing.status = "working";
            existing.turnState = hs.activeTool ? "tool" : "thinking";
            existing.activeTool = hs.activeTool;
            existing.currentAction = hookAction;
            existing.errorMessage = hs.error;
            if (hookSubs.length > 0) {
              existing.invokedSubagents = hookSubs;
            }
          }
        } else if (transcriptAlreadyFinished) {
        } else if (hookIsFresh || hs.turnActive && hs.updatedAtMs > existing.mtimeMs) {
          existing.status = hs.status;
          existing.turnState = hs.status === "error" ? "error" : hs.turnActive ? hs.activeTool ? "tool" : "thinking" : "idle";
          if (hs.activeTool) existing.activeTool = hs.activeTool;
          if (hs.status === "working") {
            existing.currentAction = hookAction;
          } else if (hs.status === "idle") {
            existing.currentAction = existing.activeTool ? `En espera \xB7 \xFAltimo: ${existing.activeTool}` : "Tomando caf\xE9 \xB7 en espera";
          }
          if (hs.error) existing.errorMessage = hs.error;
          if (hookSubs.length >= existing.invokedSubagents.length && hookSubs.length > 0) {
            existing.invokedSubagents = hookSubs;
          }
        }
      } else {
        transcriptById.set(hs.conversationId, {
          conversationId: hs.conversationId,
          sourceApp: "antigravity",
          transcriptPath: hs.transcriptPath || "",
          mtimeMs: hs.updatedAtMs,
          fileSize: 0,
          title: hs.lastUserInput ? truncateText(stripEnvelopeTags(hs.lastUserInput), 72) : `Sesi\xF3n ${hs.conversationId.slice(0, 8)}`,
          summary: hs.lastUserInput ? truncateText(stripEnvelopeTags(hs.lastUserInput), 160) : "Sesi\xF3n activa capturada por telemetr\xEDa en vivo.",
          status: hs.status,
          turnState: hs.status === "canceled" ? "canceled" : hs.status === "error" ? "error" : hs.turnActive ? "thinking" : "idle",
          activeTool: hs.activeTool,
          currentAction: hookAction,
          recentTools: hs.activeTool ? [hs.activeTool] : [],
          definedSubagents: hs.definedSubagents ?? [],
          invokedSubagents: hookSubs,
          scheduledTasks: [],
          errorMessage: hs.error,
          stepsCount: 1,
          steps: [],
          hasHumanTurn: Boolean(hs.lastUserInput),
          lastUpdatedAt: hs.status === "canceled" ? new Date(hs.canceledAtMs || hs.updatedAtMs).toISOString() : hs.updatedAt || nowIso,
          contentSample: hs.lastUserInput || ""
        });
      }
    }
    const mergedTranscripts = Array.from(transcriptById.values());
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
        characterStyle: desk.characterStyle
      });
    }
    const dynamicAgents = [];
    const automationAgents = [];
    const claimedCustomDesks = /* @__PURE__ */ new Set();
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
      const autoMeta = {
        id: auto.id,
        cron: auto.cron,
        scheduleLabel: auto.scheduleLabel,
        paused: auto.paused,
        propType,
        lastRunAt: matchingRun?.lastUpdatedAt ?? auto.lastRunAt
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
      const existing = deskAssignments.get(classified.preferredDeskId);
      if (existing && !claimedCustomDesks.has(classified.preferredDeskId) && classified.preferredDeskId !== "desk-principal-boss") {
        claimedCustomDesks.add(classified.preferredDeskId);
        existing.summary = def.description;
        existing.conversationTitle = `Agente instalado: ${def.name}`;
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
          characterStyle: baseDesk.characterStyle
        });
      }
    }
    const boundDesks = /* @__PURE__ */ new Set();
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
        contentSample: t.contentSample
      });
      const targetDesk = DEFAULT_OFFICE_ROSTER.find((d) => d.deskId === classified.preferredDeskId) ?? DEFAULT_OFFICE_ROSTER[0];
      const baseName = hint?.ref.role || classified.displayName || targetDesk.name;
      const baseAgent = {
        id: t.conversationId,
        deskId: targetDesk.deskId,
        name: baseName,
        role: classified.displayRole || hint?.ref.typeName || targetDesk.role,
        zone: classified.zone,
        status: t.status,
        turnState: t.turnState,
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
        characterStyle: targetDesk.characterStyle
      };
      if (!boundDesks.has(targetDesk.deskId)) {
        boundDesks.add(targetDesk.deskId);
        deskCloneCount.set(targetDesk.deskId, 1);
        deskAssignments.set(targetDesk.deskId, baseAgent);
      } else if (t.status === "working" || t.status === "error" || t.status === "canceled") {
        const nextNum = (deskCloneCount.get(targetDesk.deskId) ?? 1) + 1;
        deskCloneCount.set(targetDesk.deskId, nextNum);
        dynamicAgents.push({
          ...baseAgent,
          deskId: `${targetDesk.deskId}-clone-${nextNum}-${t.conversationId.slice(0, 6)}`,
          name: `${baseName} #${nextNum}`,
          role: `Refuerzo Chat #${nextNum} \xB7 ${baseAgent.role}`,
          isTemporary: true,
          cloneIndex: nextNum,
          characterStyle: tempCharacterStyle(nextNum, targetDesk.characterStyle)
        });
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
        const subId = sub.conversationId || `temp-${parent.conversationId.slice(0, 8)}-${idx}`;
        if (!boundDesks.has(targetDesk.deskId) && targetDesk.deskId !== "desk-principal-boss" && (isKnownPermanentType || sub.typeName === "browser")) {
          boundDesks.add(targetDesk.deskId);
          deskCloneCount.set(targetDesk.deskId, 1);
          deskAssignments.set(targetDesk.deskId, {
            id: subId,
            deskId: targetDesk.deskId,
            name: sub.role && sub.role !== sub.typeName ? `${targetDesk.name} (${truncateText(sub.role, 18)})` : targetDesk.name,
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
            characterStyle: targetDesk.characterStyle
          });
        } else if (sub.status === "working" || sub.status === "canceled") {
          tempVisitorSeed++;
          const nextNum = (deskCloneCount.get(targetDesk.deskId) ?? 1) + 1;
          deskCloneCount.set(targetDesk.deskId, nextNum);
          const cleanLabel = isKnownPermanentType ? `${subClassified.displayName || sub.typeName} #${nextNum}` : sub.role && sub.role.toLowerCase() !== sub.typeName.toLowerCase() ? `${truncateText(sub.role, 18)} [Temp]` : `${sub.typeName} [Temp #${tempVisitorSeed}]`;
          dynamicAgents.push({
            id: subId,
            deskId: `desk-temp-${parent.conversationId.slice(0, 6)}-${sub.typeName}-${idx}`,
            name: cleanLabel,
            role: isKnownPermanentType ? `Refuerzo Paralelo #${nextNum}` : `Auxiliar Temporal (${sub.typeName})`,
            zone: subClassified.zone,
            status: sub.status,
            turnState: sub.status === "canceled" ? "canceled" : "tool",
            currentAction: sub.status === "canceled" ? "\u{1F4A5} Cancelado" : sub.promptSnippet || `Ejecutando tarea (${sub.typeName})`,
            activeTool: sub.typeName,
            conversationId: sub.conversationId ?? parent.conversationId,
            parentConversationId: parent.conversationId,
            conversationTitle: `Subagente temporal de: ${parent.title}`,
            summary: sub.promptSnippet || `Subagente temporal invocado con TypeName="${sub.typeName}".`,
            subagentsCount: 0,
            subagents: [],
            lastUpdatedAt: parent.lastUpdatedAt,
            sourceApp: parent.sourceApp,
            errorMessage: null,
            stepsCount: 1,
            isSubagent: true,
            isTemporary: true,
            cloneIndex: nextNum,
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
        contentSample: t.contentSample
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
      recentEvents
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
    return {
      agent,
      transcriptPath: parsed?.transcriptPath ?? null,
      steps: parsed?.steps ?? [],
      definedSubagents: mergedDefined,
      invokedSubagents: parsed?.invokedSubagents ?? agent.subagents
    };
  }
};

// src/server/demo-simulator.ts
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
      stepsCount: 14 + (tick + idx * 3) % 28,
      isSubagent: !isBoss,
      characterStyle: desk.characterStyle
    };
  });
  const mailWorking = tick % 3 === 0;
  const netWorking = tick % 4 === 1;
  const rawAutomations = [
    {
      id: "demo-auto-mail",
      deskId: "desk-auto-demo-mail",
      name: "Resumen Correos",
      role: "Automatizaci\xF3n \xB7 Diario 08:00",
      zone: "automatizaciones",
      status: mailWorking ? "working" : "idle",
      turnState: mailWorking ? "tool" : "idle",
      currentAction: mailWorking ? "\u23F0 Resumiendo bandeja de entrada" : "\u23F0 Diario 08:00 \xB7 en espera",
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
      automationMeta: {
        id: "demo-mail",
        cron: "0 8 * * *",
        scheduleLabel: "Diario 08:00",
        paused: false,
        propType: "mail",
        lastRunAt: nowIso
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
      currentAction: netWorking ? "\u23F0 Verificando latencia routers" : "\u23F0 Cada 30 min \xB7 en espera",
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
      automationMeta: {
        id: "demo-cisco",
        cron: "*/30 * * * *",
        scheduleLabel: "Cada 30 min",
        paused: false,
        propType: "network",
        lastRunAt: nowIso
      },
      characterStyle: {
        shirt: "#fef3c7",
        hair: "#1f2937",
        skin: "#e8b892",
        tie: "#b45309",
        accessory: "glasses"
      }
    }
  ];
  const automations = preferences2.hidePausedAutomations ? rawAutomations.filter((a) => !a.automationMeta?.paused) : rawAutomations;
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
    recentEvents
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
      type: agent.activeTool ? agent.activeTool.toUpperCase() : "GENERIC",
      source: "SYSTEM",
      status: agent.status === "error" ? "ERROR" : agent.status === "working" ? "RUNNING" : "DONE",
      createdAt: new Date(now - 25e3).toISOString(),
      summary: agent.errorMessage ?? agent.summary,
      toolNames: agent.activeTool ? [agent.activeTool] : [],
      isError: agent.status === "error"
    }
  ];
  return {
    agent,
    transcriptPath: null,
    steps,
    definedSubagents: ["analista_en_vivo", "ejecutor_sandbox", "revisor_tecnico"],
    invokedSubagents: agent.subagents
  };
}

// src/server/live-web.ts
var __dirname = path2.dirname(fileURLToPath(import.meta.url));
var rootDir = path2.resolve(__dirname, "..");
var port = Number(process.env.PORT || 4173);
var preferences = {
  viewMode: "expanded",
  dataMode: "live",
  watchAllApps: true,
  customBrainDir: process.env.BRAIN_DIR?.trim() || null,
  activeZoneFilter: "all",
  hidePausedAutomations: false,
  soundAlerts: false
};
var watcher = new BrainWatcher();
function getHtml() {
  const htmlPath = path2.join(rootDir, "dist", "office.html");
  if (fs2.existsSync(htmlPath)) {
    return fs2.readFileSync(htmlPath, "utf8");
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
var server = http.createServer((req, res) => {
  const url = new URL(req.url ?? "/", `http://localhost:${port}`);
  if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/office.html")) {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(getHtml());
    return;
  }
  if (req.method === "GET" && url.pathname === "/api/snapshot") {
    if (preferences.dataMode === "demo") {
      const check = watcher.scanLiveTranscripts(preferences);
      const demo = buildDemoSnapshot(preferences);
      demo.brainDirs = check.brainDirs;
      demo.liveAvailable = check.transcripts.length > 0 || watcher.discoverCustomAgentDefinitions().length > 0;
      sendJson(res, 200, demo);
      return;
    }
    const live = watcher.buildLiveSnapshot(preferences);
    sendJson(res, 200, live);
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
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
    });
    req.on("end", () => {
      try {
        const patch = JSON.parse(body || "{}");
        preferences = { ...preferences, ...patch };
      } catch {
      }
      const snap = preferences.dataMode === "demo" ? buildDemoSnapshot(preferences) : watcher.buildLiveSnapshot(preferences);
      sendJson(res, 200, snap);
    });
    return;
  }
  res.writeHead(404, { "Content-Type": "text/plain" });
  res.end("Not found");
});
server.listen(port, "0.0.0.0", () => {
  const customAgents = watcher.discoverCustomAgentDefinitions();
  console.log(`[antigravity-ai-office] Live 2D Pixel Office running at http://localhost:${port}`);
  console.log(`[antigravity-ai-office] Discovered ${customAgents.length} custom agents: ${customAgents.map((a) => a.name).join(", ")}`);
});
