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
  OfficePetKind,
  OfficePreferences,
  OfficeSkinId,
  OfficeSnapshot,
  OfficeWeatherState,
  SeasonalEventId,
  ZoneId,
} from "../server/types.js";
import {
  buildDemoConversationDetail,
  buildDemoSnapshot,
  createDemoAutomation,
  deleteDemoAutomation,
  toggleDemoAutomation,
} from "../server/demo-simulator.js";
import { QUICK_SUMMON_TEMPLATES, ZONE_METADATA } from "../server/zone-classifier.js";
import { PixelOfficeSimulation } from "./office-sim.js";
import { PARKING_W, type ClickablePropId } from "./pixel-map.js";
import { getAgentPixelPortraitUrl } from "./pixel-sprites.js";
import { renderInspectorDrawer } from "./inspector.js";
import { playOfficeSound, syncAmbientOfficeAudio } from "./sound-fx.js";

const POLL_INTERVAL_MS = 1500;
const SSE_FALLBACK_POLL_MS = 12_000;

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
  automationOpen: boolean;
  dundiesOpen: boolean;
  contextMenu: ContextMenuState | null;
  summonAgentType: string;
  summonNewChat: boolean;
  activityTab: "live" | "daily";
  searchQuery: string;
  sseConnected: boolean;
  actionsMenuOpen: boolean;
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
  autoFollowCamera: false,
  ecoMode: true,
  desktopNotifications: false,
  ambientSound: false,
  officePet: "dog",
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
  automationOpen: false,
  dundiesOpen: false,
  contextMenu: null,
  summonAgentType: "odoo-qa-auditor",
  summonNewChat: false,
  activityTab: "live",
  searchQuery: "",
  sseConnected: false,
  actionsMenuOpen: false,
  toast: null,
};

const app = new App({ name: "Antigravity AI Office", version: "1.5.0" }, {});
const root = document.getElementById("app") as HTMLDivElement;

// Persistent DOM layout slots so the 60 FPS <canvas> never unmounts during snapshot polls!
root.innerHTML = `
  <div id="top-slot" style="display:flex; flex-direction:column; gap:9px;"></div>
  <section id="stage-slot" class="stage-card" style="display:none;">
    <div id="stage-toolbar" class="stage-toolbar"></div>
    <div id="canvas-mount" class="pixel-viewport"></div>
  </section>
  <div id="bottom-slot" style="display:flex; flex-direction:column; gap:9px;"></div>
  <div id="overlay-slot">
    <div id="inspector-slot"></div>
    <div id="dundies-slot"></div>
    <div id="context-menu-slot"></div>
    <div id="toast-slot"></div>
  </div>
`;

const topSlot = document.getElementById("top-slot") as HTMLDivElement;
const stageSlot = document.getElementById("stage-slot") as HTMLElement;
const stageToolbar = document.getElementById("stage-toolbar") as HTMLDivElement;
const canvasMount = document.getElementById("canvas-mount") as HTMLDivElement;
const bottomSlot = document.getElementById("bottom-slot") as HTMLDivElement;
const overlaySlot = document.getElementById("overlay-slot") as HTMLDivElement;
const inspectorSlot = document.getElementById("inspector-slot") as HTMLDivElement;
const dundiesSlot = document.getElementById("dundies-slot") as HTMLDivElement;
const contextMenuSlot = document.getElementById("context-menu-slot") as HTMLDivElement;
const toastSlot = document.getElementById("toast-slot") as HTMLDivElement;

function focusCameraOnWorldPoint(worldX: number, worldY: number): void {
  const autoFollow = state.snapshot?.preferences.autoFollowCamera === true;
  if (!autoFollow || state.snapshot?.preferences.viewMode === "mini") return;
  const cw = sim.canvas.clientWidth || sim.canvas.width;
  const ch = sim.canvas.clientHeight || sim.canvas.height;
  const vw = canvasMount.clientWidth;
  const vh = canvasMount.clientHeight;
  if (cw <= vw && ch <= vh) return;
  const offsetX = sim.isParkingUnlocked() ? PARKING_W : 0;
  const pxX = ((worldX + offsetX) / sim.canvas.width) * cw;
  const pxY = (worldY / sim.canvas.height) * ch;
  const targetLeft = Math.max(0, Math.min(cw - vw, pxX - vw / 2));
  const targetTop = Math.max(0, Math.min(ch - vh, pxY - vh / 2));
  try {
    canvasMount.scrollTo({ left: targetLeft, top: targetTop, behavior: "smooth" });
  } catch {
    canvasMount.scrollLeft = targetLeft;
    canvasMount.scrollTop = targetTop;
  }
}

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
  onCameraFocus: (worldX, worldY) => {
    focusCameraOnWorldPoint(worldX, worldY);
  },
});
canvasMount.appendChild(sim.canvas);

let pollInFlight = false;
let pollTimer: number | null = null;
let eventSource: EventSource | null = null;
let hostContext: ReturnType<App["getHostContext"]> | undefined;
let prefsMutationSeq = 0;
let localOfflineExplosions = 0;
const prevAgentStates = new Map<string, { status: string; awaiting: boolean }>();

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
            const nextRunLabel = auto.automationMeta?.nextRunInLabel;
            const autoId = auto.automationMeta?.id ?? auto.id;
            const status = automationStatusChip(auto);
            const isPaused = Boolean(auto.automationMeta?.paused);
            return `
            <div class="automation-card ${auto.status} ${isPaused ? "paused" : ""} ${state.selectedAgentId === auto.id ? "selected" : ""}" data-action="open-inspector" data-agent-id="${escapeHtml(auto.id)}">
              <div class="automation-card-head">
                <div class="automation-identity">
                  <div class="automation-icon" aria-hidden="true">${icon}</div>
                  <div style="min-width:0;">
                    <div class="agent-name">${escapeHtml(auto.name)}</div>
                    <span class="automation-cron-pill">⏰ ${escapeHtml(scheduleLabel)}${nextRunLabel ? ` · ${escapeHtml(nextRunLabel)}` : ""}</span>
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
                <div class="controls-row" style="gap:4px;">
                  <button class="mini-task-btn" data-action="toggle-automation" data-auto-id="${escapeHtml(autoId)}" data-paused="${isPaused ? "true" : "false"}" title="${isPaused ? "Reactivar automatización" : "Pausar automatización"}">
                    ${isPaused ? "▶" : "⏸"}
                  </button>
                  <button class="mini-task-btn" data-action="delete-automation" data-auto-id="${escapeHtml(autoId)}" data-auto-name="${escapeHtml(auto.name)}" title="Eliminar automatización del Anexo">
                    🗑️
                  </button>
                  <button class="mini-task-btn annex-btn" data-action="sim-task-one" data-agent-id="${escapeHtml(auto.id)}" title="Probar ejecución en el Anexo">
                    ▶ Probar
                  </button>
                </div>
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
  sim.setEcoModeEnabled(prefs.ecoMode !== false);
  sim.setOfficePet(prefs.officePet ?? "dog");
  syncAmbientOfficeAudio(Boolean(prefs.ambientSound && prefs.soundAlerts), snapshot.counts.working > 0);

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
        odooTasksCount: 4,
        ciscoTasksCount: 3,
        creativeTasksCount: 2,
        swarmsCompletedCount: 1,
        subagentsSummonedCount: 2,
        nightOwlCount: 0,
        weeklyByZone: {
          principal: 5,
          odoo: 4,
          cisco: 3,
          creativo: 2,
          automatizaciones: snapshot.automations?.length ?? 2,
        },
        employeeOfTheMonth: {
          deskId: "desk-odoo-qa",
          name: "Browser QA Odoo",
          role: "Browser QA & Auditoría ERP",
          zone: "odoo",
          tasksCompleted: 4,
        },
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
  if (propId === "main_entrance_door") {
    const nextUnlocked = !sim.isParkingUnlocked();
    sim.setParkingUnlocked(nextUnlocked);
    try {
      canvasMount.scrollTo({ left: 0, behavior: "smooth" });
    } catch {
      canvasMount.scrollLeft = 0;
    }
    return;
  }
  if (
    propId === "dundie_shelf" ||
    propId === "explosion_sign" ||
    propId === "dundie_showcase" ||
    propId === "employee_plaque"
  ) {
    state.contextMenu = null;
    state.dundiesOpen = true;
    renderOverlay();
    return;
  }
  if (propId === "whiteboard") {
    showToast("📌 Pizarra viva: post-its sincronizados con alas activas");
  } else if (propId === "wall_extinguisher") {
    showToast("🧯 Extintor: haz 3 clics seguidos para simulacro de evacuación");
  } else if (propId === "plant_boss" || propId === "plant_cisco" || propId === "plant_annex") {
    showToast("🌱 ¡Planta regada! Floreció en la oficina");
  } else if (propId === "copier") {
    showToast("📄 PC LOAD LETTER · Xerox lanzando papel");
  } else if (propId === "tv") {
    showToast("📺 ¡Logo DVD acelerado! Esperando esquina...");
  } else if (propId === "water_cooler") {
    showToast("💧 Charla junto al dispensador de agua");
  }
}

function syncSearchSpotlight(focusCamera = false): void {
  const q = state.searchQuery.trim().toLowerCase();
  if (!q || !state.snapshot) {
    sim.setSearchSpotlight([]);
    return;
  }
  const all = [...state.snapshot.agents, ...(state.snapshot.automations ?? [])];
  const matchedIds: string[] = [];
  for (const a of all) {
    const haystack = [
      a.name,
      a.role,
      a.currentAction,
      a.conversationTitle,
      a.workspaceLabel ?? "",
      a.zone,
    ]
      .join(" ")
      .toLowerCase();
    if (haystack.includes(q)) {
      matchedIds.push(a.id);
    }
  }
  sim.setSearchSpotlight(matchedIds);
  if (focusCamera && matchedIds.length > 0) {
    const pos = sim.getActorWorldPosition(matchedIds[0]);
    if (pos) focusCameraOnWorldPoint(pos.x, pos.y);
  }
}

function evaluateDesktopNotifications(snapshot: OfficeSnapshot): void {
  const isFirstSeed = prevAgentStates.size === 0;
  const enabled = Boolean(snapshot.preferences.desktopNotifications);
  const canNotify =
    !isFirstSeed &&
    enabled &&
    typeof Notification !== "undefined" &&
    Notification.permission === "granted";

  for (const agent of [...snapshot.agents, ...(snapshot.automations ?? [])]) {
    const prev = prevAgentStates.get(agent.id);
    const curAwaiting = Boolean(agent.awaitingConfirmation);
    if (canNotify && prev) {
      if (agent.status === "error" && prev.status !== "error") {
        try {
          new Notification(`⚠️ Alerta en ${agent.name}`, {
            body: agent.errorMessage ?? agent.currentAction,
          });
        } catch {
          // Ignore Notification errors inside restricted webviews
        }
      } else if (curAwaiting && !prev.awaiting && agent.status !== "error" && agent.status !== "canceled") {
        try {
          new Notification(`👀 ${agent.name} espera tu confirmación`, {
            body: agent.currentAction,
          });
        } catch {
          // Ignore
        }
      } else if (prev.status === "working" && agent.status === "idle") {
        try {
          new Notification(`✅ ${agent.name} completó su tarea`, {
            body: agent.conversationTitle || agent.currentAction,
          });
        } catch {
          // Ignore
        }
      }
    }
    prevAgentStates.set(agent.id, { status: agent.status, awaiting: curAwaiting });
  }
}

function applyIncomingSnapshot(nextSnap: OfficeSnapshot, forceTop = false): void {
  applyOfflineStatsFallback(nextSnap);
  evaluateDesktopNotifications(nextSnap);
  state.snapshot = nextSnap;
  syncPreferencesFromSnapshot(nextSnap);
  sim.syncSnapshot(nextSnap);
  syncSearchSpotlight(false);
  renderChrome(forceTop);
}

async function copyDailyStandupReport(): Promise<void> {
  const snap = state.snapshot;
  if (!snap) return;
  const boNow = new Date(Date.now() - 4 * 3600_000).toISOString().slice(0, 10);
  const log = snap.dailyLog ?? [];
  const lines: string[] = [
    `# 📋 Resumen Diario — Antigravity AI Office (${boNow} BO)`,
    `- Racha sin explosiones: **${snap.stats?.daysWithoutExplosion ?? 0} días** (Total explosiones: ${snap.stats?.totalExplosions ?? 0})`,
  ];
  if (snap.stats?.weeklyByZone) {
    const wb = snap.stats.weeklyByZone;
    lines.push(
      `- Carga semanal por ala: Principal ${wb.principal} · Odoo ${wb.odoo} · Cisco ${wb.cisco} · Creativo ${wb.creativo} · Anexo ${wb.automatizaciones}`,
    );
  }
  lines.push("");
  lines.push("## Tareas e instancias recientes");
  if (log.length > 0) {
    for (const item of log.slice(0, 10)) {
      const ws = item.workspaceLabel ? ` [${item.workspaceLabel}]` : "";
      const icon =
        item.outcome === "done"
          ? "✅"
          : item.outcome === "working"
            ? "⚡"
            : item.outcome === "canceled"
              ? "💥"
              : "🚨";
      lines.push(`- ${icon} **${item.agentName}**${ws}: ${item.title || item.actionSummary} — _${item.actionSummary}_`);
    }
  } else {
    for (const ag of snap.agents) {
      const ws = ag.workspaceLabel ? ` [${ag.workspaceLabel}]` : "";
      lines.push(`- **${ag.name}**${ws} (${ag.status}): ${ag.currentAction}`);
    }
  }
  const md = lines.join("\n");
  const copied = await copyTextWithFallback(md);
  showToast(
    copied
      ? "📋 Resumen diario Markdown copiado al portapapeles"
      : "⚠️ No se pudo acceder al portapapeles en este panel",
  );
}

async function submitCreateAutomation(name: string, cron: string, prompt: string): Promise<void> {
  const cleanName = name.trim();
  const cleanCron = cron.trim() || "0 8 * * *";
  const cleanPrompt = prompt.trim() || cleanName;
  if (!cleanName) {
    showToast("Escribe un nombre para la automatización");
    return;
  }

  let nextSnap: OfficeSnapshot | null = null;
  if (state.connectedToHost) {
    try {
      const res = await app.callServerTool({
        name: "app_create_automation",
        arguments: { name: cleanName, cron: cleanCron, prompt: cleanPrompt },
      });
      if (res.structuredContent) {
        nextSnap = res.structuredContent as unknown as OfficeSnapshot;
      }
    } catch {
      showToast("No se pudo crear la automatización en el servidor");
      return;
    }
  } else if (hasLocalHttpBridge()) {
    try {
      if (state.snapshot?.dataMode === "demo") {
        createDemoAutomation({ name: cleanName, cron: cleanCron, prompt: cleanPrompt });
      }
      const res = await fetch("/api/automations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: cleanName, cron: cleanCron, prompt: cleanPrompt }),
      });
      if (res.ok) {
        nextSnap = (await res.json()) as OfficeSnapshot;
      }
    } catch {
      createDemoAutomation({ name: cleanName, cron: cleanCron, prompt: cleanPrompt });
      nextSnap = buildDemoSnapshot(localFallbackPrefs);
    }
  } else {
    createDemoAutomation({ name: cleanName, cron: cleanCron, prompt: cleanPrompt });
    nextSnap = buildDemoSnapshot(localFallbackPrefs);
  }

  state.automationOpen = false;
  if (nextSnap) {
    applyIncomingSnapshot(nextSnap, true);
  } else {
    renderChrome(true);
  }
  showToast(`⏱ Automatización "${cleanName}" creada en el Anexo`);
}

async function submitToggleAutomation(autoId: string, nextPaused: boolean): Promise<void> {
  let nextSnap: OfficeSnapshot | null = null;
  if (state.connectedToHost) {
    try {
      const res = await app.callServerTool({
        name: "app_toggle_automation",
        arguments: { id: autoId, paused: nextPaused },
      });
      if (res.structuredContent) {
        nextSnap = res.structuredContent as unknown as OfficeSnapshot;
      }
    } catch {
      showToast("No se pudo actualizar el estado de la automatización");
      return;
    }
  } else if (hasLocalHttpBridge()) {
    try {
      toggleDemoAutomation(autoId, nextPaused);
      const res = await fetch("/api/automations/toggle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: autoId, paused: nextPaused }),
      });
      if (res.ok) {
        nextSnap = (await res.json()) as OfficeSnapshot;
      }
    } catch {
      toggleDemoAutomation(autoId, nextPaused);
      nextSnap = buildDemoSnapshot(localFallbackPrefs);
    }
  } else {
    toggleDemoAutomation(autoId, nextPaused);
    nextSnap = buildDemoSnapshot(localFallbackPrefs);
  }

  if (nextSnap) {
    applyIncomingSnapshot(nextSnap, true);
    if (state.selectedAgentId) {
      const updated = [...nextSnap.agents, ...(nextSnap.automations ?? [])].find(
        (a) => a.id === state.selectedAgentId || a.automationMeta?.id === autoId,
      );
      if (updated && state.inspectorDetail) {
        state.inspectorDetail = { ...state.inspectorDetail, agent: updated };
        renderOverlay();
      }
    }
  }
  showToast(nextPaused ? "⏸ Automatización pausada" : "▶ Automatización reactivada");
}

async function submitDeleteAutomation(autoId: string, autoName?: string): Promise<void> {
  let nextSnap: OfficeSnapshot | null = null;
  if (state.connectedToHost) {
    try {
      const res = await app.callServerTool({
        name: "app_delete_automation",
        arguments: { id: autoId },
      });
      if (res.structuredContent) {
        nextSnap = res.structuredContent as unknown as OfficeSnapshot;
      }
    } catch {
      showToast("No se pudo eliminar la automatización");
      return;
    }
  } else if (hasLocalHttpBridge()) {
    try {
      deleteDemoAutomation(autoId);
      const res = await fetch("/api/automations/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: autoId }),
      });
      if (res.ok) {
        nextSnap = (await res.json()) as OfficeSnapshot;
      }
    } catch {
      deleteDemoAutomation(autoId);
      nextSnap = buildDemoSnapshot(localFallbackPrefs);
    }
  } else {
    deleteDemoAutomation(autoId);
    nextSnap = buildDemoSnapshot(localFallbackPrefs);
  }

  if (state.selectedAgentId === autoId || state.selectedAgentId === `auto-${autoId}`) {
    state.selectedAgentId = null;
    state.inspectorDetail = null;
    renderOverlay();
  }
  if (nextSnap) {
    applyIncomingSnapshot(nextSnap, true);
  } else {
    renderChrome(true);
  }
  showToast(autoName ? `🗑️ "${autoName}" eliminada del Anexo` : "🗑️ Automatización eliminada");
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
      applyIncomingSnapshot(nextSnap, false);
    } else {
      renderChrome(false);
    }
  } catch {
    if (!state.snapshot) {
      applyIncomingSnapshot(buildDemoSnapshot(localFallbackPrefs), false);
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
    applyIncomingSnapshot(state.snapshot, true);
  }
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

function renderApprovalsBanner(snapshot: OfficeSnapshot): string {
  const waiting = [...snapshot.agents, ...(snapshot.automations ?? [])].filter(
    (a) => a.awaitingConfirmation && a.status !== "error" && a.status !== "canceled",
  );
  if (waiting.length === 0) return "";
  return `
    <div class="approvals-banner" role="region" aria-label="Aprobaciones pendientes">
      <div class="approvals-banner-title">
        <span>✋ ${waiting.length === 1 ? "1 agente espera tu aprobación" : `${waiting.length} agentes esperan tu aprobación`}</span>
      </div>
      <div class="approvals-pill-row">
        ${waiting
          .map(
            (a) => `
            <button class="approval-pill" data-action="focus-approval" data-agent-id="${escapeHtml(a.id)}">
              👀 ${escapeHtml(a.name)} · ${escapeHtml(a.currentAction.slice(0, 32))}
            </button>`,
          )
          .join("")}
      </div>
    </div>
  `;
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

      ${renderApprovalsBanner(snapshot)}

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
                  ${a.workspaceLabel ? `<span class="workspace-pill">📁 ${escapeHtml(a.workspaceLabel)}</span>` : ""}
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
  const emp = stats?.employeeOfTheMonth;
  const weekly = stats?.weeklyByZone;
  const wingOrder: ZoneId[] = ["principal", "odoo", "cisco", "creativo", "automatizaciones"];
  const maxWeekly = weekly ? Math.max(1, ...wingOrder.map((z) => weekly[z] ?? 0)) : 1;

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

        ${
          emp
            ? `<div class="employee-month-banner">
                 <div>
                   <div class="section-label">🌟 Empleado del Mes</div>
                   <div style="font-weight:800; font-size:13px;">${escapeHtml(emp.name)}</div>
                   <div class="brand-sub">${escapeHtml(emp.role)} · ${escapeHtml(ZONE_METADATA[emp.zone]?.name ?? emp.zone)}</div>
                 </div>
                 <div class="streak-value" style="font-size:15px;">🏅 ${emp.tasksCompleted} tareas</div>
               </div>`
            : ""
        }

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

        ${
          weekly
            ? `<div class="info-box">
                 <div class="section-label" style="margin-bottom:6px;">📊 Carga Semanal por Ala (últimos 7 días)</div>
                 <div class="weekly-bars">
                   ${wingOrder
                     .map((z) => {
                       const count = weekly[z] ?? 0;
                       const pct = Math.round((count / maxWeekly) * 100);
                       const meta = ZONE_METADATA[z];
                       return `
                       <div class="weekly-bar-row">
                         <span>${escapeHtml(meta.name)}</span>
                         <div class="weekly-bar-track"><div class="weekly-bar-fill" style="width:${pct}%; background:${meta.accent};"></div></div>
                         <span class="dundie-progress-text" style="text-align:right;">${count}</span>
                       </div>`;
                     })
                     .join("")}
                 </div>
               </div>`
            : ""
        }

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

let lastInspectorHtml = "";
let lastInspectorAgentId: string | null = null;
let lastDundiesHtml = "";
let lastContextMenuHtml = "";
let lastToastHtml = "";
let lastBottomHtml = "";

function patchScrollableOverlay(
  slot: HTMLElement,
  html: string,
  selector: string,
  preserveInPlace: boolean,
): void {
  const existing = preserveInPlace ? slot.querySelector<HTMLElement>(selector) : null;
  if (existing && html) {
    const tpl = document.createElement("template");
    tpl.innerHTML = html;
    const incoming = tpl.content.querySelector<HTMLElement>(selector);
    if (
      incoming &&
      existing.hasAttribute("data-stop-propagation") === incoming.hasAttribute("data-stop-propagation")
    ) {
      const prevScrollTop = existing.scrollTop;
      const ariaLabel = incoming.getAttribute("aria-label");
      if (ariaLabel !== null) existing.setAttribute("aria-label", ariaLabel);
      existing.innerHTML = incoming.innerHTML;
      existing.scrollTop = prevScrollTop;
      return;
    }
  }
  slot.innerHTML = html;
}

function renderOverlay(): void {
  const inspectorHtml =
    state.selectedAgentId !== null
      ? renderInspectorDrawer({
          detail: state.inspectorDetail,
          loading: state.inspectorLoading,
          canAttachContext: state.canAttachContext,
          coffeeNeed: sim.getActorCoffeeNeed(state.selectedAgentId),
        })
      : "";

  if (inspectorHtml !== lastInspectorHtml) {
    const sameAgentOpen = state.selectedAgentId !== null && state.selectedAgentId === lastInspectorAgentId;
    patchScrollableOverlay(inspectorSlot, inspectorHtml, ".inspector-drawer", sameAgentOpen);
    lastInspectorHtml = inspectorHtml;
  }
  lastInspectorAgentId = state.selectedAgentId;

  const dundiesHtml = renderDundiesModalHtml();
  if (dundiesHtml !== lastDundiesHtml) {
    patchScrollableOverlay(dundiesSlot, dundiesHtml, ".dundies-modal", state.dundiesOpen);
    lastDundiesHtml = dundiesHtml;
  }

  const contextMenuHtml = renderContextMenuHtml();
  if (contextMenuHtml !== lastContextMenuHtml) {
    contextMenuSlot.innerHTML = contextMenuHtml;
    lastContextMenuHtml = contextMenuHtml;
  }

  const toastHtml = state.toast
    ? `<div style="position:fixed; bottom:12px; left:50%; transform:translateX(-50%); background:var(--ao-text); color:var(--ao-bg); padding:6px 13px; border-radius:999px; font-size:11.5px; font-weight:700; z-index:60; box-shadow:0 6px 20px rgba(0,0,0,0.3);">${escapeHtml(state.toast)}</div>`
    : "";
  if (toastHtml !== lastToastHtml) {
    toastSlot.innerHTML = toastHtml;
    lastToastHtml = toastHtml;
  }
}

function renderChrome(forceTopRender = true): void {
  const snapshot = state.snapshot;
  if (!snapshot) {
    topSlot.innerHTML = `<div class="mini-bar"><div class="brand-title">Cargando Dunder Mifflin AI Office…</div></div>`;
    stageSlot.style.display = "none";
    bottomSlot.innerHTML = "";
    lastBottomHtml = "";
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
    lastBottomHtml = "";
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
      (activeEl.tagName === "INPUT" || activeEl.tagName === "SELECT" || activeEl.tagName === "TEXTAREA"),
  );
  const petKind: OfficePetKind = preferences.officePet ?? "dog";
  const autoFollow = preferences.autoFollowCamera === true;
  const ecoEnabled = preferences.ecoMode !== false;
  const ambientEnabled = Boolean(preferences.ambientSound);
  const notifEnabled = Boolean(preferences.desktopNotifications);
  const pluginHealth = snapshot.pluginHealth;

  if (forceTopRender || !editingTopControl || topSlot.children.length === 0) {
    const prevZoneScrollLeft = topSlot.querySelector(".zone-strip")?.scrollLeft ?? 0;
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
          <button class="btn dundie-btn ${unlockedCount > 0 ? "has-unlocked" : ""}" data-action="toggle-dundies" title="Ver Trofeos Dundie, Empleado del Mes y Carga Semanal">
            🏆 ${unlockedCount}/${totalDundies}
          </button>
          <button class="btn" data-action="toggle-theme" title="Alternar tema claro/oscuro">
            ${state.isDark ? "☀ Claro" : "☾ Oscuro"}
          </button>
          <button class="btn" data-action="toggle-settings" title="Carpetas, Eco Mode, Mascota, Salud y Clima">
            ⚙ Carpetas
          </button>
          <button class="btn" data-action="set-view" data-view="mini" title="Cambiar a barra compacta (pausa el mapa 2D para ahorrar GPU y espacio al programar)">
            Mini-Widget ⤡
          </button>
        </div>
      </header>

      ${renderApprovalsBanner(snapshot)}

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

               <div class="settings-divider">
                 <div class="section-label">Rendimiento, Sonido Ambiente, Alertas &amp; Mascota</div>
                 <div class="settings-row">
                   <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
                     <input type="checkbox" id="eco-mode-toggle" ${ecoEnabled ? "checked" : ""} />
                     🌱 Modo Eco inteligente (baja a 15 FPS tras 90s de calma sin actividad)
                   </label>
                 </div>
                 <div class="settings-row">
                   <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
                     <input type="checkbox" id="ambient-sound-toggle" ${ambientEnabled ? "checked" : ""} />
                     🎵 Audio ambiente lo-fi suave mientras hay agentes trabajando (requiere 🔊 Sonido)
                   </label>
                 </div>
                 <div class="settings-row">
                   <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
                     <input type="checkbox" id="desktop-notif-toggle" ${notifEnabled ? "checked" : ""} />
                     🔔 Notificaciones de escritorio al finalizar tareas, alertas o aprobaciones
                   </label>
                 </div>
                 <div class="settings-row">
                   <span class="brand-sub" style="font-weight:700;">🐾 Mascota de la oficina:</span>
                   <select id="office-pet-select" class="settings-select" aria-label="Mascota de oficina">
                     <option value="dog" ${petKind === "dog" ? "selected" : ""}>🐶 Perrito guardián</option>
                     <option value="cat" ${petKind === "cat" ? "selected" : ""}>🐱 Gatito de oficina</option>
                     <option value="none" ${petKind === "none" ? "selected" : ""}>🚫 Sin mascota</option>
                   </select>
                 </div>
               </div>

               ${
                 pluginHealth
                   ? `<div class="settings-divider">
                        <div class="section-label">🩺 Salud del Plugin (v${escapeHtml(pluginHealth.version)})</div>
                        <div class="plugin-health-card">
                          <div class="plugin-health-grid">
                            <span>Hooks: <strong>${pluginHealth.hooksFileExists ? "✓ Instalados" : "○ No detectados"}</strong></span>
                            <span>Transporte: <strong>${state.sseConnected ? "⚡ Push SSE" : pluginHealth.sseSupported ? "🔄 Polling / SSE" : "🔄 Polling local"}</strong></span>
                            <span>Sesiones Hook: <strong>${pluginHealth.activeHookSessions}</strong></span>
                            <span>Transcripts: <strong>${pluginHealth.transcriptsCount}</strong></span>
                            <span>Agentes .md: <strong>${pluginHealth.customAgentsCount}</strong></span>
                            <span>Canvas FPS: <strong>${sim.isEcoThrottled() ? "🌱 15 FPS (Eco)" : "⚡ 60 FPS"}</strong></span>
                          </div>
                        </div>
                      </div>`
                   : ""
               }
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
                 Elige una plantilla rápida o personaliza la orden para hacer entrar a tu agente caminando por la puerta principal.
               </div>
               <div class="template-chips-row">
                 ${QUICK_SUMMON_TEMPLATES.map(
                   (tpl) => `
                   <button class="template-chip" data-action="apply-summon-template" data-tpl-id="${escapeHtml(tpl.id)}">
                     ${escapeHtml(tpl.icon)} ${escapeHtml(tpl.label)}
                   </button>`,
                 ).join("")}
               </div>
               <div class="settings-row">
                 <select id="summon-agent-select" class="text-input" style="flex:0 1 240px;">
                   <option value="odoo-qa-auditor" ${state.summonAgentType === "odoo-qa-auditor" ? "selected" : ""}>Ala Odoo · odoo-qa-auditor (QA &amp; Auditoría)</option>
                   <option value="odoo-finanzas" ${state.summonAgentType === "odoo-finanzas" ? "selected" : ""}>Ala Odoo · odoo-finanzas (Finanzas &amp; Contabilidad)</option>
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

      ${
        state.automationOpen
          ? `<section class="settings-panel" aria-label="Crear automatización programada en el Anexo">
               <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
                 <div class="section-label">⏱ Nueva Automatización en el Anexo</div>
                 <button class="btn" data-action="toggle-automation-form">✕</button>
               </div>
               <div class="automation-form-grid">
                 <input type="text" id="auto-name-input" class="text-input" placeholder="Nombre (ej: Resumen Diario Correos)" />
                 <div class="controls-row">
                   <select id="auto-cron-preset" class="settings-select" style="min-width:130px;" aria-label="Horario rápido">
                     <option value="0 8 * * *">Diario 08:00 AM</option>
                     <option value="*/30 * * * *">Cada 30 minutos</option>
                     <option value="0 9 * * 1-5">Lun-Vie 09:00 AM</option>
                     <option value="0 18 * * 5">Viernes 18:00 PM</option>
                   </select>
                   <input type="text" id="auto-cron-input" class="text-input" value="0 8 * * *" style="max-width:120px; font-family:var(--ao-mono);" aria-label="Expresión cron" />
                 </div>
               </div>
               <input type="text" id="auto-prompt-input" class="text-input" placeholder="Qué debe hacer (ej: Resumir correos importantes y pendientes de Odoo cada mañana)" />
               <div class="settings-row" style="justify-content:flex-end;">
                 <button class="btn primary" data-action="submit-create-automation">
                   ✅ Crear en Anexo
                 </button>
               </div>
             </section>`
          : ""
      }

      <div class="director-bar">
        <div class="controls-row">
          <button class="btn primary" data-action="toggle-summon" title="Convocar un subagente real o temporal a la oficina">
            ➕ Convocar
          </button>
          <button class="btn" data-action="toggle-automation-form" title="Crear automatización programada en el Anexo">
            ⏱ + Autom.
          </button>
          <button class="btn ${state.actionsMenuOpen ? "active-sound" : ""}" data-action="toggle-actions-menu" title="Mostrar u ocultar controles de simulación y cámara">
            ⚙️ Acciones ${state.actionsMenuOpen ? "▴" : "▾"}
          </button>
          <label class="office-search-wrap" title="Buscar agente, carpeta o tarea (Ctrl+K)">
            <span>🔎</span>
            <input id="office-search-input" class="office-search-input" type="search"
              placeholder="Buscar (Ctrl+K)" value="${escapeHtml(state.searchQuery)}" />
          </label>
        </div>
        ${
          state.actionsMenuOpen
            ? `<div class="controls-row" style="padding-top:6px; border-top:1px dashed var(--ao-border);">
                <button class="btn" data-action="sim-task-all" title="Asigna tarea y míralos caminar desde la cafetería a sus escritorios">
                  ⚡ Tarea
                </button>
                <button class="btn" data-action="sim-coffee" title="Todos caminan a la cafetera, dispensador de agua o máquinas expendedoras">
                  ☕ Café
                </button>
                <button class="btn" data-action="sim-meeting" title="¡Sala de juntas en 5 minutos! Todos caminan a la sala de conferencias">
                  📣 Junta
                </button>
                <button class="btn" data-action="trigger-delivery" title="Pedir Salteñas al Break Room (o automáticamente a las 10:00 AM BO)">
                  🥟 Salteñas
                </button>
                <button class="btn" data-action="sim-alert" title="Simular error crítico con reacción de alerta">
                  🚨 Alerta
                </button>
                <button class="btn" data-action="sim-cancel" title="Simular cancelación de solicitud (¡computadora explota!)">
                  💥 Cancelar
                </button>
                <button class="btn ${autoFollow ? "active-sound" : ""}" data-action="toggle-follow" title="Auto-enfocar la cámara cuando un agente trabaja, falla o pide aprobación">
                  🎯 ${autoFollow ? "Seguir ON" : "Seguir OFF"}
                </button>
                <button class="btn" data-action="toggle-zoom" title="Acercar píxeles 1.5x">
                  🔍 ${state.zoomed ? "1x" : "1.5x"}
                </button>
              </div>`
            : ""
        }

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
    const nextZoneStrip = topSlot.querySelector(".zone-strip") as HTMLElement | null;
    if (nextZoneStrip && prevZoneScrollLeft > 0) {
      nextZoneStrip.scrollLeft = prevZoneScrollLeft;
    }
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

  const dailyLog = snapshot.dailyLog ?? [];
  const qLower = state.searchQuery.trim().toLowerCase();

  const nextBottomHtml = `
    ${
      showRoster
        ? `<section class="roster-grid" aria-label="Personal en la oficina">
            ${visibleAgents
              .map((a: OfficeAgent) => {
                const avatarUrl = getAgentPixelPortraitUrl(a.deskId, a.characterStyle);
                const onLunch = sim.isAgentOnLunch(a.id);
                const isSearchMatch =
                  Boolean(qLower) &&
                  [a.name, a.role, a.currentAction, a.conversationTitle, a.workspaceLabel ?? "", a.zone]
                    .join(" ")
                    .toLowerCase()
                    .includes(qLower);
                return `
                <div class="agent-card ${a.status} ${state.selectedAgentId === a.id || isSearchMatch ? "selected" : ""}" data-agent-id="${escapeHtml(a.id)}">
                  <div class="agent-card-head">
                    <div class="agent-identity" data-action="open-inspector" data-agent-id="${escapeHtml(a.id)}">
                      <img src="${avatarUrl}" alt="${escapeHtml(a.name)}" class="pixel-portrait" />
                      <div style="min-width:0;">
                        <div class="agent-name">${escapeHtml(a.name)}</div>
                        <div class="agent-role">${escapeHtml(a.role)}</div>
                        ${a.workspaceLabel ? `<span class="workspace-pill" style="margin-top:2px;">📁 ${escapeHtml(a.workspaceLabel)}</span>` : ""}
                      </div>
                    </div>
                    <div style="display:flex; flex-direction:column; align-items:flex-end; gap:3px;">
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
                      ${
                        a.isStalled && a.status === "working"
                          ? `<span class="stat-chip stalled-badge" style="padding:1px 6px; font-size:10px;">⏳ ${a.stalledSeconds ?? 135}s</span>`
                          : ""
                      }
                    </div>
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

    <section class="ticker-card" aria-label="Bitácora de actividad en Scranton">
      <div class="activity-header-row" style="margin-bottom:6px;">
        <div class="activity-tabs" role="tablist" aria-label="Vista de bitácora">
          <button class="activity-tab ${state.activityTab === "live" ? "active" : ""}" role="tab" aria-selected="${state.activityTab === "live"}" data-action="set-activity-tab" data-tab="live">
            📡 En Vivo (${recentEvents.length})
          </button>
          <button class="activity-tab ${state.activityTab === "daily" ? "active" : ""}" role="tab" aria-selected="${state.activityTab === "daily"}" data-action="set-activity-tab" data-tab="daily">
            📒 Bitácora del Día (${dailyLog.length})
          </button>
        </div>
        <button class="btn" data-action="copy-daily-standup" title="Copiar resumen diario en formato Markdown">
          📋 Copiar Resumen
        </button>
      </div>

      ${
        state.activityTab === "daily"
          ? `<div class="ticker-list">
               ${
                 dailyLog.length === 0
                   ? `<div class="brand-sub">Aún no hay tareas completadas registradas en la sesión de hoy.</div>`
                   : dailyLog
                       .slice(0, 8)
                       .map((item) => {
                         const icon =
                           item.outcome === "done"
                             ? "✅"
                             : item.outcome === "working"
                               ? "⚡"
                               : item.outcome === "canceled"
                                 ? "💥"
                                 : "🚨";
                         return `
                         <div class="daily-log-row">
                           <div style="min-width:0;">
                             <strong>${icon} ${escapeHtml(item.agentName)}</strong>
                             ${item.workspaceLabel ? `<span class="workspace-pill" style="margin-left:4px;">📁 ${escapeHtml(item.workspaceLabel)}</span>` : ""}
                             <span class="ticker-msg" style="margin-left:6px;">${escapeHtml(item.title || item.actionSummary)}</span>
                           </div>
                           <span class="ticker-time" style="flex-shrink:0;">${formatClock(item.timestamp)}</span>
                         </div>`;
                       })
                       .join("")
               }
             </div>`
          : `<div class="ticker-list">
               ${
                 recentEvents.length === 0
                   ? `<div class="brand-sub">Sin eventos recientes todavía.</div>`
                   : recentEvents
                       .slice(0, 5)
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
                       .join("")
               }
             </div>`
      }
    </section>
  `;

  if (nextBottomHtml !== lastBottomHtml) {
    bottomSlot.innerHTML = nextBottomHtml;
    lastBottomHtml = nextBottomHtml;
  }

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

  if (action === "focus-approval") {
    const id = actionEl.dataset.agentId;
    if (id) {
      const pos = sim.getActorWorldPosition(id);
      if (pos) focusCameraOnWorldPoint(pos.x, pos.y);
      void openInspector(id);
    }
    return;
  }
  if (action === "toggle-follow") {
    const cur = state.snapshot?.preferences.autoFollowCamera === true;
    const next = !cur;
    void updatePreferences({ autoFollowCamera: next });
    showToast(next ? "🎯 Seguimiento automático de cámara ON" : "🎯 Seguimiento automático pausado");
    return;
  }
  if (action === "trigger-delivery") {
    sim.triggerDelivery("saltenas");
    showToast("🥟 ¡Delivery de Salteñas en camino al Break Room!");
    return;
  }
  if (action === "toggle-actions-menu") {
    state.actionsMenuOpen = !state.actionsMenuOpen;
    renderChrome(true);
    return;
  }
  if (action === "toggle-automation-form") {
    state.automationOpen = !state.automationOpen;
    if (state.automationOpen) state.summonOpen = false;
    renderChrome(true);
    return;
  }
  if (action === "submit-create-automation") {
    const nameEl = document.getElementById("auto-name-input") as HTMLInputElement | null;
    const cronEl = document.getElementById("auto-cron-input") as HTMLInputElement | null;
    const promptEl = document.getElementById("auto-prompt-input") as HTMLInputElement | null;
    void submitCreateAutomation(
      nameEl?.value ?? "",
      cronEl?.value ?? "0 8 * * *",
      promptEl?.value ?? "",
    );
    return;
  }
  if (action === "toggle-automation") {
    event.stopPropagation();
    const autoId = actionEl.dataset.autoId;
    const wasPaused = actionEl.dataset.paused === "true";
    if (autoId) {
      void submitToggleAutomation(autoId, !wasPaused);
    }
    return;
  }
  if (action === "delete-automation") {
    event.stopPropagation();
    const autoId = actionEl.dataset.autoId;
    const autoName = actionEl.dataset.autoName;
    if (autoId) {
      void submitDeleteAutomation(autoId, autoName);
    }
    return;
  }
  if (action === "apply-summon-template") {
    const tplId = actionEl.dataset.tplId;
    const tpl = QUICK_SUMMON_TEMPLATES.find((t) => t.id === tplId);
    if (tpl) {
      state.summonAgentType = tpl.agentType;
      const sel = document.getElementById("summon-agent-select") as HTMLSelectElement | null;
      const inp = document.getElementById("summon-task-input") as HTMLInputElement | null;
      if (sel) sel.value = tpl.agentType;
      if (inp) {
        inp.value = tpl.prompt;
        inp.focus();
      }
      showToast(`${tpl.icon} Plantilla aplicada: ${tpl.label}`);
    }
    return;
  }
  if (action === "set-activity-tab") {
    const tab = actionEl.dataset.tab === "daily" ? "daily" : "live";
    state.activityTab = tab;
    renderChrome(false);
    return;
  }
  if (action === "copy-daily-standup") {
    void copyDailyStandupReport();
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

root.addEventListener("input", (event) => {
  const target = event.target as HTMLInputElement | null;
  if (!target) return;
  if (target.id === "office-search-input") {
    state.searchQuery = target.value;
    syncSearchSpotlight(true);
    renderChrome(false);
  }
});

root.addEventListener("change", (event) => {
  const target = event.target as HTMLInputElement | HTMLSelectElement | null;
  if (!target) return;

  if (target.id === "watch-all-apps" && "checked" in target) {
    void updatePreferences({ watchAllApps: target.checked });
  } else if (target.id === "hide-paused-automations" && "checked" in target) {
    void updatePreferences({ hidePausedAutomations: target.checked });
  } else if (target.id === "eco-mode-toggle" && "checked" in target) {
    const enabled = target.checked;
    sim.setEcoModeEnabled(enabled);
    void updatePreferences({ ecoMode: enabled });
    showToast(enabled ? "🌱 Modo Eco activado (15 FPS en reposo)" : "⚡ Modo 60 FPS continuos");
  } else if (target.id === "ambient-sound-toggle" && "checked" in target) {
    const enabled = target.checked;
    void updatePreferences({
      ambientSound: enabled,
      ...(enabled ? { soundAlerts: true } : {}),
    });
    showToast(enabled ? "🎵 Ambiente lo-fi activado al trabajar" : "🔇 Ambiente lo-fi desactivado");
  } else if (target.id === "desktop-notif-toggle" && "checked" in target) {
    const enabled = target.checked;
    if (enabled && typeof Notification !== "undefined" && Notification.permission === "default") {
      void Notification.requestPermission().then((perm) => {
        if (perm === "granted") {
          showToast("🔔 Notificaciones nativas habilitadas");
        } else {
          showToast("⚠️ Permiso de notificaciones denegado en navegador");
        }
      });
    }
    void updatePreferences({ desktopNotifications: enabled });
  } else if (target.id === "office-pet-select") {
    const pet = target.value as OfficePetKind;
    sim.setOfficePet(pet);
    void updatePreferences({ officePet: pet });
    showToast(pet === "dog" ? "🐶 ¡Perrito adoptado en la oficina!" : pet === "cat" ? "🐱 ¡Gatito adoptado en la oficina!" : "Mascota retirada");
  } else if (target.id === "auto-cron-preset") {
    const cronInput = document.getElementById("auto-cron-input") as HTMLInputElement | null;
    if (cronInput) cronInput.value = target.value;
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
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    const searchEl = document.getElementById("office-search-input") as HTMLInputElement | null;
    if (searchEl) {
      searchEl.focus();
      searchEl.select();
    } else if (state.snapshot?.preferences.viewMode === "mini") {
      void updatePreferences({ viewMode: "expanded" }).then(() => {
        window.setTimeout(() => {
          (document.getElementById("office-search-input") as HTMLInputElement | null)?.focus();
        }, 40);
      });
    }
    return;
  }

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

function restartPollLoop(): void {
  if (pollTimer !== null) {
    window.clearInterval(pollTimer);
    pollTimer = null;
  }
  const interval = state.sseConnected ? SSE_FALLBACK_POLL_MS : POLL_INTERVAL_MS;
  pollTimer = window.setInterval(() => {
    if (document.hidden) return;
    void fetchSnapshot();
  }, interval);
}

function connectSseIfAvailable(): void {
  if (!hasLocalHttpBridge() || typeof EventSource === "undefined" || eventSource) return;
  try {
    const es = new EventSource("/api/events");
    eventSource = es;
    es.addEventListener("open", () => {
      if (!state.sseConnected) {
        state.sseConnected = true;
        restartPollLoop();
      }
    });
    es.addEventListener("snapshot", (ev: MessageEvent) => {
      try {
        const snap = JSON.parse(ev.data) as OfficeSnapshot;
        if (!state.sseConnected) {
          state.sseConnected = true;
          restartPollLoop();
        }
        applyIncomingSnapshot(snap, false);
      } catch {
        // Ignore malformed SSE event payload
      }
    });
    es.addEventListener("error", () => {
      if (state.sseConnected) {
        state.sseConnected = false;
        restartPollLoop();
      }
    });
  } catch {
    state.sseConnected = false;
  }
}

async function bootstrap(): Promise<void> {
  if (document.documentElement.classList.contains("dark")) {
    state.isDark = true;
  } else if (document.documentElement.classList.contains("light")) {
    state.isDark = false;
  }
  syncTheme();

  // Render immediately at 0ms so standalone preview & side-panel mount with zero blank delay!
  applyIncomingSnapshot(buildDemoSnapshot(localFallbackPrefs), true);

  app.addEventListener("toolresult", (result) => {
    if (result.structuredContent) {
      applyIncomingSnapshot(result.structuredContent as unknown as OfficeSnapshot, false);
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
    connectSseIfAvailable();
    void fetchSnapshot();
  }

  restartPollLoop();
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
  if (eventSource) {
    eventSource.close();
    eventSource = null;
  }
});

void bootstrap();
