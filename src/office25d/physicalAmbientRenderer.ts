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
 * Draws an oriented 3D circular wheel standing vertically along the vehicle's forward axis
 * at local `(fwd, right, zCenter)`. Because each rim vertex is projected through `projectLocalWorld3D`,
 * the wheel remains geometrically true at every straight and turning heading angle.
 */
function drawOrientedWheel3D(params: {
  ctx: CanvasRenderingContext2D;
  cx: number;
  cy: number;
  cosH: number;
  sinH: number;
  fwd: number;
  right: number;
  zCenter: number;
  radiusFwd: number;
  radiusZ: number;
  originX: number;
  originY: number;
  zoom: number;
  anchorZ: number;
  tireColor?: string;
  rimColor?: string;
  spoked?: boolean;
  spokePhase?: number;
}): void {
  const {
    ctx,
    cx,
    cy,
    cosH,
    sinH,
    fwd,
    right,
    zCenter,
    radiusFwd,
    radiusZ,
    originX,
    originY,
    zoom,
    anchorZ,
    tireColor = '#222b36',
    rimColor = '#cbd5e1',
    spoked = false,
    spokePhase = 0,
  } = params;

  const steps = 14;
  ctx.beginPath();
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const p = projectLocalWorld3D(
      cx,
      cy,
      cosH,
      sinH,
      fwd + Math.cos(a) * radiusFwd,
      right,
      zCenter + Math.sin(a) * radiusZ,
      originX,
      originY,
      zoom,
      anchorZ
    );
    if (i === 0) ctx.moveTo(p.sx, p.sy);
    else ctx.lineTo(p.sx, p.sy);
  }
  ctx.closePath();

  if (spoked) {
    // Open spoked bicycle wheel: thin rubber tire outer stroke + metallic inner rim + spokes
    ctx.strokeStyle = tireColor;
    ctx.lineWidth = Math.max(1.3, 1.9 * zoom);
    ctx.stroke();

    ctx.beginPath();
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const p = projectLocalWorld3D(
        cx,
        cy,
        cosH,
        sinH,
        fwd + Math.cos(a) * radiusFwd * 0.78,
        right,
        zCenter + Math.sin(a) * radiusZ * 0.78,
        originX,
        originY,
        zoom,
        anchorZ
      );
      if (i === 0) ctx.moveTo(p.sx, p.sy);
      else ctx.lineTo(p.sx, p.sy);
    }
    ctx.closePath();
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = Math.max(0.65, 0.85 * zoom);
    ctx.stroke();

    const hub = projectLocalWorld3D(cx, cy, cosH, sinH, fwd, right, zCenter, originX, originY, zoom, anchorZ);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.75)';
    ctx.lineWidth = Math.max(0.45, 0.6 * zoom);
    for (let s = 0; s < 4; s++) {
      const a = spokePhase + (s / 4) * Math.PI;
      const p0 = projectLocalWorld3D(
        cx,
        cy,
        cosH,
        sinH,
        fwd + Math.cos(a) * radiusFwd * 0.76,
        right,
        zCenter + Math.sin(a) * radiusZ * 0.76,
        originX,
        originY,
        zoom,
        anchorZ
      );
      const p1 = projectLocalWorld3D(
        cx,
        cy,
        cosH,
        sinH,
        fwd - Math.cos(a) * radiusFwd * 0.76,
        right,
        zCenter - Math.sin(a) * radiusZ * 0.76,
        originX,
        originY,
        zoom,
        anchorZ
      );
      ctx.beginPath();
      ctx.moveTo(p0.sx, p0.sy);
      ctx.lineTo(p1.sx, p1.sy);
      ctx.stroke();
    }
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(hub.sx, hub.sy, Math.max(0.8, 1.1 * zoom), 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // Solid rubber tire with alloy hubcap
  ctx.fillStyle = tireColor;
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = Math.max(0.65, 0.9 * zoom);
  ctx.stroke();

  // Inner alloy rim
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const p = projectLocalWorld3D(
      cx,
      cy,
      cosH,
      sinH,
      fwd + Math.cos(a) * radiusFwd * 0.48,
      right,
      zCenter + Math.sin(a) * radiusZ * 0.48,
      originX,
      originY,
      zoom,
      anchorZ
    );
    if (i === 0) ctx.moveTo(p.sx, p.sy);
    else ctx.lineTo(p.sx, p.sy);
  }
  ctx.closePath();
  ctx.fillStyle = rimColor;
  ctx.fill();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = Math.max(0.45, 0.6 * zoom);
  ctx.stroke();
}

/**
 * Helper to draw a projected 3D tube/limb segment in vehicle-local coordinates.
 */
function drawLocalSegment3D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  cosH: number,
  sinH: number,
  a: [number, number, number],
  b: [number, number, number],
  originX: number,
  originY: number,
  zoom: number,
  anchorZ: number,
  color: string,
  widthPx: number,
  outlineColor?: string
): void {
  const pa = projectLocalWorld3D(cx, cy, cosH, sinH, a[0], a[1], a[2], originX, originY, zoom, anchorZ);
  const pb = projectLocalWorld3D(cx, cy, cosH, sinH, b[0], b[1], b[2], originX, originY, zoom, anchorZ);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (outlineColor) {
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = widthPx + Math.max(1.2, 1.5 * zoom);
    ctx.beginPath();
    ctx.moveTo(pa.sx, pa.sy);
    ctx.lineTo(pb.sx, pb.sy);
    ctx.stroke();
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = widthPx;
  ctx.beginPath();
  ctx.moveTo(pa.sx, pa.sy);
  ctx.lineTo(pb.sx, pb.sy);
  ctx.stroke();
}

/**
 * Renders a complete 2-wheeled vehicle (`scooter`, `motorcycle`, or `bicycle`) with
 * camera-aware back-to-front painter's order, clearly visible tires, frame, handlebars,
 * lights, and a grounded seated rider with articulated legs, torso, arms gripping the bars,
 * and helmeted head.
 */
function drawTwoWheelerVehicle(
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
  const { halfLen, halfWid, colorA, colorB, colorAccent, archetype } = style;
  const z0 = GROUND_ELEVATION_Z;
  const outline = '#1e293b';

  // Camera views from (+X, +Y). Positive dot means +fwd (front) is closer to camera than -fwd (rear).
  const frontCloserToCam = cosH + sinH >= 0;
  // Camera-facing lateral sign: right normal is (-sinH, cosH), camDot = cosH - sinH
  const rightCamDot = cosH - sinH;
  const nearSideSign = rightCamDot >= 0 ? 1 : -1;
  const farSideSign = -nearSideSign;

  const drawScooter = () => {
    const rearWheelF = -halfLen * 0.72;
    const frontWheelF = halfLen * 0.72;
    const wheelR = 0.14;
    const wheelZ = 2.4;

    const drawRearWheel = () =>
      drawOrientedWheel3D({
        ctx,
        cx: x,
        cy: y,
        cosH,
        sinH,
        fwd: rearWheelF,
        right: 0,
        zCenter: z0 + wheelZ,
        radiusFwd: wheelR,
        radiusZ: wheelZ,
        originX,
        originY,
        zoom,
        anchorZ,
      });

    const drawFrontWheel = () =>
      drawOrientedWheel3D({
        ctx,
        cx: x,
        cy: y,
        cosH,
        sinH,
        fwd: frontWheelF,
        right: 0,
        zCenter: z0 + wheelZ,
        radiusFwd: wheelR,
        radiusZ: wheelZ,
        originX,
        originY,
        zoom,
        anchorZ,
      });

    const drawChassis = () => {
      // Step-through lower floorboard (stays low between wheels so both wheels remain clearly visible!)
      drawOrientedWorldBox3D({
        ctx,
        cx: x,
        cy: y,
        headingRad,
        fwdMin: -halfLen * 0.25,
        fwdMax: halfLen * 0.45,
        halfWid: halfWid * 0.72,
        zBot: z0 + 1.8,
        zTop: z0 + 2.9,
        originX,
        originY,
        zoom,
        anchorZ,
        topColor: '#334155',
        litSideColor: colorA,
        shadedSideColor: colorB,
        strokeColor: outline,
      });

      // Rear sculpted body fairing + dark saddle cushion
      drawOrientedWorldBox3D({
        ctx,
        cx: x,
        cy: y,
        headingRad,
        fwdMin: -halfLen * 0.86,
        fwdMax: -halfLen * 0.04,
        halfWid: halfWid * 0.74,
        zBot: z0 + 2.9,
        zTop: z0 + 5.7,
        originX,
        originY,
        zoom,
        anchorZ,
        topColor: '#334155', // dark leather saddle seat
        litSideColor: colorA,
        shadedSideColor: colorB,
        rearColor: colorB,
        strokeColor: outline,
        onFaceDrawn: (faceKind, quad) => {
          if (faceKind === 'rear') {
            fillFaceSubQuad(
              ctx,
              quad,
              0.28,
              0.72,
              0.22,
              0.56,
              braking ? '#ef4444' : '#b91c1c',
              outline,
              0.5 * zoom
            );
          }
        },
      });

      // Upright front leg-shield cowl + front fender
      drawOrientedWorldBox3D({
        ctx,
        cx: x,
        cy: y,
        headingRad,
        fwdMin: halfLen * 0.40,
        fwdMax: halfLen * 0.76,
        halfWid: halfWid * 0.64,
        zBot: z0 + 2.7,
        zTop: z0 + 7.2,
        originX,
        originY,
        zoom,
        anchorZ,
        topColor: colorA,
        litSideColor: colorA,
        shadedSideColor: colorB,
        frontColor: colorA,
        strokeColor: outline,
        onFaceDrawn: (faceKind, quad) => {
          if (faceKind === 'front') {
            fillFaceSubQuad(ctx, quad, 0.25, 0.75, 0.14, 0.44, '#fef08a', '#475569', 0.55 * zoom);
            fillFaceSubQuad(ctx, quad, 0.34, 0.66, 0.54, 0.76, '#e2e8f0');
          }
        },
      });
    };

    const drawHandlebars = () => {
      // Steering column & handlebars with grips
      drawLocalSegment3D(
        ctx,
        x,
        y,
        cosH,
        sinH,
        [halfLen * 0.56, 0, z0 + 6.8],
        [halfLen * 0.50, 0, z0 + 8.5],
        originX,
        originY,
        zoom,
        anchorZ,
        '#cbd5e1',
        Math.max(1.4, 2.0 * zoom),
        outline
      );
      drawLocalSegment3D(
        ctx,
        x,
        y,
        cosH,
        sinH,
        [halfLen * 0.48, -halfWid * 1.15, z0 + 8.5],
        [halfLen * 0.48, halfWid * 1.15, z0 + 8.5],
        originX,
        originY,
        zoom,
        anchorZ,
        '#334155',
        Math.max(1.5, 2.1 * zoom),
        outline
      );
      // Warm headlamp on cowl crown
      const headPt = projectLocalWorld3D(
        x,
        y,
        cosH,
        sinH,
        halfLen * 0.64,
        0,
        z0 + 8.2,
        originX,
        originY,
        zoom,
        anchorZ
      );
      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = outline;
      ctx.lineWidth = Math.max(0.6, 0.8 * zoom);
      ctx.beginPath();
      ctx.arc(headPt.sx, headPt.sy, Math.max(1.3, 1.9 * zoom), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    };

    const drawScooterRider = () => {
      const jacket = '#475569';
      const pants = '#2c3a4b';
      const hipF = -halfLen * 0.36;
      const shoulderF = -halfLen * 0.16;
      const gripF = halfLen * 0.46;

      // Far leg (hip -> knee -> boot resting on floorboard)
      drawLocalSegment3D(
        ctx,
        x,
        y,
        cosH,
        sinH,
        [hipF, farSideSign * 0.08, z0 + 6.0],
        [halfLen * 0.18, farSideSign * 0.11, z0 + 5.1],
        originX,
        originY,
        zoom,
        anchorZ,
        pants,
        Math.max(2.0, 2.7 * zoom),
        outline
      );
      drawLocalSegment3D(
        ctx,
        x,
        y,
        cosH,
        sinH,
        [halfLen * 0.18, farSideSign * 0.11, z0 + 5.1],
        [halfLen * 0.24, farSideSign * 0.10, z0 + 3.0],
        originX,
        originY,
        zoom,
        anchorZ,
        pants,
        Math.max(1.8, 2.4 * zoom),
        outline
      );

      // Far arm gripping handlebar
      drawLocalSegment3D(
        ctx,
        x,
        y,
        cosH,
        sinH,
        [shoulderF, farSideSign * 0.11, z0 + 10.2],
        [gripF, farSideSign * halfWid * 1.05, z0 + 8.5],
        originX,
        originY,
        zoom,
        anchorZ,
        jacket,
        Math.max(1.6, 2.2 * zoom),
        outline
      );

      // Seated torso leaning slightly forward from saddle to shoulders
      drawLocalSegment3D(
        ctx,
        x,
        y,
        cosH,
        sinH,
        [hipF, 0, z0 + 6.1],
        [shoulderF, 0, z0 + 10.6],
        originX,
        originY,
        zoom,
        anchorZ,
        jacket,
        Math.max(4.4, 6.0 * zoom),
        outline
      );

      // Near leg resting solidly on floorboard
      drawLocalSegment3D(
        ctx,
        x,
        y,
        cosH,
        sinH,
        [hipF, nearSideSign * 0.08, z0 + 6.0],
        [halfLen * 0.18, nearSideSign * 0.11, z0 + 5.1],
        originX,
        originY,
        zoom,
        anchorZ,
        pants,
        Math.max(2.0, 2.7 * zoom),
        outline
      );
      drawLocalSegment3D(
        ctx,
        x,
        y,
        cosH,
        sinH,
        [halfLen * 0.18, nearSideSign * 0.11, z0 + 5.1],
        [halfLen * 0.24, nearSideSign * 0.10, z0 + 3.0],
        originX,
        originY,
        zoom,
        anchorZ,
        '#1e293b',
        Math.max(1.8, 2.4 * zoom),
        outline
      );

      // Near arm reaching forward to grip handlebar
      drawLocalSegment3D(
        ctx,
        x,
        y,
        cosH,
        sinH,
        [shoulderF, nearSideSign * 0.11, z0 + 10.2],
        [gripF, nearSideSign * halfWid * 1.05, z0 + 8.5],
        originX,
        originY,
        zoom,
        anchorZ,
        jacket,
        Math.max(1.7, 2.3 * zoom),
        outline
      );

      // Helmeted head with directional visor
      const headPt = projectLocalWorld3D(
        x,
        y,
        cosH,
        sinH,
        shoulderF + 0.03,
        0,
        z0 + 13.0,
        originX,
        originY,
        zoom,
        anchorZ
      );
      const visorPt = projectLocalWorld3D(
        x,
        y,
        cosH,
        sinH,
        shoulderF + 0.11,
        0,
        z0 + 12.8,
        originX,
        originY,
        zoom,
        anchorZ
      );
      ctx.fillStyle = colorAccent;
      ctx.strokeStyle = outline;
      ctx.lineWidth = Math.max(0.75, 1.0 * zoom);
      ctx.beginPath();
      ctx.arc(headPt.sx, headPt.sy, 3.3 * zoom, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Tinted helmet visor oriented toward travel direction
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(visorPt.sx, visorPt.sy, 1.65 * zoom, 0, Math.PI * 2);
      ctx.fill();
    };

    if (frontCloserToCam) {
      drawRearWheel();
      drawChassis();
      drawScooterRider();
      drawFrontWheel();
      drawHandlebars();
    } else {
      drawFrontWheel();
      drawHandlebars();
      drawChassis();
      drawScooterRider();
      drawRearWheel();
    }
  };

  const drawMotorcycle = () => {
    const rearWheelF = -halfLen * 0.72;
    const frontWheelF = halfLen * 0.74;
    const wheelR = 0.17;
    const wheelZ = 3.0;

    const drawRearWheel = () =>
      drawOrientedWheel3D({
        ctx,
        cx: x,
        cy: y,
        cosH,
        sinH,
        fwd: rearWheelF,
        right: 0,
        zCenter: z0 + wheelZ,
        radiusFwd: wheelR,
        radiusZ: wheelZ,
        originX,
        originY,
        zoom,
        anchorZ,
        rimColor: '#94a3b8',
      });

    const drawFrontWheel = () =>
      drawOrientedWheel3D({
        ctx,
        cx: x,
        cy: y,
        cosH,
        sinH,
        fwd: frontWheelF,
        right: 0,
        zCenter: z0 + wheelZ,
        radiusFwd: wheelR,
        radiusZ: wheelZ,
        originX,
        originY,
        zoom,
        anchorZ,
        rimColor: '#94a3b8',
      });

    const drawBody = () => {
      // Exposed dark engine block & metallic exhaust pipe
      drawOrientedWorldBox3D({
        ctx,
        cx: x,
        cy: y,
        headingRad,
        fwdMin: -halfLen * 0.28,
        fwdMax: halfLen * 0.34,
        halfWid: halfWid * 0.56,
        zBot: z0 + 2.2,
        zTop: z0 + 5.2,
        originX,
        originY,
        zoom,
        anchorZ,
        topColor: '#334155',
        litSideColor: '#475569',
        shadedSideColor: '#1e293b',
        strokeColor: outline,
      });
      // Chrome exhaust pipe
      drawLocalSegment3D(
        ctx,
        x,
        y,
        cosH,
        sinH,
        [-halfLen * 0.12, nearSideSign * 0.12, z0 + 2.6],
        [-halfLen * 0.72, nearSideSign * 0.13, z0 + 3.4],
        originX,
        originY,
        zoom,
        anchorZ,
        '#cbd5e1',
        Math.max(1.3, 1.8 * zoom),
        outline
      );
      // Sculpted colored fuel tank
      drawOrientedWorldBox3D({
        ctx,
        cx: x,
        cy: y,
        headingRad,
        fwdMin: halfLen * 0.02,
        fwdMax: halfLen * 0.44,
        halfWid: halfWid * 0.64,
        zBot: z0 + 5.2,
        zTop: z0 + 7.8,
        originX,
        originY,
        zoom,
        anchorZ,
        topColor: colorA,
        litSideColor: colorA,
        shadedSideColor: colorB,
        strokeColor: outline,
      });
      // Stepped sport saddle + tail cowl with brake light
      drawOrientedWorldBox3D({
        ctx,
        cx: x,
        cy: y,
        headingRad,
        fwdMin: -halfLen * 0.78,
        fwdMax: halfLen * 0.04,
        halfWid: halfWid * 0.54,
        zBot: z0 + 4.8,
        zTop: z0 + 6.4,
        originX,
        originY,
        zoom,
        anchorZ,
        topColor: '#1f2937',
        litSideColor: colorA,
        shadedSideColor: colorB,
        rearColor: braking ? '#ef4444' : '#991b1b',
        strokeColor: outline,
      });
    };

    const drawForkAndBars = () => {
      // Telescopic front fork tubes
      drawLocalSegment3D(
        ctx,
        x,
        y,
        cosH,
        sinH,
        [frontWheelF, 0, z0 + wheelZ],
        [halfLen * 0.44, 0, z0 + 8.6],
        originX,
        originY,
        zoom,
        anchorZ,
        '#94a3b8',
        Math.max(1.6, 2.2 * zoom),
        outline
      );
      // Wide roadster handlebars
      drawLocalSegment3D(
        ctx,
        x,
        y,
        cosH,
        sinH,
        [halfLen * 0.40, -halfWid * 1.25, z0 + 8.6],
        [halfLen * 0.40, halfWid * 1.25, z0 + 8.6],
        originX,
        originY,
        zoom,
        anchorZ,
        '#1e293b',
        Math.max(1.5, 2.1 * zoom),
        outline
      );
      // Round headlamp
      const lamp = projectLocalWorld3D(
        x,
        y,
        cosH,
        sinH,
        halfLen * 0.62,
        0,
        z0 + 7.5,
        originX,
        originY,
        zoom,
        anchorZ
      );
      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = outline;
      ctx.lineWidth = Math.max(0.65, 0.85 * zoom);
      ctx.beginPath();
      ctx.arc(lamp.sx, lamp.sy, Math.max(1.5, 2.1 * zoom), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    };

    const drawMotoRider = () => {
      const jacket = '#2c3645';
      const pants = '#1e293b';
      const hipF = -halfLen * 0.30;
      const shoulderF = halfLen * 0.04;
      const gripF = halfLen * 0.38;

      // Far leg tucked onto mid footpeg
      drawLocalSegment3D(
        ctx,
        x,
        y,
        cosH,
        sinH,
        [hipF, farSideSign * 0.09, z0 + 6.4],
        [halfLen * 0.04, farSideSign * 0.13, z0 + 5.2],
        originX,
        originY,
        zoom,
        anchorZ,
        pants,
        Math.max(2.0, 2.7 * zoom),
        outline
      );
      drawLocalSegment3D(
        ctx,
        x,
        y,
        cosH,
        sinH,
        [halfLen * 0.04, farSideSign * 0.13, z0 + 5.2],
        [-halfLen * 0.14, farSideSign * 0.12, z0 + 3.0],
        originX,
        originY,
        zoom,
        anchorZ,
        pants,
        Math.max(1.8, 2.4 * zoom),
        outline
      );

      // Far arm
      drawLocalSegment3D(
        ctx,
        x,
        y,
        cosH,
        sinH,
        [shoulderF, farSideSign * 0.12, z0 + 10.6],
        [gripF, farSideSign * halfWid * 1.15, z0 + 8.6],
        originX,
        originY,
        zoom,
        anchorZ,
        jacket,
        Math.max(1.7, 2.3 * zoom),
        outline
      );

      // Sport-leaning torso
      drawLocalSegment3D(
        ctx,
        x,
        y,
        cosH,
        sinH,
        [hipF, 0, z0 + 6.5],
        [shoulderF, 0, z0 + 10.8],
        originX,
        originY,
        zoom,
        anchorZ,
        jacket,
        Math.max(4.6, 6.3 * zoom),
        outline
      );

      // Near leg
      drawLocalSegment3D(
        ctx,
        x,
        y,
        cosH,
        sinH,
        [hipF, nearSideSign * 0.09, z0 + 6.4],
        [halfLen * 0.04, nearSideSign * 0.13, z0 + 5.2],
        originX,
        originY,
        zoom,
        anchorZ,
        pants,
        Math.max(2.0, 2.7 * zoom),
        outline
      );
      drawLocalSegment3D(
        ctx,
        x,
        y,
        cosH,
        sinH,
        [halfLen * 0.04, nearSideSign * 0.13, z0 + 5.2],
        [-halfLen * 0.14, nearSideSign * 0.12, z0 + 3.0],
        originX,
        originY,
        zoom,
        anchorZ,
        '#111827',
        Math.max(1.8, 2.4 * zoom),
        outline
      );

      // Near arm
      drawLocalSegment3D(
        ctx,
        x,
        y,
        cosH,
        sinH,
        [shoulderF, nearSideSign * 0.12, z0 + 10.6],
        [gripF, nearSideSign * halfWid * 1.15, z0 + 8.6],
        originX,
        originY,
        zoom,
        anchorZ,
        jacket,
        Math.max(1.8, 2.4 * zoom),
        outline
      );

      // Full-face motorcycle helmet
      const headPt = projectLocalWorld3D(
        x,
        y,
        cosH,
        sinH,
        shoulderF + 0.06,
        0,
        z0 + 13.2,
        originX,
        originY,
        zoom,
        anchorZ
      );
      const visorPt = projectLocalWorld3D(
        x,
        y,
        cosH,
        sinH,
        shoulderF + 0.14,
        0,
        z0 + 13.0,
        originX,
        originY,
        zoom,
        anchorZ
      );
      ctx.fillStyle = colorAccent;
      ctx.strokeStyle = outline;
      ctx.lineWidth = Math.max(0.75, 1.0 * zoom);
      ctx.beginPath();
      ctx.arc(headPt.sx, headPt.sy, 3.4 * zoom, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(visorPt.sx, visorPt.sy, 1.75 * zoom, 0, Math.PI * 2);
      ctx.fill();
    };

    if (frontCloserToCam) {
      drawRearWheel();
      drawBody();
      drawMotoRider();
      drawFrontWheel();
      drawForkAndBars();
    } else {
      drawFrontWheel();
      drawForkAndBars();
      drawBody();
      drawMotoRider();
      drawRearWheel();
    }
  };

  const drawBicycle = () => {
    const rearWheelF = -halfLen * 0.72;
    const frontWheelF = halfLen * 0.74;
    const wheelR = 0.17;
    const wheelZ = 3.0;
    const pedalPhase = (x + y) * 5.8;

    const drawRearWheel = () =>
      drawOrientedWheel3D({
        ctx,
        cx: x,
        cy: y,
        cosH,
        sinH,
        fwd: rearWheelF,
        right: 0,
        zCenter: z0 + wheelZ,
        radiusFwd: wheelR,
        radiusZ: wheelZ,
        originX,
        originY,
        zoom,
        anchorZ,
        spoked: true,
        spokePhase: pedalPhase,
      });

    const drawFrontWheel = () =>
      drawOrientedWheel3D({
        ctx,
        cx: x,
        cy: y,
        cosH,
        sinH,
        fwd: frontWheelF,
        right: 0,
        zCenter: z0 + wheelZ,
        radiusFwd: wheelR,
        radiusZ: wheelZ,
        originX,
        originY,
        zoom,
        anchorZ,
        spoked: true,
        spokePhase: pedalPhase,
      });

    const drawFrame = () => {
      const bb: [number, number, number] = [-halfLen * 0.05, 0, z0 + 2.9];
      const seatTop: [number, number, number] = [-halfLen * 0.24, 0, z0 + 7.4];
      const headTop: [number, number, number] = [halfLen * 0.42, 0, z0 + 7.5];
      const rearAxle: [number, number, number] = [rearWheelF, 0, z0 + wheelZ];
      const frontAxle: [number, number, number] = [frontWheelF, 0, z0 + wheelZ];
      const tubeW = Math.max(1.2, 1.65 * zoom);

      // Diamond bicycle frame tubes
      drawLocalSegment3D(ctx, x, y, cosH, sinH, rearAxle, bb, originX, originY, zoom, anchorZ, colorB, tubeW);
      drawLocalSegment3D(ctx, x, y, cosH, sinH, rearAxle, seatTop, originX, originY, zoom, anchorZ, colorA, tubeW);
      drawLocalSegment3D(ctx, x, y, cosH, sinH, bb, seatTop, originX, originY, zoom, anchorZ, colorA, tubeW);
      drawLocalSegment3D(ctx, x, y, cosH, sinH, bb, headTop, originX, originY, zoom, anchorZ, colorA, tubeW);
      drawLocalSegment3D(ctx, x, y, cosH, sinH, seatTop, headTop, originX, originY, zoom, anchorZ, colorA, tubeW);
      // Front fork + handlebars
      drawLocalSegment3D(ctx, x, y, cosH, sinH, frontAxle, headTop, originX, originY, zoom, anchorZ, colorB, tubeW);
      drawLocalSegment3D(
        ctx,
        x,
        y,
        cosH,
        sinH,
        [halfLen * 0.42, 0, z0 + 7.5],
        [halfLen * 0.36, 0, z0 + 8.9],
        originX,
        originY,
        zoom,
        anchorZ,
        '#cbd5e1',
        tubeW
      );
      drawLocalSegment3D(
        ctx,
        x,
        y,
        cosH,
        sinH,
        [halfLen * 0.34, -halfWid * 1.15, z0 + 8.9],
        [halfLen * 0.34, halfWid * 1.15, z0 + 8.9],
        originX,
        originY,
        zoom,
        anchorZ,
        '#334155',
        Math.max(1.3, 1.8 * zoom)
      );
      // Compact dark saddle
      drawLocalSegment3D(
        ctx,
        x,
        y,
        cosH,
        sinH,
        [-halfLen * 0.36, 0, z0 + 7.8],
        [-halfLen * 0.12, 0, z0 + 7.8],
        originX,
        originY,
        zoom,
        anchorZ,
        '#1e293b',
        Math.max(1.8, 2.4 * zoom)
      );
    };

    const drawCyclist = () => {
      const jacket = colorAccent;
      const pants = '#334155';
      const hipF = -halfLen * 0.24;
      const shoulderF = halfLen * 0.04;
      const gripF = halfLen * 0.34;
      const crankR = 0.08;
      const crankZ = 1.05;
      const farPedalF = -halfLen * 0.05 + Math.cos(pedalPhase + Math.PI) * crankR;
      const farPedalZ = z0 + 2.9 + Math.sin(pedalPhase + Math.PI) * crankZ;
      const nearPedalF = -halfLen * 0.05 + Math.cos(pedalPhase) * crankR;
      const nearPedalZ = z0 + 2.9 + Math.sin(pedalPhase) * crankZ;

      // Far pedaling leg
      drawLocalSegment3D(
        ctx,
        x,
        y,
        cosH,
        sinH,
        [hipF, farSideSign * 0.06, z0 + 7.9],
        [farPedalF, farSideSign * 0.07, farPedalZ],
        originX,
        originY,
        zoom,
        anchorZ,
        pants,
        Math.max(1.8, 2.4 * zoom),
        outline
      );

      // Far arm
      drawLocalSegment3D(
        ctx,
        x,
        y,
        cosH,
        sinH,
        [shoulderF, farSideSign * 0.09, z0 + 11.4],
        [gripF, farSideSign * halfWid * 1.05, z0 + 8.9],
        originX,
        originY,
        zoom,
        anchorZ,
        jacket,
        Math.max(1.5, 2.0 * zoom),
        outline
      );

      // Upright-leaning cyclist torso
      drawLocalSegment3D(
        ctx,
        x,
        y,
        cosH,
        sinH,
        [hipF, 0, z0 + 8.0],
        [shoulderF, 0, z0 + 11.6],
        originX,
        originY,
        zoom,
        anchorZ,
        jacket,
        Math.max(3.8, 5.1 * zoom),
        outline
      );

      // Near pedaling leg
      drawLocalSegment3D(
        ctx,
        x,
        y,
        cosH,
        sinH,
        [hipF, nearSideSign * 0.06, z0 + 7.9],
        [nearPedalF, nearSideSign * 0.07, nearPedalZ],
        originX,
        originY,
        zoom,
        anchorZ,
        pants,
        Math.max(1.8, 2.4 * zoom),
        outline
      );

      // Near arm
      drawLocalSegment3D(
        ctx,
        x,
        y,
        cosH,
        sinH,
        [shoulderF, nearSideSign * 0.09, z0 + 11.4],
        [gripF, nearSideSign * halfWid * 1.05, z0 + 8.9],
        originX,
        originY,
        zoom,
        anchorZ,
        jacket,
        Math.max(1.5, 2.0 * zoom),
        outline
      );

      // Head + commuter bike helmet
      const headPt = projectLocalWorld3D(
        x,
        y,
        cosH,
        sinH,
        shoulderF + 0.05,
        0,
        z0 + 13.8,
        originX,
        originY,
        zoom,
        anchorZ
      );
      ctx.fillStyle = '#e7bd99';
      ctx.strokeStyle = outline;
      ctx.lineWidth = Math.max(0.7, 0.9 * zoom);
      ctx.beginPath();
      ctx.arc(headPt.sx, headPt.sy, 2.8 * zoom, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Helmet shell cap
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(headPt.sx, headPt.sy - 0.6 * zoom, 3.0 * zoom, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };

    if (frontCloserToCam) {
      drawRearWheel();
      drawFrame();
      drawCyclist();
      drawFrontWheel();
    } else {
      drawFrontWheel();
      drawFrame();
      drawCyclist();
      drawRearWheel();
    }
  };

  ctx.save();
  if (archetype === 'scooter') drawScooter();
  else if (archetype === 'motorcycle') drawMotorcycle();
  else drawBicycle();
  ctx.restore();
}

/**
 * Renders an animated, grounded 2.5D isometric vehicle (`compact_car`, `compact_hatch`,
 * `sedan`, `small_suv`, `delivery_van`, `scooter`, `motorcycle`, or `bicycle`) aligned
 * mathematically to its exact road lane & smooth turning heading at Z = 0.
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
  const isTwoWheeler = archetype === 'scooter' || archetype === 'motorcycle' || archetype === 'bicycle';

  // 1. Grounded Contact Shadow directly on road asphalt (Z = 0)
  const shPadF = isTwoWheeler ? 0.05 : 0.08;
  const shPadW = isTwoWheeler ? 0.06 : 0.07;
  const shCorners: WorldPt2[] = [
    { x: halfLen + shPadF, y: -(halfWid + shPadW) },
    { x: halfLen + shPadF, y: halfWid + shPadW },
    { x: -(halfLen + shPadF), y: halfWid + shPadW },
    { x: -(halfLen + shPadF), y: -(halfWid + shPadW) },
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
  ctx.fillStyle = isTwoWheeler ? 'rgba(15, 23, 42, 0.24)' : 'rgba(15, 23, 42, 0.28)';
  ctx.fill();

  // 2. Specialized Two-Wheeler Rendering (Scooter, Motorcycle, Bicycle + Seated Riders)
  if (isTwoWheeler) {
    drawTwoWheelerVehicle(ctx, v, originX, originY, zoom, anchorZ);
    return;
  }

  // 3. Four-wheeled vehicles (Compact Car, Compact Hatch, Sedan, Mini-SUV, Delivery Van)
  const skirtBotZ = GROUND_ELEVATION_Z + 1.4;
  const bodyBotZ = GROUND_ELEVATION_Z + 2.3;
  const bodyTopZ = bodyBotZ + bodyHeightZ;
  const wheelRadiusFwd = archetype === 'delivery_van' || archetype === 'small_suv' ? 0.16 : 0.145;
  const wheelRadiusZ = archetype === 'delivery_van' || archetype === 'small_suv' ? 2.6 : 2.35;
  const frontWheelFwd = halfLen * 0.62;
  const rearWheelFwd = -halfLen * 0.62;

  // Lower dark bumper / rocker chassis skirt for authentic road clearance
  drawOrientedWorldBox3D({
    ctx,
    cx: x,
    cy: y,
    headingRad,
    fwdMin: -halfLen * 1.01,
    fwdMax: halfLen * 1.01,
    halfWid: halfWid * 0.96,
    zBot: skirtBotZ,
    zTop: bodyBotZ + 0.3,
    originX,
    originY,
    zoom,
    anchorZ,
    topColor: '#2d3748',
    litSideColor: '#374151',
    shadedSideColor: '#1f2937',
    frontColor: '#2d3748',
    rearColor: '#1f2937',
    strokeColor: '#111827',
  });

  // Main Lower Body Prism with crisp headlights, grille, taillights, van stripes & recessed arches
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
        // Warm headlights + radiator grille + lower bumper accent
        fillFaceSubQuad(ctx, quad, 0.07, 0.29, 0.28, 0.66, '#fef3c7', '#475569', 0.65 * zoom);
        fillFaceSubQuad(ctx, quad, 0.71, 0.93, 0.28, 0.66, '#fef3c7', '#475569', 0.65 * zoom);
        fillFaceSubQuad(ctx, quad, 0.34, 0.66, 0.40, 0.72, '#334155', '#1e293b', 0.45 * zoom);
      } else if (faceKind === 'rear') {
        // Red taillights that brighten vividly when braking or yielding at crosswalks!
        const tailColor = braking ? '#ef4444' : '#b94a48';
        fillFaceSubQuad(ctx, quad, 0.07, 0.29, 0.26, 0.62, tailColor, '#334155', 0.65 * zoom);
        fillFaceSubQuad(ctx, quad, 0.71, 0.93, 0.26, 0.62, tailColor, '#334155', 0.65 * zoom);
        // Subtle license plate
        fillFaceSubQuad(ctx, quad, 0.39, 0.61, 0.54, 0.82, '#f1f5f9', '#64748b', 0.45 * zoom);
        if (archetype === 'delivery_van') {
          fillFaceSubQuad(ctx, quad, 0.02, 0.98, 0.08, 0.26, colorAccent);
        }
      } else {
        // Side face: body crease or delivery van stripe + recessed wheel well arches
        if (archetype === 'delivery_van') {
          fillFaceSubQuad(ctx, quad, 0.02, 0.98, 0.22, 0.48, colorAccent);
        } else {
          // Subtle side beltline highlight for sculpted dimension
          fillFaceSubQuad(ctx, quad, 0.04, 0.96, 0.14, 0.24, 'rgba(255,255,255,0.18)');
        }
        // Dark wheel well recesses
        fillFaceSubQuad(ctx, quad, 0.11, 0.31, 0.56, 1.0, '#1e293b');
        fillFaceSubQuad(ctx, quad, 0.69, 0.89, 0.56, 1.0, '#1e293b');
      }
    },
  });

  // Draw mathematically projected 3D rubber tires on the camera-facing side of the vehicle
  const rightFaceVisible = -sinH + cosH > 0.001;
  const leftFaceVisible = sinH - cosH > 0.001;
  const wheelSideOffset = halfWid + 0.015;
  if (rightFaceVisible) {
    drawOrientedWheel3D({
      ctx,
      cx: x,
      cy: y,
      cosH,
      sinH,
      fwd: rearWheelFwd,
      right: wheelSideOffset,
      zCenter: GROUND_ELEVATION_Z + wheelRadiusZ,
      radiusFwd: wheelRadiusFwd,
      radiusZ: wheelRadiusZ,
      originX,
      originY,
      zoom,
      anchorZ,
    });
    drawOrientedWheel3D({
      ctx,
      cx: x,
      cy: y,
      cosH,
      sinH,
      fwd: frontWheelFwd,
      right: wheelSideOffset,
      zCenter: GROUND_ELEVATION_Z + wheelRadiusZ,
      radiusFwd: wheelRadiusFwd,
      radiusZ: wheelRadiusZ,
      originX,
      originY,
      zoom,
      anchorZ,
    });
  }
  if (leftFaceVisible) {
    drawOrientedWheel3D({
      ctx,
      cx: x,
      cy: y,
      cosH,
      sinH,
      fwd: rearWheelFwd,
      right: -wheelSideOffset,
      zCenter: GROUND_ELEVATION_Z + wheelRadiusZ,
      radiusFwd: wheelRadiusFwd,
      radiusZ: wheelRadiusZ,
      originX,
      originY,
      zoom,
      anchorZ,
    });
    drawOrientedWheel3D({
      ctx,
      cx: x,
      cy: y,
      cosH,
      sinH,
      fwd: frontWheelFwd,
      right: -wheelSideOffset,
      zCenter: GROUND_ELEVATION_Z + wheelRadiusZ,
      radiusFwd: wheelRadiusFwd,
      radiusZ: wheelRadiusZ,
      originX,
      originY,
      zoom,
      anchorZ,
    });
  }

  // Upper Cabin / Greenhouse Prism tailored cleanly per archetype!
  let cabFwdMin = -halfLen * 0.60;
  let cabFwdMax = halfLen * 0.42;
  let cabHalfWid = halfWid * 0.84;

  if (archetype === 'compact_car') {
    cabFwdMin = -halfLen * 0.74;
    cabFwdMax = halfLen * 0.36;
    cabHalfWid = halfWid * 0.85;
  } else if (archetype === 'compact_hatch') {
    cabFwdMin = -halfLen * 0.84;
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

  const roofTopZ = bodyTopZ + cabinHeightZ;
  const roofColor =
    archetype === 'delivery_van'
      ? '#f8f4eb'
      : archetype === 'compact_car'
      ? colorAccent
      : colorA;

  drawOrientedWorldBox3D({
    ctx,
    cx: x,
    cy: y,
    headingRad,
    fwdMin: cabFwdMin,
    fwdMax: cabFwdMax,
    halfWid: cabHalfWid,
    zBot: bodyTopZ,
    zTop: roofTopZ,
    originX,
    originY,
    zoom,
    anchorZ,
    topColor: roofColor,
    litSideColor: colorA,
    shadedSideColor: colorB,
    frontColor: '#b7d4e3', // Sunlit windshield glass
    rearColor: archetype === 'delivery_van' ? '#e5dfd2' : '#89aec2',
    onFaceDrawn: (faceKind, quad) => {
      if (faceKind === 'front') {
        // Crisp glass windshield + reflection slash
        fillFaceSubQuad(ctx, quad, 0.09, 0.91, 0.14, 0.84, '#cde5f0', '#334155', 0.6 * zoom);
        fillFaceSubQuad(ctx, quad, 0.18, 0.38, 0.22, 0.72, 'rgba(255,255,255,0.48)');
      } else if (faceKind === 'rear') {
        if (archetype === 'delivery_van') {
          // Double rear cargo door seam & handles
          fillFaceSubQuad(ctx, quad, 0.47, 0.53, 0.06, 0.94, '#94a3b8');
          fillFaceSubQuad(ctx, quad, 0.36, 0.43, 0.48, 0.64, '#475569');
          fillFaceSubQuad(ctx, quad, 0.57, 0.64, 0.48, 0.64, '#475569');
        } else {
          fillFaceSubQuad(ctx, quad, 0.12, 0.88, 0.18, 0.80, '#8eb1c4', '#334155', 0.55 * zoom);
        }
      } else {
        if (archetype === 'delivery_van') {
          // Forward cab door window + solid cargo wall
          const isRightFace = faceKind === 'right';
          const u0 = isRightFace ? 0.08 : 0.66;
          const u1 = isRightFace ? 0.34 : 0.92;
          fillFaceSubQuad(ctx, quad, u0, u1, 0.16, 0.78, '#b5d2e0', '#334155', 0.6 * zoom);
        } else if (archetype === 'small_suv') {
          // Three-bay SUV side glass (front door, rear door, cargo quarter window)
          fillFaceSubQuad(ctx, quad, 0.08, 0.36, 0.16, 0.78, '#a7c6d6', '#334155', 0.55 * zoom);
          fillFaceSubQuad(ctx, quad, 0.42, 0.68, 0.16, 0.78, '#95b7c9', '#334155', 0.55 * zoom);
          fillFaceSubQuad(ctx, quad, 0.74, 0.92, 0.18, 0.76, '#87abbf', '#334155', 0.55 * zoom);
        } else {
          // Front + rear cabin windows divided cleanly by B-pillar
          fillFaceSubQuad(ctx, quad, 0.11, 0.46, 0.16, 0.80, '#a7c6d6', '#334155', 0.55 * zoom);
          fillFaceSubQuad(ctx, quad, 0.54, 0.89, 0.16, 0.80, '#95b7c9', '#334155', 0.55 * zoom);
        }
      }
    },
  });

  // Subtle roof rails on mini-SUV for unmistakable silhouette variety
  if (archetype === 'small_suv') {
    for (const side of [-cabHalfWid * 0.72, cabHalfWid * 0.72]) {
      drawLocalSegment3D(
        ctx,
        x,
        y,
        cosH,
        sinH,
        [cabFwdMin * 0.82, side, roofTopZ + 0.8],
        [cabFwdMax * 0.78, side, roofTopZ + 0.8],
        originX,
        originY,
        zoom,
        anchorZ,
        '#334155',
        Math.max(0.9, 1.3 * zoom)
      );
    }
  }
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
