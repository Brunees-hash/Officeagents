#!/usr/bin/env node
/**
 * Antigravity AI Office — Real-time Lifecycle Telemetry Hook (v1.5.0)
 * Captures turn-level execution state (turnActive, thinking, tool, USER_CANCELED, ERROR, fullyIdle,
 * awaitingConfirmation, thinkingStartedAtMs, isSwarm, and swarm/subagent rosters) without blocking execution.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const SWARM_TOOLS = new Set(["swarm", "post_message", "read_board", "swarm_wait"]);

function hasSwarmSlashCommand(text) {
  return Boolean(text && /(?:^|\s)\/swarm\b/i.test(String(text)));
}

function readTextResilient(filePath) {
  try {
    return fs.readFileSync(filePath, "utf8");
  } catch (err) {
    const code = err && typeof err === "object" ? err.code : undefined;
    if (code === "EBUSY" || code === "EPERM" || code === "EACCES") {
      let fd = null;
      try {
        fd = fs.openSync(filePath, "r");
        const stat = fs.fstatSync(fd);
        if (stat.size <= 0) return "";
        const buf = Buffer.allocUnsafe(stat.size);
        let offset = 0;
        while (offset < stat.size) {
          const bytesRead = fs.readSync(fd, buf, offset, stat.size - offset, offset);
          if (bytesRead <= 0) break;
          offset += bytesRead;
        }
        return buf.subarray(0, offset).toString("utf8");
      } catch {
        return null;
      } finally {
        if (fd !== null) {
          try {
            fs.closeSync(fd);
          } catch {
            // ignore close error
          }
        }
      }
    }
    return null;
  }
}

function expandHome(p) {
  if (!p || typeof p !== "string") return "";
  if (p.startsWith("~/") || p.startsWith("~\\")) {
    return path.join(os.homedir(), p.slice(2));
  }
  return p;
}

function getWslWindowsHomes() {
  const homes = [];
  if (process.platform === "linux" && fs.existsSync("/mnt/c/Users")) {
    try {
      const skip = new Set(["Public", "Default", "Default User", "All Users"]);
      for (const entry of fs.readdirSync("/mnt/c/Users", { withFileTypes: true })) {
        if (entry.isDirectory() && !skip.has(entry.name) && !entry.name.startsWith(".")) {
          const winHome = path.join("/mnt/c/Users", entry.name);
          if (fs.existsSync(path.join(winHome, ".gemini"))) {
            homes.push(winHome);
          }
        }
      }
    } catch {
      // ignore
    }
  }
  return homes;
}

function getTelemetryPaths() {
  const dirs = [path.join(os.homedir(), ".gemini", "ai-office-telemetry")];
  for (const winHome of getWslWindowsHomes()) {
    dirs.push(path.join(winHome, ".gemini", "ai-office-telemetry"));
  }
  return dirs;
}

function safeReadStore(filePath) {
  try {
    if (fs.existsSync(filePath)) {
      const rawText = readTextResilient(filePath);
      if (rawText) {
        const parsed = JSON.parse(rawText);
        if (parsed && typeof parsed === "object" && parsed.sessions) {
          return parsed;
        }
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
    const serialized = JSON.stringify(store, null, 2);
    fs.writeFileSync(tmp, serialized, "utf8");
    try {
      fs.renameSync(tmp, target);
    } catch (err) {
      const code = err && typeof err === "object" ? err.code : undefined;
      if (code === "EBUSY" || code === "EPERM" || code === "EACCES") {
        fs.writeFileSync(target, serialized, "utf8");
        try {
          fs.unlinkSync(tmp);
        } catch {
          // ignore cleanup failure
        }
      } else {
        throw err;
      }
    }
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

const CANCEL_SKIP_KEYS = new Set([
  "lastUserInput",
  "prompt",
  "Prompt",
  "content",
  "args",
  "toolArgs",
  "transcriptPath",
  "cwd",
]);
const CANCEL_BOOL_KEY_RE = /^(?:is_?|user_?|was_?)?(?:cancell?ed|aborted|interrupted)(?:_?by_?user)?$/i;
const CANCEL_REASON_KEYS = new Set([
  "terminationReason",
  "termination_reason",
  "stopReason",
  "stop_reason",
  "finishReason",
  "finish_reason",
  "cancelReason",
  "cancel_reason",
  "exitReason",
  "exit_reason",
  "reason",
  "status",
]);
const CANCEL_REASON_RE = /cancell?ed|abort|interrupt|stopped_by_user|user_stop/i;
const CANCEL_ERROR_KEY_RE = /(?:error|err|message|msg|detail|desc|cause|exception|failure|fault)/i;
const CANCEL_TEXT_RE =
  /user[_\s-]*cancell?ed|cancell?ed\s+agent\s+execution|agent\s+execution\s+(?:was\s+)?cancell?ed|context\s+cancell?ed|code\s*=\s*cancell?ed|operation\s+was\s+aborted|aborterror|the\s+user\s+aborted|request\s+aborted|stream\s+(?:aborted|cancell?ed)|execution\s+(?:was\s+)?(?:cancell?ed|aborted|interrupted)|cancell?ed\s+by\s+user|^\s*(?:cancell?ed|aborted|interrupted)\s*$/i;

function extractTextField(value) {
  if (!value) return "";
  if (typeof value === "string") return value;
  if (typeof value === "object") {
    if (typeof value.message === "string") return value.message;
    try {
      return JSON.stringify(value);
    } catch {
      return "";
    }
  }
  return String(value);
}

function extractTranscriptText(content) {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((item) => {
        if (typeof item === "string") return item;
        if (item && typeof item === "object" && "text" in item) {
          return String(item.text ?? "");
        }
        return "";
      })
      .filter(Boolean)
      .join(" ");
  }
  if (content && typeof content === "object") {
    try {
      return JSON.stringify(content);
    } catch {
      return "";
    }
  }
  return "";
}

function isCancelPayload(payload) {
  function walk(node, depth, inErrorContext) {
    if (!node || typeof node !== "object" || depth > 4) return false;
    if (Array.isArray(node)) {
      for (const item of node) {
        if (inErrorContext && typeof item === "string" && CANCEL_TEXT_RE.test(item)) {
          return true;
        }
        if (item && typeof item === "object" && walk(item, depth + 1, inErrorContext)) {
          return true;
        }
      }
      return false;
    }

    for (const [key, val] of Object.entries(node)) {
      if (CANCEL_SKIP_KEYS.has(key)) continue;

      if (val === true && CANCEL_BOOL_KEY_RE.test(key)) {
        return true;
      }

      if (
        CANCEL_REASON_KEYS.has(key) &&
        (typeof val === "string" || typeof val === "number") &&
        CANCEL_REASON_RE.test(String(val))
      ) {
        return true;
      }

      const isErrCtx = inErrorContext || CANCEL_ERROR_KEY_RE.test(key);
      if (isErrCtx && typeof val === "string" && CANCEL_TEXT_RE.test(val)) {
        return true;
      }

      if (val && typeof val === "object") {
        if (walk(val, depth + 1, isErrCtx)) {
          return true;
        }
        if (isErrCtx && depth === 4) {
          const fallbackText = extractTextField(val);
          if (fallbackText && CANCEL_TEXT_RE.test(fallbackText)) {
            return true;
          }
        }
      }
    }
    return false;
  }

  return walk(payload, 0, false);
}

function pickPreferredTranscriptInDir(logsDir) {
  if (!logsDir || !fs.existsSync(logsDir)) return "";
  const compact = path.join(logsDir, "transcript.jsonl");
  const full = path.join(logsDir, "transcript_full.jsonl");
  const hasCompact = fs.existsSync(compact);
  const hasFull = fs.existsSync(full);
  if (hasCompact && hasFull) {
    try {
      const cStat = fs.statSync(compact);
      const fStat = fs.statSync(full);
      const preferFull =
        fStat.mtimeMs > cStat.mtimeMs || (fStat.mtimeMs >= cStat.mtimeMs - 50 && fStat.size >= cStat.size);
      return preferFull ? full : compact;
    } catch {
      return compact;
    }
  }
  if (hasFull) return full;
  if (hasCompact) return compact;
  return "";
}

function resolveTranscriptFile(transcriptPathHint, convId) {
  if (transcriptPathHint && typeof transcriptPathHint === "string") {
    const expanded = expandHome(transcriptPathHint);
    if (expanded) {
      try {
        if (fs.existsSync(expanded)) {
          const st = fs.statSync(expanded);
          if (st.isDirectory()) {
            const direct =
              pickPreferredTranscriptInDir(expanded) ||
              pickPreferredTranscriptInDir(path.join(expanded, ".system_generated", "logs"));
            if (direct) return direct;
          } else {
            const siblingPreferred = pickPreferredTranscriptInDir(path.dirname(expanded));
            return siblingPreferred || expanded;
          }
        } else {
          const siblingPreferred = pickPreferredTranscriptInDir(path.dirname(expanded));
          if (siblingPreferred) return siblingPreferred;
        }
      } catch {
        // fall through to convId lookup
      }
    }
  }

  if (convId) {
    const candidateLogsDirs = [];
    if (process.env.BRAIN_DIR) {
      candidateLogsDirs.push(path.join(expandHome(process.env.BRAIN_DIR), convId, ".system_generated", "logs"));
    }
    const homes = [os.homedir(), ...getWslWindowsHomes()];
    for (const home of homes) {
      candidateLogsDirs.push(
        path.join(home, ".gemini", "antigravity", "brain", convId, ".system_generated", "logs"),
        path.join(home, ".gemini", "antigravity-ide", "brain", convId, ".system_generated", "logs"),
        path.join(home, ".gemini", "antigravity-cli", "brain", convId, ".system_generated", "logs"),
        path.join(home, ".gemini", "jetski", "brain", convId, ".system_generated", "logs"),
      );
    }
    for (const logsDir of candidateLogsDirs) {
      const picked = pickPreferredTranscriptInDir(logsDir);
      if (picked) return picked;
    }
  }

  return "";
}

function isTranscriptTurnUnanswered(transcriptPathHint, convId) {
  const filePath = resolveTranscriptFile(transcriptPathHint, convId);
  if (!filePath) return "missing";

  try {
    const stat = fs.statSync(filePath);
    if (stat.size <= 0) return "missing";
    const readSize = Math.min(262144, stat.size);
    const startOffset = Math.max(0, stat.size - readSize);
    const buf = Buffer.alloc(readSize);
    let bytesRead = 0;
    const fd = fs.openSync(filePath, "r");
    try {
      bytesRead = fs.readSync(fd, buf, 0, readSize, startOffset);
    } finally {
      fs.closeSync(fd);
    }

    const tailText = buf.subarray(0, bytesRead).toString("utf8").replace(/\u0000/g, "");
    const rawLines = tailText.split(/\r?\n/);
    if (startOffset > 0 && rawLines.length > 0) {
      rawLines.shift();
    }

    const records = [];
    for (const line of rawLines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      try {
        const parsed = JSON.parse(trimmed);
        if (parsed && typeof parsed === "object") {
          records.push(parsed);
        }
      } catch {
        // ignore partial/corrupt JSONL line
      }
    }

    let lastUserIdx = -1;
    for (let i = 0; i < records.length; i++) {
      const rec = records[i];
      const type = String(rec.type ?? "GENERIC").toUpperCase();
      const source = String(rec.source ?? "SYSTEM").toUpperCase();
      const status = String(rec.status ?? "DONE").toUpperCase();
      const isCancelTypeOrStatus =
        status === "CANCELLED" ||
        status === "CANCELED" ||
        status === "ABORTED" ||
        status === "INTERRUPTED" ||
        status === "STOPPED" ||
        /(?:CANCEL|ABORT|INTERRUPT)/i.test(type);
      if (type === "USER_INPUT" || (source === "USER_EXPLICIT" && type === "GENERIC" && !isCancelTypeOrStatus)) {
        lastUserIdx = i;
      }
    }

    if (lastUserIdx === -1) {
      return "unknown";
    }

    let hasError = false;
    let answered = false;
    let modelStepsAfterUser = 0;
    let sawAsyncParkTool = false;
    let sawHandoffTool = false;

    for (let i = lastUserIdx + 1; i < records.length; i++) {
      const rec = records[i];
      const type = String(rec.type ?? "GENERIC").toUpperCase();
      const status = String(rec.status ?? "DONE").toUpperCase();
      const reasons = [rec.termination_reason, rec.stop_reason, rec.finish_reason]
        .map((v) => extractTextField(v))
        .filter(Boolean)
        .join(" ");
      const contentText = extractTranscriptText(rec.content);
      const combinedText = [
        contentText,
        extractTextField(rec.error),
        extractTextField(rec.error_message),
        extractTextField(rec.message),
        extractTextField(rec.status_message),
        extractTextField(rec.details),
      ]
        .filter(Boolean)
        .join(" ");

      const explicitCancel =
        status === "CANCELLED" ||
        status === "CANCELED" ||
        status === "ABORTED" ||
        status === "INTERRUPTED" ||
        status === "STOPPED" ||
        status === "STEP_STATUS_CANCELED" ||
        status === "STEP_STATUS_CANCELLED" ||
        /(?:CANCEL|ABORT|INTERRUPT)/i.test(type) ||
        (reasons && CANCEL_REASON_RE.test(reasons)) ||
        (!/^(VIEW_FILE|READ_FILE|GREP)$/i.test(type) && combinedText && CANCEL_TEXT_RE.test(combinedText));

      if (explicitCancel) {
        return "canceled";
      }

      const lineIsError =
        type === "ERROR_MESSAGE" ||
        status === "ERROR" ||
        status === "FAILED" ||
        Boolean(rec.error) ||
        Boolean(rec.error_message);
      if (lineIsError) {
        hasError = true;
        answered = false;
        continue;
      }

      const toolCalls = Array.isArray(rec.tool_calls) ? rec.tool_calls : [];
      if (type === "PLANNER_RESPONSE" || toolCalls.length > 0) {
        modelStepsAfterUser++;
      }

      for (const tc of toolCalls) {
        const tn = String(tc?.name ?? "").toLowerCase();
        if (tn === "exit_plan_mode" || tn === "enter_plan_mode" || tn === "ask_question") {
          sawHandoffTool = true;
        } else if (
          tn === "invoke_subagent" ||
          tn === "send_message" ||
          tn === "swarm" ||
          tn === "swarm_wait" ||
          tn === "post_message" ||
          tn === "read_board" ||
          tn === "schedule" ||
          (tn === "run_command" && tc?.args?.IsDaemon === true)
        ) {
          sawHandoffTool = false;
          sawAsyncParkTool = true;
        } else if (tn) {
          sawHandoffTool = false;
        }
      }

      if (/running as a background task|sent to the background as a task/i.test(contentText)) {
        sawAsyncParkTool = true;
      }

      if (type === "PLANNER_RESPONSE") {
        if (status === "DONE" && toolCalls.length === 0 && contentText.trim().length > 0) {
          answered = true;
          hasError = false;
        } else {
          answered = false;
        }
      }
    }

    if (hasError) return "error";
    if (answered) return "answered";
    if (sawHandoffTool) return "parked_handoff";
    if (sawAsyncParkTool) return "parked_async";
    return modelStepsAfterUser === 0 ? "bare_unanswered" : "mid_turn_unanswered";
  } catch {
    return "missing";
  }
}

function extractPayloadReason(payload) {
  return String(
    payload?.terminationReason ||
      payload?.termination_reason ||
      payload?.stopReason ||
      payload?.stop_reason ||
      payload?.finishReason ||
      payload?.finish_reason ||
      payload?.cancelReason ||
      payload?.cancel_reason ||
      payload?.exitReason ||
      payload?.exit_reason ||
      payload?.reason ||
      "",
  );
}

function markCanceled(prev, nowMs, payload) {
  const reason = extractPayloadReason(payload) || prev.terminationReason || "USER_CANCELED";
  prev.terminationReason = String(reason) || null;
  prev.turnActive = false;
  prev.status = "canceled";
  prev.phase = "stopped";
  prev.stoppedAtMs = nowMs;
  prev.canceledAtMs = nowMs;
  prev.activeTool = null;
  prev.parkedOnSwarmWait = false;
  prev.awaitingConfirmation = false;
  prev.thinkingStartedAtMs = null;
  prev.error = "Solicitud cancelada por el usuario";
  prev.spawnedSubagents = (prev.spawnedSubagents || []).map((s) => ({
    ...s,
    status: "canceled",
  }));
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
        phase: "stopped",
        turnActive: false,
        turnStartedAtMs: 0,
        preInvocationAtMs: 0,
        lastPostAtMs: 0,
        stoppedAtMs: 0,
        completedInvocationsInTurn: 0,
        recentHooks: [],
        activeTool: null,
        toolArgs: null,
        awaitingConfirmation: false,
        thinkingStartedAtMs: null,
        isSwarmTurn: false,
        isSwarm: false,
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

      prev.phase = prev.phase || (prev.turnActive ? "in_invocation" : "stopped");
      prev.turnStartedAtMs = prev.turnStartedAtMs || 0;
      prev.preInvocationAtMs = prev.preInvocationAtMs || 0;
      prev.lastPostAtMs = prev.lastPostAtMs || 0;
      prev.stoppedAtMs = prev.stoppedAtMs || 0;
      prev.completedInvocationsInTurn = prev.completedInvocationsInTurn || 0;
      prev.recentHooks = Array.isArray(prev.recentHooks) ? prev.recentHooks : [];
      prev.definedSubagents = Array.isArray(prev.definedSubagents) ? prev.definedSubagents : [];
      prev.spawnedSubagents = Array.isArray(prev.spawnedSubagents) ? prev.spawnedSubagents : [];
      prev.awaitingConfirmation = Boolean(prev.awaitingConfirmation);
      prev.thinkingStartedAtMs =
        typeof prev.thinkingStartedAtMs === "number" && Number.isFinite(prev.thinkingStartedAtMs)
          ? prev.thinkingStartedAtMs
          : null;
      prev.isSwarmTurn = Boolean(prev.isSwarmTurn ?? prev.isSwarm);
      prev.isSwarm = prev.isSwarmTurn;

      prev.updatedAt = nowIso;
      prev.updatedAtMs = nowMs;
      if (payload.transcriptPath) prev.transcriptPath = expandHome(payload.transcriptPath);
      if (payload.cwd) prev.cwd = String(payload.cwd);
      if (payload.modelName) prev.modelName = String(payload.modelName);

      const incomingUserInput = payload.lastUserInput ? String(payload.lastUserInput).slice(0, 280) : "";
      const hasNewUserInput = Boolean(incomingUserInput && incomingUserInput !== prev.lastUserInput);
      if (incomingUserInput) {
        prev.lastUserInput = incomingUserInput;
      }

      if (eventName === "SessionStart" || eventName === "PreInvocation") {
        const hasLiveSwarmRoster =
          Boolean(prev.isSwarmTurn) &&
          Array.isArray(prev.spawnedSubagents) &&
          prev.spawnedSubagents.some((s) => s.status === "working");
        if (!prev.turnActive || hasNewUserInput) {
          if (!hasNewUserInput && hasLiveSwarmRoster) {
            // Waking up mid-swarm (e.g. after swarm_wait): keep active swarm roster & isSwarmTurn!
            prev.turnStartedAtMs = prev.turnStartedAtMs || nowMs;
            prev.stoppedAtMs = 0;
            prev.canceledAtMs = 0;
            prev.activeTool = null;
            prev.toolArgs = null;
            prev.thinkingStartedAtMs = prev.thinkingStartedAtMs || nowMs;
            prev.isSwarmTurn = true;
          } else {
            // Start a fresh turn: reset one-shot subagents while keeping un-killed swarm workers if /swarm continues
            const keepSwarm =
              hasSwarmSlashCommand(incomingUserInput) &&
              Array.isArray(prev.spawnedSubagents) &&
              prev.spawnedSubagents.some((s) => s.typeName === "swarm-worker" && s.status === "working");
            prev.turnStartedAtMs = nowMs;
            prev.completedInvocationsInTurn = 0;
            prev.stoppedAtMs = 0;
            prev.canceledAtMs = 0;
            prev.spawnedSubagents = keepSwarm
              ? prev.spawnedSubagents.filter((s) => s.typeName === "swarm-worker" && s.status === "working")
              : [];
            prev.activeTool = null;
            prev.toolArgs = null;
            prev.thinkingStartedAtMs = nowMs;
            prev.isSwarmTurn = hasSwarmSlashCommand(incomingUserInput);
          }
        } else {
          prev.activeTool = null;
          prev.toolArgs = null;
          if (!prev.thinkingStartedAtMs) {
            prev.thinkingStartedAtMs = nowMs;
          }
        }
        prev.parkedOnSwarmWait = false;
        prev.awaitingConfirmation = false;
        prev.turnActive = true;
        prev.status = "working";
        prev.phase = "in_invocation";
        prev.preInvocationAtMs = nowMs;
        prev.error = null;
        prev.terminationReason = null;
        prev.canceledAtMs = 0;
      } else if (eventName === "PreToolUse") {
        const hasWorkingRoster =
          Array.isArray(prev.spawnedSubagents) && prev.spawnedSubagents.some((s) => s.status === "working");
        if (!prev.turnStartedAtMs || !prev.turnActive) {
          prev.turnStartedAtMs = nowMs;
          prev.stoppedAtMs = 0;
          if (hasNewUserInput) {
            const keepSwarm =
              hasSwarmSlashCommand(incomingUserInput) &&
              hasWorkingRoster &&
              prev.spawnedSubagents.some((s) => s.typeName === "swarm-worker" && s.status === "working");
            prev.spawnedSubagents = keepSwarm
              ? prev.spawnedSubagents.filter((s) => s.typeName === "swarm-worker" && s.status === "working")
              : [];
            prev.completedInvocationsInTurn = 0;
          }
          prev.isSwarmTurn = hasSwarmSlashCommand(incomingUserInput) || Boolean(prev.isSwarmTurn && hasWorkingRoster);
        } else if (hasNewUserInput) {
          prev.isSwarmTurn = hasSwarmSlashCommand(incomingUserInput);
        }
        prev.turnActive = true;
        prev.status = "working";
        prev.phase = "in_tool";
        prev.thinkingStartedAtMs = null;
        prev.error = null;
        prev.terminationReason = null;
        prev.canceledAtMs = 0;
        const tc = payload.toolCall || {};
        const tcNameLower = String(tc.name || "").toLowerCase();
        prev.activeTool = tc.name || null;
        prev.toolArgs = tc.args || null;
        prev.parkedOnSwarmWait = tcNameLower === "swarm_wait";
        prev.awaitingConfirmation =
          tcNameLower === "ask_question" ||
          tcNameLower === "exit_plan_mode" ||
          payload.waitingForApproval === true;
        if (SWARM_TOOLS.has(tcNameLower)) {
          prev.isSwarmTurn = true;
        }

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
            const matchIdx = existingList.findIndex((item) => item.tempId === tempId);
            if (matchIdx >= 0) {
              existingList[matchIdx] = entry;
            } else {
              existingList.push(entry);
            }
          });
          prev.spawnedSubagents = existingList;
        }
        if (tcNameLower === "swarm" && tc.args) {
          const act = String(tc.args.action || "").toLowerCase();
          const existingList = Array.isArray(prev.spawnedSubagents) ? [...prev.spawnedSubagents] : [];
          if (act === "add") {
            const rawName = String(tc.args.name || "swarm").trim() || "swarm";
            const brief = String(tc.args.brief || "").trim();
            const tasks = Array.isArray(tc.args.tasks)
              ? tc.args.tasks.map((x) => String(x ?? "").trim()).filter(Boolean)
              : [];
            const n =
              typeof tc.args.n === "number" && Number.isFinite(tc.args.n) && tc.args.n > 1
                ? Math.min(20, Math.floor(tc.args.n))
                : 1;
            const entries = [];
            if (tasks.length > 0) {
              for (let idx = 0; idx < tasks.length; idx++) {
                const wName = tasks.length > 1 || n > 1 ? `${rawName}-${idx + 1}` : rawName;
                const wBrief = brief ? `${tasks[idx]} · ${brief}` : tasks[idx];
                entries.push({ wName, wBrief });
              }
            } else if (n > 1) {
              for (let k = 1; k <= n; k++) {
                entries.push({ wName: `${rawName}-${k}`, wBrief: brief });
              }
            } else {
              entries.push({ wName: rawName, wBrief: brief });
            }
            for (const { wName, wBrief } of entries) {
              const tempId = `swarm-${convId}-${wName.toLowerCase()}`;
              const entry = {
                tempId,
                typeName: "swarm-worker",
                role: wName,
                prompt: wBrief.slice(0, 220),
                status: "working",
                spawnedAtMs: nowMs,
              };
              const matchIdx = existingList.findIndex((item) => item.tempId === tempId);
              if (matchIdx >= 0) {
                existingList[matchIdx] = entry;
              } else {
                existingList.push(entry);
              }
            }
            prev.spawnedSubagents = existingList;
          } else if (act === "kill") {
            const killName = String(tc.args.name || "").trim().toLowerCase();
            if (killName) {
              const killId = `swarm-${convId}-${killName}`;
              prev.spawnedSubagents = existingList.map((item) =>
                item.tempId === killId ? { ...item, status: "idle" } : item,
              );
            }
          }
        }
      } else if (eventName === "PostToolUse") {
        const tc = payload.toolCall || {};
        if (tc.name === "manage_subagents" && (tc.args?.Action === "kill" || tc.args?.Action === "kill_all")) {
          prev.spawnedSubagents = [];
        }

        if (isCancelPayload(payload)) {
          markCanceled(prev, nowMs, payload);
        } else if (!prev.turnActive) {
          // Turn already stopped or canceled — never revive turnActive or status = "working"
          prev.activeTool = null;
          prev.thinkingStartedAtMs = null;
        } else if (payload.error) {
          const errText = extractTextField(payload.error);
          if (errText && (CANCEL_TEXT_RE.test(errText) || CANCEL_REASON_RE.test(errText))) {
            markCanceled(prev, nowMs, payload);
          } else {
            prev.status = "error";
            prev.phase = "between_steps";
            prev.lastPostAtMs = nowMs;
            prev.thinkingStartedAtMs = null;
            prev.awaitingConfirmation = false;
            prev.error = errText.slice(0, 200);
          }
        } else {
          // Tool completed, turn continues back to model thinking
          prev.status = "working";
          prev.turnActive = true;
          prev.phase = "between_steps";
          prev.lastPostAtMs = nowMs;
          prev.activeTool = null;
          if (payload.waitingForApproval === true) {
            prev.awaitingConfirmation = true;
          }
        }
      } else if (eventName === "PostInvocation") {
        if (isCancelPayload(payload)) {
          markCanceled(prev, nowMs, payload);
        } else if (!prev.turnActive) {
          // Turn already stopped or canceled — never revive turnActive or status = "working"
          prev.activeTool = null;
          prev.thinkingStartedAtMs = null;
        } else if (payload.error) {
          const errText = extractTextField(payload.error);
          if (errText && (CANCEL_TEXT_RE.test(errText) || CANCEL_REASON_RE.test(errText))) {
            markCanceled(prev, nowMs, payload);
          } else {
            prev.status = "error";
            prev.turnActive = false;
            prev.phase = "stopped";
            prev.stoppedAtMs = nowMs;
            prev.thinkingStartedAtMs = null;
            prev.awaitingConfirmation = false;
            prev.error = errText.slice(0, 200);
          }
        } else {
          // Model finished one step; turn transitions to between_steps until PreToolUse or Stop
          prev.status = "working";
          prev.turnActive = true;
          prev.phase = "between_steps";
          prev.lastPostAtMs = nowMs;
          prev.completedInvocationsInTurn = (prev.completedInvocationsInTurn || 0) + 1;
          prev.activeTool = null;
        }
      } else if (eventName === "Stop") {
        const reason = extractPayloadReason(payload);
        const priorPhase = prev.phase;
        const priorToolLower = String(prev.activeTool || "").toLowerCase();
        const wasAwaitingConfirmation = Boolean(prev.awaitingConfirmation);
        prev.turnActive = false;
        prev.stoppedAtMs = nowMs;
        prev.thinkingStartedAtMs = null;
        if (reason) prev.terminationReason = reason;

        if (isCancelPayload(payload)) {
          markCanceled(prev, nowMs, payload);
        } else if (prev.status === "canceled" && nowMs - (prev.canceledAtMs || 0) < 15000) {
          prev.phase = "stopped";
          prev.activeTool = null;
          prev.awaitingConfirmation = false;
        } else if (payload.error || reason.toUpperCase() === "ERROR") {
          const errText = extractTextField(payload.error);
          if (errText && (CANCEL_TEXT_RE.test(errText) || CANCEL_REASON_RE.test(errText))) {
            markCanceled(prev, nowMs, payload);
          } else {
            prev.status = "error";
            prev.phase = "stopped";
            prev.activeTool = null;
            prev.awaitingConfirmation = false;
            prev.terminationReason = reason || "ERROR";
            prev.error = (errText || "Ejecución detenida con error").slice(0, 200);
          }
        } else if (payload.waitingForApproval === true || wasAwaitingConfirmation) {
          prev.status = "idle";
          prev.phase = "stopped";
          prev.activeTool = null;
          prev.awaitingConfirmation = true;
          prev.terminationReason = reason || null;
          prev.spawnedSubagents = (prev.spawnedSubagents || []).map((s) => ({
            ...s,
            status: "idle",
          }));
        } else {
          const interruptedMidStep = priorPhase === "in_invocation" || priorPhase === "in_tool";
          const hasActiveSpawnedSubagents =
            Array.isArray(prev.spawnedSubagents) && prev.spawnedSubagents.some((s) => s.status === "working");
          const isExplicitNormalReason =
            Boolean(reason) &&
            /^(?:COMPLETE|COMPLETED|DONE|SUCCESS|END_TURN|STOP_SEQUENCE|NATURAL|FINISHED|OK|TOOL_HANDOFF|PLAN_HANDOFF)$/i.test(
              reason.trim(),
            );

          let txState = isTranscriptTurnUnanswered(payload.transcriptPath || prev.transcriptPath, convId);
          const parkedOnSwarmWait =
            Boolean(prev.parkedOnSwarmWait) ||
            priorToolLower === "swarm_wait" ||
            txState === "parked_async" ||
            (prev.isSwarmTurn && hasActiveSpawnedSubagents && txState !== "answered");

          if (txState === "canceled") {
            markCanceled(prev, nowMs, payload);
          } else if (
            payload.fullyIdle === false ||
            parkedOnSwarmWait ||
            (!interruptedMidStep && (hasActiveSpawnedSubagents || (prev.isSwarmTurn && txState !== "answered")))
          ) {
            // Background tasks, swarm workers, or subagents are still active — stay working, never explode!
            prev.status = "working";
            prev.turnActive = true;
            prev.phase = "between_steps";
            prev.lastPostAtMs = nowMs;
            prev.activeTool = priorToolLower === "swarm_wait" || prev.parkedOnSwarmWait ? "swarm_wait" : null;
          } else if (txState === "parked_handoff" || isExplicitNormalReason) {
            prev.status = "idle";
            prev.phase = "stopped";
            prev.activeTool = null;
            prev.parkedOnSwarmWait = false;
            prev.terminationReason = reason || null;
            if (txState === "parked_handoff") {
              prev.awaitingConfirmation = true;
            }
            prev.spawnedSubagents = (prev.spawnedSubagents || []).map((s) => ({
              ...s,
              status: "idle",
            }));
          } else if (txState === "error") {
            prev.status = "error";
            prev.phase = "stopped";
            prev.activeTool = null;
            prev.awaitingConfirmation = false;
            prev.error = prev.error || "Ejecución detenida con error";
          } else if (txState === "bare_unanswered" || (txState === "mid_turn_unanswered" && interruptedMidStep)) {
            // Wait briefly for concurrent transcript.jsonl final flush before confirming abandonment/cancel
            await new Promise((r) => setTimeout(r, 120));
            txState = isTranscriptTurnUnanswered(payload.transcriptPath || prev.transcriptPath, convId);
            if (
              txState === "canceled" ||
              txState === "bare_unanswered" ||
              (txState === "mid_turn_unanswered" && interruptedMidStep)
            ) {
              markCanceled(prev, nowMs, payload);
            } else if (txState === "parked_async" && !interruptedMidStep) {
              prev.status = "working";
              prev.turnActive = true;
              prev.phase = "between_steps";
              prev.lastPostAtMs = nowMs;
              prev.activeTool = null;
            } else if (txState === "error") {
              prev.status = "error";
              prev.phase = "stopped";
              prev.activeTool = null;
              prev.awaitingConfirmation = false;
              prev.error = prev.error || "Ejecución detenida con error";
            } else {
              prev.status = "idle";
              prev.phase = "stopped";
              prev.activeTool = null;
              prev.terminationReason = reason || null;
              if (txState === "parked_handoff") {
                prev.awaitingConfirmation = true;
              }
              prev.spawnedSubagents = (prev.spawnedSubagents || []).map((s) => ({
                ...s,
                status: "idle",
              }));
            }
          } else if (interruptedMidStep && txState === "missing" && (prev.completedInvocationsInTurn || 0) === 0) {
            markCanceled(prev, nowMs, payload);
          } else {
            prev.status = "idle";
            prev.phase = "stopped";
            prev.activeTool = null;
            prev.terminationReason = reason || null;
            prev.spawnedSubagents = (prev.spawnedSubagents || []).map((s) => ({
              ...s,
              status: "idle",
            }));
          }
        }
      }

      prev.isSwarm = Boolean(prev.isSwarmTurn);

      if (eventName) {
        prev.recentHooks.push({
          event: eventName,
          atMs: nowMs,
          phase: prev.phase,
          status: prev.status,
        });
        if (prev.recentHooks.length > 6) {
          prev.recentHooks = prev.recentHooks.slice(-6);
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
