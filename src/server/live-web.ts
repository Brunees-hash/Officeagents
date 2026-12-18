import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BrainWatcher } from "./brain-watcher.js";
import { buildDemoConversationDetail, buildDemoSnapshot } from "./demo-simulator.js";
import { EnvironmentService } from "./environment-service.js";
import type { OfficePreferences, OfficeSnapshot } from "./types.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const port = Number(process.env.PORT || 4173);
const dataDir = process.env.PLUGIN_DATA || path.resolve(rootDir, ".plugin-data");

const DEFAULT_PREFERENCES: OfficePreferences = {
  viewMode: "expanded",
  dataMode: "live",
  watchAllApps: true,
  customBrainDir: process.env.BRAIN_DIR?.trim() || null,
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

let preferences: OfficePreferences = { ...DEFAULT_PREFERENCES };

const watcher = new BrainWatcher(dataDir);
const envService = new EnvironmentService(dataDir);
const sseClients = new Set<http.ServerResponse>();
let lastBroadcastSignature = "";

function getSnapshot(): OfficeSnapshot {
  let snap: OfficeSnapshot;
  if (preferences.dataMode === "demo") {
    const check = watcher.scanLiveTranscripts(preferences);
    const demo = buildDemoSnapshot(preferences);
    demo.brainDirs = check.brainDirs;
    demo.liveAvailable = check.transcripts.length > 0 || watcher.discoverCustomAgentDefinitions().length > 0;
    snap = demo;
  } else {
    snap = watcher.buildLiveSnapshot(preferences);
    const persisted = envService.mergeAndPersistActivity(snap.recentEvents, snap.dailyLog ?? []);
    snap.recentEvents = persisted.recentEvents;
    snap.dailyLog = persisted.dailyLog;
  }
  if (snap.pluginHealth) {
    snap.pluginHealth.sseSupported = true;
  }
  snap.weather = envService.getWeatherState(preferences);
  snap.seasonal = envService.getSeasonalState(preferences);
  snap.stats = envService.syncSnapshotStats(snap);
  return snap;
}

function buildSnapshotSignature(snap: OfficeSnapshot): string {
  return JSON.stringify({
    dataMode: snap.dataMode,
    prefs: snap.preferences,
    counts: snap.counts,
    agents: snap.agents.map((a) => [a.id, a.status, a.currentAction, a.awaitingConfirmation, a.isStalled, a.stepsCount]),
    autos: snap.automations.map((a) => [a.id, a.status, a.automationMeta?.paused, a.currentAction]),
  });
}

function broadcastSseSnapshot(force = false): void {
  if (sseClients.size === 0) return;
  const snap = getSnapshot();
  const sig = buildSnapshotSignature(snap);
  if (!force && sig === lastBroadcastSignature) return;
  lastBroadcastSignature = sig;
  const payload = `event: snapshot\ndata: ${JSON.stringify(snap)}\n\n`;
  for (const client of Array.from(sseClients)) {
    try {
      client.write(payload);
    } catch {
      sseClients.delete(client);
    }
  }
}

function getHtml(): string {
  const htmlPath = path.join(rootDir, "dist", "office.html");
  if (fs.existsSync(htmlPath)) {
    return fs.readFileSync(htmlPath, "utf8");
  }
  return "<!doctype html><html><body>Run npm run build first.</body></html>";
}

function sendJson(res: http.ServerResponse, status: number, payload: unknown): void {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req: http.IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
    });
    req.on("end", () => {
      try {
        const parsed = JSON.parse(body || "{}") as Record<string, unknown>;
        resolve(parsed && typeof parsed === "object" ? parsed : {});
      } catch {
        resolve({});
      }
    });
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", `http://localhost:${port}`);

  if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/office.html")) {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(getHtml());
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/events") {
    res.writeHead(200, {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    });
    sseClients.add(res);
    const initial = getSnapshot();
    lastBroadcastSignature = buildSnapshotSignature(initial);
    res.write(`event: snapshot\ndata: ${JSON.stringify(initial)}\n\n`);
    req.on("close", () => {
      sseClients.delete(res);
    });
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/snapshot") {
    sendJson(res, 200, getSnapshot());
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/detail") {
    const agentId = url.searchParams.get("agentId") ?? "";
    const detail =
      preferences.dataMode === "demo"
        ? buildDemoConversationDetail(agentId, preferences)
        : watcher.getConversationDetail(agentId, preferences);
    if (!detail) {
      sendJson(res, 404, { found: false, agentId });
      return;
    }
    sendJson(res, 200, { found: true, ...detail });
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/preferences") {
    const patch = (await readJsonBody(req)) as Partial<OfficePreferences>;
    preferences = {
      ...preferences,
      ...patch,
      ...(patch.customBrainDir !== undefined ? { customBrainDir: patch.customBrainDir?.trim() || null } : {}),
      ...(patch.weatherCustomCity !== undefined
        ? { weatherCustomCity: patch.weatherCustomCity?.trim() || null }
        : {}),
    };
    const snap = getSnapshot();
    sendJson(res, 200, snap);
    broadcastSseSnapshot(true);
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/explosion") {
    envService.recordExplosion();
    const snap = getSnapshot();
    sendJson(res, 200, snap);
    broadcastSseSnapshot(true);
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/automations") {
    const body = await readJsonBody(req);
    const name = String(body.name ?? "").trim();
    const cron = String(body.cron ?? "0 8 * * *").trim();
    const prompt = String(body.prompt ?? name).trim();
    if (!name) {
      sendJson(res, 400, { ok: false, error: "El nombre es obligatorio" });
      return;
    }
    watcher.createAutomation({ name, cron, prompt }, dataDir, preferences);
    const snap = getSnapshot();
    sendJson(res, 200, snap);
    broadcastSseSnapshot(true);
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/automations/toggle") {
    const body = await readJsonBody(req);
    const id = String(body.id ?? "").trim();
    const paused = Boolean(body.paused);
    if (!id) {
      sendJson(res, 400, { ok: false, error: "Falta ID de automatización" });
      return;
    }
    watcher.toggleAutomation(id, paused, dataDir, preferences);
    const snap = getSnapshot();
    sendJson(res, 200, snap);
    broadcastSseSnapshot(true);
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/automations/delete") {
    const body = await readJsonBody(req);
    const id = String(body.id ?? "").trim();
    if (!id) {
      sendJson(res, 400, { ok: false, error: "Falta ID de automatización" });
      return;
    }
    watcher.deleteAutomation(id, dataDir, preferences);
    const snap = getSnapshot();
    sendJson(res, 200, snap);
    broadcastSseSnapshot(true);
    return;
  }

  res.writeHead(404, { "Content-Type": "text/plain" });
  res.end("Not found");
});

// Lightweight file-mtime / snapshot-diff push monitor active ONLY while SSE clients are connected
let lastHookMtime = 0;
let sseWatchTick = 0;
const sseTimer = setInterval(() => {
  if (sseClients.size === 0) return;
  sseWatchTick++;
  let shouldCheck = sseWatchTick % 3 === 0;
  try {
    const hookFile = path.join(os.homedir(), ".gemini", "ai-office-telemetry", "live-sessions.json");
    if (fs.existsSync(hookFile)) {
      const m = fs.statSync(hookFile).mtimeMs;
      if (m !== lastHookMtime) {
        lastHookMtime = m;
        shouldCheck = true;
      }
    }
  } catch {
    // ignore stat errors
  }
  if (shouldCheck) {
    broadcastSseSnapshot(false);
  }
  if (sseWatchTick % 30 === 0) {
    for (const client of Array.from(sseClients)) {
      try {
        client.write(": keepalive\n\n");
      } catch {
        sseClients.delete(client);
      }
    }
  }
}, 450);

server.on("close", () => {
  clearInterval(sseTimer);
});

server.listen(port, "0.0.0.0", () => {
  const customAgents = watcher.discoverCustomAgentDefinitions();
  console.log(`[antigravity-ai-office] Live 2D Pixel Office running at http://localhost:${port}`);
  console.log(`[antigravity-ai-office] Discovered ${customAgents.length} custom agents: ${customAgents.map((a) => a.name).join(", ")}`);
});
