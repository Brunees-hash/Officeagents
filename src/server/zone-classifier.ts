import type { AgentSkillTag, AutomationPropType, CharacterStyle, ZoneId } from "./types.js";

export interface ZoneMeta {
  id: ZoneId;
  name: string;
  subtitle: string;
  accent: string;
}

export const ZONE_METADATA: Record<ZoneId, ZoneMeta> = {
  principal: {
    id: "principal",
    name: "Escritorio Principal",
    subtitle: "Orquestador Antigravity",
    accent: "#2563eb",
  },
  odoo: {
    id: "odoo",
    name: "Ala Odoo ERP",
    subtitle: "Browser QA, Auditoría, Reportes y Finanzas",
    accent: "#0d9488",
  },
  cisco: {
    id: "cisco",
    name: "Ala Redes / Cisco",
    subtitle: "analista_en_vivo · ejecutor_sandbox · revisor_tecnico",
    accent: "#d97706",
  },
  creativo: {
    id: "creativo",
    name: "Rincón Creativo",
    subtitle: "Diseño Visual, Imágenes & Videos",
    accent: "#e11d48",
  },
  automatizaciones: {
    id: "automatizaciones",
    name: "Anexo Automatizaciones",
    subtitle: "Estaciones dinámicas (/automation · /schedule)",
    accent: "#7c3aed",
  },
};

export interface RosterDesk {
  deskId: string;
  name: string;
  role: string;
  zone: ZoneId;
  matchTokens: string[];
  characterStyle: CharacterStyle;
}

/**
 * Default office roster matching the user's real Antigravity wings.
 * Real transcripts and subagents automatically bind to the matching desk
 * (or spawn overflow desks in the appropriate wing when parallel agents run).
 */
export const DEFAULT_OFFICE_ROSTER: RosterDesk[] = [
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
      accessory: "coffee",
    },
  },
  {
    deskId: "desk-odoo-qa",
    name: "Browser QA Odoo",
    role: "QA & Auditoría ERP",
    zone: "odoo",
    matchTokens: ["browser", "odoo", "qa", "auditoria", "auditoría", "erp"],
    characterStyle: {
      shirt: "#d1fae5",
      hair: "#4a3222",
      skin: "#e8b892",
      tie: "#0f766e",
      accessory: "glasses",
    },
  },
  {
    deskId: "desk-odoo-finanzas",
    name: "Browser Finanzas",
    role: "Reportes & Finanzas Odoo",
    zone: "odoo",
    matchTokens: ["finanzas", "reportes", "contabilidad", "facturacion", "facturación", "invoice", "accounting", "balance", "produccion", "producción", "mayor"],
    characterStyle: {
      shirt: "#e0f2fe",
      hair: "#1f2937",
      skin: "#f4ccb0",
      tie: "#0369a1",
      accessory: "badge",
    },
  },
  {
    deskId: "desk-cisco-analista",
    name: "analista_en_vivo",
    role: "Telemetría & Diagnóstico Cisco",
    zone: "cisco",
    matchTokens: ["analista_en_vivo", "analista", "telemetria", "diagnostico", "bgp", "ospf", "ping"],
    characterStyle: {
      shirt: "#fef3c7",
      hair: "#3f2e21",
      skin: "#eab991",
      tie: "#b45309",
      accessory: "headset",
    },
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
      accessory: "badge",
    },
  },
  {
    deskId: "desk-cisco-revisor",
    name: "revisor_tecnico",
    role: "Auditoría Técnica & Seguridad Red",
    zone: "cisco",
    matchTokens: ["revisor_tecnico", "revisor", "acl", "firewall", "cisco", "redes", "network"],
    characterStyle: {
      shirt: "#f1f5f9",
      hair: "#52525b",
      skin: "#f3c7a1",
      tie: "#92400e",
      accessory: "glasses",
    },
  },
  {
    deskId: "desk-creativo-gen",
    name: "Generador de Imágenes",
    role: "Diseño Visual, Imágenes & Videos",
    zone: "creativo",
    matchTokens: [
      "generate_image",
      "generador",
      "imagen",
      "imágenes",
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
      "svg",
    ],
    characterStyle: {
      shirt: "#ffe4e6",
      hair: "#581c3a",
      skin: "#f0c29e",
      accessory: "beret",
    },
  },
];

export interface ClassificationInput {
  typeName?: string;
  role?: string;
  title?: string;
  activeTool?: string | null;
  recentTools?: string[];
  contentSample?: string;
  currentTurnText?: string;
  currentTurnTools?: string[];
}

export interface ClassificationResult {
  zone: ZoneId;
  preferredDeskId: string;
  displayName?: string;
  displayRole?: string;
}

const CODE_GITHUB_DEV_RE =
  /\b(github|git\s+(?:pull|push|commit|fetch|merge|rebase|checkout|clone|status|diff|log|branch)|officeagents|ai-office|plugin\.json|preferences\.json|sidecars?|mcp\s+server|servidor\s+mcp|npm\s+(?:test|run|install|ci)|pnpm|yarn|node\s+--check|typecheck|vite|esbuild|pull\s+request|commit\s+[0-9a-f]{6,}|rama\s+(?:main|master|dev|develop)|repositorio|repo\b|actualiz\w*\s+el\s+plugin|plugin\s+local|c[oó]digo\s+(?:fuente|del\s+repo|del\s+proyecto|del\s+plugin|en\s+github|ts|js|python|css|html)|(?:revisar|editar|corregir|subir)\s+(?:el\s+)?c[oó]digo|codebase|refactor|typescript)\b/i;

const BARE_FOLLOWUP_RE =
  /^(?:s[ií]|no|ok|oka|dale|listo|perfecto|gracias|buenas|hola|contin[uú]a|sigue|hazlo|adelante|aprobado|confirmado|por\s+favor|porfa)[!.,?\s]*$/i;

export function classifyAgentZone(input: ClassificationInput): ClassificationResult {
  const typeName = (input.typeName ?? "").toLowerCase();
  const role = (input.role ?? "").toLowerCase();
  const activeTool = (input.activeTool ?? "").toLowerCase();
  const currentTurnClean = (input.currentTurnText ?? "").trim();
  const hasSubstantiveCurrentTurn =
    !typeName &&
    currentTurnClean.length > 0 &&
    !BARE_FOLLOWUP_RE.test(currentTurnClean) &&
    (currentTurnClean.length >= 16 ||
      CODE_GITHUB_DEV_RE.test(currentTurnClean) ||
      /\b(odoo|erp|facturaci[oó]n|contabilidad|finanzas|cisco|bgp|ospf|vlan|router|switch|firewall|v[ií]deo|imagen|mockup|logo)\b/i.test(
        currentTurnClean,
      ));

  const effectiveTools = hasSubstantiveCurrentTurn
    ? (input.currentTurnTools ?? (activeTool ? [activeTool] : []))
    : (input.recentTools ?? []);
  const toolsText = effectiveTools.join(" ").toLowerCase();
  const textBody = hasSubstantiveCurrentTurn
    ? currentTurnClean
    : `${input.title ?? ""} ${input.contentSample ?? ""}`;
  const combined = `${typeName} ${role} ${activeTool} ${toolsText} ${textBody}`.toLowerCase();

  // 1. Explicit Cisco / Networks subagent identities (snake_case & kebab-case)
  if (combined.includes("analista_en_vivo") || combined.includes("analista-en-vivo")) {
    return { zone: "cisco", preferredDeskId: "desk-cisco-analista", displayName: "analista_en_vivo", displayRole: "Telemetría & Diagnóstico Cisco" };
  }
  if (combined.includes("ejecutor_sandbox") || combined.includes("ejecutor-sandbox")) {
    return { zone: "cisco", preferredDeskId: "desk-cisco-sandbox", displayName: "ejecutor_sandbox", displayRole: "Pruebas & Lab Sandbox" };
  }
  if (combined.includes("revisor_tecnico") || combined.includes("revisor-tecnico")) {
    return { zone: "cisco", preferredDeskId: "desk-cisco-revisor", displayName: "revisor_tecnico", displayRole: "Auditoría Técnica & Seguridad Red" };
  }

  // 2. Explicit Odoo custom subagents
  if (combined.includes("odoo-qa-auditor") || combined.includes("odoo_qa_auditor")) {
    return { zone: "odoo", preferredDeskId: "desk-odoo-qa", displayName: "Browser QA Odoo", displayRole: "QA & Auditoría ERP" };
  }
  if (combined.includes("odoo-finanzas") || combined.includes("odoo_finanzas")) {
    return { zone: "odoo", preferredDeskId: "desk-odoo-finanzas", displayName: "Browser Finanzas", displayRole: "Reportes & Finanzas Odoo" };
  }

  // 3. Explicit Creative subagents or active media generation tools
  const hasExplicitCreativeToolOrAgent =
    combined.includes("generador-imagenes") ||
    combined.includes("generador_imagenes") ||
    combined.includes("creador-videos") ||
    combined.includes("creador_videos") ||
    activeTool.includes("generate_image") ||
    toolsText.includes("generate_image") ||
    activeTool.includes("generate_video") ||
    toolsText.includes("generate_video");

  if (hasExplicitCreativeToolOrAgent) {
    return {
      zone: "creativo",
      preferredDeskId: "desk-creativo-gen",
      displayName: "Generador de Imágenes",
      displayRole: "Diseño Visual, Imágenes & Videos",
    };
  }

  // 4. Explicit browser subagent or active browser tool in current turn
  if (typeName === "browser" || activeTool.includes("browser") || toolsText.includes("browser")) {
    if (/\b(finanzas|reporte|reportes|contabilidad|factura|balance|asiento|invoice|accounting)\b/.test(combined)) {
      return { zone: "odoo", preferredDeskId: "desk-odoo-finanzas", displayName: "Browser Finanzas", displayRole: "Reportes & Finanzas Odoo" };
    }
    return { zone: "odoo", preferredDeskId: "desk-odoo-qa", displayName: "Browser QA Odoo", displayRole: "QA & Auditoría ERP" };
  }

  // 5. Code, GitHub, Git, Plugin & Repo maintenance in main chat -> Antigravity (Escritorio Principal)
  if (!typeName && CODE_GITHUB_DEV_RE.test(combined)) {
    return {
      zone: "principal",
      preferredDeskId: "desk-principal-boss",
      displayName: "Antigravity",
      displayRole: "Orquestador Principal",
    };
  }

  // 6. Creative Corner keywords (image & video creation)
  if (
    /\b(generador\s+de\s+im[aá]genes|image[_-]?gen|generar\s+imagen|dise[ñn]o\s+gr[aá]fico|producci[oó]n\s+audiovisual|audiovisual|crear\s+v[ií]deos?|generar\s+v[ií]deos?|editar\s+v[ií]deos?|producir\s+v[ií]deos?|v[ií]deo\s+promocional|reel|locuci[oó]n|storyboard|motion\s+graphics|ffmpeg|remotion|moviepy)\b/.test(
      combined,
    )
  ) {
    return {
      zone: "creativo",
      preferredDeskId: "desk-creativo-gen",
      displayName: "Generador de Imágenes",
      displayRole: "Diseño Visual, Imágenes & Videos",
    };
  }

  // 7. Odoo ERP Wing keywords (Odoo / QA / Finance work)
  if (/\b(odoo|erp|facturaci[oó]n|contabilidad|finanzas|auditor[ií]a\s+erp|qa\s+odoo|reportes\s+financieros)\b/.test(combined)) {
    if (/\b(finanzas|reporte|reportes|contabilidad|factura|balance|asiento|invoice|accounting)\b/.test(combined)) {
      return { zone: "odoo", preferredDeskId: "desk-odoo-finanzas", displayName: "Browser Finanzas", displayRole: "Reportes & Finanzas Odoo" };
    }
    return { zone: "odoo", preferredDeskId: "desk-odoo-qa", displayName: "Browser QA Odoo", displayRole: "QA & Auditoría ERP" };
  }

  // 8. General Cisco / Networking keywords
  if (/\b(cisco|ios-xe|nx-os|bgp|ospf|eigrp|vlan|vrf|netmiko|napalm|packet\s*tracer|gns3|eve-ng|firewall|acl|router|switch|subred)\b/.test(combined)) {
    if (/\b(sandbox|lab|simula|ejecut)\b/.test(combined)) {
      return { zone: "cisco", preferredDeskId: "desk-cisco-sandbox" };
    }
    if (/\b(revis|audit|pol[ií]tica|seguridad|acl|compliance)\b/.test(combined)) {
      return { zone: "cisco", preferredDeskId: "desk-cisco-revisor" };
    }
    return { zone: "cisco", preferredDeskId: "desk-cisco-analista" };
  }

  // 9. Default: Escritorio Principal (Antigravity orchestrator)
  return { zone: "principal", preferredDeskId: "desk-principal-boss" };
}

function shortFileName(rawPath: unknown): string {
  if (typeof rawPath !== "string" || !rawPath.trim()) return "";
  const noQuery = rawPath.split("#")[0].split("?")[0].trim();
  const normalized = noQuery.replace(/^(?:file|devbox):\/+/i, "").replace(/\\/g, "/");
  const parts = normalized.split("/").filter(Boolean);
  return parts[parts.length - 1] ?? "";
}

export function cleanMarkdownForHumans(raw: string): string {
  if (!raw) return "";
  return raw
    .replace(/```[\s\S]*?```/g, " [código] ")
    .replace(/\[([^\]]+)\]\((?:https?:\/\/|file:\/\/|devbox:\/\/)[^)]+\)/gi, (_m, label: string) => {
      const cleanLabel = String(label || "").trim();
      if (/^(?:file|devbox):\/\//i.test(cleanLabel)) {
        return shortFileName(cleanLabel) || "archivo";
      }
      return cleanLabel;
    })
    .replace(/(?:file|devbox):\/\/\/[^\s)>\]]+/gi, (uri) => shortFileName(uri) || "archivo")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/<\/?[A-Z_]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function formatToolActionSpanish(
  toolName: string | null | undefined,
  args?: Record<string, unknown>,
  contextHint?: string,
): string {
  if (!toolName) return "Preparando siguiente paso...";
  const t = toolName.toLowerCase();
  const ctxLower = (contextHint ?? "").toLowerCase();

  if (t === "invoke_subagent") {
    const subs = Array.isArray(args?.Subagents) ? args.Subagents : [];
    const roles = subs
      .map((s) =>
        typeof s === "object" && s !== null
          ? String((s as Record<string, unknown>).Role ?? (s as Record<string, unknown>).TypeName ?? "")
          : "",
      )
      .filter(Boolean);
    return roles.length > 0 ? `Coordinando con ${roles.slice(0, 2).join(", ")}` : "Pidiendo apoyo a un agente del equipo";
  }
  if (t === "define_subagent") {
    return "Preparando especialista del equipo";
  }
  if (t === "swarm") {
    const act = typeof args?.action === "string" ? args.action.toLowerCase() : "";
    const wName = typeof args?.name === "string" && args.name.trim() ? args.name.trim() : "";
    if (act === "add") {
      return wName ? `🐝 Convocando agente Swarm (${wName})` : "🐝 Convocando refuerzos Swarm";
    }
    if (act === "kill") {
      return wName ? `🐝 Cerrando misión de ${wName}` : "🐝 Cerrando misión de agente Swarm";
    }
    if (act === "title") {
      return "🐝 Organizando misión del equipo Swarm";
    }
    return "🐝 Coordinando equipo Swarm";
  }
  if (t === "post_message") {
    return "📋 Publicando tarea en pizarra Swarm";
  }
  if (t === "read_board") {
    return "👀 Revisando avances del equipo Swarm";
  }
  if (t === "swarm_wait") {
    return "⏳ Esperando reportes del equipo Swarm";
  }
  if (t === "generate_image") {
    return "Diseñando imagen en el Rincón Creativo";
  }
  if (t === "generate_video") {
    return "🎬 Generando video...";
  }
  if (t === "run_command") {
    const rawCmd = typeof args?.CommandLine === "string" ? args.CommandLine : "";
    if (/\b(ffmpeg|remotion|moviepy)\b/i.test(rawCmd)) {
      return "🎬 Renderizando video...";
    }
    if (/\bgit\s+(?:push|pull|commit)\b/i.test(rawCmd)) {
      return "Guardando y sincronizando cambios en GitHub";
    }
    if (/\bgit\s+(?:status|diff|log|show|rev-parse)\b/i.test(rawCmd)) {
      return "Revisando últimos cambios del proyecto";
    }
    if (/\b(?:npm\s+test|pytest|vitest|node\s+--test)\b/i.test(rawCmd)) {
      return "Probando que todo funcione sin errores";
    }
    if (/\b(?:npm\s+run\s+build|typecheck|tsc|vite)\b/i.test(rawCmd)) {
      return "Preparando y compilando la actualización";
    }
    if (/\b(?:npm\s+install|pip\s+install|pnpm|yarn)\b/i.test(rawCmd)) {
      return "Instalando componentes necesarios";
    }
    if (/\b(?:rg|grep|find|ls|dir)\b/i.test(rawCmd)) {
      return "Buscando información en tus archivos";
    }
    if (/\b(?:odoo|psql|xmlrpc)\b/i.test(rawCmd) || ctxLower.includes("odoo")) {
      return "Consultando datos de Odoo";
    }
    if (/\b(?:ping|traceroute|bgp|ospf|vlan|netmiko|ssh)\b/i.test(rawCmd) || ctxLower.includes("cisco")) {
      return "Verificando conexión de la red Cisco";
    }
    if (/\.(?:docx|pdf|xlsx|pptx)\b/i.test(rawCmd)) {
      return "Generando y verificando tu documento";
    }
    return "Ejecutando verificación automática en el sistema";
  }
  if (t === "view_file" || t === "read_file") {
    const fn = shortFileName(args?.AbsolutePath ?? args?.file_path ?? args?.path);
    const isOdoo = fn.toLowerCase().includes("odoo") || ctxLower.includes("odoo");
    if (isOdoo) {
      return fn ? `Revisando ${fn} de Odoo` : "Revisando archivos de Odoo";
    }
    return fn ? `Revisando el archivo ${fn}` : "Revisando archivos del proyecto";
  }
  if (
    t === "write_to_file" ||
    t === "write_file" ||
    t === "replace_file_content" ||
    t === "multi_replace_file_content" ||
    t === "edit_file"
  ) {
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
    return "Buscando información actualizada en internet";
  }
  if (t.includes("browser")) {
    const urlText = typeof args?.url === "string" ? args.url : "";
    const promptText = typeof args?.Prompt === "string" ? args.Prompt : "";
    const combinedBrowser = `${urlText} ${promptText} ${ctxLower}`.toLowerCase();
    return combinedBrowser.includes("odoo")
      ? "Revisando Odoo en el navegador para verificar datos"
      : "Revisando página web en el navegador";
  }
  if (t === "ask_question") return "Esperando tu respuesta para continuar";
  if (t === "exit_plan_mode") return "Plan listo · pasando a aplicar los cambios";
  if (t === "send_message") return "Coordinando avances con el equipo";
  if (t === "schedule") return "Configurando tarea automática";
  if (t.includes("odoo")) return "Consultando y revisando datos en Odoo";
  if (t.includes("github")) return "Consultando tu repositorio en GitHub";

  const friendlyName = toolName
    .replace(/^(?:mcp_|default_api:|google:)/i, "")
    .replace(/[_-]+/g, " ")
    .trim();
  return `Consultando ${friendlyName || "herramienta"}`;
}

export function buildHumanThinkingAction(
  lastUserPrompt: string,
  zone: ZoneId,
  lastToolAction?: string | null,
): string {
  const cleanPrompt = cleanMarkdownForHumans(lastUserPrompt);
  const lower = cleanPrompt.toLowerCase();

  if (zone === "odoo") {
    return "Voy a revisar Odoo para atender tu consulta...";
  }
  if (zone === "cisco") {
    return "Analizando la red Cisco para diagnosticar...";
  }
  if (zone === "creativo") {
    return "Preparando propuesta visual en Rincón Creativo...";
  }
  if (lastToolAction) {
    const shortAction = lastToolAction.replace(/[….]$/, "").toLowerCase().slice(0, 36);
    return `Analizando resultados (${shortAction})...`;
  }
  if (CODE_GITHUB_DEV_RE.test(lower)) {
    return "Revisando código y cambios en GitHub...";
  }
  const bareGreeting = /^(?:hola|hello|hi|hey|ok|oka|dale|si|sí|buenas|gracias|perfecto)[!.,?\s]*$/i.test(lower);
  if (cleanPrompt.length >= 4 && !bareGreeting) {
    const snippet = cleanPrompt.length > 38 ? `${cleanPrompt.slice(0, 38)}…` : cleanPrompt;
    return `Analizando: «${snippet}»`;
  }
  return "Preparando respuesta a tu mensaje...";
}

export function buildHumanIdleAction(lastToolAction: string | null): string {
  if (lastToolAction) {
    const trimmed = lastToolAction.slice(0, 40);
    return `En pausa · último: ${trimmed}${lastToolAction.length > 40 ? "…" : ""}`;
  }
  return "Tomando café · listo para ayudarte";
}

export function classifyAutomationProp(text: string): AutomationPropType {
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

export function formatCronSchedule(cronRaw: string): string {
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

function parseCronField(field: string, min: number, max: number): Set<number> | null {
  const result = new Set<number>();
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

export function computeNextCronRun(
  cronRaw: string,
  paused = false,
  now = new Date(),
): { nextRunAt: string | null; nextRunInLabel: string } {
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

  const dows = new Set<number>();
  for (const d of rawDows) {
    dows.add(d === 7 ? 0 : d);
  }

  const domWild = parts[2] === "*";
  const dowWild = parts[4] === "*";

  const startMs = Math.floor(now.getTime() / 60_000) * 60_000 + 60_000;
  // Compare against local/Bolivia UTC-4 wall-clock so cron "08:00" matches 08:00 BO cleanly
  const boOffsetMs = 4 * 3_600_000;
  for (let offsetMin = 0; offsetMin < 11_520; offsetMin++) {
    const candidateMs = startMs + offsetMin * 60_000;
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

    const diffMin = Math.max(1, Math.round((candidateMs - now.getTime()) / 60_000));
    let nextRunInLabel: string;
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
      const h = Math.floor((diffMin % 1440) / 60);
      nextRunInLabel = h > 0 ? `En ${days}d ${h}h` : `En ${days}d`;
    }
    return { nextRunAt: new Date(candidateMs).toISOString(), nextRunInLabel };
  }

  return { nextRunAt: null, nextRunInLabel: "Programada" };
}

export function getDefaultSkillsForAgent(deskIdOrName: string, zone: ZoneId): AgentSkillTag[] {
  const key = deskIdOrName.toLowerCase();
  if (key.includes("boss") || key === "antigravity") {
    return [
      { id: "orchestrate", label: "Orquestación & Swarm", icon: "🧭" },
      { id: "plan", label: "Arquitectura & Planes", icon: "📋" },
      { id: "delegate", label: "Delegar Subagentes", icon: "🤝" },
      { id: "code", label: "Edición de Código", icon: "💻" },
    ];
  }
  if (key.includes("odoo-qa") || (zone === "odoo" && key.includes("qa"))) {
    return [
      { id: "odoo-qa", label: "Pruebas QA Odoo", icon: "🧪" },
      { id: "browser-erp", label: "Auditoría Web en Vivo", icon: "🌐" },
      { id: "invoices", label: "Facturas & Ventas", icon: "🧾" },
      { id: "permissions", label: "Permisos Multi-Compañía", icon: "🔐" },
    ];
  }
  if (key.includes("odoo-finanzas") || zone === "odoo") {
    return [
      { id: "odoo-finanzas", label: "Finanzas & Libro Mayor", icon: "📊" },
      { id: "bank-recon", label: "Conciliación Bancaria", icon: "🏦" },
      { id: "taxes", label: "Impuestos & Retenciones", icon: "📑" },
      { id: "reports", label: "Reportes Contables", icon: "🖨️" },
    ];
  }
  if (key.includes("cisco-analista") || key.includes("analista")) {
    return [
      { id: "telemetry", label: "Telemetría Cisco en Vivo", icon: "📡" },
      { id: "routing", label: "BGP / OSPF / Latencia", icon: "🌐" },
      { id: "syslog", label: "Diagnóstico Syslog", icon: "📈" },
    ];
  }
  if (key.includes("cisco-sandbox") || key.includes("sandbox")) {
    return [
      { id: "sandbox-lab", label: "Lab & Pruebas Sandbox", icon: "🧰" },
      { id: "vlan", label: "Switch / Router IOS-XE", icon: "🔀" },
      { id: "rollback", label: "Validación Segura", icon: "✅" },
    ];
  }
  if (key.includes("cisco-revisor") || key.includes("revisor") || zone === "cisco") {
    return [
      { id: "acl-sec", label: "Auditoría ACL & Firewall", icon: "🛡️" },
      { id: "compliance", label: "Hardening CIS Red", icon: "🔒" },
      { id: "review", label: "Revisión Técnica", icon: "🔎" },
    ];
  }
  if (key.includes("creativo") || key.includes("generador") || zone === "creativo") {
    return [
      { id: "design", label: "Diseño & Imágenes", icon: "🎨" },
      { id: "creador-videos", label: "Videos & Reels (creador-videos)", icon: "🎬" },
      { id: "ui-mockups", label: "Mockups & Banners", icon: "🖼️" },
      { id: "ffmpeg", label: "Storyboard & FFmpeg", icon: "🎞️" },
    ];
  }
  if (zone === "automatizaciones") {
    return [
      { id: "cron", label: "Ejecución Programada", icon: "⏰" },
      { id: "background", label: "Segundo Plano", icon: "⚙️" },
    ];
  }
  return [
    { id: "helper", label: "Apoyo Especializado", icon: "⚡" },
    { id: "research", label: "Análisis Rápido", icon: "🔍" },
  ];
}

export function extractSkillTagsFromMarkdown(mdContent: string, fallbackZone: ZoneId): AgentSkillTag[] {
  const lower = mdContent.toLowerCase();
  const tags: AgentSkillTag[] = [];
  const pushTag = (id: string, label: string, icon: string) => {
    if (!tags.some((t) => t.id === id)) {
      tags.push({ id, label, icon });
    }
  };

  if (/\bcreador-videos\b|video|ffmpeg|remotion|moviepy|storyboard/.test(lower)) {
    pushTag("creador-videos", "Videos (creador-videos)", "🎬");
  }
  if (/generate_image|im[aá]gen|mockup|banner|ilustraci[oó]n|dise[ñn]o/.test(lower)) {
    pushTag("design", "Diseño & Imágenes", "🎨");
  }
  if (/odoo|contab|finanz|factura|balance|conciliaci[oó]n/.test(lower)) {
    pushTag("odoo", "Odoo ERP & Contabilidad", "📊");
  }
  if (/qa|auditor|permiso|staging|browser/.test(lower)) {
    pushTag("qa", "QA & Auditoría Web", "🧪");
  }
  if (/cisco|bgp|ospf|vlan|acl|firewall|ios-xe|sandbox|telemetr[ií]a/.test(lower)) {
    pushTag("cisco", "Redes & Seguridad Cisco", "🛡️");
  }
  if (/ai-office|oficina|subagente|swarm/.test(lower)) {
    pushTag("office", "Monitoreo AI Office", "🏢");
  }

  const defaults = getDefaultSkillsForAgent("", fallbackZone);
  for (const d of defaults) {
    if (tags.length >= 4) break;
    pushTag(d.id, d.label, d.icon);
  }
  return tags.slice(0, 5);
}

export interface QuickSummonTemplate {
  id: string;
  label: string;
  icon: string;
  agentType: string;
  prompt: string;
}

export const QUICK_SUMMON_TEMPLATES: QuickSummonTemplate[] = [
  {
    id: "tpl-odoo-qa",
    label: "Auditar facturas Odoo",
    icon: "🧪",
    agentType: "odoo-qa-auditor",
    prompt: "Auditar flujo de ventas, facturas recientes y permisos contables en Odoo.",
  },
  {
    id: "tpl-odoo-fin",
    label: "Conciliación y balance",
    icon: "📊",
    agentType: "odoo-finanzas",
    prompt: "Revisar libro mayor, conciliación bancaria e impuestos del período en Odoo.",
  },
  {
    id: "tpl-cisco-live",
    label: "Chequear enlaces Cisco",
    icon: "📡",
    agentType: "analista-en-vivo",
    prompt: "Inspeccionar vecinos BGP/OSPF, latencia WAN y errores en interfaces Cisco.",
  },
  {
    id: "tpl-cisco-sec",
    label: "Auditar ACL y firewall",
    icon: "🛡️",
    agentType: "revisor-tecnico",
    prompt: "Auditar reglas ACL, exposición de puertos y hardening CIS en equipos de red.",
  },
  {
    id: "tpl-crea-img",
    label: "Crear banner / mockup",
    icon: "🎨",
    agentType: "generador-imagenes",
    prompt: "Diseñar mockup visual y banner promocional en alta calidad para el proyecto.",
  },
  {
    id: "tpl-crea-vid",
    label: "Guion + video promo",
    icon: "🎬",
    agentType: "generador-imagenes",
    prompt: "Crear guion, storyboard y renderizar un video corto MP4 promocional con creador-videos.",
  },
];


