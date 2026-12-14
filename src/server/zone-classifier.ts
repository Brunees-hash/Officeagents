import type { AutomationPropType, CharacterStyle, ZoneId } from "./types.js";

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
}

export interface ClassificationResult {
  zone: ZoneId;
  preferredDeskId: string;
  displayName?: string;
  displayRole?: string;
}

export function classifyAgentZone(input: ClassificationInput): ClassificationResult {
  const typeName = (input.typeName ?? "").toLowerCase();
  const role = (input.role ?? "").toLowerCase();
  const activeTool = (input.activeTool ?? "").toLowerCase();
  const toolsText = (input.recentTools ?? []).join(" ").toLowerCase();
  const combined = `${typeName} ${role} ${input.title ?? ""} ${activeTool} ${toolsText} ${input.contentSample ?? ""}`.toLowerCase();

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

  // 3. Creative Corner (image & video generation tools or creative subagents)
  if (
    combined.includes("generador-imagenes") ||
    combined.includes("generador_imagenes") ||
    combined.includes("creador-videos") ||
    combined.includes("creador_videos") ||
    activeTool.includes("generate_image") ||
    toolsText.includes("generate_image") ||
    activeTool.includes("generate_video") ||
    toolsText.includes("generate_video") ||
    /\b(generador\s+de\s+im[aá]genes|image[_-]?gen|generar\s+imagen|dise[ñn]o\s+gr[aá]fico|crear\s+v[ií]deos?|generar\s+v[ií]deos?|editar\s+v[ií]deos?|producir\s+v[ií]deos?|v[ií]deo\s+promocional|storyboard|motion\s+graphics|ffmpeg|remotion|moviepy)\b/.test(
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

  // 4. Odoo ERP Wing (browser subagents or Odoo / QA / Finance work)
  if (
    typeName === "browser" ||
    activeTool.includes("browser") ||
    /\b(odoo|erp|facturaci[oó]n|contabilidad|finanzas|auditor[ií]a\s+erp|qa\s+odoo|reportes\s+financieros)\b/.test(combined)
  ) {
    if (/\b(finanzas|reporte|reportes|contabilidad|factura|balance|asiento|invoice|accounting)\b/.test(combined)) {
      return { zone: "odoo", preferredDeskId: "desk-odoo-finanzas", displayName: "Browser Finanzas", displayRole: "Reportes & Finanzas Odoo" };
    }
    return { zone: "odoo", preferredDeskId: "desk-odoo-qa", displayName: "Browser QA Odoo", displayRole: "QA & Auditoría ERP" };
  }

  // 4. General Cisco / Networking keywords
  if (/\b(cisco|ios-xe|nx-os|bgp|ospf|eigrp|vlan|vrf|netmiko|napalm|packet\s*tracer|gns3|eve-ng|firewall|acl|router|switch|subred)\b/.test(combined)) {
    if (/\b(sandbox|lab|simula|ejecut)\b/.test(combined)) {
      return { zone: "cisco", preferredDeskId: "desk-cisco-sandbox" };
    }
    if (/\b(revis|audit|pol[ií]tica|seguridad|acl|compliance)\b/.test(combined)) {
      return { zone: "cisco", preferredDeskId: "desk-cisco-revisor" };
    }
    return { zone: "cisco", preferredDeskId: "desk-cisco-analista" };
  }

  // 5. Default: Escritorio Principal (Antigravity orchestrator)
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

  if (/\b(odoo|factura|facturas|erp|contabilidad|finanzas|ventas?|asientos?)\b/i.test(lower) || zone === "odoo") {
    return "Voy a revisar Odoo para atender tu consulta...";
  }
  if (/\b(cisco|red|redes|router|switch|vlan|bgp|ospf|ping|firewall)\b/i.test(lower) || zone === "cisco") {
    return "Analizando la red Cisco para diagnosticar...";
  }
  if (/\b(v[ií]deo|v[ií]deos|imagen|im[aá]genes|logo|banner|dise[ñn]o|mockup)\b/i.test(lower) || zone === "creativo") {
    return "Preparando propuesta visual en Rincón Creativo...";
  }
  if (lastToolAction) {
    const shortAction = lastToolAction.replace(/[….]$/, "").toLowerCase().slice(0, 36);
    return `Analizando resultados (${shortAction})...`;
  }
  const bareGreeting = /^(?:hola|hello|hi|hey|ok|oka|dale|si|sí|buenas|gracias|perfecto)[!.,?]*$/i.test(lower);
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

