import type {
  AutomationPropType,
  DayPeriod,
  OfficeSkinId,
  SeasonalEventId,
  SeasonalPhase,
  WeatherCondition,
  ZoneId,
} from "../server/types.js";

export const TILE_SIZE = 16;
export const GRID_COLS = 40;
export const GRID_ROWS = 25;
export const PARKING_W = 160; // 10 tiles wide exterior parking lot on the left of mainEntranceDoor
export const WORLD_W = GRID_COLS * TILE_SIZE; // 640
export const WORLD_H = GRID_ROWS * TILE_SIZE; // 400

export type Facing = "down" | "up" | "left" | "right";

export type ClickablePropId =
  | "tv"
  | "copier"
  | "water_cooler"
  | "plant_boss"
  | "plant_cisco"
  | "plant_annex"
  | "dundie_shelf"
  | "explosion_sign"
  | "whiteboard"
  | "dundie_showcase"
  | "wall_extinguisher"
  | "employee_plaque"
  | "main_entrance_door";

export interface ClickablePropRect {
  id: ClickablePropId;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
}

export const CLICKABLE_PROP_RECTS: ClickablePropRect[] = [
  { id: "tv", x: 21 * 16 + 2, y: 3 * 16 - 8, w: 28, h: 22, label: "TV Sala de Juntas (DVD)" },
  { id: "whiteboard", x: 14 * 16, y: 10, w: 72, h: 24, label: "Pizarra Viva Sala de Juntas" },
  { id: "employee_plaque", x: 19 * 16 + 4, y: 10, w: 22, h: 20, label: "Cuadro Empleado del Mes" },
  { id: "copier", x: 10 * 16, y: 11 * 16 - 4, w: 22, h: 20, label: "Fotocopiadora Xerox" },
  { id: "water_cooler", x: 24 * 16 + 2, y: 6 * 16, w: 14, h: 24, label: "Dispensador de Agua" },
  { id: "dundie_shelf", x: 1 * 16 + 2, y: 2 * 16 + 10, w: 28, h: 22, label: "Repisa de Trofeos Dundie" },
  { id: "dundie_showcase", x: 2 * 16 + 2, y: 12 * 16 - 4, w: 28, h: 20, label: "Vitrina Dundie de Recepción" },
  { id: "wall_extinguisher", x: 23 * 16 + 2, y: 8 * 16 + 2, w: 12, h: 16, label: "Extintor de Pared (3 clics = Simulacro)" },
  { id: "plant_boss", x: 9 * 16 + 2, y: 3 * 16, w: 14, h: 16, label: "Planta de Gerencia" },
  { id: "plant_cisco", x: 25 * 16 + 2, y: 11 * 16, w: 14, h: 16, label: "Planta Pasillo Cisco" },
  { id: "plant_annex", x: 24 * 16 + 2, y: 22 * 16, w: 14, h: 16, label: "Planta Anexo" },
  { id: "explosion_sign", x: 24 * 16 + 4, y: 8, w: 72, h: 26, label: "Cartel Días Sin Explosiones" },
  { id: "main_entrance_door", x: 0, y: 12 * 16, w: 24, h: 32, label: "Puerta Principal" },
];

export interface GridPoint {
  tx: number;
  ty: number;
  facing?: Facing;
}

export interface AnnexSlot {
  slotIndex: number;
  deskTx: number;
  deskTy: number;
  seat: GridPoint;
  monitorPx: { x: number; y: number };
}

export const ANNEX_SLOTS: AnnexSlot[] = [
  { slotIndex: 0, deskTx: 27, deskTy: 21, seat: { tx: 28, ty: 20, facing: "down" }, monitorPx: { x: 27 * 16 + 4, y: 21 * 16 + 2 } },
  { slotIndex: 1, deskTx: 30, deskTy: 21, seat: { tx: 31, ty: 20, facing: "down" }, monitorPx: { x: 30 * 16 + 4, y: 21 * 16 + 2 } },
  { slotIndex: 2, deskTx: 33, deskTy: 21, seat: { tx: 34, ty: 20, facing: "down" }, monitorPx: { x: 33 * 16 + 4, y: 21 * 16 + 2 } },
  { slotIndex: 3, deskTx: 36, deskTy: 21, seat: { tx: 37, ty: 20, facing: "down" }, monitorPx: { x: 36 * 16 + 4, y: 21 * 16 + 2 } },
];

export interface DeskStation {
  deskId: string;
  zone: ZoneId;
  seat: GridPoint; // Where the character sits/stands to type
  monitorPx: { x: number; y: number };
  label: string;
}

export const DESK_STATIONS: Record<string, DeskStation> = {
  "desk-principal-boss": {
    deskId: "desk-principal-boss",
    zone: "principal",
    seat: { tx: 5, ty: 4, facing: "down" },
    monitorPx: { x: 5 * 16 + 4, y: 5 * 16 + 1 },
    label: "Antigravity (Gerencia)",
  },
  "desk-cisco-analista": {
    deskId: "desk-cisco-analista",
    zone: "cisco",
    seat: { tx: 15, ty: 12, facing: "down" },
    monitorPx: { x: 15 * 16 + 4, y: 13 * 16 + 2 },
    label: "analista_en_vivo",
  },
  "desk-cisco-sandbox": {
    deskId: "desk-cisco-sandbox",
    zone: "cisco",
    seat: { tx: 15, ty: 16, facing: "up" },
    monitorPx: { x: 15 * 16 + 4, y: 15 * 16 + 4 },
    label: "ejecutor_sandbox",
  },
  "desk-cisco-revisor": {
    deskId: "desk-cisco-revisor",
    zone: "cisco",
    seat: { tx: 20, ty: 13, facing: "down" },
    monitorPx: { x: 20 * 16 + 4, y: 14 * 16 + 2 },
    label: "revisor_tecnico",
  },
  "desk-odoo-qa": {
    deskId: "desk-odoo-qa",
    zone: "odoo",
    seat: { tx: 30, ty: 12, facing: "down" },
    monitorPx: { x: 30 * 16 + 4, y: 13 * 16 + 2 },
    label: "Browser QA Odoo",
  },
  "desk-odoo-finanzas": {
    deskId: "desk-odoo-finanzas",
    zone: "odoo",
    seat: { tx: 35, ty: 14, facing: "down" },
    monitorPx: { x: 35 * 16 + 4, y: 15 * 16 + 2 },
    label: "Browser Finanzas",
  },
  "desk-creativo-gen": {
    deskId: "desk-creativo-gen",
    zone: "creativo",
    seat: { tx: 6, ty: 20, facing: "down" },
    monitorPx: { x: 6 * 16 + 4, y: 21 * 16 + 2 },
    label: "Generador de Imágenes",
  },
};

export const OFFICE_POIS: Record<string, GridPoint> = {
  // Break room / Kitchen
  coffeeMaker: { tx: 33, ty: 4, facing: "up" },
  vendingSoda: { tx: 26, ty: 4, facing: "up" },
  vendingSnack: { tx: 28, ty: 4, facing: "up" },
  fridge: { tx: 36, ty: 4, facing: "up" },
  waterCoolerLeft: { tx: 25, ty: 7, facing: "right" },
  waterCoolerRight: { tx: 27, ty: 7, facing: "left" },
  breakTableA: { tx: 31, ty: 6, facing: "right" },
  breakTableB: { tx: 33, ty: 6, facing: "left" },
  breakTableC: { tx: 36, ty: 7, facing: "up" },

  // Reception & Copier
  receptionFront: { tx: 6, ty: 15, facing: "up" },
  receptionBehind: { tx: 7, ty: 13, facing: "down" },
  copier: { tx: 10, ty: 12, facing: "up" },
  sofa: { tx: 3, ty: 15, facing: "right" },

  // Michael's Office (Escritorio Principal)
  bossGuestLeft: { tx: 4, ty: 7, facing: "up" },
  bossGuestRight: { tx: 7, ty: 7, facing: "up" },
  bossWindowLook: { tx: 6, ty: 8, facing: "down" },
  bullpenSupervisor: { tx: 11, ty: 11, facing: "right" },

  // Conference Room
  confHead: { tx: 14, ty: 5, facing: "right" },
  confTop1: { tx: 16, ty: 4, facing: "down" },
  confTop2: { tx: 18, ty: 4, facing: "down" },
  confTop3: { tx: 20, ty: 4, facing: "down" },
  confBot1: { tx: 16, ty: 7, facing: "up" },
  confBot2: { tx: 18, ty: 7, facing: "up" },
  confBot3: { tx: 20, ty: 7, facing: "up" },

  // Main Entrance Door (for Reinforcement Clones & Temporary Subagents arriving!)
  mainEntranceDoor: { tx: 1, ty: 13, facing: "right" },

  // Department errand & hot-desk spots for parallel clones / temporary subagents
  ciscoRack: { tx: 22, ty: 13, facing: "up" },
  ciscoHotDesk1: { tx: 18, ty: 16, facing: "up" },
  ciscoHotDesk2: { tx: 20, ty: 16, facing: "up" },
  ciscoHotDesk3: { tx: 13, ty: 14, facing: "right" },
  odooCabinets: { tx: 37, ty: 13, facing: "up" },
  odooHotDesk1: { tx: 28, ty: 15, facing: "down" },
  odooHotDesk2: { tx: 32, ty: 13, facing: "down" },
  odooHotDesk3: { tx: 33, ty: 16, facing: "up" },
  creativeEasel: { tx: 11, ty: 21, facing: "up" },
  creativePlotter: { tx: 4, ty: 21, facing: "up" },
  creativeHotDesk1: { tx: 9, ty: 21, facing: "down" },
  hallwayChatA: { tx: 22, ty: 19, facing: "right" },
  hallwayChatB: { tx: 24, ty: 19, facing: "left" },
  techRoom: { tx: 29, ty: 3, facing: "up" },
  pingPongLeft: { tx: 27, ty: 6, facing: "right" },
  pingPongRight: { tx: 30, ty: 6, facing: "left" },
};

/**
 * Builds the 40x25 walkability matrix for Dunder Mifflin Scranton.
 * true = walkable, false = wall / furniture obstacle.
 */
export function buildWalkGrid(): boolean[][] {
  const grid: boolean[][] = Array.from({ length: GRID_ROWS }, () =>
    Array.from({ length: GRID_COLS }, () => true),
  );

  const blockRect = (x1: number, y1: number, x2: number, y2: number) => {
    for (let y = y1; y <= y2; y++) {
      for (let x = x1; x <= x2; x++) {
        if (y >= 0 && y < GRID_ROWS && x >= 0 && x < GRID_COLS) {
          grid[y][x] = false;
        }
      }
    }
  };

  // Outer perimeter walls
  blockRect(0, 0, 39, 2); // Top wall + wainscoting
  blockRect(0, 0, 0, 24); // Left wall
  blockRect(39, 0, 39, 24); // Right wall
  blockRect(0, 24, 39, 24); // Bottom wall

  // Michael's Office partitions (x: 1..10, y: 2..9)
  blockRect(10, 2, 10, 9); // Vertical wall between Michael & Conference Room
  blockRect(1, 9, 10, 9); // Glass partition wall
  grid[9][8] = true; // Michael's doorway!
  grid[9][9] = true;
  // Michael's desk & credenza & plant
  blockRect(4, 5, 7, 5);
  blockRect(1, 3, 2, 4); // Credenza with Dundie
  blockRect(9, 3, 9, 3); // Corner ficus

  // Conference Room partitions (x: 11..23, y: 2..8)
  blockRect(23, 2, 23, 8); // Wall between Conference & Break Room
  blockRect(11, 8, 23, 8); // Front glass blinds wall
  grid[8][12] = true; // Conference doorway!
  grid[8][13] = true;
  // Long conference table & TV cart
  blockRect(15, 5, 20, 6);
  blockRect(21, 3, 22, 3);

  // Break Room / Kitchen partitions (x: 24..38, y: 2..9)
  blockRect(24, 9, 38, 9); // Kitchen front wall
  grid[9][26] = true; // Kitchen doorway!
  grid[9][27] = true;
  // Vending machines, counter, coffee maker, fridge
  blockRect(25, 3, 28, 3);
  blockRect(30, 3, 37, 3);
  // Water cooler & break tables
  blockRect(24, 6, 24, 7);
  blockRect(32, 6, 32, 6);
  blockRect(36, 6, 36, 6);

  // Reception & Copier (x: 1..10, y: 11..16)
  blockRect(5, 12, 8, 12); // Curved desk top
  blockRect(8, 12, 8, 14); // Curved desk side
  blockRect(5, 14, 7, 14); // Curved desk front
  blockRect(10, 11, 10, 11); // Xerox copier
  blockRect(2, 14, 3, 14); // Waiting couch

  // Ala Redes / Cisco Clump (x: 13..23, y: 11..17)
  blockRect(14, 13, 16, 13); // Analista desk
  blockRect(14, 15, 16, 15); // Sandbox Mega-Desk
  blockRect(19, 14, 21, 14); // Revisor desk
  blockRect(22, 11, 23, 12); // Cisco Catalyst Server Rack

  // Ala Odoo ERP Accounting Half-Wall & Desks (x: 26..38, y: 11..17)
  blockRect(26, 12, 26, 16); // Accounting half-wall divider
  blockRect(29, 13, 31, 13); // Browser QA Odoo desk
  blockRect(34, 15, 36, 15); // Browser Finanzas desk
  blockRect(37, 11, 38, 12); // Accounting metal filing cabinets

  // Rincón Creativo (x: 2..13, y: 19..23)
  blockRect(2, 18, 8, 18); // Low studio divider
  blockRect(5, 21, 7, 21); // Creative desk
  blockRect(11, 20, 11, 20); // Pam's wooden easel
  blockRect(3, 20, 4, 20); // Large format color plotter

  // Anexo Automatizaciones low rails (openings at tx 28..29 and 34..35)
  blockRect(26, 18, 27, 18);
  blockRect(30, 18, 33, 18);
  blockRect(36, 18, 38, 18);

  // Ensure every named seat, Annex slot & POI tile is explicitly walkable
  for (const station of Object.values(DESK_STATIONS)) {
    grid[station.seat.ty][station.seat.tx] = true;
  }
  for (const slot of ANNEX_SLOTS) {
    grid[slot.seat.ty][slot.seat.tx] = true;
  }
  for (const poi of Object.values(OFFICE_POIS)) {
    grid[poi.ty][poi.tx] = true;
  }

  return grid;
}

/**
 * Exact BFS shortest path on the 40x25 tile grid.
 */
export function findGridPath(
  walkGrid: boolean[][],
  startTx: number,
  startTy: number,
  goalTx: number,
  goalTy: number,
): GridPoint[] {
  const sx = Math.max(1, Math.min(GRID_COLS - 2, Math.round(startTx)));
  const sy = Math.max(1, Math.min(GRID_ROWS - 2, Math.round(startTy)));
  const gx = Math.max(1, Math.min(GRID_COLS - 2, Math.round(goalTx)));
  const gy = Math.max(1, Math.min(GRID_ROWS - 2, Math.round(goalTy)));

  if (sx === gx && sy === gy) return [];

  const visited = Array.from({ length: GRID_ROWS }, () => new Uint8Array(GRID_COLS));
  const parentX = Array.from({ length: GRID_ROWS }, () => new Int16Array(GRID_COLS).fill(-1));
  const parentY = Array.from({ length: GRID_ROWS }, () => new Int16Array(GRID_COLS).fill(-1));

  const queueX: number[] = [sx];
  const queueY: number[] = [sy];
  visited[sy][sx] = 1;

  const dirs = [
    [0, 1],
    [0, -1],
    [1, 0],
    [-1, 0],
  ];

  let found = false;
  let head = 0;
  while (head < queueX.length) {
    const cx = queueX[head];
    const cy = queueY[head];
    head++;

    if (cx === gx && cy === gy) {
      found = true;
      break;
    }

    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || nx >= GRID_COLS || ny < 0 || ny >= GRID_ROWS) continue;
      if (visited[ny][nx]) continue;
      if (!walkGrid[ny][nx] && !(nx === gx && ny === gy)) continue;

      visited[ny][nx] = 1;
      parentX[ny][nx] = cx;
      parentY[ny][nx] = cy;
      queueX.push(nx);
      queueY.push(ny);
    }
  }

  if (!found) {
    return [{ tx: gx, ty: gy }];
  }

  const path: GridPoint[] = [];
  let cx = gx;
  let cy = gy;
  while (!(cx === sx && cy === sy)) {
    path.push({ tx: cx, ty: cy });
    const px = parentX[cy][cx];
    const py = parentY[cy][cx];
    if (px === -1 || py === -1) break;
    cx = px;
    cy = py;
  }
  path.reverse();
  return path;
}

function pxRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

const GB0 = "#9bbc0f";
const GB1 = "#8bac0f";
const GB2 = "#306230";
const GB3 = "#0f380f";

function drawBlindsWindow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  skin: OfficeSkinId = "scranton",
): void {
  if (skin === "gameboy") {
    pxRect(ctx, x, y, w, h, GB3);
    pxRect(ctx, x + 1, y + 1, w - 2, h - 2, GB0);
    for (let sy = y + 2; sy < y + h - 2; sy += 3) {
      pxRect(ctx, x + 2, sy, w - 4, 2, GB1);
    }
    pxRect(ctx, x + 5, y + 2, 1, h - 4, GB2);
    pxRect(ctx, x + w - 6, y + 2, 1, h - 4, GB2);
    return;
  }

  const frame = skin === "cyber_noc" ? "#0284c7" : "#6e6559";
  const glass = skin === "cyber_noc" ? "#0c243d" : "#b8d4e8";
  const slat = skin === "cyber_noc" ? "#334155" : "#f6f3ea";
  const cord = skin === "cyber_noc" ? "#475569" : "#d6cfc2";

  pxRect(ctx, x, y, w, h, frame);
  pxRect(ctx, x + 1, y + 1, w - 2, h - 2, glass);
  // Venetian horizontal blinds slats
  for (let sy = y + 2; sy < y + h - 2; sy += 3) {
    pxRect(ctx, x + 2, sy, w - 4, 2, slat);
  }
  // Vertical blind strings
  pxRect(ctx, x + 5, y + 2, 1, h - 4, cord);
  pxRect(ctx, x + w - 6, y + 2, 1, h - 4, cord);
}

function drawPixelDesk(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  tilesWide: number,
  woodMain = "#b8824c",
  woodDark = "#85592e",
  topHighlight = "#d5a26d",
  drawerColor = "#694421",
  shadowColor = "rgba(0,0,0,0.22)",
): void {
  const x = tx * 16;
  const y = ty * 16;
  const w = tilesWide * 16;
  // Drop shadow
  pxRect(ctx, x + 1, y + 14, w, 4, shadowColor);
  // Desk top surface
  pxRect(ctx, x, y + 1, w, 10, woodMain);
  pxRect(ctx, x, y, w, 1, topHighlight);
  // Front modesty panel
  pxRect(ctx, x, y + 11, w, 5, woodDark);
  pxRect(ctx, x + 2, y + 12, 4, 3, drawerColor);
  pxRect(ctx, x + w - 6, y + 12, 4, 3, drawerColor);
}

function drawPixelPlant(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  skin: OfficeSkinId = "scranton",
): void {
  const x = tx * 16 + 3;
  const y = ty * 16 + 2;
  if (skin === "gameboy") {
    pxRect(ctx, x + 1, y + 11, 8, 2, GB3);
    pxRect(ctx, x + 2, y + 7, 6, 5, GB2);
    pxRect(ctx, x + 1, y + 6, 8, 2, GB3);
    pxRect(ctx, x + 2, y + 1, 6, 6, GB2);
    pxRect(ctx, x, y + 2, 10, 4, GB1);
    pxRect(ctx, x + 3, y - 1, 4, 4, GB0);
    return;
  }
  pxRect(ctx, x + 1, y + 11, 8, 2, "rgba(0,0,0,0.2)");
  pxRect(ctx, x + 2, y + 7, 6, 5, skin === "cyber_noc" ? "#475569" : "#b45309");
  pxRect(ctx, x + 1, y + 6, 8, 2, skin === "cyber_noc" ? "#334155" : "#92400e");
  pxRect(ctx, x + 2, y + 1, 6, 6, "#15803d");
  pxRect(ctx, x, y + 2, 10, 4, "#16a34a");
  pxRect(ctx, x + 3, y - 1, 4, 4, skin === "cyber_noc" ? "#34d399" : "#22c55e");
}

/**
 * Pre-renders the entire static Dunder Mifflin Scranton 2D pixel office
 * onto an offscreen 640x400 canvas so runtime frames run at 60 FPS effortlessly.
 */
export function createStaticOfficeCanvas(isDark: boolean, skin: OfficeSkinId = "scranton"): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = WORLD_W;
  canvas.height = WORLD_H;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;

  const isGb = skin === "gameboy";
  const isCyber = skin === "cyber_noc";
  const isWood = skin === "warm_wood";

  // 1. Base bullpen floor
  if (isWood) {
    const plankA = isDark ? "#473121" : "#9c6b43";
    const plankB = isDark ? "#3d291b" : "#8b5d38";
    const seam = isDark ? "#2a1b11" : "#6c4526";
    const grain = isDark ? "#573d29" : "#ac794f";
    for (let ty = 0; ty < GRID_ROWS; ty++) {
      for (let tx = 0; tx < GRID_COLS; tx++) {
        const pxX = tx * 16;
        const pxY = ty * 16;
        pxRect(ctx, pxX, pxY, 16, 8, (tx + ty) % 2 === 0 ? plankA : plankB);
        pxRect(ctx, pxX, pxY + 8, 16, 8, (tx + ty) % 2 === 0 ? plankB : plankA);
        pxRect(ctx, pxX, pxY + 7, 16, 1, seam);
        pxRect(ctx, pxX, pxY + 15, 16, 1, seam);
        pxRect(ctx, pxX + ((ty % 2) * 8), pxY, 1, 8, seam);
        pxRect(ctx, pxX + (((ty + 1) % 2) * 8), pxY + 8, 1, 8, seam);
        pxRect(ctx, pxX + 2 + ((tx * 3) % 7), pxY + 3, 4, 1, grain);
        pxRect(ctx, pxX + 3 + ((tx * 5) % 6), pxY + 11, 5, 1, grain);
      }
    }
  } else {
    const carpetA = isGb ? GB0 : isCyber ? "#0d1322" : isDark ? "#2a303c" : "#aca79c";
    const carpetB = isGb ? GB0 : isCyber ? "#131b2e" : isDark ? "#252b36" : "#a39e93";
    const speckle = isGb ? GB1 : isCyber ? "#1e293b" : isDark ? "#343c4a" : "#b7b2a7";

    for (let ty = 0; ty < GRID_ROWS; ty++) {
      for (let tx = 0; tx < GRID_COLS; tx++) {
        pxRect(ctx, tx * 16, ty * 16, 16, 16, (tx + ty) % 2 === 0 ? carpetA : carpetB);
        pxRect(ctx, tx * 16 + ((tx * 7) % 13), ty * 16 + ((ty * 5) % 13), 2, 1, speckle);
        pxRect(ctx, tx * 16 + ((tx * 3 + 5) % 14), ty * 16 + ((ty * 11 + 3) % 14), 1, 2, speckle);
        if (isCyber) {
          pxRect(ctx, tx * 16, ty * 16, 16, 1, "rgba(14, 165, 233, 0.14)");
          pxRect(ctx, tx * 16, ty * 16, 1, 16, "rgba(14, 165, 233, 0.14)");
          if ((tx + ty) % 4 === 0) {
            pxRect(ctx, tx * 16, ty * 16, 2, 2, "#0ea5e9");
          }
        }
      }
    }
  }

  // 2. Zone-specific floor carpets & tiles
  // Michael's Office executive carpet (x: 1..9, y: 3..8)
  for (let ty = 3; ty <= 8; ty++) {
    for (let tx = 1; tx <= 9; tx++) {
      const cA = isGb ? GB1 : isCyber ? "#0f1e36" : isWood ? (isDark ? "#43221d" : "#6d3b32") : "#4e647a";
      const cB = isGb ? GB1 : isCyber ? "#132645" : isWood ? (isDark ? "#3a1d19" : "#62342c") : "#485d72";
      const sp = isGb ? GB2 : isCyber ? "#0ea5e9" : isWood ? (isDark ? "#592f29" : "#80473d") : "#5c748c";
      pxRect(ctx, tx * 16, ty * 16, 16, 16, (tx + ty) % 2 === 0 ? cA : cB);
      pxRect(ctx, tx * 16 + 3, ty * 16 + 4, 2, 1, sp);
    }
  }
  // Rug under Michael's guest area
  pxRect(
    ctx,
    3 * 16 + 4,
    6 * 16 + 4,
    5 * 16 - 8,
    2 * 16,
    isGb ? GB2 : isCyber ? "#0284c7" : isWood ? "#b47b48" : "#7c3f38",
  );
  pxRect(
    ctx,
    3 * 16 + 6,
    6 * 16 + 6,
    5 * 16 - 12,
    2 * 16 - 4,
    isGb ? GB0 : isCyber ? "#0c4a6e" : isWood ? "#c9925d" : "#985047",
  );

  // Conference Room carpet (x: 11..22, y: 3..7)
  for (let ty = 3; ty <= 7; ty++) {
    for (let tx = 11; tx <= 22; tx++) {
      const cA = isGb ? GB1 : isCyber ? "#141f35" : isWood ? (isDark ? "#4a3b2e" : "#8b735b") : "#7c776b";
      const cB = isGb ? GB2 : isCyber ? "#192640" : isWood ? (isDark ? "#403227" : "#806952") : "#746f63";
      pxRect(ctx, tx * 16, ty * 16, 16, 16, (tx + ty) % 2 === 0 ? cA : cB);
      if (isGb) {
        pxRect(ctx, tx * 16 + 4, ty * 16 + 4, 8, 8, GB1);
      }
    }
  }

  // Break Room / Kitchen checkerboard linoleum tiles (x: 24..38, y: 3..8)
  for (let ty = 3; ty <= 8; ty++) {
    for (let tx = 24; tx <= 38; tx++) {
      for (let sy = 0; sy < 2; sy++) {
        for (let sx = 0; sx < 2; sx++) {
          const light = (tx * 2 + sx + ty * 2 + sy) % 2 === 0;
          const tileLight = isGb ? GB0 : isCyber ? "#1b263b" : isWood ? (isDark ? "#594335" : "#eadcc6") : isDark ? "#4a4e57" : "#e5dfd2";
          const tileDark = isGb ? GB1 : isCyber ? "#121a2a" : isWood ? (isDark ? "#453328" : "#c79970") : isDark ? "#393d46" : "#cbc3b3";
          pxRect(ctx, tx * 16 + sx * 8, ty * 16 + sy * 8, 8, 8, light ? tileLight : tileDark);
        }
      }
    }
  }

  // Accounting / Odoo ERP subtle carpet mat (x: 27..38, y: 11..17)
  for (let ty = 11; ty <= 17; ty++) {
    for (let tx = 27; tx <= 38; tx++) {
      const cA = isGb ? GB1 : isCyber ? "#0c222d" : isWood ? (isDark ? "#323a2c" : "#7c8a6b") : isDark ? "#273838" : "#9ba69e";
      const cB = isGb ? GB1 : isCyber ? "#0f2b38" : isWood ? (isDark ? "#2a3125" : "#717f61") : isDark ? "#233232" : "#939e96";
      pxRect(ctx, tx * 16, ty * 16, 16, 16, (tx + ty) % 2 === 0 ? cA : cB);
      if (isCyber) {
        pxRect(ctx, tx * 16, ty * 16, 16, 1, "rgba(20, 184, 166, 0.16)");
      } else if (isGb && (tx + ty) % 2 === 1) {
        pxRect(ctx, tx * 16 + 2, ty * 16 + 2, 2, 2, GB2);
      }
    }
  }

  // Rincón Creativo studio floor (x: 1..12, y: 19..23)
  for (let ty = 19; ty <= 23; ty++) {
    for (let tx = 1; tx <= 12; tx++) {
      if (isGb) {
        pxRect(ctx, tx * 16, ty * 16, 16, 16, GB0);
        pxRect(ctx, tx * 16, ty * 16 + 7, 16, 1, GB1);
        pxRect(ctx, tx * 16, ty * 16 + 15, 16, 1, GB1);
        pxRect(ctx, tx * 16 + ((ty % 2) * 8), ty * 16, 1, 8, GB1);
      } else if (isCyber) {
        pxRect(ctx, tx * 16, ty * 16, 16, 16, (tx + ty) % 2 === 0 ? "#1b1b32" : "#16162b");
        pxRect(ctx, tx * 16, ty * 16 + 15, 16, 1, "rgba(244, 63, 94, 0.2)");
      } else if (isWood) {
        pxRect(ctx, tx * 16, ty * 16, 16, 16, (tx + ty) % 2 === 0 ? (isDark ? "#4d3527" : "#a67553") : isDark ? "#422d21" : "#986949");
        pxRect(ctx, tx * 16 + 3, ty * 16 + 3, 2, 1, isDark ? "#6b4c35" : "#d4a373");
      } else {
        pxRect(ctx, tx * 16, ty * 16, 16, 16, "#b68c60");
        pxRect(ctx, tx * 16, ty * 16 + 7, 16, 1, "#9c7349");
        pxRect(ctx, tx * 16, ty * 16 + 15, 16, 1, "#9c7349");
        pxRect(ctx, tx * 16 + ((ty % 2) * 8), ty * 16, 1, 8, "#9c7349");
      }
    }
  }
  if (isWood) {
    pxRect(ctx, 1 * 16 + 2, 19 * 16 + 2, 12 * 16 - 4, 2, isDark ? "#6b4c35" : "#d4a373");
  }

  // Cyber NOC vibrant Cisco wing floor trim
  if (isCyber) {
    pxRect(ctx, 13 * 16 + 2, 11 * 16 + 2, 10 * 16, 2, "rgba(14, 165, 233, 0.55)");
    pxRect(ctx, 13 * 16 + 2, 17 * 16 + 12, 10 * 16, 2, "rgba(245, 158, 11, 0.55)");
  }

  // 3. Top Back Wall (Dunder Mifflin Scranton beige paint + dark walnut wainscoting)
  const wallTop = isGb ? GB0 : isCyber ? "#162033" : isWood ? (isDark ? "#352920" : "#f2e6d0") : isDark ? "#3b3a36" : "#dfd7c5";
  const wallPanel = isGb ? GB2 : isCyber ? "#0f172a" : isWood ? (isDark ? "#28190e" : "#7a4c2a") : isDark ? "#2b241d" : "#6f5339";
  const wallCap = isGb ? GB3 : isCyber ? "#060a14" : isWood ? "#472a15" : "#3e2b1b";
  const wallBase = isGb ? GB3 : isCyber ? "#0ea5e9" : isWood ? "#2e1a0c" : "#291c11";

  pxRect(ctx, 0, 0, WORLD_W, 8, wallCap);
  pxRect(ctx, 0, 8, WORLD_W, 28, wallTop);
  pxRect(ctx, 0, 36, WORLD_W, 12, wallPanel);
  pxRect(ctx, 0, 47, WORLD_W, 2, wallBase);

  // Outer side & bottom walls
  pxRect(ctx, 0, 0, 14, WORLD_H, wallCap);
  pxRect(ctx, WORLD_W - 14, 0, 14, WORLD_H, wallCap);
  pxRect(ctx, 0, WORLD_H - 12, WORLD_W, 12, wallCap);

  // Back wall frosted windows with Venetian blinds + posters
  drawBlindsWindow(ctx, 3 * 16, 10, 42, 22, skin);
  // Michael's "Seyko Timepiece" framed certificate
  pxRect(ctx, 7 * 16 + 4, 12, 18, 14, isGb ? GB3 : isCyber ? "#334155" : "#5c3d22");
  pxRect(ctx, 7 * 16 + 6, 14, 14, 10, isGb ? GB0 : isCyber ? "#e2e8f0" : "#fdf8e8");
  pxRect(ctx, 7 * 16 + 8, 17, 10, 2, isGb ? GB2 : "#94a3b8");
  pxRect(ctx, 7 * 16 + 9, 20, 6, 2, isGb ? GB3 : isCyber ? "#0ea5e9" : "#eab308");

  // Conference Room Whiteboard on back wall (with iconic pyramid / chart!)
  pxRect(ctx, 14 * 16, 10, 72, 24, isGb ? GB3 : isCyber ? "#0284c7" : "#64748b");
  pxRect(ctx, 14 * 16 + 2, 12, 68, 20, isGb ? GB0 : isCyber ? "#0f172a" : "#ffffff");
  pxRect(ctx, 14 * 16 + 8, 26, 16, 2, isGb ? GB2 : isCyber ? "#38bdf8" : "#2563eb");
  pxRect(ctx, 14 * 16 + 11, 21, 10, 2, isGb ? GB2 : isCyber ? "#38bdf8" : "#2563eb");
  pxRect(ctx, 14 * 16 + 14, 16, 4, 2, isGb ? GB2 : isCyber ? "#38bdf8" : "#2563eb");
  // Red "DON'T" circle slash Easter egg on whiteboard
  pxRect(ctx, 14 * 16 + 42, 16, 12, 10, isGb ? GB3 : "#ef4444");
  pxRect(ctx, 14 * 16 + 44, 18, 8, 6, isGb ? GB0 : isCyber ? "#0f172a" : "#ffffff");
  pxRect(ctx, 14 * 16 + 45, 20, 6, 2, isGb ? GB3 : "#ef4444");

  // Dunder Mifflin / AI OFFICE Sign near entrance / top wall
  pxRect(ctx, 11 * 16 + 4, 12, 34, 16, isGb ? GB3 : isCyber ? "#09152b" : "#1e3a5f");
  pxRect(ctx, 11 * 16 + 6, 15, 30, 3, isGb ? GB0 : "#ffffff");
  pxRect(ctx, 11 * 16 + 10, 21, 22, 2, isGb ? GB1 : isCyber ? "#0ea5e9" : "#93c5fd");

  // 4. Interior Room Divider Walls & Glass Partitions with Blinds!
  const divOuter = isGb ? GB3 : isCyber ? "#1e293b" : isWood ? "#52351f" : "#5c4430";
  const divInner = isGb ? GB1 : isCyber ? "#334155" : isWood ? "#c9b399" : "#cbbba4";
  const doorThresh = isGb ? GB2 : isCyber ? "#0284c7" : isWood ? "#8f653f" : "#8a6845";

  // Vertical wall between Michael's Office & Conference Room (tx = 10, ty = 2..9)
  pxRect(ctx, 10 * 16 + 2, 2 * 16, 12, 8 * 16, divOuter);
  pxRect(ctx, 10 * 16 + 4, 2 * 16, 8, 8 * 16, divInner);
  if (isCyber) pxRect(ctx, 10 * 16 + 7, 2 * 16, 2, 8 * 16, "#0ea5e9");

  // Michael's Office front glass partition with Venetian blinds (tx = 1..7, ty = 9)
  pxRect(ctx, 1 * 16, 9 * 16 + 2, 7 * 16, 12, divOuter);
  drawBlindsWindow(ctx, 1 * 16 + 4, 9 * 16 + 3, 46, 10, skin);
  drawBlindsWindow(ctx, 4 * 16 + 6, 9 * 16 + 3, 44, 10, skin);
  // Doorway threshold (tx = 8..9, ty = 9)
  pxRect(ctx, 8 * 16, 9 * 16 + 6, 32, 4, doorThresh);

  // Conference Room vertical wall (tx = 23, ty = 2..8) & front glass blinds wall (tx = 11..23, ty = 8)
  pxRect(ctx, 23 * 16 + 2, 2 * 16, 12, 7 * 16, divOuter);
  pxRect(ctx, 23 * 16 + 4, 2 * 16, 8, 7 * 16, divInner);
  if (isCyber) pxRect(ctx, 23 * 16 + 7, 2 * 16, 2, 7 * 16, "#0ea5e9");
  // Conference doorway at tx = 12..13, glass blinds at tx = 14..22
  pxRect(ctx, 11 * 16, 8 * 16 + 2, 16, 12, divOuter);
  pxRect(ctx, 12 * 16, 8 * 16 + 6, 32, 4, doorThresh);
  pxRect(ctx, 14 * 16, 8 * 16 + 2, 9 * 16, 12, divOuter);
  drawBlindsWindow(ctx, 14 * 16 + 4, 8 * 16 + 3, 62, 10, skin);
  drawBlindsWindow(ctx, 18 * 16 + 6, 8 * 16 + 3, 62, 10, skin);

  // Break Room front wall (tx = 24..38, ty = 9, doorway at tx = 26..27)
  pxRect(ctx, 24 * 16, 9 * 16 + 2, 2 * 16, 12, divOuter);
  pxRect(ctx, 26 * 16, 9 * 16 + 6, 32, 4, doorThresh);
  pxRect(ctx, 28 * 16, 9 * 16 + 2, 11 * 16, 12, divOuter);
  drawBlindsWindow(ctx, 29 * 16, 9 * 16 + 3, 72, 10, skin);

  const deskWood = isGb ? GB1 : isCyber ? "#334155" : isWood ? (isDark ? "#8c5a30" : "#c2844c") : "#b8824c";
  const deskDark = isGb ? GB2 : isCyber ? "#1e293b" : isWood ? (isDark ? "#5c3719" : "#8a5428") : "#85592e";
  const deskTop = isGb ? GB0 : isCyber ? "#0ea5e9" : isWood ? (isDark ? "#a87042" : "#dba168") : "#d5a26d";
  const deskDrawer = isGb ? GB3 : isCyber ? "#0f172a" : isWood ? (isDark ? "#3e230e" : "#6b3f1a") : "#694421";
  const deskShadow = isGb ? GB2 : "rgba(0,0,0,0.22)";

  // 5. Furniture — Michael's Office (Escritorio Principal)
  // Credenza (Dundie trophies rendered dynamically via drawDundieShelfOverlay)
  pxRect(ctx, 1 * 16 + 4, 3 * 16 + 2, 22, 14, isGb ? GB2 : isCyber ? "#1e293b" : isWood ? "#6e4221" : "#7c512b");
  pxRect(ctx, 1 * 16 + 5, 3 * 16 + 3, 20, 3, isGb ? GB3 : isCyber ? "#0284c7" : "#991b1b");
  // Michael's Executive Desk (tx: 4..7, ty: 5)
  drawPixelDesk(
    ctx,
    4,
    5,
    4,
    isGb ? GB1 : isCyber ? "#334155" : isWood ? (isDark ? "#855229" : "#b87942") : "#a66d3b",
    isGb ? GB2 : isCyber ? "#1e293b" : isWood ? (isDark ? "#523015" : "#7f4c23") : "#734822",
    isGb ? GB0 : isCyber ? "#f59e0b" : deskTop,
    deskDrawer,
    deskShadow,
  );
  // "World's Best Boss" white mug on Michael's desk
  pxRect(ctx, 7 * 16 - 7, 5 * 16 + 3, 4, 5, isGb ? GB0 : "#ffffff");
  pxRect(ctx, 7 * 16 - 6, 5 * 16 + 5, 2, 1, isGb ? GB3 : "#2563eb");
  // Two guest chairs in front of Michael's desk
  pxRect(ctx, 4 * 16 + 3, 7 * 16 + 3, 10, 9, isGb ? GB2 : isCyber ? "#1e3a5f" : "#7f1d1d");
  pxRect(ctx, 7 * 16 + 3, 7 * 16 + 3, 10, 9, isGb ? GB2 : isCyber ? "#1e3a5f" : "#7f1d1d");
  drawPixelPlant(ctx, 9, 3, skin);

  // 6. Furniture — Conference Room
  // Long Mahogany Conference Table (tx: 15..20, ty: 5..6)
  pxRect(ctx, 15 * 16 + 2, 5 * 16 + 3, 6 * 16 - 4, 28, deskShadow);
  pxRect(ctx, 15 * 16, 5 * 16, 6 * 16, 26, isGb ? GB2 : isCyber ? "#1e293b" : "#8c5230");
  pxRect(ctx, 15 * 16 + 2, 5 * 16 + 2, 6 * 16 - 4, 22, isGb ? GB1 : isCyber ? "#334155" : "#a3633d");
  if (isCyber) {
    pxRect(ctx, 15 * 16 + 4, 5 * 16 + 12, 6 * 16 - 8, 2, "#0ea5e9");
  }
  // Papers on conference table
  pxRect(ctx, 16 * 16 + 6, 5 * 16 + 8, 8, 10, isGb ? GB0 : "#f8fafc");
  pxRect(ctx, 18 * 16 + 10, 5 * 16 + 10, 10, 8, isGb ? GB0 : "#f8fafc");
  // Conference chairs around table
  for (const cx of [16, 18, 20]) {
    pxRect(ctx, cx * 16 + 3, 4 * 16 + 6, 10, 7, isGb ? GB3 : "#334155");
    pxRect(ctx, cx * 16 + 3, 6 * 16 + 13, 10, 7, isGb ? GB3 : "#334155");
  }
  // Rolling TV Cart (tx: 21..22, ty: 3) — screen animated at runtime with DVD logo!
  pxRect(ctx, 21 * 16 + 4, 3 * 16 - 6, 24, 18, isGb ? GB2 : "#1e293b");
  pxRect(ctx, 21 * 16 + 6, 3 * 16 - 4, 20, 13, isGb ? GB3 : "#090d16");

  // 7. Furniture — Break Room & Kitchen!
  // Blue Drink Vending Machine (tx: 25..26, ty: 3)
  pxRect(ctx, 25 * 16 + 2, 2 * 16 + 6, 20, 26, isGb ? GB2 : isCyber ? "#0369a1" : "#1d4ed8");
  pxRect(ctx, 25 * 16 + 4, 2 * 16 + 9, 12, 16, isGb ? GB0 : "#38bdf8");
  pxRect(ctx, 25 * 16 + 18, 2 * 16 + 11, 2, 8, isGb ? GB1 : "#facc15");
  pxRect(ctx, 25 * 16 + 6, 2 * 16 + 27, 10, 3, isGb ? GB3 : "#0f172a");
  // Glass Snack Vending Machine (tx: 27..28, ty: 3)
  pxRect(ctx, 27 * 16, 2 * 16 + 6, 22, 26, isGb ? GB2 : "#334155");
  pxRect(ctx, 27 * 16 + 3, 2 * 16 + 9, 14, 15, isGb ? GB3 : "#1e293b");
  // Pixel chip bags inside vending machine!
  pxRect(ctx, 27 * 16 + 4, 2 * 16 + 10, 3, 4, isGb ? GB0 : "#ef4444");
  pxRect(ctx, 27 * 16 + 8, 2 * 16 + 10, 3, 4, isGb ? GB1 : "#f59e0b");
  pxRect(ctx, 27 * 16 + 12, 2 * 16 + 10, 3, 4, isGb ? GB0 : "#22c55e");
  pxRect(ctx, 27 * 16 + 4, 2 * 16 + 16, 3, 4, isGb ? GB1 : "#3b82f6");
  pxRect(ctx, 27 * 16 + 8, 2 * 16 + 16, 3, 4, isGb ? GB0 : "#ec4899");
  pxRect(ctx, 27 * 16 + 12, 2 * 16 + 16, 3, 4, isGb ? GB1 : "#eab308");

  // Kitchen Counter + Sink + Microwave + Coffee Maker (tx: 30..35, ty: 3)
  pxRect(ctx, 30 * 16, 3 * 16, 6 * 16, 15, isGb ? GB1 : isCyber ? "#334155" : "#d6d3cd");
  pxRect(ctx, 30 * 16, 3 * 16 + 10, 6 * 16, 6, isGb ? GB2 : isCyber ? "#1e293b" : "#8c7a6b");
  // Sink
  pxRect(ctx, 30 * 16 + 6, 3 * 16 + 2, 14, 7, isGb ? GB2 : "#94a3b8");
  // Microwave
  pxRect(ctx, 31 * 16 + 10, 3 * 16 - 4, 14, 10, isGb ? GB0 : "#e2e8f0");
  pxRect(ctx, 31 * 16 + 12, 3 * 16 - 2, 8, 6, isGb ? GB3 : "#334155");
  // Iconic Office Coffee Maker Station (tx: 33, ty: 3)
  pxRect(ctx, 33 * 16 + 2, 3 * 16 - 7, 12, 14, isGb ? GB3 : "#1e293b");
  pxRect(ctx, 33 * 16 + 4, 3 * 16 - 1, 7, 6, isGb ? GB2 : "#451a03"); // Full pot of coffee!
  pxRect(ctx, 33 * 16 + 11, 3 * 16 - 5, 2, 2, isGb ? GB0 : "#ef4444"); // Power LED
  // Stack of clean white mugs next to coffee maker
  pxRect(ctx, 34 * 16 + 2, 3 * 16 + 2, 4, 4, isGb ? GB0 : "#ffffff");
  pxRect(ctx, 34 * 16 + 7, 3 * 16 + 2, 4, 4, isGb ? GB0 : "#ffffff");

  // White Office Refrigerator (tx: 36..37, ty: 3)
  pxRect(ctx, 36 * 16 + 2, 2 * 16 + 6, 22, 26, isGb ? GB0 : isCyber ? "#475569" : "#f1f5f9");
  pxRect(ctx, 36 * 16 + 2, 2 * 16 + 17, 22, 1, isGb ? GB3 : "#94a3b8");
  pxRect(ctx, 36 * 16 + 20, 2 * 16 + 10, 2, 5, isGb ? GB2 : "#94a3b8");
  pxRect(ctx, 36 * 16 + 20, 2 * 16 + 20, 2, 7, isGb ? GB2 : "#94a3b8");
  //Sticky notes/magnets on fridge
  pxRect(ctx, 36 * 16 + 6, 2 * 16 + 10, 4, 4, isGb ? GB1 : "#fef08a");
  pxRect(ctx, 36 * 16 + 12, 2 * 16 + 11, 4, 3, isGb ? GB2 : "#fca5a5");

  // Water Cooler (tx: 24, ty: 6..7)
  pxRect(ctx, 24 * 16 + 3, 6 * 16 + 10, 10, 14, isGb ? GB1 : "#e2e8f0");
  pxRect(ctx, 24 * 16 + 4, 6 * 16 + 1, 8, 10, isGb ? GB2 : "#60a5fa"); // Blue water jug!
  pxRect(ctx, 24 * 16 + 6, 6 * 16 + 3, 2, 6, isGb ? GB0 : "#bae6fd");

  // Round Break Tables (tx: 32, ty: 6 and tx: 36, ty: 6)
  for (const bx of [32, 36]) {
    const tbl = isGb ? GB0 : isCyber ? "#334155" : "#d6cfc4";
    pxRect(ctx, bx * 16 + 1, 6 * 16 + 2, 14, 12, tbl);
    pxRect(ctx, bx * 16 + 3, 6 * 16, 10, 16, tbl);
    pxRect(ctx, bx * 16 + 6, 6 * 16 + 14, 4, 4, isGb ? GB3 : "#64748b");
  }

  // 8. Reception Desk & Xerox Copier (tx: 1..10, ty: 11..16)
  // Main Entrance Wooden Door on left wall
  pxRect(ctx, 2, 12 * 16 + 6, 12, 24, isGb ? GB2 : isCyber ? "#0284c7" : "#92572a");
  pxRect(ctx, 11, 13 * 16 + 2, 2, 3, isGb ? GB0 : "#facc15");
  // Waiting Couch (tx: 2..3, ty: 14)
  pxRect(ctx, 2 * 16, 14 * 16 + 2, 30, 13, isGb ? GB3 : isCyber ? "#1e293b" : "#6b4435");
  pxRect(ctx, 2 * 16 + 2, 14 * 16 + 5, 26, 8, isGb ? GB2 : isCyber ? "#334155" : "#855846");
  // Curved Wood Reception Desk (tx: 5..8, ty: 12..14)
  pxRect(ctx, 5 * 16, 12 * 16, 4 * 16, 12, deskWood);
  pxRect(ctx, 8 * 16, 12 * 16, 14, 3 * 16, deskWood);
  pxRect(ctx, 5 * 16, 14 * 16, 4 * 16, 14, deskDark);
  pxRect(ctx, 5 * 16 + 2, 14 * 16 - 2, 3 * 16, 6, deskTop); // Raised reception counter!
  if (isCyber) {
    pxRect(ctx, 5 * 16, 14 * 16 + 12, 4 * 16, 2, "#f59e0b");
  }
  // Pam's Candy Jar on reception counter!
  pxRect(ctx, 6 * 16 + 2, 14 * 16 - 4, 5, 5, isGb ? GB2 : "#f472b6");
  pxRect(ctx, 6 * 16 + 3, 14 * 16 - 5, 3, 2, isGb ? GB0 : "#e2e8f0");

  // Xerox Copier / Printer Station (tx: 10, ty: 11)
  pxRect(ctx, 10 * 16, 11 * 16 - 2, 18, 18, isGb ? GB1 : "#cbd5e1");
  pxRect(ctx, 10 * 16 + 2, 11 * 16, 14, 5, isGb ? GB3 : "#475569");
  pxRect(ctx, 10 * 16 + 3, 11 * 16 + 8, 12, 6, isGb ? GB2 : "#94a3b8");
  pxRect(ctx, 10 * 16 + 18, 11 * 16 + 4, 4, 6, isGb ? GB0 : "#f8fafc"); // Paper tray

  // 9. Ala Redes / Cisco (Jim, Dwight & Stanley Clump + Server Rack!)
  drawPixelDesk(ctx, 14, 13, 3, deskWood, deskDark, deskTop, deskDrawer, deskShadow); // analista_en_vivo (Jim's desk)
  drawPixelDesk(ctx, 14, 15, 3, deskWood, deskDark, deskTop, deskDrawer, deskShadow); // ejecutor_sandbox (Dwight's Mega-Desk)
  drawPixelDesk(ctx, 19, 14, 3, deskWood, deskDark, deskTop, deskDrawer, deskShadow); // revisor_tecnico desk

  // Cisco Catalyst Server Rack (tx: 22..23, ty: 11..12)
  pxRect(ctx, 22 * 16 + 2, 10 * 16 + 10, 26, 34, isGb ? GB3 : isCyber ? "#020617" : "#0f172a");
  pxRect(ctx, 22 * 16 + 4, 10 * 16 + 12, 22, 30, isGb ? GB2 : isCyber ? "#0f172a" : "#1e293b");
  for (let ry = 0; ry < 4; ry++) {
    pxRect(ctx, 22 * 16 + 5, 10 * 16 + 14 + ry * 7, 20, 5, isGb ? GB1 : "#334155");
  }
  if (isCyber) {
    pxRect(ctx, 22 * 16 + 2, 10 * 16 + 10, 26, 1, "#0ea5e9");
  }

  // 10. Ala Odoo ERP (Accounting Half-Wall, Filing Cabinets & Desks)
  // Low half-wall partition separating Accounting from Bullpen (tx: 26, ty: 12..16)
  pxRect(ctx, 26 * 16 + 3, 12 * 16, 10, 5 * 16, isGb ? GB3 : isCyber ? "#1e293b" : "#786c5e");
  pxRect(ctx, 26 * 16 + 4, 12 * 16, 8, 5 * 16, isGb ? GB2 : isCyber ? "#0ea5e9" : "#9e9181");

  drawPixelDesk(ctx, 29, 13, 3, deskWood, deskDark, deskTop, deskDrawer, deskShadow); // Browser QA Odoo
  // Green Accounting Banker's Lamp on Odoo desk!
  pxRect(ctx, 31 * 16 + 6, 13 * 16 + 2, 6, 4, isGb ? GB2 : "#15803d");
  pxRect(ctx, 31 * 16 + 8, 13 * 16 + 6, 2, 3, isGb ? GB0 : "#ca8a04");

  drawPixelDesk(ctx, 34, 15, 3, deskWood, deskDark, deskTop, deskDrawer, deskShadow); // Browser Finanzas
  // Calculator + Kevin's famous pot Easter egg nearby!
  pxRect(ctx, 36 * 16 + 5, 15 * 16 + 3, 6, 6, isGb ? GB3 : "#334155");
  // Grey Metal Filing Cabinets (tx: 37..38, ty: 11..12)
  for (let fx = 37; fx <= 38; fx++) {
    pxRect(ctx, fx * 16 + 1, 11 * 16, 14, 24, isGb ? GB2 : isCyber ? "#334155" : "#64748b");
    pxRect(ctx, fx * 16 + 3, 11 * 16 + 3, 10, 8, isGb ? GB1 : isCyber ? "#475569" : "#94a3b8");
    pxRect(ctx, fx * 16 + 3, 11 * 16 + 13, 10, 8, isGb ? GB1 : isCyber ? "#475569" : "#94a3b8");
  }

  // 11. Rincón Creativo (Pam's Easel + Art Desk + Plotter)
  pxRect(ctx, 2 * 16, 18 * 16 + 6, 7 * 16, 6, isGb ? GB2 : isCyber ? "#334155" : "#85592e"); // Low wood studio rail
  if (isCyber) pxRect(ctx, 2 * 16, 18 * 16 + 6, 7 * 16, 1, "#f43f5e");
  drawPixelDesk(
    ctx,
    5,
    21,
    3,
    isGb ? GB1 : isCyber ? "#334155" : isWood ? (isDark ? "#966033" : "#c78b52") : "#c48f5a",
    isGb ? GB2 : isCyber ? "#1e293b" : isWood ? (isDark ? "#663e1e" : "#8f6134") : "#8f6134",
    deskTop,
    deskDrawer,
    deskShadow,
  );
  // Wacom tablet + color swatches on Creative desk
  pxRect(ctx, 7 * 16 + 3, 21 * 16 + 3, 8, 6, isGb ? GB3 : "#334155");
  pxRect(ctx, 5 * 16 + 3, 21 * 16 + 3, 3, 3, isGb ? GB0 : "#f43f5e");
  pxRect(ctx, 5 * 16 + 7, 21 * 16 + 3, 3, 3, isGb ? GB2 : "#38bdf8");
  pxRect(ctx, 5 * 16 + 11, 21 * 16 + 3, 3, 3, isGb ? GB3 : "#facc15");

  // Large-Format Color Plotter (tx: 3..4, ty: 20)
  pxRect(ctx, 3 * 16, 20 * 16, 28, 14, isGb ? GB3 : "#334155");
  pxRect(ctx, 3 * 16 + 4, 20 * 16 + 3, 20, 4, isGb ? GB1 : "#e2e8f0");
  pxRect(ctx, 3 * 16 + 6, 20 * 16 + 10, 16, 7, isGb ? GB0 : "#ffffff");
  pxRect(ctx, 3 * 16 + 8, 20 * 16 + 12, 12, 3, isGb ? GB2 : "#fb7185");

  // Pam's Wooden Easel with the Dunder Mifflin Building Painting! (tx: 11, ty: 20)
  pxRect(ctx, 11 * 16 + 3, 20 * 16 + 10, 2, 8, isGb ? GB3 : "#78350f");
  pxRect(ctx, 11 * 16 + 11, 20 * 16 + 10, 2, 8, isGb ? GB3 : "#78350f");
  pxRect(ctx, 11 * 16 + 1, 20 * 16 - 2, 14, 13, isGb ? GB3 : "#78350f");
  pxRect(ctx, 11 * 16 + 2, 20 * 16 - 1, 12, 11, isGb ? GB0 : "#bae6fd"); // Sky
  pxRect(ctx, 11 * 16 + 4, 20 * 16 + 4, 8, 6, isGb ? GB2 : "#d6d3d1"); // Dunder Mifflin building!
  pxRect(ctx, 11 * 16 + 2, 20 * 16 + 8, 12, 2, isGb ? GB1 : "#4ade80"); // Lawn

  // 12. Anexo · Automatizaciones (debajo de Ala Odoo ERP — limpio por defecto, 0 suciedad visual!)
  for (let ty = 18; ty <= 23; ty++) {
    for (let tx = 26; tx <= 38; tx++) {
      const aA = isGb ? GB1 : isCyber ? "#15112c" : isWood ? (isDark ? "#322938" : "#76667c") : isDark ? "#23253b" : "#a9a3b0";
      const aB = isGb ? GB1 : isCyber ? "#1b1638" : isWood ? (isDark ? "#2a2230" : "#6b5c71") : isDark ? "#1e2034" : "#a09aa8";
      pxRect(ctx, tx * 16, ty * 16, 16, 16, (tx + ty) % 2 === 0 ? aA : aB);
      if (isCyber) {
        pxRect(ctx, tx * 16, ty * 16, 16, 1, "rgba(168, 85, 247, 0.14)");
      }
    }
  }
  // Subtle low threshold separating Odoo Accounting from Annex (open walkways!)
  const annexRail = isGb ? GB3 : isCyber ? "#06b6d4" : isWood ? "#9d65c9" : "#7c3aed";
  pxRect(ctx, 26 * 16, 18 * 16 + 4, 2 * 16, 4, annexRail);
  pxRect(ctx, 30 * 16, 18 * 16 + 4, 4 * 16, 4, annexRail);
  pxRect(ctx, 36 * 16, 18 * 16 + 4, 3 * 16, 4, annexRail);
  if (isCyber) {
    pxRect(ctx, 26 * 16, 18 * 16 + 7, 2 * 16, 1, "#a855f7");
    pxRect(ctx, 30 * 16, 18 * 16 + 7, 4 * 16, 1, "#a855f7");
    pxRect(ctx, 36 * 16, 18 * 16 + 7, 3 * 16, 1, "#a855f7");
  }

  // Decorative plants around bullpen
  drawPixelPlant(ctx, 1, 11, skin);
  drawPixelPlant(ctx, 25, 11, skin);
  drawPixelPlant(ctx, 13, 22, skin);
  drawPixelPlant(ctx, 24, 22, skin);

  // Subtle pixel floor zone plaques
  const drawZoneBadge = (x: number, y: number, label: string, color: string) => {
    ctx.font = "bold 8px monospace";
    const w = ctx.measureText(label).width + 8;
    const bg = isGb
      ? GB3
      : isCyber
        ? "rgba(6, 10, 20, 0.9)"
        : isDark
          ? "rgba(15,23,42,0.78)"
          : "rgba(255,252,245,0.82)";
    pxRect(ctx, x, y, w, 11, bg);
    pxRect(ctx, x, y, 3, 11, isGb ? GB0 : color);
    ctx.fillStyle = isGb ? GB0 : isCyber ? "#e0f2fe" : isDark ? "#f1f5f9" : "#1e293b";
    ctx.fillText(label, x + 5, y + 8);
  };

  drawZoneBadge(1 * 16 + 4, 8 * 16 - 1, "GERENCIA · ANTIGRAVITY", isCyber ? "#0ea5e9" : "#2563eb");
  drawZoneBadge(14 * 16, 3 * 16 + 2, "SALA DE JUNTAS", "#64748b");
  drawZoneBadge(29 * 16, 8 * 16 - 1, "CAFETERÍA", "#b45309");
  drawZoneBadge(13 * 16 + 4, 17 * 16 + 4, "ALA REDES / CISCO", isCyber ? "#f59e0b" : "#d97706");
  drawZoneBadge(28 * 16, 17 * 16 + 4, "CONTABILIDAD · ODOO ERP", "#0d9488");
  drawZoneBadge(2 * 16, 22 * 16 + 4, "RINCÓN CREATIVO", "#e11d48");
  drawZoneBadge(27 * 16, 22 * 16 + 10, "ANEXO · AUTOMATIZACIONES", isCyber ? "#06b6d4" : "#7c3aed");

  return canvas;
}

/**
 * Dynamically renders an Annex desk + thematic mini-prop ONLY for an automation that actually exists.
 * Zero clutter when no automations are configured!
 */
export function drawDynamicAutomationStation(
  ctx: CanvasRenderingContext2D,
  slot: AnnexSlot,
  propType: AutomationPropType,
  animTime: number,
  paused: boolean,
  isWorking: boolean,
): void {
  ctx.save();
  if (paused) ctx.globalAlpha = 0.55;

  drawPixelDesk(ctx, slot.deskTx, slot.deskTy, 2, "#8b6fa8", "#5b4475");

  const pxBaseX = (slot.deskTx + 1) * 16 + 2;
  const pxBaseY = slot.deskTy * 16 + 2;
  const blink = Math.floor(animTime * (isWorking ? 6 : 2)) % 2 === 0;

  if (propType === "mail") {
    // Mini Inbox Tray + Pixel Envelopes!
    pxRect(ctx, pxBaseX, pxBaseY + 2, 11, 7, "#cbd5e1");
    pxRect(ctx, pxBaseX + 1, pxBaseY + 3, 9, 5, "#ffffff");
    pxRect(ctx, pxBaseX + 2, pxBaseY + 4, 7, 1, "#ef4444"); // Envelope flap
    pxRect(ctx, pxBaseX + 4, pxBaseY + 5, 3, 1, "#ef4444");
    if (isWorking && blink) {
      pxRect(ctx, pxBaseX + 9, pxBaseY, 3, 3, "#22c55e");
    }
  } else if (propType === "erp") {
    // Mini Report Sheet + Chart Bar!
    pxRect(ctx, pxBaseX + 1, pxBaseY + 1, 9, 8, "#f8fafc");
    pxRect(ctx, pxBaseX + 2, pxBaseY + 5, 2, 3, "#0d9488");
    pxRect(ctx, pxBaseX + 5, pxBaseY + 3, 2, 5, "#14b8a6");
    pxRect(ctx, pxBaseX + 8, pxBaseY + 4, 1, 4, "#2563eb");
  } else if (propType === "network") {
    // Mini Ping Console Box with blinking LEDs!
    pxRect(ctx, pxBaseX, pxBaseY + 2, 11, 7, "#0f172a");
    pxRect(ctx, pxBaseX + 2, pxBaseY + 4, 2, 2, blink ? "#22c55e" : "#15803d");
    pxRect(ctx, pxBaseX + 5, pxBaseY + 4, 2, 2, !blink ? "#38bdf8" : "#0284c7");
    pxRect(ctx, pxBaseX + 8, pxBaseY + 4, 2, 2, isWorking && blink ? "#f59e0b" : "#475569");
  } else if (propType === "code") {
    // Mini Pipeline Badge
    pxRect(ctx, pxBaseX, pxBaseY + 2, 11, 7, "#1e293b");
    pxRect(ctx, pxBaseX + 2, pxBaseY + 4, 7, 2, isWorking && blink ? "#4ade80" : "#38bdf8");
  } else {
    // Calendar / Clock Cron Prop
    pxRect(ctx, pxBaseX + 1, pxBaseY + 1, 9, 8, "#ffffff");
    pxRect(ctx, pxBaseX + 1, pxBaseY + 1, 9, 3, "#7c3aed");
    pxRect(ctx, pxBaseX + 4, pxBaseY + 5, 3, 3, blink ? "#7c3aed" : "#64748b");
  }

  ctx.restore();
}

/**
 * Draws the industrial wall safety counter board on the top hallway wall showing days since last explosion.
 */
export function drawExplosionStreakSign(
  ctx: CanvasRenderingContext2D,
  daysWithoutExplosion: number,
  flashReset = false,
): void {
  const x = 24 * 16 + 4;
  const y = 8;
  const w = 70;
  const h = 25;
  const safeDays = Math.max(0, Math.floor(daysWithoutExplosion));
  const readout = `${String(safeDays).padStart(2, "0")} D`;

  ctx.save();
  // Outer metal frame & inner board face
  pxRect(ctx, x, y, w, h, "#1e293b");
  pxRect(ctx, x + 1, y + 1, w - 2, h - 2, flashReset ? "#7f1d1d" : "#f8fafc");

  // Top industrial header strip
  pxRect(ctx, x + 1, y + 1, w - 2, 8, flashReset ? "#ef4444" : "#d97706");
  // Tiny hazard corner marks
  pxRect(ctx, x + 2, y + 2, 2, 6, flashReset ? "#fef08a" : "#1e293b");
  pxRect(ctx, x + w - 4, y + 2, 2, 6, flashReset ? "#fef08a" : "#1e293b");

  ctx.font = "bold 6px monospace";
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.fillText("SIN EXPLOSIONES", x + w / 2, y + 7);

  // Dark digital LED readout bay
  pxRect(ctx, x + 3, y + 10, w - 6, 13, flashReset ? "#450a0a" : "#0f172a");
  pxRect(ctx, x + 5, y + 15, 2, 2, flashReset ? "#fb923c" : safeDays > 0 ? "#22c55e" : "#f59e0b");
  pxRect(ctx, x + w - 7, y + 15, 2, 2, flashReset ? "#fb923c" : safeDays > 0 ? "#22c55e" : "#f59e0b");

  ctx.font = "bold 10px monospace";
  ctx.fillStyle = flashReset ? "#fb923c" : safeDays > 0 ? "#4ade80" : "#facc15";
  ctx.fillText(readout, x + w / 2, y + 20);
  ctx.restore();
}

/**
 * Draws 1..6 golden pixel Dundie trophies lined neatly along Michael's credenza.
 */
export function drawDundieShelfOverlay(ctx: CanvasRenderingContext2D, unlockedCount: number): void {
  const count = Math.max(0, Math.min(6, Math.floor(unlockedCount)));
  if (count <= 0) return;

  const baseY = 3 * 16 + 3;
  for (let i = 0; i < count; i++) {
    const tx = 1 * 16 + 4 + i * 4;
    pxRect(ctx, tx, baseY - 2, 3, 2, "#ca8a04"); // Pedestal base
    pxRect(ctx, tx + 1, baseY - 6, 1, 4, "#facc15"); // Golden stem/figure
    pxRect(ctx, tx, baseY - 8, 3, 2, "#fef08a"); // Trophy top gleam
    pxRect(ctx, tx + 1, baseY - 9, 1, 1, "#fef08a");
  }
}

/**
 * Draws live sky/weather inside the exterior office window plus ambient sunset/night room lighting.
 */
export function drawWindowWeatherAndLighting(
  ctx: CanvasRenderingContext2D,
  dayPeriod: DayPeriod,
  weather: WeatherCondition,
  animTime: number,
  activeMonitors: Array<{ x: number; y: number }>,
  activeWings?: ReadonlySet<ZoneId>,
  extra?: {
    temperatureC?: number;
    blackoutActive?: boolean;
    blackoutFlash?: boolean;
  },
): void {
  const wx = 3 * 16 + 1;
  const wy = 11;
  const ww = 40;
  const wh = 20;
  const tempC = extra?.temperatureC ?? 24;
  const blackoutActive = Boolean(extra?.blackoutActive);
  const blackoutFlash = Boolean(extra?.blackoutFlash);

  const stormCycle = animTime % 5.5;
  const lightningFlash =
    (weather === "storm" || weather === "hail" || weather === "apocalypse" || weather === "tornado") &&
    (stormCycle < 0.12 || (stormCycle > 0.22 && stormCycle < 0.3));
  const effectiveDarkIndoor =
    dayPeriod === "night" || weather === "eclipse" || weather === "meteor_shower";

  // 1. Live outdoor sky & animated weather inside back wall window
  ctx.save();
  ctx.beginPath();
  ctx.rect(wx, wy, ww, wh);
  ctx.clip();

  if (lightningFlash) {
    pxRect(ctx, wx, wy, ww, wh, weather === "apocalypse" ? "#fca5a5" : "#e0f2fe");
  } else if (weather === "apocalypse") {
    pxRect(ctx, wx, wy, ww, 9, "#450a0a");
    pxRect(ctx, wx, wy + 9, ww, 6, "#991b1b");
    pxRect(ctx, wx, wy + 15, ww, 5, "#dc2626");
  } else if (weather === "tornado") {
    pxRect(ctx, wx, wy, ww, 10, "#134e4a");
    pxRect(ctx, wx, wy + 10, ww, 10, "#1e293b");
    // Tiny funnel silhouette in window
    const fx = wx + 18 + Math.round(Math.sin(animTime * 4) * 5);
    pxRect(ctx, fx - 4, wy + 3, 9, 4, "#334155");
    pxRect(ctx, fx - 2, wy + 7, 5, 5, "#475569");
    pxRect(ctx, fx - 1, wy + 12, 3, 7, "#64748b");
  } else if (weather === "meteor_shower") {
    pxRect(ctx, wx, wy, ww, 10, "#09051a");
    pxRect(ctx, wx, wy + 10, ww, 10, "#2e1065");
    for (let i = 0; i < 3; i++) {
      const prog = (animTime * 1.4 + i * 0.37) % 1;
      const mx = wx + Math.round(ww - prog * (ww + 10));
      const my = wy + Math.round(prog * wh);
      pxRect(ctx, mx, my, 2, 2, "#fef08a");
      pxRect(ctx, mx + 2, my - 2, 2, 1, "#f97316");
      pxRect(ctx, mx + 4, my - 3, 2, 1, "#ef4444");
    }
  } else if (weather === "eclipse") {
    pxRect(ctx, wx, wy, ww, 10, "#090d1f");
    pxRect(ctx, wx, wy + 10, ww, 10, "#1e1b4b");
    // Solar eclipse ring
    pxRect(ctx, wx + 16, wy + 5, 8, 8, "#fef08a");
    pxRect(ctx, wx + 17, wy + 6, 6, 6, "#090d1f");
    pxRect(ctx, wx + 22, wy + 6, 2, 2, "#ffffff");
  } else if (weather === "heatwave") {
    pxRect(ctx, wx, wy, ww, 8, "#f97316");
    pxRect(ctx, wx, wy + 8, ww, 7, "#fb923c");
    pxRect(ctx, wx, wy + 15, ww, 5, "#fde047");
    pxRect(ctx, wx + 13, wy + 2, 14, 14, "#fef08a");
    pxRect(ctx, wx + 15, wy + 4, 10, 10, "#facc15");
  } else if (weather === "ice_age") {
    pxRect(ctx, wx, wy, ww, 10, dayPeriod === "night" ? "#1e3a5f" : "#93c5fd");
    pxRect(ctx, wx, wy + 10, ww, 10, dayPeriod === "night" ? "#334155" : "#cffafe");
  } else if (weather === "rainbow") {
    pxRect(ctx, wx, wy, ww, 10, "#38bdf8");
    pxRect(ctx, wx, wy + 10, ww, 10, "#bae6fd");
    const rCols = ["#ef4444", "#f97316", "#facc15", "#22c55e", "#3b82f6", "#a855f7"];
    for (let r = 0; r < rCols.length; r++) {
      pxRect(ctx, wx + 4 + r, wy + 6 + r, ww - 8 - r * 2, 1, rCols[r]);
    }
  } else if (dayPeriod === "night") {
    pxRect(ctx, wx, wy, ww, 11, weather === "cloudy" || weather === "rain" || weather === "storm" || weather === "hail" ? "#0f172a" : "#090d1f");
    pxRect(
      ctx,
      wx,
      wy + 11,
      ww,
      9,
      weather === "storm" || weather === "hail" ? "#111827" : weather === "fog" || weather === "snow_fog" ? "#334155" : "#1e293b",
    );
    if (weather === "clear" || weather === "partly_cloudy" || weather === "windy") {
      const stars = [
        [4, 3],
        [12, 6],
        [19, 2],
        [28, 5],
        [35, 3],
        [9, 10],
        [24, 9],
      ];
      for (let i = 0; i < stars.length; i++) {
        if (Math.floor(animTime * 2 + i) % 3 !== 0) {
          pxRect(ctx, wx + stars[i][0], wy + stars[i][1], 1, 1, i % 2 === 0 ? "#fef08a" : "#e2e8f0");
        }
      }
      pxRect(ctx, wx + 31, wy + 4, 4, 4, "#fef08a");
      pxRect(ctx, wx + 33, wy + 4, 2, 2, "#090d1f");
    } else if (weather === "cloudy") {
      pxRect(ctx, wx + 31, wy + 4, 4, 4, "rgba(226, 232, 240, 0.35)");
    }
  } else if (dayPeriod === "afternoon") {
    if (weather === "clear" || weather === "partly_cloudy" || weather === "windy") {
      pxRect(ctx, wx, wy, ww, 7, "#60a5fa");
      pxRect(ctx, wx, wy + 7, ww, 7, "#fb923c");
      pxRect(ctx, wx, wy + 14, ww, 6, "#facc15");
      pxRect(ctx, wx + 29, wy + 11, 5, 5, "#fde047");
    } else if (weather === "cloudy" || weather === "drizzle") {
      pxRect(ctx, wx, wy, ww, 10, "#64748b");
      pxRect(ctx, wx, wy + 10, ww, 6, "#94a3b8");
      pxRect(ctx, wx, wy + 16, ww, 4, "#a89f96");
    } else if (weather === "fog" || weather === "snow_fog" || weather === "snow") {
      pxRect(ctx, wx, wy, ww, 10, "#94a3b8");
      pxRect(ctx, wx, wy + 10, ww, 10, "#cbd5e1");
    } else if (weather === "storm" || weather === "hail") {
      pxRect(ctx, wx, wy, ww, 10, "#1e293b");
      pxRect(ctx, wx, wy + 10, ww, 10, "#334155");
    } else {
      pxRect(ctx, wx, wy, ww, 10, "#334155");
      pxRect(ctx, wx, wy + 10, ww, 10, "#475569");
    }
  } else {
    // morning
    if (weather === "clear" || weather === "partly_cloudy" || weather === "windy") {
      pxRect(ctx, wx, wy, ww, 10, "#38bdf8");
      pxRect(ctx, wx, wy + 10, ww, 10, "#bae6fd");
      pxRect(ctx, wx + 5, wy + 3, 5, 5, "#fef08a");
    } else if (weather === "cloudy" || weather === "drizzle") {
      pxRect(ctx, wx, wy, ww, 10, "#94a3b8");
      pxRect(ctx, wx, wy + 10, ww, 10, "#cbd5e1");
    } else if (weather === "fog" || weather === "snow_fog" || weather === "snow") {
      pxRect(ctx, wx, wy, ww, 10, "#cbd5e1");
      pxRect(ctx, wx, wy + 10, ww, 10, "#e2e8f0");
    } else if (weather === "storm" || weather === "hail") {
      pxRect(ctx, wx, wy, ww, 10, "#1e293b");
      pxRect(ctx, wx, wy + 10, ww, 10, "#334155");
    } else {
      pxRect(ctx, wx, wy, ww, 10, "#475569");
      pxRect(ctx, wx, wy + 10, ww, 10, "#64748b");
    }
  }

  // Weather overlays inside window
  if (
    weather === "partly_cloudy" ||
    weather === "cloudy" ||
    weather === "drizzle" ||
    weather === "rain" ||
    weather === "storm" ||
    weather === "hail" ||
    weather === "windy"
  ) {
    const fast = weather === "windy" ? 10 : weather === "storm" || weather === "hail" ? 5.5 : 3.2;
    const cloudTop =
      weather === "storm" || weather === "hail"
        ? "#334155"
        : dayPeriod === "night"
          ? "#334155"
          : weather === "rain"
            ? "#64748b"
            : weather === "partly_cloudy" || weather === "windy"
              ? "#ffffff"
              : dayPeriod === "afternoon"
                ? "#cbd5e1"
                : "#e2e8f0";
    const cloudUnder =
      weather === "storm" || weather === "hail" ? "#1e293b" : dayPeriod === "night" ? "#1e293b" : "#64748b";
    const c1 = Math.round(((animTime * fast) % (ww + 18)) - 14);
    const c2 = Math.round(((animTime * (fast * 0.78) + 18) % (ww + 18)) - 14);
    pxRect(ctx, wx + c1, wy + 2, 14, 4, cloudTop);
    pxRect(ctx, wx + c1 + 2, wy + 5, 11, 2, cloudUnder);
    pxRect(ctx, wx + c2, wy + 7, 13, 3, cloudTop);
    if (weather !== "partly_cloudy" && weather !== "windy") {
      const c3 = Math.round(((animTime * (fast * 0.6) + 32) % (ww + 18)) - 14);
      pxRect(ctx, wx + c3, wy + 3, 14, 4, cloudTop);
    }
  }

  if (weather === "drizzle" || weather === "rain" || weather === "storm" || weather === "hail" || weather === "tornado") {
    const speed = weather === "storm" || weather === "tornado" || weather === "hail" ? 44 : weather === "drizzle" ? 16 : 28;
    const count = weather === "drizzle" ? 6 : 12;
    const dropColor =
      weather === "hail" ? "#ffffff" : lightningFlash ? "#ffffff" : "#bae6fd";
    for (let i = 0; i < count; i++) {
      const rx = ((i * 4 + Math.floor(animTime * (weather === "tornado" ? 24 : 12))) % (ww + 6)) - 3;
      const ry = (Math.floor(animTime * speed) + i * 7) % (wh + 4);
      pxRect(ctx, wx + rx, wy + ry, weather === "hail" ? 2 : 1, weather === "drizzle" ? 1 : 2, dropColor);
    }
  } else if (weather === "windy") {
    for (let i = 0; i < 4; i++) {
      const lx = ((Math.floor(animTime * 42) + i * 13) % (ww + 10)) - 6;
      pxRect(ctx, wx + lx, wy + 4 + i * 4, 7, 1, "rgba(255,255,255,0.6)");
    }
  } else if (weather === "fog" || weather === "snow_fog") {
    const fogShift = Math.round(Math.sin(animTime * 0.9) * 4);
    pxRect(ctx, wx, wy + 12, ww, 6, "rgba(226, 232, 240, 0.52)");
    pxRect(ctx, wx + fogShift, wy + 5, ww, 5, "rgba(241, 245, 249, 0.38)");
  } else if (weather === "snow" || weather === "ice_age") {
    const count = weather === "ice_age" ? 16 : 10;
    const spX = weather === "ice_age" ? 26 : 0;
    for (let i = 0; i < count; i++) {
      const sx = ((i * 5 + Math.floor(animTime * spX) + Math.round(Math.sin(animTime * 1.8 + i) * 3)) % ww + ww) % ww;
      const sy = (Math.floor(animTime * (weather === "ice_age" ? 18 : 9)) + i * 5) % wh;
      pxRect(ctx, wx + sx, wy + sy, 1, 1, "#ffffff");
    }
  } else if (weather === "apocalypse") {
    for (let i = 0; i < 10; i++) {
      const ex = (i * 5 + Math.round(Math.sin(animTime * 2 + i) * 3) + ww) % ww;
      const ey = (Math.floor(animTime * 14) + i * 6) % wh;
      pxRect(ctx, wx + ex, wy + ey, 1, 1, i % 2 === 0 ? "#fde047" : "#fb923c");
    }
  }

  // Semi-open Venetian blind slats over live window so sky & weather peek clearly between slats
  const slatColor = effectiveDarkIndoor ? "rgba(203, 213, 225, 0.65)" : "rgba(246, 243, 234, 0.78)";
  for (let sy = wy + 1; sy < wy + wh - 1; sy += 3) {
    pxRect(ctx, wx + 1, sy, ww - 2, 1, slatColor);
  }
  pxRect(ctx, wx + 4, wy + 1, 1, wh - 2, "rgba(214, 207, 194, 0.75)");
  pxRect(ctx, wx + ww - 5, wy + 1, 1, wh - 2, "rgba(214, 207, 194, 0.75)");

  // #20 Window corner frost crystals in snow / ice_age / hail / chilly weather (<= 18°C)!
  const hasFrost =
    weather === "snow" ||
    weather === "ice_age" ||
    weather === "hail" ||
    tempC <= 18;
  if (hasFrost) {
    const deepIce = weather === "ice_age" || weather === "snow";
    const fCol1 = deepIce ? "rgba(224, 242, 254, 0.92)" : "rgba(224, 242, 254, 0.76)";
    const fCol2 = deepIce ? "rgba(186, 230, 253, 0.78)" : "rgba(186, 230, 253, 0.56)";
    // Top-left corner frost
    pxRect(ctx, wx, wy, 9, 2, fCol1);
    pxRect(ctx, wx, wy + 2, 5, 2, fCol2);
    pxRect(ctx, wx, wy + 4, 2, 3, fCol2);
    // Top-right corner frost
    pxRect(ctx, wx + ww - 9, wy, 9, 2, fCol1);
    pxRect(ctx, wx + ww - 5, wy + 2, 5, 2, fCol2);
    pxRect(ctx, wx + ww - 2, wy + 4, 2, 3, fCol2);
    // Bottom-left corner frost
    pxRect(ctx, wx, wy + wh - 2, 10, 2, fCol1);
    pxRect(ctx, wx, wy + wh - 4, 6, 2, fCol2);
    pxRect(ctx, wx, wy + wh - 7, 2, 3, fCol2);
    // Bottom-right corner frost
    pxRect(ctx, wx + ww - 10, wy + wh - 2, 10, 2, fCol1);
    pxRect(ctx, wx + ww - 6, wy + wh - 4, 6, 2, fCol2);
    pxRect(ctx, wx + ww - 2, wy + wh - 7, 2, 3, fCol2);
    // Sparkling ice crystal specks
    if (Math.floor(animTime * 3) % 2 === 0) {
      pxRect(ctx, wx + 3, wy + 1, 1, 1, "#ffffff");
      pxRect(ctx, wx + ww - 4, wy + wh - 2, 1, 1, "#ffffff");
    }
  }
  ctx.restore();

  // #19 Diagonal sunbeams streaming into Gerencia from the office window based on time of day!
  if (
    !blackoutActive &&
    !effectiveDarkIndoor &&
    (weather === "clear" || weather === "partly_cloudy" || weather === "rainbow" || weather === "heatwave")
  ) {
    ctx.save();
    if (dayPeriod === "morning") {
      // Soft crisp warm-white morning beam angling down-left across Gerencia floor
      const beamGrad = ctx.createLinearGradient(wx + 20, wy + wh, wx - 16, wy + wh + 86);
      beamGrad.addColorStop(0, weather === "heatwave" ? "rgba(254, 240, 138, 0.28)" : "rgba(254, 252, 232, 0.22)");
      beamGrad.addColorStop(0.6, "rgba(254, 249, 195, 0.10)");
      beamGrad.addColorStop(1, "rgba(254, 249, 195, 0)");
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(wx + 1, wy + wh);
      ctx.lineTo(wx + ww - 1, wy + wh);
      ctx.lineTo(wx + ww - 16, wy + wh + 86);
      ctx.lineTo(wx - 28, wy + wh + 86);
      ctx.closePath();
      ctx.fill();
      // Subtle sun-mote dust speck floating inside morning beam
      const moteY = wy + wh + 18 + Math.round(((animTime * 4) % 44));
      pxRect(ctx, wx + 6 + Math.round(Math.sin(animTime * 1.6) * 4), moteY, 1, 1, "rgba(255,255,255,0.65)");
    } else if (dayPeriod === "afternoon") {
      // Longer golden-orange afternoon beam angling down-right over Michael's desk
      const beamGrad = ctx.createLinearGradient(wx + 18, wy + wh, wx + ww + 44, wy + wh + 98);
      beamGrad.addColorStop(0, "rgba(251, 191, 36, 0.28)");
      beamGrad.addColorStop(0.55, "rgba(251, 146, 60, 0.13)");
      beamGrad.addColorStop(1, "rgba(251, 146, 60, 0)");
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(wx + 2, wy + wh);
      ctx.lineTo(wx + ww, wy + wh);
      ctx.lineTo(wx + ww + 58, wy + wh + 98);
      ctx.lineTo(wx + 18, wy + wh + 98);
      ctx.closePath();
      ctx.fill();
      const moteY = wy + wh + 22 + Math.round(((animTime * 3.5) % 48));
      pxRect(ctx, wx + 36 + Math.round(Math.cos(animTime * 1.5) * 4), moteY, 1, 1, "rgba(254,240,138,0.75)");
    }
    ctx.restore();
  }

  // 2. #8 Full Electrical Blackout + UPS Battery Monitor Glow & Cisco Emergency Rack Beacons!
  if (blackoutActive) {
    ctx.save();
    pxRect(ctx, 0, 0, WORLD_W, WORLD_H, "rgba(2, 6, 18, 0.80)");

    // Active monitors stay illuminated via UPS backup battery pools!
    for (const mon of activeMonitors) {
      const mx = mon.x + 5;
      const my = mon.y + 4;
      const upsGrad = ctx.createRadialGradient(mx, my, 2, mx, my, 30);
      upsGrad.addColorStop(0, "rgba(56, 189, 248, 0.45)");
      upsGrad.addColorStop(0.5, "rgba(14, 165, 233, 0.18)");
      upsGrad.addColorStop(1, "rgba(14, 165, 233, 0)");
      ctx.fillStyle = upsGrad;
      ctx.fillRect(mx - 30, my - 30, 60, 60);
    }

    // Urgent blinking red/amber UPS emergency light pulsing at Cisco Catalyst Rack (tx: 22..23, ty: 10..12)
    const rackCx = 22 * 16 + 15;
    const rackCy = 10 * 16 + 26;
    const alertBlink = Math.floor(animTime * 6) % 2 === 0;
    const rackGrad = ctx.createRadialGradient(rackCx, rackCy, 4, rackCx, rackCy, 56);
    rackGrad.addColorStop(0, alertBlink ? "rgba(239, 68, 68, 0.62)" : "rgba(245, 158, 11, 0.46)");
    rackGrad.addColorStop(0.55, alertBlink ? "rgba(239, 68, 68, 0.20)" : "rgba(245, 158, 11, 0.12)");
    rackGrad.addColorStop(1, "rgba(239, 68, 68, 0)");
    ctx.fillStyle = rackGrad;
    ctx.fillRect(rackCx - 56, rackCy - 56, 112, 112);

    // Subtle green emergency EXIT sign glow above main entrance door
    const exitGrad = ctx.createRadialGradient(14, 12 * 16 + 12, 2, 14, 12 * 16 + 12, 26);
    exitGrad.addColorStop(0, "rgba(74, 222, 128, 0.42)");
    exitGrad.addColorStop(1, "rgba(74, 222, 128, 0)");
    ctx.fillStyle = exitGrad;
    ctx.fillRect(0, 12 * 16 - 14, 42, 52);

    ctx.restore();
    if (lightningFlash) {
      pxRect(ctx, 0, 0, WORLD_W, WORLD_H, "rgba(224, 242, 254, 0.14)");
    }
    return;
  }

  // 2b. Ambient indoor lighting based on Bolivia day period & weather
  if (weather === "apocalypse") {
    pxRect(ctx, 0, 0, WORLD_W, WORLD_H, lightningFlash ? "rgba(252, 165, 165, 0.22)" : "rgba(185, 28, 28, 0.14)");
  } else if (weather === "heatwave") {
    pxRect(ctx, 0, 0, WORLD_W, WORLD_H, "rgba(251, 146, 60, 0.12)");
  } else if (weather === "ice_age") {
    pxRect(ctx, 0, 0, WORLD_W, WORLD_H, "rgba(125, 211, 252, 0.10)");
  } else if (dayPeriod === "afternoon" && (weather === "clear" || weather === "partly_cloudy")) {
    pxRect(ctx, 0, 0, WORLD_W, WORLD_H, "rgba(251, 146, 60, 0.07)");
  } else if (!effectiveDarkIndoor && (weather === "storm" || weather === "rain" || weather === "hail" || weather === "tornado")) {
    pxRect(ctx, 0, 0, WORLD_W, WORLD_H, weather === "storm" || weather === "tornado" ? "rgba(15, 23, 42, 0.14)" : "rgba(30, 41, 59, 0.08)");
  } else if (!effectiveDarkIndoor && (weather === "cloudy" || weather === "drizzle")) {
    pxRect(ctx, 0, 0, WORLD_W, WORLD_H, "rgba(71, 85, 105, 0.06)");
  } else if (effectiveDarkIndoor) {
    ctx.save();
    // Base ambient evening twilight
    pxRect(ctx, 0, 0, WORLD_W, WORLD_H, "rgba(10, 15, 32, 0.16)");

    // #9 Late-Night Coding: quiet/inactive wings dim their overhead lights, active wings stay lit!
    const wings = activeWings ?? new Set<ZoneId>();
    const dimRect = (x: number, y: number, w: number, h: number, alpha = 0.34) => {
      pxRect(ctx, x, y, w, h, `rgba(6, 10, 24, ${alpha})`);
    };
    if (!wings.has("principal")) {
      dimRect(14, 48, 146, 104, 0.35); // Gerencia dimmed when boss idle
    }
    if (!wings.has("principal") && activeMonitors.length === 0) {
      dimRect(174, 48, 198, 86, 0.32); // Sala de Juntas dimmed
    }
    dimRect(382, 48, 244, 102, 0.28); // Break Room cozy dim at night
    dimRect(14, 152, 174, 134, 0.26); // Reception quiet dim
    if (!wings.has("cisco")) {
      dimRect(190, 152, 228, 136, 0.35); // Ala Cisco dimmed when empty
    }
    if (!wings.has("odoo")) {
      dimRect(420, 152, 206, 136, 0.35); // Ala Odoo dimmed when empty
    }
    if (!wings.has("creativo")) {
      dimRect(14, 288, 212, 100, 0.36); // Rincón Creativo dimmed when empty
    }
    if (!wings.has("automatizaciones")) {
      dimRect(420, 288, 206, 100, 0.34); // Anexo dimmed when empty
    }

    // Warm yellow executive desk lamp glow in Gerencia (stronger when boss active)
    const bossGrad = ctx.createRadialGradient(6 * 16, 5 * 16, 4, 6 * 16, 5 * 16, wings.has("principal") ? 56 : 36);
    bossGrad.addColorStop(0, wings.has("principal") ? "rgba(253, 224, 71, 0.30)" : "rgba(250, 204, 21, 0.14)");
    bossGrad.addColorStop(0.55, "rgba(251, 191, 36, 0.08)");
    bossGrad.addColorStop(1, "rgba(250, 204, 21, 0)");
    ctx.fillStyle = bossGrad;
    ctx.fillRect(6 * 16 - 56, 5 * 16 - 56, 112, 112);

    // Subtle green glow over Accounting banker's lamp when Odoo active (or faint nightlight)
    const odooLamp = ctx.createRadialGradient(31 * 16 + 9, 13 * 16 + 4, 2, 31 * 16 + 9, 13 * 16 + 4, wings.has("odoo") ? 30 : 18);
    odooLamp.addColorStop(0, wings.has("odoo") ? "rgba(74, 222, 128, 0.26)" : "rgba(74, 222, 128, 0.10)");
    odooLamp.addColorStop(1, "rgba(74, 222, 128, 0)");
    ctx.fillStyle = odooLamp;
    ctx.fillRect(31 * 16 - 21, 13 * 16 - 26, 60, 60);

    // Warm desk lamp cone + crisp cyan monitor pool around EVERY active late-night coder!
    for (const mon of activeMonitors) {
      const mx = mon.x + 5;
      const my = mon.y + 4;
      const warmDesk = ctx.createRadialGradient(mx, my - 4, 3, mx, my - 4, 34);
      warmDesk.addColorStop(0, "rgba(254, 240, 138, 0.24)");
      warmDesk.addColorStop(0.6, "rgba(251, 191, 36, 0.09)");
      warmDesk.addColorStop(1, "rgba(251, 191, 36, 0)");
      ctx.fillStyle = warmDesk;
      ctx.fillRect(mx - 34, my - 38, 68, 68);

      const monGrad = ctx.createRadialGradient(mx, my, 2, mx, my, 20);
      monGrad.addColorStop(0, "rgba(56, 189, 248, 0.26)");
      monGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = monGrad;
      ctx.fillRect(mx - 20, my - 20, 40, 40);
    }
    ctx.restore();
  }

  if (blackoutFlash) {
    pxRect(ctx, 0, 0, WORLD_W, WORLD_H, "rgba(254, 249, 195, 0.30)");
  } else if (lightningFlash) {
    pxRect(ctx, 0, 0, WORLD_W, WORLD_H, "rgba(224, 242, 254, 0.08)");
  }
}

function drawBuntingLine(
  ctx: CanvasRenderingContext2D,
  startX: number,
  y: number,
  count: number,
  step: number,
  palette: string[],
  droop = 3,
): void {
  const totalW = count * step;
  for (let i = 0; i < count; i++) {
    const t = count > 1 ? i / (count - 1) : 0.5;
    const sag = Math.round(Math.sin(t * Math.PI) * droop);
    const bx = startX + i * step;
    const by = y + sag;
    const color = palette[i % palette.length];
    const pw = Math.max(4, step - 1);

    // String segment
    pxRect(ctx, bx, by, step, 1, "#1e293b");
    // Pennant drop shadow / dark outline
    pxRect(ctx, bx, by + 1, pw, 3, "rgba(15, 23, 42, 0.55)");
    pxRect(ctx, bx + 1, by + 4, Math.max(2, pw - 2), 2, "rgba(15, 23, 42, 0.55)");
    pxRect(ctx, bx + Math.floor(pw / 2), by + 6, 1, 1, "rgba(15, 23, 42, 0.55)");
    // Vivid pennant body
    pxRect(ctx, bx, by + 1, pw - 1, 2, color);
    pxRect(ctx, bx + 1, by + 3, Math.max(2, pw - 3), 2, color);
    pxRect(ctx, bx + Math.floor((pw - 1) / 2), by + 5, 1, 1, color);
    // Crisp highlight pixel
    pxRect(ctx, bx + 1, by + 1, 1, 1, "rgba(255, 255, 255, 0.55)");
  }
  // End knots on wall
  pxRect(ctx, startX - 1, y - 1, 2, 3, "#1e293b");
  pxRect(ctx, startX + totalW, y - 1, 2, 3, "#1e293b");
}

function drawWallBanner(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  bg: string,
  border: string,
  stripeColor: string,
  label: string,
  textColor: string,
): void {
  // Hanging cords
  pxRect(ctx, x + 6, y - 3, 1, 4, "#334155");
  pxRect(ctx, x + w - 7, y - 3, 1, 4, "#334155");
  // Drop shadow
  pxRect(ctx, x + 2, y + 2, w, h, "rgba(15, 23, 42, 0.35)");
  // Outer border + inner body
  pxRect(ctx, x, y, w, h, border);
  pxRect(ctx, x + 2, y + 2, w - 4, h - 4, bg);
  // Decorative top & bottom accent trim
  pxRect(ctx, x + 2, y + 2, w - 4, 2, stripeColor);
  pxRect(ctx, x + 2, y + h - 4, w - 4, 2, stripeColor);
  // Corner gold studs
  pxRect(ctx, x + 2, y + 2, 2, 2, "#facc15");
  pxRect(ctx, x + w - 4, y + 2, 2, 2, "#facc15");
  pxRect(ctx, x + 2, y + h - 4, 2, 2, "#facc15");
  pxRect(ctx, x + w - 4, y + h - 4, 2, 2, "#facc15");
  // Crisp centered pixel banner text
  ctx.save();
  ctx.font = "bold 8px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(15, 23, 42, 0.5)";
  ctx.fillText(label, Math.round(x + w / 2) + 1, Math.round(y + h / 2) + 1);
  ctx.fillStyle = textColor;
  ctx.fillText(label, Math.round(x + w / 2), Math.round(y + h / 2));
  ctx.restore();
}

function drawBalloonCluster(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  colors: string[],
  animTime: number,
  seed: number,
): void {
  const offsets = [
    { dx: -6, dy: -16 },
    { dx: 1, dy: -21 },
    { dx: 7, dy: -14 },
  ];
  // Strings converging to tie point
  for (let i = 0; i < offsets.length; i++) {
    const bob = Math.round(Math.sin(animTime * 2.4 + seed + i * 1.4) * 1.5);
    const bx = x + offsets[i].dx;
    const by = y + offsets[i].dy + bob;
    const c = colors[i % colors.length];
    // Thin string down to anchor
    const midX = Math.round((bx + 3 + x) / 2);
    const midY = Math.round((by + 9 + y) / 2);
    pxRect(ctx, bx + 3, by + 9, 1, Math.max(2, midY - (by + 9)), "rgba(226, 232, 240, 0.7)");
    pxRect(ctx, midX, midY, 1, Math.max(2, y - midY), "rgba(226, 232, 240, 0.7)");
    // Balloon silhouette with dark outline
    pxRect(ctx, bx + 1, by, 5, 1, "#0f172a");
    pxRect(ctx, bx, by + 1, 7, 6, "#0f172a");
    pxRect(ctx, bx + 1, by + 7, 5, 1, "#0f172a");
    // Balloon fill
    pxRect(ctx, bx + 1, by + 1, 5, 6, c);
    pxRect(ctx, bx + 2, by + 7, 3, 1, c);
    // Knot
    pxRect(ctx, bx + 3, by + 8, 1, 1, c);
    // Specular highlight
    pxRect(ctx, bx + 2, by + 2, 1, 2, "rgba(255, 255, 255, 0.78)");
  }
  // Ribbon anchor weight
  pxRect(ctx, x - 1, y - 1, 3, 3, "#facc15");
}

function drawStandingFlag(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  stripes: [string, string, string],
  animTime: number,
  poleH = 28,
): void {
  const wave = Math.floor(animTime * 4) % 4;
  // Weighted wood & gold base
  pxRect(ctx, x - 4, y + 1, 9, 3, "#451a03");
  pxRect(ctx, x - 3, y, 7, 2, "#92400e");
  pxRect(ctx, x - 1, y - 1, 3, 2, "#facc15");
  // Tall metallic pole + finial
  pxRect(ctx, x, y - poleH, 2, poleH, "#cbd5e1");
  pxRect(ctx, x, y - poleH, 1, poleH, "#f8fafc");
  pxRect(ctx, x - 1, y - poleH - 3, 4, 3, "#facc15");
  pxRect(ctx, x, y - poleH - 4, 2, 1, "#fef08a");
  // Waving flag cloth (18x12)
  const fx = x + 2;
  const fy = y - poleH + 1;
  for (let col = 0; col < 18; col++) {
    const dy = col > 4 ? Math.round(Math.sin((col * 0.45) - wave * 1.1) * 1.1) : 0;
    pxRect(ctx, fx + col, fy + dy - 1, 1, 14, "rgba(15, 23, 42, 0.35)");
    pxRect(ctx, fx + col, fy + dy, 1, 4, stripes[0]);
    pxRect(ctx, fx + col, fy + dy + 4, 1, 4, stripes[1]);
    pxRect(ctx, fx + col, fy + dy + 8, 1, 4, stripes[2]);
    // Fabric fold shading
    if (dy < 0) {
      pxRect(ctx, fx + col, fy + dy, 1, 12, "rgba(255, 255, 255, 0.14)");
    } else if (dy > 0) {
      pxRect(ctx, fx + col, fy + dy, 1, 12, "rgba(15, 23, 42, 0.14)");
    }
  }
}

function drawTajiboCluster(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  pxRect(ctx, x, y + 1, 7, 4, "#be185d");
  pxRect(ctx, x + 1, y, 5, 5, "#ec4899");
  pxRect(ctx, x + 2, y + 1, 4, 3, "#f472b6");
  pxRect(ctx, x + 3, y + 1, 2, 1, "#fdf2f8");
  pxRect(ctx, x + 1, y + 3, 1, 1, "#fbcfe8");
}

function drawPottedTajiboTree(ctx: CanvasRenderingContext2D, x: number, y: number, animTime: number): void {
  const sway = Math.round(Math.sin(animTime * 1.8) * 1);
  // Shadow
  pxRect(ctx, x + 2, y + 24, 16, 4, "rgba(15, 23, 42, 0.28)");
  // Terracotta pot
  pxRect(ctx, x + 4, y + 17, 12, 9, "#9a3412");
  pxRect(ctx, x + 3, y + 15, 14, 3, "#c2410c");
  pxRect(ctx, x + 5, y + 18, 3, 6, "#ea580c");
  // Gnarled trunk & branches
  pxRect(ctx, x + 8, y + 7, 4, 9, "#5c3a21");
  pxRect(ctx, x + 5, y + 8, 4, 2, "#5c3a21");
  pxRect(ctx, x + 11, y + 6, 4, 2, "#5c3a21");
  // Lush pink Tajibo canopy!
  pxRect(ctx, x + 1 + sway, y + 1, 18, 9, "#be185d");
  pxRect(ctx, x + 3 + sway, y - 3, 14, 11, "#db2777");
  pxRect(ctx, x + 2 + sway, y + 1, 15, 7, "#ec4899");
  pxRect(ctx, x + 5 + sway, y - 2, 10, 6, "#f472b6");
  pxRect(ctx, x + 4 + sway, y + 2, 4, 3, "#f9a8d4");
  pxRect(ctx, x + 12 + sway, y, 4, 3, "#fbcfe8");
  pxRect(ctx, x + 8 + sway, y - 1, 3, 2, "#fdf2f8");
}

function drawSombreroSao(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  // Drop shadow
  pxRect(ctx, x, y + 6, 16, 3, "rgba(15, 23, 42, 0.35)");
  // Wide woven palm-straw brim
  pxRect(ctx, x, y + 4, 16, 3, "#92400e");
  pxRect(ctx, x + 1, y + 4, 14, 2, "#fde68a");
  pxRect(ctx, x + 2, y + 5, 12, 1, "#f59e0b");
  // Rounded woven crown
  pxRect(ctx, x + 3, y + 1, 10, 4, "#d97706");
  pxRect(ctx, x + 4, y, 8, 4, "#fef3c7");
  pxRect(ctx, x + 5, y - 1, 6, 2, "#fde68a");
  // Cruceño green ribbon band
  pxRect(ctx, x + 4, y + 3, 8, 2, "#16a34a");
  pxRect(ctx, x + 6, y + 3, 4, 1, "#ffffff");
}

function drawWreath(ctx: CanvasRenderingContext2D, cx: number, cy: number, animTime: number): void {
  const twinkle = Math.floor(animTime * 4);
  pxRect(ctx, cx - 7, cy - 7, 14, 14, "#14532d");
  pxRect(ctx, cx - 6, cy - 6, 12, 12, "#16a34a");
  pxRect(ctx, cx - 3, cy - 3, 6, 6, "#3b2f26"); // Hollow center
  // Red holly bow on top
  pxRect(ctx, cx - 4, cy - 7, 8, 3, "#dc2626");
  pxRect(ctx, cx - 2, cy - 8, 4, 4, "#ef4444");
  pxRect(ctx, cx - 3, cy - 4, 2, 3, "#dc2626");
  pxRect(ctx, cx + 1, cy - 4, 2, 3, "#dc2626");
  // Twinkling ornaments around wreath
  pxRect(ctx, cx - 5, cy - 1, 2, 2, twinkle % 2 === 0 ? "#facc15" : "#ef4444");
  pxRect(ctx, cx + 3, cy - 1, 2, 2, twinkle % 2 === 0 ? "#38bdf8" : "#facc15");
  pxRect(ctx, cx - 1, cy + 4, 2, 2, twinkle % 2 === 1 ? "#ef4444" : "#f472b6");
}

function drawGrandChristmasTree(ctx: CanvasRenderingContext2D, x: number, y: number, animTime: number): void {
  const twinkle = Math.floor(animTime * 3.5);
  // Warm floor glow under tree
  ctx.save();
  const treeGlow = ctx.createRadialGradient(x + 14, y + 16, 4, x + 14, y + 16, 30);
  treeGlow.addColorStop(0, "rgba(250, 204, 21, 0.22)");
  treeGlow.addColorStop(0.6, "rgba(34, 197, 94, 0.12)");
  treeGlow.addColorStop(1, "rgba(250, 204, 21, 0)");
  ctx.fillStyle = treeGlow;
  ctx.fillRect(x - 16, y - 14, 60, 60);
  ctx.restore();

  // Red circular tree skirt + shadow
  pxRect(ctx, x + 2, y + 29, 24, 7, "rgba(15, 23, 42, 0.3)");
  pxRect(ctx, x + 3, y + 28, 22, 6, "#b91c1c");
  pxRect(ctx, x + 5, y + 29, 18, 4, "#dc2626");
  pxRect(ctx, x + 3, y + 32, 22, 1, "#facc15");

  // Sturdy wood trunk
  pxRect(ctx, x + 11, y + 25, 6, 6, "#78350f");
  pxRect(ctx, x + 12, y + 25, 2, 6, "#92400e");

  // 4 lush layered pine tiers with depth shadows & snow tips
  pxRect(ctx, x + 1, y + 20, 26, 7, "#14532d");
  pxRect(ctx, x + 2, y + 19, 24, 6, "#15803d");
  pxRect(ctx, x + 3, y + 14, 22, 6, "#14532d");
  pxRect(ctx, x + 4, y + 13, 20, 6, "#16a34a");
  pxRect(ctx, x + 6, y + 8, 16, 6, "#15803d");
  pxRect(ctx, x + 7, y + 7, 14, 5, "#16a34a");
  pxRect(ctx, x + 9, y + 2, 10, 6, "#16a34a");
  pxRect(ctx, x + 11, y - 1, 6, 4, "#22c55e");

  // Snow dust tufts on bough edges
  pxRect(ctx, x + 2, y + 23, 3, 1, "#e2e8f0");
  pxRect(ctx, x + 23, y + 23, 3, 1, "#e2e8f0");
  pxRect(ctx, x + 4, y + 17, 3, 1, "#e2e8f0");
  pxRect(ctx, x + 21, y + 17, 3, 1, "#e2e8f0");
  pxRect(ctx, x + 7, y + 11, 2, 1, "#f8fafc");
  pxRect(ctx, x + 19, y + 11, 2, 1, "#f8fafc");

  // Golden tinsel swoops
  pxRect(ctx, x + 8, y + 8, 12, 1, "#fde047");
  pxRect(ctx, x + 5, y + 15, 18, 1, "#fde047");
  pxRect(ctx, x + 3, y + 21, 22, 1, "#fde047");

  // Glowing golden star topper
  const starBright = twinkle % 2 === 0;
  pxRect(ctx, x + 13, y - 8, 2, 8, starBright ? "#fef08a" : "#facc15");
  pxRect(ctx, x + 10, y - 5, 8, 2, starBright ? "#fef08a" : "#facc15");
  pxRect(ctx, x + 12, y - 6, 4, 4, "#ffffff");

  // 8 bright twinkling ornaments
  const baubles: Array<[number, number, string, string]> = [
    [x + 6, y + 22, "#ef4444", "#fca5a5"],
    [x + 13, y + 23, "#38bdf8", "#bae6fd"],
    [x + 20, y + 22, "#facc15", "#fef08a"],
    [x + 7, y + 16, "#f472b6", "#fbcfe8"],
    [x + 14, y + 16, "#ef4444", "#facc15"],
    [x + 19, y + 16, "#38bdf8", "#ffffff"],
    [x + 10, y + 10, "#facc15", "#ef4444"],
    [x + 16, y + 9, "#f472b6", "#38bdf8"],
  ];
  for (let i = 0; i < baubles.length; i++) {
    const [bx, by, c1, c2] = baubles[i];
    const lit = (twinkle + i) % 2 === 0;
    pxRect(ctx, bx, by, 3, 3, lit ? c1 : c2);
    if (lit) pxRect(ctx, bx, by, 1, 1, "#ffffff");
  }

  // Wrapped colorful Christmas gifts around the base!
  // Gift 1 (red & gold)
  pxRect(ctx, x - 1, y + 27, 8, 7, "#dc2626");
  pxRect(ctx, x + 2, y + 27, 2, 7, "#facc15");
  pxRect(ctx, x - 1, y + 30, 8, 1, "#facc15");
  pxRect(ctx, x + 1, y + 26, 4, 1, "#fde047");
  // Gift 2 (cyan & white)
  pxRect(ctx, x + 20, y + 28, 8, 6, "#0284c7");
  pxRect(ctx, x + 23, y + 28, 2, 6, "#f8fafc");
  pxRect(ctx, x + 20, y + 30, 8, 1, "#f8fafc");
  pxRect(ctx, x + 22, y + 27, 4, 1, "#e0f2fe");
  // Gift 3 (emerald & magenta)
  pxRect(ctx, x + 10, y + 30, 7, 5, "#16a34a");
  pxRect(ctx, x + 13, y + 30, 1, 5, "#f472b6");
  pxRect(ctx, x + 10, y + 32, 7, 1, "#f472b6");
}

function drawJackOLantern(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  animTime: number,
  large: boolean,
): void {
  const flicker = Math.sin(animTime * 11 + x) > -0.35;
  const glowColor = flicker ? "#fef08a" : "#f59e0b";
  const w = large ? 15 : 11;
  const h = large ? 12 : 9;

  // Warm eerie orange aura halo
  ctx.save();
  const r = large ? 22 : 15;
  const grad = ctx.createRadialGradient(x + w / 2, y + h / 2, 2, x + w / 2, y + h / 2, r);
  grad.addColorStop(0, flicker ? "rgba(251, 146, 60, 0.38)" : "rgba(249, 115, 22, 0.22)");
  grad.addColorStop(1, "rgba(249, 115, 22, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(x + w / 2 - r, y + h / 2 - r, r * 2, r * 2);
  ctx.restore();

  // Shadow & green curled stem
  pxRect(ctx, x + 1, y + h - 1, w - 2, 3, "rgba(15, 23, 42, 0.35)");
  pxRect(ctx, x + Math.floor(w / 2) - 1, y - 3, 3, 4, "#15803d");
  pxRect(ctx, x + Math.floor(w / 2) + 1, y - 4, 2, 2, "#22c55e");

  // Ribbed pumpkin body
  pxRect(ctx, x + 1, y, w - 2, h, "#9a3412");
  pxRect(ctx, x, y + 2, w, h - 4, "#c2410c");
  pxRect(ctx, x + 1, y + 1, w - 2, h - 2, "#ea580c");
  pxRect(ctx, x + 3, y + 1, w - 6, h - 2, "#f97316");

  // Glowing carved face
  if (large) {
    pxRect(ctx, x + 3, y + 3, 3, 2, glowColor);
    pxRect(ctx, x + 4, y + 2, 1, 1, glowColor);
    pxRect(ctx, x + 9, y + 3, 3, 2, glowColor);
    pxRect(ctx, x + 10, y + 2, 1, 1, glowColor);
    pxRect(ctx, x + 7, y + 5, 1, 2, glowColor);
    // Jagged grin
    pxRect(ctx, x + 3, y + 8, 9, 2, glowColor);
    pxRect(ctx, x + 5, y + 8, 1, 1, "#ea580c");
    pxRect(ctx, x + 9, y + 9, 1, 1, "#ea580c");
  } else {
    pxRect(ctx, x + 2, y + 2, 2, 2, glowColor);
    pxRect(ctx, x + 7, y + 2, 2, 2, glowColor);
    pxRect(ctx, x + 2, y + 6, 7, 2, glowColor);
    pxRect(ctx, x + 4, y + 6, 1, 1, "#ea580c");
    pxRect(ctx, x + 6, y + 7, 1, 1, "#ea580c");
  }
}

function drawSpiderWeb(
  ctx: CanvasRenderingContext2D,
  corner: "tl" | "tr",
  x: number,
  y: number,
  animTime: number,
): void {
  const dir = corner === "tl" ? 1 : -1;
  const web = "rgba(241, 245, 249, 0.72)";
  const webSoft = "rgba(226, 232, 240, 0.45)";
  // Spokes
  pxRect(ctx, corner === "tl" ? x : x - 24, y, 24, 1, web);
  pxRect(ctx, x, y, 1, 24, web);
  for (let i = 0; i < 20; i += 2) {
    pxRect(ctx, x + dir * i, y + i, 2, 1, web);
    pxRect(ctx, x + dir * i, y + Math.floor(i * 0.45), 2, 1, webSoft);
    pxRect(ctx, x + dir * Math.floor(i * 0.45), y + i, 1, 2, webSoft);
  }
  // Concentric arcs
  for (const r of [7, 13, 19]) {
    for (let step = 0; step <= r; step += 2) {
      const ay = Math.round(Math.sqrt(Math.max(0, r * r - step * step)));
      pxRect(ctx, x + dir * step, y + ay, 1, 1, webSoft);
    }
  }
  // Bobbing pixel spider on silk thread!
  const drop = 14 + Math.round(Math.sin(animTime * 2.2 + (corner === "tl" ? 0 : 2)) * 5);
  const sx = x + dir * 13;
  pxRect(ctx, sx, y + 1, 1, drop, "rgba(241, 245, 249, 0.55)");
  pxRect(ctx, sx - 2, y + drop, 5, 4, "#0f172a");
  pxRect(ctx, sx - 3, y + drop + 1, 1, 2, "#0f172a");
  pxRect(ctx, sx + 3, y + drop + 1, 1, 2, "#0f172a");
  pxRect(ctx, sx - 1, y + drop + 1, 1, 1, "#ef4444");
  pxRect(ctx, sx + 1, y + drop + 1, 1, 1, "#ef4444");
}

function drawWiphalaGrid(ctx: CanvasRenderingContext2D, x: number, y: number, cell: number): void {
  const wiphala = ["#ffffff", "#facc15", "#fb923c", "#dc2626", "#9333ea", "#2563eb", "#16a34a"];
  pxRect(ctx, x - 1, y - 1, cell * 7 + 2, cell * 7 + 2, "#0f172a");
  for (let row = 0; row < 7; row++) {
    for (let col = 0; col < 7; col++) {
      pxRect(ctx, x + col * cell, y + row * cell, cell, cell, wiphala[(col + row) % 7]);
    }
  }
}

function drawCardboardDecoBox(ctx: CanvasRenderingContext2D, x: number, y: number, accentPalette: string[]): void {
  // Shadow
  pxRect(ctx, x + 1, y + 11, 15, 3, "rgba(15, 23, 42, 0.28)");
  // Big open cardboard box
  pxRect(ctx, x, y + 3, 15, 10, "#92400e");
  pxRect(ctx, x + 1, y + 4, 13, 8, "#b45309");
  pxRect(ctx, x + 1, y + 1, 13, 3, "#451a03"); // Open dark interior
  // Open angled flaps
  pxRect(ctx, x - 2, y + 1, 4, 3, "#d97706");
  pxRect(ctx, x + 13, y + 1, 4, 3, "#d97706");
  // Shipping tape + label
  pxRect(ctx, x + 4, y + 6, 7, 3, "#fef3c7");
  pxRect(ctx, x + 5, y + 7, 5, 1, "#92400e");
  // Overflowing festive ribbons & ornaments peeking out!
  pxRect(ctx, x + 2, y - 2, 4, 4, accentPalette[0] ?? "#22c55e");
  pxRect(ctx, x + 7, y - 3, 4, 5, accentPalette[1] ?? "#facc15");
  pxRect(ctx, x + 10, y - 1, 3, 3, accentPalette[2] ?? "#ec4899");
  pxRect(ctx, x + 3, y - 1, 1, 1, "#ffffff");
}

function drawStepLadder(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  pxRect(ctx, x + 1, y + 19, 13, 3, "rgba(15, 23, 42, 0.25)");
  // Left & right wooden A-frame rails
  pxRect(ctx, x + 1, y, 2, 20, "#92400e");
  pxRect(ctx, x + 10, y, 2, 20, "#92400e");
  pxRect(ctx, x + 12, y + 2, 2, 18, "#78350f");
  // Top platform
  pxRect(ctx, x, y - 1, 14, 3, "#d97706");
  // Steps
  pxRect(ctx, x + 3, y + 5, 7, 2, "#f59e0b");
  pxRect(ctx, x + 3, y + 10, 7, 2, "#f59e0b");
  pxRect(ctx, x + 3, y + 15, 7, 2, "#f59e0b");
}

function drawConferenceTableRunner(
  ctx: CanvasRenderingContext2D,
  mainColor: string,
  stripeColor: string,
): void {
  // Centered runner along mahogany conference table (15*16..21*16, y=5*16..6*16+10)
  const rx = 15 * 16 + 8;
  const ry = 5 * 16 + 8;
  const rw = 6 * 16 - 16;
  pxRect(ctx, rx, ry, rw, 10, mainColor);
  pxRect(ctx, rx, ry + 1, rw, 1, stripeColor);
  pxRect(ctx, rx, ry + 8, rw, 1, stripeColor);
  // Decorative tassel ends
  pxRect(ctx, rx - 3, ry + 2, 3, 6, stripeColor);
  pxRect(ctx, rx + rw, ry + 2, 3, 6, stripeColor);
}

/**
 * Draws progressive decorating boxes/garlands/ladders or full high-impact Bolivian/Camba & international seasonal office decor.
 */
export function drawSeasonalDecorations(
  ctx: CanvasRenderingContext2D,
  eventId: SeasonalEventId,
  phase: SeasonalPhase,
  animTime: number,
): void {
  if (phase === "none" || eventId === "none") return;

  const twinkle = Math.floor(animTime * 4);

  if (phase === "decorating") {
    const previewPalette =
      eventId === "santa_cruz_24sep"
        ? ["#16a34a", "#ffffff", "#ec4899"]
        : eventId === "patria_bo_6ago"
          ? ["#dc2626", "#facc15", "#16a34a"]
          : eventId === "navidad"
            ? ["#ef4444", "#22c55e", "#facc15"]
            : eventId === "halloween"
              ? ["#f97316", "#9333ea", "#facc15"]
              : ["#ec4899", "#38bdf8", "#facc15"];

    const bannerLabel =
      eventId === "santa_cruz_24sep"
        ? "ALISTANDO 24 SEP CAMBA!"
        : eventId === "patria_bo_6ago"
          ? "ALISTANDO 6 DE AGOSTO!"
          : eventId === "navidad"
            ? "ARMANDO NAVIDAD!"
            : eventId === "halloween"
              ? "ARMANDO HALLOWEEN!"
              : eventId === "carnaval_bo"
                ? "PREPARANDO CARNAVAL!"
                : eventId === "ano_nuevo_andino"
                  ? "ALISTANDO INTI RAYMI!"
                  : eventId === "ano_nuevo"
                    ? "PREPARANDO ANO NUEVO!"
                    : "DECORANDO LA OFI!";

    // 1. Open overflowing cardboard decoration boxes across Reception, Hallway & Break Room
    drawCardboardDecoBox(ctx, 2 * 16 + 10, 15 * 16 + 4, previewPalette);
    drawCardboardDecoBox(ctx, 4 * 16 + 4, 15 * 16 + 8, previewPalette);
    drawCardboardDecoBox(ctx, 13 * 16 + 2, 9 * 16 + 4, previewPalette);
    drawCardboardDecoBox(ctx, 27 * 16 + 4, 7 * 16 + 2, previewPalette);

    // 2. Two wooden step-ladders propped against Conference & Break Room partitions!
    drawStepLadder(ctx, 11 * 16 + 2, 9 * 16 - 4);
    drawStepLadder(ctx, 28 * 16 + 6, 9 * 16 - 4);

    // 3. Bold drooping garlands (~75% hung across Gerencia, Juntas, Cafetería, Recepción & Rincón Creativo)
    drawBuntingLine(ctx, 1 * 16 + 2, 9 * 16 + 1, 14, 8, previewPalette, 3);
    drawBuntingLine(ctx, 14 * 16 + 2, 8 * 16 + 1, 14, 8, previewPalette, 5);
    drawBuntingLine(ctx, 29 * 16 + 2, 9 * 16 + 2, 12, 8, previewPalette, 4);
    drawBuntingLine(ctx, 5 * 16, 14 * 16 + 3, 8, 8, previewPalette, 2);
    drawBuntingLine(ctx, 2 * 16, 18 * 16 + 6, 10, 8, previewPalette, 3);

    // Swaying loose unpinned streamer tails + blinking test lights!
    const sway = Math.round(Math.sin(animTime * 4.2) * 3);
    const swayB = Math.round(Math.cos(animTime * 3.8) * 2);
    pxRect(ctx, 14 * 16 + 114, 8 * 16 + 2, 2, 10, previewPalette[0]);
    pxRect(ctx, 14 * 16 + 114 + sway, 8 * 16 + 12, 3, 9, previewPalette[1]);
    pxRect(ctx, 2 * 16 + 82, 18 * 16 + 6, 2, 8, previewPalette[2]);
    pxRect(ctx, 2 * 16 + 82 + swayB, 18 * 16 + 14, 3, 6, previewPalette[0]);

    // 4. Event-specific centerpiece already unpacked in Reception & Conference Table!
    if (eventId === "navidad") {
      drawGrandChristmasTree(ctx, 1 * 16 + 10, 15 * 16 + 2, animTime);
      drawConferenceTableRunner(ctx, "#b91c1c", "#facc15");
      // Two Santa stockings already pinned on the kitchen counter
      for (let i = 0; i < 2; i++) {
        const sx = 30 * 16 + 12 + i * 22;
        const sy = 3 * 16 + 10;
        pxRect(ctx, sx, sy, 5, 2, "#f8fafc");
        pxRect(ctx, sx + 1, sy + 2, 4, 5, "#dc2626");
        pxRect(ctx, sx + 1, sy + 6, 6, 3, "#dc2626");
      }
    } else if (eventId === "santa_cruz_24sep") {
      drawPottedTajiboTree(ctx, 1 * 16 + 10, 15 * 16 + 2, animTime);
      drawSombreroSao(ctx, 5 * 16 + 6, 13 * 16 + 8);
      drawStandingFlag(ctx, 1 * 16 + 9, 17 * 16 + 4, ["#16a34a", "#ffffff", "#16a34a"], animTime, 28);
      drawBalloonCluster(ctx, 4 * 16 + 12, 16 * 16 + 10, previewPalette, animTime, 0);
      drawConferenceTableRunner(ctx, "#16a34a", "#ffffff");
    } else if (eventId === "patria_bo_6ago") {
      drawStandingFlag(ctx, 1 * 16 + 10, 17 * 16 + 4, ["#dc2626", "#facc15", "#16a34a"], animTime, 30);
      drawBalloonCluster(ctx, 3 * 16 + 12, 16 * 16 + 10, previewPalette, animTime, 0.5);
      drawConferenceTableRunner(ctx, "#dc2626", "#facc15");
    } else if (eventId === "halloween") {
      drawJackOLantern(ctx, 1 * 16 + 6, 15 * 16 + 10, animTime, true);
      drawJackOLantern(ctx, 17 * 16 + 8, 5 * 16 + 6, animTime + 1.1, false);
      drawJackOLantern(ctx, 32 * 16 + 2, 6 * 16 + 1, animTime + 2.0, false);
      drawSpiderWeb(ctx, "tl", 14, 8, animTime);
      drawConferenceTableRunner(ctx, "#3b0764", "#f97316");
    } else if (eventId === "ano_nuevo_andino") {
      drawWiphalaGrid(ctx, 1 * 16 + 8, 15 * 16 + 6, 4);
      drawConferenceTableRunner(ctx, "#d97706", "#facc15");
    } else {
      drawBalloonCluster(ctx, 2 * 16 + 8, 16 * 16 + 10, previewPalette, animTime, 0);
      drawBalloonCluster(ctx, 38 * 16, 6 * 16 + 10, previewPalette, animTime, 1.9);
      drawConferenceTableRunner(ctx, previewPalette[0], previewPalette[1]);
    }

    // 5. Wall banner actively being hung on Break Room wall with blinking golden pins
    drawWallBanner(
      ctx,
      29 * 16 + 4,
      10,
      148,
      21,
      "#1e293b",
      "#f59e0b",
      previewPalette[0],
      bannerLabel,
      "#fef08a",
    );
    if (twinkle % 2 === 0) {
      pxRect(ctx, 29 * 16 + 2, 9, 3, 3, "#fef08a");
      pxRect(ctx, 29 * 16 + 151, 9, 3, 3, "#fef08a");
    }
    return;
  }

  // phase === "decorated"
  if (eventId === "santa_cruz_24sep") {
    // 🌴 ESTILO CAMBA — 24 DE SEPTIEMBRE SANTA CRUZ!
    const camba = ["#16a34a", "#ffffff", "#16a34a", "#ec4899"];
    const cambaFlag: [string, string, string] = ["#16a34a", "#ffffff", "#16a34a"];

    // 1. Bold Verde-Blanco-Verde bunting across ALL glass partitions, Reception desk & studio rails!
    drawBuntingLine(ctx, 1 * 16 + 2, 9 * 16 + 1, 14, 8, camba, 3);
    drawBuntingLine(ctx, 14 * 16 + 2, 8 * 16 + 1, 18, 8, camba, 4);
    drawBuntingLine(ctx, 28 * 16 + 2, 9 * 16 + 1, 21, 8, camba, 4);
    drawBuntingLine(ctx, 5 * 16, 14 * 16 + 3, 8, 8, ["#16a34a", "#ffffff", "#16a34a"], 2);
    drawBuntingLine(ctx, 2 * 16, 18 * 16 + 6, 14, 8, camba, 3);
    drawBuntingLine(ctx, 26 * 16 + 2, 18 * 16 + 4, 24, 8, camba, 3);

    // 2. Big Festive Wall Banner above Break Room + Cruceño Shield Plaque on Conference Wall
    drawWallBanner(
      ctx,
      29 * 16 + 8,
      10,
      142,
      21,
      "#15803d",
      "#052e16",
      "#ffffff",
      "VIVA SANTA CRUZ!",
      "#ffffff",
    );
    // Conference back wall Cruceño vertical tapestry (x=19*16+12..22*16+4)
    pxRect(ctx, 20 * 16 + 2, 10, 34, 22, "#052e16");
    pxRect(ctx, 20 * 16 + 4, 12, 30, 6, "#16a34a");
    pxRect(ctx, 20 * 16 + 4, 18, 30, 6, "#ffffff");
    pxRect(ctx, 20 * 16 + 4, 24, 30, 6, "#16a34a");
    drawTajiboCluster(ctx, 20 * 16 + 15, 18);

    // 3. Standing waving Cruceño flags in Reception corner & Gerencia!
    drawStandingFlag(ctx, 1 * 16 + 9, 17 * 16 + 4, cambaFlag, animTime, 30);
    drawStandingFlag(ctx, 8 * 16 + 10, 4 * 16 + 8, cambaFlag, animTime, 24);

    // 4. Lush Potted Blooming Pink Tajibo Tree in Reception corner + Blooms on every office plant!
    drawPottedTajiboTree(ctx, 2 * 16 + 10, 15 * 16 + 2, animTime);
    drawTajiboCluster(ctx, 9 * 16 + 3, 3 * 16 - 1);
    drawTajiboCluster(ctx, 1 * 16 + 3, 11 * 16 - 1);
    drawTajiboCluster(ctx, 25 * 16 + 3, 11 * 16 - 1);
    drawTajiboCluster(ctx, 13 * 16 + 3, 22 * 16 - 1);
    drawTajiboCluster(ctx, 24 * 16 + 3, 22 * 16 - 1);

    // 5. Iconic Sombrero de Saó on Reception counter + Mini Saó on Michael's executive desk!
    drawSombreroSao(ctx, 5 * 16 + 6, 13 * 16 + 8);
    drawSombreroSao(ctx, 4 * 16 + 4, 5 * 16 - 1);

    // 6. Conference Table Verde-Blanco-Verde runner + Tajibo floral centerpiece!
    drawConferenceTableRunner(ctx, "#16a34a", "#ffffff");
    drawTajiboCluster(ctx, 17 * 16 + 10, 5 * 16 + 10);
    drawTajiboCluster(ctx, 18 * 16 + 6, 5 * 16 + 10);

    // 7. Bobbing Camba Balloon Clusters (Reception & Break Room)
    drawBalloonCluster(ctx, 4 * 16 + 12, 16 * 16 + 10, ["#16a34a", "#ffffff", "#ec4899"], animTime, 0);
    drawBalloonCluster(ctx, 38 * 16, 6 * 16 + 10, ["#16a34a", "#ffffff", "#22c55e"], animTime, 2.1);

    // 8. Break Room Horneao / Cuñapé & Coffee Feast on both round tables!
    pxRect(ctx, 32 * 16 + 2, 6 * 16 + 3, 12, 8, "#fef3c7");
    pxRect(ctx, 32 * 16 + 4, 6 * 16 + 5, 3, 3, "#d97706"); // Cuñapé
    pxRect(ctx, 32 * 16 + 9, 6 * 16 + 5, 3, 3, "#b45309"); // Sonso/Empanada
    pxRect(ctx, 36 * 16 + 2, 6 * 16 + 3, 12, 8, "#dcfce7");
    pxRect(ctx, 36 * 16 + 4, 6 * 16 + 4, 4, 5, "#451a03"); // Café camba
    pxRect(ctx, 36 * 16 + 9, 6 * 16 + 5, 3, 3, "#f59e0b");

    // 9. Gently drifting pink Tajibo petals across the office!
    for (let i = 0; i < 14; i++) {
      const px = ((i * 47 + Math.floor(animTime * 11 + i * 9)) % (WORLD_W - 40)) + 20;
      const py = ((i * 29 + Math.floor(animTime * 7 + Math.sin(animTime + i) * 6)) % (WORLD_H - 60)) + 36;
      pxRect(ctx, px, py, 2, 2, i % 2 === 0 ? "#f472b6" : "#fbcfe8");
    }
  } else if (eventId === "patria_bo_6ago") {
    // 🇧🇴 6 DE AGOSTO — FIESTAS PATRIAS BOLIVIA!
    const tricolor = ["#dc2626", "#facc15", "#16a34a"];
    const boFlag: [string, string, string] = ["#dc2626", "#facc15", "#16a34a"];

    // Bold Tricolor bunting everywhere
    drawBuntingLine(ctx, 1 * 16 + 2, 9 * 16 + 1, 14, 8, tricolor, 3);
    drawBuntingLine(ctx, 14 * 16 + 2, 8 * 16 + 1, 18, 8, tricolor, 4);
    drawBuntingLine(ctx, 28 * 16 + 2, 9 * 16 + 1, 21, 8, tricolor, 4);
    drawBuntingLine(ctx, 5 * 16, 14 * 16 + 3, 8, 8, tricolor, 2);
    drawBuntingLine(ctx, 2 * 16, 18 * 16 + 6, 14, 8, tricolor, 3);
    drawBuntingLine(ctx, 26 * 16 + 2, 18 * 16 + 4, 24, 8, tricolor, 3);

    // Big Festive Wall Banner + Tricolor Escarapela Rosette on Conference wall
    drawWallBanner(
      ctx,
      29 * 16 + 8,
      10,
      142,
      21,
      "#991b1b",
      "#450a0a",
      "#facc15",
      "VIVA BOLIVIA 6 AGO!",
      "#fef08a",
    );
    // Big pixel Escarapela rosette (x=20*16+16, y=21)
    const ex = 21 * 16;
    const ey = 21;
    pxRect(ctx, ex - 9, ey - 9, 18, 18, "#dc2626");
    pxRect(ctx, ex - 6, ey - 6, 12, 12, "#facc15");
    pxRect(ctx, ex - 3, ey - 3, 6, 6, "#16a34a");
    pxRect(ctx, ex - 4, ey + 9, 3, 6, "#dc2626");
    pxRect(ctx, ex + 1, ey + 9, 3, 6, "#16a34a");

    // Tall waving standing Bolivian flags (Reception, Gerencia & Odoo corner)
    drawStandingFlag(ctx, 1 * 16 + 10, 17 * 16 + 4, boFlag, animTime, 32);
    drawStandingFlag(ctx, 8 * 16 + 10, 4 * 16 + 8, boFlag, animTime, 24);
    drawStandingFlag(ctx, 37 * 16 + 12, 16 * 16 + 8, boFlag, animTime, 26);

    // Conference table Tricolor runner + mini flag centerpiece
    drawConferenceTableRunner(ctx, "#dc2626", "#facc15");
    pxRect(ctx, 17 * 16 + 8, 5 * 16 + 12, 32, 3, "#16a34a");

    // Tricolor Balloon Clusters
    drawBalloonCluster(ctx, 3 * 16 + 12, 16 * 16 + 10, tricolor, animTime, 0.5);
    drawBalloonCluster(ctx, 38 * 16, 6 * 16 + 10, tricolor, animTime, 1.8);
    drawBalloonCluster(ctx, 12 * 16 + 6, 19 * 16 + 10, tricolor, animTime, 3.1);

    // Salteñas & Mocochinchi spread in Break Room
    pxRect(ctx, 32 * 16 + 2, 6 * 16 + 3, 12, 8, "#fef9c3");
    pxRect(ctx, 32 * 16 + 4, 6 * 16 + 5, 4, 3, "#d97706");
    pxRect(ctx, 32 * 16 + 9, 6 * 16 + 5, 3, 3, "#b45309");
    pxRect(ctx, 36 * 16 + 3, 6 * 16 + 3, 10, 8, "#fee2e2");
    pxRect(ctx, 36 * 16 + 5, 6 * 16 + 4, 3, 5, "#92400e");
    pxRect(ctx, 36 * 16 + 9, 6 * 16 + 4, 3, 5, "#92400e");
  } else if (eventId === "carnaval_bo") {
    // 🎭 CARNAVAL CRUCEÑO — Explosión de color, globos y serpentinas!
    const streamers = ["#ec4899", "#facc15", "#38bdf8", "#22c55e", "#fb923c", "#a855f7"];

    drawBuntingLine(ctx, 1 * 16 + 2, 9 * 16 + 1, 16, 7, streamers, 4);
    drawBuntingLine(ctx, 14 * 16 + 2, 8 * 16 + 1, 20, 7, streamers, 5);
    drawBuntingLine(ctx, 28 * 16 + 2, 9 * 16 + 1, 24, 7, streamers, 5);
    drawBuntingLine(ctx, 5 * 16, 14 * 16 + 3, 9, 7, streamers, 3);
    drawBuntingLine(ctx, 2 * 16, 18 * 16 + 6, 16, 7, streamers, 4);
    drawBuntingLine(ctx, 26 * 16 + 2, 18 * 16 + 4, 28, 7, streamers, 4);

    drawWallBanner(
      ctx,
      29 * 16 + 8,
      10,
      142,
      21,
      "#7e22ce",
      "#ec4899",
      "#facc15",
      "CARNAVAL CRUCENO!",
      "#fef08a",
    );

    // Colorful Carnival Mask emblem on Conference back wall!
    const mx = 21 * 16;
    const my = 20;
    pxRect(ctx, mx - 13, my - 5, 26, 10, "#ec4899");
    pxRect(ctx, mx - 11, my - 4, 22, 8, "#facc15");
    pxRect(ctx, mx - 9, my - 2, 6, 4, "#0f172a"); // Left eye
    pxRect(ctx, mx + 3, my - 2, 6, 4, "#0f172a"); // Right eye
    pxRect(ctx, mx - 2, my - 8, 4, 4, "#38bdf8"); // Plume
    pxRect(ctx, mx - 7, my - 7, 3, 3, "#22c55e");
    pxRect(ctx, mx + 4, my - 7, 3, 3, "#a855f7");

    // 4 vibrant bobbing balloon clusters around the entire office!
    drawBalloonCluster(ctx, 2 * 16 + 8, 16 * 16 + 10, ["#ec4899", "#facc15", "#38bdf8"], animTime, 0);
    drawBalloonCluster(ctx, 4 * 16 + 6, 16 * 16 + 14, ["#22c55e", "#a855f7", "#fb923c"], animTime, 1.5);
    drawBalloonCluster(ctx, 38 * 16, 6 * 16 + 10, ["#38bdf8", "#ec4899", "#facc15"], animTime, 2.7);
    drawBalloonCluster(ctx, 25 * 16 + 8, 16 * 16 + 10, ["#fb923c", "#22c55e", "#ec4899"], animTime, 4.1);

    // Conference table festive runner & carnival snacks
    drawConferenceTableRunner(ctx, "#ec4899", "#facc15");
    pxRect(ctx, 17 * 16 + 12, 5 * 16 + 10, 14, 6, "#38bdf8");
    pxRect(ctx, 17 * 16 + 15, 5 * 16 + 11, 8, 4, "#fef08a");

    // Lively animated falling multicolor confetti across the entire office!
    for (let i = 0; i < 34; i++) {
      const cx = 20 + ((i * 37 + Math.round(Math.sin(animTime * 2 + i) * 8)) % (WORLD_W - 40));
      const cy = 36 + ((i * 23 + Math.floor(animTime * (16 + (i % 4) * 5))) % (WORLD_H - 56));
      pxRect(ctx, cx, cy, i % 3 === 0 ? 3 : 2, 2, streamers[i % streamers.length]);
    }
  } else if (eventId === "ano_nuevo_andino") {
    // ☀️ AÑO NUEVO ANDINO AMAZÓNICO CHAQUEÑO — Wiphala & Inti Sun!
    const wiphala = ["#ffffff", "#facc15", "#fb923c", "#dc2626", "#9333ea", "#2563eb", "#16a34a"];

    // Bold Wiphala bunting strips along ALL partitions & rails!
    for (const bar of [
      { sx: 1 * 16 + 2, y: 9 * 16 + 1, cols: 16 },
      { sx: 14 * 16 + 2, y: 8 * 16 + 1, cols: 21 },
      { sx: 28 * 16 + 2, y: 9 * 16 + 1, cols: 24 },
      { sx: 2 * 16, y: 18 * 16 + 6, cols: 16 },
    ]) {
      for (let row = 0; row < 2; row++) {
        for (let col = 0; col < bar.cols; col++) {
          pxRect(ctx, bar.sx + col * 7, bar.y + row * 4, 7, 4, wiphala[(col + row) % 7]);
        }
      }
    }

    // Wall Banner on Break Room wall
    drawWallBanner(
      ctx,
      29 * 16 + 8,
      10,
      142,
      21,
      "#7c2d12",
      "#facc15",
      "#fb923c",
      "INTI RAYMI 21 JUN",
      "#fef08a",
    );

    // Big Wiphala tapestries in Reception corner & Gerencia left wall!
    drawWiphalaGrid(ctx, 1 * 16 + 8, 15 * 16 + 6, 4);
    drawWiphalaGrid(ctx, 1 * 16 + 6, 11, 3);

    // Radiant Animated Golden Inti Sun on Conference back wall!
    const sx = 21 * 16;
    const sy = 21;
    const pulse = twinkle % 2 === 0 ? 1 : 0;
    ctx.save();
    const sunGrad = ctx.createRadialGradient(sx, sy, 3, sx, sy, 24);
    sunGrad.addColorStop(0, "rgba(250, 204, 21, 0.45)");
    sunGrad.addColorStop(1, "rgba(251, 146, 60, 0)");
    ctx.fillStyle = sunGrad;
    ctx.fillRect(sx - 24, sy - 24, 48, 48);
    ctx.restore();
    // Sunbeams
    pxRect(ctx, sx - 12 - pulse, sy - 1, 24 + pulse * 2, 2, "#fb923c");
    pxRect(ctx, sx - 1, sy - 11 - pulse, 2, 22 + pulse * 2, "#fb923c");
    pxRect(ctx, sx - 9, sy - 9, 18, 18, "#d97706");
    pxRect(ctx, sx - 7, sy - 7, 14, 14, "#facc15");
    pxRect(ctx, sx - 4, sy - 4, 8, 8, pulse ? "#fef08a" : "#fde047");
    // Sun eyes/smile
    pxRect(ctx, sx - 2, sy - 1, 1, 1, "#92400e");
    pxRect(ctx, sx + 1, sy - 1, 1, 1, "#92400e");
    pxRect(ctx, sx - 2, sy + 2, 4, 1, "#92400e");

    // Conference table Wiphala runner + warm ceremonial brazier glow!
    for (let col = 0; col < 10; col++) {
      pxRect(ctx, 15 * 16 + 10 + col * 8, 5 * 16 + 8, 8, 5, wiphala[col % 7]);
      pxRect(ctx, 15 * 16 + 10 + col * 8, 5 * 16 + 13, 8, 5, wiphala[(col + 1) % 7]);
    }
    pxRect(ctx, 17 * 16 + 13, 5 * 16 + 10, 8, 6, "#78350f");
    pxRect(ctx, 17 * 16 + 15, 5 * 16 + 8 - pulse, 4, 4, "#fb923c");
    pxRect(ctx, 17 * 16 + 16, 5 * 16 + 9 - pulse, 2, 2, "#fef08a");
  } else if (eventId === "dia_trabajo") {
    // 🛠️ 1 DE MAYO — DÍA DEL TRABAJO!
    const workPalette = ["#2563eb", "#facc15", "#ffffff", "#1d4ed8"];

    drawBuntingLine(ctx, 1 * 16 + 2, 9 * 16 + 1, 14, 8, workPalette, 3);
    drawBuntingLine(ctx, 14 * 16 + 2, 8 * 16 + 1, 18, 8, workPalette, 4);
    drawBuntingLine(ctx, 28 * 16 + 2, 9 * 16 + 1, 21, 8, workPalette, 4);
    drawBuntingLine(ctx, 5 * 16, 14 * 16 + 3, 8, 8, workPalette, 2);

    drawWallBanner(
      ctx,
      29 * 16 + 8,
      10,
      142,
      21,
      "#1e3a8a",
      "#facc15",
      "#38bdf8",
      "FELIZ DIA TRABAJO!",
      "#fef08a",
    );

    drawBalloonCluster(ctx, 2 * 16 + 10, 16 * 16 + 10, ["#2563eb", "#facc15", "#38bdf8"], animTime, 0);
    drawBalloonCluster(ctx, 38 * 16, 6 * 16 + 10, ["#facc15", "#2563eb", "#ffffff"], animTime, 1.9);

    drawConferenceTableRunner(ctx, "#1d4ed8", "#facc15");

    // Generous Salteñas, Coffee Thermos & Pastries Banquet in Break Room!
    pxRect(ctx, 32 * 16 + 1, 6 * 16 + 2, 14, 10, "#f8fafc");
    pxRect(ctx, 32 * 16 + 2, 6 * 16 - 1, 5, 7, "#2563eb"); // Thermos
    pxRect(ctx, 32 * 16 + 3, 6 * 16 - 2, 3, 2, "#facc15");
    pxRect(ctx, 32 * 16 + 9, 6 * 16 + 4, 4, 3, "#f59e0b"); // Salteña
    pxRect(ctx, 32 * 16 + 8, 6 * 16 + 8, 4, 3, "#d97706");
    pxRect(ctx, 36 * 16 + 1, 6 * 16 + 2, 14, 10, "#fef3c7");
    pxRect(ctx, 36 * 16 + 3, 6 * 16 + 4, 10, 6, "#b45309"); // Cake/cake tray
    pxRect(ctx, 36 * 16 + 4, 6 * 16 + 5, 8, 3, "#fde68a");
  } else if (eventId === "halloween") {
    // 🎃 HALLOWEEN — Calabazas brillantes, telarañas, murciélagos y ambiente spooky!
    const spooky = ["#f97316", "#7e22ce", "#1e1b4b", "#facc15"];

    // Purple & orange bunting across ALL partitions & rails
    drawBuntingLine(ctx, 1 * 16 + 2, 9 * 16 + 1, 14, 8, spooky, 4);
    drawBuntingLine(ctx, 14 * 16 + 2, 8 * 16 + 1, 18, 8, spooky, 5);
    drawBuntingLine(ctx, 28 * 16 + 2, 9 * 16 + 1, 21, 8, spooky, 5);
    drawBuntingLine(ctx, 5 * 16, 14 * 16 + 3, 8, 8, ["#f97316", "#7e22ce"], 3);
    drawBuntingLine(ctx, 2 * 16, 18 * 16 + 6, 14, 8, spooky, 3);

    // Spooky Wall Banner
    drawWallBanner(
      ctx,
      29 * 16 + 8,
      10,
      142,
      21,
      "#2e1065",
      "#f97316",
      "#9333ea",
      "HAPPY HALLOWEEN!",
      "#fdba74",
    );

    // Big corner spiderwebs with dangling animated spiders!
    drawSpiderWeb(ctx, "tl", 14, 8, animTime);
    drawSpiderWeb(ctx, "tr", WORLD_W - 15, 8, animTime);
    drawSpiderWeb(ctx, "tl", 10 * 16 + 14, 8, animTime + 1.2);

    // Subtle spooky violet tint over walls/floor
    pxRect(ctx, 0, 0, WORLD_W, WORLD_H, "rgba(88, 28, 135, 0.06)");

    // 5 Glowing Carved Jack-o'-Lanterns across the whole office!
    // Big Pumpkin Patch in Reception corner
    drawJackOLantern(ctx, 1 * 16 + 6, 15 * 16 + 10, animTime, true);
    drawJackOLantern(ctx, 2 * 16 + 12, 16 * 16 + 4, animTime + 0.7, false);
    // Conference Table centerpiece pumpkin + dark purple runner
    drawConferenceTableRunner(ctx, "#3b0764", "#f97316");
    drawJackOLantern(ctx, 17 * 16 + 8, 5 * 16 + 6, animTime + 1.4, true);
    // Cisco Bullpen & Break Room pumpkins
    drawJackOLantern(ctx, 21 * 16 + 4, 12 * 16 + 2, animTime + 2.1, false);
    drawJackOLantern(ctx, 32 * 16 + 2, 6 * 16 + 1, animTime + 2.8, false);

    // Orange & purple balloons in Reception & Break Room
    drawBalloonCluster(ctx, 4 * 16 + 10, 16 * 16 + 8, ["#f97316", "#7e22ce", "#0f172a"], animTime, 0.4);

    // 3 Tiny flapping pixel bats gliding across the upper rooms!
    for (let i = 0; i < 3; i++) {
      const bx = 40 + ((Math.floor(animTime * (18 + i * 5)) + i * 190) % (WORLD_W - 80));
      const by = 44 + i * 18 + Math.round(Math.sin(animTime * 4 + i * 2) * 5);
      const wingUp = Math.floor(animTime * 8 + i) % 2 === 0;
      pxRect(ctx, bx, by, 3, 2, "#0f172a"); // Body
      pxRect(ctx, bx - 3, by + (wingUp ? -2 : 1), 3, 2, "#1e1b4b");
      pxRect(ctx, bx + 3, by + (wingUp ? -2 : 1), 3, 2, "#1e1b4b");
      pxRect(ctx, bx + 1, by, 1, 1, "#f97316");
    }
  } else if (eventId === "navidad") {
    // 🎄 NAVIDAD — Árbol gigante con regalos, guirnaldas con luces brillantes, coronas y nieve!
    const lights = ["#ef4444", "#facc15", "#38bdf8", "#f472b6", "#4ade80"];

    // 1. Thick Pine & Holly Garlands with glowing multicolored fairy lights across EVERY partition & rail!
    for (const seg of [
      { sx: 1 * 16 + 2, y: 9 * 16, w: 7 * 16 - 4 },
      { sx: 14 * 16 + 2, y: 8 * 16, w: 9 * 16 - 4 },
      { sx: 28 * 16 + 2, y: 9 * 16, w: 11 * 16 - 4 },
      { sx: 5 * 16, y: 14 * 16 + 2, w: 4 * 16 },
      { sx: 2 * 16, y: 18 * 16 + 5, w: 7 * 16 },
      { sx: 26 * 16 + 2, y: 18 * 16 + 3, w: 12 * 16 },
    ]) {
      // Thick dark & bright pine garland with slight scalloped swag
      for (let gx = seg.sx; gx < seg.sx + seg.w; gx += 4) {
        const sag = Math.round(Math.abs(Math.sin((gx - seg.sx) * 0.12)) * 2);
        pxRect(ctx, gx, seg.y + sag, 5, 5, "#14532d");
        pxRect(ctx, gx + 1, seg.y + sag + 1, 3, 3, "#16a34a");
      }
      // Twinkling glowing fairy bulbs!
      for (let lx = seg.sx + 3; lx < seg.sx + seg.w - 4; lx += 9) {
        const idx = Math.floor(lx / 9);
        const sag = Math.round(Math.abs(Math.sin((lx - seg.sx) * 0.12)) * 2);
        const lit = (twinkle + idx) % 2 === 0;
        const c = lights[idx % lights.length];
        if (lit) {
          pxRect(ctx, lx - 1, seg.y + sag + 1, 4, 4, "rgba(255, 255, 255, 0.25)");
        }
        pxRect(ctx, lx, seg.y + sag + 2, 2, 2, lit ? c : "#166534");
      }
    }

    // 2. Festive Christmas Banner on Break Room Wall + Wreaths on Gerencia & Conference Walls!
    drawWallBanner(
      ctx,
      29 * 16 + 8,
      10,
      142,
      21,
      "#991b1b",
      "#15803d",
      "#facc15",
      "FELIZ NAVIDAD!",
      "#fef08a",
    );
    drawWreath(ctx, 21 * 16, 21, animTime);
    drawWreath(ctx, 2 * 16 - 2, 21, animTime + 1.1);

    // 3. Red Santa Stockings hanging on the Kitchen Counter front!
    for (let i = 0; i < 4; i++) {
      const sx = 30 * 16 + 10 + i * 20;
      const sy = 3 * 16 + 10;
      pxRect(ctx, sx, sy, 5, 2, "#f8fafc"); // White cuff
      pxRect(ctx, sx + 1, sy + 2, 4, 5, "#dc2626");
      pxRect(ctx, sx + 1, sy + 6, 6, 3, "#dc2626"); // Foot
      pxRect(ctx, sx + 5, sy + 6, 2, 3, "#f8fafc"); // Toe
    }

    // 4. GRAND 28x40px Pixel Christmas Tree + Wrapped Gifts in Reception Corner!
    drawGrandChristmasTree(ctx, 1 * 16 + 10, 15 * 16 + 2, animTime);

    // 5. Conference Table Red & Gold Runner + Mini Tabletop Christmas Tree!
    drawConferenceTableRunner(ctx, "#b91c1c", "#facc15");
    const mtx = 17 * 16 + 12;
    const mty = 5 * 16 + 5;
    pxRect(ctx, mtx + 4, mty + 11, 2, 3, "#78350f");
    pxRect(ctx, mtx, mty + 7, 10, 4, "#15803d");
    pxRect(ctx, mtx + 1, mty + 3, 8, 4, "#16a34a");
    pxRect(ctx, mtx + 3, mty, 4, 3, "#22c55e");
    pxRect(ctx, mtx + 4, mty - 2, 2, 2, "#facc15");
    pxRect(ctx, mtx + 2, mty + 8, 2, 2, twinkle % 2 === 0 ? "#ef4444" : "#facc15");
    pxRect(ctx, mtx + 6, mty + 5, 2, 2, twinkle % 2 === 1 ? "#38bdf8" : "#facc15");

    // 6. Break Room Panetón & Hot Cocoa on Round Tables!
    pxRect(ctx, 32 * 16 + 3, 6 * 16 + 2, 10, 10, "#92400e"); // Panetón
    pxRect(ctx, 32 * 16 + 4, 6 * 16 + 1, 8, 4, "#d97706");
    pxRect(ctx, 32 * 16 + 5, 6 * 16 + 2, 2, 1, "#ef4444"); // Candied fruit
    pxRect(ctx, 32 * 16 + 9, 6 * 16 + 3, 2, 1, "#22c55e");
    pxRect(ctx, 36 * 16 + 3, 6 * 16 + 4, 5, 6, "#dc2626"); // Hot cocoa mug
    pxRect(ctx, 36 * 16 + 4, 6 * 16 + 5, 3, 2, "#451a03");
    pxRect(ctx, 36 * 16 + 9, 6 * 16 + 5, 5, 5, "#fde68a"); // Cookies

    // 7. Gentle falling pixel snowflakes / festive sparkles!
    for (let i = 0; i < 18; i++) {
      const fx = 18 + ((i * 39 + Math.round(Math.sin(animTime * 1.5 + i) * 7)) % (WORLD_W - 36));
      const fy = 36 + ((i * 27 + Math.floor(animTime * (9 + (i % 3) * 3))) % (WORLD_H - 54));
      pxRect(ctx, fx, fy, 2, 2, i % 4 === 0 ? "#fef08a" : "rgba(255, 255, 255, 0.78)");
    }
  } else if (eventId === "ano_nuevo") {
    // 🎆 AÑO NUEVO — Dorado y plateado, globos festivos, brindis y fuegos artificiales pixelados!
    const goldSilver = ["#facc15", "#f8fafc", "#fde047", "#38bdf8"];

    drawBuntingLine(ctx, 1 * 16 + 2, 9 * 16 + 1, 14, 8, goldSilver, 4);
    drawBuntingLine(ctx, 14 * 16 + 2, 8 * 16 + 1, 18, 8, goldSilver, 4);
    drawBuntingLine(ctx, 28 * 16 + 2, 9 * 16 + 1, 21, 8, goldSilver, 4);
    drawBuntingLine(ctx, 5 * 16, 14 * 16 + 3, 8, 8, goldSilver, 2);
    drawBuntingLine(ctx, 2 * 16, 18 * 16 + 6, 14, 8, goldSilver, 3);
    drawBuntingLine(ctx, 26 * 16 + 2, 18 * 16 + 4, 24, 8, goldSilver, 3);

    drawWallBanner(
      ctx,
      29 * 16 + 8,
      10,
      142,
      21,
      "#0f172a",
      "#facc15",
      "#e2e8f0",
      "FELIZ ANO NUEVO!",
      "#fef08a",
    );

    // Metallic Gold & Silver Balloon Clusters!
    drawBalloonCluster(ctx, 2 * 16 + 8, 16 * 16 + 10, ["#facc15", "#e2e8f0", "#38bdf8"], animTime, 0);
    drawBalloonCluster(ctx, 4 * 16 + 8, 16 * 16 + 12, ["#fde047", "#f8fafc", "#facc15"], animTime, 1.8);
    drawBalloonCluster(ctx, 38 * 16, 6 * 16 + 10, ["#facc15", "#f8fafc", "#38bdf8"], animTime, 2.9);

    // Conference Table Midnight Gold Runner + Sparkling Toast Glasses
    drawConferenceTableRunner(ctx, "#0f172a", "#facc15");
    for (const gx of [16 * 16 + 14, 17 * 16 + 14, 18 * 16 + 14]) {
      pxRect(ctx, gx, 5 * 16 + 9, 4, 5, "#fef08a");
      pxRect(ctx, gx + 1, 5 * 16 + 14, 2, 3, "#cbd5e1");
      pxRect(ctx, gx, 5 * 16 + 17, 4, 1, "#cbd5e1");
    }

    // Animated Pixel Starburst Fireworks on Conference Back Wall & Upper Office!
    const bursts = [
      { cx: 21 * 16, cy: 20, phaseOffset: 0, color: "#facc15" },
      { cx: 6 * 16 + 6, cy: 22, phaseOffset: 1.4, color: "#38bdf8" },
      { cx: 29 * 16 - 8, cy: 22, phaseOffset: 2.5, color: "#f472b6" },
    ];
    for (const b of bursts) {
      const cycle = (animTime * 1.4 + b.phaseOffset) % 2.2;
      if (cycle < 1.3) {
        const radius = Math.floor(cycle * 9) + 2;
        const sparks = [
          [0, -radius],
          [0, radius],
          [-radius, 0],
          [radius, 0],
          [-Math.round(radius * 0.7), -Math.round(radius * 0.7)],
          [Math.round(radius * 0.7), -Math.round(radius * 0.7)],
          [-Math.round(radius * 0.7), Math.round(radius * 0.7)],
          [Math.round(radius * 0.7), Math.round(radius * 0.7)],
        ];
        for (const [dx, dy] of sparks) {
          pxRect(ctx, b.cx + dx, b.cy + dy, 2, 2, cycle < 0.7 ? "#ffffff" : b.color);
        }
      }
    }

    // Shimmering gold & silver confetti drifting across the office
    for (let i = 0; i < 24; i++) {
      const sx = 20 + ((i * 41 + Math.round(Math.sin(animTime * 1.8 + i) * 6)) % (WORLD_W - 40));
      const sy = 38 + ((i * 29 + Math.floor(animTime * (12 + (i % 3) * 4))) % (WORLD_H - 56));
      if ((twinkle + i) % 4 !== 0) {
        pxRect(ctx, sx, sy, 2, 2, goldSilver[i % goldSilver.length]);
      }
    }
  }
}

export interface WingDynamicPropsOptions {
  odooFolders: number;
  odooStampActive: boolean;
  creativeArtworkIndex: number;
  ciscoAlertActive: boolean;
  bloomedPlants: Record<string, number>;
  jelloDeskId: string | null;
  dailyDeskTasks?: Record<string, number>;
  animTime: number;
}

/**
 * Draws dynamic wing-specific props: Odoo folder stacks & OK stamp, Pam's easel artwork variations,
 * Cisco rack alert border, bloomed flowers on watered plants, rare Jello stapler prank, and daily desk life (#26).
 */
export function drawWingDynamicProps(
  ctx: CanvasRenderingContext2D,
  opts: WingDynamicPropsOptions,
): void {
  // 1. Odoo folder stack (1..4 crisp manila/teal folder slices on QA desk corner)
  const folders = Math.max(0, Math.min(4, Math.floor(opts.odooFolders)));
  for (let i = 0; i < folders; i++) {
    const fx = 29 * 16 + 3;
    const fy = 13 * 16 + 6 - i * 2;
    const isTeal = i % 2 === 1;
    pxRect(ctx, fx, fy, 10, 2, isTeal ? "#0d9488" : "#f59e0b");
    pxRect(ctx, fx + 1, fy, 7, 1, isTeal ? "#99f6e4" : "#fef3c7");
  }

  // Green "✓ OK" stamp badge when Odoo validation passed
  if (opts.odooStampActive) {
    const sx = 31 * 16 - 4;
    const sy = 13 * 16 - 7;
    pxRect(ctx, sx, sy, 20, 8, "#16a34a");
    pxRect(ctx, sx + 1, sy + 1, 18, 6, "#15803d");
    ctx.save();
    ctx.font = "bold 6px monospace";
    ctx.fillStyle = "#dcfce7";
    ctx.fillText("✓ OK", sx + 2, sy + 6);
    ctx.restore();
  }

  // 2. Creative Easel (11*16, 20*16): 4 distinct pixel paintings selected by creativeArtworkIndex % 4
  const artIdx = ((Math.floor(opts.creativeArtworkIndex) % 4) + 4) % 4;
  const ex = 11 * 16 + 2;
  const ey = 20 * 16 - 1;
  if (artIdx === 0) {
    // Classic Dunder Mifflin building
    pxRect(ctx, ex, ey, 12, 11, "#bae6fd");
    pxRect(ctx, ex + 2, ey + 5, 8, 6, "#d6d3d1");
    pxRect(ctx, ex + 4, ey + 6, 1, 2, "#64748b");
    pxRect(ctx, ex + 7, ey + 6, 1, 2, "#64748b");
    pxRect(ctx, ex, ey + 9, 12, 2, "#4ade80");
  } else if (artIdx === 1) {
    // Sunset Tajibo landscape
    pxRect(ctx, ex, ey, 12, 5, "#fb923c");
    pxRect(ctx, ex, ey + 5, 12, 4, "#facc15");
    pxRect(ctx, ex + 5, ey + 3, 6, 6, "#7c3aed");
    pxRect(ctx, ex + 1, ey + 4, 4, 4, "#ec4899");
    pxRect(ctx, ex, ey + 9, 12, 2, "#22c55e");
  } else if (artIdx === 2) {
    // Cyber neon wave / synth grid
    pxRect(ctx, ex, ey, 12, 11, "#0f172a");
    pxRect(ctx, ex + 3, ey + 1, 6, 5, "#f43f5e");
    pxRect(ctx, ex, ey + 7, 12, 1, "#38bdf8");
    pxRect(ctx, ex, ey + 9, 12, 1, "#22d3ee");
    pxRect(ctx, ex + 5, ey + 6, 2, 5, "#38bdf8");
  } else {
    // Pop art / Starry night
    pxRect(ctx, ex, ey, 12, 11, "#1e3a8a");
    pxRect(ctx, ex + 8, ey + 1, 3, 3, "#facc15");
    pxRect(ctx, ex + 1, ey + 2, 2, 2, "#fef08a");
    pxRect(ctx, ex + 1, ey + 6, 5, 4, "#ef4444");
    pxRect(ctx, ex + 6, ey + 6, 5, 4, "#14b8a6");
  }

  // 3. Cisco rack crimson pulse border (22*16, 10*16) when alert is active
  if (opts.ciscoAlertActive) {
    const pulse = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(opts.animTime * 8));
    ctx.save();
    ctx.strokeStyle = `rgba(239, 68, 68, ${pulse.toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.strokeRect(22 * 16 + 1, 10 * 16 + 9, 28, 36);
    ctx.restore();
  }

  // 4. Watered plants in bloomedPlants show bright pink/yellow flowers above foliage
  const plantCoords: Record<string, { tx: number; ty: number }> = {
    plant_boss: { tx: 9, ty: 3 },
    plant_cisco: { tx: 25, ty: 11 },
    plant_annex: { tx: 24, ty: 22 },
  };
  for (const [plantId, pos] of Object.entries(plantCoords)) {
    if ((opts.bloomedPlants[plantId] ?? 0) > 0) {
      const pxX = pos.tx * 16 + 3;
      const pxY = pos.ty * 16 + 2;
      const sway = Math.round(Math.sin(opts.animTime * 3 + pos.tx) * 0.6);
      pxRect(ctx, pxX + 1 + sway, pxY - 2, 3, 3, "#f472b6");
      pxRect(ctx, pxX + 2 + sway, pxY - 1, 1, 1, "#fef08a");
      pxRect(ctx, pxX + 6 - sway, pxY - 1, 3, 3, "#facc15");
      pxRect(ctx, pxX + 7 - sway, pxY, 1, 1, "#ffffff");
      pxRect(ctx, pxX + 4, pxY + 2, 2, 2, "#fb7185");
    }
  }

  // 5. Iconic translucent golden-yellow pixel Jello mold with silver stapler trapped inside!
  if (opts.jelloDeskId && DESK_STATIONS[opts.jelloDeskId]) {
    const station = DESK_STATIONS[opts.jelloDeskId];
    const jx = station.monitorPx.x + 13;
    const jy = station.monitorPx.y + 1;
    // White ceramic saucer
    pxRect(ctx, jx, jy + 5, 9, 2, "#f8fafc");
    // Golden translucent Jello mold dome
    pxRect(ctx, jx + 1, jy + 1, 7, 4, "rgba(250, 204, 21, 0.88)");
    pxRect(ctx, jx + 2, jy, 5, 1, "#fef08a");
    pxRect(ctx, jx + 1, jy + 4, 7, 1, "#eab308");
    // Tiny silver stapler trapped inside!
    pxRect(ctx, jx + 2, jy + 2, 5, 1, "#cbd5e1");
    pxRect(ctx, jx + 3, jy + 3, 4, 1, "#475569");
  }

  // 6. #26 Daily Desk Life: desks subtly accumulate mugs, folders & sticky notes over a productive day (spotless each morning!)
  if (opts.dailyDeskTasks) {
    for (const [deskId, rawCount] of Object.entries(opts.dailyDeskTasks)) {
      const count = Math.max(0, Math.floor(rawCount));
      const station = DESK_STATIONS[deskId];
      if (!station || count <= 0) continue;
      const mx = station.monitorPx.x;
      const my = station.monitorPx.y;

      // Level 1+: Used ceramic coffee mug on left side of desk
      pxRect(ctx, mx - 8, my + 3, 4, 4, "#f8fafc");
      pxRect(ctx, mx - 7, my + 3, 2, 1, "#78350f");
      pxRect(ctx, mx - 4, my + 4, 1, 2, "#cbd5e1");

      // Level 2+: Stacked project folders neatly beside the mug
      if (count >= 2) {
        pxRect(ctx, mx - 16, my + 4, 7, 2, "#d97706");
        pxRect(ctx, mx - 15, my + 2, 7, 2, "#0d9488");
        pxRect(ctx, mx - 14, my + 2, 5, 1, "#99f6e4");
      }

      // Level 3+: Bright yellow sticky-note pad + tiny pen cup on right side (avoids Jello if active!)
      if (count >= 3) {
        const rightFree = opts.jelloDeskId !== deskId;
        const sx = rightFree ? mx + 12 : mx - 15;
        const sy = rightFree ? my + 3 : my - 1;
        pxRect(ctx, sx, sy, 4, 4, "#fde047");
        pxRect(ctx, sx + 1, sy + 1, 2, 1, "#ca8a04");
        if (rightFree) {
          // Tiny pen cup with red/blue pen tips
          pxRect(ctx, sx + 5, sy + 1, 3, 3, "#475569");
          pxRect(ctx, sx + 5, sy - 1, 1, 2, "#ef4444");
          pxRect(ctx, sx + 7, sy - 1, 1, 2, "#38bdf8");
        }
      }
    }
  }
}

export interface OfficeV15PropsOptions {
  animTime: number;
  unlockedDundiesCount: number;
  activeNotesByZone: Partial<Record<ZoneId, number>>;
  weeklyByZone?: Partial<Record<ZoneId, number>>;
  daysWithoutExplosion?: number;
  streakPlantStageOverride?: 0 | 1 | 2 | 3 | null;
  automationsCount: number;
  employeeOfMonth?: { name: string; zone: ZoneId; tasksCompleted: number } | null;
  temperatureC: number;
  weatherCondition?: WeatherCondition;
  fireDrillActive: boolean;
  deliveryKind: "saltenas" | "pizza" | "hardware" | null;
  deliveryTableTimer: number;
  xeroxJammed?: boolean;
  pingPongActive?: boolean;
  birthdayActive?: boolean;
  techRoomOccupied?: boolean;
  hardwareBoxPresent?: boolean;
}

/**
 * Renders dynamic office props:
 * - #11 Live Whiteboard Bar Chart by Wing + Sticky-Notes
 * - #10 Reception Streak Plant growing with explosion-free days
 * - #15 Technical closet door with green/red "Ocupado" lamp
 * - #20 Wall-mounted Split AC unit with fluttering ribbons (>=29°C / heatwave)
 * - #10 Xerox Copier paper jam sheets & blinking red/orange LED
 * - #12 Break Room mini Ping-Pong table with animated ball
 * - #14 Birthday Cake with flickering candles
 * - #24 Reception hardware delivery box
 */
export function drawOfficeV15Props(ctx: CanvasRenderingContext2D, opts: OfficeV15PropsOptions): void {
  // 1. #11 Live Whiteboard Bar Chart by Wing + Sticky Notes on Conference Back Wall (14*16+2 .. +70, y: 12..32)
  const wbX = 14 * 16 + 2;
  const wbY = 12;
  // Clean dynamic dashboard canvas over the left-center of whiteboard (36x18)
  pxRect(ctx, wbX + 1, wbY + 1, 36, 18, "#f8fafc");
  pxRect(ctx, wbX + 2, wbY + 16, 33, 1, "#64748b"); // X-axis baseline
  pxRect(ctx, wbX + 2, wbY + 3, 1, 14, "#94a3b8"); // Y-axis
  // Blinking live green telemetry LED in top-left of whiteboard
  const livePulse = Math.floor(opts.animTime * 2.5) % 2 === 0;
  pxRect(ctx, wbX + 34, wbY + 2, 2, 2, livePulse ? "#22c55e" : "#15803d");

  const wingBars: Array<{ zone: ZoneId; color: string; hi: string; fallback: number }> = [
    { zone: "principal", color: "#2563eb", hi: "#60a5fa", fallback: 2 },
    { zone: "odoo", color: "#0d9488", hi: "#2dd4bf", fallback: 3 },
    { zone: "cisco", color: "#d97706", hi: "#fbbf24", fallback: 2 },
    { zone: "creativo", color: "#e11d48", hi: "#fb7185", fallback: 1 },
  ];
  const rawVals = wingBars.map((b) => {
    const wVal = opts.weeklyByZone?.[b.zone] ?? 0;
    const activeVal = opts.activeNotesByZone[b.zone] ?? 0;
    return wVal + activeVal * 2;
  });
  const anyReal = rawVals.some((v) => v > 0);
  const vals = wingBars.map((b, idx) => (anyReal ? Math.max(1, rawVals[idx]) : b.fallback));
  const maxVal = Math.max(4, ...vals);

  for (let i = 0; i < wingBars.length; i++) {
    const b = wingBars[i];
    const activeNow = (opts.activeNotesByZone[b.zone] ?? 0) > 0;
    const shimmer = activeNow && Math.floor(opts.animTime * 4 + i) % 2 === 0 ? 1 : 0;
    const h = Math.max(2, Math.min(12, Math.round((vals[i] / maxVal) * 11) + shimmer));
    const bx = wbX + 5 + i * 7;
    const by = wbY + 16 - h;
    pxRect(ctx, bx, by, 5, h, b.color);
    pxRect(ctx, bx, by, 5, 1, b.hi);
    if (activeNow) {
      pxRect(ctx, bx + 2, by - 2, 1, 1, "#22c55e");
    }
  }

  // Right-side Sticky-Notes for active wings & automations (x: wbX + 39 .. +66)
  const noteColors: Array<{ zone: ZoneId; color: string }> = [
    { zone: "principal", color: "#3b82f6" },
    { zone: "odoo", color: "#14b8a6" },
    { zone: "cisco", color: "#f59e0b" },
    { zone: "creativo", color: "#f43f5e" },
    { zone: "automatizaciones", color: "#a855f7" },
  ];
  let noteCol = 0;
  for (const item of noteColors) {
    const count =
      item.zone === "automatizaciones"
        ? opts.automationsCount
        : (opts.activeNotesByZone[item.zone] ?? 0);
    for (let c = 0; c < Math.min(2, count); c++) {
      const nx = wbX + 40 + (noteCol % 4) * 6;
      const ny = wbY + 2 + Math.floor(noteCol / 4) * 6;
      if (nx + 5 <= wbX + 67 && ny + 5 <= wbY + 19) {
        pxRect(ctx, nx, ny, 5, 5, item.color);
        pxRect(ctx, nx + 1, ny + 1, 3, 1, "rgba(255,255,255,0.65)");
      }
      noteCol++;
    }
  }

  // 2. "Empleado del Mes" Golden Frame (#26) on Top Hallway Wall (19*16+4, y: 11)
  const pxFrameX = 19 * 16 + 5;
  const pxFrameY = 11;
  pxRect(ctx, pxFrameX, pxFrameY, 18, 20, "#b45309");
  pxRect(ctx, pxFrameX + 1, pxFrameY + 1, 16, 18, "#facc15");
  pxRect(ctx, pxFrameX + 2, pxFrameY + 2, 14, 16, "#1e293b");
  const empZone = opts.employeeOfMonth?.zone ?? "principal";
  const bustColor =
    empZone === "odoo"
      ? "#0d9488"
      : empZone === "cisco"
        ? "#d97706"
        : empZone === "creativo"
          ? "#e11d48"
          : "#3b82f6";
  // Mini pixel bust inside frame
  pxRect(ctx, pxFrameX + 6, pxFrameY + 5, 6, 5, "#f2c59f");
  pxRect(ctx, pxFrameX + 6, pxFrameY + 4, 6, 2, "#3f2e21");
  pxRect(ctx, pxFrameX + 5, pxFrameY + 10, 8, 5, bustColor);
  // Twinkling gold star badge in frame corner
  const starBright = Math.floor(opts.animTime * 3) % 2 === 0;
  pxRect(ctx, pxFrameX + 12, pxFrameY + 3, 3, 3, starBright ? "#fef08a" : "#facc15");

  // 2b. #15 Technical Closet Door + Green/Red "Ocupado" Status Lamp on Back Wall at tx: 29 (x: 465, y: 16)
  const trX = 29 * 16 + 1;
  const trY = 16;
  // Status lamp housing right above doorframe (y: 10..14)
  pxRect(ctx, trX + 4, trY - 6, 6, 4, "#1e293b");
  const trOccupied = Boolean(opts.techRoomOccupied);
  const trBlink = Math.floor(opts.animTime * 4) % 2 === 0;
  pxRect(ctx, trX + 5, trY - 5, 4, 2, trOccupied ? (trBlink ? "#ef4444" : "#b91c1c") : "#22c55e");
  if (trOccupied) {
    pxRect(ctx, trX + 3, trY - 6, 8, 5, "rgba(239, 68, 68, 0.24)");
  } else {
    pxRect(ctx, trX + 4, trY - 6, 6, 4, "rgba(34, 197, 94, 0.16)");
  }
  // Steel utility door frame + panel + louver vents + brass handle
  pxRect(ctx, trX, trY, 14, 31, "#334155");
  pxRect(ctx, trX + 1, trY + 1, 12, 30, "#64748b");
  pxRect(ctx, trX + 2, trY + 2, 10, 28, "#475569");
  pxRect(ctx, trX + 4, trY + 5, 6, 1, "#1e293b");
  pxRect(ctx, trX + 4, trY + 7, 6, 1, "#1e293b");
  pxRect(ctx, trX + 4, trY + 9, 6, 1, "#1e293b");
  pxRect(ctx, trX + 10, trY + 16, 2, 3, "#facc15"); // handle

  // 2c. #20 Wall-Mounted Split AC Unit on Back Wall (tx: 32..33, y: 11) + Fluttering Ribbons in Heat!
  const acX = 32 * 16 + 2;
  const acY = 11;
  const acCooling = opts.temperatureC >= 29 || opts.weatherCondition === "heatwave";
  pxRect(ctx, acX, acY + 10, 30, 2, "rgba(0,0,0,0.18)"); // subtle drop shadow
  pxRect(ctx, acX, acY, 30, 10, "#e2e8f0");
  pxRect(ctx, acX + 1, acY + 1, 28, 7, "#f8fafc");
  pxRect(ctx, acX + 2, acY + 7, 26, 2, "#334155"); // dark airflow louver vent
  pxRect(ctx, acX + 25, acY + 3, 2, 2, acCooling ? "#38bdf8" : "#94a3b8"); // power LED
  if (acCooling) {
    // Active cool breeze louver highlight + 2 animated fluttering ribbons underneath!
    pxRect(ctx, acX + 3, acY + 8, 24, 1, "#7dd3fc");
    const waveA = Math.round(Math.sin(opts.animTime * 11) * 1.4);
    const waveB = Math.round(Math.cos(opts.animTime * 12.5) * 1.4);
    // Left fluttering ribbon
    pxRect(ctx, acX + 7, acY + 10, 1, 3, "#38bdf8");
    pxRect(ctx, acX + 7 + waveA, acY + 13, 1, 3, "#bae6fd");
    pxRect(ctx, acX + 7 - waveA, acY + 16, 1, 2, "rgba(186, 230, 253, 0.7)");
    // Right fluttering ribbon
    pxRect(ctx, acX + 21, acY + 10, 1, 3, "#38bdf8");
    pxRect(ctx, acX + 21 + waveB, acY + 13, 1, 3, "#bae6fd");
    pxRect(ctx, acX + 21 - waveB, acY + 16, 1, 2, "rgba(186, 230, 253, 0.7)");
    // Crisp drifting cold mist pixel
    const chillDrop = Math.floor(opts.animTime * 9) % 7;
    pxRect(ctx, acX + 14 + waveA, acY + 11 + chillDrop, 2, 1, "rgba(224, 242, 254, 0.65)");
  }

  // 3. Reception Illuminated Dundie Glass Showcase (#22) at tx: 2..3, ty: 11..12
  const sx = 2 * 16 + 2;
  const sy = 11 * 16 + 10;
  pxRect(ctx, sx, sy, 26, 18, "#451a03");
  pxRect(ctx, sx + 1, sy + 1, 24, 16, "#78350f");
  pxRect(ctx, sx + 2, sy + 2, 22, 13, "rgba(186, 230, 253, 0.35)");
  pxRect(ctx, sx + 2, sy + 8, 22, 1, "#92400e"); // Middle shelf
  const showcaseCount = Math.max(0, Math.min(6, Math.floor(opts.unlockedDundiesCount)));
  for (let i = 0; i < showcaseCount; i++) {
    const row = i < 3 ? 0 : 1;
    const col = i % 3;
    const tx = sx + 4 + col * 7;
    const ty = row === 0 ? sy + 7 : sy + 14;
    pxRect(ctx, tx, ty - 1, 4, 1, "#b45309");
    pxRect(ctx, tx + 1, ty - 4, 2, 3, "#facc15");
    pxRect(ctx, tx, ty - 5, 4, 2, "#fef08a");
  }

  // 3b. #10 Reception Explosion-Free Streak Plant (tx: 4, ty: 12 — beside Dundie showcase & reception desk)
  const spX = 4 * 16 + 3;
  const spY = 12 * 16 + 6;
  const streakDays = opts.daysWithoutExplosion ?? 0;
  const plantStage: 0 | 1 | 2 | 3 =
    opts.streakPlantStageOverride !== undefined && opts.streakPlantStageOverride !== null
      ? opts.streakPlantStageOverride
      : streakDays >= 7
        ? 3
        : streakDays >= 3
          ? 2
          : streakDays >= 1
            ? 1
            : 0;
  // Ground shadow + Terracotta pot
  pxRect(ctx, spX - 1, spY + 6, 12, 3, "rgba(0,0,0,0.22)");
  pxRect(ctx, spX + 1, spY + 1, 8, 6, "#c2410c");
  pxRect(ctx, spX, spY, 10, 2, "#ea580c");
  pxRect(ctx, spX + 2, spY + 1, 6, 1, "#451a03"); // dark soil
  const breeze = Math.round(Math.sin(opts.animTime * 2.4));

  if (plantStage === 0) {
    // Stage 0 (0 días / tras explosión): hojita chamuscada + brotecito verde + humito!
    pxRect(ctx, spX + 3, spY - 3, 2, 3, "#334155"); // charred leaf
    pxRect(ctx, spX + 2, spY - 4, 2, 2, "#1e293b");
    pxRect(ctx, spX + 6, spY - 2, 2, 2, "#22c55e"); // tiny hopeful green sprout
    pxRect(ctx, spX + 7, spY - 3, 1, 1, "#86efac");
    const puff = Math.floor(opts.animTime * 3.5) % 4;
    pxRect(ctx, spX + 3 + (puff % 2), spY - 6 - puff, 2, 2, "rgba(148, 163, 184, 0.6)");
  } else if (plantStage === 1) {
    // Stage 1 (1–2 días): plantita joven sana
    pxRect(ctx, spX + 4, spY - 5, 2, 5, "#15803d");
    pxRect(ctx, spX + 1, spY - 4, 4, 2, "#22c55e");
    pxRect(ctx, spX + 5, spY - 6, 4, 2, "#4ade80");
    pxRect(ctx, spX + 3, spY - 7, 3, 2, "#22c55e");
  } else if (plantStage === 2) {
    // Stage 2 (3–6 días): planta frondosa con flores coloridas
    pxRect(ctx, spX + 1, spY - 8, 8, 8, "#15803d");
    pxRect(ctx, spX, spY - 6, 10, 5, "#16a34a");
    pxRect(ctx, spX + 2, spY - 10, 6, 4, "#22c55e");
    // Blooming blossoms
    pxRect(ctx, spX + 1, spY - 7, 2, 2, "#f43f5e");
    pxRect(ctx, spX + 7, spY - 6, 2, 2, "#facc15");
    pxRect(ctx, spX + 4, spY - 10, 2, 2, "#38bdf8");
    pxRect(ctx, spX + 5, spY - 10, 1, 1, "#ffffff");
  } else {
    // Stage 3 (7+ días): ¡Mini Palmerita Cruceña meciendo sus hojas con coquitos!
    // Curved tropical palm trunk
    pxRect(ctx, spX + 4, spY - 4, 2, 4, "#78350f");
    pxRect(ctx, spX + 4, spY - 8, 2, 4, "#92400e");
    pxRect(ctx, spX + 5, spY - 11, 2, 3, "#a16207");
    // Tiny golden coconuts under crown
    pxRect(ctx, spX + 4, spY - 11, 2, 2, "#ca8a04");
    pxRect(ctx, spX + 6, spY - 10, 2, 2, "#eab308");
    // Swaying emerald palm fronds!
    const fx = spX + 5 + (breeze > 0 ? 1 : 0);
    pxRect(ctx, fx - 6, spY - 13, 6, 2, "#16a34a");
    pxRect(ctx, fx - 7, spY - 11, 3, 2, "#15803d");
    pxRect(ctx, fx + 1, spY - 13, 6, 2, "#22c55e");
    pxRect(ctx, fx + 5, spY - 11, 3, 2, "#16a34a");
    pxRect(ctx, fx - 4, spY - 16, 4, 2, "#4ade80");
    pxRect(ctx, fx + 1, spY - 16, 4, 2, "#4ade80");
    pxRect(ctx, fx - 1, spY - 15, 3, 3, "#22c55e");
  }

  // 4. Red Wall Fire Extinguisher (#24) mounted near Conference Hallway (23*16+2, 8*16+2)
  const ex = 23 * 16 + 4;
  const ey = 8 * 16 + 3;
  const shakeX = opts.fireDrillActive ? Math.round(Math.sin(opts.animTime * 35)) : 0;
  pxRect(ctx, ex - 1, ey - 1, 8, 13, "#334155"); // Mounting plate
  pxRect(ctx, ex + 1 + shakeX, ey + 2, 4, 9, "#dc2626"); // Red canister
  pxRect(ctx, ex + 2 + shakeX, ey + 3, 1, 7, "#f87171"); // Shine
  pxRect(ctx, ex + 2 + shakeX, ey, 2, 2, "#cbd5e1"); // Valve
  pxRect(ctx, ex + 4 + shakeX, ey + 1, 3, 1, "#0f172a"); // Hose nozzle

  // 4b. #10 Xerox Copier Paper Jam Alert LED + Stuck Flying Sheets (tx: 10, ty: 11)
  if (opts.xeroxJammed) {
    const cx = 10 * 16;
    const cy = 11 * 16 - 2;
    const jamBlink = Math.floor(opts.animTime * 8) % 2 === 0;
    const rattle = jamBlink ? 1 : 0;
    // Blinking red/orange jam LED on copier lid
    pxRect(ctx, cx + 13 + rattle, cy + 2, 3, 2, jamBlink ? "#ef4444" : "#f97316");
    pxRect(ctx, cx + 12 + rattle, cy + 1, 5, 4, jamBlink ? "rgba(239, 68, 68, 0.35)" : "rgba(249, 115, 22, 0.25)");
    // Crooked jammed paper sheets sticking out & fluttering from top tray!
    const flap = Math.round(Math.sin(opts.animTime * 14));
    pxRect(ctx, cx + 3 + rattle, cy - 3, 7, 4, "#ffffff");
    pxRect(ctx, cx + 4 + rattle, cy - 2, 5, 1, "#cbd5e1");
    pxRect(ctx, cx + 16, cy + 2 + flap, 6, 4, "#f8fafc");
    pxRect(ctx, cx + 18, cy - 2 - flap, 5, 3, "#ffffff");
  }

  // 4c. #24 Reception Hardware Delivery Box resting on Reception Counter (tx: 7, ty: 14)
  if (opts.hardwareBoxPresent) {
    const hx = 7 * 16 + 2;
    const hy = 14 * 16 - 6;
    pxRect(ctx, hx, hy + 1, 10, 7, "#92400e");
    pxRect(ctx, hx + 1, hy, 8, 6, "#d97706");
    pxRect(ctx, hx + 1, hy + 2, 8, 1, "#fef3c7"); // packing tape
    pxRect(ctx, hx + 6, hy + 3, 3, 2, "#22c55e"); // green shipping barcode tag
    pxRect(ctx, hx + 2, hy + 4, 2, 1, "#38bdf8"); // Cisco cyan tech mark
  }

  // 5. Hot-Weather Desk/Pedestal Fan (#20) near Reception when temp >= 29C
  if (opts.temperatureC >= 29) {
    const fx = 9 * 16 + 2;
    const fy = 14 * 16 + 2;
    pxRect(ctx, fx + 3, fy + 10, 5, 2, "#334155");
    pxRect(ctx, fx + 5, fy + 6, 1, 4, "#475569");
    pxRect(ctx, fx + 1, fy, 9, 7, "#94a3b8");
    pxRect(ctx, fx + 2, fy + 1, 7, 5, "#0f172a");
    const spin = Math.floor(opts.animTime * 18) % 2;
    if (spin === 0) {
      pxRect(ctx, fx + 5, fy + 1, 1, 5, "#38bdf8");
      pxRect(ctx, fx + 2, fy + 3, 7, 1, "#bae6fd");
    } else {
      pxRect(ctx, fx + 3, fy + 2, 5, 3, "#7dd3fc");
    }
  }

  // 5b. #12 Mini Pixel Ping-Pong Table on Open Break Room Floor (tx: 28..29, ty: 6)
  if (opts.pingPongActive) {
    const px = 28 * 16 + 2;
    const py = 6 * 16 + 1;
    // Drop shadow + dark folding legs
    pxRect(ctx, px + 1, py + 13, 26, 3, "rgba(0,0,0,0.24)");
    pxRect(ctx, px + 3, py + 11, 2, 4, "#334155");
    pxRect(ctx, px + 23, py + 11, 2, 4, "#334155");
    // Tournament-blue table top with crisp white outline & center stripe
    pxRect(ctx, px, py, 28, 12, "#1e3a8a");
    pxRect(ctx, px + 1, py + 1, 26, 10, "#2563eb");
    pxRect(ctx, px + 1, py + 1, 26, 1, "#f8fafc");
    pxRect(ctx, px + 1, py + 10, 26, 1, "#f8fafc");
    pxRect(ctx, px + 1, py + 5, 26, 1, "rgba(248, 250, 252, 0.55)");
    // Center mesh net
    pxRect(ctx, px + 13, py - 1, 2, 13, "#e2e8f0");
    pxRect(ctx, px + 13, py, 2, 11, "rgba(15, 23, 42, 0.45)");
    // Animated bouncing white ping-pong ball arcing back and forth!
    const t = (opts.animTime * 2.2) % 2;
    const prog = t < 1 ? t : 2 - t; // 0 -> 1 -> 0
    const ballX = Math.round(px + 3 + prog * 21);
    const arc = Math.abs(Math.sin(prog * Math.PI)) * 6;
    const ballY = Math.round(py + 4 - arc);
    pxRect(ctx, ballX, py + 6, 2, 1, "rgba(0,0,0,0.28)"); // tiny ball shadow on table
    pxRect(ctx, ballX, ballY, 2, 2, "#ffffff");
  }

  // 6. Delivery Salteñas / Pizza Box on Break Table (#19)
  const hasFoodOnTableA =
    opts.deliveryTableTimer > 0 && (opts.deliveryKind === "saltenas" || opts.deliveryKind === "pizza");
  if (hasFoodOnTableA) {
    const bx = 32 * 16 + 2;
    const by = 6 * 16 + 4;
    pxRect(ctx, bx, by, 11, 7, "#78350f");
    pxRect(ctx, bx + 1, by + 1, 9, 5, opts.deliveryKind === "saltenas" ? "#fde68a" : "#ffffff");
    pxRect(ctx, bx + 3, by + 2, 5, 3, opts.deliveryKind === "saltenas" ? "#d97706" : "#ef4444");
    const st = Math.floor(opts.animTime * 4) % 2;
    pxRect(ctx, bx + 3 + st, by - 2, 1, 2, "rgba(255,255,255,0.8)");
    pxRect(ctx, bx + 7 - st, by - 3, 1, 2, "rgba(255,255,255,0.65)");
  }

  // 7. #14 Birthday Cake with Flickering Candles on Break Table A (or Table B if food box is on Table A!)
  if (opts.birthdayActive) {
    const cakeTx = hasFoodOnTableA ? 36 : 32;
    const cx = cakeTx * 16 + 2;
    const cy = 6 * 16 + 2;
    // Ceramic plate + bottom frosted layer + top berry layer
    pxRect(ctx, cx, cy + 7, 12, 2, "#e2e8f0");
    pxRect(ctx, cx + 1, cy + 4, 10, 4, "#f472b6");
    pxRect(ctx, cx + 1, cy + 3, 10, 2, "#fff1f2"); // cream icing drip
    pxRect(ctx, cx + 2, cy + 1, 8, 3, "#fef3c7");
    pxRect(ctx, cx + 3, cy + 5, 1, 1, "#38bdf8"); // sprinkles
    pxRect(ctx, cx + 6, cy + 5, 1, 1, "#facc15");
    pxRect(ctx, cx + 8, cy + 5, 1, 1, "#4ade80");
    // 3 tiny candles with dancing golden flames!
    const flk = Math.floor(opts.animTime * 9) % 2;
    for (let c = 0; c < 3; c++) {
      const lx = cx + 3 + c * 3;
      pxRect(ctx, lx, cy - 2, 1, 3, c === 1 ? "#38bdf8" : "#ec4899");
      pxRect(ctx, lx, cy - 4 + ((flk + c) % 2), 1, 2, "#facc15");
      pxRect(ctx, lx, cy - 4, 1, 1, "#fef9c3");
    }
  }
}

function drawPixelCar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  bodyColor: string,
  roofColor: string,
  nightOn: boolean,
  alarmBlink: boolean,
): void {
  // Shadow
  pxRect(ctx, x - 1, y + 2, 46, 20, "rgba(2, 6, 23, 0.35)");
  // Wheels
  pxRect(ctx, x + 5, y, 8, 3, "#0f172a");
  pxRect(ctx, x + 31, y, 8, 3, "#0f172a");
  pxRect(ctx, x + 5, y + 19, 8, 3, "#0f172a");
  pxRect(ctx, x + 31, y + 19, 8, 3, "#0f172a");
  // Car body
  pxRect(ctx, x, y + 2, 44, 18, bodyColor);
  pxRect(ctx, x + 1, y + 3, 42, 2, roofColor);
  // Windshield & cabin
  pxRect(ctx, x + 10, y + 4, 22, 14, roofColor);
  pxRect(ctx, x + 12, y + 5, 6, 12, "#7dd3fc");
  pxRect(ctx, x + 26, y + 5, 4, 12, "#38bdf8");
  // Headlights (right-facing toward sidewalk) & taillights
  pxRect(ctx, x + 42, y + 4, 2, 4, nightOn ? "#fef08a" : "#cbd5e1");
  pxRect(ctx, x + 42, y + 14, 2, 4, nightOn ? "#fef08a" : "#cbd5e1");
  pxRect(ctx, x, y + 4, 2, 4, alarmBlink ? "#ef4444" : "#991b1b");
  pxRect(ctx, x, y + 14, 2, 4, alarmBlink ? "#ef4444" : "#991b1b");
  if (nightOn) {
    pxRect(ctx, x + 44, y + 2, 14, 7, "rgba(254, 240, 138, 0.16)");
    pxRect(ctx, x + 44, y + 13, 14, 7, "rgba(254, 240, 138, 0.16)");
  }
  if (alarmBlink) {
    pxRect(ctx, x + 42, y + 4, 3, 4, "#fb923c");
    pxRect(ctx, x + 42, y + 14, 3, 4, "#fb923c");
  }
}

function drawPixelCiscoVan(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  nightOn: boolean,
  alarmBlink: boolean,
  animTime: number,
): void {
  // Shadow
  pxRect(ctx, x - 1, y + 2, 48, 21, "rgba(2, 6, 23, 0.36)");
  // Wheels
  pxRect(ctx, x + 5, y, 8, 3, "#0f172a");
  pxRect(ctx, x + 33, y, 8, 3, "#0f172a");
  pxRect(ctx, x + 5, y + 20, 8, 3, "#0f172a");
  pxRect(ctx, x + 33, y + 20, 8, 3, "#0f172a");
  // Boxy IT service van body (white + amber Cisco stripe)
  pxRect(ctx, x, y + 2, 46, 19, "#e2e8f0");
  pxRect(ctx, x + 1, y + 3, 44, 17, "#f8fafc");
  pxRect(ctx, x + 2, y + 10, 32, 3, "#f59e0b"); // Cisco amber accent stripe
  // Front windshield
  pxRect(ctx, x + 34, y + 4, 6, 15, "#38bdf8");
  pxRect(ctx, x + 35, y + 5, 3, 13, "#bae6fd");
  // Roof ladder rack!
  pxRect(ctx, x + 4, y + 5, 26, 2, "#64748b");
  pxRect(ctx, x + 4, y + 16, 26, 2, "#64748b");
  for (let rx = 7; rx <= 27; rx += 5) {
    pxRect(ctx, x + rx, y + 6, 2, 11, "#94a3b8");
  }
  // Blinking cyan telecom antenna beacon on roof!
  const blink = Math.floor(animTime * 4) % 2 === 0;
  pxRect(ctx, x + 16, y + 10, 3, 3, "#1e293b");
  pxRect(ctx, x + 17, y + 11, 2, 2, blink ? "#38bdf8" : "#0284c7");
  // Headlights & taillights
  pxRect(ctx, x + 44, y + 4, 2, 4, nightOn ? "#fef08a" : "#cbd5e1");
  pxRect(ctx, x + 44, y + 15, 2, 4, nightOn ? "#fef08a" : "#cbd5e1");
  pxRect(ctx, x, y + 4, 2, 4, alarmBlink ? "#ef4444" : "#991b1b");
  pxRect(ctx, x, y + 15, 2, 4, alarmBlink ? "#ef4444" : "#991b1b");
  if (nightOn) {
    pxRect(ctx, x + 46, y + 2, 16, 7, "rgba(254, 240, 138, 0.18)");
    pxRect(ctx, x + 46, y + 14, 16, 7, "rgba(254, 240, 138, 0.18)");
  }
}

function drawPixelCreativeVespa(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  nightOn: boolean,
): void {
  pxRect(ctx, x + 2, y + 2, 24, 10, "rgba(2, 6, 23, 0.3)");
  // Tires
  pxRect(ctx, x + 2, y + 4, 5, 5, "#0f172a");
  pxRect(ctx, x + 20, y + 4, 5, 5, "#0f172a");
  // Creative magenta Vespa body + retro cream seat + paint case
  pxRect(ctx, x + 4, y + 2, 18, 9, "#e11d48");
  pxRect(ctx, x + 5, y + 3, 14, 7, "#f43f5e");
  pxRect(ctx, x + 9, y + 3, 7, 7, "#fef3c7"); // cream seat
  pxRect(ctx, x + 1, y + 3, 5, 7, "#facc15"); // artist sketchbook box on back rack
  pxRect(ctx, x + 2, y + 4, 3, 5, "#38bdf8");
  // Chrome handlebars
  pxRect(ctx, x + 19, y, 3, 13, "#e2e8f0");
  pxRect(ctx, x + 21, y + 4, 3, 4, nightOn ? "#fef08a" : "#cbd5e1");
  if (nightOn) {
    pxRect(ctx, x + 24, y + 2, 12, 8, "rgba(254, 240, 138, 0.18)");
  }
}

function drawLayeredPixelCloud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  topCol: string,
  midCol: string,
  underCol: string,
): void {
  const rx = Math.round(x);
  const ry = Math.round(y);
  pxRect(ctx, rx + 3, ry, Math.max(6, w - 6), Math.max(3, Math.floor(h * 0.45)), topCol);
  pxRect(ctx, rx + Math.floor(w * 0.22), ry - 3, Math.max(6, Math.floor(w * 0.5)), 4, topCol);
  pxRect(ctx, rx, ry + Math.floor(h * 0.35), w, Math.max(4, Math.floor(h * 0.5)), midCol);
  pxRect(ctx, rx + 2, ry + h - 2, Math.max(6, w - 4), 2, underCol);
}

export function renderParkingLot(
  ctx: CanvasRenderingContext2D,
  opts: {
    dayPeriod: DayPeriod;
    weather: WeatherCondition;
    animTime: number;
    alarmActive: boolean;
    activeWings?: ReadonlySet<ZoneId>;
    lunchCarX?: number | null;
    reinforcementCarX?: number | null;
    festiveFireworks?: boolean;
    forceAirplane?: boolean;
  },
): void {
  const isNight = opts.dayPeriod === "night";
  const isDusk = opts.dayPeriod === "afternoon";
  const w = opts.weather;
  const isWet = w === "rain" || w === "storm" || w === "hail" || w === "tornado";
  const isSnowy = w === "snow" || w === "ice_age";
  const isOvercast =
    w === "cloudy" ||
    w === "drizzle" ||
    w === "rain" ||
    w === "storm" ||
    w === "hail" ||
    w === "fog" ||
    w === "snow_fog" ||
    w === "snow" ||
    w === "tornado";
  const stormCycle = opts.animTime % 5.5;
  const lightningFlash =
    (w === "storm" || w === "hail" || w === "apocalypse" || w === "tornado") &&
    (stormCycle < 0.12 || (stormCycle > 0.22 && stormCycle < 0.3));
  const lightsOn =
    isNight ||
    w === "storm" ||
    w === "hail" ||
    w === "tornado" ||
    w === "eclipse" ||
    w === "meteor_shower" ||
    w === "apocalypse" ||
    (isDusk && isWet);
  const panicAlarms = opts.alarmActive || w === "apocalypse" || w === "tornado";

  const asphalt =
    w === "ice_age"
      ? "#64748b"
      : w === "snow"
        ? "#475569"
        : w === "apocalypse"
          ? "#29181c"
          : w === "eclipse" || w === "meteor_shower" || isNight
            ? "#182234"
            : isWet
              ? "#1e293b"
              : w === "cloudy" || w === "fog" || w === "snow_fog" || w === "drizzle"
                ? "#2a3649"
                : isDusk
                  ? "#273449"
                  : "#334155";
  const asphaltDark = w === "ice_age" ? "#475569" : isNight || isWet ? "#0f172a" : "#1e293b";
  const sidewalk =
    w === "ice_age"
      ? "#cbd5e1"
      : w === "snow"
        ? "#b8c7d9"
        : isNight || w === "eclipse" || w === "meteor_shower"
          ? "#475569"
          : isWet
            ? "#64748b"
            : w === "cloudy" || w === "drizzle"
              ? "#7e8ea3"
              : "#94a3b8";
  const curb = w === "ice_age" ? "#94a3b8" : isNight || isWet ? "#334155" : "#64748b";

  // 0. Outdoor Sky & Weather Band (y: 0..56), clipped cleanly to PARKING_W
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, PARKING_W, 56);
  ctx.clip();

  if (lightningFlash) {
    pxRect(ctx, 0, 0, PARKING_W, 56, w === "apocalypse" ? "#fca5a5" : "#dbeafe");
  } else if (w === "apocalypse") {
    // Volcanic blood-red Fin del Mundo sky
    pxRect(ctx, 0, 0, PARKING_W, 18, "#450a0a");
    pxRect(ctx, 0, 18, PARKING_W, 18, "#7f1d1d");
    pxRect(ctx, 0, 36, PARKING_W, 12, "#b91c1c");
    pxRect(ctx, 0, 48, PARKING_W, 8, "#f97316");
  } else if (w === "tornado") {
    // Eerie supercell green-slate sky
    pxRect(ctx, 0, 0, PARKING_W, 24, "#0f292b");
    pxRect(ctx, 0, 24, PARKING_W, 18, "#134e4a");
    pxRect(ctx, 0, 42, PARKING_W, 14, "#1e293b");
  } else if (w === "meteor_shower") {
    // Deep cosmic purple night sky with glowing nebula band & twinkling stars
    pxRect(ctx, 0, 0, PARKING_W, 22, "#09051a");
    pxRect(ctx, 0, 22, PARKING_W, 18, "#1e1038");
    pxRect(ctx, 0, 40, PARKING_W, 16, "#3b0764");
    pxRect(ctx, 0, 28, PARKING_W, 8, "rgba(192, 132, 252, 0.16)");
    const mStars = [
      [14, 8], [38, 16], [62, 6], [88, 14], [116, 8], [142, 18], [26, 30], [74, 28], [130, 34],
    ];
    for (let i = 0; i < mStars.length; i++) {
      if (Math.floor(opts.animTime * 2.6 + i) % 3 !== 0) {
        pxRect(ctx, mStars[i][0], mStars[i][1], 2, 2, i % 2 === 0 ? "#fde047" : "#f5d0fe");
      }
    }
  } else if (w === "eclipse") {
    // Sudden darkened twilight + glowing golden solar eclipse corona + UFO!
    pxRect(ctx, 0, 0, PARKING_W, 24, "#070b1a");
    pxRect(ctx, 0, 24, PARKING_W, 20, "#17153b");
    pxRect(ctx, 0, 44, PARKING_W, 12, "#312e81");
    const eStars = [[12, 10], [42, 6], [118, 12], [144, 8], [134, 28], [24, 34]];
    for (let i = 0; i < eStars.length; i++) {
      if (Math.floor(opts.animTime * 2 + i) % 2 === 0) {
        pxRect(ctx, eStars[i][0], eStars[i][1], 2, 2, "#e2e8f0");
      }
    }
    // Total Solar Eclipse (pulsing coronal halo + pitch-black moon disc + diamond sparkle)
    const pulse = Math.floor(opts.animTime * 3) % 2;
    pxRect(ctx, 64 - pulse, 8 - pulse, 28 + pulse * 2, 28 + pulse * 2, "rgba(254, 240, 138, 0.22)");
    pxRect(ctx, 68, 12, 20, 20, "#facc15");
    pxRect(ctx, 70, 14, 16, 16, "#fef9c3");
    pxRect(ctx, 72, 16, 12, 12, "#070b1a");
    // Diamond-ring gleam on upper right rim
    pxRect(ctx, 84, 14, 4, 4, "#ffffff");
    pxRect(ctx, 85, 11, 2, 10, "rgba(255,255,255,0.75)");
    pxRect(ctx, 81, 15, 10, 2, "rgba(255,255,255,0.75)");

    // Cute secret pixel UFO gliding slowly across the sky!
    const ufoX = Math.round(((opts.animTime * 11) % (PARKING_W + 46)) - 28);
    const ufoY = 26 + Math.round(Math.sin(opts.animTime * 2.4) * 3);
    // Faint green abduction beam
    pxRect(ctx, ufoX + 5, ufoY + 7, 8, 24, "rgba(74, 222, 128, 0.18)");
    pxRect(ctx, ufoX + 3, ufoY + 18, 12, 14, "rgba(74, 222, 128, 0.12)");
    // Glass dome + metallic saucer + pulsing alien lights
    pxRect(ctx, ufoX + 5, ufoY, 8, 4, "#67e8f9");
    pxRect(ctx, ufoX + 7, ufoY + 1, 3, 2, "#cffafe");
    pxRect(ctx, ufoX + 1, ufoY + 3, 16, 4, "#94a3b8");
    pxRect(ctx, ufoX + 3, ufoY + 6, 12, 2, "#475569");
    const blinkCol = Math.floor(opts.animTime * 6) % 2 === 0 ? "#4ade80" : "#facc15";
    pxRect(ctx, ufoX + 3, ufoY + 4, 2, 2, blinkCol);
    pxRect(ctx, ufoX + 8, ufoY + 4, 2, 2, "#ef4444");
    pxRect(ctx, ufoX + 13, ufoY + 4, 2, 2, blinkCol);
  } else if (w === "heatwave") {
    // Scorching Santa Cruz 40°C giant blazing sun sky!
    pxRect(ctx, 0, 0, PARKING_W, 18, "#ea580c");
    pxRect(ctx, 0, 18, PARKING_W, 20, "#f97316");
    pxRect(ctx, 0, 38, PARKING_W, 18, "#fde047");
    const flare = Math.floor(opts.animTime * 4) % 2;
    pxRect(ctx, 50 - flare * 2, -6, 60 + flare * 4, 52 + flare * 2, "rgba(254, 240, 138, 0.28)");
    pxRect(ctx, 58, -2, 44, 44, "#facc15");
    pxRect(ctx, 64, 4, 32, 32, "#fef08a");
    pxRect(ctx, 70, 10, 20, 20, "#ffffff");
    // Blazing rays
    pxRect(ctx, 42 - flare * 2, 16, 12, 3, "#fef08a");
    pxRect(ctx, 106 + flare * 2, 16, 12, 3, "#fef08a");
    pxRect(ctx, 48, 34, 10, 3, "#fde047");
    pxRect(ctx, 102, 34, 10, 3, "#fde047");
  } else if (w === "ice_age") {
    pxRect(ctx, 0, 0, PARKING_W, 28, isNight ? "#0f172a" : "#60a5fa");
    pxRect(ctx, 0, 28, PARKING_W, 28, isNight ? "#1e3a5f" : "#cffafe");
  } else if (w === "rainbow") {
    // Fresh clearing sky + vivid 6-band pixel rainbow arc!
    pxRect(ctx, 0, 0, PARKING_W, 24, isDusk ? "#60a5fa" : "#38bdf8");
    pxRect(ctx, 0, 24, PARKING_W, 20, isDusk ? "#fdba74" : "#7dd3fc");
    pxRect(ctx, 0, 44, PARKING_W, 12, isDusk ? "#fde68a" : "#bae6fd");
    // Sun peeking on the left
    pxRect(ctx, 12, 8, 14, 14, "#fde047");
    pxRect(ctx, 14, 10, 10, 10, "#fef9c3");
    // Curved pixel rainbow spanning x: 24..148
    const rbColors = ["#ef4444", "#f97316", "#facc15", "#22c55e", "#3b82f6", "#a855f7"];
    const cx = 86;
    const cy = 62;
    for (let rx = 18; rx <= 152; rx += 2) {
      const dx = rx - cx;
      for (let b = 0; b < rbColors.length; b++) {
        const rad = 52 - b * 3;
        const dySq = rad * rad - dx * dx;
        if (dySq > 0) {
          const ry = Math.round(cy - Math.sqrt(dySq));
          if (ry >= 0 && ry < 56) {
            pxRect(ctx, rx, ry, 2, 3, rbColors[b]);
          }
        }
      }
    }
  } else if (isNight) {
    const nightTop = w === "storm" || w === "hail" ? "#070b14" : w === "cloudy" || w === "rain" ? "#0f172a" : "#090d1f";
    const nightLow = w === "storm" || w === "hail" ? "#111827" : w === "fog" || w === "snow_fog" ? "#334155" : "#1e293b";
    pxRect(ctx, 0, 0, PARKING_W, 30, nightTop);
    pxRect(ctx, 0, 30, PARKING_W, 26, nightLow);
    if (w === "clear" || w === "partly_cloudy" || w === "windy") {
      pxRect(ctx, 20, 10, 10, 10, "#fef08a");
      pxRect(ctx, 24, 10, 6, 6, nightTop);
      const stars = [
        [54, 8], [78, 16], [98, 7], [124, 14], [144, 9], [44, 24], [110, 26], [136, 28],
      ];
      for (let i = 0; i < stars.length; i++) {
        if (Math.floor(opts.animTime * 2.2 + i) % 3 !== 0) {
          pxRect(ctx, stars[i][0], stars[i][1], 2, 2, i % 2 === 0 ? "#fef08a" : "#e2e8f0");
        }
      }
    } else if (w === "cloudy") {
      pxRect(ctx, 20, 12, 10, 10, "rgba(226, 232, 240, 0.28)");
      pxRect(ctx, 18, 10, 14, 14, "rgba(226, 232, 240, 0.10)");
    }
  } else if (isDusk) {
    if (w === "clear" || w === "partly_cloudy" || w === "windy") {
      pxRect(ctx, 0, 0, PARKING_W, 18, "#3b82f6");
      pxRect(ctx, 0, 18, PARKING_W, 18, "#f97316");
      pxRect(ctx, 0, 36, PARKING_W, 12, "#fb923c");
      pxRect(ctx, 0, 48, PARKING_W, 8, "#fde047");
      pxRect(ctx, 16, 26, 18, 18, "rgba(253, 224, 71, 0.28)");
      pxRect(ctx, 19, 29, 12, 12, "#fde047");
      pxRect(ctx, 21, 31, 8, 8, "#fef9c3");
    } else if (w === "cloudy" || w === "drizzle") {
      pxRect(ctx, 0, 0, PARKING_W, 24, "#64748b");
      pxRect(ctx, 0, 24, PARKING_W, 20, "#7c8ba1");
      pxRect(ctx, 0, 44, PARKING_W, 12, "#9a8f88");
    } else if (w === "fog" || w === "snow_fog" || w === "snow") {
      pxRect(ctx, 0, 0, PARKING_W, 28, "#94a3b8");
      pxRect(ctx, 0, 28, PARKING_W, 28, "#cbd5e1");
    } else if (w === "storm" || w === "hail") {
      pxRect(ctx, 0, 0, PARKING_W, 28, w === "hail" ? "#1e293b" : "#1e293b");
      pxRect(ctx, 0, 28, PARKING_W, 28, w === "hail" ? "#284052" : "#334155");
    } else {
      pxRect(ctx, 0, 0, PARKING_W, 28, "#334155");
      pxRect(ctx, 0, 28, PARKING_W, 28, "#475569");
    }
  } else {
    // Morning
    if (w === "clear" || w === "partly_cloudy" || w === "windy") {
      pxRect(ctx, 0, 0, PARKING_W, 24, "#38bdf8");
      pxRect(ctx, 0, 24, PARKING_W, 20, "#7dd3fc");
      pxRect(ctx, 0, 44, PARKING_W, 12, "#bae6fd");
      pxRect(ctx, 14, 6, 20, 20, "rgba(254, 240, 138, 0.28)");
      pxRect(ctx, 18, 10, 12, 12, "#fde047");
      pxRect(ctx, 20, 12, 8, 8, "#fef9c3");
    } else if (w === "cloudy" || w === "drizzle") {
      pxRect(ctx, 0, 0, PARKING_W, 28, "#94a3b8");
      pxRect(ctx, 0, 28, PARKING_W, 28, "#cbd5e1");
      if (w === "cloudy") {
        pxRect(ctx, 20, 12, 16, 10, "rgba(248, 250, 252, 0.25)");
      }
    } else if (w === "fog" || w === "snow_fog" || w === "snow") {
      pxRect(ctx, 0, 0, PARKING_W, 28, "#cbd5e1");
      pxRect(ctx, 0, 28, PARKING_W, 28, "#e2e8f0");
    } else if (w === "storm" || w === "hail") {
      pxRect(ctx, 0, 0, PARKING_W, 28, "#1e293b");
      pxRect(ctx, 0, 28, PARKING_W, 28, w === "hail" ? "#284052" : "#334155");
    } else {
      pxRect(ctx, 0, 0, PARKING_W, 28, "#475569");
      pxRect(ctx, 0, 28, PARKING_W, 28, "#64748b");
    }
  }

  // Cloud layers tailored per weather
  if (w === "clear" || w === "rainbow") {
    const topC = isNight ? "#334155" : isDusk ? "#fed7aa" : "#ffffff";
    const midC = isNight ? "#1e293b" : isDusk ? "#fdba74" : "#f1f5f9";
    const undC = isNight ? "#0f172a" : isDusk ? "#fb923c" : "#cbd5e1";
    const c1 = ((opts.animTime * 3.0) % (PARKING_W + 34)) - 26;
    const c2 = ((opts.animTime * 2.0 + 90) % (PARKING_W + 34)) - 26;
    drawLayeredPixelCloud(ctx, c1, 10, 22, 7, topC, midC, undC);
    drawLayeredPixelCloud(ctx, c2, 24, 18, 6, topC, midC, undC);
  } else if (w === "partly_cloudy" || w === "windy") {
    const spMult = w === "windy" ? 3.8 : 1.0;
    const topC = isNight ? "#475569" : isDusk ? "#ffedd5" : "#ffffff";
    const midC = isNight ? "#334155" : isDusk ? "#fed7aa" : "#e2e8f0";
    const undC = isNight ? "#1e293b" : isDusk ? "#fb923c" : "#94a3b8";
    const span = PARKING_W + 44;
    const puffy = [
      { off: 8, y: 12, w: 34, h: 11, sp: 3.6 * spMult },
      { off: 64, y: 24, w: 32, h: 10, sp: 2.9 * spMult },
      { off: 118, y: 10, w: 36, h: 11, sp: 3.2 * spMult },
    ];
    for (const b of puffy) {
      const cx = ((opts.animTime * b.sp + b.off) % span) - 34;
      drawLayeredPixelCloud(ctx, cx, b.y, b.w, b.h, topC, midC, undC);
    }
  } else if (w === "cloudy" || w === "drizzle") {
    const topC = isNight ? "#334155" : isDusk ? "#94a3b8" : w === "drizzle" ? "#cbd5e1" : "#f1f5f9";
    const midC = isNight ? "#1e293b" : isDusk ? "#64748b" : w === "drizzle" ? "#94a3b8" : "#cbd5e1";
    const undC = isNight ? "#0f172a" : isDusk ? "#475569" : "#64748b";
    const span = PARKING_W + 52;
    const banks = [
      { off: 0, y: 8, w: 46, h: 14, sp: 3.4 },
      { off: 44, y: 14, w: 50, h: 15, sp: 2.6 },
      { off: 92, y: 7, w: 48, h: 14, sp: 3.0 },
      { off: 138, y: 16, w: 44, h: 13, sp: 2.3 },
      { off: 24, y: 27, w: 52, h: 12, sp: 1.9 },
      { off: 100, y: 29, w: 46, h: 12, sp: 2.1 },
    ];
    for (const b of banks) {
      const cx = ((opts.animTime * b.sp + b.off) % span) - 42;
      drawLayeredPixelCloud(ctx, cx, b.y, b.w, b.h, topC, midC, undC);
    }
  } else if (w === "rain" || w === "storm" || w === "hail" || w === "apocalypse" || w === "tornado") {
    const isDarkStorm = w === "storm" || w === "hail" || w === "tornado";
    const topC = lightningFlash
      ? w === "apocalypse"
        ? "#fecaca"
        : "#e0f2fe"
      : w === "apocalypse"
        ? "#450a0a"
        : w === "tornado"
          ? "#1e293b"
          : isDarkStorm
            ? "#334155"
            : isNight
              ? "#1e293b"
              : "#64748b";
    const midC = lightningFlash
      ? w === "apocalypse"
        ? "#fca5a5"
        : "#bae6fd"
      : w === "apocalypse"
        ? "#2b0909"
        : isDarkStorm
          ? "#1e293b"
          : isNight
            ? "#0f172a"
            : "#475569";
    const undC = lightningFlash
      ? "#93c5fd"
      : w === "apocalypse"
        ? "#ef4444"
        : "#0f172a";
    const span = PARKING_W + 56;
    const spBoost = w === "tornado" ? 2.4 : isDarkStorm ? 1.4 : 1.0;
    const banks = [
      { off: 0, y: 4, w: 54, h: 17, sp: 4.5 * spBoost },
      { off: 50, y: 10, w: 56, h: 18, sp: 3.7 * spBoost },
      { off: 104, y: 5, w: 52, h: 16, sp: 4.1 * spBoost },
      { off: 152, y: 14, w: 48, h: 15, sp: 3.3 * spBoost },
      { off: 28, y: 22, w: 56, h: 14, sp: 3.9 * spBoost },
    ];
    for (const b of banks) {
      const cx = ((opts.animTime * b.sp + b.off) % span) - 46;
      drawLayeredPixelCloud(ctx, cx, b.y, b.w, b.h, topC, midC, undC);
    }

    // Forked pixel lightning bolt striking down during storm / hail / apocalypse / tornado flash!
    if (lightningFlash) {
      const boltX = Math.floor(opts.animTime / 5.5) % 2 === 0 ? 58 : 112;
      const coreCol = w === "apocalypse" ? "#fef08a" : "#ffffff";
      const glowCol = w === "apocalypse" ? "#f43f5e" : "#fef08a";
      const forkCol = w === "apocalypse" ? "#fb7185" : "#bae6fd";
      pxRect(ctx, boltX, 16, 3, 10, coreCol);
      pxRect(ctx, boltX - 4, 25, 6, 3, glowCol);
      pxRect(ctx, boltX - 4, 27, 3, 10, coreCol);
      pxRect(ctx, boltX - 1, 36, 5, 3, glowCol);
      pxRect(ctx, boltX + 2, 38, 2, 16, coreCol);
      pxRect(ctx, boltX - 9, 33, 5, 2, forkCol);
      pxRect(ctx, boltX - 11, 35, 2, 9, forkCol);
    }
  } else if (w === "fog" || w === "snow_fog" || w === "snow" || w === "ice_age") {
    const fogTop = isNight ? "#334155" : w === "ice_age" ? "#e0f2fe" : "#e2e8f0";
    const fogMid = isNight ? "#475569" : "#f1f5f9";
    const fogUnd = isNight ? "#1e293b" : "#cbd5e1";
    const span = PARKING_W + 48;
    const sp = w === "ice_age" ? 7.5 : 1.8;
    for (let i = 0; i < 4; i++) {
      const cx = ((opts.animTime * (sp + i * 0.4) + i * 48) % span) - 38;
      drawLayeredPixelCloud(ctx, cx, 8 + (i % 2) * 12, 46, 12, fogTop, fogMid, fogUnd);
    }
    if (w === "fog" || w === "snow_fog") {
      pxRect(ctx, 0, 36, PARKING_W, 20, isNight ? "rgba(148, 163, 184, 0.28)" : "rgba(241, 245, 249, 0.62)");
    }
  }

  // Blazing diagonal meteors across the sky!
  if (w === "meteor_shower") {
    for (let i = 0; i < 5; i++) {
      const prog = (opts.animTime * (0.75 + (i % 3) * 0.25) + i * 0.23) % 1;
      const startX = 48 + i * 28;
      const mx = Math.round(startX - prog * 68);
      const my = Math.round(-6 + prog * 66);
      // Fiery pixel tail
      pxRect(ctx, mx + 8, my - 8, 4, 2, "rgba(239, 68, 68, 0.7)");
      pxRect(ctx, mx + 5, my - 5, 4, 2, "#f97316");
      pxRect(ctx, mx + 2, my - 2, 4, 3, "#facc15");
      pxRect(ctx, mx, my, 3, 3, "#ffffff");
      // Horizon impact flash right behind the fence!
      if (prog > 0.86) {
        pxRect(ctx, mx - 4, 46, 10, 10, "rgba(251, 146, 60, 0.6)");
        pxRect(ctx, mx - 1, 49, 4, 5, "#fef08a");
      }
    }
  }

  // #13a Living Sky Horizon: Distant Santa Cruz palm tree silhouettes along lower skyline (y: 36..56)
  const palmCol =
    w === "apocalypse"
      ? "#450a0a"
      : isNight || w === "eclipse" || w === "meteor_shower"
        ? "#0f172a"
        : w === "ice_age"
          ? "#475569"
          : isDusk && (w === "clear" || w === "partly_cloudy")
            ? "#7c2d12"
            : isOvercast
              ? "#475569"
              : "#1e5645";
  const palmXs = [16, 40, 102, 138];
  const palmSway = w === "tornado" ? Math.round(Math.sin(opts.animTime * 16) * 2) : w === "windy" ? Math.round(Math.sin(opts.animTime * 6)) : 0;
  for (let i = 0; i < palmXs.length; i++) {
    const pxX = palmXs[i];
    const tall = i % 2 === 0 ? 18 : 14;
    const topY = 56 - tall;
    // Slender curved palm trunk
    pxRect(ctx, pxX, topY + 4, 2, tall - 4, palmCol);
    pxRect(ctx, pxX + (i % 2 === 0 ? 1 : -1), topY + 2, 2, 4, palmCol);
    // Arching palm frond silhouette
    const fx = pxX + palmSway;
    pxRect(ctx, fx - 5, topY + 1, 5, 2, palmCol);
    pxRect(ctx, fx - 6, topY + 3, 2, 2, palmCol);
    pxRect(ctx, fx + 2, topY + 1, 5, 2, palmCol);
    pxRect(ctx, fx + 6, topY + 3, 2, 2, palmCol);
    pxRect(ctx, fx - 3, topY - 1, 8, 2, palmCol);
  }

  // #13b Occasional gliding tiny pixel airplane with dotted white contrail on fair days!
  const fairSky = w === "clear" || w === "partly_cloudy" || w === "rainbow" || w === "windy";
  if ((!isNight && fairSky) || opts.forceAirplane) {
    const cycle = opts.forceAirplane ? (opts.animTime % 9) : (opts.animTime % 26);
    if (cycle < 9) {
      const planeX = Math.round(-16 + (cycle / 9) * (PARKING_W + 44));
      const planeY = 12 + Math.round(Math.sin(cycle * 0.6) * 2);
      // Dotted white contrail stretching behind airplane
      for (let t = 1; t <= 10; t++) {
        const tx = planeX - t * 4;
        if (tx >= 0 && tx < PARKING_W) {
          const alpha = Math.max(0.12, 0.72 - t * 0.06);
          pxRect(ctx, tx, planeY + 1, 2, 1, `rgba(255, 255, 255, ${alpha.toFixed(2)})`);
        }
      }
      // Crisp tiny pixel jet fuselage + wing + tailfin
      pxRect(ctx, planeX, planeY + 1, 6, 1, "#f8fafc");
      pxRect(ctx, planeX + 2, planeY, 2, 3, "#e2e8f0");
      pxRect(ctx, planeX, planeY, 1, 1, "#ef4444"); // tailfin accent
    }
  }

  // #13c Festive Night Fireworks bursting colorfully across the skyline!
  if (opts.festiveFireworks) {
    const bursts = [
      { cx: 34, cy: 18, phase: 0, cols: ["#22c55e", "#facc15", "#ffffff"] },
      { cx: 88, cy: 14, phase: 0.34, cols: ["#f43f5e", "#38bdf8", "#fef08a"] },
      { cx: 132, cy: 20, phase: 0.68, cols: ["#a855f7", "#4ade80", "#f97316"] },
    ];
    for (const b of bursts) {
      const p = (opts.animTime * 0.55 + b.phase) % 1;
      if (p < 0.72) {
        const r = Math.round(2 + (p / 0.72) * 12);
        const col = p < 0.2 ? "#ffffff" : b.cols[Math.floor(p * 6) % b.cols.length];
        const offsets = [
          [r, 0], [-r, 0], [0, r], [0, -r],
          [Math.round(r * 0.7), Math.round(r * 0.7)],
          [-Math.round(r * 0.7), Math.round(r * 0.7)],
          [Math.round(r * 0.7), -Math.round(r * 0.7)],
          [-Math.round(r * 0.7), -Math.round(r * 0.7)],
        ];
        for (const [ox, oy] of offsets) {
          pxRect(ctx, b.cx + ox, b.cy + oy, 2, 2, col);
        }
        if (p < 0.35) {
          pxRect(ctx, b.cx, b.cy, 2, 2, "#fef9c3");
        }
      }
    }
  }

  // #18a Morning Sky Fauna: 3 tiny flapping pixel birds gliding over the morning horizon!
  if (!isNight && !isDusk && (w === "clear" || w === "partly_cloudy" || w === "rainbow")) {
    const flap = Math.floor(opts.animTime * 6) % 2 === 0;
    for (let i = 0; i < 3; i++) {
      const bx = Math.round(((opts.animTime * (15 + i * 2.5) + i * 48) % (PARKING_W + 24)) - 12);
      const by = 18 + i * 7 + Math.round(Math.sin(opts.animTime * 2.2 + i * 1.4) * 3);
      const col = "#1e293b";
      if (flap) {
        pxRect(ctx, bx - 2, by - 1, 2, 1, col);
        pxRect(ctx, bx, by, 1, 1, col);
        pxRect(ctx, bx + 1, by - 1, 2, 1, col);
      } else {
        pxRect(ctx, bx - 2, by + 1, 2, 1, col);
        pxRect(ctx, bx, by, 1, 1, col);
        pxRect(ctx, bx + 1, by + 1, 2, 1, col);
      }
    }
  }
  ctx.restore();

  // Fence & bushes separating sky from parking lot (y: 52..68)
  const fenceBase = w === "ice_age" ? "#94a3b8" : isNight || w === "storm" || w === "apocalypse" ? "#5c280b" : "#78350f";
  const fencePost = w === "ice_age" ? "#cbd5e1" : isNight || w === "storm" || w === "apocalypse" ? "#71330e" : "#92400e";
  pxRect(ctx, 0, 56, PARKING_W, 10, fenceBase);
  for (let fx = 4; fx < PARKING_W; fx += 14) {
    pxRect(ctx, fx, 52, 4, 14, fencePost);
    if (isSnowy) {
      pxRect(ctx, fx, 50, 4, 3, "#f8fafc");
    }
    if (w === "ice_age") {
      // Hanging pixel icicles on fence posts
      pxRect(ctx, fx + 1, 66, 2, 4, "#bae6fd");
      pxRect(ctx, fx + 2, 70, 1, 3, "#e0f2fe");
    }
  }

  const bushSway =
    w === "tornado"
      ? Math.round(Math.sin(opts.animTime * 18) * 3) + 3
      : w === "windy"
        ? Math.round(Math.sin(opts.animTime * 9) * 2) + 1
        : 0;
  const bushDark =
    w === "heatwave" || w === "apocalypse"
      ? "#713f12"
      : isNight || w === "storm" || w === "eclipse"
        ? "#14532d"
        : isOvercast
          ? "#166534"
          : "#15803d";
  const bushMid =
    w === "heatwave" || w === "apocalypse"
      ? "#a16207"
      : isNight || w === "storm" || w === "eclipse"
        ? "#166534"
        : isOvercast
          ? "#15803d"
          : "#16a34a";
  const bushHi =
    w === "heatwave"
      ? "#ca8a04"
      : w === "apocalypse"
        ? "#ef4444"
        : isSnowy
          ? "#f8fafc"
          : isNight || w === "storm"
            ? "#15803d"
            : isOvercast
              ? "#22c55e"
              : "#4ade80";
  const bushXs = [10, 44, 82, 118];
  for (const bx of bushXs) {
    pxRect(ctx, bx + bushSway, 52, 20, 12, bushDark);
    pxRect(ctx, bx + 3 + bushSway, 49, 14, 6, bushMid);
    pxRect(ctx, bx + 6 + bushSway, 51, 4, 3, bushHi);
    if (isSnowy) {
      pxRect(ctx, bx + 2, 48, 16, w === "ice_age" ? 6 : 4, "#f8fafc");
      pxRect(ctx, bx, 52, 20, w === "ice_age" ? 4 : 2, "#e0f2fe");
    }
  }

  // #18b Fair Afternoon Fauna: 2 colorful pixel butterflies fluttering over bushes!
  if (isDusk && (w === "clear" || w === "partly_cloudy" || w === "rainbow")) {
    const bFlap = Math.floor(opts.animTime * 9) % 2 === 0;
    const butterflies = [
      { baseX: 30, baseY: 54, col: "#facc15", ampX: 18, sp: 1.3 },
      { baseX: 98, baseY: 50, col: "#38bdf8", ampX: 22, sp: 1.05 },
    ];
    for (const bf of butterflies) {
      const fx = Math.round(bf.baseX + Math.sin(opts.animTime * bf.sp) * bf.ampX);
      const fy = Math.round(bf.baseY + Math.cos(opts.animTime * bf.sp * 2.1) * 5);
      if (bFlap) {
        pxRect(ctx, fx - 2, fy - 1, 2, 2, bf.col);
        pxRect(ctx, fx + 1, fy - 1, 2, 2, bf.col);
        pxRect(ctx, fx, fy, 1, 2, "#0f172a");
      } else {
        pxRect(ctx, fx - 1, fy, 1, 2, bf.col);
        pxRect(ctx, fx + 1, fy, 1, 2, bf.col);
        pxRect(ctx, fx, fy, 1, 2, "#0f172a");
      }
    }
  }

  // #18c Clear Night Fauna: 6 gently blinking golden-lime fireflies over bushes & sidewalk!
  if (isNight && (w === "clear" || w === "partly_cloudy" || w === "windy")) {
    const flies = [
      { x: 20, y: 54, ph: 0.0 },
      { x: 56, y: 48, ph: 1.3 },
      { x: 92, y: 56, ph: 2.5 },
      { x: 126, y: 52, ph: 3.7 },
      { x: 142, y: 88, ph: 4.6 },
      { x: 146, y: 126, ph: 5.4 },
    ];
    for (const fl of flies) {
      const glow = 0.5 + 0.5 * Math.sin(opts.animTime * 3.2 + fl.ph);
      if (glow > 0.35) {
        const fx = Math.round(fl.x + Math.sin(opts.animTime * 1.1 + fl.ph) * 6);
        const fy = Math.round(fl.y + Math.cos(opts.animTime * 1.4 + fl.ph) * 4);
        pxRect(ctx, fx - 1, fy - 1, 4, 4, `rgba(190, 242, 100, ${(glow * 0.28).toFixed(2)})`);
        pxRect(ctx, fx, fy, 2, 2, glow > 0.72 ? "#fef08a" : "#bef264");
      }
    }
  }

  // 1. Asphalt base (below sky & fence)
  pxRect(ctx, 0, 66, PARKING_W, WORLD_H - 66, asphalt);
  for (let gy = 76; gy < WORLD_H; gy += 28) {
    for (let gx = 8; gx < 126; gx += 34) {
      pxRect(ctx, gx + ((gy * 7) % 11), gy, 2, 1, asphaltDark);
    }
  }

  // Snow drifts covering asphalt in Ice Age
  if (w === "ice_age") {
    pxRect(ctx, 0, 66, 130, 16, "rgba(241, 245, 249, 0.72)");
    pxRect(ctx, 4, 210, 118, 22, "rgba(224, 242, 254, 0.45)");
    pxRect(ctx, 8, 355, 110, 18, "rgba(241, 245, 249, 0.65)");
  }

  // 2. Concrete sidewalk along building exterior (x: 132..160)
  pxRect(ctx, 132, 66, 28, WORLD_H - 66, sidewalk);
  pxRect(ctx, 130, 66, 2, WORLD_H - 66, curb);
  for (let sy = 66; sy < WORLD_H; sy += 24) {
    pxRect(ctx, 132, sy, 28, 1, curb);
  }
  pxRect(ctx, 132, 12 * 16 + 2, 28, 28, "#64748b");
  pxRect(ctx, 142, 12 * 16 + 6, 16, 20, "#475569");

  // 3. Yellow parking bay lines (shifted below fence)
  const bayYs = [84, 140, 196, 266, 324];
  const lineCol = isNight || w === "storm" || w === "apocalypse" ? "#ca8a04" : "#eab308";
  for (const by of bayYs) {
    pxRect(ctx, 18, by, 92, 2, lineCol);
  }
  pxRect(ctx, 18, 84, 2, 296, lineCol);

  // 4. #8 Wing-specific parked vehicles + reinforcement arrival car + lunch car!
  const alarmBlink = panicAlarms && Math.floor(opts.animTime * 6) % 2 === 0;
  const allPanicBlink = (w === "apocalypse" || w === "tornado") && Math.floor(opts.animTime * 6) % 2 === 0;
  const wings = opts.activeWings ?? new Set<ZoneId>();

  // Bay 0 (y=100): Gerencia executive dark-navy sedan
  const bossLights = lightsOn || (isNight && wings.has("principal"));
  drawPixelCar(ctx, 38, 100, "#1e3a8a", "#3b82f6", bossLights, alarmBlink);

  // Bay 1 (y=156): Ala Redes / Cisco white IT service van with ladder & blinking antenna!
  const ciscoLights = lightsOn || (isNight && wings.has("cisco"));
  drawPixelCiscoVan(ctx, 37, 156, ciscoLights, allPanicBlink, opts.animTime);

  // Bay 2 (y=212): Ala Odoo ERP compact emerald hatchback (drives out for 12:30 BO lunch!)
  const odooCarX = opts.lunchCarX !== undefined && opts.lunchCarX !== null ? Math.round(opts.lunchCarX) : 38;
  const odooMoving = opts.lunchCarX !== undefined && opts.lunchCarX !== null && Math.abs(odooCarX - 38) > 1;
  if (odooCarX > -52) {
    drawPixelCar(ctx, odooCarX, 212, "#0f766e", "#14b8a6", lightsOn || odooMoving || (isNight && wings.has("odoo")), allPanicBlink);
  }

  // Bay 3 (y=282): Reinforcement / Visitor car arrives dynamically when clones/subagents or demo active!
  if (opts.reinforcementCarX !== undefined && opts.reinforcementCarX !== null && opts.reinforcementCarX > -52) {
    const rx = Math.round(opts.reinforcementCarX);
    const rMoving = Math.abs(rx - 38) > 1;
    drawPixelCar(ctx, rx, 282, "#7c3aed", "#a78bfa", lightsOn || rMoving, allPanicBlink);
  }

  // Snow caps piled neatly on stationary parked car roofs!
  if (isSnowy) {
    const capH = w === "ice_age" ? 10 : 6;
    const snowYs = [100, 156];
    if (!odooMoving && odooCarX > 10) snowYs.push(212);
    if (opts.reinforcementCarX !== undefined && opts.reinforcementCarX !== null && Math.abs(opts.reinforcementCarX - 38) <= 1) {
      snowYs.push(282);
    }
    for (const cy of snowYs) {
      pxRect(ctx, 41, cy + 2, 36, capH, "#f8fafc");
      pxRect(ctx, 43, cy + 2 + capH, 32, 2, "#bae6fd");
    }
  }

  // Bay 4 (y=338): Rincón Creativo magenta Vespa scooter!
  drawPixelCreativeVespa(ctx, 54, 338, lightsOn || (isNight && wings.has("creativo")));
  if (isSnowy) {
    pxRect(ctx, 56, 338, 22, 3, "#f8fafc");
  }

  // 5. Traffic cone (flies away during a Tornado!!) & streetlamp
  if (w !== "tornado") {
    pxRect(ctx, 118, 236, 6, 6, "#f97316");
    pxRect(ctx, 120, 234, 2, 2, "#fed7aa");
  }
  // Streetlamp on sidewalk
  pxRect(ctx, 138, 152, 4, 28, "#1e293b");
  pxRect(ctx, 132, 150, 10, 4, "#475569");
  pxRect(ctx, 133, 154, 6, 3, lightsOn || isDusk ? "#fef08a" : "#cbd5e1");
  if (w === "ice_age") {
    pxRect(ctx, 132, 148, 10, 2, "#f8fafc");
    pxRect(ctx, 133, 157, 2, 5, "#bae6fd");
    pxRect(ctx, 137, 157, 1, 4, "#e0f2fe");
  }
  if (lightsOn || isDusk) {
    pxRect(ctx, 118, 157, 36, 44, "rgba(254, 240, 138, 0.14)");
  }

  // 6. Animated rippling puddles when wet (or drying sparkling puddles during rainbow!)
  if (isWet || w === "rainbow") {
    const puddles =
      w === "rainbow"
        ? [{ x: 88, y: 210, pw: 18, ph: 6 }]
        : [
            { x: 86, y: 208, pw: 26, ph: 9 },
            { x: 24, y: 224, pw: 22, ph: 7 },
            { x: 90, y: 344, pw: 24, ph: 8 },
          ];
    for (let i = 0; i < puddles.length; i++) {
      const p = puddles[i];
      pxRect(ctx, p.x, p.y, p.pw, p.ph, w === "hail" ? "rgba(186, 230, 253, 0.38)" : "rgba(56, 189, 248, 0.30)");
      pxRect(ctx, p.x + 2, p.y + 2, p.pw - 4, p.ph - 4, "rgba(125, 211, 252, 0.22)");
      if (isWet) {
        const phase = Math.floor((opts.animTime * 4 + i * 1.7) % 4);
        const rw = 2 + phase * 3;
        const rx = p.x + Math.floor((p.pw - rw) / 2);
        const ry = p.y + Math.floor(p.ph / 2);
        pxRect(ctx, rx, ry, rw, 1, "rgba(224, 242, 254, 0.72)");
      }
    }
  }
}

/**
 * Foreground exterior weather pass drawn OVER cars & courier in the parking lot
 * so rain, bouncing hail, wind leaves, tornadoes, embers, blizzards, heat shimmer,
 * and fog layers feel genuinely alive and cohesive with the office window.
 */
export function renderParkingLotWeatherOverlay(
  ctx: CanvasRenderingContext2D,
  opts: {
    dayPeriod: DayPeriod;
    weather: WeatherCondition;
    animTime: number;
  },
): void {
  const w = opts.weather;
  const isNight = opts.dayPeriod === "night";
  const stormCycle = opts.animTime % 5.5;
  const lightningFlash =
    (w === "storm" || w === "hail" || w === "apocalypse" || w === "tornado") &&
    (stormCycle < 0.12 || (stormCycle > 0.22 && stormCycle < 0.3));

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, PARKING_W, WORLD_H);
  ctx.clip();

  if (w === "cloudy") {
    pxRect(
      ctx,
      0,
      50,
      PARKING_W,
      WORLD_H - 50,
      isNight ? "rgba(15, 23, 42, 0.18)" : "rgba(71, 85, 105, 0.16)",
    );
  } else if (w === "windy") {
    // Fast horizontal wind streaks & flying leaves across the parking lot!
    for (let i = 0; i < 12; i++) {
      const wx = ((Math.floor(opts.animTime * 155) + i * 47) % (PARKING_W + 40)) - 30;
      const wy = 24 + ((i * 33) % (WORLD_H - 36));
      pxRect(ctx, wx, wy, 14 + (i % 3) * 6, 1, "rgba(241, 245, 249, 0.42)");
    }
    for (let i = 0; i < 14; i++) {
      const lx = ((Math.floor(opts.animTime * (90 + (i % 4) * 18)) + i * 31) % (PARKING_W + 16)) - 8;
      const ly = 54 + ((i * 27 + Math.round(Math.sin(opts.animTime * 5 + i) * 10)) % (WORLD_H - 64));
      pxRect(ctx, lx, ly, 3, 2, i % 3 === 0 ? "#a16207" : "#22c55e");
    }
  } else if (w === "drizzle") {
    // Gentle, sparse, slow fine drizzle drops
    pxRect(ctx, 0, 50, PARKING_W, WORLD_H - 50, "rgba(71, 85, 105, 0.12)");
    for (let i = 0; i < 22; i++) {
      const rx = (((i * 41 + Math.floor(opts.animTime * -14)) % PARKING_W) + PARKING_W) % PARKING_W;
      const ry = (i * 59 + Math.floor(opts.animTime * 72)) % WORLD_H;
      pxRect(ctx, rx, ry, 1, 2, "rgba(186, 230, 253, 0.55)");
    }
  } else if (w === "rain" || w === "storm" || w === "hail") {
    const isStorm = w === "storm" || w === "hail";
    pxRect(
      ctx,
      0,
      0,
      PARKING_W,
      WORLD_H,
      lightningFlash
        ? "rgba(224, 242, 254, 0.28)"
        : isStorm
          ? "rgba(15, 23, 42, 0.24)"
          : "rgba(30, 58, 138, 0.14)",
    );
    const dropCount = isStorm ? 64 : 40;
    const speedY = isStorm ? 210 : 145;
    const speedX = isStorm ? -68 : -34;
    const dropColor = lightningFlash
      ? "rgba(255, 255, 255, 0.92)"
      : isStorm
        ? "rgba(186, 230, 253, 0.78)"
        : "rgba(186, 230, 253, 0.66)";
    for (let i = 0; i < dropCount; i++) {
      const seedX = (i * 37 + (i % 5) * 19) % PARKING_W;
      const seedY = (i * 53 + (i % 7) * 29) % WORLD_H;
      const rx = (((seedX + Math.floor(opts.animTime * speedX)) % PARKING_W) + PARKING_W) % PARKING_W;
      const ry = (seedY + Math.floor(opts.animTime * speedY)) % WORLD_H;
      pxRect(ctx, rx, ry, 1, isStorm ? 6 : 4, dropColor);
      pxRect(ctx, rx - 1, ry + (isStorm ? 5 : 3), 1, 2, dropColor);
    }
    if (w === "hail") {
      // Falling white hailstones + bouncing pixel ice pellets on asphalt & cars!
      for (let i = 0; i < 24; i++) {
        const hx = (((i * 29 + Math.floor(opts.animTime * -45)) % PARKING_W) + PARKING_W) % PARKING_W;
        const hy = (i * 47 + Math.floor(opts.animTime * 235)) % WORLD_H;
        pxRect(ctx, hx, hy, 2, 2, "#ffffff");
        pxRect(ctx, hx + 1, hy + 1, 1, 1, "#bae6fd");
      }
      // Bouncing pellets on ground
      for (let i = 0; i < 10; i++) {
        const bounce = Math.abs(Math.sin(opts.animTime * 11 + i * 1.3));
        const bx = 12 + ((i * 15) % 124);
        const by = 92 + ((i * 31) % 260) - Math.round(bounce * 5);
        pxRect(ctx, bx, by, 2, 2, "#f8fafc");
      }
    }
  } else if (w === "fog" || w === "snow_fog") {
    // Pure drifting mist & dense fog layers (NO snow!)
    const fogAlpha = isNight ? 0.22 : 0.34;
    const bands = [
      { y: 40, h: 28, off: 0 },
      { y: 118, h: 34, off: 40 },
      { y: 218, h: 38, off: 85 },
      { y: 312, h: 34, off: 20 },
    ];
    for (const b of bands) {
      const shift = Math.round(Math.sin(opts.animTime * 0.45 + b.off) * 20);
      pxRect(ctx, -24 + shift, b.y, PARKING_W + 48, b.h, `rgba(226, 232, 240, ${fogAlpha})`);
      pxRect(ctx, 8 - shift, b.y + 7, PARKING_W - 8, Math.floor(b.h / 2), `rgba(248, 250, 252, ${fogAlpha * 0.7})`);
    }
  } else if (w === "snow") {
    // Gentle swaying snowflakes
    for (let i = 0; i < 46; i++) {
      const baseX = (i * 23 + 9) % PARKING_W;
      const sway = Math.round(Math.sin(opts.animTime * 1.7 + i * 0.9) * 6);
      const sx = (((baseX + sway) % PARKING_W) + PARKING_W) % PARKING_W;
      const sy = (i * 37 + Math.floor(opts.animTime * (18 + (i % 3) * 6))) % WORLD_H;
      const sz = i % 3 === 0 ? 2 : 1;
      pxRect(ctx, sx, sy, sz, sz, "rgba(255, 255, 255, 0.92)");
    }
  } else if (w === "ice_age") {
    // Fierce blinding horizontal arctic blizzard!
    pxRect(ctx, 0, 0, PARKING_W, WORLD_H, "rgba(186, 230, 253, 0.18)");
    for (let i = 0; i < 72; i++) {
      const sx = (((i * 29 + Math.floor(opts.animTime * -145)) % PARKING_W) + PARKING_W) % PARKING_W;
      const sy = (i * 43 + Math.floor(opts.animTime * (58 + (i % 3) * 14))) % WORLD_H;
      pxRect(ctx, sx, sy, 4, 2, "rgba(255, 255, 255, 0.92)");
      pxRect(ctx, sx + 4, sy - 1, 2, 1, "rgba(224, 242, 254, 0.72)");
    }
  } else if (w === "heatwave") {
    // Scorching warm wash + rising shimmering heat waves above asphalt & car hoods!
    pxRect(ctx, 0, 50, PARKING_W, WORLD_H - 50, "rgba(251, 146, 60, 0.14)");
    for (let i = 0; i < 12; i++) {
      const hx = 14 + ((i * 19) % 120);
      const rise = (opts.animTime * 18 + i * 11) % 28;
      const hy = 98 + ((i * 29) % 250) - Math.round(rise);
      const wiggle = Math.round(Math.sin(opts.animTime * 6 + i) * 3);
      pxRect(ctx, hx + wiggle, hy, 10, 1, "rgba(254, 240, 138, 0.42)");
      pxRect(ctx, hx - wiggle, hy - 3, 8, 1, "rgba(251, 146, 60, 0.34)");
    }
  } else if (w === "apocalypse") {
    // Volcanic red atmosphere + glowing rising/falling embers & dark ash!
    pxRect(
      ctx,
      0,
      0,
      PARKING_W,
      WORLD_H,
      lightningFlash ? "rgba(254, 202, 202, 0.32)" : "rgba(153, 27, 27, 0.24)",
    );
    for (let i = 0; i < 42; i++) {
      const ex = (((i * 31 + Math.round(Math.sin(opts.animTime * 2.2 + i) * 10) + Math.floor(opts.animTime * -18)) % PARKING_W) + PARKING_W) % PARKING_W;
      const ey = (i * 41 + Math.floor(opts.animTime * (28 + (i % 4) * 9))) % WORLD_H;
      const col = i % 3 === 0 ? "#fef08a" : i % 3 === 1 ? "#f97316" : "#1c1917";
      pxRect(ctx, ex, ey, i % 4 === 0 ? 2 : 1, i % 4 === 0 ? 2 : 1, col);
    }
  } else if (w === "tornado") {
    // Supercell greenish-dark haze + swaying pixel tornado vortex + flying papers & traffic cone!!
    pxRect(
      ctx,
      0,
      0,
      PARKING_W,
      WORLD_H,
      lightningFlash ? "rgba(224, 242, 254, 0.25)" : "rgba(15, 41, 43, 0.24)",
    );
    // Whirling swaying tornado funnel spanning from clouds down onto the parking lot
    const baseCenterX = 82 + Math.round(Math.sin(opts.animTime * 1.4) * 26);
    const segments = 22;
    for (let s = 0; s < segments; s++) {
      const t = s / (segments - 1);
      const sy = 14 + s * 10;
      const sw = Math.max(6, Math.round(46 * (1 - t * 0.82)));
      const wobble = Math.round(Math.sin(opts.animTime * 12 - s * 0.55) * (4 + t * 4));
      const sx = baseCenterX + wobble - Math.floor(sw / 2);
      pxRect(ctx, sx, sy, sw, 11, s % 2 === 0 ? "rgba(71, 85, 105, 0.82)" : "rgba(51, 65, 85, 0.86)");
      pxRect(ctx, sx + 2, sy + 2, Math.max(2, Math.floor(sw * 0.35)), 6, "rgba(148, 163, 184, 0.45)");
    }
    // Swirling debris cloud at base of tornado
    const dustX = baseCenterX - 18 + Math.round(Math.sin(opts.animTime * 14) * 4);
    pxRect(ctx, dustX, 224, 36, 12, "rgba(100, 116, 139, 0.65)");
    // Flying white office papers, leaves, AND the spinning orange traffic cone!
    for (let i = 0; i < 16; i++) {
      const angle = opts.animTime * (4 + (i % 3)) + i * 0.8;
      const orbitR = 14 + (i % 5) * 10;
      const dx = Math.round(baseCenterX + Math.cos(angle) * orbitR);
      const dy = 70 + i * 10 + Math.round(Math.sin(angle * 2) * 5);
      pxRect(ctx, dx, dy, i % 2 === 0 ? 4 : 3, 2, i % 3 === 0 ? "#f8fafc" : "#22c55e");
    }
    // Flying orange traffic cone orbiting the funnel!
    const coneX = Math.round(baseCenterX + Math.cos(opts.animTime * 3.6) * 28);
    const coneY = 172 + Math.round(Math.sin(opts.animTime * 5.2) * 14);
    pxRect(ctx, coneX, coneY, 6, 5, "#f97316");
    pxRect(ctx, coneX + 2, coneY - 2, 2, 2, "#fed7aa");
    // Driving diagonal wind-rain sheets
    for (let i = 0; i < 42; i++) {
      const rx = (((i * 31 + Math.floor(opts.animTime * -140)) % PARKING_W) + PARKING_W) % PARKING_W;
      const ry = (i * 47 + Math.floor(opts.animTime * 175)) % WORLD_H;
      pxRect(ctx, rx, ry, 4, 1, "rgba(186, 230, 253, 0.62)");
    }
  } else if (w === "eclipse") {
    pxRect(ctx, 0, 56, PARKING_W, WORLD_H - 56, "rgba(15, 23, 42, 0.28)");
  } else if (w === "meteor_shower") {
    pxRect(ctx, 0, 56, PARKING_W, WORLD_H - 56, "rgba(30, 16, 56, 0.24)");
  } else if ((w === "clear" || w === "partly_cloudy") && opts.dayPeriod === "afternoon") {
    pxRect(ctx, 0, 56, PARKING_W, WORLD_H - 56, "rgba(251, 146, 60, 0.08)");
  }

  ctx.restore();
}




