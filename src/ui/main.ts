import {
  App,
  applyDocumentTheme,
  applyHostFonts,
  applyHostStyleVariables,
} from "@modelcontextprotocol/ext-apps";
import type {
  AutomationPropType,
  ConversationDetail,
  OfficeAgent,
  OfficePreferences,
  OfficeSnapshot,
  ZoneId,
} from "../server/types.js";
import { buildDemoConversationDetail, buildDemoSnapshot } from "../server/demo-simulator.js";
import { PixelOfficeSimulation } from "./office-sim.js";
import { getAgentPixelPortraitUrl } from "./pixel-sprites.js";
import { renderInspectorDrawer } from "./inspector.js";

const POLL_INTERVAL_MS = 1500;

interface UiState {
  connectedToHost: boolean;
  canAttachContext: boolean;
  canSendMessage: boolean;
  isDark: boolean;
  zoomed: boolean;
  snapshot: OfficeSnapshot | null;
  selectedAgentId: string | null;
  inspectorDetail: ConversationDetail | null;
  inspectorLoading: boolean;
  settingsOpen: boolean;
  summonOpen: boolean;
  summonAgentType: string;
  summonNewChat: boolean;
  toast: string | null;
}

const localFallbackPrefs: OfficePreferences = {
  viewMode: "expanded",
  dataMode: "demo",
  watchAllApps: true,
  customBrainDir: null,
  activeZoneFilter: "all",
  soundAlerts: false,
  hidePausedAutomations: false,
};

const state: UiState = {
  connectedToHost: false,
  canAttachContext: false,
  canSendMessage: false,
  isDark: window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false,
  zoomed: false,
  snapshot: null,
  selectedAgentId: null,
  inspectorDetail: null,
  inspectorLoading: false,
  settingsOpen: false,
  summonOpen: false,
  summonAgentType: "odoo-qa-auditor",
  summonNewChat: false,
  toast: null,
};

const app = new App({ name: "Antigravity AI Office", version: "1.1.0" }, {});
const root = document.getElementById("app") as HTMLDivElement;

// Persistent DOM layout slots so the 60 FPS <canvas> never unmounts during snapshot polls!
root.innerHTML = `
  <div id="top-slot" style="display:flex; flex-direction:column; gap:9px;"></div>
  <section id="stage-slot" class="stage-card" style="display:none;">
    <div id="stage-toolbar" class="stage-toolbar"></div>
    <div id="canvas-mount" class="pixel-viewport"></div>
  </section>
  <div id="bottom-slot" style="display:flex; flex-direction:column; gap:9px;"></div>
  <div id="overlay-slot"></div>
`;

const topSlot = document.getElementById("top-slot") as HTMLDivElement;
const stageSlot = document.getElementById("stage-slot") as HTMLElement;
const stageToolbar = document.getElementById("stage-toolbar") as HTMLDivElement;
const canvasMount = document.getElementById("canvas-mount") as HTMLDivElement;
const bottomSlot = document.getElementById("bottom-slot") as HTMLDivElement;
const overlaySlot = document.getElementById("overlay-slot") as HTMLDivElement;

const sim = new PixelOfficeSimulation({
  isDark: state.isDark,
  onSelectAgent: (agentId) => {
    void openInspector(agentId);
  },
});
canvasMount.appendChild(sim.canvas);

let pollInFlight = false;
let pollTimer: number | null = null;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatClock(isoStr: string): string {
  try {
    return new Date(isoStr).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return "";
  }
}

function getEffectiveZoneFilter(snapshot?: OfficeSnapshot | null): ZoneId | "all" {
  const filter = snapshot?.preferences.activeZoneFilter ?? "all";
  if (filter === "automatizaciones" && (snapshot?.automations?.length ?? 0) === 0) {
    return "all";
  }
  return filter;
}

function automationPropIcon(propType?: AutomationPropType): string {
  switch (propType) {
    case "mail":
      return "📬";
    case "erp":
      return "🖨️";
    case "network":
      return "📡";
    case "code":
      return "💻";
    case "calendar":
      return "📅";
    default:
      return "⚙️";
  }
}

function automationStatusChip(auto: OfficeAgent): { chipClass: string; label: string } {
  if (auto.automationMeta?.paused) {
    return { chipClass: "paused", label: "⏸ Pausada" };
  }
  if (auto.status === "working") {
    return { chipClass: "working", label: "⚡ Ejecutando" };
  }
  if (auto.status === "canceled") {
    return { chipClass: "canceled", label: "💥 Cancelada" };
  }
  if (auto.status === "error") {
    return { chipClass: "error", label: "⚠ Fallo" };
  }
  return { chipClass: "scheduled", label: "⏱ Programada" };
}

function renderAutomationsPanel(automations: OfficeAgent[]): string {
  if (automations.length === 0) return "";
  return `
    <section class="automations-panel" aria-label="Automatizaciones programadas">
      <div class="automations-header">
        <div class="section-label" style="color:var(--ao-annex);">⏱ Automatizaciones Programadas · Anexo (${automations.length})</div>
        <span class="brand-sub">Estaciones automáticas en segundo plano</span>
      </div>
      <div class="automations-grid">
        ${automations
          .map((auto) => {
            const icon = automationPropIcon(auto.automationMeta?.propType);
            const scheduleLabel = auto.automationMeta?.scheduleLabel ?? "Programada";
            const status = automationStatusChip(auto);
            const isPaused = Boolean(auto.automationMeta?.paused);
            return `
            <div class="automation-card ${auto.status} ${isPaused ? "paused" : ""} ${state.selectedAgentId === auto.id ? "selected" : ""}" data-action="open-inspector" data-agent-id="${escapeHtml(auto.id)}">
              <div class="automation-card-head">
                <div class="automation-identity">
                  <div class="automation-icon" aria-hidden="true">${icon}</div>
                  <div style="min-width:0;">
                    <div class="agent-name">${escapeHtml(auto.name)}</div>
                    <span class="automation-cron-pill">⏰ ${escapeHtml(scheduleLabel)}</span>
                  </div>
                </div>
                <span class="stat-chip ${status.chipClass}" style="padding:2px 7px; font-size:10.5px;">
                  ${status.chipClass === "working" ? '<span class="pulse-dot live"></span>' : ""}
                  ${status.label}
                </span>
              </div>
              <div class="agent-card-footer">
                <div class="agent-bubble-preview" data-action="open-inspector" data-agent-id="${escapeHtml(auto.id)}" title="Ver resumen de automatización">
                  ${escapeHtml(auto.currentAction)}
                </div>
                <button class="mini-task-btn annex-btn" data-action="sim-task-one" data-agent-id="${escapeHtml(auto.id)}" title="Probar ejecución en el Anexo">
                  ▶ Probar
                </button>
              </div>
            </div>`;
          })
          .join("")}
      </div>
    </section>
  `;
}

function syncTheme(ctx?: ReturnType<App["getHostContext"]>): void {
  if (ctx?.theme) {
    applyDocumentTheme(ctx.theme);
    state.isDark = ctx.theme === "dark";
    document.documentElement.setAttribute("data-theme", ctx.theme);
  } else {
    const theme = state.isDark ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", theme);
  }
  if (ctx?.styles?.variables) {
    applyHostStyleVariables(ctx.styles.variables);
  }
  if (ctx?.styles?.css?.fonts) {
    applyHostFonts(ctx.styles.css.fonts);
  }
  sim.setTheme(state.isDark);
}

function showToast(msg: string): void {
  state.toast = msg;
  renderOverlay();
  window.setTimeout(() => {
    if (state.toast === msg) {
      state.toast = null;
      renderOverlay();
    }
  }, 2600);
}

function hasLocalHttpBridge(): boolean {
  return (
    !state.connectedToHost &&
    (window.location.protocol === "http:" || window.location.protocol === "https:") &&
    window.location.origin !== "null"
  );
}

async function fetchSnapshot(): Promise<void> {
  if (pollInFlight) return;
  pollInFlight = true;
  try {
    if (state.connectedToHost) {
      const res = await app.callServerTool({
        name: "app_get_office_snapshot",
        arguments: {},
      });
      if (res.structuredContent) {
        state.snapshot = res.structuredContent as unknown as OfficeSnapshot;
      }
    } else if (hasLocalHttpBridge()) {
      const res = await fetch("/api/snapshot", { cache: "no-store" });
      if (res.ok) {
        state.snapshot = (await res.json()) as OfficeSnapshot;
      } else {
        state.snapshot = buildDemoSnapshot(localFallbackPrefs);
      }
    } else {
      state.snapshot = buildDemoSnapshot(localFallbackPrefs);
    }
    if (state.snapshot) {
      sim.syncSnapshot(state.snapshot);
    }
    renderChrome();
  } catch {
    if (!state.snapshot) {
      state.snapshot = buildDemoSnapshot(localFallbackPrefs);
      sim.syncSnapshot(state.snapshot);
      renderChrome();
    }
  } finally {
    pollInFlight = false;
  }
}

async function updatePreferences(patch: Partial<OfficePreferences>): Promise<void> {
  if (state.connectedToHost) {
    try {
      const res = await app.callServerTool({
        name: "app_set_preferences",
        arguments: patch as Record<string, unknown>,
      });
      if (res.structuredContent) {
        state.snapshot = res.structuredContent as unknown as OfficeSnapshot;
      }
    } catch {
      showToast("No se pudieron guardar las preferencias");
    }
  } else if (hasLocalHttpBridge()) {
    try {
      const res = await fetch("/api/preferences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        state.snapshot = (await res.json()) as OfficeSnapshot;
      }
    } catch {
      Object.assign(localFallbackPrefs, patch);
      state.snapshot = buildDemoSnapshot(localFallbackPrefs);
    }
  } else {
    Object.assign(localFallbackPrefs, patch);
    state.snapshot = buildDemoSnapshot(localFallbackPrefs);
  }
  if (state.snapshot) {
    sim.syncSnapshot(state.snapshot);
  }
  renderChrome();
}

async function openInspector(agentId: string): Promise<void> {
  state.selectedAgentId = agentId;
  state.inspectorDetail = null;
  state.inspectorLoading = true;
  sim.setSelectionAndFilter(state.selectedAgentId, getEffectiveZoneFilter(state.snapshot));
  for (const card of bottomSlot.querySelectorAll<HTMLElement>(".agent-card, .automation-card")) {
    const cardAgentId =
      card.dataset.agentId ?? card.querySelector<HTMLElement>("[data-agent-id]")?.dataset.agentId ?? "";
    card.classList.toggle("selected", cardAgentId === agentId);
  }
  renderOverlay();

  let loadedDetail: ConversationDetail | null = null;
  try {
    if (state.connectedToHost) {
      const res = await app.callServerTool({
        name: "app_get_conversation_detail",
        arguments: { agentId },
      });
      const payload = res.structuredContent as unknown as (ConversationDetail & { found?: boolean }) | undefined;
      if (payload && payload.found !== false && payload.agent) {
        loadedDetail = payload;
      }
    } else if (hasLocalHttpBridge()) {
      const res = await fetch(`/api/detail?agentId=${encodeURIComponent(agentId)}`, { cache: "no-store" });
      if (res.ok) {
        const payload = (await res.json()) as ConversationDetail & { found?: boolean };
        if (payload && payload.found !== false && payload.agent) {
          loadedDetail = payload;
        }
      }
    } else {
      loadedDetail = buildDemoConversationDetail(agentId, localFallbackPrefs);
    }

    if (!loadedDetail && state.snapshot) {
      const localEntity = [...state.snapshot.agents, ...(state.snapshot.automations ?? [])].find(
        (a) => a.id === agentId || a.deskId === agentId || a.conversationId === agentId,
      );
      if (localEntity) {
        loadedDetail = {
          agent: localEntity,
          transcriptPath: null,
          steps: [],
          definedSubagents: [],
          invokedSubagents: localEntity.subagents ?? [],
        };
      }
    }
  } catch {
    if (state.snapshot) {
      const localEntity = [...state.snapshot.agents, ...(state.snapshot.automations ?? [])].find(
        (a) => a.id === agentId || a.deskId === agentId || a.conversationId === agentId,
      );
      if (localEntity) {
        loadedDetail = {
          agent: localEntity,
          transcriptPath: null,
          steps: [],
          definedSubagents: [],
          invokedSubagents: localEntity.subagents ?? [],
        };
      }
    }
  } finally {
    if (state.selectedAgentId !== agentId) return;
    state.inspectorDetail = loadedDetail;
    state.inspectorLoading = false;
    if (!state.inspectorDetail) {
      state.selectedAgentId = null;
      sim.setSelectionAndFilter(null, getEffectiveZoneFilter(state.snapshot));
      showToast("No se encontró el expediente de este elemento");
    }
    renderOverlay();
  }
}

function closeInspector(): void {
  state.selectedAgentId = null;
  state.inspectorDetail = null;
  state.inspectorLoading = false;
  sim.setSelectionAndFilter(null, getEffectiveZoneFilter(state.snapshot));
  renderChrome();
  renderOverlay();
}

async function attachAgentToPrompt(agentId: string): Promise<void> {
  const allEntities = [...(state.snapshot?.agents ?? []), ...(state.snapshot?.automations ?? [])];
  const agent = allEntities.find((a) => a.id === agentId || a.conversationId === agentId);
  if (!agent) return;
  const roleOrKind = agent.automationMeta
    ? `Automatización · ${agent.automationMeta.scheduleLabel}`
    : agent.role;
  const text = `[Antigravity AI Office] ${agent.automationMeta ? "Automatización" : "Agente"} ${agent.name} (${roleOrKind}) · Estado: ${agent.status} · Acción: ${agent.currentAction} · Conversación: ${agent.conversationTitle} — ${agent.summary}`;
  if (state.connectedToHost && state.canAttachContext) {
    try {
      await app.updateModelContext({
        content: [{ type: "text", text }],
      });
      showToast("Resumen adjuntado al próximo prompt");
    } catch {
      showToast("El host actual no permite adjuntar contexto");
    }
  }
}

function renderMiniWidget(snapshot: OfficeSnapshot): string {
  const { counts, agents, dataMode } = snapshot;
  const highlighted = [
    ...agents.filter((a) => a.status === "error"),
    ...agents.filter((a) => a.status === "canceled"),
    ...agents.filter((a) => a.status === "working"),
    ...agents.filter((a) => a.status === "idle"),
  ];

  return `
    <section class="mini-bar" aria-label="Antigravity AI Office Mini-Widget">
      <div class="mini-top">
        <div class="brand-group">
          <div class="brand-mark">DM</div>
          <div>
            <div class="brand-title">Antigravity AI Office</div>
            <div class="brand-sub">${dataMode === "demo" ? "Dunder Mifflin Pixel Sim" : "En vivo · transcript.jsonl"}</div>
          </div>
        </div>

        <div class="stat-strip">
          <span class="stat-chip working">
            <span class="pulse-dot ${counts.working > 0 ? "live" : ""}"></span>
            ${counts.working} activos
          </span>
          <span class="stat-chip idle">☕ ${counts.idle}</span>
          ${counts.error > 0 ? `<span class="stat-chip error">⚠ ${counts.error}</span>` : ""}
          ${counts.canceled > 0 ? `<span class="stat-chip canceled">💥 ${counts.canceled}</span>` : ""}
        </div>

        <div class="controls-row">
          <button class="btn ${dataMode === "live" ? "mode-live" : "mode-demo"}" data-action="toggle-data-mode">
            ${dataMode === "live" ? "● En Vivo" : "✦ Demo"}
          </button>
          <button class="btn primary" data-action="set-view" data-view="expanded">
            Expandir Oficina 2D ⤢
          </button>
        </div>
      </div>

      <div class="mini-agents">
        ${highlighted
          .map((a) => {
            const avatarUrl = getAgentPixelPortraitUrl(a.deskId, a.characterStyle);
            return `
            <button class="mini-agent-pill ${a.status}" data-action="inspect-from-mini" data-agent-id="${escapeHtml(a.id)}">
              <img src="${avatarUrl}" alt="" class="pixel-portrait" style="width:20px;height:22px;" />
              <strong>${escapeHtml(a.name)}</strong>
              <span style="color:var(--ao-muted);">${escapeHtml(a.currentAction.slice(0, 26))}${a.currentAction.length > 26 ? "…" : ""}</span>
            </button>`;
          })
          .join("")}
      </div>
    </section>
  `;
}

function renderOverlay(): void {
  const inspectorHtml =
    state.selectedAgentId !== null
      ? renderInspectorDrawer({
          detail: state.inspectorDetail,
          loading: state.inspectorLoading,
          canAttachContext: state.canAttachContext,
        })
      : "";

  const toastHtml = state.toast
    ? `<div style="position:fixed; bottom:12px; left:50%; transform:translateX(-50%); background:var(--ao-text); color:var(--ao-bg); padding:6px 13px; border-radius:999px; font-size:11.5px; font-weight:700; z-index:60; box-shadow:0 6px 20px rgba(0,0,0,0.3);">${escapeHtml(state.toast)}</div>`
    : "";

  overlaySlot.innerHTML = `${inspectorHtml}${toastHtml}`;
}

function renderChrome(): void {
  const snapshot = state.snapshot;
  if (!snapshot) {
    topSlot.innerHTML = `<div class="mini-bar"><div class="brand-title">Cargando Dunder Mifflin AI Office…</div></div>`;
    stageSlot.style.display = "none";
    bottomSlot.innerHTML = "";
    return;
  }

  const { counts, zones, agents, preferences, dataMode, brainDirs, recentEvents } = snapshot;
  const automations = snapshot.automations ?? [];
  const effectiveFilter = getEffectiveZoneFilter(snapshot);
  root.dataset.view = preferences.viewMode;
  sim.setSelectionAndFilter(state.selectedAgentId, effectiveFilter);
  sim.canvas.classList.toggle("zoomed", state.zoomed);

  if (preferences.viewMode === "mini") {
    sim.stop();
    stageSlot.style.display = "none";
    topSlot.innerHTML = renderMiniWidget(snapshot);
    bottomSlot.innerHTML = "";
    renderOverlay();
    return;
  }

  // Expanded 2D Pixel Office mode
  if (document.hidden) {
    sim.stop();
  } else {
    sim.start();
  }
  stageSlot.style.display = "block";

  const showEmptyLiveHint = dataMode === "live" && !snapshot.liveAvailable;

  topSlot.innerHTML = `
    <header class="top-header">
      <div class="brand-group">
        <div class="brand-mark">DM</div>
        <div>
          <div class="brand-title">Antigravity AI Office · Scranton Branch</div>
          <div class="brand-sub">
            2D Pixel Art en vivo · ${dataMode === "demo" ? "Simulador interactivo" : "Vigilando transcript.jsonl"}
          </div>
        </div>
      </div>

      <div class="stat-strip">
        <span class="stat-chip working">
          <span class="pulse-dot ${counts.working > 0 ? "live" : ""}"></span>
          ${counts.working} trabajando
        </span>
        <span class="stat-chip idle">☕ ${counts.idle} en café/pausa</span>
        <span class="stat-chip error">⚠ ${counts.error} alertas</span>
        ${counts.canceled > 0 ? `<span class="stat-chip canceled">💥 ${counts.canceled} canceladas</span>` : ""}
      </div>

      <div class="controls-row">
        <button class="btn ${dataMode === "live" ? "mode-live" : "mode-demo"}" data-action="toggle-data-mode">
          ${dataMode === "live" ? "● En Vivo" : "✦ Modo Demo"}
        </button>
        <button class="btn" data-action="toggle-theme" title="Alternar tema claro/oscuro">
          ${state.isDark ? "☀ Claro" : "☾ Oscuro"}
        </button>
        <button class="btn" data-action="toggle-settings" title="Carpetas transcript.jsonl">
          ⚙ Carpetas
        </button>
        <button class="btn" data-action="set-view" data-view="mini">
          Mini-Widget ⤡
        </button>
      </div>
    </header>

    ${
      showEmptyLiveHint
        ? `<div class="empty-live-banner">
             <div>
               <strong>Sin conversaciones activas detectadas aún en este equipo.</strong>
               En tu PC Windows vigilará en vivo <code>C:\\Users\\HP\\.gemini\\antigravity\\brain\\</code> (¡o usa los botones de abajo para mover a los agentes ahora mismo!).
             </div>
             <button class="btn primary" data-action="switch-demo">Activar Simulador</button>
           </div>`
        : ""
    }

    ${
      state.settingsOpen
        ? `<section class="settings-panel" aria-label="Configuración de vigilancia local">
             <div class="section-label">Carpetas Brain Vigiladas</div>
             ${
               brainDirs.length === 0
                 ? `<div class="brand-sub">Cambia a <strong>● En Vivo</strong> para leer tus archivos <code>transcript.jsonl</code> reales.</div>`
                 : brainDirs
                     .map(
                       (d) => `
                       <div class="settings-row" style="justify-content:space-between;">
                         <span class="path-badge">${d.exists ? "✓" : "○"} <strong>${escapeHtml(d.label)}</strong>: ${escapeHtml(d.path)}</span>
                         <span class="brand-sub">${d.conversationsFound} sesiones</span>
                       </div>`,
                     )
                     .join("")
             }
             <div class="settings-row">
               <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
                 <input type="checkbox" id="watch-all-apps" ${preferences.watchAllApps ? "checked" : ""} />
                 Vigilar también Antigravity IDE y CLI (<code>antigravity-ide</code> / <code>antigravity-cli</code>)
               </label>
             </div>
             <div class="settings-row">
               <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
                 <input type="checkbox" id="hide-paused-automations" ${preferences.hidePausedAutomations ? "checked" : ""} />
                 Ocultar automatizaciones pausadas del Anexo (mantener el espacio 100% libre si no hay activas)
               </label>
             </div>
             <div class="settings-row">
               <input type="text" id="custom-brain-input" class="text-input"
                 placeholder="Ruta opcional (ej: C:\\Users\\HP\\.gemini\\antigravity\\brain)"
                 value="${escapeHtml(preferences.customBrainDir ?? "")}" />
               <button class="btn primary" data-action="save-brain-dir">Guardar ruta</button>
             </div>
           </section>`
        : ""
    }

    ${
      state.summonOpen
        ? `<section class="settings-panel" aria-label="Convocar subagente real o temporal">
             <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
               <div class="section-label">🚪 Convocar Agente / Refuerzo a la Oficina</div>
               <button class="btn" data-action="toggle-summon">✕</button>
             </div>
             <div class="brand-sub">
               Envía una orden directa a Antigravity para invocar un subagente (permanente o temporal) y haz que entre caminando por la puerta principal a trabajar.
             </div>
             <div class="settings-row">
               <select id="summon-agent-select" class="text-input" style="flex:0 1 240px;">
                 <option value="odoo-qa-auditor" ${state.summonAgentType === "odoo-qa-auditor" ? "selected" : ""}>Ala Odoo · odoo-qa-auditor (QA & Auditoría)</option>
                 <option value="odoo-finanzas" ${state.summonAgentType === "odoo-finanzas" ? "selected" : ""}>Ala Odoo · odoo-finanzas (Finanzas & Contabilidad)</option>
                 <option value="browser" ${state.summonAgentType === "browser" ? "selected" : ""}>Ala Odoo · browser (Navegador Web en vivo)</option>
                 <option value="analista-en-vivo" ${state.summonAgentType === "analista-en-vivo" ? "selected" : ""}>Ala Cisco · analista-en-vivo (Telemetría Red)</option>
                 <option value="ejecutor-sandbox" ${state.summonAgentType === "ejecutor-sandbox" ? "selected" : ""}>Ala Cisco · ejecutor-sandbox (Mega-Desk Lab)</option>
                 <option value="revisor-tecnico" ${state.summonAgentType === "revisor-tecnico" ? "selected" : ""}>Ala Cisco · revisor-tecnico (Auditoría CIS/ACL)</option>
                 <option value="generador-imagenes" ${state.summonAgentType === "generador-imagenes" ? "selected" : ""}>Rincón Creativo · generador-imagenes (Diseño)</option>
                 <option value="research" ${state.summonAgentType === "research" ? "selected" : ""}>Temporal · research (Investigador de código)</option>
                 <option value="self" ${state.summonAgentType === "self" ? "selected" : ""}>Temporal · self (Clon temporal de refuerzo)</option>
               </select>
               <input type="text" id="summon-task-input" class="text-input"
                 placeholder="Instrucción para el agente (ej: Auditar ventas y facturas pendientes en FRUTY-DEV)" />
             </div>
             <div class="settings-row" style="justify-content:space-between;">
               <label style="display:flex; align-items:center; gap:6px; cursor:pointer; font-size:11.5px;">
                 <input type="checkbox" id="summon-new-chat" ${state.summonNewChat ? "checked" : ""} />
                 Abrir en conversación nueva en segundo plano (ideal para correr varios Odoo en paralelo)
               </label>
               <div class="controls-row">
                 <button class="btn" data-action="spawn-clone-preview" title="Ver cómo entra un clon de refuerzo caminando por la puerta">
                   🚪 Probar llegada de clon
                 </button>
                 <button class="btn primary" data-action="submit-summon">
                   🚀 Convocar Ahora
                 </button>
               </div>
             </div>
           </section>`
        : ""
    }

    <div class="director-bar">
      <div class="controls-row">
        <button class="btn primary" data-action="toggle-summon" title="Convocar un subagente real o temporal a la oficina">
          ➕ Convocar Agente
        </button>
        <button class="btn" data-action="sim-task-all" title="Asigna tarea y míralos caminar desde la cafetería a sus escritorios">
          ⚡ Tarea
        </button>
        <button class="btn" data-action="sim-coffee" title="Todos caminan a la cafetera, dispensador de agua o máquinas expendedoras">
          ☕ Café
        </button>
        <button class="btn" data-action="sim-meeting" title="¡Sala de juntas en 5 minutos! Todos caminan a la sala de conferencias">
          📣 Junta
        </button>
        <button class="btn" data-action="sim-alert" title="Simular error crítico con reacción de alerta">
          🚨 Alerta
        </button>
        <button class="btn" data-action="sim-cancel" title="Simular cancelación de solicitud (¡computadora explota!)">
          💥 Cancelar
        </button>
        <button class="btn" data-action="toggle-zoom" title="Acercar píxeles 1.5x">
          🔍 ${state.zoomed ? "1x" : "1.5x"}
        </button>
      </div>

      <nav class="zone-strip" aria-label="Filtrar por sector">
        <button class="zone-tab ${effectiveFilter === "all" ? "active" : ""}" data-action="filter-zone" data-zone="all">
          Todos (${counts.total})
        </button>
        ${zones
          .filter((z) => z.id !== "automatizaciones")
          .map(
            (z) => `
            <button class="zone-tab ${effectiveFilter === z.id ? "active" : ""}" data-action="filter-zone" data-zone="${z.id}">
              <span class="zone-dot" style="background:${z.accent};"></span>
              ${escapeHtml(z.name)} (${z.working}/${z.total})
            </button>`,
          )
          .join("")}
        ${
          automations.length > 0
            ? `<button class="zone-tab annex-tab ${effectiveFilter === "automatizaciones" ? "active" : ""}" data-action="filter-zone" data-zone="automatizaciones">
                ⏱ Automatizaciones (${automations.length})
              </button>`
            : ""
        }
      </nav>
    </div>
  `;

  stageToolbar.innerHTML = `
    <span>Haz clic en cualquier personaje caminando o sentado para abrir su expediente · Usa <strong>⚡ Tarea</strong> para moverlos</span>
    <span style="font-family:var(--ao-mono);">${formatClock(snapshot.generatedAt)}</span>
  `;

  const showRoster = effectiveFilter !== "automatizaciones";
  const visibleAgents =
    effectiveFilter === "all"
      ? agents
      : effectiveFilter === "automatizaciones"
        ? []
        : agents.filter((a) => a.zone === effectiveFilter);
  const showAutomations = automations.length > 0 && (effectiveFilter === "all" || effectiveFilter === "automatizaciones");

  bottomSlot.innerHTML = `
    ${
      showRoster
        ? `<section class="roster-grid" aria-label="Personal en la oficina">
            ${visibleAgents
              .map((a: OfficeAgent) => {
                const avatarUrl = getAgentPixelPortraitUrl(a.deskId, a.characterStyle);
                return `
                <div class="agent-card ${a.status} ${state.selectedAgentId === a.id ? "selected" : ""}">
                  <div class="agent-card-head">
                    <div class="agent-identity" data-action="open-inspector" data-agent-id="${escapeHtml(a.id)}">
                      <img src="${avatarUrl}" alt="${escapeHtml(a.name)}" class="pixel-portrait" />
                      <div style="min-width:0;">
                        <div class="agent-name">${escapeHtml(a.name)}</div>
                        <div class="agent-role">${escapeHtml(a.role)}</div>
                      </div>
                    </div>
                    <span class="stat-chip ${a.status}" style="padding:2px 7px; font-size:10.5px;">
                      ${a.status === "working" ? "Activo" : a.status === "canceled" ? "💥 Cancelado" : a.status === "error" ? "Alerta" : "Café"}
                    </span>
                  </div>
                  <div class="agent-card-footer">
                    <div class="agent-bubble-preview" data-action="open-inspector" data-agent-id="${escapeHtml(a.id)}" title="Ver resumen de conversación">
                      ${escapeHtml(a.currentAction)}
                    </div>
                    <button class="mini-task-btn" data-action="sim-task-one" data-agent-id="${escapeHtml(a.id)}" title="Mandar a caminar y ejecutar tarea">
                      ⚡ Tarea
                    </button>
                  </div>
                </div>`;
              })
              .join("")}
          </section>`
        : ""
    }

    ${showAutomations ? renderAutomationsPanel(automations) : ""}

    ${
      recentEvents.length > 0
        ? `<section class="ticker-card" aria-label="Actividad reciente">
             <div class="ticker-title">Bitácora de actividad en Scranton</div>
             <div class="ticker-list">
               ${recentEvents
                 .slice(0, 4)
                 .map(
                   (ev) => `
                   <div class="ticker-item">
                     <span class="ticker-time">${formatClock(ev.timestamp)}</span>
                     <span class="ticker-agent" style="color:${
                       ev.level === "error"
                         ? "var(--ao-error)"
                         : ev.level === "canceled"
                           ? "var(--ao-canceled)"
                           : ev.level === "work"
                             ? "var(--ao-working)"
                             : "var(--ao-muted)"
                     };">${escapeHtml(ev.agentName)}</span>
                     <span class="ticker-msg">${escapeHtml(ev.message)}</span>
                   </div>`,
                 )
                 .join("")}
             </div>
           </section>`
        : ""
    }
  `;

  renderOverlay();
}

root.addEventListener("click", (event) => {
  const target = event.target as HTMLElement | null;
  if (!target) return;

  const drawerStop = target.closest("[data-stop-propagation]");
  const actionEl = target.closest<HTMLElement>("[data-action]");
  if (!actionEl) return;

  const action = actionEl.dataset.action;

  if (action === "close-inspector") {
    if (drawerStop && actionEl.classList.contains("inspector-backdrop")) return;
    closeInspector();
    return;
  }
  if (action === "open-inspector") {
    const id = actionEl.dataset.agentId;
    if (id) void openInspector(id);
    return;
  }
  if (action === "inspect-from-mini") {
    const id = actionEl.dataset.agentId;
    void updatePreferences({ viewMode: "expanded" }).then(() => {
      if (id) void openInspector(id);
    });
    return;
  }
  if (action === "set-view") {
    const view = actionEl.dataset.view as "mini" | "expanded" | undefined;
    if (view) void updatePreferences({ viewMode: view });
    return;
  }
  if (action === "toggle-data-mode") {
    const current = state.snapshot?.dataMode ?? "live";
    void updatePreferences({ dataMode: current === "live" ? "demo" : "live" });
    return;
  }
  if (action === "switch-demo") {
    void updatePreferences({ dataMode: "demo" });
    return;
  }
  if (action === "toggle-theme") {
    state.isDark = !state.isDark;
    syncTheme();
    renderChrome();
    return;
  }
  if (action === "toggle-zoom") {
    state.zoomed = !state.zoomed;
    renderChrome();
    return;
  }
  if (action === "toggle-settings") {
    state.settingsOpen = !state.settingsOpen;
    renderChrome();
    return;
  }
  if (action === "filter-zone") {
    const zone = actionEl.dataset.zone as ZoneId | "all" | undefined;
    if (zone) void updatePreferences({ activeZoneFilter: zone });
    return;
  }
  if (action === "save-brain-dir") {
    const input = document.getElementById("custom-brain-input") as HTMLInputElement | null;
    const watchAll = document.getElementById("watch-all-apps") as HTMLInputElement | null;
    void updatePreferences({
      customBrainDir: input?.value.trim() || null,
      watchAllApps: watchAll?.checked ?? true,
    });
    showToast("Configuración de carpetas guardada");
    return;
  }
  if (action === "attach-context") {
    const id = actionEl.dataset.agentId;
    if (id) void attachAgentToPrompt(id);
    return;
  }

  // Live 2D Pixel Office interactive choreography triggers!
  if (action === "sim-task-all") {
    const activeFilter = getEffectiveZoneFilter(state.snapshot);
    sim.triggerInteractiveTask(activeFilter);
    showToast("⚡ ¡Orden enviada! Los agentes caminan a sus puestos");
    return;
  }
  if (action === "sim-task-one") {
    const id = actionEl.dataset.agentId;
    if (id) {
      sim.triggerInteractiveTask("all", id);
      const isAutomation = (state.snapshot?.automations ?? []).some(
        (a) => a.id === id || a.deskId === id,
      );
      showToast(
        isAutomation
          ? "▶ Probando automatización en el Anexo"
          : "⚡ Agente en camino a ejecutar la tarea",
      );
    }
    return;
  }
  if (action === "sim-coffee") {
    sim.triggerCoffeeBreak();
    showToast("☕ ¡Pausa de café! Todos caminan a la cafetería");
    return;
  }
  if (action === "sim-meeting") {
    sim.triggerConferenceMeeting();
    showToast("📣 ¡Sala de juntas en 5 minutos!");
    return;
  }
  if (action === "sim-alert") {
    sim.triggerSimulatedAlert();
    showToast("🚨 ¡Alerta simulada en Ala Redes / Cisco!");
    return;
  }
  if (action === "sim-cancel") {
    sim.triggerSimulatedCancel();
    showToast("💥 ¡Solicitud cancelada! Computadora explotando en la oficina");
    return;
  }

  if (action === "toggle-summon") {
    state.summonOpen = !state.summonOpen;
    renderChrome();
    return;
  }

  if (action === "spawn-clone-preview") {
    const sel = document.getElementById("summon-agent-select") as HTMLSelectElement | null;
    const taskInput = document.getElementById("summon-task-input") as HTMLInputElement | null;
    const agentType = sel?.value || state.summonAgentType;
    state.summonAgentType = agentType;

    const zoneMap: Record<string, { name: string; role: string; zone: ZoneId }> = {
      "odoo-qa-auditor": { name: "Browser QA Odoo", role: "Refuerzo QA Odoo", zone: "odoo" },
      "odoo-finanzas": { name: "Browser Finanzas", role: "Refuerzo Finanzas Odoo", zone: "odoo" },
      browser: { name: "Browser Odoo", role: "Refuerzo Web Browser", zone: "odoo" },
      "analista-en-vivo": { name: "analista_en_vivo", role: "Refuerzo Telemetría Cisco", zone: "cisco" },
      "ejecutor-sandbox": { name: "ejecutor_sandbox", role: "Refuerzo Sandbox Cisco", zone: "cisco" },
      "revisor-tecnico": { name: "revisor_tecnico", role: "Refuerzo Auditoría Cisco", zone: "cisco" },
      "generador-imagenes": { name: "Generador Imágenes", role: "Refuerzo Creativo", zone: "creativo" },
      research: { name: "research [Temp]", role: "Subagente Temporal Investigación", zone: "principal" },
      self: { name: "self [Temp]", role: "Clon Temporal Antigravity", zone: "principal" },
    };
    const meta = zoneMap[agentType] ?? { name: agentType, role: "Subagente Convocado", zone: "odoo" as ZoneId };
    sim.spawnVisualReinforcement({
      name: meta.name,
      role: meta.role,
      zone: meta.zone,
      taskText: taskInput?.value.trim() || `Trabajando en paralelo (${agentType})`,
    });
    showToast(`🚪 ¡${meta.name} entró por la puerta principal!`);
    return;
  }

  if (action === "submit-summon") {
    const sel = document.getElementById("summon-agent-select") as HTMLSelectElement | null;
    const taskInput = document.getElementById("summon-task-input") as HTMLInputElement | null;
    const newChatChk = document.getElementById("summon-new-chat") as HTMLInputElement | null;

    const agentType = sel?.value || state.summonAgentType;
    const taskText = taskInput?.value.trim() || `Ejecutar análisis especializado con ${agentType}`;
    const openInNewChat = Boolean(newChatChk?.checked);
    state.summonAgentType = agentType;
    state.summonNewChat = openInNewChat;

    // Immediately walk the summoned agent / clone in through the main entrance door visually!
    const zone: ZoneId =
      agentType.includes("odoo") || agentType === "browser"
        ? "odoo"
        : agentType.includes("analista") || agentType.includes("sandbox") || agentType.includes("revisor")
          ? "cisco"
          : agentType.includes("generador")
            ? "creativo"
            : "principal";

    sim.spawnVisualReinforcement({
      name: agentType,
      role: openInNewChat ? "Refuerzo en Nuevo Chat" : "Subagente Convocado",
      zone,
      taskText,
    });

    const promptText = `Invoca al subagente \`${agentType}\` usando \`invoke_subagent\` para realizar esta tarea: ${taskText}`;

    if (state.connectedToHost) {
      void (async () => {
        try {
          const msgParams: Parameters<App["sendMessage"]>[0] = {
            role: "user",
            content: [{ type: "text", text: promptText }],
            ...(openInNewChat
              ? { _meta: { "com.google.antigravity/message": { target: "new" } } }
              : {}),
          };
          const res = await app.sendMessage(msgParams);
          if (res?.isError) {
            showToast("El panel global no tiene un chat activo; abre AI Office en el panel lateral de un chat");
          } else {
            state.summonOpen = false;
            renderChrome();
            showToast(
              openInNewChat
                ? `🚀 ¡${agentType} convocado en una nueva conversación en paralelo!`
                : `🚀 ¡${agentType} convocado en tu chat actual!`,
            );
          }
        } catch {
          showToast("Abre AI Office en el panel lateral de un chat para enviar órdenes directas");
        }
      })();
    } else {
      state.summonOpen = false;
      renderChrome();
      showToast(`🚪 ¡${agentType} entró por la puerta a ejecutar: ${taskText.slice(0, 32)}!`);
    }
  }
});

root.addEventListener("change", (event) => {
  const target = event.target as HTMLInputElement | HTMLSelectElement | null;
  if (target?.id === "watch-all-apps" && "checked" in target) {
    void updatePreferences({ watchAllApps: target.checked });
  } else if (target?.id === "hide-paused-automations" && "checked" in target) {
    void updatePreferences({ hidePausedAutomations: target.checked });
  } else if (target?.id === "summon-agent-select") {
    state.summonAgentType = target.value;
  } else if (target?.id === "summon-new-chat" && "checked" in target) {
    state.summonNewChat = target.checked;
  }
});

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && state.selectedAgentId) {
    closeInspector();
  }
});

window.addEventListener("themechange", () => {
  const rootEl = document.documentElement;
  if (rootEl.classList.contains("dark")) {
    state.isDark = true;
  } else if (rootEl.classList.contains("light")) {
    state.isDark = false;
  }
  syncTheme();
  renderChrome();
});

async function bootstrap(): Promise<void> {
  if (document.documentElement.classList.contains("dark")) {
    state.isDark = true;
  } else if (document.documentElement.classList.contains("light")) {
    state.isDark = false;
  }
  syncTheme();

  // Render immediately at 0ms so standalone preview & side-panel mount with zero blank delay!
  state.snapshot = buildDemoSnapshot(localFallbackPrefs);
  sim.syncSnapshot(state.snapshot);
  renderChrome();

  app.addEventListener("toolresult", (result) => {
    if (result.structuredContent) {
      state.snapshot = result.structuredContent as unknown as OfficeSnapshot;
      sim.syncSnapshot(state.snapshot);
      renderChrome();
    }
  });

  app.addEventListener("hostcontextchanged", (ctx) => {
    syncTheme(ctx);
    renderChrome();
  });

  const isIframe = window.self !== window.top;
  if (isIframe) {
    try {
      await Promise.race([
        app.connect(),
        new Promise((_, reject) => window.setTimeout(() => reject(new Error("connect-timeout")), 1200)),
      ]);
      state.connectedToHost = true;
      const hostCtx = app.getHostContext();
      syncTheme(hostCtx);
      const caps = app.getHostCapabilities();
      state.canAttachContext = Boolean(caps?.updateModelContext);
      state.canSendMessage = Boolean(caps?.message);
      await fetchSnapshot();
    } catch {
      state.connectedToHost = false;
    }
  }

  pollTimer = window.setInterval(() => {
    if (document.hidden) return;
    void fetchSnapshot();
  }, POLL_INTERVAL_MS);
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    sim.stop();
  } else {
    if (state.snapshot?.preferences.viewMode !== "mini") {
      sim.start();
    }
    void fetchSnapshot();
  }
});

window.addEventListener("beforeunload", () => {
  sim.stop();
  if (pollTimer !== null) {
    window.clearInterval(pollTimer);
  }
});

void bootstrap();
