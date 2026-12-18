export type ZoneId = "principal" | "odoo" | "cisco" | "creativo" | "automatizaciones";

export type AgentStatus = "working" | "idle" | "error" | "canceled";

export type OfficeViewMode = "mini" | "expanded";

export type DataSourceMode = "live" | "demo";

export type AutomationPropType = "mail" | "erp" | "network" | "code" | "calendar" | "general";

export type TurnState = "thinking" | "tool" | "waiting_subagents" | "idle" | "canceled" | "error";

export type OfficeSkinId = "scranton" | "cyber_noc" | "warm_wood" | "gameboy";
export type WeatherCondition =
  | "clear"
  | "partly_cloudy"
  | "cloudy"
  | "windy"
  | "drizzle"
  | "rain"
  | "storm"
  | "hail"
  | "fog"
  | "snow"
  | "rainbow"
  | "heatwave"
  | "apocalypse"
  | "tornado"
  | "meteor_shower"
  | "ice_age"
  | "eclipse"
  | "snow_fog";
export type DayPeriod = "morning" | "afternoon" | "night";

export type SeasonalEventId =
  | "none"
  | "carnaval_bo"
  | "dia_trabajo"
  | "ano_nuevo_andino"
  | "patria_bo_6ago"
  | "santa_cruz_24sep"
  | "halloween"
  | "navidad"
  | "ano_nuevo";

export type SeasonalPhase = "none" | "decorating" | "decorated";

export interface OfficeWeatherState {
  condition: WeatherCondition;
  temperatureC: number;
  windSpeedKmh?: number;
  cityLabel: string;
  isDay: boolean;
  updatedAt: string;
  source: "open-meteo" | "fallback-bo" | "override";
}

export interface SeasonalState {
  eventId: SeasonalEventId;
  eventName: string;
  phase: SeasonalPhase;
  isCasualFriday: boolean;
  isBoliviaLunchHour: boolean;
  boliviaTimeHHMM: string;
  dayPeriod: DayPeriod;
}

export interface DundieTrophy {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  unlockedAt: string | null;
  progress: number;
  target: number;
}

export type OfficePetKind = "dog" | "cat" | "parrot" | "none";
export type ContextHealthLevel = "green" | "yellow" | "orange";
export type AgentHairStyle = "short" | "long" | "bun" | "center_part" | "tousled";

export interface AgentCustomization {
  nickname?: string;
  shirt?: string;
  hair?: string;
  hairStyle?: AgentHairStyle;
}

export interface AgentSkillTag {
  id: string;
  label: string;
  icon: string;
}

export interface ContextHealthInfo {
  level: ContextHealthLevel;
  stepsCount: number;
  fileSizeKb: number;
  avgStepMs: number;
  label: string;
  recommendation: string;
}

export interface DailyTaskLogItem {
  id: string;
  timestamp: string;
  agentName: string;
  zone: ZoneId;
  title: string;
  actionSummary: string;
  durationMs: number;
  outcome: "done" | "working" | "error" | "canceled";
  workspaceLabel?: string | null;
}

export interface EmployeeOfMonthInfo {
  deskId: string;
  name: string;
  role: string;
  zone: ZoneId;
  tasksCompleted: number;
}

export interface PluginHealthStatus {
  version: string;
  hooksFileExists: boolean;
  lastHookEventAt: string | null;
  lastHookAgeSec: number | null;
  activeHookSessions: number;
  brainDirsConnected: number;
  transcriptsCount: number;
  sidecarsCount: number;
  customAgentsCount: number;
  sseSupported: boolean;
}

export interface OfficeStats {
  daysWithoutExplosion: number;
  bestDaysWithoutExplosion: number;
  lastExplosionDateBo: string | null;
  totalExplosions: number;
  odooTasksCount: number;
  ciscoTasksCount: number;
  creativeTasksCount: number;
  swarmsCompletedCount: number;
  subagentsSummonedCount: number;
  nightOwlCount: number;
  dundies: DundieTrophy[];
  weeklyByZone?: Record<ZoneId, number>;
  hourlyActivity?: number[];
  employeeOfTheMonth?: EmployeeOfMonthInfo | null;
}

export interface TurnPhaseItem {
  id: string;
  label: string;
  kind: "thinking" | "tool" | "subagent" | "reply" | "error" | "canceled";
  durationMs: number;
  startedAt: string;
}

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
  nextRunAt?: string | null;
  nextRunInLabel?: string;
  source?: "sidecar" | "schedule" | "local";
  prompt?: string;
}

export interface OfficeAgent {
  id: string;
  deskId: string;
  name: string;
  role: string;
  zone: ZoneId;
  status: AgentStatus;
  turnState?: TurnState;
  turnDeliveredFinalReply?: boolean;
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
  awaitingConfirmation?: boolean;
  thinkingSinceMs?: number | null;
  isSwarm?: boolean;
  workspaceLabel?: string | null;
  isStalled?: boolean;
  stalledSeconds?: number;
  contextLevel?: ContextHealthLevel;
  skills?: AgentSkillTag[];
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
  zoomed?: boolean;
  themeMode?: "auto" | "light" | "dark";
  officeSkin?: OfficeSkinId;
  weatherLocationMode?: "auto" | "bo" | "custom";
  weatherCustomCity?: string | null;
  weatherOverride?: "auto" | WeatherCondition;
  seasonalMode?: "auto" | SeasonalEventId | "preview_decorators";
  autoFollowCamera?: boolean;
  ecoMode?: boolean;
  desktopNotifications?: boolean;
  ambientSound?: boolean;
  officePet?: OfficePetKind;
  agentCustomizations?: Record<string, AgentCustomization>;
  userBirthdayMMDD?: string | null;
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
  dailyLog?: DailyTaskLogItem[];
  pluginHealth?: PluginHealthStatus;
  weather?: OfficeWeatherState;
  seasonal?: SeasonalState;
  stats?: OfficeStats;
}

export interface ConversationDetail {
  agent: OfficeAgent;
  transcriptPath: string | null;
  steps: AgentStepSummary[];
  definedSubagents: string[];
  invokedSubagents: SubagentRef[];
  turnTimeline?: TurnPhaseItem[];
  totalTurnDurationMs?: number;
  contextHealth?: ContextHealthInfo;
  skills?: AgentSkillTag[];
}
