import {
  App,
  applyDocumentTheme,
  applyHostFonts,
  applyHostStyleVariables,
} from "@modelcontextprotocol/ext-apps";
import type {
  AutomationPropType,
  ConversationDetail,
  DundieTrophy,
  OfficeAgent,
  OfficePreferences,
  OfficeSkinId,
  OfficeSnapshot,
  OfficeWeatherState,
  SeasonalEventId,
  ZoneId,
} from "../server/types.js";
import { buildDemoConversationDetail, buildDemoSnapshot } from "../server/demo-simulator.js";
import { ZONE_METADATA } from "../server/zone-classifier.js";
import { PixelOfficeSimulation } from "./office-sim.js";
import type { ClickablePropId } from "./pixel-map.js";
import { getAgentPixelPortraitUrl } from "./pixel-sprites.js";
import { renderInspectorDrawer } from "./inspector.js";
import { playOfficeSound } from "./sound-fx.js";

const POLL_INTERVAL_MS = 1500;

interface ContextMenuState {
  agentId: string;
  x: number;
  y: number;
}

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
  dundiesOpen: boolean;
  contextMenu: ContextMenuState | null;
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
  zoomed: false,
  themeMode: "auto",
  officeSkin: "scranton",
  weatherLocationMode: "auto",
  weatherCustomCity: null,
  seasonalMode: "auto",
};

const FALLBACK_DUNDIES: DundieTrophy[] = [
  {
    id: "dundie-orchestrator",
    title: "Primer Subagente",
    description: "Delega o invoca tu primer subagente en la oficina.",
    unlocked: false,
    unlockedAt: null,
    progress: 0,
    target: 1,
  },
  {
    id: "dundie-odoo",
    title: "Maestro Contable Odoo",
    description: "Completa 5 tareas en el Ala Odoo ERP.",
    unlocked: false,
    unlockedAt: null,
    progress: 0,
    target: 5,
  },
  {
    id: "dundie-cisco",
    title: "Guardián Cisco IOS",
    description: "Completa 5 tareas en el Ala Redes / Cisco.",
    unlocked: false,
    unlockedAt: null,
    progress: 0,
    target: 5,
  },
  {
    id: "dundie-survivor",
    title: "Sobreviviente de Explosiones",
    description: "Sobrevive a 3 cancelaciones explosivas en la oficina.",
    unlocked: false,
    unlockedAt: null,
    progress: 0,
    target: 3,
  },
  {
    id: "dundie-swarm",
    title: "Director de Enjambre",
    description: "Completa una coordinación en modo Swarm.",
    unlocked: false,
    unlockedAt: null,
    progress: 0,
    target: 1,
  },
  {
    id: "dundie-nightowl",
    title: "Búho Nocturno",
    description: "Trabaja con un agente en horario nocturno (BO).",
    unlocked: false,
    unlockedAt: null,
    progress: 0,
    target: 1,
  },
];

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
  dundiesOpen: false,
  contextMenu: null,
  summonAgentType: "odoo-qa-auditor",
  summonNewChat: false,
  toast: null,
};

const app = new App({ name: "Antigravity AI Office", version: "1.4.0" }, {});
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
  skin: localFallbackPrefs.officeSkin ?? "scranton",
  onSelectAgent: (agentId) => {
    void openInspector(agentId);
  },
  onContextMenuAgent: (agentId, clientX, clientY) => {
    openContextMenu(agentId, clientX, clientY);
  },
  onClickProp: (propId) => {
    handlePropClick(propId);
  },
  onSoundEvent: (kind) => {
    playOfficeSound(kind, Boolean(state.snapshot?.preferences.soundAlerts));
  },
});
canvasMount.appendChild(sim.canvas);

let pollInFlight = false;
let pollTimer: number | null = null;
let hostContext: ReturnType<App["getHostContext"]> | undefined;
let prefsMutationSeq = 0;
let localOfflineExplosions = 0;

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

function getBoliviaHHMMFallback(): string {
  const bo = new Date(Date.now() - 4 * 3600_000);
  const hh = String(bo.getUTCHours()).padStart(2, "0");
  const mm = String(bo.getUTCMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

function findEntityById(agentId: string): OfficeAgent | undefined {
  const all = [...(state.snapshot?.agents ?? []), ...(state.snapshot?.automations ?? [])];
  return all.find((a) => a.id === agentId || a.deskId === agentId || a.conversationId === agentId);
}

function syncPreferencesFromSnapshot(snapshot: OfficeSnapshot): void {
  const prefs = snapshot.preferences;
  Object.assign(localFallbackPrefs, prefs);

  if (typeof prefs.zoomed === "boolean") {
    state.zoomed = prefs.zoomed;
  }

  const skin: OfficeSkinId = prefs.officeSkin ?? "scranton";
  sim.setSkin(skin);

  if (prefs.themeMode === "dark" || prefs.themeMode === "light") {
    const wantDark = prefs.themeMode === "dark";
    if (state.isDark !== wantDark || document.documentElement.getAttribute("data-theme") !== prefs.themeMode) {
      state.isDark = wantDark;
      syncTheme(hostContext);
    }
  } else if (hostContext?.theme) {
    syncTheme(hostContext);
  }
}

const SEASONAL_EVENT_LABELS: Record<SeasonalEventId, string> = {
  none: "Normal",
  carnaval_bo: "Carnaval Cruceño",
  dia_trabajo: "Día del Trabajo",
  ano_nuevo_andino: "Año Nuevo Andino Amazónico Chaqueño",
  patria_bo_6ago: "Fiestas Patrias Bolivia",
  santa_cruz_24sep: "Efemérides de Santa Cruz · Estilo Camba",
  halloween: "Halloween",
  navidad: "Navidad",
  ano_nuevo: "Año Nuevo",
};

function applyOfflineStatsFallback(snapshot: OfficeSnapshot): void {
  if (!state.connectedToHost && !hasLocalHttpBridge()) {
    const bo = new Date(Date.now() - 4 * 3600_000);
    const hh = bo.getUTCHours();
    const mm = bo.getUTCMinutes();
    const minsOfDay = hh * 60 + mm;
    const dayPeriod = hh >= 6 && minsOfDay < 12 * 60 + 30 ? "morning" : hh >= 19 || hh < 6 ? "night" : "afternoon";
    const boliviaTimeHHMM = `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;

    if (!snapshot.weather) {
      const customCity =
        snapshot.preferences.weatherLocationMode === "custom" && snapshot.preferences.weatherCustomCity
          ? snapshot.preferences.weatherCustomCity
          : "Santa Cruz, BO";
      snapshot.weather = {
        condition: "clear",
        temperatureC: 28,
        cityLabel: customCity,
        isDay: dayPeriod !== "night",
        updatedAt: snapshot.generatedAt,
        source: "fallback-bo",
      };
    }

    if (!snapshot.seasonal) {
      const mode = snapshot.preferences.seasonalMode ?? "auto";
      const boMonth = bo.getUTCMonth() + 1;
      let eventId: SeasonalEventId = "none";
      let phase: "none" | "decorating" | "decorated" = "none";
      if (mode === "preview_decorators") {
        eventId = boMonth === 12 ? "navidad" : "santa_cruz_24sep";
        phase = "decorating";
      } else if (mode !== "auto" && mode !== "none") {
        eventId = mode;
        phase = "decorated";
      }
      snapshot.seasonal = {
        eventId,
        eventName: SEASONAL_EVENT_LABELS[eventId] ?? "Normal",
        phase,
        isCasualFriday: bo.getUTCDay() === 5,
        isBoliviaLunchHour: minsOfDay >= 12 * 60 + 30 && minsOfDay < 14 * 60,
        boliviaTimeHHMM,
        dayPeriod,
      };
    }

    if (!snapshot.stats) {
      const survivorProgress = localOfflineExplosions;
      snapshot.stats = {
        daysWithoutExplosion: localOfflineExplosions > 0 ? 0 : 1,
        bestDaysWithoutExplosion: 1,
        lastExplosionDateBo: null,
        totalExplosions: localOfflineExplosions,
        odooTasksCount: 0,
        ciscoTasksCount: 0,
        creativeTasksCount: 0,
        swarmsCompletedCount: 0,
        subagentsSummonedCount: 0,
        nightOwlCount: 0,
        dundies: FALLBACK_DUNDIES.map((d) =>
          d.id === "dundie-survivor"
            ? {
                ...d,
                progress: survivorProgress,
                unlocked: survivorProgress >= d.target,
              }
            : d,
        ),
      };
    } else if (localOfflineExplosions > 0) {
      snapshot.stats.daysWithoutExplosion = 0;
      snapshot.stats.totalExplosions = Math.max(snapshot.stats.totalExplosions, localOfflineExplosions);
      snapshot.stats.dundies = snapshot.stats.dundies.map((d) =>
        d.id === "dundie-survivor"
          ? {
              ...d,
              progress: Math.max(d.progress, localOfflineExplosions),
              unlocked: Math.max(d.progress, localOfflineExplosions) >= d.target,
            }
          : d,
      );
    }
  }
}

function syncTheme(ctx?: ReturnType<App["getHostContext"]>): void {
  if (ctx) {
    hostContext = ctx;
  }
  const prefMode = state.snapshot?.preferences.themeMode ?? localFallbackPrefs.themeMode;
  if (prefMode === "dark" || prefMode === "light") {
    state.isDark = prefMode === "dark";
    if (state.connectedToHost) {
      try {
        applyDocumentTheme(prefMode);
      } catch {
        // Ignore if host wrapper rejects outside iframe
      }
    }
    document.documentElement.setAttribute("data-theme", prefMode);
  } else if (ctx?.theme) {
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

function openContextMenu(agentId: string, clientX: number, clientY: number): void {
  const vw = window.innerWidth || 640;
  const vh = window.innerHeight || 480;
  const menuW = 224;
  const menuH = 186;
  const pad = 8;
  const x = Math.max(pad, Math.min(vw - menuW - pad, Math.round(clientX)));
  const y = Math.max(pad, Math.min(vh - menuH - pad, Math.round(clientY)));
  state.contextMenu = { agentId, x, y };
  renderOverlay();

  const menuEl = overlaySlot.querySelector<HTMLElement>(".context-menu");
  if (menuEl) {
    const rect = menuEl.getBoundingClientRect();
    const clampedX = Math.max(pad, Math.min(vw - rect.width - pad, x));
    const clampedY = Math.max(pad, Math.min(vh - rect.height - pad, y));
    menuEl.style.left = `${Math.round(clampedX)}px`;
    menuEl.style.top = `${Math.round(clampedY)}px`;
  }
}

function handlePropClick(propId: ClickablePropId): void {
  if (propId === "dundie_shelf" || propId === "explosion_sign") {
    state.contextMenu = null;
    state.dundiesOpen = true;
    renderOverlay();
    return;
  }
  if (propId === "plant_boss" || propId === "plant_cisco" || propId === "plant_annex") {
    showToast("🌱 ¡Planta regada! Floreció en la oficina");
  } else if (propId === "copier") {
    showToast("📄 PC LOAD LETTER · Xerox lanzando papel");
  } else if (propId === "tv") {
    showToast("📺 ¡Logo DVD acelerado! Esperando esquina...");
  } else if (propId === "water_cooler") {
    showToast("💧 Charla junto al dispensador de agua");
  }
}

async function copyTextWithFallback(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below if clipboard permission is blocked in iframe
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

async function copyAgentSummary(agentId: string): Promise<void> {
  const agent = findEntityById(agentId);
  if (!agent) {
    showToast("No se encontró el resumen del agente");
    return;
  }
  const body = agent.summary || agent.currentAction || "Sin resumen disponible";
  const text = `${agent.name} (${agent.role}) — ${agent.conversationTitle}: ${body}`;
  const copied = await copyTextWithFallback(text);
  if (copied) {
    showToast(`📝 Resumen de ${agent.name} copiado`);
  } else {
    showToast(`📝 ${agent.name}: ${body.slice(0, 72)}${body.length > 72 ? "…" : ""}`);
  }
}

async function fetchSnapshot(): Promise<void> {
  if (pollInFlight) return;
  pollInFlight = true;
  const seqBefore = prefsMutationSeq;
  try {
    let nextSnap: OfficeSnapshot | null = null;
    if (state.connectedToHost) {
      const res = await app.callServerTool({
        name: "app_get_office_snapshot",
        arguments: {},
      });
      if (res.structuredContent) {
        nextSnap = res.structuredContent as unknown as OfficeSnapshot;
      }
    } else if (hasLocalHttpBridge()) {
      const res = await fetch("/api/snapshot", { cache: "no-store" });
      if (res.ok) {
        nextSnap = (await res.json()) as OfficeSnapshot;
      } else {
        nextSnap = buildDemoSnapshot(localFallbackPrefs);
      }
    } else {
      nextSnap = buildDemoSnapshot(localFallbackPrefs);
    }

    if (nextSnap && seqBefore === prefsMutationSeq) {
      applyOfflineStatsFallback(nextSnap);
      state.snapshot = nextSnap;
      syncPreferencesFromSnapshot(nextSnap);
      sim.syncSnapshot(nextSnap);
    }
    renderChrome(false);
  } catch {
    if (!state.snapshot) {
      state.snapshot = buildDemoSnapshot(localFallbackPrefs);
      applyOfflineStatsFallback(state.snapshot);
      syncPreferencesFromSnapshot(state.snapshot);
      sim.syncSnapshot(state.snapshot);
      renderChrome(false);
    }
  } finally {
    pollInFlight = false;
  }
}

async function updatePreferences(patch: Partial<OfficePreferences>): Promise<void> {
  prefsMutationSeq++;
  Object.assign(localFallbackPrefs, patch);
  if (state.snapshot) {
    state.snapshot.preferences = { ...state.snapshot.preferences, ...patch };
  }
  renderChrome(true);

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
      state.snapshot = buildDemoSnapshot(localFallbackPrefs);
    }
  } else {
    state.snapshot = buildDemoSnapshot(localFallbackPrefs);
  }

  if (state.snapshot) {
    applyOfflineStatsFallback(state.snapshot);
    syncPreferencesFromSnapshot(state.snapshot);
    sim.syncSnapshot(state.snapshot);
  }
  renderChrome(true);
}

async function openInspector(agentId: string): Promise<void> {
  state.contextMenu = null;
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
  renderChrome(false);
  renderOverlay();
}

async function attachAgentToPrompt(agentId: string): Promise<void> {
  const agent = findEntityById(agentId);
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
      showToast("💬 Resumen adjuntado al chat actual");
      return;
    } catch {
      showToast("El host actual no permite adjuntar contexto");
      return;
    }
  }
  const copied = await copyTextWithFallback(text);
  showToast(
    copied
      ? "💬 Contexto copiado al portapapeles (listo para pegar en tu chat)"
      : "💬 Abre AI Office en un chat para adjuntar contexto directo",
  );
}

function miniStatusLabel(agent: OfficeAgent): string {
  if (agent.awaitingConfirmation && agent.status !== "canceled" && agent.status !== "error") {
    return "👀 Confirmar";
  }
  if (agent.status === "working") return "⚡ Activo";
  if (agent.status === "canceled") return "💥 Cancelado";
  if (agent.status === "error") return "⚠ Alerta";
  return "☕ Pausa";
}

function renderMiniWidget(snapshot: OfficeSnapshot): string {
  const { counts, agents, dataMode, recentEvents } = snapshot;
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
            <div class="brand-title">AI Office · Modo Compacto</div>
            <div class="brand-sub">${dataMode === "demo" ? "Simulador" : "En vivo"} · Mapa 2D en pausa (0% GPU)</div>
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

      <div class="mini-helper-note">
        💡 Barra compacta para programar en panel angosto sin gastar GPU: mira qué está haciendo cada agente o haz clic en cualquiera para ver el detalle.
      </div>

      <div class="mini-agents-vertical">
        ${highlighted
          .map((a) => {
            const avatarUrl = getAgentPixelPortraitUrl(a.deskId, a.characterStyle);
            const zoneMeta = ZONE_METADATA[a.zone];
            return `
            <button class="mini-agent-row ${a.status}" data-action="inspect-from-mini" data-agent-id="${escapeHtml(a.id)}">
              <img src="${avatarUrl}" alt="" class="pixel-portrait" style="width:24px;height:26px;" />
              <div class="mini-agent-main">
                <div class="mini-agent-head">
                  <span class="mini-agent-name">${escapeHtml(a.name)}</span>
                  <span class="mini-zone-tag">
                    <span class="zone-dot" style="background:${zoneMeta.accent};"></span>
                    ${escapeHtml(zoneMeta.name)}
                  </span>
                </div>
                <div class="mini-agent-action">${escapeHtml(a.currentAction)}</div>
              </div>
              <span class="stat-chip ${a.status}" style="padding:2px 7px; font-size:10.5px; flex-shrink:0;">
                ${miniStatusLabel(a)}
              </span>
            </button>`;
          })
          .join("")}
      </div>

      ${
        recentEvents.length > 0
          ? `<div class="mini-events">
               <div class="section-label" style="margin-bottom:2px;">Actividad reciente</div>
               ${recentEvents
                 .slice(0, 3)
                 .map(
                   (ev) => `
                   <div class="mini-event-line">
                     <strong>${escapeHtml(ev.agentName)}:</strong>
                     <span>${escapeHtml(ev.message)}</span>
                   </div>`,
                 )
                 .join("")}
             </div>`
          : ""
      }
    </section>
  `;
}

function getWeatherEmoji(weather?: OfficeWeatherState): string {
  if (!weather) return "☀️";
  switch (weather.condition) {
    case "clear":
      return weather.isDay ? "☀️" : "🌙";
    case "cloudy":
      return weather.isDay ? "⛅" : "☁️";
    case "rain":
      return "🌧️";
    case "storm":
      return "⛈️";
    case "snow_fog":
      return "🌫️";
    default:
      return "☀️";
  }
}

function getSeasonEmoji(eventId?: SeasonalEventId): string {
  switch (eventId) {
    case "santa_cruz_24sep":
      return "🌺";
    case "patria_bo_6ago":
      return "🇧🇴";
    case "carnaval_bo":
      return "🎭";
    case "ano_nuevo_andino":
      return "🌞";
    case "dia_trabajo":
      return "🛠️";
    case "halloween":
      return "🎃";
    case "navidad":
      return "🎄";
    case "ano_nuevo":
      return "🎆";
    default:
      return "✨";
  }
}

function renderEnvBadgeHtml(snapshot: OfficeSnapshot): string {
  const weather = snapshot.weather;
  const seasonal = snapshot.seasonal;
  const icon = getWeatherEmoji(weather);
  const temp = weather ? Math.round(weather.temperatureC) : 28;
  const city = weather?.cityLabel ?? "Santa Cruz, BO";
  const boTime = seasonal?.boliviaTimeHHMM ?? getBoliviaHHMMFallback();

  let seasonTag = "";
  if (seasonal && seasonal.phase === "decorating" && seasonal.eventId !== "none") {
    seasonTag = `<span class="env-season-tag decorating">📦 Alistando ${escapeHtml(seasonal.eventName)}</span>`;
  } else if (seasonal && seasonal.phase === "decorated" && seasonal.eventId !== "none") {
    seasonTag = `<span class="env-season-tag decorated">${getSeasonEmoji(seasonal.eventId)} ${escapeHtml(seasonal.eventName)}</span>`;
  }

  const lunchTag = seasonal?.isBoliviaLunchHour
    ? `<span class="env-season-tag lunch">🍽️ Almuerzo BO</span>`
    : "";

  const sourceHint =
    weather?.source === "open-meteo" ? "Clima en vivo (Open-Meteo)" : "Clima fallback Santa Cruz, BO";

  return `
    <div class="env-badge" title="${escapeHtml(sourceHint)} · Hora Bolivia (UTC-4)">
      <span>${icon} ${temp}°C · ${escapeHtml(city)} · <strong>${escapeHtml(boTime)} BO</strong></span>
      ${seasonTag}
      ${lunchTag}
    </div>
  `;
}

function renderContextMenuHtml(): string {
  if (!state.contextMenu) return "";
  const { agentId, x, y } = state.contextMenu;
  const entity = findEntityById(agentId);
  const title = entity ? entity.name : agentId;
  const idAttr = escapeHtml(entity?.id ?? agentId);

  return `
    <div class="context-menu" role="menu" aria-label="Acciones rápidas para ${escapeHtml(title)}" style="left:${x}px; top:${y}px;" data-stop-propagation="true">
      <div class="context-menu-header">${escapeHtml(title)}</div>
      <button class="context-menu-item" role="menuitem" data-action="ctx-open-inspector" data-agent-id="${idAttr}">
        📋 Abrir expediente
      </button>
      <button class="context-menu-item" role="menuitem" data-action="ctx-copy-summary" data-agent-id="${idAttr}">
        📝 Copiar último resumen
      </button>
      <button class="context-menu-item" role="menuitem" data-action="ctx-attach-chat" data-agent-id="${idAttr}">
        💬 Adjuntar al chat actual
      </button>
      <button class="context-menu-item" role="menuitem" data-action="ctx-quick-task" data-agent-id="${idAttr}">
        ⚡ Asignar tarea rápida
      </button>
    </div>
  `;
}

function renderDundiesModalHtml(): string {
  if (!state.dundiesOpen) return "";
  const stats = state.snapshot?.stats;
  const dundies = stats?.dundies && stats.dundies.length > 0 ? stats.dundies : FALLBACK_DUNDIES;
  const unlockedCount = dundies.filter((d) => d.unlocked).length;
  const daysWithout = stats?.daysWithoutExplosion ?? 0;
  const bestDays = stats?.bestDaysWithoutExplosion ?? 0;
  const totalExplosions = stats?.totalExplosions ?? 0;

  return `
    <div class="dundies-backdrop" data-action="close-dundies">
      <section class="dundies-modal" role="dialog" aria-label="Trofeos Dundie y racha sin explosiones" data-stop-propagation="true">
        <div class="inspector-header">
          <div>
            <div class="brand-title">🏆 Trofeos Dundie &amp; Racha</div>
            <div class="brand-sub">Logros de Dunder Mifflin Scranton · ${unlockedCount}/${dundies.length} desbloqueados</div>
          </div>
          <button class="btn" data-action="close-dundies" aria-label="Cerrar Trofeos Dundie">✕</button>
        </div>

        <div class="streak-grid">
          <div class="streak-stat-card">
            <div class="streak-value">${String(daysWithout).padStart(2, "0")} d</div>
            <div class="streak-label">Días sin explosión</div>
          </div>
          <div class="streak-stat-card">
            <div class="streak-value">${String(bestDays).padStart(2, "0")} d</div>
            <div class="streak-label">Mejor racha histórica</div>
          </div>
          <div class="streak-stat-card">
            <div class="streak-value">💥 ${totalExplosions}</div>
            <div class="streak-label">Explosiones totales</div>
          </div>
        </div>

        <div class="dundies-grid">
          ${dundies
            .map((trophy) => {
              const target = Math.max(1, trophy.target);
              const progress = Math.max(0, trophy.progress);
              const pct = Math.min(100, Math.round((Math.min(target, progress) / target) * 100));
              return `
              <article class="dundie-card ${trophy.unlocked ? "unlocked" : ""}">
                <div class="dundie-card-head">
                  <div class="dundie-title">${trophy.unlocked ? "🏆" : "🔒"} ${escapeHtml(trophy.title)}</div>
                  <span class="dundie-badge ${trophy.unlocked ? "unlocked" : "locked"}">
                    ${trophy.unlocked ? "Desbloqueado" : "Bloqueado"}
                  </span>
                </div>
                <div class="dundie-desc">${escapeHtml(trophy.description)}</div>
                <div class="dundie-progress-row">
                  <div class="dundie-progress-track" aria-hidden="true">
                    <div class="dundie-progress-fill" style="width:${pct}%;"></div>
                  </div>
                  <span class="dundie-progress-text">${progress}/${target}</span>
                </div>
              </article>`;
            })
            .join("")}
        </div>
      </section>
    </div>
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

  const dundiesHtml = renderDundiesModalHtml();
  const contextMenuHtml = renderContextMenuHtml();

  const toastHtml = state.toast
    ? `<div style="position:fixed; bottom:12px; left:50%; transform:translateX(-50%); background:var(--ao-text); color:var(--ao-bg); padding:6px 13px; border-radius:999px; font-size:11.5px; font-weight:700; z-index:60; box-shadow:0 6px 20px rgba(0,0,0,0.3);">${escapeHtml(state.toast)}</div>`
    : "";

  overlaySlot.innerHTML = `${inspectorHtml}${dundiesHtml}${contextMenuHtml}${toastHtml}`;
}

function renderChrome(forceTopRender = true): void {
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
  const activeSkin: OfficeSkinId = preferences.officeSkin ?? "scranton";
  const soundEnabled = Boolean(preferences.soundAlerts);
  const dundies = snapshot.stats?.dundies ?? FALLBACK_DUNDIES;
  const totalDundies = dundies.length > 0 ? dundies.length : 6;
  const unlockedCount = dundies.filter((d) => d.unlocked).length;
  const weatherMode = preferences.weatherLocationMode ?? "auto";
  const seasonalMode = preferences.seasonalMode ?? "auto";

  const activeEl = document.activeElement as HTMLElement | null;
  const editingTopControl = Boolean(
    activeEl &&
      topSlot.contains(activeEl) &&
      (activeEl.tagName === "INPUT" || activeEl.tagName === "SELECT"),
  );

  if (forceTopRender || !editingTopControl || topSlot.children.length === 0) {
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

        ${renderEnvBadgeHtml(snapshot)}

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
          <select id="office-skin-select" class="select-control" title="Cambiar skin visual de la oficina" aria-label="Skin de oficina">
            <option value="scranton" ${activeSkin === "scranton" ? "selected" : ""}>Scranton Clásico</option>
            <option value="cyber_noc" ${activeSkin === "cyber_noc" ? "selected" : ""}>Cyber NOC Dark</option>
            <option value="warm_wood" ${activeSkin === "warm_wood" ? "selected" : ""}>Madera Cálida</option>
            <option value="gameboy" ${activeSkin === "gameboy" ? "selected" : ""}>Retro Game Boy</option>
          </select>
          <button class="btn ${soundEnabled ? "active-sound" : ""}" data-action="toggle-sound" title="Activar o silenciar alertas sonoras 8-bit">
            ${soundEnabled ? "🔊 Sonido" : "🔇 Silencio"}
          </button>
          <button class="btn dundie-btn ${unlockedCount > 0 ? "has-unlocked" : ""}" data-action="toggle-dundies" title="Ver Trofeos Dundie y racha sin explosiones">
            🏆 ${unlockedCount}/${totalDundies}
          </button>
          <button class="btn" data-action="toggle-theme" title="Alternar tema claro/oscuro">
            ${state.isDark ? "☀ Claro" : "☾ Oscuro"}
          </button>
          <button class="btn" data-action="toggle-settings" title="Carpetas transcript.jsonl, clima y épocas">
            ⚙ Carpetas
          </button>
          <button class="btn" data-action="set-view" data-view="mini" title="Cambiar a barra compacta (pausa el mapa 2D para ahorrar GPU y espacio al programar)">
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

               <div class="settings-divider">
                 <div class="section-label">Clima en vivo</div>
                 <div class="settings-row">
                   <select id="weather-location-mode" class="settings-select" aria-label="Modo de ubicación del clima">
                     <option value="auto" ${weatherMode === "auto" ? "selected" : ""}>Auto IP (fallback BO)</option>
                     <option value="bo" ${weatherMode === "bo" ? "selected" : ""}>Fijo Santa Cruz, BO</option>
                     <option value="custom" ${weatherMode === "custom" ? "selected" : ""}>Ciudad personalizada</option>
                   </select>
                   <input type="text" id="weather-custom-city" class="text-input"
                     style="${weatherMode === "custom" ? "" : "display:none;"}"
                     placeholder="Ciudad personalizada (ej: La Paz, BO)"
                     value="${escapeHtml(preferences.weatherCustomCity ?? "")}" />
                   <button class="btn primary" data-action="save-weather"
                     style="${weatherMode === "custom" ? "" : "display:none;"}">
                     Guardar
                   </button>
                 </div>
               </div>

               <div class="settings-divider">
                 <div class="section-label">Decoración por Épocas</div>
                 <div class="settings-row">
                   <select id="seasonal-mode" class="settings-select" aria-label="Modo de decoración por épocas">
                     <option value="auto" ${seasonalMode === "auto" ? "selected" : ""}>Automática (Calendario BO + Camba)</option>
                     <option value="preview_decorators" ${seasonalMode === "preview_decorators" ? "selected" : ""}>🎬 Previsualizar Decoradores (2 días antes)</option>
                     <option value="santa_cruz_24sep" ${seasonalMode === "santa_cruz_24sep" ? "selected" : ""}>🌴 24 Sep · Santa Cruz (Estilo Camba)</option>
                     <option value="patria_bo_6ago" ${seasonalMode === "patria_bo_6ago" ? "selected" : ""}>🇧🇴 6 Ago · Fiestas Patrias BO</option>
                     <option value="carnaval_bo" ${seasonalMode === "carnaval_bo" ? "selected" : ""}>🎭 Carnaval Cruceño</option>
                     <option value="ano_nuevo_andino" ${seasonalMode === "ano_nuevo_andino" ? "selected" : ""}>☀️ 21 Jun · Año Nuevo Andino (Wiphala + Inti)</option>
                     <option value="dia_trabajo" ${seasonalMode === "dia_trabajo" ? "selected" : ""}>🛠️ 1 May · Día del Trabajo</option>
                     <option value="halloween" ${seasonalMode === "halloween" ? "selected" : ""}>🎃 Halloween</option>
                     <option value="navidad" ${seasonalMode === "navidad" ? "selected" : ""}>🎄 Navidad</option>
                     <option value="ano_nuevo" ${seasonalMode === "ano_nuevo" ? "selected" : ""}>🎆 Año Nuevo</option>
                     <option value="none" ${seasonalMode === "none" ? "selected" : ""}>Sin decoración</option>
                   </select>
                 </div>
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
                   <option value="generador-imagenes" ${state.summonAgentType === "generador-imagenes" ? "selected" : ""}>Rincón Creativo · generador-imagenes (Imágenes &amp; Videos)</option>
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
  }

  stageToolbar.innerHTML = `
    <span>Haz clic en cualquier personaje caminando o sentado para abrir su expediente · Clic derecho para menú rápido</span>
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
                const onLunch = sim.isAgentOnLunch(a.id);
                return `
                <div class="agent-card ${a.status} ${state.selectedAgentId === a.id ? "selected" : ""}" data-agent-id="${escapeHtml(a.id)}">
                  <div class="agent-card-head">
                    <div class="agent-identity" data-action="open-inspector" data-agent-id="${escapeHtml(a.id)}">
                      <img src="${avatarUrl}" alt="${escapeHtml(a.name)}" class="pixel-portrait" />
                      <div style="min-width:0;">
                        <div class="agent-name">${escapeHtml(a.name)}</div>
                        <div class="agent-role">${escapeHtml(a.role)}</div>
                      </div>
                    </div>
                    <span class="stat-chip ${onLunch ? "lunch" : a.status}" style="padding:2px 7px; font-size:10.5px;">
                      ${
                        onLunch
                          ? "🍽️ Almorzando (14:00)"
                          : a.status === "working"
                            ? "Activo"
                            : a.status === "canceled"
                              ? "💥 Cancelado"
                              : a.status === "error"
                                ? "Alerta"
                                : "Café"
                      }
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

root.addEventListener("contextmenu", (event) => {
  const target = event.target as HTMLElement | null;
  const card = target?.closest<HTMLElement>(".agent-card, .automation-card");
  if (!card) return;
  const agentId =
    card.dataset.agentId ?? card.querySelector<HTMLElement>("[data-agent-id]")?.dataset.agentId ?? "";
  if (!agentId) return;
  event.preventDefault();
  openContextMenu(agentId, event.clientX, event.clientY);
});

document.addEventListener("mousedown", (event) => {
  if (!state.contextMenu) return;
  const target = event.target as HTMLElement | null;
  if (!target?.closest(".context-menu")) {
    state.contextMenu = null;
    renderOverlay();
  }
});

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
  if (action === "close-dundies") {
    if (drawerStop && actionEl.classList.contains("dundies-backdrop")) return;
    state.dundiesOpen = false;
    renderOverlay();
    return;
  }
  if (action === "toggle-dundies") {
    state.contextMenu = null;
    state.dundiesOpen = !state.dundiesOpen;
    renderOverlay();
    return;
  }
  if (action === "ctx-open-inspector") {
    const id = actionEl.dataset.agentId;
    state.contextMenu = null;
    if (id) void openInspector(id);
    else renderOverlay();
    return;
  }
  if (action === "ctx-copy-summary") {
    const id = actionEl.dataset.agentId;
    state.contextMenu = null;
    renderOverlay();
    if (id) void copyAgentSummary(id);
    return;
  }
  if (action === "ctx-attach-chat") {
    const id = actionEl.dataset.agentId;
    state.contextMenu = null;
    renderOverlay();
    if (id) void attachAgentToPrompt(id);
    return;
  }
  if (action === "ctx-quick-task") {
    const id = actionEl.dataset.agentId;
    state.contextMenu = null;
    renderOverlay();
    if (id) {
      sim.triggerInteractiveTask("all", id);
      renderChrome(false);
      showToast("⚡ Tarea rápida asignada");
    }
    return;
  }

  if (action === "open-inspector") {
    const id = actionEl.dataset.agentId;
    if (id) void openInspector(id);
    return;
  }
  if (action === "inspect-from-mini") {
    const id = actionEl.dataset.agentId;
    if (id) void openInspector(id);
    return;
  }
  if (action === "set-view") {
    const view = actionEl.dataset.view as "mini" | "expanded" | undefined;
    if (view) {
      showToast(
        view === "mini"
          ? "📌 Modo Compacto: mapa 2D en pausa (0% GPU) para programar con panel angosto"
          : "🏢 Oficina 2D completa activada",
      );
      void updatePreferences({ viewMode: view });
    }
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
  if (action === "toggle-sound") {
    const current = Boolean(state.snapshot?.preferences.soundAlerts ?? localFallbackPrefs.soundAlerts);
    const next = !current;
    if (next) {
      playOfficeSound("complete", true);
    }
    void updatePreferences({ soundAlerts: next });
    showToast(next ? "🔊 Sonido retro 8-bit activado" : "🔇 Sonido silenciado");
    return;
  }
  if (action === "toggle-theme") {
    const nextDark = !state.isDark;
    const nextThemeMode: "light" | "dark" = nextDark ? "dark" : "light";
    state.isDark = nextDark;
    if (state.snapshot) {
      state.snapshot.preferences.themeMode = nextThemeMode;
    }
    localFallbackPrefs.themeMode = nextThemeMode;
    syncTheme();
    void updatePreferences({ themeMode: nextThemeMode });
    return;
  }
  if (action === "toggle-zoom") {
    const nextZoomed = !state.zoomed;
    state.zoomed = nextZoomed;
    renderChrome(true);
    void updatePreferences({ zoomed: nextZoomed });
    return;
  }
  if (action === "toggle-settings") {
    state.settingsOpen = !state.settingsOpen;
    renderChrome(true);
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
  if (action === "save-weather") {
    const modeSel = document.getElementById("weather-location-mode") as HTMLSelectElement | null;
    const cityInput = document.getElementById("weather-custom-city") as HTMLInputElement | null;
    const mode = (modeSel?.value ?? "custom") as "auto" | "bo" | "custom";
    const city = cityInput?.value.trim() || null;
    void updatePreferences({
      weatherLocationMode: mode,
      weatherCustomCity: city,
    });
    showToast(city ? `🌤️ Clima configurado para ${city}` : "🌤️ Configuración de clima guardada");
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
    renderChrome(false);
    showToast("⚡ ¡Orden enviada! Los agentes caminan a sus puestos");
    return;
  }
  if (action === "sim-task-one") {
    const id = actionEl.dataset.agentId;
    if (id) {
      sim.triggerInteractiveTask("all", id);
      renderChrome(false);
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
    renderChrome(false);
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
    if (state.connectedToHost) {
      void app
        .callServerTool({ name: "app_record_explosion", arguments: {} })
        .then((res) => {
          if (res.structuredContent) {
            const snap = res.structuredContent as unknown as OfficeSnapshot;
            applyOfflineStatsFallback(snap);
            state.snapshot = snap;
            syncPreferencesFromSnapshot(snap);
            sim.syncSnapshot(snap);
            renderChrome(true);
          }
        })
        .catch(() => {});
    } else if (hasLocalHttpBridge()) {
      void fetch("/api/explosion", { method: "POST" })
        .then(async (res) => {
          if (res.ok) {
            const snap = (await res.json()) as OfficeSnapshot;
            state.snapshot = snap;
            syncPreferencesFromSnapshot(snap);
            sim.syncSnapshot(snap);
            renderChrome(true);
          }
        })
        .catch(() => {});
    } else {
      localOfflineExplosions += 1;
      if (state.snapshot) {
        applyOfflineStatsFallback(state.snapshot);
        sim.syncSnapshot(state.snapshot);
        renderChrome(true);
      }
    }
    showToast("💥 ¡Solicitud cancelada! Computadora explotando en la oficina");
    return;
  }

  if (action === "toggle-summon") {
    state.summonOpen = !state.summonOpen;
    renderChrome(true);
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
            renderChrome(true);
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
      renderChrome(true);
      showToast(`🚪 ¡${agentType} entró por la puerta a ejecutar: ${taskText.slice(0, 32)}!`);
    }
  }
});

root.addEventListener("change", (event) => {
  const target = event.target as HTMLInputElement | HTMLSelectElement | null;
  if (!target) return;

  if (target.id === "watch-all-apps" && "checked" in target) {
    void updatePreferences({ watchAllApps: target.checked });
  } else if (target.id === "hide-paused-automations" && "checked" in target) {
    void updatePreferences({ hidePausedAutomations: target.checked });
  } else if (target.id === "office-skin-select") {
    const skin = target.value as OfficeSkinId;
    sim.setSkin(skin);
    void updatePreferences({ officeSkin: skin });
  } else if (target.id === "weather-location-mode") {
    const mode = target.value as "auto" | "bo" | "custom";
    const cityInput = document.getElementById("weather-custom-city") as HTMLInputElement | null;
    const city = cityInput?.value.trim() || state.snapshot?.preferences.weatherCustomCity || null;
    void updatePreferences({
      weatherLocationMode: mode,
      ...(mode === "custom" ? { weatherCustomCity: city } : {}),
    });
    if (mode === "custom") {
      window.setTimeout(() => {
        (document.getElementById("weather-custom-city") as HTMLInputElement | null)?.focus();
      }, 0);
    } else {
      showToast(mode === "bo" ? "🌤️ Clima fijado en Santa Cruz, BO" : "🌤️ Clima en modo Auto IP");
    }
  } else if (target.id === "seasonal-mode") {
    const seasonalMode = target.value as OfficePreferences["seasonalMode"];
    void updatePreferences({ seasonalMode });
    showToast("🎉 Decoración de temporada actualizada");
  } else if (target.id === "summon-agent-select") {
    state.summonAgentType = target.value;
  } else if (target.id === "summon-new-chat" && "checked" in target) {
    state.summonNewChat = target.checked;
  }
});

root.addEventListener("keydown", (event) => {
  if (event.key !== "Enter") return;
  const target = event.target as HTMLElement | null;
  if (target?.id === "weather-custom-city") {
    event.preventDefault();
    const city = (target as HTMLInputElement).value.trim() || null;
    void updatePreferences({ weatherLocationMode: "custom", weatherCustomCity: city });
    showToast(city ? `🌤️ Clima configurado para ${city}` : "🌤️ Ciudad limpiada");
  } else if (target?.id === "custom-brain-input") {
    event.preventDefault();
    const watchAll = document.getElementById("watch-all-apps") as HTMLInputElement | null;
    void updatePreferences({
      customBrainDir: (target as HTMLInputElement).value.trim() || null,
      watchAllApps: watchAll?.checked ?? true,
    });
    showToast("Configuración de carpetas guardada");
  }
});

window.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  if (state.contextMenu) {
    state.contextMenu = null;
    renderOverlay();
    return;
  }
  if (state.dundiesOpen) {
    state.dundiesOpen = false;
    renderOverlay();
    return;
  }
  if (state.selectedAgentId) {
    closeInspector();
  }
});

window.addEventListener("themechange", () => {
  const prefMode = state.snapshot?.preferences.themeMode ?? localFallbackPrefs.themeMode;
  if (prefMode === "light" || prefMode === "dark") return;
  const rootEl = document.documentElement;
  if (rootEl.classList.contains("dark")) {
    state.isDark = true;
  } else if (rootEl.classList.contains("light")) {
    state.isDark = false;
  }
  syncTheme();
  renderChrome(false);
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
  applyOfflineStatsFallback(state.snapshot);
  syncPreferencesFromSnapshot(state.snapshot);
  sim.syncSnapshot(state.snapshot);
  renderChrome(true);

  app.addEventListener("toolresult", (result) => {
    if (result.structuredContent) {
      const snap = result.structuredContent as unknown as OfficeSnapshot;
      applyOfflineStatsFallback(snap);
      state.snapshot = snap;
      syncPreferencesFromSnapshot(snap);
      sim.syncSnapshot(snap);
      renderChrome(false);
    }
  });

  app.addEventListener("hostcontextchanged", (ctx) => {
    syncTheme(ctx);
    renderChrome(false);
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
  } else if (hasLocalHttpBridge()) {
    void fetchSnapshot();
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
