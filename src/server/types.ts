export type ZoneId = "principal" | "odoo" | "cisco" | "creativo" | "automatizaciones";

export type AgentStatus = "working" | "idle" | "error" | "canceled";

export type OfficeViewMode = "mini" | "expanded";

export type DataSourceMode = "live" | "demo";

export type AutomationPropType = "mail" | "erp" | "network" | "code" | "calendar" | "general";

export type TurnState = "thinking" | "tool" | "waiting_subagents" | "idle" | "canceled" | "error";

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

export interface AutomationMeta {
  id: string;
  cron: string;
  scheduleLabel: string;
  paused: boolean;
  propType: AutomationPropType;
  lastRunAt?: string | null;
}

export interface OfficeAgent {
  id: string;
  deskId: string;
  name: string;
  role: string;
  zone: ZoneId;
  status: AgentStatus;
  turnState?: TurnState;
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
  automationMeta?: AutomationMeta;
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
  canceled: number;
  total: number;
}

export interface OfficeEvent {
  id: string;
  timestamp: string;
  agentName: string;
  zone: ZoneId;
  message: string;
  level: "info" | "work" | "error" | "canceled";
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
  hidePausedAutomations: boolean;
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
    canceled: number;
  };
  zones: ZoneSummary[];
  agents: OfficeAgent[];
  automations: OfficeAgent[];
  recentEvents: OfficeEvent[];
}

export interface ConversationDetail {
  agent: OfficeAgent;
  transcriptPath: string | null;
  steps: AgentStepSummary[];
  definedSubagents: string[];
  invokedSubagents: SubagentRef[];
}
