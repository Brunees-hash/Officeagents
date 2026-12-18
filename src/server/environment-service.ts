import fs from "node:fs";
import path from "node:path";
import type {
  DailyTaskLogItem,
  DayPeriod,
  DundieTrophy,
  EmployeeOfMonthInfo,
  OfficeEvent,
  OfficePreferences,
  OfficeSnapshot,
  OfficeStats,
  OfficeWeatherState,
  SeasonalEventId,
  SeasonalPhase,
  SeasonalState,
  WeatherCondition,
  ZoneId,
} from "./types.js";

const BOLIVIA_OFFSET_MS = 4 * 3_600_000;
const WEATHER_REFRESH_INTERVAL_MS = 30 * 60_000;
const NETWORK_TIMEOUT_MS = 2_500;
const MAX_SEEN_TURN_KEYS = 200;
const MAX_PERSISTED_EVENTS = 20;
const MAX_PERSISTED_DAILY_LOG = 15;

const SANTA_CRUZ_GEO = {
  lat: -17.7833,
  lon: -63.1821,
  cityLabel: "Santa Cruz, BO",
} as const;

const SEASONAL_EVENT_NAMES: Record<SeasonalEventId, string> = {
  none: "Normal",
  ano_nuevo: "Año Nuevo",
  carnaval_bo: "Carnaval Cruceño",
  dia_trabajo: "Día del Trabajo",
  ano_nuevo_andino: "Año Nuevo Andino Amazónico Chaqueño",
  patria_bo_6ago: "Fiestas Patrias Bolivia",
  santa_cruz_24sep: "Efemérides de Santa Cruz · Estilo Camba",
  halloween: "Halloween",
  navidad: "Navidad",
};

interface GeoPoint {
  lat: number;
  lon: number;
  cityLabel: string;
  fetchedAt: string;
}

interface WeatherCacheDisk {
  ipGeo?: GeoPoint;
  customGeos?: Record<string, GeoPoint>;
  weatherByKey?: Record<string, { state: OfficeWeatherState; fetchedAtMs: number }>;
}

interface DeskPerfRecord {
  name: string;
  role: string;
  zone: ZoneId;
  count: number;
}

interface PersistedOfficeStats {
  firstSeenDateBo: string;
  lastExplosionDateBo: string | null;
  bestDaysWithoutExplosion: number;
  totalExplosions: number;
  principalTasksCount: number;
  odooTasksCount: number;
  ciscoTasksCount: number;
  creativeTasksCount: number;
  automationTasksCount: number;
  swarmsCompletedCount: number;
  subagentsSummonedCount: number;
  nightOwlCount: number;
  dundieUnlockedAt: Record<string, string>;
  seenTurnKeys: string[];
  dailyZoneCountsBo: Record<string, Partial<Record<ZoneId, number>>>;
  deskTaskCounts: Record<string, DeskPerfRecord>;
  hourlyCountsBo: number[];
}

interface PersistedActivityDisk {
  recentEvents: OfficeEvent[];
  dailyLog: DailyTaskLogItem[];
}

interface BoliviaClock {
  year: number;
  month: number;
  day: number;
  dow: number;
  hour: number;
  minute: number;
  boliviaTimeHHMM: string;
  dateStrBo: string;
  isBoliviaLunchHour: boolean;
  dayPeriod: DayPeriod;
  isCasualFriday: boolean;
}

const DUNDIE_DEFINITIONS: Array<{
  id: string;
  title: string;
  description: string;
  target: number;
  getProgress: (stats: PersistedOfficeStats) => number;
}> = [
  {
    id: "dundie-orchestrator",
    title: "Primer Subagente",
    description: "Invocaste o activaste tu primer subagente en la oficina.",
    target: 1,
    getProgress: (s) => s.subagentsSummonedCount,
  },
  {
    id: "dundie-odoo",
    title: "Maestro Contable Odoo",
    description: "Completaste 5 tareas en el Ala Odoo ERP.",
    target: 5,
    getProgress: (s) => s.odooTasksCount,
  },
  {
    id: "dundie-cisco",
    title: "Guardián Cisco IOS",
    description: "Completaste 5 tareas en el Ala Redes / Cisco.",
    target: 5,
    getProgress: (s) => s.ciscoTasksCount,
  },
  {
    id: "dundie-survivor",
    title: "Sobreviviente de Explosiones",
    description: "Sobreviviste a 3 explosiones de monitor por cancelación.",
    target: 3,
    getProgress: (s) => s.totalExplosions,
  },
  {
    id: "dundie-swarm",
    title: "Director de Enjambre",
    description: "Completaste una misión coordinada en modo Swarm.",
    target: 1,
    getProgress: (s) => s.swarmsCompletedCount,
  },
  {
    id: "dundie-nightowl",
    title: "Búho Nocturno",
    description: "Trabajaste con agentes en horario nocturno Bolivia (22:00–05:00).",
    target: 1,
    getProgress: (s) => s.nightOwlCount,
  },
];

function getBoliviaClock(now: Date): BoliviaClock {
  const boDate = new Date(now.getTime() - BOLIVIA_OFFSET_MS);
  const year = boDate.getUTCFullYear();
  const month = boDate.getUTCMonth() + 1;
  const day = boDate.getUTCDate();
  const dow = boDate.getUTCDay();
  const hour = boDate.getUTCHours();
  const minute = boDate.getUTCMinutes();
  const minutesOfDay = hour * 60 + minute;

  const boliviaTimeHHMM = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
  const dateStrBo = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const isBoliviaLunchHour = minutesOfDay >= 12 * 60 + 30 && minutesOfDay < 14 * 60;
  const dayPeriod: DayPeriod =
    minutesOfDay >= 6 * 60 && minutesOfDay < 12 * 60 + 30
      ? "morning"
      : minutesOfDay >= 12 * 60 + 30 && minutesOfDay < 19 * 60
        ? "afternoon"
        : "night";
  const isCasualFriday = dow === 5;

  return {
    year,
    month,
    day,
    dow,
    hour,
    minute,
    boliviaTimeHHMM,
    dateStrBo,
    isBoliviaLunchHour,
    dayPeriod,
    isCasualFriday,
  };
}

function diffCalendarDaysBo(fromDateStr: string, toDateStr: string): number {
  const parseUtcMidnight = (dateStr: string): number | null => {
    const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return null;
    return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  };
  const fromMs = parseUtcMidnight(fromDateStr);
  const toMs = parseUtcMidnight(toDateStr);
  if (fromMs === null || toMs === null) return 0;
  return Math.max(0, Math.round((toMs - fromMs) / 86_400_000));
}

function resolveCalendarEvent(month: number, day: number): { eventId: SeasonalEventId; phase: SeasonalPhase } {
  if (month === 12 && day >= 18 && day <= 19) return { eventId: "navidad", phase: "decorating" };
  if (month === 12 && day >= 20 && day <= 26) return { eventId: "navidad", phase: "decorated" };

  if (month === 12 && day >= 27 && day <= 28) return { eventId: "ano_nuevo", phase: "decorating" };
  if ((month === 12 && day >= 29 && day <= 31) || (month === 1 && day >= 1 && day <= 2)) {
    return { eventId: "ano_nuevo", phase: "decorated" };
  }

  if (month === 2 && day >= 10 && day <= 11) return { eventId: "carnaval_bo", phase: "decorating" };
  if (month === 2 && day >= 12 && day <= 19) return { eventId: "carnaval_bo", phase: "decorated" };

  if (month === 4 && day >= 24 && day <= 25) return { eventId: "dia_trabajo", phase: "decorating" };
  if ((month === 4 && day >= 26 && day <= 30) || (month === 5 && day === 1)) {
    return { eventId: "dia_trabajo", phase: "decorated" };
  }

  if (month === 6 && day >= 14 && day <= 15) return { eventId: "ano_nuevo_andino", phase: "decorating" };
  if (month === 6 && day >= 16 && day <= 22) return { eventId: "ano_nuevo_andino", phase: "decorated" };

  if (month === 7 && day >= 30 && day <= 31) return { eventId: "patria_bo_6ago", phase: "decorating" };
  if (month === 8 && day >= 1 && day <= 7) return { eventId: "patria_bo_6ago", phase: "decorated" };

  if (month === 9 && day >= 17 && day <= 18) return { eventId: "santa_cruz_24sep", phase: "decorating" };
  if (month === 9 && day >= 19 && day <= 25) return { eventId: "santa_cruz_24sep", phase: "decorated" };

  if (month === 10 && day >= 24 && day <= 25) return { eventId: "halloween", phase: "decorating" };
  if ((month === 10 && day >= 26 && day <= 31) || (month === 11 && day === 1)) {
    return { eventId: "halloween", phase: "decorated" };
  }

  return { eventId: "none", phase: "none" };
}

const OVERRIDE_DEFAULT_TEMPS: Partial<Record<WeatherCondition, number>> = {
  clear: 28,
  partly_cloudy: 26,
  cloudy: 23,
  windy: 17,
  drizzle: 21,
  rain: 19,
  storm: 17,
  hail: 14,
  fog: 15,
  snow: 1,
  rainbow: 24,
  heatwave: 40,
  apocalypse: 45,
  tornado: 16,
  meteor_shower: 18,
  ice_age: -8,
  eclipse: 20,
  snow_fog: 12,
};

export function mapWmoWeatherCode(
  code: number,
  opts?: {
    temperatureC?: number;
    windSpeedKmh?: number;
    isDay?: boolean;
    prevCondition?: WeatherCondition | null;
  },
): WeatherCondition {
  const temp = opts?.temperatureC;
  const wind = opts?.windSpeedKmh ?? 0;
  const isDay = opts?.isDay ?? true;

  // Extreme real-world thresholds
  if (wind >= 52) return "tornado";
  if (code === 96 || code === 99) return "hail";
  if (code === 95) return "storm";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    if ((typeof temp === "number" && temp <= 0) || wind >= 30) return "ice_age";
    return "snow";
  }
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return "rain";
  if (code >= 51 && code <= 57) return "drizzle";
  if (code === 45 || code === 48) return "fog";
  if (wind >= 28) return "windy";
  if (code === 3) return "cloudy";
  if (code === 2) return "partly_cloudy";
  if (code === 0 || code === 1) {
    if (typeof temp === "number" && temp >= 37 && isDay) return "heatwave";
    const wasWet =
      opts?.prevCondition === "rain" ||
      opts?.prevCondition === "storm" ||
      opts?.prevCondition === "drizzle" ||
      opts?.prevCondition === "hail";
    if (wasWet && isDay) return "rainbow";
    return "clear";
  }
  return "cloudy";
}

function createEmptyStats(): PersistedOfficeStats {
  return {
    firstSeenDateBo: "",
    lastExplosionDateBo: null,
    bestDaysWithoutExplosion: 0,
    totalExplosions: 0,
    principalTasksCount: 0,
    odooTasksCount: 0,
    ciscoTasksCount: 0,
    creativeTasksCount: 0,
    automationTasksCount: 0,
    swarmsCompletedCount: 0,
    subagentsSummonedCount: 0,
    nightOwlCount: 0,
    dundieUnlockedAt: {},
    seenTurnKeys: [],
    dailyZoneCountsBo: {},
    deskTaskCounts: {},
    hourlyCountsBo: Array.from({ length: 24 }, () => 0),
  };
}

export class EnvironmentService {
  private readonly dataDir: string;
  private readonly weatherCachePath: string;
  private readonly statsPath: string;
  private readonly historyPath: string;

  private weatherCache: WeatherCacheDisk = {};
  private weatherRefreshInFlight: Promise<void> | null = null;
  private lastWeatherAttemptMs = 0;
  private lastWeatherAttemptKey = "";

  private stats: PersistedOfficeStats = createEmptyStats();
  private activityHistory: PersistedActivityDisk = { recentEvents: [], dailyLog: [] };

  constructor(dataDir: string) {
    this.dataDir = dataDir;
    this.weatherCachePath = path.join(dataDir, "weather-cache.json");
    this.statsPath = path.join(dataDir, "office-stats.json");
    this.historyPath = path.join(dataDir, "recent-history.json");
    this.loadWeatherCache();
    this.loadStats();
    this.loadActivityHistory();
  }

  private isNetworkDisabled(): boolean {
    return process.env.AI_OFFICE_DISABLE_NET === "1" || process.env.NODE_ENV === "test";
  }

  private loadWeatherCache(): void {
    try {
      if (fs.existsSync(this.weatherCachePath)) {
        const raw = JSON.parse(fs.readFileSync(this.weatherCachePath, "utf8")) as WeatherCacheDisk;
        if (raw && typeof raw === "object") {
          this.weatherCache = raw;
        }
      }
    } catch {
      this.weatherCache = {};
    }
  }

  private saveWeatherCache(): void {
    try {
      fs.mkdirSync(this.dataDir, { recursive: true });
      fs.writeFileSync(this.weatherCachePath, JSON.stringify(this.weatherCache, null, 2), "utf8");
    } catch {
      // Non-fatal in read-only environments
    }
  }

  private loadActivityHistory(): void {
    try {
      if (fs.existsSync(this.historyPath)) {
        const raw = JSON.parse(fs.readFileSync(this.historyPath, "utf8")) as Partial<PersistedActivityDisk>;
        if (raw && typeof raw === "object") {
          this.activityHistory = {
            recentEvents: Array.isArray(raw.recentEvents) ? raw.recentEvents.slice(0, MAX_PERSISTED_EVENTS) : [],
            dailyLog: Array.isArray(raw.dailyLog) ? raw.dailyLog.slice(0, MAX_PERSISTED_DAILY_LOG) : [],
          };
        }
      }
    } catch {
      this.activityHistory = { recentEvents: [], dailyLog: [] };
    }
  }

  private saveActivityHistory(): void {
    try {
      fs.mkdirSync(this.dataDir, { recursive: true });
      fs.writeFileSync(this.historyPath, JSON.stringify(this.activityHistory, null, 2), "utf8");
    } catch {
      // Non-fatal in read-only environments
    }
  }

  private loadStats(): void {
    try {
      if (fs.existsSync(this.statsPath)) {
        const raw = JSON.parse(fs.readFileSync(this.statsPath, "utf8")) as Partial<PersistedOfficeStats>;
        if (raw && typeof raw === "object") {
          this.stats = {
            firstSeenDateBo: typeof raw.firstSeenDateBo === "string" ? raw.firstSeenDateBo : "",
            lastExplosionDateBo: typeof raw.lastExplosionDateBo === "string" ? raw.lastExplosionDateBo : null,
            bestDaysWithoutExplosion:
              typeof raw.bestDaysWithoutExplosion === "number" && Number.isFinite(raw.bestDaysWithoutExplosion)
                ? Math.max(0, raw.bestDaysWithoutExplosion)
                : 0,
            totalExplosions:
              typeof raw.totalExplosions === "number" && Number.isFinite(raw.totalExplosions)
                ? Math.max(0, raw.totalExplosions)
                : 0,
            principalTasksCount:
              typeof raw.principalTasksCount === "number" && Number.isFinite(raw.principalTasksCount)
                ? Math.max(0, raw.principalTasksCount)
                : 0,
            odooTasksCount:
              typeof raw.odooTasksCount === "number" && Number.isFinite(raw.odooTasksCount)
                ? Math.max(0, raw.odooTasksCount)
                : 0,
            ciscoTasksCount:
              typeof raw.ciscoTasksCount === "number" && Number.isFinite(raw.ciscoTasksCount)
                ? Math.max(0, raw.ciscoTasksCount)
                : 0,
            creativeTasksCount:
              typeof raw.creativeTasksCount === "number" && Number.isFinite(raw.creativeTasksCount)
                ? Math.max(0, raw.creativeTasksCount)
                : 0,
            automationTasksCount:
              typeof raw.automationTasksCount === "number" && Number.isFinite(raw.automationTasksCount)
                ? Math.max(0, raw.automationTasksCount)
                : 0,
            swarmsCompletedCount:
              typeof raw.swarmsCompletedCount === "number" && Number.isFinite(raw.swarmsCompletedCount)
                ? Math.max(0, raw.swarmsCompletedCount)
                : 0,
            subagentsSummonedCount:
              typeof raw.subagentsSummonedCount === "number" && Number.isFinite(raw.subagentsSummonedCount)
                ? Math.max(0, raw.subagentsSummonedCount)
                : 0,
            nightOwlCount:
              typeof raw.nightOwlCount === "number" && Number.isFinite(raw.nightOwlCount)
                ? Math.max(0, raw.nightOwlCount)
                : 0,
            dundieUnlockedAt:
              raw.dundieUnlockedAt && typeof raw.dundieUnlockedAt === "object" ? { ...raw.dundieUnlockedAt } : {},
            seenTurnKeys: Array.isArray(raw.seenTurnKeys)
              ? raw.seenTurnKeys.filter((k): k is string => typeof k === "string").slice(-MAX_SEEN_TURN_KEYS)
              : [],
            dailyZoneCountsBo:
              raw.dailyZoneCountsBo && typeof raw.dailyZoneCountsBo === "object" ? { ...raw.dailyZoneCountsBo } : {},
            deskTaskCounts:
              raw.deskTaskCounts && typeof raw.deskTaskCounts === "object" ? { ...raw.deskTaskCounts } : {},
            hourlyCountsBo:
              Array.isArray(raw.hourlyCountsBo) && raw.hourlyCountsBo.length === 24
                ? raw.hourlyCountsBo.map((v) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, v) : 0))
                : Array.from({ length: 24 }, () => 0),
          };
        }
      }
    } catch {
      this.stats = createEmptyStats();
    }
  }

  private saveStats(): void {
    try {
      fs.mkdirSync(this.dataDir, { recursive: true });
      fs.writeFileSync(this.statsPath, JSON.stringify(this.stats, null, 2), "utf8");
    } catch {
      // Non-fatal in read-only environments
    }
  }

  private ensureStatsInitialized(now: Date): boolean {
    if (!this.stats.firstSeenDateBo) {
      this.stats.firstSeenDateBo = getBoliviaClock(now).dateStrBo;
      return true;
    }
    return false;
  }

  private evaluateDundies(now: Date): boolean {
    let changed = false;
    const nowIso = now.toISOString();
    for (const def of DUNDIE_DEFINITIONS) {
      const progress = def.getProgress(this.stats);
      if (progress >= def.target && !this.stats.dundieUnlockedAt[def.id]) {
        this.stats.dundieUnlockedAt[def.id] = nowIso;
        changed = true;
      }
    }
    return changed;
  }

  private computeWeeklyByZone(todayBo: string): Record<ZoneId, number> {
    const totals: Record<ZoneId, number> = {
      principal: 0,
      odoo: 0,
      cisco: 0,
      creativo: 0,
      automatizaciones: 0,
    };
    const dayKeys = Object.keys(this.stats.dailyZoneCountsBo || {});
    for (const dayKey of dayKeys) {
      const ageDays = diffCalendarDaysBo(dayKey, todayBo);
      if (ageDays > 6) continue;
      const bucket = this.stats.dailyZoneCountsBo[dayKey];
      if (!bucket) continue;
      totals.principal += bucket.principal ?? 0;
      totals.odoo += bucket.odoo ?? 0;
      totals.cisco += bucket.cisco ?? 0;
      totals.creativo += bucket.creativo ?? 0;
      totals.automatizaciones += bucket.automatizaciones ?? 0;
    }

    const sumWeekly =
      totals.principal + totals.odoo + totals.cisco + totals.creativo + totals.automatizaciones;
    if (sumWeekly === 0) {
      totals.principal = this.stats.principalTasksCount;
      totals.odoo = this.stats.odooTasksCount;
      totals.cisco = this.stats.ciscoTasksCount;
      totals.creativo = this.stats.creativeTasksCount;
      totals.automatizaciones = this.stats.automationTasksCount;
    }
    return totals;
  }

  private pickEmployeeOfMonth(): EmployeeOfMonthInfo | null {
    const entries = Object.entries(this.stats.deskTaskCounts || {});
    let bestDeskId = "";
    let bestRec: DeskPerfRecord | null = null;
    for (const [deskId, rec] of entries) {
      if (!rec || rec.count <= 0) continue;
      if (!bestRec || rec.count > bestRec.count) {
        bestDeskId = deskId;
        bestRec = rec;
      }
    }
    if (!bestRec) {
      return {
        deskId: "desk-principal-boss",
        name: "Antigravity",
        role: "Orquestador Principal",
        zone: "principal",
        tasksCompleted: 0,
      };
    }
    return {
      deskId: bestDeskId,
      name: bestRec.name,
      role: bestRec.role,
      zone: bestRec.zone,
      tasksCompleted: bestRec.count,
    };
  }

  private buildOfficeStats(now: Date): OfficeStats {
    const todayBo = getBoliviaClock(now).dateStrBo;
    const anchor = this.stats.lastExplosionDateBo ?? (this.stats.firstSeenDateBo || todayBo);
    const daysWithoutExplosion = diffCalendarDaysBo(anchor, todayBo);
    const bestDaysWithoutExplosion = Math.max(this.stats.bestDaysWithoutExplosion, daysWithoutExplosion);

    const dundies: DundieTrophy[] = DUNDIE_DEFINITIONS.map((def) => {
      const progress = def.getProgress(this.stats);
      const unlockedAt = this.stats.dundieUnlockedAt[def.id] ?? null;
      const unlocked = Boolean(unlockedAt) || progress >= def.target;
      return {
        id: def.id,
        title: def.title,
        description: def.description,
        unlocked,
        unlockedAt,
        progress,
        target: def.target,
      };
    });

    return {
      daysWithoutExplosion,
      bestDaysWithoutExplosion,
      lastExplosionDateBo: this.stats.lastExplosionDateBo,
      totalExplosions: this.stats.totalExplosions,
      odooTasksCount: this.stats.odooTasksCount,
      ciscoTasksCount: this.stats.ciscoTasksCount,
      creativeTasksCount: this.stats.creativeTasksCount,
      swarmsCompletedCount: this.stats.swarmsCompletedCount,
      subagentsSummonedCount: this.stats.subagentsSummonedCount,
      nightOwlCount: this.stats.nightOwlCount,
      dundies,
      weeklyByZone: this.computeWeeklyByZone(todayBo),
      hourlyActivity: [...this.stats.hourlyCountsBo],
      employeeOfTheMonth: this.pickEmployeeOfMonth(),
    };
  }

  public getSeasonalState(preferences?: OfficePreferences, now = new Date()): SeasonalState {
    const clock = getBoliviaClock(now);
    const mode = preferences?.seasonalMode ?? "auto";

    let eventId: SeasonalEventId = "none";
    let phase: SeasonalPhase = "none";

    if (mode === "none") {
      eventId = "none";
      phase = "none";
    } else if (mode === "preview_decorators") {
      eventId = clock.month === 12 ? "navidad" : "santa_cruz_24sep";
      phase = "decorating";
    } else if (mode !== "auto" && mode in SEASONAL_EVENT_NAMES) {
      eventId = mode;
      phase = "decorated";
    } else {
      const resolved = resolveCalendarEvent(clock.month, clock.day);
      eventId = resolved.eventId;
      phase = resolved.phase;
    }

    return {
      eventId,
      eventName: SEASONAL_EVENT_NAMES[eventId] ?? "Normal",
      phase,
      isCasualFriday: clock.isCasualFriday,
      isBoliviaLunchHour: clock.isBoliviaLunchHour,
      boliviaTimeHHMM: clock.boliviaTimeHHMM,
      dayPeriod: clock.dayPeriod,
    };
  }

  public getWeatherState(preferences?: OfficePreferences, now = new Date()): OfficeWeatherState {
    const clock = getBoliviaClock(now);
    const fallback: OfficeWeatherState = {
      condition: "clear",
      temperatureC: 28,
      cityLabel: SANTA_CRUZ_GEO.cityLabel,
      isDay: clock.dayPeriod !== "night",
      updatedAt: now.toISOString(),
      source: "fallback-bo",
    };

    const rawMode = preferences?.weatherLocationMode ?? "auto";
    const customCity = (preferences?.weatherCustomCity ?? "").trim();
    const effectiveMode = rawMode === "custom" && !customCity ? "bo" : rawMode;
    const requestKey = effectiveMode === "custom" ? `custom:${customCity.toLowerCase()}` : effectiveMode;

    const cachedEntry = this.weatherCache.weatherByKey?.[requestKey];
    const nowMs = now.getTime();
    const cacheAgeMs = cachedEntry ? nowMs - cachedEntry.fetchedAtMs : Infinity;

    if (
      !this.isNetworkDisabled() &&
      !this.weatherRefreshInFlight &&
      cacheAgeMs >= WEATHER_REFRESH_INTERVAL_MS &&
      (requestKey !== this.lastWeatherAttemptKey || nowMs - this.lastWeatherAttemptMs >= WEATHER_REFRESH_INTERVAL_MS)
    ) {
      this.lastWeatherAttemptMs = nowMs;
      this.lastWeatherAttemptKey = requestKey;
      this.weatherRefreshInFlight = this.refreshWeatherAsync(effectiveMode, customCity, requestKey, clock.dayPeriod).finally(
        () => {
          this.weatherRefreshInFlight = null;
        },
      );
    }

    const baseWeather = cachedEntry ? { ...cachedEntry.state } : fallback;
    const override = preferences?.weatherOverride;
    if (override && override !== "auto") {
      return {
        ...baseWeather,
        condition: override,
        temperatureC: OVERRIDE_DEFAULT_TEMPS[override] ?? baseWeather.temperatureC,
        source: "override",
      };
    }
    return baseWeather;
  }

  private async refreshWeatherAsync(
    mode: "auto" | "bo" | "custom",
    customCity: string,
    requestKey: string,
    dayPeriod: DayPeriod,
  ): Promise<void> {
    try {
      let lat: number = SANTA_CRUZ_GEO.lat;
      let lon: number = SANTA_CRUZ_GEO.lon;
      let cityLabel: string = SANTA_CRUZ_GEO.cityLabel;
      let cacheDirty = false;

      if (mode === "auto") {
        if (this.weatherCache.ipGeo) {
          lat = this.weatherCache.ipGeo.lat;
          lon = this.weatherCache.ipGeo.lon;
          cityLabel = this.weatherCache.ipGeo.cityLabel;
        } else {
          try {
            const res = await fetch("https://ipwho.is/", { signal: AbortSignal.timeout(NETWORK_TIMEOUT_MS) });
            if (res.ok) {
              const data = (await res.json()) as {
                success?: boolean;
                latitude?: unknown;
                longitude?: unknown;
                city?: unknown;
                country_code?: unknown;
              };
              if (
                data &&
                data.success !== false &&
                typeof data.latitude === "number" &&
                Number.isFinite(data.latitude) &&
                typeof data.longitude === "number" &&
                Number.isFinite(data.longitude)
              ) {
                const city = typeof data.city === "string" ? data.city.trim() : "";
                const cc = typeof data.country_code === "string" ? data.country_code.trim() : "";
                cityLabel = city && cc ? `${city}, ${cc}` : city || SANTA_CRUZ_GEO.cityLabel;
                lat = data.latitude;
                lon = data.longitude;
                this.weatherCache.ipGeo = {
                  lat,
                  lon,
                  cityLabel,
                  fetchedAt: new Date().toISOString(),
                };
                cacheDirty = true;
              }
            }
          } catch {
            // Fall back silently to Santa Cruz, BO
          }
        }
      } else if (mode === "custom" && customCity) {
        const cityKey = customCity.toLowerCase();
        const existingGeo = this.weatherCache.customGeos?.[cityKey];
        if (existingGeo) {
          lat = existingGeo.lat;
          lon = existingGeo.lon;
          cityLabel = existingGeo.cityLabel;
        } else {
          try {
            const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(customCity)}&count=1&language=es&format=json`;
            const res = await fetch(url, { signal: AbortSignal.timeout(NETWORK_TIMEOUT_MS) });
            if (res.ok) {
              const data = (await res.json()) as {
                results?: Array<{
                  name?: unknown;
                  country_code?: unknown;
                  latitude?: unknown;
                  longitude?: unknown;
                }>;
              };
              const first = data?.results?.[0];
              if (
                first &&
                typeof first.latitude === "number" &&
                Number.isFinite(first.latitude) &&
                typeof first.longitude === "number" &&
                Number.isFinite(first.longitude)
              ) {
                const name = typeof first.name === "string" ? first.name.trim() : customCity;
                const cc = typeof first.country_code === "string" ? first.country_code.trim() : "";
                cityLabel = cc ? `${name}, ${cc}` : name;
                lat = first.latitude;
                lon = first.longitude;
                this.weatherCache.customGeos = {
                  ...(this.weatherCache.customGeos ?? {}),
                  [cityKey]: {
                    lat,
                    lon,
                    cityLabel,
                    fetchedAt: new Date().toISOString(),
                  },
                };
                cacheDirty = true;
              }
            }
          } catch {
            // Fall back silently to Santa Cruz, BO
          }
        }
      }

      const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,wind_speed_10m,is_day`;
      const weatherRes = await fetch(forecastUrl, { signal: AbortSignal.timeout(NETWORK_TIMEOUT_MS) });
      if (!weatherRes.ok) {
        if (cacheDirty) this.saveWeatherCache();
        return;
      }

      const forecastData = (await weatherRes.json()) as {
        current?: {
          temperature_2m?: unknown;
          weather_code?: unknown;
          wind_speed_10m?: unknown;
          is_day?: unknown;
        };
      };
      const current = forecastData?.current;
      if (!current || typeof current !== "object") {
        if (cacheDirty) this.saveWeatherCache();
        return;
      }

      const temperatureC =
        typeof current.temperature_2m === "number" && Number.isFinite(current.temperature_2m)
          ? Math.round(current.temperature_2m)
          : 28;
      const weatherCode =
        typeof current.weather_code === "number" && Number.isFinite(current.weather_code) ? current.weather_code : 0;
      const windSpeedKmh =
        typeof current.wind_speed_10m === "number" && Number.isFinite(current.wind_speed_10m)
          ? Math.round(current.wind_speed_10m)
          : 0;
      const isDay =
        typeof current.is_day === "number" ? current.is_day === 1 : dayPeriod !== "night";
      const prevCondition = this.weatherCache.weatherByKey?.[requestKey]?.state?.condition ?? null;

      const nextState: OfficeWeatherState = {
        condition: mapWmoWeatherCode(weatherCode, {
          temperatureC,
          windSpeedKmh,
          isDay,
          prevCondition,
        }),
        temperatureC,
        windSpeedKmh,
        cityLabel,
        isDay,
        updatedAt: new Date().toISOString(),
        source: "open-meteo",
      };

      this.weatherCache.weatherByKey = {
        ...(this.weatherCache.weatherByKey ?? {}),
        [requestKey]: {
          state: nextState,
          fetchedAtMs: Date.now(),
        },
      };
      this.saveWeatherCache();
    } catch {
      // Non-fatal offline/network error
    }
  }

  public recordExplosion(now = new Date()): OfficeStats {
    this.ensureStatsInitialized(now);
    const todayBo = getBoliviaClock(now).dateStrBo;
    const prevAnchor = this.stats.lastExplosionDateBo ?? this.stats.firstSeenDateBo;
    const prevStreak = diffCalendarDaysBo(prevAnchor, todayBo);
    if (prevStreak > this.stats.bestDaysWithoutExplosion) {
      this.stats.bestDaysWithoutExplosion = prevStreak;
    }
    this.stats.lastExplosionDateBo = todayBo;
    this.stats.totalExplosions += 1;
    this.evaluateDundies(now);
    this.saveStats();
    return this.buildOfficeStats(now);
  }

  public syncSnapshotStats(snapshot: OfficeSnapshot, now = new Date()): OfficeStats {
    let dirty = this.ensureStatsInitialized(now);
    const clock = getBoliviaClock(now);
    const todayBo = clock.dateStrBo;
    const isNightBo = clock.hour >= 22 || clock.hour <= 4;

    if (snapshot.dataMode === "live") {
      const seenSet = new Set(this.stats.seenTurnKeys);
      for (const agent of snapshot.agents) {
        if (agent.sourceApp === "demo") continue;
        if (!agent.conversationId && agent.stepsCount <= 0) continue;

        const turnKey = `${agent.conversationId || agent.id}:${agent.stepsCount}:${agent.status}`;
        if (seenSet.has(turnKey)) continue;

        seenSet.add(turnKey);
        this.stats.seenTurnKeys.push(turnKey);
        if (this.stats.seenTurnKeys.length > MAX_SEEN_TURN_KEYS) {
          this.stats.seenTurnKeys = this.stats.seenTurnKeys.slice(-MAX_SEEN_TURN_KEYS);
        }
        dirty = true;

        if (agent.status === "canceled") {
          const prevAnchor = this.stats.lastExplosionDateBo ?? this.stats.firstSeenDateBo;
          const prevStreak = diffCalendarDaysBo(prevAnchor, todayBo);
          if (prevStreak > this.stats.bestDaysWithoutExplosion) {
            this.stats.bestDaysWithoutExplosion = prevStreak;
          }
          this.stats.lastExplosionDateBo = todayBo;
          this.stats.totalExplosions += 1;
        } else if (agent.status === "working" || agent.status === "idle") {
          if (agent.zone === "principal") {
            this.stats.principalTasksCount += 1;
          } else if (agent.zone === "odoo") {
            this.stats.odooTasksCount += 1;
          } else if (agent.zone === "cisco") {
            this.stats.ciscoTasksCount += 1;
          } else if (agent.zone === "creativo") {
            this.stats.creativeTasksCount += 1;
          } else if (agent.zone === "automatizaciones") {
            this.stats.automationTasksCount += 1;
          }

          if (!this.stats.dailyZoneCountsBo[todayBo]) {
            this.stats.dailyZoneCountsBo[todayBo] = {};
          }
          const dayBucket = this.stats.dailyZoneCountsBo[todayBo];
          dayBucket[agent.zone] = (dayBucket[agent.zone] ?? 0) + 1;
          if (clock.hour >= 0 && clock.hour < 24) {
            this.stats.hourlyCountsBo[clock.hour] = (this.stats.hourlyCountsBo[clock.hour] ?? 0) + 1;
          }

          // Prune daily buckets older than 14 days
          for (const k of Object.keys(this.stats.dailyZoneCountsBo)) {
            if (diffCalendarDaysBo(k, todayBo) > 14) {
              delete this.stats.dailyZoneCountsBo[k];
            }
          }

          if (agent.zone !== "automatizaciones" && !agent.isTemporary) {
            const normDeskId = agent.deskId.replace(/-clone-\d+.*$/, "");
            const existingPerf = this.stats.deskTaskCounts[normDeskId];
            this.stats.deskTaskCounts[normDeskId] = {
              name: agent.name.replace(/\s+#\d+$/, ""),
              role: agent.role.replace(/^Refuerzo Chat #\d+\s+·\s+/, ""),
              zone: agent.zone,
              count: (existingPerf?.count ?? 0) + 1,
            };
          }

          if (agent.isSwarm) {
            this.stats.swarmsCompletedCount += 1;
          }
          if (agent.isSubagent || agent.subagentsCount > 0) {
            this.stats.subagentsSummonedCount += 1;
          }
          if (isNightBo) {
            this.stats.nightOwlCount += 1;
          }
        }
      }
    }

    const anchor = this.stats.lastExplosionDateBo ?? this.stats.firstSeenDateBo;
    const currentStreak = diffCalendarDaysBo(anchor, todayBo);
    if (currentStreak > this.stats.bestDaysWithoutExplosion) {
      this.stats.bestDaysWithoutExplosion = currentStreak;
      dirty = true;
    }

    if (this.evaluateDundies(now)) {
      dirty = true;
    }

    if (dirty) {
      this.saveStats();
    }

    return this.buildOfficeStats(now);
  }

  public mergeAndPersistActivity(
    liveEvents: OfficeEvent[],
    liveDailyLog: DailyTaskLogItem[],
  ): { recentEvents: OfficeEvent[]; dailyLog: DailyTaskLogItem[] } {
    const prevSerialized = JSON.stringify(this.activityHistory);

    const evMap = new Map<string, OfficeEvent>();
    for (const ev of this.activityHistory.recentEvents) {
      evMap.set(ev.id, ev);
    }
    for (const ev of liveEvents) {
      evMap.set(ev.id, ev);
    }
    const mergedEvents = Array.from(evMap.values())
      .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
      .slice(0, MAX_PERSISTED_EVENTS);

    const logMap = new Map<string, DailyTaskLogItem>();
    for (const item of this.activityHistory.dailyLog) {
      logMap.set(item.id, item);
    }
    for (const item of liveDailyLog) {
      logMap.set(item.id, item);
    }
    const mergedLog = Array.from(logMap.values())
      .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
      .slice(0, MAX_PERSISTED_DAILY_LOG);

    this.activityHistory = {
      recentEvents: mergedEvents,
      dailyLog: mergedLog,
    };

    if (JSON.stringify(this.activityHistory) !== prevSerialized) {
      this.saveActivityHistory();
    }

    return {
      recentEvents: [...this.activityHistory.recentEvents],
      dailyLog: [...this.activityHistory.dailyLog],
    };
  }
}
