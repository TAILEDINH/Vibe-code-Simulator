import { ISO_TILE_H, ISO_TILE_W, IsoCamera, gridToScreen, screenToGridFloat } from './isoMath';

export interface SmoothCameraTarget {
  panX: number;
  panY: number;
  zoom: number;
  /** World grid coordinate pinned beneath the active zoom pointer during interpolation. */
  anchorGX: number | null;
  anchorGY: number | null;
  pointerX: number;
  pointerY: number;
  /** Continuous log-zoom velocity (ln(zoom)/sec) for Cities: Skylines-style momentum. */
  zoomVelocity?: number;
  /** Optional Zoom-to-Cursor mode (default true). False zooms smoothly around viewport center. */
  zoomToCursor?: boolean;
}

/**
 * Computes the screen-space origin (0, 0) for an isometric canvas centered on (centerGX, centerGY).
 */
export function computeIsoOrigin(
  widthPx: number,
  heightPx: number,
  centerGX: number,
  centerGY: number,
  cam: IsoCamera,
  yBiasPx = 0
): { originX: number; originY: number } {
  const halfW = ISO_TILE_W * 0.5 * cam.zoom;
  const halfH = ISO_TILE_H * 0.5 * cam.zoom;
  return {
    originX: widthPx * 0.5 - (centerGX - centerGY) * halfW + cam.panX,
    originY: heightPx * 0.5 - (centerGX + centerGY) * halfH + yBiasPx + cam.panY,
  };
}

/**
 * Computes the top-left grid anchor (x, y) so a w x h object footprint is centered
 * under continuous isometric cursor coordinates (gxFloat, gyFloat).
 * For 1x1 objects, Math.round(g - 0.5) matches Math.floor(g) cleanly at tile centers.
 */
export function computePlacementAnchorForCursor(
  gxFloat: number,
  gyFloat: number,
  widthTiles: number,
  heightTiles: number
): { x: number; y: number } {
  const w = Math.max(1, widthTiles);
  const h = Math.max(1, heightTiles);
  if (w === 1 && h === 1) {
    return {
      x: Math.floor(gxFloat),
      y: Math.floor(gyFloat),
    };
  }
  return {
    x: Math.round(gxFloat - w * 0.5),
    y: Math.round(gyFloat - h * 0.5),
  };
}

/**
 * Normalizes WheelEvent deltaY across pixel (0), line (1), and page (2) deltaMode values
 * so mouse wheels and precision trackpads zoom smoothly and predictably.
 */
export function normalizeWheelDelta(deltaY: number, deltaMode: number): number {
  let px = deltaY;
  if (deltaMode === 1) {
    px *= 32;
  } else if (deltaMode === 2) {
    px *= 320;
  }
  return Math.max(-220, Math.min(220, px));
}

/**
 * Computes the pan offset needed so world coordinate (anchorGX, anchorGY) projects
 * to exact canvas-local screen pixel (pointerX, pointerY) at the given zoom.
 */
export function solvePanForAnchor(params: {
  widthPx: number;
  heightPx: number;
  centerGX: number;
  centerGY: number;
  yBiasPx?: number;
  pointerX: number;
  pointerY: number;
  anchorGX: number;
  anchorGY: number;
  zoom: number;
}): { panX: number; panY: number } {
  const {
    widthPx,
    heightPx,
    centerGX,
    centerGY,
    yBiasPx = 0,
    pointerX,
    pointerY,
    anchorGX,
    anchorGY,
    zoom,
  } = params;
  const zeroOrigin = computeIsoOrigin(
    widthPx,
    heightPx,
    centerGX,
    centerGY,
    { panX: 0, panY: 0, zoom },
    yBiasPx
  );
  const projected = gridToScreen(
    anchorGX,
    anchorGY,
    zeroOrigin.originX,
    zeroOrigin.originY,
    zoom
  );
  return {
    panX: pointerX - projected.sx,
    panY: pointerY - projected.sy,
  };
}

/**
 * Applies a pointer-centered zoom step and returns the new target camera state
 * keeping the world coordinate beneath (pointerX, pointerY) invariant.
 */
export function applyPointerCenteredZoom(params: {
  widthPx: number;
  heightPx: number;
  centerGX: number;
  centerGY: number;
  yBiasPx?: number;
  pointerX: number;
  pointerY: number;
  currentCam: IsoCamera;
  targetZoom: number;
  minZoom: number;
  maxZoom: number;
  zoomVelocity?: number;
  zoomToCursor?: boolean;
}): SmoothCameraTarget {
  const {
    widthPx,
    heightPx,
    centerGX,
    centerGY,
    yBiasPx = 0,
    pointerX,
    pointerY,
    currentCam,
    minZoom,
    maxZoom,
    zoomVelocity = 0,
    zoomToCursor = true,
  } = params;
  const clampedZoom = Math.min(maxZoom, Math.max(minZoom, params.targetZoom));
  const curOrigin = computeIsoOrigin(
    widthPx,
    heightPx,
    centerGX,
    centerGY,
    currentCam,
    yBiasPx
  );
  const anchor = screenToGridFloat(
    pointerX,
    pointerY,
    curOrigin.originX,
    curOrigin.originY,
    currentCam.zoom
  );
  const nextPan = solvePanForAnchor({
    widthPx,
    heightPx,
    centerGX,
    centerGY,
    yBiasPx,
    pointerX,
    pointerY,
    anchorGX: anchor.gx,
    anchorGY: anchor.gy,
    zoom: clampedZoom,
  });
  return {
    panX: nextPan.panX,
    panY: nextPan.panY,
    zoom: clampedZoom,
    anchorGX: anchor.gx,
    anchorGY: anchor.gy,
    pointerX,
    pointerY,
    zoomVelocity,
    zoomToCursor,
  };
}

/**
 * Cities: Skylines-inspired continuous wheel zoom accumulator.
 * - Accumulates multiplicative log-zoom onto `target.zoom` without resetting active motion.
 * - Injects immediate log-space velocity for zero-latency 1st-frame response.
 * - Preserves the world anchor beneath the cursor (or viewport center when `zoomToCursor: false`)
 *   whenever the pointer remains stationary across rapid consecutive wheel events.
 */
export function accumulateWheelZoom(params: {
  widthPx: number;
  heightPx: number;
  centerGX: number;
  centerGY: number;
  yBiasPx?: number;
  pointerX: number;
  pointerY: number;
  currentCam: IsoCamera;
  target: SmoothCameraTarget;
  deltaY: number;
  deltaMode: number;
  minZoom: number;
  maxZoom: number;
  zoomToCursor?: boolean;
  sensitivity?: number;
}): SmoothCameraTarget {
  const {
    widthPx,
    heightPx,
    centerGX,
    centerGY,
    yBiasPx = 0,
    pointerX,
    pointerY,
    currentCam,
    target,
    deltaY,
    deltaMode,
    minZoom,
    maxZoom,
    zoomToCursor = target.zoomToCursor ?? true,
    sensitivity = 0.00145,
  } = params;

  const normDelta = normalizeWheelDelta(deltaY, deltaMode);
  const dLog = -normDelta * sensitivity;
  const minLog = Math.log(minZoom);
  const maxLog = Math.log(maxZoom);
  const targetLog = Math.min(maxLog, Math.max(minLog, Math.log(target.zoom) + dLog));
  const nextZoom = Math.exp(targetLog);

  const effPointerX = zoomToCursor ? pointerX : widthPx * 0.5;
  const effPointerY = zoomToCursor ? pointerY : heightPx * 0.5;

  // Reuse the pinned world anchor if the pointer hasn't moved, preventing quantization drift
  let anchorGX = target.anchorGX;
  let anchorGY = target.anchorGY;
  if (
    anchorGX === null ||
    anchorGY === null ||
    Math.hypot(effPointerX - target.pointerX, effPointerY - target.pointerY) >= 1.5
  ) {
    const curOrigin = computeIsoOrigin(
      widthPx,
      heightPx,
      centerGX,
      centerGY,
      currentCam,
      yBiasPx
    );
    const anchor = screenToGridFloat(
      effPointerX,
      effPointerY,
      curOrigin.originX,
      curOrigin.originY,
      currentCam.zoom
    );
    anchorGX = anchor.gx;
    anchorGY = anchor.gy;
  }

  const nextPan = solvePanForAnchor({
    widthPx,
    heightPx,
    centerGX,
    centerGY,
    yBiasPx,
    pointerX: effPointerX,
    pointerY: effPointerY,
    anchorGX,
    anchorGY,
    zoom: nextZoom,
  });

  // Gentle responsive impulse in log-zoom units/sec (clamped so rapid spins stay smooth)
  const prevVel = target.zoomVelocity ?? 0;
  const impulse = dLog * 7.5;
  const nextVel = Math.max(-4.5, Math.min(4.5, prevVel + impulse));

  return {
    panX: nextPan.panX,
    panY: nextPan.panY,
    zoom: nextZoom,
    anchorGX,
    anchorGY,
    pointerX: effPointerX,
    pointerY: effPointerY,
    zoomVelocity: nextVel,
    zoomToCursor,
  };
}

/**
 * Critically damped log-space spring integrator for `requestAnimationFrame`.
 * - Moves immediately on the 1st frame after wheel input.
 * - Decelerates smoothly with zero overshoot and settles cleanly.
 * - Re-solves (panX, panY) per frame from `current.zoom` while `anchorGX !== null` so
 *   the world point beneath the cursor stays mathematically locked throughout the transition.
 */
export function stepSmoothCamera(
  current: IsoCamera,
  target: SmoothCameraTarget,
  layout: {
    widthPx: number;
    heightPx: number;
    centerGX: number;
    centerGY: number;
    yBiasPx?: number;
  },
  dtSec: number
): boolean {
  const clampedDt = Math.min(0.05, Math.max(0.001, dtSec));
  const curLog = Math.log(Math.max(0.05, current.zoom));
  const targetLog = Math.log(Math.max(0.05, target.zoom));
  const logErr = targetLog - curLog;
  const vel = target.zoomVelocity ?? 0;
  const dpx = target.panX - current.panX;
  const dpy = target.panY - current.panY;

  if (
    Math.abs(logErr) < 0.00005 &&
    Math.abs(vel) < 0.002 &&
    Math.abs(dpx) < 0.05 &&
    Math.abs(dpy) < 0.05
  ) {
    const hadDiff =
      current.zoom !== target.zoom ||
      current.panX !== target.panX ||
      current.panY !== target.panY ||
      vel !== 0;
    current.zoom = target.zoom;
    current.panX = target.panX;
    current.panY = target.panY;
    target.zoomVelocity = 0;
    target.anchorGX = null;
    target.anchorGY = null;
    return hadDiff;
  }

  // Analytical critically damped spring step in log-zoom space (omega = 22 rad/s, zeta = 1)
  const omega = 22;
  const delta = curLog - targetLog;
  const exp = Math.exp(-omega * clampedDt);
  const temp = (vel + omega * delta) * clampedDt;
  const nextVel = (vel - omega * temp) * exp;
  const nextLog = targetLog + (delta + temp) * exp;

  current.zoom = Math.exp(nextLog);
  target.zoomVelocity = nextVel;

  if (target.anchorGX !== null && target.anchorGY !== null) {
    const solved = solvePanForAnchor({
      widthPx: layout.widthPx,
      heightPx: layout.heightPx,
      centerGX: layout.centerGX,
      centerGY: layout.centerGY,
      yBiasPx: layout.yBiasPx ?? 0,
      pointerX: target.pointerX,
      pointerY: target.pointerY,
      anchorGX: target.anchorGX,
      anchorGY: target.anchorGY,
      zoom: current.zoom,
    });
    current.panX = solved.panX;
    current.panY = solved.panY;
  } else {
    const panAlpha = 1 - Math.exp(-19 * clampedDt);
    current.panX += dpx * panAlpha;
    current.panY += dpy * panAlpha;
  }

  return true;
}
