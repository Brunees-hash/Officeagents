import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BrainWatcher } from "./brain-watcher.js";
import { buildDemoConversationDetail, buildDemoSnapshot } from "./demo-simulator.js";
import type { OfficePreferences } from "./types.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const port = Number(process.env.PORT || 4173);

let preferences: OfficePreferences = {
  viewMode: "expanded",
  dataMode: "live",
  watchAllApps: true,
  customBrainDir: process.env.BRAIN_DIR?.trim() || null,
  activeZoneFilter: "all",
  hidePausedAutomations: false,
  soundAlerts: false,
};

const watcher = new BrainWatcher();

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
    if (preferences.dataMode === "demo") {
      const check = watcher.scanLiveTranscripts(preferences);
      const demo = buildDemoSnapshot(preferences);
      demo.brainDirs = check.brainDirs;
      demo.liveAvailable = check.transcripts.length > 0 || watcher.discoverCustomAgentDefinitions().length > 0;
      sendJson(res, 200, demo);
      return;
    }
    const live = watcher.buildLiveSnapshot(preferences);
    sendJson(res, 200, live);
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
        preferences = { ...preferences, ...patch };
      } catch {
        // ignore invalid json
      }
      const snap =
        preferences.dataMode === "demo" ? buildDemoSnapshot(preferences) : watcher.buildLiveSnapshot(preferences);
      sendJson(res, 200, snap);
    });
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
