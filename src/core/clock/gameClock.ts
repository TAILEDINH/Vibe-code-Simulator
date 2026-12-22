import { BALANCE } from '../../config/balance';

export type GameSpeedMultiplier = 0 | 0.25 | 0.5 | 1 | 2 | 4;

export type ScheduledActivityType =
  | 'study'
  | 'work_shift'
  | 'rest'
  | 'marketing'
  | 'project_sprint'
  | 'research'
  | 'agent_task'
  | 'subagent_task'
  | 'workflow_run'
  | 'ops_task'
  | 'upgrade_install';

export type ScheduledActivityLane = 'player' | 'agent' | 'background';

export type ScheduledActivityStatus =
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'failed';

export interface ScheduledActivity {
  id: string;
  type: ScheduledActivityType;
  lane: ScheduledActivityLane;
  title: string;
  startedAtSimMs: number;
  durationSimMinutes: number;
  completesAtSimMs: number;
  /** Progress in [0, 1]. Derived strictly from simulation clock. */
  progress: number;
  status: ScheduledActivityStatus;
  payload: Record<string, unknown>;
}

export interface CompletedActivityRecord {
  id: string;
  type: ScheduledActivityType;
  lane: ScheduledActivityLane;
  title: string;
  startedAtSimMs: number;
  completedAtSimMs: number;
  durationSimMinutes: number;
  summary: string;
}

export interface GameClockState {
  simEpochMs: number;
  elapsedSimMinutes: number;
  speedMultiplier: GameSpeedMultiplier;
  /** Remembered non-zero speed restored when unpausing via Space or resume control. */
  lastNonZeroSpeed?: Exclude<GameSpeedMultiplier, 0>;
  paused: boolean;
  lastRealTickMs: number;
  scheduledActivities: ScheduledActivity[];
  completedHistory: CompletedActivityRecord[];
  /** Idempotency guard so completed activities are never rewarded twice on load/replay. */
  processedActivityIds: string[];
  nextActivitySeq: number;
}

/** Mon 01/06/2026 08:00:00 UTC in simulation calendar time */
export const GAME_START_DAY_MIDNIGHT_MS = Date.UTC(2026, 5, 1, 0, 0, 0, 0);
export const GAME_START_SIM_EPOCH_MS = Date.UTC(2026, 5, 1, 8, 0, 0, 0);

export const ONE_MINUTE_MS = 60_000;
const ONE_DAY_MS = 86_400_000;

/**
 * Sim-minutes advanced per 1 real-time second for each speed setting (from BALANCE.clockSpeeds):
 * 0.25x (Very Slow+) -> 0.25 sim-min/real sec (1 sim hour = 240 real sec)
 * 0.5x  (Very Slow)  -> 0.50 sim-min/real sec (1 sim hour = 120 real sec)
 * 1x    (Standard)   -> 1.00 sim-min/real sec (1 sim hour = 60 real sec)
 * 2x    (Fast)       -> 2.00 sim-min/real sec (1 sim hour = 30 real sec)
 * 4x    (Ultra)      -> 4.00 sim-min/real sec (1 sim hour = 15 real sec)
 */
export const SIM_MINUTES_PER_REAL_SECOND: Record<GameSpeedMultiplier, number> =
  BALANCE.clockSpeeds;

export interface CalendarClockView {
  week: number;
  dayOfWeek: number;
  totalDaysElapsed: number;
  hourOfDay: number;
  minuteOfHour: number;
  hoursRemainingInDay: number;
  formattedClock24: string;
  formattedDateDdMmYyyy: string;
}

export function createInitialGameClock(realNowMs = Date.now()): GameClockState {
  return {
    simEpochMs: GAME_START_SIM_EPOCH_MS,
    elapsedSimMinutes: 0,
    speedMultiplier: 1,
    lastNonZeroSpeed: 1,
    paused: false,
    lastRealTickMs: realNowMs,
    scheduledActivities: [],
    completedHistory: [],
    processedActivityIds: [],
    nextActivitySeq: 1,
  };
}

export function getDailyResetDayKey(
  simEpochMs: number,
  resetHour: number = BALANCE.dailyResetHour
): string {
  const shifted = new Date(simEpochMs - resetHour * 3_600_000);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const d = String(shifted.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getNextDailyResetMs(
  simEpochMs: number,
  resetHour: number = BALANCE.dailyResetHour
): number {
  const d = new Date(simEpochMs);
  let candidate = Date.UTC(
    d.getUTCFullYear(),
    d.getUTCMonth(),
    d.getUTCDate(),
    resetHour,
    0,
    0,
    0
  );
  if (candidate <= simEpochMs) {
    candidate += ONE_DAY_MS;
  }
  return candidate;
}

export function simClockToCalendarView(simEpochMs: number): CalendarClockView {
  const safeSim = Number.isFinite(simEpochMs) ? simEpochMs : GAME_START_SIM_EPOCH_MS;
  const totalDaysElapsed = Math.max(
    0,
    Math.floor((safeSim - GAME_START_DAY_MIDNIGHT_MS) / ONE_DAY_MS)
  );
  const week = Math.floor(totalDaysElapsed / 7) + 1;
  const dayOfWeek = (totalDaysElapsed % 7) + 1;

  const d = new Date(safeSim);
  const hourOfDay = d.getUTCHours();
  const minuteOfHour = d.getUTCMinutes();
  const rawLeft = 24 - (hourOfDay + minuteOfHour / 60);
  const hoursRemainingInDay = Math.max(
    0,
    Math.round(Math.min(16, rawLeft) * 100) / 100
  );

  const formattedClock24 = `${String(hourOfDay).padStart(2, '0')}:${String(
    minuteOfHour
  ).padStart(2, '0')}`;
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = d.getUTCFullYear();

  return {
    week,
    dayOfWeek,
    totalDaysElapsed,
    hourOfDay,
    minuteOfHour,
    hoursRemainingInDay,
    formattedClock24,
    formattedDateDdMmYyyy: `${dd}/${mm}/${yyyy}`,
  };
}

export function getNextSimMidnightMs(simEpochMs: number): number {
  const d = new Date(simEpochMs);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1, 0, 0, 0, 0);
}

export function setClockSpeed(
  clock: GameClockState,
  speed: GameSpeedMultiplier,
  realNowMs = Date.now()
): GameClockState {
  const rememberedNonZero: Exclude<GameSpeedMultiplier, 0> =
    speed !== 0
      ? speed
      : clock.speedMultiplier !== 0
      ? clock.speedMultiplier
      : clock.lastNonZeroSpeed ?? 1;
  return {
    ...clock,
    speedMultiplier: speed,
    lastNonZeroSpeed: rememberedNonZero,
    paused: speed === 0,
    lastRealTickMs: realNowMs,
  };
}

export function toggleClockPause(
  clock: GameClockState,
  realNowMs = Date.now()
): GameClockState {
  const isCurrentlyPaused = clock.paused || clock.speedMultiplier === 0;
  if (!isCurrentlyPaused) {
    const prevSpeed: Exclude<GameSpeedMultiplier, 0> =
      clock.speedMultiplier !== 0 ? clock.speedMultiplier : clock.lastNonZeroSpeed ?? 1;
    return {
      ...clock,
      paused: true,
      speedMultiplier: 0,
      lastNonZeroSpeed: prevSpeed,
      lastRealTickMs: realNowMs,
    };
  }
  const resumeSpeed: Exclude<GameSpeedMultiplier, 0> =
    clock.lastNonZeroSpeed ?? (clock.speedMultiplier !== 0 ? clock.speedMultiplier : 1);
  return {
    ...clock,
    paused: false,
    speedMultiplier: resumeSpeed,
    lastNonZeroSpeed: resumeSpeed,
    lastRealTickMs: realNowMs,
  };
}

export function computeOfflineSimMinutes(
  lastRealTickMs: number,
  realNowMs: number,
  speedMultiplier: GameSpeedMultiplier,
  paused: boolean,
  maxOfflineSimHours = 48
): number {
  if (paused || speedMultiplier === 0) return 0;
  const elapsedRealSec = Math.max(0, (realNowMs - lastRealTickMs) / 1_000);
  if (elapsedRealSec <= 0) return 0;
  const rate = SIM_MINUTES_PER_REAL_SECOND[speedMultiplier] ?? 6;
  const rawSimMin = elapsedRealSec * rate;
  return Math.min(maxOfflineSimHours * 60, rawSimMin);
}

/** At 1x speed, 1 real second = 1 simulated minute (60,000 sim ms) -> 60 sim ms per real ms. */
export const SIM_MS_PER_REAL_MS_AT_1X = ONE_MINUTE_MS / 1_000;

/** Maximum real-time delta applied in a single normal simulation tick (protects against tab sleep spikes). */
export const MAX_NORMAL_TICK_REAL_MS = 30_000;

/**
 * Computes exact integer simulated milliseconds elapsed since `clock.lastRealTickMs`.
 * Preserves sub-minute fractional simulated time directly in `simEpochMs` (1/60,000 min precision)
 * so 1x (~1000 ms/min), 2x (~500 ms/min), and 4x (~250 ms/min) advance smoothly without drift.
 */
export function computeRealDeltaSimMs(
  clock: GameClockState,
  realNowMs: number
): number {
  if (clock.paused || clock.speedMultiplier === 0) return 0;
  const elapsedRealMs = Math.max(
    0,
    Math.min(MAX_NORMAL_TICK_REAL_MS, realNowMs - clock.lastRealTickMs)
  );
  if (elapsedRealMs <= 0) return 0;
  const rate = SIM_MINUTES_PER_REAL_SECOND[clock.speedMultiplier] ?? 0;
  if (rate <= 0) return 0;
  return Math.round(elapsedRealMs * rate * SIM_MS_PER_REAL_MS_AT_1X);
}

export function computeRealDeltaSimMinutes(
  clock: GameClockState,
  realNowMs: number
): number {
  return computeRealDeltaSimMs(clock, realNowMs) / ONE_MINUTE_MS;
}

export interface SmoothClockCommitOptions {
  /** True when a job, project stage, marketing campaign, or ops task is actively progressing. */
  hasActiveProgress?: boolean;
  /** Minimum real ms between intermediate progress commits when active tasks are running (default 250 ms). */
  minActiveProgressCommitMs?: number;
}

/**
 * Determines whether a high-resolution scheduler pulse should commit a simulation state tick.
 * Guarantees:
 * - Visible digital clock (`HH:MM`) updates immediately when each simulated minute is crossed:
 *   1x -> ~1000 ms/min, 2x -> ~500 ms/min, 4x -> ~250 ms/min (never skipping +2m or +4m).
 * - Scheduled activities (jobs, development stages, marketing, ops) settle on their exact completion tick.
 * - Intermediate progress bars stay fluid (~4 Hz) when tasks are running, while idle CPU stays low.
 * - Because `lastRealTickMs` is only updated on commit, zero fractional elapsed time is ever lost.
 */
export function shouldCommitSmoothClockTick(
  clock: GameClockState,
  realNowMs: number,
  options?: SmoothClockCommitOptions
): boolean {
  if (clock.paused || clock.speedMultiplier === 0) return false;
  const elapsedRealMs = realNowMs - clock.lastRealTickMs;
  if (elapsedRealMs <= 0) return false;

  const deltaSimMs = computeRealDeltaSimMs(clock, realNowMs);
  if (deltaSimMs <= 0) return false;

  const projectedSimMs = clock.simEpochMs + deltaSimMs;

  // 1. Displayed minute boundary crossed (1x ~1000ms, 2x ~500ms, 4x ~250ms, 0.5x ~2000ms)
  if (
    Math.floor(projectedSimMs / ONE_MINUTE_MS) >
    Math.floor(clock.simEpochMs / ONE_MINUTE_MS)
  ) {
    return true;
  }

  // 2. Any active scheduled activity completes within this pulse
  for (const act of clock.scheduledActivities) {
    if (act.status === 'in_progress' && act.completesAtSimMs <= projectedSimMs) {
      return true;
    }
  }

  // 3. Midnight or daily 08:00 recovery boundary crossed
  if (
    getNextSimMidnightMs(clock.simEpochMs) <= projectedSimMs ||
    getNextDailyResetMs(clock.simEpochMs, BALANCE.dailyResetHour) <= projectedSimMs
  ) {
    return true;
  }

  // 4. Smooth live progress bar cadence while a job or project stage is actively running
  if (options?.hasActiveProgress) {
    const minProgressMs = options.minActiveProgressCommitMs ?? 250;
    if (elapsedRealMs >= minProgressMs) {
      return true;
    }
  }

  // 5. Periodic 1-second heartbeat for slow speeds (0.5x / 0.25x) so quota/subscription checks stay responsive
  if (elapsedRealMs >= 1_000) {
    return true;
  }

  return false;
}

export function hasActivePlayerActivity(clock: GameClockState): boolean {
  return clock.scheduledActivities.some(
    (act) => act.lane === 'player' && act.status === 'in_progress'
  );
}

/**
 * Schedules a new activity starting at current `simEpochMs`.
 * NEVER advances the GameClock immediately.
 */
export function scheduleActivity(
  clock: GameClockState,
  params: {
    id?: string;
    type: ScheduledActivityType;
    lane: ScheduledActivityLane;
    title: string;
    durationSimMinutes: number;
    payload?: Record<string, unknown>;
  }
): { ok: true; clock: GameClockState; activity: ScheduledActivity } | { ok: false; reason: string } {
  if (params.lane === 'player' && hasActivePlayerActivity(clock)) {
    return { ok: false, reason: 'player_activity_in_progress' };
  }

  const duration = Math.max(1, Math.round(params.durationSimMinutes));
  const id = params.id ?? `act_${clock.simEpochMs}_${clock.nextActivitySeq}`;
  const activity: ScheduledActivity = {
    id,
    type: params.type,
    lane: params.lane,
    title: params.title,
    startedAtSimMs: clock.simEpochMs,
    durationSimMinutes: duration,
    completesAtSimMs: clock.simEpochMs + duration * ONE_MINUTE_MS,
    progress: 0,
    status: 'in_progress',
    payload: params.payload ?? {},
  };

  return {
    ok: true,
    activity,
    clock: {
      ...clock,
      scheduledActivities: [...clock.scheduledActivities, activity],
      nextActivitySeq: clock.nextActivitySeq + 1,
    },
  };
}

export interface ClockAdvanceResult {
  nextClock: GameClockState;
  completedActivities: ScheduledActivity[];
  daysCrossed: number;
  weeksCrossed: number;
  dailyResetsCrossed: string[];
}

/**
 * Advances `GameClockState` strictly in chronological order across:
 * 1) Every intermediate `ScheduledActivity.completesAtSimMs`
 * 2) Every intermediate midnight rollover boundary (`00:00:00` simulation time)
 *
 * Completely independent from real-world AI 5h/weekly quota timers.
 */
export function stepGameClockChronologically(
  clock: GameClockState,
  deltaSimMinutes: number,
  realNowMs = Date.now()
): ClockAdvanceResult {
  const safeMinutes = Number.isFinite(deltaSimMinutes) ? Math.max(0, deltaSimMinutes) : 0;
  if (safeMinutes <= 0) {
    return {
      nextClock: { ...clock, lastRealTickMs: realNowMs },
      completedActivities: [],
      daysCrossed: 0,
      weeksCrossed: 0,
      dailyResetsCrossed: [],
    };
  }

  let curSimMs = clock.simEpochMs;
  const targetSimMs = clock.simEpochMs + Math.round(safeMinutes * ONE_MINUTE_MS);
  let activities = clock.scheduledActivities.map((a) => ({ ...a }));
  const processedSet = new Set(clock.processedActivityIds);
  const completedInOrder: ScheduledActivity[] = [];
  const newHistory: CompletedActivityRecord[] = [];
  let daysCrossed = 0;
  let weeksCrossed = 0;
  const dailyResetsCrossed: string[] = [];

  while (curSimMs < targetSimMs) {
    const nextMidnight = getNextSimMidnightMs(curSimMs);
    const nextDailyReset = getNextDailyResetMs(curSimMs, BALANCE.dailyResetHour);
    let nextBoundary = targetSimMs;

    if (nextMidnight > curSimMs && nextMidnight <= targetSimMs) {
      nextBoundary = Math.min(nextBoundary, nextMidnight);
    }
    if (nextDailyReset > curSimMs && nextDailyReset <= targetSimMs) {
      nextBoundary = Math.min(nextBoundary, nextDailyReset);
    }

    for (const act of activities) {
      if (
        act.status === 'in_progress' &&
        act.completesAtSimMs > curSimMs &&
        act.completesAtSimMs <= targetSimMs
      ) {
        nextBoundary = Math.min(nextBoundary, act.completesAtSimMs);
      } else if (act.status === 'in_progress' && act.completesAtSimMs <= curSimMs) {
        nextBoundary = curSimMs;
      }
    }

    const prevView = simClockToCalendarView(curSimMs);
    const prevResetKey = getDailyResetDayKey(curSimMs, BALANCE.dailyResetHour);
    curSimMs = nextBoundary;
    const nextView = simClockToCalendarView(curSimMs);
    const nextResetKey = getDailyResetDayKey(curSimMs, BALANCE.dailyResetHour);

    if (nextView.totalDaysElapsed > prevView.totalDaysElapsed) {
      daysCrossed += nextView.totalDaysElapsed - prevView.totalDaysElapsed;
      if (nextView.week > prevView.week) {
        weeksCrossed += nextView.week - prevView.week;
      }
    }
    if (nextResetKey !== prevResetKey && !dailyResetsCrossed.includes(nextResetKey)) {
      dailyResetsCrossed.push(nextResetKey);
    }

    // Complete any activities whose completion timestamp has been reached
    const dueNow = activities
      .filter((a) => a.status === 'in_progress' && a.completesAtSimMs <= curSimMs)
      .sort((a, b) => a.completesAtSimMs - b.completesAtSimMs);

    for (const due of dueNow) {
      due.progress = 1;
      due.status = 'completed';
      if (!processedSet.has(due.id)) {
        processedSet.add(due.id);
        completedInOrder.push({ ...due });
        newHistory.push({
          id: due.id,
          type: due.type,
          lane: due.lane,
          title: due.title,
          startedAtSimMs: due.startedAtSimMs,
          completedAtSimMs: curSimMs,
          durationSimMinutes: due.durationSimMinutes,
          summary: String(due.payload.summary ?? due.title),
        });
      }
    }

    // Break safety if boundary didn't advance
    if (nextBoundary === targetSimMs) break;
  }

  // Update smooth progress on any still-running activities and prune old completed entries from active list
  const remainingActive = activities
    .filter((a) => a.status === 'in_progress')
    .map((a) => {
      const totalMs = Math.max(1, a.completesAtSimMs - a.startedAtSimMs);
      const elapsedMs = Math.max(0, curSimMs - a.startedAtSimMs);
      return {
        ...a,
        progress: Math.min(0.999, Math.max(0, elapsedMs / totalMs)),
      };
    });

  return {
    nextClock: {
      ...clock,
      simEpochMs: targetSimMs,
      elapsedSimMinutes:
        clock.elapsedSimMinutes + (targetSimMs - clock.simEpochMs) / ONE_MINUTE_MS,
      lastRealTickMs: realNowMs,
      scheduledActivities: remainingActive,
      completedHistory: [...newHistory.reverse(), ...clock.completedHistory].slice(0, 60),
      processedActivityIds: Array.from(processedSet).slice(-400),
    },
    completedActivities: completedInOrder,
    daysCrossed,
    weeksCrossed,
    dailyResetsCrossed,
  };
}
