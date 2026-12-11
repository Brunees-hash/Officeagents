import type { AutomationPropType, ZoneId } from "../server/types.js";

export const TILE_SIZE = 16;
export const GRID_COLS = 40;
export const GRID_ROWS = 25;
export const WORLD_W = GRID_COLS * TILE_SIZE; // 640
export const WORLD_H = GRID_ROWS * TILE_SIZE; // 400

export type Facing = "down" | "up" | "left" | "right";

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

function drawBlindsWindow(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  pxRect(ctx, x, y, w, h, "#6e6559");
  pxRect(ctx, x + 1, y + 1, w - 2, h - 2, "#b8d4e8");
  // Venetian horizontal blinds slats
  for (let sy = y + 2; sy < y + h - 2; sy += 3) {
    pxRect(ctx, x + 2, sy, w - 4, 2, "#f6f3ea");
  }
  // Vertical blind strings
  pxRect(ctx, x + 5, y + 2, 1, h - 4, "#d6cfc2");
  pxRect(ctx, x + w - 6, y + 2, 1, h - 4, "#d6cfc2");
}

function drawPixelDesk(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  tilesWide: number,
  woodMain = "#b8824c",
  woodDark = "#85592e",
): void {
  const x = tx * 16;
  const y = ty * 16;
  const w = tilesWide * 16;
  // Drop shadow
  pxRect(ctx, x + 1, y + 14, w, 4, "rgba(0,0,0,0.22)");
  // Desk top surface
  pxRect(ctx, x, y + 1, w, 10, woodMain);
  pxRect(ctx, x, y, w, 1, "#d5a26d");
  // Front modesty panel
  pxRect(ctx, x, y + 11, w, 5, woodDark);
  pxRect(ctx, x + 2, y + 12, 4, 3, "#694421");
  pxRect(ctx, x + w - 6, y + 12, 4, 3, "#694421");
}

function drawPixelPlant(ctx: CanvasRenderingContext2D, tx: number, ty: number): void {
  const x = tx * 16 + 3;
  const y = ty * 16 + 2;
  pxRect(ctx, x + 1, y + 11, 8, 2, "rgba(0,0,0,0.2)");
  pxRect(ctx, x + 2, y + 7, 6, 5, "#b45309");
  pxRect(ctx, x + 1, y + 6, 8, 2, "#92400e");
  pxRect(ctx, x + 2, y + 1, 6, 6, "#15803d");
  pxRect(ctx, x, y + 2, 10, 4, "#16a34a");
  pxRect(ctx, x + 3, y - 1, 4, 4, "#22c55e");
}

/**
 * Pre-renders the entire static Dunder Mifflin Scranton 2D pixel office
 * onto an offscreen 640x400 canvas so runtime frames run at 60 FPS effortlessly.
 */
export function createStaticOfficeCanvas(isDark: boolean): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = WORLD_W;
  canvas.height = WORLD_H;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;

  // 1. Base bullpen commercial speckled carpet (classic Scranton grey-taupe)
  const carpetA = isDark ? "#2a303c" : "#aca79c";
  const carpetB = isDark ? "#252b36" : "#a39e93";
  const speckle = isDark ? "#343c4a" : "#b7b2a7";

  for (let ty = 0; ty < GRID_ROWS; ty++) {
    for (let tx = 0; tx < GRID_COLS; tx++) {
      pxRect(ctx, tx * 16, ty * 16, 16, 16, (tx + ty) % 2 === 0 ? carpetA : carpetB);
      pxRect(ctx, tx * 16 + ((tx * 7) % 13), ty * 16 + ((ty * 5) % 13), 2, 1, speckle);
      pxRect(ctx, tx * 16 + ((tx * 3 + 5) % 14), ty * 16 + ((ty * 11 + 3) % 14), 1, 2, speckle);
    }
  }

  // 2. Zone-specific floor carpets & tiles
  // Michael's Office executive blue-slate carpet (x: 1..9, y: 3..8)
  for (let ty = 3; ty <= 8; ty++) {
    for (let tx = 1; tx <= 9; tx++) {
      pxRect(ctx, tx * 16, ty * 16, 16, 16, (tx + ty) % 2 === 0 ? "#4e647a" : "#485d72");
      pxRect(ctx, tx * 16 + 3, ty * 16 + 4, 2, 1, "#5c748c");
    }
  }
  // Rug under Michael's guest area
  pxRect(ctx, 3 * 16 + 4, 6 * 16 + 4, 5 * 16 - 8, 2 * 16, "#7c3f38");
  pxRect(ctx, 3 * 16 + 6, 6 * 16 + 6, 5 * 16 - 12, 2 * 16 - 4, "#985047");

  // Conference Room warm tweed carpet (x: 11..22, y: 3..7)
  for (let ty = 3; ty <= 7; ty++) {
    for (let tx = 11; tx <= 22; tx++) {
      pxRect(ctx, tx * 16, ty * 16, 16, 16, (tx + ty) % 2 === 0 ? "#7c776b" : "#746f63");
    }
  }

  // Break Room / Kitchen checkerboard linoleum tiles (x: 24..38, y: 3..8)
  for (let ty = 3; ty <= 8; ty++) {
    for (let tx = 24; tx <= 38; tx++) {
      for (let sy = 0; sy < 2; sy++) {
        for (let sx = 0; sx < 2; sx++) {
          const light = (tx * 2 + sx + ty * 2 + sy) % 2 === 0;
          pxRect(
            ctx,
            tx * 16 + sx * 8,
            ty * 16 + sy * 8,
            8,
            8,
            light ? (isDark ? "#4a4e57" : "#e5dfd2") : isDark ? "#393d46" : "#cbc3b3",
          );
        }
      }
    }
  }

  // Accounting / Odoo ERP subtle sage-tinted carpet mat (x: 27..38, y: 11..17)
  for (let ty = 11; ty <= 17; ty++) {
    for (let tx = 27; tx <= 38; tx++) {
      pxRect(ctx, tx * 16, ty * 16, 16, 16, (tx + ty) % 2 === 0 ? (isDark ? "#273838" : "#9ba69e") : isDark ? "#233232" : "#939e96");
    }
  }

  // Rincón Creativo warm wood-laminate art studio floor (x: 1..12, y: 19..23)
  for (let ty = 19; ty <= 23; ty++) {
    for (let tx = 1; tx <= 12; tx++) {
      pxRect(ctx, tx * 16, ty * 16, 16, 16, "#b68c60");
      pxRect(ctx, tx * 16, ty * 16 + 7, 16, 1, "#9c7349");
      pxRect(ctx, tx * 16, ty * 16 + 15, 16, 1, "#9c7349");
      pxRect(ctx, tx * 16 + ((ty % 2) * 8), ty * 16, 1, 8, "#9c7349");
    }
  }

  // 3. Top Back Wall (Dunder Mifflin Scranton beige paint + dark walnut wainscoting)
  const wallTop = isDark ? "#3b3a36" : "#dfd7c5";
  const wallPanel = isDark ? "#2b241d" : "#6f5339";
  const wallCap = "#3e2b1b";

  pxRect(ctx, 0, 0, WORLD_W, 8, wallCap);
  pxRect(ctx, 0, 8, WORLD_W, 28, wallTop);
  pxRect(ctx, 0, 36, WORLD_W, 12, wallPanel);
  pxRect(ctx, 0, 47, WORLD_W, 2, "#291c11");

  // Outer side & bottom walls
  pxRect(ctx, 0, 0, 14, WORLD_H, wallCap);
  pxRect(ctx, WORLD_W - 14, 0, 14, WORLD_H, wallCap);
  pxRect(ctx, 0, WORLD_H - 12, WORLD_W, 12, wallCap);

  // Back wall frosted windows with Venetian blinds + posters
  drawBlindsWindow(ctx, 3 * 16, 10, 42, 22);
  // Michael's "Seyko Timepiece" framed certificate
  pxRect(ctx, 7 * 16 + 4, 12, 18, 14, "#5c3d22");
  pxRect(ctx, 7 * 16 + 6, 14, 14, 10, "#fdf8e8");
  pxRect(ctx, 7 * 16 + 8, 17, 10, 2, "#94a3b8");
  pxRect(ctx, 7 * 16 + 9, 20, 6, 2, "#eab308");

  // Conference Room Whiteboard on back wall (with iconic pyramid / chart!)
  pxRect(ctx, 14 * 16, 10, 72, 24, "#64748b");
  pxRect(ctx, 14 * 16 + 2, 12, 68, 20, "#ffffff");
  pxRect(ctx, 14 * 16 + 8, 26, 16, 2, "#2563eb");
  pxRect(ctx, 14 * 16 + 11, 21, 10, 2, "#2563eb");
  pxRect(ctx, 14 * 16 + 14, 16, 4, 2, "#2563eb");
  // Red "DON'T" circle slash Easter egg on whiteboard
  pxRect(ctx, 14 * 16 + 42, 16, 12, 10, "#ef4444");
  pxRect(ctx, 14 * 16 + 44, 18, 8, 6, "#ffffff");
  pxRect(ctx, 14 * 16 + 45, 20, 6, 2, "#ef4444");

  // Dunder Mifflin / AI OFFICE Sign near entrance / top wall
  pxRect(ctx, 11 * 16 + 4, 12, 34, 16, "#1e3a5f");
  pxRect(ctx, 11 * 16 + 6, 15, 30, 3, "#ffffff");
  pxRect(ctx, 11 * 16 + 10, 21, 22, 2, "#93c5fd");

  // 4. Interior Room Divider Walls & Glass Partitions with Blinds!
  // Vertical wall between Michael's Office & Conference Room (tx = 10, ty = 2..9)
  pxRect(ctx, 10 * 16 + 2, 2 * 16, 12, 8 * 16, "#5c4430");
  pxRect(ctx, 10 * 16 + 4, 2 * 16, 8, 8 * 16, "#cbbba4");

  // Michael's Office front glass partition with Venetian blinds (tx = 1..7, ty = 9)
  pxRect(ctx, 1 * 16, 9 * 16 + 2, 7 * 16, 12, "#5c4430");
  drawBlindsWindow(ctx, 1 * 16 + 4, 9 * 16 + 3, 46, 10);
  drawBlindsWindow(ctx, 4 * 16 + 6, 9 * 16 + 3, 44, 10);
  // Doorway threshold (tx = 8..9, ty = 9)
  pxRect(ctx, 8 * 16, 9 * 16 + 6, 32, 4, "#8a6845");

  // Conference Room vertical wall (tx = 23, ty = 2..8) & front glass blinds wall (tx = 11..23, ty = 8)
  pxRect(ctx, 23 * 16 + 2, 2 * 16, 12, 7 * 16, "#5c4430");
  pxRect(ctx, 23 * 16 + 4, 2 * 16, 8, 7 * 16, "#cbbba4");
  // Conference doorway at tx = 12..13, glass blinds at tx = 14..22
  pxRect(ctx, 11 * 16, 8 * 16 + 2, 16, 12, "#5c4430");
  pxRect(ctx, 12 * 16, 8 * 16 + 6, 32, 4, "#8a6845");
  pxRect(ctx, 14 * 16, 8 * 16 + 2, 9 * 16, 12, "#5c4430");
  drawBlindsWindow(ctx, 14 * 16 + 4, 8 * 16 + 3, 62, 10);
  drawBlindsWindow(ctx, 18 * 16 + 6, 8 * 16 + 3, 62, 10);

  // Break Room front wall (tx = 24..38, ty = 9, doorway at tx = 26..27)
  pxRect(ctx, 24 * 16, 9 * 16 + 2, 2 * 16, 12, "#5c4430");
  pxRect(ctx, 26 * 16, 9 * 16 + 6, 32, 4, "#8a6845");
  pxRect(ctx, 28 * 16, 9 * 16 + 2, 11 * 16, 12, "#5c4430");
  drawBlindsWindow(ctx, 29 * 16, 9 * 16 + 3, 72, 10);

  // 5. Furniture — Michael's Office (Escritorio Principal)
  // Credenza + Golden Dundie Trophy!
  pxRect(ctx, 1 * 16 + 4, 3 * 16 + 2, 22, 14, "#7c512b");
  pxRect(ctx, 1 * 16 + 11, 3 * 16 - 5, 6, 2, "#ca8a04"); // Dundie base
  pxRect(ctx, 1 * 16 + 13, 3 * 16 - 11, 2, 6, "#facc15"); // Dundie figure!
  pxRect(ctx, 1 * 16 + 12, 3 * 16 - 13, 4, 3, "#fef08a");
  // Michael's Executive Desk (tx: 4..7, ty: 5)
  drawPixelDesk(ctx, 4, 5, 4, "#a66d3b", "#734822");
  // "World's Best Boss" white mug on Michael's desk
  pxRect(ctx, 7 * 16 - 7, 5 * 16 + 3, 4, 5, "#ffffff");
  pxRect(ctx, 7 * 16 - 6, 5 * 16 + 5, 2, 1, "#2563eb");
  // Two guest chairs in front of Michael's desk
  pxRect(ctx, 4 * 16 + 3, 7 * 16 + 3, 10, 9, "#7f1d1d");
  pxRect(ctx, 7 * 16 + 3, 7 * 16 + 3, 10, 9, "#7f1d1d");
  drawPixelPlant(ctx, 9, 3);

  // 6. Furniture — Conference Room
  // Long Mahogany Conference Table (tx: 15..20, ty: 5..6)
  pxRect(ctx, 15 * 16 + 2, 5 * 16 + 3, 6 * 16 - 4, 28, "rgba(0,0,0,0.22)");
  pxRect(ctx, 15 * 16, 5 * 16, 6 * 16, 26, "#8c5230");
  pxRect(ctx, 15 * 16 + 2, 5 * 16 + 2, 6 * 16 - 4, 22, "#a3633d");
  // Papers on conference table
  pxRect(ctx, 16 * 16 + 6, 5 * 16 + 8, 8, 10, "#f8fafc");
  pxRect(ctx, 18 * 16 + 10, 5 * 16 + 10, 10, 8, "#f8fafc");
  // Conference chairs around table
  for (const cx of [16, 18, 20]) {
    pxRect(ctx, cx * 16 + 3, 4 * 16 + 6, 10, 7, "#334155");
    pxRect(ctx, cx * 16 + 3, 6 * 16 + 13, 10, 7, "#334155");
  }
  // Rolling TV Cart (tx: 21..22, ty: 3) — screen animated at runtime with DVD logo!
  pxRect(ctx, 21 * 16 + 4, 3 * 16 - 6, 24, 18, "#1e293b");
  pxRect(ctx, 21 * 16 + 6, 3 * 16 - 4, 20, 13, "#090d16");

  // 7. Furniture — Break Room & Kitchen!
  // Blue Drink Vending Machine (tx: 25..26, ty: 3)
  pxRect(ctx, 25 * 16 + 2, 2 * 16 + 6, 20, 26, "#1d4ed8");
  pxRect(ctx, 25 * 16 + 4, 2 * 16 + 9, 12, 16, "#38bdf8");
  pxRect(ctx, 25 * 16 + 18, 2 * 16 + 11, 2, 8, "#facc15");
  pxRect(ctx, 25 * 16 + 6, 2 * 16 + 27, 10, 3, "#0f172a");
  // Glass Snack Vending Machine (tx: 27..28, ty: 3)
  pxRect(ctx, 27 * 16, 2 * 16 + 6, 22, 26, "#334155");
  pxRect(ctx, 27 * 16 + 3, 2 * 16 + 9, 14, 15, "#1e293b");
  // Pixel chip bags inside vending machine!
  pxRect(ctx, 27 * 16 + 4, 2 * 16 + 10, 3, 4, "#ef4444");
  pxRect(ctx, 27 * 16 + 8, 2 * 16 + 10, 3, 4, "#f59e0b");
  pxRect(ctx, 27 * 16 + 12, 2 * 16 + 10, 3, 4, "#22c55e");
  pxRect(ctx, 27 * 16 + 4, 2 * 16 + 16, 3, 4, "#3b82f6");
  pxRect(ctx, 27 * 16 + 8, 2 * 16 + 16, 3, 4, "#ec4899");
  pxRect(ctx, 27 * 16 + 12, 2 * 16 + 16, 3, 4, "#eab308");

  // Kitchen Counter + Sink + Microwave + Coffee Maker (tx: 30..35, ty: 3)
  pxRect(ctx, 30 * 16, 3 * 16, 6 * 16, 15, "#d6d3cd");
  pxRect(ctx, 30 * 16, 3 * 16 + 10, 6 * 16, 6, "#8c7a6b");
  // Sink
  pxRect(ctx, 30 * 16 + 6, 3 * 16 + 2, 14, 7, "#94a3b8");
  // Microwave
  pxRect(ctx, 31 * 16 + 10, 3 * 16 - 4, 14, 10, "#e2e8f0");
  pxRect(ctx, 31 * 16 + 12, 3 * 16 - 2, 8, 6, "#334155");
  // Iconic Office Coffee Maker Station (tx: 33, ty: 3)
  pxRect(ctx, 33 * 16 + 2, 3 * 16 - 7, 12, 14, "#1e293b");
  pxRect(ctx, 33 * 16 + 4, 3 * 16 - 1, 7, 6, "#451a03"); // Full pot of coffee!
  pxRect(ctx, 33 * 16 + 11, 3 * 16 - 5, 2, 2, "#ef4444"); // Power LED
  // Stack of clean white mugs next to coffee maker
  pxRect(ctx, 34 * 16 + 2, 3 * 16 + 2, 4, 4, "#ffffff");
  pxRect(ctx, 34 * 16 + 7, 3 * 16 + 2, 4, 4, "#ffffff");

  // White Office Refrigerator (tx: 36..37, ty: 3)
  pxRect(ctx, 36 * 16 + 2, 2 * 16 + 6, 22, 26, "#f1f5f9");
  pxRect(ctx, 36 * 16 + 2, 2 * 16 + 17, 22, 1, "#94a3b8");
  pxRect(ctx, 36 * 16 + 20, 2 * 16 + 10, 2, 5, "#94a3b8");
  pxRect(ctx, 36 * 16 + 20, 2 * 16 + 20, 2, 7, "#94a3b8");
  //Sticky notes/magnets on fridge
  pxRect(ctx, 36 * 16 + 6, 2 * 16 + 10, 4, 4, "#fef08a");
  pxRect(ctx, 36 * 16 + 12, 2 * 16 + 11, 4, 3, "#fca5a5");

  // Water Cooler (tx: 24, ty: 6..7)
  pxRect(ctx, 24 * 16 + 3, 6 * 16 + 10, 10, 14, "#e2e8f0");
  pxRect(ctx, 24 * 16 + 4, 6 * 16 + 1, 8, 10, "#60a5fa"); // Blue water jug!
  pxRect(ctx, 24 * 16 + 6, 6 * 16 + 3, 2, 6, "#bae6fd");

  // Round Break Tables (tx: 32, ty: 6 and tx: 36, ty: 6)
  for (const bx of [32, 36]) {
    pxRect(ctx, bx * 16 + 1, 6 * 16 + 2, 14, 12, "#d6cfc4");
    pxRect(ctx, bx * 16 + 3, 6 * 16, 10, 16, "#d6cfc4");
    pxRect(ctx, bx * 16 + 6, 6 * 16 + 14, 4, 4, "#64748b");
  }

  // 8. Reception Desk & Xerox Copier (tx: 1..10, ty: 11..16)
  // Main Entrance Wooden Door on left wall
  pxRect(ctx, 2, 12 * 16 + 6, 12, 24, "#92572a");
  pxRect(ctx, 11, 13 * 16 + 2, 2, 3, "#facc15");
  // Waiting Couch (tx: 2..3, ty: 14)
  pxRect(ctx, 2 * 16, 14 * 16 + 2, 30, 13, "#6b4435");
  pxRect(ctx, 2 * 16 + 2, 14 * 16 + 5, 26, 8, "#855846");
  // Curved Wood Reception Desk (tx: 5..8, ty: 12..14)
  pxRect(ctx, 5 * 16, 12 * 16, 4 * 16, 12, "#b8824c");
  pxRect(ctx, 8 * 16, 12 * 16, 14, 3 * 16, "#b8824c");
  pxRect(ctx, 5 * 16, 14 * 16, 4 * 16, 14, "#85592e");
  pxRect(ctx, 5 * 16 + 2, 14 * 16 - 2, 3 * 16, 6, "#d5a26d"); // Raised reception counter!
  // Pam's Candy Jar on reception counter!
  pxRect(ctx, 6 * 16 + 2, 14 * 16 - 4, 5, 5, "#f472b6");
  pxRect(ctx, 6 * 16 + 3, 14 * 16 - 5, 3, 2, "#e2e8f0");

  // Xerox Copier / Printer Station (tx: 10, ty: 11)
  pxRect(ctx, 10 * 16, 11 * 16 - 2, 18, 18, "#cbd5e1");
  pxRect(ctx, 10 * 16 + 2, 11 * 16, 14, 5, "#475569");
  pxRect(ctx, 10 * 16 + 3, 11 * 16 + 8, 12, 6, "#94a3b8");
  pxRect(ctx, 10 * 16 + 18, 11 * 16 + 4, 4, 6, "#f8fafc"); // Paper tray

  // 9. Ala Redes / Cisco (Jim, Dwight & Stanley Clump + Server Rack!)
  drawPixelDesk(ctx, 14, 13, 3); // analista_en_vivo (Jim's desk)
  drawPixelDesk(ctx, 14, 15, 3); // ejecutor_sandbox (Dwight's Mega-Desk)
  // YELLOW JELL-O WITH STAPLER Easter egg on Dwight/Sandbox desk!
  pxRect(ctx, 16 * 16 + 6, 15 * 16 + 3, 7, 5, "#facc15");
  pxRect(ctx, 16 * 16 + 8, 15 * 16 + 5, 3, 2, "#1e293b");
  drawPixelDesk(ctx, 19, 14, 3); // revisor_tecnico desk

  // Cisco Catalyst Server Rack (tx: 22..23, ty: 11..12)
  pxRect(ctx, 22 * 16 + 2, 10 * 16 + 10, 26, 34, "#0f172a");
  pxRect(ctx, 22 * 16 + 4, 10 * 16 + 12, 22, 30, "#1e293b");
  for (let ry = 0; ry < 4; ry++) {
    pxRect(ctx, 22 * 16 + 5, 10 * 16 + 14 + ry * 7, 20, 5, "#334155");
  }

  // 10. Ala Odoo ERP (Accounting Half-Wall, Filing Cabinets & Desks)
  // Low half-wall partition separating Accounting from Bullpen (tx: 26, ty: 12..16)
  pxRect(ctx, 26 * 16 + 3, 12 * 16, 10, 5 * 16, "#786c5e");
  pxRect(ctx, 26 * 16 + 4, 12 * 16, 8, 5 * 16, "#9e9181");

  drawPixelDesk(ctx, 29, 13, 3); // Browser QA Odoo
  // Green Accounting Banker's Lamp on Odoo desk!
  pxRect(ctx, 31 * 16 + 6, 13 * 16 + 2, 6, 4, "#15803d");
  pxRect(ctx, 31 * 16 + 8, 13 * 16 + 6, 2, 3, "#ca8a04");

  drawPixelDesk(ctx, 34, 15, 3); // Browser Finanzas
  // Calculator + Kevin's famous pot Easter egg nearby!
  pxRect(ctx, 36 * 16 + 5, 15 * 16 + 3, 6, 6, "#334155");
  // Grey Metal Filing Cabinets (tx: 37..38, ty: 11..12)
  for (let fx = 37; fx <= 38; fx++) {
    pxRect(ctx, fx * 16 + 1, 11 * 16, 14, 24, "#64748b");
    pxRect(ctx, fx * 16 + 3, 11 * 16 + 3, 10, 8, "#94a3b8");
    pxRect(ctx, fx * 16 + 3, 11 * 16 + 13, 10, 8, "#94a3b8");
  }

  // 11. Rincón Creativo (Pam's Easel + Art Desk + Plotter)
  pxRect(ctx, 2 * 16, 18 * 16 + 6, 7 * 16, 6, "#85592e"); // Low wood studio rail
  drawPixelDesk(ctx, 5, 21, 3, "#c48f5a", "#8f6134");
  // Wacom tablet + color swatches on Creative desk
  pxRect(ctx, 7 * 16 + 3, 21 * 16 + 3, 8, 6, "#334155");
  pxRect(ctx, 5 * 16 + 3, 21 * 16 + 3, 3, 3, "#f43f5e");
  pxRect(ctx, 5 * 16 + 7, 21 * 16 + 3, 3, 3, "#38bdf8");
  pxRect(ctx, 5 * 16 + 11, 21 * 16 + 3, 3, 3, "#facc15");

  // Large-Format Color Plotter (tx: 3..4, ty: 20)
  pxRect(ctx, 3 * 16, 20 * 16, 28, 14, "#334155");
  pxRect(ctx, 3 * 16 + 4, 20 * 16 + 3, 20, 4, "#e2e8f0");
  pxRect(ctx, 3 * 16 + 6, 20 * 16 + 10, 16, 7, "#ffffff");
  pxRect(ctx, 3 * 16 + 8, 20 * 16 + 12, 12, 3, "#fb7185");

  // Pam's Wooden Easel with the Dunder Mifflin Building Painting! (tx: 11, ty: 20)
  pxRect(ctx, 11 * 16 + 3, 20 * 16 + 10, 2, 8, "#78350f");
  pxRect(ctx, 11 * 16 + 11, 20 * 16 + 10, 2, 8, "#78350f");
  pxRect(ctx, 11 * 16 + 1, 20 * 16 - 2, 14, 13, "#78350f");
  pxRect(ctx, 11 * 16 + 2, 20 * 16 - 1, 12, 11, "#bae6fd"); // Sky
  pxRect(ctx, 11 * 16 + 4, 20 * 16 + 4, 8, 6, "#d6d3d1"); // Dunder Mifflin building!
  pxRect(ctx, 11 * 16 + 2, 20 * 16 + 8, 12, 2, "#4ade80"); // Lawn

  // 12. Anexo · Automatizaciones (debajo de Ala Odoo ERP — limpio por defecto, 0 suciedad visual!)
  for (let ty = 18; ty <= 23; ty++) {
    for (let tx = 26; tx <= 38; tx++) {
      pxRect(
        ctx,
        tx * 16,
        ty * 16,
        16,
        16,
        (tx + ty) % 2 === 0 ? (isDark ? "#23253b" : "#a9a3b0") : isDark ? "#1e2034" : "#a09aa8",
      );
    }
  }
  // Subtle low threshold separating Odoo Accounting from Annex (open walkways!)
  pxRect(ctx, 26 * 16, 18 * 16 + 4, 2 * 16, 4, "#7c3aed");
  pxRect(ctx, 30 * 16, 18 * 16 + 4, 4 * 16, 4, "#7c3aed");
  pxRect(ctx, 36 * 16, 18 * 16 + 4, 3 * 16, 4, "#7c3aed");

  // Decorative plants around bullpen
  drawPixelPlant(ctx, 1, 11);
  drawPixelPlant(ctx, 25, 11);
  drawPixelPlant(ctx, 13, 22);
  drawPixelPlant(ctx, 24, 22);

  // Subtle pixel floor zone plaques
  const drawZoneBadge = (x: number, y: number, label: string, color: string) => {
    ctx.font = "bold 8px monospace";
    const w = ctx.measureText(label).width + 8;
    pxRect(ctx, x, y, w, 11, isDark ? "rgba(15,23,42,0.78)" : "rgba(255,252,245,0.82)");
    pxRect(ctx, x, y, 3, 11, color);
    ctx.fillStyle = isDark ? "#f1f5f9" : "#1e293b";
    ctx.fillText(label, x + 5, y + 8);
  };

  drawZoneBadge(1 * 16 + 4, 8 * 16 - 1, "GERENCIA · ANTIGRAVITY", "#2563eb");
  drawZoneBadge(14 * 16, 3 * 16 + 2, "SALA DE JUNTAS", "#64748b");
  drawZoneBadge(29 * 16, 8 * 16 - 1, "CAFETERÍA", "#b45309");
  drawZoneBadge(13 * 16 + 4, 17 * 16 + 4, "ALA REDES / CISCO", "#d97706");
  drawZoneBadge(28 * 16, 17 * 16 + 4, "CONTABILIDAD · ODOO ERP", "#0d9488");
  drawZoneBadge(2 * 16, 22 * 16 + 4, "RINCÓN CREATIVO", "#e11d48");
  drawZoneBadge(27 * 16, 22 * 16 + 10, "ANEXO · AUTOMATIZACIONES", "#7c3aed");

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

