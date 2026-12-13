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
  | "explosion_sign";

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
  { id: "copier", x: 10 * 16, y: 11 * 16 - 4, w: 22, h: 20, label: "Fotocopiadora Xerox" },
  { id: "water_cooler", x: 24 * 16 + 2, y: 6 * 16, w: 14, h: 24, label: "Dispensador de Agua" },
  { id: "dundie_shelf", x: 1 * 16 + 2, y: 2 * 16 + 10, w: 28, h: 22, label: "Repisa de Trofeos Dundie" },
  { id: "plant_boss", x: 9 * 16 + 2, y: 3 * 16, w: 14, h: 16, label: "Planta de Gerencia" },
  { id: "plant_cisco", x: 25 * 16 + 2, y: 11 * 16, w: 14, h: 16, label: "Planta Pasillo Cisco" },
  { id: "plant_annex", x: 24 * 16 + 2, y: 22 * 16, w: 14, h: 16, label: "Planta Anexo" },
  { id: "explosion_sign", x: 24 * 16 + 4, y: 8, w: 72, h: 26, label: "Cartel Días Sin Explosiones" },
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
): void {
  const wx = 3 * 16 + 1;
  const wy = 11;
  const ww = 40;
  const wh = 20;

  const stormCycle = animTime % 5.5;
  const lightningFlash =
    weather === "storm" && (stormCycle < 0.12 || (stormCycle > 0.22 && stormCycle < 0.3));

  // 1. Live outdoor sky & animated weather inside back wall window
  ctx.save();
  ctx.beginPath();
  ctx.rect(wx, wy, ww, wh);
  ctx.clip();

  if (lightningFlash) {
    pxRect(ctx, wx, wy, ww, wh, "#e0f2fe");
  } else if (dayPeriod === "night") {
    pxRect(ctx, wx, wy, ww, 11, "#090d1f");
    pxRect(ctx, wx, wy + 11, ww, 9, weather === "storm" ? "#111827" : "#1e293b");
    if (weather === "clear" || weather === "cloudy") {
      // Twinkling stars & crescent moon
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
        const twinkle = Math.floor(animTime * 2 + i) % 3 !== 0;
        if (twinkle) {
          pxRect(ctx, wx + stars[i][0], wy + stars[i][1], 1, 1, i % 2 === 0 ? "#fef08a" : "#e2e8f0");
        }
      }
      pxRect(ctx, wx + 31, wy + 4, 4, 4, "#fef08a");
      pxRect(ctx, wx + 33, wy + 4, 2, 2, "#090d1f");
    }
  } else if (dayPeriod === "afternoon") {
    const overcast = weather === "rain" || weather === "storm";
    pxRect(ctx, wx, wy, ww, 8, overcast ? "#475569" : "#60a5fa");
    pxRect(ctx, wx, wy + 8, ww, 7, overcast ? "#64748b" : "#fb923c");
    pxRect(ctx, wx, wy + 15, ww, 5, overcast ? "#475569" : "#facc15");
    if (weather === "clear") {
      pxRect(ctx, wx + 29, wy + 11, 5, 5, "#fde047");
    }
  } else {
    const overcast = weather === "rain" || weather === "storm" || weather === "snow_fog";
    pxRect(ctx, wx, wy, ww, 10, overcast ? "#64748b" : "#38bdf8");
    pxRect(ctx, wx, wy + 10, ww, 10, overcast ? "#94a3b8" : "#bae6fd");
    if (weather === "clear") {
      pxRect(ctx, wx + 5, wy + 3, 5, 5, "#fef08a");
    }
  }

  // Weather overlays inside window
  if (weather === "cloudy" || weather === "rain" || weather === "storm") {
    const cloudColor =
      weather === "storm" ? "#334155" : dayPeriod === "night" ? "#475569" : weather === "rain" ? "#64748b" : "#f8fafc";
    const c1 = ((animTime * 4) % (ww + 16)) - 12;
    const c2 = ((animTime * 3 + 22) % (ww + 16)) - 12;
    pxRect(ctx, wx + c1, wy + 3, 12, 4, cloudColor);
    pxRect(ctx, wx + c1 + 2, wy + 1, 7, 2, cloudColor);
    pxRect(ctx, wx + c2, wy + 7, 10, 3, cloudColor);
  }

  if (weather === "rain" || weather === "storm") {
    const speed = weather === "storm" ? 42 : 28;
    const dropColor = lightningFlash ? "#ffffff" : "#bae6fd";
    for (let i = 0; i < 10; i++) {
      const rx = ((i * 5 + Math.floor(animTime * 12)) % (ww + 6)) - 3;
      const ry = (Math.floor(animTime * speed) + i * 7) % (wh + 4);
      pxRect(ctx, wx + rx, wy + ry, 1, 2, dropColor);
      pxRect(ctx, wx + rx - 1, wy + ry + 2, 1, 1, dropColor);
    }
  } else if (weather === "snow_fog") {
    // Misty bands + gentle snow/fog flecks
    const fogShift = Math.round(Math.sin(animTime * 0.9) * 4);
    pxRect(ctx, wx, wy + 12, ww, 4, "rgba(226, 232, 240, 0.35)");
    pxRect(ctx, wx + fogShift, wy + 6, ww, 3, "rgba(241, 245, 249, 0.25)");
    for (let i = 0; i < 8; i++) {
      const sx = (i * 6 + Math.round(Math.sin(animTime * 1.8 + i) * 3) + ww) % ww;
      const sy = (Math.floor(animTime * 10) + i * 5) % wh;
      pxRect(ctx, wx + sx, wy + sy, 1, 1, "#ffffff");
    }
  }

  // Semi-open Venetian blind slats over live window so sky & weather peek clearly between slats
  const slatColor = dayPeriod === "night" ? "rgba(203, 213, 225, 0.65)" : "rgba(246, 243, 234, 0.78)";
  for (let sy = wy + 1; sy < wy + wh - 1; sy += 3) {
    pxRect(ctx, wx + 1, sy, ww - 2, 1, slatColor);
  }
  pxRect(ctx, wx + 4, wy + 1, 1, wh - 2, "rgba(214, 207, 194, 0.75)");
  pxRect(ctx, wx + ww - 5, wy + 1, 1, wh - 2, "rgba(214, 207, 194, 0.75)");
  ctx.restore();

  // 2. Ambient indoor lighting based on Bolivia day period
  if (dayPeriod === "afternoon") {
    pxRect(ctx, 0, 0, WORLD_W, WORLD_H, "rgba(251, 146, 60, 0.07)");
  } else if (dayPeriod === "night") {
    ctx.save();
    pxRect(ctx, 0, 0, WORLD_W, WORLD_H, "rgba(15, 23, 42, 0.24)");

    // Warm yellow lamp glow halo over Gerencia desk (6*16, 5*16)
    const bossGrad = ctx.createRadialGradient(6 * 16, 5 * 16, 4, 6 * 16, 5 * 16, 46);
    bossGrad.addColorStop(0, "rgba(250, 204, 21, 0.22)");
    bossGrad.addColorStop(0.55, "rgba(251, 191, 36, 0.09)");
    bossGrad.addColorStop(1, "rgba(250, 204, 21, 0)");
    ctx.fillStyle = bossGrad;
    ctx.fillRect(6 * 16 - 46, 5 * 16 - 46, 92, 92);

    // Subtle green/warm glow over Accounting banker's lamp
    const odooLamp = ctx.createRadialGradient(31 * 16 + 9, 13 * 16 + 4, 2, 31 * 16 + 9, 13 * 16 + 4, 22);
    odooLamp.addColorStop(0, "rgba(74, 222, 128, 0.16)");
    odooLamp.addColorStop(1, "rgba(74, 222, 128, 0)");
    ctx.fillStyle = odooLamp;
    ctx.fillRect(31 * 16 - 13, 13 * 16 - 18, 44, 44);

    // Subtle cyan monitor light pools at active monitors
    for (const mon of activeMonitors) {
      const mx = mon.x + 5;
      const my = mon.y + 4;
      const monGrad = ctx.createRadialGradient(mx, my, 2, mx, my, 20);
      monGrad.addColorStop(0, "rgba(56, 189, 248, 0.2)");
      monGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = monGrad;
      ctx.fillRect(mx - 20, my - 20, 40, 40);
    }
    ctx.restore();
  }

  if (lightningFlash) {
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
): void {
  pxRect(ctx, startX, y, count * step, 1, "rgba(30, 41, 59, 0.45)");
  for (let i = 0; i < count; i++) {
    const bx = startX + i * step;
    const color = palette[i % palette.length];
    pxRect(ctx, bx, y + 1, Math.max(2, step - 2), 2, color);
    pxRect(ctx, bx + 1, y + 3, Math.max(1, step - 4), 1, color);
  }
}

function drawTajiboCluster(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  pxRect(ctx, x, y + 1, 3, 2, "#ec4899");
  pxRect(ctx, x + 1, y, 2, 2, "#f472b6");
  pxRect(ctx, x + 2, y + 1, 1, 1, "#fdf2f8");
}

function drawCardboardDecoBox(ctx: CanvasRenderingContext2D, x: number, y: number, accentPalette: string[]): void {
  pxRect(ctx, x, y + 2, 12, 8, "#b45309");
  pxRect(ctx, x + 1, y + 1, 10, 2, "#78350f"); // Open interior
  pxRect(ctx, x - 1, y + 1, 3, 2, "#d97706"); // Left flap
  pxRect(ctx, x + 10, y + 1, 3, 2, "#d97706"); // Right flap
  // Festive ribbons peeking out of box
  pxRect(ctx, x + 2, y, 3, 2, accentPalette[0] ?? "#22c55e");
  pxRect(ctx, x + 6, y - 1, 3, 3, accentPalette[1] ?? "#facc15");
  pxRect(ctx, x + 4, y + 4, 4, 2, "#fde68a");
}

/**
 * Draws progressive decorating boxes/garlands or full Bolivian/Camba & international seasonal office decor.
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
        ? ["#16a34a", "#ffffff", "#f472b6"]
        : eventId === "patria_bo_6ago"
          ? ["#dc2626", "#facc15", "#16a34a"]
          : eventId === "navidad"
            ? ["#ef4444", "#22c55e", "#facc15"]
            : ["#38bdf8", "#facc15", "#f472b6"];

    // Open cardboard decoration boxes near reception & hallway
    drawCardboardDecoBox(ctx, 4 * 16 + 1, 13 * 16 + 2, previewPalette);
    drawCardboardDecoBox(ctx, 13 * 16 + 2, 9 * 16 + 2, previewPalette);

    // Half-strung garlands while decorators are putting things up
    drawBuntingLine(ctx, 1 * 16 + 6, 9 * 16 + 2, 7, 6, previewPalette);
    drawBuntingLine(ctx, 14 * 16 + 6, 8 * 16 + 2, 6, 6, previewPalette);
    return;
  }

  // phase === "decorated"
  if (eventId === "santa_cruz_24sep") {
    // Estilo Camba: Verde-Blanco-Verde Cruceño bunting banners
    const camba = ["#16a34a", "#ffffff", "#16a34a"];
    drawBuntingLine(ctx, 1 * 16 + 4, 9 * 16 + 1, 16, 6, camba);
    drawBuntingLine(ctx, 14 * 16 + 4, 8 * 16 + 1, 22, 6, camba);
    drawBuntingLine(ctx, 28 * 16 + 4, 9 * 16 + 1, 16, 6, camba);

    // Mini Cruceño desk flag on reception counter
    pxRect(ctx, 7 * 16 + 10, 14 * 16 - 9, 1, 9, "#94a3b8");
    pxRect(ctx, 7 * 16 + 11, 14 * 16 - 9, 6, 2, "#16a34a");
    pxRect(ctx, 7 * 16 + 11, 14 * 16 - 7, 6, 1, "#ffffff");
    pxRect(ctx, 7 * 16 + 11, 14 * 16 - 6, 6, 2, "#16a34a");

    // Tiny Sombrero de Saó on reception desk corner!
    pxRect(ctx, 5 * 16 + 3, 12 * 16 + 3, 9, 2, "#fde68a");
    pxRect(ctx, 5 * 16 + 5, 12 * 16, 5, 3, "#fef3c7");
    pxRect(ctx, 5 * 16 + 5, 12 * 16 + 2, 5, 1, "#16a34a");

    // Vibrant pink Tajibo / Toborochi flower clusters on reception counter & hallway planters
    pxRect(ctx, 8 * 16 + 3, 13 * 16 + 12, 4, 4, "#92400e");
    drawTajiboCluster(ctx, 8 * 16 + 1, 13 * 16 + 9);
    drawTajiboCluster(ctx, 8 * 16 + 5, 13 * 16 + 10);
    drawTajiboCluster(ctx, 9 * 16 + 3, 3 * 16 + 1);
    drawTajiboCluster(ctx, 9 * 16 + 7, 3 * 16);
    drawTajiboCluster(ctx, 1 * 16 + 3, 11 * 16 + 1);
    drawTajiboCluster(ctx, 25 * 16 + 3, 11 * 16 + 1);
    drawTajiboCluster(ctx, 25 * 16 + 7, 11 * 16);
    drawTajiboCluster(ctx, 24 * 16 + 3, 22 * 16 + 1);
    drawTajiboCluster(ctx, 24 * 16 + 7, 22 * 16);
  } else if (eventId === "patria_bo_6ago") {
    const tricolor = ["#dc2626", "#facc15", "#16a34a"];
    drawBuntingLine(ctx, 1 * 16 + 4, 9 * 16 + 1, 16, 6, tricolor);
    drawBuntingLine(ctx, 14 * 16 + 4, 8 * 16 + 1, 22, 6, tricolor);
    drawBuntingLine(ctx, 28 * 16 + 4, 9 * 16 + 1, 16, 6, tricolor);

    // Mini Bolivian tricolor desk flag in reception
    pxRect(ctx, 7 * 16 + 10, 14 * 16 - 9, 1, 9, "#94a3b8");
    pxRect(ctx, 7 * 16 + 11, 14 * 16 - 9, 6, 2, "#dc2626");
    pxRect(ctx, 7 * 16 + 11, 14 * 16 - 7, 6, 2, "#facc15");
    pxRect(ctx, 7 * 16 + 11, 14 * 16 - 5, 6, 2, "#16a34a");
  } else if (eventId === "carnaval_bo") {
    const streamers = ["#ec4899", "#facc15", "#38bdf8", "#4ade80", "#fb923c"];
    drawBuntingLine(ctx, 1 * 16 + 4, 9 * 16 + 1, 18, 5, streamers);
    drawBuntingLine(ctx, 14 * 16 + 4, 8 * 16 + 1, 25, 5, streamers);
    drawBuntingLine(ctx, 28 * 16 + 4, 9 * 16 + 1, 18, 5, streamers);

    // Confetti pixels in reception & break room
    for (let i = 0; i < 16; i++) {
      const cx = i < 8 ? 2 * 16 + ((i * 13) % 96) : 26 * 16 + ((i * 17) % 160);
      const cy = i < 8 ? 11 * 16 + ((i * 11) % 64) : 4 * 16 + ((i * 9) % 56);
      const drift = (twinkle + i) % 2;
      pxRect(ctx, cx, cy + drift, 2, 1, streamers[i % streamers.length]);
    }
  } else if (eventId === "ano_nuevo_andino") {
    const wiphala = ["#ffffff", "#facc15", "#fb923c", "#dc2626", "#9333ea", "#2563eb", "#16a34a"];
    // Wiphala checkerboard banner along conference & reception partitions
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 14; col++) {
        pxRect(ctx, 14 * 16 + 10 + col * 6, 8 * 16 + 1 + row * 3, 6, 3, wiphala[(col + row) % wiphala.length]);
      }
      for (let col = 0; col < 10; col++) {
        pxRect(ctx, 1 * 16 + 8 + col * 6, 9 * 16 + 1 + row * 3, 6, 3, wiphala[(col + row) % wiphala.length]);
      }
    }
    // Warm golden Inti sun medallion on top wall divider
    const sx = 10 * 16 + 8;
    const sy = 14;
    pxRect(ctx, sx - 5, sy - 5, 10, 10, "#d97706");
    pxRect(ctx, sx - 4, sy - 4, 8, 8, "#facc15");
    pxRect(ctx, sx - 2, sy - 2, 4, 4, twinkle % 2 === 0 ? "#fef08a" : "#fde047");
  } else if (eventId === "dia_trabajo") {
    const workPalette = ["#2563eb", "#facc15", "#1d4ed8"];
    drawBuntingLine(ctx, 14 * 16 + 4, 8 * 16 + 1, 22, 6, workPalette);
    drawBuntingLine(ctx, 28 * 16 + 4, 9 * 16 + 1, 16, 6, workPalette);
    // Mini coffee thermos + treat tray in break room
    pxRect(ctx, 32 * 16 + 2, 6 * 16 + 3, 10, 6, "#e2e8f0");
    pxRect(ctx, 32 * 16 + 3, 6 * 16 + 1, 4, 5, "#2563eb"); // Thermos
    pxRect(ctx, 32 * 16 + 8, 6 * 16 + 4, 3, 3, "#f59e0b"); // Pastry
    pxRect(ctx, 36 * 16 + 4, 6 * 16 + 4, 6, 4, "#fde68a");
  } else if (eventId === "halloween") {
    const glow = twinkle % 3 === 0 ? "#fef08a" : "#facc15";
    // Carved glowing jack-o'-lantern pumpkins at reception & Cisco corner
    const pumpkins = [
      { x: 4 * 16 + 3, y: 14 * 16 + 3 },
      { x: 21 * 16 + 6, y: 12 * 16 + 3 },
    ];
    for (const p of pumpkins) {
      pxRect(ctx, p.x + 3, p.y - 2, 2, 2, "#15803d");
      pxRect(ctx, p.x, p.y, 9, 7, "#f97316");
      pxRect(ctx, p.x + 1, p.y + 1, 7, 5, "#ea580c");
      pxRect(ctx, p.x + 2, p.y + 2, 2, 1, glow);
      pxRect(ctx, p.x + 5, p.y + 2, 2, 1, glow);
      pxRect(ctx, p.x + 2, p.y + 4, 5, 1, glow);
    }
    // Subtle corner cobwebs
    pxRect(ctx, 14, 8, 10, 1, "rgba(241, 245, 249, 0.55)");
    pxRect(ctx, 14, 8, 1, 10, "rgba(241, 245, 249, 0.55)");
    pxRect(ctx, 15, 10, 6, 1, "rgba(241, 245, 249, 0.4)");
    pxRect(ctx, 16, 12, 3, 1, "rgba(241, 245, 249, 0.35)");
    pxRect(ctx, WORLD_W - 24, 8, 10, 1, "rgba(241, 245, 249, 0.55)");
    pxRect(ctx, WORLD_W - 15, 8, 1, 10, "rgba(241, 245, 249, 0.55)");
    pxRect(ctx, WORLD_W - 21, 11, 5, 1, "rgba(241, 245, 249, 0.4)");
  } else if (eventId === "navidad") {
    // Holly garlands with twinkling lights
    const lights = ["#ef4444", "#facc15", "#38bdf8", "#f472b6"];
    for (const seg of [
      { sx: 1 * 16 + 4, y: 9 * 16 + 1, w: 6 * 16 },
      { sx: 14 * 16 + 4, y: 8 * 16 + 1, w: 8 * 16 + 8 },
      { sx: 28 * 16 + 4, y: 9 * 16 + 1, w: 7 * 16 },
    ]) {
      pxRect(ctx, seg.sx, seg.y, seg.w, 3, "#15803d");
      for (let lx = seg.sx + 2; lx < seg.sx + seg.w - 2; lx += 8) {
        const idx = Math.floor(lx / 8);
        pxRect(ctx, lx, seg.y + 1, 2, 2, (twinkle + idx) % 2 === 0 ? lights[idx % lights.length] : "#166534");
      }
    }

    // Pixel Christmas tree in reception corner (1*16+4, 15*16)
    const tx = 1 * 16 + 4;
    const ty = 15 * 16;
    pxRect(ctx, tx + 4, ty + 11, 3, 4, "#78350f"); // Trunk
    pxRect(ctx, tx, ty + 7, 11, 4, "#15803d");
    pxRect(ctx, tx + 1, ty + 3, 9, 4, "#16a34a");
    pxRect(ctx, tx + 3, ty - 1, 5, 4, "#22c55e");
    pxRect(ctx, tx + 4, ty - 4, 3, 3, "#facc15"); // Star
    // Twinkling tree lights
    pxRect(ctx, tx + 2, ty + 8, 2, 2, twinkle % 2 === 0 ? "#ef4444" : "#facc15");
    pxRect(ctx, tx + 7, ty + 8, 2, 2, twinkle % 2 === 0 ? "#38bdf8" : "#f472b6");
    pxRect(ctx, tx + 3, ty + 4, 2, 2, twinkle % 2 === 1 ? "#facc15" : "#38bdf8");
    pxRect(ctx, tx + 6, ty + 1, 2, 2, twinkle % 2 === 1 ? "#f472b6" : "#ef4444");
  } else if (eventId === "ano_nuevo") {
    const goldSilver = ["#facc15", "#e2e8f0", "#fef08a"];
    drawBuntingLine(ctx, 1 * 16 + 4, 9 * 16 + 1, 16, 6, goldSilver);
    drawBuntingLine(ctx, 14 * 16 + 4, 8 * 16 + 1, 22, 6, goldSilver);
    drawBuntingLine(ctx, 28 * 16 + 4, 9 * 16 + 1, 16, 6, goldSilver);

    // Sparkling midnight confetti stars
    const stars = [
      [3 * 16, 12 * 16],
      [7 * 16, 15 * 16],
      [15 * 16, 4 * 16],
      [20 * 16, 7 * 16],
      [29 * 16, 5 * 16],
      [35 * 16, 7 * 16],
      [12 * 16, 13 * 16],
    ];
    for (let i = 0; i < stars.length; i++) {
      if ((twinkle + i) % 3 !== 0) {
        const [sx, sy] = stars[i];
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
  animTime: number;
}

/**
 * Draws dynamic wing-specific props: Odoo folder stacks & OK stamp, Pam's easel artwork variations,
 * Cisco rack alert border, bloomed flowers on watered plants, and the rare Jello stapler prank.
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
}


