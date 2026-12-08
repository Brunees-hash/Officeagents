import type { OfficeAgent, ZoneId } from "../server/types.js";

interface IsoPoint {
  x: number;
  y: number;
}

const ORIGIN_X = 430;
const ORIGIN_Y = 86;
const TILE_W = 46;
const TILE_H = 23;

function iso(gx: number, gy: number): IsoPoint {
  return {
    x: ORIGIN_X + (gx - gy) * TILE_W,
    y: ORIGIN_Y + (gx + gy) * TILE_H,
  };
}

function poly(points: IsoPoint[]): string {
  return points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function clipText(value: string, max: number): string {
  if (value.length <= max) return value;
  return `${value.slice(0, max - 1)}…`;
}

interface DeskAnchor {
  gx: number;
  gy: number;
}

const DESK_POSITIONS: Record<string, DeskAnchor> = {
  "desk-principal-boss": { gx: 1.8, gy: 1.8 },
  "desk-odoo-qa": { gx: 5.5, gy: 1.6 },
  "desk-odoo-finanzas": { gx: 6.7, gy: 3.1 },
  "desk-cisco-analista": { gx: 1.5, gy: 5.3 },
  "desk-cisco-sandbox": { gx: 2.9, gy: 6.6 },
  "desk-cisco-revisor": { gx: 4.3, gy: 5.7 },
  "desk-creativo-gen": { gx: 6.4, gy: 6.3 },
};

const ZONE_OVERFLOW_ANCHORS: Record<ZoneId, DeskAnchor[]> = {
  principal: [{ gx: 3.1, gy: 2.2 }, { gx: 2.1, gy: 3.2 }],
  odoo: [{ gx: 4.9, gy: 3.0 }, { gx: 7.2, gy: 1.9 }],
  cisco: [{ gx: 1.6, gy: 7.0 }, { gx: 3.8, gy: 7.2 }],
  creativo: [{ gx: 7.3, gy: 5.3 }, { gx: 5.7, gy: 7.2 }],
};

interface OfficePalette {
  wallLeft: string;
  wallRight: string;
  wallTrim: string;
  blindFill: string;
  floorBase: string;
  floorGrid: string;
  slabLeft: string;
  slabRight: string;
  zonePrincipal: string;
  zoneOdoo: string;
  zoneCisco: string;
  zoneCreativo: string;
  deskTop: string;
  deskLeft: string;
  deskRight: string;
  deskStroke: string;
  labelBg: string;
  labelText: string;
  bubbleBg: string;
  bubbleBorder: string;
  bubbleText: string;
  glassFill: string;
}

function getPalette(isDark: boolean): OfficePalette {
  if (isDark) {
    return {
      wallLeft: "#263042",
      wallRight: "#1e2736",
      wallTrim: "#3a4861",
      blindFill: "#334155",
      floorBase: "#1e2533",
      floorGrid: "rgba(148, 163, 184, 0.12)",
      slabLeft: "#111622",
      slabRight: "#0c101a",
      zonePrincipal: "rgba(59, 130, 246, 0.14)",
      zoneOdoo: "rgba(20, 184, 166, 0.14)",
      zoneCisco: "rgba(245, 158, 11, 0.13)",
      zoneCreativo: "rgba(244, 63, 94, 0.13)",
      deskTop: "#9f6c3d",
      deskLeft: "#7a4f2a",
      deskRight: "#5e3b1e",
      deskStroke: "#24170c",
      labelBg: "rgba(15, 23, 42, 0.88)",
      labelText: "#f1f5f9",
      bubbleBg: "#0f172a",
      bubbleBorder: "#475569",
      bubbleText: "#f8fafc",
      glassFill: "rgba(148, 197, 255, 0.16)",
    };
  }
  return {
    wallLeft: "#e5decb",
    wallRight: "#d7ceba",
    wallTrim: "#b9ae98",
    blindFill: "#f5f1e6",
    floorBase: "#d6d9dd",
    floorGrid: "rgba(71, 85, 105, 0.12)",
    slabLeft: "#9d9589",
    slabRight: "#7d766b",
    zonePrincipal: "rgba(37, 99, 235, 0.11)",
    zoneOdoo: "rgba(13, 148, 136, 0.12)",
    zoneCisco: "rgba(217, 119, 6, 0.11)",
    zoneCreativo: "rgba(225, 29, 72, 0.10)",
    deskTop: "#cfa06a",
    deskLeft: "#a87946",
    deskRight: "#8a6035",
    deskStroke: "#4a331b",
    labelBg: "rgba(255, 252, 245, 0.92)",
    labelText: "#1e293b",
    bubbleBg: "#ffffff",
    bubbleBorder: "#cbd5e1",
    bubbleText: "#1e293b",
    glassFill: "rgba(186, 230, 253, 0.34)",
  };
}

function drawFloorTile(x1: number, y1: number, x2: number, y2: number, fill: string, stroke = "none"): string {
  const pts = [iso(x1, y1), iso(x2, y1), iso(x2, y2), iso(x1, y2)];
  return `<polygon points="${poly(pts)}" fill="${fill}" stroke="${stroke}" stroke-width="1"/>`;
}

function drawPlant(gx: number, gy: number): string {
  const p = iso(gx, gy);
  return `
    <g transform="translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)})">
      <ellipse cx="0" cy="4" rx="11" ry="6" fill="rgba(0,0,0,0.16)"/>
      <path d="M-8,-6 L-6,4 C-6,6 6,6 6,4 L8,-6 Z" fill="#b45309" stroke="#5c2807" stroke-width="1.2"/>
      <ellipse cx="0" cy="-6" rx="8" ry="3.6" fill="#78350f"/>
      <ellipse cx="-6" cy="-14" rx="7" ry="4.5" fill="#15803d" transform="rotate(-24 -6 -14)"/>
      <ellipse cx="6" cy="-15" rx="7.5" ry="4.5" fill="#16a34a" transform="rotate(22 6 -15)"/>
      <ellipse cx="0" cy="-21" rx="6.5" ry="7.5" fill="#22c55e"/>
    </g>
  `;
}

function drawWaterCoolerIsland(): string {
  const p = iso(4.15, 3.85);
  return `
    <g transform="translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)})">
      <!-- Break corner mat -->
      <polygon points="0,-16 34,1 0,18 -34,1" fill="rgba(180, 140, 90, 0.22)" stroke="rgba(120, 90, 60, 0.28)" stroke-width="1"/>
      <!-- Water cooler -->
      <g transform="translate(-12, -2)">
        <rect x="-7" y="-20" width="14" height="22" rx="2" fill="#e2e8f0" stroke="#475569" stroke-width="1.2"/>
        <rect x="-4" y="-12" width="8" height="6" rx="1" fill="#94a3b8"/>
        <circle cx="-2" cy="-9" r="1.2" fill="#ef4444"/>
        <circle cx="2" cy="-9" r="1.2" fill="#3b82f6"/>
        <!-- Blue water jug -->
        <rect x="-5.5" y="-33" width="11" height="13" rx="4" fill="#60a5fa" opacity="0.86" stroke="#2563eb" stroke-width="1"/>
        <rect x="-3" y="-36" width="6" height="4" rx="1" fill="#3b82f6"/>
      </g>
      <!-- Coffee station table -->
      <g transform="translate(12, 2)">
        <polygon points="0,-10 15,-2 0,6 -15,-2" fill="#9a6b3d" stroke="#4a331b" stroke-width="1.1"/>
        <polygon points="-15,-2 0,6 0,14 -15,6" fill="#7c532c" stroke="#4a331b" stroke-width="1"/>
        <polygon points="15,-2 0,6 0,14 15,6" fill="#5e3d1e" stroke="#4a331b" stroke-width="1"/>
        <!-- Coffee maker -->
        <rect x="-5" y="-18" width="10" height="11" rx="1.5" fill="#1e293b" stroke="#0f172a" stroke-width="1"/>
        <rect x="-3" y="-13" width="6" height="5" rx="1" fill="#78350f"/>
        <circle cx="3" cy="-16" r="1" fill="#22c55e"/>
      </g>
    </g>
  `;
}

function drawCiscoServerRack(): string {
  const p = iso(0.6, 5.4);
  return `
    <g transform="translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)})">
      <polygon points="0,-42 18,-33 18,4 0,-5" fill="#1e293b" stroke="#0f172a" stroke-width="1.3"/>
      <polygon points="0,-42 -16,-34 -16,3 0,-5" fill="#334155" stroke="#0f172a" stroke-width="1.3"/>
      <polygon points="0,-50 18,-41 0,-32 -16,-41" fill="#475569" stroke="#0f172a" stroke-width="1.2"/>
      <!-- Blinking network switch LEDs -->
      <circle cx="4" cy="-31" r="1.6" fill="#22c55e" class="anim-screen"/>
      <circle cx="9" cy="-28.5" r="1.6" fill="#38bdf8"/>
      <circle cx="13" cy="-26.5" r="1.6" fill="#f59e0b" class="anim-screen"/>
      <circle cx="4" cy="-21" r="1.6" fill="#22c55e"/>
      <circle cx="9" cy="-18.5" r="1.6" fill="#22c55e" class="anim-screen"/>
      <circle cx="4" cy="-11" r="1.6" fill="#38bdf8"/>
      <circle cx="9" cy="-8.5" r="1.6" fill="#22c55e"/>
    </g>
  `;
}

function drawCreativeEasel(): string {
  const p = iso(7.55, 6.2);
  return `
    <g transform="translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)})">
      <line x1="-8" y1="6" x2="0" y2="-28" stroke="#78350f" stroke-width="2.2"/>
      <line x1="8" y1="6" x2="0" y2="-28" stroke="#78350f" stroke-width="2.2"/>
      <line x1="0" y1="9" x2="0" y2="-24" stroke="#92400e" stroke-width="2"/>
      <polygon points="-11,-24 11,-29 11,-7 -11,-2" fill="#fffbeb" stroke="#78350f" stroke-width="1.4"/>
      <circle cx="-3" cy="-16" r="4" fill="#f43f5e" opacity="0.85"/>
      <circle cx="4" cy="-13" r="3.5" fill="#0ea5e9" opacity="0.85"/>
      <path d="M-7,-7 Q0,-12 7,-9" fill="none" stroke="#f59e0b" stroke-width="2.2" stroke-linecap="round"/>
    </g>
  `;
}

function drawOdooWhiteboard(): string {
  const p = iso(6.2, 0.25);
  return `
    <g transform="translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)})">
      <polygon points="-24,-34 26,-9 26,11 -24,-14" fill="#f8fafc" stroke="#64748b" stroke-width="1.6"/>
      <polyline points="-17,-18 -6,-15 4,-17 17,-7" fill="none" stroke="#0d9488" stroke-width="2" stroke-linecap="round"/>
      <rect x="-16" y="-26" width="12" height="3.5" fill="#38bdf8" transform="skewY(26)"/>
      <rect x="2" y="-22" width="14" height="3.5" fill="#14b8a6" transform="skewY(26)"/>
    </g>
  `;
}

function drawAgentDesk(
  agent: OfficeAgent,
  anchor: DeskAnchor,
  palette: OfficePalette,
  selected: boolean,
  dimmed: boolean,
): string {
  const p = iso(anchor.gx, anchor.gy);
  const isWorking = agent.status === "working";
  const isError = agent.status === "error";
  const isIdle = agent.status === "idle";
  const screenColor = isError ? "#ef4444" : isWorking ? "#38bdf8" : "#475569";
  const statusDot = isError ? "#ef4444" : isWorking ? "#22c55e" : "#f59e0b";
  const style = agent.characterStyle;

  const bubbleLabel = clipText(agent.currentAction, 30);
  const bubbleWidth = Math.max(96, Math.min(188, bubbleLabel.length * 5.7 + 22));

  const accessories =
    style.accessory === "glasses"
      ? `<rect x="-5.5" y="-39.5" width="4.5" height="3" rx="0.8" fill="none" stroke="#1e293b" stroke-width="1"/>
         <rect x="1" y="-39.5" width="4.5" height="3" rx="0.8" fill="none" stroke="#1e293b" stroke-width="1"/>
         <line x1="-1" y1="-38" x2="1" y2="-38" stroke="#1e293b" stroke-width="1"/>`
      : style.accessory === "headset"
        ? `<path d="M-7,-41 C-7,-48 7,-48 7,-41" fill="none" stroke="#0f172a" stroke-width="1.6"/>
           <rect x="-8.5" y="-41" width="2.8" height="5" rx="1" fill="#f59e0b"/>
           <rect x="5.7" y="-41" width="2.8" height="5" rx="1" fill="#f59e0b"/>`
        : style.accessory === "beret"
          ? `<ellipse cx="-1" cy="-46.5" rx="8.5" ry="3.2" fill="#e11d48" transform="rotate(-12 -1 -46.5)"/>`
          : "";

  const coffeeOverlay = isIdle
    ? `<g transform="translate(15, -24)">
         <rect x="-3.5" y="-2" width="7" height="7" rx="1.5" fill="#ffffff" stroke="#475569" stroke-width="1"/>
         <path d="M3.5,0 C6,0 6,3.5 3.5,3.5" fill="none" stroke="#475569" stroke-width="1"/>
         <path d="M-1,-5 Q-3,-9 -1,-12" fill="none" stroke="#cbd5e1" stroke-width="1.2" class="anim-steam"/>
         <path d="M2,-5 Q4,-9 2,-12" fill="none" stroke="#cbd5e1" stroke-width="1.2" class="anim-steam"/>
       </g>`
    : "";

  const alertOverlay = isError
    ? `<g transform="translate(0, -64)" class="anim-alert">
         <polygon points="0,-13 12,8 -12,8" fill="#dc2626" stroke="#ffffff" stroke-width="1.6" stroke-linejoin="round"/>
         <text x="0" y="5" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="800">!</text>
       </g>`
    : "";

  const speechBubble =
    isWorking || isError
      ? `<g transform="translate(0, ${isError ? -86 : -66})">
           <rect x="${(-bubbleWidth / 2).toFixed(1)}" y="-17" width="${bubbleWidth.toFixed(1)}" height="22" rx="7"
             fill="${isError ? "#7f1d1d" : palette.bubbleBg}"
             stroke="${isError ? "#f87171" : palette.bubbleBorder}" stroke-width="1.2"/>
           <polygon points="-5,5 5,5 0,11" fill="${isError ? "#7f1d1d" : palette.bubbleBg}" stroke="${isError ? "#f87171" : palette.bubbleBorder}" stroke-width="1"/>
           <rect x="-6" y="3" width="12" height="3" fill="${isError ? "#7f1d1d" : palette.bubbleBg}"/>
           <circle cx="${(-bubbleWidth / 2 + 10).toFixed(1)}" cy="-6" r="3" fill="${statusDot}"/>
           <text x="${(-bubbleWidth / 2 + 18).toFixed(1)}" y="-2.5" font-size="9.5" font-weight="600"
             fill="${isError ? "#fee2e2" : palette.bubbleText}">${escapeXml(bubbleLabel)}</text>
         </g>`
      : "";

  const bossMug =
    agent.deskId === "desk-principal-boss"
      ? `<g transform="translate(22, -6)">
           <rect x="-3" y="-5" width="6" height="6" rx="1" fill="#ffffff" stroke="#1e293b" stroke-width="0.9"/>
           <rect x="-2" y="-3" width="4" height="1.5" fill="#1d4ed8"/>
         </g>`
      : "";

  const nameTag = clipText(agent.name, 19);
  const nameTagW = Math.max(76, nameTag.length * 6 + 22);

  return `
    <g class="agent-group ${selected ? "selected" : ""}"
       data-agent-id="${escapeXml(agent.id)}"
       role="button"
       tabindex="0"
       aria-label="${escapeXml(`${agent.name} - ${agent.role} - ${agent.status}`)}"
       opacity="${dimmed ? "0.32" : "1"}"
       transform="translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)})">

      <!-- Selection / hover floor ring -->
      <polygon class="desk-highlight" points="0,-24 44,-2 0,20 -44,-2"
        fill="rgba(37, 99, 235, 0.18)" stroke="#3b82f6" stroke-width="2"/>

      <!-- Office chair backrest behind character -->
      <ellipse cx="-8" cy="-10" rx="10" ry="6" fill="#334155" stroke="#0f172a" stroke-width="1.2"/>
      <rect x="-16" y="-33" width="15" height="18" rx="4" fill="#475569" stroke="#0f172a" stroke-width="1.2"/>

      <!-- Character seated at desk -->
      <g class="${isWorking ? "anim-typing" : ""}">
        <!-- Shoulders & shirt -->
        <path d="M-12,-20 C-12,-30 10,-30 10,-20 L9,-10 L-11,-10 Z"
          fill="${style.shirt}" stroke="#1e293b" stroke-width="1.3"/>
        ${style.tie ? `<polygon points="-1,-27 1.5,-27 2.5,-17 0,-14 -2.5,-17" fill="${style.tie}"/>` : ""}
        <!-- Head -->
        <circle cx="-1" cy="-38" r="8.2" fill="${style.skin}" stroke="#1e293b" stroke-width="1.3"/>
        <!-- Hair -->
        <path d="M-9,-39 C-9,-48 7,-48 7.5,-39 C4,-43 -4,-43 -9,-39 Z" fill="${style.hair}"/>
        <!-- Eyes -->
        <circle cx="-3.2" cy="-38" r="1" fill="#1e293b"/>
        <circle cx="1.8" cy="-38" r="1" fill="#1e293b"/>
        ${accessories}
        <!-- Typing hands -->
        <circle cx="-4" cy="-16" r="2.6" fill="${style.skin}" stroke="#1e293b" stroke-width="1"/>
        <circle cx="7" cy="-15" r="2.6" fill="${style.skin}" stroke="#1e293b" stroke-width="1"/>
      </g>

      <!-- Isometric oak desk -->
      <polygon points="0,-20 34,-3 0,14 -34,-3" fill="${palette.deskTop}" stroke="${palette.deskStroke}" stroke-width="1.4" stroke-linejoin="round"/>
      <polygon points="-34,-3 0,14 0,24 -34,7" fill="${palette.deskLeft}" stroke="${palette.deskStroke}" stroke-width="1.3" stroke-linejoin="round"/>
      <polygon points="34,-3 0,14 0,24 34,7" fill="${palette.deskRight}" stroke="${palette.deskStroke}" stroke-width="1.3" stroke-linejoin="round"/>

      <!-- Keyboard -->
      <polygon points="-6,-10 7,-4 2,-1 -11,-7" fill="#334155" stroke="#0f172a" stroke-width="0.8"/>

      <!-- Monitor -->
      <polygon points="-2,-16 14,-24 14,-10 -2,-2" fill="#0f172a" stroke="#020617" stroke-width="1.3" stroke-linejoin="round"/>
      <polygon points="0,-14.5 12,-20.5 12,-11.5 0,-5.5" fill="${screenColor}" class="${isWorking ? "anim-screen" : ""}"/>

      ${bossMug}
      ${coffeeOverlay}
      ${alertOverlay}
      ${speechBubble}

      <!-- Nameplate below desk -->
      <g transform="translate(0, 29)">
        <rect x="${(-nameTagW / 2).toFixed(1)}" y="-9" width="${nameTagW.toFixed(1)}" height="17" rx="8.5"
          fill="${palette.labelBg}" stroke="${selected ? "#3b82f6" : palette.bubbleBorder}" stroke-width="1.1"/>
        <circle cx="${(-nameTagW / 2 + 9).toFixed(1)}" cy="-0.5" r="3.2" fill="${statusDot}"/>
        <text x="${(-nameTagW / 2 + 16).toFixed(1)}" y="3" font-size="9.5" font-weight="700"
          fill="${palette.labelText}">${escapeXml(nameTag)}</text>
      </g>
    </g>
  `;
}

export function renderIsometricOfficeSvg(options: {
  agents: OfficeAgent[];
  selectedAgentId: string | null;
  activeZoneFilter: ZoneId | "all";
  isDark: boolean;
}): string {
  const { agents, selectedAgentId, activeZoneFilter, isDark } = options;
  const pal = getPalette(isDark);

  const floorCorners = [iso(0, 0), iso(8, 0), iso(8, 8), iso(0, 8)];
  const wallHeight = 76;
  const topCorner = iso(0, 0);
  const rightCorner = iso(8, 0);
  const leftCorner = iso(0, 8);
  const bottomCorner = iso(8, 8);

  const leftWall = [
    { x: topCorner.x, y: topCorner.y - wallHeight },
    { x: leftCorner.x, y: leftCorner.y - wallHeight },
    leftCorner,
    topCorner,
  ];
  const rightWall = [
    { x: topCorner.x, y: topCorner.y - wallHeight },
    { x: rightCorner.x, y: rightCorner.y - wallHeight },
    rightCorner,
    topCorner,
  ];

  // Floor carpet grid lines
  const gridLines: string[] = [];
  for (let i = 1; i < 8; i++) {
    const a = iso(i, 0);
    const b = iso(i, 8);
    const c = iso(0, i);
    const d = iso(8, i);
    gridLines.push(
      `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${pal.floorGrid}" stroke-width="1"/>`,
      `<line x1="${c.x}" y1="${c.y}" x2="${d.x}" y2="${d.y}" stroke="${pal.floorGrid}" stroke-width="1"/>`,
    );
  }

  // Manager's glass office partition (Escritorio Principal)
  const gA = iso(3.8, 0);
  const gB = iso(3.8, 3.8);
  const gC = iso(0, 3.8);
  const glassH = 44;

  // Compute anchors and depth-sort agents back-to-front (gx + gy ascending)
  const overflowCount: Record<ZoneId, number> = { principal: 0, odoo: 0, cisco: 0, creativo: 0 };
  const positioned = agents.map((agent) => {
    let anchor = DESK_POSITIONS[agent.deskId];
    if (!anchor) {
      const pool = ZONE_OVERFLOW_ANCHORS[agent.zone];
      const idx = overflowCount[agent.zone]++;
      anchor = pool[idx % pool.length] ?? { gx: 4, gy: 4 };
    }
    return { agent, anchor, depth: anchor.gx + anchor.gy };
  });
  positioned.sort((a, b) => a.depth - b.depth);

  // Wing corner labels
  const labelPrincipal = iso(1.7, 0.35);
  const labelOdoo = iso(5.9, 0.45);
  const labelCisco = iso(0.75, 4.35);
  const labelCreativo = iso(6.4, 4.55);

  return `
    <svg class="iso-svg" viewBox="0 0 860 515" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Plano isométrico 2D de Antigravity AI Office">
      <!-- Outer floor slab thickness -->
      <polygon points="${poly([leftCorner, bottomCorner, { x: bottomCorner.x, y: bottomCorner.y + 18 }, { x: leftCorner.x, y: leftCorner.y + 18 }])}" fill="${pal.slabLeft}"/>
      <polygon points="${poly([rightCorner, bottomCorner, { x: bottomCorner.x, y: bottomCorner.y + 18 }, { x: rightCorner.x, y: rightCorner.y + 18 }])}" fill="${pal.slabRight}"/>

      <!-- Back office walls -->
      <polygon points="${poly(leftWall)}" fill="${pal.wallLeft}" stroke="${pal.wallTrim}" stroke-width="1.5"/>
      <polygon points="${poly(rightWall)}" fill="${pal.wallRight}" stroke="${pal.wallTrim}" stroke-width="1.5"/>

      <!-- Classic The Office Venetian Blinds Windows -->
      <g opacity="0.92">
        <polygon points="${poly([
          { x: iso(0, 1.3).x, y: iso(0, 1.3).y - 60 },
          { x: iso(0, 3.3).x, y: iso(0, 3.3).y - 60 },
          { x: iso(0, 3.3).x, y: iso(0, 3.3).y - 20 },
          { x: iso(0, 1.3).x, y: iso(0, 1.3).y - 20 },
        ])}" fill="${pal.blindFill}" stroke="${pal.wallTrim}" stroke-width="1.5"/>
        <polygon points="${poly([
          { x: iso(1.3, 0).x, y: iso(1.3, 0).y - 60 },
          { x: iso(3.3, 0).x, y: iso(3.3, 0).y - 60 },
          { x: iso(3.3, 0).x, y: iso(3.3, 0).y - 20 },
          { x: iso(1.3, 0).x, y: iso(1.3, 0).y - 20 },
        ])}" fill="${pal.blindFill}" stroke="${pal.wallTrim}" stroke-width="1.5"/>
      </g>

      <!-- Main carpet floor -->
      <polygon points="${poly(floorCorners)}" fill="${pal.floorBase}" stroke="${pal.wallTrim}" stroke-width="1.5"/>

      <!-- 4 Wing floor carpets -->
      ${drawFloorTile(0.1, 0.1, 3.7, 3.7, pal.zonePrincipal, "rgba(37,99,235,0.22)")}
      ${drawFloorTile(4.1, 0.1, 7.9, 3.9, pal.zoneOdoo, "rgba(13,148,136,0.24)")}
      ${drawFloorTile(0.1, 4.1, 4.9, 7.9, pal.zoneCisco, "rgba(217,119,6,0.22)")}
      ${drawFloorTile(5.1, 4.1, 7.9, 7.9, pal.zoneCreativo, "rgba(225,29,72,0.22)")}

      ${gridLines.join("")}

      <!-- Wall whiteboard in Ala Odoo ERP -->
      ${drawOdooWhiteboard()}

      <!-- Glass partition around Escritorio Principal -->
      <polygon points="${poly([
        { x: gA.x, y: gA.y - glassH },
        { x: gB.x, y: gB.y - glassH },
        gB,
        gA,
      ])}" fill="${pal.glassFill}" stroke="#60a5fa" stroke-width="1.2" opacity="0.85"/>
      <polygon points="${poly([
        { x: gC.x, y: gC.y - glassH },
        { x: gB.x, y: gB.y - glassH },
        gB,
        gC,
      ])}" fill="${pal.glassFill}" stroke="#60a5fa" stroke-width="1.2" opacity="0.65"/>

      <!-- Zone floor plaques -->
      <g font-size="10.5" font-weight="800" letter-spacing="0.03em">
        <text x="${labelPrincipal.x}" y="${labelPrincipal.y}" text-anchor="middle" fill="#2563eb">ESCRITORIO PRINCIPAL</text>
        <text x="${labelOdoo.x}" y="${labelOdoo.y}" text-anchor="middle" fill="#0d9488">ALA ODOO ERP</text>
        <text x="${labelCisco.x}" y="${labelCisco.y}" text-anchor="middle" fill="#d97706">ALA REDES / CISCO</text>
        <text x="${labelCreativo.x}" y="${labelCreativo.y}" text-anchor="middle" fill="#e11d48">RINCÓN CREATIVO</text>
      </g>

      <!-- Office props: plants, server rack, easel, water cooler & coffee station -->
      ${drawPlant(0.55, 0.65)}
      ${drawPlant(7.45, 0.65)}
      ${drawCiscoServerRack()}
      ${drawWaterCoolerIsland()}
      ${drawCreativeEasel()}

      <!-- Depth-sorted interactive desks & animated agents -->
      ${positioned
        .map(({ agent, anchor }) =>
          drawAgentDesk(
            agent,
            anchor,
            pal,
            selectedAgentId === agent.id,
            activeZoneFilter !== "all" && agent.zone !== activeZoneFilter,
          ),
        )
        .join("")}
    </svg>
  `;
}
