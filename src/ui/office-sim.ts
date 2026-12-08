import type { AgentStatus, OfficeAgent, OfficeSnapshot, ZoneId } from "../server/types.js";
import {
  buildWalkGrid,
  createStaticOfficeCanvas,
  DESK_STATIONS,
  findGridPath,
  OFFICE_POIS,
  TILE_SIZE,
  WORLD_H,
  WORLD_W,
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
  | "walking_to_coffee"
  | "brewing_coffee"
  | "walking_to_lounge"
  | "at_lounge"
  | "at_desk_idle"
  | "conference_meeting"
  | "error_panic";

interface SimActor {
  id: string;
  deskId: string;
  agent: OfficeAgent;
  appearance: PixelAppearance;
  x: number; // Current pixel X (foot center)
  y: number; // Current pixel Y (foot center)
  tx: number; // Logical grid tile X
  ty: number; // Logical grid tile Y
  facing: Facing;
  targetFacing: Facing;
  path: GridPoint[];
  speedPx: number;
  routine: ActorRoutine;
  routineTimer: number; // Seconds remaining in current pause/errand
  heldItem: HeldItem;
  reaction: string | null;
  reactionTimer: number;
  overrideStatus: AgentStatus | null;
  overrideAction: string | null;
  overrideTimer: number;
  lastServerStatus: AgentStatus;
  lastServerAction: string;
}

interface FloatingParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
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

function tileCenterPx(tx: number, ty: number): { x: number; y: number } {
  return {
    x: tx * TILE_SIZE + TILE_SIZE / 2,
    y: ty * TILE_SIZE + TILE_SIZE - 2,
  };
}

export class PixelOfficeSimulation {
  public readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly walkGrid: boolean[][];
  private bgCanvas: HTMLCanvasElement;
  private isDark = false;

  private readonly actors = new Map<string, SimActor>();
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

  private getDeskSeat(deskId: string, zone: ZoneId, indexHint: number): GridPoint {
    const direct = DESK_STATIONS[deskId];
    if (direct) return direct.seat;
    // Hot-desks for parallel clones & temporary subagents in each wing
    const fallbacks: Record<ZoneId, GridPoint[]> = {
      principal: [OFFICE_POIS.bossGuestLeft, OFFICE_POIS.bossGuestRight, OFFICE_POIS.confTop1],
      cisco: [OFFICE_POIS.ciscoHotDesk1, OFFICE_POIS.ciscoHotDesk2, OFFICE_POIS.ciscoHotDesk3, OFFICE_POIS.ciscoRack],
      odoo: [OFFICE_POIS.odooHotDesk1, OFFICE_POIS.odooHotDesk2, OFFICE_POIS.odooHotDesk3, OFFICE_POIS.odooCabinets],
      creativo: [OFFICE_POIS.creativeHotDesk1, OFFICE_POIS.creativeEasel, OFFICE_POIS.creativePlotter],
    };
    const pool = fallbacks[zone];
    return pool[indexHint % pool.length];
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

  public syncSnapshot(snapshot: OfficeSnapshot): void {
    const seenKeys = new Set<string>();

    snapshot.agents.forEach((agent, idx) => {
      const actorKey = agent.deskId || agent.id;
      seenKeys.add(actorKey);

      const seat = this.getDeskSeat(agent.deskId, agent.zone, idx);
      let actor = this.actors.get(actorKey);

      if (!actor) {
        // Temporary subagents & multi-chat reinforcement clones enter directly through the Dunder Mifflin main door!
        const isArrivingReinforcement = Boolean(agent.isTemporary);
        const walkInFromBriefing = !isArrivingReinforcement && agent.status === "working" && (idx === 1 || idx === 3);
        const walkToCoffeeNow = !isArrivingReinforcement && agent.status === "idle";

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
            agent.status === "error"
              ? "error_panic"
              : isArrivingReinforcement || walkInFromBriefing
                ? "walking_to_desk_task"
                : agent.status === "working"
                  ? "at_desk_working"
                  : "at_desk_idle",
          routineTimer: 1.5 + (idx * 1.4) % 5,
          heldItem: isArrivingReinforcement || walkInFromBriefing ? "folder" : "none",
          reaction:
            agent.status === "error"
              ? "🚨 ¡Error!"
              : isArrivingReinforcement
                ? agent.cloneIndex && agent.cloneIndex > 1
                  ? `🚪 ¡Refuerzo #${agent.cloneIndex} llegó!`
                  : "🚪 ¡Subagente temporal!"
                : walkInFromBriefing
                  ? "📋 ¡Llevando tarea!"
                  : walkToCoffeeNow
                    ? "☕ Voy por café"
                    : "⚡ Trabajando",
          reactionTimer: 3.8,
          overrideStatus: null,
          overrideAction: null,
          overrideTimer: 0,
          lastServerStatus: agent.status,
          lastServerAction: agent.currentAction,
        };
        this.actors.set(actorKey, actor);

        if (isArrivingReinforcement || walkInFromBriefing) {
          this.navigateActorTo(actor, seat, isArrivingReinforcement ? 74 : 64);
        } else if (walkToCoffeeNow) {
          this.startCoffeeRun(actor);
        }
        return;
      }

      actor.id = agent.id;
      actor.agent = agent;
      actor.appearance = getPixelAppearance(agent.deskId, agent.characterStyle);

      const prevStatus = actor.lastServerStatus;
      const prevAction = actor.lastServerAction;
      actor.lastServerStatus = agent.status;
      actor.lastServerAction = agent.currentAction;

      if (actor.overrideTimer > 0) return;

      if (agent.status === "error" && prevStatus !== "error") {
        this.sendActorToError(actor);
      } else if (agent.status === "working" && prevStatus !== "working") {
        this.dispatchTaskMovement(actor, seat, agent.isSubagent);
      } else if (agent.status === "working" && agent.currentAction !== prevAction) {
        this.setReaction(actor, "⚡ " + (agent.activeTool || "Ejecutando"), 2.4);
      } else if (agent.status === "idle" && prevStatus === "working") {
        this.setReaction(actor, "✅ ¡Tarea lista! Voy por café", 3.5);
        this.startCoffeeRun(actor);
      }
    });

    // For temporary/clone actors that finished and disappeared from snapshot, walk them out the main entrance door before deleting!
    for (const [key, actor] of this.actors.entries()) {
      if (!seenKeys.has(key)) {
        if (actor.agent.isTemporary && key !== "__exiting__" && !key.endsWith("::exit")) {
          this.actors.delete(key);
          const exitKey = `${key}::exit`;
          actor.deskId = exitKey;
          actor.heldItem = "none";
          this.setReaction(actor, "👋 ¡Misión cumplida!", 3.2);
          this.navigateActorTo(actor, OFFICE_POIS.mainEntranceDoor, 68);
          this.actors.set(exitKey, actor);
          window.setTimeout(() => {
            this.actors.delete(exitKey);
          }, 4200);
        } else if (!key.endsWith("::exit")) {
          this.actors.delete(key);
        }
      }
    }
  }

  private dispatchTaskMovement(actor: SimActor, seat: GridPoint, briefWithBoss: boolean): void {
    actor.heldItem = "folder";
    if (briefWithBoss && actor.deskId !== "desk-principal-boss") {
      // Subagent first walks to Michael/Antigravity's guest chair for briefing, then to desk!
      const spot = Math.random() < 0.5 ? OFFICE_POIS.bossGuestLeft : OFFICE_POIS.bossGuestRight;
      actor.routine = "walking_to_briefing";
      this.setReaction(actor, "❗ ¡Orden de Antigravity!", 3.2);
      this.navigateActorTo(actor, spot, 76);
    } else {
      actor.routine = "walking_to_desk_task";
      this.setReaction(actor, "⚡ ¡A trabajar!", 2.8);
      this.navigateActorTo(actor, seat, 74);
    }
  }

  private startCoffeeRun(actor: SimActor): void {
    actor.routine = "walking_to_coffee";
    actor.heldItem = "none";
    this.navigateActorTo(actor, OFFICE_POIS.coffeeMaker, 52);
  }

  private sendActorToError(actor: SimActor): void {
    const seat = this.getDeskSeat(actor.deskId, actor.agent.zone, 0);
    actor.routine = "error_panic";
    actor.heldItem = "none";
    actor.routineTimer = 8;
    this.setReaction(actor, "🚨 ¡ALERTA CRÍTICA!", 4.5);
    this.navigateActorTo(actor, seat, 82);
  }

  // ==================== INTERACTIVE USER ACTIONS ====================

  /**
   * User clicks "⚡ Asignar Tarea" (for whole office, a specific zone, or one agent):
   * Characters visibly react, walk to pick up instructions / go to their desks, and work!
   */
  public triggerInteractiveTask(targetZone: ZoneId | "all" = "all", specificAgentId?: string): void {
    let i = 0;
    for (const actor of this.actors.values()) {
      if (specificAgentId && actor.id !== specificAgentId && actor.deskId !== specificAgentId) continue;
      if (!specificAgentId && targetZone !== "all" && actor.agent.zone !== targetZone) continue;

      actor.overrideStatus = "working";
      actor.overrideAction =
        actor.agent.zone === "odoo"
          ? "Auditando facturas en Odoo ERP"
          : actor.agent.zone === "cisco"
            ? "Aplicando config en switch Cisco"
            : actor.agent.zone === "creativo"
              ? "Pintando nuevo asset pixel"
              : "Coordinando equipo en vivo";
      actor.overrideTimer = 16;

      const seat = this.getDeskSeat(actor.deskId, actor.agent.zone, i++);
      this.dispatchTaskMovement(actor, seat, actor.deskId !== "desk-principal-boss" && i % 2 === 1);
    }
  }

  /**
   * User clicks "☕ Hora de Café": everyone stands up and walks to the Break Room / Water Cooler!
   */
  public triggerCoffeeBreak(): void {
    let idx = 0;
    for (const actor of this.actors.values()) {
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

  /**
   * User clicks "📣 Junta en Sala" ("Conference room, 5 minutes!"):
   * Everyone walks into the Dunder Mifflin Conference Room!
   */
  public triggerConferenceMeeting(): void {
    let idx = 0;
    for (const actor of this.actors.values()) {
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

  /**
   * User clicks "🚨 Simular Alerta": triggers dramatic error sparks + panic reaction!
   */
  public triggerSimulatedAlert(): void {
    const target =
      Array.from(this.actors.values()).find((a) => a.deskId === "desk-cisco-sandbox") ??
      Array.from(this.actors.values())[0];
    if (!target) return;
    target.overrideStatus = "error";
    target.overrideAction = "Alerta: conflicto VLAN 40 en router";
    target.overrideTimer = 12;
    this.sendActorToError(target);
  }

  /**
   * Spawns a new visual reinforcement / temporary subagent walking in through the main entrance door
   * to a hot-desk in the target wing (useful both when user clicks "+ Convocar" and to preview multi-chat clones!).
   */
  public spawnVisualReinforcement(params: {
    name: string;
    role: string;
    zone: ZoneId;
    taskText: string;
  }): void {
    const existingInZone = Array.from(this.actors.values()).filter((a) => a.agent.zone === params.zone);
    const cloneNum = existingInZone.length + 1;
    const tempKey = `desk-summoned-${params.zone}-${Date.now().toString(36)}`;
    const spawnTile = OFFICE_POIS.mainEntranceDoor;
    const pos = tileCenterPx(spawnTile.tx, spawnTile.ty);
    const seat = this.getDeskSeat(tempKey, params.zone, cloneNum);

    const syntheticAgent: OfficeAgent = {
      id: tempKey,
      deskId: tempKey,
      name: `${params.name} #${cloneNum}`,
      role: params.role,
      zone: params.zone,
      status: "working",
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
      overrideStatus: "working",
      overrideAction: params.taskText,
      overrideTimer: 22,
      lastServerStatus: "working",
      lastServerAction: params.taskText,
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
    // Boss (Antigravity) supervises bullpen or checks window blinds!
    return Math.random() < 0.65
      ? { spot: OFFICE_POIS.bullpenSupervisor, reaction: "👀 ¿Cómo va el equipo?", item: "coffee" }
      : { spot: OFFICE_POIS.bossWindowLook, reaction: "☕ Pensando estrategia", item: "coffee" };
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
        // Corner hit!! Anyone in conference room cheers!
        for (const a of this.actors.values()) {
          if (a.tx >= 12 && a.tx <= 22 && a.ty <= 7) {
            this.setReaction(a, "🎉 ¡DIO EN LA ESQUINA!", 3.5);
          }
        }
      }
    }

    // 2. Update floating pixel particles (monitor sparkles / error sparks / coffee steam)
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }

    // 3. Update every character's movement, routine FSM, and reactions
    let idx = 0;
    for (const actor of this.actors.values()) {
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

      const status = this.effectiveStatus(actor);
      const seat = this.getDeskSeat(actor.deskId, actor.agent.zone, idx);

      // Move along BFS tile path if walking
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

      // Stationary routine timers & autonomous transitions
      actor.routineTimer -= dt;

      // Emit ambient particles when typing or in error state
      if (actor.routine === "at_desk_working" && Math.random() < dt * 3.5) {
        this.particles.push({
          x: actor.x + (Math.random() * 10 - 5),
          y: actor.y - 16,
          vx: (Math.random() - 0.5) * 6,
          vy: -10 - Math.random() * 8,
          life: 0.7,
          color: "#38bdf8",
          size: 1,
        });
      } else if (status === "error" && Math.random() < dt * 8) {
        this.particles.push({
          x: actor.x + (Math.random() * 12 - 6),
          y: actor.y - 14,
          vx: (Math.random() - 0.5) * 18,
          vy: -14 - Math.random() * 12,
          life: 0.65,
          color: Math.random() < 0.5 ? "#ef4444" : "#facc15",
          size: 2,
        });
      }

      if (actor.routineTimer > 0) continue;

      // Timer elapsed -> advance routine!
      if (status === "error") {
        // Pace back and forth anxiously near desk or server rack!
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
          // Meeting ended -> walk back to desk to execute tasks
          actor.routine = "walking_to_desk_task";
          this.setReaction(actor, "⚡ ¡Manos a la obra!", 2.5);
          this.navigateActorTo(actor, seat, 68);
        } else if (actor.routine === "at_desk_working") {
          // Periodically walk to rack, copier, easel, or filing cabinets as part of working!
          if (Math.random() < 0.45) {
            const errand = this.pickWorkErrandSpot(actor);
            actor.routine = "walking_work_errand";
            actor.heldItem = errand.item;
            this.setReaction(actor, errand.reaction, 3.2);
            this.navigateActorTo(actor, errand.spot, 64);
          } else {
            actor.routineTimer = 6 + Math.random() * 6;
          }
        } else if (actor.routine === "at_work_errand") {
          // Finished checking rack/copier -> return to desk to keep typing
          actor.routine = "walking_to_desk_task";
          this.navigateActorTo(actor, seat, 66);
        } else {
          // Was idle in break room when status became working
          actor.routine = "walking_to_desk_task";
          this.setReaction(actor, "⚡ ¡Volviendo al puesto!", 2.6);
          this.navigateActorTo(actor, seat, 70);
        }
      } else {
        // IDLE autonomous life: coffee runs, water cooler gossip, vending machine, break room!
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
          // Coffee poured! Pick up mug and walk to a lounge / water cooler spot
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
          // Either chat with a nearby coworker, move to another hangout, or stroll back to desk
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
    if (actor.routine === "walking_to_briefing") {
      // Brief pause in front of Antigravity's desk, then walk to own desk!
      this.setReaction(actor, "🫡 ¡Entendido jefe!", 2.2);
      actor.routine = "walking_to_desk_task";
      window.setTimeout(() => {
        if (this.effectiveStatus(actor) === "working") {
          this.navigateActorTo(actor, seat, 72);
        }
      }, 950);
      return;
    }

    if (actor.routine === "walking_to_desk_task") {
      actor.routine = "at_desk_working";
      actor.heldItem = "none";
      actor.routineTimer = 7 + Math.random() * 6;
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
      actor.routineTimer = 5 + Math.random() * 5;
      return;
    }

    if (actor.routine === "conference_meeting") {
      actor.routineTimer = 10;
      return;
    }

    if (status === "working") {
      actor.routine = "at_desk_working";
      actor.routineTimer = 8;
    } else if (status === "error") {
      actor.routine = "error_panic";
      actor.routineTimer = 3.5;
    } else {
      actor.routine = "at_desk_idle";
      actor.routineTimer = 6;
    }
  }

  private findNearbyCoworker(actor: SimActor, maxDistPx: number): SimActor | null {
    for (const other of this.actors.values()) {
      if (other === actor) continue;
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

    // 1. Blit pre-rendered Dunder Mifflin Scranton background & furniture
    ctx.drawImage(this.bgCanvas, 0, 0);

    // 2. Draw animated environmental props
    this.drawAnimatedEnvironment(ctx);

    // 3. Y-sort characters back-to-front so overlapping walkways look natural
    const sortedActors = Array.from(this.actors.values()).sort((a, b) => a.y - b.y);

    for (const actor of sortedActors) {
      const status = this.effectiveStatus(actor);
      const isWalking = actor.path.length > 0;
      const station = DESK_STATIONS[actor.deskId];
      const isAtOwnSeat =
        !isWalking &&
        station &&
        Math.abs(actor.x - tileCenterPx(station.seat.tx, station.seat.ty).x) < 4 &&
        Math.abs(actor.y - tileCenterPx(station.seat.tx, station.seat.ty).y) < 4;

      let pose: SpritePose = "idle";
      if (isWalking) {
        pose = "walk";
      } else if (status === "error") {
        pose = "panic";
      } else if (isAtOwnSeat && status === "working") {
        pose = "sit_type";
      } else if (isAtOwnSeat) {
        pose = "sit_idle";
      }

      const dimmed = this.activeZoneFilter !== "all" && actor.agent.zone !== this.activeZoneFilter;
      const selected = this.selectedAgentId === actor.id || this.hoveredAgentId === actor.id;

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

      // Draw workstation monitor on desk AFTER character if desk is below character (facing down)
      if (station && station.seat.facing === "down") {
        this.drawDeskMonitor(ctx, station.monitorPx.x, station.monitorPx.y, status, isAtOwnSeat && status === "working");
      }
    }

    // Draw monitors for facing-up desks
    for (const actor of sortedActors) {
      const station = DESK_STATIONS[actor.deskId];
      if (station && station.seat.facing === "up") {
        const status = this.effectiveStatus(actor);
        this.drawDeskMonitor(ctx, station.monitorPx.x, station.monitorPx.y, status, status === "working");
      }
    }

    // 4. Draw floating pixel particles
    for (const p of this.particles) {
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }

    // 5. Draw reaction bubbles & status tags on top of everything so they are never occluded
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
        isError: status === "error",
        isWorking: status === "working",
        selected,
        animTime: this.elapsedSec,
      });
    }
  }

  private drawDeskMonitor(
    ctx: CanvasRenderingContext2D,
    mx: number,
    my: number,
    status: AgentStatus,
    typingActive: boolean,
  ): void {
    // Monitor bezel
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(mx, my, 10, 8);
    // Screen glow
    const screenColor = status === "error" ? "#ef4444" : typingActive ? "#38bdf8" : "#334155";
    ctx.fillStyle = screenColor;
    ctx.fillRect(mx + 1, my + 1, 8, 5);
    if (typingActive) {
      // Scrolling pixel code lines!
      const scroll = Math.floor(this.elapsedSec * 8) % 3;
      ctx.fillStyle = "#e0f2fe";
      ctx.fillRect(mx + 2, my + 2 + (scroll % 2), 5, 1);
      ctx.fillRect(mx + 2, my + 4 - (scroll % 2), 3, 1);
    }
    // Stand
    ctx.fillStyle = "#475569";
    ctx.fillRect(mx + 4, my + 8, 2, 2);
  }

  private drawAnimatedEnvironment(ctx: CanvasRenderingContext2D): void {
    // 1. Bouncing DVD Logo inside the Conference Room TV!
    ctx.fillStyle = this.dvdColor;
    ctx.fillRect(Math.round(this.dvdX), Math.round(this.dvdY), 5, 3);

    // 2. Blinking Cisco Catalyst Server Rack LEDs (tx: 22..23, ty: 11)
    const tick = Math.floor(this.elapsedSec * 6);
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 5; col++) {
        const on = (tick + row * 3 + col * 7) % 4 !== 0;
        ctx.fillStyle = on ? (row === 2 && col === 3 ? "#f59e0b" : "#22c55e") : "#1e293b";
        ctx.fillRect(22 * 16 + 6 + col * 3, 10 * 16 + 15 + row * 7, 2, 2);
      }
    }

    // 3. Coffee Maker rising pixel steam in Break Room (tx: 33, ty: 3)
    const steamOffset = Math.floor(this.elapsedSec * 3) % 3;
    ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
    ctx.fillRect(33 * 16 + 6, 3 * 16 - 10 - steamOffset, 1, 2);
    ctx.fillRect(33 * 16 + 8, 3 * 16 - 12 - ((steamOffset + 1) % 3), 1, 2);

    // 4. Water Cooler air bubble when someone stands near it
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
    // Search front-to-back (descending Y)
    const sorted = Array.from(this.actors.values()).sort((a, b) => b.y - a.y);
    for (const actor of sorted) {
      if (wx >= actor.x - 11 && wx <= actor.x + 11 && wy >= actor.y - 26 && wy <= actor.y + 8) {
        return actor;
      }
    }
    // Also check if user clicked directly on an agent's desk station even while they're in the kitchen!
    for (const actor of sorted) {
      const station = DESK_STATIONS[actor.deskId];
      if (!station) continue;
      const deskX = station.seat.tx * TILE_SIZE + 8;
      const deskY = station.seat.ty * TILE_SIZE + 14;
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
