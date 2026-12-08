import type { CharacterStyle } from "../server/types.js";
import type { Facing } from "./pixel-map.js";

export type SpritePose = "walk" | "idle" | "sit_type" | "sit_idle" | "panic" | "interact";
export type HeldItem = "none" | "coffee" | "folder" | "brush";

export interface PixelAppearance {
  skin: string;
  hair: string;
  hairStyle: "parted" | "tousled" | "center_part" | "bun" | "long" | "short";
  jacket: string | null;
  shirt: string;
  tie: string | null;
  pants: string;
  glasses: boolean;
  headset: boolean;
  beret: boolean;
}

export function getPixelAppearance(deskId: string, fallback: CharacterStyle): PixelAppearance {
  if (deskId.startsWith("desk-principal-boss")) {
    // Michael Scott style executive suit
    return {
      skin: "#f3c6a0",
      hair: "#262322",
      hairStyle: "parted",
      jacket: "#262b38",
      shirt: "#f8fafc",
      tie: "#dc2626",
      pants: "#1e222d",
      glasses: false,
      headset: false,
      beret: false,
    };
  }
  if (deskId.startsWith("desk-cisco-sandbox")) {
    // Dwight Schrute style mustard shirt + brown tie + glasses!
    return {
      skin: "#f1c39c",
      hair: "#4b3621",
      hairStyle: "center_part",
      jacket: null,
      shirt: "#e3b025",
      tie: "#6b3e1b",
      pants: "#3f362c",
      glasses: true,
      headset: false,
      beret: false,
    };
  }
  if (deskId.startsWith("desk-cisco-analista")) {
    // Jim Halpert style white dress shirt + dark tie + Cisco headset
    return {
      skin: "#f2c59f",
      hair: "#5b3e2b",
      hairStyle: "tousled",
      jacket: null,
      shirt: "#f1f5f9",
      tie: "#1e3a8a",
      pants: "#2d3748",
      glasses: false,
      headset: true,
      beret: false,
    };
  }
  if (deskId.startsWith("desk-cisco-revisor")) {
    // Veteran Technical Reviewer blazer
    return {
      skin: "#9c6343",
      hair: "#1f1d1d",
      hairStyle: "short",
      jacket: "#4b3832",
      shirt: "#e2e8f0",
      tie: "#991b1b",
      pants: "#27272a",
      glasses: true,
      headset: false,
      beret: false,
    };
  }
  if (deskId.startsWith("desk-odoo-qa")) {
    // Angela Accounting QA style cardigan + blonde hair + glasses
    return {
      skin: "#f7d1b0",
      hair: "#e5c158",
      hairStyle: "bun",
      jacket: "#475569",
      shirt: "#f8fafc",
      tie: null,
      pants: "#334155",
      glasses: true,
      headset: false,
      beret: false,
    };
  }
  if (deskId.startsWith("desk-odoo-finanzas")) {
    // Oscar/Kevin Accounting Finance style
    return {
      skin: "#dfab83",
      hair: "#1e1b18",
      hairStyle: "parted",
      jacket: "#374151",
      shirt: "#dbeafe",
      tie: "#0369a1",
      pants: "#1f2937",
      glasses: false,
      headset: false,
      beret: false,
    };
  }
  if (deskId.startsWith("desk-creativo-gen")) {
    // Pam Beesly creative cardigan + warm auburn hair
    return {
      skin: "#f5caa6",
      hair: "#9e5834",
      hairStyle: "long",
      jacket: "#e17a8a",
      shirt: "#fff1f2",
      tie: null,
      pants: "#374151",
      glasses: false,
      headset: false,
      beret: true,
    };
  }

  return {
    skin: fallback.skin || "#f2c6a0",
    hair: fallback.hair || "#27272a",
    hairStyle: "parted",
    jacket: null,
    shirt: fallback.shirt || "#e2e8f0",
    tie: fallback.tie ?? null,
    pants: "#27272a",
    glasses: fallback.accessory === "glasses",
    headset: fallback.accessory === "headset",
    beret: fallback.accessory === "beret",
  };
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export interface DrawCharacterParams {
  ctx: CanvasRenderingContext2D;
  x: number; // Foot center X in world pixels
  y: number; // Foot center Y in world pixels
  facing: Facing;
  pose: SpritePose;
  animTime: number; // Seconds
  appearance: PixelAppearance;
  heldItem: HeldItem;
  selected: boolean;
  dimmed: boolean;
}

/**
 * Draws an expressive 16x24 pixel-art character sprite with 4-way walking,
 * chair sitting, keyboard typing, panic waving, and held props (coffee mug, folder, brush).
 */
export function drawPixelCharacter(params: DrawCharacterParams): void {
  const { ctx, x, y, facing, pose, animTime, appearance, heldItem, selected, dimmed } = params;

  ctx.save();
  if (dimmed) {
    ctx.globalAlpha = 0.3;
  }

  const isWalking = pose === "walk";
  const isSitting = pose === "sit_type" || pose === "sit_idle";
  const isTyping = pose === "sit_type";
  const isPanic = pose === "panic";

  // Walk cycle 0..3
  const walkStep = isWalking ? Math.floor(animTime * 9) % 4 : 0;
  const bobY = isWalking ? (walkStep % 2 === 1 ? -1 : 0) : isPanic ? (Math.floor(animTime * 14) % 2 === 0 ? -2 : 0) : 0;
  const panicShakeX = isPanic ? (Math.floor(animTime * 18) % 2 === 0 ? -1 : 1) : 0;

  const cx = Math.round(x + panicShakeX);
  const cy = Math.round(y);

  // Selection ring on floor + floating pixel cursor arrow
  if (selected) {
    px(ctx, cx - 8, cy - 2, 16, 5, "rgba(59, 130, 246, 0.35)");
    px(ctx, cx - 7, cy - 3, 14, 1, "#60a5fa");
    px(ctx, cx - 7, cy + 3, 14, 1, "#60a5fa");
  }

  // Ground pixel shadow
  px(ctx, cx - 6, cy - 1, 12, 3, "rgba(0, 0, 0, 0.28)");

  // Rolling office chair backrest when seated
  if (isSitting && facing === "down") {
    px(ctx, cx - 6, cy - 15, 12, 10, "#1e293b");
    px(ctx, cx - 5, cy - 14, 10, 8, "#334155");
  }

  const bodyBaseY = (isSitting ? cy - 2 : cy) + bobY;

  // 1. LEGS & SHOES
  if (!isSitting) {
    const leftLegOffset = walkStep === 1 ? -2 : walkStep === 3 ? 1 : 0;
    const rightLegOffset = walkStep === 3 ? -2 : walkStep === 1 ? 1 : 0;

    // Left leg
    px(ctx, cx - 4, bodyBaseY - 6 + leftLegOffset, 3, 5, appearance.pants);
    px(ctx, cx - 4, bodyBaseY - 1 + leftLegOffset, 3, 2, "#111827");
    // Right leg
    px(ctx, cx + 1, bodyBaseY - 6 + rightLegOffset, 3, 5, appearance.pants);
    px(ctx, cx + 1, bodyBaseY - 1 + rightLegOffset, 3, 2, "#111827");
  } else {
    // Seated chair base + legs
    px(ctx, cx - 5, cy - 4, 10, 3, "#1e293b");
    px(ctx, cx - 1, cy - 2, 2, 3, "#475569");
    px(ctx, cx - 4, cy, 8, 1, "#334155");
  }

  // 2. TORSO (Shirt, Jacket, Tie)
  const torsoTop = bodyBaseY - 13;
  // Base 1px dark outline around torso for crispness
  px(ctx, cx - 6, torsoTop, 12, 8, "#18181b");
  px(ctx, cx - 5, torsoTop + 1, 10, 6, appearance.shirt);

  if (appearance.jacket) {
    if (facing === "up") {
      px(ctx, cx - 5, torsoTop + 1, 10, 6, appearance.jacket);
    } else if (facing === "left") {
      px(ctx, cx - 3, torsoTop + 1, 8, 6, appearance.jacket);
    } else if (facing === "right") {
      px(ctx, cx - 5, torsoTop + 1, 8, 6, appearance.jacket);
    } else {
      // Open front jacket showing shirt/tie down the center
      px(ctx, cx - 5, torsoTop + 1, 3, 6, appearance.jacket);
      px(ctx, cx + 2, torsoTop + 1, 3, 6, appearance.jacket);
    }
  }

  if (appearance.tie && facing !== "up") {
    const tieX = facing === "left" ? cx - 4 : facing === "right" ? cx + 2 : cx - 1;
    px(ctx, tieX, torsoTop + 1, 2, 5, appearance.tie);
  }

  // 3. ARMS & HANDS (Typing / Walking / Panic / Holding Mug!)
  const typeBeat = isTyping ? Math.floor(animTime * 16) % 2 : 0;
  if (isPanic) {
    // Arms raised in panic!
    px(ctx, cx - 8, torsoTop - 4, 2, 6, appearance.jacket ?? appearance.shirt);
    px(ctx, cx - 8, torsoTop - 5, 2, 2, appearance.skin);
    px(ctx, cx + 6, torsoTop - 4, 2, 6, appearance.jacket ?? appearance.shirt);
    px(ctx, cx + 6, torsoTop - 5, 2, 2, appearance.skin);
  } else if (isTyping) {
    // Rapid alternating keyboard hands
    const lY = torsoTop + 3 + (typeBeat === 0 ? -1 : 1);
    const rY = torsoTop + 3 + (typeBeat === 1 ? -1 : 1);
    px(ctx, cx - 7, torsoTop + 1, 2, 4, appearance.jacket ?? appearance.shirt);
    px(ctx, cx + 5, torsoTop + 1, 2, 4, appearance.jacket ?? appearance.shirt);
    px(ctx, cx - 5, lY, 2, 2, appearance.skin);
    px(ctx, cx + 3, rY, 2, 2, appearance.skin);
  } else {
    const armSwing = isWalking ? (walkStep === 1 ? -1 : walkStep === 3 ? 1 : 0) : 0;
    px(ctx, cx - 7, torsoTop + 1 + armSwing, 2, 5, appearance.jacket ?? appearance.shirt);
    px(ctx, cx - 7, torsoTop + 5 + armSwing, 2, 2, appearance.skin);
    px(ctx, cx + 5, torsoTop + 1 - armSwing, 2, 5, appearance.jacket ?? appearance.shirt);
    px(ctx, cx + 5, torsoTop + 5 - armSwing, 2, 2, appearance.skin);
  }

  // 4. HEAD, FACE & HAIR
  const headTop = torsoTop - 9;
  // Crisp dark head outline
  px(ctx, cx - 5, headTop, 10, 9, "#18181b");
  px(ctx, cx - 4, headTop + 1, 8, 7, appearance.skin);

  // Hair back/top
  if (facing === "up") {
    px(ctx, cx - 4, headTop + 1, 8, 7, appearance.hair);
  } else {
    px(ctx, cx - 4, headTop, 8, 3, appearance.hair);
    if (appearance.hairStyle === "long") {
      px(ctx, cx - 5, headTop + 2, 2, 6, appearance.hair);
      px(ctx, cx + 3, headTop + 2, 2, 6, appearance.hair);
    } else if (appearance.hairStyle === "bun") {
      px(ctx, cx - 2, headTop - 2, 4, 2, appearance.hair);
    } else if (appearance.hairStyle === "center_part") {
      // Dwight center part!
      px(ctx, cx - 4, headTop + 1, 3, 2, appearance.hair);
      px(ctx, cx + 1, headTop + 1, 3, 2, appearance.hair);
      px(ctx, cx - 1, headTop + 1, 1, 2, appearance.skin);
    } else if (appearance.hairStyle === "tousled") {
      px(ctx, cx - 5, headTop + 1, 2, 3, appearance.hair);
      px(ctx, cx + 3, headTop + 1, 2, 2, appearance.hair);
    }

    // Eyes
    const blink = Math.floor(animTime * 2.3 + cx) % 19 === 0;
    if (!blink) {
      if (facing === "down") {
        px(ctx, cx - 3, headTop + 4, 1, 2, "#111827");
        px(ctx, cx + 2, headTop + 4, 1, 2, "#111827");
      } else if (facing === "left") {
        px(ctx, cx - 3, headTop + 4, 1, 2, "#111827");
      } else if (facing === "right") {
        px(ctx, cx + 2, headTop + 4, 1, 2, "#111827");
      }
    }

    // Panic open mouth!
    if (isPanic && facing === "down") {
      px(ctx, cx - 1, headTop + 6, 2, 2, "#7f1d1d");
    }

    // Glasses
    if (appearance.glasses) {
      if (facing === "down") {
        px(ctx, cx - 4, headTop + 3, 3, 3, "rgba(255,255,255,0.35)");
        px(ctx, cx + 1, headTop + 3, 3, 3, "rgba(255,255,255,0.35)");
        px(ctx, cx - 1, headTop + 4, 2, 1, "#334155");
      } else if (facing === "left") {
        px(ctx, cx - 4, headTop + 3, 3, 3, "rgba(255,255,255,0.4)");
      } else {
        px(ctx, cx + 1, headTop + 3, 3, 3, "rgba(255,255,255,0.4)");
      }
    }
  }

  // Headset
  if (appearance.headset) {
    px(ctx, cx - 5, headTop + 3, 1, 3, "#f59e0b");
    px(ctx, cx + 4, headTop + 3, 1, 3, "#f59e0b");
  }

  // Artist Beret
  if (appearance.beret) {
    px(ctx, cx - 5, headTop - 1, 9, 2, "#e11d48");
    px(ctx, cx - 3, headTop - 2, 6, 1, "#be123c");
  }

  // Front chair backrest if seated facing UP (e.g. Dwight's facing-up desk!)
  if (isSitting && facing === "up") {
    px(ctx, cx - 5, cy - 9, 10, 7, "#1e293b");
    px(ctx, cx - 4, cy - 8, 8, 5, "#334155");
  }

  // 5. HELD ITEMS IN HAND (Steaming Coffee Mug, Manila Folder, Paintbrush!)
  if (heldItem === "coffee") {
    const mx = facing === "left" ? cx - 9 : cx + 6;
    const my = torsoTop + 2;
    px(ctx, mx, my, 4, 5, "#ffffff");
    px(ctx, mx + 1, my + 1, 2, 1, "#6b3e26");
    px(ctx, mx + 4, my + 1, 1, 3, "#cbd5e1");
    // Animated rising pixel steam!
    const steamShift = Math.floor(animTime * 4) % 2;
    px(ctx, mx + 1 + steamShift, my - 3, 1, 2, "rgba(255,255,255,0.75)");
    px(ctx, mx + 2 - steamShift, my - 5, 1, 1, "rgba(255,255,255,0.5)");
  } else if (heldItem === "folder") {
    const fx = facing === "left" ? cx - 10 : cx + 5;
    const fy = torsoTop + 2;
    px(ctx, fx, fy, 5, 6, "#f59e0b");
    px(ctx, fx + 1, fy + 1, 3, 4, "#fef3c7");
  } else if (heldItem === "brush") {
    const bx = cx + 6;
    const by = torsoTop;
    px(ctx, bx, by, 1, 6, "#78350f");
    px(ctx, bx, by - 2, 2, 2, "#ec4899");
  }

  ctx.restore();
}

/**
 * Draws a crisp pixel-art floating reaction emote + compact status tag above a character.
 */
export function drawPixelReactionAndTag(params: {
  ctx: CanvasRenderingContext2D;
  x: number;
  y: number;
  name: string;
  reaction: string | null;
  statusTag: string | null;
  isError: boolean;
  isWorking: boolean;
  selected: boolean;
  animTime: number;
}): void {
  const { ctx, x, y, name, reaction, statusTag, isError, isWorking, selected, animTime } = params;
  const cx = Math.round(x);
  const floatY = Math.round(Math.sin(animTime * 5) * 1.5);

  ctx.save();

  // 1. Compact name badge under feet when selected or hovered
  const dotColor = isError ? "#ef4444" : isWorking ? "#22c55e" : "#f59e0b";
  ctx.font = "bold 7px monospace";
  const shortName = name.length > 14 ? `${name.slice(0, 13)}…` : name;
  const nameW = Math.ceil(ctx.measureText(shortName).width) + 11;
  const nameX = Math.round(cx - nameW / 2);
  const nameY = Math.round(y + 3);

  px(ctx, nameX, nameY, nameW, 9, selected ? "#1d4ed8" : "rgba(15, 23, 42, 0.82)");
  px(ctx, nameX + 2, nameY + 3, 3, 3, dotColor);
  ctx.fillStyle = "#f8fafc";
  ctx.fillText(shortName, nameX + 7, nameY + 7);

  // 2. Overhead Reaction Emote OR Active Action Bubble
  const bubbleTopY = Math.round(y - 36 + floatY);

  if (reaction) {
    // Crisp pixel speech bubble with reaction icon/text
    ctx.font = "bold 8px sans-serif";
    const rw = Math.max(16, Math.ceil(ctx.measureText(reaction).width) + 8);
    const rx = Math.round(cx - rw / 2);
    const bg = isError ? "#dc2626" : "#ffffff";
    const border = isError ? "#7f1d1d" : "#1e293b";

    px(ctx, rx - 1, bubbleTopY - 1, rw + 2, 13, border);
    px(ctx, rx, bubbleTopY, rw, 11, bg);
    // Speech tail
    px(ctx, cx - 1, bubbleTopY + 11, 3, 2, border);
    px(ctx, cx, bubbleTopY + 10, 1, 2, bg);

    ctx.fillStyle = isError ? "#ffffff" : "#0f172a";
    ctx.textAlign = "center";
    ctx.fillText(reaction, cx, bubbleTopY + 8.5);
    ctx.textAlign = "left";
  } else if (statusTag && (isWorking || isError || selected)) {
    ctx.font = "bold 7px monospace";
    const clipped = statusTag.length > 21 ? `${statusTag.slice(0, 20)}…` : statusTag;
    const tw = Math.ceil(ctx.measureText(clipped).width) + 8;
    const tx = Math.max(4, Math.min(636 - tw, Math.round(cx - tw / 2)));

    const bg = isError ? "#991b1b" : "#0f172a";
    const border = isError ? "#f87171" : "#38bdf8";

    px(ctx, tx - 1, bubbleTopY - 1, tw + 2, 12, border);
    px(ctx, tx, bubbleTopY, tw, 10, bg);
    px(ctx, cx - 1, bubbleTopY + 10, 2, 2, border);

    ctx.fillStyle = isError ? "#fee2e2" : "#e0f2fe";
    ctx.fillText(clipped, tx + 4, bubbleTopY + 7.5);
  }

  ctx.restore();
}

/**
 * Generates a small data-URL 2D pixel portrait for the Mini-Widget and Inspector cards.
 */
const portraitCache = new Map<string, string>();

export function getAgentPixelPortraitUrl(deskId: string, style: CharacterStyle): string {
  const key = `${deskId}-${style.shirt}`;
  const cached = portraitCache.get(key);
  if (cached) return cached;

  const c = document.createElement("canvas");
  c.width = 20;
  c.height = 22;
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  const app = getPixelAppearance(deskId, style);

  drawPixelCharacter({
    ctx,
    x: 10,
    y: 21,
    facing: "down",
    pose: "idle",
    animTime: 0,
    appearance: app,
    heldItem: "none",
    selected: false,
    dimmed: false,
  });

  const url = c.toDataURL();
  portraitCache.set(key, url);
  return url;
}
