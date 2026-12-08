import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type {
  AgentStatus,
  AgentStepSummary,
  BrainDirStatus,
  ConversationDetail,
  OfficeAgent,
  OfficeEvent,
  OfficePreferences,
  OfficeSnapshot,
  SubagentRef,
  ZoneId,
} from "./types.js";
import {
  classifyAgentZone,
  DEFAULT_OFFICE_ROSTER,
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
  error?: string;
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
  activeTool: string | null;
  currentAction: string;
  recentTools: string[];
  definedSubagents: string[];
  invokedSubagents: SubagentRef[];
  errorMessage: string | null;
  stepsCount: number;
  steps: AgentStepSummary[];
  hasHumanTurn: boolean;
  lastUpdatedAt: string;
  contentSample: string;
}

interface CacheEntry {
  mtimeMs: number;
  size: number;
  parsed: ParsedTranscript;
}

const ACTIVE_RECENCY_MS = 45_000;
const RECENT_CONVERSATION_LIMIT = 24;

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

function truncateText(text: string, maxLen: number): string {
  const oneLine = text.replace(/\s+/g, " ").trim();
  if (oneLine.length <= maxLen) return oneLine;
  return `${oneLine.slice(0, maxLen - 1)}…`;
}

/**
 * Pure parser for Antigravity's transcript.jsonl format.
 * Tolerant to partial trailing lines and Windows null-byte corruption.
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
  let activeTool: string | null = null;
  let currentAction = "En espera";
  let lastStatusRaw = "DONE";
  let errorMessage: string | null = null;
  let hasHumanTurn = false;
  let lastCreatedAt = new Date(meta.mtimeMs).toISOString();

  const recentTools: string[] = [];
  const definedSubagents = new Set<string>();
  const invokedSubagents: SubagentRef[] = [];
  const steps: AgentStepSummary[] = [];
  const contentParts: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    let record: RawTranscriptLine;
    try {
      record = JSON.parse(line) as RawTranscriptLine;
    } catch {
      // Partial trailing write or malformed line: ignore safely
      continue;
    }

    const type = String(record.type ?? "GENERIC").toUpperCase();
    const source = String(record.source ?? "SYSTEM").toUpperCase();
    const status = String(record.status ?? "DONE").toUpperCase();
    const createdAt = typeof record.created_at === "string" ? record.created_at : lastCreatedAt;
    lastCreatedAt = createdAt;
    lastStatusRaw = status;

    const text = contentToString(record.content);
    const cleaned = type === "USER_INPUT" ? stripEnvelopeTags(text) : text.trim();

    if (type === "USER_INPUT" || source === "USER_EXPLICIT") {
      if (cleaned) {
        hasHumanTurn = true;
        if (!title) title = truncateText(cleaned, 72);
        contentParts.push(cleaned.slice(0, 240));
      }
    } else if (cleaned && contentParts.length < 6) {
      contentParts.push(cleaned.slice(0, 160));
    }

    const toolCalls = Array.isArray(record.tool_calls) ? record.tool_calls : [];
    const stepToolNames: string[] = [];

    for (const tc of toolCalls) {
      if (!tc?.name) continue;
      stepToolNames.push(tc.name);
      recentTools.push(tc.name);
      activeTool = tc.name;
      currentAction = formatToolActionSpanish(tc.name, tc.args);

      if (tc.name === "define_subagent" && tc.args && typeof tc.args.name === "string") {
        definedSubagents.add(tc.args.name);
      }
      if (tc.name === "invoke_subagent" && tc.args && Array.isArray(tc.args.Subagents)) {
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
            promptSnippet: truncateText(prompt, 110),
            zone: classified.zone,
            status: status === "RUNNING" ? "working" : "idle",
          });
        }
      }
    }

    // Try extracting child conversationId references from tool outputs
    if (cleaned && invokedSubagents.length > 0 && /conversation[_-]?id/i.test(cleaned)) {
      const uuidMatches = cleaned.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi);
      if (uuidMatches) {
        let uIdx = 0;
        for (const sub of invokedSubagents) {
          if (!sub.conversationId && uIdx < uuidMatches.length) {
            sub.conversationId = uuidMatches[uIdx++];
          }
        }
      }
    }

    const isStepError =
      type === "ERROR_MESSAGE" ||
      status === "ERROR" ||
      status === "FAILED" ||
      Boolean(record.error) ||
      (type === "RUN_COMMAND" && /exited with code [1-9]/i.test(cleaned));

    if (isStepError) {
      errorMessage = truncateText(record.error || cleaned || `Error en paso ${record.step_index ?? steps.length}`, 140);
    } else if (status === "RUNNING" || (type === "PLANNER_RESPONSE" && cleaned)) {
      // Clear stale error once a newer step succeeds or resumes
      errorMessage = null;
    }

    if (type === "PLANNER_RESPONSE" && cleaned) {
      latestSummary = truncateText(cleaned, 180);
    }

    steps.push({
      stepIndex: typeof record.step_index === "number" ? record.step_index : steps.length,
      type,
      source,
      status,
      createdAt,
      summary:
        cleaned
          ? truncateText(cleaned, 140)
          : stepToolNames.length > 0
            ? `Herramientas: ${stepToolNames.join(", ")}`
            : type,
      toolNames: stepToolNames,
      isError: isStepError,
    });
  }

  const ageMs = Math.max(0, nowMs - meta.mtimeMs);
  const lastStep = steps[steps.length - 1];

  let computedStatus: AgentStatus = "idle";
  if (errorMessage && lastStep?.isError) {
    computedStatus = "error";
    currentAction = `Alerta: ${truncateText(errorMessage, 48)}`;
  } else if (lastStatusRaw === "RUNNING" || (lastStep && lastStep.status === "RUNNING")) {
    computedStatus = "working";
  } else if (
    ageMs < ACTIVE_RECENCY_MS &&
    lastStep &&
    (lastStep.toolNames.length > 0 || lastStep.type === "USER_INPUT")
  ) {
    computedStatus = "working";
  } else {
    computedStatus = "idle";
    currentAction = activeTool ? `En espera · último: ${activeTool}` : "Tomando café · en espera";
  }

  return {
    conversationId: meta.conversationId,
    sourceApp: meta.sourceApp,
    transcriptPath: meta.transcriptPath,
    mtimeMs: meta.mtimeMs,
    fileSize: meta.fileSize,
    title: title || `Sesión ${meta.conversationId.slice(0, 8)}`,
    summary: latestSummary || title || "Conversación detectada en brain local.",
    status: computedStatus,
    activeTool,
    currentAction,
    recentTools: recentTools.slice(-10),
    definedSubagents: Array.from(definedSubagents),
    invokedSubagents,
    errorMessage,
    stepsCount: steps.length,
    steps: steps.slice(-25),
    hasHumanTurn,
    lastUpdatedAt: lastCreatedAt,
    contentSample: contentParts.join(" ").slice(0, 600),
  };
}

export class BrainWatcher {
  private readonly cache = new Map<string, CacheEntry>();
  private watchers: fs.FSWatcher[] = [];
  private watchedPaths = new Set<string>();
  private lastParsed: ParsedTranscript[] = [];

  private getWslWindowsHomes(): string[] {
    if (process.platform !== "linux" || !fs.existsSync("/mnt/c/Users")) return [];
    const skip = new Set(["Public", "Default", "Default User", "All Users"]);
    try {
      return fs
        .readdirSync("/mnt/c/Users", { withFileTypes: true })
        .filter((e) => e.isDirectory() && !skip.has(e.name) && !e.name.startsWith("."))
        .map((e) => path.join("/mnt/c/Users", e.name))
        .filter((homeDir) => fs.existsSync(path.join(homeDir, ".gemini")));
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

  public discoverCustomAgentDefinitions(): Array<{
    name: string;
    description: string;
    filePath: string;
  }> {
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
          const raw = fs.readFileSync(mdPath, "utf8");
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
        // Recursive fs.watch is supported on Windows & macOS; fallback gracefully on Linux
        const watcher = fs.watch(dirPath, { recursive: process.platform !== "linux" }, () => {
          // Cache invalidation occurs naturally via stat(mtimeMs, size) on next snapshot
        });
        watcher.on("error", () => {
          // Ignore transient OS watch errors; polling stat keeps snapshots fresh
        });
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

  private findTranscriptFiles(
    rootDir: string,
    maxDepth = 6,
  ): Array<{ conversationId: string; transcriptPath: string }> {
    const results: Array<{ conversationId: string; transcriptPath: string }> = [];
    if (!fs.existsSync(rootDir)) return results;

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
        if (entry.name.startsWith(".") && entry.name !== ".system_generated") continue;
        const fullDir = path.join(dir, entry.name);
        const directTranscript = path.join(fullDir, ".system_generated", "logs", "transcript.jsonl");
        if (fs.existsSync(directTranscript)) {
          results.push({
            conversationId: entry.name,
            transcriptPath: directTranscript,
          });
          continue;
        }
        if (depth < maxDepth) {
          visit(fullDir, depth + 1);
        }
      }
    };

    visit(rootDir, 0);
    return results;
  }

  public scanLiveTranscripts(preferences: OfficePreferences): {
    brainDirs: BrainDirStatus[];
    transcripts: ParsedTranscript[];
  } {
    const candidates = this.getCandidateBrainDirs(preferences);
    this.ensureWatchers(candidates.map((c) => c.dirPath));

    const brainDirs: BrainDirStatus[] = [];
    const found: Array<{
      conversationId: string;
      transcriptPath: string;
      sourceApp: "antigravity" | "antigravity-ide" | "antigravity-cli";
      mtimeMs: number;
      size: number;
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
          found.push({
            conversationId: file.conversationId,
            transcriptPath: file.transcriptPath,
            sourceApp: candidate.sourceApp,
            mtimeMs: stat.mtimeMs,
            size: stat.size,
          });
        } catch {
          // File may have been moved or locked briefly on Windows
        }
      }
    }

    // Sort newest first and cap to most recent conversations for fast response
    found.sort((a, b) => b.mtimeMs - a.mtimeMs);
    const recent = found.slice(0, RECENT_CONVERSATION_LIMIT);

    const parsedList: ParsedTranscript[] = [];
    const nowMs = Date.now();

    for (const item of recent) {
      const cached = this.cache.get(item.transcriptPath);
      if (cached && cached.mtimeMs === item.mtimeMs && cached.size === item.size) {
        // Re-evaluate recency-based working→idle decay without re-reading disk
        const refreshed = { ...cached.parsed };
        if (
          refreshed.status === "working" &&
          nowMs - item.mtimeMs > ACTIVE_RECENCY_MS &&
          refreshed.steps[refreshed.steps.length - 1]?.status !== "RUNNING"
        ) {
          refreshed.status = "idle";
          refreshed.currentAction = refreshed.activeTool
            ? `En espera · último: ${refreshed.activeTool}`
            : "Tomando café · en espera";
        }
        parsedList.push(refreshed);
        continue;
      }

      try {
        const rawText = fs.readFileSync(item.transcriptPath, "utf8");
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
        this.cache.set(item.transcriptPath, {
          mtimeMs: item.mtimeMs,
          size: item.size,
          parsed,
        });
        parsedList.push(parsed);
      } catch {
        // Ignore transient read errors
      }
    }

    this.lastParsed = parsedList;
    return { brainDirs, transcripts: parsedList };
  }

  public buildLiveSnapshot(preferences: OfficePreferences): OfficeSnapshot {
    const { brainDirs, transcripts } = this.scanLiveTranscripts(preferences);
    const nowIso = new Date().toISOString();

    // Map child subagent metadata from parent transcripts
    const subagentHintsById = new Map<string, { parentId: string; ref: SubagentRef }>();
    for (const t of transcripts) {
      for (const sub of t.invokedSubagents) {
        if (sub.conversationId) {
          subagentHintsById.set(sub.conversationId, { parentId: t.conversationId, ref: sub });
        }
      }
    }

    // Start with the 7 canonical office desks in idle/standby state
    const deskAssignments = new Map<string, OfficeAgent>();
    for (const desk of DEFAULT_OFFICE_ROSTER) {
      deskAssignments.set(desk.deskId, {
        id: desk.deskId,
        deskId: desk.deskId,
        name: desk.name,
        role: desk.role,
        zone: desk.zone,
        status: "idle",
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
        characterStyle: desk.characterStyle,
      });
    }

    const overflowAgents: OfficeAgent[] = [];
    const claimedCustomDesks = new Set<string>();

    // Hydrate from real custom agents/*.md files discovered in plugin, workspace, and ~/.gemini/config/agents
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
        overflowAgents.push({
          id: `custom-${def.name}`,
          deskId: `desk-custom-${def.name}`,
          name: def.name,
          role: classified.displayRole || "Subagente Personalizado",
          zone: classified.zone,
          status: "idle",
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
          characterStyle: baseDesk.characterStyle,
        });
      }
    }

    const boundDesks = new Set<string>();

    // Prioritize WORKING and ERROR transcripts first so live agents claim primary desks
    const prioritized = [...transcripts].sort((a, b) => {
      const rank = (s: AgentStatus) => (s === "error" ? 0 : s === "working" ? 1 : 2);
      const diff = rank(a.status) - rank(b.status);
      return diff !== 0 ? diff : b.mtimeMs - a.mtimeMs;
    });

    for (const t of prioritized) {
      const hint = subagentHintsById.get(t.conversationId);
      const classified = classifyAgentZone({
        typeName: hint?.ref.typeName,
        role: hint?.ref.role,
        title: t.title,
        activeTool: t.activeTool,
        recentTools: t.recentTools,
        contentSample: t.contentSample,
      });

      const targetDesk = DEFAULT_OFFICE_ROSTER.find((d) => d.deskId === classified.preferredDeskId) ?? DEFAULT_OFFICE_ROSTER[0];
      const baseAgent: OfficeAgent = {
        id: t.conversationId,
        deskId: targetDesk.deskId,
        name: classified.displayName || hint?.ref.role || targetDesk.name,
        role: classified.displayRole || hint?.ref.typeName || targetDesk.role,
        zone: classified.zone,
        status: t.status,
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
        characterStyle: targetDesk.characterStyle,
      };

      if (!boundDesks.has(targetDesk.deskId)) {
        boundDesks.add(targetDesk.deskId);
        deskAssignments.set(targetDesk.deskId, baseAgent);
      } else if (t.status === "working" || t.status === "error") {
        // Parallel active conversation in the same wing gets an overflow seat
        overflowAgents.push({
          ...baseAgent,
          deskId: `${targetDesk.deskId}-extra-${overflowAgents.length + 1}`,
          name: `${baseAgent.name} #${overflowAgents.length + 2}`,
        });
      }
    }

    const agents = [...deskAssignments.values(), ...overflowAgents];

    const counts = {
      total: agents.length,
      working: agents.filter((a) => a.status === "working").length,
      idle: agents.filter((a) => a.status === "idle").length,
      error: agents.filter((a) => a.status === "error").length,
    };

    const zones = (Object.keys(ZONE_METADATA) as ZoneId[]).map((zoneId) => {
      const meta = ZONE_METADATA[zoneId];
      const inZone = agents.filter((a) => a.zone === zoneId);
      return {
        ...meta,
        total: inZone.length,
        working: inZone.filter((a) => a.status === "working").length,
        idle: inZone.filter((a) => a.status === "idle").length,
        error: inZone.filter((a) => a.status === "error").length,
      };
    });

    const recentEvents: OfficeEvent[] = transcripts.slice(0, 8).map((t) => {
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
        level: t.status === "error" ? "error" : t.status === "working" ? "work" : "info",
      };
    });

    return {
      generatedAt: nowIso,
      dataMode: "live",
      liveAvailable: transcripts.length > 0 || customDefs.length > 0 || brainDirs.some((d) => d.exists),
      brainDirs,
      preferences,
      counts,
      zones,
      agents,
      recentEvents,
    };
  }

  public getConversationDetail(agentId: string, preferences: OfficePreferences): ConversationDetail | null {
    const snapshot = this.buildLiveSnapshot(preferences);
    const agent = snapshot.agents.find((a) => a.id === agentId || a.conversationId === agentId || a.deskId === agentId);
    if (!agent) return null;

    const parsed = this.lastParsed.find((t) => t.conversationId === agent.conversationId);
    const customNames = this.discoverCustomAgentDefinitions().map((d) => d.name);
    const mergedDefined = Array.from(new Set([...(parsed?.definedSubagents ?? []), ...customNames]));

    return {
      agent,
      transcriptPath: parsed?.transcriptPath ?? null,
      steps: parsed?.steps ?? [],
      definedSubagents: mergedDefined,
      invokedSubagents: parsed?.invokedSubagents ?? agent.subagents,
    };
  }
}
