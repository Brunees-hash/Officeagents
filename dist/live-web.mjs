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
    matchTokens: ["finanzas", "reportes", "contabilidad", "facturacion", "facturaci\xF3n", "invoice", "accounting"],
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
  if (t === "view_file") return "Leyendo archivo del proyecto";
  if (t === "write_to_file" || t === "replace_file_content" || t === "multi_replace_file_content") {
    return "Editando c\xF3digo fuente";
  }
  if (t === "google_search" || t === "search_web") return "Buscando documentaci\xF3n en web";
  if (t.includes("browser")) return "Navegando UI web en vivo";
  if (t === "send_message") return "Coordinando con subagente";
  return `Usando ${toolName}`;
}

// src/server/brain-watcher.ts
var ACTIVE_RECENCY_MS = 45e3;
var RECENT_CONVERSATION_LIMIT = 24;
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
function truncateText(text, maxLen) {
  const oneLine = text.replace(/\s+/g, " ").trim();
  if (oneLine.length <= maxLen) return oneLine;
  return `${oneLine.slice(0, maxLen - 1)}\u2026`;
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
  let hasHumanTurn = false;
  let lastCreatedAt = new Date(meta.mtimeMs).toISOString();
  const recentTools = [];
  const definedSubagents = /* @__PURE__ */ new Set();
  const invokedSubagents = [];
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
    const cleaned = type === "USER_INPUT" ? stripEnvelopeTags(text) : text.trim();
    if (type === "USER_INPUT" || source === "USER_EXPLICIT") {
      if (cleaned) {
        hasHumanTurn = true;
        if (!title) title = truncateText(cleaned, 72);
        contentParts.push(cleaned.slice(0, 240));
      }
    } else if (cleaned && contentParts.length < 6) {
      contentParts.push(cleaned.slice(0, 160));
    }
    const toolCalls = Array.isArray(record.tool_calls) ? record.tool_calls : [];
    const stepToolNames = [];
    for (const tc of toolCalls) {
      if (!tc?.name) continue;
      stepToolNames.push(tc.name);
      recentTools.push(tc.name);
      activeTool = tc.name;
      currentAction = formatToolActionSpanish(tc.name, tc.args);
      if (tc.name === "define_subagent" && tc.args && typeof tc.args.name === "string") {
        definedSubagents.add(tc.args.name);
      }
      if (tc.name === "invoke_subagent" && tc.args && Array.isArray(tc.args.Subagents)) {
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
            status: status === "RUNNING" ? "working" : "idle"
          });
        }
      }
    }
    if (cleaned && invokedSubagents.length > 0 && /conversation[_-]?id/i.test(cleaned)) {
      const uuidMatches = cleaned.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi);
      if (uuidMatches) {
        let uIdx = 0;
        for (const sub of invokedSubagents) {
          if (!sub.conversationId && uIdx < uuidMatches.length) {
            sub.conversationId = uuidMatches[uIdx++];
          }
        }
      }
    }
    const isStepError = type === "ERROR_MESSAGE" || status === "ERROR" || status === "FAILED" || Boolean(record.error) || type === "RUN_COMMAND" && /exited with code [1-9]/i.test(cleaned);
    if (isStepError) {
      errorMessage = truncateText(record.error || cleaned || `Error en paso ${record.step_index ?? steps.length}`, 140);
    } else if (status === "RUNNING" || type === "PLANNER_RESPONSE" && cleaned) {
      errorMessage = null;
    }
    if (type === "PLANNER_RESPONSE" && cleaned) {
      latestSummary = truncateText(cleaned, 180);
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
  let computedStatus = "idle";
  if (errorMessage && lastStep?.isError) {
    computedStatus = "error";
    currentAction = `Alerta: ${truncateText(errorMessage, 48)}`;
  } else if (lastStatusRaw === "RUNNING" || lastStep && lastStep.status === "RUNNING") {
    computedStatus = "working";
  } else if (ageMs < ACTIVE_RECENCY_MS && lastStep && (lastStep.toolNames.length > 0 || lastStep.type === "USER_INPUT")) {
    computedStatus = "working";
  } else {
    computedStatus = "idle";
    currentAction = activeTool ? `En espera \xB7 \xFAltimo: ${activeTool}` : "Tomando caf\xE9 \xB7 en espera";
  }
  return {
    conversationId: meta.conversationId,
    sourceApp: meta.sourceApp,
    transcriptPath: meta.transcriptPath,
    mtimeMs: meta.mtimeMs,
    fileSize: meta.fileSize,
    title: title || `Sesi\xF3n ${meta.conversationId.slice(0, 8)}`,
    summary: latestSummary || title || "Conversaci\xF3n detectada en brain local.",
    status: computedStatus,
    activeTool,
    currentAction,
    recentTools: recentTools.slice(-10),
    definedSubagents: Array.from(definedSubagents),
    invokedSubagents,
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
  watchers = [];
  watchedPaths = /* @__PURE__ */ new Set();
  lastParsed = [];
  getWslWindowsHomes() {
    if (process.platform !== "linux" || !fs.existsSync("/mnt/c/Users")) return [];
    const skip = /* @__PURE__ */ new Set(["Public", "Default", "Default User", "All Users"]);
    try {
      return fs.readdirSync("/mnt/c/Users", { withFileTypes: true }).filter((e) => e.isDirectory() && !skip.has(e.name) && !e.name.startsWith(".")).map((e) => path.join("/mnt/c/Users", e.name)).filter((homeDir) => fs.existsSync(path.join(homeDir, ".gemini")));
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
  discoverCustomAgentDefinitions() {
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
  findTranscriptFiles(rootDir2, maxDepth = 6) {
    const results = [];
    if (!fs.existsSync(rootDir2)) return results;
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
        if (entry.name.startsWith(".") && entry.name !== ".system_generated") continue;
        const fullDir = path.join(dir, entry.name);
        const directTranscript = path.join(fullDir, ".system_generated", "logs", "transcript.jsonl");
        if (fs.existsSync(directTranscript)) {
          results.push({
            conversationId: entry.name,
            transcriptPath: directTranscript
          });
          continue;
        }
        if (depth < maxDepth) {
          visit(fullDir, depth + 1);
        }
      }
    };
    visit(rootDir2, 0);
    return results;
  }
  scanLiveTranscripts(preferences2) {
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
          found.push({
            conversationId: file.conversationId,
            transcriptPath: file.transcriptPath,
            sourceApp: candidate.sourceApp,
            mtimeMs: stat.mtimeMs,
            size: stat.size
          });
        } catch {
        }
      }
    }
    found.sort((a, b) => b.mtimeMs - a.mtimeMs);
    const recent = found.slice(0, RECENT_CONVERSATION_LIMIT);
    const parsedList = [];
    const nowMs = Date.now();
    for (const item of recent) {
      const cached = this.cache.get(item.transcriptPath);
      if (cached && cached.mtimeMs === item.mtimeMs && cached.size === item.size) {
        const refreshed = { ...cached.parsed };
        if (refreshed.status === "working" && nowMs - item.mtimeMs > ACTIVE_RECENCY_MS && refreshed.steps[refreshed.steps.length - 1]?.status !== "RUNNING") {
          refreshed.status = "idle";
          refreshed.currentAction = refreshed.activeTool ? `En espera \xB7 \xFAltimo: ${refreshed.activeTool}` : "Tomando caf\xE9 \xB7 en espera";
        }
        parsedList.push(refreshed);
        continue;
      }
      try {
        const rawText = fs.readFileSync(item.transcriptPath, "utf8");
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
          parsed
        });
        parsedList.push(parsed);
      } catch {
      }
    }
    this.lastParsed = parsedList;
    return { brainDirs, transcripts: parsedList };
  }
  buildLiveSnapshot(preferences2) {
    const { brainDirs, transcripts } = this.scanLiveTranscripts(preferences2);
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const subagentHintsById = /* @__PURE__ */ new Map();
    for (const t of transcripts) {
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
    const overflowAgents = [];
    const claimedCustomDesks = /* @__PURE__ */ new Set();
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
        overflowAgents.push({
          id: `custom-${def.name}`,
          deskId: `desk-custom-${def.name}`,
          name: def.name,
          role: classified.displayRole || "Subagente Personalizado",
          zone: classified.zone,
          status: "idle",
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
    const prioritized = [...transcripts].sort((a, b) => {
      const rank = (s) => s === "error" ? 0 : s === "working" ? 1 : 2;
      const diff = rank(a.status) - rank(b.status);
      return diff !== 0 ? diff : b.mtimeMs - a.mtimeMs;
    });
    for (const t of prioritized) {
      const hint = subagentHintsById.get(t.conversationId);
      const classified = classifyAgentZone({
        typeName: hint?.ref.typeName,
        role: hint?.ref.role,
        title: t.title,
        activeTool: t.activeTool,
        recentTools: t.recentTools,
        contentSample: t.contentSample
      });
      const targetDesk = DEFAULT_OFFICE_ROSTER.find((d) => d.deskId === classified.preferredDeskId) ?? DEFAULT_OFFICE_ROSTER[0];
      const baseAgent = {
        id: t.conversationId,
        deskId: targetDesk.deskId,
        name: classified.displayName || hint?.ref.role || targetDesk.name,
        role: classified.displayRole || hint?.ref.typeName || targetDesk.role,
        zone: classified.zone,
        status: t.status,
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
        deskAssignments.set(targetDesk.deskId, baseAgent);
      } else if (t.status === "working" || t.status === "error") {
        overflowAgents.push({
          ...baseAgent,
          deskId: `${targetDesk.deskId}-extra-${overflowAgents.length + 1}`,
          name: `${baseAgent.name} #${overflowAgents.length + 2}`
        });
      }
    }
    const agents = [...deskAssignments.values(), ...overflowAgents];
    const counts = {
      total: agents.length,
      working: agents.filter((a) => a.status === "working").length,
      idle: agents.filter((a) => a.status === "idle").length,
      error: agents.filter((a) => a.status === "error").length
    };
    const zones = Object.keys(ZONE_METADATA).map((zoneId) => {
      const meta = ZONE_METADATA[zoneId];
      const inZone = agents.filter((a) => a.zone === zoneId);
      return {
        ...meta,
        total: inZone.length,
        working: inZone.filter((a) => a.status === "working").length,
        idle: inZone.filter((a) => a.status === "idle").length,
        error: inZone.filter((a) => a.status === "error").length
      };
    });
    const recentEvents = transcripts.slice(0, 8).map((t) => {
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
        level: t.status === "error" ? "error" : t.status === "working" ? "work" : "info"
      };
    });
    return {
      generatedAt: nowIso,
      dataMode: "live",
      liveAvailable: transcripts.length > 0 || customDefs.length > 0 || brainDirs.some((d) => d.exists),
      brainDirs,
      preferences: preferences2,
      counts,
      zones,
      agents,
      recentEvents
    };
  }
  getConversationDetail(agentId, preferences2) {
    const snapshot = this.buildLiveSnapshot(preferences2);
    const agent = snapshot.agents.find((a) => a.id === agentId || a.conversationId === agentId || a.deskId === agentId);
    if (!agent) return null;
    const parsed = this.lastParsed.find((t) => t.conversationId === agent.conversationId);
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
  const counts = {
    total: agents.length,
    working: agents.filter((a) => a.status === "working").length,
    idle: agents.filter((a) => a.status === "idle").length,
    error: agents.filter((a) => a.status === "error").length
  };
  const zones = Object.keys(ZONE_METADATA).map((zoneId) => {
    const meta = ZONE_METADATA[zoneId];
    const inZone = agents.filter((a) => a.zone === zoneId);
    return {
      ...meta,
      total: inZone.length,
      working: inZone.filter((a) => a.status === "working").length,
      idle: inZone.filter((a) => a.status === "idle").length,
      error: inZone.filter((a) => a.status === "error").length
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
    recentEvents
  };
}
function buildDemoConversationDetail(agentId, preferences2) {
  const snapshot = buildDemoSnapshot(preferences2);
  const agent = snapshot.agents.find((a) => a.id === agentId || a.conversationId === agentId);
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
