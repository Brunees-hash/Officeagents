import type { CharacterStyle } from "../server/types.js";
import type { Facing } from "./pixel-map.js";

export type SpritePose =
  | "walk"
  | "idle"
  | "sit_type"
  | "sit_idle"
  | "panic"
  | "interact"
  | "camera_look"
  | "celebrate";

export type HeldItem =
  | "none"
  | "coffee"
  | "folder"
  | "brush"
  | "extinguisher"
  | "wrench"
  | "box"
  | "garland"
  | "umbrella"
  | "delivery_box";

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
  cap?: string;
  casual?: boolean;
}

export function getPixelAppearance(
  deskId: string,
  fallback: CharacterStyle,
  casualFriday = false,
): PixelAppearance {
  let base: PixelAppearance;

  if (deskId.startsWith("desk-principal-boss")) {
    // Michael Scott style executive suit
    base = {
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
  } else if (deskId.startsWith("desk-cisco-sandbox")) {
    // Dwight Schrute style mustard shirt + brown tie + glasses!
    base = {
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
  } else if (deskId.startsWith("desk-cisco-analista")) {
    // Jim Halpert style white dress shirt + dark tie + Cisco headset
    base = {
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
  } else if (deskId.startsWith("desk-cisco-revisor")) {
    // Veteran Technical Reviewer blazer
    base = {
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
  } else if (deskId.startsWith("desk-odoo-qa")) {
    // Angela Accounting QA style cardigan + blonde hair + glasses
    base = {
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
  } else if (deskId.startsWith("desk-odoo-finanzas")) {
    // Oscar/Kevin Accounting Finance style
    base = {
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
  } else if (deskId.startsWith("desk-creativo-gen")) {
    // Pam Beesly creative cardigan + warm auburn hair
    base = {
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
  } else {
    base = {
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

  if (!casualFriday) return base;

  const fridayShirt = deskId.startsWith("desk-principal-boss")
    ? "#2563eb"
    : deskId.startsWith("desk-cisco-sandbox")
      ? "#ca8a04"
      : deskId.startsWith("desk-cisco-analista")
        ? "#60a5fa"
        : deskId.startsWith("desk-cisco-revisor")
          ? "#b91c1c"
          : deskId.startsWith("desk-odoo-qa")
            ? "#a855f7"
            : deskId.startsWith("desk-odoo-finanzas")
              ? "#0ea5e9"
              : deskId.startsWith("desk-creativo-gen")
                ? "#f43f5e"
                : base.shirt;

  return {
    ...base,
    jacket: null,
    tie: null,
    shirt: fridayShirt,
    pants: "#1e3a5f",
    casual: true,
  };
}

/**
 * Returns distinct pixel appearances for the 2 seasonal maintenance/decorator NPCs.
 */
export function getDecoratorNpcAppearance(index: 0 | 1): PixelAppearance {
  if (index === 0) {
    return {
      skin: "#e6b38a",
      hair: "#3f2a1d",
      hairStyle: "short",
      jacket: "#f97316",
      shirt: "#fef3c7",
      tie: null,
      pants: "#1e293b",
      glasses: false,
      headset: false,
      beret: false,
      cap: "#1e3a8a",
    };
  }
  return {
    skin: "#c68b63",
    hair: "#18181b",
    hairStyle: "short",
    jacket: "#0284c7",
    shirt: "#f1f5f9",
    tie: null,
    pants: "#334155",
    glasses: false,
    headset: false,
    beret: false,
    cap: "#0f766e",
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
 * chair sitting, keyboard typing, panic waving, camera look, celebrate bounce,
 * and held props (coffee mug, folder, brush, extinguisher, wrench, box).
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
  const isInteract = pose === "interact";
  const isCameraLook = pose === "camera_look";
  const isCelebrate = pose === "celebrate";
  const effectiveFacing: Facing = isCameraLook ? "down" : facing;

  // Walk cycle 0..3
  const walkStep = isWalking ? Math.floor(animTime * 9) % 4 : 0;
  const bobY = isWalking
    ? walkStep % 2 === 1
      ? -1
      : 0
    : isPanic
      ? Math.floor(animTime * 14) % 2 === 0
        ? -2
        : 0
      : isCelebrate
        ? Math.round(-Math.abs(Math.sin(animTime * 10)) * 2.4)
        : isInteract
          ? Math.floor(animTime * 8) % 2 === 0
            ? -1
            : 0
          : 0;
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
  if (isSitting && effectiveFacing === "down") {
    px(ctx, cx - 6, cy - 15, 12, 10, "#1e293b");
    px(ctx, cx - 5, cy - 14, 10, 8, "#334155");
  }

  const bodyBaseY = (isSitting ? cy - 2 : cy) + bobY;

  // 1. LEGS & SHOES
  if (!isSitting) {
    const leftLegOffset = isCelebrate ? (bobY < -1 ? -1 : 0) : walkStep === 1 ? -2 : walkStep === 3 ? 1 : 0;
    const rightLegOffset = isCelebrate ? (bobY < -1 ? -1 : 0) : walkStep === 3 ? -2 : walkStep === 1 ? 1 : 0;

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

  if (appearance.casual && !appearance.jacket && !appearance.tie && effectiveFacing !== "up") {
    // Relaxed Casual Friday polo V-collar
    px(ctx, cx - 2, torsoTop + 1, 4, 1, "rgba(0,0,0,0.2)");
    px(ctx, cx - 1, torsoTop + 1, 2, 2, appearance.skin);
  }

  if (appearance.jacket) {
    if (effectiveFacing === "up") {
      px(ctx, cx - 5, torsoTop + 1, 10, 6, appearance.jacket);
    } else if (effectiveFacing === "left") {
      px(ctx, cx - 3, torsoTop + 1, 8, 6, appearance.jacket);
    } else if (effectiveFacing === "right") {
      px(ctx, cx - 5, torsoTop + 1, 8, 6, appearance.jacket);
    } else {
      // Open front jacket showing shirt/tie down the center
      px(ctx, cx - 5, torsoTop + 1, 3, 6, appearance.jacket);
      px(ctx, cx + 2, torsoTop + 1, 3, 6, appearance.jacket);
    }
  }

  if (appearance.tie && effectiveFacing !== "up") {
    const tieX = effectiveFacing === "left" ? cx - 4 : effectiveFacing === "right" ? cx + 2 : cx - 1;
    px(ctx, tieX, torsoTop + 1, 2, 5, appearance.tie);
  }

  // 3. ARMS & HANDS (Typing / Walking / Panic / Celebrate / Holding Mug!)
  const typeBeat = isTyping ? Math.floor(animTime * 16) % 2 : 0;
  if (isPanic || isCelebrate) {
    // Arms raised in panic or victory celebration!
    const celebrateWave = isCelebrate && Math.floor(animTime * 10) % 2 === 1 ? 1 : 0;
    px(ctx, cx - 8, torsoTop - 4 + celebrateWave, 2, 6, appearance.jacket ?? appearance.shirt);
    px(ctx, cx - 8, torsoTop - 5 + celebrateWave, 2, 2, appearance.skin);
    px(ctx, cx + 6, torsoTop - 4 - celebrateWave, 2, 6, appearance.jacket ?? appearance.shirt);
    px(ctx, cx + 6, torsoTop - 5 - celebrateWave, 2, 2, appearance.skin);
  } else if (isTyping) {
    // Rapid alternating keyboard hands
    const lY = torsoTop + 3 + (typeBeat === 0 ? -1 : 1);
    const rY = torsoTop + 3 + (typeBeat === 1 ? -1 : 1);
    px(ctx, cx - 7, torsoTop + 1, 2, 4, appearance.jacket ?? appearance.shirt);
    px(ctx, cx + 5, torsoTop + 1, 2, 4, appearance.jacket ?? appearance.shirt);
    px(ctx, cx - 5, lY, 2, 2, appearance.skin);
    px(ctx, cx + 3, rY, 2, 2, appearance.skin);
  } else if (isInteract) {
    // Active reaching & hanging/hammering alternating arms!
    const workBeat = Math.floor(animTime * 9) % 4;
    const leftLift = workBeat === 0 || workBeat === 1 ? -4 : -1;
    const rightLift = workBeat === 2 || workBeat === 3 ? -4 : -1;
    px(ctx, cx - 7, torsoTop + leftLift, 2, 5, appearance.jacket ?? appearance.shirt);
    px(ctx, cx - 7, torsoTop + leftLift - 1, 2, 2, appearance.skin);
    px(ctx, cx + 5, torsoTop + rightLift, 2, 5, appearance.jacket ?? appearance.shirt);
    px(ctx, cx + 5, torsoTop + rightLift - 1, 2, 2, appearance.skin);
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
  if (effectiveFacing === "up") {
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
    const blink = !isCameraLook && Math.floor(animTime * 2.3 + cx) % 19 === 0;
    if (isCameraLook) {
      // Jim Halpert camera look: subtle raised eyebrow + sideways glance!
      px(ctx, cx - 3, headTop + 4, 2, 2, "#f8fafc");
      px(ctx, cx + 1, headTop + 4, 2, 2, "#f8fafc");
      px(ctx, cx - 2, headTop + 4, 1, 2, "#111827");
      px(ctx, cx + 2, headTop + 4, 1, 2, "#111827");
      px(ctx, cx - 3, headTop + 3, 2, 1, appearance.hair);
      px(ctx, cx + 1, headTop + 2, 2, 1, appearance.hair);
      px(ctx, cx - 1, headTop + 6, 3, 1, "#7c4a3a");
    } else if (!blink) {
      if (effectiveFacing === "down") {
        px(ctx, cx - 3, headTop + 4, 1, 2, "#111827");
        px(ctx, cx + 2, headTop + 4, 1, 2, "#111827");
      } else if (effectiveFacing === "left") {
        px(ctx, cx - 3, headTop + 4, 1, 2, "#111827");
      } else if (effectiveFacing === "right") {
        px(ctx, cx + 2, headTop + 4, 1, 2, "#111827");
      }
    }

    // Panic open mouth or victory smile!
    if (isPanic && effectiveFacing === "down") {
      px(ctx, cx - 1, headTop + 6, 2, 2, "#7f1d1d");
    } else if (isCelebrate && effectiveFacing === "down") {
      px(ctx, cx - 1, headTop + 6, 3, 1, "#7f1d1d");
    }

    // Glasses
    if (appearance.glasses) {
      if (effectiveFacing === "down") {
        px(ctx, cx - 4, headTop + 3, 3, 3, "rgba(255,255,255,0.35)");
        px(ctx, cx + 1, headTop + 3, 3, 3, "rgba(255,255,255,0.35)");
        px(ctx, cx - 1, headTop + 4, 2, 1, "#334155");
      } else if (effectiveFacing === "left") {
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

  // Maintenance / Decorator Cap
  if (appearance.cap) {
    px(ctx, cx - 5, headTop - 1, 10, 3, appearance.cap);
    if (effectiveFacing === "left") {
      px(ctx, cx - 7, headTop + 1, 3, 1, appearance.cap);
    } else if (effectiveFacing === "right") {
      px(ctx, cx + 4, headTop + 1, 3, 1, appearance.cap);
    } else if (effectiveFacing === "down") {
      px(ctx, cx - 4, headTop + 1, 8, 1, "#0f172a");
    }
  }

  // Front chair backrest if seated facing UP (e.g. Dwight's facing-up desk!)
  if (isSitting && effectiveFacing === "up") {
    px(ctx, cx - 5, cy - 9, 10, 7, "#1e293b");
    px(ctx, cx - 4, cy - 8, 8, 5, "#334155");
  }

  // 5. HELD ITEMS IN HAND (Coffee Mug, Manila Folder, Paintbrush, Extinguisher, Wrench, Box!)
  if (heldItem === "coffee") {
    const mx = effectiveFacing === "left" ? cx - 9 : cx + 6;
    const my = torsoTop + 2;
    px(ctx, mx, my, 4, 5, "#ffffff");
    px(ctx, mx + 1, my + 1, 2, 1, "#6b3e26");
    px(ctx, mx + 4, my + 1, 1, 3, "#cbd5e1");
    // Animated rising pixel steam!
    const steamShift = Math.floor(animTime * 4) % 2;
    px(ctx, mx + 1 + steamShift, my - 3, 1, 2, "rgba(255,255,255,0.75)");
    px(ctx, mx + 2 - steamShift, my - 5, 1, 1, "rgba(255,255,255,0.5)");
  } else if (heldItem === "folder") {
    const fx = effectiveFacing === "left" ? cx - 10 : cx + 5;
    const fy = torsoTop + 2;
    px(ctx, fx, fy, 5, 6, "#f59e0b");
    px(ctx, fx + 1, fy + 1, 3, 4, "#fef3c7");
  } else if (heldItem === "brush") {
    const bx = cx + 6;
    const by = torsoTop;
    px(ctx, bx, by, 1, 6, "#78350f");
    px(ctx, bx, by - 2, 2, 2, "#ec4899");
  } else if (heldItem === "extinguisher") {
    const dir = effectiveFacing === "left" ? -1 : 1;
    const ex = dir < 0 ? cx - 10 : cx + 6;
    const ey = torsoTop;
    px(ctx, ex, ey + 1, 4, 7, "#dc2626");
    px(ctx, ex + 1, ey + 1, 1, 6, "#ef4444");
    px(ctx, ex + 1, ey - 1, 2, 2, "#cbd5e1");
    px(ctx, dir < 0 ? ex - 3 : ex + 4, ey, 3, 1, "#0f172a");
    px(ctx, dir < 0 ? ex - 4 : ex + 6, ey + 1, 2, 2, "#1e293b");
  } else if (heldItem === "wrench") {
    const swing = isInteract ? (Math.floor(animTime * 9) % 2 === 0 ? -2 : 0) : 0;
    const wx = effectiveFacing === "left" ? cx - 9 : cx + 6;
    const wy = (isInteract ? torsoTop - 7 : torsoTop - 1) + swing;
    px(ctx, wx + 1, wy + 2, 2, 6, "#cbd5e1");
    px(ctx, wx + 2, wy + 3, 1, 5, "#94a3b8");
    px(ctx, wx, wy, 4, 2, "#e2e8f0");
    px(ctx, wx + 1, wy, 2, 1, "#64748b");
  } else if (heldItem === "garland") {
    const wave = Math.floor(animTime * 8) % 2 === 0 ? 0 : 1;
    const gx = cx - 7;
    const gy = (isInteract ? torsoTop - 7 : torsoTop) + wave;
    // Festive 3-color hanging ribbon strip held up high!
    px(ctx, gx, gy, 14, 1, "#0f172a");
    px(ctx, gx + 1, gy + 1, 4, 3, "#ef4444");
    px(ctx, gx + 5, gy + 2, 4, 3, "#facc15");
    px(ctx, gx + 9, gy + 1, 4, 3, "#22c55e");
    px(ctx, gx + 2, gy + 2, 2, 2, "#ec4899");
  } else if (heldItem === "box") {
    if (effectiveFacing === "up") {
      px(ctx, cx - 6, torsoTop + 1, 2, 5, "#b45309");
      px(ctx, cx + 4, torsoTop + 1, 2, 5, "#b45309");
    } else {
      const bx = effectiveFacing === "left" ? cx - 10 : effectiveFacing === "right" ? cx + 2 : cx - 4;
      const by = torsoTop + 1;
      px(ctx, bx - 1, by - 1, 10, 8, "#451a03");
      px(ctx, bx, by, 8, 6, "#b45309");
      px(ctx, bx, by, 8, 2, "#d97706");
      px(ctx, bx + 3, by, 2, 4, "#fde68a");
      px(ctx, bx - 1, by + 2, 2, 2, appearance.skin);
      px(ctx, bx + 7, by + 2, 2, 2, appearance.skin);
    }
  } else if (heldItem === "umbrella") {
    const ux = cx - 7;
    const uy = headTop - 6;
    px(ctx, cx, uy + 5, 1, 7, "#475569");
    px(ctx, cx - 1, uy + 11, 2, 1, "#92400e");
    px(ctx, ux + 2, uy, 10, 2, "#0284c7");
    px(ctx, ux, uy + 2, 14, 3, "#38bdf8");
    px(ctx, ux + 4, uy + 2, 4, 3, "#0ea5e9");
    px(ctx, cx, uy - 1, 1, 1, "#cbd5e1");
  } else if (heldItem === "delivery_box") {
    const dx = effectiveFacing === "left" ? cx - 11 : effectiveFacing === "right" ? cx + 3 : cx - 5;
    const dy = torsoTop + 2;
    px(ctx, dx - 1, dy - 1, 12, 6, "#78350f");
    px(ctx, dx, dy, 10, 4, "#fde68a");
    px(ctx, dx + 1, dy + 1, 8, 2, "#f59e0b");
    px(ctx, dx + 3, dy + 1, 4, 2, "#dc2626");
    const steam = Math.floor(animTime * 4) % 2;
    px(ctx, dx + 3 + steam, dy - 3, 1, 2, "rgba(255,255,255,0.75)");
    px(ctx, dx + 7 - steam, dy - 4, 1, 2, "rgba(255,255,255,0.6)");
  }

  ctx.restore();
}

/**
 * Draws spinning thinking gears (>15s), a flashing lightbulb on insight, Swarm energy aura, or stalled watchdog hourglass.
 */
export function drawThinkingGearsOrBulb(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  mode: "gears" | "bulb" | "on_fire" | "hourglass",
  animTime: number,
): void {
  const cx = Math.round(x);
  const cy = Math.round(y);
  ctx.save();

  if (mode === "gears") {
    const gx = cx - 5;
    const gy = cy - 31 + Math.round(Math.sin(animTime * 4));
    const phase = Math.floor(animTime * 6) % 2;

    const drawGear5x5 = (ox: number, oy: number, color: string, alt: boolean) => {
      px(ctx, ox + 1, oy + 1, 3, 3, color);
      px(ctx, ox + 2, oy + 2, 1, 1, "#0f172a");
      if (alt) {
        px(ctx, ox + 2, oy, 1, 1, color);
        px(ctx, ox + 2, oy + 4, 1, 1, color);
        px(ctx, ox, oy + 2, 1, 1, color);
        px(ctx, ox + 4, oy + 2, 1, 1, color);
      } else {
        px(ctx, ox, oy, 1, 1, color);
        px(ctx, ox + 4, oy, 1, 1, color);
        px(ctx, ox, oy + 4, 1, 1, color);
        px(ctx, ox + 4, oy + 4, 1, 1, color);
      }
    };

    drawGear5x5(gx, gy, "#38bdf8", phase === 0);
    drawGear5x5(gx + 6, gy - 2, "#94a3b8", phase === 1);
  } else if (mode === "bulb") {
    const bx = cx;
    const by = cy - 34 - Math.round(Math.abs(Math.sin(animTime * 6)));
    px(ctx, bx - 4, by - 2, 9, 9, "rgba(250, 204, 21, 0.28)");
    px(ctx, bx - 2, by, 5, 5, "#78350f");
    px(ctx, bx - 1, by, 3, 4, "#fef08a");
    px(ctx, bx, by + 1, 1, 2, "#f59e0b");
    px(ctx, bx - 1, by + 4, 3, 2, "#94a3b8");
    if (Math.floor(animTime * 8) % 2 === 0) {
      px(ctx, bx - 4, by + 1, 1, 1, "#fef08a");
      px(ctx, bx + 4, by + 1, 1, 1, "#fef08a");
      px(ctx, bx, by - 3, 1, 2, "#fef08a");
    }
  } else if (mode === "hourglass") {
    const hx = cx + 8;
    const hy = cy - 28 + Math.round(Math.sin(animTime * 4));
    const sandTick = Math.floor(animTime * 3) % 2;
    px(ctx, hx - 3, hy, 7, 1, "#92400e");
    px(ctx, hx - 3, hy + 8, 7, 1, "#92400e");
    px(ctx, hx - 2, hy + 1, 5, 3, "#fde68a");
    px(ctx, hx - 1, hy + 4, 3, 1, "#f59e0b");
    px(ctx, hx - 2, hy + 5, 5, 3, "#fef3c7");
    px(ctx, hx - 1, hy + 6 + sandTick, 3, 2 - sandTick, "#f59e0b");
  } else {
    // Subtle shimmering Swarm gold/orange energy sparks around character
    for (let i = 0; i < 6; i++) {
      const angle = animTime * 4.2 + (i * Math.PI * 2) / 6;
      const sx = Math.round(cx + Math.cos(angle) * 8);
      const sy = Math.round(cy - 10 - ((animTime * 14 + i * 4) % 14));
      const color = i % 3 === 0 ? "#fef08a" : i % 3 === 1 ? "#facc15" : "#fb923c";
      px(ctx, sx, sy, 1, i % 2 === 0 ? 2 : 1, color);
    }
  }

  ctx.restore();
}

export function drawPixelOfficePet(
  ctx: CanvasRenderingContext2D,
  opts: {
    x: number;
    y: number;
    kind: "dog" | "cat";
    sleeping: boolean;
    startled: boolean;
    facing: Facing;
    animTime: number;
  },
): void {
  const cx = Math.round(opts.x);
  const jump = opts.startled ? -Math.abs(Math.round(Math.sin(opts.animTime * 16) * 4)) : 0;
  const step = !opts.sleeping && !opts.startled ? Math.round(Math.sin(opts.animTime * 10)) : 0;
  const cy = Math.round(opts.y) + jump;
  const dir = opts.facing === "left" ? -1 : 1;

  ctx.save();
  px(ctx, cx - 5, Math.round(opts.y) + 1, 10, 3, "rgba(0,0,0,0.22)");

  if (opts.kind === "dog") {
    const fur = "#d97706";
    const lightFur = "#fde68a";
    const ear = "#78350f";
    if (opts.sleeping) {
      px(ctx, cx - 5, cy - 4, 10, 5, "#18181b");
      px(ctx, cx - 4, cy - 3, 8, 3, fur);
      px(ctx, cx - 4, cy - 4, 4, 3, lightFur);
      px(ctx, cx - 2, cy - 3, 1, 1, "#18181b");
      if (Math.floor(opts.animTime * 2) % 2 === 0) {
        ctx.font = "bold 6px monospace";
        ctx.fillStyle = "#e0f2fe";
        ctx.fillText("z", cx + 4, cy - 6);
      }
    } else {
      // Wagging tail
      const tailWag = Math.floor(opts.animTime * 10) % 2 === 0 ? -1 : 1;
      px(ctx, cx - dir * 5, cy - 6 + tailWag, 2, 2, fur);
      // Body + legs
      px(ctx, cx - 4, cy - 6, 8, 5, fur);
      px(ctx, cx - 3, cy - 2, 2, 2 + (step > 0 ? 1 : 0), lightFur);
      px(ctx, cx + 1, cy - 2, 2, 2 - (step > 0 ? 1 : 0), lightFur);
      // Red collar
      px(ctx, cx + dir * 2, cy - 6, 2, 1, "#ef4444");
      // Head & floppy ears
      const hx = cx + (dir > 0 ? 1 : -6);
      px(ctx, hx, cy - 10, 6, 5, fur);
      px(ctx, hx + (dir > 0 ? 0 : 4), cy - 10, 2, 4, ear);
      px(ctx, hx + (dir > 0 ? 3 : 1), cy - 9, 1, 1, "#18181b");
      px(ctx, hx + (dir > 0 ? 5 : 0), cy - 8, 1, 1, "#18181b");
    }
  } else {
    // Sleek Scranton Tuxedo/Bandit Cat!
    const fur = "#1e293b";
    const chest = "#f8fafc";
    if (opts.sleeping) {
      px(ctx, cx - 5, cy - 4, 9, 4, fur);
      px(ctx, cx - 2, cy - 3, 3, 2, chest);
      px(ctx, cx - 4, cy - 5, 1, 1, fur);
      px(ctx, cx - 2, cy - 5, 1, 1, fur);
      if (Math.floor(opts.animTime * 2) % 2 === 0) {
        ctx.font = "bold 6px monospace";
        ctx.fillStyle = "#e0f2fe";
        ctx.fillText("z", cx + 4, cy - 6);
      }
    } else {
      const tailSway = Math.floor(opts.animTime * 6) % 2 === 0 ? -1 : 0;
      px(ctx, cx - dir * 5, cy - 8 + tailSway, 2, 4, fur);
      px(ctx, cx - 4, cy - 5, 8, 4, fur);
      px(ctx, cx + dir * 2, cy - 4, 2, 3, chest);
      px(ctx, cx - 3, cy - 1, 1, 2, chest);
      px(ctx, cx + 2, cy - 1, 1, 2, chest);
      const hx = cx + (dir > 0 ? 1 : -5);
      px(ctx, hx, cy - 9, 5, 4, fur);
      px(ctx, hx, cy - 11, 1, 2, fur);
      px(ctx, hx + 4, cy - 11, 1, 2, fur);
      px(ctx, hx + (dir > 0 ? 3 : 1), cy - 8, 1, 1, "#4ade80");
    }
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
  labelOffsetY?: number;
  hideIdleStatusTag?: boolean;
}): void {
  const {
    ctx,
    x,
    y,
    name,
    reaction,
    statusTag,
    isError,
    isWorking,
    selected,
    animTime,
    labelOffsetY = 0,
    hideIdleStatusTag = false,
  } = params;
  const cx = Math.round(x);
  const floatY = Math.round(Math.sin(animTime * 5) * 1.5);
  const offsetY = Math.round(labelOffsetY);
  const suppressIdleNoise = Boolean(hideIdleStatusTag) && !isWorking && !isError && !selected;

  ctx.save();

  // 1. Compact name badge cleanly under feet (never shifted upward over the character)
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

  // 2. Overhead Reaction Emote OR Active Action Bubble (offsetY only stacks overhead bubbles when stationary actors cluster)
  const bubbleTopY = Math.round(y - 36 + floatY + offsetY);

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
  } else if (!suppressIdleNoise && statusTag && (isWorking || isError || selected)) {
    ctx.font = "bold 7px monospace";
    const clipped = statusTag.length > 21 ? `${statusTag.slice(0, 20)}…` : statusTag;
    const tw = Math.ceil(ctx.measureText(clipped).width) + 8;
    const minTx = cx < 0 ? -156 : 4;
    const tx = Math.max(minTx, Math.min(636 - tw, Math.round(cx - tw / 2)));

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

export function getAgentPixelPortraitUrl(deskId: string, style: CharacterStyle, casualFriday = false): string {
  const key = `${deskId}-${style.shirt}-${casualFriday ? "fri" : "std"}`;
  const cached = portraitCache.get(key);
  if (cached) return cached;

  const c = document.createElement("canvas");
  c.width = 20;
  c.height = 22;
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  const app = getPixelAppearance(deskId, style, casualFriday);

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

