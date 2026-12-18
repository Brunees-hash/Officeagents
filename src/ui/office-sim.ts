import type {
  AgentCustomization,
  AgentStatus,
  DayPeriod,
  EmployeeOfMonthInfo,
  OfficeAgent,
  OfficePetKind,
  OfficeSkinId,
  OfficeSnapshot,
  SeasonalEventId,
  SeasonalPhase,
  TurnState,
  WeatherCondition,
  ZoneId,
} from "../server/types.js";
import {
  ANNEX_SLOTS,
  buildWalkGrid,
  CLICKABLE_PROP_RECTS,
  createStaticOfficeCanvas,
  DESK_STATIONS,
  drawDundieShelfOverlay,
  drawDynamicAutomationStation,
  drawExplosionStreakSign,
  drawOfficeV15Props,
  drawSeasonalDecorations,
  drawWindowWeatherAndLighting,
  drawWingDynamicProps,
  findGridPath,
  OFFICE_POIS,
  PARKING_W,
  renderParkingLot,
  renderParkingLotWeatherOverlay,
  TILE_SIZE,
  WORLD_H,
  WORLD_W,
  type AnnexSlot,
  type ClickablePropId,
  type ClickablePropRect,
  type Facing,
  type GridPoint,
} from "./pixel-map.js";
import {
  drawEmptyPushedBackChair,
  drawPixelCharacter,
  drawPixelOfficePet,
  drawPixelReactionAndTag,
  drawPixelRoomba,
  drawThinkingGearsOrBulb,
  getAuditorNpcAppearance,
  getDecoratorNpcAppearance,
  getPixelAppearance,
  type CharacterEffects,
  type HeldItem,
  type PixelAppearance,
  type SpritePose,
} from "./pixel-sprites.js";

export interface PixelOfficeSimulationOptions {
  isDark: boolean;
  skin?: OfficeSkinId;
  onSelectAgent: (agentId: string) => void;
  onContextMenuAgent?: (agentId: string, clientX: number, clientY: number) => void;
  onClickProp?: (propId: ClickablePropId) => void;
  onSoundEvent?: (kind: "explosion" | "alert" | "complete" | "fire_drill") => void;
  onCameraFocus?: (worldX: number, worldY: number, reason: string) => void;
}

type ActorRoutine =
  | "at_desk_working"
  | "walking_to_briefing"
  | "walking_to_desk_task"
  | "walking_work_errand"
  | "at_work_errand"
  | "walking_deliver_report"
  | "walking_to_coffee"
  | "brewing_coffee"
  | "walking_to_lounge"
  | "at_lounge"
  | "at_desk_idle"
  | "conference_meeting"
  | "error_panic"
  | "cancel_shocked"
  | "walking_to_lunch_door"
  | "waiting_at_lunch_door"
  | "walking_extinguisher"
  | "spraying_extinguisher"
  | "walking_to_saltenas"
  | "eating_saltena"
  | "walking_to_breaker"
  | "fixing_breaker"
  | "walking_to_xerox"
  | "fixing_xerox"
  | "playing_ping_pong"
  | "walking_to_tech_room"
  | "inside_tech_room"
  | "walking_pickup_hardware"
  | "carrying_hardware_wing"
  | "exiting_door";

interface RescueTarget {
  deskId: string;
  monitorPx: { x: number; y: number };
  targetTile: GridPoint;
  spraying: boolean;
  sprayTimer: number;
}

interface SimActor {
  id: string;
  deskId: string;
  agent: OfficeAgent;
  appearance: PixelAppearance;
  assignedSeat: GridPoint;
  x: number;
  y: number;
  tx: number;
  ty: number;
  facing: Facing;
  targetFacing: Facing;
  path: GridPoint[];
  speedPx: number;
  routine: ActorRoutine;
  routineTimer: number;
  heldItem: HeldItem;
  reaction: string | null;
  reactionTimer: number;
  idleConfirmTimer: number; // Hysteresis: must stay idle continuously before leaving desk for coffee!
  exiting: boolean;
  exitFade: number; // 1 -> 0 once arrived at mainEntranceDoor
  annexSlotIndex: number | null;
  overrideStatus: AgentStatus | null;
  overrideAction: string | null;
  overrideTimer: number;
  lastServerStatus: AgentStatus;
  lastServerAction: string;
  lastTurnState: TurnState | undefined;
  lastCancelStamp: string;
  errandStep: number;
  coffeeSlotIndex: number | null;
  onLunchOutside: boolean;
  walkingToLunchDoor: boolean;
  lunchCohort: number;
  lunchCooldownTimer: number;
  workingStartedAtMs: number | null;
  wasSwarmTurn: boolean;
  bulbFlashTimer: number;
  celebrateTimer: number;
  rescueTarget: RescueTarget | null;
  yieldTimer: number;
  rerouteCooldown: number;
  consecutiveTasks: number;
  priorityReactionTimer: number;
  sootTimer: number;
  shockedGazeTimer: number;
  stretchTimer: number;
  stretchCooldown: number;
  sipTimer: number;
  sipCooldown: number;
  sleepyTimer: number;
  watchCheckTimer: number;
  sweatDemoTimer: number;
  highFiveTimer: number;
  waveTimer: number;
  waveCooldown: number;
  petAnimalTimer: number;
  petCooldown: number;
  stampTimer: number;
  creativeModeTimer: number;
  creativeVideoMode: boolean;
  rackInspectTimer: number;
  annexWakeSparkTimer: number;
  turboTimer: number;
  chairSpinTimer: number;
  chairSpinCooldown: number;
  phoneCallTimer: number;
  paceThinkTimer: number;
  whiteboardTimer: number;
  weatherReactTimer: number;
  weatherReactKind: "fan" | "shiver" | "sunglasses" | "duck" | "this_is_fine" | null;
}

interface OfficePetEntity {
  x: number;
  y: number;
  tx: number;
  ty: number;
  facing: Facing;
  path: GridPoint[];
  sleeping: boolean;
  startledTimer: number;
  roamTimer: number;
  reaction: string | null;
  reactionTimer: number;
}

interface CourierNpc {
  x: number;
  y: number;
  tx: number;
  ty: number;
  facing: Facing;
  path: GridPoint[];
  kind: "saltenas" | "pizza" | "hardware";
  phase: "arriving_outside" | "arriving" | "waiting" | "leaving" | "leaving_outside";
  waitTimer: number;
  reaction: string | null;
  reactionTimer: number;
  appearance: PixelAppearance;
}

interface AuditorNpc {
  x: number;
  y: number;
  tx: number;
  ty: number;
  facing: Facing;
  path: GridPoint[];
  stage: "arriving_outside" | "touring" | "inspecting" | "leaving" | "leaving_outside";
  stopIndex: number;
  inspectTimer: number;
  verdict: "clean" | "panic";
  appearance: PixelAppearance;
}

interface RoombaEntity {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  petRiding: boolean;
  petRideTimer: number;
  petRideCooldown: number;
  demoTimer: number;
}

interface DecoratorNpc {
  id: number;
  x: number;
  y: number;
  tx: number;
  ty: number;
  facing: Facing;
  path: GridPoint[];
  routineTimer: number;
  reaction: string | null;
  reactionTimer: number;
  targetIdx: number;
  exiting: boolean;
  appearance: PixelAppearance;
}

interface TempRescuer {
  id: string;
  deskId: string;
  monitorPx: { x: number; y: number };
  x: number;
  y: number;
  tx: number;
  ty: number;
  facing: Facing;
  path: GridPoint[];
  spraying: boolean;
  sprayTimer: number;
  exiting: boolean;
  reaction: string | null;
  reactionTimer: number;
  appearance: PixelAppearance;
}

interface PropReactionBubble {
  x: number;
  y: number;
  text: string;
  timer: number;
}

interface FloatingParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity?: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface DeskExplosion {
  deskId: string;
  monitorPx: { x: number; y: number };
  seatTile: GridPoint;
  elapsed: number;
  duration: number;
  extinguisherDispatched: boolean;
}

const COFFEE_QUEUE_SLOTS: GridPoint[] = [
  { tx: 33, ty: 4, facing: "up" },
  { tx: 32, ty: 4, facing: "up" },
  { tx: 34, ty: 4, facing: "up" },
  { tx: 31, ty: 5, facing: "up" },
];

const IDLE_DESTINATIONS: Array<{ poi: keyof typeof OFFICE_POIS; reaction: string; item: HeldItem }> = [
  { poi: "waterCoolerLeft", reaction: "💬 ¿Viste el deploy?", item: "coffee" },
  { poi: "waterCoolerRight", reaction: "😄 Todo en verde", item: "coffee" },
  { poi: "breakTableA", reaction: "☕ Qué buen café", item: "coffee" },
  { poi: "breakTableB", reaction: "🍩 Descanso corto", item: "coffee" },
  { poi: "vendingSnack", reaction: "🥨 Buscando snack", item: "none" },
  { poi: "vendingSoda", reaction: "🥤 Refresco frío", item: "none" },
  { poi: "receptionFront", reaction: "👋 Hola recepción", item: "coffee" },
  { poi: "confTop2", reaction: "📺 Mirando el logo DVD", item: "coffee" },
];

const CONF_SEATS: Array<keyof typeof OFFICE_POIS> = [
  "confHead",
  "confTop1",
  "confBot1",
  "confTop2",
  "confBot2",
  "confTop3",
  "confBot3",
];

const CONF_OVERFLOW_POOL: GridPoint[] = [
  OFFICE_POIS.confTop1,
  OFFICE_POIS.confBot1,
  OFFICE_POIS.confTop2,
  OFFICE_POIS.confBot2,
  OFFICE_POIS.confTop3,
  OFFICE_POIS.confBot3,
  OFFICE_POIS.confHead,
];

const LOUNGE_OVERFLOW_POOL: GridPoint[] = [
  OFFICE_POIS.sofa,
  OFFICE_POIS.breakTableA,
  OFFICE_POIS.breakTableB,
  OFFICE_POIS.breakTableC,
  OFFICE_POIS.receptionFront,
  OFFICE_POIS.hallwayChatA,
  OFFICE_POIS.hallwayChatB,
];

const DECORATOR_SPOTS: GridPoint[] = [
  { tx: 3, ty: 16, facing: "up" },
  { tx: 4, ty: 10, facing: "up" },
  { tx: 11, ty: 10, facing: "up" },
  { tx: 17, ty: 4, facing: "down" },
  { tx: 29, ty: 10, facing: "up" },
  { tx: 32, ty: 4, facing: "up" },
  { tx: 6, ty: 15, facing: "up" },
  { tx: 5, ty: 19, facing: "up" },
];

// Hysteresis window (seconds) before a finished agent gets up to grab coffee
const IDLE_COFFEE_HYSTERESIS_SEC = 7.0;

function tileCenterPx(tx: number, ty: number): { x: number; y: number } {
  return {
    x: tx * TILE_SIZE + TILE_SIZE / 2,
    y: ty * TILE_SIZE + TILE_SIZE - 2,
  };
}

function seatKey(pt: { tx: number; ty: number }): string {
  return `${pt.tx},${pt.ty}`;
}

export class PixelOfficeSimulation {
  private static readonly MAX_PARTICLES = 120;

  public readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly walkGrid: boolean[][];
  private bgCanvas: HTMLCanvasElement;
  private isDark = false;
  private skin: OfficeSkinId = "scranton";

  private readonly actors = new Map<string, SimActor>();
  private readonly deskExplosions = new Map<string, DeskExplosion>();
  private particles: FloatingParticle[] = [];
  private decoratorNpcs: DecoratorNpc[] = [];
  private tempRescuers: TempRescuer[] = [];
  private propReactions: PropReactionBubble[] = [];

  private selectedAgentId: string | null = null;
  private hoveredAgentId: string | null = null;
  private activeZoneFilter: ZoneId | "all" = "all";
  private onSelectAgent: (agentId: string) => void;
  private onContextMenuAgent?: (agentId: string, clientX: number, clientY: number) => void;
  private onClickProp?: (propId: ClickablePropId) => void;
  private onSoundEvent?: (kind: "explosion" | "alert" | "complete" | "fire_drill") => void;
  private onCameraFocus?: (worldX: number, worldY: number, reason: string) => void;

  private rafId: number | null = null;
  private lastFrameMs = 0;
  private lastRenderedMs = 0;
  private elapsedSec = 0;

  // Eco Mode (#10), Search Spotlight (#5), Pet (#18), Delivery (#19), Fire Drill (#24), Camera (#2)
  private ecoModeEnabled = true;
  private ecoThrottled = false;
  private calmIdleSec = 0;
  private lastPointerActivityMs = 0;
  private searchSpotlightIds = new Set<string>();
  private weatherTempC = 24;
  private employeeOfMonth: EmployeeOfMonthInfo | null = null;
  private officePetKind: OfficePetKind = "dog";
  private petState: OfficePetEntity;
  private courierNpc: CourierNpc | null = null;
  private deliveryKind: "saltenas" | "pizza" | "hardware" | null = null;
  private deliveryTableTimer = 0;
  private saltenasDispatchedForDelivery = false;
  private autoSaltenasLastDateBo = "";
  private boliviaHHMM = "";
  private automationsCount = 0;
  private fireExtinguisherClicks: number[] = [];
  private fireDrillTimer = 0;
  private ciscoRackBoostTimer = 0;
  private gossipSession: { aId: string; bId: string; stage: 0 | 1 | 2; timer: number; topicIdx: number } | null = null;
  private gossipCooldown = 4;
  private demoSeasonalHat: "camba" | "santa" | "carnaval" | "halloween" | "party" | null = null;

  // Environment, seasonal & dynamic prop states synced from snapshot
  private weatherCondition: WeatherCondition = "clear";
  private dayPeriod: DayPeriod = "morning";
  private seasonalEventId: SeasonalEventId = "none";
  private seasonalPhase: SeasonalPhase = "none";
  private isCasualFriday = false;
  private isBoliviaLunchHour = false;
  private daysWithoutExplosion = 0;
  private lastStatsExplosions: number | null = null;
  private explosionFlashTimer = 0;
  private unlockedDundiesCount = 0;

  // Wing dynamic props & Easter egg state
  private odooFolders = 0;
  private odooStampTimer = 0;
  private creativeArtworkIndex = 0;
  private bloomedPlants: Record<string, number> = {};
  private jelloDeskId: string | null = null;

  // Sound debouncing timestamps (performance.now())
  private lastExplosionSoundMs = -10_000;
  private lastAlertSoundMs = -10_000;
  private lastCompleteSoundMs = -10_000;

  // Lunch check cadence timer
  private lunchEvalTimer = 0;

  // Conference TV bouncing DVD logo & reactive mode (#13)
  private dvdX = 21 * 16 + 8;
  private dvdY = 3 * 16 - 2;
  private dvdVx = 9;
  private dvdVy = 6;
  private dvdColor = "#38bdf8";
  private tvModeOverride: "dvd" | "swarm" | "doomsday" | null = null;
  private tvModeOverrideTimer = 0;

  // Parking lot vehicles (#8), Late-Night (#9), Streak Plant (#10), Whiteboard (#11), Coffee Carafe (#14), Patio Pet (#15), Customizations (#16)
  private parkingUnlocked = false;
  private hoveredPropId: ClickablePropId | null = null;
  private weeklyByZone: Partial<Record<ZoneId, number>> = {};
  private streakPlantStageOverride: 0 | 1 | 2 | 3 | null = null;
  private coffeePotLevel = 4; // 0..4 cups remaining in carafe
  private coffeeRefillTimer = 0;
  private lunchCarState: "parked" | "leaving" | "away" | "returning" = "parked";
  private lunchCarX = 38;
  private lunchCarReturnTimer = 0;
  private reinforcementCarState: "hidden" | "arriving" | "parked" | "leaving" = "hidden";
  private reinforcementCarX = -56;
  private reinforcementCarHoldTimer = 0;
  private petOutsidePatio = false;
  private petPatioTarget: { x: number; y: number } | null = null;
  private agentCustomizations: Record<string, AgentCustomization> = {};

  // Living Office Wave 2 features (#8, #9, #10, #12, #13, #14, #15, #16, #24, #26)
  private blackoutActive = false;
  private blackoutTimer = 0;
  private blackoutFlashTimer = 0;
  private blackoutRescuerId: string | null = null;
  private blackoutCooldown = 40;
  private auditorNpc: AuditorNpc | null = null;
  private auditorCooldown = 90;
  private xeroxJammed = false;
  private xeroxFixerId: string | null = null;
  private xeroxJamCooldown = 60;
  private pingPongSession: { leftId: string; rightId: string; timer: number } | null = null;
  private pingPongCooldown = 28;
  private skyHorizonDemoTimer = 0;
  private userBirthdayMMDD: string | null = null;
  private birthdayDemoTimer = 0;
  private techRoomActorId: string | null = null;
  private techRoomCooldown = 36;
  private roomba: RoombaEntity = {
    active: false,
    x: 215,
    y: 176,
    vx: 22,
    vy: 5,
    petRiding: false,
    petRideTimer: 0,
    petRideCooldown: 0,
    demoTimer: 0,
  };
  private hardwareBoxPresent = false;
  private hardwarePickupActorId: string | null = null;
  private dailyDeskTasks: Record<string, number> = {};
  private dailyDeskTasksDateBo = "";
  private acFrostDemoStage = 0;

  constructor(options: PixelOfficeSimulationOptions) {
    this.isDark = options.isDark;
    this.skin = options.skin ?? "scranton";
    this.onSelectAgent = options.onSelectAgent;
    this.onContextMenuAgent = options.onContextMenuAgent;
    this.onClickProp = options.onClickProp;
    this.onSoundEvent = options.onSoundEvent;
    this.onCameraFocus = options.onCameraFocus;

    this.canvas = document.createElement("canvas");
    this.canvas.width = WORLD_W;
    this.canvas.height = WORLD_H;
    this.canvas.className = "pixel-office-canvas";
    this.canvas.setAttribute("role", "img");
    this.canvas.setAttribute("aria-label", "Oficina 2D Pixel Art estilo The Office en vivo");

    this.ctx = this.canvas.getContext("2d")!;
    this.ctx.imageSmoothingEnabled = false;

    this.walkGrid = buildWalkGrid();
    this.bgCanvas = createStaticOfficeCanvas(this.isDark, this.skin);

    const sofaPx = tileCenterPx(OFFICE_POIS.sofa.tx, OFFICE_POIS.sofa.ty);
    this.petState = {
      x: sofaPx.x,
      y: sofaPx.y,
      tx: OFFICE_POIS.sofa.tx,
      ty: OFFICE_POIS.sofa.ty,
      facing: "right",
      path: [],
      sleeping: true,
      startledTimer: 0,
      roamTimer: 7,
      reaction: null,
      reactionTimer: 0,
    };

    this.bindPointerEvents();
  }

  public start(): void {
    if (this.rafId !== null) return;
    const now = performance.now();
    this.lastFrameMs = now;
    this.lastRenderedMs = now;
    const tick = (frameNow: number) => {
      const frameDelta = Math.max(0.001, (frameNow - this.lastFrameMs) / 1000);
      this.lastFrameMs = frameNow;

      const hasActiveWork =
        this.deskExplosions.size > 0 ||
        this.fireDrillTimer > 0 ||
        this.courierNpc !== null ||
        this.auditorNpc !== null ||
        this.blackoutActive ||
        this.xeroxJammed ||
        this.pingPongSession !== null ||
        this.roomba.demoTimer > 0 ||
        this.birthdayDemoTimer > 0 ||
        this.skyHorizonDemoTimer > 0 ||
        frameNow - this.lastPointerActivityMs < 10_000 ||
        Array.from(this.actors.values()).some((a) => {
          const st = this.effectiveStatus(a);
          return st === "working" || st === "error" || st === "canceled" || a.path.length > 0;
        });

      if (hasActiveWork) {
        this.calmIdleSec = 0;
      } else {
        this.calmIdleSec += frameDelta;
      }

      const shouldThrottle = this.ecoModeEnabled && this.calmIdleSec >= 90;
      this.ecoThrottled = shouldThrottle;
      if (shouldThrottle && frameNow - this.lastRenderedMs < 66) {
        this.rafId = window.requestAnimationFrame(tick);
        return;
      }

      const dt = Math.min(0.09, Math.max(0.001, (frameNow - (this.lastRenderedMs || frameNow)) / 1000));
      this.lastRenderedMs = frameNow;
      this.elapsedSec += dt;
      this.update(dt);
      this.draw();
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  public stop(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public setEcoModeEnabled(enabled: boolean): void {
    this.ecoModeEnabled = enabled;
    if (!enabled) {
      this.ecoThrottled = false;
      this.calmIdleSec = 0;
    }
  }

  public isEcoThrottled(): boolean {
    return this.ecoThrottled;
  }

  public setParkingUnlocked(unlocked: boolean): void {
    this.parkingUnlocked = unlocked;
    this.canvas.width = unlocked ? PARKING_W + WORLD_W : WORLD_W;
    this.draw();
  }

  public isParkingUnlocked(): boolean {
    return this.parkingUnlocked;
  }

  public setSearchSpotlight(ids: Iterable<string>): void {
    this.searchSpotlightIds = new Set(ids);
  }

  public getActorWorldPosition(agentId: string): { x: number; y: number } | null {
    for (const actor of this.actors.values()) {
      if (actor.exiting) continue;
      if (actor.id === agentId || actor.deskId === agentId || actor.agent.conversationId === agentId) {
        return { x: actor.x, y: actor.y };
      }
    }
    return null;
  }

  public getActorCoffeeNeed(agentId: string): number {
    for (const actor of this.actors.values()) {
      if (actor.id === agentId || actor.deskId === agentId || actor.agent.conversationId === agentId) {
        return Math.min(4, actor.consecutiveTasks);
      }
    }
    return 0;
  }

  public setOfficePet(kind: OfficePetKind): void {
    this.officePetKind = kind;
  }

  public getOfficePetKind(): OfficePetKind {
    return this.officePetKind;
  }

  public setAgentCustomizations(map: Record<string, AgentCustomization> | undefined): void {
    this.agentCustomizations = map ? { ...map } : {};
    for (const actor of this.actors.values()) {
      const custom = this.agentCustomizations[actor.deskId];
      actor.appearance = getPixelAppearance(
        actor.deskId,
        actor.agent.characterStyle,
        this.isCasualFriday,
        custom,
      );
    }
  }

  public triggerDelivery(kind: "saltenas" | "pizza" | "hardware" = "saltenas"): void {
    if (this.courierNpc) return;
    this.saltenasDispatchedForDelivery = false;
    const door = OFFICE_POIS.mainEntranceDoor;
    const motoStart = tileCenterPx(-5, 21);
    const label =
      kind === "hardware"
        ? "📦 Hardware Cisco/Insumos"
        : kind === "saltenas"
          ? "🥟 ¡Salteñas calentitas!"
          : "🍕 ¡Pizza de celebración!";
    const npc: CourierNpc = {
      x: motoStart.x,
      y: motoStart.y,
      tx: -5,
      ty: 21,
      facing: "right",
      path: [
        { tx: -1.5, ty: 21 },
        { tx: -1.5, ty: door.ty },
        { tx: door.tx, ty: door.ty },
      ],
      kind,
      phase: "arriving_outside",
      waitTimer: kind === "hardware" ? 2.4 : 4.5,
      reaction: label,
      reactionTimer: 4.8,
      appearance: {
        skin: "#eab686",
        hair: "#27272a",
        hairStyle: "short",
        jacket: null,
        shirt: kind === "hardware" ? "#0284c7" : kind === "saltenas" ? "#f59e0b" : "#ef4444",
        tie: null,
        pants: "#1e293b",
        glasses: false,
        headset: false,
        beret: false,
        cap: kind === "hardware" ? "#0369a1" : kind === "saltenas" ? "#d97706" : "#dc2626",
        casual: true,
      },
    };
    this.courierNpc = npc;
    this.deliveryKind = kind;
    this.calmIdleSec = 0;

    if (kind === "hardware") {
      return;
    }

    let attracted = 0;
    const loungeSpots: Array<keyof typeof OFFICE_POIS> = ["breakTableA", "breakTableB", "breakTableC"];
    for (const actor of this.actors.values()) {
      if (attracted >= 3) break;
      if (
        actor.exiting ||
        actor.onLunchOutside ||
        actor.walkingToLunchDoor ||
        actor.deskId === "desk-principal-boss" ||
        actor.agent.zone === "automatizaciones"
      ) {
        continue;
      }
      if (this.effectiveStatus(actor) !== "idle" || actor.rescueTarget) continue;
      actor.idleConfirmTimer = 0;
      actor.routine = "walking_to_lounge";
      actor.heldItem = "delivery_box";
      this.setReaction(actor, kind === "saltenas" ? "🥟 ¡Salteñita!" : "🍕 ¡Pizza!", 4.2);
      this.navigateActorTo(actor, OFFICE_POIS[loungeSpots[attracted]], 64);
      attracted++;
    }
  }

  public setUserBirthdayMMDD(mmdd: string | null | undefined): void {
    this.userBirthdayMMDD = mmdd && /^\d{2}-\d{2}$/.test(mmdd) ? mmdd : null;
  }

  private isBirthdayToday(): boolean {
    if (this.birthdayDemoTimer > 0) return true;
    if (!this.userBirthdayMMDD) return false;
    const todayBoMMDD = new Date(Date.now() - 4 * 3600_000).toISOString().slice(5, 10);
    return todayBoMMDD === this.userBirthdayMMDD;
  }

  // #8 Electrical Blackout + UPS backup glow + Cisco breaker sprint!
  public triggerBlackout(): void {
    this.calmIdleSec = 0;
    this.blackoutActive = true;
    this.blackoutTimer = 11.5;
    this.blackoutFlashTimer = 0;
    this.blackoutCooldown = 95;
    this.ciscoRackBoostTimer = 12;

    const ciscoCandidates = Array.from(this.actors.values()).filter(
      (a) =>
        !a.exiting &&
        !a.onLunchOutside &&
        a.agent.zone !== "automatizaciones" &&
        this.effectiveStatus(a) !== "error" &&
        this.effectiveStatus(a) !== "canceled",
    );
    const rescuer =
      ciscoCandidates.find((a) => a.deskId === "desk-cisco-analista") ??
      ciscoCandidates.find((a) => a.deskId === "desk-cisco-sandbox") ??
      ciscoCandidates.find((a) => a.deskId === "desk-cisco-revisor") ??
      ciscoCandidates.find((a) => a.agent.zone === "cisco") ??
      ciscoCandidates[0] ??
      null;

    if (rescuer) {
      this.blackoutRescuerId = rescuer.id;
      rescuer.idleConfirmTimer = 0;
      rescuer.sleepyTimer = 0;
      rescuer.chairSpinTimer = 0;
      rescuer.routine = "walking_to_breaker";
      rescuer.heldItem = "flashlight";
      this.navigateActorTo(rescuer, OFFICE_POIS.ciscoRack, 84);
      if (rescuer.path.length === 0) {
        rescuer.routine = "fixing_breaker";
        rescuer.routineTimer = 2.4;
        rescuer.facing = "up";
      }
    } else {
      this.blackoutRescuerId = null;
      this.blackoutTimer = 5.5;
    }
  }

  // #9 Regional Auditor surprise inspection NPC (zero text bubbles!)
  public triggerAuditorVisit(): void {
    if (this.auditorNpc) return;
    this.calmIdleSec = 0;
    this.auditorCooldown = 160;
    const door = OFFICE_POIS.mainEntranceDoor;
    const startPx = tileCenterPx(-3.5, door.ty);
    const recentError =
      this.deskExplosions.size > 0 ||
      this.explosionFlashTimer > 0 ||
      Array.from(this.actors.values()).some((a) => {
        const st = this.effectiveStatus(a);
        return st === "error" || st === "canceled";
      });

    if (this.reinforcementCarState === "hidden" || this.reinforcementCarState === "leaving") {
      this.reinforcementCarX = -52;
      this.reinforcementCarState = "arriving";
    }
    this.reinforcementCarHoldTimer = Math.max(this.reinforcementCarHoldTimer, 22);

    this.auditorNpc = {
      x: startPx.x,
      y: startPx.y,
      tx: -3,
      ty: door.ty,
      facing: "right",
      path: [{ tx: door.tx, ty: door.ty }],
      stage: "arriving_outside",
      stopIndex: 0,
      inspectTimer: 0,
      verdict: recentError ? "panic" : "clean",
      appearance: getAuditorNpcAppearance(),
    };
  }

  // #10 Xerox Copier paper jam + idle coworker percussive tap fix
  public triggerXeroxJam(): void {
    this.calmIdleSec = 0;
    this.xeroxJammed = true;
    this.xeroxJamCooldown = 110;
    const originX = 10 * 16 + 10;
    const originY = 11 * 16 + 2;
    for (let i = 0; i < 12; i++) {
      const ang = -Math.PI * (0.2 + Math.random() * 0.6);
      const spd = 16 + Math.random() * 24;
      this.pushParticle({
        x: originX,
        y: originY,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 6,
        gravity: 34,
        life: 0.75 + Math.random() * 0.4,
        maxLife: 1.15,
        color: i % 2 === 0 ? "#ffffff" : "#e2e8f0",
        size: 2,
      });
    }

    // Dispatch nearest idle coworker to percussive-tap the Xerox!
    let best: SimActor | null = null;
    let bestD = Infinity;
    for (const actor of this.actors.values()) {
      if (actor.exiting || actor.onLunchOutside || actor.walkingToLunchDoor) continue;
      if (actor.agent.zone === "automatizaciones" || actor.deskId === "desk-principal-boss") continue;
      if (this.effectiveStatus(actor) !== "idle" || actor.rescueTarget) continue;
      if (actor.routine === "playing_ping_pong" || actor.routine === "inside_tech_room") continue;
      const d = Math.hypot(actor.x - originX, actor.y - originY);
      if (d < bestD) {
        bestD = d;
        best = actor;
      }
    }
    if (best) {
      this.xeroxFixerId = best.id;
      best.idleConfirmTimer = 0;
      best.sleepyTimer = 0;
      best.chairSpinTimer = 0;
      best.heldItem = "none";
      best.routine = "walking_to_xerox";
      this.navigateActorTo(best, OFFICE_POIS.copier, 62);
      if (best.path.length === 0) {
        best.routine = "fixing_xerox";
        best.routineTimer = 2.0;
        best.facing = "up";
      }
    }
  }

  private fixXeroxJam(): void {
    this.xeroxJammed = false;
    this.xeroxFixerId = null;
    const originX = 10 * 16 + 10;
    const originY = 11 * 16 + 2;
    for (let i = 0; i < 10; i++) {
      this.pushParticle({
        x: originX + (Math.random() - 0.5) * 10,
        y: originY,
        vx: (Math.random() - 0.5) * 26,
        vy: -14 - Math.random() * 14,
        gravity: 28,
        life: 0.65,
        maxLife: 0.65,
        color: i % 2 === 0 ? "#4ade80" : "#fef08a",
        size: 2,
      });
    }
  }

  // #12 Break Room Ping-Pong Match between 2 idle coworkers!
  public triggerPingPongMatch(): void {
    if (this.pingPongSession) return;
    const candidates = Array.from(this.actors.values()).filter(
      (a) =>
        !a.exiting &&
        !a.onLunchOutside &&
        !a.walkingToLunchDoor &&
        a.agent.zone !== "automatizaciones" &&
        this.effectiveStatus(a) === "idle" &&
        !a.rescueTarget &&
        a.routine !== "inside_tech_room" &&
        a.routine !== "walking_to_tech_room",
    );
    if (candidates.length < 2) return;
    const left = candidates[0];
    const right = candidates[1];
    this.calmIdleSec = 0;
    this.pingPongCooldown = 75;
    this.pingPongSession = { leftId: left.id, rightId: right.id, timer: 14 };

    for (const [player, spot] of [
      [left, OFFICE_POIS.pingPongLeft],
      [right, OFFICE_POIS.pingPongRight],
    ] as const) {
      player.idleConfirmTimer = 0;
      player.sleepyTimer = 0;
      player.chairSpinTimer = 0;
      player.stretchTimer = 0;
      player.heldItem = "none";
      player.routine = "playing_ping_pong";
      player.routineTimer = 14.5;
      this.navigateActorTo(player, spot, 66);
    }
  }

  private cancelPingPongMatch(): void {
    if (!this.pingPongSession) return;
    const { leftId, rightId } = this.pingPongSession;
    this.pingPongSession = null;
    for (const actor of this.actors.values()) {
      if (actor.id !== leftId && actor.id !== rightId) continue;
      if (actor.routine === "playing_ping_pong") {
        const st = this.effectiveStatus(actor);
        actor.routine = st === "working" ? "walking_to_desk_task" : "at_desk_idle";
        actor.routineTimer = 2.0;
        this.navigateActorTo(actor, actor.assignedSeat, st === "working" ? 74 : 52);
      }
    }
  }

  // #15 Technical Closet Visit with red/green status lamp
  public triggerTechRoomVisit(preferred?: SimActor): void {
    if (this.techRoomActorId) return;
    const candidate =
      preferred ??
      Array.from(this.actors.values()).find(
        (a) =>
          !a.exiting &&
          !a.onLunchOutside &&
          !a.walkingToLunchDoor &&
          a.agent.zone !== "automatizaciones" &&
          this.effectiveStatus(a) === "idle" &&
          !a.rescueTarget &&
          a.routine !== "playing_ping_pong",
      ) ??
      null;
    if (!candidate) return;
    this.calmIdleSec = 0;
    this.techRoomCooldown = 65;
    this.techRoomActorId = candidate.id;
    candidate.idleConfirmTimer = 0;
    candidate.sleepyTimer = 0;
    candidate.chairSpinTimer = 0;
    candidate.heldItem = "wrench";
    candidate.routine = "walking_to_tech_room";
    this.navigateActorTo(candidate, OFFICE_POIS.techRoom, 60);
    if (candidate.path.length === 0) {
      candidate.routine = "inside_tech_room";
      candidate.routineTimer = 4.6;
    }
  }

  // #24 Dispatch Cisco or Odoo agent to pick up hardware delivery box from reception!
  private dispatchHardwarePickup(): void {
    if (!this.hardwareBoxPresent || this.hardwarePickupActorId) return;
    const staff = Array.from(this.actors.values()).filter(
      (a) =>
        !a.exiting &&
        !a.onLunchOutside &&
        !a.walkingToLunchDoor &&
        a.agent.zone !== "automatizaciones" &&
        this.effectiveStatus(a) !== "error" &&
        this.effectiveStatus(a) !== "canceled" &&
        !a.rescueTarget &&
        a.routine !== "inside_tech_room" &&
        a.routine !== "playing_ping_pong",
    );
    const picker =
      staff.find((a) => a.agent.zone === "cisco" && this.effectiveStatus(a) === "idle") ??
      staff.find((a) => a.agent.zone === "odoo" && this.effectiveStatus(a) === "idle") ??
      staff.find((a) => a.agent.zone === "cisco") ??
      staff.find((a) => a.agent.zone === "odoo") ??
      staff[0] ??
      null;
    if (!picker) return;
    this.hardwarePickupActorId = picker.id;
    picker.idleConfirmTimer = 0;
    picker.sleepyTimer = 0;
    picker.chairSpinTimer = 0;
    picker.heldItem = "none";
    picker.routine = "walking_pickup_hardware";
    this.navigateActorTo(picker, OFFICE_POIS.receptionFront, 66);
    if (picker.path.length === 0) {
      this.hardwareBoxPresent = false;
      picker.heldItem = "delivery_box";
      picker.routine = "carrying_hardware_wing";
      const targetWingSpot = picker.agent.zone === "odoo" ? OFFICE_POIS.odooCabinets : OFFICE_POIS.ciscoRack;
      this.navigateActorTo(picker, targetWingSpot, 60);
    }
  }

  public triggerFireDrill(): void {
    this.calmIdleSec = 0;
    this.fireDrillTimer = 10.0;
    this.onSoundEvent?.("fire_drill");
    if (this.officePetKind !== "none") {
      this.petState.sleeping = false;
      this.petState.startledTimer = 4.0;
      this.petState.reaction = this.officePetKind === "dog" ? "🐶 ¡WOF WOF!" : "🐱 ¡MRRAAUW!";
      this.petState.reactionTimer = 3.6;
    }
    this.addPropReaction(23 * 16 + 6, 8 * 16 - 4, "🚨 ¡SIMULACRO DE INCENDIO!", 4.5);

    const musterSpots: GridPoint[] = [
      { tx: 2, ty: 13, facing: "right" },
      { tx: 3, ty: 13, facing: "right" },
      { tx: 2, ty: 14, facing: "right" },
      { tx: 3, ty: 14, facing: "right" },
      { tx: 4, ty: 13, facing: "right" },
      { tx: 4, ty: 14, facing: "right" },
    ];
    let idx = 0;
    for (const actor of this.actors.values()) {
      if (actor.exiting || actor.onLunchOutside || actor.agent.zone === "automatizaciones") continue;
      if (this.effectiveStatus(actor) === "working") continue;
      actor.idleConfirmTimer = 0;
      actor.coffeeSlotIndex = null;
      actor.routine = "walking_to_lounge";
      actor.routineTimer = 10.5;
      actor.heldItem = "none";
      this.setReaction(actor, "🚨 ¡Simulacro de evacuación!", 4.0);
      this.navigateActorTo(actor, musterSpots[idx % musterSpots.length], 82);
      idx++;
    }
  }

  public setTheme(isDark: boolean): void {
    if (this.isDark === isDark) return;
    this.isDark = isDark;
    this.bgCanvas = createStaticOfficeCanvas(this.isDark, this.skin);
  }

  public setSkin(skin: OfficeSkinId): void {
    if (this.skin === skin) return;
    this.skin = skin;
    this.bgCanvas = createStaticOfficeCanvas(this.isDark, this.skin);
  }

  public isAgentOnLunch(agentId: string): boolean {
    for (const actor of this.actors.values()) {
      if (actor.exiting) continue;
      if (actor.id === agentId || actor.deskId === agentId || actor.agent.conversationId === agentId) {
        return actor.onLunchOutside;
      }
    }
    return false;
  }

  /**
   * Returns a clean, human-readable live status + activity summary for the agent's card
   * so the 2D office canvas stays clutter-free without floating text balloons.
   */
  public getLiveCardActivity(agentId: string): {
    label: string;
    text: string;
    tone: "working" | "idle" | "error" | "canceled" | "lunch" | "waiting";
  } | null {
    let target: SimActor | null = null;
    for (const actor of this.actors.values()) {
      if (actor.exiting) continue;
      if (actor.id === agentId || actor.deskId === agentId || actor.agent.conversationId === agentId) {
        target = actor;
        break;
      }
    }
    if (!target) return null;

    const status = this.effectiveStatus(target);
    const effAction = this.effectiveAction(target);
    const key = target.deskId || target.id;

    if (target.onLunchOutside) {
      return {
        label: "🍽️ Almuerzo",
        text: "Salió a almorzar · Vuelve a las 14:00 (BO) o apenas lo convoqués.",
        tone: "lunch",
      };
    }

    if (target.sootTimer > 0) {
      return {
        label: "💥 Cancelado",
        text: "Recuperándose con hollín tras la explosión de PC por cancelación.",
        tone: "canceled",
      };
    }

    if (status === "canceled") {
      return {
        label: "💥 Cancelado",
        text: effAction || "Solicitud cancelada antes de terminar; estación reiniciada.",
        tone: "canceled",
      };
    }

    if (status === "error") {
      return {
        label: "⚠️ Alerta",
        text: target.agent.errorMessage || effAction || "Se detuvo por un problema que requiere revisión.",
        tone: "error",
      };
    }

    if (target.shockedGazeTimer > 0) {
      return {
        label: "😳 Sobresalto",
        text: "Sorprendido mirando la explosión del escritorio vecino.",
        tone: "canceled",
      };
    }

    if (target.routine === "walking_to_breaker" || target.routine === "fixing_breaker") {
      return {
        label: "⚡ Respaldo UPS",
        text: "Corriendo al rack Cisco para restablecer la energía tras el apagón.",
        tone: "working",
      };
    }

    if (target.routine === "walking_to_xerox" || target.routine === "fixing_xerox") {
      return {
        label: "🖨️ Fotocopiadora",
        text: "Destrabando un atasco de papel en la fotocopiadora Xerox.",
        tone: "idle",
      };
    }

    if (target.routine === "playing_ping_pong") {
      return {
        label: "🏓 Ping-Pong",
        text: "Jugando una partida rápida de ping-pong en la sala de descanso.",
        tone: "idle",
      };
    }

    if (target.routine === "walking_to_tech_room" || target.routine === "inside_tech_room") {
      return {
        label: "🔧 Cuarto Técnico",
        text: "Revisando el tablero interno dentro del cuarto técnico.",
        tone: "idle",
      };
    }

    if (target.routine === "walking_pickup_hardware" || target.routine === "carrying_hardware_wing") {
      return {
        label: "📦 Hardware",
        text: "Retirando insumos y equipos recién entregados en recepción.",
        tone: "working",
      };
    }

    if (target.whiteboardTimer > 0) {
      return {
        label: "📊 Pizarra Swarm",
        text: "Presentando el plan de coordinación en la pizarra de la sala de juntas.",
        tone: "working",
      };
    }

    if (target.paceThinkTimer > 0) {
      return {
        label: "🧠 Pensando",
        text: "Caminando pensativo por Gerencia evaluando los siguientes pasos.",
        tone: "working",
      };
    }

    if (target.rackInspectTimer > 0) {
      return {
        label: "🔧 Rack Cisco",
        text: "Inspeccionando los switches y el cableado del rack Cisco con linterna.",
        tone: "working",
      };
    }

    if (target.stampTimer > 0) {
      return {
        label: "✅ Sello Odoo",
        text: "Aprobando y sellando comprobantes contables OK en el Ala Odoo ERP.",
        tone: "working",
      };
    }

    if (target.creativeModeTimer > 0) {
      return target.creativeVideoMode
        ? {
            label: "🎬 Video",
            text: "Grabando y dirigiendo toma con claqueta en el Rincón Creativo.",
            tone: "working",
          }
        : {
            label: "🎨 Diseño",
            text: "Pintando y ajustando composición visual en el caballete.",
            tone: "working",
          };
    }

    if (target.turboTimer > 0) {
      return {
        label: "⚡ Modo Turbo",
        text: "Tecleando a máxima velocidad con ráfagas en el teclado.",
        tone: "working",
      };
    }

    if (target.phoneCallTimer > 0) {
      return {
        label: "📞 En llamada",
        text: "Atendiendo llamada directa para coordinar tareas con el equipo.",
        tone: "working",
      };
    }

    if (target.chairSpinTimer > 0) {
      return {
        label: "🪑 Pausa",
        text: "Girando en 360° en su silla mientras espera la siguiente orden.",
        tone: "idle",
      };
    }

    if (target.highFiveTimer > 0) {
      return {
        label: "🙌 Entrega",
        text: "Chocando los cinco al entregar reporte terminado.",
        tone: "working",
      };
    }

    if (
      this.gossipSession &&
      (key === this.gossipSession.aId || key === this.gossipSession.bId)
    ) {
      return {
        label: "💬 Dispensador",
        text: "Conversando y riendo un momento junto al dispensador de agua.",
        tone: "idle",
      };
    }

    if (target.petAnimalTimer > 0) {
      return {
        label: "❤️ Mascota",
        text: "Acariciando a la mascota de la oficina en recepción.",
        tone: "idle",
      };
    }

    if (target.celebrateTimer > 0) {
      return {
        label: "📺 ¡DVD Esquina!",
        text: "Celebrando con confeti que el logo del DVD dio justo en la esquina.",
        tone: "idle",
      };
    }

    if (target.routine === "eating_saltena") {
      return {
        label: "🥟 Merienda 16:00",
        text: "Disfrutando salteñas calientes en la sala de descanso.",
        tone: "idle",
      };
    }

    if (target.watchCheckTimer > 0 || target.agent.awaitingConfirmation) {
      return {
        label: "⏳ Esperando tu OK",
        text: target.agent.awaitingConfirmation
          ? effAction || "Preparó una propuesta y espera tu confirmación en el chat."
          : "Mirando el reloj esperando tu confirmación para avanzar.",
        tone: "waiting",
      };
    }

    if (target.sweatDemoTimer > 0) {
      return {
        label: "💦 Concentrado",
        text: effAction || "Resolviendo una consulta exigente paso a paso.",
        tone: "working",
      };
    }

    if (target.sleepyTimer > 0 && status === "idle") {
      return {
        label: "😴 Turno noche",
        text: "Bostezando con sueño en horario nocturno esperando nuevas tareas.",
        tone: "idle",
      };
    }

    if (target.stretchTimer > 0) {
      return {
        label: "🙆 Pausa activa",
        text: "Estirándose en su escritorio para recargar energías.",
        tone: "idle",
      };
    }

    if (target.sipTimer > 0) {
      return {
        label: "☕ Café",
        text: "Tomando un sorbo de café caliente mientras queda atento.",
        tone: "idle",
      };
    }

    if (target.weatherReactTimer > 0 && target.weatherReactKind) {
      const wMap: Record<string, string> = {
        fan: "Abanicándose por la ola de calor de 40 °C.",
        shiver: "Abrigándose con bufanda por el frío extremo.",
        sunglasses: "Observando el eclipse solar con gafas oscuras.",
        duck: "Resguardándose por el temporal extremo afuera.",
        this_is_fine: "Tomando café con total calma en pleno caos climático.",
      };
      return {
        label: "🌦️ Clima",
        text: wMap[target.weatherReactKind] ?? "Reaccionando al clima exterior.",
        tone: "idle",
      };
    }

    if (target.waveTimer > 0) {
      return {
        label: "👋 Pasillo",
        text: "Saludando a un compañero al cruzarse por la oficina.",
        tone: status === "working" ? "working" : "idle",
      };
    }

    if (status === "working") {
      if (target.agent.turnState === "thinking") {
        return {
          label: "🧠 Pensando",
          text: effAction || "Analizando tu solicitud antes de ejecutar el siguiente paso.",
          tone: "working",
        };
      }
      if (target.agent.turnState === "waiting_subagents") {
        return {
          label: "🤝 Coordinando",
          text: effAction || "Coordinando entregas con los subagentes activos.",
          tone: "working",
        };
      }
      return {
        label: "⚡ Haciendo ahora",
        text: effAction || "Atendiendo tu consulta en vivo.",
        tone: "working",
      };
    }

    if (target.routine === "walking_to_coffee" || target.routine === "brewing_coffee") {
      return {
        label: "☕ Café",
        text: "Preparándose un café en la cocina · Listo para tu próxima orden.",
        tone: "idle",
      };
    }

    if (target.routine === "walking_to_lounge" || target.routine === "at_lounge") {
      return {
        label: "☕ Descanso",
        text:
          target.heldItem === "coffee"
            ? "Tomando café en el break · Listo para tu próxima consulta."
            : effAction || "En la sala de descanso esperando tu próxima orden.",
        tone: "idle",
      };
    }

    return {
      label: "☕ En espera",
      text: effAction || "Disponible en su escritorio esperando nuevas órdenes.",
      tone: "idle",
    };
  }

  public setSelectionAndFilter(selectedAgentId: string | null, zoneFilter: ZoneId | "all"): void {
    this.selectedAgentId = selectedAgentId;
    this.activeZoneFilter = zoneFilter;
  }

  private getSeatCandidates(agent: OfficeAgent, indexHint: number, annexSlotIndex: number | null): GridPoint[] {
    const candidates: GridPoint[] = [];

    if (agent.zone === "automatizaciones") {
      if (annexSlotIndex !== null) {
        for (let i = 0; i < ANNEX_SLOTS.length; i++) {
          candidates.push(ANNEX_SLOTS[(annexSlotIndex + i) % ANNEX_SLOTS.length].seat);
        }
      } else {
        for (const s of ANNEX_SLOTS) {
          candidates.push(s.seat);
        }
      }
    }

    const direct = DESK_STATIONS[agent.deskId];
    if (direct) {
      candidates.push(direct.seat);
    }

    const wingPools: Record<ZoneId, GridPoint[]> = {
      principal: agent.isTemporary
        ? [...CONF_OVERFLOW_POOL, OFFICE_POIS.bullpenSupervisor, OFFICE_POIS.hallwayChatA, OFFICE_POIS.hallwayChatB]
        : [OFFICE_POIS.bullpenSupervisor, ...CONF_OVERFLOW_POOL],
      cisco: [OFFICE_POIS.ciscoHotDesk1, OFFICE_POIS.ciscoHotDesk2, OFFICE_POIS.ciscoHotDesk3, OFFICE_POIS.ciscoRack],
      odoo: [OFFICE_POIS.odooHotDesk1, OFFICE_POIS.odooHotDesk2, OFFICE_POIS.odooHotDesk3, OFFICE_POIS.odooCabinets],
      creativo: [OFFICE_POIS.creativeHotDesk1, OFFICE_POIS.creativeEasel, OFFICE_POIS.creativePlotter],
      automatizaciones: ANNEX_SLOTS.map((s) => s.seat),
    };

    const wingPool = wingPools[agent.zone];
    if (wingPool.length > 0) {
      const seatRotSeed =
        agent.zone === "principal" && agent.isTemporary
          ? Math.max(0, (agent.cloneIndex ?? 2) - 2)
          : Math.abs(indexHint);
      const start = seatRotSeed % wingPool.length;
      for (let i = 0; i < wingPool.length; i++) {
        candidates.push(wingPool[(start + i) % wingPool.length]);
      }
    }

    for (const c of CONF_OVERFLOW_POOL) {
      candidates.push(c);
    }
    for (const c of LOUNGE_OVERFLOW_POOL) {
      candidates.push(c);
    }

    return candidates;
  }

  private allocateUnoccupiedSeat(
    agent: OfficeAgent,
    indexHint: number,
    annexSlotIndex: number | null,
    occupiedSeats: Set<string>,
    preferredExistingSeat?: GridPoint | null,
  ): GridPoint {
    // Primary station owners always claim their dedicated station if free
    const direct = DESK_STATIONS[agent.deskId];
    if (!agent.isTemporary && direct && !occupiedSeats.has(seatKey(direct.seat))) {
      occupiedSeats.add(seatKey(direct.seat));
      return direct.seat;
    }

    // Keep an existing actor's already-allocated overflow chair stable across snapshot polls
    if (preferredExistingSeat && !occupiedSeats.has(seatKey(preferredExistingSeat))) {
      occupiedSeats.add(seatKey(preferredExistingSeat));
      return preferredExistingSeat;
    }

    const candidates = this.getSeatCandidates(agent, indexHint, annexSlotIndex);
    for (const candidate of candidates) {
      const key = seatKey(candidate);
      if (!occupiedSeats.has(key)) {
        occupiedSeats.add(key);
        return candidate;
      }
    }

    // Ultimate walkable bullpen tile fallback if >25 simultaneous overflow clones fill every seat
    for (let ty = 10; ty <= 17; ty++) {
      for (let tx = 11; tx <= 25; tx++) {
        if (this.walkGrid[ty]?.[tx]) {
          const pt: GridPoint = { tx, ty, facing: "down" };
          const key = seatKey(pt);
          if (!occupiedSeats.has(key)) {
            occupiedSeats.add(key);
            return pt;
          }
        }
      }
    }

    const fallback = candidates[0] ?? OFFICE_POIS.confTop1;
    occupiedSeats.add(seatKey(fallback));
    return fallback;
  }

  private getMonitorPxForActor(actor: SimActor): { x: number; y: number } {
    if (actor.annexSlotIndex !== null) {
      return ANNEX_SLOTS[actor.annexSlotIndex % ANNEX_SLOTS.length].monitorPx;
    }
    const station = DESK_STATIONS[actor.deskId];
    if (station) return station.monitorPx;
    return { x: Math.round(actor.x - 5), y: Math.round(actor.y - 10) };
  }

  private isTileClaimedByOther(actor: SimActor, tx: number, ty: number): boolean {
    for (const other of this.actors.values()) {
      if (other === actor || other.exiting || other.onLunchOutside) continue;
      if (other.path.length === 0) {
        if (other.tx === tx && other.ty === ty) return true;
      } else {
        const dest = other.path[other.path.length - 1];
        if (dest && dest.tx === tx && dest.ty === ty) return true;
      }
    }
    return false;
  }

  private resolveUnoccupiedTarget(actor: SimActor, target: GridPoint): GridPoint {
    const isDoor = target.tx === OFFICE_POIS.mainEntranceDoor.tx && target.ty === OFFICE_POIS.mainEntranceDoor.ty;
    const isOwnSeat = target.tx === actor.assignedSeat.tx && target.ty === actor.assignedSeat.ty;
    if (isDoor || isOwnSeat || !this.isTileClaimedByOther(actor, target.tx, target.ty)) {
      return target;
    }

    // Search nearby walkable unclaimed tiles (radius 1..2) so two stationary agents never stack on one spot
    const ringOffsets: Array<[number, number]> = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
      [2, 0],
      [-2, 0],
      [0, 2],
      [0, -2],
    ];
    for (const [dx, dy] of ringOffsets) {
      const ntx = target.tx + dx;
      const nty = target.ty + dy;
      if (!this.walkGrid[nty]?.[ntx]) continue;
      if (!this.isTileClaimedByOther(actor, ntx, nty)) {
        return { tx: ntx, ty: nty, facing: target.facing };
      }
    }
    return target;
  }

  private findPathAvoidingActors(
    actor: SimActor,
    startTx: number,
    startTy: number,
    goalTx: number,
    goalTy: number,
    includeMoving: boolean,
  ): GridPoint[] {
    const blocked: Array<{ tx: number; ty: number }> = [];
    for (const other of this.actors.values()) {
      if (other === actor || other.exiting || other.onLunchOutside) continue;
      if (!includeMoving && other.path.length > 0) continue;
      const otx = Math.round((other.x - TILE_SIZE / 2) / TILE_SIZE);
      const oty = Math.round((other.y - (TILE_SIZE - 2)) / TILE_SIZE);
      if ((otx === startTx && oty === startTy) || (otx === goalTx && oty === goalTy)) continue;
      if (this.walkGrid[oty]?.[otx]) {
        blocked.push({ tx: otx, ty: oty });
      }
    }

    if (blocked.length === 0) {
      return findGridPath(this.walkGrid, startTx, startTy, goalTx, goalTy);
    }

    // Temporarily mask occupied tiles on walkGrid, run BFS, then restore immediately
    for (const b of blocked) this.walkGrid[b.ty][b.tx] = false;
    const detour = findGridPath(this.walkGrid, startTx, startTy, goalTx, goalTy);
    for (const b of blocked) this.walkGrid[b.ty][b.tx] = true;

    // Verify detour actually connects step-by-step (findGridPath returns 1-tile teleport fallback when unreachable)
    const isDirectFallback =
      detour.length === 1 && Math.abs(detour[0].tx - startTx) + Math.abs(detour[0].ty - startTy) > 1;
    if (detour.length > 0 && !isDirectFallback) {
      return detour;
    }
    return findGridPath(this.walkGrid, startTx, startTy, goalTx, goalTy);
  }

  private navigateActorTo(actor: SimActor, target: GridPoint, speed = 56): void {
    const curTx = Math.round((actor.x - TILE_SIZE / 2) / TILE_SIZE);
    const curTy = Math.round((actor.y - (TILE_SIZE - 2)) / TILE_SIZE);
    const resolved = this.resolveUnoccupiedTarget(actor, target);
    actor.path = this.findPathAvoidingActors(actor, curTx, curTy, resolved.tx, resolved.ty, false);
    actor.targetFacing = resolved.facing ?? "down";
    actor.speedPx = speed;
    actor.yieldTimer = 0;
  }

  private navigatePointEntity(
    entity: { x: number; y: number; path: GridPoint[]; facing: Facing },
    target: GridPoint,
  ): void {
    const curTx = Math.round((entity.x - TILE_SIZE / 2) / TILE_SIZE);
    const curTy = Math.round((entity.y - (TILE_SIZE - 2)) / TILE_SIZE);
    entity.path = findGridPath(this.walkGrid, curTx, curTy, target.tx, target.ty);
  }

  private setReaction(actor: SimActor, text: string, duration = 3.2, priority = false): void {
    actor.reaction = text;
    actor.reactionTimer = duration;
    if (priority) {
      actor.priorityReactionTimer = Math.max(actor.priorityReactionTimer, duration);
    }
  }

  // ==================== GROUP A, B, C, D & E ANIMATION HELPERS (PURE VISUAL, ZERO TEXT BUBBLES) ====================

  private triggerHighFive(actorA: SimActor, actorB: SimActor): void {
    actorA.facing = actorB.x < actorA.x ? "left" : "right";
    actorB.facing = actorA.x < actorB.x ? "left" : "right";
    actorA.highFiveTimer = 2.0;
    actorB.highFiveTimer = 2.0;

    const mx = (actorA.x + actorB.x) / 2;
    const my = Math.min(actorA.y, actorB.y) - 18;
    const colors = ["#facc15", "#fef08a", "#38bdf8", "#4ade80"];
    for (let i = 0; i < 12; i++) {
      const ang = (Math.PI * 2 * i) / 12;
      const spd = 16 + Math.random() * 20;
      this.pushParticle({
        x: mx,
        y: my,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 6,
        gravity: 20,
        life: 0.55 + Math.random() * 0.25,
        maxLife: 0.8,
        color: colors[i % colors.length],
        size: 2,
      });
    }
  }

  private startWaterCoolerGossip(actorA: SimActor, actorB: SimActor): void {
    actorA.facing = actorB.x < actorA.x ? "left" : "right";
    actorB.facing = actorA.x < actorB.x ? "left" : "right";
    this.gossipSession = {
      aId: actorA.deskId || actorA.id,
      bId: actorB.deskId || actorB.id,
      stage: 0,
      timer: 2.2,
      topicIdx: 0,
    };
    this.gossipCooldown = 14;
  }

  private tickWaterCoolerGossip(dt: number): void {
    if (!this.gossipSession) return;
    const session = this.gossipSession;
    const a = this.actors.get(session.aId);
    const b = this.actors.get(session.bId);
    if (!a || !b || a.exiting || b.exiting || a.path.length > 0 || b.path.length > 0) {
      this.gossipSession = null;
      return;
    }
    session.timer -= dt;
    if (session.timer > 0) return;

    if (session.stage === 0) {
      session.stage = 1;
      session.timer = 2.2;
      b.facing = a.x < b.x ? "left" : "right";
    } else if (session.stage === 1) {
      session.stage = 2;
      session.timer = 2.0;
      a.celebrateTimer = 1.4;
      b.celebrateTimer = 1.4;
      const mx = (a.x + b.x) / 2;
      const my = Math.min(a.y, b.y) - 20;
      for (let i = 0; i < 8; i++) {
        this.pushParticle({
          x: mx + (Math.random() - 0.5) * 14,
          y: my,
          vx: (Math.random() - 0.5) * 18,
          vy: -14 - Math.random() * 10,
          gravity: 24,
          life: 0.65,
          maxLife: 0.65,
          color: i % 2 === 0 ? "#facc15" : "#38bdf8",
          size: 2,
        });
      }
    } else {
      this.gossipSession = null;
    }
  }

  private triggerPettingInteraction(actor: SimActor): void {
    const pet = this.petState;
    actor.facing = pet.x < actor.x ? "left" : "right";
    actor.petAnimalTimer = 3.0;
    actor.petCooldown = 18;
    actor.routineTimer = Math.max(actor.routineTimer, 3.6);
    pet.path = [];
    pet.sleeping = false;
    pet.roamTimer = 3.8;
    pet.facing = actor.x < pet.x ? "left" : "right";

    const mx = (actor.x + pet.x) / 2;
    const my = pet.y - 10;
    for (let i = 0; i < 8; i++) {
      this.pushParticle({
        x: mx + (Math.random() - 0.5) * 12,
        y: my,
        vx: (Math.random() - 0.5) * 10,
        vy: -12 - Math.random() * 12,
        life: 0.95 + Math.random() * 0.4,
        maxLife: 1.35,
        color: i % 2 === 0 ? "#f43f5e" : "#fb7185",
        size: 2,
      });
    }
  }

  public celebrateDvdCornerHit(): void {
    const tvX = 21 * 16 + 14;
    const tvY = 3 * 16 + 2;
    const confetti = ["#facc15", "#38bdf8", "#f43f5e", "#4ade80", "#c084fc"];
    for (let i = 0; i < 24; i++) {
      const ang = (Math.PI * 2 * i) / 24;
      const spd = 14 + Math.random() * 30;
      this.pushParticle({
        x: tvX,
        y: tvY,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 10,
        gravity: 34,
        life: 0.9 + Math.random() * 0.5,
        maxLife: 1.4,
        color: confetti[i % confetti.length],
        size: 2,
      });
    }
    for (const a of this.actors.values()) {
      if (a.exiting || a.onLunchOutside) continue;
      const st = this.effectiveStatus(a);
      if (st === "error" || st === "canceled") continue;
      if (a.tx >= 11 && a.tx <= 24 && a.ty <= 10) {
        a.celebrateTimer = 3.4;
      }
    }
  }

  private dispatchSaltenasMerienda(): void {
    const spots: GridPoint[] = [OFFICE_POIS.breakTableA, OFFICE_POIS.breakTableB, OFFICE_POIS.breakTableC];
    const candidates = Array.from(this.actors.values()).filter(
      (a) =>
        !a.exiting &&
        !a.onLunchOutside &&
        a.agent.zone !== "automatizaciones" &&
        this.effectiveStatus(a) === "idle" &&
        !a.rescueTarget,
    );
    const chosen = candidates.slice(0, 3);
    chosen.forEach((actor, idx) => {
      actor.routine = "walking_to_saltenas";
      actor.heldItem = "none";
      actor.sleepyTimer = 0;
      this.navigateActorTo(actor, spots[idx % spots.length], 62);
      if (actor.path.length === 0) {
        actor.routine = "eating_saltena";
        actor.heldItem = "saltena";
        actor.routineTimer = 6.5;
      }
    });
  }

  private triggerOdooStampEffect(actor: SimActor): void {
    this.odooStampTimer = 3.8;
    actor.stampTimer = 2.8;
    actor.heldItem = "stamp";
    for (let i = 0; i < 8; i++) {
      this.pushParticle({
        x: actor.x + 6 + (Math.random() - 0.5) * 6,
        y: actor.y - 8,
        vx: (Math.random() - 0.5) * 20,
        vy: -10 - Math.random() * 14,
        gravity: 28,
        life: 0.5 + Math.random() * 0.25,
        maxLife: 0.75,
        color: i % 2 === 0 ? "#22c55e" : "#86efac",
        size: 2,
      });
    }
  }

  private triggerAnnexCronSpark(actor: SimActor): void {
    actor.annexWakeSparkTimer = 2.2;
    const colors = ["#a78bfa", "#facc15", "#38bdf8", "#fef08a"];
    for (let i = 0; i < 12; i++) {
      const ang = (Math.PI * 2 * i) / 12;
      const spd = 16 + Math.random() * 24;
      this.pushParticle({
        x: actor.x,
        y: actor.y - 18,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 8,
        gravity: 24,
        life: 0.55 + Math.random() * 0.3,
        maxLife: 0.85,
        color: colors[i % colors.length],
        size: 2,
      });
    }
  }

  /**
   * Preview-only interactive showcase trigger for ALL 25 animations (Groups A, B, C, D & E) with ZERO text bubbles.
   */
  public triggerAnimationDemo(demoId: string): void {
    const all = Array.from(this.actors.values()).filter((a) => !a.exiting && !a.onLunchOutside);
    const staff = all.filter((a) => a.agent.zone !== "automatizaciones");
    const byDesk = (prefix: string) => staff.find((a) => a.deskId.startsWith(prefix));
    const placeAt = (actor: SimActor, tile: GridPoint) => {
      const p = tileCenterPx(tile.tx, tile.ty);
      actor.x = p.x;
      actor.y = p.y;
      actor.tx = tile.tx;
      actor.ty = tile.ty;
      actor.path = [];
      actor.facing = tile.facing ?? "down";
    };

    // Reset conflicting demo weather overlays before starting a fresh demo (except hats cycling)
    if (demoId !== "hats") {
      for (const a of all) {
        a.weatherReactTimer = 0;
        a.weatherReactKind = null;
      }
    }

    if (demoId === "soot") {
      // #1 Soot face + @_@ eyes & #12 Neighbor head-snap chain reaction
      const target = byDesk("desk-cisco-sandbox") ?? byDesk("desk-cisco-analista") ?? staff[0];
      if (!target) return;
      this.triggerComputerExplosion(target);
      return;
    }

    if (demoId === "sweat") {
      // #2 Heavy task sweat drop
      const targets = [byDesk("desk-odoo-qa"), byDesk("desk-cisco-analista"), staff[0]].filter(Boolean) as SimActor[];
      for (const a of targets.slice(0, 2)) {
        placeAt(a, a.assignedSeat);
        a.overrideStatus = "working";
        a.overrideAction = "Carga pesada";
        a.overrideTimer = 8;
        a.routine = "at_desk_working";
        a.sweatDemoTimer = 8;
      }
      return;
    }

    if (demoId === "sleep") {
      // #3 Night yawn & Zzz drowsiness at desk
      const targets = [byDesk("desk-odoo-finanzas"), byDesk("desk-cisco-revisor"), byDesk("desk-creativo-gen")].filter(Boolean) as SimActor[];
      for (const a of targets.length > 0 ? targets : staff.slice(0, 2)) {
        placeAt(a, a.assignedSeat);
        a.overrideStatus = "idle";
        a.overrideTimer = 9;
        a.routine = "at_desk_idle";
        a.heldItem = "none";
        a.sleepyTimer = 9;
      }
      return;
    }

    if (demoId === "stretch") {
      // #4 Chair/standing overhead stretch
      for (const a of staff.slice(0, 3)) {
        placeAt(a, a.assignedSeat);
        a.overrideStatus = "idle";
        a.overrideTimer = 5;
        a.routine = "at_desk_idle";
        a.heldItem = "none";
        a.sleepyTimer = 0;
        a.stretchTimer = 4.6;
      }
      return;
    }

    if (demoId === "watch") {
      // #5 Checking watch & impatient foot tapping while awaiting confirmation
      const boss = byDesk("desk-principal-boss") ?? staff[0];
      if (!boss) return;
      placeAt(boss, boss.assignedSeat);
      boss.overrideStatus = "working";
      boss.overrideAction = "Esperando confirmación";
      boss.overrideTimer = 7;
      boss.watchCheckTimer = 6.8;
      return;
    }

    if (demoId === "sip") {
      // #6 Lifting coffee mug to mouth & sipping with rising steam
      for (const a of staff.slice(0, 3)) {
        a.path = [];
        a.overrideStatus = "idle";
        a.overrideTimer = 6;
        a.routine = "at_lounge";
        a.heldItem = "coffee";
        a.sleepyTimer = 0;
        a.sipTimer = 5.2;
        a.facing = "down";
      }
      return;
    }

    if (demoId === "turbo") {
      // #7 Turbo typing mode with rapid sparks over keyboard!
      const targets = [byDesk("desk-cisco-analista"), byDesk("desk-odoo-qa"), staff[0]].filter(Boolean) as SimActor[];
      for (const a of targets.slice(0, 2)) {
        placeAt(a, a.assignedSeat);
        a.overrideStatus = "working";
        a.overrideAction = "Modo Turbo";
        a.overrideTimer = 7;
        a.routine = "at_desk_working";
        a.heldItem = "none";
        a.turboTimer = 6.8;
      }
      return;
    }

    if (demoId === "chair-spin") {
      // #8 Expressive swivel-chair 360° spin on prominent desks!
      const preferred = [
        byDesk("desk-principal-boss"),
        byDesk("desk-cisco-analista"),
        byDesk("desk-odoo-qa"),
        byDesk("desk-creativo-gen"),
      ].filter(Boolean) as SimActor[];
      const targets = preferred.length >= 2 ? preferred : staff.slice(0, 4);
      for (const a of targets) {
        placeAt(a, a.assignedSeat);
        a.overrideStatus = "idle";
        a.overrideTimer = 5.8;
        a.routine = "at_desk_idle";
        a.heldItem = "none";
        a.sleepyTimer = 0;
        a.stretchTimer = 0;
        a.watchCheckTimer = 0;
        a.sipTimer = 0;
        a.chairSpinTimer = 5.5;
      }
      return;
    }

    if (demoId === "phone") {
      // #9 Telephone handset call with animated sound waves!
      const targets = [byDesk("desk-principal-boss"), byDesk("desk-odoo-qa")].filter(Boolean) as SimActor[];
      for (const a of targets.length > 0 ? targets : staff.slice(0, 2)) {
        placeAt(a, a.assignedSeat);
        a.overrideStatus = "working";
        a.overrideAction = "En llamada API";
        a.overrideTimer = 7;
        a.routine = "at_desk_working";
        a.heldItem = "none";
        a.phoneCallTimer = 6.8;
        a.facing = "down";
      }
      return;
    }

    if (demoId === "pace") {
      // #10 Gerencia thoughtful pacing with hands clasped behind back!
      const boss = byDesk("desk-principal-boss") ?? staff[0];
      if (!boss) return;
      boss.overrideStatus = "working";
      boss.overrideAction = "Planificando";
      boss.overrideTimer = 8;
      boss.heldItem = "none";
      boss.paceThinkTimer = 7.8;
      placeAt(boss, OFFICE_POIS.bossGuestLeft);
      this.navigateActorTo(boss, OFFICE_POIS.bossGuestRight, 38);
      return;
    }

    if (demoId === "whiteboard") {
      // #11 Pointing at conference whiteboard with laser pointer while team watches!
      const boss = byDesk("desk-principal-boss") ?? staff[0];
      const listeners = staff.filter((a) => a !== boss).slice(0, 3);
      if (boss) {
        placeAt(boss, { tx: 16, ty: 4, facing: "down" });
        boss.overrideStatus = "working";
        boss.overrideAction = "Briefing Swarm";
        boss.overrideTimer = 7;
        boss.heldItem = "none";
        boss.whiteboardTimer = 6.8;
      }
      const seats = [OFFICE_POIS.confBot1, OFFICE_POIS.confBot2, OFFICE_POIS.confBot3];
      listeners.forEach((a, idx) => {
        placeAt(a, seats[idx % seats.length]);
        a.facing = "up";
        a.overrideStatus = "idle";
        a.overrideTimer = 7;
        a.routine = "at_lounge";
      });
      return;
    }

    if (demoId === "highfive") {
      // #13 Subagent report delivery High-Five with Antigravity
      const boss = byDesk("desk-principal-boss");
      const sub = byDesk("desk-cisco-analista") ?? byDesk("desk-odoo-qa") ?? staff.find((a) => a !== boss);
      if (!boss || !sub) return;
      placeAt(boss, OFFICE_POIS.bossGuestLeft);
      placeAt(sub, OFFICE_POIS.bossGuestRight);
      boss.overrideStatus = "idle";
      boss.overrideTimer = 4.5;
      sub.overrideStatus = "idle";
      sub.overrideTimer = 4.5;
      this.triggerHighFive(sub, boss);
      return;
    }

    if (demoId === "gossip") {
      // #14 Synchronized water-cooler gossip (pixel dots -> sparkle laugh, zero text!)
      const a = byDesk("desk-cisco-revisor") ?? staff[0];
      const b = byDesk("desk-odoo-finanzas") ?? staff.find((x) => x !== a);
      if (!a || !b) return;
      placeAt(a, OFFICE_POIS.waterCoolerLeft);
      placeAt(b, OFFICE_POIS.waterCoolerRight);
      a.overrideStatus = "idle";
      a.overrideTimer = 8;
      b.overrideStatus = "idle";
      b.overrideTimer = 8;
      a.routine = "at_lounge";
      b.routine = "at_lounge";
      a.heldItem = "coffee";
      b.heldItem = "coffee";
      this.startWaterCoolerGossip(a, b);
      return;
    }

    if (demoId === "wave") {
      // #15 Two agents crossing in the hallway & waving mid-stride
      const a = byDesk("desk-cisco-analista") ?? staff[0];
      const b = byDesk("desk-odoo-qa") ?? staff.find((x) => x !== a);
      if (!a || !b) return;
      a.heldItem = "none";
      b.heldItem = "none";
      a.waveCooldown = 0;
      b.waveCooldown = 0;
      a.overrideStatus = "idle";
      a.overrideTimer = 5;
      b.overrideStatus = "idle";
      b.overrideTimer = 5;
      placeAt(a, { tx: 14, ty: 10, facing: "right" });
      placeAt(b, { tx: 20, ty: 10, facing: "left" });
      this.navigateActorTo(a, { tx: 21, ty: 10, facing: "right" }, 58);
      this.navigateActorTo(b, { tx: 13, ty: 10, facing: "left" }, 58);
      return;
    }

    if (demoId === "pet") {
      // #16 Petting the office dog/cat with floating pixel hearts!
      const a = byDesk("desk-creativo-gen") ?? byDesk("desk-odoo-qa") ?? staff[0];
      if (!a) return;
      if (this.officePetKind === "none") this.officePetKind = "dog";
      placeAt(a, OFFICE_POIS.receptionFront);
      a.overrideStatus = "idle";
      a.overrideTimer = 5;
      a.routine = "at_lounge";
      a.heldItem = "none";
      a.petCooldown = 0;
      const petPos = tileCenterPx(OFFICE_POIS.receptionFront.tx + 1, OFFICE_POIS.receptionFront.ty);
      this.petState.x = petPos.x;
      this.petState.y = petPos.y + 2;
      this.petState.tx = OFFICE_POIS.receptionFront.tx + 1;
      this.petState.ty = OFFICE_POIS.receptionFront.ty;
      this.petState.path = [];
      this.petState.sleeping = false;
      this.petState.startledTimer = 0;
      this.triggerPettingInteraction(a);
      return;
    }

    if (demoId === "dvd") {
      // #17 Group celebration on DVD corner bounce!
      const watchers = staff.slice(0, 3);
      const confSpots = [OFFICE_POIS.confTop1, OFFICE_POIS.confTop2, OFFICE_POIS.confBot2];
      watchers.forEach((w, idx) => {
        placeAt(w, confSpots[idx % confSpots.length]);
        w.overrideStatus = "idle";
        w.overrideTimer = 4.5;
        w.routine = "at_lounge";
      });
      this.dvdX = 21 * 16 + 7;
      this.dvdY = 3 * 16 - 3;
      this.celebrateDvdCornerHit();
      return;
    }

    if (demoId === "saltenas") {
      // #18 Salteñas delivery + agents gathering to eat pixel salteñas with crumbs!
      this.deliveryKind = "saltenas";
      this.deliveryTableTimer = 26;
      this.triggerDelivery("saltenas");
      this.saltenasDispatchedForDelivery = true;
      const spots = [OFFICE_POIS.breakTableA, OFFICE_POIS.breakTableB, OFFICE_POIS.breakTableC];
      staff.slice(0, 3).forEach((a, idx) => {
        a.overrideStatus = "idle";
        a.overrideTimer = 9;
        a.routine = "walking_to_saltenas";
        a.heldItem = "none";
        a.sleepyTimer = 0;
        this.navigateActorTo(a, spots[idx % spots.length], 74);
      });
      return;
    }

    if (demoId === "cisco-rack") {
      // #19 Cisco technician inspecting server rack with wrench & flashlight beam
      const cisco = byDesk("desk-cisco-analista") ?? byDesk("desk-cisco-sandbox") ?? staff[0];
      if (!cisco) return;
      placeAt(cisco, OFFICE_POIS.ciscoRack);
      cisco.facing = "up";
      cisco.overrideStatus = "working";
      cisco.overrideAction = "Rack Cisco";
      cisco.overrideTimer = 6.5;
      cisco.routine = "at_work_errand";
      cisco.heldItem = "flashlight";
      cisco.rackInspectTimer = 6.2;
      this.ciscoRackBoostTimer = 6.5;
      return;
    }

    if (demoId === "odoo-stamp") {
      // #20 Odoo accounting physical rubber stamp slamming OK
      const odoo = [byDesk("desk-odoo-qa"), byDesk("desk-odoo-finanzas")].filter(Boolean) as SimActor[];
      for (const a of odoo.length > 0 ? odoo : staff.slice(0, 1)) {
        placeAt(a, a.assignedSeat);
        a.overrideStatus = "idle";
        a.overrideTimer = 5;
        a.routine = "at_desk_idle";
        this.triggerOdooStampEffect(a);
        a.stampTimer = 4.6;
      }
      return;
    }

    if (demoId === "creative-art") {
      // #21a Creative corner painting on easel with color flecks
      const creative = byDesk("desk-creativo-gen") ?? staff[0];
      if (!creative) return;
      placeAt(creative, OFFICE_POIS.creativeEasel);
      creative.facing = "up";
      creative.overrideStatus = "working";
      creative.overrideAction = "Caballete";
      creative.overrideTimer = 6.5;
      creative.routine = "at_work_errand";
      creative.creativeVideoMode = false;
      creative.creativeModeTimer = 6.2;
      creative.heldItem = "brush";
      return;
    }

    if (demoId === "creative-video") {
      // #21b Creative corner cinema clapperboard for video tasks
      const creative = byDesk("desk-creativo-gen") ?? staff[0];
      if (!creative) return;
      placeAt(creative, creative.assignedSeat);
      creative.facing = "down";
      creative.overrideStatus = "working";
      creative.overrideAction = "Video";
      creative.overrideTimer = 6.5;
      creative.routine = "at_desk_working";
      creative.creativeVideoMode = true;
      creative.creativeModeTimer = 6.2;
      creative.heldItem = "clapperboard";
      return;
    }

    if (demoId === "annex-cron") {
      // #22 Automation Annex live standby hourglass -> cron ignition spark!
      const autoActors = all.filter((a) => a.agent.zone === "automatizaciones");
      for (const a of autoActors) {
        placeAt(a, a.assignedSeat);
        a.overrideStatus = "idle";
        a.overrideTimer = 2.6;
        a.routine = "at_desk_idle";
        a.annexWakeSparkTimer = 0;
        window.setTimeout(() => {
          if (!a.exiting) {
            a.overrideStatus = "working";
            a.overrideAction = "Cron activo";
            a.overrideTimer = 4.5;
            a.routine = "at_desk_working";
            this.triggerAnnexCronSpark(a);
          }
        }, 2500);
      }
      return;
    }

    if (demoId === "weather-react") {
      // #23 Showcase ALL 5 climate body reactions simultaneously across staff!
      const kinds: Array<"this_is_fine" | "fan" | "shiver" | "sunglasses" | "duck"> = [
        "this_is_fine",
        "fan",
        "shiver",
        "sunglasses",
        "duck",
      ];
      staff.forEach((a, idx) => {
        placeAt(a, a.assignedSeat);
        a.facing = "down";
        a.overrideStatus = "idle";
        a.overrideTimer = 7.5;
        a.routine = "at_desk_idle";
        a.heldItem = "none";
        a.weatherReactKind = kinds[idx % kinds.length];
        a.weatherReactTimer = 7.2;
      });
      return;
    }

    if (demoId === "hats") {
      // #24 Cycle seasonal hats: Sombrero de Sao Camba -> Gorrito Navideño -> Carnaval -> Halloween -> Normal!
      const order: Array<"camba" | "santa" | "carnaval" | "halloween" | "party" | null> = [
        "camba",
        "santa",
        "carnaval",
        "halloween",
        "party",
        null,
      ];
      const curIdx = order.indexOf(this.demoSeasonalHat);
      this.demoSeasonalHat = order[(curIdx + 1) % order.length];
      for (const a of staff) {
        a.celebrateTimer = 1.1;
      }
      return;
    }

    if (demoId === "physics") {
      // #25 Pushed-back vacated chairs + fast sprint with foot dust clouds + dynamic jump shadow!
      const targets = staff.slice(0, 3);
      const goals: GridPoint[] = [OFFICE_POIS.waterCoolerLeft, OFFICE_POIS.receptionFront, OFFICE_POIS.breakTableA];
      targets.forEach((a, idx) => {
        placeAt(a, a.assignedSeat);
        a.overrideStatus = "idle";
        a.overrideTimer = 6;
        a.heldItem = "none";
        this.navigateActorTo(a, goals[idx % goals.length], 96);
      });
      return;
    }

    if (demoId === "parking-cars") {
      // #8 Unlock Parking Lot + arrive purple reinforcement car + send Odoo car out for lunch & back!
      this.setParkingUnlocked(true);
      this.reinforcementCarX = -52;
      this.reinforcementCarState = "arriving";
      this.reinforcementCarHoldTimer = 9;
      this.lunchCarX = 38;
      this.lunchCarState = "leaving";
      this.lunchCarReturnTimer = 4.2;
      const luncher = byDesk("desk-odoo-finanzas") ?? staff[staff.length - 1];
      if (luncher) {
        luncher.overrideStatus = "idle";
        luncher.overrideTimer = 8;
        luncher.routine = "walking_to_lunch_door";
        this.navigateActorTo(luncher, OFFICE_POIS.mainEntranceDoor, 58);
      }
      return;
    }

    if (demoId === "late-night") {
      // #9 Late-Night Coding: dim empty wings, glow warm desk lamps on Gerencia + Cisco coders!
      const coders = [byDesk("desk-principal-boss"), byDesk("desk-cisco-analista")].filter(Boolean) as SimActor[];
      const coderSet = new Set(coders.map((c) => c.id));
      for (const a of staff) {
        placeAt(a, a.assignedSeat);
        if (coderSet.has(a.id)) {
          a.overrideStatus = "working";
          a.overrideAction = "Programando de noche con lámpara cálida";
          a.overrideTimer = 9;
          a.routine = "at_desk_working";
          a.facing = "down";
        } else {
          a.overrideStatus = "idle";
          a.overrideTimer = 9;
          a.routine = "at_desk_idle";
          a.sleepyTimer = 8.5;
        }
      }
      return;
    }

    if (demoId === "streak-plant") {
      // #10 Cycle Reception Streak Plant growth stages: 0 (Chamuscada) -> 1 (Brote) -> 2 (Flores) -> 3 (Mini Palmera Cruceña)!
      const nextStage =
        this.streakPlantStageOverride === null
          ? 0
          : ((this.streakPlantStageOverride + 1) % 4) as 0 | 1 | 2 | 3;
      this.streakPlantStageOverride = nextStage;
      return;
    }

    if (demoId === "live-board") {
      // #11 Animate Conference Whiteboard bar chart with lively wing stats!
      this.weeklyByZone = {
        principal: 3 + Math.floor(Math.random() * 5),
        odoo: 4 + Math.floor(Math.random() * 6),
        cisco: 2 + Math.floor(Math.random() * 6),
        creativo: 2 + Math.floor(Math.random() * 5),
      };
      const boss = byDesk("desk-principal-boss") ?? staff[0];
      if (boss) {
        placeAt(boss, { tx: 16, ty: 4, facing: "up" });
        boss.facing = "up";
        boss.overrideStatus = "working";
        boss.overrideAction = "Revisando métricas por ala en la pizarra";
        boss.overrideTimer = 6.5;
        boss.whiteboardTimer = 6.2;
      }
      return;
    }

    if (demoId === "tv-modes") {
      // #13 Cycle Reactive TV modes: Radar Sala de Crisis (Swarm) -> Noticiero Alerta (Fin del Mundo) -> DVD clásico!
      const order: Array<"swarm" | "doomsday" | "dvd"> = ["swarm", "doomsday", "dvd"];
      const curIdx = this.tvModeOverride ? order.indexOf(this.tvModeOverride) : -1;
      const nextMode = order[(curIdx + 1) % order.length];
      this.tvModeOverride = nextMode;
      this.tvModeOverrideTimer = nextMode === "dvd" ? 0 : 12;
      return;
    }

    if (demoId === "coffee-pot") {
      // #14 Empty coffee carafe to 0 and walk an agent to brew a fresh pot with dripping refill + steam!
      this.coffeePotLevel = 0;
      this.coffeeRefillTimer = 0;
      const brewer = byDesk("desk-cisco-revisor") ?? staff[1] ?? staff[0];
      if (brewer) {
        placeAt(brewer, OFFICE_POIS.coffeeMaker);
        brewer.facing = "up";
        brewer.overrideStatus = "idle";
        brewer.overrideTimer = 6.5;
        brewer.routine = "brewing_coffee";
        brewer.routineTimer = 3.6;
        this.coffeeRefillTimer = 3.6;
        this.coffeePotLevel = 4;
      }
      return;
    }

    if (demoId === "pet-patio") {
      // #15 Cycle 🦜 Lorito Cruceño -> 🐶 Perrito -> 🐱 Gatito AND stroll/fly out to the sunny patio!
      const petOrder: OfficePetKind[] = ["parrot", "dog", "cat"];
      const idx = petOrder.indexOf(this.officePetKind);
      this.officePetKind = petOrder[(idx + 1) % petOrder.length];
      this.setParkingUnlocked(true);
      const doorPx = tileCenterPx(OFFICE_POIS.mainEntranceDoor.tx, OFFICE_POIS.mainEntranceDoor.ty);
      this.petState.x = doorPx.x - 4;
      this.petState.y = doorPx.y;
      this.petState.path = [];
      this.petState.sleeping = false;
      this.petState.startledTimer = 0;
      this.petOutsidePatio = true;
      this.petPatioTarget = { x: -48 - Math.random() * 42, y: 205 + Math.random() * 45 };
      this.petState.roamTimer = 10;
      return;
    }

    if (demoId === "blackout") {
      // #8 Full office blackout + UPS monitor pools + Cisco agent sprinting to flip breaker!
      const workers = [byDesk("desk-principal-boss"), byDesk("desk-odoo-qa")].filter(Boolean) as SimActor[];
      for (const w of workers) {
        placeAt(w, w.assignedSeat);
        w.overrideStatus = "working";
        w.overrideAction = "Respaldo UPS activo";
        w.overrideTimer = 9;
        w.routine = "at_desk_working";
      }
      this.triggerBlackout();
      return;
    }

    if (demoId === "auditor") {
      // #9 Regional Auditor surprise visit + visitor car arriving outside!
      this.auditorNpc = null;
      this.setParkingUnlocked(true);
      this.triggerAuditorVisit();
      return;
    }

    if (demoId === "xerox-jam") {
      // #10 Xerox Copier paper jam with blinking red/orange LED + idle coworker tap fix!
      this.xeroxJammed = false;
      this.xeroxFixerId = null;
      this.triggerXeroxJam();
      return;
    }

    if (demoId === "ping-pong") {
      // #12 Mini Ping-Pong match in Break Room between 2 idle agents!
      this.cancelPingPongMatch();
      const players = [byDesk("desk-cisco-analista"), byDesk("desk-odoo-qa")].filter(Boolean) as SimActor[];
      for (const p of players.length >= 2 ? players : staff.slice(0, 2)) {
        p.overrideStatus = "idle";
        p.overrideTimer = 14;
      }
      this.triggerPingPongMatch();
      return;
    }

    if (demoId === "sky-horizon") {
      // #13 + #18 Unlock Parking Lot + show distant Santa Cruz palms, gliding airplane + festive fireworks + fauna!
      this.setParkingUnlocked(true);
      this.skyHorizonDemoTimer = 16;
      return;
    }

    if (demoId === "birthday") {
      // #14 Birthday Cake with flickering candles + party cone hats + confetti burst!
      this.birthdayDemoTimer = 16;
      const confettiCols = ["#ec4899", "#38bdf8", "#facc15", "#4ade80", "#a855f7"];
      for (const a of staff) {
        a.celebrateTimer = 2.6;
        for (let i = 0; i < 6; i++) {
          this.pushParticle({
            x: a.x + (Math.random() - 0.5) * 14,
            y: a.y - 22,
            vx: (Math.random() - 0.5) * 32,
            vy: -18 - Math.random() * 18,
            gravity: 34,
            life: 0.9 + Math.random() * 0.5,
            maxLife: 1.4,
            color: confettiCols[Math.floor(Math.random() * confettiCols.length)],
            size: 2,
          });
        }
      }
      return;
    }

    if (demoId === "tech-room") {
      // #15 Technical closet door with red/green status lamp + agent stepping inside!
      this.techRoomActorId = null;
      const tech = byDesk("desk-cisco-revisor") ?? staff[1] ?? staff[0];
      if (tech) {
        tech.overrideStatus = "idle";
        tech.overrideTimer = 10;
        placeAt(tech, { tx: 28, ty: 5, facing: "up" });
        this.triggerTechRoomVisit(tech);
      }
      return;
    }

    if (demoId === "roomba") {
      // #16 Robotic vacuum patrolling central hallway + office pet hopping on for a ride!
      this.roomba.active = true;
      this.roomba.demoTimer = 18;
      this.roomba.x = 200;
      this.roomba.y = 176;
      this.roomba.vx = 28;
      this.roomba.vy = 4;
      this.roomba.petRideCooldown = 0;
      if (this.officePetKind === "none") this.officePetKind = "cat";
      this.petOutsidePatio = false;
      this.petPatioTarget = null;
      this.petState.sleeping = false;
      this.petState.startledTimer = 0;
      this.petState.path = [];
      this.petState.x = 204;
      this.petState.y = 176;
      this.roomba.petRiding = true;
      this.roomba.petRideTimer = 8.0;
      return;
    }

    if (demoId === "ac-frost") {
      // #19 + #20 Toggle Hot sunny beam + Split AC fluttering ribbons (36°C) <-> Chilly frosty window (14°C)!
      this.acFrostDemoStage = (this.acFrostDemoStage + 1) % 2;
      if (this.acFrostDemoStage === 1) {
        this.weatherTempC = 36;
        this.weatherCondition = "clear";
        this.dayPeriod = "afternoon";
      } else {
        this.weatherTempC = 14;
        this.weatherCondition = "snow";
        this.dayPeriod = "morning";
      }
      return;
    }

    if (demoId === "huddle") {
      // #23 Express 3+ agent Huddle around Conference Table before sprinting to desks!
      const team = staff.slice(0, 4);
      team.forEach((a, idx) => {
        a.overrideStatus = "working";
        a.overrideAction = "Reunión express (Huddle)";
        a.overrideTimer = 6.5;
        a.routine = "conference_meeting";
        a.routineTimer = 2.4;
        a.heldItem = "folder";
        this.navigateActorTo(a, OFFICE_POIS[CONF_SEATS[(idx + 1) % CONF_SEATS.length]], 78);
      });
      return;
    }

    if (demoId === "hardware-delivery") {
      // #24 Hardware / Cisco supply box delivered to Reception + Cisco/Odoo agent picks it up!
      this.courierNpc = null;
      this.hardwareBoxPresent = false;
      this.hardwarePickupActorId = null;
      this.setParkingUnlocked(true);
      this.triggerDelivery("hardware");
      return;
    }

    if (demoId === "desk-life") {
      // #26 Cycle daily desk wear accumulation across all desks: 0 (Limpio) -> 1 (Taza) -> 2 (Carpetas) -> 3 (Post-its & Lápices)!
      const sample = this.dailyDeskTasks["desk-principal-boss"] ?? 0;
      const nextLvl = (sample + 1) % 4;
      for (const deskId of Object.keys(DESK_STATIONS)) {
        this.dailyDeskTasks[deskId] = nextLvl;
      }
      return;
    }
  }

  private addPropReaction(x: number, y: number, text: string, duration = 3.0): void {
    this.propReactions.push({ x, y, text, timer: duration });
    if (this.propReactions.length > 8) {
      this.propReactions.shift();
    }
  }

  private emitSound(kind: "explosion" | "alert" | "complete"): void {
    if (!this.onSoundEvent) return;
    const nowMs = performance.now();
    if (kind === "explosion") {
      if (nowMs - this.lastExplosionSoundMs < 350) return;
      this.lastExplosionSoundMs = nowMs;
    } else if (kind === "alert") {
      if (nowMs - this.lastAlertSoundMs < 350) return;
      this.lastAlertSoundMs = nowMs;
    } else {
      if (nowMs - this.lastCompleteSoundMs < 450) return;
      this.lastCompleteSoundMs = nowMs;
    }
    this.onSoundEvent(kind);
  }

  private pushParticle(particle: FloatingParticle): void {
    this.particles.push(particle);
    if (this.particles.length > PixelOfficeSimulation.MAX_PARTICLES) {
      this.particles.splice(0, this.particles.length - PixelOfficeSimulation.MAX_PARTICLES);
    }
  }

  private isWetWeather(): boolean {
    return (
      this.weatherCondition === "drizzle" ||
      this.weatherCondition === "rain" ||
      this.weatherCondition === "storm" ||
      this.weatherCondition === "hail" ||
      this.weatherCondition === "tornado"
    );
  }

  private triggerWeatherReactions(nextWeather: WeatherCondition): void {
    if (this.actors.size === 0) return;
    const staff = Array.from(this.actors.values()).filter(
      (a) => !a.exiting && !a.onLunchOutside && a.agent.zone !== "automatizaciones",
    );
    if (nextWeather === "rainbow") {
      for (const a of staff.slice(0, 3)) {
        if (this.effectiveStatus(a) === "idle") {
          a.celebrateTimer = 2.4;
        }
      }
    } else if (nextWeather === "tornado" || nextWeather === "meteor_shower") {
      for (const a of staff) {
        if (this.effectiveStatus(a) === "idle") {
          a.weatherReactKind = "duck";
          a.weatherReactTimer = 5.0;
        }
      }
    } else if (nextWeather === "heatwave") {
      for (const a of staff) {
        if (this.effectiveStatus(a) === "idle") {
          a.weatherReactKind = "fan";
          a.weatherReactTimer = 6.0;
        }
      }
    } else if (nextWeather === "apocalypse") {
      const boss = staff.find((a) => a.deskId.startsWith("desk-principal-boss")) ?? staff[0];
      if (boss && this.effectiveStatus(boss) === "idle") {
        boss.weatherReactKind = "this_is_fine";
        boss.weatherReactTimer = 8.0;
      }
    }
  }

  public syncSnapshot(snapshot: OfficeSnapshot): void {
    const prevWeather = this.weatherCondition;
    const hadActors = this.actors.size > 0;
    this.weatherCondition = snapshot.weather?.condition ?? "clear";
    this.weatherTempC = snapshot.weather?.temperatureC ?? 24;
    this.dayPeriod = snapshot.seasonal?.dayPeriod ?? "morning";
    this.seasonalEventId = snapshot.seasonal?.eventId ?? "none";
    this.seasonalPhase = snapshot.seasonal?.phase ?? "none";
    this.isCasualFriday = Boolean(snapshot.seasonal?.isCasualFriday);
    this.boliviaHHMM = snapshot.seasonal?.boliviaTimeHHMM ?? "";
    this.automationsCount = (snapshot.automations ?? []).length;
    this.officePetKind = snapshot.preferences.officePet ?? "dog";
    this.setUserBirthdayMMDD(snapshot.preferences.userBirthdayMMDD);
    this.agentCustomizations = snapshot.preferences.agentCustomizations
      ? { ...snapshot.preferences.agentCustomizations }
      : {};
    this.setEcoModeEnabled(snapshot.preferences.ecoMode !== false);

    const todayBoDate = new Date(Date.now() - 4 * 3600_000).toISOString().slice(0, 10);
    if (this.dailyDeskTasksDateBo !== todayBoDate) {
      this.dailyDeskTasksDateBo = todayBoDate;
      this.dailyDeskTasks = {};
    }
    if (
      this.autoSaltenasLastDateBo !== todayBoDate &&
      this.boliviaHHMM >= "16:00" &&
      this.boliviaHHMM <= "16:30"
    ) {
      this.autoSaltenasLastDateBo = todayBoDate;
      this.triggerDelivery("saltenas");
    }

    const prevLunch = this.isBoliviaLunchHour;
    this.isBoliviaLunchHour = Boolean(snapshot.seasonal?.isBoliviaLunchHour);

    if (snapshot.stats) {
      const prevExplosions = this.lastStatsExplosions;
      this.daysWithoutExplosion = snapshot.stats.daysWithoutExplosion;
      if (prevExplosions !== null && snapshot.stats.totalExplosions > prevExplosions) {
        this.explosionFlashTimer = 3.8;
      }
      this.lastStatsExplosions = snapshot.stats.totalExplosions;
      this.unlockedDundiesCount = snapshot.stats.dundies.filter((d) => d.unlocked).length;
      this.employeeOfMonth = snapshot.stats.employeeOfTheMonth ?? null;
      if (snapshot.stats.weeklyByZone) {
        this.weeklyByZone = { ...snapshot.stats.weeklyByZone };
      }
    }

    this.syncDecoratorNpcs();

    const seenKeys = new Set<string>();
    const allEntities = [...snapshot.agents, ...(snapshot.automations ?? [])];
    const annexSlotByKey = new Map<string, number | null>();
    let nextAnnexSlot = 0;

    allEntities.forEach((agent) => {
      const actorKey = agent.deskId || agent.id;
      seenKeys.add(actorKey);
      const annexSlotIndex =
        agent.zone === "automatizaciones" ? nextAnnexSlot++ % ANNEX_SLOTS.length : null;
      annexSlotByKey.set(actorKey, annexSlotIndex);
    });

    // Two-pass seat allocation so primary desk owners reserve their desks before overflow clones pick hot-desks
    const occupiedSeats = new Set<string>();
    const allocatedSeats = new Map<string, GridPoint>();
    for (let pass = 0; pass < 2; pass++) {
      allEntities.forEach((agent, idx) => {
        const isTemp = Boolean(agent.isTemporary);
        if ((pass === 0 && isTemp) || (pass === 1 && !isTemp)) return;
        const actorKey = agent.deskId || agent.id;
        const existing = this.actors.get(actorKey);
        const annexSlotIndex = annexSlotByKey.get(actorKey) ?? null;
        const seat = this.allocateUnoccupiedSeat(
          agent,
          idx,
          annexSlotIndex,
          occupiedSeats,
          existing?.assignedSeat,
        );
        allocatedSeats.set(actorKey, seat);
      });
    }

    const isRainyOutside = this.isWetWeather();
    if (hadActors && prevWeather !== this.weatherCondition) {
      this.triggerWeatherReactions(this.weatherCondition);
    }
    const newlyWorkingSubagents: SimActor[] = [];
    const newlyWorkingStaff: SimActor[] = [];
    let cameraFocusCandidate: { x: number; y: number; reason: string; priority: number } | null = null;
    const queueCameraFocus = (x: number, y: number, reason: string, priority: number) => {
      if (!cameraFocusCandidate || priority > cameraFocusCandidate.priority) {
        cameraFocusCandidate = { x, y, reason, priority };
      }
    };

    allEntities.forEach((agent, idx) => {
      const actorKey = agent.deskId || agent.id;
      const annexSlotIndex = annexSlotByKey.get(actorKey) ?? null;
      const seat = allocatedSeats.get(actorKey) ?? OFFICE_POIS.confTop1;
      const cancelStamp = `${agent.conversationId ?? ""}:${agent.lastUpdatedAt ?? ""}`;
      let actor = this.actors.get(actorKey);

      if (!actor) {
        const isArrivingReinforcement = Boolean(agent.isTemporary);
        const walkInFromBriefing =
          !isArrivingReinforcement &&
          agent.zone !== "automatizaciones" &&
          agent.status === "working" &&
          (idx === 1 || idx === 3);
        const walkToCoffeeNow =
          !isArrivingReinforcement &&
          agent.zone !== "automatizaciones" &&
          agent.status === "idle";

        const spawnTile = isArrivingReinforcement
          ? OFFICE_POIS.mainEntranceDoor
          : walkInFromBriefing
            ? idx === 1
              ? OFFICE_POIS.bossGuestRight
              : OFFICE_POIS.copier
            : seat;
        const pos = tileCenterPx(spawnTile.tx, spawnTile.ty);
        const rainUmbrella = isArrivingReinforcement && isRainyOutside;

        actor = {
          id: agent.id,
          deskId: agent.deskId,
          agent,
          appearance: getPixelAppearance(
            agent.deskId,
            agent.characterStyle,
            this.isCasualFriday,
            this.agentCustomizations[agent.deskId],
          ),
          assignedSeat: seat,
          x: pos.x,
          y: pos.y,
          tx: spawnTile.tx,
          ty: spawnTile.ty,
          facing: spawnTile.facing ?? "down",
          targetFacing: spawnTile.facing ?? "down",
          path: [],
          speedPx: isArrivingReinforcement ? 74 : 58,
          routine:
            agent.status === "canceled"
              ? "cancel_shocked"
              : agent.status === "error"
                ? "error_panic"
                : isArrivingReinforcement || walkInFromBriefing
                  ? "walking_to_desk_task"
                  : agent.status === "working"
                    ? "at_desk_working"
                    : "at_desk_idle",
          routineTimer:
            agent.zone === "automatizaciones" && agent.status === "working"
              ? 4 + ((idx * 1.3) % 3)
              : 2 + ((idx * 1.4) % 5),
          heldItem: rainUmbrella ? "umbrella" : isArrivingReinforcement || walkInFromBriefing ? "folder" : "none",
          reaction:
            agent.status === "canceled"
              ? "💥 ¡CANCELADO! 🔥"
              : agent.status === "error"
                ? "🚨 ¡Error!"
                : rainUmbrella
                  ? "☔ ¡Qué lluvia afuera!"
                  : isArrivingReinforcement
                    ? agent.zone === "principal"
                      ? "🚪 ¡Auxiliar a Sala de Juntas!"
                      : `🚪 ¡Refuerzo #${agent.cloneIndex ?? 2} llegó!`
                    : agent.automationMeta
                      ? agent.automationMeta.paused
                        ? "⏸ Pausada"
                        : `⏰ ${agent.automationMeta.scheduleLabel}`
                      : walkInFromBriefing
                        ? "📋 ¡Llevando tarea!"
                        : walkToCoffeeNow
                          ? "☕ Voy por café"
                          : "⚡ Trabajando",
          reactionTimer: 3.6,
          idleConfirmTimer: 0,
          exiting: false,
          exitFade: 1,
          annexSlotIndex,
          overrideStatus: null,
          overrideAction: null,
          overrideTimer: 0,
          lastServerStatus: agent.status,
          lastServerAction: agent.currentAction,
          lastTurnState: agent.turnState,
          lastCancelStamp: "",
          errandStep: 0,
          coffeeSlotIndex: null,
          onLunchOutside: false,
          walkingToLunchDoor: false,
          lunchCohort: 0,
          lunchCooldownTimer: 0,
          workingStartedAtMs: agent.status === "working" ? Date.now() : null,
          wasSwarmTurn: agent.status === "working" && Boolean(agent.isSwarm),
          bulbFlashTimer: 0,
          celebrateTimer: 0,
          rescueTarget: null,
          yieldTimer: 0,
          rerouteCooldown: 0,
          consecutiveTasks: agent.status === "working" ? 1 : 0,
          priorityReactionTimer: 0,
          sootTimer: 0,
          shockedGazeTimer: 0,
          stretchTimer: 0,
          stretchCooldown: 18 + Math.random() * 14,
          sipTimer: 0,
          sipCooldown: 4 + Math.random() * 5,
          sleepyTimer: 0,
          watchCheckTimer: 0,
          sweatDemoTimer: 0,
          highFiveTimer: 0,
          waveTimer: 0,
          waveCooldown: 0,
          petAnimalTimer: 0,
          petCooldown: 0,
          stampTimer: 0,
          creativeModeTimer: 0,
          creativeVideoMode:
            agent.zone === "creativo" &&
            /video|clip|animaci|reel|mp4|remotion|ffmpeg|creador-videos/i.test(
              `${agent.currentAction} ${agent.activeTool ?? ""} ${agent.conversationTitle ?? ""}`,
            ),
          rackInspectTimer: 0,
          annexWakeSparkTimer: 0,
          turboTimer: 0,
          chairSpinTimer: 0,
          chairSpinCooldown: 22 + Math.random() * 18,
          phoneCallTimer: 0,
          paceThinkTimer: 0,
          whiteboardTimer: 0,
          weatherReactTimer: 0,
          weatherReactKind: null,
        };
        this.actors.set(actorKey, actor);

        if (agent.zone === "odoo" && agent.status === "working") {
          this.odooFolders = Math.max(1, Math.min(4, this.odooFolders + 1));
        }
        if (agent.status === "working" && agent.isSubagent && agent.deskId !== "desk-principal-boss") {
          newlyWorkingSubagents.push(actor);
        }

        if (agent.status === "canceled") {
          actor.lastCancelStamp = cancelStamp;
          this.triggerComputerExplosion(actor);
          queueCameraFocus(pos.x, pos.y, "canceled", 9);
        } else if (isArrivingReinforcement || walkInFromBriefing) {
          this.navigateActorTo(actor, seat, isArrivingReinforcement ? 74 : 64);
          if (isArrivingReinforcement) {
            if (this.reinforcementCarState === "hidden" || this.reinforcementCarState === "leaving") {
              this.reinforcementCarX = -54;
              this.reinforcementCarState = "arriving";
            }
            this.reinforcementCarHoldTimer = 18;
          }
          if (isArrivingReinforcement && agent.status === "working") {
            const seatPx = tileCenterPx(seat.tx, seat.ty);
            queueCameraFocus(seatPx.x, seatPx.y, "working", 3);
          }
        } else if (walkToCoffeeNow) {
          this.startCoffeeRun(actor);
        }
        return;
      }

      // If this actor was previously exiting but got re-used/re-assigned, bring it right back!
      if (actor.exiting) {
        actor.exiting = false;
        actor.exitFade = 1;
      }

      const wasAwaitingConfirmation = Boolean(actor.agent.awaitingConfirmation);
      actor.id = agent.id;
      actor.agent = agent;
      actor.annexSlotIndex = annexSlotIndex;
      actor.assignedSeat = seat;
      actor.appearance = getPixelAppearance(
        agent.deskId,
        agent.characterStyle,
        this.isCasualFriday,
        this.agentCustomizations[agent.deskId],
      );

      const prevStatus = actor.lastServerStatus;
      const prevAction = actor.lastServerAction;
      const prevTurnState = actor.lastTurnState;
      actor.lastServerStatus = agent.status;
      actor.lastServerAction = agent.currentAction;
      actor.lastTurnState = agent.turnState;

      // Track working start timestamp, swarm flag, coffee fatigue, and lightbulb flash across turns
      if (agent.status === "working") {
        if (prevStatus !== "working") {
          actor.workingStartedAtMs = Date.now();
          actor.wasSwarmTurn = Boolean(agent.isSwarm);
          actor.consecutiveTasks = Math.min(4, actor.consecutiveTasks + 1);
        } else if (agent.isSwarm) {
          actor.wasSwarmTurn = true;
        }
        if (actor.deskId === this.jelloDeskId) {
          this.jelloDeskId = null;
        }
      } else if (agent.status === "canceled" || agent.status === "error") {
        actor.workingStartedAtMs = null;
        actor.wasSwarmTurn = false;
      }

      if (
        prevTurnState === "thinking" &&
        agent.turnState !== "thinking" &&
        agent.turnState !== "canceled" &&
        agent.turnState !== "error" &&
        agent.status !== "canceled" &&
        agent.status !== "error"
      ) {
        actor.bulbFlashTimer = 2.0;
      }

      if (
        !wasAwaitingConfirmation &&
        agent.awaitingConfirmation &&
        agent.status !== "error" &&
        agent.status !== "canceled"
      ) {
        this.setReaction(actor, "👀 ¿Aprobamos?", 3.8);
        queueCameraFocus(actor.x, actor.y, "confirm", 7);
      }

      if (agent.status === "canceled" || agent.status === "error") {
        actor.overrideTimer = 0;
        actor.overrideStatus = null;
        actor.overrideAction = null;
      }

      if (actor.overrideTimer > 0) return;

      // Express return if an agent on Bolivia lunch break receives work, error, or cancel!
      if (
        (actor.onLunchOutside || actor.walkingToLunchDoor) &&
        (agent.status === "working" || agent.status === "error" || agent.status === "canceled")
      ) {
        this.triggerExpressLunchReturn(actor, seat, agent.status);
        const seatPx = tileCenterPx(seat.tx, seat.ty);
        queueCameraFocus(seatPx.x, seatPx.y, agent.status, 5);
        if (agent.status === "canceled") {
          actor.lastCancelStamp = cancelStamp;
        }
        return;
      }

      if (
        agent.status === "canceled" &&
        (prevStatus !== "canceled" ||
          (cancelStamp !== actor.lastCancelStamp && !this.deskExplosions.has(actor.deskId)))
      ) {
        actor.idleConfirmTimer = 0;
        actor.lastCancelStamp = cancelStamp;
        this.triggerComputerExplosion(actor);
        queueCameraFocus(actor.x, actor.y, "canceled", 9);
      } else if (agent.status === "error" && prevStatus !== "error") {
        actor.idleConfirmTimer = 0;
        this.sendActorToError(actor);
        queueCameraFocus(actor.x, actor.y, "error", 8);
      } else if (agent.status === "working" && prevStatus !== "working") {
        actor.idleConfirmTimer = 0;
        actor.rescueTarget = null;
        actor.coffeeSlotIndex = null;
        const wasSleeping = actor.sleepyTimer > 0;
        actor.sleepyTimer = 0;
        if (agent.zone === "odoo") {
          this.odooFolders = Math.max(1, Math.min(4, this.odooFolders + 1));
        } else if (agent.zone === "creativo") {
          const creativeText = `${agent.currentAction} ${agent.activeTool ?? ""} ${agent.conversationTitle ?? ""}`;
          actor.creativeVideoMode = /video|clip|animaci|reel|mp4|remotion|ffmpeg|creador-videos/i.test(creativeText);
        }
        if (agent.zone !== "automatizaciones") {
          newlyWorkingStaff.push(actor);
        }
        if (agent.isSubagent && agent.deskId !== "desk-principal-boss" && agent.zone !== "automatizaciones") {
          newlyWorkingSubagents.push(actor);
        }
        if (this.pingPongSession && (actor.id === this.pingPongSession.leftId || actor.id === this.pingPongSession.rightId)) {
          this.cancelPingPongMatch();
        }
        if (this.techRoomActorId === actor.id) {
          this.techRoomActorId = null;
        }
        this.dispatchTaskMovement(actor, seat, agent.isSubagent);
        if (wasSleeping) {
          this.setReaction(actor, "❗ ¡Despierto! A trabajar", 3.0, true);
        }
        const seatPx = tileCenterPx(seat.tx, seat.ty);
        queueCameraFocus(seatPx.x, seatPx.y, "working", 4);
      } else if (agent.status === "working") {
        actor.idleConfirmTimer = 0;
        if (agent.zone === "creativo") {
          const creativeText = `${agent.currentAction} ${agent.activeTool ?? ""} ${agent.conversationTitle ?? ""}`;
          actor.creativeVideoMode = /video|clip|animaci|reel|mp4|remotion|ffmpeg|creador-videos/i.test(creativeText);
        }
        if (agent.currentAction !== prevAction) {
          this.setReaction(actor, agent.turnState === "thinking" ? "💭 Analizando..." : `⚡ ${agent.currentAction}`, 2.4);
        } else if (actor.consecutiveTasks >= 3 && actor.reactionTimer <= 0 && Math.random() < 0.14) {
          this.setReaction(actor, "☕ Necesito café urgente...", 2.5);
        }
      } else if (agent.status === "idle" && prevStatus === "working") {
        const workedMs = actor.workingStartedAtMs ? Date.now() - actor.workingStartedAtMs : 0;
        const isSwarmCompletion = Boolean(agent.isSwarm || actor.wasSwarmTurn);
        const wasCanceledSettle = /cancelad/i.test(agent.currentAction);
        const wasUnansweredSettle =
          !wasCanceledSettle && (/sin respuesta/i.test(agent.currentAction) || agent.turnDeliveredFinalReply === false);
        actor.workingStartedAtMs = null;
        actor.wasSwarmTurn = false;

        if (!wasCanceledSettle && !wasUnansweredSettle) {
          if (DESK_STATIONS[actor.deskId]) {
            this.dailyDeskTasks[actor.deskId] = Math.min(3, (this.dailyDeskTasks[actor.deskId] ?? 0) + 1);
          }
          if (agent.zone === "odoo") {
            this.odooFolders = (this.odooFolders % 4) + 1;
            this.triggerOdooStampEffect(actor);
          } else if (agent.zone === "creativo") {
            this.creativeArtworkIndex = (this.creativeArtworkIndex + 1) % 4;
          } else if (agent.zone !== "automatizaciones" && Math.random() < 0.5) {
            actor.stretchTimer = 2.6;
            actor.stretchCooldown = 26;
          }
        }

        if (wasCanceledSettle) {
          actor.idleConfirmTimer = 0;
          this.setReaction(actor, "💥 Turno cancelado · en pausa", 3.0);
          this.startCoffeeRun(actor);
        } else if (wasUnansweredSettle) {
          actor.idleConfirmTimer = IDLE_COFFEE_HYSTERESIS_SEC;
          this.setReaction(actor, "⏸ Sin respuesta · en pausa", 2.8);
        } else if (
          actor.agent.isSubagent &&
          actor.deskId !== "desk-principal-boss" &&
          actor.agent.zone !== "automatizaciones"
        ) {
          // #16 Subagent physically walks to Antigravity's desk to hand off a folder report!
          if (workedMs >= 10_000 && !isSwarmCompletion) {
            this.emitSound("complete");
          }
          if (isSwarmCompletion) {
            this.triggerSwarmCelebration(actor);
          }
          actor.idleConfirmTimer = IDLE_COFFEE_HYSTERESIS_SEC;
          actor.routine = "walking_deliver_report";
          actor.heldItem = "folder";
          this.setReaction(actor, "📁 Entregando reporte", 3.8);
          this.navigateActorTo(actor, OFFICE_POIS.bossGuestRight, 68);
        } else if (isSwarmCompletion) {
          this.triggerSwarmCelebration(actor);
          actor.idleConfirmTimer = IDLE_COFFEE_HYSTERESIS_SEC;
        } else {
          if (workedMs >= 10_000) {
            this.emitSound("complete");
          }
          // DO NOT run for coffee immediately! Start hysteresis countdown at the desk first.
          actor.idleConfirmTimer = IDLE_COFFEE_HYSTERESIS_SEC;
          this.setReaction(
            actor,
            actor.consecutiveTasks >= 2 ? "☕ ¡Al fin descanso!" : "⏳ Confirmando cierre...",
            2.8,
          );
        }
      }
    });

    // #23 Express Huddle around Conference Table when 3+ staff (or 2+ subagents) spin up simultaneously!
    const huddleGroup =
      newlyWorkingStaff.length >= 3
        ? newlyWorkingStaff
        : newlyWorkingSubagents.length >= 2
          ? newlyWorkingSubagents
          : [];
    if (huddleGroup.length >= 2) {
      huddleGroup.slice(0, CONF_SEATS.length).forEach((member, hIdx) => {
        if (member.exiting || member.onLunchOutside || member.overrideTimer > 0) return;
        member.routine = "conference_meeting";
        member.routineTimer = 2.2;
        member.heldItem = "folder";
        this.navigateActorTo(member, OFFICE_POIS[CONF_SEATS[hIdx]], 78);
      });
    }

    if (cameraFocusCandidate) {
      const target = cameraFocusCandidate as { x: number; y: number; reason: string };
      this.onCameraFocus?.(target.x, target.y, target.reason);
    }

    // Complete exit walk all the way to mainEntranceDoor (no premature 4.2s timeout!)
    for (const [key, actor] of this.actors.entries()) {
      if (!seenKeys.has(key)) {
        if (actor.onLunchOutside) {
          this.actors.delete(key);
          continue;
        }
        if (actor.exiting) continue;

        if (actor.agent.isTemporary) {
          actor.exiting = true;
          actor.exitFade = 1;
          actor.routine = "exiting_door";
          actor.heldItem = "none";
          actor.rescueTarget = null;
          actor.walkingToLunchDoor = false;
          actor.routineTimer = 24; // Safety cap only if blocked, normal deletion happens on arrival!
          this.setReaction(actor, "👋 ¡Misión cumplida!", 4.5);
          this.navigateActorTo(actor, OFFICE_POIS.mainEntranceDoor, 70);
        } else {
          this.actors.delete(key);
        }
      }
    }

    if (prevLunch && !this.isBoliviaLunchHour) {
      this.returnLunchAgentsPeacefully();
    } else if (this.isBoliviaLunchHour) {
      this.evaluateBoliviaLunchBreak();
    }
  }

  private syncDecoratorNpcs(): void {
    const isDecorating = this.seasonalPhase === "decorating";
    if (isDecorating) {
      for (const npc of this.decoratorNpcs) {
        if (npc.exiting) {
          npc.exiting = false;
          const target = DECORATOR_SPOTS[npc.targetIdx % DECORATOR_SPOTS.length];
          this.navigatePointEntity(npc, target);
        }
      }
      for (const id of [0, 1] as const) {
        if (!this.decoratorNpcs.some((n) => n.id === id)) {
          const spawn = OFFICE_POIS.mainEntranceDoor;
          const pos = tileCenterPx(spawn.tx, spawn.ty);
          const startTargetIdx = id === 0 ? 0 : 3;
          const npc: DecoratorNpc = {
            id,
            x: pos.x,
            y: pos.y,
            tx: spawn.tx,
            ty: spawn.ty,
            facing: "right",
            path: [],
            routineTimer: 1.5,
            reaction: this.pickDecoratorMessage(id),
            reactionTimer: 3.8,
            targetIdx: startTargetIdx,
            exiting: false,
            appearance: getDecoratorNpcAppearance(id),
          };
          this.navigatePointEntity(npc, DECORATOR_SPOTS[startTargetIdx]);
          this.decoratorNpcs.push(npc);
        }
      }
    } else {
      for (const npc of this.decoratorNpcs) {
        if (!npc.exiting) {
          npc.exiting = true;
          npc.reaction = "👋 ¡Ofi decorada!";
          npc.reactionTimer = 3.2;
          this.navigatePointEntity(npc, OFFICE_POIS.mainEntranceDoor);
        }
      }
    }
  }

  private pickDecoratorMessage(stepHint: number): string {
    if (this.seasonalEventId === "navidad") {
      const msgs = ["🎄 ¡Más luces aquí!", "🎁 Acomodando regalos...", "✨ ¡Colgando guirnaldas!"];
      return msgs[stepHint % msgs.length];
    }
    if (this.seasonalEventId === "santa_cruz_24sep") {
      const msgs = [
        "🌺 ¡Alistando tajibo pa' Santa Cruz!",
        "🎋 Colgando cintas cambas",
        "🤠 Acomodando sombrero 'e saó",
      ];
      return msgs[stepHint % msgs.length];
    }
    if (this.seasonalEventId === "patria_bo_6ago") {
      const msgs = ["🇧🇴 ¡Colgando tricolor!", "🚩 Ajustando la bandera", "🎈 Inflando globos patrios"];
      return msgs[stepHint % msgs.length];
    }
    if (this.seasonalEventId === "halloween") {
      const msgs = ["🎃 ¡Encendiendo calabazas!", "🕸️ Poniendo telarañas", "🦇 Colgando adornos"];
      return msgs[stepHint % msgs.length];
    }
    if (this.seasonalEventId === "carnaval_bo") {
      const msgs = ["🎭 ¡Llenando de color!", "🎈 Inflando globos", "✨ Colgando serpentinas"];
      return msgs[stepHint % msgs.length];
    }
    if (this.seasonalEventId === "ano_nuevo_andino") {
      const msgs = ["☀️ ¡Alistando Inti Raymi!", "🟩 Colgando la Wiphala", "🔥 Preparando mesa ceremonial"];
      return msgs[stepHint % msgs.length];
    }
    if (this.seasonalEventId === "ano_nuevo") {
      const msgs = ["🎆 ¡Colgando luces doradas!", "🎈 Acomodando globos", "🥂 Listando brindis"];
      return msgs[stepHint % msgs.length];
    }
    const msgs = [
      "🛠️ ¡Decorando la ofi!",
      "🎋 Colgando banderines",
      "✨ ¡Más luces aquí!",
      "📦 Acomodando adornos...",
    ];
    return msgs[stepHint % msgs.length];
  }

  private evaluateBoliviaLunchBreak(): void {
    if (!this.isBoliviaLunchHour) return;

    const mainActors = Array.from(this.actors.values()).filter(
      (a) => !a.exiting && a.agent.zone !== "automatizaciones",
    );
    const outOrLeaving = mainActors.filter((a) => a.onLunchOutside || a.walkingToLunchDoor);
    const insideCount = mainActors.length - outOrLeaving.length;

    if (outOrLeaving.length >= 3 || insideCount <= 2) return;

    const eligible = mainActors
      .filter(
        (a) =>
          !a.onLunchOutside &&
          !a.walkingToLunchDoor &&
          a.deskId !== "desk-principal-boss" &&
          this.effectiveStatus(a) === "idle" &&
          a.idleConfirmTimer <= 0 &&
          a.overrideTimer <= 0 &&
          a.lunchCooldownTimer <= 0 &&
          !a.rescueTarget &&
          !this.deskExplosions.has(a.deskId),
      )
      .sort((a, b) => a.lunchCohort - b.lunchCohort);

    let slotsLeft = 3 - outOrLeaving.length;
    let remainingInside = insideCount;

    for (const actor of eligible) {
      if (slotsLeft <= 0 || remainingInside <= 2) break;
      actor.walkingToLunchDoor = true;
      actor.lunchCohort += 1;
      actor.coffeeSlotIndex = null;
      actor.heldItem = "none";
      actor.routine = "walking_to_lunch_door";
      this.setReaction(actor, "🍽️ ¡Hora de almuerzo! (vuelvo 14:00)", 4.6);
      this.navigateActorTo(actor, OFFICE_POIS.mainEntranceDoor, 54);
      slotsLeft--;
      remainingInside--;
    }
  }

  private triggerExpressLunchReturn(actor: SimActor, seat: GridPoint, nextStatus: AgentStatus): void {
    if (actor.onLunchOutside) {
      const doorPos = tileCenterPx(OFFICE_POIS.mainEntranceDoor.tx, OFFICE_POIS.mainEntranceDoor.ty);
      actor.x = doorPos.x;
      actor.y = doorPos.y;
      actor.tx = OFFICE_POIS.mainEntranceDoor.tx;
      actor.ty = OFFICE_POIS.mainEntranceDoor.ty;
    }
    actor.onLunchOutside = false;
    actor.walkingToLunchDoor = false;
    actor.lunchCooldownTimer = 18;
    actor.idleConfirmTimer = 0;
    actor.rescueTarget = null;
    actor.coffeeSlotIndex = null;

    if (nextStatus === "canceled") {
      this.triggerComputerExplosion(actor);
      return;
    }

    if (nextStatus === "error") {
      this.sendActorToError(actor, 110);
      this.setReaction(actor, "🏃 ¡Volví rápido del almuerzo!", 3.8);
      return;
    }

    actor.routine = "walking_to_desk_task";
    actor.heldItem = "folder";
    this.setReaction(actor, "🏃 ¡Volví rápido del almuerzo!", 3.8);
    this.navigateActorTo(actor, seat, 110);
    if (actor.path.length === 0) {
      actor.routine = "at_desk_working";
      actor.heldItem = "none";
      actor.facing = seat.facing ?? "down";
      actor.routineTimer = 7 + Math.random() * 6;
    }
  }

  private returnLunchAgentsPeacefully(): void {
    for (const actor of this.actors.values()) {
      if (actor.exiting) continue;
      if (actor.onLunchOutside) {
        const doorPos = tileCenterPx(OFFICE_POIS.mainEntranceDoor.tx, OFFICE_POIS.mainEntranceDoor.ty);
        const isRainy = this.isWetWeather();
        actor.onLunchOutside = false;
        actor.walkingToLunchDoor = false;
        actor.x = doorPos.x;
        actor.y = doorPos.y;
        actor.tx = OFFICE_POIS.mainEntranceDoor.tx;
        actor.ty = OFFICE_POIS.mainEntranceDoor.ty;
        actor.routine = "walking_to_desk_task";
        actor.heldItem = isRainy ? "umbrella" : "none";
        this.setReaction(actor, isRainy ? "☔ ¡Volví bajo lluvia!" : "😋 ¡Qué rico almuerzo!", 4.2);
        this.navigateActorTo(actor, actor.assignedSeat, 52);
      } else if (actor.walkingToLunchDoor) {
        actor.walkingToLunchDoor = false;
        actor.routine = "walking_to_desk_task";
        actor.heldItem = "none";
        this.setReaction(actor, "😋 ¡Qué rico almuerzo!", 3.8);
        this.navigateActorTo(actor, actor.assignedSeat, 52);
      }
    }
  }

  private triggerSwarmCelebration(actor: SimActor): void {
    actor.celebrateTimer = 3.2;
    this.setReaction(actor, "🎉 ¡Swarm listo!", 3.2);
    this.emitSound("complete");

    const confettiColors = ["#facc15", "#38bdf8", "#f43f5e", "#4ade80", "#c084fc"];
    for (let i = 0; i < 22; i++) {
      const angle = (Math.PI * 2 * i) / 22 + (Math.random() - 0.5) * 0.3;
      const spd = 16 + Math.random() * 34;
      const life = 0.8 + Math.random() * 0.7;
      this.pushParticle({
        x: actor.x,
        y: actor.y - 14,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 20,
        gravity: 44,
        life,
        maxLife: life,
        color: confettiColors[i % confettiColors.length],
        size: 2,
      });
    }

    for (const other of this.actors.values()) {
      if (other === actor || other.exiting || other.onLunchOutside) continue;
      if (Math.hypot(other.x - actor.x, other.y - actor.y) < 96 && this.effectiveStatus(other) === "idle") {
        this.triggerHighFive(actor, other);
        break;
      }
    }

    this.triggerDelivery("pizza");
  }

  private dispatchTaskMovement(actor: SimActor, seat: GridPoint, briefWithBoss: boolean): void {
    actor.heldItem = "folder";
    actor.coffeeSlotIndex = null;
    if (actor.agent.zone === "automatizaciones") {
      actor.routine = "walking_to_desk_task";
      this.triggerAnnexCronSpark(actor);
      this.setReaction(actor, "⚡ ¡Cron activado!", 3.4, true);
      this.navigateActorTo(actor, seat, 70);
      if (actor.path.length === 0) {
        actor.routine = "at_desk_working";
        actor.heldItem = "none";
        actor.facing = seat.facing ?? "down";
        actor.routineTimer = 4 + Math.random() * 3;
      }
      return;
    }

    if (briefWithBoss && actor.deskId !== "desk-principal-boss" && actor.routine !== "at_desk_working") {
      // Only walk to boss if coming from lounge/cafeteria; if already attentive at desk, stay focused!
      const spot = Math.random() < 0.5 ? OFFICE_POIS.bossGuestLeft : OFFICE_POIS.bossGuestRight;
      actor.routine = "walking_to_briefing";
      this.setReaction(actor, "❗ ¡Orden de Antigravity!", 3.2);
      this.navigateActorTo(actor, spot, 76);
    } else {
      actor.routine = "walking_to_desk_task";
      this.setReaction(actor, "⚡ ¡A trabajar!", 2.8);
      this.navigateActorTo(actor, seat, 74);
      if (actor.path.length === 0) {
        actor.routine = "at_desk_working";
        actor.heldItem = "none";
        actor.facing = seat.facing ?? "down";
        actor.routineTimer = 7 + Math.random() * 6;
      }
    }
  }

  private getAvailableCoffeeSlot(actor: SimActor): { idx: number; point: GridPoint } {
    const claimedCounts = [0, 0, 0, 0];
    for (const other of this.actors.values()) {
      if (other === actor || other.exiting || other.onLunchOutside) continue;
      if (
        (other.routine === "walking_to_coffee" || other.routine === "brewing_coffee") &&
        other.coffeeSlotIndex !== null
      ) {
        claimedCounts[other.coffeeSlotIndex % COFFEE_QUEUE_SLOTS.length]++;
      }
    }
    let bestIdx = 0;
    for (let i = 1; i < COFFEE_QUEUE_SLOTS.length; i++) {
      if (claimedCounts[i] < claimedCounts[bestIdx]) {
        bestIdx = i;
      }
    }
    return { idx: bestIdx, point: COFFEE_QUEUE_SLOTS[bestIdx] };
  }

  private startCoffeeRun(actor: SimActor): void {
    const slot = this.getAvailableCoffeeSlot(actor);
    actor.coffeeSlotIndex = slot.idx;
    actor.routine = "walking_to_coffee";
    actor.heldItem = "none";
    this.navigateActorTo(actor, slot.point, 52);
  }

  private sendActorToError(actor: SimActor, speed = 82): void {
    const seat = actor.assignedSeat;
    actor.routine = "error_panic";
    actor.heldItem = "none";
    actor.rescueTarget = null;
    actor.coffeeSlotIndex = null;
    actor.celebrateTimer = 0;
    actor.routineTimer = 8;
    this.emitSound("alert");
    this.setReaction(actor, "🚨 ¡ALERTA CRÍTICA!", 4.5);
    this.navigateActorTo(actor, seat, speed);
  }

  /**
   * Exploding computer sequence when the user cancels a running request (USER_CANCELED).
   */
  public triggerComputerExplosion(actor: SimActor): void {
    const isFresh = !this.deskExplosions.has(actor.deskId);
    const seat = actor.assignedSeat;
    const seatPx = tileCenterPx(seat.tx, seat.ty);
    // Snap/step back to desk to witness their monitor blow up!
    actor.onLunchOutside = false;
    actor.walkingToLunchDoor = false;
    actor.rescueTarget = null;
    actor.coffeeSlotIndex = null;
    actor.celebrateTimer = 0;
    actor.x = seatPx.x;
    actor.y = seatPx.y + 4; // Jump back 4px in shock!
    actor.tx = seat.tx;
    actor.ty = seat.ty;
    actor.path = [];
    actor.facing = seat.facing ?? "down";
    actor.routine = "cancel_shocked";
    actor.routineTimer = 8.8;
    actor.sootTimer = 10.5; // #1 Stays soot-smudged + @_@ dizzy eyes after explosion!
    actor.idleConfirmTimer = 0;
    actor.heldItem = "none";
    if (this.jelloDeskId === actor.deskId) {
      this.jelloDeskId = null;
    }
    this.setReaction(actor, "💥 ¡CANCELADO! 🔥", 6.0, true);
    if (isFresh) {
      this.emitSound("explosion");
      if (this.officePetKind !== "none") {
        this.petState.sleeping = false;
        this.petState.startledTimer = 3.5;
        this.petState.reaction = this.officePetKind === "dog" ? "🐶 ¡¡GUAU!!" : "🐱 ¡¡MIAU!!";
        this.petState.reactionTimer = 3.2;
      }
    }
    this.explosionFlashTimer = 3.8;

    const monitorPx = this.getMonitorPxForActor(actor);
    this.deskExplosions.set(actor.deskId, {
      deskId: actor.deskId,
      monitorPx,
      seatTile: seat,
      elapsed: 0,
      duration: 9.5,
      extinguisherDispatched: false,
    });

    // Stage 1 initial burst: 40 bright sparks & flying dark keycaps!
    const sparkColors = ["#ffffff", "#fef08a", "#facc15", "#fb923c", "#ef4444", "#38bdf8"];
    const keycapColors = ["#0f172a", "#1e293b", "#334155"];
    for (let i = 0; i < 40; i++) {
      const isKeycap = i % 3 === 0;
      const angle = (Math.PI * 2 * i) / 40 + (Math.random() - 0.5) * 0.35;
      const spd = isKeycap ? 24 + Math.random() * 42 : 20 + Math.random() * 52;
      const life = isKeycap ? 0.85 + Math.random() * 0.75 : 0.6 + Math.random() * 0.85;
      this.pushParticle({
        x: monitorPx.x + 5,
        y: monitorPx.y + 4,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - (isKeycap ? 26 : 16),
        gravity: isKeycap ? 68 : 22,
        life,
        maxLife: life,
        color: isKeycap
          ? keycapColors[i % keycapColors.length]
          : sparkColors[i % sparkColors.length],
        size: isKeycap ? 3 : i % 4 === 0 ? 3 : 2,
      });
    }

    // #12 Chain reaction: nearby coworkers snap their heads toward the exploded desk in wide-eyed shock (zero text clutter!)
    for (const other of this.actors.values()) {
      if (other === actor || other.exiting || other.onLunchOutside) continue;
      if (Math.hypot(other.x - actor.x, other.y - actor.y) < 135) {
        if (other.path.length === 0) {
          other.facing = this.facingTowardPx(other.x, other.y, actor.x, actor.y);
        }
        other.shockedGazeTimer = 3.2;
      }
    }
  }

  // ==================== INTERACTIVE USER ACTIONS ====================

  public triggerInteractiveTask(targetZone: ZoneId | "all" = "all", specificAgentId?: string): void {
    let i = 0;
    for (const actor of this.actors.values()) {
      if (actor.exiting) continue;
      if (specificAgentId && actor.id !== specificAgentId && actor.deskId !== specificAgentId) continue;
      if (!specificAgentId && targetZone !== "all" && actor.agent.zone !== targetZone) continue;

      actor.idleConfirmTimer = 0;
      actor.rescueTarget = null;
      actor.celebrateTimer = 0;
      actor.overrideStatus = "working";
      actor.overrideAction =
        actor.agent.zone === "odoo"
          ? "Auditando facturas en Odoo ERP"
          : actor.agent.zone === "cisco"
            ? "Aplicando config en switch Cisco"
            : actor.agent.zone === "creativo"
              ? "Pintando nuevo asset pixel"
              : actor.agent.zone === "automatizaciones"
                ? "Ejecutando automatización cron"
                : "Coordinando equipo en vivo";
      actor.overrideTimer = 16;

      if (actor.deskId === this.jelloDeskId) {
        this.jelloDeskId = null;
      }
      if (actor.agent.zone === "creativo") {
        this.creativeArtworkIndex = (this.creativeArtworkIndex + 1) % 4;
      }

      const seat = actor.assignedSeat;
      if (actor.onLunchOutside || actor.walkingToLunchDoor) {
        this.triggerExpressLunchReturn(actor, seat, "working");
      } else {
        this.dispatchTaskMovement(actor, seat, actor.deskId !== "desk-principal-boss" && i % 2 === 1);
      }
      i++;
    }
  }

  public triggerCoffeeBreak(): void {
    let idx = 0;
    for (const actor of this.actors.values()) {
      if (actor.exiting || actor.onLunchOutside || actor.walkingToLunchDoor) continue;
      actor.idleConfirmTimer = 0;
      actor.rescueTarget = null;
      actor.overrideStatus = "idle";
      actor.overrideAction = "Pausa de café en la cafetería";
      actor.overrideTimer = 15;

      if (idx % 3 === 0) {
        this.setReaction(actor, "☕ ¡Hora de café!", 3.2);
        this.startCoffeeRun(actor);
      } else {
        const dest = IDLE_DESTINATIONS[idx % IDLE_DESTINATIONS.length];
        actor.routine = "walking_to_lounge";
        actor.heldItem = dest.item;
        this.setReaction(actor, dest.reaction, 3.4);
        this.navigateActorTo(actor, OFFICE_POIS[dest.poi], 56);
      }
      idx++;
    }
  }

  public triggerConferenceMeeting(): void {
    let idx = 0;
    for (const actor of this.actors.values()) {
      if (actor.exiting) continue;
      actor.idleConfirmTimer = 0;
      actor.rescueTarget = null;
      actor.coffeeSlotIndex = null;
      actor.celebrateTimer = 0;

      const wasOutsideOrLeaving = actor.onLunchOutside || actor.walkingToLunchDoor;
      if (actor.onLunchOutside) {
        const doorPos = tileCenterPx(OFFICE_POIS.mainEntranceDoor.tx, OFFICE_POIS.mainEntranceDoor.ty);
        actor.x = doorPos.x;
        actor.y = doorPos.y;
        actor.tx = OFFICE_POIS.mainEntranceDoor.tx;
        actor.ty = OFFICE_POIS.mainEntranceDoor.ty;
        actor.onLunchOutside = false;
      }
      actor.walkingToLunchDoor = false;

      const seatKeyName = CONF_SEATS[idx % CONF_SEATS.length];
      actor.overrideStatus = "working";
      actor.overrideAction = "En junta general (Sala de Conferencias)";
      actor.overrideTimer = 16;
      actor.routine = "conference_meeting";
      actor.routineTimer = 14;
      actor.heldItem = idx === 0 ? "coffee" : "folder";
      this.setReaction(
        actor,
        wasOutsideOrLeaving
          ? "🏃 ¡Volví rápido del almuerzo!"
          : actor.deskId === "desk-principal-boss"
            ? "📣 ¡Sala de juntas, 5 min!"
            : "📋 ¡Voy a la junta!",
        3.8,
      );
      this.navigateActorTo(actor, OFFICE_POIS[seatKeyName], wasOutsideOrLeaving ? 110 : 68);
      idx++;
    }
  }

  public triggerSimulatedAlert(): void {
    const target =
      Array.from(this.actors.values()).find((a) => !a.exiting && a.deskId === "desk-cisco-sandbox") ??
      Array.from(this.actors.values()).find((a) => !a.exiting);
    if (!target) return;
    target.idleConfirmTimer = 0;
    target.overrideStatus = "error";
    target.overrideAction = "Alerta: conflicto VLAN 40 en router";
    target.overrideTimer = 12;
    if (target.onLunchOutside || target.walkingToLunchDoor) {
      this.triggerExpressLunchReturn(target, target.assignedSeat, "error");
    } else {
      this.sendActorToError(target);
    }
  }

  public triggerSimulatedCancel(): void {
    const active = Array.from(this.actors.values()).filter((a) => !a.exiting);
    const readyPool = active.filter((a) => !this.deskExplosions.has(a.deskId));
    const pool = readyPool.length > 0 ? readyPool : active;
    const target =
      pool.find((a) => this.effectiveStatus(a) === "working") ??
      pool.find((a) => a.deskId === "desk-principal-boss") ??
      pool.find((a) => a.deskId === "desk-odoo-qa") ??
      pool[0];
    if (!target) return;
    target.idleConfirmTimer = 0;
    target.overrideStatus = "canceled";
    target.overrideAction = "💥 Solicitud cancelada por el usuario";
    target.overrideTimer = 8.8;
    this.triggerComputerExplosion(target);
  }

  public spawnVisualReinforcement(params: {
    name: string;
    role: string;
    zone: ZoneId;
    taskText: string;
  }): void {
    const existingInZone = Array.from(this.actors.values()).filter((a) => a.agent.zone === params.zone && !a.exiting);
    const cloneNum = existingInZone.length + 1;
    const tempKey = `desk-summoned-${params.zone}-${Date.now().toString(36)}`;
    const spawnTile = OFFICE_POIS.mainEntranceDoor;
    const pos = tileCenterPx(spawnTile.tx, spawnTile.ty);

    const occupiedSeats = new Set<string>();
    for (const existing of this.actors.values()) {
      if (existing.exiting) continue;
      occupiedSeats.add(seatKey(existing.assignedSeat));
    }

    const syntheticAgent: OfficeAgent = {
      id: tempKey,
      deskId: tempKey,
      name: `${params.name} #${cloneNum}`,
      role: params.role,
      zone: params.zone,
      status: "working",
      turnState: "tool",
      currentAction: params.taskText,
      activeTool: "invoke_subagent",
      conversationId: tempKey,
      parentConversationId: null,
      conversationTitle: params.taskText,
      summary: `Agente convocado desde AI Office (${params.role}).`,
      subagentsCount: 0,
      subagents: [],
      lastUpdatedAt: new Date().toISOString(),
      sourceApp: "antigravity",
      errorMessage: null,
      stepsCount: 1,
      isSubagent: true,
      isTemporary: true,
      cloneIndex: cloneNum,
      characterStyle: {
        shirt: ["#dbeafe", "#fef3c7", "#dcfce7", "#fce7f3"][cloneNum % 4],
        hair: "#27272a",
        skin: "#f2c6a0",
        tie: "#1d4ed8",
        accessory: "badge",
      },
    };

    const seat = this.allocateUnoccupiedSeat(syntheticAgent, cloneNum, null, occupiedSeats);
    const isRainyOutside = this.isWetWeather();
    const actor: SimActor = {
      id: tempKey,
      deskId: tempKey,
      agent: syntheticAgent,
      appearance: getPixelAppearance(tempKey, syntheticAgent.characterStyle, this.isCasualFriday),
      assignedSeat: seat,
      x: pos.x,
      y: pos.y,
      tx: spawnTile.tx,
      ty: spawnTile.ty,
      facing: "right",
      targetFacing: seat.facing ?? "down",
      path: [],
      speedPx: 76,
      routine: "walking_to_desk_task",
      routineTimer: 18,
      heldItem: isRainyOutside ? "umbrella" : "folder",
      reaction: isRainyOutside ? `☔ ¡Llegó ${params.name} bajo lluvia!` : `🚪 ¡Llegó refuerzo ${params.name}!`,
      reactionTimer: 4.2,
      idleConfirmTimer: 0,
      exiting: false,
      exitFade: 1,
      annexSlotIndex: null,
      overrideStatus: "working",
      overrideAction: params.taskText,
      overrideTimer: 22,
      lastServerStatus: "working",
      lastServerAction: params.taskText,
      lastTurnState: "tool",
      lastCancelStamp: "",
      errandStep: 0,
      coffeeSlotIndex: null,
      onLunchOutside: false,
      walkingToLunchDoor: false,
      lunchCohort: 0,
      lunchCooldownTimer: 0,
      workingStartedAtMs: Date.now(),
      wasSwarmTurn: false,
      bulbFlashTimer: 0,
      celebrateTimer: 0,
      rescueTarget: null,
      yieldTimer: 0,
      rerouteCooldown: 0,
      consecutiveTasks: 1,
      priorityReactionTimer: 0,
      sootTimer: 0,
      shockedGazeTimer: 0,
      stretchTimer: 0,
      stretchCooldown: 24,
      sipTimer: 0,
      sipCooldown: 6,
      sleepyTimer: 0,
      watchCheckTimer: 0,
      sweatDemoTimer: 0,
      highFiveTimer: 0,
      waveTimer: 0,
      waveCooldown: 0,
      petAnimalTimer: 0,
      petCooldown: 0,
      stampTimer: 0,
      creativeModeTimer: 0,
      creativeVideoMode: false,
      rackInspectTimer: 0,
      annexWakeSparkTimer: 0,
      turboTimer: 0,
      chairSpinTimer: 0,
      chairSpinCooldown: 26,
      phoneCallTimer: 0,
      paceThinkTimer: 0,
      whiteboardTimer: 0,
      weatherReactTimer: 0,
      weatherReactKind: null,
    };

    this.actors.set(tempKey, actor);
    this.navigateActorTo(actor, seat, 76);
  }

  // ==================== UPDATE LOOP ====================

  private effectiveStatus(actor: SimActor): AgentStatus {
    return actor.overrideTimer > 0 && actor.overrideStatus ? actor.overrideStatus : actor.agent.status;
  }

  private effectiveAction(actor: SimActor): string {
    return actor.overrideTimer > 0 && actor.overrideAction ? actor.overrideAction : actor.agent.currentAction;
  }

  private pickWorkErrandSpot(actor: SimActor): { spot: GridPoint; reaction: string; item: HeldItem } {
    if (actor.agent.zone === "cisco") {
      return Math.random() < 0.7
        ? { spot: OFFICE_POIS.ciscoRack, reaction: "📡 Revisando rack Cisco", item: "folder" }
        : { spot: OFFICE_POIS.copier, reaction: "🖨️ Imprimiendo topología", item: "folder" };
    }
    if (actor.agent.zone === "odoo") {
      return Math.random() < 0.6
        ? { spot: OFFICE_POIS.odooCabinets, reaction: "🗂️ Buscando póliza ERP", item: "folder" }
        : { spot: OFFICE_POIS.copier, reaction: "🖨️ Copiando balance Q4", item: "folder" };
    }
    if (actor.agent.zone === "creativo") {
      return Math.random() < 0.65
        ? { spot: OFFICE_POIS.creativeEasel, reaction: "🎨 Pintando en caballete", item: "brush" }
        : { spot: OFFICE_POIS.creativePlotter, reaction: "🖼️ Revisando plotter", item: "none" };
    }
    if (actor.agent.zone === "automatizaciones") {
      const useFirst = actor.errandStep % 2 === 0;
      actor.errandStep++;
      const propType = actor.agent.automationMeta?.propType;
      if (propType === "mail") {
        return useFirst
          ? { spot: OFFICE_POIS.bossGuestRight, reaction: "📩 Entregando resumen de correos", item: "folder" }
          : { spot: OFFICE_POIS.receptionFront, reaction: "📬 Revisando bandeja", item: "folder" };
      }
      if (propType === "erp") {
        return useFirst
          ? { spot: OFFICE_POIS.copier, reaction: "🖨️ Imprimiendo reporte ERP", item: "folder" }
          : { spot: OFFICE_POIS.odooCabinets, reaction: "🗂️ Archivando reporte Odoo", item: "folder" };
      }
      if (propType === "network") {
        return useFirst
          ? { spot: OFFICE_POIS.ciscoRack, reaction: "📡 Chequeando rack Cisco", item: "folder" }
          : { spot: OFFICE_POIS.bossGuestLeft, reaction: "📊 Reportando ping WAN", item: "folder" };
      }
      return useFirst
        ? { spot: OFFICE_POIS.copier, reaction: "🖨️ Procesando rutina", item: "folder" }
        : { spot: OFFICE_POIS.bossGuestRight, reaction: "📋 Sincronizando cron", item: "folder" };
    }
    return Math.random() < 0.65
      ? { spot: OFFICE_POIS.bullpenSupervisor, reaction: "👀 ¿Cómo va el equipo?", item: "coffee" }
      : { spot: OFFICE_POIS.bossWindowLook, reaction: "☕ Pensando estrategia", item: "coffee" };
  }

  private pickAnnexPatrolTile(actor: SimActor, seat: GridPoint, neighborOnly = false): GridPoint {
    const ty = 19;
    const minTx = 27;
    const maxTx = 36;
    const candidates: number[] = [];

    if (neighborOnly) {
      for (const offset of [-1, 0, 1, -2, 2]) {
        const tx = Math.max(minTx, Math.min(maxTx, seat.tx + offset));
        if (this.walkGrid[ty]?.[tx] && !candidates.includes(tx)) {
          candidates.push(tx);
        }
      }
    } else {
      for (let tx = minTx; tx <= maxTx; tx++) {
        if (this.walkGrid[ty]?.[tx]) {
          candidates.push(tx);
        }
      }
    }

    if (candidates.length === 0) {
      return { tx: Math.max(minTx, Math.min(maxTx, seat.tx)), ty, facing: "down" };
    }

    const filtered = candidates.filter((tx) => tx !== actor.tx || actor.ty !== ty);
    const pool = filtered.length > 0 ? filtered : candidates;
    const chosenTx = pool[Math.floor(Math.random() * pool.length)];
    const facings: Facing[] = ["down", "left", "right"];
    const facing = facings[Math.floor(Math.random() * facings.length)];
    return { tx: chosenTx, ty, facing };
  }

  private advanceIdleAutomationActor(actor: SimActor, seat: GridPoint): void {
    const paused = Boolean(actor.agent.automationMeta?.paused);
    const seatPx = tileCenterPx(seat.tx, seat.ty);
    const isAtSeat = Math.abs(actor.x - seatPx.x) < 4 && Math.abs(actor.y - seatPx.y) < 4;

    if (actor.routine === "brewing_coffee") {
      actor.heldItem = "coffee";
      actor.routine = "at_desk_idle";
      this.setReaction(actor, "☕ Café recién hecho", 2.8);
      this.navigateActorTo(actor, seat, 48);
      if (actor.path.length === 0) {
        actor.routineTimer = paused ? 7 + Math.random() * 3 : 4.5 + Math.random() * 3;
      }
      return;
    }

    if (!isAtSeat || actor.routine === "at_lounge" || actor.routine === "at_work_errand") {
      actor.routine = "at_desk_idle";
      actor.heldItem = "none";
      this.navigateActorTo(actor, seat, paused ? 44 : 52);
      if (actor.path.length === 0) {
        actor.facing = seat.facing ?? "down";
        actor.routineTimer = paused ? 7 + Math.random() * 3 : 4.5 + Math.random() * 3;
      }
      return;
    }

    if (paused) {
      if (Math.random() < 0.35) {
        const dest =
          Math.random() < 0.45
            ? OFFICE_POIS.waterCoolerRight
            : this.pickAnnexPatrolTile(actor, seat, true);
        actor.routine = "walking_to_lounge";
        actor.heldItem = "none";
        this.setReaction(actor, "⏸ Rutina en pausa", 3.2);
        this.navigateActorTo(actor, dest, 44);
        if (actor.path.length === 0) {
          actor.routine = "at_desk_idle";
          actor.routineTimer = 7 + Math.random() * 3;
        }
      } else {
        actor.routine = "at_desk_idle";
        actor.routineTimer = 7 + Math.random() * 3;
      }
      return;
    }

    const isPatrolStep = actor.errandStep % 2 === 0;
    const prepIdx = Math.floor(actor.errandStep / 2) % 4;
    actor.errandStep++;

    if (isPatrolStep) {
      const patrolSpot = this.pickAnnexPatrolTile(actor, seat, false);
      actor.routine = "walking_to_lounge";
      actor.heldItem = "none";
      this.setReaction(actor, "⏱ Vigilando próximo cron", 3.2);
      this.navigateActorTo(actor, patrolSpot, 50);
    } else {
      const prepChoices: Array<{ poi: keyof typeof OFFICE_POIS; reaction: string; item: HeldItem }> = [
        { poi: "copier", reaction: "📬 Revisando cola", item: "folder" },
        { poi: "waterCoolerRight", reaction: "☕ Esperando horario programado", item: "coffee" },
        { poi: "coffeeMaker", reaction: "☕ Esperando horario programado", item: "coffee" },
        { poi: "odooCabinets", reaction: "📬 Revisando cola", item: "folder" },
      ];
      const prep = prepChoices[prepIdx];
      actor.routine = "walking_to_lounge";
      actor.heldItem = prep.item;
      this.setReaction(actor, prep.reaction, 3.2);
      if (prep.poi === "coffeeMaker") {
        const slot = this.getAvailableCoffeeSlot(actor);
        actor.coffeeSlotIndex = slot.idx;
        this.navigateActorTo(actor, slot.point, 52);
      } else {
        this.navigateActorTo(actor, OFFICE_POIS[prep.poi], 52);
      }
    }

    if (actor.path.length === 0) {
      actor.routine = "at_desk_idle";
      actor.heldItem = "none";
      actor.routineTimer = 4.5 + Math.random() * 3;
    }
  }

  private findAdjacentWalkableTile(tile: GridPoint): GridPoint {
    const offsets = [
      [1, 0, "left"],
      [-1, 0, "right"],
      [0, 1, "up"],
      [0, -1, "down"],
      [1, 1, "left"],
      [-1, 1, "right"],
    ] as const;
    for (const [dx, dy, facing] of offsets) {
      const tx = tile.tx + dx;
      const ty = tile.ty + dy;
      if (this.walkGrid[ty]?.[tx]) {
        return { tx, ty, facing };
      }
    }
    return tile;
  }

  private facingTowardPx(fromX: number, fromY: number, toX: number, toY: number): Facing {
    const dx = toX - fromX;
    const dy = toY - fromY;
    if (Math.abs(dx) >= Math.abs(dy)) {
      return dx < 0 ? "left" : "right";
    }
    return dy < 0 ? "up" : "down";
  }

  private dispatchExtinguisherRescue(exp: DeskExplosion): void {
    const targetTile = this.findAdjacentWalkableTile(exp.seatTile);
    const targetPx = tileCenterPx(targetTile.tx, targetTile.ty);

    let bestCoworker: SimActor | null = null;
    let bestDist = Infinity;
    for (const actor of this.actors.values()) {
      if (actor.exiting || actor.onLunchOutside || actor.walkingToLunchDoor) continue;
      if (actor.deskId === "desk-principal-boss" || actor.deskId === exp.deskId) continue;
      if (actor.agent.zone === "automatizaciones") continue;
      if (this.effectiveStatus(actor) !== "idle") continue;
      if (actor.idleConfirmTimer > 0 || actor.overrideTimer > 0 || actor.rescueTarget) continue;

      const d = Math.hypot(actor.x - targetPx.x, actor.y - targetPx.y);
      if (d < bestDist) {
        bestDist = d;
        bestCoworker = actor;
      }
    }

    if (bestCoworker) {
      bestCoworker.rescueTarget = {
        deskId: exp.deskId,
        monitorPx: exp.monitorPx,
        targetTile,
        spraying: false,
        sprayTimer: 2.5,
      };
      bestCoworker.coffeeSlotIndex = null;
      bestCoworker.heldItem = "extinguisher";
      bestCoworker.routine = "walking_extinguisher";
      this.setReaction(bestCoworker, "🧯 ¡Voy a apagarlo!", 3.2);
      this.navigateActorTo(bestCoworker, targetTile, 78);
      if (bestCoworker.path.length === 0) {
        bestCoworker.routine = "spraying_extinguisher";
        bestCoworker.routineTimer = 2.5;
        bestCoworker.rescueTarget.spraying = true;
        bestCoworker.facing = this.facingTowardPx(
          bestCoworker.x,
          bestCoworker.y,
          exp.monitorPx.x + 5,
          exp.monitorPx.y + 4,
        );
        this.setReaction(bestCoworker, "🧯 ¡Apagando incendio!", 2.8);
      }
      return;
    }

    // No idle coworker available — dispatch quick temp maintenance helper from mainEntranceDoor!
    const spawn = OFFICE_POIS.mainEntranceDoor;
    const pos = tileCenterPx(spawn.tx, spawn.ty);
    const rescuer: TempRescuer = {
      id: `rescuer-${exp.deskId}-${Date.now().toString(36)}`,
      deskId: exp.deskId,
      monitorPx: exp.monitorPx,
      x: pos.x,
      y: pos.y,
      tx: spawn.tx,
      ty: spawn.ty,
      facing: "right",
      path: [],
      spraying: false,
      sprayTimer: 2.5,
      exiting: false,
      reaction: "🧯 ¡Mantenimiento en camino!",
      reactionTimer: 3.2,
      appearance: getDecoratorNpcAppearance(1),
    };
    this.navigatePointEntity(rescuer, targetTile);
    this.tempRescuers.push(rescuer);
  }

  private emitExtinguisherFoam(fromX: number, fromY: number, monitorPx: { x: number; y: number }, dt: number): void {
    if (Math.random() >= dt * 28) return;
    const targetX = monitorPx.x + 5;
    const targetY = monitorPx.y + 3;
    const dx = targetX - fromX;
    const dy = targetY - (fromY - 8);
    const dist = Math.max(1, Math.hypot(dx, dy));
    const speed = 36 + Math.random() * 18;
    const life = 0.35 + Math.random() * 0.25;
    this.pushParticle({
      x: fromX + (dx / dist) * 5,
      y: fromY - 8 + (dy / dist) * 5,
      vx: (dx / dist) * speed + (Math.random() - 0.5) * 14,
      vy: (dy / dist) * speed + (Math.random() - 0.5) * 12,
      gravity: 14,
      life,
      maxLife: life,
      color: Math.random() < 0.55 ? "#f8fafc" : "#e2e8f0",
      size: Math.random() < 0.4 ? 3 : 2,
    });
  }

  private update(dt: number): void {
    // Tick global prop/sign timers
    if (this.explosionFlashTimer > 0) {
      this.explosionFlashTimer = Math.max(0, this.explosionFlashTimer - dt);
    }
    if (this.odooStampTimer > 0) {
      this.odooStampTimer = Math.max(0, this.odooStampTimer - dt);
    }
    if (this.fireDrillTimer > 0) {
      this.fireDrillTimer = Math.max(0, this.fireDrillTimer - dt);
    }
    if (this.ciscoRackBoostTimer > 0) {
      this.ciscoRackBoostTimer = Math.max(0, this.ciscoRackBoostTimer - dt);
    }
    if (this.gossipCooldown > 0) {
      this.gossipCooldown = Math.max(0, this.gossipCooldown - dt);
    }
    if (this.blackoutFlashTimer > 0) {
      this.blackoutFlashTimer = Math.max(0, this.blackoutFlashTimer - dt);
    }
    if (this.blackoutCooldown > 0) {
      this.blackoutCooldown = Math.max(0, this.blackoutCooldown - dt);
    }
    if (this.auditorCooldown > 0) {
      this.auditorCooldown = Math.max(0, this.auditorCooldown - dt);
    }
    if (this.xeroxJamCooldown > 0) {
      this.xeroxJamCooldown = Math.max(0, this.xeroxJamCooldown - dt);
    }
    if (this.pingPongCooldown > 0) {
      this.pingPongCooldown = Math.max(0, this.pingPongCooldown - dt);
    }
    if (this.skyHorizonDemoTimer > 0) {
      this.skyHorizonDemoTimer = Math.max(0, this.skyHorizonDemoTimer - dt);
    }
    if (this.birthdayDemoTimer > 0) {
      this.birthdayDemoTimer = Math.max(0, this.birthdayDemoTimer - dt);
    }
    if (this.techRoomCooldown > 0) {
      this.techRoomCooldown = Math.max(0, this.techRoomCooldown - dt);
    }
    if (this.roomba.demoTimer > 0) {
      this.roomba.demoTimer = Math.max(0, this.roomba.demoTimer - dt);
    }
    if (this.roomba.petRideCooldown > 0) {
      this.roomba.petRideCooldown = Math.max(0, this.roomba.petRideCooldown - dt);
    }

    // #8 Blackout fail-safe timer + rare storm/tornado auto-blackout
    if (this.blackoutActive) {
      this.blackoutTimer = Math.max(0, this.blackoutTimer - dt);
      if (this.blackoutTimer === 0) {
        this.blackoutActive = false;
        this.blackoutFlashTimer = 0.45;
        this.blackoutRescuerId = null;
      }
    } else if (
      (this.weatherCondition === "storm" || this.weatherCondition === "tornado") &&
      this.blackoutCooldown <= 0 &&
      Math.random() < 0.015 * dt
    ) {
      this.triggerBlackout();
    }

    // #10 Rare ambient Xerox paper jam + #12 Ping-Pong match + #15 Tech room visit
    if (!this.xeroxJammed && this.xeroxJamCooldown <= 0 && Math.random() < 0.008 * dt) {
      this.triggerXeroxJam();
    }
    if (!this.pingPongSession && this.pingPongCooldown <= 0) {
      const ppChance = this.isCasualFriday && this.dayPeriod === "afternoon" ? 0.035 : 0.007;
      if (Math.random() < ppChance * dt) {
        this.triggerPingPongMatch();
      }
    } else if (this.pingPongSession) {
      this.pingPongSession.timer -= dt;
      const leftA = Array.from(this.actors.values()).find((a) => a.id === this.pingPongSession?.leftId);
      const rightA = Array.from(this.actors.values()).find((a) => a.id === this.pingPongSession?.rightId);
      if (
        this.pingPongSession.timer <= 0 ||
        !leftA ||
        !rightA ||
        this.effectiveStatus(leftA) !== "idle" ||
        this.effectiveStatus(rightA) !== "idle"
      ) {
        this.cancelPingPongMatch();
      }
    }
    if (!this.techRoomActorId && this.techRoomCooldown <= 0 && Math.random() < 0.009 * dt) {
      this.triggerTechRoomVisit();
    }
    if (this.isBirthdayToday() && Math.random() < dt * 2.4) {
      const cols = ["#ec4899", "#38bdf8", "#facc15", "#4ade80", "#a855f7"];
      this.pushParticle({
        x: 32 * 16 + (Math.random() - 0.5) * 44,
        y: 5 * 16 + Math.random() * 14,
        vx: (Math.random() - 0.5) * 14,
        vy: -8 - Math.random() * 10,
        gravity: 22,
        life: 0.9,
        maxLife: 0.9,
        color: cols[Math.floor(Math.random() * cols.length)],
        size: 2,
      });
    }

    // #16 Night/Calm Roomba hallway patrol + Office Pet Ride Meme!
    const wantRoomba = this.roomba.demoTimer > 0 || this.dayPeriod === "night" || this.calmIdleSec > 25;
    this.roomba.active = wantRoomba;
    if (this.roomba.active) {
      this.roomba.x += this.roomba.vx * dt;
      this.roomba.y += this.roomba.vy * dt;
      if (this.roomba.x < 120) {
        this.roomba.x = 120;
        this.roomba.vx = Math.abs(this.roomba.vx);
      } else if (this.roomba.x > 406) {
        this.roomba.x = 406;
        this.roomba.vx = -Math.abs(this.roomba.vx);
      }
      if (this.roomba.y < 168) {
        this.roomba.y = 168;
        this.roomba.vy = Math.abs(this.roomba.vy);
      } else if (this.roomba.y > 184) {
        this.roomba.y = 184;
        this.roomba.vy = -Math.abs(this.roomba.vy);
      }
      if (this.roomba.petRiding) {
        this.roomba.petRideTimer -= dt;
        if (this.officePetKind === "none" || this.petState.startledTimer > 0 || this.roomba.petRideTimer <= 0) {
          this.roomba.petRiding = false;
          this.roomba.petRideCooldown = 16;
          this.petState.roamTimer = 3.5;
        } else {
          this.petOutsidePatio = false;
          this.petPatioTarget = null;
          this.petState.path = [];
          this.petState.sleeping = false;
          this.petState.x = this.roomba.x;
          this.petState.y = this.roomba.y - 4;
          this.petState.facing = this.roomba.vx >= 0 ? "right" : "left";
          if (Math.random() < dt * 2.2) {
            this.pushParticle({
              x: this.roomba.x + (Math.random() - 0.5) * 6,
              y: this.roomba.y - 12,
              vx: (Math.random() - 0.5) * 8,
              vy: -12,
              life: 0.55,
              maxLife: 0.55,
              color: "#f472b6",
              size: 2,
            });
          }
        }
      } else if (
        this.officePetKind !== "none" &&
        !this.petOutsidePatio &&
        !this.petState.sleeping &&
        this.petState.startledTimer <= 0 &&
        this.roomba.petRideCooldown <= 0 &&
        Math.hypot(this.petState.x - this.roomba.x, this.petState.y - this.roomba.y) <= 28
      ) {
        this.roomba.petRiding = true;
        this.roomba.petRideTimer = 4.8;
      }
    } else if (this.roomba.petRiding) {
      this.roomba.petRiding = false;
    }

    this.tickWaterCoolerGossip(dt);

    if (this.deliveryTableTimer > 0) {
      this.deliveryTableTimer = Math.max(0, this.deliveryTableTimer - dt);
      if (this.deliveryTableTimer === 0 && !this.courierNpc) {
        this.deliveryKind = null;
        this.saltenasDispatchedForDelivery = false;
      }
    }
    for (const [plantId, rem] of Object.entries(this.bloomedPlants)) {
      const next = rem - dt;
      if (next <= 0) {
        delete this.bloomedPlants[plantId];
      } else {
        this.bloomedPlants[plantId] = next;
      }
    }
    for (let i = this.propReactions.length - 1; i >= 0; i--) {
      this.propReactions[i].timer -= dt;
      if (this.propReactions[i].timer <= 0) {
        this.propReactions.splice(i, 1);
      }
    }

    // Update #9 Visiting Regional Auditor NPC (Gerencia -> Cisco -> Odoo -> Exit, zero text bubbles!)
    if (this.auditorNpc) {
      const aud = this.auditorNpc;
      const tourStops: GridPoint[] = [
        OFFICE_POIS.bossGuestLeft,
        OFFICE_POIS.ciscoRack,
        OFFICE_POIS.odooHotDesk2,
      ];
      if (aud.path.length > 0) {
        const nextTile = aud.path[0];
        const targetPx = tileCenterPx(nextTile.tx, nextTile.ty);
        const dx = targetPx.x - aud.x;
        const dy = targetPx.y - aud.y;
        const dist = Math.hypot(dx, dy);
        if (Math.abs(dx) > Math.abs(dy)) {
          aud.facing = dx < 0 ? "left" : "right";
        } else if (dist > 0.5) {
          aud.facing = dy < 0 ? "up" : "down";
        }
        const step = 58 * dt;
        if (dist <= step) {
          aud.x = targetPx.x;
          aud.y = targetPx.y;
          aud.tx = nextTile.tx;
          aud.ty = nextTile.ty;
          aud.path.shift();
          if (aud.path.length === 0) {
            if (aud.stage === "arriving_outside") {
              aud.stage = "touring";
              aud.stopIndex = 0;
              aud.tx = OFFICE_POIS.mainEntranceDoor.tx;
              aud.ty = OFFICE_POIS.mainEntranceDoor.ty;
              this.navigatePointEntity(aud, tourStops[0]);
            } else if (aud.stage === "touring") {
              aud.stage = "inspecting";
              aud.inspectTimer = 2.4;
              aud.facing = tourStops[aud.stopIndex]?.facing ?? "up";
            } else if (aud.stage === "leaving") {
              aud.stage = "leaving_outside";
              aud.path = [{ tx: -3.5, ty: OFFICE_POIS.mainEntranceDoor.ty }];
            } else if (aud.stage === "leaving_outside") {
              this.auditorNpc = null;
            }
          }
        } else {
          aud.x += (dx / dist) * step;
          aud.y += (dy / dist) * step;
        }
      } else if (aud.stage === "inspecting") {
        aud.inspectTimer -= dt;
        if (Math.random() < dt * 5) {
          this.pushParticle({
            x: aud.x + (Math.random() - 0.5) * 12,
            y: aud.y - 22,
            vx: (Math.random() - 0.5) * 16,
            vy: -12 - Math.random() * 10,
            life: 0.55,
            maxLife: 0.55,
            color: aud.verdict === "panic" ? "#ef4444" : "#facc15",
            size: 2,
          });
        }
        if (aud.inspectTimer <= 0) {
          aud.stopIndex++;
          if (aud.stopIndex < tourStops.length) {
            aud.stage = "touring";
            this.navigatePointEntity(aud, tourStops[aud.stopIndex]);
          } else {
            aud.stage = "leaving";
            this.navigatePointEntity(aud, OFFICE_POIS.mainEntranceDoor);
          }
        }
      }
    }

    // Update #19 / #24 Salteñas / Pizza / Hardware Delivery Courier NPC
    if (this.courierNpc) {
      const c = this.courierNpc;
      if (c.reactionTimer > 0) {
        c.reactionTimer = Math.max(0, c.reactionTimer - dt);
        if (c.reactionTimer === 0) c.reaction = null;
      }
      if (c.path.length > 0) {
        const nextTile = c.path[0];
        const targetPx = tileCenterPx(nextTile.tx, nextTile.ty);
        const dx = targetPx.x - c.x;
        const dy = targetPx.y - c.y;
        const dist = Math.hypot(dx, dy);
        if (Math.abs(dx) > Math.abs(dy)) {
          c.facing = dx < 0 ? "left" : "right";
        } else if (dist > 0.5) {
          c.facing = dy < 0 ? "up" : "down";
        }
        const step = 68 * dt;
        if (dist <= step) {
          c.x = targetPx.x;
          c.y = targetPx.y;
          c.tx = nextTile.tx;
          c.ty = nextTile.ty;
          c.path.shift();
          if (c.path.length === 0) {
            if (c.phase === "arriving_outside") {
              c.phase = "arriving";
              c.tx = OFFICE_POIS.mainEntranceDoor.tx;
              c.ty = OFFICE_POIS.mainEntranceDoor.ty;
              this.navigatePointEntity(
                c,
                c.kind === "hardware" ? OFFICE_POIS.receptionFront : OFFICE_POIS.breakTableA,
              );
            } else if (c.phase === "arriving") {
              c.phase = "waiting";
              if (c.kind === "hardware") {
                c.waitTimer = 1.6;
                this.hardwareBoxPresent = true;
                this.dispatchHardwarePickup();
              } else {
                c.waitTimer = 3.5;
                this.deliveryTableTimer = 26;
                c.reaction = c.kind === "saltenas" ? "🥟 ¡En la mesa del break!" : "🍕 ¡Pizza servida!";
                c.reactionTimer = 3.2;
                if (c.kind === "saltenas" && !this.saltenasDispatchedForDelivery) {
                  this.saltenasDispatchedForDelivery = true;
                  this.dispatchSaltenasMerienda();
                }
              }
            } else if (c.phase === "leaving") {
              c.phase = "leaving_outside";
              c.path = [
                { tx: -1.5, ty: OFFICE_POIS.mainEntranceDoor.ty },
                { tx: -1.5, ty: 21 },
                { tx: -5, ty: 21 },
              ];
            } else if (c.phase === "leaving_outside") {
              this.courierNpc = null;
            }
          }
        } else {
          c.x += (dx / dist) * step;
          c.y += (dy / dist) * step;
        }
      } else if (c.phase === "waiting") {
        c.waitTimer -= dt;
        if (c.waitTimer <= 0) {
          c.phase = "leaving";
          c.reaction = "👋 ¡Provecho!";
          c.reactionTimer = 2.6;
          this.navigatePointEntity(c, OFFICE_POIS.mainEntranceDoor);
        }
      } else if (c.phase === "arriving") {
        c.phase = "waiting";
        if (c.kind === "hardware") {
          c.waitTimer = 1.6;
          this.hardwareBoxPresent = true;
          this.dispatchHardwarePickup();
        } else {
          c.waitTimer = 3.2;
          this.deliveryTableTimer = 26;
          if (c.kind === "saltenas" && !this.saltenasDispatchedForDelivery) {
            this.saltenasDispatchedForDelivery = true;
            this.dispatchSaltenasMerienda();
          }
        }
      } else {
        this.courierNpc = null;
      }
    }

    // #8 Parking lot animated cars (Lunch departure/return & Reinforcement visitor car)
    if (this.lunchCarState === "leaving") {
      this.lunchCarX -= 46 * dt;
      if (this.lunchCarX <= -54) {
        this.lunchCarX = -54;
        this.lunchCarState = "away";
      }
    } else if (this.lunchCarState === "away") {
      if (this.lunchCarReturnTimer > 0) {
        this.lunchCarReturnTimer = Math.max(0, this.lunchCarReturnTimer - dt);
        if (this.lunchCarReturnTimer === 0) {
          this.lunchCarState = "returning";
        }
      } else if (!this.isBoliviaLunchHour) {
        this.lunchCarState = "returning";
      }
    } else if (this.lunchCarState === "returning") {
      this.lunchCarX += 46 * dt;
      if (this.lunchCarX >= 38) {
        this.lunchCarX = 38;
        this.lunchCarState = "parked";
      }
    }

    if (this.reinforcementCarState === "arriving") {
      this.reinforcementCarX += 48 * dt;
      if (this.reinforcementCarX >= 38) {
        this.reinforcementCarX = 38;
        this.reinforcementCarState = "parked";
      }
    } else if (this.reinforcementCarState === "parked") {
      const hasTemp = Array.from(this.actors.values()).some((a) => !a.exiting && Boolean(a.agent.isTemporary));
      if (!hasTemp) {
        this.reinforcementCarHoldTimer = Math.max(0, this.reinforcementCarHoldTimer - dt);
        if (this.reinforcementCarHoldTimer === 0) {
          this.reinforcementCarState = "leaving";
        }
      }
    } else if (this.reinforcementCarState === "leaving") {
      this.reinforcementCarX -= 46 * dt;
      if (this.reinforcementCarX <= -56) {
        this.reinforcementCarX = -56;
        this.reinforcementCarState = "hidden";
      }
    }

    // #13 TV mode override decay & #14 Coffee refill timer decay
    if (this.tvModeOverrideTimer > 0) {
      this.tvModeOverrideTimer = Math.max(0, this.tvModeOverrideTimer - dt);
      if (this.tvModeOverrideTimer === 0) {
        this.tvModeOverride = null;
      }
    }
    if (this.coffeeRefillTimer > 0) {
      this.coffeeRefillTimer = Math.max(0, this.coffeeRefillTimer - dt);
    }

    // Update #15 Office Pet (🐶 Dog / 🐱 Cat / 🦜 Lorito Cruceño — indoor patrol + sunny patio stroll + rain sprint!)
    if (this.officePetKind !== "none" && !this.roomba.petRiding) {
      const pet = this.petState;
      const fairWeatherOut =
        this.dayPeriod !== "night" &&
        (this.weatherCondition === "clear" ||
          this.weatherCondition === "partly_cloudy" ||
          this.weatherCondition === "cloudy" ||
          this.weatherCondition === "windy" ||
          this.weatherCondition === "rainbow" ||
          this.weatherCondition === "heatwave");

      if (pet.reactionTimer > 0) {
        pet.reactionTimer = Math.max(0, pet.reactionTimer - dt);
        if (pet.reactionTimer === 0) pet.reaction = null;
      }
      if (pet.startledTimer > 0) {
        pet.startledTimer = Math.max(0, pet.startledTimer - dt);
      }

      // If pet is outside on the sunny patio and rain/storm/bad weather starts, sprint/fly straight back inside!
      if (this.petOutsidePatio && (!fairWeatherOut || !this.parkingUnlocked)) {
        const doorPx = tileCenterPx(OFFICE_POIS.mainEntranceDoor.tx, OFFICE_POIS.mainEntranceDoor.ty);
        pet.sleeping = false;
        pet.startledTimer = Math.max(pet.startledTimer, 1.4);
        this.petPatioTarget = { x: doorPx.x + 12, y: doorPx.y };
      }

      if (this.petOutsidePatio && this.petPatioTarget) {
        pet.sleeping = false;
        const dx = this.petPatioTarget.x - pet.x;
        const dy = this.petPatioTarget.y - pet.y;
        const dist = Math.hypot(dx, dy);
        if (Math.abs(dx) > Math.abs(dy)) {
          pet.facing = dx < 0 ? "left" : "right";
        } else if (dist > 0.5) {
          pet.facing = dy < 0 ? "up" : "down";
        }
        const speed = !fairWeatherOut ? 84 : this.officePetKind === "parrot" ? 54 : 38;
        const step = speed * dt;
        if (dist <= step) {
          pet.x = this.petPatioTarget.x;
          pet.y = this.petPatioTarget.y;
          if (pet.x >= 10) {
            // Re-entered the office safely!
            this.petOutsidePatio = false;
            this.petPatioTarget = null;
            pet.tx = OFFICE_POIS.mainEntranceDoor.tx;
            pet.ty = OFFICE_POIS.mainEntranceDoor.ty;
            this.navigatePointEntity(pet, OFFICE_POIS.sofa);
          } else {
            this.petPatioTarget = null;
            pet.roamTimer = 3.5 + Math.random() * 4;
          }
        } else {
          pet.x += (dx / dist) * step;
          pet.y += (dy / dist) * step;
        }
      } else if (this.petOutsidePatio) {
        pet.roamTimer -= dt;
        if (pet.roamTimer <= 0) {
          if (Math.random() < 0.45) {
            // Head back inside after enjoying the sun
            const doorPx = tileCenterPx(OFFICE_POIS.mainEntranceDoor.tx, OFFICE_POIS.mainEntranceDoor.ty);
            this.petPatioTarget = { x: doorPx.x + 12, y: doorPx.y };
          } else {
            this.petPatioTarget = {
              x: -18 - Math.random() * 78,
              y: 185 + Math.random() * 75,
            };
          }
        }
      } else if (pet.path.length > 0) {
        pet.sleeping = false;
        const nextTile = pet.path[0];
        const targetPx = tileCenterPx(nextTile.tx, nextTile.ty);
        const dx = targetPx.x - pet.x;
        const dy = targetPx.y - pet.y;
        const dist = Math.hypot(dx, dy);
        if (Math.abs(dx) > Math.abs(dy)) {
          pet.facing = dx < 0 ? "left" : "right";
        } else if (dist > 0.5) {
          pet.facing = dy < 0 ? "up" : "down";
        }
        const step = (pet.startledTimer > 0 ? 72 : this.officePetKind === "parrot" ? 46 : 34) * dt;
        if (dist <= step) {
          pet.x = targetPx.x;
          pet.y = targetPx.y;
          pet.tx = nextTile.tx;
          pet.ty = nextTile.ty;
          pet.path.shift();
          if (pet.path.length === 0) {
            if (
              this.parkingUnlocked &&
              fairWeatherOut &&
              pet.tx === OFFICE_POIS.mainEntranceDoor.tx &&
              pet.ty === OFFICE_POIS.mainEntranceDoor.ty
            ) {
              // Step/fly right out onto the sunny parking patio!
              this.petOutsidePatio = true;
              this.petPatioTarget = { x: -24 - Math.random() * 64, y: 196 + Math.random() * 54 };
            } else {
              pet.roamTimer = 4 + Math.random() * 5;
            }
          }
        } else {
          pet.x += (dx / dist) * step;
          pet.y += (dy / dist) * step;
        }
      } else if (pet.startledTimer <= 0) {
        pet.roamTimer -= dt;
        if (pet.roamTimer <= 0) {
          if (!pet.sleeping && Math.random() < 0.42) {
            pet.sleeping = true;
            pet.roamTimer = 8 + Math.random() * 6;
          } else {
            pet.sleeping = false;
            if (this.parkingUnlocked && fairWeatherOut && Math.random() < 0.34) {
              // Head to the entrance door to stroll/fly out to the sunny patio!
              this.navigatePointEntity(pet, OFFICE_POIS.mainEntranceDoor);
              pet.roamTimer = 6;
            } else {
              const petSpots = [
                OFFICE_POIS.sofa,
                OFFICE_POIS.waterCoolerLeft,
                OFFICE_POIS.bossGuestLeft,
                OFFICE_POIS.receptionFront,
                OFFICE_POIS.breakTableB,
              ];
              const nextSpot = petSpots[Math.floor(Math.random() * petSpots.length)];
              this.navigatePointEntity(pet, nextSpot);
              pet.roamTimer = 5 + Math.random() * 5;
            }
          }
        }
      }

      // #16 Check if an idle stationary coworker is right next to the pet to lean down & pet it!
      if (!this.petOutsidePatio && pet.startledTimer <= 0 && !pet.sleeping) {
        for (const actor of this.actors.values()) {
          if (actor.exiting || actor.onLunchOutside || actor.path.length > 0) continue;
          if (actor.agent.zone === "automatizaciones" || this.effectiveStatus(actor) !== "idle") continue;
          if (actor.petCooldown > 0 || actor.petAnimalTimer > 0) continue;
          if (Math.hypot(actor.x - pet.x, actor.y - pet.y) <= 28) {
            this.triggerPettingInteraction(actor);
            break;
          }
        }
      }
    }

    // Rare Jello Stapler Easter egg (~0.04/min during idle)
    if (this.jelloDeskId === null && Math.random() < (0.04 / 60) * dt) {
      const idleDesks = Array.from(this.actors.values()).filter(
        (a) =>
          !a.exiting &&
          !a.onLunchOutside &&
          a.deskId !== "desk-principal-boss" &&
          Boolean(DESK_STATIONS[a.deskId]) &&
          this.effectiveStatus(a) === "idle" &&
          !this.deskExplosions.has(a.deskId),
      );
      if (idleDesks.length > 0) {
        this.jelloDeskId = idleDesks[Math.floor(Math.random() * idleDesks.length)].deskId;
      }
    }

    if (this.isBoliviaLunchHour) {
      this.lunchEvalTimer -= dt;
      if (this.lunchEvalTimer <= 0) {
        this.lunchEvalTimer = 2.5;
        this.evaluateBoliviaLunchBreak();
      }
    }

    // 1. Update Conference Room TV bouncing DVD logo (#17 group celebration on corner hit!)
    this.dvdX += this.dvdVx * dt;
    this.dvdY += this.dvdVy * dt;
    const minX = 21 * 16 + 7;
    const maxX = 21 * 16 + 21;
    const minY = 3 * 16 - 3;
    const maxY = 3 * 16 + 5;
    let hitX = false;
    let hitY = false;
    if (this.dvdX <= minX || this.dvdX >= maxX) {
      this.dvdVx *= -1;
      this.dvdX = Math.max(minX, Math.min(maxX, this.dvdX));
      hitX = true;
    }
    if (this.dvdY <= minY || this.dvdY >= maxY) {
      this.dvdVy *= -1;
      this.dvdY = Math.max(minY, Math.min(maxY, this.dvdY));
      hitY = true;
    }
    if (hitX || hitY) {
      const colors = ["#38bdf8", "#f43f5e", "#4ade80", "#facc15", "#c084fc"];
      this.dvdColor = colors[Math.floor(Math.random() * colors.length)];
      if (hitX && hitY) {
        this.celebrateDvdCornerHit();
      }
    }

    // 2. Update multi-stage desk computer explosions, electric sparks, smoke plumes & extinguisher dispatch
    const smokePalette = ["#334155", "#64748b", "#94a3b8"];
    const emberPalette = ["#fef08a", "#facc15", "#fb923c", "#ef4444"];
    for (const [deskId, exp] of this.deskExplosions.entries()) {
      exp.elapsed += dt;
      if (exp.elapsed >= 4.5 && !exp.extinguisherDispatched) {
        exp.extinguisherDispatched = true;
        this.dispatchExtinguisherRescue(exp);
      }

      if (exp.elapsed < 1.6) {
        // Stage 1 (0.0s – 1.6s): blazing fireball embers + initial dark smoke
        if (Math.random() < dt * 14) {
          const angle = -Math.PI * (0.15 + Math.random() * 0.7);
          const spd = 18 + Math.random() * 34;
          this.pushParticle({
            x: exp.monitorPx.x + 2 + Math.random() * 6,
            y: exp.monitorPx.y + 2,
            vx: Math.cos(angle) * spd,
            vy: Math.sin(angle) * spd,
            gravity: 30,
            life: 0.45 + Math.random() * 0.4,
            maxLife: 0.85,
            color: emberPalette[Math.floor(Math.random() * emberPalette.length)],
            size: Math.random() < 0.4 ? 3 : 2,
          });
        }
        if (exp.elapsed >= 0.35 && Math.random() < dt * 8) {
          this.pushParticle({
            x: exp.monitorPx.x + 1 + Math.random() * 8,
            y: exp.monitorPx.y - 2,
            vx: (Math.random() - 0.5) * 9,
            vy: -14 - Math.random() * 10,
            life: 0.9 + Math.random() * 0.5,
            maxLife: 1.4,
            color: "#334155",
            size: 3,
          });
        }
      } else if (exp.elapsed < 5.2) {
        // Stage 2 (1.6s – 5.2s): rising dark/grey smoke puffs + periodic yellow/blue electric short-circuit sparks
        if (Math.random() < dt * 11) {
          this.pushParticle({
            x: exp.monitorPx.x + 1 + Math.random() * 8,
            y: exp.monitorPx.y - 4,
            vx: (Math.random() - 0.5) * 9,
            vy: -13 - Math.random() * 10,
            life: 1.0 + Math.random() * 0.6,
            maxLife: 1.6,
            color: smokePalette[Math.floor(Math.random() * smokePalette.length)],
            size: Math.random() < 0.55 ? 3 : 2,
          });
        }
        if (Math.random() < dt * 7.5) {
          this.pushParticle({
            x: exp.monitorPx.x + 2 + Math.random() * 6,
            y: exp.monitorPx.y + 1 + Math.random() * 4,
            vx: (Math.random() - 0.5) * 44,
            vy: -14 - Math.random() * 24,
            gravity: 58,
            life: 0.3 + Math.random() * 0.32,
            maxLife: 0.62,
            color: Math.random() < 0.48 ? "#38bdf8" : "#facc15",
            size: 2,
          });
        }
      } else if (exp.elapsed < exp.duration) {
        // Stage 3 (5.2s+): charred cracked monitor smoking gently before extinguisher/recovery
        const fadeFactor = Math.max(0.25, 1 - (exp.elapsed - 5.2) / 4.3);
        if (Math.random() < dt * 5.5 * fadeFactor) {
          this.pushParticle({
            x: exp.monitorPx.x + 2 + Math.random() * 6,
            y: exp.monitorPx.y - 1,
            vx: (Math.random() - 0.5) * 6,
            vy: -9 - Math.random() * 6,
            life: 0.95 + Math.random() * 0.45,
            maxLife: 1.4,
            color: Math.random() < 0.5 ? "#64748b" : "#94a3b8",
            size: 2,
          });
        }
      }
      if (exp.elapsed >= exp.duration) {
        this.deskExplosions.delete(deskId);
      }
    }

    // 3. Update floating pixel particles (strictly capped at 120 max for feather-light CPU)
    if (this.particles.length > PixelOfficeSimulation.MAX_PARTICLES) {
      this.particles.splice(0, this.particles.length - PixelOfficeSimulation.MAX_PARTICLES);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      if (p.gravity) {
        p.vy += p.gravity * dt;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }

    // 3b. Update 2 Progressive Seasonal Decorator NPCs
    for (let i = this.decoratorNpcs.length - 1; i >= 0; i--) {
      const npc = this.decoratorNpcs[i];
      if (npc.reactionTimer > 0) {
        npc.reactionTimer = Math.max(0, npc.reactionTimer - dt);
        if (npc.reactionTimer === 0) npc.reaction = null;
      }
      if (npc.path.length > 0) {
        const nextTile = npc.path[0];
        const targetPx = tileCenterPx(nextTile.tx, nextTile.ty);
        const dx = targetPx.x - npc.x;
        const dy = targetPx.y - npc.y;
        const dist = Math.hypot(dx, dy);
        if (Math.abs(dx) > Math.abs(dy)) {
          npc.facing = dx < 0 ? "left" : "right";
        } else if (dist > 0.5) {
          npc.facing = dy < 0 ? "up" : "down";
        }
        const step = 62 * dt;
        if (dist <= step) {
          npc.x = targetPx.x;
          npc.y = targetPx.y;
          npc.tx = nextTile.tx;
          npc.ty = nextTile.ty;
          npc.path.shift();
          if (npc.path.length === 0) {
            if (npc.exiting) {
              this.decoratorNpcs.splice(i, 1);
              continue;
            }
            const spot = DECORATOR_SPOTS[npc.targetIdx % DECORATOR_SPOTS.length];
            npc.facing = spot.facing ?? "down";
            npc.routineTimer = 3.2 + Math.random() * 1.8;
            npc.reaction = this.pickDecoratorMessage(npc.targetIdx + npc.id);
            npc.reactionTimer = 3.6;
          }
        } else {
          npc.x += (dx / dist) * step;
          npc.y += (dy / dist) * step;
        }
      } else {
        if (npc.exiting) {
          this.decoratorNpcs.splice(i, 1);
          continue;
        }
        // Emit lively festive work sparkles above their hands while actively hanging/fixing decor!
        if (Math.random() < dt * 6) {
          const sparkPalette =
            this.seasonalEventId === "santa_cruz_24sep"
              ? ["#16a34a", "#ffffff", "#ec4899"]
              : this.seasonalEventId === "patria_bo_6ago"
                ? ["#dc2626", "#facc15", "#16a34a"]
                : this.seasonalEventId === "halloween"
                  ? ["#f97316", "#a855f7", "#fef08a"]
                  : ["#facc15", "#ef4444", "#38bdf8", "#4ade80"];
          this.pushParticle({
            x: npc.x + (Math.random() - 0.5) * 14,
            y: npc.y - 21 + (Math.random() - 0.5) * 4,
            vx: (Math.random() - 0.5) * 20,
            vy: -14 - Math.random() * 12,
            gravity: 34,
            life: 0.4 + Math.random() * 0.35,
            maxLife: 0.75,
            color: sparkPalette[Math.floor(Math.random() * sparkPalette.length)],
            size: 2,
          });
        }
        npc.routineTimer -= dt;
        if (npc.routineTimer <= 0) {
          npc.targetIdx = (npc.targetIdx + 2 + npc.id) % DECORATOR_SPOTS.length;
          npc.reaction = this.pickDecoratorMessage(npc.targetIdx + npc.id);
          npc.reactionTimer = 3.2;
          this.navigatePointEntity(npc, DECORATOR_SPOTS[npc.targetIdx]);
        }
      }
    }

    // 3c. Update temporary maintenance extinguisher rescuers
    for (let i = this.tempRescuers.length - 1; i >= 0; i--) {
      const r = this.tempRescuers[i];
      if (r.reactionTimer > 0) {
        r.reactionTimer = Math.max(0, r.reactionTimer - dt);
        if (r.reactionTimer === 0) r.reaction = null;
      }
      if (r.path.length > 0) {
        const nextTile = r.path[0];
        const targetPx = tileCenterPx(nextTile.tx, nextTile.ty);
        const dx = targetPx.x - r.x;
        const dy = targetPx.y - r.y;
        const dist = Math.hypot(dx, dy);
        if (Math.abs(dx) > Math.abs(dy)) {
          r.facing = dx < 0 ? "left" : "right";
        } else if (dist > 0.5) {
          r.facing = dy < 0 ? "up" : "down";
        }
        const step = 82 * dt;
        if (dist <= step) {
          r.x = targetPx.x;
          r.y = targetPx.y;
          r.tx = nextTile.tx;
          r.ty = nextTile.ty;
          r.path.shift();
          if (r.path.length === 0) {
            if (r.exiting) {
              this.tempRescuers.splice(i, 1);
              continue;
            }
            r.spraying = true;
            r.sprayTimer = 2.5;
            r.facing = this.facingTowardPx(r.x, r.y, r.monitorPx.x + 5, r.monitorPx.y + 4);
            r.reaction = "🧯 ¡Apagando incendio!";
            r.reactionTimer = 2.8;
          }
        } else {
          r.x += (dx / dist) * step;
          r.y += (dy / dist) * step;
        }
      } else if (r.spraying) {
        this.emitExtinguisherFoam(r.x, r.y, r.monitorPx, dt);
        r.sprayTimer -= dt;
        if (r.sprayTimer <= 0) {
          r.spraying = false;
          r.exiting = true;
          this.deskExplosions.delete(r.deskId);
          r.reaction = "🔧 ¡Monitor nuevo!";
          r.reactionTimer = 2.6;
          this.navigatePointEntity(r, OFFICE_POIS.mainEntranceDoor);
        }
      } else if (r.exiting) {
        this.tempRescuers.splice(i, 1);
      }
    }

    // 4. Update actors
    for (const [actorKey, actor] of this.actors.entries()) {
      if (actor.overrideTimer > 0) {
        actor.overrideTimer = Math.max(0, actor.overrideTimer - dt);
      }
      if (actor.bulbFlashTimer > 0) {
        actor.bulbFlashTimer = Math.max(0, actor.bulbFlashTimer - dt);
      }
      if (actor.celebrateTimer > 0) {
        actor.celebrateTimer = Math.max(0, actor.celebrateTimer - dt);
      }
      if (actor.lunchCooldownTimer > 0) {
        actor.lunchCooldownTimer = Math.max(0, actor.lunchCooldownTimer - dt);
      }
      if (actor.rerouteCooldown > 0) {
        actor.rerouteCooldown = Math.max(0, actor.rerouteCooldown - dt);
      }
      if (actor.priorityReactionTimer > 0) {
        actor.priorityReactionTimer = Math.max(0, actor.priorityReactionTimer - dt);
      }
      if (actor.sootTimer > 0) {
        actor.sootTimer = Math.max(0, actor.sootTimer - dt);
      }
      if (actor.shockedGazeTimer > 0) {
        actor.shockedGazeTimer = Math.max(0, actor.shockedGazeTimer - dt);
      }
      if (actor.stretchTimer > 0) {
        actor.stretchTimer = Math.max(0, actor.stretchTimer - dt);
      }
      if (actor.stretchCooldown > 0) {
        actor.stretchCooldown = Math.max(0, actor.stretchCooldown - dt);
      }
      if (actor.sipTimer > 0) {
        actor.sipTimer = Math.max(0, actor.sipTimer - dt);
      }
      if (actor.sipCooldown > 0) {
        actor.sipCooldown = Math.max(0, actor.sipCooldown - dt);
      }
      if (actor.watchCheckTimer > 0) {
        actor.watchCheckTimer = Math.max(0, actor.watchCheckTimer - dt);
      }
      if (actor.sweatDemoTimer > 0) {
        actor.sweatDemoTimer = Math.max(0, actor.sweatDemoTimer - dt);
      }
      if (actor.highFiveTimer > 0) {
        actor.highFiveTimer = Math.max(0, actor.highFiveTimer - dt);
      }
      if (actor.waveTimer > 0) {
        actor.waveTimer = Math.max(0, actor.waveTimer - dt);
      }
      if (actor.waveCooldown > 0) {
        actor.waveCooldown = Math.max(0, actor.waveCooldown - dt);
      }
      if (actor.petAnimalTimer > 0) {
        actor.petAnimalTimer = Math.max(0, actor.petAnimalTimer - dt);
      }
      if (actor.petCooldown > 0) {
        actor.petCooldown = Math.max(0, actor.petCooldown - dt);
      }
      if (actor.stampTimer > 0) {
        actor.stampTimer = Math.max(0, actor.stampTimer - dt);
        if (actor.stampTimer === 0 && actor.heldItem === "stamp") {
          actor.heldItem = "none";
        }
      }
      if (actor.creativeModeTimer > 0) {
        actor.creativeModeTimer = Math.max(0, actor.creativeModeTimer - dt);
        if (actor.creativeModeTimer === 0 && (actor.heldItem === "clapperboard" || actor.heldItem === "brush")) {
          actor.heldItem = "none";
        }
      }
      if (actor.rackInspectTimer > 0) {
        actor.rackInspectTimer = Math.max(0, actor.rackInspectTimer - dt);
        if (actor.rackInspectTimer === 0 && actor.heldItem === "flashlight") {
          actor.heldItem = "none";
        }
      }
      if (actor.annexWakeSparkTimer > 0) {
        actor.annexWakeSparkTimer = Math.max(0, actor.annexWakeSparkTimer - dt);
      }
      if (actor.turboTimer > 0) {
        actor.turboTimer = Math.max(0, actor.turboTimer - dt);
      }
      if (actor.chairSpinTimer > 0) {
        actor.chairSpinTimer = Math.max(0, actor.chairSpinTimer - dt);
      }
      if (actor.chairSpinCooldown > 0) {
        actor.chairSpinCooldown = Math.max(0, actor.chairSpinCooldown - dt);
      }
      if (actor.phoneCallTimer > 0) {
        actor.phoneCallTimer = Math.max(0, actor.phoneCallTimer - dt);
      }
      if (actor.paceThinkTimer > 0) {
        actor.paceThinkTimer = Math.max(0, actor.paceThinkTimer - dt);
      }
      if (actor.whiteboardTimer > 0) {
        actor.whiteboardTimer = Math.max(0, actor.whiteboardTimer - dt);
      }
      if (actor.weatherReactTimer > 0) {
        actor.weatherReactTimer = Math.max(0, actor.weatherReactTimer - dt);
        if (actor.weatherReactTimer === 0) {
          actor.weatherReactKind = null;
        }
      }
      if (actor.reactionTimer > 0) {
        actor.reactionTimer = Math.max(0, actor.reactionTimer - dt);
        if (actor.reactionTimer === 0) {
          actor.reaction = null;
        }
      }

      // Handle smooth door fade-out ONLY AFTER exiting actor physically arrived at mainEntranceDoor!
      if (actor.exiting && actor.path.length === 0) {
        actor.exitFade = Math.max(0, actor.exitFade - dt * 2.4);
        if (actor.exitFade <= 0) {
          this.actors.delete(actorKey);
        }
        continue;
      }

      // Skip autonomous updates while actor is outside on Bolivia lunch break
      if (actor.onLunchOutside) {
        continue;
      }

      const status = this.effectiveStatus(actor);
      const seat = actor.assignedSeat;

      // Clear sleepiness immediately if agent gets work, error, or walks
      if ((status !== "idle" || actor.path.length > 0) && actor.sleepyTimer > 0) {
        actor.sleepyTimer = 0;
      }

      // Hysteresis countdown: confirm idle really holds for 7s before going for coffee!
      if (!actor.exiting && actor.idleConfirmTimer > 0) {
        if (status !== "idle") {
          actor.idleConfirmTimer = 0;
        } else if (actor.routine !== "walking_deliver_report") {
          actor.idleConfirmTimer -= dt;
          if (actor.idleConfirmTimer <= 0) {
            actor.idleConfirmTimer = 0;
            this.startCoffeeRun(actor);
          }
        }
      }

      // Walk along BFS tile path with polite collision avoidance + #15 hallway wave + #25 sprint dust!
      if (actor.path.length > 0) {
        const nextTile = actor.path[0];
        const targetPx = tileCenterPx(nextTile.tx, nextTile.ty);
        const dx = targetPx.x - actor.x;
        const dy = targetPx.y - actor.y;
        const dist = Math.hypot(dx, dy);

        if (Math.abs(dx) > Math.abs(dy)) {
          actor.facing = dx < 0 ? "left" : "right";
        } else if (dist > 0.5) {
          actor.facing = dy < 0 ? "up" : "down";
        }

        const moveDirX = dist > 0.01 ? dx / dist : 0;
        const moveDirY = dist > 0.01 ? dy / dist : 0;
        let blockedByStationary = false;
        let blockedByWalker = false;

        if (!actor.exiting) {
          for (const other of this.actors.values()) {
            if (other === actor || other.exiting || other.onLunchOutside) continue;
            const ox = other.x - actor.x;
            const oy = other.y - actor.y;
            const od = Math.hypot(ox, oy);

            // #15 Quick hallway wave while walking closely past a coworker (pure gesture, zero text!)
            if (
              other.path.length > 0 &&
              od > 8 &&
              od < 28 &&
              actor.waveCooldown <= 0 &&
              other.waveCooldown <= 0 &&
              actor.heldItem === "none" &&
              other.heldItem === "none"
            ) {
              actor.waveTimer = 1.25;
              other.waveTimer = 1.25;
              actor.waveCooldown = 14;
              other.waveCooldown = 14;
            }

            if (other.path.length === 0) {
              if (
                actor.path.length > 1 &&
                other.tx === nextTile.tx &&
                other.ty === nextTile.ty &&
                od < 20
              ) {
                blockedByStationary = true;
                break;
              }
            } else if (od > 0.1 && od < 13.5) {
              const dot = (ox * moveDirX + oy * moveDirY) / od;
              if (dot > 0.35) {
                const otherNext = other.path[0];
                const otherDestPx = tileCenterPx(otherNext.tx, otherNext.ty);
                const oDx = otherDestPx.x - other.x;
                const oDy = otherDestPx.y - other.y;
                const oLen = Math.hypot(oDx, oDy) || 1;
                const sameDir = (oDx / oLen) * moveDirX + (oDy / oLen) * moveDirY > 0.2;
                if (sameDir || actor.id > other.id) {
                  blockedByWalker = true;
                  break;
                }
              }
            }
          }
        }

        if (blockedByStationary && actor.rerouteCooldown <= 0) {
          const finalGoal = actor.path[actor.path.length - 1];
          const curTx = Math.round((actor.x - TILE_SIZE / 2) / TILE_SIZE);
          const curTy = Math.round((actor.y - (TILE_SIZE - 2)) / TILE_SIZE);
          const detour = this.findPathAvoidingActors(actor, curTx, curTy, finalGoal.tx, finalGoal.ty, false);
          if (detour.length > 0 && (detour[0].tx !== nextTile.tx || detour[0].ty !== nextTile.ty)) {
            actor.path = detour;
            actor.rerouteCooldown = 0.45;
            actor.yieldTimer = 0;
            continue;
          }
          actor.rerouteCooldown = 0.5;
        }

        if ((blockedByWalker || blockedByStationary) && actor.yieldTimer < 0.55) {
          actor.yieldTimer += dt;
          if (actor.yieldTimer >= 0.32 && actor.rerouteCooldown <= 0) {
            const finalGoal = actor.path[actor.path.length - 1];
            const curTx = Math.round((actor.x - TILE_SIZE / 2) / TILE_SIZE);
            const curTy = Math.round((actor.y - (TILE_SIZE - 2)) / TILE_SIZE);
            const detour = this.findPathAvoidingActors(actor, curTx, curTy, finalGoal.tx, finalGoal.ty, true);
            if (detour.length > 0 && (detour[0].tx !== nextTile.tx || detour[0].ty !== nextTile.ty)) {
              actor.path = detour;
              actor.yieldTimer = 0;
            }
            actor.rerouteCooldown = 0.65;
          }
          continue;
        }

        if (!blockedByWalker && !blockedByStationary) {
          actor.yieldTimer = Math.max(0, actor.yieldTimer - dt * 2);
        }

        // #25 Sprint foot dust puffs when moving fast (lunch express return, extinguisher rescue, urgent sprint)!
        if (actor.speedPx >= 70 && Math.random() < dt * 11) {
          this.pushParticle({
            x: actor.x - moveDirX * 5 + (Math.random() - 0.5) * 4,
            y: actor.y - 1 + (Math.random() - 0.5) * 2,
            vx: -moveDirX * 8 + (Math.random() - 0.5) * 8,
            vy: -4 - Math.random() * 6,
            life: 0.32 + Math.random() * 0.2,
            maxLife: 0.52,
            color: Math.random() < 0.5 ? "#d6d3d1" : "#f5f5f4",
            size: Math.random() < 0.45 ? 3 : 2,
          });
        }

        const step = actor.speedPx * dt;
        if (dist <= step) {
          actor.x = targetPx.x;
          actor.y = targetPx.y;
          actor.tx = nextTile.tx;
          actor.ty = nextTile.ty;
          actor.path.shift();
          if (actor.path.length === 0) {
            actor.yieldTimer = 0;
            actor.facing = actor.targetFacing;
            this.onActorArrived(actor, seat, status);
          }
        } else {
          actor.x += (dx / dist) * step;
          actor.y += (dy / dist) * step;
        }
        continue;
      }

      // #10 Gerencia thoughtful pacing when Antigravity is thinking or in pace demo!
      if (
        actor.deskId.startsWith("desk-principal-boss") &&
        (actor.paceThinkTimer > 0 ||
          (status === "working" && actor.agent.turnState === "thinking" && !actor.agent.awaitingConfirmation))
      ) {
        const paceSpots: GridPoint[] = [
          OFFICE_POIS.bossGuestLeft,
          OFFICE_POIS.bossGuestRight,
          OFFICE_POIS.bossWindowLook,
        ];
        const nextPace = paceSpots.find((sp) => sp.tx !== actor.tx || sp.ty !== actor.ty) ?? paceSpots[0];
        this.navigateActorTo(actor, nextPace, 38);
        continue;
      }

      // Stationary micro-animations (Group A #3, #4, #6; Group B #8; Group C #18; Group D #19, #20, #21)
      if (actor.routine === "eating_saltena" && Math.random() < dt * 4.5) {
        // #18 Tiny golden salteña crumbs falling while eating!
        this.pushParticle({
          x: actor.x + (Math.random() - 0.5) * 6,
          y: actor.y - 12,
          vx: (Math.random() - 0.5) * 12,
          vy: 6 + Math.random() * 10,
          gravity: 40,
          life: 0.45 + Math.random() * 0.25,
          maxLife: 0.7,
          color: Math.random() < 0.5 ? "#fbbf24" : "#d97706",
          size: 1,
        });
      }

      if (actor.rackInspectTimer > 0 && Math.random() < dt * 5.5) {
        // #19 Cisco rack diagnostic LED sparks!
        this.pushParticle({
          x: actor.x + (Math.random() - 0.5) * 10,
          y: actor.y - 18,
          vx: (Math.random() - 0.5) * 14,
          vy: -10 - Math.random() * 8,
          life: 0.45,
          maxLife: 0.45,
          color: Math.random() < 0.5 ? "#22c55e" : "#38bdf8",
          size: 2,
        });
      }

      if (actor.creativeModeTimer > 0 && !actor.creativeVideoMode && Math.random() < dt * 5.5) {
        // #21a Creative paintbrush color flecks!
        const palette = ["#ec4899", "#38bdf8", "#facc15", "#22c55e", "#a855f7"];
        this.pushParticle({
          x: actor.x + 6 + (Math.random() - 0.5) * 6,
          y: actor.y - 16 + (Math.random() - 0.5) * 6,
          vx: (Math.random() - 0.5) * 16,
          vy: -8 - Math.random() * 8,
          gravity: 22,
          life: 0.5,
          maxLife: 0.5,
          color: palette[Math.floor(Math.random() * palette.length)],
          size: 2,
        });
      }

      if (actor.chairSpinTimer > 0 && Math.random() < dt * 11) {
        // #8 Centrifugal whoosh pixel trails flicking off the spinning chair!
        const ang = this.elapsedSec * 14 + Math.random() * 1.2;
        const side = Math.cos(ang) >= 0 ? 1 : -1;
        this.pushParticle({
          x: actor.x + side * (7 + Math.random() * 5),
          y: actor.y - 6 - Math.random() * 10,
          vx: side * (16 + Math.random() * 14),
          vy: -5 + (Math.random() - 0.5) * 8,
          life: 0.28 + Math.random() * 0.16,
          maxLife: 0.44,
          color: Math.random() < 0.55 ? "#e0f2fe" : Math.random() < 0.75 ? "#7dd3fc" : "#fef08a",
          size: Math.random() < 0.4 ? 2 : 1,
        });
      }

      if (status === "idle" && actor.agent.zone !== "automatizaciones") {
        // #6 Periodic real coffee sip when holding coffee mug while stationary!
        if (actor.heldItem === "coffee" && actor.sipTimer <= 0 && actor.sipCooldown <= 0 && actor.petAnimalTimer <= 0) {
          actor.sipTimer = 2.2;
          actor.sipCooldown = 7 + Math.random() * 5;
        }
        // #4 Periodic seated stretch while idle at desk!
        if (
          actor.routine === "at_desk_idle" &&
          actor.stretchTimer <= 0 &&
          actor.stretchCooldown <= 0 &&
          actor.chairSpinTimer <= 0 &&
          actor.sleepyTimer <= 0 &&
          actor.heldItem === "none" &&
          Math.random() < dt * 0.08
        ) {
          actor.stretchTimer = 2.6;
          actor.stretchCooldown = 28 + Math.random() * 14;
        }
        // #8 Periodic bored swivel-chair spin while idle at desk!
        if (
          actor.routine === "at_desk_idle" &&
          actor.chairSpinTimer <= 0 &&
          actor.chairSpinCooldown <= 0 &&
          actor.stretchTimer <= 0 &&
          actor.sleepyTimer <= 0 &&
          actor.heldItem === "none" &&
          Math.random() < dt * 0.06
        ) {
          actor.chairSpinTimer = 2.1;
          actor.chairSpinCooldown = 32 + Math.random() * 16;
        }
        // #3 Automatic nighttime drowsiness/yawning at desk after being idle at night!
        if (
          this.dayPeriod === "night" &&
          actor.routine === "at_desk_idle" &&
          actor.sleepyTimer <= 0 &&
          actor.stretchTimer <= 0 &&
          actor.chairSpinTimer <= 0 &&
          actor.idleConfirmTimer <= 0 &&
          Math.random() < dt * 0.045
        ) {
          actor.sleepyTimer = 14 + Math.random() * 8;
        }
      }

      // Stationary routine timers
      actor.routineTimer -= dt;

      if (actor.routine === "spraying_extinguisher" && actor.rescueTarget) {
        if (status !== "idle") {
          actor.rescueTarget = null;
          actor.heldItem = "none";
          actor.routine = "walking_to_desk_task";
          this.navigateActorTo(actor, seat, 74);
          continue;
        }
        this.emitExtinguisherFoam(actor.x, actor.y, actor.rescueTarget.monitorPx, dt);
        if (actor.routineTimer <= 0) {
          this.deskExplosions.delete(actor.rescueTarget.deskId);
          actor.rescueTarget = null;
          actor.heldItem = "none";
          actor.routine = "walking_to_desk_task";
          this.navigateActorTo(actor, seat, 56);
        }
        continue;
      }

      if (actor.routine === "fixing_breaker") {
        // #8 Cisco agent resetting UPS breaker with cyan/gold sparks!
        if (Math.random() < dt * 11) {
          this.pushParticle({
            x: 22 * 16 + 10 + Math.random() * 14,
            y: 10 * 16 + 22 + Math.random() * 12,
            vx: (Math.random() - 0.5) * 28,
            vy: -14 - Math.random() * 16,
            gravity: 36,
            life: 0.45,
            maxLife: 0.45,
            color: Math.random() < 0.5 ? "#38bdf8" : "#facc15",
            size: 2,
          });
        }
        if (actor.routineTimer <= 0) {
          this.blackoutActive = false;
          this.blackoutTimer = 0;
          this.blackoutFlashTimer = 0.45;
          this.blackoutRescuerId = null;
          actor.heldItem = "none";
          actor.celebrateTimer = 1.6;
          actor.routine = status === "working" ? "walking_to_desk_task" : "at_desk_idle";
          this.navigateActorTo(actor, seat, 62);
        }
        continue;
      }

      if (actor.routine === "fixing_xerox") {
        if (Math.random() < dt * 8) {
          this.pushParticle({
            x: 10 * 16 + 8 + (Math.random() - 0.5) * 8,
            y: 11 * 16 + 2,
            vx: (Math.random() - 0.5) * 20,
            vy: -12 - Math.random() * 10,
            life: 0.4,
            maxLife: 0.4,
            color: Math.random() < 0.5 ? "#facc15" : "#ffffff",
            size: 2,
          });
        }
        if (actor.routineTimer <= 0) {
          this.fixXeroxJam();
          actor.celebrateTimer = 1.0;
          actor.routine = status === "working" ? "walking_to_desk_task" : "at_desk_idle";
          this.navigateActorTo(actor, seat, 54);
        }
        continue;
      }

      if (actor.routine === "inside_tech_room") {
        if (status !== "idle" || actor.routineTimer <= 0) {
          if (this.techRoomActorId === actor.id) {
            this.techRoomActorId = null;
          }
          actor.heldItem = "none";
          actor.facing = "down";
          actor.routine = status === "working" ? "walking_to_desk_task" : "at_desk_idle";
          this.navigateActorTo(actor, seat, status === "working" ? 72 : 52);
        }
        continue;
      }

      if (actor.routine === "playing_ping_pong") {
        if (!this.pingPongSession || status !== "idle") {
          actor.routine = status === "working" ? "walking_to_desk_task" : "at_desk_idle";
          this.navigateActorTo(actor, seat, status === "working" ? 74 : 52);
        } else {
          actor.facing = actor.id === this.pingPongSession.leftId ? "right" : "left";
        }
        continue;
      }

      if (actor.routine === "conference_meeting" && Math.random() < dt * 3.5) {
        // #23 Express huddle coordination sparkles over the conference table!
        this.pushParticle({
          x: 18 * 16 + (Math.random() - 0.5) * 28,
          y: 5 * 16 + 6 + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 10,
          vy: -10 - Math.random() * 8,
          life: 0.55,
          maxLife: 0.55,
          color: Math.random() < 0.5 ? "#38bdf8" : "#facc15",
          size: 2,
        });
      }

      if (actor.routine === "at_desk_working" && Math.random() < dt * (actor.agent.isSwarm || actor.turboTimer > 0 ? 7.0 : 3.5)) {
        this.pushParticle({
          x: actor.x + (Math.random() * 10 - 5),
          y: actor.y - 16,
          vx: (Math.random() - 0.5) * 6,
          vy: -10 - Math.random() * 8,
          life: 0.7,
          maxLife: 0.7,
          color: actor.agent.isSwarm || actor.turboTimer > 0
            ? Math.random() < 0.5
              ? "#facc15"
              : "#fb923c"
            : actor.agent.zone === "automatizaciones"
              ? "#a78bfa"
              : "#38bdf8",
          size: 1,
        });
      } else if (status === "error" && Math.random() < dt * 8) {
        this.pushParticle({
          x: actor.x + (Math.random() * 12 - 6),
          y: actor.y - 14,
          vx: (Math.random() - 0.5) * 18,
          vy: -14 - Math.random() * 12,
          life: 0.65,
          maxLife: 0.65,
          color: Math.random() < 0.5 ? "#ef4444" : "#facc15",
          size: 2,
        });
      }

      if (actor.routineTimer > 0) continue;

      if (actor.exiting) {
        this.actors.delete(actorKey);
        continue;
      }

      if (actor.routine === "waiting_at_lunch_door") {
        actor.onLunchOutside = true;
        actor.walkingToLunchDoor = false;
        actor.routine = "at_desk_idle";
        actor.reaction = null;
        actor.reactionTimer = 0;
        continue;
      }

      if (actor.routine === "eating_saltena") {
        actor.heldItem = "none";
        actor.routine = "at_lounge";
        actor.routineTimer = 4 + Math.random() * 4;
        continue;
      }

      if (actor.routine === "cancel_shocked") {
        actor.routine = "at_desk_idle";
        actor.routineTimer = 6;
        const pos = tileCenterPx(seat.tx, seat.ty);
        actor.x = pos.x;
        actor.y = pos.y;
        actor.tx = seat.tx;
        actor.ty = seat.ty;
      } else if (status === "canceled") {
        actor.routine = "at_desk_idle";
        actor.routineTimer = 6;
        const pos = tileCenterPx(seat.tx, seat.ty);
        actor.x = pos.x;
        actor.y = pos.y;
      } else if (status === "error") {
        actor.routine = "error_panic";
        actor.routineTimer = 3.5;
        this.setReaction(actor, "⚠️ ¡Revisando fallo!", 2.8);
        const paceSpot =
          actor.agent.zone === "cisco" && Math.random() < 0.5
            ? OFFICE_POIS.ciscoRack
            : { tx: Math.max(2, seat.tx + (Math.random() < 0.5 ? -1 : 1)), ty: seat.ty, facing: "down" as Facing };
        this.navigateActorTo(actor, paceSpot, 75);
      } else if (status === "working") {
        if (actor.routine === "conference_meeting") {
          actor.routine = "walking_to_desk_task";
          this.setReaction(actor, "⚡ ¡Manos a la obra!", 2.5);
          this.navigateActorTo(actor, seat, 68);
        } else if (actor.routine === "at_desk_working") {
          // Stay seated if waiting on thinking/subagents or awaiting confirmation; brief work errands when using tools
          const isAutomation = actor.agent.zone === "automatizaciones";
          const errandChance = isAutomation ? 0.55 : 0.35;
          if (
            (isAutomation || (actor.agent.turnState !== "thinking" && !actor.agent.awaitingConfirmation)) &&
            Math.random() < errandChance
          ) {
            const errand = this.pickWorkErrandSpot(actor);
            actor.routine = "walking_work_errand";
            actor.heldItem = errand.item;
            this.setReaction(actor, errand.reaction, 3.2);
            this.navigateActorTo(actor, errand.spot, 64);
            if (actor.path.length === 0) {
              actor.routine = "at_work_errand";
              actor.routineTimer = 3.2 + Math.random() * 2;
            }
          } else {
            actor.routineTimer = isAutomation ? 4 + Math.random() * 3 : 6 + Math.random() * 6;
          }
        } else if (actor.routine === "at_work_errand") {
          actor.routine = "walking_to_desk_task";
          this.navigateActorTo(actor, seat, 66);
          if (actor.path.length === 0) {
            actor.routine = "at_desk_working";
            actor.heldItem = "none";
            actor.facing = seat.facing ?? "down";
            actor.routineTimer = actor.agent.zone === "automatizaciones" ? 4 + Math.random() * 3 : 7 + Math.random() * 6;
          }
        } else {
          actor.routine = "walking_to_desk_task";
          this.setReaction(actor, "⚡ ¡Volviendo al puesto!", 2.6);
          this.navigateActorTo(actor, seat, 70);
          if (actor.path.length === 0) {
            actor.routine = "at_desk_working";
            actor.heldItem = "none";
            actor.facing = seat.facing ?? "down";
            actor.routineTimer = actor.agent.zone === "automatizaciones" ? 4 + Math.random() * 3 : 7 + Math.random() * 6;
          }
        }
      } else {
        // IDLE autonomous life (only if hysteresis has already finished!)
        if (actor.idleConfirmTimer > 0) {
          actor.routineTimer = 1.5;
          continue;
        }
        if (actor.agent.zone === "automatizaciones") {
          this.advanceIdleAutomationActor(actor, seat);
          continue;
        }

        if (actor.routine === "at_desk_idle") {
          if (actor.sleepyTimer > 0) {
            actor.sleepyTimer = Math.max(0, actor.sleepyTimer - 6);
            actor.routineTimer = 6;
            continue;
          }
          if (actor.consecutiveTasks >= 2 || Math.random() < 0.62) {
            this.setReaction(actor, actor.consecutiveTasks >= 2 ? "☕ ¡Necesito un café!" : "☕ Voy por un café", 2.8);
            this.startCoffeeRun(actor);
          } else {
            const dest = IDLE_DESTINATIONS[Math.floor(Math.random() * IDLE_DESTINATIONS.length)];
            actor.routine = "walking_to_lounge";
            actor.heldItem = dest.item;
            this.setReaction(actor, dest.reaction, 3.0);
            this.navigateActorTo(actor, OFFICE_POIS[dest.poi], 48);
          }
        } else if (actor.routine === "brewing_coffee") {
          // #14 Real coffee carafe level: pour a cup (-1) or brew a brand-new full pot when empty!
          if (this.coffeePotLevel <= 0 && this.coffeeRefillTimer <= 0) {
            this.coffeeRefillTimer = 3.2;
            this.coffeePotLevel = 4;
            actor.routineTimer = 3.2;
            continue;
          }
          this.coffeePotLevel = Math.max(0, this.coffeePotLevel - 1);
          actor.coffeeSlotIndex = null;
          actor.heldItem = "coffee";
          const loungeChoices: Array<keyof typeof OFFICE_POIS> = [
            "breakTableA",
            "breakTableB",
            "waterCoolerLeft",
            "waterCoolerRight",
            "breakTableC",
          ];
          const chosen = loungeChoices[Math.floor(Math.random() * loungeChoices.length)];
          actor.routine = "walking_to_lounge";
          this.setReaction(actor, "☕ Café recién hecho", 3.0);
          this.navigateActorTo(actor, OFFICE_POIS[chosen], 46);
        } else if (actor.routine === "at_lounge") {
          const nearby = this.findNearbyCoworker(actor, 48);
          if (nearby && !this.gossipSession && this.gossipCooldown <= 0 && this.effectiveStatus(nearby) === "idle") {
            this.startWaterCoolerGossip(actor, nearby);
            actor.routineTimer = 7.5;
            nearby.routineTimer = Math.max(nearby.routineTimer, 7.5);
          } else if (Math.random() < 0.5) {
            actor.routine = "at_desk_idle";
            this.navigateActorTo(actor, seat, 46);
            actor.routineTimer = 6 + Math.random() * 5;
          } else {
            const dest = IDLE_DESTINATIONS[Math.floor(Math.random() * IDLE_DESTINATIONS.length)];
            actor.routine = "walking_to_lounge";
            this.navigateActorTo(actor, OFFICE_POIS[dest.poi], 46);
          }
        } else {
          actor.routine = "at_desk_idle";
          actor.routineTimer = 5 + Math.random() * 5;
        }
      }
    }
  }

  private onActorArrived(actor: SimActor, seat: GridPoint, status: AgentStatus): void {
    if (actor.exiting) {
      // Arrived cleanly at mainEntranceDoor — start crisp door exit fade!
      actor.exitFade = 0.99;
      return;
    }

    if (actor.routine === "walking_to_lunch_door") {
      actor.routine = "waiting_at_lunch_door";
      actor.routineTimer = 0.7;
      actor.facing = "left";
      if (this.lunchCarState === "parked") {
        this.lunchCarState = "leaving";
      }
      return;
    }

    // If another stationary actor is already standing on this exact tile, step 1 tile aside cleanly
    const isOwnSeat = actor.tx === seat.tx && actor.ty === seat.ty;
    if (!isOwnSeat && this.isTileClaimedByOther(actor, actor.tx, actor.ty)) {
      const alt = this.resolveUnoccupiedTarget(actor, { tx: actor.tx, ty: actor.ty, facing: actor.targetFacing });
      if (alt.tx !== actor.tx || alt.ty !== actor.ty) {
        actor.path = [{ tx: alt.tx, ty: alt.ty }];
        return;
      }
    }

    if (actor.routine === "walking_extinguisher" && actor.rescueTarget) {
      actor.routine = "spraying_extinguisher";
      actor.routineTimer = 2.5;
      actor.rescueTarget.spraying = true;
      actor.facing = this.facingTowardPx(
        actor.x,
        actor.y,
        actor.rescueTarget.monitorPx.x + 5,
        actor.rescueTarget.monitorPx.y + 4,
      );
      this.setReaction(actor, "🧯 ¡Apagando incendio!", 2.8);
      return;
    }

    if (actor.routine === "walking_to_briefing") {
      this.setReaction(actor, "🫡 ¡Entendido jefe!", 2.2);
      actor.routine = "walking_to_desk_task";
      window.setTimeout(() => {
        if (!actor.exiting && !actor.onLunchOutside && this.effectiveStatus(actor) === "working") {
          this.navigateActorTo(actor, seat, 72);
        }
      }, 950);
      return;
    }

    if (actor.routine === "walking_to_desk_task") {
      actor.routine = status === "working" ? "at_desk_working" : "at_desk_idle";
      actor.heldItem = "none";
      actor.routineTimer =
        actor.agent.zone === "automatizaciones"
          ? status === "working"
            ? 4 + Math.random() * 3
            : actor.agent.automationMeta?.paused
              ? 7 + Math.random() * 3
              : 4.5 + Math.random() * 3
          : 7 + Math.random() * 6;
      return;
    }

    if (actor.routine === "walking_work_errand") {
      actor.routine = "at_work_errand";
      actor.routineTimer = 3.6 + Math.random() * 2;
      if (actor.agent.zone === "cisco" && actor.tx === OFFICE_POIS.ciscoRack.tx && actor.ty === OFFICE_POIS.ciscoRack.ty) {
        actor.rackInspectTimer = 4.6;
        this.ciscoRackBoostTimer = 5.2;
        actor.heldItem = "flashlight";
        actor.facing = "up";
      } else if (actor.agent.zone === "odoo") {
        this.triggerOdooStampEffect(actor);
      } else if (actor.agent.zone === "creativo") {
        actor.creativeModeTimer = 4.2;
        actor.creativeVideoMode = false;
        actor.heldItem = "brush";
      }
      return;
    }

    if (actor.routine === "walking_to_saltenas") {
      actor.routine = "eating_saltena";
      actor.heldItem = "saltena";
      actor.routineTimer = 6.5;
      actor.facing = "down";
      return;
    }

    if (actor.routine === "walking_to_breaker") {
      actor.routine = "fixing_breaker";
      actor.routineTimer = 2.2;
      actor.facing = "up";
      actor.rackInspectTimer = 2.2;
      return;
    }

    if (actor.routine === "walking_to_xerox") {
      actor.routine = "fixing_xerox";
      actor.routineTimer = 1.8;
      actor.facing = "up";
      return;
    }

    if (actor.routine === "walking_to_tech_room") {
      actor.routine = "inside_tech_room";
      actor.routineTimer = 4.6;
      actor.facing = "up";
      this.techRoomActorId = actor.id;
      return;
    }

    if (actor.routine === "playing_ping_pong") {
      actor.facing = this.pingPongSession && actor.id === this.pingPongSession.leftId ? "right" : "left";
      actor.routineTimer = 12;
      return;
    }

    if (actor.routine === "walking_pickup_hardware") {
      this.hardwareBoxPresent = false;
      actor.heldItem = "delivery_box";
      actor.routine = "carrying_hardware_wing";
      const targetWingSpot = actor.agent.zone === "odoo" ? OFFICE_POIS.odooCabinets : OFFICE_POIS.ciscoRack;
      this.navigateActorTo(actor, targetWingSpot, 62);
      return;
    }

    if (actor.routine === "carrying_hardware_wing") {
      actor.heldItem = "none";
      if (this.hardwarePickupActorId === actor.id) {
        this.hardwarePickupActorId = null;
      }
      actor.celebrateTimer = 1.2;
      for (let i = 0; i < 10; i++) {
        this.pushParticle({
          x: actor.x + (Math.random() - 0.5) * 14,
          y: actor.y - 16,
          vx: (Math.random() - 0.5) * 24,
          vy: -12 - Math.random() * 14,
          gravity: 28,
          life: 0.65,
          maxLife: 0.65,
          color: i % 2 === 0 ? "#4ade80" : "#38bdf8",
          size: 2,
        });
      }
      actor.routine = status === "working" ? "walking_to_desk_task" : "at_desk_idle";
      this.navigateActorTo(actor, seat, 58);
      return;
    }

    if (actor.routine === "walking_deliver_report") {
      actor.heldItem = "none";
      actor.idleConfirmTimer = 0;
      const boss = this.actors.get("desk-principal-boss");
      if (boss && !boss.exiting && this.effectiveStatus(boss) !== "error" && this.effectiveStatus(boss) !== "canceled") {
        this.triggerHighFive(actor, boss);
      }
      if (status === "working") {
        actor.routine = "walking_to_desk_task";
        this.navigateActorTo(actor, seat, 70);
      } else if (actor.consecutiveTasks >= 2) {
        this.startCoffeeRun(actor);
      } else {
        actor.routine = "at_desk_idle";
        actor.routineTimer = 4 + Math.random() * 4;
        this.navigateActorTo(actor, seat, 54);
      }
      return;
    }

    if (actor.routine === "walking_to_coffee") {
      actor.consecutiveTasks = 0;
      actor.routine = "brewing_coffee";
      actor.facing = "up";
      actor.routineTimer = 2.6;
      this.setReaction(actor, "☕ Sirviendo café...", 2.5);
      return;
    }

    if (actor.routine === "walking_to_lounge") {
      actor.routine = "at_lounge";
      actor.routineTimer =
        actor.agent.zone === "automatizaciones"
          ? 2.6 + Math.random() * 2.0
          : 5 + Math.random() * 5;
      return;
    }

    if (actor.routine === "conference_meeting") {
      actor.routineTimer = 2.2;
      return;
    }

    if (status === "working") {
      actor.routine = "at_desk_working";
      actor.routineTimer = actor.agent.zone === "automatizaciones" ? 4 + Math.random() * 3 : 8;
    } else if (status === "error") {
      actor.routine = "error_panic";
      actor.routineTimer = 3.5;
    } else {
      actor.routine = "at_desk_idle";
      if (actor.agent.zone === "automatizaciones") {
        actor.heldItem = "none";
        actor.routineTimer = actor.agent.automationMeta?.paused
          ? 7 + Math.random() * 3
          : 4.5 + Math.random() * 3;
      } else {
        actor.routineTimer = 6;
      }
    }
  }

  private findNearbyCoworker(actor: SimActor, maxDistPx: number): SimActor | null {
    for (const other of this.actors.values()) {
      if (other === actor || other.exiting || other.onLunchOutside) continue;
      if (other.path.length > 0) continue;
      const d = Math.hypot(other.x - actor.x, other.y - actor.y);
      if (d <= maxDistPx) return other;
    }
    return null;
  }

  // ==================== RENDERING ====================

  private draw(): void {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;

    const sortedActors = Array.from(this.actors.values()).sort((a, b) => a.y - b.y);
    const activeWings = new Set<ZoneId>();
    const activeNotesByZone: Partial<Record<ZoneId, number>> = {};
    for (const actor of sortedActors) {
      if (actor.exiting || actor.onLunchOutside) continue;
      const st = this.effectiveStatus(actor);
      if (st === "working" || st === "error" || st === "canceled") {
        activeWings.add(actor.agent.zone);
      }
      if (st === "working" || st === "error") {
        activeNotesByZone[actor.agent.zone] = (activeNotesByZone[actor.agent.zone] ?? 0) + 1;
      }
    }
    const alarmActive =
      this.deskExplosions.size > 0 ||
      sortedActors.some((a) => {
        const st = this.effectiveStatus(a);
        return st === "error" || st === "canceled";
      });

    // 0. Render exterior Parking Lot only when door is unlocked (#8 wing vehicles + #13 sky horizon + #18 patio fauna!)
    const isFestiveNightEvent =
      this.seasonalEventId === "patria_bo_6ago" ||
      this.seasonalEventId === "santa_cruz_24sep" ||
      this.seasonalEventId === "ano_nuevo" ||
      this.seasonalEventId === "navidad";
    if (this.parkingUnlocked) {
      renderParkingLot(ctx, {
        dayPeriod: this.dayPeriod,
        weather: this.weatherCondition,
        animTime: this.elapsedSec,
        alarmActive,
        activeWings,
        lunchCarX: this.lunchCarState === "parked" ? 38 : this.lunchCarX,
        reinforcementCarX: this.reinforcementCarState === "hidden" ? null : this.reinforcementCarX,
        festiveFireworks: this.skyHorizonDemoTimer > 0 || (this.dayPeriod === "night" && isFestiveNightEvent),
        forceAirplane: this.skyHorizonDemoTimer > 0,
      });
    }

    ctx.save();
    if (this.parkingUnlocked) {
      ctx.translate(PARKING_W, 0);
    }

    // 1. Blit static Dunder Mifflin Scranton background
    ctx.drawImage(this.bgCanvas, 0, 0);

    // 2. Draw dynamic Automation Annex stations ONLY for existing automations (zero clutter if 0!)
    for (const actor of sortedActors) {
      if (actor.annexSlotIndex !== null && actor.agent.automationMeta) {
        const slot: AnnexSlot = ANNEX_SLOTS[actor.annexSlotIndex % ANNEX_SLOTS.length];
        const status = this.effectiveStatus(actor);
        drawDynamicAutomationStation(
          ctx,
          slot,
          actor.agent.automationMeta.propType,
          this.elapsedSec,
          actor.agent.automationMeta.paused,
          status === "working",
        );
      }
    }

    // 3. Draw seasonal decorations (boxes/garlands or full BO/Camba/intl decor)
    drawSeasonalDecorations(ctx, this.seasonalEventId, this.seasonalPhase, this.elapsedSec);

    // 4. Draw Explosion Streak Sign & Dundie Shelf Overlay
    drawExplosionStreakSign(ctx, this.daysWithoutExplosion, this.explosionFlashTimer > 0);
    drawDundieShelfOverlay(ctx, this.unlockedDundiesCount);

    // 5. Draw Wing Dynamic Props (Odoo folders + OK stamp, Creative Easel art, Cisco alert, bloomed plants, Jello stapler, #26 Daily Desk Life)
    const ciscoAlertActive =
      this.blackoutActive ||
      sortedActors.some(
        (a) =>
          !a.exiting &&
          a.agent.zone === "cisco" &&
          (this.effectiveStatus(a) === "error" || this.effectiveStatus(a) === "canceled"),
      );
    drawWingDynamicProps(ctx, {
      odooFolders: this.odooFolders,
      odooStampActive: this.odooStampTimer > 0,
      creativeArtworkIndex: this.creativeArtworkIndex,
      ciscoAlertActive,
      bloomedPlants: this.bloomedPlants,
      jelloDeskId: this.jelloDeskId,
      dailyDeskTasks: this.dailyDeskTasks,
      animTime: this.elapsedSec,
    });

    const techRoomOccupied =
      this.techRoomActorId !== null &&
      sortedActors.some((a) => a.id === this.techRoomActorId && a.routine === "inside_tech_room");
    const birthdayToday = this.isBirthdayToday();

    drawOfficeV15Props(ctx, {
      animTime: this.elapsedSec,
      unlockedDundiesCount: this.unlockedDundiesCount,
      activeNotesByZone,
      weeklyByZone: this.weeklyByZone,
      daysWithoutExplosion: this.daysWithoutExplosion,
      streakPlantStageOverride: this.streakPlantStageOverride,
      automationsCount: this.automationsCount,
      employeeOfMonth: this.employeeOfMonth
        ? {
            name: this.employeeOfMonth.name,
            zone: this.employeeOfMonth.zone,
            tasksCompleted: this.employeeOfMonth.tasksCompleted,
          }
        : null,
      temperatureC: this.weatherTempC,
      weatherCondition: this.weatherCondition,
      fireDrillActive: this.fireDrillTimer > 0,
      deliveryKind: this.deliveryKind,
      deliveryTableTimer: this.deliveryTableTimer,
      xeroxJammed: this.xeroxJammed,
      pingPongActive: this.pingPongSession !== null,
      birthdayActive: birthdayToday,
      techRoomOccupied,
      hardwareBoxPresent: this.hardwareBoxPresent,
    });

    // 6. Draw animated environmental props (Reactive TV, Cisco Rack LEDs, Live Coffee Carafe, Water cooler)
    this.drawAnimatedEnvironment(ctx);

    // #25 Draw pushed-back office chairs behind desks whose owner stood up and walked away!
    for (const actor of sortedActors) {
      const station = DESK_STATIONS[actor.deskId];
      if (!station) continue;
      const seatPx = tileCenterPx(station.seat.tx, station.seat.ty);
      const sittingHere =
        !actor.onLunchOutside &&
        actor.routine !== "inside_tech_room" &&
        actor.path.length === 0 &&
        Math.abs(actor.x - seatPx.x) < 4 &&
        Math.abs(actor.y - seatPx.y) < 4;
      if (!sittingHere) {
        drawEmptyPushedBackChair(ctx, seatPx.x, seatPx.y, station.seat.facing ?? "down");
      }
    }

    // 7. Y-sort characters (actors + decorators + rescuers + courier + auditor + roomba + pet)
    type DrawEntity =
      | { kind: "actor"; y: number; actor: SimActor }
      | { kind: "decorator"; y: number; npc: DecoratorNpc }
      | { kind: "rescuer"; y: number; rescuer: TempRescuer }
      | { kind: "courier"; y: number; npc: CourierNpc }
      | { kind: "auditor"; y: number; npc: AuditorNpc }
      | { kind: "roomba"; y: number }
      | { kind: "pet"; y: number };

    const renderables: DrawEntity[] = [];
    for (const actor of sortedActors) {
      if (!actor.onLunchOutside && actor.routine !== "inside_tech_room") {
        renderables.push({ kind: "actor", y: actor.y, actor });
      }
    }
    for (const npc of this.decoratorNpcs) {
      renderables.push({ kind: "decorator", y: npc.y, npc });
    }
    for (const rescuer of this.tempRescuers) {
      renderables.push({ kind: "rescuer", y: rescuer.y, rescuer });
    }
    if (this.courierNpc) {
      renderables.push({ kind: "courier", y: this.courierNpc.y, npc: this.courierNpc });
    }
    if (this.auditorNpc && (this.parkingUnlocked || this.auditorNpc.x >= -6)) {
      renderables.push({ kind: "auditor", y: this.auditorNpc.y, npc: this.auditorNpc });
    }
    if (this.roomba.active) {
      renderables.push({
        kind: "roomba",
        y: this.roomba.petRiding ? this.petState.y - 0.1 : this.roomba.y,
      });
    }
    if (this.officePetKind !== "none" && (this.parkingUnlocked || this.petState.x >= -6)) {
      renderables.push({ kind: "pet", y: this.petState.y });
    }
    renderables.sort((a, b) => a.y - b.y);

    const activeMonitors: Array<{ x: number; y: number }> = [];
    const activeSeasonalHat: "camba" | "santa" | "carnaval" | "halloween" | "party" | null =
      this.demoSeasonalHat ??
      (birthdayToday
        ? "party"
        : this.seasonalPhase !== "none"
          ? this.seasonalEventId === "santa_cruz_24sep"
            ? "camba"
            : this.seasonalEventId === "navidad"
              ? "santa"
              : this.seasonalEventId === "carnaval_bo"
                ? "carnaval"
                : this.seasonalEventId === "halloween"
                  ? "halloween"
                  : null
          : null);

    for (const item of renderables) {
      if (item.kind === "roomba") {
        drawPixelRoomba(ctx, this.roomba.x, this.roomba.y, this.elapsedSec);
        continue;
      }

      if (item.kind === "pet") {
        const petMoving =
          !this.roomba.petRiding && (this.petState.path.length > 0 || this.petPatioTarget !== null);
        drawPixelOfficePet(ctx, {
          x: this.petState.x,
          y: this.petState.y,
          kind: this.officePetKind === "cat" ? "cat" : this.officePetKind === "parrot" ? "parrot" : "dog",
          sleeping: this.petState.sleeping && !petMoving && !this.roomba.petRiding && this.petState.startledTimer <= 0,
          startled: this.petState.startledTimer > 0,
          moving: petMoving,
          facing: this.petState.facing,
          animTime: this.elapsedSec,
        });
        continue;
      }

      if (item.kind === "auditor") {
        const aud = item.npc;
        const audPose: SpritePose =
          aud.path.length > 0
            ? "walk"
            : aud.stage === "inspecting"
              ? aud.verdict === "panic"
                ? "panic"
                : "celebrate"
              : "idle";
        drawPixelCharacter({
          ctx,
          x: aud.x,
          y: aud.y,
          facing: aud.facing,
          pose: audPose,
          animTime: this.elapsedSec,
          appearance: aud.appearance,
          heldItem: "folder",
          selected: false,
          dimmed: false,
          effects: {
            sunglasses: true,
            sweat: aud.stage === "inspecting" && aud.verdict === "panic",
          },
        });
        continue;
      }

      if (item.kind === "courier") {
        const c = item.npc;
        drawPixelCharacter({
          ctx,
          x: c.x,
          y: c.y,
          facing: c.facing,
          pose: c.path.length > 0 ? "walk" : "interact",
          animTime: this.elapsedSec,
          appearance: c.appearance,
          heldItem: c.phase === "leaving" || c.phase === "leaving_outside" ? "none" : "delivery_box",
          selected: false,
          dimmed: false,
        });
        continue;
      }

      if (item.kind === "decorator") {
        const npc = item.npc;
        const isMoving = npc.path.length > 0;
        drawPixelCharacter({
          ctx,
          x: npc.x,
          y: npc.y,
          facing: npc.facing,
          pose: isMoving ? "walk" : "interact",
          animTime: this.elapsedSec,
          appearance: npc.appearance,
          heldItem: isMoving ? "box" : (npc.targetIdx + npc.id) % 2 === 0 ? "garland" : "wrench",
          selected: false,
          dimmed: false,
        });
        continue;
      }

      if (item.kind === "rescuer") {
        const r = item.rescuer;
        drawPixelCharacter({
          ctx,
          x: r.x,
          y: r.y,
          facing: r.facing,
          pose: r.path.length > 0 ? "walk" : "idle",
          animTime: this.elapsedSec,
          appearance: r.appearance,
          heldItem: "extinguisher",
          selected: false,
          dimmed: false,
        });
        continue;
      }

      const actor = item.actor;
      const status = this.effectiveStatus(actor);
      const isWalking = actor.path.length > 0;
      const station = DESK_STATIONS[actor.deskId];
      const annexSeat = actor.annexSlotIndex !== null ? ANNEX_SLOTS[actor.annexSlotIndex % ANNEX_SLOTS.length].seat : null;
      const isOverflowWorkSeat =
        !station &&
        annexSeat === null &&
        (status === "working" || status === "error" || status === "canceled" || Boolean(actor.agent.isTemporary));
      const ownSeat = station?.seat ?? annexSeat ?? (isOverflowWorkSeat ? actor.assignedSeat : null);

      const isAtOwnSeat =
        !isWalking &&
        ownSeat !== null &&
        Math.abs(actor.x - tileCenterPx(ownSeat.tx, ownSeat.ty).x) < 4 &&
        Math.abs(actor.y - tileCenterPx(ownSeat.tx, ownSeat.ty).y) < 4;

      const isCameraLook =
        !isWalking &&
        Boolean(actor.agent.awaitingConfirmation) &&
        status !== "error" &&
        status !== "canceled" &&
        actor.celebrateTimer <= 0;

      const isWatchCheckAuto =
        isCameraLook && Math.floor(this.elapsedSec / 2.4) % 2 === 1;
      const isCreativeVideoActive =
        actor.agent.zone === "creativo" &&
        ((actor.creativeModeTimer > 0 && actor.creativeVideoMode) ||
          (status === "working" && actor.creativeVideoMode && isAtOwnSeat));
      const isCreativeArtActive =
        actor.agent.zone === "creativo" &&
        ((actor.creativeModeTimer > 0 && !actor.creativeVideoMode) ||
          (actor.routine === "at_work_errand" && actor.heldItem === "brush"));
      const isPhoneActive =
        actor.phoneCallTimer > 0 ||
        (isAtOwnSeat &&
          status === "working" &&
          actor.agent.zone !== "automatizaciones" &&
          /browser|browse|search|fetch|http|mcp/i.test(actor.agent.activeTool ?? ""));
      const isTurboActive =
        isAtOwnSeat &&
        status === "working" &&
        actor.agent.turnState !== "thinking" &&
        actor.idleConfirmTimer <= 0 &&
        (actor.turboTimer > 0 || Boolean(actor.agent.isSwarm) || actor.consecutiveTasks >= 2);
      const isPaceThinking =
        isWalking &&
        (actor.paceThinkTimer > 0 ||
          (actor.deskId.startsWith("desk-principal-boss") && status === "working" && actor.agent.turnState === "thinking"));

      // #23 Physical climate reactions (zero text clutter!)
      const activeWeatherKind = actor.weatherReactTimer > 0 ? actor.weatherReactKind : null;
      const isDuckWeather =
        activeWeatherKind === "duck" ||
        ((this.weatherCondition === "tornado" || this.weatherCondition === "meteor_shower") &&
          status === "idle" &&
          !isWalking &&
          actor.agent.zone !== "automatizaciones");
      const isFanWeather =
        activeWeatherKind === "fan" ||
        (this.weatherCondition === "heatwave" &&
          status === "idle" &&
          !isWalking &&
          actor.agent.zone !== "automatizaciones");
      const isShiverWeather =
        activeWeatherKind === "shiver" ||
        this.weatherCondition === "ice_age" ||
        this.weatherCondition === "snow";
      const isSunglassesWeather =
        activeWeatherKind === "sunglasses" ||
        activeWeatherKind === "this_is_fine" ||
        this.weatherCondition === "eclipse" ||
        (this.weatherCondition === "apocalypse" && actor.deskId.startsWith("desk-principal-boss"));

      let pose: SpritePose = "idle";
      if (isPaceThinking) {
        pose = "pace_think";
      } else if (isWalking) {
        pose = "walk";
      } else if (
        status === "error" ||
        actor.routine === "cancel_shocked" ||
        (status === "canceled" && this.deskExplosions.has(actor.deskId))
      ) {
        pose = "panic";
      } else if (actor.celebrateTimer > 0) {
        pose = "celebrate";
      } else if (actor.highFiveTimer > 0) {
        pose = "high_five";
      } else if (actor.whiteboardTimer > 0) {
        pose = "whiteboard_present";
      } else if (actor.stampTimer > 0) {
        pose = "stamp_desk";
      } else if (actor.petAnimalTimer > 0) {
        pose = "pet_animal";
      } else if (actor.routine === "eating_saltena") {
        pose = "eat_saltena";
      } else if (actor.rackInspectTimer > 0 || actor.routine === "fixing_breaker") {
        pose = "rack_inspect";
      } else if (actor.routine === "fixing_xerox" || actor.routine === "playing_ping_pong") {
        pose = "interact";
      } else if (isDuckWeather) {
        pose = "duck_cover";
      } else if (isCreativeVideoActive) {
        pose = "clapperboard";
      } else if (isCreativeArtActive) {
        pose = "paint_easel";
      } else if (isPhoneActive) {
        pose = "phone_call";
      } else if (actor.chairSpinTimer > 0 && isAtOwnSeat) {
        pose = "chair_spin";
      } else if (actor.watchCheckTimer > 0 || isWatchCheckAuto) {
        pose = "watch_check";
      } else if (isCameraLook) {
        pose = "camera_look";
      } else if (actor.sipTimer > 0 || activeWeatherKind === "this_is_fine") {
        pose = "sip_coffee";
      } else if (isFanWeather) {
        pose = "fan_heat";
      } else if (actor.stretchTimer > 0) {
        pose = "stretch";
      } else if (actor.sleepyTimer > 0 && status === "idle") {
        pose = "yawn_sleep";
      } else if (isTurboActive) {
        pose = "turbo_type";
      } else if (isAtOwnSeat && status === "working" && actor.agent.turnState !== "thinking" && actor.idleConfirmTimer <= 0) {
        pose = "sit_type";
      } else if (isAtOwnSeat) {
        pose = "sit_idle";
      }

      const dimmed = this.activeZoneFilter !== "all" && actor.agent.zone !== this.activeZoneFilter;
      const selected = this.selectedAgentId === actor.id || this.hoveredAgentId === actor.id;
      const isSpotlighted =
        this.searchSpotlightIds.size > 0 &&
        (this.searchSpotlightIds.has(actor.id) || this.searchSpotlightIds.has(actor.deskId));

      // #8 Expressive 360° swivel-chair spin rotation!
      const spinCycle: Facing[] = ["down", "left", "up", "right"];
      const spinPhaseOffset = actor.id.length % 4;
      const charFacing: Facing =
        pose === "chair_spin"
          ? spinCycle[Math.floor(this.elapsedSec * 9.5 + spinPhaseOffset) % 4]
          : isCameraLook || actor.watchCheckTimer > 0
            ? "down"
            : actor.facing;
      const charAnimTime =
        pose === "turbo_type"
          ? this.elapsedSec * 1.85
          : actor.agent.isSwarm && pose === "sit_type"
            ? this.elapsedSec * 1.65
            : this.elapsedSec;
      const longTaskSweat =
        status === "working" &&
        ((actor.workingStartedAtMs !== null && Date.now() - actor.workingStartedAtMs > 45_000) ||
          this.weatherCondition === "heatwave");

      // #14 Pixel-only gossip dots / sparkle icon when participating in gossipSession
      let gossipBeat: 0 | 1 | 2 | null = null;
      if (this.gossipSession) {
        const key = actor.deskId || actor.id;
        if (this.gossipSession.stage === 0 && key === this.gossipSession.aId) {
          gossipBeat = 0;
        } else if (this.gossipSession.stage === 1 && key === this.gossipSession.bId) {
          gossipBeat = 1;
        } else if (
          this.gossipSession.stage === 2 &&
          (key === this.gossipSession.aId || key === this.gossipSession.bId)
        ) {
          gossipBeat = 2;
        }
      }

      const charEffects: CharacterEffects = {
        seated: isAtOwnSeat,
        soot: actor.sootTimer > 0,
        sweat: actor.sweatDemoTimer > 0 || longTaskSweat || isFanWeather,
        sleepyZzz: actor.sleepyTimer > 0 && status === "idle",
        annexStandby:
          actor.agent.zone === "automatizaciones" &&
          status === "idle" &&
          actor.annexWakeSparkTimer <= 0,
        annexSpark: actor.annexWakeSparkTimer > 0,
        waveHand: isWalking && actor.waveTimer > 0,
        shockedGaze: actor.shockedGazeTimer > 0,
        turbo: isTurboActive,
        shiverScarf: isShiverWeather,
        sunglasses: isSunglassesWeather,
        seasonalHat: actor.agent.zone !== "automatizaciones" ? activeSeasonalHat : null,
        gossipBeat,
        sprintBob: isWalking && actor.speedPx >= 70,
      };

      if (isSpotlighted) {
        ctx.save();
        ctx.fillStyle = "rgba(250, 204, 21, 0.22)";
        ctx.fillRect(Math.round(actor.x - 10), Math.round(actor.y - 30), 20, 34);
        const bob = Math.round(Math.sin(this.elapsedSec * 7) * 2);
        ctx.fillStyle = "#facc15";
        ctx.font = "bold 9px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("▼", Math.round(actor.x), Math.round(actor.y - 26 + bob));
        ctx.restore();
      }

      ctx.save();
      if (actor.exiting && actor.exitFade < 1) {
        ctx.globalAlpha = actor.exitFade;
      }

      // Roll chair slightly back away from desk when spinning so arms, legs & backrest show cleanly!
      const spinPullBackY = pose === "chair_spin" ? (station?.seat.facing === "up" ? 3 : -3) : 0;

      drawPixelCharacter({
        ctx,
        x: actor.x,
        y: actor.y + spinPullBackY,
        facing: charFacing,
        pose,
        animTime: charAnimTime,
        appearance: actor.appearance,
        heldItem: activeWeatherKind === "this_is_fine" ? "coffee" : actor.heldItem,
        selected,
        dimmed: dimmed && !isSpotlighted,
        effects: charEffects,
      });
      ctx.restore();

      if (!dimmed || isSpotlighted) {
        if (actor.agent.isSwarm === true && status === "working") {
          drawThinkingGearsOrBulb(ctx, actor.x, actor.y, "on_fire", this.elapsedSec);
        }
        if (actor.agent.isStalled && status === "working") {
          drawThinkingGearsOrBulb(ctx, actor.x, actor.y, "hourglass", this.elapsedSec);
        } else if (
          status === "working" &&
          actor.agent.turnState === "thinking" &&
          actor.agent.thinkingSinceMs &&
          Date.now() - actor.agent.thinkingSinceMs > 15_000
        ) {
          drawThinkingGearsOrBulb(ctx, actor.x, actor.y, "gears", this.elapsedSec);
        } else if (actor.bulbFlashTimer > 0 && status !== "error" && status !== "canceled") {
          drawThinkingGearsOrBulb(ctx, actor.x, actor.y, "bulb", this.elapsedSec);
        }
      }

      // Draw workstation monitor on desk AFTER character if facing down
      if (station && station.seat.facing === "down") {
        const typingActive = isAtOwnSeat && status === "working";
        if (typingActive) activeMonitors.push(station.monitorPx);
        this.drawDeskMonitor(ctx, actor.deskId, station.monitorPx.x, station.monitorPx.y, status, typingActive);
      } else if (actor.annexSlotIndex !== null) {
        const slot = ANNEX_SLOTS[actor.annexSlotIndex % ANNEX_SLOTS.length];
        const typingActive = isAtOwnSeat && status === "working";
        if (typingActive) activeMonitors.push(slot.monitorPx);
        this.drawDeskMonitor(ctx, actor.deskId, slot.monitorPx.x, slot.monitorPx.y, status, typingActive);
      } else if (
        !station &&
        isAtOwnSeat &&
        (status === "working" || status === "error" || status === "canceled")
      ) {
        const offsetX = charFacing === "left" ? -9 : charFacing === "right" ? 9 : 0;
        const offsetY = charFacing === "up" ? -14 : charFacing === "down" ? 3 : -5;
        const lapX = Math.round(actor.x + offsetX);
        const lapY = Math.round(actor.y + offsetY);
        if (status === "working") {
          activeMonitors.push({ x: lapX, y: lapY });
        }
        this.drawPortableLaptop(ctx, lapX, lapY, status, Boolean(actor.agent.isSwarm));
      }
    }

    // Also render idle monitors for actors currently outside on lunch break so desks don't look missing
    for (const actor of sortedActors) {
      if (!actor.onLunchOutside) continue;
      const station = DESK_STATIONS[actor.deskId];
      if (station && station.seat.facing === "down") {
        this.drawDeskMonitor(ctx, actor.deskId, station.monitorPx.x, station.monitorPx.y, "idle", false);
      } else if (actor.annexSlotIndex !== null) {
        const slot = ANNEX_SLOTS[actor.annexSlotIndex % ANNEX_SLOTS.length];
        this.drawDeskMonitor(ctx, actor.deskId, slot.monitorPx.x, slot.monitorPx.y, "idle", false);
      }
    }

    // Draw monitors for facing-up desks
    for (const actor of sortedActors) {
      const station = DESK_STATIONS[actor.deskId];
      if (station && station.seat.facing === "up") {
        const status = actor.onLunchOutside ? "idle" : this.effectiveStatus(actor);
        const typingActive = !actor.onLunchOutside && status === "working";
        if (typingActive) activeMonitors.push(station.monitorPx);
        this.drawDeskMonitor(ctx, actor.deskId, station.monitorPx.x, station.monitorPx.y, status, typingActive);
      }
    }

    // Draw pixel explosions & floating particles
    this.drawExplosionsOverlay(ctx);
    for (const p of this.particles) {
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }

    // 8. Draw Window Weather & Atmospheric Day/Night Lighting overlay (#8 Blackout UPS, #9 Late-Night, #19 Sunbeams, #20 Frost!)
    drawWindowWeatherAndLighting(
      ctx,
      this.dayPeriod,
      this.weatherCondition,
      this.elapsedSec,
      activeMonitors,
      activeWings,
      {
        temperatureC: this.weatherTempC,
        blackoutActive: this.blackoutActive,
        blackoutFlash: this.blackoutFlashTimer > 0,
      },
    );

    // 9. Keep the 2D office ultra-clean: compact name pills under feet only (live activity lives inside each agent card!)
    interface LabelEntry {
      actor: SimActor;
      status: AgentStatus;
      selected: boolean;
      priority: number;
    }

    const labelEntries: LabelEntry[] = [];
    for (const actor of sortedActors) {
      if (actor.onLunchOutside || actor.routine === "inside_tech_room") continue;
      const dimmed = this.activeZoneFilter !== "all" && actor.agent.zone !== this.activeZoneFilter;
      if (dimmed) continue;
      const status = this.effectiveStatus(actor);
      const selected = this.selectedAgentId === actor.id || this.hoveredAgentId === actor.id;
      const isErr = status === "error" || status === "canceled";
      const isWork = status === "working";
      const priority =
        (selected ? 1000 : 0) +
        (isErr ? 400 : 0) +
        (isWork ? 200 : 0);

      labelEntries.push({
        actor,
        status,
        selected,
        priority,
      });
    }

    // Draw lowest-priority tags first so active/selected/hovered actors paint cleanly on top
    labelEntries.sort((a, b) => a.priority - b.priority || a.actor.y - b.actor.y);
    for (const entry of labelEntries) {
      const displayName =
        this.agentCustomizations[entry.actor.deskId]?.nickname?.trim() || entry.actor.agent.name;
      drawPixelReactionAndTag({
        ctx,
        x: entry.actor.x,
        y: entry.actor.y,
        name: displayName,
        reaction: null,
        statusTag: null,
        isError: entry.status === "error" || entry.status === "canceled",
        isWorking: entry.status === "working",
        selected: entry.selected,
        animTime: this.elapsedSec,
        hideIdleStatusTag: true,
      });
    }

    for (const npc of this.decoratorNpcs) {
      drawPixelReactionAndTag({
        ctx,
        x: npc.x,
        y: npc.y,
        name: npc.id === 0 ? "Decorador" : "Ayudante",
        reaction: null,
        statusTag: null,
        isError: false,
        isWorking: true,
        selected: false,
        animTime: this.elapsedSec,
        hideIdleStatusTag: true,
      });
    }

    for (const r of this.tempRescuers) {
      drawPixelReactionAndTag({
        ctx,
        x: r.x,
        y: r.y,
        name: "Seguridad",
        reaction: null,
        statusTag: null,
        isError: false,
        isWorking: true,
        selected: false,
        animTime: this.elapsedSec,
        hideIdleStatusTag: true,
      });
    }

    if (this.auditorNpc && (this.parkingUnlocked || this.auditorNpc.x >= -4)) {
      drawPixelReactionAndTag({
        ctx,
        x: this.auditorNpc.x,
        y: this.auditorNpc.y,
        name: "Auditor Regional",
        reaction: null,
        statusTag: null,
        isError: this.auditorNpc.verdict === "panic" && this.auditorNpc.stage === "inspecting",
        isWorking: true,
        selected: false,
        animTime: this.elapsedSec,
        hideIdleStatusTag: true,
      });
    }

    if (this.courierNpc && (this.parkingUnlocked || this.courierNpc.x >= -4)) {
      drawPixelReactionAndTag({
        ctx,
        x: this.courierNpc.x,
        y: this.courierNpc.y,
        name:
          this.courierNpc.kind === "hardware"
            ? "Delivery Hardware"
            : this.courierNpc.kind === "saltenas"
              ? "Delivery Salteñas"
              : "Delivery Pizza",
        reaction: null,
        statusTag: null,
        isError: false,
        isWorking: true,
        selected: false,
        animTime: this.elapsedSec,
        hideIdleStatusTag: true,
      });
    }

    for (const pr of this.propReactions) {
      this.drawPropSpeechBubble(ctx, pr.x, pr.y, pr.text);
    }

    if (this.hoveredPropId === "main_entrance_door") {
      ctx.save();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.9)";
      ctx.lineWidth = 1.5;
      ctx.fillStyle = "rgba(56, 189, 248, 0.16)";
      ctx.fillRect(0, 12 * 16, 18, 32);
      ctx.strokeRect(0.5, 12 * 16 + 0.5, 17, 31);
      ctx.font = "10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(this.parkingUnlocked ? "🏢" : "🚗", 10, 12 * 16 - 4);
      ctx.restore();
    }

    ctx.restore();

    if (this.parkingUnlocked) {
      renderParkingLotWeatherOverlay(ctx, {
        dayPeriod: this.dayPeriod,
        weather: this.weatherCondition,
        animTime: this.elapsedSec,
      });
    }
  }

  private drawPropSpeechBubble(ctx: CanvasRenderingContext2D, x: number, y: number, text: string): void {
    ctx.save();
    ctx.font = "bold 8px sans-serif";
    const rw = Math.max(20, Math.ceil(ctx.measureText(text).width) + 8);
    const rx = Math.max(4, Math.min(WORLD_W - rw - 4, Math.round(x - rw / 2)));
    const ry = Math.max(4, Math.round(y));
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(rx - 1, ry - 1, rw + 2, 13);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(rx, ry, rw, 11);
    ctx.fillStyle = "#0f172a";
    ctx.textAlign = "center";
    ctx.fillText(text, rx + rw / 2, ry + 8.5);
    ctx.restore();
  }

  private drawDeskMonitor(
    ctx: CanvasRenderingContext2D,
    deskId: string,
    mx: number,
    my: number,
    status: AgentStatus,
    typingActive: boolean,
  ): void {
    const exp = this.deskExplosions.get(deskId);
    // Stage 1 (0.0s – 1.6s): ±2px horizontal monitor shake!
    const jitterX = exp && exp.elapsed < 1.6 ? Math.round(Math.sin(exp.elapsed * 56) * 2) : 0;
    const dx = mx + jitterX;

    // Bezel
    ctx.fillStyle = exp ? "#18181b" : "#0f172a";
    ctx.fillRect(dx, my, 10, 8);

    if (exp) {
      if (exp.elapsed < 1.6) {
        // Stage 1 (0.0s – 1.6s): Blinding explosion flash inside shaking monitor!
        const flashPalette = ["#ffffff", "#fef08a", "#fb923c", "#ef4444"];
        ctx.fillStyle = flashPalette[Math.floor(exp.elapsed * 24) % flashPalette.length];
        ctx.fillRect(dx + 1, my + 1, 8, 5);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(dx + 3, my + 2, 4, 3);
      } else if (exp.elapsed < 5.2) {
        // Stage 2 (1.6s – 5.2s): Charred cracked monitor with hot glowing crack & short-circuit flash!
        ctx.fillStyle = "#111827";
        ctx.fillRect(dx + 1, my + 1, 8, 5);
        const crackColors = ["#ef4444", "#fb923c", "#facc15"];
        const crackTick = Math.floor(this.elapsedSec * 14);
        ctx.fillStyle = crackColors[crackTick % crackColors.length];
        ctx.fillRect(dx + 2, my + 2, 2, 1);
        ctx.fillStyle = crackColors[(crackTick + 1) % crackColors.length];
        ctx.fillRect(dx + 4, my + 3, 2, 1);
        ctx.fillStyle = crackColors[(crackTick + 2) % crackColors.length];
        ctx.fillRect(dx + 6, my + 4, 2, 1);
        if (crackTick % 5 === 0) {
          ctx.fillStyle = "#38bdf8";
          ctx.fillRect(dx + 5, my + 2, 2, 1);
        }
      } else {
        // Stage 3 (5.2s+): Charred cracked monitor cooling down in soot before restart
        ctx.fillStyle = "#090d16";
        ctx.fillRect(dx + 1, my + 1, 8, 5);
        ctx.fillStyle = exp.elapsed < 6.4 ? "#991b1b" : "#475569";
        ctx.fillRect(dx + 2, my + 2, 2, 1);
        ctx.fillRect(dx + 4, my + 3, 2, 1);
        ctx.fillRect(dx + 6, my + 4, 2, 1);
      }
    } else {
      const screenColor = status === "error" ? "#ef4444" : typingActive ? "#38bdf8" : "#334155";
      ctx.fillStyle = screenColor;
      ctx.fillRect(dx + 1, my + 1, 8, 5);
      if (typingActive) {
        const scroll = Math.floor(this.elapsedSec * 8) % 3;
        ctx.fillStyle = "#e0f2fe";
        ctx.fillRect(dx + 2, my + 2 + (scroll % 2), 5, 1);
        ctx.fillRect(dx + 2, my + 4 - (scroll % 2), 3, 1);
      }
    }
    ctx.fillStyle = exp ? "#334155" : "#475569";
    ctx.fillRect(dx + 4, my + 8, 2, 2);
  }

  private drawPortableLaptop(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    status: AgentStatus,
    isSwarm: boolean,
  ): void {
    const lx = Math.round(cx - 4);
    const ly = Math.round(cy - 3);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(lx, ly, 8, 5);
    const screenColor =
      status === "error" || status === "canceled"
        ? "#ef4444"
        : isSwarm && status === "working"
          ? "#facc15"
          : status === "working"
            ? "#38bdf8"
            : "#334155";
    ctx.fillStyle = screenColor;
    ctx.fillRect(lx + 1, ly + 1, 6, 3);
    if (status === "working") {
      const flick = Math.floor(this.elapsedSec * 9) % 2;
      ctx.fillStyle = isSwarm ? "#fef9c3" : "#e0f2fe";
      ctx.fillRect(lx + 2, ly + 1 + flick, 4, 1);
    }
    ctx.fillStyle = "#475569";
    ctx.fillRect(lx - 1, ly + 5, 10, 2);
  }

  private drawPixelShockwaveRing(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    radius: number,
    outerColor: string,
    innerColor: string,
  ): void {
    const rx = Math.max(4, Math.round(radius));
    const ry = Math.max(3, Math.round(radius * 0.72));
    const hSpan = Math.max(2, Math.round(rx * 0.58));
    const vSpan = Math.max(2, Math.round(ry * 0.58));
    const diagX = Math.max(2, Math.round(rx * 0.76));
    const diagY = Math.max(2, Math.round(ry * 0.76));

    ctx.fillStyle = outerColor;
    ctx.fillRect(cx - hSpan, cy - ry, hSpan * 2, 2);
    ctx.fillRect(cx - hSpan, cy + ry - 1, hSpan * 2, 2);
    ctx.fillRect(cx - rx, cy - vSpan, 2, vSpan * 2);
    ctx.fillRect(cx + rx - 1, cy - vSpan, 2, vSpan * 2);
    ctx.fillRect(cx - diagX, cy - diagY, 2, 2);
    ctx.fillRect(cx + diagX - 1, cy - diagY, 2, 2);
    ctx.fillRect(cx - diagX, cy + diagY - 1, 2, 2);
    ctx.fillRect(cx + diagX - 1, cy + diagY - 1, 2, 2);

    ctx.fillStyle = innerColor;
    ctx.fillRect(cx - hSpan + 1, cy - ry + 1, Math.max(2, hSpan * 2 - 2), 1);
    ctx.fillRect(cx - hSpan + 1, cy + ry - 1, Math.max(2, hSpan * 2 - 2), 1);
    ctx.fillRect(cx - rx + 1, cy - vSpan + 1, 1, Math.max(2, vSpan * 2 - 2));
    ctx.fillRect(cx + rx - 1, cy - vSpan + 1, 1, Math.max(2, vSpan * 2 - 2));
  }

  private drawExplosionsOverlay(ctx: CanvasRenderingContext2D): void {
    for (const exp of this.deskExplosions.values()) {
      if (exp.elapsed > exp.duration) continue;
      const mx = exp.monitorPx.x;
      const my = exp.monitorPx.y;
      const cx = mx + 5;
      const cy = my + 3;

      if (exp.elapsed < 1.6) {
        // Stage 1 (0.0s – 1.6s): Bright pixel fireball + expanding orange/yellow shockwave rings!
        if (exp.elapsed < 1.05) {
          const r1 = 5 + (exp.elapsed / 1.05) * 25;
          this.drawPixelShockwaveRing(ctx, cx, cy, r1, "#fb923c", "#facc15");
        }
        if (exp.elapsed >= 0.45) {
          const r2 = 5 + ((exp.elapsed - 0.45) / 1.15) * 22;
          this.drawPixelShockwaveRing(ctx, cx, cy, r2, "#f97316", "#fef08a");
        }

        const boil = Math.round(Math.sin(exp.elapsed * 38) * 1.5);
        const baseR =
          exp.elapsed < 0.25
            ? 6 + (exp.elapsed / 0.25) * 8
            : exp.elapsed < 1.1
              ? 13 + boil
              : 13 - ((exp.elapsed - 1.1) / 0.5) * 6 + boil * 0.5;
        const r = Math.max(5, Math.round(baseR));
        const rCross = Math.max(3, Math.round(r * 0.72));

        // Rounded pixel fireball cross: outer red (#ef4444) -> mid orange (#fb923c) -> hot yellow (#facc15) -> white core
        ctx.fillStyle = "rgba(239, 68, 68, 0.88)";
        ctx.fillRect(cx - r, cy - rCross, r * 2, rCross * 2);
        ctx.fillRect(cx - rCross, cy - r, rCross * 2, r * 2);

        const midR = Math.max(4, Math.round(r * 0.72));
        const midCross = Math.max(2, Math.round(midR * 0.72));
        ctx.fillStyle = "#fb923c";
        ctx.fillRect(cx - midR, cy - midCross, midR * 2, midCross * 2);
        ctx.fillRect(cx - midCross, cy - midR, midCross * 2, midR * 2);

        const coreR = Math.max(2, Math.round(r * 0.46));
        ctx.fillStyle = "#facc15";
        ctx.fillRect(cx - coreR, cy - coreR, coreR * 2, coreR * 2);

        if (exp.elapsed < 0.85 || Math.floor(exp.elapsed * 18) % 3 === 0) {
          const flashR = Math.max(2, Math.round(coreR * 0.6));
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(cx - flashR, cy - flashR, flashR * 2, flashR * 2);
        }
      } else if (exp.elapsed < 5.2) {
        // Stage 2 (1.6s – 5.2s): Continuous animated pixel flames flickering out of cracked monitor + electric arcs
        ctx.fillStyle = "rgba(239, 68, 68, 0.2)";
        ctx.fillRect(mx - 3, my - 8, 16, 15);

        const tick = this.elapsedSec * 15;
        for (let col = 0; col < 4; col++) {
          const fx = mx + 1 + col * 2;
          const centerBoost = col === 1 || col === 2 ? 3 : 0;
          const h = 5 + centerBoost + Math.round((Math.sin(tick + col * 1.85) + 1) * 2.2);
          const hMid = Math.max(3, Math.round(h * 0.66));
          const hCore = Math.max(2, Math.round(h * 0.36));

          // Outer red flame tongue
          ctx.fillStyle = "#ef4444";
          ctx.fillRect(fx, my + 3 - h, 2, h);

          // Mid orange flame body
          ctx.fillStyle = "#fb923c";
          ctx.fillRect(fx, my + 3 - hMid, 2, hMid);

          // Inner yellow flame root
          ctx.fillStyle = "#facc15";
          ctx.fillRect(fx, my + 4 - hCore, 2, hCore);

          // Dancing detached ember tip above flame tongue
          if ((Math.floor(tick) + col) % 3 === 0) {
            ctx.fillStyle = col % 2 === 0 ? "#facc15" : "#fb923c";
            ctx.fillRect(fx, my + 1 - h, 1, 1);
          }
        }

        // Periodic electric short-circuit arc pixels snapping across monitor frame
        const arcStep = Math.floor(exp.elapsed * 14);
        if (arcStep % 5 === 0) {
          const leftSide = arcStep % 10 === 0;
          ctx.fillStyle = "#38bdf8";
          ctx.fillRect(leftSide ? mx - 1 : mx + 9, my + 1, 2, 1);
          ctx.fillStyle = "#facc15";
          ctx.fillRect(leftSide ? mx : mx + 8, my + 2, 1, 2);
        }
      } else {
        // Stage 3 (5.2s+): Charred cracked monitor smoking gently before extinguisher/recovery
        if (exp.elapsed < 6.2 && Math.floor(exp.elapsed * 10) % 2 === 0) {
          ctx.fillStyle = "#ef4444";
          ctx.fillRect(mx + 4, my + 2, 2, 1);
        }
        const drift = Math.floor(this.elapsedSec * 7) % 8;
        const sway = Math.round(Math.sin(this.elapsedSec * 5) * 1.5);
        ctx.fillStyle = "#64748b";
        ctx.fillRect(mx + 3 + sway, my - 1 - drift, 2, 2);
        ctx.fillStyle = "#94a3b8";
        ctx.fillRect(mx + 5 - sway, my - 4 - ((drift + 4) % 8), 2, 2);
      }
    }
  }

  private drawAnimatedEnvironment(ctx: CanvasRenderingContext2D): void {
    // 1. #13 Reactive Conference Room TV (screen rect: 21*16+6, 3*16-4, 20x13)
    const tvX = 21 * 16 + 6;
    const tvY = 3 * 16 - 4;
    const tvW = 20;
    const tvH = 13;
    const isDoomsdayWeather =
      this.weatherCondition === "heatwave" ||
      this.weatherCondition === "apocalypse" ||
      this.weatherCondition === "tornado" ||
      this.weatherCondition === "meteor_shower" ||
      this.weatherCondition === "ice_age" ||
      this.weatherCondition === "eclipse";
    const isSwarmActive = Array.from(this.actors.values()).some(
      (a) => !a.exiting && !a.onLunchOutside && Boolean(a.agent.isSwarm) && this.effectiveStatus(a) === "working",
    );
    const tvMode: "doomsday" | "swarm" | "dvd" =
      this.tvModeOverride ?? (isDoomsdayWeather ? "doomsday" : isSwarmActive ? "swarm" : "dvd");

    if (tvMode === "doomsday") {
      // Flashing Breaking News Alert Screen!
      const flash = Math.floor(this.elapsedSec * 5) % 2 === 0;
      ctx.fillStyle = "#1e1b4b";
      ctx.fillRect(tvX, tvY, tvW, tvH);
      // Red/Yellow top alert bar
      ctx.fillStyle = flash ? "#dc2626" : "#b91c1c";
      ctx.fillRect(tvX, tvY, tvW, 3);
      ctx.fillStyle = "#fef08a";
      ctx.fillRect(tvX + 2, tvY + 1, flash ? 10 : 7, 1);
      // Mini pixel news anchor silhouette on left
      ctx.fillStyle = "#f2c59f";
      ctx.fillRect(tvX + 3, tvY + 5, 3, 3);
      ctx.fillStyle = "#334155";
      ctx.fillRect(tvX + 2, tvY + 8, 5, 3);
      // Pulsing yellow warning triangle on right
      ctx.fillStyle = flash ? "#facc15" : "#f97316";
      ctx.fillRect(tvX + 13, tvY + 4, 2, 1);
      ctx.fillRect(tvX + 12, tvY + 5, 4, 2);
      ctx.fillRect(tvX + 11, tvY + 7, 6, 2);
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(tvX + 13, tvY + 5, 2, 2);
      ctx.fillRect(tvX + 13, tvY + 8, 2, 1);
      // Scrolling bottom news ticker
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(tvX, tvY + 11, tvW, 2);
      const tickX = Math.floor(this.elapsedSec * 14) % tvW;
      ctx.fillStyle = "#fde047";
      ctx.fillRect(tvX + ((tvW - tickX) % tvW), tvY + 11, 5, 1);
    } else if (tvMode === "swarm") {
      // Sala de Crisis / Live Green Radar Screen!
      ctx.fillStyle = "#052e16";
      ctx.fillRect(tvX, tvY, tvW, tvH);
      // Radar crosshair & ring pixels
      ctx.fillStyle = "#15803d";
      ctx.fillRect(tvX + 10, tvY + 1, 1, tvH - 2);
      ctx.fillRect(tvX + 2, tvY + 6, tvW - 4, 1);
      ctx.fillRect(tvX + 5, tvY + 2, 11, 1);
      ctx.fillRect(tvX + 5, tvY + 10, 11, 1);
      // Rotating radar sweep beam
      const ang = this.elapsedSec * 3.4;
      for (let r = 1; r <= 6; r++) {
        const rx = Math.round(tvX + 10 + Math.cos(ang) * r * 1.2);
        const ry = Math.round(tvY + 6 + Math.sin(ang) * r * 0.85);
        if (rx >= tvX && rx < tvX + tvW && ry >= tvY && ry < tvY + tvH) {
          ctx.fillStyle = r > 4 ? "#86efac" : "#22c55e";
          ctx.fillRect(rx, ry, 1, 1);
        }
      }
      // Pulsing active swarm blips
      const blipOn = Math.floor(this.elapsedSec * 6) % 2 === 0;
      ctx.fillStyle = blipOn ? "#bbf7d0" : "#4ade80";
      ctx.fillRect(tvX + 6, tvY + 4, 2, 2);
      ctx.fillRect(tvX + 13, tvY + 8, 2, 2);
      ctx.fillRect(tvX + 14, tvY + 3, 1, 1);
    } else {
      // Classic Bouncing DVD Logo!
      ctx.fillStyle = this.dvdColor;
      ctx.fillRect(Math.round(this.dvdX), Math.round(this.dvdY), 5, 3);
    }

    // 2. Blinking Cisco Catalyst Server Rack LEDs (extra lively when Cisco tech inspects rack!)
    const rackBoost = this.ciscoRackBoostTimer > 0;
    const tick = Math.floor(this.elapsedSec * (rackBoost ? 14 : 6));
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 5; col++) {
        const on = rackBoost
          ? (tick + row * 2 + col * 5) % 3 !== 0
          : (tick + row * 3 + col * 7) % 4 !== 0;
        ctx.fillStyle = on
          ? rackBoost && (tick + row + col) % 4 === 0
            ? "#38bdf8"
            : row === 2 && col === 3
              ? "#f59e0b"
              : "#22c55e"
          : "#1e293b";
        ctx.fillRect(22 * 16 + 6 + col * 3, 10 * 16 + 15 + row * 7, 2, 2);
      }
    }

    // 3. #14 Real Coffee Carafe Level (0..4) + Dripping Refill Animation + Power LED + Steam!
    const potX = 33 * 16 + 4;
    const potY = 3 * 16 - 1;
    const isRefilling = this.coffeeRefillTimer > 0;
    const effectiveLevel = isRefilling
      ? Math.max(1, Math.min(4, Math.ceil(((3.6 - this.coffeeRefillTimer) / 3.6) * 4)))
      : this.coffeePotLevel;
    // Empty glass carafe backdrop
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(potX, potY, 7, 6);
    ctx.fillStyle = "#e0f2fe";
    ctx.fillRect(potX + 1, potY, 5, 5);
    // Remaining dark-roast coffee liquid height (0..6px from bottom)
    const fillH = Math.round((effectiveLevel / 4) * 6);
    if (fillH > 0) {
      ctx.fillStyle = "#451a03";
      ctx.fillRect(potX, potY + (6 - fillH), 7, fillH);
      ctx.fillStyle = "#78350f";
      ctx.fillRect(potX + 1, potY + (6 - fillH), 5, 1);
    }
    // Dripping hot coffee stream while refilling!
    if (isRefilling) {
      const drip = Math.floor(this.elapsedSec * 12) % 2;
      ctx.fillStyle = "#78350f";
      ctx.fillRect(potX + 3, potY - 2 + drip, 1, Math.max(1, 6 - fillH + 2));
    }
    // Status LED on coffee machine (green = ready, blinking amber = brewing, blinking red = empty)
    const ledBlink = Math.floor(this.elapsedSec * 5) % 2 === 0;
    ctx.fillStyle = isRefilling
      ? ledBlink
        ? "#facc15"
        : "#d97706"
      : effectiveLevel > 0
        ? "#22c55e"
        : ledBlink
          ? "#ef4444"
          : "#7f1d1d";
    ctx.fillRect(33 * 16 + 11, 3 * 16 - 5, 2, 2);

    // Rising pixel steam when hot coffee is in carafe or actively brewing!
    if (effectiveLevel > 0 || isRefilling) {
      const steamOffset = Math.floor(this.elapsedSec * (isRefilling ? 6 : 3)) % 3;
      ctx.fillStyle = isRefilling ? "rgba(255, 255, 255, 0.85)" : "rgba(255, 255, 255, 0.55)";
      ctx.fillRect(33 * 16 + 6, 3 * 16 - 10 - steamOffset, 1, 2);
      ctx.fillRect(33 * 16 + 8, 3 * 16 - 12 - ((steamOffset + 1) % 3), 1, 2);
      if (isRefilling) {
        ctx.fillRect(33 * 16 + 5, 3 * 16 - 13 - ((steamOffset + 2) % 3), 1, 2);
      }
    }

    // 4. Water Cooler air bubble
    if (Math.floor(this.elapsedSec * 2) % 3 === 0) {
      ctx.fillStyle = "#e0f2fe";
      ctx.fillRect(24 * 16 + 8, 6 * 16 + 4 - (Math.floor(this.elapsedSec * 5) % 4), 1, 1);
    }
  }

  // ==================== POINTER HIT-TESTING ====================

  private clientToWorld(event: MouseEvent): { wx: number; wy: number } {
    const rect = this.canvas.getBoundingClientRect();
    const totalW = this.parkingUnlocked ? PARKING_W + WORLD_W : WORLD_W;
    const scaleX = totalW / Math.max(1, rect.width);
    const scaleY = WORLD_H / Math.max(1, rect.height);
    return {
      wx: (event.clientX - rect.left) * scaleX - (this.parkingUnlocked ? PARKING_W : 0),
      wy: (event.clientY - rect.top) * scaleY,
    };
  }

  private hitTestActor(wx: number, wy: number): SimActor | null {
    const sorted = Array.from(this.actors.values())
      .filter((a) => !a.exiting && !a.onLunchOutside)
      .sort((a, b) => b.y - a.y);
    for (const actor of sorted) {
      if (wx >= actor.x - 11 && wx <= actor.x + 11 && wy >= actor.y - 26 && wy <= actor.y + 8) {
        return actor;
      }
    }
    for (const actor of sorted) {
      const station = DESK_STATIONS[actor.deskId];
      const seat = station?.seat ?? (actor.annexSlotIndex !== null ? ANNEX_SLOTS[actor.annexSlotIndex % ANNEX_SLOTS.length].seat : null);
      if (!seat) continue;
      const deskX = seat.tx * TILE_SIZE + 8;
      const deskY = seat.ty * TILE_SIZE + 14;
      if (Math.abs(wx - deskX) <= 22 && Math.abs(wy - deskY) <= 16) {
        return actor;
      }
    }
    return null;
  }

  private hitTestJello(wx: number, wy: number): boolean {
    if (!this.jelloDeskId || !DESK_STATIONS[this.jelloDeskId]) return false;
    const station = DESK_STATIONS[this.jelloDeskId];
    const jx = station.monitorPx.x + 13;
    const jy = station.monitorPx.y + 1;
    return wx >= jx - 2 && wx <= jx + 11 && wy >= jy - 2 && wy <= jy + 9;
  }

  private hitTestPet(wx: number, wy: number): boolean {
    if (this.officePetKind === "none") return false;
    return Math.abs(wx - this.petState.x) <= 9 && wy >= this.petState.y - 14 && wy <= this.petState.y + 5;
  }

  private hitTestProp(wx: number, wy: number): ClickablePropRect | null {
    for (const prop of CLICKABLE_PROP_RECTS) {
      if (wx >= prop.x && wx <= prop.x + prop.w && wy >= prop.y && wy <= prop.y + prop.h) {
        return prop;
      }
    }
    return null;
  }

  private handlePropClick(prop: ClickablePropRect): void {
    if (prop.id === "tv") {
      const speedScale = Math.hypot(this.dvdVx, this.dvdVy) > 26 ? 0.65 : 1.35;
      this.dvdVx *= speedScale;
      this.dvdVy *= speedScale;
      const colors = ["#38bdf8", "#f43f5e", "#4ade80", "#facc15", "#c084fc"];
      this.dvdColor = colors[(colors.indexOf(this.dvdColor) + 1) % colors.length];
      this.addPropReaction(prop.x + prop.w / 2, prop.y - 4, "📺 ¡DVD Turbo!");
      return;
    }

    if (prop.id === "copier") {
      if (this.xeroxJammed) {
        this.fixXeroxJam();
        for (const actor of this.actors.values()) {
          if (actor.routine === "walking_to_xerox" || actor.routine === "fixing_xerox") {
            actor.routine = "at_desk_idle";
            this.navigateActorTo(actor, actor.assignedSeat, 54);
          }
        }
        return;
      }
      const originX = 10 * 16 + 10;
      const originY = 11 * 16 + 3;
      const paperColors = ["#ffffff", "#f8fafc", "#e2e8f0"];
      for (let i = 0; i < 18; i++) {
        const angle = -Math.PI * (0.15 + Math.random() * 0.7);
        const spd = 18 + Math.random() * 28;
        const life = 0.7 + Math.random() * 0.55;
        this.pushParticle({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd - 8,
          gravity: 34,
          life,
          maxLife: life,
          color: paperColors[i % paperColors.length],
          size: 2,
        });
      }
      this.addPropReaction(originX, originY - 12, "📄 PC LOAD LETTER");
      for (const actor of this.actors.values()) {
        if (!actor.exiting && !actor.onLunchOutside && Math.hypot(actor.x - originX, actor.y - originY) < 64) {
          this.setReaction(actor, "📄 PC LOAD LETTER", 3.2);
        }
      }
      return;
    }

    if (prop.id === "water_cooler") {
      const wx = 24 * 16 + 8;
      const wy = 6 * 16 + 3;
      for (let i = 0; i < 10; i++) {
        this.pushParticle({
          x: wx + (Math.random() - 0.5) * 6,
          y: wy,
          vx: (Math.random() - 0.5) * 10,
          vy: -12 - Math.random() * 14,
          life: 0.65 + Math.random() * 0.35,
          maxLife: 1.0,
          color: i % 2 === 0 ? "#bae6fd" : "#e0f2fe",
          size: 2,
        });
      }
      const coolerSpots = [OFFICE_POIS.waterCoolerLeft, OFFICE_POIS.waterCoolerRight];
      let attracted = 0;
      for (const actor of this.actors.values()) {
        if (attracted >= 2) break;
        if (
          actor.exiting ||
          actor.onLunchOutside ||
          actor.walkingToLunchDoor ||
          actor.deskId === "desk-principal-boss" ||
          actor.agent.zone === "automatizaciones"
        ) {
          continue;
        }
        if (this.effectiveStatus(actor) !== "idle" || actor.rescueTarget) continue;
        actor.idleConfirmTimer = 0;
        actor.coffeeSlotIndex = null;
        actor.routine = "walking_to_lounge";
        actor.heldItem = "coffee";
        this.setReaction(actor, "💧 ¡Charla en el dispensador!", 3.6);
        this.navigateActorTo(actor, coolerSpots[attracted], 54);
        attracted++;
      }
      if (attracted === 0) {
        this.addPropReaction(wx, wy - 10, "💧 ¡Agua fresca!");
      }
      return;
    }

    if (prop.id === "plant_boss" || prop.id === "plant_cisco" || prop.id === "plant_annex") {
      this.bloomedPlants[prop.id] = 20;
      const petalColors = ["#f472b6", "#facc15", "#4ade80"];
      for (let i = 0; i < 8; i++) {
        this.pushParticle({
          x: prop.x + 6 + (Math.random() - 0.5) * 6,
          y: prop.y + 2,
          vx: (Math.random() - 0.5) * 16,
          vy: -10 - Math.random() * 14,
          gravity: 16,
          life: 0.7 + Math.random() * 0.4,
          maxLife: 1.1,
          color: petalColors[i % petalColors.length],
          size: 2,
        });
      }
      this.onClickProp?.(prop.id);
      return;
    }

    if (prop.id === "wall_extinguisher") {
      const now = performance.now();
      this.fireExtinguisherClicks = this.fireExtinguisherClicks.filter((t) => now - t < 4000);
      this.fireExtinguisherClicks.push(now);
      if (this.fireExtinguisherClicks.length >= 3) {
        this.fireExtinguisherClicks = [];
        this.triggerFireDrill();
      } else {
        this.addPropReaction(
          prop.x + 6,
          prop.y - 10,
          `🧯 Extintor (${this.fireExtinguisherClicks.length}/3)`,
          2.6,
        );
        this.onClickProp?.(prop.id);
      }
      return;
    }

    if (prop.id === "whiteboard") {
      this.addPropReaction(prop.x + prop.w / 2, prop.y + 10, "📌 Pizarra viva sincronizada", 2.8);
      this.onClickProp?.(prop.id);
      return;
    }

    if (
      prop.id === "dundie_shelf" ||
      prop.id === "explosion_sign" ||
      prop.id === "employee_plaque" ||
      prop.id === "dundie_showcase" ||
      prop.id === "main_entrance_door"
    ) {
      this.onClickProp?.(prop.id);
    }
  }

  private bindPointerEvents(): void {
    this.canvas.addEventListener("mousemove", (event) => {
      this.lastPointerActivityMs = performance.now();
      const { wx, wy } = this.clientToWorld(event);
      const hit = this.hitTestActor(wx, wy);
      const jelloHit = !hit && this.hitTestJello(wx, wy);
      const petHit = !hit && !jelloHit && this.hitTestPet(wx, wy);
      const propHit = !hit && !jelloHit && !petHit ? this.hitTestProp(wx, wy) : null;
      this.hoveredAgentId = hit ? hit.id : null;
      this.hoveredPropId = propHit ? propHit.id : null;
      this.canvas.style.cursor = hit || jelloHit || petHit || propHit ? "pointer" : "default";
    });

    this.canvas.addEventListener("mouseleave", () => {
      this.hoveredAgentId = null;
      this.hoveredPropId = null;
    });

    this.canvas.addEventListener("contextmenu", (event) => {
      this.lastPointerActivityMs = performance.now();
      const { wx, wy } = this.clientToWorld(event);
      const hit = this.hitTestActor(wx, wy);
      if (hit) {
        event.preventDefault();
        this.onContextMenuAgent?.(hit.id, event.clientX, event.clientY);
      }
    });

    this.canvas.addEventListener("click", (event) => {
      this.lastPointerActivityMs = performance.now();
      const { wx, wy } = this.clientToWorld(event);
      if (this.hitTestJello(wx, wy) && this.jelloDeskId) {
        const deskId = this.jelloDeskId;
        this.jelloDeskId = null;
        const station = DESK_STATIONS[deskId];
        if (station) {
          for (let i = 0; i < 10; i++) {
            this.pushParticle({
              x: station.monitorPx.x + 17,
              y: station.monitorPx.y + 3,
              vx: (Math.random() - 0.5) * 28,
              vy: -14 - Math.random() * 16,
              gravity: 40,
              life: 0.65,
              maxLife: 0.65,
              color: i % 2 === 0 ? "#facc15" : "#fef08a",
              size: 2,
            });
          }
          this.addPropReaction(station.monitorPx.x + 16, station.monitorPx.y - 10, "🍮 ¡Engrapadora liberada!");
        }
        for (const actor of this.actors.values()) {
          if (actor.deskId === deskId && !actor.exiting && !actor.onLunchOutside) {
            this.setReaction(actor, "🍮 ¡Engrapadora liberada!", 3.6);
          }
        }
        return;
      }

      if (this.hitTestPet(wx, wy)) {
        this.petState.sleeping = false;
        this.petState.roamTimer = 4;
        this.petState.reaction = this.officePetKind === "cat" ? "🐱 ¡Prrrr! ❤️" : "🐶 ¡Guau! ❤️";
        this.petState.reactionTimer = 3.0;
        return;
      }

      const hit = this.hitTestActor(wx, wy);
      if (hit) {
        this.onSelectAgent(hit.id);
        return;
      }

      const prop = this.hitTestProp(wx, wy);
      if (prop) {
        this.handlePropClick(prop);
      }
    });
  }
}
