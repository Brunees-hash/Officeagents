import type { AgentCustomization, CharacterStyle } from "../server/types.js";
import type { Facing } from "./pixel-map.js";

export type SpritePose =
  | "walk"
  | "idle"
  | "sit_type"
  | "sit_idle"
  | "panic"
  | "interact"
  | "camera_look"
  | "celebrate"
  | "yawn_sleep"
  | "stretch"
  | "watch_check"
  | "sip_coffee"
  | "pet_animal"
  | "high_five"
  | "stamp_desk"
  | "eat_saltena"
  | "clapperboard"
  | "paint_easel"
  | "rack_inspect"
  | "turbo_type"
  | "phone_call"
  | "pace_think"
  | "whiteboard_present"
  | "fan_heat"
  | "duck_cover"
  | "chair_spin";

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
  | "delivery_box"
  | "saltena"
  | "clapperboard"
  | "stamp"
  | "flashlight";

export interface CharacterEffects {
  seated?: boolean;
  soot?: boolean;
  sweat?: boolean;
  sleepyZzz?: boolean;
  annexStandby?: boolean;
  annexSpark?: boolean;
  waveHand?: boolean;
  shockedGaze?: boolean;
  turbo?: boolean;
  shiverScarf?: boolean;
  sunglasses?: boolean;
  seasonalHat?: "camba" | "santa" | "carnaval" | "halloween" | "party" | null;
  gossipBeat?: 0 | 1 | 2 | null;
  sprintBob?: boolean;
}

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
  custom?: AgentCustomization | null,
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

  const resolved: PixelAppearance = !casualFriday
    ? base
    : {
        ...base,
        jacket: null,
        tie: null,
        shirt: deskId.startsWith("desk-principal-boss")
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
                      : base.shirt,
        pants: "#1e3a5f",
        casual: true,
      };

  if (!custom) return resolved;

  return {
    ...resolved,
    ...(custom.shirt ? { shirt: custom.shirt, jacket: null } : {}),
    ...(custom.hair ? { hair: custom.hair } : {}),
    ...(custom.hairStyle ? { hairStyle: custom.hairStyle } : {}),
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
  effects?: CharacterEffects;
}

/**
 * Draws an expressive 16x24 pixel-art character sprite with 4-way walking,
 * chair sitting, keyboard typing, panic waving, camera look, celebrate bounce,
 * facial expressions (soot, sweat, yawn/Zzz, shocked), social & role poses,
 * and held props (coffee, folder, brush, clapperboard, stamp, salteña, flashlight, etc.).
 */
export function drawPixelCharacter(params: DrawCharacterParams): void {
  const { ctx, x, y, facing, pose, animTime, appearance, heldItem, selected, dimmed, effects } = params;

  ctx.save();
  if (dimmed) {
    ctx.globalAlpha = 0.3;
  }

  const isWalking = pose === "walk" || pose === "pace_think";
  const isTyping = pose === "sit_type";
  const isTurboType = pose === "turbo_type";
  const isPanic = pose === "panic";
  const isInteract = pose === "interact";
  const isCameraLook = pose === "camera_look";
  const isCelebrate = pose === "celebrate";
  const isYawnSleep = pose === "yawn_sleep";
  const isStretch = pose === "stretch";
  const isWatchCheck = pose === "watch_check";
  const isSipCoffee = pose === "sip_coffee";
  const isPetAnimal = pose === "pet_animal";
  const isHighFive = pose === "high_five";
  const isStampDesk = pose === "stamp_desk";
  const isEatSaltena = pose === "eat_saltena";
  const isClapperboard = pose === "clapperboard";
  const isPaintEasel = pose === "paint_easel";
  const isRackInspect = pose === "rack_inspect";
  const isPhoneCall = pose === "phone_call";
  const isPaceThink = pose === "pace_think";
  const isWhiteboardPresent = pose === "whiteboard_present";
  const isFanHeat = pose === "fan_heat";
  const isDuckCover = pose === "duck_cover";
  const isChairSpin = pose === "chair_spin";

  const isSitting =
    pose === "sit_type" ||
    pose === "turbo_type" ||
    pose === "sit_idle" ||
    isChairSpin ||
    Boolean(
      effects?.seated &&
        (isYawnSleep ||
          isStretch ||
          isWatchCheck ||
          isSipCoffee ||
          isStampDesk ||
          isClapperboard ||
          isPhoneCall ||
          isFanHeat ||
          isDuckCover),
    );
  const effectiveFacing: Facing = isCameraLook ? "down" : facing;

  // Walk cycle 0..3
  const walkStep = isWalking ? Math.floor(animTime * (isPaceThink ? 6 : 9)) % 4 : 0;
  const bobY = isWalking
    ? walkStep % 2 === 1
      ? -1
      : 0
    : isChairSpin
      ? Math.floor(animTime * 11) % 2 === 0
        ? -1
        : 0
      : isDuckCover
        ? 2
        : isPanic
          ? Math.floor(animTime * 14) % 2 === 0
            ? -2
            : 0
          : isCelebrate
            ? Math.round(-Math.abs(Math.sin(animTime * 10)) * 2.8)
            : isStretch
              ? -1
              : isPetAnimal
                ? 1
                : isInteract || isPaintEasel || isRackInspect
                  ? Math.floor(animTime * 8) % 2 === 0
                    ? -1
                    : 0
                  : 0;
  const panicShakeX = isPanic
    ? Math.floor(animTime * 18) % 2 === 0
      ? -1
      : 1
    : isChairSpin
      ? Math.round(Math.sin(animTime * 14))
      : effects?.shiverScarf && Math.floor(animTime * 16) % 3 === 0
        ? Math.floor(animTime * 32) % 2 === 0
          ? -1
          : 1
        : 0;

  const cx = Math.round(x + panicShakeX);
  const cy = Math.round(y);

  // Selection ring on floor + floating pixel cursor arrow
  if (selected) {
    px(ctx, cx - 8, cy - 2, 16, 5, "rgba(59, 130, 246, 0.35)");
    px(ctx, cx - 7, cy - 3, 14, 1, "#60a5fa");
    px(ctx, cx - 7, cy + 3, 14, 1, "#60a5fa");
  }

  // #25 Dynamic ground pixel shadow (shrinks slightly when jumping or sprinting!)
  const shadowShrink = (isCelebrate && bobY < -1) || (effects?.sprintBob && walkStep % 2 === 1) ? 1 : 0;
  px(ctx, cx - 6 + shadowShrink, cy - 1, 12 - shadowShrink * 2, 3, "rgba(0, 0, 0, 0.28)");

  // Rolling office chair backrest when seated (including high-contrast side profiles & armrests while chair_spin!)
  if (isSitting && effectiveFacing === "down") {
    px(ctx, cx - 6, cy - 15, 12, 10, "#0f172a");
    px(ctx, cx - 5, cy - 14, 10, 8, isChairSpin ? "#475569" : "#334155");
    if (isChairSpin) {
      px(ctx, cx - 4, cy - 13, 8, 2, "#64748b");
      // Outstretched chair armrests flanking seat
      px(ctx, cx - 8, cy - 8, 2, 4, "#1e293b");
      px(ctx, cx + 6, cy - 8, 2, 4, "#1e293b");
    }
  } else if (isChairSpin && effectiveFacing === "left") {
    px(ctx, cx + 4, cy - 16, 4, 12, "#0f172a");
    px(ctx, cx + 5, cy - 15, 2, 10, "#475569");
    px(ctx, cx + 5, cy - 14, 1, 6, "#94a3b8");
  } else if (isChairSpin && effectiveFacing === "right") {
    px(ctx, cx - 8, cy - 16, 4, 12, "#0f172a");
    px(ctx, cx - 7, cy - 15, 2, 10, "#475569");
    px(ctx, cx - 6, cy - 14, 1, 6, "#94a3b8");
  }

  const bodyBaseY = (isSitting ? cy - 2 : cy) + bobY;

  // 1. LEGS & SHOES
  if (!isSitting) {
    const tapRightFoot = isWatchCheck && Math.floor(animTime * 6) % 2 === 0 ? -1 : 0;
    const leftLegOffset = isCelebrate ? (bobY < -1 ? -1 : 0) : walkStep === 1 ? -2 : walkStep === 3 ? 1 : 0;
    const rightLegOffset = isWatchCheck
      ? tapRightFoot
      : isCelebrate
        ? bobY < -1
          ? -1
          : 0
        : walkStep === 3
          ? -2
          : walkStep === 1
            ? 1
            : 0;

    // Left leg
    px(ctx, cx - 4, bodyBaseY - 6 + leftLegOffset, 3, 5, appearance.pants);
    px(ctx, cx - 4, bodyBaseY - 1 + leftLegOffset, 3, 2, "#111827");
    // Right leg
    px(ctx, cx + 1, bodyBaseY - 6 + rightLegOffset, 3, 5, appearance.pants);
    px(ctx, cx + 1, bodyBaseY - 1 + rightLegOffset, 3, 2, "#111827");
  } else {
    // Seated chair base + legs (impatient foot tap or spinning chair kicked-out feet!)
    px(ctx, cx - 5, cy - 4, 10, 3, "#1e293b");
    px(ctx, cx - 1, cy - 2, 2, 3, "#475569");
    px(ctx, cx - 4, cy, 8, 1, "#334155");
    if (isChairSpin) {
      // Spinning chrome star-base caster glints + kicked-out fluttering legs/shoes!
      const wheelTick = Math.floor(animTime * 18) % 4;
      const kickBob = Math.floor(animTime * 14) % 2;
      px(ctx, cx - 5, cy, 10, 1, "#1e293b");
      px(ctx, cx - 5 + wheelTick * 3, cy, 2, 1, "#e2e8f0");
      px(ctx, cx + 3 - wheelTick * 2, cy - 1, 1, 1, "#94a3b8");
      if (effectiveFacing === "left") {
        px(ctx, cx - 9, cy - 6 + kickBob, 5, 2, appearance.pants);
        px(ctx, cx - 11, cy - 6 + kickBob, 3, 2, "#0f172a");
        px(ctx, cx - 11, cy - 6 + kickBob, 1, 1, "#f8fafc"); // shoe highlight
      } else if (effectiveFacing === "right") {
        px(ctx, cx + 4, cy - 6 + kickBob, 5, 2, appearance.pants);
        px(ctx, cx + 8, cy - 6 + kickBob, 3, 2, "#0f172a");
        px(ctx, cx + 10, cy - 6 + kickBob, 1, 1, "#f8fafc");
      } else if (effectiveFacing === "down") {
        px(ctx, cx - 8, cy - 5 + kickBob, 4, 2, appearance.pants);
        px(ctx, cx - 10, cy - 4 + kickBob, 3, 2, "#0f172a");
        px(ctx, cx + 4, cy - 5 + (1 - kickBob), 4, 2, appearance.pants);
        px(ctx, cx + 7, cy - 4 + (1 - kickBob), 3, 2, "#0f172a");
      }
    } else if (isWatchCheck && Math.floor(animTime * 6) % 2 === 0) {
      px(ctx, cx + 2, cy - 1, 2, 1, "#0f172a");
    }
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

  // #1 Soot smudges on shirt/jacket after PC explosion!
  if (effects?.soot) {
    px(ctx, cx - 4, torsoTop + 2, 3, 2, "rgba(15, 23, 42, 0.58)");
    px(ctx, cx + 1, torsoTop + 4, 3, 2, "rgba(15, 23, 42, 0.52)");
    px(ctx, cx - 1, torsoTop + 1, 2, 2, "rgba(30, 41, 59, 0.45)");
  }

  // 3. ARMS & HANDS
  const sleeveColor = appearance.jacket ?? appearance.shirt;
  const typeBeat = isTyping ? Math.floor(animTime * 16) % 2 : 0;
  if (isPanic || isCelebrate) {
    const celebrateWave = isCelebrate && Math.floor(animTime * 10) % 2 === 1 ? 1 : 0;
    px(ctx, cx - 8, torsoTop - 4 + celebrateWave, 2, 6, sleeveColor);
    px(ctx, cx - 8, torsoTop - 5 + celebrateWave, 2, 2, appearance.skin);
    px(ctx, cx + 6, torsoTop - 4 - celebrateWave, 2, 6, sleeveColor);
    px(ctx, cx + 6, torsoTop - 5 - celebrateWave, 2, 2, appearance.skin);
  } else if (isStretch) {
    // #4 Full Y-stretch overhead!
    const stretchLift = Math.round(Math.sin(animTime * 3.5));
    px(ctx, cx - 8, torsoTop - 6 + stretchLift, 2, 7, sleeveColor);
    px(ctx, cx - 8, torsoTop - 8 + stretchLift, 2, 2, appearance.skin);
    px(ctx, cx + 6, torsoTop - 6 + stretchLift, 2, 7, sleeveColor);
    px(ctx, cx + 6, torsoTop - 8 + stretchLift, 2, 2, appearance.skin);
  } else if (isHighFive) {
    // #13 Snappy high-five arm shot upward toward partner!
    const slap = Math.floor(animTime * 10) % 2 === 0 ? -1 : 0;
    if (effectiveFacing === "left") {
      px(ctx, cx - 8, torsoTop - 5 + slap, 2, 6, sleeveColor);
      px(ctx, cx - 9, torsoTop - 7 + slap, 2, 2, appearance.skin);
      px(ctx, cx + 5, torsoTop + 1, 2, 5, sleeveColor);
      px(ctx, cx + 5, torsoTop + 5, 2, 2, appearance.skin);
    } else {
      px(ctx, cx - 7, torsoTop + 1, 2, 5, sleeveColor);
      px(ctx, cx - 7, torsoTop + 5, 2, 2, appearance.skin);
      px(ctx, cx + 6, torsoTop - 5 + slap, 2, 6, sleeveColor);
      px(ctx, cx + 7, torsoTop - 7 + slap, 2, 2, appearance.skin);
    }
  } else if (isWatchCheck) {
    // #5 Left wrist lifted to inspect watch!
    px(ctx, cx - 6, torsoTop, 2, 4, sleeveColor);
    px(ctx, cx - 4, torsoTop + 1, 3, 2, appearance.skin);
    px(ctx, cx - 3, torsoTop + 1, 1, 2, "#94a3b8"); // shiny watch band
    px(ctx, cx - 3, torsoTop + 1, 1, 1, "#38bdf8"); // watch dial glint
    px(ctx, cx + 5, torsoTop + 1, 2, 5, sleeveColor);
    px(ctx, cx + 5, torsoTop + 5, 2, 2, appearance.skin);
  } else if (isSipCoffee || isEatSaltena) {
    // #6 / #18 Lifting coffee mug or salteña right up to mouth!
    const lift = Math.floor(animTime * 4) % 2 === 0 ? -2 : -1;
    px(ctx, cx - 7, torsoTop + 1, 2, 5, sleeveColor);
    px(ctx, cx - 7, torsoTop + 5, 2, 2, appearance.skin);
    px(ctx, cx + 5, torsoTop - 1 + lift, 2, 5, sleeveColor);
    px(ctx, cx + 3, torsoTop - 2 + lift, 3, 2, appearance.skin);
  } else if (isPetAnimal) {
    // #16 Leaning down petting the dog/cat gently!
    const stroke = Math.floor(animTime * 7) % 2 === 0 ? 0 : 1;
    const reachDir = effectiveFacing === "left" ? -1 : 1;
    px(ctx, cx - 7, torsoTop + 2, 2, 5, sleeveColor);
    px(ctx, cx + 5, torsoTop + 2, 2, 5, sleeveColor);
    px(ctx, cx + reachDir * 6 - 1, torsoTop + 7 + stroke, 3, 2, appearance.skin);
  } else if (isStampDesk) {
    // #20 Slamming Odoo rubber stamp down onto paperwork!
    const slamPhase = Math.floor(animTime * 5) % 3; // 0: up, 1: slam down, 2: hold
    const armY = slamPhase === 0 ? torsoTop - 4 : torsoTop + 2;
    px(ctx, cx - 7, torsoTop + 1, 2, 5, sleeveColor);
    px(ctx, cx - 7, torsoTop + 5, 2, 2, appearance.skin);
    px(ctx, cx + 5, armY, 2, 5, sleeveColor);
    px(ctx, cx + 5, armY + 4, 2, 2, appearance.skin);
  } else if (isPaintEasel) {
    // #21a Creative brush sweeping across easel canvas!
    const sweepX = Math.round(Math.sin(animTime * 8) * 2);
    const sweepY = Math.round(Math.cos(animTime * 6) * 2);
    px(ctx, cx - 7, torsoTop + 1, 2, 5, sleeveColor);
    px(ctx, cx - 7, torsoTop + 5, 2, 2, appearance.skin);
    px(ctx, cx + 5, torsoTop - 2 + sweepY, 2, 5, sleeveColor);
    px(ctx, cx + 6 + sweepX, torsoTop - 3 + sweepY, 2, 2, appearance.skin);
  } else if (isClapperboard) {
    // #21b Both hands holding cinema clapperboard out front!
    px(ctx, cx - 7, torsoTop - 1, 2, 5, sleeveColor);
    px(ctx, cx - 5, torsoTop + 1, 2, 2, appearance.skin);
    px(ctx, cx + 5, torsoTop - 1, 2, 5, sleeveColor);
    px(ctx, cx + 3, torsoTop + 1, 2, 2, appearance.skin);
  } else if (isRackInspect) {
    // #19 Cisco tech inspecting server rack with wrench & flashlight!
    const toolTick = Math.floor(animTime * 8) % 2;
    px(ctx, cx - 7, torsoTop - 3 + toolTick, 2, 5, sleeveColor);
    px(ctx, cx - 7, torsoTop - 4 + toolTick, 2, 2, appearance.skin);
    px(ctx, cx + 5, torsoTop - 2 - toolTick, 2, 5, sleeveColor);
    px(ctx, cx + 5, torsoTop - 3 - toolTick, 2, 2, appearance.skin);
  } else if (isDuckCover) {
    // #23 Tornado / Meteor Shower: arms folded tightly shielding head!
    px(ctx, cx - 7, torsoTop - 4, 3, 5, sleeveColor);
    px(ctx, cx - 5, torsoTop - 5, 4, 2, appearance.skin);
    px(ctx, cx + 4, torsoTop - 4, 3, 5, sleeveColor);
    px(ctx, cx + 1, torsoTop - 5, 4, 2, appearance.skin);
  } else if (isFanHeat) {
    // #23 Heatwave: fanning rapidly with a pixel paper/folder!
    const flap = Math.floor(animTime * 11) % 2;
    px(ctx, cx - 7, torsoTop + 1, 2, 5, sleeveColor);
    px(ctx, cx - 7, torsoTop + 5, 2, 2, appearance.skin);
    px(ctx, cx + 5, torsoTop - 2 + flap, 2, 5, sleeveColor);
    px(ctx, cx + 5, torsoTop - 3 + flap, 2, 2, appearance.skin);
    // Waving paper fan beside face
    px(ctx, cx + 6 + flap, torsoTop - 7 + flap, 4, 5, "#fef3c7");
    px(ctx, cx + 7 + flap, torsoTop - 6 + flap, 2, 3, "#f59e0b");
  } else if (isPhoneCall) {
    // #9 Holding telephone handset receiver up to ear!
    px(ctx, cx - 7, torsoTop + 1, 2, 5, sleeveColor);
    px(ctx, cx - 7, torsoTop + 5, 2, 2, appearance.skin);
    px(ctx, cx + 5, torsoTop - 3, 2, 5, sleeveColor);
    px(ctx, cx + 4, torsoTop - 4, 2, 2, appearance.skin);
    // Crisp black telephone handset receiver
    px(ctx, cx + 5, torsoTop - 7, 2, 6, "#0f172a");
    px(ctx, cx + 4, torsoTop - 7, 2, 2, "#334155");
    px(ctx, cx + 4, torsoTop - 3, 2, 2, "#334155");
  } else if (isWhiteboardPresent) {
    // #11 Pointing up at conference whiteboard with a pointer stick!
    const ptrBeat = Math.floor(animTime * 5) % 2;
    px(ctx, cx - 7, torsoTop + 1, 2, 5, sleeveColor);
    px(ctx, cx - 7, torsoTop + 5, 2, 2, appearance.skin);
    px(ctx, cx + 5, torsoTop - 5 + ptrBeat, 2, 6, sleeveColor);
    px(ctx, cx + 6, torsoTop - 6 + ptrBeat, 2, 2, appearance.skin);
    // Wooden/laser pointer stick extending upward
    px(ctx, cx + 7, torsoTop - 12 + ptrBeat, 1, 7, "#e2e8f0");
    px(ctx, cx + 7, torsoTop - 13 + ptrBeat, 2, 2, "#ef4444"); // laser dot tip!
  } else if (isChairSpin) {
    // #8 Wheee! Arms flung wide out horizontally while spinning on swivel chair!
    const wingBob = Math.floor(animTime * 12) % 2 === 0 ? -1 : 1;
    if (effectiveFacing === "left" || effectiveFacing === "right") {
      // Side profile spin: arms swept boldly forward & back!
      px(ctx, cx - 9, torsoTop + 1 + wingBob, 4, 2, sleeveColor);
      px(ctx, cx - 11, torsoTop + 1 + wingBob, 2, 2, appearance.skin);
      px(ctx, cx + 5, torsoTop + 1 - wingBob, 4, 2, sleeveColor);
      px(ctx, cx + 9, torsoTop + 1 - wingBob, 2, 2, appearance.skin);
    } else {
      // Front/back spin: full airplane arms outstretched wide!
      px(ctx, cx - 10, torsoTop + wingBob, 5, 2, sleeveColor);
      px(ctx, cx - 12, torsoTop - 1 + wingBob, 2, 2, appearance.skin);
      px(ctx, cx + 5, torsoTop - wingBob, 5, 2, sleeveColor);
      px(ctx, cx + 10, torsoTop - 1 - wingBob, 2, 2, appearance.skin);
    }
  } else if (isPaceThink) {
    // #10 Thoughtful pacing with hands clasped behind back!
    px(ctx, cx - 6, torsoTop + 2, 2, 4, sleeveColor);
    px(ctx, cx + 4, torsoTop + 2, 2, 4, sleeveColor);
    if (effectiveFacing === "up") {
      px(ctx, cx - 3, torsoTop + 4, 6, 2, appearance.skin);
    }
  } else if (isTyping || isTurboType) {
    // Rapid alternating keyboard hands (#7 Turbo doubles speed + wider motion!)
    const fastBeat = isTurboType ? Math.floor(animTime * 30) % 2 : typeBeat;
    const amp = isTurboType ? 2 : 1;
    const lY = torsoTop + 3 + (fastBeat === 0 ? -amp : amp);
    const rY = torsoTop + 3 + (fastBeat === 1 ? -amp : amp);
    px(ctx, cx - 7, torsoTop + 1, 2, 4, sleeveColor);
    px(ctx, cx + 5, torsoTop + 1, 2, 4, sleeveColor);
    px(ctx, cx - 5, lY, 2, 2, appearance.skin);
    px(ctx, cx + 3, rY, 2, 2, appearance.skin);
  } else if (isInteract) {
    // Active reaching & hanging/hammering alternating arms!
    const workBeat = Math.floor(animTime * 9) % 4;
    const leftLift = workBeat === 0 || workBeat === 1 ? -4 : -1;
    const rightLift = workBeat === 2 || workBeat === 3 ? -4 : -1;
    px(ctx, cx - 7, torsoTop + leftLift, 2, 5, sleeveColor);
    px(ctx, cx - 7, torsoTop + leftLift - 1, 2, 2, appearance.skin);
    px(ctx, cx + 5, torsoTop + rightLift, 2, 5, sleeveColor);
    px(ctx, cx + 5, torsoTop + rightLift - 1, 2, 2, appearance.skin);
  } else {
    const armSwing = isWalking ? (walkStep === 1 ? -1 : walkStep === 3 ? 1 : 0) : 0;
    px(ctx, cx - 7, torsoTop + 1 + armSwing, 2, 5, sleeveColor);
    px(ctx, cx - 7, torsoTop + 5 + armSwing, 2, 2, appearance.skin);
    if (effects?.waveHand) {
      // #15 Quick hallway wave while passing a coworker!
      const waveWag = Math.floor(animTime * 12) % 2 === 0 ? -1 : 1;
      px(ctx, cx + 6, torsoTop - 4, 2, 5, sleeveColor);
      px(ctx, cx + 6 + waveWag, torsoTop - 6, 2, 2, appearance.skin);
    } else {
      px(ctx, cx + 5, torsoTop + 1 - armSwing, 2, 5, sleeveColor);
      px(ctx, cx + 5, torsoTop + 5 - armSwing, 2, 2, appearance.skin);
    }
  }

  // 4. HEAD, FACE & HAIR
  const sleepyNod = isYawnSleep ? (Math.sin(animTime * 2.2) > 0.35 ? 1 : 0) : 0;
  const headTop = torsoTop - 9 + sleepyNod;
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
      px(ctx, cx - 4, headTop + 1, 3, 2, appearance.hair);
      px(ctx, cx + 1, headTop + 1, 3, 2, appearance.hair);
      px(ctx, cx - 1, headTop + 1, 1, 2, appearance.skin);
    } else if (appearance.hairStyle === "tousled") {
      px(ctx, cx - 5, headTop + 1, 2, 3, appearance.hair);
      px(ctx, cx + 3, headTop + 1, 2, 2, appearance.hair);
    }

    // #1 Soot smudges on cheeks & forehead!
    if (effects?.soot) {
      px(ctx, cx - 4, headTop + 5, 2, 2, "rgba(15, 23, 42, 0.55)");
      px(ctx, cx + 2, headTop + 5, 2, 2, "rgba(15, 23, 42, 0.55)");
      px(ctx, cx - 2, headTop + 2, 4, 1, "rgba(15, 23, 42, 0.45)");
    }

    // Eyes
    const blink = !isCameraLook && !isYawnSleep && !effects?.soot && !effects?.shockedGaze && Math.floor(animTime * 2.3 + cx) % 19 === 0;
    if (effects?.soot) {
      // #1 Dizzy spiral eyes (@_@) alternating pixels!
      const spin = Math.floor(animTime * 8) % 2;
      px(ctx, cx - 4, headTop + 4, 3, 2, "#f8fafc");
      px(ctx, cx + 1, headTop + 4, 3, 2, "#f8fafc");
      px(ctx, cx - 3 + spin, headTop + 4, 1, 1, "#0f172a");
      px(ctx, cx - 2 - spin, headTop + 5, 1, 1, "#0f172a");
      px(ctx, cx + 1 + spin, headTop + 4, 1, 1, "#0f172a");
      px(ctx, cx + 2 - spin, headTop + 5, 1, 1, "#0f172a");
      px(ctx, cx - 1, headTop + 6, 2, 1, "#334155");
    } else if (effects?.shockedGaze) {
      // #12 Wide-eyed shock looking toward explosion!
      px(ctx, cx - 4, headTop + 3, 3, 3, "#ffffff");
      px(ctx, cx + 1, headTop + 3, 3, 3, "#ffffff");
      const pupilShift = effectiveFacing === "left" ? -1 : effectiveFacing === "right" ? 1 : 0;
      px(ctx, cx - 3 + pupilShift, headTop + 4, 1, 1, "#0f172a");
      px(ctx, cx + 2 + pupilShift, headTop + 4, 1, 1, "#0f172a");
      px(ctx, cx - 1, headTop + 6, 2, 2, "#7f1d1d");
    } else if (isYawnSleep) {
      // #3 Closed drowsy eyelids + periodic big yawn!
      px(ctx, cx - 3, headTop + 4, 2, 1, "#111827");
      px(ctx, cx + 1, headTop + 4, 2, 1, "#111827");
      const yawning = animTime % 3.6 < 1.1;
      if (yawning && effectiveFacing === "down") {
        px(ctx, cx - 1, headTop + 5, 2, 2, "#7f1d1d");
      }
    } else if (isCameraLook || isWatchCheck) {
      // Jim Halpert camera look or impatient watch glance!
      px(ctx, cx - 3, headTop + 4, 2, 2, "#f8fafc");
      px(ctx, cx + 1, headTop + 4, 2, 2, "#f8fafc");
      const lookX = isWatchCheck ? 0 : 1;
      px(ctx, cx - 3 + lookX, headTop + 4, 1, 2, "#111827");
      px(ctx, cx + 1 + lookX, headTop + 4, 1, 2, "#111827");
      px(ctx, cx - 3, headTop + 3, 2, 1, appearance.hair);
      px(ctx, cx + 1, headTop + 2, 2, 1, appearance.hair);
      px(ctx, cx - 1, headTop + 6, 3, 1, "#7c4a3a");
    } else if (isChairSpin && effectiveFacing === "down") {
      // #8 Gleeful spinning grin & happy squinting eyes!
      px(ctx, cx - 3, headTop + 4, 2, 1, "#111827");
      px(ctx, cx + 1, headTop + 4, 2, 1, "#111827");
      px(ctx, cx - 4, headTop + 5, 1, 1, "#f43f5e"); // rosy spinning cheeks!
      px(ctx, cx + 3, headTop + 5, 1, 1, "#f43f5e");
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

    // Expressive mouths
    if (!effects?.soot && !effects?.shockedGaze && !isYawnSleep) {
      if (isPanic && effectiveFacing === "down") {
        px(ctx, cx - 1, headTop + 6, 2, 2, "#7f1d1d");
      } else if (isChairSpin && effectiveFacing === "down") {
        px(ctx, cx - 2, headTop + 6, 4, 2, "#7f1d1d");
        px(ctx, cx - 1, headTop + 6, 2, 1, "#f8fafc"); // bright gleeful smile teeth!
      } else if ((isCelebrate || isStretch || isHighFive || isPetAnimal) && effectiveFacing === "down") {
        px(ctx, cx - 2, headTop + 6, 3, 1, "#7f1d1d");
      } else if (isEatSaltena && Math.floor(animTime * 6) % 2 === 0 && effectiveFacing === "down") {
        px(ctx, cx - 1, headTop + 6, 2, 2, "#9a3412");
      }
    }

    // Glasses or #23 Eclipse / Apocalypse dark sunglasses!
    if (effects?.sunglasses) {
      if (effectiveFacing === "down") {
        px(ctx, cx - 4, headTop + 3, 4, 3, "#090d16");
        px(ctx, cx + 1, headTop + 3, 4, 3, "#090d16");
        px(ctx, cx, headTop + 4, 1, 1, "#334155");
        px(ctx, cx - 3, headTop + 4, 1, 1, "#e2e8f0"); // lens glint
        px(ctx, cx + 2, headTop + 4, 1, 1, "#e2e8f0");
      } else if (effectiveFacing === "left") {
        px(ctx, cx - 4, headTop + 3, 3, 3, "#090d16");
        px(ctx, cx - 3, headTop + 4, 1, 1, "#e2e8f0");
      } else {
        px(ctx, cx + 1, headTop + 3, 3, 3, "#090d16");
        px(ctx, cx + 2, headTop + 4, 1, 1, "#e2e8f0");
      }
    } else if (appearance.glasses) {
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

  // #23 Cozy red/white winter scarf around neck in snow / ice_age!
  if (effects?.shiverScarf) {
    px(ctx, cx - 5, torsoTop, 10, 2, "#dc2626");
    px(ctx, cx - 3, torsoTop, 2, 2, "#f8fafc");
    px(ctx, cx + 1, torsoTop, 2, 2, "#f8fafc");
    if (effectiveFacing !== "up") {
      px(ctx, cx + 2, torsoTop + 2, 2, 3, "#dc2626");
      px(ctx, cx + 2, torsoTop + 4, 2, 1, "#f8fafc");
    }
  }

  // Headset
  if (appearance.headset) {
    px(ctx, cx - 5, headTop + 3, 1, 3, "#f59e0b");
    px(ctx, cx + 4, headTop + 3, 1, 3, "#f59e0b");
  }

  // #24 Seasonal Hats (Sombrero de Sao Camba, Gorrito Navideño, Carnaval, Halloween) take priority over beret/cap!
  if (effects?.seasonalHat === "camba") {
    // 24 Sep Santa Cruz: classic wide-brim straw Sombrero de Sao + green ribbon!
    px(ctx, cx - 7, headTop, 14, 2, "#fde68a");
    px(ctx, cx - 6, headTop + 1, 12, 1, "#d97706");
    px(ctx, cx - 4, headTop - 3, 8, 3, "#fef3c7");
    px(ctx, cx - 4, headTop - 1, 8, 1, "#15803d"); // Cinta verde cruceña!
  } else if (effects?.seasonalHat === "santa") {
    // Navidad: classic red Santa hat with white fur brim & pom-pom!
    px(ctx, cx - 5, headTop - 1, 10, 2, "#f8fafc");
    px(ctx, cx - 4, headTop - 3, 8, 2, "#dc2626");
    px(ctx, cx - 2, headTop - 5, 5, 2, "#ef4444");
    px(ctx, cx + 2, headTop - 5, 2, 2, "#ffffff"); // pom-pom
  } else if (effects?.seasonalHat === "carnaval") {
    // Carnaval Cruceño: colorful feathered party hat / mask!
    px(ctx, cx - 4, headTop - 1, 8, 2, "#ec4899");
    px(ctx, cx - 3, headTop - 3, 6, 2, "#06b6d4");
    px(ctx, cx - 1, headTop - 5, 2, 2, "#facc15");
    px(ctx, cx + 2, headTop - 5, 2, 3, "#22c55e");
    if (effectiveFacing !== "up") {
      px(ctx, cx - 4, headTop + 3, 8, 2, "rgba(168, 85, 247, 0.72)");
    }
  } else if (effects?.seasonalHat === "halloween") {
    // Halloween: cute pumpkin & bat-ears headband!
    px(ctx, cx - 5, headTop - 1, 10, 1, "#581c87");
    px(ctx, cx - 5, headTop - 4, 2, 3, "#18181b");
    px(ctx, cx + 3, headTop - 4, 2, 3, "#18181b");
    px(ctx, cx - 1, headTop - 3, 3, 2, "#f97316");
    px(ctx, cx, headTop - 4, 1, 1, "#22c55e");
  } else if (effects?.seasonalHat === "party") {
    // #14 Birthday Party Cone Hat with colorful stripes & golden pom-pom!
    px(ctx, cx - 4, headTop - 1, 8, 2, "#ec4899");
    px(ctx, cx - 3, headTop - 3, 6, 2, "#38bdf8");
    px(ctx, cx - 2, headTop - 5, 4, 2, "#a855f7");
    px(ctx, cx - 1, headTop - 6, 2, 1, "#f97316");
    px(ctx, cx - 1, headTop - 8, 2, 2, "#facc15"); // golden pom-pom
    px(ctx, cx, headTop - 8, 1, 1, "#fef9c3");
  } else {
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
  }

  // Front chair backrest if seated facing UP (e.g. Dwight's desk or spinning chair turning back!)
  if (isSitting && effectiveFacing === "up") {
    if (isChairSpin) {
      px(ctx, cx - 6, cy - 13, 12, 9, "#0f172a");
      px(ctx, cx - 5, cy - 12, 10, 7, "#334155");
      px(ctx, cx - 4, cy - 11, 8, 2, "#475569");
    } else {
      px(ctx, cx - 5, cy - 9, 10, 7, "#1e293b");
      px(ctx, cx - 4, cy - 8, 8, 5, "#334155");
    }
  }

  // 5. HELD ITEMS IN HAND
  if (heldItem === "coffee" || isSipCoffee) {
    const mx = isSipCoffee ? cx + 1 : effectiveFacing === "left" ? cx - 9 : cx + 6;
    const my = isSipCoffee ? headTop + 4 + (Math.floor(animTime * 4) % 2 === 0 ? -1 : 0) : torsoTop + 2;
    px(ctx, mx, my, 4, 5, "#ffffff");
    px(ctx, mx + 1, my + 1, 2, 1, "#6b3e26");
    px(ctx, mx + 4, my + 1, 1, 3, "#cbd5e1");
    const steamShift = Math.floor(animTime * 5) % 2;
    px(ctx, mx + 1 + steamShift, my - 3, 1, 2, "rgba(255,255,255,0.85)");
    px(ctx, mx + 2 - steamShift, my - 5, 1, 2, "rgba(255,255,255,0.6)");
    if (isSipCoffee) {
      px(ctx, mx + steamShift, my - 7, 1, 1, "rgba(255,255,255,0.45)");
    }
  } else if (heldItem === "saltena" || isEatSaltena) {
    // #18 Golden Bolivian salteña with crimped ridge!
    const sx = isEatSaltena ? cx + 1 : effectiveFacing === "left" ? cx - 9 : cx + 6;
    const sy = isEatSaltena ? headTop + 5 + (Math.floor(animTime * 5) % 2 === 0 ? -1 : 0) : torsoTop + 2;
    px(ctx, sx, sy + 1, 5, 3, "#d97706");
    px(ctx, sx + 1, sy, 3, 1, "#fbbf24"); // repulgue crust ridge
    px(ctx, sx + 1, sy + 1, 3, 2, "#f59e0b");
    px(ctx, sx + 2, sy + 1, 1, 1, "#fef08a"); // golden shine
  } else if (heldItem === "clapperboard" || isClapperboard) {
    // #21b Classic Cinema Clapperboard opening & clapping shut!
    const clapped = Math.floor(animTime * 4) % 3 !== 0;
    const bx = cx - 4;
    const by = torsoTop - 1;
    px(ctx, bx, by + 2, 9, 6, "#0f172a");
    px(ctx, bx + 1, by + 4, 7, 1, "#475569");
    px(ctx, bx + 1, by + 6, 4, 1, "#64748b");
    // Hinged striped top clapper bar
    const topY = clapped ? by + 1 : by - 2;
    px(ctx, bx, topY, 9, 2, "#f8fafc");
    px(ctx, bx + 1, topY, 2, 2, "#0f172a");
    px(ctx, bx + 5, topY, 2, 2, "#0f172a");
    if (clapped && Math.floor(animTime * 8) % 2 === 0) {
      px(ctx, bx + 9, by, 2, 1, "#facc15");
      px(ctx, bx + 8, by - 2, 1, 2, "#fef08a");
    }
  } else if (heldItem === "stamp" || isStampDesk) {
    // #20 Odoo Accounting Rubber Stamp (wood handle + red ink base)
    const slamPhase = Math.floor(animTime * 5) % 3;
    const sx = cx + 5;
    const sy = slamPhase === 0 ? torsoTop - 3 : torsoTop + 3;
    px(ctx, sx + 1, sy - 2, 2, 3, "#92400e"); // wooden handle
    px(ctx, sx, sy + 1, 4, 2, "#dc2626"); // stamp pad
    if (slamPhase === 1 || slamPhase === 2) {
      // Crisp green OK ink mark stamped onto desk!
      px(ctx, sx - 1, sy + 3, 6, 2, "#22c55e");
      px(ctx, sx, sy + 3, 4, 1, "#bbf7d0");
    }
  } else if (heldItem === "flashlight" || isRackInspect) {
    // #19 Cisco Server Rack Flashlight + Wrench!
    const fx = cx + 6;
    const fy = torsoTop - 2;
    px(ctx, fx, fy, 3, 4, "#94a3b8");
    px(ctx, fx, fy - 1, 3, 1, "#fef08a");
    // Translucent yellow inspection beam
    const flicker = Math.floor(animTime * 10) % 2 === 0 ? 0.34 : 0.24;
    ctx.fillStyle = `rgba(254, 240, 138, ${flicker})`;
    ctx.fillRect(fx - 2, fy - 7, 7, 6);
    // Wrench in left hand
    const wx = cx - 9;
    const wy = torsoTop - 4 + (Math.floor(animTime * 8) % 2);
    px(ctx, wx + 1, wy + 2, 2, 5, "#cbd5e1");
    px(ctx, wx, wy, 4, 2, "#e2e8f0");
  } else if (heldItem === "folder") {
    const fx = effectiveFacing === "left" ? cx - 10 : cx + 5;
    const fy = torsoTop + 2;
    px(ctx, fx, fy, 5, 6, "#f59e0b");
    px(ctx, fx + 1, fy + 1, 3, 4, "#fef3c7");
  } else if (heldItem === "brush" || isPaintEasel) {
    const sweepX = isPaintEasel ? Math.round(Math.sin(animTime * 8) * 2) : 0;
    const sweepY = isPaintEasel ? Math.round(Math.cos(animTime * 6) * 2) : 0;
    const paintColors = ["#ec4899", "#38bdf8", "#facc15", "#22c55e"];
    const tipColor = paintColors[Math.floor(animTime * 3) % paintColors.length];
    const bx = cx + 6 + sweepX;
    const by = (isPaintEasel ? torsoTop - 4 : torsoTop) + sweepY;
    px(ctx, bx, by, 1, 6, "#78350f");
    px(ctx, bx, by - 2, 2, 2, tipColor);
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

  // 6. FLOATING MICRO-EFFECT OVERLAYS (Group A & D)
  // #1 Faint soot smoke rising off head after PC explosion
  if (effects?.soot) {
    const puff = Math.floor(animTime * 5) % 4;
    px(ctx, cx - 2 + (puff % 2), headTop - 3 - puff, 2, 2, "rgba(100, 116, 139, 0.7)");
    px(ctx, cx + 2 - (puff % 2), headTop - 5 - ((puff + 2) % 4), 2, 2, "rgba(148, 163, 184, 0.55)");
  }

  // #2 Animated pixel sweat drop sliding down forehead!
  if (effects?.sweat) {
    const dropPhase = (animTime * 1.35) % 1;
    const dropY = Math.round(headTop + 1 + dropPhase * 5);
    const dropX = effectiveFacing === "left" ? cx + 4 : cx - 6;
    px(ctx, dropX, dropY, 2, 2, "#38bdf8");
    px(ctx, dropX, dropY + 1, 1, 2, "#bae6fd");
    px(ctx, dropX + 1, dropY - 1, 1, 1, "#e0f2fe");
  }

  // #3 Nighttime floating Zzz drifting diagonally upward!
  if (effects?.sleepyZzz || isYawnSleep) {
    const drift = (animTime * 0.8) % 1;
    const zx = Math.round(cx + 5 + drift * 5);
    const zy = Math.round(headTop - 2 - drift * 8);
    ctx.font = "bold 7px monospace";
    ctx.fillStyle = "rgba(186, 230, 253, 0.92)";
    ctx.fillText("Z", zx, zy);
    if (drift > 0.35) {
      ctx.font = "bold 5px monospace";
      ctx.fillStyle = "rgba(125, 211, 252, 0.75)";
      ctx.fillText("z", zx + 4, zy - 4);
    }
  }

  // #22 Automation Annex live standby breathing LED + mini hourglass!
  if (effects?.annexStandby) {
    const pulse = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(animTime * 3.2));
    const hx = cx + 7;
    const hy = headTop - 3 + Math.round(Math.sin(animTime * 2.5));
    // Soft breathing violet/cyan standby ring
    ctx.fillStyle = `rgba(167, 139, 250, ${(pulse * 0.55).toFixed(2)})`;
    ctx.fillRect(hx - 1, hy - 1, 7, 8);
    // Crisp mini hourglass icon
    px(ctx, hx, hy, 5, 1, "#c4b5fd");
    px(ctx, hx, hy + 5, 5, 1, "#c4b5fd");
    px(ctx, hx + 1, hy + 1, 3, 2, "#38bdf8");
    px(ctx, hx + 2, hy + 3, 1, 1, "#facc15");
    px(ctx, hx + 1, hy + 4, 3, 1, Math.floor(animTime * 2) % 2 === 0 ? "#a78bfa" : "#38bdf8");
  }

  // #22 Automation Annex startup activation spark!
  if (effects?.annexSpark) {
    const sp = Math.floor(animTime * 14) % 2;
    const sx = cx;
    const sy = headTop - 5;
    px(ctx, sx - 1, sy - 3, 2, 7, sp === 0 ? "#facc15" : "#38bdf8");
    px(ctx, sx - 4, sy, 8, 2, sp === 0 ? "#a78bfa" : "#fef08a");
    px(ctx, sx - 2, sy - 1, 4, 3, "#ffffff");
  }

  // #7 Turbo typing speed sparks right over keyboard!
  if (isTurboType || effects?.turbo) {
    const tTick = Math.floor(animTime * 16);
    const sx1 = cx - 5 + (tTick % 3) * 3;
    const sy1 = torsoTop + 2 - (tTick % 2) * 2;
    px(ctx, sx1, sy1, 2, 1, tTick % 2 === 0 ? "#facc15" : "#38bdf8");
    px(ctx, cx + 4 - (tTick % 2) * 2, torsoTop + 1 - ((tTick + 1) % 3), 1, 2, "#fef08a");
  }

  // #9 Phone call animated sound wave arcs beside receiver!
  if (isPhoneCall) {
    const wave = Math.floor(animTime * 6) % 3;
    const wx = cx + 8;
    const wy = headTop + 2;
    if (wave >= 1) {
      px(ctx, wx, wy, 1, 3, "#38bdf8");
    }
    if (wave === 2) {
      px(ctx, wx + 2, wy - 1, 1, 5, "#7dd3fc");
    }
  }

  // #23 Cold breath puff exhaling in snow / ice_age!
  if (effects?.shiverScarf && effectiveFacing !== "up") {
    const breath = (animTime * 0.9 + (cx % 5) * 0.2) % 1;
    if (breath < 0.65) {
      const bDir = effectiveFacing === "left" ? -1 : 1;
      const bx = Math.round(cx + bDir * (4 + breath * 6));
      const by = Math.round(headTop + 6 - breath * 3);
      px(ctx, bx, by, breath < 0.35 ? 2 : 3, 2, "rgba(224, 242, 254, 0.72)");
    }
  }

  // #14 Ultra-compact pixel-only gossip icon (3 animated dots or happy sparkle — ZERO text clutter!)
  if (effects?.gossipBeat !== undefined && effects.gossipBeat !== null) {
    const gx = cx - 4;
    const gy = headTop - 9;
    px(ctx, gx - 1, gy - 1, 11, 7, "#1e293b");
    px(ctx, gx, gy, 9, 5, "#f8fafc");
    px(ctx, cx - 1, gy + 5, 2, 1, "#f8fafc");
    if (effects.gossipBeat === 2) {
      // Tiny pixel laugh sparkles (no text!)
      const b = Math.floor(animTime * 8) % 2;
      px(ctx, gx + 1, gy + 1 + b, 2, 2, "#f59e0b");
      px(ctx, gx + 4, gy + 2 - b, 2, 2, "#f43f5e");
      px(ctx, gx + 7, gy + 1 + b, 1, 2, "#38bdf8");
    } else {
      // Animated 3 talking dots ...
      const dot = Math.floor(animTime * 6) % 3;
      px(ctx, gx + 1, gy + 2 - (dot === 0 ? 1 : 0), 1, 1, "#334155");
      px(ctx, gx + 4, gy + 2 - (dot === 1 ? 1 : 0), 1, 1, "#334155");
      px(ctx, gx + 7, gy + 2 - (dot === 2 ? 1 : 0), 1, 1, "#334155");
    }
  }

  // #8 Expressive pixel spin-whoosh motion arcs around swivel chair, torso & orbiting halo!
  if (isChairSpin) {
    const ph = Math.floor(animTime * 16) % 4;
    const arcColorA = ph % 2 === 0 ? "rgba(255, 255, 255, 0.95)" : "rgba(125, 211, 252, 0.92)";
    const arcColorB = ph % 2 === 0 ? "rgba(56, 189, 248, 0.88)" : "rgba(254, 240, 138, 0.92)";
    // Sweeping curved circular motion lines wrapping around chair & legs
    if (ph === 0 || ph === 2) {
      // Left-upper to right-lower sweep
      px(ctx, cx - 14, cy - 8, 5, 1, arcColorA);
      px(ctx, cx - 12, cy - 7, 4, 1, arcColorB);
      px(ctx, cx - 10, cy - 2, 5, 1, arcColorA);
      px(ctx, cx + 9, cy - 9, 5, 1, arcColorB);
      px(ctx, cx + 8, cy - 3, 6, 1, arcColorA);
      px(ctx, cx + 6, cy - 2, 4, 1, arcColorB);
    } else {
      // Alternating fast wind streaks
      px(ctx, cx - 13, cy - 4, 6, 1, arcColorB);
      px(ctx, cx - 10, cy - 3, 4, 1, arcColorA);
      px(ctx, cx - 12, cy - 10, 4, 1, arcColorA);
      px(ctx, cx + 8, cy - 7, 6, 1, arcColorA);
      px(ctx, cx + 10, cy - 6, 4, 1, arcColorB);
      px(ctx, cx + 6, cy - 1, 5, 1, arcColorA);
    }
    // Crisp 360° orbiting double-halo & spin stars right above head!
    const a1 = animTime * 14;
    const a2 = a1 + Math.PI;
    const ox1 = Math.round(Math.cos(a1) * 9);
    const oy1 = Math.round(Math.sin(a1) * 2.5);
    const ox2 = Math.round(Math.cos(a2) * 9);
    const oy2 = Math.round(Math.sin(a2) * 2.5);
    // Faint elliptical spin ring track above head
    px(ctx, cx - 7, headTop - 5, 14, 1, "rgba(186, 230, 253, 0.35)");
    px(ctx, cx - 6, headTop - 2, 12, 1, "rgba(186, 230, 253, 0.3)");
    // Leading white/cyan motion comet + trailing pixel
    px(ctx, cx + ox1 - 2, headTop - 4 + oy1, 4, 1, "#ffffff");
    px(ctx, cx + ox1 - 1, headTop - 5 + oy1, 2, 2, "#fef08a");
    // Opposite sky-blue motion comet
    px(ctx, cx + ox2 - 2, headTop - 4 + oy2, 4, 1, "#38bdf8");
    px(ctx, cx + ox2, headTop - 5 + oy2, 2, 2, "#e0f2fe");
  }

  ctx.restore();
}

/**
 * #25 Draws an unoccupied rolling office chair subtly pushed back 3px behind a desk
 * whenever its owner stands up and walks away!
 */
export function drawEmptyPushedBackChair(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: Facing,
): void {
  const pushY = facing === "down" ? -3 : facing === "up" ? 3 : 0;
  const pushX = facing === "left" ? 3 : facing === "right" ? -3 : 0;
  const cx = Math.round(x + pushX);
  const cy = Math.round(y + pushY);
  ctx.save();
  // Subtle wheel base shadow
  px(ctx, cx - 5, cy - 1, 10, 3, "rgba(0, 0, 0, 0.18)");
  // Seat cushion & base wheels
  px(ctx, cx - 5, cy - 4, 10, 3, "#1e293b");
  px(ctx, cx - 1, cy - 1, 2, 2, "#475569");
  px(ctx, cx - 4, cy + 1, 8, 1, "#334155");
  // Backrest
  const backY = facing === "up" ? cy - 8 : cy - 13;
  px(ctx, cx - 5, backY, 10, 7, "#1e293b");
  px(ctx, cx - 4, backY + 1, 8, 5, "#334155");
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
    kind: "dog" | "cat" | "parrot";
    sleeping: boolean;
    startled: boolean;
    moving?: boolean;
    facing: Facing;
    animTime: number;
  },
): void {
  const cx = Math.round(opts.x);
  const jump = opts.startled ? -Math.abs(Math.round(Math.sin(opts.animTime * 16) * 4)) : 0;
  const parrotHover =
    opts.kind === "parrot" && !opts.sleeping && (opts.moving || opts.startled)
      ? -3 - Math.round(Math.sin(opts.animTime * 18) * 1.5)
      : 0;
  const step = !opts.sleeping && !opts.startled ? Math.round(Math.sin(opts.animTime * 10)) : 0;
  const cy = Math.round(opts.y) + jump + parrotHover;
  const dir = opts.facing === "left" ? -1 : 1;

  ctx.save();
  const shadowW = opts.kind === "parrot" && parrotHover < 0 ? 7 : 10;
  px(ctx, cx - Math.floor(shadowW / 2), Math.round(opts.y) + 1, shadowW, 3, "rgba(0,0,0,0.22)");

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
  } else if (opts.kind === "cat") {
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
  } else {
    // #15 Tropical Lorito Cruceño (Emerald green feathers + yellow/red camba crest & flapping wings!)
    const green = "#16a34a";
    const brightGreen = "#22c55e";
    const darkGreen = "#14532d";
    if (opts.sleeping) {
      // Cozy perched green feather puff
      px(ctx, cx - 4, cy - 6, 8, 6, green);
      px(ctx, cx - 3, cy - 7, 6, 2, brightGreen);
      px(ctx, cx - 1, cy - 6, 3, 1, "#facc15");
      px(ctx, cx - 2, cy - 1, 2, 1, "#f59e0b");
      px(ctx, cx + 1, cy - 1, 2, 1, "#f59e0b");
      if (Math.floor(opts.animTime * 2) % 2 === 0) {
        ctx.font = "bold 6px monospace";
        ctx.fillStyle = "#e0f2fe";
        ctx.fillText("z", cx + 4, cy - 8);
      }
    } else {
      const flap = opts.moving || opts.startled ? Math.floor(opts.animTime * 18) % 2 : Math.floor(opts.animTime * 2.5) % 4 === 0 ? 1 : 0;
      // Long tropical tail feathers
      px(ctx, cx - dir * 5, cy - 4, 3, 2, darkGreen);
      px(ctx, cx - dir * 6, cy - 3, 2, 2, "#2563eb"); // blue-tip tail feather
      // Rounded emerald body
      px(ctx, cx - 3, cy - 8, 6, 6, green);
      px(ctx, cx - 2, cy - 7, 4, 4, brightGreen);
      // Tiny golden-orange feet when perched
      if (!opts.moving) {
        px(ctx, cx - 2, cy - 2, 1, 2, "#f59e0b");
        px(ctx, cx + 1, cy - 2, 1, 2, "#f59e0b");
      }
      // Flapping wings with red/yellow shoulder accent!
      if (flap === 1) {
        px(ctx, cx - 6, cy - 10, 4, 3, brightGreen);
        px(ctx, cx + 2, cy - 10, 4, 3, brightGreen);
        px(ctx, cx - 5, cy - 9, 2, 1, "#ef4444");
        px(ctx, cx + 3, cy - 9, 2, 1, "#facc15");
      } else {
        px(ctx, cx - dir * 2 - 1, cy - 7, 3, 4, darkGreen);
        px(ctx, cx - dir * 2, cy - 7, 2, 2, "#ef4444");
        px(ctx, cx - dir * 2, cy - 5, 2, 1, "#facc15");
      }
      // Head, yellow forehead & curved parrot beak
      const hx = cx + (dir > 0 ? 0 : -4);
      px(ctx, hx, cy - 12, 5, 5, brightGreen);
      px(ctx, hx + (dir > 0 ? 2 : 0), cy - 12, 3, 2, "#facc15"); // bright yellow forehead!
      px(ctx, hx + (dir > 0 ? 1 : 2), cy - 13, 2, 1, "#ef4444"); // cute red tuft
      // Eye
      px(ctx, hx + (dir > 0 ? 3 : 1), cy - 10, 1, 1, "#ffffff");
      px(ctx, hx + (dir > 0 ? 3 : 1), cy - 10, 1, 1, "#0f172a");
      // Curved beak
      const bx = dir > 0 ? hx + 5 : hx - 2;
      px(ctx, bx, cy - 10, 2, 2, "#fef3c7");
      px(ctx, bx + (dir > 0 ? 1 : 0), cy - 8, 1, 1, "#d97706");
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

export function getAgentPixelPortraitUrl(
  deskId: string,
  style: CharacterStyle,
  casualFriday = false,
  custom?: AgentCustomization | null,
): string {
  const customKey = custom ? `${custom.shirt ?? ""}|${custom.hair ?? ""}|${custom.hairStyle ?? ""}` : "";
  const key = `${deskId}-${style.shirt}-${casualFriday ? "fri" : "std"}-${customKey}`;
  const cached = portraitCache.get(key);
  if (cached) return cached;

  const c = document.createElement("canvas");
  c.width = 20;
  c.height = 22;
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  const app = getPixelAppearance(deskId, style, casualFriday, custom);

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

/**
 * #9 Crisp executive appearance for the visiting Regional Auditor NPC.
 */
export function getAuditorNpcAppearance(): PixelAppearance {
  return {
    skin: "#eab68e",
    hair: "#94a3b8",
    hairStyle: "parted",
    jacket: "#0f172a",
    shirt: "#f8fafc",
    tie: "#991b1b",
    pants: "#020617",
    glasses: false,
    headset: false,
    beret: false,
  };
}

/**
 * #16 Circular dark-slate robotic vacuum cleaner (Roomba) with blinking green status LED & spinning side whisker!
 */
export function drawPixelRoomba(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  animTime: number,
): void {
  const cx = Math.round(x);
  const cy = Math.round(y);
  // Subtle oval floor drop shadow
  px(ctx, cx - 6, cy - 1, 12, 4, "rgba(2, 6, 23, 0.32)");
  // Spinning front-side sweeper whisker bristles
  const whiskPhase = Math.floor(animTime * 14) % 4;
  const wx = whiskPhase === 0 ? cx - 7 : whiskPhase === 1 ? cx - 6 : whiskPhase === 2 ? cx + 6 : cx + 5;
  const wy = whiskPhase % 2 === 0 ? cy - 2 : cy;
  px(ctx, wx, wy, 2, 1, "#94a3b8");
  // Dark metallic circular disc body (12x7 isometric-oval disc)
  px(ctx, cx - 4, cy - 6, 8, 7, "#0f172a");
  px(ctx, cx - 6, cy - 5, 12, 5, "#0f172a");
  px(ctx, cx - 5, cy - 5, 10, 4, "#334155");
  px(ctx, cx - 4, cy - 5, 8, 2, "#475569"); // top metallic highlight bevel
  // Inner brush ring
  px(ctx, cx - 3, cy - 4, 6, 3, "#1e293b");
  // Blinking green active clean LED in center
  const ledOn = Math.floor(animTime * 4) % 3 !== 0;
  px(ctx, cx - 1, cy - 3, 2, 1, ledOn ? "#4ade80" : "#15803d");
  // Tiny front bumper sensor shine
  px(ctx, cx + 3, cy - 4, 1, 1, "#94a3b8");
}


