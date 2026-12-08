import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

// Verify plugin.json and mcp_config.json strictly match Antigravity spec
test("plugin.json and mcp_config.json follow Antigravity official schema", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(rootDir, "plugin.json"), "utf8"));
  const mcpConfig = JSON.parse(fs.readFileSync(path.join(rootDir, "mcp_config.json"), "utf8"));

  assert.equal(manifest.$schema, "https://antigravity.google/schemas/v1/plugin.json");
  assert.match(manifest.name, /^[a-z0-9]+(-[a-z0-9]+)*$/);
  assert.ok(manifest.displayName && !/^antigravity/i.test(manifest.displayName));
  assert.ok(Array.isArray(manifest.suggestedPrompts) && manifest.suggestedPrompts.length <= 3);
  assert.ok(fs.existsSync(path.join(rootDir, manifest.logo)));

  assert.equal(mcpConfig.mcpServers.office.command, "node");
  assert.ok(mcpConfig.mcpServers.office.args.some((a) => a.includes("${PLUGIN_ROOT}")));
  assert.ok(fs.existsSync(path.join(rootDir, "dist", "server.mjs")));
  assert.ok(fs.existsSync(path.join(rootDir, "dist", "live-web.mjs")));
  assert.ok(fs.existsSync(path.join(rootDir, "dist", "office.html")));

  const expectedAgents = [
    "analista-en-vivo",
    "ejecutor-sandbox",
    "revisor-tecnico",
    "odoo-qa-auditor",
    "odoo-finanzas",
    "generador-imagenes",
  ];
  for (const agentName of expectedAgents) {
    const agentFile = path.join(rootDir, "agents", `${agentName}.md`);
    assert.ok(fs.existsSync(agentFile), `Missing bundled agent ${agentFile}`);
    const content = fs.readFileSync(agentFile, "utf8");
    assert.match(content, new RegExp(`^---[\\s\\S]*?name:\\s*${agentName}[\\s\\S]*?---`));
    assert.match(content, /subagent:\s*true/);
  }
});

// End-to-end test over stdio JSON-RPC against dist/server.mjs with real simulated transcript.jsonl files
test("MCP server watches local transcript.jsonl, classifies 4 wings, and exposes aux_pane + global entrypoints", async () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "ai-office-test-"));
  const brainDir = path.join(tempRoot, "brain");
  const dataDir = path.join(tempRoot, "plugin-data");

  // Create 4 simulated conversations representing the user's real wings
  const fixtures = [
    {
      id: "11111111-1111-1111-1111-111111111111",
      lines: [
        {
          step_index: 0,
          source: "USER_EXPLICIT",
          type: "USER_INPUT",
          status: "DONE",
          created_at: new Date().toISOString(),
          content: "<USER_REQUEST>Orquestar auditoría Odoo y revisión de routers Cisco</USER_REQUEST>",
        },
        {
          step_index: 1,
          source: "MODEL",
          type: "PLANNER_RESPONSE",
          status: "RUNNING",
          created_at: new Date().toISOString(),
          content: "Delegando subagentes especializados.",
          tool_calls: [
            {
              name: "define_subagent",
              args: { name: "analista_en_vivo" },
            },
            {
              name: "invoke_subagent",
              args: {
                Subagents: [
                  { TypeName: "browser", Role: "QA Odoo ERP", Prompt: "Auditar facturación en Odoo" },
                  { TypeName: "analista_en_vivo", Role: "analista_en_vivo", Prompt: "Revisar BGP Cisco" },
                ],
              },
            },
          ],
        },
      ],
    },
    {
      id: "22222222-2222-2222-2222-222222222222",
      lines: [
        {
          step_index: 0,
          source: "USER_EXPLICIT",
          type: "USER_INPUT",
          status: "DONE",
          created_at: new Date().toISOString(),
          content: "<USER_REQUEST>Auditar reportes y finanzas en Odoo ERP usando browser</USER_REQUEST>",
        },
        {
          step_index: 1,
          source: "MODEL",
          type: "PLANNER_RESPONSE",
          status: "RUNNING",
          created_at: new Date().toISOString(),
          tool_calls: [{ name: "browser", args: { url: "https://odoo.local/accounting" } }],
        },
      ],
    },
    {
      id: "33333333-3333-3333-3333-333333333333",
      lines: [
        {
          step_index: 0,
          source: "USER_EXPLICIT",
          type: "USER_INPUT",
          status: "DONE",
          created_at: new Date().toISOString(),
          content: "<USER_REQUEST>ejecutor_sandbox probar VLAN 40 en router Cisco</USER_REQUEST>",
        },
        {
          step_index: 1,
          source: "SYSTEM",
          type: "ERROR_MESSAGE",
          status: "ERROR",
          created_at: new Date().toISOString(),
          content: "Cisco IOS % 10.40.0.0 overlaps with Vlan14",
        },
      ],
    },
    {
      id: "44444444-4444-4444-4444-444444444444",
      lines: [
        {
          step_index: 0,
          source: "USER_EXPLICIT",
          type: "USER_INPUT",
          status: "DONE",
          created_at: new Date().toISOString(),
          content: "<USER_REQUEST>Diseñar mockup de portada</USER_REQUEST>",
        },
        {
          step_index: 1,
          source: "MODEL",
          type: "PLANNER_RESPONSE",
          status: "RUNNING",
          created_at: new Date().toISOString(),
          tool_calls: [{ name: "generate_image", args: { ImageName: "office_banner" } }],
        },
      ],
    },
  ];

  for (const fx of fixtures) {
    const logsDir = path.join(brainDir, fx.id, ".system_generated", "logs");
    fs.mkdirSync(logsDir, { recursive: true });
    // Append an intentional partial line to verify parser resilience
    const content = fx.lines.map((l) => JSON.stringify(l)).join("\n") + '\n{"truncated_partial":';
    fs.writeFileSync(path.join(logsDir, "transcript.jsonl"), content, "utf8");
  }

  const proc = spawn("node", [path.join(rootDir, "dist", "server.mjs"), "--data-dir", dataDir], {
    env: { ...process.env, BRAIN_DIR: brainDir },
    stdio: ["pipe", "pipe", "pipe"],
  });

  const pending = new Map();
  let buffer = "";
  proc.stdout.setEncoding("utf8");
  proc.stdout.on("data", (chunk) => {
    buffer += chunk;
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (!line.trim()) continue;
      const msg = JSON.parse(line);
      if (msg.id !== undefined && pending.has(msg.id)) {
        pending.get(msg.id)(msg);
        pending.delete(msg.id);
      }
    }
  });

  let nextId = 1;
  const rpc = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      const timer = setTimeout(() => reject(new Error(`RPC timeout for ${method}`)), 5000);
      pending.set(id, (res) => {
        clearTimeout(timer);
        resolve(res);
      });
      proc.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
    });

  try {
    const initRes = await rpc("initialize", {
      protocolVersion: "2025-03-26",
      capabilities: {
        extensions: {
          "io.modelcontextprotocol/ui": { mimeTypes: ["text/html;profile=mcp-app"] },
          "com.google.antigravity/ui": { entrypoints: ["aux_pane", "global", "file"] },
        },
      },
      clientInfo: { name: "test-host", version: "1.0.0" },
    });
    assert.equal(initRes.result.serverInfo.name, "antigravity-ai-office");
    proc.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");

    const toolsRes = await rpc("tools/list");
    const openTool = toolsRes.result.tools.find((t) => t.name === "open_ai_office");
    assert.ok(openTool, "open_ai_office tool must exist");
    assert.equal(openTool._meta.ui.resourceUri, "ui://ai-office/office.html");
    const entrypoints = openTool._meta["com.google.antigravity/ui"].entrypoints.map((e) => e.type);
    assert.deepEqual(entrypoints, ["aux_pane", "global"]);

    const pollTool = toolsRes.result.tools.find((t) => t.name === "app_get_office_snapshot");
    assert.deepEqual(pollTool._meta.ui.visibility, ["app"]);

    const resList = await rpc("resources/list");
    const uiRes = resList.result.resources.find((r) => r.uri === "ui://ai-office/office.html");
    assert.ok(uiRes);
    assert.equal(uiRes.mimeType, "text/html;profile=mcp-app");

    const callRes = await rpc("tools/call", {
      name: "open_ai_office",
      arguments: { mode: "live", view: "expanded" },
    });
    const snap = callRes.result.structuredContent;
    assert.equal(snap.dataMode, "live");
    assert.ok(snap.counts.working >= 3, `expected >=3 working agents, got ${snap.counts.working}`);
    assert.equal(snap.counts.error, 1, "expected 1 error agent for ejecutor_sandbox");

    const ciscoSandbox = snap.agents.find((a) => a.deskId === "desk-cisco-sandbox");
    assert.equal(ciscoSandbox.status, "error");
    assert.match(ciscoSandbox.errorMessage, /Vlan14/);

    const creativo = snap.agents.find((a) => a.deskId === "desk-creativo-gen");
    assert.equal(creativo.status, "working");
    assert.equal(creativo.activeTool, "generate_image");

    // Verify conversation detail inspector call
    const detailRes = await rpc("tools/call", {
      name: "app_get_conversation_detail",
      arguments: { agentId: "11111111-1111-1111-1111-111111111111" },
    });
    const detail = detailRes.result.structuredContent;
    assert.equal(detail.found, true);
    assert.ok(detail.definedSubagents.includes("analista_en_vivo"));
    assert.equal(detail.invokedSubagents.length, 2);

    // Verify preference persistence in PLUGIN_DATA
    await rpc("tools/call", {
      name: "app_set_preferences",
      arguments: { viewMode: "mini" },
    });
    const savedPrefs = JSON.parse(fs.readFileSync(path.join(dataDir, "preferences.json"), "utf8"));
    assert.equal(savedPrefs.viewMode, "mini");
  } finally {
    proc.kill("SIGTERM");
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});

test("Multi-chat reinforcement clones, temporary subagents, and hooks.json telemetry work end-to-end", async () => {
  // 1. Validate hooks.json and telemetry-hook.mjs PreToolUse contract
  const hooksJson = JSON.parse(fs.readFileSync(path.join(rootDir, "hooks.json"), "utf8"));
  assert.ok(hooksJson["ai-office-telemetry"].PreToolUse);
  assert.ok(fs.existsSync(path.join(rootDir, "scripts", "telemetry-hook.mjs")));

  const hookOut = await new Promise((resolve, reject) => {
    const hp = spawn("node", [path.join(rootDir, "scripts", "telemetry-hook.mjs")], {
      stdio: ["pipe", "pipe", "pipe"],
    });
    let out = "";
    hp.stdout.on("data", (d) => (out += d.toString()));
    hp.on("close", (code) => (code === 0 ? resolve(out) : reject(new Error(`hook exit ${code}`))));
    hp.stdin.write(
      JSON.stringify({
        hookEventName: "PreToolUse",
        conversationId: "hook-conv-999",
        lastUserInput: "Auditar FRUTY-DEV en paralelo",
        toolCall: {
          id: "tc1",
          name: "invoke_subagent",
          args: {
            Subagents: [
              { TypeName: "odoo-qa-auditor", Role: "Auditor Operativo Ventas", Prompt: "Analizar ventas" },
              { TypeName: "odoo-finanzas", Role: "Auditor Financiero Ventas", Prompt: "Analizar facturas" },
              { TypeName: "research", Role: "Explorador Temporal", Prompt: "Buscar modelos XML" },
            ],
          },
        },
      }),
    );
    hp.stdin.end();
  });
  assert.deepEqual(JSON.parse(hookOut), { decision: "allow" });

  // 2. Verify two simultaneous Odoo Finanzas chats spawn Browser Finanzas + Browser Finanzas #2 clone, AND temporary subagent appears!
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "ai-office-clones-"));
  const brainDir = path.join(tempRoot, "brain");
  const dataDir = path.join(tempRoot, "data");
  const now = new Date().toISOString();

  const chatA = path.join(brainDir, "aaaa1111-1111-1111-1111-111111111111", ".system_generated", "logs");
  const chatB = path.join(brainDir, "bbbb2222-2222-2222-2222-222222222222", ".system_generated", "logs");
  fs.mkdirSync(chatA, { recursive: true });
  fs.mkdirSync(chatB, { recursive: true });

  // Chat A: uses odoo-finanzas
  fs.writeFileSync(
    path.join(chatA, "transcript.jsonl"),
    [
      JSON.stringify({ step_index: 0, source: "USER_EXPLICIT", type: "USER_INPUT", status: "DONE", created_at: now, content: "Revisar finanzas y contabilidad en Odoo Chat 1" }),
      JSON.stringify({ step_index: 1, source: "MODEL", type: "PLANNER_RESPONSE", status: "RUNNING", created_at: now, tool_calls: [{ name: "browser", args: {} }] }),
    ].join("\n"),
  );

  // Chat B: ALSO uses odoo-finanzas at the exact same time in a second chat!
  fs.writeFileSync(
    path.join(chatB, "transcript.jsonl"),
    [
      JSON.stringify({ step_index: 0, source: "USER_EXPLICIT", type: "USER_INPUT", status: "DONE", created_at: now, content: "Conciliar facturas y finanzas en Odoo Chat 2" }),
      JSON.stringify({ step_index: 1, source: "MODEL", type: "PLANNER_RESPONSE", status: "RUNNING", created_at: now, tool_calls: [{ name: "browser", args: {} }] }),
    ].join("\n"),
  );

  const proc = spawn("node", [path.join(rootDir, "dist", "server.mjs"), "--data-dir", dataDir], {
    env: { ...process.env, BRAIN_DIR: brainDir },
    stdio: ["pipe", "pipe", "pipe"],
  });

  const pending = new Map();
  let buf = "";
  proc.stdout.setEncoding("utf8");
  proc.stdout.on("data", (chunk) => {
    buf += chunk;
    const lines = buf.split("\n");
    buf = lines.pop() ?? "";
    for (const line of lines) {
      if (!line.trim()) continue;
      const msg = JSON.parse(line);
      if (msg.id !== undefined && pending.has(msg.id)) {
        pending.get(msg.id)(msg);
        pending.delete(msg.id);
      }
    }
  });

  let nextId = 1;
  const rpc = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      const t = setTimeout(() => reject(new Error(`timeout ${method}`)), 5000);
      pending.set(id, (res) => {
        clearTimeout(t);
        resolve(res);
      });
      proc.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
    });

  try {
    await rpc("initialize", {
      protocolVersion: "2025-03-26",
      capabilities: {},
      clientInfo: { name: "clone-test", version: "1.0.0" },
    });
    const res = await rpc("tools/call", { name: "app_get_office_snapshot", arguments: {} });
    const snap = res.result.structuredContent;

    const odooWorking = snap.agents.filter((a) => a.zone === "odoo" && a.status === "working");
    assert.ok(odooWorking.length >= 2, `Expected >=2 simultaneous working Odoo agents, got ${odooWorking.length}`);
    assert.ok(
      snap.agents.some((a) => a.isTemporary === true),
      "Expected at least one temporary/reinforcement clone agent materialized in the office",
    );
  } finally {
    proc.kill("SIGTERM");
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});

