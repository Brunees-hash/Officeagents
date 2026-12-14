import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type {
  AgentStatus,
  AgentStepSummary,
  AutomationMeta,
  BrainDirStatus,
  CharacterStyle,
  ConversationDetail,
  OfficeAgent,
  OfficeEvent,
  OfficePreferences,
  OfficeSnapshot,
  SubagentRef,
  TurnPhaseItem,
  TurnState,
  ZoneId,
} from "./types.js";
import {
  buildHumanIdleAction,
  buildHumanThinkingAction,
  classifyAgentZone,
  classifyAutomationProp,
  cleanMarkdownForHumans,
  DEFAULT_OFFICE_ROSTER,
  formatCronSchedule,
  formatToolActionSpanish,
  ZONE_METADATA,
} from "./zone-classifier.js";

interface RawToolCall {
  name?: string;
  args?: Record<string, unknown>;
}

interface RawTranscriptLine {
  step_index?: number;
  source?: string;
  type?: string;
  status?: string;
  created_at?: string;
  content?: unknown;
  tool_calls?: RawToolCall[];
  thinking?: string;
  error?: unknown;
  error_message?: unknown;
  message?: unknown;
  status_message?: unknown;
  details?: unknown;
  termination_reason?: unknown;
  stop_reason?: unknown;
  finish_reason?: unknown;
}

export interface ParsedTranscript {
  conversationId: string;
  sourceApp: "antigravity" | "antigravity-ide" | "antigravity-cli";
  transcriptPath: string;
  mtimeMs: number;
  fileSize: number;
  title: string;
  summary: string;
  status: AgentStatus;
  turnState: TurnState;
  turnDeliveredFinalReply?: boolean;
  activeTool: string | null;
  currentAction: string;
  recentTools: string[];
  definedSubagents: string[];
  invokedSubagents: SubagentRef[];
  scheduledTasks: Array<{ prompt: string; cron: string; createdAt: string }>;
  errorMessage: string | null;
  stepsCount: number;
  steps: AgentStepSummary[];
  lastTurnSteps?: AgentStepSummary[];
  hasHumanTurn: boolean;
  lastUpdatedAt: string;
  contentSample: string;
  awaitingConfirmation: boolean;
  thinkingSinceMs?: number | null;
  isSwarm: boolean;
}

interface TelemetrySubagent {
  tempId: string;
  typeName: string;
  role: string;
  prompt: string;
  status: AgentStatus;
  spawnedAtMs: number;
}

interface TelemetrySession {
  conversationId: string;
  status: AgentStatus;
  phase?: "in_invocation" | "in_tool" | "between_steps" | "stopped";
  turnActive?: boolean;
  turnStartedAtMs?: number;
  preInvocationAtMs?: number;
  lastPostAtMs?: number;
  stoppedAtMs?: number;
  completedInvocationsInTurn?: number;
  activeTool: string | null;
  toolArgs: Record<string, unknown> | null;
  awaitingConfirmation?: boolean;
  thinkingStartedAtMs?: number | null;
  isSwarmTurn?: boolean;
  isSwarm?: boolean;
  lastUserInput: string;
  transcriptPath: string;
  cwd: string;
  modelName: string;
  error: string | null;
  terminationReason?: string | null;
  canceledAtMs?: number;
  spawnedSubagents: TelemetrySubagent[];
  definedSubagents: string[];
  updatedAt: string;
  updatedAtMs: number;
}

export interface DiscoveredAutomation {
  id: string;
  name: string;
  prompt: string;
  cron: string;
  scheduleLabel: string;
  paused: boolean;
  source: "sidecar" | "schedule";
  lastRunAt: string | null;
}

interface CacheEntry {
  mtimeMs: number;
  size: number;
  parsed: ParsedTranscript;
}

// Keep agents visibly working during long LLM reasoning / tool execution turns (up to 3 minutes)
const ACTIVE_RECENCY_MS = 180_000;
const BARE_USER_INPUT_RECENCY_MS = 90_000;
const HOOK_WORKING_STALE_MS = 180_000;
const HOOK_CACHE_FALLBACK_TTL_MS = 10_000;
const BETWEEN_STEPS_STALL_MS = 2_200;
const SUBAGENT_TEMP_TTL_MS = 240_000;
const CANCELED_DISPLAY_TTL_MS = 22_000;
const RECENT_CONVERSATION_LIMIT = 36;
const DIR_SCAN_CACHE_TTL_MS = 3_500;
const SIDECARS_SCAN_CACHE_TTL_MS = 6_000;
const CUSTOM_AGENTS_CACHE_TTL_MS = 15_000;
const WSL_HOMES_CACHE_TTL_MS = 30_000;
const SWARM_TOOL_NAMES = new Set(["swarm", "post_message", "read_board", "swarm_wait"]);
const SKIP_SCAN_DIRS = new Set([
  "browser_sandbox",
  "scratch",
  "uploads",
  "upload",
  "artifacts",
  ".agents",
  "node_modules",
  ".git",
  "tasks",
  "chunks",
]);
const INTERNAL_TIMER_RE =
  /\[monitor\]|\bswarm_monitor\b|\bstall\s+monitor\b|\bcheck\s+task-\d+|\btask-\d+\s+status\b|\bpoll\s+task\b/i;

/**
 * Windows NTFS lock-resilient UTF-8 reader: retries once via low-level openSync/fstatSync/readSync
 * on transient EBUSY/EPERM/EACCES sharing errors, returning null if still locked.
 */
export function readTextResilient(filePath: string): string | null {
  try {
    return fs.readFileSync(filePath, "utf8");
  } catch (err) {
    const code = (err as NodeJS.ErrnoException | undefined)?.code;
    if (code === "EBUSY" || code === "EPERM" || code === "EACCES") {
      let fd: number | null = null;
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

function parseIsoMs(iso: string | undefined): number | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : null;
}

export function buildTurnTimeline(
  steps: AgentStepSummary[],
  nowMs = Date.now(),
): { turnTimeline: TurnPhaseItem[]; totalTurnDurationMs: number } {
  if (!steps || steps.length === 0) {
    return { turnTimeline: [], totalTurnDurationMs: 0 };
  }

  const turnTimeline: TurnPhaseItem[] = [];

  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    const nextStep = i + 1 < steps.length ? steps[i + 1] : null;
    const stepStartMs = parseIsoMs(step.createdAt);
    const nextStartMs = nextStep ? parseIsoMs(nextStep.createdAt) : null;

    let durationMs = 0;
    if (stepStartMs !== null) {
      if (nextStartMs !== null) {
        durationMs = Math.max(0, nextStartMs - stepStartMs);
      } else if (step.status.toUpperCase() === "RUNNING") {
        durationMs = Math.max(0, nowMs - stepStartMs);
      }
    }

    const upperType = step.type.toUpperCase();
    const upperStatus = step.status.toUpperCase();
    const isCancel =
      upperStatus === "CANCELLED" ||
      upperStatus === "CANCELED" ||
      upperStatus === "ABORTED" ||
      upperStatus === "INTERRUPTED" ||
      upperStatus === "STOPPED" ||
      upperStatus === "STEP_STATUS_CANCELED" ||
      upperStatus === "STEP_STATUS_CANCELLED" ||
      /(?:CANCEL|ABORT|INTERRUPT)/i.test(upperType) ||
      /user[_\s-]*cancell?ed(?:\s+agent\s+execution)?/i.test(step.summary);

    let kind: TurnPhaseItem["kind"] = "thinking";
    let label = "💭 Analizando solución";

    if (
      upperType === "USER_INPUT" ||
      (step.source.toUpperCase() === "USER_EXPLICIT" && upperType === "GENERIC" && !isCancel)
    ) {
      kind = "thinking";
      label = "📩 Recibió tu mensaje";
    } else if (isCancel) {
      kind = "canceled";
      label = "💥 Solicitud cancelada";
    } else if (
      step.isError ||
      upperType === "ERROR_MESSAGE" ||
      upperStatus === "ERROR" ||
      upperStatus === "FAILED"
    ) {
      kind = "error";
      label =
        step.toolNames.length > 0
          ? `❌ Problema (${truncateText(formatToolActionSpanish(step.toolNames[0]), 28)})`
          : "❌ Problema detectado";
    } else if (step.toolNames.includes("invoke_subagent")) {
      kind = "subagent";
      label = "🤝 Coordinando con equipo";
    } else if (step.toolNames.length > 0) {
      kind = "tool";
      label = `🔧 ${truncateText(formatToolActionSpanish(step.toolNames[0]), 36)}`;
    } else if (upperType === "PLANNER_RESPONSE") {
      const isFinalReply = i === steps.length - 1 && upperStatus === "DONE";
      if (isFinalReply) {
        kind = "reply";
        label = "✅ Respuesta entregada";
      } else {
        kind = "thinking";
        label = "💭 Analizando solución";
      }
    } else if (upperType !== "GENERIC" && upperType !== "SYSTEM_MESSAGE" && upperType !== "THINKING") {
      kind = "tool";
      label = `🔧 ${truncateText(formatToolActionSpanish(upperType), 36)}`;
    } else {
      kind = "thinking";
      label = "💭 Analizando solución";
    }

    turnTimeline.push({
      id: `phase-${step.stepIndex}-${i}`,
      label,
      kind,
      durationMs,
      startedAt: step.createdAt,
    });
  }

  const totalTurnDurationMs = turnTimeline.reduce((sum, item) => sum + item.durationMs, 0);
  return { turnTimeline, totalTurnDurationMs };
}

export function stripEnvelopeTags(raw: string): string {
  if (!raw) return "";
  const reqMatch = raw.match(/<USER_REQUEST>([\s\S]*?)<\/USER_REQUEST>/i);
  const cleaned = (reqMatch ? reqMatch[1] : raw)
    .replace(/<ADDITIONAL_METADATA>[\s\S]*?<\/ADDITIONAL_METADATA>/gi, "")
    .replace(/<USER_SETTINGS_CHANGE>[\s\S]*?<\/USER_SETTINGS_CHANGE>/gi, "")
    .replace(/<\/?[A-Z_]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned;
}

function contentToString(content: unknown): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((item) => {
        if (typeof item === "string") return item;
        if (item && typeof item === "object" && "text" in item) {
          return String((item as { text?: unknown }).text ?? "");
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

function extractFieldString(value: unknown): string {
  if (!value) return "";
  if (typeof value === "string") return value;
  if (typeof value === "object" && !Array.isArray(value) && "message" in value) {
    const msg = (value as { message?: unknown }).message;
    if (typeof msg === "string") return msg;
  }
  return contentToString(value);
}

function truncateText(text: string, maxLen: number): string {
  const oneLine = text.replace(/\s+/g, " ").trim();
  if (oneLine.length <= maxLen) return oneLine;
  return `${oneLine.slice(0, maxLen - 1)}…`;
}

const TEMP_SHIRT_PALETTE = ["#dbeafe", "#fef3c7", "#dcfce7", "#fce7f3", "#e0e7ff", "#ffedd5"];

function tempCharacterStyle(seed: number, fallback: CharacterStyle): CharacterStyle {
  return {
    shirt: TEMP_SHIRT_PALETTE[seed % TEMP_SHIRT_PALETTE.length],
    hair: fallback.hair,
    skin: fallback.skin,
    tie: fallback.tie ?? "#1d4ed8",
    accessory: "badge",
  };
}

function humanizeStepSummary(
  type: string,
  cleanedText: string,
  stepToolNames: string[],
  firstToolArgs?: Record<string, unknown>,
  contextHint?: string,
  wasCanceledRecord = false,
): string {
  if (wasCanceledRecord) {
    return "Solicitud cancelada por el usuario";
  }

  if (
    /^(?:Created At|Completed At):/i.test(cleanedText) ||
    /^(?:File Path:|Terminal ID:|The command exited with code)/i.test(cleanedText)
  ) {
    const fileMatch =
      cleanedText.match(/File Path:\s*[`'"]?(?:devbox:\/\/|file:\/\/)?([^\s\r\n`'"]+)/i) ||
      cleanedText.match(/(?:Created file|Updated file|changes were made.*to:)\s*[`'"]?(?:devbox:\/\/|file:\/\/)?([^\s\r\n`'"]+)/i);
    const rawFile = fileMatch?.[1]?.split("#")[0]?.replace(/\\/g, "/").replace(/^[`'"]+|[`'"]+$/g, "") ?? "";
    const fileParts = rawFile.split("/").filter(Boolean);
    const fn = fileParts[fileParts.length - 1] ?? "";

    if (/changes were made|Created file|Updated file/i.test(cleanedText)) {
      return fn ? `Cambios guardados en ${fn}` : "Cambios guardados correctamente";
    }
    if (/File Path:/i.test(cleanedText)) {
      return fn ? `Revisó el contenido de ${fn}` : "Revisó archivo del proyecto";
    }
    if (/exited with code 0/i.test(cleanedText)) {
      return "Verificación en el sistema completada sin errores";
    }
    if (/exited with code [1-9]/i.test(cleanedText)) {
      return "La prueba o comando reportó un error para revisar";
    }
    if (/Plan mode is off/i.test(cleanedText)) {
      return "Plan aprobado · iniciando ejecución";
    }
    const stripped = cleanMarkdownForHumans(
      cleanedText
        .replace(/Created At:\s*\S+/gi, "")
        .replace(/Completed At:\s*\S+/gi, "")
        .replace(/Terminal ID:\s*\S+/gi, "")
        .replace(/Total Lines:\s*\d+/gi, "")
        .replace(/Total Bytes:\s*\d+/gi, "")
        .replace(/Showing lines \d+ to \d+/gi, "")
        .replace(/The following code has been modified[\s\S]*/i, ""),
    );
    return stripped ? truncateText(stripped, 140) : "Revisión interna completada";
  }

  if (stepToolNames.length > 0 && !cleanedText) {
    return formatToolActionSpanish(stepToolNames[0], firstToolArgs, contextHint);
  }

  const humanized = cleanMarkdownForHumans(cleanedText);
  return humanized ? truncateText(humanized, 140) : type;
}

/**
 * Pure parser for Antigravity's transcript.jsonl / transcript_full.jsonl / chunked JSONL files.
 * Evaluates turn-level completion rather than flipping idle between individual mini-steps.
 */
export function parseTranscriptContent(
  rawText: string,
  meta: {
    conversationId: string;
    sourceApp: "antigravity" | "antigravity-ide" | "antigravity-cli";
    transcriptPath: string;
    mtimeMs: number;
    fileSize: number;
  },
  nowMs = Date.now(),
): ParsedTranscript {
  const sanitized = rawText.replace(/\u0000/g, "");
  const lines = sanitized.split(/\r?\n/);

  let title = "";
  let latestSummary = "";
  let lastUserPromptClean = "";
  let activeTool: string | null = null;
  let lastToolActionHuman: string | null = null;
  let currentAction = "Tomando café · listo para ayudarte";
  let lastStatusRaw = "DONE";
  let errorMessage: string | null = null;
  let wasCanceled = false;
  let hasHumanTurn = false;
  let lastCreatedAt = new Date(meta.mtimeMs).toISOString();
  let lastPlannerHadToolCalls = false;
  let lastPlannerHadFinalText = false;
  let lastFinalReplyText = "";
  let waitingOnSubagents = false;
  let currentTurnSubagentStart = 0;
  let turnStartStepIndex = 0;
  let isSwarmTurn = false;

  const recentTools: string[] = [];
  const definedSubagents = new Set<string>();
  const invokedSubagents: SubagentRef[] = [];
  const completedSubagentIds = new Set<string>();
  const scheduledTasks: Array<{ prompt: string; cron: string; createdAt: string }> = [];
  const steps: AgentStepSummary[] = [];
  const contentParts: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    let record: RawTranscriptLine;
    try {
      record = JSON.parse(line) as RawTranscriptLine;
    } catch {
      continue;
    }

    const type = String(record.type ?? "GENERIC").toUpperCase();
    const source = String(record.source ?? "SYSTEM").toUpperCase();
    const status = String(record.status ?? "DONE").toUpperCase();
    const createdAt = typeof record.created_at === "string" ? record.created_at : lastCreatedAt;
    lastCreatedAt = createdAt;
    lastStatusRaw = status;

    const text = contentToString(record.content);
    const recordError = extractFieldString(record.error);
    const errorMessageField = extractFieldString(record.error_message);
    const messageField = extractFieldString(record.message);
    const statusMessageField = extractFieldString(record.status_message);
    const detailsField = extractFieldString(record.details);
    const terminationReason = extractFieldString(record.termination_reason);
    const stopReason = extractFieldString(record.stop_reason);
    const finishReason = extractFieldString(record.finish_reason);

    const reasonCombined = [terminationReason, stopReason, finishReason].filter(Boolean).join(" ");
    const textAndErrorCombined = [
      text,
      recordError,
      errorMessageField,
      messageField,
      statusMessageField,
      detailsField,
    ]
      .filter(Boolean)
      .join(" ");

    const cleaned =
      type === "USER_INPUT"
        ? stripEnvelopeTags(text)
        : text.trim() ||
          [recordError, errorMessageField, messageField, statusMessageField, detailsField]
            .filter(Boolean)
            .join(" ")
            .trim();

    const isCancelStatusOrType =
      status === "CANCELLED" ||
      status === "CANCELED" ||
      status === "ABORTED" ||
      status === "INTERRUPTED" ||
      status === "STOPPED" ||
      status === "STEP_STATUS_CANCELED" ||
      status === "STEP_STATUS_CANCELLED" ||
      /(?:CANCEL|ABORT|INTERRUPT)/i.test(type);
    const isUserTurnStart =
      type === "USER_INPUT" || (source === "USER_EXPLICIT" && type === "GENERIC" && !isCancelStatusOrType);

    if (isUserTurnStart) {
      turnStartStepIndex = steps.length;
      wasCanceled = false;
      errorMessage = null;
      lastPlannerHadFinalText = false;
      lastPlannerHadToolCalls = false;
      lastFinalReplyText = "";
      waitingOnSubagents = false;
      activeTool = null;
      lastToolActionHuman = null;
      currentTurnSubagentStart = invokedSubagents.length;
      isSwarmTurn = /(?:^|\s)\/swarm\b/i.test(cleaned);
      if (cleaned) {
        hasHumanTurn = true;
        const cleanHumanPrompt = cleanMarkdownForHumans(cleaned);
        lastUserPromptClean = cleanHumanPrompt;
        if (!title) title = truncateText(cleanHumanPrompt, 72);
        contentParts.push(cleaned.slice(0, 240));
      }
    } else if (cleaned && contentParts.length < 8) {
      contentParts.push(cleaned.slice(0, 180));
    }

    // Detect cancellation records on any non-USER_INPUT record
    const recordCanceled =
      type !== "USER_INPUT" &&
      !isUserTurnStart &&
      (isCancelStatusOrType ||
        /cancell?ed|abort|interrupt|stopped_by_user|user_stop|step_status_cancell?ed/i.test(reasonCombined) ||
        (!/^(VIEW_FILE|READ_FILE|GREP)$/i.test(type) &&
          /user[_\s-]*cancell?ed(?:\s+agent\s+execution)?|cancell?ed\s+agent\s+execution|agent\s+execution\s+(?:was\s+)?cancell?ed|execution\s+(?:was\s+)?(?:cancell?ed|aborted|interrupted)|cancell?ed\s+by\s+user|request\s+aborted|context\s+cancell?ed|code\s*=\s*cancell?ed|operation\s+was\s+aborted|aborterror|the\s+user\s+aborted|step_status_cancell?ed/i.test(
            textAndErrorCombined,
          )));

    // Track subagent completion messages arriving in parent's SYSTEM_MESSAGE
    if (type === "SYSTEM_MESSAGE" && /sender=([0-9a-f-]{16,64})/i.test(text)) {
      const m = text.match(/sender=([0-9a-f-]{16,64})/i);
      if (m) completedSubagentIds.add(m[1].toLowerCase());
    }

    const toolCalls = Array.isArray(record.tool_calls) ? record.tool_calls : [];
    const stepToolNames: string[] = [];
    let firstToolArgs: Record<string, unknown> | undefined;

    for (const tc of toolCalls) {
      if (!tc?.name) continue;
      if (!recordCanceled) {
        wasCanceled = false;
      }
      if (!firstToolArgs && tc.args) {
        firstToolArgs = tc.args;
      }
      stepToolNames.push(tc.name);
      recentTools.push(tc.name);
      activeTool = tc.name;
      currentAction = formatToolActionSpanish(tc.name, tc.args, lastUserPromptClean);
      lastToolActionHuman = currentAction;
      if (SWARM_TOOL_NAMES.has(tc.name.toLowerCase())) {
        isSwarmTurn = true;
      }

      if (tc.name === "define_subagent" && tc.args && typeof tc.args.name === "string") {
        definedSubagents.add(tc.args.name);
      }
      if (tc.name === "schedule" && tc.args) {
        const rawCron = typeof tc.args.CronExpression === "string" ? tc.args.CronExpression.trim() : "";
        const cleanedCron = rawCron.replace(/^CRON_TZ=\S+\s+/i, "").trim();
        const cronParts = cleanedCron ? cleanedCron.split(/\s+/) : [];
        const promptText = String(tc.args.Prompt ?? "Tarea programada").trim();
        if (rawCron && cronParts.length === 5 && promptText && !INTERNAL_TIMER_RE.test(promptText)) {
          scheduledTasks.push({ prompt: promptText, cron: rawCron, createdAt });
        }
      }
      if (tc.name === "invoke_subagent" && tc.args && Array.isArray(tc.args.Subagents)) {
        waitingOnSubagents = true;
        for (const sub of tc.args.Subagents) {
          if (!sub || typeof sub !== "object") continue;
          const subObj = sub as Record<string, unknown>;
          const typeName = String(subObj.TypeName ?? "self");
          const role = String(subObj.Role ?? typeName);
          const prompt = String(subObj.Prompt ?? "");
          const classified = classifyAgentZone({
            typeName,
            role,
            contentSample: prompt.slice(0, 240),
          });
          invokedSubagents.push({
            typeName,
            role,
            promptSnippet: truncateText(cleanMarkdownForHumans(prompt), 110),
            zone: classified.zone,
            status: "working",
          });
        }
      }
    }

    // Extract child conversationId UUIDs or hex IDs from invoke_subagent tool outputs
    if (cleaned && invokedSubagents.length > 0 && /conversationId/i.test(cleaned)) {
      const idMatches = cleaned.match(/"conversationId"\s*:\s*"([^"]+)"/gi);
      if (idMatches) {
        let uIdx = Math.max(0, invokedSubagents.length - idMatches.length);
        for (const rawMatch of idMatches) {
          const val = rawMatch.replace(/"conversationId"\s*:\s*"/i, "").replace(/"$/, "");
          if (val && uIdx < invokedSubagents.length) {
            invokedSubagents[uIdx].conversationId = val;
            uIdx++;
          }
        }
      }
    }

    const extractedErr = recordError || errorMessageField || statusMessageField || detailsField;
    let isStepError = false;
    if (recordCanceled) {
      wasCanceled = true;
      errorMessage = null;
      isStepError = false;
    } else {
      isStepError =
        !wasCanceled &&
        (type === "ERROR_MESSAGE" ||
          status === "ERROR" ||
          status === "FAILED" ||
          Boolean(recordError) ||
          Boolean(errorMessageField) ||
          (type === "RUN_COMMAND" && /exited with code [1-9]/i.test(cleaned)));

      if (isStepError) {
        errorMessage = truncateText(
          cleanMarkdownForHumans(extractedErr || cleaned) || `Problema en paso ${record.step_index ?? steps.length}`,
          140,
        );
      } else if (status === "RUNNING" || (type === "PLANNER_RESPONSE" && cleaned)) {
        errorMessage = null;
      }
    }

    if (type === "PLANNER_RESPONSE") {
      lastPlannerHadToolCalls = toolCalls.length > 0;
      lastPlannerHadFinalText = toolCalls.length === 0 && Boolean(text.trim()) && !recordCanceled && !isStepError;
      lastFinalReplyText = lastPlannerHadFinalText ? stripEnvelopeTags(text) : "";
      if (text.trim() && !recordCanceled && !isStepError) {
        latestSummary = truncateText(cleanMarkdownForHumans(text.trim()), 190);
        const currentTurnSubs = invokedSubagents.slice(currentTurnSubagentStart);
        const allCurrentSubsDone = currentTurnSubs.every(
          (s) => s.conversationId && completedSubagentIds.has(s.conversationId.toLowerCase()),
        );
        if (toolCalls.length === 0 && allCurrentSubsDone) {
          waitingOnSubagents = false;
        }
      }
    }

    steps.push({
      stepIndex: typeof record.step_index === "number" ? record.step_index : steps.length,
      type,
      source,
      status,
      createdAt,
      summary: humanizeStepSummary(type, cleaned, stepToolNames, firstToolArgs, lastUserPromptClean, recordCanceled),
      toolNames: stepToolNames,
      isError: isStepError,
    });
  }

  const ageMs = Math.max(0, nowMs - meta.mtimeMs);

  // Determine whether the entire parent turn is still in flight
  const lastStep = steps[steps.length - 1];
  const turnDeliveredFinalReply =
    Boolean(lastStep) &&
    lastStep.type === "PLANNER_RESPONSE" &&
    lastStep.status === "DONE" &&
    !lastPlannerHadToolCalls &&
    lastPlannerHadFinalText &&
    !waitingOnSubagents;

  const isBareUserInputTail =
    lastStep?.type === "USER_INPUT" && !waitingOnSubagents && lastStatusRaw !== "RUNNING";
  const inFlightRecencyCapMs = isBareUserInputTail ? BARE_USER_INPUT_RECENCY_MS : ACTIVE_RECENCY_MS;

  const turnStillInFlight =
    !wasCanceled &&
    !turnDeliveredFinalReply &&
    Boolean(lastStep) &&
    (lastStatusRaw === "RUNNING" ||
      lastStep.status === "RUNNING" ||
      (ageMs < inFlightRecencyCapMs && !lastStep.isError));

  // Subagents remain working only for the current turn as long as they haven't returned a completion receipt
  for (let idx = 0; idx < invokedSubagents.length; idx++) {
    const sub = invokedSubagents[idx];
    const inCurrentTurn = idx >= currentTurnSubagentStart;
    const isCompleted = Boolean(sub.conversationId && completedSubagentIds.has(sub.conversationId.toLowerCase()));
    if (!inCurrentTurn) {
      sub.status = "idle";
    } else if (wasCanceled) {
      sub.status = ageMs < CANCELED_DISPLAY_TTL_MS ? "canceled" : "idle";
    } else if (
      isCompleted ||
      turnDeliveredFinalReply ||
      Boolean(lastStep?.isError) ||
      (!turnStillInFlight && ageMs > SUBAGENT_TEMP_TTL_MS)
    ) {
      sub.status = "idle";
    } else if (turnStillInFlight || (!turnDeliveredFinalReply && waitingOnSubagents)) {
      sub.status = "working";
    } else {
      sub.status = "idle";
    }
  }

  const anySubagentStillWorking = invokedSubagents.some((s) => s.status === "working");
  const zoneForAction = classifyAgentZone({
    title,
    activeTool,
    recentTools,
    contentSample: contentParts.join(" ").slice(0, 400),
  }).zone;

  let computedStatus: AgentStatus = "idle";
  let turnState: TurnState = "idle";

  if (wasCanceled) {
    if (ageMs < CANCELED_DISPLAY_TTL_MS) {
      computedStatus = "canceled";
      turnState = "canceled";
      currentAction = "💥 Solicitud cancelada";
    } else {
      computedStatus = "idle";
      turnState = "idle";
      currentAction = "En pausa · última consulta cancelada";
    }
  } else if (errorMessage && lastStep?.isError) {
    computedStatus = "error";
    turnState = "error";
    currentAction = `Alerta: ${truncateText(errorMessage, 48)}`;
  } else if (lastStatusRaw === "RUNNING" || lastStep?.status === "RUNNING") {
    computedStatus = "working";
    turnState = lastStep?.type === "PLANNER_RESPONSE" && waitingOnSubagents ? "waiting_subagents" : "tool";
  } else if (anySubagentStillWorking && ageMs < SUBAGENT_TEMP_TTL_MS) {
    computedStatus = "working";
    turnState = "waiting_subagents";
    currentAction = lastToolActionHuman ? lastToolActionHuman : "Esperando reporte del equipo...";
  } else if (turnStillInFlight) {
    // Between tool steps while the model is thinking/streaming next response -> stay attentive at desk!
    computedStatus = "working";
    turnState = "thinking";
    currentAction = buildHumanThinkingAction(lastUserPromptClean, zoneForAction, lastToolActionHuman);
  } else {
    computedStatus = "idle";
    turnState = "idle";
    currentAction =
      isBareUserInputTail && !turnDeliveredFinalReply
        ? "En pausa · sin respuesta registrada"
        : buildHumanIdleAction(lastToolActionHuman);
  }

  const isConfirmationTool = activeTool === "ask_question" || activeTool === "exit_plan_mode";
  const isWaitingStatus = /^(WAITING|WAITING_FOR_USER|WAITING_FOR_INPUT|PENDING_APPROVAL)$/.test(lastStatusRaw);
  const finalReplyEndsWithQuestion =
    turnDeliveredFinalReply && ageMs < 45_000 && lastFinalReplyText.endsWith("?");
  const awaitingConfirmation =
    !wasCanceled &&
    !(errorMessage && lastStep?.isError) &&
    ((isConfirmationTool && !turnDeliveredFinalReply) || isWaitingStatus || finalReplyEndsWithQuestion);
  const lastTurnSteps = steps.slice(turnStartStepIndex);

  return {
    conversationId: meta.conversationId,
    sourceApp: meta.conversationId ? meta.sourceApp : "antigravity",
    transcriptPath: meta.transcriptPath,
    mtimeMs: meta.mtimeMs,
    fileSize: meta.fileSize,
    title: title || `Sesión ${meta.conversationId.slice(0, 8)}`,
    summary: latestSummary || title || "Conversación detectada en brain local.",
    status: computedStatus,
    turnState,
    turnDeliveredFinalReply,
    activeTool,
    currentAction,
    recentTools: recentTools.slice(-10),
    definedSubagents: Array.from(definedSubagents),
    invokedSubagents,
    scheduledTasks,
    errorMessage,
    stepsCount: steps.length,
    steps: steps.slice(-25),
    lastTurnSteps,
    hasHumanTurn,
    lastUpdatedAt: lastCreatedAt,
    contentSample: contentParts.join(" ").slice(0, 600),
    awaitingConfirmation,
    thinkingSinceMs: null,
    isSwarm: isSwarmTurn,
  };
}

export class BrainWatcher {
  private readonly cache = new Map<string, CacheEntry>();
  private readonly dirScanCache = new Map<
    string,
    {
      rootMtimeMs: number;
      scannedAtMs: number;
      files: Array<{ conversationId: string; transcriptPath: string; chunkPaths?: string[] }>;
    }
  >();
  private readonly siblingTailCache = new Map<
    string,
    { mtimeMs: number; size: number; titlePrefix: string; matched: boolean }
  >();
  private customAgentDefsCache: {
    key: string;
    scannedAtMs: number;
    defs: Array<{ name: string; description: string; filePath: string }>;
  } | null = null;
  private sidecarAutomationsCache: {
    key: string;
    scannedAtMs: number;
    items: DiscoveredAutomation[];
  } | null = null;
  private wslHomesCache: {
    scannedAtMs: number;
    homes: string[];
  } | null = null;
  private lastGoodHookSessions: TelemetrySession[] = [];
  private readonly hookFileCache = new Map<string, { sessions: TelemetrySession[]; cachedAtMs: number }>();
  private readonly thinkingStartByConv = new Map<string, number>();
  private watchers: fs.FSWatcher[] = [];
  private watchedPaths = new Set<string>();
  private lastParsed: ParsedTranscript[] = [];

  private getWslWindowsHomes(): string[] {
    if (process.platform !== "linux") return [];
    const nowMs = Date.now();
    if (this.wslHomesCache && nowMs - this.wslHomesCache.scannedAtMs < WSL_HOMES_CACHE_TTL_MS) {
      return this.wslHomesCache.homes;
    }
    if (!fs.existsSync("/mnt/c/Users")) {
      this.wslHomesCache = { scannedAtMs: nowMs, homes: [] };
      return [];
    }
    const skip = new Set(["Public", "Default", "Default User", "All Users"]);
    try {
      const homes = fs
        .readdirSync("/mnt/c/Users", { withFileTypes: true })
        .filter((e) => e.isDirectory() && !skip.has(e.name) && !e.name.startsWith("."))
        .map((e) => path.join("/mnt/c/Users", e.name))
        .filter((homeDir) => fs.existsSync(path.join(homeDir, ".gemini")));
      this.wslHomesCache = { scannedAtMs: nowMs, homes };
      return homes;
    } catch {
      return [];
    }
  }

  public getCandidateBrainDirs(preferences: OfficePreferences): Array<{
    label: string;
    sourceApp: "antigravity" | "antigravity-ide" | "antigravity-cli";
    dirPath: string;
  }> {
    const dirs: Array<{
      label: string;
      sourceApp: "antigravity" | "antigravity-ide" | "antigravity-cli";
      dirPath: string;
    }> = [];

    const customDir = preferences.customBrainDir?.trim() || process.env.BRAIN_DIR?.trim();
    if (customDir) {
      dirs.push({
        label: "Custom Brain Dir",
        sourceApp: "antigravity",
        dirPath: customDir,
      });
      return dirs;
    }

    const homes = [os.homedir(), ...this.getWslWindowsHomes()];
    for (const home of homes) {
      const suffix = home.startsWith("/mnt/c/") ? " (Windows via WSL)" : "";
      dirs.push({
        label: `Antigravity App${suffix}`,
        sourceApp: "antigravity",
        dirPath: path.join(home, ".gemini", "antigravity", "brain"),
      });

      if (preferences.watchAllApps) {
        dirs.push(
          {
            label: `Antigravity IDE${suffix}`,
            sourceApp: "antigravity-ide",
            dirPath: path.join(home, ".gemini", "antigravity-ide", "brain"),
          },
          {
            label: `Antigravity CLI${suffix}`,
            sourceApp: "antigravity-cli",
            dirPath: path.join(home, ".gemini", "antigravity-cli", "brain"),
          },
          {
            label: `Antigravity Remote${suffix}`,
            sourceApp: "antigravity",
            dirPath: path.join(home, ".gemini", "jetski", "brain"),
          },
        );
      }
    }

    return dirs;
  }

  public readHookTelemetrySessions(nowMs = Date.now()): TelemetrySession[] {
    const homes = [os.homedir(), ...this.getWslWindowsHomes()];
    const byConv = new Map<string, TelemetrySession>();

    const normalizeSession = (sess: TelemetrySession): TelemetrySession => {
      const age = nowMs - (sess.updatedAtMs || 0);
      let effectiveStatus = sess.status;
      let effectiveTurnActive = Boolean(sess.turnActive);

      if (
        effectiveStatus === "canceled" &&
        nowMs - (sess.canceledAtMs || sess.updatedAtMs || 0) > CANCELED_DISPLAY_TTL_MS
      ) {
        effectiveStatus = "idle";
        effectiveTurnActive = false;
      } else if (effectiveStatus === "working" && age > HOOK_WORKING_STALE_MS) {
        effectiveStatus = "idle";
        effectiveTurnActive = false;
      }

      return {
        ...sess,
        status: effectiveStatus,
        turnActive: effectiveTurnActive,
        isSwarm: Boolean(sess.isSwarm ?? sess.isSwarmTurn),
      };
    };

    for (const home of homes) {
      const file = path.join(home, ".gemini", "ai-office-telemetry", "live-sessions.json");
      if (!fs.existsSync(file)) {
        this.hookFileCache.delete(file);
        continue;
      }

      let rawSessions: TelemetrySession[] | null = null;
      const text = readTextResilient(file);

      if (text !== null) {
        const trimmed = text.trim();
        if (trimmed.length > 0) {
          try {
            const parsed = JSON.parse(trimmed) as {
              sessions?: Record<string, TelemetrySession>;
            };
            if (parsed && typeof parsed === "object" && parsed.sessions && typeof parsed.sessions === "object") {
              const list = Object.values(parsed.sessions).filter(
                (s): s is TelemetrySession => Boolean(s?.conversationId),
              );
              if (list.length > 0) {
                rawSessions = list;
                this.hookFileCache.set(file, {
                  sessions: list.map((s) => ({ ...s })),
                  cachedAtMs: nowMs,
                });
              } else {
                const cachedFile = this.hookFileCache.get(file);
                if (
                  cachedFile &&
                  cachedFile.sessions.length > 0 &&
                  nowMs - cachedFile.cachedAtMs <= HOOK_CACHE_FALLBACK_TTL_MS
                ) {
                  rawSessions = cachedFile.sessions;
                } else {
                  this.hookFileCache.delete(file);
                  rawSessions = [];
                }
              }
            }
          } catch {
            // transient partial JSON while locked -> fall back below
          }
        }
      }

      if (rawSessions === null) {
        const cachedFile = this.hookFileCache.get(file);
        if (cachedFile && nowMs - cachedFile.cachedAtMs <= HOOK_CACHE_FALLBACK_TTL_MS) {
          rawSessions = cachedFile.sessions;
        } else {
          continue;
        }
      }

      for (const sess of rawSessions) {
        const normalized = normalizeSession(sess);
        const prev = byConv.get(sess.conversationId);
        if (!prev || (sess.updatedAtMs || 0) > (prev.updatedAtMs || 0)) {
          byConv.set(sess.conversationId, normalized);
        }
      }
    }

    const resolved = Array.from(byConv.values());
    if (resolved.length > 0) {
      this.lastGoodHookSessions = resolved.map((s) => ({ ...s }));
    } else if (this.hookFileCache.size === 0) {
      this.lastGoodHookSessions = [];
    }

    return resolved;
  }

  /**
   * Discovers real Antigravity scheduled automations (~/.gemini/config/sidecars/<id>/sidecar.json)
   * plus any active /schedule cron jobs from recent conversations.
   * Returns an empty array if the user has created 0 automations (zero clutter!).
   */
  public discoverAutomations(
    preferences: OfficePreferences,
    transcripts: ParsedTranscript[],
    nowMs = Date.now(),
  ): DiscoveredAutomation[] {
    const customSidecarsDir = process.env.SIDECARS_DIR?.trim() ?? "";
    const customBrainKey = preferences.customBrainDir?.trim() ?? "";
    const sidecarCacheKey = `${customSidecarsDir}::${customBrainKey}`;

    let sidecarItems: DiscoveredAutomation[];
    if (
      this.sidecarAutomationsCache &&
      this.sidecarAutomationsCache.key === sidecarCacheKey &&
      nowMs - this.sidecarAutomationsCache.scannedAtMs < SIDECARS_SCAN_CACHE_TTL_MS
    ) {
      sidecarItems = this.sidecarAutomationsCache.items;
    } else {
      const homes = [os.homedir(), ...this.getWslWindowsHomes()];
      const candidateDirs = [
        customSidecarsDir,
        ...homes.map((h) => path.join(h, ".gemini", "config", "sidecars")),
        ...(preferences.customBrainDir
          ? [path.resolve(preferences.customBrainDir, "..", "sidecars")]
          : []),
      ].filter(Boolean);

      const seenSidecarIds = new Set<string>();
      sidecarItems = [];

      for (const sidecarsRoot of candidateDirs) {
        if (!fs.existsSync(sidecarsRoot)) continue;
        let entries: fs.Dirent[];
        try {
          entries = fs.readdirSync(sidecarsRoot, { withFileTypes: true });
        } catch {
          continue;
        }

        for (const entry of entries) {
          if (!entry.isDirectory()) continue;
          const jsonPath = path.join(sidecarsRoot, entry.name, "sidecar.json");
          if (!fs.existsSync(jsonPath)) continue;

          try {
            const rawSidecar = readTextResilient(jsonPath);
            if (!rawSidecar) continue;
            const data = JSON.parse(rawSidecar) as Record<string, unknown>;
            const id = String(data.id ?? entry.name);
            if (seenSidecarIds.has(id)) continue;

            const rawCron = String(
              data.schedule ?? data.cron ?? (typeof data.trigger === "object" && data.trigger !== null ? (data.trigger as Record<string, unknown>).cron ?? "" : ""),
            ).trim();
            const prompt = String(
              data.prompt ??
                (typeof data.arguments === "object" && data.arguments !== null
                  ? (data.arguments as Record<string, unknown>).prompt ?? ""
                  : ""),
            ).trim();
            const name = String(data.displayName ?? data.name ?? entry.name).trim();
            const enabled = data.enabled !== undefined ? Boolean(data.enabled) : data.paused !== undefined ? !data.paused : true;
            const paused = !enabled;
            const lastRunAt = typeof data.lastRunAt === "string" ? data.lastRunAt : null;

            // Require non-empty cron schedule and reject internal monitor/poll sidecars
            if (!rawCron) continue;
            if (INTERNAL_TIMER_RE.test(`${id} ${name} ${prompt}`)) continue;

            seenSidecarIds.add(id);
            sidecarItems.push({
              id,
              name: name || entry.name,
              prompt: prompt || name || entry.name,
              cron: rawCron,
              scheduleLabel: formatCronSchedule(rawCron),
              paused,
              source: "sidecar",
              lastRunAt,
            });
          } catch {
            // ignore malformed sidecar.json
          }
        }
      }

      this.sidecarAutomationsCache = {
        key: sidecarCacheKey,
        scannedAtMs: nowMs,
        items: sidecarItems,
      };
    }

    const seen = new Set<string>(sidecarItems.map((item) => item.id));
    const results: DiscoveredAutomation[] = [...sidecarItems];

    // Also detect active/recent in-chat /schedule cron jobs from non-internal conversations
    for (const t of transcripts) {
      if (t.scheduledTasks.length === 0) continue;
      if (INTERNAL_TIMER_RE.test(`${t.title} ${t.summary} ${t.contentSample}`)) continue;
      if (t.status !== "working" && nowMs - t.mtimeMs > ACTIVE_RECENCY_MS) continue;
      for (let i = 0; i < t.scheduledTasks.length; i++) {
        const st = t.scheduledTasks[i];
        if (INTERNAL_TIMER_RE.test(st.prompt)) continue;
        const schedId = `sched-${t.conversationId.slice(0, 6)}-${i}`;
        if (seen.has(schedId)) continue;
        seen.add(schedId);
        results.push({
          id: schedId,
          name: truncateText(st.prompt, 26),
          prompt: st.prompt,
          cron: st.cron,
          scheduleLabel: formatCronSchedule(st.cron),
          paused: false,
          source: "schedule",
          lastRunAt: st.createdAt,
        });
      }
    }

    return results;
  }

  public discoverCustomAgentDefinitions(): Array<{
    name: string;
    description: string;
    filePath: string;
  }> {
    const nowMs = Date.now();
    const cacheKey = `${process.env.PLUGIN_ROOT ?? ""}::${process.cwd()}`;
    if (
      this.customAgentDefsCache &&
      this.customAgentDefsCache.key === cacheKey &&
      nowMs - this.customAgentDefsCache.scannedAtMs < CUSTOM_AGENTS_CACHE_TTL_MS
    ) {
      return this.customAgentDefsCache.defs;
    }

    const homes = [os.homedir(), ...this.getWslWindowsHomes()];
    const candidateDirs = [
      process.env.PLUGIN_ROOT ? path.join(process.env.PLUGIN_ROOT, "agents") : "",
      path.resolve(process.cwd(), "agents"),
      path.resolve(process.cwd(), ".agents", "agents"),
      ...homes.flatMap((h) => [
        path.join(h, ".gemini", "config", "agents"),
        path.join(h, ".gemini", "antigravity", "agents"),
        path.join(h, ".gemini", "antigravity-cli", "agents"),
      ]),
    ].filter(Boolean);

    const seenNames = new Set<string>();
    const discovered: Array<{ name: string; description: string; filePath: string }> = [];

    for (const dir of candidateDirs) {
      if (!fs.existsSync(dir)) continue;
      let entries: fs.Dirent[];
      try {
        entries = fs.readdirSync(dir, { withFileTypes: true });
      } catch {
        continue;
      }

      for (const entry of entries) {
        let mdPath: string | null = null;
        if (entry.isFile() && entry.name.endsWith(".md")) {
          mdPath = path.join(dir, entry.name);
        } else if (entry.isDirectory()) {
          const nested = path.join(dir, entry.name, "agent.md");
          if (fs.existsSync(nested)) mdPath = nested;
        }
        if (!mdPath) continue;

        try {
          const raw = readTextResilient(mdPath);
          if (raw === null) continue;
          const fm = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
          const fallbackName = path.basename(mdPath, ".md");
          let name = fallbackName;
          let description = "Agente personalizado registrado en Antigravity.";

          if (fm) {
            const nameMatch = fm[1].match(/^name:\s*(.+)$/m);
            if (nameMatch) name = nameMatch[1].trim().replace(/^["']|["']$/g, "");

            const descInline = fm[1].match(/^description:\s*(?!>-|>|\|)(.+)$/m);
            if (descInline) {
              description = descInline[1].trim().replace(/^["']|["']$/g, "");
            } else {
              const descBlock = fm[1].match(/^description:\s*[>|]-?\r?\n((?:[ \t]+.+\r?\n?)+)/m);
              if (descBlock) {
                description = descBlock[1].replace(/\s+/g, " ").trim();
              }
            }
          }

          const normKey = name.toLowerCase().replace(/_/g, "-");
          if (!seenNames.has(normKey)) {
            seenNames.add(normKey);
            discovered.push({ name, description, filePath: mdPath });
          }
        } catch {
          // Ignore unreadable files
        }
      }
    }

    this.customAgentDefsCache = {
      key: cacheKey,
      scannedAtMs: nowMs,
      defs: discovered,
    };
    return discovered;
  }

  private ensureWatchers(dirPaths: string[]): void {
    const desired = new Set(dirPaths.filter((p) => fs.existsSync(p)));
    let changed = desired.size !== this.watchedPaths.size;
    if (!changed) {
      for (const p of desired) {
        if (!this.watchedPaths.has(p)) {
          changed = true;
          break;
        }
      }
    }
    if (!changed) return;

    this.closeWatchers();
    for (const dirPath of desired) {
      try {
        const watcher = fs.watch(dirPath, { recursive: process.platform !== "linux" }, () => {});
        watcher.on("error", () => {});
        this.watchers.push(watcher);
        this.watchedPaths.add(dirPath);
      } catch {
        // Safe fallback to stat-based polling
      }
    }
  }

  public closeWatchers(): void {
    for (const w of this.watchers) {
      try {
        w.close();
      } catch {
        // noop
      }
    }
    this.watchers = [];
    this.watchedPaths.clear();
  }

  private resolveConversationLogSource(convDir: string): {
    primaryPath: string;
    chunkPaths?: string[];
  } | null {
    const logsDir = path.join(convDir, ".system_generated", "logs");
    if (!fs.existsSync(logsDir)) return null;

    const compact = path.join(logsDir, "transcript.jsonl");
    const full = path.join(logsDir, "transcript_full.jsonl");

    if (fs.existsSync(compact) && fs.existsSync(full)) {
      try {
        const cStat = fs.statSync(compact);
        const fStat = fs.statSync(full);
        const preferFull =
          fStat.mtimeMs > cStat.mtimeMs || (fStat.mtimeMs >= cStat.mtimeMs - 50 && fStat.size >= cStat.size);
        return { primaryPath: preferFull ? full : compact };
      } catch {
        return { primaryPath: compact };
      }
    }
    if (fs.existsSync(compact)) return { primaryPath: compact };
    if (fs.existsSync(full)) return { primaryPath: full };

    for (const sub of ["transcript", "transcript_full"]) {
      const chunkDir = path.join(logsDir, "chunks", sub);
      if (fs.existsSync(chunkDir)) {
        try {
          const files = fs
            .readdirSync(chunkDir)
            .filter((f) => f.endsWith(".jsonl"))
            .sort()
            .map((f) => path.join(chunkDir, f));
          if (files.length > 0) {
            return { primaryPath: files[files.length - 1], chunkPaths: files };
          }
        } catch {
          // ignore
        }
      }
    }
    return null;
  }

  private findTranscriptFiles(
    rootDir: string,
    maxDepth = 4,
  ): Array<{ conversationId: string; transcriptPath: string; chunkPaths?: string[] }> {
    if (!fs.existsSync(rootDir)) {
      this.dirScanCache.delete(rootDir);
      return [];
    }

    let rootMtimeMs = 0;
    try {
      rootMtimeMs = fs.statSync(rootDir).mtimeMs;
    } catch {
      this.dirScanCache.delete(rootDir);
      return [];
    }

    const nowMs = Date.now();
    const cachedScan = this.dirScanCache.get(rootDir);
    if (
      cachedScan &&
      cachedScan.rootMtimeMs === rootMtimeMs &&
      nowMs - cachedScan.scannedAtMs < DIR_SCAN_CACHE_TTL_MS
    ) {
      return cachedScan.files;
    }

    const results: Array<{ conversationId: string; transcriptPath: string; chunkPaths?: string[] }> = [];

    const visit = (dir: string, depth: number) => {
      if (depth > maxDepth) return;
      let entries: fs.Dirent[];
      try {
        entries = fs.readdirSync(dir, { withFileTypes: true });
      } catch {
        return;
      }

      for (const entry of entries) {
        if (!entry.isDirectory()) continue;
        if (SKIP_SCAN_DIRS.has(entry.name) || SKIP_SCAN_DIRS.has(entry.name.toLowerCase())) continue;
        if (entry.name.startsWith(".") && entry.name !== ".system_generated") continue;
        const fullDir = path.join(dir, entry.name);
        const logSource = this.resolveConversationLogSource(fullDir);
        if (logSource) {
          results.push({
            conversationId: entry.name,
            transcriptPath: logSource.primaryPath,
            chunkPaths: logSource.chunkPaths,
          });
          continue;
        }
        if (depth < maxDepth) {
          visit(fullDir, depth + 1);
        }
      }
    };

    visit(rootDir, 0);
    this.dirScanCache.set(rootDir, {
      rootMtimeMs,
      scannedAtMs: nowMs,
      files: results,
    });
    return results;
  }

  private applySiblingCancelCheck(
    parsed: ParsedTranscript,
    item: {
      transcriptMtimeMs: number;
      siblings: Array<{ path: string; mtimeMs: number; size: number }>;
    },
    nowMs: number,
    _hs?: TelemetrySession,
  ): void {
    if (parsed.status !== "working" || item.siblings.length === 0) return;

    for (const sib of item.siblings) {
      if (
        nowMs - sib.mtimeMs < CANCELED_DISPLAY_TTL_MS &&
        sib.mtimeMs >= item.transcriptMtimeMs - 500 &&
        sib.size > 0
      ) {
        let lastUserAnchor = "";
        for (let si = parsed.steps.length - 1; si >= 0; si--) {
          if (parsed.steps[si].type === "USER_INPUT" && parsed.steps[si].summary) {
            lastUserAnchor = parsed.steps[si].summary.slice(0, 20);
            break;
          }
        }
        const titleSlice = lastUserAnchor || parsed.title.slice(0, 20);
        const cachedTail = this.siblingTailCache.get(sib.path);
        let tailMatched = false;

        if (
          cachedTail &&
          cachedTail.mtimeMs === sib.mtimeMs &&
          cachedTail.size === sib.size &&
          cachedTail.titlePrefix === titleSlice
        ) {
          tailMatched = cachedTail.matched;
        } else {
          try {
            const tailSize = Math.min(16384, sib.size);
            const startOffset = Math.max(0, sib.size - tailSize);
            const buf = Buffer.alloc(tailSize);
            const fd = fs.openSync(sib.path, "r");
            try {
              fs.readSync(fd, buf, 0, tailSize, startOffset);
            } finally {
              fs.closeSync(fd);
            }
            const tailText = buf.toString("latin1").replace(/\u0000/g, "");
            let titleIdx = -1;
            if (titleSlice.length >= 4) {
              const rawIdx = tailText.lastIndexOf(titleSlice);
              const utf8AsLatin1 = Buffer.from(titleSlice, "utf8").toString("latin1");
              const utf8Idx = tailText.lastIndexOf(utf8AsLatin1);
              titleIdx = Math.max(rawIdx, utf8Idx);
            }

            const cancelRe =
              /User cancell?ed agent execution|USER_CANCELL?ED|CORTEX_STEP_STATUS_CANCELL?ED|STEP_STATUS_CANCELL?ED|context cancell?ed/gi;
            let lastCancelIdx = -1;
            let m: RegExpExecArray | null;
            while ((m = cancelRe.exec(tailText)) !== null) {
              lastCancelIdx = m.index;
            }

            tailMatched = lastCancelIdx > titleIdx;
            this.siblingTailCache.set(sib.path, {
              mtimeMs: sib.mtimeMs,
              size: sib.size,
              titlePrefix: titleSlice,
              matched: tailMatched,
            });
          } catch {
            // ignore transient read/lock errors
          }
        }

        if (tailMatched) {
          parsed.status = "canceled";
          parsed.turnState = "canceled";
          parsed.awaitingConfirmation = false;
          parsed.currentAction = "💥 Solicitud cancelada";
          parsed.lastUpdatedAt = new Date(sib.mtimeMs).toISOString();
          for (const sub of parsed.invokedSubagents) {
            if (sub.status === "working") sub.status = "canceled";
          }
          return;
        }
      }
    }
  }

  public scanLiveTranscripts(
    preferences: OfficePreferences,
    nowMs = Date.now(),
    hookById?: Map<string, TelemetrySession>,
  ): {
    brainDirs: BrainDirStatus[];
    transcripts: ParsedTranscript[];
  } {
    const candidates = this.getCandidateBrainDirs(preferences);
    this.ensureWatchers(candidates.map((c) => c.dirPath));

    const brainDirs: BrainDirStatus[] = [];
    const found: Array<{
      conversationId: string;
      transcriptPath: string;
      chunkPaths?: string[];
      sourceApp: "antigravity" | "antigravity-ide" | "antigravity-cli";
      mtimeMs: number;
      transcriptMtimeMs: number;
      size: number;
      siblings: Array<{ path: string; mtimeMs: number; size: number }>;
    }> = [];

    for (const candidate of candidates) {
      const exists = fs.existsSync(candidate.dirPath);
      if (!exists) {
        brainDirs.push({
          label: candidate.label,
          path: candidate.dirPath,
          exists: false,
          conversationsFound: 0,
        });
        continue;
      }

      const files = this.findTranscriptFiles(candidate.dirPath);
      brainDirs.push({
        label: candidate.label,
        path: candidate.dirPath,
        exists: true,
        conversationsFound: files.length,
      });

      for (const file of files) {
        try {
          const stat = fs.statSync(file.transcriptPath);
          const transcriptMtimeMs = stat.mtimeMs;
          let effectiveMtime = stat.mtimeMs;
          const siblingPaths = [
            path.resolve(candidate.dirPath, "..", "conversations", `${file.conversationId}.db`),
            path.resolve(candidate.dirPath, "..", "conversations", `${file.conversationId}.pb`),
            path.resolve(candidate.dirPath, "..", "implicit", `${file.conversationId}.pb`),
          ];
          const siblings: Array<{ path: string; mtimeMs: number; size: number }> = [];
          for (const siblingPath of siblingPaths) {
            if (!fs.existsSync(siblingPath)) continue;
            try {
              const dbStat = fs.statSync(siblingPath);
              if (dbStat.mtimeMs > effectiveMtime) effectiveMtime = dbStat.mtimeMs;
              siblings.push({ path: siblingPath, mtimeMs: dbStat.mtimeMs, size: dbStat.size });
            } catch {
              // ignore
            }
          }

          found.push({
            conversationId: file.conversationId,
            transcriptPath: file.transcriptPath,
            chunkPaths: file.chunkPaths,
            sourceApp: candidate.sourceApp,
            mtimeMs: effectiveMtime,
            transcriptMtimeMs,
            size: stat.size,
            siblings,
          });
        } catch (err) {
          // File locked briefly on Windows -> preserve cached transcript entry if present
          const code = (err as NodeJS.ErrnoException | undefined)?.code;
          const cached = this.cache.get(file.transcriptPath);
          if ((code === "EBUSY" || code === "EPERM" || code === "EACCES") && cached) {
            found.push({
              conversationId: file.conversationId,
              transcriptPath: file.transcriptPath,
              chunkPaths: file.chunkPaths,
              sourceApp: candidate.sourceApp,
              mtimeMs: cached.mtimeMs,
              transcriptMtimeMs: cached.mtimeMs,
              size: cached.size,
              siblings: [],
            });
          }
        }
      }
    }

    found.sort((a, b) => b.mtimeMs - a.mtimeMs);
    const recent = found.slice(0, RECENT_CONVERSATION_LIMIT);

    const parsedList: ParsedTranscript[] = [];

    for (const item of recent) {
      const matchingHook = hookById?.get(item.conversationId);
      const cached = this.cache.get(item.transcriptPath);

      const refreshCachedParsed = (cachedParsed: ParsedTranscript): ParsedTranscript => {
        const refreshed: ParsedTranscript = {
          ...cachedParsed,
          invokedSubagents: cachedParsed.invokedSubagents.map((s) => ({ ...s })),
        };
        if (refreshed.status === "working") {
          this.applySiblingCancelCheck(refreshed, item, nowMs, matchingHook);
        }
        const lastStep = refreshed.steps[refreshed.steps.length - 1];
        const isBareUserTail =
          lastStep?.type === "USER_INPUT" &&
          refreshed.invokedSubagents.every((s) => s.status !== "working") &&
          lastStep?.status !== "RUNNING";
        const recencyCapMs = isBareUserTail ? BARE_USER_INPUT_RECENCY_MS : ACTIVE_RECENCY_MS;

        if (refreshed.status === "canceled") {
          if (nowMs - item.mtimeMs > CANCELED_DISPLAY_TTL_MS) {
            refreshed.status = "idle";
            refreshed.turnState = "idle";
            refreshed.awaitingConfirmation = false;
            refreshed.currentAction = "En pausa · última consulta cancelada";
            for (const sub of refreshed.invokedSubagents) {
              if (sub.status === "canceled") sub.status = "idle";
            }
          }
        } else if (
          refreshed.status === "working" &&
          nowMs - item.mtimeMs >= recencyCapMs &&
          lastStep?.status !== "RUNNING"
        ) {
          refreshed.status = "idle";
          refreshed.turnState = "idle";
          refreshed.currentAction =
            isBareUserTail && !refreshed.turnDeliveredFinalReply
              ? "En pausa · sin respuesta registrada"
              : buildHumanIdleAction(refreshed.activeTool ? formatToolActionSpanish(refreshed.activeTool) : null);
          if (nowMs - item.mtimeMs > SUBAGENT_TEMP_TTL_MS) {
            for (const sub of refreshed.invokedSubagents) {
              if (sub.status === "working") sub.status = "idle";
            }
          }
        }

        if (
          refreshed.awaitingConfirmation &&
          refreshed.turnDeliveredFinalReply &&
          refreshed.activeTool !== "ask_question" &&
          refreshed.activeTool !== "exit_plan_mode" &&
          !/^(WAITING|WAITING_FOR_USER|WAITING_FOR_INPUT|PENDING_APPROVAL)$/.test(lastStep?.status ?? "") &&
          nowMs - item.mtimeMs >= 45_000
        ) {
          refreshed.awaitingConfirmation = false;
        }

        return refreshed;
      };

      if (cached && cached.mtimeMs === item.mtimeMs && cached.size === item.size) {
        parsedList.push(refreshCachedParsed(cached.parsed));
        continue;
      }

      try {
        let rawText: string | null = null;
        if (item.chunkPaths) {
          const chunkTexts = item.chunkPaths.map((cp) => readTextResilient(cp));
          if (chunkTexts.every((ct) => ct !== null)) {
            rawText = chunkTexts.join("\n");
          }
        } else {
          rawText = readTextResilient(item.transcriptPath);
        }

        if (rawText === null) {
          if (cached?.parsed) {
            parsedList.push(refreshCachedParsed(cached.parsed));
          }
          continue;
        }

        const parsed = parseTranscriptContent(
          rawText,
          {
            conversationId: item.conversationId,
            sourceApp: item.sourceApp,
            transcriptPath: item.transcriptPath,
            mtimeMs: item.mtimeMs,
            fileSize: item.size,
          },
          nowMs,
        );
        // Cache pure transcript parse so time-dependent sibling checks re-evaluate cleanly across polls
        this.cache.set(item.transcriptPath, {
          mtimeMs: item.mtimeMs,
          size: item.size,
          parsed: {
            ...parsed,
            invokedSubagents: parsed.invokedSubagents.map((s) => ({ ...s })),
          },
        });
        this.applySiblingCancelCheck(parsed, item, nowMs, matchingHook);
        parsedList.push(parsed);
      } catch {
        if (cached?.parsed) {
          parsedList.push(refreshCachedParsed(cached.parsed));
        }
      }
    }

    this.lastParsed = parsedList;
    return { brainDirs, transcripts: parsedList };
  }

  public buildLiveSnapshot(preferences: OfficePreferences): OfficeSnapshot {
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const hookSessions = this.readHookTelemetrySessions(nowMs);
    const hookById = new Map<string, TelemetrySession>();
    for (const hs of hookSessions) {
      hookById.set(hs.conversationId, hs);
    }
    const { brainDirs, transcripts } = this.scanLiveTranscripts(preferences, nowMs, hookById);

    // 1. Merge real-time Hook Telemetry onto parsed transcripts
    const transcriptById = new Map<string, ParsedTranscript>();
    for (const t of transcripts) {
      transcriptById.set(t.conversationId, { ...t });
    }

    for (const rawHs of hookSessions) {
      const existing = transcriptById.get(rawHs.conversationId);
      let hs = rawHs;

      // If transcript already delivered a final reply or errored after last PostInvocation/PostToolUse,
      // settle a lingering between_steps hook cleanly without EVER fabricating a false cancel explosion!
      const stallAnchorMs = hs.lastPostAtMs || hs.updatedAtMs;
      if (
        hs.status === "working" &&
        hs.phase === "between_steps" &&
        nowMs - stallAnchorMs >= BETWEEN_STEPS_STALL_MS
      ) {
        if (existing?.turnDeliveredFinalReply) {
          hs = {
            ...hs,
            status: "idle",
            turnActive: false,
            activeTool: null,
          };
        } else if (existing?.status === "error") {
          hs = {
            ...hs,
            status: "error",
            turnActive: false,
            activeTool: null,
          };
        } else if (existing?.status === "canceled") {
          hs = {
            ...hs,
            status: "canceled",
            turnActive: false,
            activeTool: null,
            canceledAtMs: stallAnchorMs,
          };
        }
      }

      const existingZone = existing
        ? classifyAgentZone({
            title: existing.title,
            activeTool: existing.activeTool,
            recentTools: existing.recentTools,
            contentSample: existing.contentSample,
          }).zone
        : "principal";
      const cleanHookPrompt = hs.lastUserInput ? cleanMarkdownForHumans(stripEnvelopeTags(hs.lastUserInput)) : "";
      const hookAction = hs.activeTool
        ? formatToolActionSpanish(hs.activeTool, hs.toolArgs ?? undefined, cleanHookPrompt || existing?.title)
        : hs.status === "canceled"
          ? "💥 Solicitud cancelada"
          : hs.status === "working"
            ? buildHumanThinkingAction(cleanHookPrompt || existing?.title || "", existingZone)
            : buildHumanIdleAction(null);

      const hookSubs: SubagentRef[] = (hs.spawnedSubagents ?? []).map((s) => {
        const cl = classifyAgentZone({ typeName: s.typeName, role: s.role, contentSample: s.prompt });
        return {
          conversationId: s.tempId,
          typeName: s.typeName,
          role: s.role,
          promptSnippet: truncateText(cleanMarkdownForHumans(s.prompt), 110),
          zone: cl.zone,
          status: s.status,
        };
      });

      if (existing) {
        const hookIsFresh = hs.updatedAtMs >= existing.mtimeMs - 8000;
        const transcriptAlreadyFinished =
          existing.status === "idle" &&
          Boolean(existing.turnDeliveredFinalReply) &&
          existing.mtimeMs >= hs.updatedAtMs;
        const hookResumedAfterCancel =
          hs.status === "working" &&
          ((hs.turnStartedAtMs || 0) > existing.mtimeMs + 1000 || hs.updatedAtMs > existing.mtimeMs);

        if (hs.status === "canceled" && (hookIsFresh || existing.status !== "idle")) {
          existing.status = "canceled";
          existing.turnState = "canceled";
          existing.turnDeliveredFinalReply = false;
          existing.activeTool = null;
          existing.awaitingConfirmation = false;
          existing.currentAction = "💥 Solicitud cancelada";
          existing.lastUpdatedAt = new Date(hs.canceledAtMs || hs.updatedAtMs).toISOString();
          if (hs.error) existing.errorMessage = hs.error;
          for (const sub of existing.invokedSubagents) {
            if (sub.status === "working") sub.status = "canceled";
          }
          if (hookSubs.length >= existing.invokedSubagents.length && hookSubs.length > 0) {
            existing.invokedSubagents = hookSubs;
          }
        } else if (existing.status === "canceled") {
          if (hookResumedAfterCancel) {
            existing.status = "working";
            existing.turnState = hs.activeTool ? "tool" : "thinking";
            existing.turnDeliveredFinalReply = false;
            existing.activeTool = hs.activeTool;
            existing.awaitingConfirmation = Boolean(hs.awaitingConfirmation);
            existing.isSwarm = Boolean(hs.isSwarm ?? hs.isSwarmTurn);
            existing.currentAction = hookAction;
            existing.errorMessage = hs.error;
            if (hookSubs.length > 0) {
              existing.invokedSubagents = hookSubs;
            }
          }
        } else if (transcriptAlreadyFinished) {
          // Existing transcript already finished with final text at/after the last hook update;
          // do not let stale hs.turnActive overwrite it with thinking status
          if (hs.awaitingConfirmation === true) {
            existing.awaitingConfirmation = true;
          }
        } else if (hookIsFresh || (hs.turnActive && hs.updatedAtMs > existing.mtimeMs)) {
          existing.status = hs.status;
          existing.turnState =
            hs.status === "error"
              ? "error"
              : hs.turnActive
                ? hs.activeTool
                  ? "tool"
                  : "thinking"
                : "idle";
          if (hs.status === "working") {
            existing.turnDeliveredFinalReply = false;
          }
          if (hs.activeTool) existing.activeTool = hs.activeTool;
          if (hs.status === "working") {
            existing.currentAction = hookAction;
          } else if (hs.status === "idle") {
            existing.currentAction = buildHumanIdleAction(
              existing.activeTool ? formatToolActionSpanish(existing.activeTool, undefined, existing.title) : null,
            );
          }
          if (hs.status === "error") {
            existing.awaitingConfirmation = false;
          } else if (hs.awaitingConfirmation === true) {
            existing.awaitingConfirmation = true;
          } else if (hs.phase === "in_invocation" && hs.updatedAtMs > existing.mtimeMs) {
            existing.awaitingConfirmation = false;
          }
          if ((hs.turnStartedAtMs || 0) > existing.mtimeMs + 1000 && hs.isSwarm === false) {
            existing.isSwarm = false;
          } else if (hs.isSwarm) {
            existing.isSwarm = true;
          }
          if (hs.error) existing.errorMessage = hs.error;
          if (hookSubs.length >= existing.invokedSubagents.length && hookSubs.length > 0) {
            existing.invokedSubagents = hookSubs;
          }
        }
      } else {
        transcriptById.set(hs.conversationId, {
          conversationId: hs.conversationId,
          sourceApp: "antigravity",
          transcriptPath: hs.transcriptPath || "",
          mtimeMs: hs.updatedAtMs,
          fileSize: 0,
          title: cleanHookPrompt ? truncateText(cleanHookPrompt, 72) : `Sesión ${hs.conversationId.slice(0, 8)}`,
          summary: cleanHookPrompt ? truncateText(cleanHookPrompt, 160) : "Sesión activa capturada en vivo.",
          status: hs.status,
          turnState: hs.status === "canceled" ? "canceled" : hs.status === "error" ? "error" : hs.turnActive ? (hs.activeTool ? "tool" : "thinking") : "idle",
          turnDeliveredFinalReply: false,
          activeTool: hs.activeTool,
          currentAction: hookAction,
          recentTools: hs.activeTool ? [hs.activeTool] : [],
          definedSubagents: hs.definedSubagents ?? [],
          invokedSubagents: hookSubs,
          scheduledTasks: [],
          errorMessage: hs.error,
          stepsCount: 1,
          steps: [],
          lastTurnSteps: [],
          hasHumanTurn: Boolean(hs.lastUserInput),
          lastUpdatedAt:
            hs.status === "canceled"
              ? new Date(hs.canceledAtMs || hs.updatedAtMs).toISOString()
              : hs.updatedAt || nowIso,
          contentSample: hs.lastUserInput || "",
          awaitingConfirmation: Boolean(hs.awaitingConfirmation) && hs.status !== "canceled" && hs.status !== "error",
          thinkingSinceMs: null,
          isSwarm: Boolean(hs.isSwarm ?? hs.isSwarmTurn),
        });
      }
    }

    const mergedTranscripts = Array.from(transcriptById.values());

    // Update long-thinking start timer per conversation
    for (const t of mergedTranscripts) {
      if (t.turnState === "thinking") {
        const hs = hookById.get(t.conversationId);
        const hookSince =
          typeof hs?.thinkingStartedAtMs === "number" && hs.thinkingStartedAtMs > 0
            ? hs.thinkingStartedAtMs
            : null;
        let since = hookSince ?? this.thinkingStartByConv.get(t.conversationId) ?? null;
        if (since === null) {
          since = nowMs;
        }
        this.thinkingStartByConv.set(t.conversationId, since);
        t.thinkingSinceMs = since;
      } else {
        this.thinkingStartByConv.delete(t.conversationId);
        t.thinkingSinceMs = null;
      }
    }
    for (const convId of this.thinkingStartByConv.keys()) {
      if (!transcriptById.has(convId)) {
        this.thinkingStartByConv.delete(convId);
      }
    }

    // 2. Discover real Automations (sidecars + active schedule tasks)
    const automations = this.discoverAutomations(preferences, mergedTranscripts, nowMs);
    const matchedAutoConvIds = new Set<string>();

    // 3. Map child subagent metadata from parent transcripts and inherit swarm flag
    const subagentHintsById = new Map<string, { parentId: string; ref: SubagentRef }>();
    for (const t of mergedTranscripts) {
      for (const sub of t.invokedSubagents) {
        if (sub.conversationId) {
          subagentHintsById.set(sub.conversationId, { parentId: t.conversationId, ref: sub });
        }
      }
    }
    for (const t of mergedTranscripts) {
      if (!t.isSwarm) {
        const hint = subagentHintsById.get(t.conversationId);
        if (hint && transcriptById.get(hint.parentId)?.isSwarm) {
          t.isSwarm = true;
        }
      }
    }

    // 4. Initialize canonical office desks in idle state
    const deskAssignments = new Map<string, OfficeAgent>();
    for (const desk of DEFAULT_OFFICE_ROSTER) {
      deskAssignments.set(desk.deskId, {
        id: desk.deskId,
        deskId: desk.deskId,
        name: desk.name,
        role: desk.role,
        zone: desk.zone,
        status: "idle",
        turnState: "idle",
        currentAction: "Tomando café · listo para orden",
        activeTool: null,
        conversationId: null,
        parentConversationId: null,
        conversationTitle: "Agente registrado · en espera",
        summary: "Este escritorio se activará automáticamente cuando una conversación o subagente use esta zona.",
        subagentsCount: 0,
        subagents: [],
        lastUpdatedAt: nowIso,
        sourceApp: "antigravity",
        errorMessage: null,
        stepsCount: 0,
        isSubagent: desk.zone !== "principal",
        awaitingConfirmation: false,
        thinkingSinceMs: null,
        isSwarm: false,
        characterStyle: desk.characterStyle,
      });
    }

    const dynamicAgents: OfficeAgent[] = [];
    const automationAgents: OfficeAgent[] = [];
    const claimedCustomDesks = new Set<string>();

    // Materialize dynamic Automation Annex stations ONLY for existing automations (zero clutter if none exist!)
    let autoSeed = 0;
    for (const auto of automations) {
      if (preferences.hidePausedAutomations && auto.paused) continue;
      autoSeed++;

      // Find if any live/recent conversation belongs to this automation
      const autoTokens = auto.prompt
        .toLowerCase()
        .split(/\W+/)
        .filter((w) => w.length > 4)
        .slice(0, 6);

      const matchingRun = mergedTranscripts.find((t) => {
        if (matchedAutoConvIds.has(t.conversationId)) return false;
        const hay = `${t.title} ${t.summary} ${t.contentSample}`.toLowerCase();
        const hits = autoTokens.filter((tok) => hay.includes(tok)).length;
        return hits >= 2 || (auto.name.length > 4 && hay.includes(auto.name.toLowerCase()));
      });

      if (matchingRun) {
        matchedAutoConvIds.add(matchingRun.conversationId);
      }

      const propType = classifyAutomationProp(`${auto.name} ${auto.prompt}`);
      const autoMeta: AutomationMeta = {
        id: auto.id,
        cron: auto.cron,
        scheduleLabel: auto.scheduleLabel,
        paused: auto.paused,
        propType,
        lastRunAt: matchingRun?.lastUpdatedAt ?? auto.lastRunAt,
      };

      const status: AgentStatus = auto.paused
        ? "idle"
        : matchingRun?.status ?? "idle";

      automationAgents.push({
        id: matchingRun?.conversationId ?? `auto-${auto.id}`,
        deskId: `desk-auto-${auto.id}`,
        name: truncateText(auto.name, 22),
        role: `Automatización · ${auto.scheduleLabel}`,
        zone: "automatizaciones",
        status,
        turnState: matchingRun?.turnState ?? "idle",
        turnDeliveredFinalReply: matchingRun?.turnDeliveredFinalReply,
        currentAction: auto.paused
          ? "⏸ Automatización pausada"
          : status === "working"
            ? matchingRun?.currentAction || `⏰ Ejecutando (${auto.scheduleLabel})`
            : status === "error"
              ? matchingRun?.currentAction || "Alerta en automatización"
              : status === "canceled"
                ? "💥 Automatización cancelada"
                : `⏰ ${auto.scheduleLabel} · en espera`,
        activeTool: matchingRun?.activeTool ?? null,
        conversationId: matchingRun?.conversationId ?? null,
        parentConversationId: null,
        conversationTitle: matchingRun?.title ?? `Cron: ${auto.cron}`,
        summary: matchingRun?.summary ?? auto.prompt,
        subagentsCount: 0,
        subagents: [],
        lastUpdatedAt: matchingRun?.lastUpdatedAt ?? auto.lastRunAt ?? nowIso,
        sourceApp: matchingRun?.sourceApp ?? "antigravity",
        errorMessage: matchingRun?.errorMessage ?? null,
        stepsCount: matchingRun?.stepsCount ?? 0,
        isSubagent: false,
        awaitingConfirmation: Boolean(matchingRun?.awaitingConfirmation),
        thinkingSinceMs: matchingRun?.thinkingSinceMs ?? null,
        isSwarm: Boolean(matchingRun?.isSwarm),
        automationMeta: autoMeta,
        characterStyle: tempCharacterStyle(autoSeed + 2, DEFAULT_OFFICE_ROSTER[0].characterStyle),
      });
    }

    // Hydrate from custom agents/*.md files
    const customDefs = this.discoverCustomAgentDefinitions();
    for (const def of customDefs) {
      const classified = classifyAgentZone({
        typeName: def.name,
        role: def.name,
        contentSample: def.description,
      });
      const existing = deskAssignments.get(classified.preferredDeskId);
      if (existing && !claimedCustomDesks.has(classified.preferredDeskId) && classified.preferredDeskId !== "desk-principal-boss") {
        claimedCustomDesks.add(classified.preferredDeskId);
        existing.summary = def.description;
        existing.conversationTitle = `Agente instalado: ${def.name}`;
      } else if (!claimedCustomDesks.has(`custom-${def.name}`)) {
        claimedCustomDesks.add(`custom-${def.name}`);
        const baseDesk = DEFAULT_OFFICE_ROSTER.find((d) => d.deskId === classified.preferredDeskId) ?? DEFAULT_OFFICE_ROSTER[0];
        dynamicAgents.push({
          id: `custom-${def.name}`,
          deskId: `desk-custom-${def.name}`,
          name: def.name,
          role: classified.displayRole || "Subagente Personalizado",
          zone: classified.zone,
          status: "idle",
          turnState: "idle",
          currentAction: "En cafetería · agente listo",
          activeTool: null,
          conversationId: null,
          parentConversationId: null,
          conversationTitle: `Agente personalizado: ${def.name}`,
          summary: def.description,
          subagentsCount: 0,
          subagents: [],
          lastUpdatedAt: nowIso,
          sourceApp: "antigravity",
          errorMessage: null,
          stepsCount: 0,
          isSubagent: true,
          awaitingConfirmation: false,
          thinkingSinceMs: null,
          isSwarm: false,
          characterStyle: baseDesk.characterStyle,
        });
      }
    }

    // 5. Bind real conversations + spawn CLONES when multiple chats use the same agent
    const boundDesks = new Set<string>();
    const deskCloneCount = new Map<string, number>();
    const representedChildIds = new Set<string>();

    const prioritized = [...mergedTranscripts]
      .filter((t) => !matchedAutoConvIds.has(t.conversationId))
      .sort((a, b) => {
        const rank = (s: AgentStatus) => (s === "canceled" ? 0 : s === "error" ? 1 : s === "working" ? 2 : 3);
        const diff = rank(a.status) - rank(b.status);
        return diff !== 0 ? diff : b.mtimeMs - a.mtimeMs;
      });

    for (const t of prioritized) {
      const hint = subagentHintsById.get(t.conversationId);
      if (hint) representedChildIds.add(t.conversationId);

      const isMainOrchestratorChat = t.hasHumanTurn && !hint && t.invokedSubagents.length > 0;
      const classified = isMainOrchestratorChat
        ? { zone: "principal" as ZoneId, preferredDeskId: "desk-principal-boss", displayName: "Antigravity", displayRole: "Orquestador Principal" }
        : classifyAgentZone({
            typeName: hint?.ref.typeName,
            role: hint?.ref.role,
            title: t.title,
            activeTool: t.activeTool,
            recentTools: t.recentTools,
            contentSample: t.contentSample,
          });

      const targetDesk = DEFAULT_OFFICE_ROSTER.find((d) => d.deskId === classified.preferredDeskId) ?? DEFAULT_OFFICE_ROSTER[0];
      const baseName = hint?.ref.role || classified.displayName || targetDesk.name;
      const parentTranscript = hint ? transcriptById.get(hint.parentId) : undefined;

      const baseAgent: OfficeAgent = {
        id: t.conversationId,
        deskId: targetDesk.deskId,
        name: baseName,
        role: classified.displayRole || hint?.ref.typeName || targetDesk.role,
        zone: classified.zone,
        status: t.status,
        turnState: t.turnState,
        turnDeliveredFinalReply: t.turnDeliveredFinalReply,
        currentAction: t.currentAction,
        activeTool: t.activeTool,
        conversationId: t.conversationId,
        parentConversationId: hint?.parentId ?? null,
        conversationTitle: t.title,
        summary: t.summary,
        subagentsCount: t.invokedSubagents.length,
        subagents: t.invokedSubagents,
        lastUpdatedAt: t.lastUpdatedAt,
        sourceApp: t.sourceApp,
        errorMessage: t.errorMessage,
        stepsCount: t.stepsCount,
        isSubagent: Boolean(hint) || !t.hasHumanTurn,
        awaitingConfirmation: Boolean(t.awaitingConfirmation),
        thinkingSinceMs: t.thinkingSinceMs ?? null,
        isSwarm: Boolean(t.isSwarm || parentTranscript?.isSwarm),
        characterStyle: targetDesk.characterStyle,
      };

      if (!boundDesks.has(targetDesk.deskId)) {
        boundDesks.add(targetDesk.deskId);
        deskCloneCount.set(targetDesk.deskId, 1);
        deskAssignments.set(targetDesk.deskId, baseAgent);
      } else if (t.status === "working" || t.status === "error" || t.status === "canceled") {
        const nextNum = (deskCloneCount.get(targetDesk.deskId) ?? 1) + 1;
        deskCloneCount.set(targetDesk.deskId, nextNum);
        dynamicAgents.push({
          ...baseAgent,
          deskId: `${targetDesk.deskId}-clone-${nextNum}-${t.conversationId.slice(0, 6)}`,
          name: `${baseName} #${nextNum}`,
          role: `Refuerzo Chat #${nextNum} · ${baseAgent.role}`,
          isTemporary: true,
          cloneIndex: nextNum,
          characterStyle: tempCharacterStyle(nextNum, targetDesk.characterStyle),
        });
      }
    }

    // 6. Materialize invoked/temporary subagents cleanly with stable keys
    let tempVisitorSeed = 0;
    for (const parent of prioritized) {
      if (parent.invokedSubagents.length === 0) continue;
      const isRecentParent =
        parent.status === "working" ||
        parent.status === "canceled" ||
        nowMs - parent.mtimeMs < SUBAGENT_TEMP_TTL_MS;
      if (!isRecentParent) continue;

      for (let idx = 0; idx < parent.invokedSubagents.length; idx++) {
        const sub = parent.invokedSubagents[idx];
        if (sub.conversationId && representedChildIds.has(sub.conversationId)) {
          continue;
        }

        const subClassified = classifyAgentZone({
          typeName: sub.typeName,
          role: sub.role,
          contentSample: sub.promptSnippet,
        });
        const targetDesk = DEFAULT_OFFICE_ROSTER.find((d) => d.deskId === subClassified.preferredDeskId) ?? DEFAULT_OFFICE_ROSTER[0];
        const isKnownPermanentType = [
          "analista-en-vivo",
          "analista_en_vivo",
          "ejecutor-sandbox",
          "ejecutor_sandbox",
          "revisor-tecnico",
          "revisor_tecnico",
          "odoo-qa-auditor",
          "odoo_qa_auditor",
          "odoo-finanzas",
          "odoo_finanzas",
          "generador-imagenes",
          "generador_imagenes",
        ].includes(sub.typeName.toLowerCase());

        const subId = sub.conversationId || `temp-${parent.conversationId.slice(0, 8)}-${idx}`;

        if (!boundDesks.has(targetDesk.deskId) && targetDesk.deskId !== "desk-principal-boss" && (isKnownPermanentType || sub.typeName === "browser")) {
          boundDesks.add(targetDesk.deskId);
          deskCloneCount.set(targetDesk.deskId, 1);
          deskAssignments.set(targetDesk.deskId, {
            id: subId,
            deskId: targetDesk.deskId,
            name: sub.role && sub.role !== sub.typeName ? `${targetDesk.name} (${truncateText(sub.role, 18)})` : targetDesk.name,
            role: subClassified.displayRole || targetDesk.role,
            zone: subClassified.zone,
            status: sub.status,
            turnState: sub.status === "working" ? "tool" : sub.status === "canceled" ? "canceled" : "idle",
            currentAction:
              sub.status === "canceled"
                ? "💥 Subagente cancelado"
                : sub.promptSnippet || `Subagente ${sub.typeName} trabajando`,
            activeTool: sub.typeName,
            conversationId: sub.conversationId ?? parent.conversationId,
            parentConversationId: parent.conversationId,
            conversationTitle: `Convocado por: ${parent.title}`,
            summary: sub.promptSnippet || `Subagente ${sub.typeName} ejecutándose en paralelo.`,
            subagentsCount: 0,
            subagents: [],
            lastUpdatedAt: parent.lastUpdatedAt,
            sourceApp: parent.sourceApp,
            errorMessage: null,
            stepsCount: 1,
            isSubagent: true,
            awaitingConfirmation: false,
            thinkingSinceMs: null,
            isSwarm: Boolean(parent.isSwarm),
            characterStyle: targetDesk.characterStyle,
          });
        } else if (sub.status === "working" || sub.status === "canceled") {
          tempVisitorSeed++;
          const nextNum = (deskCloneCount.get(targetDesk.deskId) ?? 1) + 1;
          deskCloneCount.set(targetDesk.deskId, nextNum);

          const cleanLabel =
            isKnownPermanentType
              ? `${subClassified.displayName || sub.typeName} #${nextNum}`
              : sub.role && sub.role.toLowerCase() !== sub.typeName.toLowerCase()
                ? `${truncateText(sub.role, 18)} [Temp]`
                : `${sub.typeName} [Temp #${tempVisitorSeed}]`;

          dynamicAgents.push({
            id: subId,
            deskId: `desk-temp-${parent.conversationId.slice(0, 6)}-${sub.typeName}-${idx}`,
            name: cleanLabel,
            role: isKnownPermanentType
              ? `Refuerzo Paralelo #${nextNum}`
              : `Auxiliar Temporal (${sub.typeName})`,
            zone: subClassified.zone,
            status: sub.status,
            turnState: sub.status === "canceled" ? "canceled" : "tool",
            currentAction:
              sub.status === "canceled"
                ? "💥 Cancelado"
                : sub.promptSnippet || `Ejecutando tarea (${sub.typeName})`,
            activeTool: sub.typeName,
            conversationId: sub.conversationId ?? parent.conversationId,
            parentConversationId: parent.conversationId,
            conversationTitle: `Subagente temporal de: ${parent.title}`,
            summary: sub.promptSnippet || `Subagente temporal invocado con TypeName="${sub.typeName}".`,
            subagentsCount: 0,
            subagents: [],
            lastUpdatedAt: parent.lastUpdatedAt,
            sourceApp: parent.sourceApp,
            errorMessage: null,
            stepsCount: 1,
            isSubagent: true,
            isTemporary: true,
            cloneIndex: nextNum,
            awaitingConfirmation: false,
            thinkingSinceMs: null,
            isSwarm: Boolean(parent.isSwarm),
            characterStyle: tempCharacterStyle(tempVisitorSeed, targetDesk.characterStyle),
          });
        }
      }
    }

    const agents = [...deskAssignments.values(), ...dynamicAgents];

    const counts = {
      total: agents.length,
      working: agents.filter((a) => a.status === "working").length,
      idle: agents.filter((a) => a.status === "idle").length,
      error: agents.filter((a) => a.status === "error").length,
      canceled: agents.filter((a) => a.status === "canceled").length,
    };

    const agentWingZones: ZoneId[] = ["principal", "odoo", "cisco", "creativo"];
    const zones = agentWingZones.map((zoneId) => {
      const meta = ZONE_METADATA[zoneId];
      const inZone = agents.filter((a) => a.zone === zoneId);
      return {
        ...meta,
        total: inZone.length,
        working: inZone.filter((a) => a.status === "working").length,
        idle: inZone.filter((a) => a.status === "idle").length,
        error: inZone.filter((a) => a.status === "error").length,
        canceled: inZone.filter((a) => a.status === "canceled").length,
      };
    });

    const recentEvents: OfficeEvent[] = mergedTranscripts.slice(0, 8).map((t) => {
      const classified = classifyAgentZone({
        title: t.title,
        activeTool: t.activeTool,
        recentTools: t.recentTools,
        contentSample: t.contentSample,
      });
      return {
        id: `live-${t.conversationId}-${t.stepsCount}`,
        timestamp: t.lastUpdatedAt,
        agentName: classified.displayName || ZONE_METADATA[classified.zone].name,
        zone: classified.zone,
        message: `${t.currentAction} (${t.title})`,
        level:
          t.status === "canceled"
            ? "canceled"
            : t.status === "error"
              ? "error"
              : t.status === "working"
                ? "work"
                : "info",
      };
    });

    return {
      generatedAt: nowIso,
      dataMode: "live",
      liveAvailable:
        mergedTranscripts.length > 0 ||
        automations.length > 0 ||
        customDefs.length > 0 ||
        brainDirs.some((d) => d.exists),
      brainDirs,
      preferences,
      counts,
      zones,
      agents,
      automations: automationAgents,
      recentEvents,
    };
  }

  public getConversationDetail(agentId: string, preferences: OfficePreferences): ConversationDetail | null {
    const snapshot = this.buildLiveSnapshot(preferences);
    const agent = [...snapshot.agents, ...snapshot.automations].find(
      (a) => a.id === agentId || a.conversationId === agentId || a.deskId === agentId,
    );
    if (!agent) return null;

    const parsed = this.lastParsed.find(
      (t) => t.conversationId === agent.conversationId || t.conversationId === agent.parentConversationId,
    );
    const customNames = this.discoverCustomAgentDefinitions().map((d) => d.name);
    const mergedDefined = Array.from(new Set([...(parsed?.definedSubagents ?? []), ...customNames]));
    const timelineSteps = parsed?.lastTurnSteps ?? parsed?.steps ?? [];
    const { turnTimeline, totalTurnDurationMs } = buildTurnTimeline(timelineSteps);

    return {
      agent,
      transcriptPath: parsed?.transcriptPath ?? null,
      steps: parsed?.steps ?? [],
      turnTimeline,
      totalTurnDurationMs,
      definedSubagents: mergedDefined,
      invokedSubagents: parsed?.invokedSubagents ?? agent.subagents,
    };
  }
}
