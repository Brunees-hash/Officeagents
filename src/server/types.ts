export type ZoneId = "principal" | "odoo" | "cisco" | "creativo";

export type AgentStatus = "working" | "idle" | "error";

export type OfficeViewMode = "mini" | "expanded";

export type DataSourceMode = "live" | "demo";

export interface CharacterStyle {
  shirt: string;
  hair: string;
  skin: string;
  tie?: string;
  accessory?: "coffee" | "glasses" | "headset" | "beret" | "badge";
}

export interface AgentStepSummary {
  stepIndex: number;
  type: string;
  source: string;
  status: string;
  createdAt: string;
  summary: string;
  toolNames: string[];
  isError: boolean;
}

export interface SubagentRef {
  conversationId?: string;
  typeName: string;
  role: string;
  promptSnippet: string;
  zone: ZoneId;
  status: AgentStatus;
}

export interface OfficeAgent {
  id: string;
  deskId: string;
  name: string;
  role: string;
  zone: ZoneId;
  status: AgentStatus;
  currentAction: string;
  activeTool: string | null;
  conversationId: string | null;
  parentConversationId: string | null;
  conversationTitle: string;
  summary: string;
  subagentsCount: number;
  subagents: SubagentRef[];
  lastUpdatedAt: string;
  sourceApp: "antigravity" | "antigravity-ide" | "antigravity-cli" | "demo";
  errorMessage: string | null;
  stepsCount: number;
  isSubagent: boolean;
  isTemporary?: boolean;
  cloneIndex?: number;
  characterStyle: CharacterStyle;
}

export interface ZoneSummary {
  id: ZoneId;
  name: string;
  subtitle: string;
  accent: string;
  working: number;
  idle: number;
  error: number;
  total: number;
}

export interface OfficeEvent {
  id: string;
  timestamp: string;
  agentName: string;
  zone: ZoneId;
  message: string;
  level: "info" | "work" | "error";
}

export interface BrainDirStatus {
  label: string;
  path: string;
  exists: boolean;
  conversationsFound: number;
}

export interface OfficePreferences {
  viewMode: OfficeViewMode;
  dataMode: DataSourceMode;
  watchAllApps: boolean;
  customBrainDir: string | null;
  activeZoneFilter: ZoneId | "all";
  soundAlerts: boolean;
}

export interface OfficeSnapshot {
  generatedAt: string;
  dataMode: DataSourceMode;
  liveAvailable: boolean;
  brainDirs: BrainDirStatus[];
  preferences: OfficePreferences;
  counts: {
    total: number;
    working: number;
    idle: number;
    error: number;
  };
  zones: ZoneSummary[];
  agents: OfficeAgent[];
  recentEvents: OfficeEvent[];
}

export interface ConversationDetail {
  agent: OfficeAgent;
  transcriptPath: string | null;
  steps: AgentStepSummary[];
  definedSubagents: string[];
  invokedSubagents: SubagentRef[];
}
