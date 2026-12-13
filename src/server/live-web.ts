import fs from "node:fs";
import http from "node:http";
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
  seasonalMode: "auto",
};

let preferences: OfficePreferences = { ...DEFAULT_PREFERENCES };

const watcher = new BrainWatcher();
const envService = new EnvironmentService(dataDir);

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
  }
  snap.weather = envService.getWeatherState(preferences);
  snap.seasonal = envService.getSeasonalState(preferences);
  snap.stats = envService.syncSnapshotStats(snap);
  return snap;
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

const server = http.createServer((req, res) => {
  const url = new URL(req.url ?? "/", `http://localhost:${port}`);

  if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/office.html")) {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(getHtml());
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
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
    });
    req.on("end", () => {
      try {
        const patch = JSON.parse(body || "{}") as Partial<OfficePreferences>;
        preferences = {
          ...preferences,
          ...patch,
          ...(patch.customBrainDir !== undefined ? { customBrainDir: patch.customBrainDir?.trim() || null } : {}),
          ...(patch.weatherCustomCity !== undefined
            ? { weatherCustomCity: patch.weatherCustomCity?.trim() || null }
            : {}),
        };
      } catch {
        // ignore invalid json
      }
      sendJson(res, 200, getSnapshot());
    });
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/explosion") {
    envService.recordExplosion();
    sendJson(res, 200, getSnapshot());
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
