import { GROUND_ELEVATION_Z, projectWorld3D } from './worldElevation';
import {
  InterpolatedPedestrian,
  InterpolatedVehicle,
} from './physicalAmbientSim';

interface WorldPt2 {
  x: number;
  y: number;
}

/**
 * Projects a local point `(fwd, right)` rotated by `headingRad` around `(cx, cy)` in world XY
 * straight into canonical isometric screen space at world elevation `wz`.
 */
function projectLocalWorld3D(
  cx: number,
  cy: number,
  cosH: number,
  sinH: number,
  fwd: number,
  right: number,
  wz: number,
  originX: number,
  originY: number,
  zoom: number,
  anchorZ: number
): { sx: number; sy: number } {
  // Local +fwd = (cosH, sinH), local +right = (-sinH, cosH)
  const wx = cx + fwd * cosH - right * sinH;
  const wy = cy + fwd * sinH + right * cosH;
  return projectWorld3D(wx, wy, wz, originX, originY, zoom, anchorZ);
}

/**
 * Draws a mathematically accurate arbitrarily-oriented 3D isometric box at `(cx, cy, headingRad)`
 * with exact isometric back-face culling (`nx + ny > 0`) and optional per-face detailing callbacks.
 */
function drawOrientedWorldBox3D(params: {
  ctx: CanvasRenderingContext2D;
  cx: number;
  cy: number;
  headingRad: number;
  fwdMin: number;
  fwdMax: number;
  halfWid: number;
  zBot: number;
  zTop: number;
  originX: number;
  originY: number;
  zoom: number;
  anchorZ: number;
  topColor: string;
  litSideColor: string;
  shadedSideColor: string;
  frontColor?: string;
  rearColor?: string;
  strokeColor?: string;
  onFaceDrawn?: (faceKind: 'front' | 'rear' | 'right' | 'left', quad: Array<{ sx: number; sy: number }>) => void;
}): void {
  const {
    ctx,
    cx,
    cy,
    headingRad,
    fwdMin,
    fwdMax,
    halfWid,
    zBot,
    zTop,
    originX,
    originY,
    zoom,
    anchorZ,
    topColor,
    litSideColor,
    shadedSideColor,
    frontColor,
    rearColor,
    strokeColor = '#334155',
    onFaceDrawn,
  } = params;

  const cosH = Math.cos(headingRad);
  const sinH = Math.sin(headingRad);

  // 4 local corners in CCW order: FL, FR, RR, RL
  const localCorners: Array<{ f: number; r: number }> = [
    { f: fwdMax, r: -halfWid }, // 0: Front-Left
    { f: fwdMax, r: halfWid },  // 1: Front-Right
    { f: fwdMin, r: halfWid },  // 2: Rear-Right
    { f: fwdMin, r: -halfWid }, // 3: Rear-Left
  ];

  const bot = localCorners.map((c) =>
    projectLocalWorld3D(cx, cy, cosH, sinH, c.f, c.r, zBot, originX, originY, zoom, anchorZ)
  );
  const top = localCorners.map((c) =>
    projectLocalWorld3D(cx, cy, cosH, sinH, c.f, c.r, zTop, originX, originY, zoom, anchorZ)
  );

  // Outward world normals for the 4 vertical faces
  const faces: Array<{
    kind: 'front' | 'right' | 'rear' | 'left';
    i0: number;
    i1: number;
    nx: number;
    ny: number;
  }> = [
    { kind: 'front', i0: 0, i1: 1, nx: cosH, ny: sinH },
    { kind: 'right', i0: 1, i1: 2, nx: -sinH, ny: cosH },
    { kind: 'rear', i0: 2, i1: 3, nx: -cosH, ny: -sinH },
    { kind: 'left', i0: 3, i1: 0, nx: sinH, ny: -cosH },
  ];

  const lineW = Math.max(0.7, 1.0 * zoom);

  // Draw only camera-facing vertical faces (camera views from +X, +Y so visible iff nx + ny > 0)
  for (const f of faces) {
    const camDot = f.nx + f.ny;
    if (camDot <= 0.001) continue;

    const p0t = top[f.i0]!;
    const p1t = top[f.i1]!;
    const p1b = bot[f.i1]!;
    const p0b = bot[f.i0]!;

    // Directional sunlight shading (SW-facing +Y gets warm light, SE-facing +X gets shaded tone)
    let fill = f.ny >= f.nx ? litSideColor : shadedSideColor;
    if (f.kind === 'front' && frontColor) fill = frontColor;
    if (f.kind === 'rear' && rearColor) fill = rearColor;

    ctx.beginPath();
    ctx.moveTo(p0t.sx, p0t.sy);
    ctx.lineTo(p1t.sx, p1t.sy);
    ctx.lineTo(p1b.sx, p1b.sy);
    ctx.lineTo(p0b.sx, p0b.sy);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = lineW;
    ctx.stroke();

    if (onFaceDrawn) {
      onFaceDrawn(f.kind, [p0t, p1t, p1b, p0b]);
    }
  }

  // Draw sunlit top face
  ctx.beginPath();
  ctx.moveTo(top[0]!.sx, top[0]!.sy);
  ctx.lineTo(top[1]!.sx, top[1]!.sy);
  ctx.lineTo(top[2]!.sx, top[2]!.sy);
  ctx.lineTo(top[3]!.sx, top[3]!.sy);
  ctx.closePath();
  ctx.fillStyle = topColor;
  ctx.fill();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = lineW;
  ctx.stroke();
}

/**
 * Draws a crisp rotated 2D quad on a face using normalized (u in [0..1] along face edge, v in [0..1] from top to bottom).
 */
function fillFaceSubQuad(
  ctx: CanvasRenderingContext2D,
  quad: Array<{ sx: number; sy: number }>,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  fillStyle: string,
  strokeStyle?: string,
  lineWidth = 0.75
): void {
  const [tl, tr, br, bl] = quad as [
    { sx: number; sy: number },
    { sx: number; sy: number },
    { sx: number; sy: number },
    { sx: number; sy: number }
  ];
  const interp = (u: number, v: number) => {
    const tx = tl.sx + (tr.sx - tl.sx) * u;
    const ty = tl.sy + (tr.sy - tl.sy) * u;
    const bx = bl.sx + (br.sx - bl.sx) * u;
    const by = bl.sy + (br.sy - bl.sy) * u;
    return {
      sx: tx + (bx - tx) * v,
      sy: ty + (by - ty) * v,
    };
  };
  const a = interp(u0, v0);
  const b = interp(u1, v0);
  const c = interp(u1, v1);
  const d = interp(u0, v1);
  ctx.beginPath();
  ctx.moveTo(a.sx, a.sy);
  ctx.lineTo(b.sx, b.sy);
  ctx.lineTo(c.sx, c.sy);
  ctx.lineTo(d.sx, d.sy);
  ctx.closePath();
  ctx.fillStyle = fillStyle;
  ctx.fill();
  if (strokeStyle) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

/**
 * Renders an animated, grounded 2.5D isometric vehicle (compact hatchback, sedan, mini-SUV,
 * cream/teal delivery van, or mint/coral urban scooter with rider) aligned mathematically to
 * its exact road lane & smooth turning heading at Z = 0.
 */
export function drawAmbientVehicle(
  ctx: CanvasRenderingContext2D,
  v: InterpolatedVehicle,
  originX: number,
  originY: number,
  zoom: number,
  anchorZ: number
): void {
  const { style, x, y, headingRad, braking } = v;
  const cosH = Math.cos(headingRad);
  const sinH = Math.sin(headingRad);
  const { halfLen, halfWid, bodyHeightZ, cabinHeightZ, colorA, colorB, colorAccent, archetype } = style;

  // 1. Grounded Contact Shadow directly on road asphalt (Z = 0)
  const shCorners: WorldPt2[] = [
    { x: halfLen + 0.08, y: -(halfWid + 0.07) },
    { x: halfLen + 0.08, y: halfWid + 0.07 },
    { x: -(halfLen + 0.08), y: halfWid + 0.07 },
    { x: -(halfLen + 0.08), y: -(halfWid + 0.07) },
  ];
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const sc = projectLocalWorld3D(
      x,
      y,
      cosH,
      sinH,
      shCorners[i]!.x,
      shCorners[i]!.y,
      GROUND_ELEVATION_Z,
      originX,
      originY,
      zoom,
      anchorZ
    );
    if (i === 0) ctx.moveTo(sc.sx, sc.sy);
    else ctx.lineTo(sc.sx, sc.sy);
  }
  ctx.closePath();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.fill();

  // 2. Specialized Scooter + Helmeted Rider rendering
  if (archetype === 'scooter') {
    // Front & rear rubber tires grounded at Z = 0
    for (const fOff of [-halfLen * 0.62, halfLen * 0.62]) {
      const wheelPt = projectLocalWorld3D(
        x,
        y,
        cosH,
        sinH,
        fOff,
        0,
        GROUND_ELEVATION_Z + 2.2,
        originX,
        originY,
        zoom,
        anchorZ
      );
      ctx.fillStyle = '#2d3748';
      ctx.beginPath();
      ctx.ellipse(wheelPt.sx, wheelPt.sy, 3.0 * zoom, 2.6 * zoom, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Scooter chassis body
    drawOrientedWorldBox3D({
      ctx,
      cx: x,
      cy: y,
      headingRad,
      fwdMin: -halfLen * 0.85,
      fwdMax: halfLen * 0.85,
      halfWid: halfWid * 0.85,
      zBot: GROUND_ELEVATION_Z + 2.0,
      zTop: GROUND_ELEVATION_Z + 6.5,
      originX,
      originY,
      zoom,
      anchorZ,
      topColor: colorA,
      litSideColor: colorA,
      shadedSideColor: colorB,
    });

    // Rider torso & helmet seated cleanly above scooter
    const seatPt = projectLocalWorld3D(
      x,
      y,
      cosH,
      sinH,
      -0.06,
      0,
      GROUND_ELEVATION_Z + 6.5,
      originX,
      originY,
      zoom,
      anchorZ
    );
    // Rider jacket
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = Math.max(0.75, 1.0 * zoom);
    ctx.beginPath();
    ctx.roundRect(seatPt.sx - 3.6 * zoom, seatPt.sy - 7.5 * zoom, 7.2 * zoom, 7.5 * zoom, 2.5 * zoom);
    ctx.fill();
    ctx.stroke();

    // Rounded scooter helmet
    ctx.fillStyle = colorAccent;
    ctx.beginPath();
    ctx.arc(seatPt.sx, seatPt.sy - 10.2 * zoom, 3.6 * zoom, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Small glowing headlight on front cowl
    const headPt = projectLocalWorld3D(
      x,
      y,
      cosH,
      sinH,
      halfLen * 0.9,
      0,
      GROUND_ELEVATION_Z + 7.2,
      originX,
      originY,
      zoom,
      anchorZ
    );
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(headPt.sx, headPt.sy, 1.7 * zoom, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // 3. Four-wheeled vehicles (Compact Hatch, Sedan, Mini-SUV, Delivery Van)
  const wheelZ = GROUND_ELEVATION_Z + 1.4;
  const bodyBotZ = GROUND_ELEVATION_Z + 1.8;
  const bodyTopZ = bodyBotZ + bodyHeightZ;

  // Lower Body Prism with crisp wheels, headlights, brake lights & van stripe!
  drawOrientedWorldBox3D({
    ctx,
    cx: x,
    cy: y,
    headingRad,
    fwdMin: -halfLen,
    fwdMax: halfLen,
    halfWid,
    zBot: bodyBotZ,
    zTop: bodyTopZ,
    originX,
    originY,
    zoom,
    anchorZ,
    topColor: archetype === 'compact_hatch' ? colorAccent : colorA,
    litSideColor: colorA,
    shadedSideColor: colorB,
    frontColor: archetype === 'compact_hatch' ? colorAccent : colorA,
    rearColor: colorB,
    onFaceDrawn: (faceKind, quad) => {
      if (faceKind === 'front') {
        // Warm headlights + compact grille
        fillFaceSubQuad(ctx, quad, 0.08, 0.28, 0.34, 0.68, '#fef3c7', '#475569', 0.65 * zoom);
        fillFaceSubQuad(ctx, quad, 0.72, 0.92, 0.34, 0.68, '#fef3c7', '#475569', 0.65 * zoom);
        fillFaceSubQuad(ctx, quad, 0.34, 0.66, 0.45, 0.72, '#334155');
      } else if (faceKind === 'rear') {
        // Red taillights that brighten vividly when braking or yielding at crosswalks!
        const tailColor = braking ? '#ef4444' : '#b94a48';
        fillFaceSubQuad(ctx, quad, 0.08, 0.28, 0.32, 0.66, tailColor, '#334155', 0.65 * zoom);
        fillFaceSubQuad(ctx, quad, 0.72, 0.92, 0.32, 0.66, tailColor, '#334155', 0.65 * zoom);
        // Subtle license plate
        fillFaceSubQuad(ctx, quad, 0.4, 0.6, 0.56, 0.82, '#f1f5f9');
        if (archetype === 'delivery_van') {
          // Teal stripe across rear cargo doors
          fillFaceSubQuad(ctx, quad, 0.02, 0.98, 0.1, 0.28, colorAccent);
        }
      } else {
        // Side face: dark rubber wheel arches + delivery van teal accent stripe
        if (archetype === 'delivery_van') {
          fillFaceSubQuad(ctx, quad, 0.02, 0.98, 0.24, 0.48, colorAccent);
        }
        // Two neat dark-charcoal tires seated along the lower side sill
        const drawTire = (uCenter: number) => {
          const [tl, tr, br, bl] = quad as [
            { sx: number; sy: number },
            { sx: number; sy: number },
            { sx: number; sy: number },
            { sx: number; sy: number }
          ];
          const tx = tl.sx + (tr.sx - tl.sx) * uCenter;
          const ty = tl.sy + (tr.sy - tl.sy) * uCenter;
          const bx = bl.sx + (br.sx - bl.sx) * uCenter;
          const by = bl.sy + (br.sy - bl.sy) * uCenter;
          const wx = tx + (bx - tx) * 0.92;
          const wy = ty + (by - ty) * 0.92;
          ctx.fillStyle = '#252f3d';
          ctx.strokeStyle = '#111827';
          ctx.lineWidth = Math.max(0.6, 0.85 * zoom);
          ctx.beginPath();
          ctx.ellipse(wx, wy, 3.3 * zoom, 2.7 * zoom, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Hubcap dot
          ctx.fillStyle = '#94a3b8';
          ctx.beginPath();
          ctx.arc(wx, wy, 1.15 * zoom, 0, Math.PI * 2);
          ctx.fill();
        };
        drawTire(0.22);
        drawTire(0.78);
      }
    },
  });

  // Upper Cabin / Greenhouse Prism tailored cleanly per archetype!
  let cabFwdMin = -halfLen * 0.62;
  let cabFwdMax = halfLen * 0.42;
  let cabHalfWid = halfWid * 0.84;

  if (archetype === 'compact_hatch') {
    cabFwdMin = -halfLen * 0.82;
    cabFwdMax = halfLen * 0.34;
    cabHalfWid = halfWid * 0.86;
  } else if (archetype === 'small_suv') {
    cabFwdMin = -halfLen * 0.86;
    cabFwdMax = halfLen * 0.38;
    cabHalfWid = halfWid * 0.88;
  } else if (archetype === 'delivery_van') {
    cabFwdMin = -halfLen * 0.94;
    cabFwdMax = halfLen * 0.68;
    cabHalfWid = halfWid * 0.92;
  }

  drawOrientedWorldBox3D({
    ctx,
    cx: x,
    cy: y,
    headingRad,
    fwdMin: cabFwdMin,
    fwdMax: cabFwdMax,
    halfWid: cabHalfWid,
    zBot: bodyTopZ,
    zTop: bodyTopZ + cabinHeightZ,
    originX,
    originY,
    zoom,
    anchorZ,
    topColor: archetype === 'delivery_van' ? '#f8f4eb' : colorA,
    litSideColor: colorA,
    shadedSideColor: colorB,
    frontColor: '#b7d4e3', // Sunlit windshield glass
    rearColor: archetype === 'delivery_van' ? '#e5dfd2' : '#89aec2',
    onFaceDrawn: (faceKind, quad) => {
      if (faceKind === 'front') {
        // Crisp glass windshield reflection slash
        fillFaceSubQuad(ctx, quad, 0.1, 0.9, 0.14, 0.84, '#cde5f0', '#334155', 0.6 * zoom);
        fillFaceSubQuad(ctx, quad, 0.18, 0.38, 0.22, 0.72, 'rgba(255,255,255,0.45)');
      } else if (faceKind === 'rear') {
        if (archetype === 'delivery_van') {
          // Double rear cargo door seam
          fillFaceSubQuad(ctx, quad, 0.47, 0.53, 0.08, 0.94, '#94a3b8');
        } else {
          fillFaceSubQuad(ctx, quad, 0.14, 0.86, 0.18, 0.8, '#8eb1c4', '#334155', 0.55 * zoom);
        }
      } else {
        // Side cabin windows (delivery van has cab window only + solid cargo wall!)
        if (archetype === 'delivery_van') {
          // Forward cab door window only
          const isRightFace = faceKind === 'right';
          const u0 = isRightFace ? 0.08 : 0.66;
          const u1 = isRightFace ? 0.34 : 0.92;
          fillFaceSubQuad(ctx, quad, u0, u1, 0.16, 0.78, '#b5d2e0', '#334155', 0.6 * zoom);
        } else {
          fillFaceSubQuad(ctx, quad, 0.12, 0.46, 0.18, 0.8, '#a7c6d6', '#334155', 0.55 * zoom);
          fillFaceSubQuad(ctx, quad, 0.54, 0.88, 0.18, 0.8, '#95b7c9', '#334155', 0.55 * zoom);
        }
      }
    },
  });

  // Ensure wheelZ is intentionally referenced cleanly
  void wheelZ;
}

/**
 * Renders a stylized 2.5D neighborhood pedestrian matching docs/references/pedestrian_cast_ref.jpg
 * and visually harmonious with the redesigned Founder (subordinate palette & scale ~20px at zoom=1).
 * Features 6 distinct wardrobe silhouettes (olive trench, terracotta sweater, slate hoodie+beanie,
 * sand open cardigan+tote, ochre bomber+curly hair, sage cardigan+glasses), shoes, 4-direction
 * orientation (NE/SE/SW/NW), articulated stride & arm swing, and grounded curb/crosswalk shadow.
 */
export function drawAmbientPedestrian(
  ctx: CanvasRenderingContext2D,
  p: InterpolatedPedestrian,
  originX: number,
  originY: number,
  zoom: number,
  anchorZ: number
): void {
  const curbZ = p.elevatedCurb ? GROUND_ELEVATION_Z + 2.6 : GROUND_ELEVATION_Z;
  const pt = projectWorld3D(p.x, p.y, curbZ, originX, originY, zoom, anchorZ);
  const cx = pt.sx;
  const cy = pt.sy;
  const s = zoom;

  const strideGain =
    typeof p.moveSpeed === 'number'
      ? Math.max(0, Math.min(1, p.moveSpeed / 0.32))
      : p.state === 'walking' || p.state === 'crossing'
      ? 1
      : 0;
  const stride = Math.sin(p.walkPhase) * strideGain;
  const bob = Math.abs(Math.sin(p.walkPhase)) * 1.4 * s * strideGain;

  const facingFront = p.facingDir === 'SE' || p.facingDir === 'SW';
  const facingRight = p.facingDir === 'SE' || p.facingDir === 'NE';
  const flip = facingRight ? 1 : -1;

  const app = p.appearance;
  const variant = app.variant;
  const isLongCoat = variant === 'commuter_backpack' || variant === 'tote_shopper';
  const isOpenCardigan = variant === 'tote_shopper' || variant === 'park_stroller';
  const hasGlasses = variant === 'park_stroller';
  const hasSketchbook = variant === 'ochre_jacket';

  const stroke = '#24303e';
  const lw = Math.max(0.7, 0.95 * s);

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // 1. Grounded oval contact shadow anchored right beneath pedestrian's shoes
  ctx.fillStyle = 'rgba(15, 23, 42, 0.23)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 0.5 * s, 5.2 * s, 2.8 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Animated Striding Legs & Footwear
  const legSpread = stride * 2.6 * s;
  const legLiftA = Math.max(0, stride) * 1.2 * s;
  const legLiftB = Math.max(0, -stride) * 1.2 * s;
  const shoeColor =
    variant === 'coffee_walker' || variant === 'commuter_backpack'
      ? '#6b4730'
      : variant === 'casual_hoodie'
      ? '#3d4c5c'
      : '#2e3744';

  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;

  const backLegX = cx - flip * 1.2 * s - legSpread * 0.55;
  const backFootY = cy - 0.8 * s - legLiftB;
  const frontLegX = cx + flip * 1.2 * s + legSpread * 0.55;
  const frontFootY = cy - 0.4 * s - legLiftA;

  // Back leg + shoe
  ctx.fillStyle = app.bottomColor;
  ctx.beginPath();
  ctx.roundRect(backLegX - 1.15 * s, cy - 7.0 * s - legLiftB, 2.3 * s, 6.2 * s, 0.9 * s);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = shoeColor;
  ctx.beginPath();
  ctx.ellipse(backLegX + flip * 0.45 * s, backFootY, 1.8 * s, 1.05 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Front leg + shoe
  ctx.fillStyle = app.bottomColor;
  ctx.beginPath();
  ctx.roundRect(frontLegX - 1.15 * s, cy - 6.8 * s - legLiftA, 2.3 * s, 6.3 * s, 0.9 * s);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = shoeColor;
  ctx.beginPath();
  ctx.ellipse(frontLegX + flip * 0.45 * s, frontFootY, 1.85 * s, 1.05 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 3. Backpack peek behind torso when facing camera
  const torsoTopY = cy - 13.5 * s - bob;
  const torsoH = isLongCoat ? 8.6 * s : 7.0 * s;
  if (app.accessory === 'backpack' && facingFront) {
    ctx.fillStyle = '#8b623f';
    ctx.beginPath();
    ctx.roundRect(cx - flip * 4.5 * s, torsoTopY + 1.0 * s, 3.0 * s, 5.4 * s, 1.1 * s);
    ctx.fill();
    ctx.stroke();
  }

  // 4. Back Swinging Arm
  const armSwing = -stride * 1.9 * s;
  ctx.fillStyle = app.topShade;
  ctx.beginPath();
  ctx.roundRect(cx - flip * 3.8 * s - armSwing * 0.35, torsoTopY + 1.1 * s, 1.85 * s, 5.1 * s, 0.85 * s);
  ctx.fill();
  ctx.stroke();

  // 5. Layered Torso / Coat / Hoodie / Cardigan Silhouette
  ctx.fillStyle = app.topColor;
  ctx.beginPath();
  ctx.roundRect(cx - 3.45 * s, torsoTopY, 6.9 * s, torsoH, 2.0 * s);
  ctx.fill();
  ctx.stroke();

  // Shaded side fold for architectural 2.5D volume
  ctx.fillStyle = app.topShade;
  ctx.beginPath();
  ctx.roundRect(cx + 1.1 * s, torsoTopY + 0.5 * s, 2.0 * s, torsoH - 1.0 * s, 0.9 * s);
  ctx.fill();

  // Open cardigan / trench inner blouse or striped tee when facing camera
  if (facingFront && (isOpenCardigan || variant === 'commuter_backpack')) {
    const innerShift = flip * 0.35 * s;
    ctx.fillStyle = '#f5f0e6';
    ctx.fillRect(cx + innerShift - 1.3 * s, torsoTopY + 0.5 * s, 2.6 * s, torsoH - 0.9 * s);
    if (variant === 'park_stroller') {
      // Subtle horizontal navy stripes on park stroller tee
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = Math.max(0.45, 0.6 * s);
      for (let sy = 1.9; sy < 5.8; sy += 1.5) {
        ctx.beginPath();
        ctx.moveTo(cx + innerShift - 1.2 * s, torsoTopY + sy * s);
        ctx.lineTo(cx + innerShift + 1.2 * s, torsoTopY + sy * s);
        ctx.stroke();
      }
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
    }
  } else if (variant === 'casual_hoodie' && facingFront) {
    // Hoodie kangaroo pocket seam
    ctx.strokeStyle = stroke;
    ctx.lineWidth = Math.max(0.55, 0.7 * s);
    ctx.strokeRect(cx - 1.6 * s, torsoTopY + 4.0 * s, 3.2 * s, 1.9 * s);
    ctx.lineWidth = lw;
  }

  // Backpack on back when walking away (NE/NW)
  if (app.accessory === 'backpack' && !facingFront) {
    ctx.fillStyle = '#8b623f';
    ctx.beginPath();
    ctx.roundRect(cx - 2.6 * s, torsoTopY + 0.9 * s, 5.2 * s, 5.2 * s, 1.3 * s);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#5c3f26';
    ctx.lineWidth = Math.max(0.55, 0.75 * s);
    ctx.beginPath();
    ctx.moveTo(cx - 2.3 * s, torsoTopY + 3.1 * s);
    ctx.lineTo(cx + 2.3 * s, torsoTopY + 3.1 * s);
    ctx.stroke();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
  }

  // 6. Front Swinging Arm + Distinct Handheld Accessory
  ctx.fillStyle = app.topColor;
  const frontArmX = cx + flip * 2.2 * s + armSwing * 0.35;
  ctx.beginPath();
  ctx.roundRect(frontArmX - 0.9 * s, torsoTopY + 1.1 * s, 1.85 * s, 5.1 * s, 0.85 * s);
  ctx.fill();
  ctx.stroke();

  if (app.accessory === 'tote') {
    ctx.fillStyle = '#efe7d2';
    ctx.beginPath();
    ctx.roundRect(frontArmX - 1.5 * s, torsoTopY + 4.4 * s, 3.5 * s, 3.8 * s, 0.8 * s);
    ctx.fill();
    ctx.stroke();
  } else if (app.accessory === 'coffee' && facingFront) {
    ctx.fillStyle = '#faf7f2';
    ctx.beginPath();
    ctx.roundRect(frontArmX - 0.6 * s, torsoTopY + 3.4 * s, 1.85 * s, 2.3 * s, 0.4 * s);
    ctx.fill();
    ctx.stroke();
    // Kraft sleeve band
    ctx.fillStyle = '#b78b5e';
    ctx.fillRect(frontArmX - 0.55 * s, torsoTopY + 4.2 * s, 1.75 * s, 0.85 * s);
  } else if (hasSketchbook) {
    ctx.fillStyle = '#f8f5ef';
    ctx.beginPath();
    ctx.roundRect(frontArmX - 1.1 * s, torsoTopY + 3.8 * s, 2.6 * s, 3.2 * s, 0.4 * s);
    ctx.fill();
    ctx.stroke();
  }

  // 7. Stylized Head, Distinct Hairstyles / Knit Beanie & Glasses
  const headCy = torsoTopY - 3.3 * s;
  const headR = 3.5 * s;

  // Back hair volume (ponytail / bob / curly afro)
  if (app.hairStyle === 'ponytail') {
    ctx.fillStyle = app.hairColor;
    ctx.beginPath();
    ctx.ellipse(cx - flip * 3.1 * s, headCy + 0.5 * s, 1.65 * s, 2.6 * s, flip * 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (app.hairStyle === 'bob') {
    ctx.fillStyle = app.hairColor;
    ctx.beginPath();
    ctx.ellipse(cx, headCy + 0.4 * s, headR * 1.16, headR * 0.98, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (app.hairStyle === 'curly') {
    ctx.fillStyle = app.hairColor;
    ctx.beginPath();
    ctx.arc(cx - 1.9 * s, headCy - 1.1 * s, 2.55 * s, 0, Math.PI * 2);
    ctx.arc(cx + 1.9 * s, headCy - 1.1 * s, 2.55 * s, 0, Math.PI * 2);
    ctx.arc(cx, headCy - 2.0 * s, 2.75 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Head oval
  ctx.fillStyle = facingFront ? app.skinTone : app.hairColor;
  ctx.beginPath();
  ctx.ellipse(cx, headCy, headR * 0.96, headR * 1.02, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hair cap / knit beanie cuff
  if (app.hairStyle === 'beanie') {
    ctx.fillStyle = '#5f6f7f';
    ctx.beginPath();
    ctx.arc(cx, headCy - 0.6 * s, headR * 1.06, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Ribbed cuff band
    ctx.fillStyle = '#4c5b69';
    ctx.beginPath();
    ctx.roundRect(cx - headR * 1.04, headCy - 1.6 * s, headR * 2.08, 1.5 * s, 0.6 * s);
    ctx.fill();
    ctx.stroke();
  } else if (facingFront && app.hairStyle !== 'curly') {
    ctx.fillStyle = app.hairColor;
    ctx.beginPath();
    ctx.arc(cx, headCy - 0.55 * s, headR * 1.03, Math.PI * 0.9, Math.PI * 2.1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Directional eyes & round glasses when facing camera
  if (facingFront && zoom >= 0.52) {
    const eyeShift = flip * 0.85 * s;
    const eyeR = Math.max(0.55, 0.72 * s);
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(cx + eyeShift - 0.95 * s, headCy + 0.35 * s, eyeR, 0, Math.PI * 2);
    ctx.arc(cx + eyeShift + 1.0 * s, headCy + 0.35 * s, eyeR, 0, Math.PI * 2);
    ctx.fill();

    if (hasGlasses) {
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = Math.max(0.55, 0.7 * s);
      ctx.beginPath();
      ctx.arc(cx + eyeShift - 0.95 * s, headCy + 0.35 * s, 1.25 * s, 0, Math.PI * 2);
      ctx.moveTo(cx + eyeShift + 0.3 * s, headCy + 0.35 * s);
      ctx.arc(cx + eyeShift + 1.0 * s, headCy + 0.35 * s, 1.25 * s, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  ctx.restore();
}
