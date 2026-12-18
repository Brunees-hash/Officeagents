import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as esbuild from "esbuild";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

function isolatedTestEnv(tempRoot, extra = {}) {
  const env = { ...process.env };
  delete env.HOMEDRIVE;
  delete env.HOMEPATH;
  return {
    ...env,
    HOME: tempRoot,
    USERPROFILE: tempRoot,
    SIDECARS_DIR: path.join(tempRoot, "sidecars"),
    AI_OFFICE_DISABLE_NET: "1",
    ...extra,
  };
}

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
    env: isolatedTestEnv(tempRoot, { BRAIN_DIR: brainDir }),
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
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "ai-office-clones-"));
  // 1. Validate hooks.json and telemetry-hook.mjs PreToolUse contract
  const hooksJson = JSON.parse(fs.readFileSync(path.join(rootDir, "hooks.json"), "utf8"));
  assert.ok(hooksJson["ai-office-telemetry"].PreToolUse);
  assert.ok(fs.existsSync(path.join(rootDir, "scripts", "telemetry-hook.mjs")));

  const hookOut = await new Promise((resolve, reject) => {
    const hp = spawn("node", [path.join(rootDir, "scripts", "telemetry-hook.mjs")], {
      env: isolatedTestEnv(tempRoot),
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
    env: isolatedTestEnv(tempRoot, { BRAIN_DIR: brainDir }),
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

test("v1.3.0: turn-level working stability, USER_CANCELLED status, and clean dynamic Automation Annex", async () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "ai-office-v130-"));
  const brainDir = path.join(tempRoot, "brain");
  const dataDir = path.join(tempRoot, "data");
  const emptySidecars = path.join(tempRoot, "empty-sidecars");
  const fullSidecars = path.join(tempRoot, "full-sidecars");
  const now = new Date().toISOString();

  fs.mkdirSync(emptySidecars, { recursive: true });
  fs.mkdirSync(path.join(fullSidecars, "mail-daily"), { recursive: true });
  fs.mkdirSync(path.join(fullSidecars, "odoo-weekly"), { recursive: true });

  // 1. Mid-turn intermediate step (tool_calls done, no final answer yet) -> must stay WORKING!
  const midTurnDir = path.join(brainDir, "cccc3333-3333-3333-3333-333333333333", ".system_generated", "logs");
  fs.mkdirSync(midTurnDir, { recursive: true });
  fs.writeFileSync(
    path.join(midTurnDir, "transcript.jsonl"),
    [
      JSON.stringify({
        step_index: 0,
        source: "USER_EXPLICIT",
        type: "USER_INPUT",
        status: "DONE",
        created_at: now,
        content: "Auditar router Cisco central paso a paso",
      }),
      JSON.stringify({
        step_index: 1,
        source: "MODEL",
        type: "PLANNER_RESPONSE",
        status: "DONE",
        created_at: now,
        content: "",
        tool_calls: [{ name: "run_command", args: { CommandLine: "show ip bgp summary" } }],
      }),
    ].join("\n"),
  );

  // 2. Truly finished turn (final text reply, no new tool_calls) -> should be IDLE
  const doneTurnDir = path.join(brainDir, "dddd4444-4444-4444-4444-444444444444", ".system_generated", "logs");
  fs.mkdirSync(doneTurnDir, { recursive: true });
  fs.writeFileSync(
    path.join(doneTurnDir, "transcript.jsonl"),
    [
      JSON.stringify({
        step_index: 0,
        source: "USER_EXPLICIT",
        type: "USER_INPUT",
        status: "DONE",
        created_at: now,
        content: "Diseñar icono creativo en SVG",
      }),
      JSON.stringify({
        step_index: 1,
        source: "MODEL",
        type: "PLANNER_RESPONSE",
        status: "DONE",
        created_at: now,
        content: "Listo, aquí tienes el resultado final terminado.",
      }),
    ].join("\n"),
  );

  // 3. Stop hook with USER_CANCELLED (2 L's, fullyIdle: false) followed by PostInvocation -> preserves "canceled"
  const cancelConvId = "eeee5555-5555-5555-5555-555555555555";
  const cancelDir = path.join(brainDir, cancelConvId, ".system_generated", "logs");
  fs.mkdirSync(cancelDir, { recursive: true });
  fs.writeFileSync(
    path.join(cancelDir, "transcript.jsonl"),
    [
      JSON.stringify({
        step_index: 0,
        source: "USER_EXPLICIT",
        type: "USER_INPUT",
        status: "DONE",
        created_at: now,
        content: "Ejecutar auditoría completa en Odoo",
      }),
      JSON.stringify({
        step_index: 1,
        source: "MODEL",
        type: "PLANNER_RESPONSE",
        status: "RUNNING",
        created_at: now,
        tool_calls: [{ name: "browser", args: {} }],
      }),
    ].join("\n"),
  );

  const runHook = (payload) =>
    new Promise((resolve, reject) => {
      const hp = spawn("node", [path.join(rootDir, "scripts", "telemetry-hook.mjs")], {
        env: isolatedTestEnv(tempRoot),
        stdio: ["pipe", "pipe", "pipe"],
      });
      let out = "";
      hp.stdout.on("data", (d) => (out += d.toString()));
      hp.on("close", (code) => (code === 0 ? resolve(out) : reject(new Error(`hook exit ${code}`))));
      hp.stdin.write(JSON.stringify(payload));
      hp.stdin.end();
    });

  await runHook({
    hookEventName: "PreInvocation",
    conversationId: cancelConvId,
    lastUserInput: "Ejecutar auditoría completa en Odoo",
  });
  await runHook({
    hookEventName: "Stop",
    conversationId: cancelConvId,
    terminationReason: "USER_CANCELLED",
    fullyIdle: false,
    lastUserInput: "Ejecutar auditoría completa en Odoo",
  });
  await runHook({
    hookEventName: "PostInvocation",
    conversationId: cancelConvId,
  });

  const telemetryStore = JSON.parse(
    fs.readFileSync(path.join(tempRoot, ".gemini", "ai-office-telemetry", "live-sessions.json"), "utf8"),
  );
  assert.equal(telemetryStore.sessions[cancelConvId]?.status, "canceled");
  assert.equal(telemetryStore.sessions[cancelConvId]?.turnActive, false);

  const spawnRpc = (sidecarsDir) => {
    const proc = spawn("node", [path.join(rootDir, "dist", "server.mjs"), "--data-dir", dataDir], {
      env: isolatedTestEnv(tempRoot, { BRAIN_DIR: brainDir, SIDECARS_DIR: sidecarsDir }),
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
    return { proc, rpc };
  };

  try {
    // Phase A: Empty SIDECARS_DIR -> Annex must stay completely empty
    const a = spawnRpc(emptySidecars);
    try {
      await a.rpc("initialize", {
        protocolVersion: "2025-03-26",
        capabilities: {},
        clientInfo: { name: "v130-test-empty", version: "1.3.0" },
      });
      const resA = await a.rpc("tools/call", { name: "app_get_office_snapshot", arguments: {} });
      const snapA = resA.result.structuredContent;

      assert.equal(
        snapA.automations.length,
        0,
        "Empty sidecars must produce 0 automations",
      );
      const autoAgentsA = snapA.agents.filter((ag) => ag.zone === "automatizaciones");
      assert.equal(autoAgentsA.length, 0, "snapshot.agents must have 0 automatizaciones entries");
      assert.deepEqual(
        snapA.zones.map((z) => z.id),
        ["principal", "odoo", "cisco", "creativo"],
        "snapshot.zones must only cover the 4 agent wings",
      );

      const midTurnAgent = snapA.agents.find((ag) => ag.conversationId === "cccc3333-3333-3333-3333-333333333333");
      assert.ok(midTurnAgent, "Expected mid-turn conversation agent");
      assert.equal(midTurnAgent.status, "working", "Mid-turn tool step without final answer must stay working");

      const doneTurnAgent = snapA.agents.find((ag) => ag.conversationId === "dddd4444-4444-4444-4444-444444444444");
      assert.ok(doneTurnAgent, "Expected finished conversation agent");
      assert.equal(doneTurnAgent.status, "idle", "Finished conversation with final text should be idle");

      const canceledAgent = snapA.agents.find((ag) => ag.conversationId === cancelConvId);
      assert.ok(canceledAgent, "Expected canceled conversation agent");
      assert.equal(
        canceledAgent.status,
        "canceled",
        "Stop USER_CANCELLED followed by PostInvocation must stay canceled",
      );
      assert.notEqual(
        canceledAgent.currentAction,
        "💭 Procesando consulta...",
        "PostInvocation after Stop USER_CANCELLED must not revert to thinking",
      );
      assert.ok(snapA.counts.canceled >= 1, "Snapshot counts.canceled must reflect canceled agent");
    } finally {
      a.proc.kill("SIGTERM");
    }

    // Phase B: Populated SIDECARS_DIR -> snapshot.automations holds sidecars while snapshot.agents/counts/zones stay strictly 4 wings
    fs.writeFileSync(
      path.join(fullSidecars, "mail-daily", "sidecar.json"),
      JSON.stringify({
        id: "mail-daily",
        name: "Resumen Correos",
        schedule: "0 8 * * *",
        prompt: "Resumir correos diarios de Gmail y bandeja de entrada",
        enabled: true,
      }),
    );
    fs.writeFileSync(
      path.join(fullSidecars, "odoo-weekly", "sidecar.json"),
      JSON.stringify({
        id: "odoo-weekly",
        name: "Reporte Odoo Semanal",
        schedule: "0 9 * * 1",
        prompt: "Generar reporte semanal de facturación en Odoo ERP",
        enabled: false,
      }),
    );

    const b = spawnRpc(fullSidecars);
    try {
      await b.rpc("initialize", {
        protocolVersion: "2025-03-26",
        capabilities: {},
        clientInfo: { name: "v130-test-full", version: "1.3.0" },
      });
      const resB1 = await b.rpc("tools/call", { name: "app_get_office_snapshot", arguments: {} });
      const snapB1 = resB1.result.structuredContent;

      assert.equal(
        snapB1.agents.filter((ag) => ag.zone === "automatizaciones").length,
        0,
        "snapshot.agents must contain 0 zone === 'automatizaciones' entries",
      );
      assert.equal(
        snapB1.automations.length,
        2,
        "Expected 2 dynamic automations in snapshot.automations when 2 sidecars exist",
      );

      const mailAgent = snapB1.automations.find((ag) => ag.automationMeta?.id === "mail-daily");
      const erpAgent = snapB1.automations.find((ag) => ag.automationMeta?.id === "odoo-weekly");
      assert.equal(mailAgent?.zone, "automatizaciones");
      assert.equal(mailAgent?.automationMeta?.propType, "mail");
      assert.equal(mailAgent?.automationMeta?.paused, false);
      assert.equal(erpAgent?.zone, "automatizaciones");
      assert.equal(erpAgent?.automationMeta?.propType, "erp");
      assert.equal(erpAgent?.automationMeta?.paused, true);

      // Verify counts and zones reflect snapshot.agents only across the 4 wings
      assert.deepEqual(
        snapB1.zones.map((z) => z.id),
        ["principal", "odoo", "cisco", "creativo"],
      );
      assert.equal(snapB1.counts.total, snapB1.agents.length);
      assert.equal(
        snapB1.counts.working,
        snapB1.agents.filter((ag) => ag.status === "working").length,
      );
      assert.equal(
        snapB1.counts.idle,
        snapB1.agents.filter((ag) => ag.status === "idle").length,
      );
      assert.equal(
        snapB1.counts.error,
        snapB1.agents.filter((ag) => ag.status === "error").length,
      );
      assert.equal(
        snapB1.counts.canceled,
        snapB1.agents.filter((ag) => ag.status === "canceled").length,
      );
      assert.equal(
        snapB1.zones.reduce((sum, z) => sum + z.total, 0),
        snapB1.agents.length,
      );

      // Verify inspector detail lookup works across snapshot.automations
      const detailAutoRes = await b.rpc("tools/call", {
        name: "app_get_conversation_detail",
        arguments: { agentId: mailAgent.id },
      });
      assert.equal(detailAutoRes.result.structuredContent.found, true);
      assert.equal(detailAutoRes.result.structuredContent.agent.automationMeta?.id, "mail-daily");

      // Toggle hidePausedAutomations = true
      const resB2 = await b.rpc("tools/call", {
        name: "app_set_preferences",
        arguments: { hidePausedAutomations: true },
      });
      const snapB2 = resB2.result.structuredContent;
      assert.equal(snapB2.agents.filter((ag) => ag.zone === "automatizaciones").length, 0);
      assert.equal(
        snapB2.automations.length,
        1,
        "hidePausedAutomations=true should hide paused automation from snapshot.automations",
      );
      assert.equal(snapB2.automations[0].automationMeta?.id, "mail-daily");
    } finally {
      b.proc.kill("SIGTERM");
    }
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});

test("v1.3.0 regressions: transcript cancel text, hook teardown guard, and historical subagent isolation", async () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "ai-office-v130-reg-"));
  const brainDir = path.join(tempRoot, "brain");
  const dataDir = path.join(tempRoot, "data");
  const emptySidecars = path.join(tempRoot, "sidecars");
  fs.mkdirSync(emptySidecars, { recursive: true });

  const now = new Date().toISOString();

  // 1. Transcript with "User cancelled agent execution." -> status "canceled"
  const txCancelId = "1111aaaa-1111-1111-1111-111111111111";
  const txCancelDir = path.join(brainDir, txCancelId, ".system_generated", "logs");
  fs.mkdirSync(txCancelDir, { recursive: true });
  fs.writeFileSync(
    path.join(txCancelDir, "transcript.jsonl"),
    [
      JSON.stringify({
        step_index: 0,
        source: "USER_EXPLICIT",
        type: "USER_INPUT",
        status: "DONE",
        created_at: now,
        content: "<USER_REQUEST>Auditar firewall Cisco en vivo</USER_REQUEST>",
      }),
      JSON.stringify({
        step_index: 1,
        source: "MODEL",
        type: "PLANNER_RESPONSE",
        status: "DONE",
        created_at: now,
        tool_calls: [{ name: "run_command", args: { CommandLine: "show running-config" } }],
      }),
      JSON.stringify({
        step_index: 2,
        source: "SYSTEM",
        type: "ERROR_MESSAGE",
        status: "ERROR",
        created_at: now,
        content: "User cancelled agent execution.",
      }),
    ].join("\n"),
  );

  // 2. Historical completed subagent in Turn 1 + new RUNNING Turn 2 in same conversation -> subagent stays idle
  const histRunId = "2222bbbb-2222-2222-2222-222222222222";
  const histRunDir = path.join(brainDir, histRunId, ".system_generated", "logs");
  fs.mkdirSync(histRunDir, { recursive: true });
  fs.writeFileSync(
    path.join(histRunDir, "transcript.jsonl"),
    [
      JSON.stringify({
        step_index: 0,
        source: "USER_EXPLICIT",
        type: "USER_INPUT",
        status: "DONE",
        created_at: now,
        content: "<USER_REQUEST>Turno 1: investigar archivos antiguos</USER_REQUEST>",
      }),
      JSON.stringify({
        step_index: 1,
        source: "MODEL",
        type: "PLANNER_RESPONSE",
        status: "DONE",
        created_at: now,
        tool_calls: [
          {
            name: "invoke_subagent",
            args: {
              Subagents: [
                {
                  TypeName: "research",
                  Role: "Investigador Turno 1",
                  Prompt: "Revisar historial antiguo",
                },
              ],
            },
          },
        ],
      }),
      JSON.stringify({
        step_index: 2,
        source: "SYSTEM",
        type: "GENERIC",
        status: "DONE",
        created_at: now,
        content: '{"conversationId":"aaaa0001-0001-0001-0001-000000000001"}',
      }),
      JSON.stringify({
        step_index: 3,
        source: "SYSTEM",
        type: "SYSTEM_MESSAGE",
        status: "DONE",
        created_at: now,
        content: "<SYSTEM_MESSAGE>sender=aaaa0001-0001-0001-0001-000000000001 completed</SYSTEM_MESSAGE>",
      }),
      JSON.stringify({
        step_index: 4,
        source: "MODEL",
        type: "PLANNER_RESPONSE",
        status: "DONE",
        created_at: now,
        content: "Turno 1 completado con éxito.",
      }),
      JSON.stringify({
        step_index: 5,
        source: "USER_EXPLICIT",
        type: "USER_INPUT",
        status: "DONE",
        created_at: now,
        content: "<USER_REQUEST>Turno 2: ejecutar chequeo directo</USER_REQUEST>",
      }),
      JSON.stringify({
        step_index: 6,
        source: "MODEL",
        type: "PLANNER_RESPONSE",
        status: "RUNNING",
        created_at: now,
        tool_calls: [{ name: "run_command", args: { CommandLine: "show ip route" } }],
      }),
    ].join("\n"),
  );

  // 3. Historical completed subagent in Turn 1 + canceled Turn 2 -> Turn 1 subagent stays idle, never wakes up canceled
  const histCancelId = "3333cccc-3333-3333-3333-333333333333";
  const histCancelDir = path.join(brainDir, histCancelId, ".system_generated", "logs");
  fs.mkdirSync(histCancelDir, { recursive: true });
  fs.writeFileSync(
    path.join(histCancelDir, "transcript.jsonl"),
    [
      JSON.stringify({
        step_index: 0,
        source: "USER_EXPLICIT",
        type: "USER_INPUT",
        status: "DONE",
        created_at: now,
        content: "<USER_REQUEST>Turno 1: revisar facturas viejas</USER_REQUEST>",
      }),
      JSON.stringify({
        step_index: 1,
        source: "MODEL",
        type: "PLANNER_RESPONSE",
        status: "DONE",
        created_at: now,
        tool_calls: [
          {
            name: "invoke_subagent",
            args: {
              Subagents: [
                {
                  TypeName: "research",
                  Role: "Explorador Viejo Cancel",
                  Prompt: "Buscar facturas de hace 4 horas",
                },
              ],
            },
          },
        ],
      }),
      JSON.stringify({
        step_index: 2,
        source: "SYSTEM",
        type: "GENERIC",
        status: "DONE",
        created_at: now,
        content: '{"conversationId":"bbbb0002-0002-0002-0002-000000000002"}',
      }),
      JSON.stringify({
        step_index: 3,
        source: "SYSTEM",
        type: "SYSTEM_MESSAGE",
        status: "DONE",
        created_at: now,
        content: "<SYSTEM_MESSAGE>sender=bbbb0002-0002-0002-0002-000000000002 completed</SYSTEM_MESSAGE>",
      }),
      JSON.stringify({
        step_index: 4,
        source: "MODEL",
        type: "PLANNER_RESPONSE",
        status: "DONE",
        created_at: now,
        content: "Turno 1 finalizado.",
      }),
      JSON.stringify({
        step_index: 5,
        source: "USER_EXPLICIT",
        type: "USER_INPUT",
        status: "DONE",
        created_at: now,
        content: "<USER_REQUEST>Turno 2: nueva consulta luego cancelada</USER_REQUEST>",
      }),
      JSON.stringify({
        step_index: 6,
        source: "MODEL",
        type: "PLANNER_RESPONSE",
        status: "DONE",
        created_at: now,
        tool_calls: [{ name: "browser", args: { url: "https://odoo.local" } }],
      }),
      JSON.stringify({
        step_index: 7,
        source: "SYSTEM",
        type: "ERROR_MESSAGE",
        status: "ERROR",
        created_at: now,
        content: "User cancelled agent execution.",
      }),
    ].join("\n"),
  );

  // 4. Hook Stop USER_CANCELLED (fullyIdle: false) -> PostInvocation -> PostToolUse preserves canceled + turnActive:false
  const hookCancelId = "4444dddd-4444-4444-4444-444444444444";
  const hookCancelDir = path.join(brainDir, hookCancelId, ".system_generated", "logs");
  fs.mkdirSync(hookCancelDir, { recursive: true });
  fs.writeFileSync(
    path.join(hookCancelDir, "transcript.jsonl"),
    [
      JSON.stringify({
        step_index: 0,
        source: "USER_EXPLICIT",
        type: "USER_INPUT",
        status: "DONE",
        created_at: now,
        content: "<USER_REQUEST>Conciliación bancaria Odoo</USER_REQUEST>",
      }),
      JSON.stringify({
        step_index: 1,
        source: "MODEL",
        type: "PLANNER_RESPONSE",
        status: "RUNNING",
        created_at: now,
        tool_calls: [{ name: "browser", args: {} }],
      }),
    ].join("\n"),
  );

  const runHook = (payload) =>
    new Promise((resolve, reject) => {
      const hp = spawn("node", [path.join(rootDir, "scripts", "telemetry-hook.mjs")], {
        env: isolatedTestEnv(tempRoot),
        stdio: ["pipe", "pipe", "pipe"],
      });
      let out = "";
      hp.stdout.on("data", (d) => (out += d.toString()));
      hp.on("close", (code) => (code === 0 ? resolve(out) : reject(new Error(`hook exit ${code}`))));
      hp.stdin.write(JSON.stringify(payload));
      hp.stdin.end();
    });

  await runHook({
    hookEventName: "PreToolUse",
    conversationId: hookCancelId,
    lastUserInput: "Conciliación bancaria Odoo",
    toolCall: { name: "browser", args: {} },
  });
  await runHook({
    hookEventName: "Stop",
    conversationId: hookCancelId,
    terminationReason: "USER_CANCELLED",
    fullyIdle: false,
  });
  await runHook({
    hookEventName: "PostInvocation",
    conversationId: hookCancelId,
  });
  await runHook({
    hookEventName: "PostToolUse",
    conversationId: hookCancelId,
    toolCall: { name: "browser", args: {} },
  });

  const store = JSON.parse(
    fs.readFileSync(path.join(tempRoot, ".gemini", "ai-office-telemetry", "live-sessions.json"), "utf8"),
  );
  assert.equal(store.sessions[hookCancelId]?.status, "canceled");
  assert.equal(store.sessions[hookCancelId]?.turnActive, false);
  assert.equal(store.sessions[hookCancelId]?.activeTool, null);

  const proc = spawn("node", [path.join(rootDir, "dist", "server.mjs"), "--data-dir", dataDir], {
    env: isolatedTestEnv(tempRoot, { BRAIN_DIR: brainDir, SIDECARS_DIR: emptySidecars }),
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
      clientInfo: { name: "v130-regression", version: "1.3.0" },
    });

    const snapRes = await rpc("tools/call", { name: "app_get_office_snapshot", arguments: {} });
    const snap = snapRes.result.structuredContent;

    const txCanceled = snap.agents.find((a) => a.conversationId === txCancelId);
    assert.ok(txCanceled, "Expected transcript-canceled agent");
    assert.equal(txCanceled.status, "canceled");
    assert.equal(txCanceled.errorMessage, null);
    assert.equal(txCanceled.currentAction, "💥 Solicitud cancelada");

    const hookCanceled = snap.agents.find((a) => a.conversationId === hookCancelId);
    assert.ok(hookCanceled, "Expected hook-canceled agent");
    assert.equal(hookCanceled.status, "canceled");
    assert.equal(hookCanceled.turnState, "canceled");
    assert.equal(hookCanceled.currentAction, "💥 Solicitud cancelada");

    // Historical subagents from older turns must remain idle and never wake up in snapshot.agents
    const histRunAgent = snap.agents.find((a) => a.conversationId === histRunId);
    assert.ok(histRunAgent, "Expected active Turn 2 parent agent");
    assert.equal(histRunAgent.status, "working");

    const histCancelAgent = snap.agents.find((a) => a.conversationId === histCancelId);
    assert.ok(histCancelAgent, "Expected canceled Turn 2 parent agent");
    assert.equal(histCancelAgent.status, "canceled");

    const wokenHistRunSubs = snap.agents.filter(
      (a) => a.parentConversationId === histRunId && a.status !== "idle",
    );
    assert.equal(wokenHistRunSubs.length, 0, "Historical Turn 1 subagent must not wake up when Turn 2 runs");

    const wokenHistCancelSubs = snap.agents.filter(
      (a) => a.parentConversationId === histCancelId && a.status !== "idle",
    );
    assert.equal(
      wokenHistCancelSubs.length,
      0,
      "Historical Turn 1 subagent must not wake up when Turn 2 cancels",
    );

    const histRunDetail = await rpc("tools/call", {
      name: "app_get_conversation_detail",
      arguments: { agentId: histRunId },
    });
    assert.equal(histRunDetail.result.structuredContent.found, true);
    assert.equal(histRunDetail.result.structuredContent.invokedSubagents.length, 1);
    assert.equal(histRunDetail.result.structuredContent.invokedSubagents[0].status, "idle");

    const histCancelDetail = await rpc("tools/call", {
      name: "app_get_conversation_detail",
      arguments: { agentId: histCancelId },
    });
    assert.equal(histCancelDetail.result.structuredContent.found, true);
    assert.equal(histCancelDetail.result.structuredContent.invokedSubagents.length, 1);
    assert.equal(histCancelDetail.result.structuredContent.invokedSubagents[0].status, "idle");

    // Verify Demo Mode also keeps automations separate from agents and counts/zones
    const demoRes = await rpc("tools/call", {
      name: "open_ai_office",
      arguments: { mode: "demo", view: "expanded" },
    });
    const demoSnap = demoRes.result.structuredContent;
    assert.equal(demoSnap.dataMode, "demo");
    assert.equal(demoSnap.agents.filter((a) => a.zone === "automatizaciones").length, 0);
    assert.equal(demoSnap.automations.length, 2);
    assert.equal(demoSnap.counts.total, demoSnap.agents.length);
    assert.deepEqual(
      demoSnap.zones.map((z) => z.id),
      ["principal", "odoo", "cisco", "creativo"],
    );
  } finally {
    proc.kill("SIGTERM");
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});

test("v1.3.0: internal schedule tool calls with DurationSeconds produce 0 automations", async () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "ai-office-v130-timers-"));
  const brainDir = path.join(tempRoot, "brain");
  const dataDir = path.join(tempRoot, "data");
  const emptySidecars = path.join(tempRoot, "sidecars");
  fs.mkdirSync(emptySidecars, { recursive: true });

  const now = new Date().toISOString();
  const timerConvId = "ffff6666-6666-6666-6666-666666666666";
  const timerDir = path.join(brainDir, timerConvId, ".system_generated", "logs");
  fs.mkdirSync(timerDir, { recursive: true });
  fs.writeFileSync(
    path.join(timerDir, "transcript.jsonl"),
    [
      JSON.stringify({
        step_index: 0,
        source: "USER_EXPLICIT",
        type: "USER_INPUT",
        status: "DONE",
        created_at: now,
        content: "<USER_REQUEST>Coordinar swarm y vigilar tareas</USER_REQUEST>",
      }),
      JSON.stringify({
        step_index: 1,
        source: "MODEL",
        type: "PLANNER_RESPONSE",
        status: "RUNNING",
        created_at: now,
        tool_calls: [
          {
            name: "schedule",
            args: {
              DurationSeconds: 180,
              Prompt: "[monitor] tick: check active swarm workers",
            },
          },
          {
            name: "schedule",
            args: {
              DurationSeconds: 45,
              Prompt: "Check task-979 status and notify coordinator",
            },
          },
        ],
      }),
    ].join("\n"),
  );

  const proc = spawn("node", [path.join(rootDir, "dist", "server.mjs"), "--data-dir", dataDir], {
    env: isolatedTestEnv(tempRoot, { BRAIN_DIR: brainDir, SIDECARS_DIR: emptySidecars }),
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
      clientInfo: { name: "v130-timers", version: "1.3.0" },
    });

    const snapRes = await rpc("tools/call", { name: "app_get_office_snapshot", arguments: {} });
    const snap = snapRes.result.structuredContent;
    assert.equal(snap.automations.length, 0, "Internal DurationSeconds schedule calls must produce 0 automations");
    assert.equal(
      snap.agents.filter((a) => a.zone === "automatizaciones").length,
      0,
      "snapshot.agents must have 0 automatizaciones entries",
    );
  } finally {
    proc.kill("SIGTERM");
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});

// Shared isolated harness for real-world Windows cancel & completion lifecycle tests (Paths A–F)
function createIsolatedOfficeHarness(prefix) {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  const brainDir = path.join(tempRoot, "brain");
  const dataDir = path.join(tempRoot, "data");
  const sidecarsDir = path.join(tempRoot, "sidecars");
  fs.mkdirSync(brainDir, { recursive: true });
  fs.mkdirSync(dataDir, { recursive: true });
  fs.mkdirSync(sidecarsDir, { recursive: true });

  const runHook = (payload) =>
    new Promise((resolve, reject) => {
      const hp = spawn("node", [path.join(rootDir, "scripts", "telemetry-hook.mjs")], {
        env: isolatedTestEnv(tempRoot, { BRAIN_DIR: brainDir }),
        stdio: ["pipe", "pipe", "pipe"],
      });
      let out = "";
      hp.stdout.on("data", (d) => (out += d.toString()));
      hp.on("close", (code) => (code === 0 ? resolve(out) : reject(new Error(`hook exit ${code}`))));
      hp.stdin.write(JSON.stringify(payload));
      hp.stdin.end();
    });

  const readTelemetryStore = () =>
    JSON.parse(fs.readFileSync(path.join(tempRoot, ".gemini", "ai-office-telemetry", "live-sessions.json"), "utf8"));

  const startServer = async (clientName) => {
    const proc = spawn("node", [path.join(rootDir, "dist", "server.mjs"), "--data-dir", dataDir], {
      env: isolatedTestEnv(tempRoot, { BRAIN_DIR: brainDir, SIDECARS_DIR: sidecarsDir }),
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

    await rpc("initialize", {
      protocolVersion: "2025-03-26",
      capabilities: {},
      clientInfo: { name: clientName, version: "1.3.0" },
    });

    const getSnapshot = async () => {
      const res = await rpc("tools/call", { name: "app_get_office_snapshot", arguments: {} });
      return res.result.structuredContent;
    };

    return { proc, rpc, getSnapshot };
  };

  const cleanup = () => {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  };

  return { tempRoot, brainDir, dataDir, sidecarsDir, runHook, readTelemetryStore, startServer, cleanup };
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

test("Windows Cancel Path A: Stop with fullyIdle:false stays working (no false explosion), while explicit USER_CANCELLED + fullyIdle:false produces canceled", async () => {
  const h = createIsolatedOfficeHarness("ai-office-win-path-a-");
  const bgConvId = "a1000000-0000-0000-0000-000000000001";
  const cancelConvId = "a1000000-0000-0000-0000-000000000002";
  let srv = null;

  try {
    // 1. Background task / subagent wait (fullyIdle: false, NO cancel signal) -> MUST stay working!
    await h.runHook({
      hookEventName: "PreInvocation",
      conversationId: bgConvId,
      lastUserInput: "auditar finanzas odoo",
    });
    await h.runHook({
      hookEventName: "Stop",
      conversationId: bgConvId,
      fullyIdle: false,
    });

    // 2. Real cancel (terminationReason: USER_CANCELLED even with fullyIdle: false) -> canceled!
    await h.runHook({
      hookEventName: "PreInvocation",
      conversationId: cancelConvId,
      lastUserInput: "hola",
    });
    await h.runHook({
      hookEventName: "Stop",
      conversationId: cancelConvId,
      fullyIdle: false,
      terminationReason: "USER_CANCELLED",
    });

    const store = h.readTelemetryStore();
    assert.equal(store.sessions[bgConvId]?.status, "working");
    assert.equal(store.sessions[bgConvId]?.turnActive, true);
    assert.equal(store.sessions[cancelConvId]?.status, "canceled");
    assert.equal(store.sessions[cancelConvId]?.turnActive, false);

    srv = await h.startServer("win-path-a");
    const snap = await srv.getSnapshot();
    const bgAgent = snap.agents.find((a) => a.conversationId === bgConvId);
    const canceledAgent = snap.agents.find((a) => a.conversationId === cancelConvId);
    assert.equal(bgAgent?.status, "working", "fullyIdle:false without cancel reason must NEVER falsely explode");
    assert.equal(canceledAgent?.status, "canceled");
    assert.equal(canceledAgent?.currentAction, "💥 Solicitud cancelada");
  } finally {
    if (srv) srv.proc.kill("SIGTERM");
    h.cleanup();
  }
});

test("Windows Cancel Path B: Stop with explicit cancel record in transcript + late PostInvocation teardown keeps canceled", async () => {
  const h = createIsolatedOfficeHarness("ai-office-win-path-b-");
  const convId = "b1000000-0000-0000-0000-000000000001";
  const now = new Date().toISOString();
  let srv = null;

  try {
    const logsDir = path.join(h.brainDir, convId, ".system_generated", "logs");
    fs.mkdirSync(logsDir, { recursive: true });
    const txPath = path.join(logsDir, "transcript.jsonl");
    fs.writeFileSync(
      txPath,
      [
        JSON.stringify({
          step_index: 0,
          source: "USER_EXPLICIT",
          type: "USER_INPUT",
          status: "DONE",
          created_at: now,
          content: "<USER_REQUEST>hola</USER_REQUEST>",
        }),
        JSON.stringify({
          step_index: 1,
          source: "SYSTEM",
          type: "SYSTEM_MESSAGE",
          status: "DONE",
          created_at: now,
          content: "User cancelled agent execution.",
        }),
      ].join("\n") + "\n",
    );

    await h.runHook({
      hookEventName: "PreInvocation",
      conversationId: convId,
      lastUserInput: "hola",
      transcriptPath: txPath,
    });
    await h.runHook({
      hookEventName: "Stop",
      conversationId: convId,
      transcriptPath: txPath,
    });
    await sleep(10);
    await h.runHook({
      hookEventName: "PostInvocation",
      conversationId: convId,
    });

    const store = h.readTelemetryStore();
    assert.equal(store.sessions[convId]?.status, "canceled");
    assert.equal(store.sessions[convId]?.turnActive, false);

    srv = await h.startServer("win-path-b");
    const snap = await srv.getSnapshot();
    const agent = snap.agents.find((a) => a.conversationId === convId);
    assert.ok(agent, "Expected Path B canceled agent");
    assert.equal(agent.status, "canceled");
    assert.equal(agent.turnState, "canceled");
    assert.equal(agent.currentAction, "💥 Solicitud cancelada");
  } finally {
    if (srv) srv.proc.kill("SIGTERM");
    h.cleanup();
  }
});

test("Windows Cancel Path C: PostInvocation with Go/gRPC context canceled error and NO Stop produces canceled", async () => {
  const h = createIsolatedOfficeHarness("ai-office-win-path-c-");
  const convId = "c1000000-0000-0000-0000-000000000001";
  let srv = null;

  try {
    await h.runHook({
      hookEventName: "PreInvocation",
      conversationId: convId,
      lastUserInput: "hola",
    });
    await h.runHook({
      hookEventName: "PostInvocation",
      conversationId: convId,
      error: "rpc error: code = Canceled desc = context canceled",
    });

    const store = h.readTelemetryStore();
    assert.equal(store.sessions[convId]?.status, "canceled");
    assert.equal(store.sessions[convId]?.turnActive, false);
    assert.equal(store.sessions[convId]?.phase, "stopped");

    srv = await h.startServer("win-path-c");
    const snap = await srv.getSnapshot();
    const agent = snap.agents.find((a) => a.conversationId === convId);
    assert.ok(agent, "Expected Path C conversation agent in snapshot");
    assert.equal(agent.status, "canceled");
    assert.equal(agent.turnState, "canceled");
    assert.equal(agent.currentAction, "💥 Solicitud cancelada");
    assert.equal(snap.counts.canceled, 1);
  } finally {
    if (srv) srv.proc.kill("SIGTERM");
    h.cleanup();
  }
});

test("Windows Execution Path D: 2.5s pause between multi-step PostToolUse/PostInvocation hooks stays working (ZERO false explosions mid-task)", async () => {
  const h = createIsolatedOfficeHarness("ai-office-win-path-d-");
  const convId = "d1000000-0000-0000-0000-000000000001";
  const now = new Date().toISOString();
  let srv = null;

  try {
    const logsDir = path.join(h.brainDir, convId, ".system_generated", "logs");
    fs.mkdirSync(logsDir, { recursive: true });
    const txPath = path.join(logsDir, "transcript.jsonl");
    fs.writeFileSync(
      txPath,
      JSON.stringify({
        step_index: 0,
        source: "USER_EXPLICIT",
        type: "USER_INPUT",
        status: "DONE",
        created_at: now,
        content: "<USER_REQUEST>revisar facturas en odoo</USER_REQUEST>",
      }) + "\n",
    );

    await h.runHook({
      hookEventName: "PreInvocation",
      conversationId: convId,
      lastUserInput: "revisar facturas en odoo",
      transcriptPath: txPath,
    });
    await h.runHook({
      hookEventName: "PreToolUse",
      conversationId: convId,
      toolCall: { name: "browser", args: {} },
    });
    await h.runHook({
      hookEventName: "PostToolUse",
      conversationId: convId,
      toolCall: { name: "browser", args: {} },
    });

    // Normal 2.5s LLM pause between tool result and next model step MUST stay working!
    await sleep(2400);

    srv = await h.startServer("win-path-d");
    const snap = await srv.getSnapshot();
    const agent = snap.agents.find((a) => a.conversationId === convId);
    assert.ok(agent, "Expected Path D conversation agent in snapshot");
    assert.equal(agent.status, "working", "Normal pause between tools must NEVER falsely explode");
    assert.equal(snap.counts.canceled, 0);
  } finally {
    if (srv) srv.proc.kill("SIGTERM");
    h.cleanup();
  }
});

test("Windows Cancel Path E: sibling .pb with explicit cancel text triggers canceled, while plain .pb flush during thinking stays working", async () => {
  const h = createIsolatedOfficeHarness("ai-office-win-path-e-");
  const thinkConvId = "e1000000-0000-0000-0000-000000000001";
  const cancelConvId = "e1000000-0000-0000-0000-000000000002";
  const now = new Date().toISOString();
  let srv = null;

  try {
    const conversationsDir = path.join(h.tempRoot, "conversations");
    fs.mkdirSync(conversationsDir, { recursive: true });

    for (const [id, prompt, pbContent] of [
      [
        thinkConvId,
        "pensar plan de auditoria",
        Buffer.from([0x0a, 0x04, 0x70, 0x6c, 0x61, 0x6e, 0x10, 0x02, 0x18, 0x01]),
      ],
      [
        cancelConvId,
        "revisar balance general",
        Buffer.from("revisar balance general\nUser cancelled agent execution.\n", "latin1"),
      ],
    ]) {
      const logsDir = path.join(h.brainDir, id, ".system_generated", "logs");
      fs.mkdirSync(logsDir, { recursive: true });
      const txPath = path.join(logsDir, "transcript.jsonl");
      fs.writeFileSync(
        txPath,
        JSON.stringify({
          step_index: 0,
          source: "USER_EXPLICIT",
          type: "USER_INPUT",
          status: "DONE",
          created_at: now,
          content: `<USER_REQUEST>${prompt}</USER_REQUEST>`,
        }) + "\n",
      );
      fs.writeFileSync(path.join(conversationsDir, `${id}.pb`), pbContent);
    }

    srv = await h.startServer("win-path-e");
    const snap = await srv.getSnapshot();
    const thinkAgent = snap.agents.find((a) => a.conversationId === thinkConvId);
    const canceledAgent = snap.agents.find((a) => a.conversationId === cancelConvId);
    assert.equal(thinkAgent?.status, "working", "Binary .pb flush during LLM thinking must NEVER falsely explode");
    assert.equal(canceledAgent?.status, "canceled", "Explicit cancel string in sibling .pb must trigger canceled");
    assert.equal(canceledAgent?.currentAction, "💥 Solicitud cancelada");
  } finally {
    if (srv) srv.proc.kill("SIGTERM");
    h.cleanup();
  }
});

test("Windows Normal Completion Path F: answered PLANNER_RESPONSE + PreInvocation -> PostInvocation -> Stop produces idle (zero false explosion)", async () => {
  const h = createIsolatedOfficeHarness("ai-office-win-path-f-");
  const convId = "f1000000-0000-0000-0000-000000000001";
  const now = new Date().toISOString();
  let srv = null;

  try {
    const logsDir = path.join(h.brainDir, convId, ".system_generated", "logs");
    fs.mkdirSync(logsDir, { recursive: true });
    const txPath = path.join(logsDir, "transcript.jsonl");
    fs.writeFileSync(
      txPath,
      [
        JSON.stringify({
          step_index: 0,
          source: "USER_EXPLICIT",
          type: "USER_INPUT",
          status: "DONE",
          created_at: now,
          content: "<USER_REQUEST>hola</USER_REQUEST>",
        }),
        JSON.stringify({
          step_index: 1,
          source: "MODEL",
          type: "PLANNER_RESPONSE",
          status: "DONE",
          created_at: now,
          content: "¡Hola! Todo listo y funcionando sin ningún error.",
        }),
      ].join("\n") + "\n",
    );

    await h.runHook({
      hookEventName: "PreInvocation",
      conversationId: convId,
      lastUserInput: "hola",
      transcriptPath: txPath,
    });
    await h.runHook({
      hookEventName: "PostInvocation",
      conversationId: convId,
    });
    await h.runHook({
      hookEventName: "Stop",
      conversationId: convId,
      transcriptPath: txPath,
    });

    const store = h.readTelemetryStore();
    assert.equal(store.sessions[convId]?.status, "idle");
    assert.equal(store.sessions[convId]?.turnActive, false);

    srv = await h.startServer("win-path-f");
    const snap = await srv.getSnapshot();
    const agent = snap.agents.find((a) => a.conversationId === convId);
    assert.ok(agent, "Expected Path F completed conversation agent in snapshot");
    assert.equal(agent.status, "idle", "Completed turn with final PLANNER_RESPONSE must be idle, NOT canceled");
    assert.equal(agent.turnState, "idle");
    assert.notEqual(agent.currentAction, "💥 Solicitud cancelada");
    assert.equal(snap.counts.canceled, 0, "Normal completion must produce 0 canceled agents");
  } finally {
    if (srv) srv.proc.kill("SIGTERM");
    h.cleanup();
  }
});

async function loadServerTsModule(tsRelPath, tempDir, outName) {
  const outFile = path.join(tempDir, outName);
  await esbuild.build({
    entryPoints: [path.join(rootDir, tsRelPath)],
    outfile: outFile,
    bundle: true,
    platform: "node",
    target: "node20",
    format: "esm",
    packages: "external",
  });
  return import(pathToFileURL(outFile).href);
}

test("v1.5.0: plugin.json and package.json both report version 1.5.0", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(rootDir, "plugin.json"), "utf8"));
  const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, "package.json"), "utf8"));
  assert.equal(manifest.version, "1.5.0");
  assert.equal(pkg.version, "1.5.0");
});

test("v1.4.0 EnvironmentService: seasonal BO/Camba dates, UTC-4 lunch hour, calendar-day explosion reset & dundie-survivor, offline weather fallback", async () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "ai-office-v140-env-"));
  const dataDir = path.join(tempRoot, "data");
  const prevDisableNet = process.env.AI_OFFICE_DISABLE_NET;
  process.env.AI_OFFICE_DISABLE_NET = "1";

  try {
    const { EnvironmentService } = await loadServerTsModule(
      "src/server/environment-service.ts",
      tempRoot,
      "env-service.mjs",
    );
    const envSvc = new EnvironmentService(dataDir);

    // 1. Seasonal dates (evaluated in Bolivia UTC-4)
    const sep17 = envSvc.getSeasonalState(undefined, new Date("2026-09-17T16:00:00Z"));
    assert.equal(sep17.eventId, "santa_cruz_24sep");
    assert.equal(sep17.phase, "decorating");

    const sep24 = envSvc.getSeasonalState(undefined, new Date("2026-09-24T16:00:00Z"));
    assert.equal(sep24.eventId, "santa_cruz_24sep");
    assert.equal(sep24.phase, "decorated");

    const aug06 = envSvc.getSeasonalState(undefined, new Date("2026-08-06T16:00:00Z"));
    assert.equal(aug06.eventId, "patria_bo_6ago");
    assert.equal(aug06.phase, "decorated");

    const dec18 = envSvc.getSeasonalState(undefined, new Date("2026-12-18T16:00:00Z"));
    assert.equal(dec18.eventId, "navidad");
    assert.equal(dec18.phase, "decorating");
    assert.equal(dec18.isCasualFriday, true);

    // 2. Bolivia lunch hour (UTC-4): 16:45 UTC = 12:45 BO (true); 18:10 UTC = 14:10 BO (false)
    const lunchOn = envSvc.getSeasonalState(undefined, new Date("2026-09-15T16:45:00Z"));
    assert.equal(lunchOn.boliviaTimeHHMM, "12:45");
    assert.equal(lunchOn.isBoliviaLunchHour, true);

    const lunchOff = envSvc.getSeasonalState(undefined, new Date("2026-09-15T18:10:00Z"));
    assert.equal(lunchOff.boliviaTimeHHMM, "14:10");
    assert.equal(lunchOff.isBoliviaLunchHour, false);

    // 3. Offline weather fallback
    const weather = envSvc.getWeatherState(undefined, new Date("2026-09-15T16:45:00Z"));
    assert.equal(weather.cityLabel, "Santa Cruz, BO");
    assert.equal(weather.source, "fallback-bo");
    assert.equal(weather.isDay, true);

    // 4. Calendar-day explosion streak counter, reset to 0 on explosion, and dundie-survivor unlock at 3
    const baseSnap = {
      generatedAt: "2026-09-10T16:00:00Z",
      dataMode: "live",
      liveAvailable: true,
      brainDirs: [],
      preferences: {
        viewMode: "expanded",
        dataMode: "live",
        watchAllApps: true,
        customBrainDir: null,
        activeZoneFilter: "all",
        hidePausedAutomations: false,
        soundAlerts: false,
      },
      counts: { total: 0, working: 0, idle: 0, error: 0, canceled: 0 },
      zones: [],
      agents: [],
      automations: [],
      recentEvents: [],
    };

    const statsDay0 = envSvc.syncSnapshotStats(baseSnap, new Date("2026-09-10T16:00:00Z"));
    assert.equal(statsDay0.daysWithoutExplosion, 0);

    const statsDay3 = envSvc.syncSnapshotStats(baseSnap, new Date("2026-09-13T16:00:00Z"));
    assert.equal(statsDay3.daysWithoutExplosion, 3);
    assert.equal(statsDay3.bestDaysWithoutExplosion, 3);

    const afterExp1 = envSvc.recordExplosion(new Date("2026-09-13T17:00:00Z"));
    assert.equal(afterExp1.daysWithoutExplosion, 0);
    assert.equal(afterExp1.bestDaysWithoutExplosion, 3);
    assert.equal(afterExp1.totalExplosions, 1);
    assert.equal(afterExp1.lastExplosionDateBo, "2026-09-13");
    const survivor1 = afterExp1.dundies.find((d) => d.id === "dundie-survivor");
    assert.equal(survivor1?.progress, 1);
    assert.equal(survivor1?.unlocked, false);

    const statsDay5 = envSvc.syncSnapshotStats(baseSnap, new Date("2026-09-15T16:00:00Z"));
    assert.equal(statsDay5.daysWithoutExplosion, 2);

    envSvc.recordExplosion(new Date("2026-09-15T17:00:00Z"));
    const afterExp3 = envSvc.recordExplosion(new Date("2026-09-15T18:00:00Z"));
    assert.equal(afterExp3.daysWithoutExplosion, 0);
    assert.equal(afterExp3.totalExplosions, 3);
    const survivor3 = afterExp3.dundies.find((d) => d.id === "dundie-survivor");
    assert.equal(survivor3?.target, 3);
    assert.equal(survivor3?.progress, 3);
    assert.equal(survivor3?.unlocked, true);
    assert.ok(survivor3?.unlockedAt, "dundie-survivor must record unlockedAt timestamp");
  } finally {
    if (prevDisableNet === undefined) delete process.env.AI_OFFICE_DISABLE_NET;
    else process.env.AI_OFFICE_DISABLE_NET = prevDisableNet;
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});

test("v1.4.0 BrainWatcher & MCP: turnTimeline, awaitingConfirmation, strict isSwarm, preference persistence, and app_record_explosion", async () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "ai-office-v140-mcp-"));
  const brainDir = path.join(tempRoot, "brain");
  const dataDir = path.join(tempRoot, "data");
  const sidecarsDir = path.join(tempRoot, "sidecars");
  fs.mkdirSync(brainDir, { recursive: true });
  fs.mkdirSync(dataDir, { recursive: true });
  fs.mkdirSync(sidecarsDir, { recursive: true });

  const nowMs = Date.now();
  const isoAt = (offsetMs) => new Date(nowMs + offsetMs).toISOString();

  const writeTranscript = (convId, lines) => {
    const logsDir = path.join(brainDir, convId, ".system_generated", "logs");
    fs.mkdirSync(logsDir, { recursive: true });
    fs.writeFileSync(
      path.join(logsDir, "transcript.jsonl"),
      lines.map((l) => JSON.stringify(l)).join("\n") + "\n",
      "utf8",
    );
  };

  // 1. Timeline & non-question completed turn -> desk-odoo-finanzas (idle, awaitingConfirmation=false, isSwarm=false)
  const timelineConvId = "14000001-0000-0000-0000-000000000001";
  writeTranscript(timelineConvId, [
    {
      step_index: 0,
      source: "USER_EXPLICIT",
      type: "USER_INPUT",
      status: "DONE",
      created_at: isoAt(-6000),
      content: "<USER_REQUEST>Generar balance de contabilidad en Odoo</USER_REQUEST>",
    },
    {
      step_index: 1,
      source: "MODEL",
      type: "PLANNER_RESPONSE",
      status: "DONE",
      created_at: isoAt(-4000),
      content: "",
      tool_calls: [{ name: "run_command", args: { CommandLine: "python3 balance.py" } }],
    },
    {
      step_index: 2,
      source: "MODEL",
      type: "PLANNER_RESPONSE",
      status: "DONE",
      created_at: isoAt(-1000),
      content: "Balance contable generado correctamente.",
    },
  ]);

  // 2. Active ask_question tool -> desk-odoo-qa (working, awaitingConfirmation=true, isSwarm=false)
  const askToolConvId = "14000002-0000-0000-0000-000000000002";
  writeTranscript(askToolConvId, [
    {
      step_index: 0,
      source: "USER_EXPLICIT",
      type: "USER_INPUT",
      status: "DONE",
      created_at: isoAt(-3000),
      content: "<USER_REQUEST>Auditar QA en Odoo ERP</USER_REQUEST>",
    },
    {
      step_index: 1,
      source: "MODEL",
      type: "PLANNER_RESPONSE",
      status: "RUNNING",
      created_at: isoAt(-1000),
      tool_calls: [{ name: "ask_question", args: { questions: [{ question: "¿Aplicar parche QA?" }] } }],
    },
  ]);

  // 3. Final response ending with '?' -> desk-cisco-revisor (idle, awaitingConfirmation=true, isSwarm=false)
  const questionReplyConvId = "14000003-0000-0000-0000-000000000003";
  writeTranscript(questionReplyConvId, [
    {
      step_index: 0,
      source: "USER_EXPLICIT",
      type: "USER_INPUT",
      status: "DONE",
      created_at: isoAt(-3500),
      content: "<USER_REQUEST>Revisar ACL Cisco firewall</USER_REQUEST>",
    },
    {
      step_index: 1,
      source: "MODEL",
      type: "PLANNER_RESPONSE",
      status: "DONE",
      created_at: isoAt(-500),
      content: "Revisé las reglas del firewall. ¿Confirmas aplicar esta ACL ahora?",
    },
  ]);

  // 4. Swarm turn via /swarm + swarm tool + invoke_subagent -> isSwarm=true (both parent and invoked subagent)
  const swarmSlashConvId = "14000004-0000-0000-0000-000000000004";
  writeTranscript(swarmSlashConvId, [
    {
      step_index: 0,
      source: "USER_EXPLICIT",
      type: "USER_INPUT",
      status: "DONE",
      created_at: isoAt(-4000),
      content: "<USER_REQUEST>/swarm coordinar diagnóstico BGP en Cisco</USER_REQUEST>",
    },
    {
      step_index: 1,
      source: "MODEL",
      type: "PLANNER_RESPONSE",
      status: "RUNNING",
      created_at: isoAt(-1000),
      tool_calls: [
        { name: "swarm", args: { action: "add", name: "net-worker", brief: "Verificar BGP" } },
        {
          name: "invoke_subagent",
          args: {
            Subagents: [
              { TypeName: "ejecutor-sandbox", Role: "Sandbox Swarm", Prompt: "Probar VLAN 40" },
            ],
          },
        },
      ],
    },
  ]);

  // 5. Swarm turn via post_message without /swarm -> isSwarm=true
  const swarmPostConvId = "14000005-0000-0000-0000-000000000005";
  writeTranscript(swarmPostConvId, [
    {
      step_index: 0,
      source: "USER_EXPLICIT",
      type: "USER_INPUT",
      status: "DONE",
      created_at: isoAt(-2500),
      content: "<USER_REQUEST>Publicar resultado en el tablero compartido</USER_REQUEST>",
    },
    {
      step_index: 1,
      source: "MODEL",
      type: "PLANNER_RESPONSE",
      status: "RUNNING",
      created_at: isoAt(-800),
      tool_calls: [{ name: "post_message", args: { text: "@coordinator [done] listo" } }],
    },
  ]);

  // 6. Normal single-chat tool turn (generate_image) -> desk-creativo-gen (working, isSwarm=false, awaitingConfirmation=false)
  const normalChatConvId = "14000006-0000-0000-0000-000000000006";
  writeTranscript(normalChatConvId, [
    {
      step_index: 0,
      source: "USER_EXPLICIT",
      type: "USER_INPUT",
      status: "DONE",
      created_at: isoAt(-2000),
      content: "<USER_REQUEST>Generar icono SVG minimalista</USER_REQUEST>",
    },
    {
      step_index: 1,
      source: "MODEL",
      type: "PLANNER_RESPONSE",
      status: "RUNNING",
      created_at: isoAt(-600),
      tool_calls: [{ name: "generate_image", args: { ImageName: "office_badge" } }],
    },
  ]);

  const spawnServer = () => {
    const proc = spawn("node", [path.join(rootDir, "dist", "server.mjs"), "--data-dir", dataDir], {
      env: isolatedTestEnv(tempRoot, {
        BRAIN_DIR: brainDir,
        SIDECARS_DIR: sidecarsDir,
      }),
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
    return { proc, rpc };
  };

  let srv1 = null;
  let srv2 = null;

  try {
    srv1 = spawnServer();
    const initRes = await srv1.rpc("initialize", {
      protocolVersion: "2025-03-26",
      capabilities: {},
      clientInfo: { name: "v150-test", version: "1.5.0" },
    });
    assert.equal(initRes.result.serverInfo.version, "1.5.0");

    const toolsRes = await srv1.rpc("tools/list");
    const explosionTool = toolsRes.result.tools.find((t) => t.name === "app_record_explosion");
    assert.ok(explosionTool, "app_record_explosion tool must be registered");
    assert.deepEqual(explosionTool._meta.ui.visibility, ["app"]);

    const snapRes = await srv1.rpc("tools/call", { name: "app_get_office_snapshot", arguments: {} });
    const snap = snapRes.result.structuredContent;

    // Fallback offline weather check
    assert.equal(snap.weather?.cityLabel, "Santa Cruz, BO");
    assert.equal(snap.weather?.source, "fallback-bo");

    // awaitingConfirmation checks
    const askAgent = snap.agents.find((a) => a.conversationId === askToolConvId);
    assert.equal(askAgent?.awaitingConfirmation, true, "ask_question tool must set awaitingConfirmation=true");
    assert.equal(askAgent?.isSwarm, false);

    const questionAgent = snap.agents.find((a) => a.conversationId === questionReplyConvId);
    assert.equal(
      questionAgent?.awaitingConfirmation,
      true,
      "final response ending with '?' must set awaitingConfirmation=true",
    );
    assert.equal(questionAgent?.isSwarm, false);

    const timelineAgent = snap.agents.find((a) => a.conversationId === timelineConvId);
    assert.equal(timelineAgent?.awaitingConfirmation, false);
    assert.equal(timelineAgent?.isSwarm, false);

    // Strict isSwarm checks
    const swarmSlashAgent = snap.agents.find((a) => a.conversationId === swarmSlashConvId);
    assert.equal(swarmSlashAgent?.isSwarm, true, "/swarm turn must set isSwarm=true");

    const swarmSubagent = snap.agents.find(
      (a) => a.parentConversationId === swarmSlashConvId && a.isSubagent,
    );
    assert.equal(swarmSubagent?.isSwarm, true, "invoked subagent under swarm parent must inherit isSwarm=true");

    const swarmPostAgent = snap.agents.find((a) => a.conversationId === swarmPostConvId);
    assert.equal(swarmPostAgent?.isSwarm, true, "post_message tool turn must set isSwarm=true");

    const normalChatAgent = snap.agents.find((a) => a.conversationId === normalChatConvId);
    assert.equal(normalChatAgent?.isSwarm, false, "normal single-chat tool turn must stay isSwarm=false");
    assert.equal(normalChatAgent?.awaitingConfirmation, false);

    // turnTimeline & totalTurnDurationMs in app_get_conversation_detail
    const detailRes = await srv1.rpc("tools/call", {
      name: "app_get_conversation_detail",
      arguments: { agentId: timelineConvId },
    });
    const detail = detailRes.result.structuredContent;
    assert.equal(detail.found, true);
    assert.ok(Array.isArray(detail.turnTimeline) && detail.turnTimeline.length === 3);
    assert.equal(detail.turnTimeline[0].kind, "thinking");
    assert.equal(detail.turnTimeline[1].kind, "tool");
    assert.equal(detail.turnTimeline[2].kind, "reply");
    assert.equal(detail.totalTurnDurationMs, 5000);

    // Preference persistence via app_set_preferences
    const prefsRes = await srv1.rpc("tools/call", {
      name: "app_set_preferences",
      arguments: {
        zoomed: true,
        officeSkin: "cyber_noc",
        seasonalMode: "santa_cruz_24sep",
        weatherLocationMode: "bo",
      },
    });
    const prefsSnap = prefsRes.result.structuredContent;
    assert.equal(prefsSnap.preferences.zoomed, true);
    assert.equal(prefsSnap.preferences.officeSkin, "cyber_noc");
    assert.equal(prefsSnap.preferences.seasonalMode, "santa_cruz_24sep");
    assert.equal(prefsSnap.preferences.weatherLocationMode, "bo");
    assert.equal(prefsSnap.seasonal?.eventId, "santa_cruz_24sep");
    assert.equal(prefsSnap.seasonal?.phase, "decorated");
    assert.equal(prefsSnap.weather?.cityLabel, "Santa Cruz, BO");

    const savedPrefs = JSON.parse(fs.readFileSync(path.join(dataDir, "preferences.json"), "utf8"));
    assert.equal(savedPrefs.zoomed, true);
    assert.equal(savedPrefs.officeSkin, "cyber_noc");
    assert.equal(savedPrefs.seasonalMode, "santa_cruz_24sep");
    assert.equal(savedPrefs.weatherLocationMode, "bo");

    // app_record_explosion resets streak to 0 and unlocks dundie-survivor at 3 explosions
    await srv1.rpc("tools/call", { name: "app_record_explosion", arguments: {} });
    await srv1.rpc("tools/call", { name: "app_record_explosion", arguments: {} });
    const exp3Res = await srv1.rpc("tools/call", { name: "app_record_explosion", arguments: {} });
    const exp3Snap = exp3Res.result.structuredContent;
    assert.equal(exp3Snap.stats?.daysWithoutExplosion, 0);
    assert.equal(exp3Snap.stats?.totalExplosions, 3);
    const survivorTrophy = exp3Snap.stats?.dundies?.find((d) => d.id === "dundie-survivor");
    assert.equal(survivorTrophy?.unlocked, true);
    assert.equal(survivorTrophy?.progress, 3);
    assert.equal(survivorTrophy?.target, 3);

    srv1.proc.kill("SIGTERM");
    srv1 = null;

    // Verify persistence across server restart
    srv2 = spawnServer();
    await srv2.rpc("initialize", {
      protocolVersion: "2025-03-26",
      capabilities: {},
      clientInfo: { name: "v140-restart-check", version: "1.4.0" },
    });
    const reloadRes = await srv2.rpc("tools/call", { name: "app_get_office_snapshot", arguments: {} });
    const reloadSnap = reloadRes.result.structuredContent;
    assert.equal(reloadSnap.preferences.zoomed, true);
    assert.equal(reloadSnap.preferences.officeSkin, "cyber_noc");
    assert.equal(reloadSnap.preferences.seasonalMode, "santa_cruz_24sep");
    assert.equal(reloadSnap.preferences.weatherLocationMode, "bo");
    assert.equal(reloadSnap.stats?.totalExplosions, 3);
    assert.equal(reloadSnap.stats?.daysWithoutExplosion, 0);
  } finally {
    if (srv1) srv1.proc.kill("SIGTERM");
    if (srv2) srv2.proc.kill("SIGTERM");
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});

test("v1.4.0 BrainWatcher resilience: readTextResilient recovers on locked fallback and buildTurnTimeline computes phase durations", async () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "ai-office-v140-bw-"));
  const prevDisableNet = process.env.AI_OFFICE_DISABLE_NET;
  process.env.AI_OFFICE_DISABLE_NET = "1";

  try {
    const { BrainWatcher, buildTurnTimeline, readTextResilient } = await loadServerTsModule(
      "src/server/brain-watcher.ts",
      tempRoot,
      "brain-watcher.mjs",
    );

    const samplePath = path.join(tempRoot, "sample.txt");
    fs.writeFileSync(samplePath, "contenido ok", "utf8");
    assert.equal(readTextResilient(samplePath), "contenido ok");
    assert.equal(readTextResilient(path.join(tempRoot, "missing.txt")), null);

    // Simulate transient EBUSY error on readFileSync while openSync/fstatSync/readSync succeeds
    const origReadFileSync = fs.readFileSync;
    fs.readFileSync = (p, ...rest) => {
      if (p === samplePath) {
        const err = new Error("EBUSY: resource busy or locked");
        err.code = "EBUSY";
        throw err;
      }
      return origReadFileSync.call(fs, p, ...rest);
    };
    try {
      assert.equal(readTextResilient(samplePath), "contenido ok");
    } finally {
      fs.readFileSync = origReadFileSync;
    }

    const baseMs = Date.parse("2026-09-24T16:00:00Z");
    const { turnTimeline, totalTurnDurationMs } = buildTurnTimeline(
      [
        {
          stepIndex: 0,
          type: "USER_INPUT",
          source: "USER_EXPLICIT",
          status: "DONE",
          createdAt: new Date(baseMs).toISOString(),
          summary: "Auditar",
          toolNames: [],
          isError: false,
        },
        {
          stepIndex: 1,
          type: "PLANNER_RESPONSE",
          source: "MODEL",
          status: "DONE",
          createdAt: new Date(baseMs + 1500).toISOString(),
          summary: "Subagentes",
          toolNames: ["invoke_subagent"],
          isError: false,
        },
        {
          stepIndex: 2,
          type: "PLANNER_RESPONSE",
          source: "MODEL",
          status: "RUNNING",
          createdAt: new Date(baseMs + 4000).toISOString(),
          summary: "Ejecutando",
          toolNames: ["browser"],
          isError: false,
        },
      ],
      baseMs + 7000,
    );
    assert.equal(turnTimeline.length, 3);
    assert.equal(turnTimeline[0].kind, "thinking");
    assert.equal(turnTimeline[1].kind, "subagent");
    assert.equal(turnTimeline[2].kind, "tool");
    assert.equal(totalTurnDurationMs, 7000);

    const bw = new BrainWatcher();
    assert.ok(bw);
  } finally {
    if (prevDisableNet === undefined) delete process.env.AI_OFFICE_DISABLE_NET;
    else process.env.AI_OFFICE_DISABLE_NET = prevDisableNet;
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});

test("v1.4.0 Creative Corner: creador-videos skill & generador-imagenes route video tasks to Rincón Creativo", async () => {
  const skillPath = path.join(rootDir, "skills", "creador-videos", "SKILL.md");
  assert.ok(fs.existsSync(skillPath), "Missing skills/creador-videos/SKILL.md");
  const skillMd = fs.readFileSync(skillPath, "utf8");
  assert.match(skillMd, /^---[\s\S]*?name:\s*creador-videos[\s\S]*?---/);
  assert.match(skillMd, /generador-imagenes/);

  const agentMd = fs.readFileSync(path.join(rootDir, "agents", "generador-imagenes.md"), "utf8");
  assert.match(agentMd, /creador-videos/);
  assert.match(agentMd, /videos/i);

  const h = createIsolatedOfficeHarness("ai-office-video-zone-");
  const convId = "99990000-0000-0000-0000-000000000001";
  const now = new Date().toISOString();
  let srv = null;

  try {
    const logsDir = path.join(h.brainDir, convId, ".system_generated", "logs");
    fs.mkdirSync(logsDir, { recursive: true });
    fs.writeFileSync(
      path.join(logsDir, "transcript.jsonl"),
      [
        JSON.stringify({
          step_index: 0,
          source: "USER_EXPLICIT",
          type: "USER_INPUT",
          status: "DONE",
          created_at: now,
          content: "<USER_REQUEST>Crear video promocional con storyboard y ffmpeg para lanzamiento</USER_REQUEST>",
        }),
        JSON.stringify({
          step_index: 1,
          source: "MODEL",
          type: "PLANNER_RESPONSE",
          status: "RUNNING",
          created_at: now,
          tool_calls: [{ name: "run_command", args: { CommandLine: "ffmpeg -i frames/%03d.png out.mp4" } }],
        }),
      ].join("\n") + "\n",
    );

    srv = await h.startServer("video-zone-test");
    const snap = await srv.getSnapshot();
    const creativeAgent = snap.agents.find((a) => a.conversationId === convId);
    assert.ok(creativeAgent, "Expected video task conversation to bind to an office desk");
    assert.equal(creativeAgent.zone, "creativo");
    assert.equal(creativeAgent.deskId, "desk-creativo-gen");
    assert.equal(creativeAgent.currentAction, "🎬 Renderizando video...");
  } finally {
    if (srv) srv.proc.kill("SIGTERM");
    h.cleanup();
  }
});

test("Windows Cancel Path G & Large-Job Safety Guards trigger cancel only on genuine interrupts, never on heavy thinking/async/large tasks", async () => {
  const h = createIsolatedOfficeHarness("ai-office-win-path-g-");
  const stopNoReasonConvId = "99990001-0000-0000-0000-000000000001";
  const midTurnCancelConvId = "99990001-0000-0000-0000-000000000002";
  const largeReplyConvId = "99990001-0000-0000-0000-000000000003";
  const asyncSubagentConvId = "99990001-0000-0000-0000-000000000004";
  const planHandoffConvId = "99990001-0000-0000-0000-000000000005";
  const now = new Date().toISOString();
  let srv = null;

  const writeTx = (convId, lines) => {
    const logsDir = path.join(h.brainDir, convId, ".system_generated", "logs");
    fs.mkdirSync(logsDir, { recursive: true });
    const txPath = path.join(logsDir, "transcript.jsonl");
    fs.writeFileSync(txPath, lines.map((l) => JSON.stringify(l)).join("\n") + "\n", "utf8");
    return txPath;
  };

  try {
    const hooksJson = JSON.parse(fs.readFileSync(path.join(rootDir, "hooks.json"), "utf8"));
    assert.match(hooksJson["ai-office-telemetry"].Stop[0].command, /\$\{PLUGIN_ROOT\}/);

    // 1. Real Windows UI cancel: bare USER_INPUT "hola" -> PreInvocation -> Stop (no terminationReason) -> canceled
    const txPath1 = writeTx(stopNoReasonConvId, [
      {
        step_index: 0,
        source: "USER_EXPLICIT",
        type: "USER_INPUT",
        status: "DONE",
        created_at: now,
        content: "<USER_REQUEST>hola</USER_REQUEST>",
      },
    ]);
    await h.runHook({
      hookEventName: "PreInvocation",
      conversationId: stopNoReasonConvId,
      lastUserInput: "hola",
      transcriptPath: txPath1,
    });
    await h.runHook({
      hookEventName: "Stop",
      conversationId: stopNoReasonConvId,
      transcriptPath: txPath1,
    });

    // 2. Real mid-turn cancel: USER_INPUT -> PLANNER_RESPONSE(view_file) -> PostInvocation -> PreInvocation -> Stop while in_invocation
    const txPath2 = writeTx(midTurnCancelConvId, [
      {
        step_index: 0,
        source: "USER_EXPLICIT",
        type: "USER_INPUT",
        status: "DONE",
        created_at: now,
        content: "<USER_REQUEST>Revisar archivo grande</USER_REQUEST>",
      },
      {
        step_index: 1,
        source: "MODEL",
        type: "PLANNER_RESPONSE",
        status: "DONE",
        created_at: now,
        tool_calls: [{ name: "view_file", args: { AbsolutePath: "/tmp/big.ts" } }],
      },
    ]);
    await h.runHook({
      hookEventName: "PreInvocation",
      conversationId: midTurnCancelConvId,
      lastUserInput: "Revisar archivo grande",
      transcriptPath: txPath2,
    });
    await h.runHook({
      hookEventName: "PostInvocation",
      conversationId: midTurnCancelConvId,
      transcriptPath: txPath2,
    });
    await h.runHook({
      hookEventName: "PreInvocation",
      conversationId: midTurnCancelConvId,
      transcriptPath: txPath2,
    });
    await h.runHook({
      hookEventName: "Stop",
      conversationId: midTurnCancelConvId,
      transcriptPath: txPath2,
    });

    // 3. Large-Job Guard B: >45 KB final PLANNER_RESPONSE + PostInvocation + Stop (no reason) -> idle (ZERO explosion)
    const hugeReply = "Detalle completo del análisis arquitectónico.\n" + "x".repeat(48 * 1024);
    const txPath3 = writeTx(largeReplyConvId, [
      {
        step_index: 0,
        source: "USER_EXPLICIT",
        type: "USER_INPUT",
        status: "DONE",
        created_at: now,
        content: "<USER_REQUEST>Reportes finanzas contabilidad balance mayor</USER_REQUEST>",
      },
      {
        step_index: 1,
        source: "MODEL",
        type: "PLANNER_RESPONSE",
        status: "DONE",
        created_at: now,
        content: hugeReply,
      },
    ]);
    await h.runHook({
      hookEventName: "PreInvocation",
      conversationId: largeReplyConvId,
      lastUserInput: "Reportes finanzas contabilidad balance mayor",
      transcriptPath: txPath3,
    });
    await h.runHook({
      hookEventName: "PostInvocation",
      conversationId: largeReplyConvId,
      transcriptPath: txPath3,
    });
    await h.runHook({
      hookEventName: "Stop",
      conversationId: largeReplyConvId,
      transcriptPath: txPath3,
    });

    // 4. Large-Job Guard C: invoke_subagent async delegation + PostToolUse + PostInvocation + Stop -> working (ZERO explosion)
    const txPath4 = writeTx(asyncSubagentConvId, [
      {
        step_index: 0,
        source: "USER_EXPLICIT",
        type: "USER_INPUT",
        status: "DONE",
        created_at: now,
        content: "<USER_REQUEST>Auditar módulos en paralelo</USER_REQUEST>",
      },
      {
        step_index: 1,
        source: "MODEL",
        type: "PLANNER_RESPONSE",
        status: "DONE",
        created_at: now,
        tool_calls: [
          {
            name: "invoke_subagent",
            args: { Subagents: [{ TypeName: "research", Role: "Auditor paralelo", Prompt: "Auditar código" }] },
          },
        ],
      },
    ]);
    await h.runHook({
      hookEventName: "PreInvocation",
      conversationId: asyncSubagentConvId,
      lastUserInput: "Auditar módulos en paralelo",
      transcriptPath: txPath4,
    });
    await h.runHook({
      hookEventName: "PostToolUse",
      conversationId: asyncSubagentConvId,
      toolCall: {
        name: "invoke_subagent",
        args: { Subagents: [{ TypeName: "research", Role: "Auditor paralelo", Prompt: "Auditar código" }] },
      },
      transcriptPath: txPath4,
    });
    await h.runHook({
      hookEventName: "PostInvocation",
      conversationId: asyncSubagentConvId,
      transcriptPath: txPath4,
    });
    await h.runHook({
      hookEventName: "Stop",
      conversationId: asyncSubagentConvId,
      transcriptPath: txPath4,
    });

    // 5. Large-Job Guard D: exit_plan_mode handoff + PostToolUse + PostInvocation + Stop -> idle (ZERO explosion)
    const txPath5 = writeTx(planHandoffConvId, [
      {
        step_index: 0,
        source: "USER_EXPLICIT",
        type: "USER_INPUT",
        status: "DONE",
        created_at: now,
        content: "<USER_REQUEST>Diseñar plan complejo</USER_REQUEST>",
      },
      {
        step_index: 1,
        source: "MODEL",
        type: "PLANNER_RESPONSE",
        status: "DONE",
        created_at: now,
        tool_calls: [{ name: "exit_plan_mode", args: { plan: "# Plan" } }],
      },
    ]);
    await h.runHook({
      hookEventName: "PreInvocation",
      conversationId: planHandoffConvId,
      lastUserInput: "Diseñar plan complejo",
      transcriptPath: txPath5,
    });
    await h.runHook({
      hookEventName: "PostToolUse",
      conversationId: planHandoffConvId,
      toolCall: { name: "exit_plan_mode", args: { plan: "# Plan" } },
      transcriptPath: txPath5,
    });
    await h.runHook({
      hookEventName: "PostInvocation",
      conversationId: planHandoffConvId,
      transcriptPath: txPath5,
    });
    await h.runHook({
      hookEventName: "Stop",
      conversationId: planHandoffConvId,
      transcriptPath: txPath5,
    });

    const store = h.readTelemetryStore();
    assert.equal(store.sessions[stopNoReasonConvId]?.status, "canceled");
    assert.equal(store.sessions[stopNoReasonConvId]?.turnActive, false);
    assert.equal(store.sessions[midTurnCancelConvId]?.status, "canceled");
    assert.equal(store.sessions[midTurnCancelConvId]?.turnActive, false);
    assert.equal(store.sessions[largeReplyConvId]?.status, "idle");
    assert.notEqual(store.sessions[largeReplyConvId]?.status, "canceled");
    assert.equal(store.sessions[asyncSubagentConvId]?.status, "working");
    assert.equal(store.sessions[asyncSubagentConvId]?.turnActive, true);
    assert.equal(store.sessions[planHandoffConvId]?.status, "idle");
    assert.notEqual(store.sessions[planHandoffConvId]?.status, "canceled");

    srv = await h.startServer("win-path-g");
    const snap = await srv.getSnapshot();
    const canceledAgent = snap.agents.find((a) => a.conversationId === stopNoReasonConvId);
    assert.ok(canceledAgent, "Expected Path G Stop-unanswered agent in snapshot");
    assert.equal(canceledAgent.status, "canceled");
    assert.equal(canceledAgent.currentAction, "💥 Solicitud cancelada");

    const largeAgent = snap.agents.find((a) => a.conversationId === largeReplyConvId);
    assert.ok(largeAgent, "Expected >45KB reply agent in snapshot");
    assert.equal(largeAgent.status, "idle");

    // 6. Large-Job Guard A: 60s heavy initial thinking on bare USER_INPUT stays working, and at 120s settles quietly to idle (NO false explosion!)
    const { parseTranscriptContent } = await loadServerTsModule(
      "src/server/brain-watcher.ts",
      h.tempRoot,
      "brain-watcher-path-g.mjs",
    );
    const mtimeMs = Date.now() - 120_000;
    const bareRaw = JSON.stringify({
      step_index: 0,
      source: "USER_EXPLICIT",
      type: "USER_INPUT",
      status: "DONE",
      created_at: new Date(mtimeMs).toISOString(),
      content: "<USER_REQUEST>Analiza arquitectura completa de ERP y redes</USER_REQUEST>",
    });
    const parsed60s = parseTranscriptContent(
      bareRaw,
      {
        conversationId: "heavy-think-60s",
        sourceApp: "antigravity",
        transcriptPath: "/tmp/bare.jsonl",
        mtimeMs,
        fileSize: bareRaw.length,
      },
      mtimeMs + 60_000,
    );
    assert.equal(parsed60s.status, "working");
    assert.equal(parsed60s.turnState, "thinking");

    const parsed120s = parseTranscriptContent(
      bareRaw,
      {
        conversationId: "heavy-think-120s",
        sourceApp: "antigravity",
        transcriptPath: "/tmp/bare.jsonl",
        mtimeMs,
        fileSize: bareRaw.length,
      },
      mtimeMs + 120_000,
    );
    assert.equal(parsed120s.status, "idle");
    assert.equal(parsed120s.turnDeliveredFinalReply, false);
    assert.notEqual(parsed120s.status, "canceled");
  } finally {
    if (srv) srv.proc.kill("SIGTERM");
    h.cleanup();
  }
});

test("Humanized Spanish step & tool summaries hide raw metadata envelopes and technical tool names", async () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "ai-office-humanize-"));
  try {
    const { parseTranscriptContent } = await loadServerTsModule(
      "src/server/brain-watcher.ts",
      tempRoot,
      "brain-watcher-humanize.mjs",
    );
    const nowMs = Date.now();
    const raw = [
      JSON.stringify({
        step_index: 0,
        source: "USER_EXPLICIT",
        type: "USER_INPUT",
        status: "DONE",
        created_at: new Date(nowMs - 4000).toISOString(),
        content: "<USER_REQUEST># Revisar Odoo y corregir [reporte](file:///C:/odoo_invoice.py)</USER_REQUEST>",
      }),
      JSON.stringify({
        step_index: 1,
        source: "SYSTEM",
        type: "GENERIC",
        status: "DONE",
        created_at: new Date(nowMs - 3000).toISOString(),
        content:
          "Created At: 2026-12-13T22:36:46-04:00 Completed At: 2026-12-13T22:36:47-04:00 File Path: `file:///home/antigravity/odoo_invoice.py`",
      }),
      JSON.stringify({
        step_index: 2,
        source: "MODEL",
        type: "PLANNER_RESPONSE",
        status: "RUNNING",
        created_at: new Date(nowMs - 1000).toISOString(),
        tool_calls: [
          {
            name: "replace_file_content",
            args: { TargetFile: "/home/antigravity/odoo_invoice.py" },
          },
        ],
      }),
    ].join("\n");

    const parsed = parseTranscriptContent(
      raw,
      {
        conversationId: "humanize-1",
        sourceApp: "antigravity",
        transcriptPath: "/tmp/humanize.jsonl",
        mtimeMs: nowMs - 1000,
        fileSize: raw.length,
      },
      nowMs,
    );

    assert.equal(parsed.steps[1].summary, "Revisó el contenido de odoo_invoice.py");
    assert.ok(!/Created At:/i.test(parsed.steps[1].summary));
    assert.match(parsed.currentAction, /Odoo|odoo_invoice\.py/i);
    assert.ok(!/replace_file_content/.test(parsed.currentAction));
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});

test("v1.5.0 zone-classifier: computeNextCronRun (UTC-4 BO), QUICK_SUMMON_TEMPLATES and default skills", async () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "ai-office-v150-zc-"));
  try {
    const zc = await loadServerTsModule("src/server/zone-classifier.ts", tempRoot, "zone-classifier.mjs");
    // 11:30 UTC == 07:30 BO -> next 08:00 BO run is in 30m at 12:00 UTC
    const nextDaily = zc.computeNextCronRun("0 8 * * *", false, new Date("2026-12-14T11:30:00.000Z"));
    assert.ok(nextDaily.nextRunAt, "nextRunAt must be populated for daily cron");
    assert.match(nextDaily.nextRunInLabel, /30/);

    const pausedCron = zc.computeNextCronRun("0 8 * * *", true, new Date("2026-12-14T11:30:00.000Z"));
    assert.equal(pausedCron.nextRunAt, null);
    assert.equal(pausedCron.nextRunInLabel, "En pausa");

    assert.equal(zc.QUICK_SUMMON_TEMPLATES.length, 6);
    for (const tpl of zc.QUICK_SUMMON_TEMPLATES) {
      assert.ok(tpl.id && tpl.label && tpl.agentType && tpl.prompt);
    }

    const creativeSkills = zc.getDefaultSkillsForAgent("desk-creativo-gen", "creativo");
    assert.ok(creativeSkills.some((s) => /video|imagen/i.test(s.label)));
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});

test("v1.5.0 MCP Server & Persistence: automations create/toggle, recent-history.json, weeklyByZone, employeeOfTheMonth, workspaceLabel, stall watchdog, contextHealth & prefs", async () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "ai-office-v150-mcp-"));
  const brainDir = path.join(tempRoot, "brain");
  const dataDir = path.join(tempRoot, "data");
  const sidecarsDir = path.join(tempRoot, "sidecars");
  const convId = "v150-active-conv";
  const logsDir = path.join(brainDir, convId, ".system_generated", "logs");
  fs.mkdirSync(logsDir, { recursive: true });
  fs.mkdirSync(dataDir, { recursive: true });
  fs.mkdirSync(sidecarsDir, { recursive: true });

  const oldStepTs = new Date(Date.now() - 8000).toISOString();
  fs.writeFileSync(
    path.join(logsDir, "transcript.jsonl"),
    [
      JSON.stringify({
        step_index: 0,
        source: "USER",
        type: "USER_INPUT",
        status: "DONE",
        created_at: oldStepTs,
        content: "Cwd: /home/antigravity/workspace-fruty — Auditar facturas Odoo",
      }),
      JSON.stringify({
        step_index: 1,
        source: "MODEL",
        type: "PLANNER_RESPONSE",
        status: "RUNNING",
        created_at: oldStepTs,
        tool_calls: [{ name: "browser_subagent", args: { url: "https://odoo.local" } }],
      }),
    ].join("\n") + "\n",
    "utf8",
  );

  const launchMcp = async () => {
    const proc = spawn("node", [path.join(rootDir, "dist", "server.mjs"), "--data-dir", dataDir], {
      env: isolatedTestEnv(tempRoot, {
        BRAIN_DIR: brainDir,
        SIDECARS_DIR: sidecarsDir,
        AI_OFFICE_STALL_MS: "100",
      }),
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
    await rpc("initialize", {
      protocolVersion: "2025-03-26",
      capabilities: {},
      clientInfo: { name: "v150-mcp", version: "1.5.0" },
    });
    return { proc, rpc };
  };

  let srv1 = null;
  let srv2 = null;
  try {
    srv1 = await launchMcp();
    const prefRes = await srv1.rpc("tools/call", {
      name: "app_set_preferences",
      arguments: {
        dataMode: "live",
        ecoMode: false,
        autoFollowCamera: false,
        desktopNotifications: true,
        ambientSound: true,
        officePet: "cat",
      },
    });
    const snap1 = prefRes.result.structuredContent;
    assert.equal(snap1.preferences.ecoMode, false);
    assert.equal(snap1.preferences.autoFollowCamera, false);
    assert.equal(snap1.preferences.desktopNotifications, true);
    assert.equal(snap1.preferences.ambientSound, true);
    assert.equal(snap1.preferences.officePet, "cat");
    assert.equal(snap1.pluginHealth?.version, "1.5.0");
    assert.ok(snap1.stats?.weeklyByZone);

    const activeAgent = snap1.agents.find((a) => a.conversationId === convId);
    assert.ok(activeAgent, "Active transcript agent must appear");
    assert.equal(activeAgent.workspaceLabel, "workspace-fruty");
    assert.equal(activeAgent.isStalled, true);
    assert.ok(Array.isArray(activeAgent.skills) && activeAgent.skills.length > 0);

    const detailRes = await srv1.rpc("tools/call", {
      name: "app_get_conversation_detail",
      arguments: { agentId: activeAgent.id },
    });
    const detail = detailRes.result.structuredContent;
    assert.ok(detail.contextHealth && ["green", "yellow", "orange"].includes(detail.contextHealth.level));
    assert.ok(Array.isArray(detail.skills) && detail.skills.length > 0);

    // Create & pause Annex automation
    const createRes = await srv1.rpc("tools/call", {
      name: "app_create_automation",
      arguments: { name: "Resumen Diario", cron: "0 8 * * *", prompt: "Resumir correos" },
    });
    const createdAuto = (createRes.result.structuredContent.automations ?? []).find((a) =>
      /Resumen Diario/i.test(a.name),
    );
    assert.ok(createdAuto, "Created automation should appear in snapshot.automations");
    assert.ok(createdAuto.automationMeta?.nextRunInLabel);

    const toggleRes = await srv1.rpc("tools/call", {
      name: "app_toggle_automation",
      arguments: { id: createdAuto.automationMeta.id, paused: true },
    });
    const toggledAuto = (toggleRes.result.structuredContent.automations ?? []).find(
      (a) => a.automationMeta?.id === createdAuto.automationMeta.id,
    );
    assert.equal(toggledAuto.automationMeta?.paused, true);

    const deleteRes = await srv1.rpc("tools/call", {
      name: "app_delete_automation",
      arguments: { id: createdAuto.automationMeta.id },
    });
    assert.equal(
      (deleteRes.result.structuredContent.automations ?? []).some(
        (a) => a.automationMeta?.id === createdAuto.automationMeta.id,
      ),
      false,
      "Deleted automation must be removed from snapshot.automations and sidecarsDir",
    );

    // Finish turn so dailyLog & employeeOfTheMonth persist cleanly across restart
    const doneTs = new Date().toISOString();
    fs.appendFileSync(
      path.join(logsDir, "transcript.jsonl"),
      JSON.stringify({
        step_index: 2,
        source: "MODEL",
        type: "PLANNER_RESPONSE",
        status: "DONE",
        created_at: doneTs,
        content: "Auditoría de facturas Odoo completada.",
      }) + "\n",
      "utf8",
    );
    const snapDoneRes = await srv1.rpc("tools/call", { name: "app_get_office_snapshot", arguments: {} });
    const snapDone = snapDoneRes.result.structuredContent;
    assert.ok(snapDone.stats?.employeeOfTheMonth, "Employee of the month should be tracked after completion");
    assert.ok(fs.existsSync(path.join(dataDir, "recent-history.json")));

    srv1.proc.kill();
    srv1 = null;

    // Restart server and confirm history persists
    srv2 = await launchMcp();
    await srv2.rpc("tools/call", { name: "app_set_preferences", arguments: { dataMode: "live" } });
    const snap2Res = await srv2.rpc("tools/call", { name: "app_get_office_snapshot", arguments: {} });
    const snap2 = snap2Res.result.structuredContent;
    assert.ok((snap2.dailyLog ?? []).length > 0 || (snap2.recentEvents ?? []).length > 0);
  } finally {
    if (srv1) srv1.proc.kill();
    if (srv2) srv2.proc.kill();
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});

test("v1.5.0 live-web HTTP & SSE (/api/events, /api/automations)", async () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "ai-office-v150-sse-"));
  const brainDir = path.join(tempRoot, "brain");
  const dataDir = path.join(tempRoot, "data");
  const sidecarsDir = path.join(tempRoot, "sidecars");
  fs.mkdirSync(brainDir, { recursive: true });
  fs.mkdirSync(dataDir, { recursive: true });
  fs.mkdirSync(sidecarsDir, { recursive: true });

  const port = await new Promise((resolve, reject) => {
    const s = net.createServer();
    s.listen(0, "127.0.0.1", () => {
      const addr = s.address();
      s.close((err) => (err ? reject(err) : resolve(addr.port)));
    });
  });

  const webProc = spawn("node", [path.join(rootDir, "dist", "live-web.mjs")], {
    env: isolatedTestEnv(tempRoot, {
      PORT: String(port),
      PLUGIN_DATA: dataDir,
      BRAIN_DIR: brainDir,
      SIDECARS_DIR: sidecarsDir,
    }),
    stdio: ["ignore", "pipe", "pipe"],
  });

  try {
    await new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error("live-web start timeout")), 5000);
      webProc.stdout.setEncoding("utf8");
      webProc.stdout.on("data", (chunk) => {
        if (chunk.includes("Live 2D Pixel Office running")) {
          clearTimeout(t);
          resolve();
        }
      });
    });

    // Verify SSE /api/events delivers initial snapshot event
    const sseSnapshot = await new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error("SSE timeout")), 5000);
      const req = http.get(`http://127.0.0.1:${port}/api/events`, (res) => {
        assert.equal(res.statusCode, 200);
        assert.match(String(res.headers["content-type"]), /text\/event-stream/);
        let buf = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => {
          buf += chunk;
          const m = /event: snapshot\ndata: ([^\n]+)\n/.exec(buf);
          if (m) {
            clearTimeout(t);
            req.destroy();
            resolve(JSON.parse(m[1]));
          }
        });
      });
      req.on("error", (err) => {
        clearTimeout(t);
        reject(err);
      });
    });
    assert.equal(sseSnapshot.pluginHealth?.sseSupported, true);

    // Verify POST /api/automations writes ONLY inside isolated sidecarsDir (never real USERPROFILE)
    const postRes = await fetch(`http://127.0.0.1:${port}/api/automations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Ping Core", cron: "*/15 * * * *", prompt: "Ping switch core" }),
    });
    assert.equal(postRes.status, 200);
    const postSnap = await postRes.json();
    const createdPing = (postSnap.automations ?? []).find((a) => /Ping Core/i.test(a.name));
    assert.ok(createdPing, "Ping Core automation should be created in isolated sidecarsDir");
    assert.ok(fs.existsSync(path.join(sidecarsDir, createdPing.automationMeta.id, "sidecar.json")));

    // Verify POST /api/automations/delete removes the sidecar cleanly
    const delRes = await fetch(`http://127.0.0.1:${port}/api/automations/delete`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: createdPing.automationMeta.id }),
    });
    assert.equal(delRes.status, 200);
    const delSnap = await delRes.json();
    assert.equal((delSnap.automations ?? []).length, 0);
    assert.equal(fs.existsSync(path.join(sidecarsDir, createdPing.automationMeta.id)), false);
  } finally {
    webProc.kill();
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});

test("v1.5.0 /swarm workers, busy-desk overflow reinforcements, unique shared-prefix deskIds, and hook swarm_wait persistence", async () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "ai-office-v150-swarm-"));
  const brainDir = path.join(tempRoot, "brain");
  const dataDir = path.join(tempRoot, "data");
  const sidecarsDir = path.join(tempRoot, "sidecars");
  fs.mkdirSync(brainDir, { recursive: true });
  fs.mkdirSync(dataDir, { recursive: true });
  fs.mkdirSync(sidecarsDir, { recursive: true });

  const nowMs = Date.now();
  const nowIso = new Date(nowMs - 1500).toISOString();
  const oldMs = nowMs - 2 * 60 * 60 * 1000;
  const oldIso = new Date(oldMs).toISOString();

  const writeTranscript = (relFolders, lines, mtimeMs) => {
    const logsDir = path.join(brainDir, ...relFolders, ".system_generated", "logs");
    fs.mkdirSync(logsDir, { recursive: true });
    const filePath = path.join(logsDir, "transcript.jsonl");
    fs.writeFileSync(filePath, lines.map((l) => JSON.stringify(l)).join("\n") + "\n", "utf8");
    if (mtimeMs) {
      const dt = new Date(mtimeMs);
      fs.utimesSync(filePath, dt, dt);
    }
    return filePath;
  };

  // Nested 5-level folders (proves depth > 4) with shared 11-char prefix "conv-alpha-"
  writeTranscript(["v1", "default", "org", "devbox", "conv-alpha-1111"], [
    {
      step_index: 0,
      source: "USER_EXPLICIT",
      type: "USER_INPUT",
      status: "DONE",
      created_at: nowIso,
      content: "<USER_REQUEST>Planificar arquitectura del sistema principal</USER_REQUEST>",
    },
    {
      step_index: 1,
      source: "MODEL",
      type: "PLANNER_RESPONSE",
      status: "RUNNING",
      created_at: nowIso,
      tool_calls: [{ name: "run_command", args: { CommandLine: "npm run typecheck" } }],
    },
  ]);

  writeTranscript(["v1", "default", "org", "devbox", "conv-alpha-2222"], [
    {
      step_index: 0,
      source: "USER_EXPLICIT",
      type: "USER_INPUT",
      status: "DONE",
      created_at: nowIso,
      content: "<USER_REQUEST>Revisar QA Odoo</USER_REQUEST>",
    },
    {
      step_index: 1,
      source: "MODEL",
      type: "PLANNER_RESPONSE",
      status: "RUNNING",
      created_at: nowIso,
      tool_calls: [{ name: "browser_subagent", args: { url: "https://odoo.local/web" } }],
    },
  ]);

  // Old idle conversation bound to desk-odoo-finanzas (should NOT block active swarm worker!)
  writeTranscript(
    ["old-finanzas-chat"],
    [
      {
        step_index: 0,
        source: "USER_EXPLICIT",
        type: "USER_INPUT",
        status: "DONE",
        created_at: oldIso,
        content: "<USER_REQUEST>Revisar facturas y contabilidad Odoo</USER_REQUEST>",
      },
      {
        step_index: 1,
        source: "MODEL",
        type: "PLANNER_RESPONSE",
        status: "DONE",
        created_at: oldIso,
        content: "Facturas revisadas y conciliadas.",
      },
    ],
    oldMs,
  );

  // Active /swarm coordinator conversation launching 5 workers while Principal + Odoo QA desks are busy
  const swarmTxPath = writeTranscript(["v1", "default", "org", "devbox", "conv-alpha-3333"], [
    {
      step_index: 0,
      source: "USER_EXPLICIT",
      type: "USER_INPUT",
      status: "DONE",
      created_at: nowIso,
      content: "<USER_REQUEST>/swarm Coordinar ERP tickets, finanzas y QA general</USER_REQUEST>",
    },
    {
      step_index: 1,
      source: "MODEL",
      type: "PLANNER_RESPONSE",
      status: "DONE",
      created_at: nowIso,
      tool_calls: [
        {
          name: "swarm",
          args: {
            action: "add",
            name: "erp-finanzas",
            brief: "Auditar reportes y facturas de Odoo",
          },
        },
        {
          name: "swarm",
          args: {
            action: "add",
            name: "odoo-tickets",
            tasks: ["Validar tickets Odoo", "Sincronizar issues ERP"],
            brief: "Automatización soporte Odoo",
          },
        },
        {
          name: "swarm",
          args: {
            action: "add",
            name: "coordinador-qa",
            n: 2,
            brief: "Verificar entregables generales",
          },
        },
      ],
    },
    {
      step_index: 2,
      source: "MODEL",
      type: "PLANNER_RESPONSE",
      status: "DONE",
      created_at: nowIso,
      tool_calls: [{ name: "swarm_wait", args: { since: 0 } }],
    },
  ]);

  const proc = spawn("node", [path.join(rootDir, "dist", "server.mjs"), "--data-dir", dataDir], {
    env: isolatedTestEnv(tempRoot, {
      BRAIN_DIR: brainDir,
      SIDECARS_DIR: sidecarsDir,
    }),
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

  const runHook = (payload) =>
    new Promise((resolve, reject) => {
      const hp = spawn("node", [path.join(rootDir, "scripts", "telemetry-hook.mjs")], {
        env: isolatedTestEnv(tempRoot),
        stdio: ["pipe", "pipe", "pipe"],
      });
      let out = "";
      hp.stdout.on("data", (d) => (out += d.toString()));
      hp.on("close", (code) => (code === 0 ? resolve(out) : reject(new Error(`hook exit ${code}`))));
      hp.stdin.write(JSON.stringify(payload));
      hp.stdin.end();
    });

  try {
    await rpc("initialize", {
      protocolVersion: "2025-03-26",
      capabilities: {},
      clientInfo: { name: "v150-swarm-test", version: "1.5.0" },
    });
    const prefRes = await rpc("tools/call", {
      name: "app_set_preferences",
      arguments: { dataMode: "live" },
    });
    const snap1 = prefRes.result.structuredContent;

    // 1. All deskIds across the office must be strictly unique
    const deskIds = snap1.agents.map((a) => a.deskId);
    assert.equal(new Set(deskIds).size, deskIds.length, `Duplicate deskIds found: ${deskIds.join(", ")}`);

    // 2. Permanent desk-odoo-finanzas woke up from idle to run erp-finanzas!
    const finanzasDesk = snap1.agents.find((a) => a.deskId === "desk-odoo-finanzas");
    assert.ok(finanzasDesk, "desk-odoo-finanzas must exist");
    assert.equal(finanzasDesk.status, "working");
    assert.match(finanzasDesk.name, /erp-finanzas/i);
    assert.equal(finanzasDesk.isSwarm, true);

    // 3. Busy Odoo QA + Principal desks forced dynamic Swarm/clone spawning without overwriting
    const workingNames = snap1.agents.filter((a) => a.status === "working").map((a) => a.name);
    assert.ok(workingNames.some((n) => /odoo-tickets-1/i.test(n)), `Missing odoo-tickets-1 in: ${workingNames.join(", ")}`);
    assert.ok(workingNames.some((n) => /odoo-tickets-2/i.test(n)), `Missing odoo-tickets-2 in: ${workingNames.join(", ")}`);
    assert.ok(workingNames.some((n) => /coordinador-qa-1/i.test(n)), `Missing coordinador-qa-1 in: ${workingNames.join(", ")}`);
    assert.ok(workingNames.some((n) => /coordinador-qa-2/i.test(n)), `Missing coordinador-qa-2 in: ${workingNames.join(", ")}`);
    // 2 permanent (Antigravity, Browser QA) + Antigravity #2 + 5 swarm workers = 8 working agents
    assert.ok(snap1.counts.working >= 8, `Expected >= 8 working agents, got ${snap1.counts.working}: ${workingNames.join(", ")}`);

    // 4. Killing coordinador-qa-1 settles coordinador-qa-1 while others keep working during swarm_wait
    fs.appendFileSync(
      swarmTxPath,
      JSON.stringify({
        step_index: 3,
        source: "MODEL",
        type: "PLANNER_RESPONSE",
        status: "DONE",
        created_at: new Date().toISOString(),
        tool_calls: [
          { name: "swarm", args: { action: "kill", name: "coordinador-qa-1" } },
          { name: "swarm_wait", args: { since: 1 } },
        ],
      }) + "\n",
      "utf8",
    );
    const snap2Res = await rpc("tools/call", { name: "app_get_office_snapshot", arguments: {} });
    const snap2 = snap2Res.result.structuredContent;
    const workingNamesAfterKill = snap2.agents.filter((a) => a.status === "working").map((a) => a.name);
    assert.ok(!workingNamesAfterKill.some((n) => /coordinador-qa-1/i.test(n)), "coordinador-qa-1 should settle after kill");
    assert.ok(workingNamesAfterKill.some((n) => /coordinador-qa-2/i.test(n)), "coordinador-qa-2 must remain working");
    assert.ok(workingNamesAfterKill.some((n) => /odoo-tickets-1/i.test(n)), "odoo-tickets-1 must remain working");

    // 5. Telemetry hook: parallel invoke_subagent (same TypeName & Role) + swarm n=2 + swarm_wait -> Stop -> PreInvocation
    const hookConvId = "hook-swarm-parallel-1";
    const hookLogs = path.join(brainDir, hookConvId, ".system_generated", "logs");
    fs.mkdirSync(hookLogs, { recursive: true });
    const hookTxPath = path.join(hookLogs, "transcript.jsonl");
    fs.writeFileSync(
      hookTxPath,
      [
        JSON.stringify({
          step_index: 0,
          source: "USER_EXPLICIT",
          type: "USER_INPUT",
          status: "DONE",
          created_at: new Date().toISOString(),
          content: "<USER_REQUEST>/swarm Ejecutar en paralelo</USER_REQUEST>",
        }),
        JSON.stringify({
          step_index: 1,
          source: "MODEL",
          type: "PLANNER_RESPONSE",
          status: "DONE",
          created_at: new Date().toISOString(),
          tool_calls: [{ name: "swarm_wait", args: { since: 0 } }],
        }),
      ].join("\n") + "\n",
      "utf8",
    );

    await runHook({
      hookEventName: "PreInvocation",
      conversationId: hookConvId,
      transcriptPath: hookTxPath,
      lastUserInput: "/swarm Ejecutar en paralelo",
    });
    await runHook({
      hookEventName: "PreToolUse",
      conversationId: hookConvId,
      transcriptPath: hookTxPath,
      stepIdx: 1,
      toolCall: {
        name: "swarm",
        args: { action: "add", name: "helper", n: 2, brief: "Ayudar en paralelo" },
      },
    });
    await runHook({
      hookEventName: "PreToolUse",
      conversationId: hookConvId,
      transcriptPath: hookTxPath,
      stepIdx: 1,
      toolCall: {
        name: "invoke_subagent",
        args: {
          Subagents: [
            { TypeName: "research", Role: "Analista", Prompt: "Tarea A" },
            { TypeName: "research", Role: "Analista", Prompt: "Tarea B" },
          ],
        },
      },
    });
    await runHook({
      hookEventName: "PreToolUse",
      conversationId: hookConvId,
      transcriptPath: hookTxPath,
      stepIdx: 2,
      toolCall: { name: "swarm_wait", args: { since: 0 } },
    });
    await runHook({
      hookEventName: "Stop",
      conversationId: hookConvId,
      transcriptPath: hookTxPath,
      terminationReason: "END_TURN",
    });
    await runHook({
      hookEventName: "PreInvocation",
      conversationId: hookConvId,
      transcriptPath: hookTxPath,
    });

    const store = JSON.parse(
      fs.readFileSync(path.join(tempRoot, ".gemini", "ai-office-telemetry", "live-sessions.json"), "utf8"),
    );
    const hookSession = store.sessions[hookConvId];
    assert.ok(hookSession, "Hook session must exist");
    assert.equal(hookSession.status, "working");
    assert.equal(hookSession.isSwarm, true);
    assert.equal(
      hookSession.spawnedSubagents.length,
      4,
      `Expected all 4 subagents/swarm workers preserved, got: ${JSON.stringify(hookSession.spawnedSubagents)}`,
    );
  } finally {
    proc.kill();
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});

test("v1.5.0 current-turn routing: reused Odoo chat doing GitHub/plugin code work routes to Antigravity and ignores URL/prose workspace labels", async () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "ai-office-turn-route-"));
  const brainDir = path.join(tempRoot, "brain");
  const dataDir = path.join(tempRoot, "data");
  const sidecarsDir = path.join(tempRoot, "sidecars");
  const telemetryDir = path.join(tempRoot, ".gemini", "ai-office-telemetry");
  fs.mkdirSync(brainDir, { recursive: true });
  fs.mkdirSync(dataDir, { recursive: true });
  fs.mkdirSync(sidecarsDir, { recursive: true });
  fs.mkdirSync(telemetryDir, { recursive: true });

  const { extractWorkspaceLabel } = await loadServerTsModule(
    "src/server/brain-watcher.ts",
    tempRoot,
    "brain-watcher-ws-test.mjs",
  );
  assert.equal(extractWorkspaceLabel("http://localhost:8069/web"), null);
  assert.equal(extractWorkspaceLabel("task-6 Task Description: check status"), null);
  assert.equal(extractWorkspaceLabel("C:\\Users\\HP\\.gemini\\config\\plugins\\ai-office"), "ai-office");
  assert.equal(extractWorkspaceLabel("Cwd: /home/antigravity/workspace-fruty — Auditar facturas Odoo"), "workspace-fruty");

  // Reused conversation: 2 days ago audited Odoo on localhost:8069 with browser tool
  const reusedConvId = "reused-chat-0001-0000-0000-000000000001";
  const logsDir = path.join(brainDir, reusedConvId, ".system_generated", "logs");
  fs.mkdirSync(logsDir, { recursive: true });
  const twoDaysAgoMs = Date.now() - 2 * 24 * 3600_000;
  const oldIso = new Date(twoDaysAgoMs).toISOString();
  const txPath = path.join(logsDir, "transcript.jsonl");
  fs.writeFileSync(
    txPath,
    [
      JSON.stringify({
        step_index: 0,
        source: "USER_EXPLICIT",
        type: "USER_INPUT",
        status: "DONE",
        created_at: oldIso,
        content: "<USER_REQUEST>Auditar Odoo en http://localhost:8069/web</USER_REQUEST>",
      }),
      JSON.stringify({
        step_index: 1,
        source: "MODEL",
        type: "PLANNER_RESPONSE",
        status: "DONE",
        created_at: oldIso,
        tool_calls: [{ name: "browser_subagent", args: { url: "http://localhost:8069/web" } }],
      }),
      JSON.stringify({
        step_index: 2,
        source: "MODEL",
        type: "PLANNER_RESPONSE",
        status: "DONE",
        created_at: oldIso,
        content: "Auditoría de Odoo completada.",
      }),
    ].join("\n") + "\n",
    "utf8",
  );
  // Set transcript file mtime to 2 days ago so hook telemetry represents a fresh turn today
  const oldDate = new Date(twoDaysAgoMs);
  fs.utimesSync(txPath, oldDate, oldDate);

  // Also test a fresh GitHub/code conversation that mentions "agente de odoo" incidentally
  const codeConvId = "code-github-0002-0000-0000-000000000002";
  const codeLogsDir = path.join(brainDir, codeConvId, ".system_generated", "logs");
  fs.mkdirSync(codeLogsDir, { recursive: true });
  const nowIso = new Date().toISOString();
  fs.writeFileSync(
    path.join(codeLogsDir, "transcript.jsonl"),
    [
      JSON.stringify({
        step_index: 0,
        source: "USER_EXPLICIT",
        type: "USER_INPUT",
        status: "DONE",
        created_at: nowIso,
        content:
          "<USER_REQUEST>Revisa el código del repo en GitHub Officeagents porque el agente de Odoo salía mal clasificado</USER_REQUEST>",
      }),
      JSON.stringify({
        step_index: 1,
        source: "MODEL",
        type: "PLANNER_RESPONSE",
        status: "RUNNING",
        created_at: nowIso,
        tool_calls: [
          {
            name: "run_command",
            args: {
              Cwd: "C:\\Users\\HP\\Documents\\Officeagents",
              CommandLine: "git status && npm test",
            },
          },
        ],
      }),
    ].join("\n") + "\n",
    "utf8",
  );

  // Inject live hook telemetry for reusedConvId starting a GitHub plugin update turn TODAY
  const nowMs = Date.now();
  fs.writeFileSync(
    path.join(telemetryDir, "live-sessions.json"),
    JSON.stringify({
      version: 2,
      sessions: {
        [reusedConvId]: {
          conversationId: reusedConvId,
          status: "working",
          phase: "in_invocation",
          turnActive: true,
          turnStartedAtMs: nowMs - 2000,
          activeTool: null,
          toolArgs: null,
          lastUserInput:
            "Actualiza el plugin local Antigravity AI Office (ai-office, v1.5.0) desde GitHub hasta el commit 7dfb54e en la rama main. Revisa preferences.json, sidecars y Ping Core.",
          transcriptPath: txPath,
          cwd: "C:\\Users\\HP\\.gemini\\config\\plugins\\ai-office",
          modelName: "antigravity",
          error: null,
          spawnedSubagents: [],
          definedSubagents: [],
          updatedAt: new Date(nowMs).toISOString(),
          updatedAtMs: nowMs,
        },
      },
    }),
    "utf8",
  );

  const proc = spawn("node", [path.join(rootDir, "dist", "server.mjs"), "--data-dir", dataDir], {
    env: isolatedTestEnv(tempRoot, {
      BRAIN_DIR: brainDir,
      SIDECARS_DIR: sidecarsDir,
    }),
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
      clientInfo: { name: "turn-route-test", version: "1.5.0" },
    });
    const res = await rpc("tools/call", {
      name: "app_set_preferences",
      arguments: { dataMode: "live" },
    });
    const snap = res.result.structuredContent;

    const reusedAgent = snap.agents.find((a) => a.conversationId === reusedConvId);
    assert.ok(reusedAgent, "Reused conversation must appear in snapshot");
    assert.equal(reusedAgent.zone, "principal", `Expected Antigravity principal zone, got ${reusedAgent.zone}`);
    assert.equal(reusedAgent.status, "working");
    assert.equal(reusedAgent.workspaceLabel, "ai-office");
    assert.doesNotMatch(reusedAgent.currentAction, /Odoo|Cisco/i);

    const codeAgent = snap.agents.find((a) => a.conversationId === codeConvId);
    assert.ok(codeAgent, "Code/GitHub conversation must appear in snapshot");
    assert.equal(codeAgent.zone, "principal", `Expected principal for GitHub/code chat, got ${codeAgent.zone}`);
    assert.equal(codeAgent.workspaceLabel, "Officeagents");

    const odooQa = snap.agents.find((a) => a.deskId === "desk-odoo-qa");
    assert.ok(odooQa, "desk-odoo-qa should still exist in office roster");
    assert.equal(odooQa.status, "idle", "Browser QA Odoo must stay idle when Antigravity handles GitHub/code tasks");
  } finally {
    proc.kill();
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});

test("v1.5.0 expanded climates: WMO realistic weather mapping and Fin del Mundo weatherOverride via MCP", async () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "ai-office-climates-"));
  const bundledEnvPath = path.join(tempRoot, "env-service.mjs");
  await esbuild.build({
    entryPoints: [path.join(rootDir, "src", "server", "environment-service.ts")],
    bundle: true,
    platform: "node",
    format: "esm",
    outfile: bundledEnvPath,
  });

  const envMod = await import(pathToFileURL(bundledEnvPath).href);
  const { mapWmoWeatherCode } = envMod;

  // Realistic WMO + wind/temp mappings
  assert.equal(mapWmoWeatherCode(0, { temperatureC: 27, windSpeedKmh: 8, isDay: true }), "clear");
  assert.equal(mapWmoWeatherCode(0, { temperatureC: 39, windSpeedKmh: 6, isDay: true }), "heatwave");
  assert.equal(
    mapWmoWeatherCode(1, { temperatureC: 24, windSpeedKmh: 8, isDay: true, prevCondition: "rain" }),
    "rainbow",
  );
  assert.equal(mapWmoWeatherCode(2, { temperatureC: 26, windSpeedKmh: 10, isDay: true }), "partly_cloudy");
  assert.equal(mapWmoWeatherCode(3, { temperatureC: 22, windSpeedKmh: 12, isDay: true }), "cloudy");
  assert.equal(mapWmoWeatherCode(2, { temperatureC: 18, windSpeedKmh: 34, isDay: true }), "windy");
  assert.equal(mapWmoWeatherCode(53, { temperatureC: 20, windSpeedKmh: 10, isDay: true }), "drizzle");
  assert.equal(mapWmoWeatherCode(63, { temperatureC: 19, windSpeedKmh: 14, isDay: true }), "rain");
  assert.equal(mapWmoWeatherCode(95, { temperatureC: 18, windSpeedKmh: 22, isDay: true }), "storm");
  assert.equal(mapWmoWeatherCode(99, { temperatureC: 12, windSpeedKmh: 28, isDay: true }), "hail");
  assert.equal(mapWmoWeatherCode(45, { temperatureC: 15, windSpeedKmh: 6, isDay: true }), "fog");
  assert.equal(mapWmoWeatherCode(73, { temperatureC: 2, windSpeedKmh: 10, isDay: true }), "snow");
  assert.equal(mapWmoWeatherCode(75, { temperatureC: -3, windSpeedKmh: 36, isDay: true }), "ice_age");
  assert.equal(mapWmoWeatherCode(95, { temperatureC: 17, windSpeedKmh: 60, isDay: true }), "tornado");

  // Verify MCP app_set_preferences weatherOverride end-to-end
  const brainDir = path.join(tempRoot, "brain");
  const dataDir = path.join(tempRoot, "data");
  fs.mkdirSync(brainDir, { recursive: true });
  fs.mkdirSync(dataDir, { recursive: true });

  const proc = spawn("node", [path.join(rootDir, "dist", "server.mjs"), "--data-dir", dataDir], {
    env: isolatedTestEnv(tempRoot, { BRAIN_DIR: brainDir }),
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
      clientInfo: { name: "climates-test", version: "1.5.0" },
    });

    for (const [override, expectedTemp] of [
      ["apocalypse", 45],
      ["eclipse", 20],
      ["meteor_shower", 18],
      ["ice_age", -8],
    ]) {
      const res = await rpc("tools/call", {
        name: "app_set_preferences",
        arguments: { weatherOverride: override },
      });
      const snap = res.result.structuredContent;
      assert.equal(snap.weather.condition, override);
      assert.equal(snap.weather.source, "override");
      assert.equal(snap.weather.temperatureC, expectedTemp);
      assert.equal(snap.preferences.weatherOverride, override);
    }

    const autoRes = await rpc("tools/call", {
      name: "app_set_preferences",
      arguments: { weatherOverride: "auto" },
    });
    const autoSnap = autoRes.result.structuredContent;
    assert.equal(autoSnap.preferences.weatherOverride, "auto");
    assert.notEqual(autoSnap.weather.source, "override");

    // #15 & #16: Verify Lorito Cruceño ("parrot") pet & agentCustomizations persistence via MCP!
    const customRes = await rpc("tools/call", {
      name: "app_set_preferences",
      arguments: {
        officePet: "parrot",
        agentCustomizations: {
          "desk-principal-boss": {
            nickname: "Jefe Camba",
            shirt: "#15803d",
            hair: "#5c3d22",
            hairStyle: "tousled",
          },
          "desk-empty": {
            nickname: "   ",
          },
        },
      },
    });
    const customSnap = customRes.result.structuredContent;
    assert.equal(customSnap.preferences.officePet, "parrot");
    assert.equal(customSnap.preferences.agentCustomizations["desk-principal-boss"].nickname, "Jefe Camba");
    assert.equal(customSnap.preferences.agentCustomizations["desk-principal-boss"].shirt, "#15803d");
    assert.equal(customSnap.preferences.agentCustomizations["desk-principal-boss"].hairStyle, "tousled");
    assert.equal(customSnap.preferences.agentCustomizations["desk-empty"], undefined);

    // #6 & #14: Verify 24-hour Bolivia hourlyActivity array & userBirthdayMMDD persistence via MCP!
    assert.equal(Array.isArray(customSnap.stats?.hourlyActivity), true);
    assert.equal(customSnap.stats.hourlyActivity.length, 24);
    assert.equal(customSnap.stats.hourlyActivity.every((v) => typeof v === "number" && v >= 0), true);

    const bdayRes = await rpc("tools/call", {
      name: "app_set_preferences",
      arguments: { userBirthdayMMDD: "09-24" },
    });
    assert.equal(bdayRes.result.structuredContent.preferences.userBirthdayMMDD, "09-24");

    const bdayClearRes = await rpc("tools/call", {
      name: "app_set_preferences",
      arguments: { userBirthdayMMDD: null },
    });
    assert.equal(bdayClearRes.result.structuredContent.preferences.userBirthdayMMDD, null);
  } finally {
    proc.kill();
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});





