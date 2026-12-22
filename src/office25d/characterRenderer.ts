import type { AgentArchetypeOrAny } from './spriteTypes';

export type CharacterFacing4 = 'SE' | 'SW' | 'NE' | 'NW';

export type FounderAnimMode =
  | 'idle'
  | 'walking'
  | 'sitting'
  | 'working'
  | 'interacting'
  | 'celebrating'
  | 'sleeping';

export interface FounderDrawParams {
  variant: 'founder_casual' | 'founder_suit';
  mode: FounderAnimMode;
  facing?: CharacterFacing4;
  cx: number;
  cy: number;
  zoom: number;
  tSec: number;
  walkPhase?: number;
  seated?: boolean;
  /** Optional hero scale boost (used in Main Menu showcase without changing gameplay scale) */
  scaleBoost?: number;
}

export interface RobotDrawParams {
  archetype: AgentArchetypeOrAny;
  animState: string;
  status: string;
  isManager: boolean;
  name: string;
  cx: number;
  cy: number;
  zoom: number;
  tSec: number;
  selected?: boolean;
  seated?: boolean;
  facingRot?: 0 | 90 | 180 | 270;
}

const OUTLINE = '#1e293b';

const ROBOT_PALETTES: Record<
  AgentArchetypeOrAny,
  { accent: string; accentShade: string; visorGlow: string }
> = {
  planner: { accent: '#38bdf8', accentShade: '#0284c7', visorGlow: '#67e8f9' },
  researcher: { accent: '#a78bfa', accentShade: '#7c3aed', visorGlow: '#c4b5fd' },
  designer: { accent: '#f472b6', accentShade: '#db2777', visorGlow: '#fbcfe8' },
  coder: { accent: '#3b82f6', accentShade: '#1d4ed8', visorGlow: '#60a5fa' },
  qa: { accent: '#34d399', accentShade: '#059669', visorGlow: '#6ee7b7' },
  marketing: { accent: '#fbbf24', accentShade: '#d97706', visorGlow: '#fde68a' },
  operations: { accent: '#818cf8', accentShade: '#4f46e5', visorGlow: '#a5b4fc' },
  manager: { accent: '#f59e0b', accentShade: '#b45309', visorGlow: '#f0abfc' },
};

export function rotDegToFacing4(rotDeg?: 0 | 90 | 180 | 270): CharacterFacing4 {
  switch (rotDeg) {
    case 0:
      return 'SE';
    case 90:
      return 'SW';
    case 180:
      return 'NW';
    case 270:
      return 'NE';
    default:
      return 'SE';
  }
}

export function velocityToFacing4(
  dgx: number,
  dgy: number,
  fallback: CharacterFacing4 = 'SE'
): CharacterFacing4 {
  if (Math.abs(dgx) < 0.001 && Math.abs(dgy) < 0.001) return fallback;
  if (Math.abs(dgx) >= Math.abs(dgy)) {
    return dgx >= 0 ? 'SE' : 'NW';
  }
  return dgy >= 0 ? 'SW' : 'NE';
}

/**
 * Draws the redesigned stylized 2.5D Founder protagonist (modeled after docs/references/founder_protagonist_ref.jpg
 * and founder_animations_ref.jpg) with consistent 4-direction silhouettes (SE/SW/NE/NW),
 * deep teal-slate signature jacket/blazer, warm ivory tee, charcoal chinos, cream sneakers with
 * coral heel accents, tousled dark espresso hair, smartwatch, and fluid animation states.
 */
export function drawRedesignedFounder(
  ctx: CanvasRenderingContext2D,
  params: FounderDrawParams
): void {
  const {
    variant,
    mode,
    facing = 'SE',
    cx,
    cy,
    zoom,
    tSec,
    walkPhase,
    seated = false,
    scaleBoost = 1,
  } = params;

  const s = zoom * scaleBoost;
  const lw = Math.max(0.85, 1.15 * s);
  const facingFront = facing === 'SE' || facing === 'SW';
  const facingRight = facing === 'SE' || facing === 'NE';
  const flip = facingRight ? 1 : -1;

  const isWalking = mode === 'walking' && !seated;
  const isWorking = mode === 'working';
  const isInteracting = mode === 'interacting';
  const isCelebrating = mode === 'celebrating';
  const isSleeping = mode === 'sleeping';
  const isSeatedPose = seated || mode === 'sitting' || (isWorking && seated);

  // Palette per progression tier (casual startup jacket vs tailored founder blazer)
  const isSuit = variant === 'founder_suit';
  const jacketMain = isSuit ? '#264659' : '#355c68';
  const jacketShade = isSuit ? '#1a3342' : '#25434d';
  const jacketLight = isSuit ? '#39657d' : '#4a7785';
  const shirtColor = '#f7f1e5';
  const shirtShade = '#e3d8c4';
  const pantsMain = isSuit ? '#1f2937' : '#2c3747';
  const pantsShade = isSuit ? '#141b26' : '#1f2835';
  const skinMain = '#f2c39e';
  const skinShade = '#dca279';
  const hairMain = '#3c271e';
  const hairHighlight = '#5c3e30';
  const shoeMain = '#f5efe3';
  const shoeAccent = '#e8684e'; // Signature coral heel accent

  if (isSleeping) {
    // Cozy sleeping founder tucked on the apartment bed with rhythmic breathing & animated Zzz bubbles
    const sleepBreath = Math.sin(tSec * 2.1) * 0.9 * s;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = lw;

    // Soft pillow under head (NE headboard side of isometric bed)
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(cx + 6.5 * s, cy - 13.5 * s, 6.2 * s, 3.6 * s, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tucked blanket / duvet over resting torso (aligned along isometric bed axis)
    ctx.fillStyle = '#3b82f6';
    ctx.beginPath();
    ctx.ellipse(
      cx - 3.2 * s,
      cy - 7.8 * s + sleepBreath * 0.45,
      11.8 * s,
      6.4 * s + sleepBreath * 0.25,
      -0.42,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.stroke();

    // Folded light duvet cuff near shoulders
    ctx.fillStyle = '#dbeafe';
    ctx.beginPath();
    ctx.ellipse(
      cx + 1.8 * s,
      cy - 10.2 * s + sleepBreath * 0.35,
      6.8 * s,
      3.1 * s,
      -0.42,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.stroke();

    // Resting head on pillow
    const headX = cx + 6.2 * s;
    const headY = cy - 14.4 * s + sleepBreath * 0.2;
    ctx.fillStyle = skinMain;
    ctx.beginPath();
    ctx.arc(headX, headY, 5.1 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tousled dark espresso hair cap
    ctx.fillStyle = hairMain;
    ctx.beginPath();
    ctx.arc(headX + 0.6 * s, headY - 1.2 * s, 5.15 * s, Math.PI * 0.95, Math.PI * 2.15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Hair highlight tuft
    ctx.fillStyle = hairHighlight;
    ctx.beginPath();
    ctx.ellipse(headX + 1.6 * s, headY - 3.4 * s, 2.2 * s, 1.05 * s, -0.3, 0, Math.PI * 2);
    ctx.fill();

    // Peaceful closed sleeping eyes
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = Math.max(0.8, 1.05 * s);
    ctx.beginPath();
    ctx.arc(headX - 1.6 * s, headY + 0.4 * s, 1.15 * s, 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(headX + 1.1 * s, headY + 1.1 * s, 1.15 * s, 0.15, Math.PI - 0.15);
    ctx.stroke();

    // Rising animated 'Zzz' sleep indicators driven strictly by simulation-scaled tSec
    const zCount = 3;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < zCount; i++) {
      const cycle = ((tSec * 0.65) + i / zCount) % 1;
      const zx = headX + (5 + cycle * 9 + Math.sin(cycle * Math.PI * 2) * 2.2) * s;
      const zy = headY - (7 + cycle * 22) * s;
      const alpha = Math.sin(cycle * Math.PI) * 0.92;
      const fontSize = Math.max(8, Math.round((8.5 + cycle * 4.5) * s));
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.font = `800 ${fontSize}px system-ui, -apple-system, sans-serif`;
      ctx.fillStyle = '#0f172a';
      ctx.fillText('Z', zx + 0.8, zy + 0.8);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillText('Z', zx, zy);
      ctx.restore();
    }

    ctx.restore();
    return;
  }

  const phase = walkPhase !== undefined ? walkPhase : tSec * 7.8;
  const stride = isWalking ? Math.sin(phase) : 0;
  const walkBob = isWalking ? Math.abs(Math.sin(phase)) * 2.1 * s : 0;
  const breath =
    !isWalking && !isCelebrating ? Math.sin(tSec * 2.4) * 0.45 * s : 0;
  const celebrateJump = isCelebrating
    ? Math.abs(Math.sin(tSec * 7.5)) * 6.5 * s
    : 0;
  const workLeanY = isWorking ? Math.sin(tSec * 9.5) * 0.55 * s : 0;

  // Seated characters sit cleanly on chair cushion; standing characters anchor feet right on (cx, cy)
  const baseSeatLift = isSeatedPose ? 6.2 * s : 0;
  const bodyLift = baseSeatLift + walkBob + celebrateJump;

  // Natural periodic eye blink (~140ms every 4.2s)
  const blinkCycle = tSec % 4.2;
  const isBlinking = !isCelebrating && blinkCycle > 4.06;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // 1. Grounded contact shadow strictly anchored under shoes when standing/walking
  if (!isSeatedPose) {
    const shScale = Math.max(0.76, 1 - celebrateJump / (18 * s));
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 0.8 * s, 9.5 * s * shScale, 4.9 * s * shScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 0.8 * s, 6.2 * s * shScale, 3.1 * s * shScale, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw;

  const hipY = cy - 15.8 * s - bodyLift + breath * 0.4;
  const torsoTopY = hipY - 12.8 * s + workLeanY;

  // 2. Legs & Signature Cream-and-Coral Sneakers
  const drawShoe = (sx: number, sy: number, isBack: boolean) => {
    ctx.save();
    ctx.fillStyle = shoeMain;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.ellipse(sx + flip * 0.9 * s, sy, 3.3 * s, 1.85 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Signature coral heel counter (visible from both front 3/4 and back 3/4!)
    ctx.fillStyle = shoeAccent;
    ctx.beginPath();
    const heelX = facingFront ? sx - flip * 1.1 * s : sx + flip * 0.2 * s;
    ctx.ellipse(heelX, sy - 0.15 * s, isBack ? 1.5 * s : 1.7 * s, 1.1 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle sole trim
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.45)';
    ctx.lineWidth = Math.max(0.6, 0.8 * s);
    ctx.beginPath();
    ctx.moveTo(sx - 2.0 * s, sy + 1.15 * s);
    ctx.lineTo(sx + 2.8 * s, sy + 1.15 * s);
    ctx.stroke();
    ctx.restore();
  };

  if (isSeatedPose) {
    // Seated legs bent cleanly over chair cushion toward desk
    const kneeShift = flip * 3.8 * s;
    // Back leg
    ctx.fillStyle = pantsShade;
    ctx.beginPath();
    ctx.roundRect(cx - 2.8 * s + kneeShift * 0.2, hipY - 1.5 * s, 4.2 * s, 9.2 * s, 1.8 * s);
    ctx.fill();
    ctx.stroke();
    drawShoe(cx - 1.4 * s + kneeShift * 0.45, hipY + 8.0 * s, true);

    // Front leg
    ctx.fillStyle = pantsMain;
    ctx.beginPath();
    ctx.roundRect(cx + 0.2 * s + kneeShift * 0.25, hipY - 1.2 * s, 4.3 * s, 9.5 * s, 1.8 * s);
    ctx.fill();
    ctx.stroke();
    drawShoe(cx + 2.2 * s + kneeShift * 0.5, hipY + 8.3 * s, false);
  } else {
    const legSpread = isWalking
      ? stride * 4.4 * s
      : isCelebrating
      ? 2.2 * s
      : 0;
    const liftBack = isWalking ? Math.max(0, -stride) * 2.2 * s : 0;
    const liftFront = isWalking ? Math.max(0, stride) * 2.2 * s : 0;

    const backFootX = cx - flip * 2.1 * s - legSpread * 0.55;
    const backFootY = cy - 1.2 * s - celebrateJump - liftBack;
    const frontFootX = cx + flip * 2.0 * s + legSpread * 0.55;
    const frontFootY = cy - 0.7 * s - celebrateJump - liftFront;

    // Back trouser leg
    ctx.fillStyle = pantsShade;
    ctx.beginPath();
    ctx.moveTo(cx - flip * 3.5 * s, hipY - 1.0 * s);
    ctx.lineTo(cx + flip * 0.4 * s, hipY - 1.0 * s);
    ctx.lineTo(backFootX + 1.8 * s, backFootY - 0.6 * s);
    ctx.lineTo(backFootX - 1.9 * s, backFootY - 0.6 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawShoe(backFootX, backFootY, true);

    // Front trouser leg
    ctx.fillStyle = pantsMain;
    ctx.beginPath();
    ctx.moveTo(cx - flip * 0.3 * s, hipY - 0.8 * s);
    ctx.lineTo(cx + flip * 3.6 * s, hipY - 0.8 * s);
    ctx.lineTo(frontFootX + 1.9 * s, frontFootY - 0.6 * s);
    ctx.lineTo(frontFootX - 1.9 * s, frontFootY - 0.6 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawShoe(frontFootX, frontFootY, false);
  }

  // 3. Back Arm (drawn behind torso)
  const armSwing = isWalking ? -stride * 3.4 * s : 0;
  const typingOsc = isWorking ? Math.sin(tSec * 16) * 1.4 * s : 0;

  const drawArm = (isFrontArm: boolean) => {
    const side = isFrontArm ? flip : -flip;
    const shoulderX = cx + side * 5.2 * s;
    const shoulderY = torsoTopY + 2.3 * s;

    let handX = shoulderX + side * 0.8 * s + (isFrontArm ? armSwing : -armSwing);
    let handY = shoulderY + 9.2 * s;

    if (isCelebrating) {
      handX = shoulderX + side * 4.4 * s;
      handY = shoulderY - 9.2 * s - Math.sin(tSec * 12) * 1.2 * s;
    } else if (isWorking) {
      handX = shoulderX + flip * (isFrontArm ? 4.4 : 3.2) * s;
      handY = shoulderY + 5.6 * s + (isFrontArm ? typingOsc : -typingOsc);
    } else if (isInteracting && isFrontArm) {
      handX = shoulderX + flip * 5.4 * s;
      handY = shoulderY + 2.4 * s + Math.sin(tSec * 4.2) * 0.9 * s;
    }

    const midX = shoulderX + (handX - shoulderX) * 0.52;
    const midY = shoulderY + (handY - shoulderY) * 0.52;

    // Rolled jacket sleeve (upper arm)
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 4.6 * s;
    ctx.beginPath();
    ctx.moveTo(shoulderX, shoulderY);
    ctx.lineTo(midX, midY);
    ctx.stroke();

    ctx.strokeStyle = isFrontArm ? jacketMain : jacketShade;
    ctx.lineWidth = 3.0 * s;
    ctx.beginPath();
    ctx.moveTo(shoulderX, shoulderY);
    ctx.lineTo(midX, midY);
    ctx.stroke();

    // Forearm & Hand
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3.6 * s;
    ctx.beginPath();
    ctx.moveTo(midX, midY);
    ctx.lineTo(handX, handY);
    ctx.stroke();

    ctx.strokeStyle = isSuit ? (isFrontArm ? jacketMain : jacketShade) : skinMain;
    ctx.lineWidth = 2.1 * s;
    ctx.beginPath();
    ctx.moveTo(midX, midY);
    ctx.lineTo(handX, handY);
    ctx.stroke();

    // Smartwatch on front left wrist
    if (!isSuit && isFrontArm) {
      const wx = midX + (handX - midX) * 0.68;
      const wy = midY + (handY - midY) * 0.68;
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(wx, wy, 1.35 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(wx, wy, 0.55 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    // Hand sphere
    ctx.fillStyle = isFrontArm ? skinMain : skinShade;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = Math.max(0.7, 0.95 * s);
    ctx.beginPath();
    ctx.arc(handX, handY, 1.65 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing sleek tablet when interacting
    if (isInteracting && isFrontArm) {
      ctx.save();
      ctx.translate(handX + flip * 2.2 * s, handY - 1.2 * s);
      ctx.rotate(-flip * 0.28);
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(-2.4 * s, -3.2 * s, 4.8 * s, 6.0 * s, 0.9 * s);
      ctx.fill();
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(-1.8 * s, -2.5 * s, 3.6 * s, 4.4 * s);
      ctx.restore();
    }
  };

  drawArm(false);

  // 4. Tailored Torso (Signature Deep Teal-Slate Jacket over Warm Ivory Tee)
  ctx.save();
  ctx.fillStyle = jacketMain;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.roundRect(cx - 5.6 * s, torsoTopY, 11.2 * s, 13.6 * s, 3.4 * s);
  ctx.fill();
  ctx.stroke();

  // Subtle daylight shoulder highlight on lit side & shadow on far side
  ctx.fillStyle = jacketLight;
  ctx.beginPath();
  ctx.roundRect(cx - 4.8 * s, torsoTopY + 0.8 * s, 3.2 * s, 11.8 * s, 1.8 * s);
  ctx.fill();

  ctx.fillStyle = jacketShade;
  ctx.beginPath();
  ctx.roundRect(cx + 2.2 * s, torsoTopY + 0.8 * s, 2.8 * s, 11.8 * s, 1.4 * s);
  ctx.fill();

  if (facingFront) {
    // Open jacket revealing warm ivory crew tee in center
    const teeShift = flip * 0.65 * s;
    ctx.fillStyle = shirtColor;
    ctx.beginPath();
    ctx.moveTo(cx + teeShift - 2.3 * s, torsoTopY + 0.6 * s);
    ctx.lineTo(cx + teeShift + 2.3 * s, torsoTopY + 0.6 * s);
    ctx.lineTo(cx + teeShift + 1.8 * s, torsoTopY + 13.0 * s);
    ctx.lineTo(cx + teeShift - 1.8 * s, torsoTopY + 13.0 * s);
    ctx.closePath();
    ctx.fill();

    // Subtle vertical tee crease shadow
    ctx.fillStyle = shirtShade;
    ctx.fillRect(cx + teeShift + 0.6 * s, torsoTopY + 1.2 * s, 1.0 * s, 11.4 * s);

    // Jacket collar lapels / utility zipper lines
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = Math.max(0.75, 0.95 * s);
    ctx.beginPath();
    ctx.moveTo(cx + teeShift - 2.3 * s, torsoTopY + 0.6 * s);
    ctx.lineTo(cx + teeShift - 1.8 * s, torsoTopY + 13.0 * s);
    ctx.moveTo(cx + teeShift + 2.3 * s, torsoTopY + 0.6 * s);
    ctx.lineTo(cx + teeShift + 1.8 * s, torsoTopY + 13.0 * s);
    ctx.stroke();

    // Chest pocket or suit coral lapel accent
    if (isSuit) {
      ctx.fillStyle = '#e8684e';
      ctx.fillRect(cx - flip * 3.8 * s, torsoTopY + 4.0 * s, 1.9 * s, 1.1 * s);
    } else {
      ctx.strokeStyle = jacketShade;
      ctx.lineWidth = Math.max(0.7, 0.85 * s);
      ctx.strokeRect(cx + flip * 2.4 * s - 1.1 * s, torsoTopY + 4.0 * s, 2.2 * s, 2.4 * s);
    }
  } else {
    // Back-facing jacket yoke seam & collar band
    ctx.strokeStyle = jacketShade;
    ctx.lineWidth = Math.max(0.8, 1.0 * s);
    ctx.beginPath();
    ctx.moveTo(cx - 4.8 * s, torsoTopY + 3.6 * s);
    ctx.lineTo(cx + 4.8 * s, torsoTopY + 3.6 * s);
    ctx.moveTo(cx, torsoTopY + 3.6 * s);
    ctx.lineTo(cx, torsoTopY + 12.8 * s);
    ctx.stroke();
  }
  ctx.restore();

  // 5. Front Arm (drawn cleanly over torso edge)
  drawArm(true);

  // 6. Neck & Sculpted Stylized Head + Tousled Dark Espresso Hair
  const headCy = torsoTopY - 5.9 * s + (isWorking ? 0.5 * s : 0);
  const headR = 5.7 * s;

  // Neck
  ctx.fillStyle = skinShade;
  ctx.fillRect(cx - 1.6 * s, torsoTopY - 2.1 * s, 3.2 * s, 2.8 * s);

  // Ear (on back/side edge)
  ctx.fillStyle = skinShade;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = Math.max(0.75, 1.0 * s);
  ctx.beginPath();
  ctx.arc(cx - flip * 5.2 * s, headCy + 0.6 * s, 1.55 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Head silhouette (warm face when facing front, full hair when facing back)
  ctx.fillStyle = facingFront ? skinMain : hairMain;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.ellipse(cx, headCy, headR * 0.96, headR * 1.04, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (facingFront) {
    // Soft chin/cheek contour shading
    ctx.fillStyle = 'rgba(220, 162, 121, 0.35)';
    ctx.beginPath();
    ctx.arc(cx - flip * 1.4 * s, headCy + 2.2 * s, 3.2 * s, 0, Math.PI * 2);
    ctx.fill();

    // Sculpted tousled dark espresso hair crown + dynamic front wave tufts
    ctx.fillStyle = hairMain;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(cx - 5.6 * s, headCy - 0.6 * s);
    ctx.quadraticCurveTo(cx - 6.6 * s, headCy - 6.4 * s, cx - 1.5 * s, headCy - 7.1 * s);
    ctx.quadraticCurveTo(cx + 0.4 * s, headCy - 8.5 * s, cx + 2.8 * s, headCy - 6.8 * s);
    ctx.quadraticCurveTo(cx + 6.4 * s, headCy - 6.0 * s, cx + 5.5 * s, headCy - 0.4 * s);
    // Natural parted hairline sweep
    ctx.quadraticCurveTo(cx + flip * 3.8 * s, headCy - 3.6 * s, cx + flip * 0.4 * s, headCy - 3.0 * s);
    ctx.quadraticCurveTo(cx - flip * 3.2 * s, headCy - 4.2 * s, cx - 5.6 * s, headCy - 0.6 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sunlit hair highlight streak
    ctx.fillStyle = hairHighlight;
    ctx.beginPath();
    ctx.ellipse(cx - 1.0 * s, headCy - 5.2 * s, 2.8 * s, 1.05 * s, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // Expressive eyes, brows & confident warm smile (3/4 shifted toward facing direction)
    if (s >= 0.45) {
      const faceX = cx + flip * 1.35 * s;
      const eyeY = headCy + 0.25 * s;

      // Eyebrows
      ctx.strokeStyle = hairMain;
      ctx.lineWidth = Math.max(0.85, 1.15 * s);
      ctx.beginPath();
      ctx.moveTo(faceX - 2.6 * s, eyeY - 1.8 * s);
      ctx.lineTo(faceX - 0.9 * s, eyeY - 2.05 * s);
      ctx.moveTo(faceX + 0.8 * s, eyeY - 2.05 * s);
      ctx.lineTo(faceX + 2.5 * s, eyeY - 1.8 * s);
      ctx.stroke();

      if (isCelebrating) {
        // Joyful closed happy eye arcs
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = Math.max(0.9, 1.2 * s);
        ctx.beginPath();
        ctx.arc(faceX - 1.7 * s, eyeY + 0.3 * s, 1.05 * s, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(faceX + 1.65 * s, eyeY + 0.3 * s, 1.05 * s, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
      } else if (isBlinking) {
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = Math.max(0.85, 1.05 * s);
        ctx.beginPath();
        ctx.moveTo(faceX - 2.4 * s, eyeY);
        ctx.lineTo(faceX - 1.0 * s, eyeY);
        ctx.moveTo(faceX + 0.9 * s, eyeY);
        ctx.lineTo(faceX + 2.3 * s, eyeY);
        ctx.stroke();
      } else {
        // Crisp dark espresso eyes with bright catchlight
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.ellipse(faceX - 1.65 * s, eyeY, 0.9 * s, 1.1 * s, 0, 0, Math.PI * 2);
        ctx.ellipse(faceX + 1.65 * s, eyeY, 0.9 * s, 1.1 * s, 0, 0, Math.PI * 2);
        ctx.fill();

        if (s >= 0.8) {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(faceX - 1.9 * s, eyeY - 0.35 * s, 0.35 * s, 0, Math.PI * 2);
          ctx.arc(faceX + 1.4 * s, eyeY - 0.35 * s, 0.35 * s, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Warm smile (or open cheerful grin when celebrating)
      if (isCelebrating) {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#7c2d12';
        ctx.lineWidth = Math.max(0.7, 0.9 * s);
        ctx.beginPath();
        ctx.arc(faceX, headCy + 2.5 * s, 1.75 * s, 0, Math.PI);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.strokeStyle = '#7c3a25';
        ctx.lineWidth = Math.max(0.75, 1.0 * s);
        ctx.beginPath();
        ctx.arc(faceX, headCy + 2.2 * s, 1.45 * s, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
  } else {
    // Back-of-head tousled layered espresso hair with subtle nape ear/skin glimpse
    ctx.fillStyle = hairMain;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(cx - 5.5 * s, headCy + 1.8 * s);
    ctx.quadraticCurveTo(cx - 6.8 * s, headCy - 6.2 * s, cx - 1.2 * s, headCy - 7.2 * s);
    ctx.quadraticCurveTo(cx + 1.2 * s, headCy - 8.4 * s, cx + 3.4 * s, headCy - 6.5 * s);
    ctx.quadraticCurveTo(cx + 6.4 * s, headCy - 5.2 * s, cx + 5.5 * s, headCy + 1.8 * s);
    ctx.quadraticCurveTo(cx, headCy + 4.4 * s, cx - 5.5 * s, headCy + 1.8 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = hairHighlight;
    ctx.beginPath();
    ctx.ellipse(cx - 0.8 * s, headCy - 4.4 * s, 3.0 * s, 1.3 * s, -0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  // 7. Milestone Celebration Subtle Spark Accent
  if (isCelebrating) {
    const sparkAlpha = 0.55 + 0.45 * Math.sin(tSec * 14);
    ctx.strokeStyle = `rgba(251, 191, 36, ${sparkAlpha})`;
    ctx.lineWidth = Math.max(1.2, 1.6 * s);
    const topY = headCy - 10.5 * s;
    for (let i = -1; i <= 1; i++) {
      const ang = i * 0.55 - Math.PI * 0.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * 4 * s, topY + Math.sin(ang) * 4 * s);
      ctx.lineTo(cx + Math.cos(ang) * 8 * s, topY + Math.sin(ang) * 8 * s);
      ctx.stroke();
    }
  }

  ctx.restore();
}

/**
 * Draws the redesigned stylized 2.5D AI Agent Robot workforce (modeled after docs/references/ai_agent_robots_ref.jpg):
 * Ceramic off-white & brushed slate-metal articulated chassis, curved dark-glass visor with glowing
 * expressive role-colored eyes, role-colored shoulder pauldrons & wrist cuffs, full 4-direction support,
 * smooth walking/typing animations, and golden Manager halo ring.
 */
export function drawRedesignedRobot(
  ctx: CanvasRenderingContext2D,
  params: RobotDrawParams
): void {
  const {
    archetype,
    animState,
    status,
    isManager,
    cx,
    cy,
    zoom: s,
    tSec,
    selected = false,
    seated = false,
    facingRot = 0,
  } = params;

  const pal = ROBOT_PALETTES[archetype] ?? ROBOT_PALETTES.coder;
  const facing = rotDegToFacing4(facingRot);
  const facingFront = facing === 'SE' || facing === 'SW';
  const facingRight = facing === 'SE' || facing === 'NE';
  const flip = facingRight ? 1 : -1;

  const isWalking = animState === 'walking' && !seated;
  const isWorking =
    animState === 'typing' ||
    animState === 'working_desk' ||
    animState === 'testing_device' ||
    animState === 'inspecting_screen' ||
    animState === 'reviewing_board' ||
    animState === 'presenting' ||
    animState === 'meeting';

  const stride = isWalking ? Math.sin(tSec * 8.6) : 0;
  const bob = isWalking
    ? Math.abs(Math.sin(tSec * 8.6)) * 2.2 * s
    : isWorking
    ? Math.sin(tSec * 6.5) * 0.65 * s
    : Math.sin(tSec * 2.5) * 0.45 * s;

  const seatLift = seated ? 6.5 * s : 0;
  const lw = Math.max(0.8, 1.1 * s);

  const ceramicMain = '#f2eee4';
  const ceramicShade = '#d5cec0';
  const metalJoint = '#556577';
  const metalDark = '#364352';

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Ground contact shadow
  if (!seated) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.21)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 0.8 * s, 9.2 * s, 4.8 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (selected) {
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 0.8 * s, 14 * s, 7.6 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw;

  const hipY = cy - 13.8 * s - seatLift - bob;
  const torsoTopY = hipY - 11.4 * s;

  // 1. Articulated Ceramic Legs & Feet
  const legSpread = isWalking ? stride * 3.8 * s : 0;
  const liftA = isWalking ? Math.max(0, stride) * 1.8 * s : 0;
  const liftB = isWalking ? Math.max(0, -stride) * 1.8 * s : 0;

  if (seated) {
    ctx.fillStyle = ceramicShade;
    ctx.beginPath();
    ctx.roundRect(cx - 3.6 * s, hipY - 0.5 * s, 3.4 * s, 8.2 * s, 1.4 * s);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = ceramicMain;
    ctx.beginPath();
    ctx.roundRect(cx + 0.6 * s, hipY - 0.5 * s, 3.4 * s, 8.2 * s, 1.4 * s);
    ctx.fill();
    ctx.stroke();
  } else {
    // Back leg
    const bx = cx - flip * 2.1 * s - legSpread * 0.5;
    const by = cy - 1.0 * s - liftB;
    ctx.fillStyle = ceramicShade;
    ctx.beginPath();
    ctx.roundRect(bx - 1.7 * s, hipY - 0.5 * s, 3.4 * s, Math.max(4 * s, by - hipY + 1.0 * s), 1.4 * s);
    ctx.fill();
    ctx.stroke();
    // Knee joint dot
    ctx.fillStyle = metalJoint;
    ctx.beginPath();
    ctx.arc(bx, hipY + (by - hipY) * 0.52, 1.15 * s, 0, Math.PI * 2);
    ctx.fill();

    // Front leg
    const fx = cx + flip * 2.1 * s + legSpread * 0.5;
    const fy = cy - 0.6 * s - liftA;
    ctx.fillStyle = ceramicMain;
    ctx.beginPath();
    ctx.roundRect(fx - 1.7 * s, hipY - 0.5 * s, 3.4 * s, Math.max(4 * s, fy - hipY + 1.0 * s), 1.4 * s);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = metalJoint;
    ctx.beginPath();
    ctx.arc(fx, hipY + (fy - hipY) * 0.52, 1.2 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Helper for articulated Robot Arm with Role-Colored Shoulder Pauldron & Cuff
  const armSwing = isWalking ? -stride * 2.8 * s : 0;
  const typingOsc = isWorking ? Math.sin(tSec * 15) * 1.2 * s : 0;

  const drawRobotArm = (isFront: boolean) => {
    const side = isFront ? flip : -flip;
    const sx = cx + side * 5.2 * s;
    const sy = torsoTopY + 2.2 * s;
    const hx = isWorking
      ? sx + flip * (isFront ? 3.8 : 2.6) * s
      : sx + side * 0.8 * s + (isFront ? armSwing : -armSwing);
    const hy = isWorking
      ? sy + 5.2 * s + (isFront ? typingOsc : -typingOsc)
      : sy + 8.0 * s;

    // Ceramic arm segment
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 4.0 * s;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(hx, hy);
    ctx.stroke();

    ctx.strokeStyle = isFront ? ceramicMain : ceramicShade;
    ctx.lineWidth = 2.4 * s;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(hx, hy);
    ctx.stroke();

    // Role-colored forearm cuff ring
    const cxCuff = sx + (hx - sx) * 0.65;
    const cyCuff = sy + (hy - sy) * 0.65;
    ctx.fillStyle = isFront ? pal.accent : pal.accentShade;
    ctx.beginPath();
    ctx.arc(cxCuff, cyCuff, 1.4 * s, 0, Math.PI * 2);
    ctx.fill();

    // Role-colored curved shoulder pauldron
    ctx.fillStyle = isFront ? pal.accent : pal.accentShade;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = Math.max(0.75, 0.95 * s);
    ctx.beginPath();
    ctx.ellipse(sx, sy, 2.5 * s, 2.1 * s, side * 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  };

  drawRobotArm(false);

  // 3. Articulated Ceramic Chest Plate + Brushed Slate Ribbed Midsection
  // Midsection core
  ctx.fillStyle = metalJoint;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.roundRect(cx - 3.8 * s, hipY - 4.4 * s, 7.6 * s, 4.8 * s, 1.4 * s);
  ctx.fill();
  ctx.stroke();

  // Ceramic upper chest shell
  ctx.fillStyle = ceramicMain;
  ctx.beginPath();
  ctx.roundRect(cx - 5.2 * s, torsoTopY, 10.4 * s, 8.2 * s, 3.0 * s);
  ctx.fill();
  ctx.stroke();

  // Subtle shaded side panel on chest
  ctx.fillStyle = ceramicShade;
  ctx.beginPath();
  ctx.roundRect(cx + 1.8 * s, torsoTopY + 0.6 * s, 2.8 * s, 6.8 * s, 1.4 * s);
  ctx.fill();

  // Role collar trim ring
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = Math.max(1.1, 1.5 * s);
  ctx.beginPath();
  ctx.arc(cx, torsoTopY + 0.6 * s, 3.0 * s, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.stroke();

  // Back-facing glowing core pack when turned away (NE/NW)
  if (!facingFront) {
    ctx.fillStyle = metalDark;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = Math.max(0.7, 0.9 * s);
    ctx.beginPath();
    ctx.roundRect(cx - 3.0 * s, torsoTopY + 1.8 * s, 6.0 * s, 5.2 * s, 1.4 * s);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = pal.visorGlow;
    ctx.beginPath();
    ctx.arc(cx, torsoTopY + 4.4 * s, 1.35 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  drawRobotArm(true);

  // 4. Rounded Ceramic Helmet Head + Curved Dark-Glass Expressive Visor
  const headCy = torsoTopY - 5.4 * s;
  const headRx = 5.9 * s;
  const headRy = 5.4 * s;

  ctx.fillStyle = ceramicMain;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.ellipse(cx, headCy, headRx, headRy, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Top helmet subtle highlight crescent
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(cx - 1.2 * s, headCy - 3.1 * s, 2.6 * s, 1.1 * s, -0.2, 0, Math.PI * 2);
  ctx.fill();

  // Side ear-pod sensor ring
  ctx.fillStyle = pal.accent;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = Math.max(0.7, 0.9 * s);
  ctx.beginPath();
  ctx.ellipse(cx - flip * 5.2 * s, headCy + 0.2 * s, 1.35 * s, 2.1 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (facingFront) {
    // Curved dark-glass visor
    const visorX = cx + flip * 0.9 * s;
    ctx.fillStyle = '#182430';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = Math.max(0.75, 0.95 * s);
    ctx.beginPath();
    ctx.roundRect(visorX - 4.1 * s, headCy - 2.6 * s, 8.2 * s, 5.5 * s, 2.2 * s);
    ctx.fill();
    ctx.stroke();

    // Expressive glowing LED eyes inside visor
    const blink = (tSec + cx * 0.01) % 4.6 > 4.48;
    ctx.fillStyle = pal.visorGlow;
    ctx.strokeStyle = pal.visorGlow;
    if (isWorking) {
      // Focused happy working eyes + subtle micro-smile
      ctx.lineWidth = Math.max(1.0, 1.35 * s);
      ctx.beginPath();
      ctx.arc(visorX - 1.65 * s, headCy + 0.1 * s, 1.1 * s, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(visorX + 1.65 * s, headCy + 0.1 * s, 1.1 * s, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else if (blink) {
      ctx.lineWidth = Math.max(0.9, 1.1 * s);
      ctx.beginPath();
      ctx.moveTo(visorX - 2.4 * s, headCy);
      ctx.lineTo(visorX - 0.9 * s, headCy);
      ctx.moveTo(visorX + 0.9 * s, headCy);
      ctx.lineTo(visorX + 2.4 * s, headCy);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.ellipse(visorX - 1.65 * s, headCy - 0.1 * s, 0.95 * s, 1.25 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(visorX + 1.65 * s, headCy - 0.1 * s, 0.95 * s, 1.25 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      // Friendly minimal LED smile
      ctx.lineWidth = Math.max(0.75, 0.95 * s);
      ctx.beginPath();
      ctx.arc(visorX, headCy + 1.1 * s, 1.1 * s, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
  } else {
    // Back helmet seam & micro status LED
    ctx.strokeStyle = ceramicShade;
    ctx.lineWidth = Math.max(0.8, 1.0 * s);
    ctx.beginPath();
    ctx.arc(cx, headCy, headRx * 0.72, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.fillStyle = pal.visorGlow;
    ctx.beginPath();
    ctx.arc(cx, headCy + 1.6 * s, 0.95 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  const headTopY = headCy - headRy;

  if (isWorking) {
    const pulse = 0.55 + 0.45 * Math.sin(tSec * 7.5);
    ctx.fillStyle = `rgba(56, 189, 248, ${pulse})`;
    ctx.beginPath();
    ctx.arc(cx, headTopY - 3.0 * s, 2.2 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  if (isManager) {
    // Glowing golden Manager halo ring matching reference sheet
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = Math.max(1.4, 2.0 * s);
    ctx.beginPath();
    ctx.ellipse(cx, headTopY - 4.4 * s, 6.4 * s, 2.2 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (status === 'unassigned') {
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(cx + 10.5 * s, headTopY + 3.5 * s, 4.8 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.max(8, Math.round(7.5 * s))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', cx + 10.5 * s, headTopY + 4.0 * s);
  }

  ctx.restore();
}
