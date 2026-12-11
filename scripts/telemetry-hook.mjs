#!/usr/bin/env node
/**
 * Antigravity AI Office — Real-time Lifecycle Telemetry Hook (v1.3.0)
 * Captures turn-level execution state (turnActive, thinking, tool, USER_CANCELED, ERROR, fullyIdle)
 * without ever interrupting or blocking agent execution.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

function expandHome(p) {
  if (!p || typeof p !== "string") return "";
  if (p.startsWith("~/") || p.startsWith("~\\")) {
    return path.join(os.homedir(), p.slice(2));
  }
  return p;
}

function getTelemetryPaths() {
  const dirs = [path.join(os.homedir(), ".gemini", "ai-office-telemetry")];
  if (process.platform === "linux" && fs.existsSync("/mnt/c/Users")) {
    try {
      const skip = new Set(["Public", "Default", "Default User", "All Users"]);
      for (const entry of fs.readdirSync("/mnt/c/Users", { withFileTypes: true })) {
        if (entry.isDirectory() && !skip.has(entry.name) && !entry.name.startsWith(".")) {
          const winGemini = path.join("/mnt/c/Users", entry.name, ".gemini");
          if (fs.existsSync(winGemini)) {
            dirs.push(path.join(winGemini, "ai-office-telemetry"));
          }
        }
      }
    } catch {
      // ignore
    }
  }
  return dirs;
}

function safeReadStore(filePath) {
  try {
    if (fs.existsSync(filePath)) {
      const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
      if (parsed && typeof parsed === "object" && parsed.sessions) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupt/concurrent read
  }
  return { updatedAt: new Date().toISOString(), sessions: {} };
}

function safeWriteStore(dirPath, store) {
  try {
    fs.mkdirSync(dirPath, { recursive: true });
    const target = path.join(dirPath, "live-sessions.json");
    const tmp = `${target}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(store, null, 2), "utf8");
    fs.renameSync(tmp, target);
  } catch {
    // never block agent execution on telemetry error
  }
}

async function readStdin() {
  const chunks = [];
  for await (const chunk of process.stdin) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
  }
  return Buffer.concat(chunks).toString("utf8");
}

function respondForEvent(eventName) {
  if (eventName === "PreToolUse") {
    process.stdout.write(JSON.stringify({ decision: "allow" }));
    return;
  }
  if (eventName === "Stop") {
    process.stdout.write(JSON.stringify({ decision: "stop" }));
    return;
  }
  process.stdout.write("{}");
}

async function main() {
  let raw = "";
  try {
    raw = await readStdin();
  } catch {
    process.stdout.write("{}");
    return;
  }

  let payload = {};
  try {
    payload = JSON.parse(raw || "{}");
  } catch {
    process.stdout.write("{}");
    return;
  }

  const eventName = String(payload.hookEventName || "");
  const convId = String(payload.conversationId || "");

  if (convId) {
    const nowIso = new Date().toISOString();
    const nowMs = Date.now();
    const dirs = getTelemetryPaths();

    for (const dir of dirs) {
      const storePath = path.join(dir, "live-sessions.json");
      const store = safeReadStore(storePath);

      for (const [id, sess] of Object.entries(store.sessions)) {
        if (nowMs - (sess.updatedAtMs || 0) > 6 * 3600 * 1000) {
          delete store.sessions[id];
        }
      }

      const prev = store.sessions[convId] || {
        conversationId: convId,
        status: "idle",
        turnActive: false,
        activeTool: null,
        toolArgs: null,
        lastUserInput: "",
        transcriptPath: "",
        cwd: "",
        modelName: "",
        error: null,
        terminationReason: null,
        canceledAtMs: 0,
        spawnedSubagents: [],
        definedSubagents: [],
        updatedAt: nowIso,
        updatedAtMs: nowMs,
      };

      prev.updatedAt = nowIso;
      prev.updatedAtMs = nowMs;
      if (payload.transcriptPath) prev.transcriptPath = expandHome(payload.transcriptPath);
      if (payload.cwd) prev.cwd = String(payload.cwd);
      if (payload.modelName) prev.modelName = String(payload.modelName);

      if (payload.lastUserInput && String(payload.lastUserInput) !== prev.lastUserInput) {
        // Fresh user prompt: reset prior turn subagents and canceled state
        prev.lastUserInput = String(payload.lastUserInput).slice(0, 280);
        if (eventName === "SessionStart" || eventName === "PreInvocation") {
          prev.spawnedSubagents = [];
          prev.terminationReason = null;
          prev.canceledAtMs = 0;
        }
      }

      if (eventName === "SessionStart" || eventName === "PreInvocation") {
        prev.turnActive = true;
        prev.status = "working";
        prev.error = null;
        prev.terminationReason = null;
        if (eventName === "PreInvocation") {
          // Model is thinking / formulating next step
          prev.activeTool = prev.activeTool || null;
        }
      } else if (eventName === "PreToolUse") {
        prev.turnActive = true;
        prev.status = "working";
        prev.error = null;
        prev.terminationReason = null;
        const tc = payload.toolCall || {};
        prev.activeTool = tc.name || null;
        prev.toolArgs = tc.args || null;

        if (tc.name === "define_subagent" && tc.args && typeof tc.args.name === "string") {
          if (!prev.definedSubagents.includes(tc.args.name)) {
            prev.definedSubagents.push(tc.args.name);
          }
        }
        if (tc.name === "invoke_subagent" && tc.args && Array.isArray(tc.args.Subagents)) {
          const existingList = Array.isArray(prev.spawnedSubagents) ? [...prev.spawnedSubagents] : [];
          tc.args.Subagents.forEach((s, idx) => {
            const typeName = String(s?.TypeName || "self");
            const role = String(s?.Role || s?.TypeName || "Subagente");
            const tempId = `${convId}-sub-${payload.stepIdx ?? 0}-${idx}`;
            const entry = {
              tempId,
              typeName,
              role,
              prompt: String(s?.Prompt || "").slice(0, 220),
              status: "working",
              spawnedAtMs: nowMs,
            };
            const matchIdx = existingList.findIndex(
              (item) => item.tempId === tempId || (item.typeName === typeName && item.role === role),
            );
            if (matchIdx >= 0) {
              existingList[matchIdx] = entry;
            } else {
              existingList.push(entry);
            }
          });
          prev.spawnedSubagents = existingList;
        }
      } else if (eventName === "PostToolUse") {
        const tc = payload.toolCall || {};
        if (payload.error) {
          prev.status = "error";
          prev.turnActive = true;
          prev.error = String(payload.error).slice(0, 200);
        } else {
          // Tool completed, turn continues back to model thinking
          prev.status = "working";
          prev.turnActive = true;
          if (tc.name === "manage_subagents" && (tc.args?.Action === "kill" || tc.args?.Action === "kill_all")) {
            prev.spawnedSubagents = [];
          }
        }
      } else if (eventName === "PostInvocation") {
        // Model finished one step; turn remains active until Stop hook confirms completion
        prev.status = "working";
        prev.turnActive = true;
      } else if (eventName === "Stop") {
        const reason = String(payload.terminationReason || "");
        prev.terminationReason = reason || null;

        if (reason === "USER_CANCELED") {
          prev.turnActive = false;
          prev.status = "canceled";
          prev.canceledAtMs = nowMs;
          prev.activeTool = null;
          prev.error = "Solicitud cancelada por el usuario";
          prev.spawnedSubagents = (prev.spawnedSubagents || []).map((s) => ({
            ...s,
            status: "canceled",
          }));
        } else if (payload.error || reason === "ERROR") {
          prev.turnActive = false;
          prev.status = "error";
          prev.error = String(payload.error || "Ejecución detenida con error").slice(0, 200);
        } else if (payload.fullyIdle === false) {
          prev.turnActive = true;
          prev.status = "working";
        } else {
          prev.turnActive = false;
          prev.status = "idle";
          prev.activeTool = null;
          prev.spawnedSubagents = (prev.spawnedSubagents || []).map((s) => ({
            ...s,
            status: "idle",
          }));
        }
      }

      store.sessions[convId] = prev;
      store.updatedAt = nowIso;
      safeWriteStore(dir, store);
    }
  }

  respondForEvent(eventName);
}

main().catch(() => {
  process.stdout.write("{}");
});
