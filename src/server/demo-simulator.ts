import type {
  AgentStatus,
  AgentStepSummary,
  ConversationDetail,
  OfficeAgent,
  OfficeEvent,
  OfficePreferences,
  OfficeSnapshot,
  ZoneId,
} from "./types.js";
import { buildTurnTimeline } from "./brain-watcher.js";
import { DEFAULT_OFFICE_ROSTER, ZONE_METADATA } from "./zone-classifier.js";

interface DemoPhase {
  status: AgentStatus;
  action: string;
  tool: string | null;
  title: string;
  summary: string;
  errorMessage?: string | null;
}

const DEMO_SCRIPTS: Record<string, DemoPhase[]> = {
  "desk-principal-boss": [
    {
      status: "working",
      action: "Delegando auditoría Odoo y revisión Cisco",
      tool: "invoke_subagent",
      title: "Orquestación diaria: ERP + Red + Branding",
      summary: "Coordinando 3 flujos en paralelo: cierre contable Odoo, validación de rutas BGP en Cisco y banner de release.",
    },
    {
      status: "working",
      action: "Editando plan de despliegue en workspace",
      tool: "replace_file_content",
      title: "Orquestación diaria: ERP + Red + Branding",
      summary: "Consolidando resultados de los subagentes y preparando checklist final para producción.",
    },
    {
      status: "idle",
      action: "Tomando café · esperando nuevas órdenes",
      tool: null,
      title: "Orquestación diaria: ERP + Red + Branding",
      summary: "Todas las tareas delegadas reportaron avance. Listo para el siguiente prompt.",
    },
  ],
  "desk-odoo-qa": [
    {
      status: "working",
      action: "Browser QA: verificando flujo de facturación",
      tool: "browser",
      title: "Auditoría QA módulo account_move Odoo 18",
      summary: "Recorriendo creación de factura, notas de crédito y validación fiscal en entorno staging.",
    },
    {
      status: "working",
      action: "Capturando evidencia de permisos contables",
      tool: "browser",
      title: "Auditoría QA módulo account_move Odoo 18",
      summary: "Comprobando reglas de registro multi-compañía y roles de usuario auditor.",
    },
    {
      status: "idle",
      action: "Pausa de café · 14/14 pruebas QA verdes",
      tool: null,
      title: "Auditoría QA módulo account_move Odoo 18",
      summary: "Suite QA completada sin regresiones visuales ni errores RPC.",
    },
  ],
  "desk-odoo-finanzas": [
    {
      status: "working",
      action: "Generando reporte flujo de caja Q4",
      tool: "browser",
      title: "Reportes Financieros & Conciliación Bancaria",
      summary: "Exportando libro mayor y validando descuadres en cuentas por cobrar de noviembre-diciembre.",
    },
    {
      status: "idle",
      action: "En espera · reporte financiero listo",
      tool: null,
      title: "Reportes Financieros & Conciliación Bancaria",
      summary: "Conciliación completada al 100%. Balance cuadrado y listo para revisión gerencial.",
    },
    {
      status: "working",
      action: "Auditando impuestos retenidos en Odoo",
      tool: "browser",
      title: "Reportes Financieros & Conciliación Bancaria",
      summary: "Contrastando retenciones de IVA frente al reporte mensual oficial.",
    },
  ],
  "desk-cisco-analista": [
    {
      status: "working",
      action: "Analizando vecinos BGP y latencia WAN",
      tool: "run_command",
      title: "Monitoreo en vivo Core Cisco IOS-XE",
      summary: "Inspeccionando tablas de enrutamiento, utilización de CPU y estado de interfaces trunk.",
    },
    {
      status: "working",
      action: "Correlacionando logs syslog de enlace backup",
      tool: "view_file",
      title: "Monitoreo en vivo Core Cisco IOS-XE",
      summary: "Revisando flaps intermitentes en GigabitEthernet0/0/2 durante ventana de tráfico pico.",
    },
    {
      status: "working",
      action: "Validando SLA IP hacia sucursal norte",
      tool: "run_command",
      title: "Monitoreo en vivo Core Cisco IOS-XE",
      summary: "Latencia estable en 11ms, 0% pérdida de paquetes tras ajuste de QoS.",
    },
  ],
  "desk-cisco-sandbox": [
    {
      status: "working",
      action: "Ejecutando playbook VLAN en sandbox",
      tool: "run_command",
      title: "Laboratorio Sandbox: segmentación VLAN 40",
      summary: "Aplicando plantilla Netmiko en entorno aislado antes de ventana de mantenimiento.",
    },
    {
      status: "error",
      action: "Alerta: conflicto de subred en VLAN 40",
      tool: "run_command",
      title: "Laboratorio Sandbox: segmentación VLAN 40",
      summary: "Se detectó solapamiento con 10.40.0.0/24 en router R2-LAB. Rollback automático ejecutado.",
      errorMessage: "Cisco IOS % 10.40.0.0 overlaps with Vlan14 (exit code 1)",
    },
    {
      status: "working",
      action: "Re-probando subred 10.42.0.0/24 limpia",
      tool: "run_command",
      title: "Laboratorio Sandbox: segmentación VLAN 40",
      summary: "Corregido direccionamiento en laboratorio; pruebas de conectividad ping/traceroute en curso.",
    },
  ],
  "desk-cisco-revisor": [
    {
      status: "idle",
      action: "Tomando café · aguardando diff de ACL",
      tool: null,
      title: "Revisión Técnica de Hardening Cisco",
      summary: "Esperando salida del ejecutor_sandbox para auditar listas de control de acceso y SSH v2.",
    },
    {
      status: "working",
      action: "Auditando ACL perimetral y zero-trust",
      tool: "view_file",
      title: "Revisión Técnica de Hardening Cisco",
      summary: "Verificando que no existan reglas permit any any ni puertos de gestión expuestos.",
    },
    {
      status: "idle",
      action: "Revisión aprobada · reporte firmado",
      tool: null,
      title: "Revisión Técnica de Hardening Cisco",
      summary: "Cumplimiento 98/100 con guía CIS Cisco IOS-XE.",
    },
  ],
  "desk-creativo-gen": [
    {
      status: "working",
      action: "Generando mockup dashboard ejecutivo",
      tool: "generate_image",
      title: "Assets visuales para presentación Q4",
      summary: "Renderizando ilustración isométrica y banners limpios para el portal interno.",
    },
    {
      status: "idle",
      action: "En rincón creativo · bocetando ideas",
      tool: null,
      title: "Assets visuales para presentación Q4",
      summary: "3 variaciones exportadas en alta resolución listas para elegir.",
    },
    {
      status: "working",
      action: "Generando íconos de estado para módulos",
      tool: "generate_image",
      title: "Assets visuales para presentación Q4",
      summary: "Creando set consistente de ilustraciones para Odoo y topología de red.",
    },
  ],
};

export function buildDemoSnapshot(preferences: OfficePreferences, nowMs = Date.now()): OfficeSnapshot {
  // Advance simulation phases smoothly every ~7 seconds
  const tick = Math.floor(nowMs / 7000);
  const nowIso = new Date(nowMs).toISOString();

  const agents: OfficeAgent[] = DEFAULT_OFFICE_ROSTER.map((desk, idx) => {
    const phases = DEMO_SCRIPTS[desk.deskId] ?? [];
    const phase = phases[(tick + idx) % Math.max(phases.length, 1)] ?? {
      status: "idle" as AgentStatus,
      action: "En espera",
      tool: null,
      title: desk.role,
      summary: "Listo para trabajar.",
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
      subagents: isBoss
        ? DEFAULT_OFFICE_ROSTER.slice(1).map((sub) => ({
            conversationId: `demo-conv-${sub.deskId}`,
            typeName: sub.zone === "odoo" ? "browser" : sub.name,
            role: sub.role,
            promptSnippet: `Subagente activo en ${ZONE_METADATA[sub.zone].name}`,
            zone: sub.zone,
            status: "working" as AgentStatus,
          }))
        : [],
      lastUpdatedAt: nowIso,
      sourceApp: "demo",
      errorMessage: phase.errorMessage ?? null,
      stepsCount: 14 + ((tick + idx * 3) % 28),
      isSubagent: !isBoss,
      awaitingConfirmation: false,
      thinkingSinceMs: null,
      isSwarm: false,
      characterStyle: desk.characterStyle,
    };
  });

  // Sample dynamic automations in Demo Mode to showcase the Annex (kept separate from agents)
  const mailWorking = tick % 3 === 0;
  const netWorking = tick % 4 === 1;
  const rawAutomations: OfficeAgent[] = [
    {
      id: "demo-auto-mail",
      deskId: "desk-auto-demo-mail",
      name: "Resumen Correos",
      role: "Automatización · Diario 08:00",
      zone: "automatizaciones",
      status: mailWorking ? "working" : "idle",
      turnState: mailWorking ? "tool" : "idle",
      currentAction: mailWorking ? "⏰ Resumiendo bandeja de entrada" : "⏰ Diario 08:00 · en espera",
      activeTool: mailWorking ? "schedule" : null,
      conversationId: "demo-conv-auto-mail",
      parentConversationId: null,
      conversationTitle: "Cron: 0 8 * * * (Gmail)",
      summary: "Lee los correos prioritarios de las últimas 24h y entrega resumen ejecutivo al Escritorio Principal.",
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
      automationMeta: {
        id: "demo-mail",
        cron: "0 8 * * *",
        scheduleLabel: "Diario 08:00",
        paused: false,
        propType: "mail",
        lastRunAt: nowIso,
      },
      characterStyle: {
        shirt: "#e0e7ff",
        hair: "#3f2e21",
        skin: "#f2c9a0",
        tie: "#6d28d9",
        accessory: "badge",
      },
    },
    {
      id: "demo-auto-cisco",
      deskId: "desk-auto-demo-cisco",
      name: "Salud Red WAN",
      role: "Automatización · Cada 30 min",
      zone: "automatizaciones",
      status: netWorking ? "working" : "idle",
      turnState: netWorking ? "tool" : "idle",
      currentAction: netWorking ? "⏰ Verificando latencia routers" : "⏰ Cada 30 min · en espera",
      activeTool: netWorking ? "run_command" : null,
      conversationId: "demo-conv-auto-cisco",
      parentConversationId: null,
      conversationTitle: "Cron: */30 * * * * (Cisco)",
      summary: "Ejecuta ping/BGP check periódico sobre los enlaces troncales y alerta ante pérdidas.",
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
      automationMeta: {
        id: "demo-cisco",
        cron: "*/30 * * * *",
        scheduleLabel: "Cada 30 min",
        paused: false,
        propType: "network",
        lastRunAt: nowIso,
      },
      characterStyle: {
        shirt: "#fef3c7",
        hair: "#1f2937",
        skin: "#e8b892",
        tie: "#b45309",
        accessory: "glasses",
      },
    },
  ];

  const automations = preferences.hidePausedAutomations
    ? rawAutomations.filter((a) => !a.automationMeta?.paused)
    : rawAutomations;

  const counts = {
    total: agents.length,
    working: agents.filter((a) => a.status === "working").length,
    idle: agents.filter((a) => a.status === "idle").length,
    error: agents.filter((a) => a.status === "error").length,
    canceled: agents.filter((a) => a.status === "canceled").length,
  };

  const agentWingZones: ZoneId[] = ["principal", "odoo", "cisco", "creativo"];
  const zones = agentWingZones.map((zoneId) => {
    const meta = ZONE_METADATA[zoneId];
    const inZone = agents.filter((a) => a.zone === zoneId);
    return {
      ...meta,
      total: inZone.length,
      working: inZone.filter((a) => a.status === "working").length,
      idle: inZone.filter((a) => a.status === "idle").length,
      error: inZone.filter((a) => a.status === "error").length,
      canceled: inZone.filter((a) => a.status === "canceled").length,
    };
  });

  const recentEvents: OfficeEvent[] = agents.slice(0, 6).map((a, i) => ({
    id: `demo-ev-${tick}-${i}`,
    timestamp: new Date(nowMs - i * 18000).toISOString(),
    agentName: a.name,
    zone: a.zone,
    message: a.currentAction,
    level: a.status === "error" ? "error" : a.status === "working" ? "work" : "info",
  }));

  return {
    generatedAt: nowIso,
    dataMode: "demo",
    liveAvailable: false,
    brainDirs: [],
    preferences,
    counts,
    zones,
    agents,
    automations,
    recentEvents,
  };
}

export function buildDemoConversationDetail(agentId: string, preferences: OfficePreferences): ConversationDetail | null {
  const snapshot = buildDemoSnapshot(preferences);
  const agent = [...snapshot.agents, ...snapshot.automations].find(
    (a) => a.id === agentId || a.conversationId === agentId || a.deskId === agentId,
  );
  if (!agent) return null;

  const now = Date.now();
  const steps: AgentStepSummary[] = [
    {
      stepIndex: 0,
      type: "USER_INPUT",
      source: "USER_EXPLICIT",
      status: "DONE",
      createdAt: new Date(now - 240_000).toISOString(),
      summary: agent.conversationTitle,
      toolNames: [],
      isError: false,
    },
    {
      stepIndex: 1,
      type: "PLANNER_RESPONSE",
      source: "MODEL",
      status: "DONE",
      createdAt: new Date(now - 180_000).toISOString(),
      summary: "Plan inicial trazado y contexto verificado.",
      toolNames: agent.activeTool ? [agent.activeTool] : ["view_file"],
      isError: false,
    },
    {
      stepIndex: 2,
      type: agent.activeTool
        ? agent.activeTool.toUpperCase()
        : agent.status === "idle"
          ? "PLANNER_RESPONSE"
          : "GENERIC",
      source: agent.activeTool || agent.status !== "idle" ? "SYSTEM" : "MODEL",
      status: agent.status === "error" ? "ERROR" : agent.status === "working" ? "RUNNING" : "DONE",
      createdAt: new Date(now - 25_000).toISOString(),
      summary: agent.errorMessage ?? agent.summary,
      toolNames: agent.activeTool ? [agent.activeTool] : [],
      isError: agent.status === "error",
    },
  ];

  const { turnTimeline, totalTurnDurationMs } = buildTurnTimeline(steps, now);

  return {
    agent,
    transcriptPath: null,
    steps,
    turnTimeline,
    totalTurnDurationMs,
    definedSubagents: ["analista_en_vivo", "ejecutor_sandbox", "revisor_tecnico"],
    invokedSubagents: agent.subagents,
  };
}
