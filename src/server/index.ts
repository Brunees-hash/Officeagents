import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  registerAppResource,
  registerAppTool,
  RESOURCE_MIME_TYPE,
} from "@modelcontextprotocol/ext-apps/server";
import { z } from "zod";
import { BrainWatcher } from "./brain-watcher.js";
import { buildDemoConversationDetail, buildDemoSnapshot } from "./demo-simulator.js";
import { EnvironmentService } from "./environment-service.js";
import type { OfficePreferences, OfficeSnapshot } from "./types.js";

const OFFICE_RESOURCE_URI = "ui://ai-office/office.html";

const SEASONAL_MODE_VALUES = [
  "auto",
  "preview_decorators",
  "none",
  "carnaval_bo",
  "dia_trabajo",
  "ano_nuevo_andino",
  "patria_bo_6ago",
  "santa_cruz_24sep",
  "halloween",
  "navidad",
  "ano_nuevo",
] as const;

const WEATHER_OVERRIDE_VALUES = [
  "auto",
  "clear",
  "partly_cloudy",
  "cloudy",
  "windy",
  "drizzle",
  "rain",
  "storm",
  "hail",
  "fog",
  "snow",
  "rainbow",
  "heatwave",
  "apocalypse",
  "tornado",
  "meteor_shower",
  "ice_age",
  "eclipse",
  "snow_fog",
] as const;

const DEFAULT_PREFERENCES: OfficePreferences = {
  viewMode: "expanded",
  dataMode: "live",
  watchAllApps: true,
  customBrainDir: null,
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
  userBirthdayMMDD: null,
};

function resolveDataDir(): string {
  const args = process.argv.slice(2);
  const idx = args.indexOf("--data-dir");
  if (idx !== -1 && args[idx + 1]) {
    return args[idx + 1];
  }
  if (process.env.PLUGIN_DATA) {
    return process.env.PLUGIN_DATA;
  }
  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  return path.resolve(currentDir, "..", ".plugin-data");
}

function loadPreferences(dataDir: string): OfficePreferences {
  const prefsPath = path.join(dataDir, "preferences.json");
  try {
    if (fs.existsSync(prefsPath)) {
      const raw = JSON.parse(fs.readFileSync(prefsPath, "utf8")) as Partial<OfficePreferences>;
      return { ...DEFAULT_PREFERENCES, ...raw };
    }
  } catch {
    // Fallback to defaults if preferences file is corrupted
  }
  return { ...DEFAULT_PREFERENCES };
}

function savePreferences(dataDir: string, prefs: OfficePreferences): void {
  try {
    fs.mkdirSync(dataDir, { recursive: true });
    const prefsPath = path.join(dataDir, "preferences.json");
    fs.writeFileSync(prefsPath, JSON.stringify(prefs, null, 2), "utf8");
  } catch {
    // Non-fatal in read-only environments
  }
}

function loadBundledHtml(): string {
  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    path.resolve(currentDir, "office.html"),
    path.resolve(currentDir, "..", "dist", "office.html"),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return fs.readFileSync(candidate, "utf8");
    }
  }
  return `<!doctype html><html><body><p>AI Office UI bundle missing. Run <code>npm run build</code>.</p></body></html>`;
}

function formatPlainTextSummary(snapshot: OfficeSnapshot): string {
  const modeLabel = snapshot.dataMode === "demo" ? "Modo Demo" : "En Vivo";
  const lines = [
    `Antigravity AI Office (${modeLabel}) — ${snapshot.counts.working} trabajando, ${snapshot.counts.idle} en espera/café, ${snapshot.counts.error} con alerta.`,
    "",
  ];
  for (const z of snapshot.zones) {
    lines.push(`• ${z.name}: ${z.working} activos / ${z.idle} idle / ${z.error} errores`);
  }
  const activeAgents = snapshot.agents.filter((a) => a.status !== "idle");
  if (activeAgents.length > 0) {
    lines.push("", "Actividad actual:");
    for (const a of activeAgents.slice(0, 8)) {
      lines.push(`  - [${a.status.toUpperCase()}] ${a.name}: ${a.currentAction} (${a.conversationTitle})`);
    }
  }
  return lines.join("\n");
}

async function main(): Promise<void> {
  const dataDir = resolveDataDir();
  let preferences = loadPreferences(dataDir);
  const watcher = new BrainWatcher(dataDir);
  const envService = new EnvironmentService(dataDir);

  function getSnapshot(): OfficeSnapshot {
    let snap: OfficeSnapshot;
    if (preferences.dataMode === "demo") {
      const liveCheck = watcher.scanLiveTranscripts(preferences);
      const demo = buildDemoSnapshot(preferences);
      demo.liveAvailable = liveCheck.transcripts.length > 0 || liveCheck.brainDirs.some((d) => d.exists);
      demo.brainDirs = liveCheck.brainDirs;
      snap = demo;
    } else {
      // If no brain directories exist at all yet, still return live snapshot (with clear empty-dir status)
      snap = watcher.buildLiveSnapshot(preferences);
      const persisted = envService.mergeAndPersistActivity(snap.recentEvents, snap.dailyLog ?? []);
      snap.recentEvents = persisted.recentEvents;
      snap.dailyLog = persisted.dailyLog;
    }
    snap.weather = envService.getWeatherState(preferences);
    snap.seasonal = envService.getSeasonalState(preferences);
    snap.stats = envService.syncSnapshotStats(snap);
    return snap;
  }

  const server = new McpServer({
    name: "antigravity-ai-office",
    version: "1.5.0",
  });

  // 1. Register single-file HTML MCP App resource (ui://ai-office/office.html)
  registerAppResource(
    server,
    "Antigravity AI Office",
    OFFICE_RESOURCE_URI,
    {
      description: "Real-time 2D isometric The Office panel for live Antigravity agents and subagents.",
      mimeType: RESOURCE_MIME_TYPE,
      _meta: {
        ui: {
          prefersBorder: false,
        },
      },
    },
    async () => ({
      contents: [
        {
          uri: OFFICE_RESOURCE_URI,
          mimeType: RESOURCE_MIME_TYPE,
          text: loadBundledHtml(),
        },
      ],
    }),
  );

  // 2. Primary model-callable & host-launchable tool (Side Panel + Full-Page Global view)
  registerAppTool(
    server,
    "open_ai_office",
    {
      title: "Antigravity AI Office",
      description:
        "Opens the live 2D isometric Antigravity AI Office monitor in the side panel or full page, watching local brain transcript.jsonl logs for active agents, tools, and subagents.",
      inputSchema: {
        view: z.enum(["mini", "expanded"]).optional().describe("Initial panel layout: compact mini-widget or full 2D isometric office."),
        mode: z.enum(["live", "demo"]).optional().describe("Use 'live' to monitor local transcript.jsonl files or 'demo' to preview the live simulator."),
        brainDir: z.string().optional().describe("Optional custom path to Antigravity brain directory."),
      },
      _meta: {
        ui: {
          resourceUri: OFFICE_RESOURCE_URI,
        },
        "com.google.antigravity/ui": {
          entrypoints: [
            { type: "aux_pane", title: "AI Office" },
            { type: "global", title: "AI Office" },
          ],
        },
      },
    },
    async (args) => {
      let changed = false;
      if (args.view && args.view !== preferences.viewMode) {
        preferences = { ...preferences, viewMode: args.view };
        changed = true;
      }
      if (args.mode && args.mode !== preferences.dataMode) {
        preferences = { ...preferences, dataMode: args.mode };
        changed = true;
      }
      if (typeof args.brainDir === "string") {
        preferences = { ...preferences, customBrainDir: args.brainDir.trim() || null };
        changed = true;
      }
      if (changed) {
        savePreferences(dataDir, preferences);
      }

      const snapshot = getSnapshot();
      return {
        content: [{ type: "text", text: formatPlainTextSummary(snapshot) }],
        structuredContent: snapshot as unknown as Record<string, unknown>,
      };
    },
  );

  // 3. App-only helper: poll live snapshot without starting LLM turns
  registerAppTool(
    server,
    "app_get_office_snapshot",
    {
      title: "Get Office Snapshot",
      description: "Returns the latest live snapshot of all office wings, agents, and events.",
      inputSchema: {},
      _meta: {
        ui: {
          visibility: ["app"],
        },
      },
    },
    async () => {
      const snapshot = getSnapshot();
      return {
        content: [{ type: "text", text: formatPlainTextSummary(snapshot) }],
        structuredContent: snapshot as unknown as Record<string, unknown>,
      };
    },
  );

  // 4. App-only helper: fetch detailed timeline when clicking an agent desk/character
  registerAppTool(
    server,
    "app_get_conversation_detail",
    {
      title: "Get Agent Conversation Detail",
      description: "Returns parsed transcript summary, recent steps, and subagent tree for a clicked agent.",
      inputSchema: {
        agentId: z.string().describe("Agent ID, desk ID, or conversation UUID."),
      },
      _meta: {
        ui: {
          visibility: ["app"],
        },
      },
    },
    async (args) => {
      const detail =
        preferences.dataMode === "demo"
          ? buildDemoConversationDetail(args.agentId, preferences)
          : watcher.getConversationDetail(args.agentId, preferences);

      if (!detail) {
        return {
          content: [{ type: "text", text: `Agente no encontrado: ${args.agentId}` }],
          structuredContent: { found: false, agentId: args.agentId },
        };
      }

      return {
        content: [
          {
            type: "text",
            text: `${detail.agent.name} (${detail.agent.status}) — ${detail.agent.conversationTitle}: ${detail.agent.summary}`,
          },
        ],
        structuredContent: { found: true, ...detail } as unknown as Record<string, unknown>,
      };
    },
  );

  // 5. App-only helper: eagerly persist UI preferences to PLUGIN_DATA
  registerAppTool(
    server,
    "app_set_preferences",
    {
      title: "Update Office Preferences",
      description:
        "Persists view mode, data source, skin, theme, weather, seasonal, camera follow, eco mode, pet, and ambient audio settings.",
      inputSchema: {
        viewMode: z.enum(["mini", "expanded"]).optional(),
        dataMode: z.enum(["live", "demo"]).optional(),
        watchAllApps: z.boolean().optional(),
        customBrainDir: z.string().nullable().optional(),
        activeZoneFilter: z.enum(["all", "principal", "odoo", "cisco", "creativo", "automatizaciones"]).optional(),
        hidePausedAutomations: z.boolean().optional(),
        soundAlerts: z.boolean().optional(),
        zoomed: z.boolean().optional(),
        themeMode: z.enum(["auto", "light", "dark"]).optional(),
        officeSkin: z.enum(["scranton", "cyber_noc", "warm_wood", "gameboy"]).optional(),
        weatherLocationMode: z.enum(["auto", "bo", "custom"]).optional(),
        weatherCustomCity: z.string().nullable().optional(),
        weatherOverride: z.enum(WEATHER_OVERRIDE_VALUES).optional(),
        seasonalMode: z.enum(SEASONAL_MODE_VALUES).optional(),
        autoFollowCamera: z.boolean().optional(),
        ecoMode: z.boolean().optional(),
        desktopNotifications: z.boolean().optional(),
        ambientSound: z.boolean().optional(),
        officePet: z.enum(["dog", "cat", "parrot", "none"]).optional(),
        agentCustomizations: z
          .record(
            z.string(),
            z.object({
              nickname: z.string().max(24).optional(),
              shirt: z.string().max(16).optional(),
              hair: z.string().max(16).optional(),
              hairStyle: z.enum(["short", "long", "bun", "center_part", "tousled"]).optional(),
            }),
          )
          .optional(),
        userBirthdayMMDD: z.string().max(10).nullable().optional(),
      },
      _meta: {
        ui: {
          visibility: ["app"],
        },
      },
    },
    async (args) => {
      const cleanedBirthday =
        args.userBirthdayMMDD !== undefined
          ? args.userBirthdayMMDD && /^\d{2}-\d{2}$/.test(args.userBirthdayMMDD.trim())
            ? args.userBirthdayMMDD.trim()
            : null
          : undefined;
      const cleanedCustomizations =
        args.agentCustomizations !== undefined
          ? Object.fromEntries(
              Object.entries(args.agentCustomizations)
                .map(([k, v]) => {
                  const clean = {
                    ...(v.nickname?.trim() ? { nickname: v.nickname.trim().slice(0, 24) } : {}),
                    ...(v.shirt?.trim() ? { shirt: v.shirt.trim().slice(0, 16) } : {}),
                    ...(v.hair?.trim() ? { hair: v.hair.trim().slice(0, 16) } : {}),
                    ...(v.hairStyle ? { hairStyle: v.hairStyle } : {}),
                  };
                  return [k, clean] as const;
                })
                .filter(([, v]) => Object.keys(v).length > 0),
            )
          : undefined;
      preferences = {
        ...preferences,
        ...(args.viewMode !== undefined ? { viewMode: args.viewMode } : {}),
        ...(args.dataMode !== undefined ? { dataMode: args.dataMode } : {}),
        ...(args.watchAllApps !== undefined ? { watchAllApps: args.watchAllApps } : {}),
        ...(args.customBrainDir !== undefined ? { customBrainDir: args.customBrainDir?.trim() || null } : {}),
        ...(args.activeZoneFilter !== undefined ? { activeZoneFilter: args.activeZoneFilter } : {}),
        ...(args.hidePausedAutomations !== undefined ? { hidePausedAutomations: args.hidePausedAutomations } : {}),
        ...(args.soundAlerts !== undefined ? { soundAlerts: args.soundAlerts } : {}),
        ...(args.zoomed !== undefined ? { zoomed: args.zoomed } : {}),
        ...(args.themeMode !== undefined ? { themeMode: args.themeMode } : {}),
        ...(args.officeSkin !== undefined ? { officeSkin: args.officeSkin } : {}),
        ...(args.weatherLocationMode !== undefined ? { weatherLocationMode: args.weatherLocationMode } : {}),
        ...(args.weatherCustomCity !== undefined
          ? { weatherCustomCity: args.weatherCustomCity?.trim() || null }
          : {}),
        ...(args.weatherOverride !== undefined ? { weatherOverride: args.weatherOverride } : {}),
        ...(args.seasonalMode !== undefined ? { seasonalMode: args.seasonalMode } : {}),
        ...(args.autoFollowCamera !== undefined ? { autoFollowCamera: args.autoFollowCamera } : {}),
        ...(args.ecoMode !== undefined ? { ecoMode: args.ecoMode } : {}),
        ...(args.desktopNotifications !== undefined ? { desktopNotifications: args.desktopNotifications } : {}),
        ...(args.ambientSound !== undefined ? { ambientSound: args.ambientSound } : {}),
        ...(args.officePet !== undefined ? { officePet: args.officePet } : {}),
        ...(cleanedCustomizations !== undefined ? { agentCustomizations: cleanedCustomizations } : {}),
        ...(cleanedBirthday !== undefined ? { userBirthdayMMDD: cleanedBirthday } : {}),
      };
      savePreferences(dataDir, preferences);

      const snapshot = getSnapshot();
      return {
        content: [{ type: "text", text: "Preferencias guardadas." }],
        structuredContent: snapshot as unknown as Record<string, unknown>,
      };
    },
  );

  // 6. App-only helper: record explosion streak reset & Dundie progress
  registerAppTool(
    server,
    "app_record_explosion",
    {
      title: "Record Explosion Event",
      description: "Records a cancel explosion, resets the explosion-free day streak, and returns the updated snapshot.",
      inputSchema: {},
      _meta: {
        ui: {
          visibility: ["app"],
        },
      },
    },
    async () => {
      envService.recordExplosion();
      const snapshot = getSnapshot();
      return {
        content: [
          {
            type: "text",
            text: `Explosión registrada (total: ${snapshot.stats?.totalExplosions ?? 1}).`,
          },
        ],
        structuredContent: snapshot as unknown as Record<string, unknown>,
      };
    },
  );

  // 7. App-only helper: create visual automation sidecar for the Annex
  registerAppTool(
    server,
    "app_create_automation",
    {
      title: "Create Annex Automation",
      description: "Creates a scheduled automation sidecar in the Annex with name, cron expression, and prompt.",
      inputSchema: {
        name: z.string(),
        cron: z.string(),
        prompt: z.string(),
      },
      _meta: {
        ui: {
          visibility: ["app"],
        },
      },
    },
    async (args) => {
      const created = watcher.createAutomation(
        { name: args.name, cron: args.cron, prompt: args.prompt },
        dataDir,
        preferences,
      );
      const snapshot = getSnapshot();
      return {
        content: [
          {
            type: "text",
            text: `Automatización "${created.name}" creada (${created.scheduleLabel}).`,
          },
        ],
        structuredContent: snapshot as unknown as Record<string, unknown>,
      };
    },
  );

  // 8. App-only helper: pause or resume an existing Annex automation
  registerAppTool(
    server,
    "app_toggle_automation",
    {
      title: "Toggle Annex Automation",
      description: "Pauses or resumes a scheduled automation in the Annex.",
      inputSchema: {
        id: z.string(),
        paused: z.boolean(),
      },
      _meta: {
        ui: {
          visibility: ["app"],
        },
      },
    },
    async (args) => {
      watcher.toggleAutomation(args.id, args.paused, dataDir, preferences);
      const snapshot = getSnapshot();
      return {
        content: [
          {
            type: "text",
            text: args.paused ? `Automatización ${args.id} pausada.` : `Automatización ${args.id} reactivada.`,
          },
        ],
        structuredContent: snapshot as unknown as Record<string, unknown>,
      };
    },
  );

  // 9. App-only helper: delete an Annex automation sidecar or dismiss a schedule item
  registerAppTool(
    server,
    "app_delete_automation",
    {
      title: "Delete Annex Automation",
      description: "Deletes a scheduled automation sidecar from disk or dismisses an Annex automation entry.",
      inputSchema: {
        id: z.string(),
      },
      _meta: {
        ui: {
          visibility: ["app"],
        },
      },
    },
    async (args) => {
      watcher.deleteAutomation(args.id, dataDir, preferences);
      const snapshot = getSnapshot();
      return {
        content: [
          {
            type: "text",
            text: `Automatización ${args.id} eliminada.`,
          },
        ],
        structuredContent: snapshot as unknown as Record<string, unknown>,
      };
    },
  );

  const transport = new StdioServerTransport();
  await server.connect(transport);

  const cleanup = () => {
    watcher.closeWatchers();
    process.exit(0);
  };
  process.on("SIGINT", cleanup);
  process.on("SIGTERM", cleanup);
}

main().catch((err) => {
  console.error("[antigravity-ai-office] Fatal server error:", err);
  process.exit(1);
});
