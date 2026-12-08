import {
  App,
  applyDocumentTheme,
  applyHostFonts,
  applyHostStyleVariables,
} from "@modelcontextprotocol/ext-apps";
import type {
  ConversationDetail,
  OfficeAgent,
  OfficePreferences,
  OfficeSnapshot,
  ZoneId,
} from "../server/types.js";
import { buildDemoConversationDetail, buildDemoSnapshot } from "../server/demo-simulator.js";
import { renderIsometricOfficeSvg } from "./office-renderer.js";
import { renderInspectorDrawer } from "./inspector.js";

const POLL_INTERVAL_MS = 2200;

interface UiState {
  connectedToHost: boolean;
  canAttachContext: boolean;
  isDark: boolean;
  snapshot: OfficeSnapshot | null;
  selectedAgentId: string | null;
  inspectorDetail: ConversationDetail | null;
  inspectorLoading: boolean;
  settingsOpen: boolean;
  toast: string | null;
}

const localFallbackPrefs: OfficePreferences = {
  viewMode: "expanded",
  dataMode: "demo",
  watchAllApps: true,
  customBrainDir: null,
  activeZoneFilter: "all",
  soundAlerts: false,
};

const state: UiState = {
  connectedToHost: false,
  canAttachContext: false,
  isDark: window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false,
  snapshot: null,
  selectedAgentId: null,
  inspectorDetail: null,
  inspectorLoading: false,
  settingsOpen: false,
  toast: null,
};

const app = new App({ name: "Antigravity AI Office", version: "1.0.0" }, {});
const root = document.getElementById("app") as HTMLDivElement;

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
}

function showToast(msg: string): void {
  state.toast = msg;
  render();
  window.setTimeout(() => {
    if (state.toast === msg) {
      state.toast = null;
      render();
    }
  }, 2800);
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
    } else {
      state.snapshot = buildDemoSnapshot(localFallbackPrefs);
    }
    render();
  } catch {
    // Keep last good snapshot on transient poll errors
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
  } else {
    Object.assign(localFallbackPrefs, patch);
    state.snapshot = buildDemoSnapshot(localFallbackPrefs);
  }
  render();
}

async function openInspector(agentId: string): Promise<void> {
  state.selectedAgentId = agentId;
  state.inspectorLoading = true;
  render();

  try {
    if (state.connectedToHost) {
      const res = await app.callServerTool({
        name: "app_get_conversation_detail",
        arguments: { agentId },
      });
      const payload = res.structuredContent as unknown as (ConversationDetail & { found?: boolean }) | undefined;
      if (payload && payload.found !== false && payload.agent) {
        state.inspectorDetail = payload;
      }
    } else {
      state.inspectorDetail = buildDemoConversationDetail(agentId, localFallbackPrefs);
    }
  } finally {
    state.inspectorLoading = false;
    render();
  }
}

function closeInspector(): void {
  state.selectedAgentId = null;
  state.inspectorDetail = null;
  state.inspectorLoading = false;
  render();
}

async function attachAgentToPrompt(agentId: string): Promise<void> {
  const agent = state.snapshot?.agents.find((a) => a.id === agentId);
  if (!agent) return;
  const text = `[Antigravity AI Office] Agente ${agent.name} (${agent.role}) · Estado: ${agent.status} · Acción: ${agent.currentAction} · Conversación: ${agent.conversationTitle} — ${agent.summary}`;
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
    ...agents.filter((a) => a.status === "working"),
    ...agents.filter((a) => a.status === "idle"),
  ];

  return `
    <section class="mini-bar" aria-label="Antigravity AI Office Mini-Widget">
      <div class="mini-top">
        <div class="brand-group">
          <div class="brand-mark">AO</div>
          <div>
            <div class="brand-title">Antigravity AI Office</div>
            <div class="brand-sub">${dataMode === "demo" ? "Simulador Demo" : "Vigilando transcript.jsonl"}</div>
          </div>
        </div>

        <div class="stat-strip">
          <span class="stat-chip working" title="Agentes trabajando">
            <span class="pulse-dot ${counts.working > 0 ? "live" : ""}"></span>
            ${counts.working} activos
          </span>
          <span class="stat-chip idle" title="En espera o café">☕ ${counts.idle}</span>
          ${counts.error > 0 ? `<span class="stat-chip error" title="Alertas activas">⚠ ${counts.error}</span>` : ""}
        </div>

        <div class="controls-row">
          <button class="btn ${dataMode === "live" ? "mode-live" : "mode-demo"}" data-action="toggle-data-mode">
            ${dataMode === "live" ? "● En Vivo" : "✦ Demo"}
          </button>
          <button class="btn primary" data-action="set-view" data-view="expanded">
            Expandir Oficina ⤢
          </button>
        </div>
      </div>

      <div class="mini-agents">
        ${highlighted
          .map(
            (a) => `
            <button class="mini-agent-pill ${a.status}" data-action="inspect-from-mini" data-agent-id="${escapeHtml(a.id)}">
              <span class="pulse-dot ${a.status === "working" ? "live" : ""}" style="color: ${
                a.status === "error" ? "var(--ao-error)" : a.status === "working" ? "var(--ao-working)" : "var(--ao-idle)"
              };"></span>
              <strong>${escapeHtml(a.name)}</strong>
              <span style="color:var(--ao-muted);">${escapeHtml(a.currentAction.slice(0, 28))}${a.currentAction.length > 28 ? "…" : ""}</span>
            </button>`,
          )
          .join("")}
      </div>
    </section>
  `;
}

function renderExpandedOffice(snapshot: OfficeSnapshot): string {
  const { counts, zones, agents, preferences, dataMode, brainDirs, recentEvents } = snapshot;
  const visibleAgents =
    preferences.activeZoneFilter === "all"
      ? agents
      : agents.filter((a) => a.zone === preferences.activeZoneFilter);

  const showEmptyLiveHint = dataMode === "live" && !snapshot.liveAvailable;

  return `
    <header class="top-header">
      <div class="brand-group">
        <div class="brand-mark">AO</div>
        <div>
          <div class="brand-title">Antigravity AI Office</div>
          <div class="brand-sub">
            Oficina Isométrica 2D · ${dataMode === "demo" ? "Modo Simulador en Vivo" : "Lectura real de transcript.jsonl"}
          </div>
        </div>
      </div>

      <div class="stat-strip">
        <span class="stat-chip working">
          <span class="pulse-dot ${counts.working > 0 ? "live" : ""}"></span>
          ${counts.working} trabajando
        </span>
        <span class="stat-chip idle">☕ ${counts.idle} café</span>
        <span class="stat-chip error">⚠ ${counts.error} alertas</span>
      </div>

      <div class="controls-row">
        <button class="btn ${dataMode === "live" ? "mode-live" : "mode-demo"}" data-action="toggle-data-mode" title="Alternar entre logs locales y simulador demo">
          ${dataMode === "live" ? "● En Vivo" : "✦ Modo Demo"}
        </button>
        <button class="btn" data-action="toggle-theme" title="Cambiar tema claro/oscuro">
          ${state.isDark ? "☀ Claro" : "☾ Oscuro"}
        </button>
        <button class="btn" data-action="toggle-settings" title="Configuración de carpetas brain">
          ⚙ Carpetas
        </button>
        <button class="btn" data-action="set-view" data-view="mini" title="Compactar a barra mini-widget">
          Mini-Widget ⤡
        </button>
      </div>
    </header>

    ${
      showEmptyLiveHint
        ? `<div class="empty-live-banner">
             <div>
               <strong>Sin archivos <code>transcript.jsonl</code> detectados en este equipo todavía.</strong>
               En tu Windows se leerán automáticamente de <code>C:\\Users\\HP\\.gemini\\antigravity\\brain\\</code>.
             </div>
             <button class="btn primary" data-action="switch-demo">Probar Simulador Demo</button>
           </div>`
        : ""
    }

    ${
      state.settingsOpen
        ? `<section class="settings-panel" aria-label="Configuración de vigilancia local">
             <div class="section-label">Carpetas Brain Vigiladas</div>
             ${
               brainDirs.length === 0
                 ? `<div class="brand-sub">En modo Demo. Cambia a <strong>En Vivo</strong> para vigilar <code>~/.gemini/antigravity/brain</code>.</div>`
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
               <input type="text" id="custom-brain-input" class="text-input"
                 placeholder="Ruta personalizada opcional (ej: C:\\Users\\HP\\.gemini\\antigravity\\brain)"
                 value="${escapeHtml(preferences.customBrainDir ?? "")}" />
               <button class="btn primary" data-action="save-brain-dir">Guardar ruta</button>
             </div>
           </section>`
        : ""
    }

    <nav class="zone-strip" aria-label="Filtrar por ala de oficina">
      <button class="zone-tab ${preferences.activeZoneFilter === "all" ? "active" : ""}" data-action="filter-zone" data-zone="all">
        Toda la oficina (${counts.total})
      </button>
      ${zones
        .map(
          (z) => `
          <button class="zone-tab ${preferences.activeZoneFilter === z.id ? "active" : ""}" data-action="filter-zone" data-zone="${z.id}">
            <span class="zone-dot" style="background:${z.accent};"></span>
            ${escapeHtml(z.name)} (${z.working}/${z.total})
          </button>`,
        )
        .join("")}
    </nav>

    <section class="stage-card">
      <div class="stage-toolbar">
        <span>Haz clic en cualquier agente o escritorio para inspeccionar su conversación</span>
        <span style="font-family:var(--ao-mono);">Actualizado: ${formatClock(snapshot.generatedAt)}</span>
      </div>
      <div class="iso-viewport">
        ${renderIsometricOfficeSvg({
          agents,
          selectedAgentId: state.selectedAgentId,
          activeZoneFilter: preferences.activeZoneFilter,
          isDark: state.isDark,
        })}
      </div>
    </section>

    <section class="roster-grid" aria-label="Directorio de agentes">
      ${visibleAgents
        .map(
          (a: OfficeAgent) => `
          <button class="agent-card ${a.status} ${state.selectedAgentId === a.id ? "selected" : ""}"
            data-action="open-inspector" data-agent-id="${escapeHtml(a.id)}">
            <div class="agent-card-head">
              <div>
                <div class="agent-name">${escapeHtml(a.name)}</div>
                <div class="agent-role">${escapeHtml(a.role)}</div>
              </div>
              <span class="stat-chip ${a.status}" style="padding:2px 7px; font-size:10.5px;">
                ${a.status === "working" ? "Activo" : a.status === "error" ? "Alerta" : "Café"}
              </span>
            </div>
            <div class="agent-bubble-preview">${escapeHtml(a.currentAction)}</div>
          </button>`,
        )
        .join("")}
    </section>

    ${
      recentEvents.length > 0
        ? `<section class="ticker-card" aria-label="Actividad reciente">
             <div class="ticker-title">Feed de actividad en vivo</div>
             <div class="ticker-list">
               ${recentEvents
                 .slice(0, 4)
                 .map(
                   (ev) => `
                   <div class="ticker-item">
                     <span class="ticker-time">${formatClock(ev.timestamp)}</span>
                     <span class="ticker-agent" style="color:${
                       ev.level === "error" ? "var(--ao-error)" : ev.level === "work" ? "var(--ao-working)" : "var(--ao-muted)"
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
}

function render(): void {
  const snapshot = state.snapshot;
  if (!snapshot) {
    root.innerHTML = `<div class="mini-bar"><div class="brand-title">Conectando Antigravity AI Office…</div></div>`;
    return;
  }

  root.dataset.view = snapshot.preferences.viewMode;
  const mainContent =
    snapshot.preferences.viewMode === "mini"
      ? renderMiniWidget(snapshot)
      : renderExpandedOffice(snapshot);

  const inspectorHtml =
    state.selectedAgentId !== null
      ? renderInspectorDrawer({
          detail: state.inspectorDetail,
          loading: state.inspectorLoading,
          canAttachContext: state.canAttachContext,
        })
      : "";

  const toastHtml = state.toast
    ? `<div style="position:fixed; bottom:12px; left:50%; transform:translateX(-50%); background:var(--ao-text); color:var(--ao-bg); padding:6px 12px; border-radius:999px; font-size:11.5px; font-weight:600; z-index:60;">${escapeHtml(state.toast)}</div>`
    : "";

  root.innerHTML = `${mainContent}${inspectorHtml}${toastHtml}`;
}

root.addEventListener("click", (event) => {
  const target = event.target as HTMLElement | null;
  if (!target) return;

  // Clicking inside the drawer shouldn't close it via backdrop
  const drawerStop = target.closest("[data-stop-propagation]");
  const actionEl = target.closest<HTMLElement>("[data-action]");
  const svgAgent = target.closest<SVGElement>(".agent-group[data-agent-id]");

  if (svgAgent) {
    const id = svgAgent.getAttribute("data-agent-id");
    if (id) void openInspector(id);
    return;
  }

  if (!actionEl) {
    return;
  }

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
    render();
    return;
  }
  if (action === "toggle-settings") {
    state.settingsOpen = !state.settingsOpen;
    render();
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
    showToast("Configuración de carpetas actualizada");
    return;
  }
  if (action === "attach-context") {
    const id = actionEl.dataset.agentId;
    if (id) void attachAgentToPrompt(id);
  }
});

root.addEventListener("change", (event) => {
  const target = event.target as HTMLInputElement | null;
  if (target?.id === "watch-all-apps") {
    void updatePreferences({ watchAllApps: target.checked });
  }
});

root.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && state.selectedAgentId) {
    closeInspector();
    return;
  }
  if (event.key === "Enter" || event.key === " ") {
    const target = event.target as Element | null;
    const svgAgent = target?.closest?.(".agent-group[data-agent-id]");
    if (svgAgent) {
      event.preventDefault();
      const id = svgAgent.getAttribute("data-agent-id");
      if (id) void openInspector(id);
    }
  }
});

async function bootstrap(): Promise<void> {
  syncTheme();

  // Register MCP Apps lifecycle listeners BEFORE connect() per spec
  app.addEventListener("toolresult", (result) => {
    if (result.structuredContent) {
      state.snapshot = result.structuredContent as unknown as OfficeSnapshot;
      render();
    }
  });

  app.addEventListener("hostcontextchanged", (ctx) => {
    syncTheme(ctx);
    render();
  });

  // Detect if running inside an MCP Apps iframe host vs standalone browser preview
  const isIframe = window.self !== window.top;
  if (isIframe) {
    try {
      await Promise.race([
        app.connect(),
        new Promise((_, reject) => window.setTimeout(() => reject(new Error("connect-timeout")), 2500)),
      ]);
      state.connectedToHost = true;
      const hostCtx = app.getHostContext();
      syncTheme(hostCtx);
      state.canAttachContext = Boolean(app.getHostCapabilities()?.updateModelContext);
    } catch {
      state.connectedToHost = false;
    }
  }

  await fetchSnapshot();
  pollTimer = window.setInterval(() => {
    void fetchSnapshot();
  }, POLL_INTERVAL_MS);
}

window.addEventListener("beforeunload", () => {
  if (pollTimer !== null) {
    window.clearInterval(pollTimer);
  }
});

void bootstrap();
