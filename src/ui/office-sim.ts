import type { AgentStatus, OfficeAgent, OfficeSnapshot, ZoneId } from "../server/types.js";
import {
  ANNEX_SLOTS,
  buildWalkGrid,
  createStaticOfficeCanvas,
  DESK_STATIONS,
  drawDynamicAutomationStation,
  findGridPath,
  OFFICE_POIS,
  TILE_SIZE,
  WORLD_H,
  WORLD_W,
  type AnnexSlot,
  type Facing,
  type GridPoint,
} from "./pixel-map.js";
import {
  drawPixelCharacter,
  drawPixelReactionAndTag,
  getPixelAppearance,
  type HeldItem,
  type PixelAppearance,
  type SpritePose,
} from "./pixel-sprites.js";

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
  | "exiting_door";

interface SimActor {
  id: string;
  deskId: string;
  agent: OfficeAgent;
  appearance: PixelAppearance;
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
  lastCancelStamp: string;
  errandStep: number;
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
  elapsed: number;
  duration: number;
}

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

// Hysteresis window (seconds) before a finished agent gets up to grab coffee
const IDLE_COFFEE_HYSTERESIS_SEC = 7.0;

function tileCenterPx(tx: number, ty: number): { x: number; y: number } {
  return {
    x: tx * TILE_SIZE + TILE_SIZE / 2,
    y: ty * TILE_SIZE + TILE_SIZE - 2,
  };
}

export class PixelOfficeSimulation {
  private static readonly MAX_PARTICLES = 120;

  public readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly walkGrid: boolean[][];
  private bgCanvas: HTMLCanvasElement;
  private isDark = false;

  private readonly actors = new Map<string, SimActor>();
  private readonly deskExplosions = new Map<string, DeskExplosion>();
  private particles: FloatingParticle[] = [];

  private selectedAgentId: string | null = null;
  private hoveredAgentId: string | null = null;
  private activeZoneFilter: ZoneId | "all" = "all";
  private onSelectAgent: (agentId: string) => void;

  private rafId: number | null = null;
  private lastFrameMs = 0;
  private elapsedSec = 0;

  // Conference TV bouncing DVD logo state!
  private dvdX = 21 * 16 + 8;
  private dvdY = 3 * 16 - 2;
  private dvdVx = 9;
  private dvdVy = 6;
  private dvdColor = "#38bdf8";

  constructor(options: { isDark: boolean; onSelectAgent: (agentId: string) => void }) {
    this.isDark = options.isDark;
    this.onSelectAgent = options.onSelectAgent;

    this.canvas = document.createElement("canvas");
    this.canvas.width = WORLD_W;
    this.canvas.height = WORLD_H;
    this.canvas.className = "pixel-office-canvas";
    this.canvas.setAttribute("role", "img");
    this.canvas.setAttribute("aria-label", "Oficina 2D Pixel Art estilo The Office en vivo");

    this.ctx = this.canvas.getContext("2d")!;
    this.ctx.imageSmoothingEnabled = false;

    this.walkGrid = buildWalkGrid();
    this.bgCanvas = createStaticOfficeCanvas(this.isDark);

    this.bindPointerEvents();
  }

  public start(): void {
    if (this.rafId !== null) return;
    this.lastFrameMs = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.08, Math.max(0.001, (now - this.lastFrameMs) / 1000));
      this.lastFrameMs = now;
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

  public setTheme(isDark: boolean): void {
    if (this.isDark === isDark) return;
    this.isDark = isDark;
    this.bgCanvas = createStaticOfficeCanvas(isDark);
  }

  public setSelectionAndFilter(selectedAgentId: string | null, zoneFilter: ZoneId | "all"): void {
    this.selectedAgentId = selectedAgentId;
    this.activeZoneFilter = zoneFilter;
  }

  private getDeskSeat(agent: OfficeAgent, indexHint: number, annexSlotIndex: number | null): GridPoint {
    if (agent.zone === "automatizaciones" && annexSlotIndex !== null) {
      const slot = ANNEX_SLOTS[annexSlotIndex % ANNEX_SLOTS.length];
      return slot.seat;
    }

    const direct = DESK_STATIONS[agent.deskId];
    if (direct) return direct.seat;

    // Generic temporary auxiliary agents (research, self, etc.) sit in Sala de Juntas!
    if (agent.isTemporary && agent.zone === "principal") {
      const confPool = [
        OFFICE_POIS.confTop1,
        OFFICE_POIS.confBot1,
        OFFICE_POIS.confTop2,
        OFFICE_POIS.confBot2,
        OFFICE_POIS.confTop3,
        OFFICE_POIS.confBot3,
      ];
      return confPool[indexHint % confPool.length];
    }

    const fallbacks: Record<ZoneId, GridPoint[]> = {
      principal: [OFFICE_POIS.confTop1, OFFICE_POIS.confBot1, OFFICE_POIS.bossGuestLeft, OFFICE_POIS.bossGuestRight],
      cisco: [OFFICE_POIS.ciscoHotDesk1, OFFICE_POIS.ciscoHotDesk2, OFFICE_POIS.ciscoHotDesk3, OFFICE_POIS.ciscoRack],
      odoo: [OFFICE_POIS.odooHotDesk1, OFFICE_POIS.odooHotDesk2, OFFICE_POIS.odooHotDesk3, OFFICE_POIS.odooCabinets],
      creativo: [OFFICE_POIS.creativeHotDesk1, OFFICE_POIS.creativeEasel, OFFICE_POIS.creativePlotter],
      automatizaciones: ANNEX_SLOTS.map((s) => s.seat),
    };
    const pool = fallbacks[agent.zone];
    return pool[indexHint % pool.length];
  }

  private getMonitorPxForActor(actor: SimActor): { x: number; y: number } {
    if (actor.annexSlotIndex !== null) {
      return ANNEX_SLOTS[actor.annexSlotIndex % ANNEX_SLOTS.length].monitorPx;
    }
    const station = DESK_STATIONS[actor.deskId];
    if (station) return station.monitorPx;
    return { x: Math.round(actor.x - 5), y: Math.round(actor.y - 10) };
  }

  private navigateActorTo(actor: SimActor, target: GridPoint, speed = 56): void {
    const curTx = Math.round((actor.x - TILE_SIZE / 2) / TILE_SIZE);
    const curTy = Math.round((actor.y - (TILE_SIZE - 2)) / TILE_SIZE);
    actor.path = findGridPath(this.walkGrid, curTx, curTy, target.tx, target.ty);
    actor.targetFacing = target.facing ?? "down";
    actor.speedPx = speed;
  }

  private setReaction(actor: SimActor, text: string, duration = 3.2): void {
    actor.reaction = text;
    actor.reactionTimer = duration;
  }

  private pushParticle(particle: FloatingParticle): void {
    this.particles.push(particle);
    if (this.particles.length > PixelOfficeSimulation.MAX_PARTICLES) {
      this.particles.splice(0, this.particles.length - PixelOfficeSimulation.MAX_PARTICLES);
    }
  }

  public syncSnapshot(snapshot: OfficeSnapshot): void {
    const seenKeys = new Set<string>();
    let nextAnnexSlot = 0;

    const allEntities = [...snapshot.agents, ...(snapshot.automations ?? [])];

    allEntities.forEach((agent, idx) => {
      const actorKey = agent.deskId || agent.id;
      seenKeys.add(actorKey);

      const annexSlotIndex =
        agent.zone === "automatizaciones" ? nextAnnexSlot++ % ANNEX_SLOTS.length : null;
      const seat = this.getDeskSeat(agent, idx, annexSlotIndex);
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

        actor = {
          id: agent.id,
          deskId: agent.deskId,
          agent,
          appearance: getPixelAppearance(agent.deskId, agent.characterStyle),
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
          heldItem: isArrivingReinforcement || walkInFromBriefing ? "folder" : "none",
          reaction:
            agent.status === "canceled"
              ? "💥 ¡CANCELADO! 🔥"
              : agent.status === "error"
                ? "🚨 ¡Error!"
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
          lastCancelStamp: "",
          errandStep: 0,
        };
        this.actors.set(actorKey, actor);

        if (agent.status === "canceled") {
          actor.lastCancelStamp = cancelStamp;
          this.triggerComputerExplosion(actor);
        } else if (isArrivingReinforcement || walkInFromBriefing) {
          this.navigateActorTo(actor, seat, isArrivingReinforcement ? 74 : 64);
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

      actor.id = agent.id;
      actor.agent = agent;
      actor.annexSlotIndex = annexSlotIndex;
      actor.appearance = getPixelAppearance(agent.deskId, agent.characterStyle);

      const prevStatus = actor.lastServerStatus;
      const prevAction = actor.lastServerAction;
      actor.lastServerStatus = agent.status;
      actor.lastServerAction = agent.currentAction;

      if (agent.status === "canceled" || agent.status === "error") {
        actor.overrideTimer = 0;
        actor.overrideStatus = null;
        actor.overrideAction = null;
      }

      if (actor.overrideTimer > 0) return;

      if (
        agent.status === "canceled" &&
        (prevStatus !== "canceled" ||
          (cancelStamp !== actor.lastCancelStamp && !this.deskExplosions.has(actor.deskId)))
      ) {
        actor.idleConfirmTimer = 0;
        actor.lastCancelStamp = cancelStamp;
        this.triggerComputerExplosion(actor);
      } else if (agent.status === "error" && prevStatus !== "error") {
        actor.idleConfirmTimer = 0;
        this.sendActorToError(actor);
      } else if (agent.status === "working" && prevStatus !== "working") {
        actor.idleConfirmTimer = 0;
        this.dispatchTaskMovement(actor, seat, agent.isSubagent);
      } else if (agent.status === "working") {
        actor.idleConfirmTimer = 0;
        if (agent.currentAction !== prevAction) {
          this.setReaction(actor, agent.turnState === "thinking" ? "💭 Analizando..." : `⚡ ${agent.activeTool || "Ejecutando"}`, 2.4);
        }
      } else if (agent.status === "idle" && prevStatus === "working") {
        // DO NOT run for coffee immediately! Start hysteresis countdown at the desk first.
        actor.idleConfirmTimer = IDLE_COFFEE_HYSTERESIS_SEC;
        this.setReaction(actor, "⏳ Confirmando cierre...", 2.8);
      }
    });

    // Complete exit walk all the way to mainEntranceDoor (no premature 4.2s timeout!)
    for (const [key, actor] of this.actors.entries()) {
      if (!seenKeys.has(key)) {
        if (actor.exiting) continue;

        if (actor.agent.isTemporary) {
          actor.exiting = true;
          actor.exitFade = 1;
          actor.routine = "exiting_door";
          actor.heldItem = "none";
          actor.routineTimer = 24; // Safety cap only if blocked, normal deletion happens on arrival!
          this.setReaction(actor, "👋 ¡Misión cumplida!", 4.5);
          this.navigateActorTo(actor, OFFICE_POIS.mainEntranceDoor, 70);
        } else {
          this.actors.delete(key);
        }
      }
    }
  }

  private dispatchTaskMovement(actor: SimActor, seat: GridPoint, briefWithBoss: boolean): void {
    actor.heldItem = "folder";
    if (actor.agent.zone === "automatizaciones") {
      actor.routine = "walking_to_desk_task";
      this.setReaction(actor, "⏰ ¡Hora del cron!", 3.2);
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

  private startCoffeeRun(actor: SimActor): void {
    actor.routine = "walking_to_coffee";
    actor.heldItem = "none";
    this.navigateActorTo(actor, OFFICE_POIS.coffeeMaker, 52);
  }

  private sendActorToError(actor: SimActor): void {
    const seat = this.getDeskSeat(actor.agent, 0, actor.annexSlotIndex);
    actor.routine = "error_panic";
    actor.heldItem = "none";
    actor.routineTimer = 8;
    this.setReaction(actor, "🚨 ¡ALERTA CRÍTICA!", 4.5);
    this.navigateActorTo(actor, seat, 82);
  }

  /**
   * Exploding computer sequence when the user cancels a running request (USER_CANCELED).
   */
  public triggerComputerExplosion(actor: SimActor): void {
    const seat = this.getDeskSeat(actor.agent, 0, actor.annexSlotIndex);
    const seatPx = tileCenterPx(seat.tx, seat.ty);
    // Snap/step back to desk to witness their monitor blow up!
    actor.x = seatPx.x;
    actor.y = seatPx.y + 4; // Jump back 4px in shock!
    actor.tx = seat.tx;
    actor.ty = seat.ty;
    actor.path = [];
    actor.facing = seat.facing ?? "down";
    actor.routine = "cancel_shocked";
    actor.routineTimer = 7.2;
    actor.idleConfirmTimer = 0;
    actor.heldItem = "none";
    this.setReaction(actor, "💥 ¡CANCELADO! 🔥", 6.0);

    const monitorPx = this.getMonitorPxForActor(actor);
    this.deskExplosions.set(actor.deskId, {
      deskId: actor.deskId,
      monitorPx,
      elapsed: 0,
      duration: 7.5,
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

    // Nearby coworkers react in shock!
    for (const other of this.actors.values()) {
      if (other === actor || other.exiting) continue;
      if (Math.hypot(other.x - actor.x, other.y - actor.y) < 84) {
        this.setReaction(other, "😱 ¡Explosión!", 4.0);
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

      const seat = this.getDeskSeat(actor.agent, i++, actor.annexSlotIndex);
      this.dispatchTaskMovement(actor, seat, actor.deskId !== "desk-principal-boss" && i % 2 === 1);
    }
  }

  public triggerCoffeeBreak(): void {
    let idx = 0;
    for (const actor of this.actors.values()) {
      if (actor.exiting) continue;
      actor.idleConfirmTimer = 0;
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
      const seatKey = CONF_SEATS[idx % CONF_SEATS.length];
      actor.overrideStatus = "working";
      actor.overrideAction = "En junta general (Sala de Conferencias)";
      actor.overrideTimer = 16;
      actor.routine = "conference_meeting";
      actor.routineTimer = 14;
      actor.heldItem = idx === 0 ? "coffee" : "folder";
      this.setReaction(
        actor,
        actor.deskId === "desk-principal-boss" ? "📣 ¡Sala de juntas, 5 min!" : "📋 ¡Voy a la junta!",
        3.8,
      );
      this.navigateActorTo(actor, OFFICE_POIS[seatKey], 68);
      idx++;
    }
  }

  public triggerSimulatedAlert(): void {
    const target =
      Array.from(this.actors.values()).find((a) => a.deskId === "desk-cisco-sandbox") ??
      Array.from(this.actors.values())[0];
    if (!target) return;
    target.idleConfirmTimer = 0;
    target.overrideStatus = "error";
    target.overrideAction = "Alerta: conflicto VLAN 40 en router";
    target.overrideTimer = 12;
    this.sendActorToError(target);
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
    target.overrideTimer = 7.8;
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

    const seat = this.getDeskSeat(syntheticAgent, cloneNum, null);
    const actor: SimActor = {
      id: tempKey,
      deskId: tempKey,
      agent: syntheticAgent,
      appearance: getPixelAppearance(tempKey, syntheticAgent.characterStyle),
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
      heldItem: "folder",
      reaction: `🚪 ¡Llegó refuerzo ${params.name}!`,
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
      lastCancelStamp: "",
      errandStep: 0,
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
      this.navigateActorTo(actor, OFFICE_POIS[prep.poi], 52);
    }

    if (actor.path.length === 0) {
      actor.routine = "at_desk_idle";
      actor.heldItem = "none";
      actor.routineTimer = 4.5 + Math.random() * 3;
    }
  }

  private update(dt: number): void {
    // 1. Update Conference Room TV bouncing DVD logo!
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
        for (const a of this.actors.values()) {
          if (a.tx >= 12 && a.tx <= 22 && a.ty <= 7) {
            this.setReaction(a, "🎉 ¡DIO EN LA ESQUINA!", 3.5);
          }
        }
      }
    }

    // 2. Update 7.5s multi-stage desk computer explosions, electric sparks & smoke plumes
    const smokePalette = ["#334155", "#64748b", "#94a3b8"];
    const emberPalette = ["#fef08a", "#facc15", "#fb923c", "#ef4444"];
    for (const [deskId, exp] of this.deskExplosions.entries()) {
      exp.elapsed += dt;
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
        // Stage 3 (5.2s – 7.5s): charred cracked monitor smoking gently before recovery
        const fadeFactor = Math.max(0.25, 1 - (exp.elapsed - 5.2) / 2.3);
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

    // 4. Update actors
    let idx = 0;
    for (const [actorKey, actor] of this.actors.entries()) {
      idx++;
      if (actor.overrideTimer > 0) {
        actor.overrideTimer = Math.max(0, actor.overrideTimer - dt);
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

      const status = this.effectiveStatus(actor);
      const seat = this.getDeskSeat(actor.agent, idx, actor.annexSlotIndex);

      // Hysteresis countdown: confirm idle really holds for 7s before going for coffee!
      if (!actor.exiting && actor.idleConfirmTimer > 0) {
        if (status !== "idle") {
          actor.idleConfirmTimer = 0;
        } else {
          actor.idleConfirmTimer -= dt;
          if (actor.idleConfirmTimer <= 0) {
            actor.idleConfirmTimer = 0;
            this.setReaction(actor, "✅ ¡Consulta lista! Voy por café", 3.4);
            this.startCoffeeRun(actor);
          }
        }
      }

      // Walk along BFS tile path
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

        const step = actor.speedPx * dt;
        if (dist <= step) {
          actor.x = targetPx.x;
          actor.y = targetPx.y;
          actor.tx = nextTile.tx;
          actor.ty = nextTile.ty;
          actor.path.shift();
          if (actor.path.length === 0) {
            actor.facing = actor.targetFacing;
            this.onActorArrived(actor, seat, status);
          }
        } else {
          actor.x += (dx / dist) * step;
          actor.y += (dy / dist) * step;
        }
        continue;
      }

      // Stationary routine timers
      actor.routineTimer -= dt;

      if (actor.routine === "at_desk_working" && Math.random() < dt * 3.5) {
        this.pushParticle({
          x: actor.x + (Math.random() * 10 - 5),
          y: actor.y - 16,
          vx: (Math.random() - 0.5) * 6,
          vy: -10 - Math.random() * 8,
          life: 0.7,
          maxLife: 0.7,
          color: actor.agent.zone === "automatizaciones" ? "#a78bfa" : "#38bdf8",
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
        // Safety deadline elapsed without reaching door
        this.actors.delete(actorKey);
        continue;
      }

      if (actor.routine === "cancel_shocked") {
        // Recover cleanly after 7.5s explosion sequence
        actor.routine = "at_desk_idle";
        actor.routineTimer = 6;
        const pos = tileCenterPx(seat.tx, seat.ty);
        actor.x = pos.x;
        actor.y = pos.y;
        actor.tx = seat.tx;
        actor.ty = seat.ty;
        this.setReaction(actor, "🔧 Monitor reiniciado", 3.0);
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
          // Stay seated if waiting on thinking/subagents; only do brief physical work errands when using tools
          const isAutomation = actor.agent.zone === "automatizaciones";
          const errandChance = isAutomation ? 0.55 : 0.35;
          if ((isAutomation || actor.agent.turnState !== "thinking") && Math.random() < errandChance) {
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
          if (Math.random() < 0.62) {
            this.setReaction(actor, "☕ Voy por un café", 2.8);
            this.startCoffeeRun(actor);
          } else {
            const dest = IDLE_DESTINATIONS[Math.floor(Math.random() * IDLE_DESTINATIONS.length)];
            actor.routine = "walking_to_lounge";
            actor.heldItem = dest.item;
            this.setReaction(actor, dest.reaction, 3.0);
            this.navigateActorTo(actor, OFFICE_POIS[dest.poi], 48);
          }
        } else if (actor.routine === "brewing_coffee") {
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
          const nearby = this.findNearbyCoworker(actor, 44);
          if (nearby && Math.random() < 0.55) {
            actor.facing = nearby.x < actor.x ? "left" : "right";
            const chats = ["💬 ¿Todo bien en Odoo?", "😂 Jajaja clásico Michael", "☕ Otro café más", "👀 ¿Viste ese commit?"];
            this.setReaction(actor, chats[Math.floor(Math.random() * chats.length)], 3.2);
            actor.routineTimer = 4.5 + Math.random() * 4;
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

    if (actor.routine === "walking_to_briefing") {
      this.setReaction(actor, "🫡 ¡Entendido jefe!", 2.2);
      actor.routine = "walking_to_desk_task";
      window.setTimeout(() => {
        if (!actor.exiting && this.effectiveStatus(actor) === "working") {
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
      actor.routineTimer = 3.2 + Math.random() * 2;
      return;
    }

    if (actor.routine === "walking_to_coffee") {
      actor.routine = "brewing_coffee";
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
      actor.routineTimer = 10;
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
      if (other === actor || other.exiting) continue;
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

    // 1. Blit static Dunder Mifflin Scranton background
    ctx.drawImage(this.bgCanvas, 0, 0);

    // 2. Draw dynamic Automation Annex stations ONLY for existing automations (zero clutter if 0!)
    const sortedActors = Array.from(this.actors.values()).sort((a, b) => a.y - b.y);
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

    // 3. Draw animated environmental props
    this.drawAnimatedEnvironment(ctx);

    // 4. Y-sort characters back-to-front
    for (const actor of sortedActors) {
      const status = this.effectiveStatus(actor);
      const isWalking = actor.path.length > 0;
      const station = DESK_STATIONS[actor.deskId];
      const annexSeat = actor.annexSlotIndex !== null ? ANNEX_SLOTS[actor.annexSlotIndex % ANNEX_SLOTS.length].seat : null;
      const ownSeat = station?.seat ?? annexSeat;

      const isAtOwnSeat =
        !isWalking &&
        ownSeat !== null &&
        Math.abs(actor.x - tileCenterPx(ownSeat.tx, ownSeat.ty).x) < 4 &&
        Math.abs(actor.y - tileCenterPx(ownSeat.tx, ownSeat.ty).y) < 4;

      let pose: SpritePose = "idle";
      if (isWalking) {
        pose = "walk";
      } else if (
        status === "error" ||
        actor.routine === "cancel_shocked" ||
        (status === "canceled" && this.deskExplosions.has(actor.deskId))
      ) {
        pose = "panic";
      } else if (isAtOwnSeat && status === "working" && actor.agent.turnState !== "thinking" && actor.idleConfirmTimer <= 0) {
        pose = "sit_type";
      } else if (isAtOwnSeat) {
        pose = "sit_idle";
      }

      const dimmed = this.activeZoneFilter !== "all" && actor.agent.zone !== this.activeZoneFilter;
      const selected = this.selectedAgentId === actor.id || this.hoveredAgentId === actor.id;

      ctx.save();
      if (actor.exiting && actor.exitFade < 1) {
        ctx.globalAlpha = actor.exitFade;
      }

      drawPixelCharacter({
        ctx,
        x: actor.x,
        y: actor.y,
        facing: actor.facing,
        pose,
        animTime: this.elapsedSec,
        appearance: actor.appearance,
        heldItem: actor.heldItem,
        selected,
        dimmed,
      });
      ctx.restore();

      // Draw workstation monitor on desk AFTER character if facing down
      if (station && station.seat.facing === "down") {
        this.drawDeskMonitor(ctx, actor.deskId, station.monitorPx.x, station.monitorPx.y, status, isAtOwnSeat && status === "working");
      } else if (actor.annexSlotIndex !== null) {
        const slot = ANNEX_SLOTS[actor.annexSlotIndex % ANNEX_SLOTS.length];
        this.drawDeskMonitor(ctx, actor.deskId, slot.monitorPx.x, slot.monitorPx.y, status, isAtOwnSeat && status === "working");
      }
    }

    // Draw monitors for facing-up desks
    for (const actor of sortedActors) {
      const station = DESK_STATIONS[actor.deskId];
      if (station && station.seat.facing === "up") {
        const status = this.effectiveStatus(actor);
        this.drawDeskMonitor(ctx, actor.deskId, station.monitorPx.x, station.monitorPx.y, status, status === "working");
      }
    }

    // 5. Draw pixel explosions & floating particles
    this.drawExplosionsOverlay(ctx);
    for (const p of this.particles) {
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }

    // 6. Draw reaction bubbles & status tags on top
    for (const actor of sortedActors) {
      const dimmed = this.activeZoneFilter !== "all" && actor.agent.zone !== this.activeZoneFilter;
      if (dimmed) continue;
      const status = this.effectiveStatus(actor);
      const selected = this.selectedAgentId === actor.id || this.hoveredAgentId === actor.id;

      drawPixelReactionAndTag({
        ctx,
        x: actor.x,
        y: actor.y,
        name: actor.agent.name,
        reaction: actor.reaction,
        statusTag: this.effectiveAction(actor),
        isError: status === "error" || status === "canceled",
        isWorking: status === "working",
        selected,
        animTime: this.elapsedSec,
      });
    }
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
        // Stage 3 (5.2s – 7.5s): Charred cracked monitor cooling down in soot before restart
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
        // Stage 3 (5.2s – 7.5s): Charred cracked monitor smoking gently before clean recovery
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
    // 1. Bouncing DVD Logo inside the Conference Room TV!
    ctx.fillStyle = this.dvdColor;
    ctx.fillRect(Math.round(this.dvdX), Math.round(this.dvdY), 5, 3);

    // 2. Blinking Cisco Catalyst Server Rack LEDs
    const tick = Math.floor(this.elapsedSec * 6);
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 5; col++) {
        const on = (tick + row * 3 + col * 7) % 4 !== 0;
        ctx.fillStyle = on ? (row === 2 && col === 3 ? "#f59e0b" : "#22c55e") : "#1e293b";
        ctx.fillRect(22 * 16 + 6 + col * 3, 10 * 16 + 15 + row * 7, 2, 2);
      }
    }

    // 3. Coffee Maker rising pixel steam
    const steamOffset = Math.floor(this.elapsedSec * 3) % 3;
    ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
    ctx.fillRect(33 * 16 + 6, 3 * 16 - 10 - steamOffset, 1, 2);
    ctx.fillRect(33 * 16 + 8, 3 * 16 - 12 - ((steamOffset + 1) % 3), 1, 2);

    // 4. Water Cooler air bubble
    if (Math.floor(this.elapsedSec * 2) % 3 === 0) {
      ctx.fillStyle = "#e0f2fe";
      ctx.fillRect(24 * 16 + 8, 6 * 16 + 4 - (Math.floor(this.elapsedSec * 5) % 4), 1, 1);
    }
  }

  // ==================== POINTER HIT-TESTING ====================

  private clientToWorld(event: MouseEvent): { wx: number; wy: number } {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = WORLD_W / Math.max(1, rect.width);
    const scaleY = WORLD_H / Math.max(1, rect.height);
    return {
      wx: (event.clientX - rect.left) * scaleX,
      wy: (event.clientY - rect.top) * scaleY,
    };
  }

  private hitTestActor(wx: number, wy: number): SimActor | null {
    const sorted = Array.from(this.actors.values()).sort((a, b) => b.y - a.y);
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

  private bindPointerEvents(): void {
    this.canvas.addEventListener("mousemove", (event) => {
      const { wx, wy } = this.clientToWorld(event);
      const hit = this.hitTestActor(wx, wy);
      this.hoveredAgentId = hit ? hit.id : null;
      this.canvas.style.cursor = hit ? "pointer" : "default";
    });

    this.canvas.addEventListener("mouseleave", () => {
      this.hoveredAgentId = null;
    });

    this.canvas.addEventListener("click", (event) => {
      const { wx, wy } = this.clientToWorld(event);
      const hit = this.hitTestActor(wx, wy);
      if (hit) {
        this.onSelectAgent(hit.id);
      }
    });
  }
}
