import { BALANCE } from '../../config/balance';
import type { GameClockState, GameSpeedMultiplier } from './gameClock';
import type { TimeLapseKind, TimeLapseSession } from './timeLapse';

export type WorldTimeMode = 'paused' | 'normal' | 'accelerating';

export type DayNightPhase =
  | 'night'
  | 'dawn'
  | 'morning'
  | 'day'
  | 'golden'
  | 'dusk';

export interface WorldSubstepConfig {
  /** Authoritative vehicle physics fixed step (seconds) */
  vehicleFixedStepSec: number;
  /** Safe substep cap per render frame for vehicles */
  maxVehicleSubsteps: number;
  /** Authoritative pedestrian locomotion fixed step (seconds) */
  pedFixedStepSec: number;
  /** Safe substep cap per render frame for pedestrians */
  maxPedSubsteps: number;
  /** Max tile displacement per internal substep for Virtual Studio agents */
  botMaxStepTiles: number;
}

/**
 * Authoritative separation of time domains for the entire Vibe Code Simulator world:
 * - `simTimeScale`: authoritative simulation minutes per real second (relative to 1x normal).
 * - `worldMotionScale`: physics-safe entity movement multiplier derived smoothly from `simTimeScale`.
 * - `worldAnimScale`: world object / character / particle animation multiplier coupled to `worldMotionScale`.
 * - `uiTimeScale`: strictly `1` — camera pan/zoom, menus, tooltips, hover, and inputs NEVER accelerate.
 */
export interface WorldTimeScaleSnapshot {
  mode: WorldTimeMode;
  isAccelerating: boolean;
  isSleeping: boolean;
  accelerationKind: TimeLapseKind | null;
  normalSpeedMultiplier: GameSpeedMultiplier;
  simMinutesPerRealSec: number;
  simTimeScale: number;
  worldMotionScale: number;
  worldAnimScale: number;
  readonly uiTimeScale: 1;
  substepConfig: WorldSubstepConfig;
}

export interface DayNightAtmosphere {
  hourFloat: number;
  phase: DayNightPhase;
  /** 0 = deep night, 1 = full bright midday */
  daylightFactor: number;
  /** 1 - daylightFactor */
  nightFactor: number;
  /** 0..1 warm glow peaking around sunrise (06:00) and sunset (18:15) */
  warmthFactor: number;
  skyTopHex: string;
  skyMidHex: string;
  skyBottomHex: string;
  /** Multiplicative/composited ambient atmospheric wash over the world canvas */
  ambientOverlayRgba: string;
  /** Secondary warm golden-hour rim light wash */
  warmOverlayRgba: string;
  /** Opacity (0..1) for interior warm lights & lit building windows */
  windowGlowAlpha: number;
  /** Opacity (0..1) for outdoor streetlamps & vehicle headlights */
  streetLampAlpha: number;
  /** Opacity (0..1) for upper-sky stars during night */
  starAlpha: number;
  /** 0..1 across 05:30..19:00, -1 at night */
  sunArcProgress: number;
  /** 0..1 across 19:30..05:30, -1 during daytime */
  moonArcProgress: number;
}

const NORMAL_MOTION_SCALE: Record<GameSpeedMultiplier, number> = {
  0: 0,
  0.25: 0.55,
  0.5: 0.78,
  1: 1.0,
  2: 1.55,
  4: 2.35,
};

const NORMAL_ANIM_SCALE: Record<GameSpeedMultiplier, number> = {
  0: 0,
  0.25: 0.55,
  0.5: 0.78,
  1: 1.0,
  2: 1.5,
  4: 2.2,
};

/** Maximum safe visual motion scale during acceleration so fixed substeps never teleport or clip. */
export const MAX_WORLD_MOTION_SCALE = 13.5;
export const MAX_WORLD_ANIM_SCALE = 10.5;

/**
 * Derives a smooth, visually unmistakable, physics-safe world motion multiplier
 * directly from the authoritative simulation time scale (`simTimeScale`).
 *
 * Examples:
 * - Normal 1x (`simTimeScale = 1`):    `worldMotionScale = 1.0x`
 * - Normal 2x (`simTimeScale = 2`):    `worldMotionScale = 1.55x`
 * - Normal 4x (`simTimeScale = 4`):    `worldMotionScale = 2.35x`
 * - Fast Forward +1h (`~25x` sim):     `worldMotionScale ≈ 8.0x`
 * - Fast Forward +2h (`~35.3x` sim):   `worldMotionScale ≈ 9.1x`
 * - Fast Forward +5h (`~60x` sim):     `worldMotionScale ≈ 10.7x`
 * - Sleep 9h (`~107x` sim):            `worldMotionScale ≈ 12.4x`
 */
export function deriveWorldMotionScale(
  simTimeScale: number,
  isAccelerating: boolean,
  normalSpeed: GameSpeedMultiplier
): number {
  if (!Number.isFinite(simTimeScale) || simTimeScale <= 0) {
    return 0;
  }
  if (!isAccelerating) {
    return NORMAL_MOTION_SCALE[normalSpeed] ?? Math.min(2.5, Math.max(0.4, simTimeScale));
  }
  const ratioOver4x = Math.max(1, simTimeScale / 4);
  const raw = 2.5 + 2.1 * Math.log2(ratioOver4x);
  return Number(Math.max(4.5, Math.min(MAX_WORLD_MOTION_SCALE, raw)).toFixed(2));
}

export function deriveWorldAnimScale(
  worldMotionScale: number,
  isAccelerating: boolean,
  normalSpeed: GameSpeedMultiplier
): number {
  if (!Number.isFinite(worldMotionScale) || worldMotionScale <= 0) {
    return 0;
  }
  if (!isAccelerating) {
    return NORMAL_ANIM_SCALE[normalSpeed] ?? Math.min(2.2, Math.max(0.4, worldMotionScale));
  }
  return Number(
    Math.max(3.6, Math.min(MAX_WORLD_ANIM_SCALE, worldMotionScale * 0.85)).toFixed(2)
  );
}

/**
 * Computes the centralized Global World Time Scale snapshot from the authoritative
 * `GameClockState` and any active transient `TimeLapseSession`.
 */
export function computeWorldTimeScale(params: {
  gameClock: Pick<GameClockState, 'paused' | 'speedMultiplier'>;
  activeSession: TimeLapseSession | null;
}): WorldTimeScaleSnapshot {
  const { gameClock, activeSession } = params;
  const baseSimMinPerRealSec = Math.max(0.01, BALANCE.clockSpeeds[1]);

  if (activeSession) {
    const durationSec = Math.max(0.25, activeSession.plannedDurationRealMs / 1000);
    const simMinutesPerRealSec = Math.max(
      baseSimMinPerRealSec * 4,
      activeSession.totalSimMinutes / durationSec
    );
    const simTimeScale = simMinutesPerRealSec / baseSimMinPerRealSec;
    const worldMotionScale = deriveWorldMotionScale(
      simTimeScale,
      true,
      gameClock.speedMultiplier
    );
    const worldAnimScale = deriveWorldAnimScale(
      worldMotionScale,
      true,
      gameClock.speedMultiplier
    );
    return {
      mode: 'accelerating',
      isAccelerating: true,
      isSleeping: activeSession.kind === 'sleep',
      accelerationKind: activeSession.kind,
      normalSpeedMultiplier: gameClock.speedMultiplier,
      simMinutesPerRealSec,
      simTimeScale,
      worldMotionScale,
      worldAnimScale,
      uiTimeScale: 1,
      substepConfig: {
        vehicleFixedStepSec: 1 / 30,
        maxVehicleSubsteps: Math.max(10, Math.min(28, Math.ceil(worldMotionScale * 2.1))),
        pedFixedStepSec: 1 / 60,
        maxPedSubsteps: Math.max(12, Math.min(36, Math.ceil(worldMotionScale * 2.8))),
        botMaxStepTiles: 0.4,
      },
    };
  }

  const isPaused = gameClock.paused || gameClock.speedMultiplier === 0;
  if (isPaused) {
    return {
      mode: 'paused',
      isAccelerating: false,
      isSleeping: false,
      accelerationKind: null,
      normalSpeedMultiplier: 0,
      simMinutesPerRealSec: 0,
      simTimeScale: 0,
      worldMotionScale: 0,
      worldAnimScale: 0,
      uiTimeScale: 1,
      substepConfig: {
        vehicleFixedStepSec: 1 / 30,
        maxVehicleSubsteps: 0,
        pedFixedStepSec: 1 / 60,
        maxPedSubsteps: 0,
        botMaxStepTiles: 0.4,
      },
    };
  }

  const speed = gameClock.speedMultiplier;
  const simMinutesPerRealSec = speed * baseSimMinPerRealSec;
  const worldMotionScale = deriveWorldMotionScale(speed, false, speed);
  const worldAnimScale = deriveWorldAnimScale(worldMotionScale, false, speed);

  return {
    mode: 'normal',
    isAccelerating: false,
    isSleeping: false,
    accelerationKind: null,
    normalSpeedMultiplier: speed,
    simMinutesPerRealSec,
    simTimeScale: speed,
    worldMotionScale,
    worldAnimScale,
    uiTimeScale: 1,
    substepConfig: {
      vehicleFixedStepSec: 1 / 30,
      maxVehicleSubsteps: 8,
      pedFixedStepSec: 1 / 60,
      maxPedSubsteps: 10,
      botMaxStepTiles: 0.4,
    },
  };
}

// ============================================================================
// SIMULATION-SCALED WORLD ANIMATION CLOCK & WAYPOINT-SAFE BOT STEPPER
// ============================================================================

/**
 * Advances a monotonic world animation clock strictly by `frameDtSec * worldAnimScale`.
 * - Freezes cleanly at `worldAnimScale === 0` (Paused).
 * - Scales smoothly at `0.5x / 1x / 2x / 4x` and during Fast Forward / Sleep acceleration.
 * - Never jumps backwards and clamps rogue frame spikes (`frameDtSec <= 0.1s`).
 */
export function advanceWorldAnimTime(
  currentWorldAnimSec: number,
  frameDtSec: number,
  worldAnimScale: number
): number {
  const safeDt = Math.min(0.1, Math.max(0, frameDtSec));
  const safeScale = Math.max(0, Number.isFinite(worldAnimScale) ? worldAnimScale : 0);
  if (safeDt <= 0 || safeScale <= 0) return currentWorldAnimSec;
  return currentWorldAnimSec + safeDt * safeScale;
}

export interface GridWaypoint {
  x: number;
  y: number;
}

export interface BotPathAnimState {
  gx: number;
  gy: number;
  path: GridWaypoint[];
  pathIdx: number;
}

/**
 * Advances a Virtual Studio bot along its discrete A* waypoint path using safe
 * substeps so high `worldMotionScale` values visibly accelerate bot movement
 * across multiple tiles without cutting corners, clipping walls, or overshooting
 * the final workstation tile.
 *
 * Returns total grid tiles travelled during this frame.
 */
export function stepBotAlongPath(
  anim: BotPathAnimState,
  baseTilesPerSec: number,
  frameDtSec: number,
  worldMotionScale: number,
  maxStepTiles = 0.4
): number {
  const safeDt = Math.min(0.1, Math.max(0, frameDtSec));
  const safeScale = Math.max(0, Number.isFinite(worldMotionScale) ? worldMotionScale : 0);
  if (safeDt <= 0 || safeScale <= 0 || anim.pathIdx >= anim.path.length) {
    return 0;
  }

  let remainingDist = baseTilesPerSec * safeDt * safeScale;
  let movedTotal = 0;
  const stepCap = Math.max(0.1, maxStepTiles);
  let guard = 0;

  while (remainingDist > 1e-5 && anim.pathIdx < anim.path.length && guard < 64) {
    guard++;
    const wp = anim.path[anim.pathIdx]!;
    const dx = wp.x - anim.gx;
    const dy = wp.y - anim.gy;
    const dist = Math.hypot(dx, dy);

    if (dist <= 1e-5) {
      anim.gx = wp.x;
      anim.gy = wp.y;
      anim.pathIdx += 1;
      continue;
    }

    const allowed = Math.min(remainingDist, stepCap);
    if (dist <= allowed) {
      anim.gx = wp.x;
      anim.gy = wp.y;
      anim.pathIdx += 1;
      remainingDist -= dist;
      movedTotal += dist;
    } else {
      anim.gx += (dx / dist) * allowed;
      anim.gy += (dy / dist) * allowed;
      remainingDist -= allowed;
      movedTotal += allowed;
    }
  }

  return movedTotal;
}

// ============================================================================
// CONTINUOUS 24-HOUR DAY/NIGHT ATMOSPHERE ENGINE (DRIVEN BY simEpochMs)
// ============================================================================

type RGB = [number, number, number];

interface SkyKeyframe {
  hour: number;
  top: RGB;
  mid: RGB;
  bottom: RGB;
  daylight: number;
  warmth: number;
  overlayRgb: RGB;
  overlayAlpha: number;
}

const SKY_KEYFRAMES: SkyKeyframe[] = [
  {
    hour: 0.0,
    top: [11, 20, 44],
    mid: [19, 34, 68],
    bottom: [30, 50, 86],
    daylight: 0.04,
    warmth: 0.0,
    overlayRgb: [10, 20, 52],
    overlayAlpha: 0.42,
  },
  {
    hour: 4.5,
    top: [16, 28, 58],
    mid: [30, 46, 84],
    bottom: [52, 66, 102],
    daylight: 0.1,
    warmth: 0.08,
    overlayRgb: [16, 26, 60],
    overlayAlpha: 0.36,
  },
  {
    hour: 5.75,
    top: [54, 78, 128],
    mid: [152, 122, 146],
    bottom: [244, 182, 134],
    daylight: 0.42,
    warmth: 0.88,
    overlayRgb: [96, 68, 92],
    overlayAlpha: 0.16,
  },
  {
    hour: 7.0,
    top: [116, 174, 218],
    mid: [184, 214, 232],
    bottom: [246, 224, 190],
    daylight: 0.78,
    warmth: 0.45,
    overlayRgb: [255, 206, 140],
    overlayAlpha: 0.06,
  },
  {
    hour: 8.5,
    top: [154, 205, 236],
    mid: [204, 230, 245],
    bottom: [236, 244, 249],
    daylight: 0.96,
    warmth: 0.08,
    overlayRgb: [255, 255, 255],
    overlayAlpha: 0.0,
  },
  {
    hour: 12.5,
    top: [142, 198, 236],
    mid: [198, 228, 246],
    bottom: [236, 245, 250],
    daylight: 1.0,
    warmth: 0.0,
    overlayRgb: [255, 255, 255],
    overlayAlpha: 0.0,
  },
  {
    hour: 16.5,
    top: [148, 196, 232],
    mid: [206, 224, 238],
    bottom: [244, 234, 214],
    daylight: 0.92,
    warmth: 0.22,
    overlayRgb: [255, 200, 125],
    overlayAlpha: 0.04,
  },
  {
    hour: 18.25,
    top: [76, 108, 162],
    mid: [196, 134, 124],
    bottom: [250, 174, 114],
    daylight: 0.46,
    warmth: 0.95,
    overlayRgb: [232, 118, 56],
    overlayAlpha: 0.14,
  },
  {
    hour: 19.75,
    top: [26, 42, 82],
    mid: [54, 62, 104],
    bottom: [112, 86, 116],
    daylight: 0.18,
    warmth: 0.3,
    overlayRgb: [20, 30, 70],
    overlayAlpha: 0.3,
  },
  {
    hour: 21.5,
    top: [13, 23, 50],
    mid: [22, 38, 74],
    bottom: [34, 54, 92],
    daylight: 0.06,
    warmth: 0.0,
    overlayRgb: [12, 22, 56],
    overlayAlpha: 0.4,
  },
  {
    hour: 24.0,
    top: [11, 20, 44],
    mid: [19, 34, 68],
    bottom: [30, 50, 86],
    daylight: 0.04,
    warmth: 0.0,
    overlayRgb: [10, 20, 52],
    overlayAlpha: 0.42,
  },
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpRgb(a: RGB, b: RGB, t: number): RGB {
  return [
    Math.round(lerp(a[0], b[0], t)),
    Math.round(lerp(a[1], b[1], t)),
    Math.round(lerp(a[2], b[2], t)),
  ];
}

function rgbToHex(rgb: RGB): string {
  const toHex = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(rgb[0])}${toHex(rgb[1])}${toHex(rgb[2])}`;
}

/**
 * Deterministically computes continuous sky colors, ambient lighting tint,
 * interior lamp glow, streetlamp intensity, and sun/moon arc strictly from
 * authoritative `simEpochMs`.
 */
export function computeDayNightAtmosphere(simEpochMs: number): DayNightAtmosphere {
  const safeEpoch = Number.isFinite(simEpochMs)
    ? simEpochMs
    : Date.UTC(2026, 5, 1, 8, 0);
  const d = new Date(safeEpoch);
  const hourFloat =
    d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600 + d.getUTCMilliseconds() / 3_600_000;

  let k0 = SKY_KEYFRAMES[0]!;
  let k1 = SKY_KEYFRAMES[SKY_KEYFRAMES.length - 1]!;
  for (let i = 0; i < SKY_KEYFRAMES.length - 1; i++) {
    const a = SKY_KEYFRAMES[i]!;
    const b = SKY_KEYFRAMES[i + 1]!;
    if (hourFloat >= a.hour && hourFloat <= b.hour) {
      k0 = a;
      k1 = b;
      break;
    }
  }

  const span = Math.max(0.0001, k1.hour - k0.hour);
  const rawT = Math.max(0, Math.min(1, (hourFloat - k0.hour) / span));
  // Smoothstep easing between keyframes for gentle atmospheric transitions
  const t = rawT * rawT * (3 - 2 * rawT);

  const top = lerpRgb(k0.top, k1.top, t);
  const mid = lerpRgb(k0.mid, k1.mid, t);
  const bottom = lerpRgb(k0.bottom, k1.bottom, t);
  const daylightFactor = Number(lerp(k0.daylight, k1.daylight, t).toFixed(4));
  const nightFactor = Number((1 - daylightFactor).toFixed(4));
  const warmthFactor = Number(lerp(k0.warmth, k1.warmth, t).toFixed(4));
  const overlayRgb = lerpRgb(k0.overlayRgb, k1.overlayRgb, t);
  const overlayAlpha = Number(lerp(k0.overlayAlpha, k1.overlayAlpha, t).toFixed(4));

  const phase: DayNightPhase =
    hourFloat < 5.0 || hourFloat >= 20.5
      ? 'night'
      : hourFloat < 7.0
      ? 'dawn'
      : hourFloat < 10.5
      ? 'morning'
      : hourFloat < 16.5
      ? 'day'
      : hourFloat < 19.0
      ? 'golden'
      : 'dusk';

  const windowGlowAlpha = Number(
    Math.max(0, Math.min(0.88, (nightFactor - 0.15) * 1.05)).toFixed(3)
  );
  const streetLampAlpha = Number(
    Math.max(0, Math.min(0.92, (nightFactor - 0.25) * 1.25)).toFixed(3)
  );
  const starAlpha = Number(
    Math.max(0, Math.min(0.85, (nightFactor - 0.52) * 1.95)).toFixed(3)
  );

  const sunArcProgress =
    hourFloat >= 5.5 && hourFloat <= 19.0
      ? Number(((hourFloat - 5.5) / 13.5).toFixed(4))
      : -1;

  let moonArcProgress = -1;
  if (hourFloat >= 19.5) {
    moonArcProgress = Number(((hourFloat - 19.5) / 10.0).toFixed(4));
  } else if (hourFloat <= 5.5) {
    moonArcProgress = Number(((hourFloat + 4.5) / 10.0).toFixed(4));
  }

  return {
    hourFloat,
    phase,
    daylightFactor,
    nightFactor,
    warmthFactor,
    skyTopHex: rgbToHex(top),
    skyMidHex: rgbToHex(mid),
    skyBottomHex: rgbToHex(bottom),
    ambientOverlayRgba:
      overlayAlpha <= 0.005
        ? 'rgba(0, 0, 0, 0)'
        : `rgba(${overlayRgb[0]}, ${overlayRgb[1]}, ${overlayRgb[2]}, ${overlayAlpha})`,
    warmOverlayRgba:
      warmthFactor <= 0.05
        ? 'rgba(0, 0, 0, 0)'
        : `rgba(255, 178, 92, ${(warmthFactor * 0.12).toFixed(3)})`,
    windowGlowAlpha,
    streetLampAlpha,
    starAlpha,
    sunArcProgress,
    moonArcProgress,
  };
}

// ============================================================================
// ZERO-OVERHEAD LIVE WORLD TIME BUS FOR 60 FPS WORLD CANVASES
// ============================================================================

export interface LiveWorldFrameSample {
  worldTime: WorldTimeScaleSnapshot;
  /** Smooth 60 FPS visual simulation timestamp strictly bounded inside active session */
  visualSimEpochMs: number;
  /** Last authoritative committed simulation timestamp */
  committedSimEpochMs: number;
  atmosphere: DayNightAtmosphere;
}

class WorldTimeBus {
  private snapshot: WorldTimeScaleSnapshot = computeWorldTimeScale({
    gameClock: { paused: false, speedMultiplier: 1 },
    activeSession: null,
  });
  private committedSimEpochMs: number = Date.UTC(2026, 5, 1, 8, 0);
  private activeSessionId: string | null = null;
  private activeStartSimEpochMs = 0;
  private activeTargetSimEpochMs = 0;
  private activePlannedDurationMs = 0;
  private activeStartedPerfMs = 0;

  sync(params: {
    gameClock: Pick<GameClockState, 'simEpochMs' | 'paused' | 'speedMultiplier'>;
    activeSession: TimeLapseSession | null;
    perfNowMs?: number;
  }): WorldTimeScaleSnapshot {
    const { gameClock, activeSession } = params;
    const perfNow =
      params.perfNowMs ??
      (typeof performance !== 'undefined' ? performance.now() : Date.now());

    this.committedSimEpochMs = gameClock.simEpochMs;
    this.snapshot = computeWorldTimeScale({ gameClock, activeSession });

    if (activeSession) {
      if (this.activeSessionId !== activeSession.id) {
        this.activeSessionId = activeSession.id;
        this.activeStartSimEpochMs = activeSession.startSimEpochMs;
        this.activeTargetSimEpochMs = activeSession.targetSimEpochMs;
        this.activePlannedDurationMs = activeSession.plannedDurationRealMs;
        this.activeStartedPerfMs = perfNow;
      }
    } else {
      this.activeSessionId = null;
    }

    return this.snapshot;
  }

  getSnapshot(): WorldTimeScaleSnapshot {
    return this.snapshot;
  }

  sampleFrame(perfNowMs?: number): LiveWorldFrameSample {
    let visualSimEpochMs = this.committedSimEpochMs;
    if (this.activeSessionId !== null && this.activePlannedDurationMs > 0) {
      const now =
        perfNowMs ??
        (typeof performance !== 'undefined' ? performance.now() : Date.now());
      const progress = Math.max(
        0,
        Math.min(1, (now - this.activeStartedPerfMs) / this.activePlannedDurationMs)
      );
      const interpolated = Math.round(
        this.activeStartSimEpochMs +
          (this.activeTargetSimEpochMs - this.activeStartSimEpochMs) * progress
      );
      // Never lag behind committed authoritative simEpochMs and never overshoot target
      visualSimEpochMs = Math.min(
        this.activeTargetSimEpochMs,
        Math.max(this.committedSimEpochMs, interpolated)
      );
    }

    return {
      worldTime: this.snapshot,
      visualSimEpochMs,
      committedSimEpochMs: this.committedSimEpochMs,
      atmosphere: computeDayNightAtmosphere(visualSimEpochMs),
    };
  }
}

export const worldTimeBus = new WorldTimeBus();

/**
 * Renders the continuous sky-dome tint, twilight/night lighting wash, twinkling stars,
 * moon/sun glow, and warm interior lamp pool over a 2.5D world canvas.
 * Driven exclusively by authoritative `DayNightAtmosphere` (zero wall-clock drift).
 */
export function drawWorldDayNightOverlay(params: {
  ctx: CanvasRenderingContext2D;
  viewportW: number;
  viewportH: number;
  atmosphere: DayNightAtmosphere;
  /** Optional screen-space focal point of the player's lit apartment / studio interior */
  interiorFocus?: { sx: number; sy: number; radiusPx: number } | null;
  /** Optional sleeping bedroom warm bedside glow */
  bedGlowFocus?: { sx: number; sy: number; radiusPx: number } | null;
  worldAnimTimeSec: number;
}): void {
  const {
    ctx,
    viewportW,
    viewportH,
    atmosphere,
    interiorFocus,
    bedGlowFocus,
    worldAnimTimeSec,
  } = params;

  ctx.save();

  // 1. Subtle sky-band horizon glow & sun/moon heavenly body near top edge
  if (atmosphere.nightFactor > 0.08 || atmosphere.warmthFactor > 0.12) {
    const skyBandH = Math.min(viewportH * 0.42, 260);
    const skyGrad = ctx.createLinearGradient(0, 0, 0, skyBandH);
    const skyTintAlpha = Math.min(0.68, atmosphere.nightFactor * 0.62 + atmosphere.warmthFactor * 0.24);
    skyGrad.addColorStop(0, atmosphere.skyTopHex);
    skyGrad.addColorStop(0.55, atmosphere.skyMidHex);
    skyGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.globalAlpha = skyTintAlpha;
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, viewportW, skyBandH);
    ctx.globalAlpha = 1;
  }

  // 2. Twinkling night stars & moon arc during evening / overnight / sleep
  if (atmosphere.starAlpha > 0.04) {
    const starBandH = Math.min(viewportH * 0.26, 150);
    ctx.fillStyle = '#f8fafc';
    for (let i = 0; i < 28; i++) {
      const sx = (((i * 197.3 + 41) % 100) / 100) * viewportW;
      const sy = (((i * 83.7 + 13) % 100) / 100) * starBandH;
      const twinkle = 0.55 + 0.45 * Math.sin(worldAnimTimeSec * 1.4 + i * 2.1);
      ctx.globalAlpha = atmosphere.starAlpha * twinkle;
      const r = i % 5 === 0 ? 1.7 : 1.1;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  if (atmosphere.moonArcProgress >= 0 && atmosphere.nightFactor > 0.35) {
    const mx = viewportW * (0.12 + atmosphere.moonArcProgress * 0.76);
    const my = 56 - Math.sin(atmosphere.moonArcProgress * Math.PI) * 32;
    const moonGrad = ctx.createRadialGradient(mx, my, 3, mx, my, 42);
    moonGrad.addColorStop(0, `rgba(241, 245, 249, ${(0.85 * atmosphere.nightFactor).toFixed(3)})`);
    moonGrad.addColorStop(0.3, `rgba(186, 230, 253, ${(0.28 * atmosphere.nightFactor).toFixed(3)})`);
    moonGrad.addColorStop(1, 'rgba(186, 230, 253, 0)');
    ctx.fillStyle = moonGrad;
    ctx.beginPath();
    ctx.arc(mx, my, 42, 0, Math.PI * 2);
    ctx.fill();
  } else if (atmosphere.sunArcProgress >= 0 && atmosphere.warmthFactor > 0.18) {
    const sx = viewportW * (0.1 + atmosphere.sunArcProgress * 0.8);
    const sy = 64 - Math.sin(atmosphere.sunArcProgress * Math.PI) * 34;
    const sunGrad = ctx.createRadialGradient(sx, sy, 6, sx, sy, 86);
    sunGrad.addColorStop(0, `rgba(255, 237, 194, ${(0.55 * atmosphere.warmthFactor).toFixed(3)})`);
    sunGrad.addColorStop(0.45, `rgba(251, 146, 60, ${(0.22 * atmosphere.warmthFactor).toFixed(3)})`);
    sunGrad.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(sx, sy, 86, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Global ambient twilight / night atmospheric tint across the world
  if (atmosphere.ambientOverlayRgba !== 'rgba(0, 0, 0, 0)') {
    ctx.fillStyle = atmosphere.ambientOverlayRgba;
    ctx.fillRect(0, 0, viewportW, viewportH);
  }

  if (atmosphere.warmOverlayRgba !== 'rgba(0, 0, 0, 0)') {
    ctx.fillStyle = atmosphere.warmOverlayRgba;
    ctx.fillRect(0, 0, viewportW, viewportH);
  }

  // 4. Warm interior studio / apartment lighting pool at dusk & night so the playable workspace stays cozy and readable
  if (atmosphere.windowGlowAlpha > 0.04 && interiorFocus) {
    const { sx, sy, radiusPx } = interiorFocus;
    const r = Math.max(80, radiusPx);
    const lampGrad = ctx.createRadialGradient(sx, sy, r * 0.08, sx, sy, r);
    lampGrad.addColorStop(0, `rgba(255, 224, 158, ${(atmosphere.windowGlowAlpha * 0.24).toFixed(3)})`);
    lampGrad.addColorStop(0.55, `rgba(253, 186, 116, ${(atmosphere.windowGlowAlpha * 0.1).toFixed(3)})`);
    lampGrad.addColorStop(1, 'rgba(253, 186, 116, 0)');
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = lampGrad;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }

  // 5. Soft bedside nightlight halo when the founder is sleeping
  if (bedGlowFocus && atmosphere.windowGlowAlpha > 0.04) {
    const { sx, sy, radiusPx } = bedGlowFocus;
    const r = Math.max(40, radiusPx);
    const bedGrad = ctx.createRadialGradient(sx, sy, r * 0.1, sx, sy, r);
    bedGrad.addColorStop(0, `rgba(254, 240, 138, ${(atmosphere.windowGlowAlpha * 0.28).toFixed(3)})`);
    bedGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = bedGrad;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }

  ctx.restore();
}
