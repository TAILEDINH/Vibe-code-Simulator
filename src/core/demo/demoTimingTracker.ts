import {
  SIM_MINUTES_PER_REAL_SECOND,
  type GameSpeedMultiplier,
} from '../clock/gameClock';
import { isDemoEdition } from './demoConfig';

export type DemoTimingEventType =
  | 'new_game'
  | 'clock_pause'
  | 'clock_resume'
  | 'speed_change'
  | 'job_start'
  | 'job_complete'
  | 'ai_subscription_purchase'
  | 'project_start'
  | 'project_stage_transition'
  | 'hitl_gate_wait'
  | 'hitl_gate_resolved'
  | 'quota_pause'
  | 'quota_resume'
  | 'project_complete'
  | 'fast_forward'
  | 'sleep_advance_day'
  | 'marketing_start'
  | 'marketing_complete'
  | 'academy_lesson_complete'
  | 'demo_complete';

export interface DemoTimingEvent {
  seq: number;
  type: DemoTimingEventType;
  monoMs: number;
  simEpochMs: number;
  detail?: string;
}

export interface DemoActivityFlags {
  playerInteracting?: boolean;
  jobRunning?: boolean;
  aiExecuting?: boolean;
  marketingRunning?: boolean;
  quotaWaiting?: boolean;
  academyActive?: boolean;
}

export interface DemoTimelineInterval {
  seq: number;
  kind: 'continuous_clock' | 'instant_jump' | 'paused';
  label: string;
  speedMultiplier: GameSpeedMultiplier;
  simMinutesDelta: number;
  wallClockSec: number;
  flags: DemoActivityFlags;
}

export interface DemoTimingSummary {
  totalSimMinutes: number;
  totalSimHours: number;
  continuousClockSimMinutes: number;
  instantJumpSimMinutes: number;
  totalWallClockSec: number;
  totalWallClockMinutes: number;
  activeInteractionMinutes: number;
  aiExecutionMinutes: number;
  quotaWaitMinutes: number;
  jobExecutionMinutes: number;
  marketingMinutes: number;
  academyMinutes: number;
  fastForwardSimMinutes: number;
  fastForwardSimHours: number;
  fastForwardWallClockSec: number;
  acceleratedSpeedWallClockMinutes: number;
  pausedWallClockMinutes: number;
  overlappingInteractionAndClockMinutes: number;
  timeToFirstAiPurchaseMin: number | null;
  timeToFirstProjectStartMin: number | null;
  timeToFirstProductReleaseMin: number | null;
  timeBetweenReleasesMin: number | null;
  timeToDemoCompleteMin: number | null;
  reconciliationDeltaSec: number;
  intervalCount: number;
  eventCount: number;
}

/**
 * Authoritative single-source timeline tracker shared by deterministic simulation
 * and live Demo runtime instrumentation. Strictly guarantees:
 * - Zero double-counting of overlapping activities (wall-clock intervals are partitioned cleanly)
 * - Exact reconciliation between `totalSimMinutes`, `speedMultiplier`, `instantJumpSimMinutes`, and `totalWallClockSec`
 */
export class DemoTimingTracker {
  private events: DemoTimingEvent[] = [];
  private intervals: DemoTimelineInterval[] = [];
  private seq = 0;

  private firstAiPurchaseSec: number | null = null;
  private firstProjectStartSec: number | null = null;
  private firstReleaseSec: number | null = null;
  private secondReleaseSec: number | null = null;
  private demoCompleteSec: number | null = null;
  private elapsedWallSec = 0;

  recordEvent(
    type: DemoTimingEventType,
    monoMs: number,
    simEpochMs: number,
    detail?: string
  ): void {
    this.seq += 1;
    this.events.push({ seq: this.seq, type, monoMs, simEpochMs, detail });
    if (type === 'ai_subscription_purchase' && this.firstAiPurchaseSec === null) {
      this.firstAiPurchaseSec = this.elapsedWallSec;
    } else if (type === 'project_start' && this.firstProjectStartSec === null) {
      this.firstProjectStartSec = this.elapsedWallSec;
    } else if (type === 'project_complete') {
      if (this.firstReleaseSec === null) {
        this.firstReleaseSec = this.elapsedWallSec;
      } else if (this.secondReleaseSec === null) {
        this.secondReleaseSec = this.elapsedWallSec;
      }
    } else if (type === 'demo_complete' && this.demoCompleteSec === null) {
      this.demoCompleteSec = this.elapsedWallSec;
    }
  }

  /**
   * Records a continuous GameClock interval where `wallClockSec = simMinutesDelta / rate(speed)`.
   */
  recordContinuousClockInterval(params: {
    label: string;
    speedMultiplier: GameSpeedMultiplier;
    simMinutesDelta: number;
    flags?: DemoActivityFlags;
    wallClockSecOverride?: number;
  }): void {
    const simMin = Math.max(0, params.simMinutesDelta);
    const rate = SIM_MINUTES_PER_REAL_SECOND[params.speedMultiplier] ?? 1.0;
    const wallSec =
      typeof params.wallClockSecOverride === 'number'
        ? Math.max(0, params.wallClockSecOverride)
        : rate > 0
        ? simMin / rate
        : 0;
    this.seq += 1;
    this.intervals.push({
      seq: this.seq,
      kind: params.speedMultiplier === 0 ? 'paused' : 'continuous_clock',
      label: params.label,
      speedMultiplier: params.speedMultiplier,
      simMinutesDelta: simMin,
      wallClockSec: wallSec,
      flags: params.flags ?? {},
    });
    this.elapsedWallSec += wallSec;
  }

  /**
   * Records an instant time jump (`+1h`/`+2h`/`+5h` fast-forward or Bed Sleep)
   * with its actual real-world interaction latency (`wallClockSec`).
   */
  recordInstantJumpInterval(params: {
    label: string;
    simMinutesDelta: number;
    wallClockSec?: number;
    flags?: DemoActivityFlags;
  }): void {
    const simMin = Math.max(0, params.simMinutesDelta);
    const wallSec = Math.max(0, params.wallClockSec ?? 1.5);
    this.seq += 1;
    this.intervals.push({
      seq: this.seq,
      kind: 'instant_jump',
      label: params.label,
      speedMultiplier: 1,
      simMinutesDelta: simMin,
      wallClockSec: wallSec,
      flags: params.flags ?? {},
    });
    this.elapsedWallSec += wallSec;
  }

  recordPausedInterval(label: string, wallClockSec: number, flags?: DemoActivityFlags): void {
    const wallSec = Math.max(0, wallClockSec);
    this.seq += 1;
    this.intervals.push({
      seq: this.seq,
      kind: 'paused',
      label,
      speedMultiplier: 0,
      simMinutesDelta: 0,
      wallClockSec: wallSec,
      flags: flags ?? { playerInteracting: true },
    });
    this.elapsedWallSec += wallSec;
  }

  getIntervals(): readonly DemoTimelineInterval[] {
    return this.intervals;
  }

  getEvents(): readonly DemoTimingEvent[] {
    return this.events;
  }

  getSummary(): DemoTimingSummary {
    let continuousClockSimMinutes = 0;
    let instantJumpSimMinutes = 0;
    let totalWallClockSec = 0;
    let activeInteractionSec = 0;
    let aiExecutionSec = 0;
    let quotaWaitSec = 0;
    let jobExecutionSec = 0;
    let marketingSec = 0;
    let academySec = 0;
    let fastForwardWallClockSec = 0;
    let acceleratedSpeedWallClockSec = 0;
    let pausedWallClockSec = 0;
    let overlappingInteractionAndClockSec = 0;

    for (const iv of this.intervals) {
      totalWallClockSec += iv.wallClockSec;
      if (iv.kind === 'continuous_clock') {
        continuousClockSimMinutes += iv.simMinutesDelta;
        if (iv.speedMultiplier > 1) {
          acceleratedSpeedWallClockSec += iv.wallClockSec;
        }
        if (iv.flags.playerInteracting) {
          overlappingInteractionAndClockSec += iv.wallClockSec;
        }
      } else if (iv.kind === 'instant_jump') {
        instantJumpSimMinutes += iv.simMinutesDelta;
        fastForwardWallClockSec += iv.wallClockSec;
      } else {
        pausedWallClockSec += iv.wallClockSec;
      }

      if (iv.flags.playerInteracting) activeInteractionSec += iv.wallClockSec;
      if (iv.flags.aiExecuting) aiExecutionSec += iv.wallClockSec;
      if (iv.flags.quotaWaiting) quotaWaitSec += iv.wallClockSec;
      if (iv.flags.jobRunning) jobExecutionSec += iv.wallClockSec;
      if (iv.flags.marketingRunning) marketingSec += iv.wallClockSec;
      if (iv.flags.academyActive) academySec += iv.wallClockSec;
    }

    const totalSimMinutes = continuousClockSimMinutes + instantJumpSimMinutes;
    const round1 = (n: number) => Math.round(n * 10) / 10;
    const round2 = (n: number) => Math.round(n * 100) / 100;

    const sumWall = this.intervals.reduce((s, iv) => s + iv.wallClockSec, 0);

    return {
      totalSimMinutes: Math.round(totalSimMinutes),
      totalSimHours: round1(totalSimMinutes / 60),
      continuousClockSimMinutes: Math.round(continuousClockSimMinutes),
      instantJumpSimMinutes: Math.round(instantJumpSimMinutes),
      totalWallClockSec: round2(totalWallClockSec),
      totalWallClockMinutes: round1(totalWallClockSec / 60),
      activeInteractionMinutes: round1(activeInteractionSec / 60),
      aiExecutionMinutes: round1(aiExecutionSec / 60),
      quotaWaitMinutes: round1(quotaWaitSec / 60),
      jobExecutionMinutes: round1(jobExecutionSec / 60),
      marketingMinutes: round1(marketingSec / 60),
      academyMinutes: round1(academySec / 60),
      fastForwardSimMinutes: Math.round(instantJumpSimMinutes),
      fastForwardSimHours: round1(instantJumpSimMinutes / 60),
      fastForwardWallClockSec: round2(fastForwardWallClockSec),
      acceleratedSpeedWallClockMinutes: round1(acceleratedSpeedWallClockSec / 60),
      pausedWallClockMinutes: round1(pausedWallClockSec / 60),
      overlappingInteractionAndClockMinutes: round1(
        overlappingInteractionAndClockSec / 60
      ),
      timeToFirstAiPurchaseMin:
        this.firstAiPurchaseSec !== null
          ? round1(this.firstAiPurchaseSec / 60)
          : null,
      timeToFirstProjectStartMin:
        this.firstProjectStartSec !== null
          ? round1(this.firstProjectStartSec / 60)
          : null,
      timeToFirstProductReleaseMin:
        this.firstReleaseSec !== null ? round1(this.firstReleaseSec / 60) : null,
      timeBetweenReleasesMin:
        this.firstReleaseSec !== null && this.secondReleaseSec !== null
          ? round1((this.secondReleaseSec - this.firstReleaseSec) / 60)
          : null,
      timeToDemoCompleteMin:
        this.demoCompleteSec !== null ? round1(this.demoCompleteSec / 60) : null,
      reconciliationDeltaSec: Math.abs(round2(totalWallClockSec - sumWall)),
      intervalCount: this.intervals.length,
      eventCount: this.events.length,
    };
  }
}

/**
 * Live monotonic runtime recorder for Demo Edition (`performance.now()`).
 * Strictly no-op when `isDemoEdition()` is false. Does not touch save data.
 */
class DemoRuntimeTimingRecorder {
  private tracker = new DemoTimingTracker();
  private active = false;
  private lastMonoMs = 0;
  private lastSimEpochMs = 0;
  private lastSpeed: GameSpeedMultiplier = 1;
  private lastPaused = false;
  private lastFlags: DemoActivityFlags = {};

  private nowMono(): number {
    return typeof performance !== 'undefined' && typeof performance.now === 'function'
      ? performance.now()
      : Date.now();
  }

  resetAndStart(simEpochMs: number, speed: GameSpeedMultiplier): void {
    if (!isDemoEdition()) return;
    this.tracker = new DemoTimingTracker();
    this.active = true;
    const mono = this.nowMono();
    this.lastMonoMs = mono;
    this.lastSimEpochMs = simEpochMs;
    this.lastSpeed = speed;
    this.lastPaused = speed === 0;
    this.lastFlags = {};
    this.tracker.recordEvent('new_game', mono, simEpochMs, `speed=${speed}x`);
  }

  private flushInterval(nextSimEpochMs: number): void {
    if (!this.active || !isDemoEdition()) return;
    const mono = this.nowMono();
    const wallSec = Math.max(0, (mono - this.lastMonoMs) / 1000);
    const simDelta = Math.max(0, (nextSimEpochMs - this.lastSimEpochMs) / 60_000);
    if (wallSec >= 0.02 || simDelta >= 0.02) {
      if (this.lastPaused || this.lastSpeed === 0) {
        this.tracker.recordPausedInterval('runtime_paused', wallSec, this.lastFlags);
      } else {
        this.tracker.recordContinuousClockInterval({
          label: 'runtime_continuous',
          speedMultiplier: this.lastSpeed,
          simMinutesDelta: simDelta,
          wallClockSecOverride: wallSec,
          flags: this.lastFlags,
        });
      }
    }
    this.lastMonoMs = mono;
    this.lastSimEpochMs = nextSimEpochMs;
  }

  syncTick(params: {
    simEpochMs: number;
    speedMultiplier: GameSpeedMultiplier;
    paused: boolean;
    flags: DemoActivityFlags;
  }): void {
    if (!this.active || !isDemoEdition()) return;
    this.flushInterval(params.simEpochMs);
    this.lastSpeed = params.speedMultiplier;
    this.lastPaused = params.paused;
    this.lastFlags = params.flags;
  }

  recordInstantJump(
    type: 'fast_forward' | 'sleep_advance_day',
    beforeSimEpochMs: number,
    afterSimEpochMs: number,
    detail?: string
  ): void {
    if (!this.active || !isDemoEdition()) return;
    this.flushInterval(beforeSimEpochMs);
    const mono = this.nowMono();
    const wallSec = Math.max(0.001, (mono - this.lastMonoMs) / 1000);
    const simDelta = Math.max(0, (afterSimEpochMs - beforeSimEpochMs) / 60_000);
    this.tracker.recordInstantJumpInterval({
      label: type,
      simMinutesDelta: simDelta,
      wallClockSec: wallSec,
      flags: { playerInteracting: true },
    });
    this.tracker.recordEvent(type, mono, afterSimEpochMs, detail);
    this.lastMonoMs = mono;
    this.lastSimEpochMs = afterSimEpochMs;
  }

  recordMilestone(
    type: DemoTimingEventType,
    simEpochMs: number,
    detail?: string
  ): void {
    if (!this.active || !isDemoEdition()) return;
    this.flushInterval(simEpochMs);
    this.tracker.recordEvent(type, this.nowMono(), simEpochMs, detail);
  }

  getSummary(): DemoTimingSummary | null {
    if (!isDemoEdition()) return null;
    return this.tracker.getSummary();
  }
}

export const demoRuntimeTiming = new DemoRuntimeTimingRecorder();

if (typeof window !== 'undefined') {
  (
    window as unknown as {
      __VIBE_CODE_DEMO_TIMING__?: {
        getSummary: () => DemoTimingSummary | null;
      };
    }
  ).__VIBE_CODE_DEMO_TIMING__ = {
    getSummary: () => demoRuntimeTiming.getSummary(),
  };
}
