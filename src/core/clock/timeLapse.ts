import { BALANCE } from '../../config/balance';
import type { GameState, ToastMessage } from '../../types/game';
import {
  ONE_MINUTE_MS,
  getNextDailyResetMs,
  setClockSpeed,
  simClockToCalendarView,
  type GameSpeedMultiplier,
} from './gameClock';

export type TimeLapseKind = 'plus_1h' | 'plus_2h' | 'plus_5h' | 'sleep' | 'custom';

export type TimeLapseAdvanceReason = 'fast_forward' | 'sleep';

/**
 * Cadence for incremental clock acceleration commits (~60 Hz / 16 ms).
 * Keeps +1h (~0.40m/step), +2h (~0.56m/step), and +5h (~0.96m/step) below
 * 1 simulated minute per step so the existing Game Clock visibly counts
 * through individual minutes and midnight date transitions smoothly.
 */
export const TIME_LAPSE_STEP_INTERVAL_MS = 16;

/**
 * Real-time animation target durations (milliseconds).
 * - +1h:   2.4s (target UX band: 2–3s)
 * - +2h:   3.4s (target UX band: 3–4s)
 * - +5h:   5.0s (target UX band: 4–6s)
 * - Sleep: 4.2s–6.5s scaled by sleep span (target UX band: 4–7s)
 */
export const TIME_LAPSE_REAL_DURATION_MS = {
  plus_1h: 2400,
  plus_2h: 3400,
  plus_5h: 5000,
  sleepMin: 4200,
  sleepMax: 6500,
  customMin: 2000,
  customMax: 6000,
} as const;

/**
 * Transient runtime-only Time-Lapse session state.
 * MUST NEVER be serialized into `GameState` or save files so that mid-Time-Lapse
 * saves always reflect the exact last committed simulation timestamp.
 */
export interface TimeLapseSession {
  id: string;
  kind: TimeLapseKind;
  reason: TimeLapseAdvanceReason;
  startSimEpochMs: number;
  targetSimEpochMs: number;
  totalSimMinutes: number;
  plannedDurationRealMs: number;
  startedRealMs: number;
  lastStepRealMs: number;
  previousPaused: boolean;
  previousSpeed: GameSpeedMultiplier;
  previousLastNonZeroSpeed: Exclude<GameSpeedMultiplier, 0>;
  stepsExecuted: number;
}

export type TimeLapseAdvanceFn = (
  state: GameState,
  simulatedMinutes: number,
  reason: TimeLapseAdvanceReason,
  realNowMs: number
) => {
  state: GameState;
  toast?: ToastMessage;
  error?: string;
};

export interface TimeLapseStepResult {
  nextState: GameState;
  nextSession: TimeLapseSession | null;
  completed: boolean;
  advancedSimMinutes: number;
  toast?: ToastMessage;
}

export interface TimeLapseCancelResult {
  nextState: GameState;
  advancedSimMinutes: number;
  remainingSimMinutes: number;
}

export interface TimeLapseView {
  kind: TimeLapseKind;
  progress01: number;
  percent: number;
  elapsedSimMinutes: number;
  remainingSimMinutes: number;
  totalSimMinutes: number;
  currentClock24: string;
  targetClock24: string;
  crossesDateBoundary: boolean;
}

export function inferTimeLapseKind(simMinutes: number): TimeLapseKind {
  const rounded = Math.round(simMinutes);
  if (rounded === 60) return 'plus_1h';
  if (rounded === 120) return 'plus_2h';
  if (rounded === 300) return 'plus_5h';
  return 'custom';
}

/**
 * Computes the exact destination timestamp (`simEpochMs`) for a Time-Lapse action.
 * For `'sleep'`, delegates strictly to `getNextDailyResetMs(..., dailyResetHour)`
 * so the target is always the next `08:00` strictly after `currentSimEpochMs`.
 */
export function computeTimeLapseTargetEpochMs(
  currentSimEpochMs: number,
  kind: TimeLapseKind,
  customSimMinutes?: number,
  dailyResetHour = BALANCE.dailyResetHour
): number {
  if (kind === 'sleep') {
    return getNextDailyResetMs(currentSimEpochMs, dailyResetHour);
  }
  const minutes =
    kind === 'plus_1h'
      ? 60
      : kind === 'plus_2h'
      ? 120
      : kind === 'plus_5h'
      ? 300
      : Math.max(0, customSimMinutes ?? 0);
  return currentSimEpochMs + Math.round(minutes * ONE_MINUTE_MS);
}

/**
 * Computes the real-time animation duration (ms) for a Time-Lapse action,
 * keeping every transition smooth, readable, and bounded.
 */
export function computeTimeLapseRealDurationMs(
  totalSimMinutes: number,
  kind: TimeLapseKind
): number {
  if (kind === 'plus_1h') return TIME_LAPSE_REAL_DURATION_MS.plus_1h;
  if (kind === 'plus_2h') return TIME_LAPSE_REAL_DURATION_MS.plus_2h;
  if (kind === 'plus_5h') return TIME_LAPSE_REAL_DURATION_MS.plus_5h;
  if (kind === 'sleep') {
    const hours = Math.max(0, totalSimMinutes / 60);
    const normalized = Math.max(0, Math.min(1, (hours - 1) / 23));
    return Math.round(
      TIME_LAPSE_REAL_DURATION_MS.sleepMin +
        normalized *
          (TIME_LAPSE_REAL_DURATION_MS.sleepMax - TIME_LAPSE_REAL_DURATION_MS.sleepMin)
    );
  }
  const hours = Math.max(0, totalSimMinutes / 60);
  const normalized = Math.max(0, Math.min(1, (hours - 0.5) / 11.5));
  return Math.round(
    TIME_LAPSE_REAL_DURATION_MS.customMin +
      normalized *
        (TIME_LAPSE_REAL_DURATION_MS.customMax - TIME_LAPSE_REAL_DURATION_MS.customMin)
  );
}

/**
 * Creates a new transient Time-Lapse session capturing the player's pre-existing
 * normal speed & pause state so it can be restored cleanly on completion or cancel.
 */
export function createTimeLapseSession(
  state: GameState,
  kind: TimeLapseKind,
  realNowMs = Date.now(),
  customSimMinutes?: number
): TimeLapseSession | null {
  const startSimEpochMs = state.gameClock.simEpochMs;
  const targetSimEpochMs = computeTimeLapseTargetEpochMs(
    startSimEpochMs,
    kind,
    customSimMinutes
  );
  const totalSimMs = targetSimEpochMs - startSimEpochMs;
  if (!Number.isFinite(totalSimMs) || totalSimMs <= 0) {
    return null;
  }

  const totalSimMinutes = totalSimMs / ONE_MINUTE_MS;
  const plannedDurationRealMs = computeTimeLapseRealDurationMs(totalSimMinutes, kind);
  const previousLastNonZeroSpeed: Exclude<GameSpeedMultiplier, 0> =
    state.gameClock.lastNonZeroSpeed ??
    (state.gameClock.speedMultiplier !== 0 ? state.gameClock.speedMultiplier : 1);

  return {
    id: `tl_${kind}_${realNowMs}_${startSimEpochMs}`,
    kind,
    reason: kind === 'sleep' ? 'sleep' : 'fast_forward',
    startSimEpochMs,
    targetSimEpochMs,
    totalSimMinutes,
    plannedDurationRealMs,
    startedRealMs: realNowMs,
    lastStepRealMs: realNowMs,
    previousPaused: state.gameClock.paused,
    previousSpeed: state.gameClock.speedMultiplier,
    previousLastNonZeroSpeed,
    stepsExecuted: 0,
  };
}

function restoreClockAfterTimeLapse(
  state: GameState,
  session: TimeLapseSession,
  realNowMs: number,
  overrideSpeed?: GameSpeedMultiplier
): GameState {
  if (overrideSpeed !== undefined) {
    return {
      ...state,
      gameClock: setClockSpeed(state.gameClock, overrideSpeed, realNowMs),
    };
  }
  const restoredSpeed: GameSpeedMultiplier = session.previousPaused
    ? 0
    : session.previousSpeed === 0
    ? session.previousLastNonZeroSpeed
    : session.previousSpeed;
  return {
    ...state,
    gameClock: {
      ...state.gameClock,
      paused: session.previousPaused,
      speedMultiplier: restoredSpeed,
      lastNonZeroSpeed: session.previousLastNonZeroSpeed,
      lastRealTickMs: realNowMs,
    },
  };
}

/**
 * Advances an active Time-Lapse session incrementally through the single authoritative
 * `advanceFn` (`advanceGameTime`). Guarantees:
 * - No floating-point drift (desired epoch derived directly from start -> target progress)
 * - Exact arrival at `session.targetSimEpochMs` with zero overshoot
 * - Sleep full energy restoration applied ONLY when reaching the 08:00 destination
 * - Clean restoration of previous normal speed / pause state on completion
 */
export function stepTimeLapseSession(
  state: GameState,
  session: TimeLapseSession,
  realNowMs: number,
  advanceFn: TimeLapseAdvanceFn
): TimeLapseStepResult {
  const safeNow = Math.max(realNowMs, session.lastStepRealMs);
  const elapsedRealMs = Math.max(0, safeNow - session.startedRealMs);
  const progress01 =
    session.plannedDurationRealMs <= 0
      ? 1
      : Math.max(0, Math.min(1, elapsedRealMs / session.plannedDurationRealMs));

  const totalSimMs = session.targetSimEpochMs - session.startSimEpochMs;
  const desiredEpochMs =
    progress01 >= 1
      ? session.targetSimEpochMs
      : Math.min(
          session.targetSimEpochMs,
          Math.round(session.startSimEpochMs + totalSimMs * progress01)
        );

  const curEpochMs = state.gameClock.simEpochMs;
  const stepMs = Math.max(0, desiredEpochMs - curEpochMs);

  let nextState = state;
  let toast: ToastMessage | undefined;

  if (stepMs > 0) {
    const res = advanceFn(nextState, stepMs / ONE_MINUTE_MS, session.reason, safeNow);
    nextState = res.state;
    toast = res.toast;
  }

  const reachedTarget =
    progress01 >= 1 || nextState.gameClock.simEpochMs >= session.targetSimEpochMs;

  if (reachedTarget) {
    // Final precision guard: if sub-ms rounding left a tiny gap < 1ms, ensure exact arrival
    const leftoverMs = session.targetSimEpochMs - nextState.gameClock.simEpochMs;
    if (leftoverMs > 0) {
      const finalRes = advanceFn(
        nextState,
        leftoverMs / ONE_MINUTE_MS,
        session.reason,
        safeNow
      );
      nextState = finalRes.state;
      if (finalRes.toast) toast = finalRes.toast;
    }

    // Apply intentional Sleep recovery strictly upon completing Sleep at the 08:00 target
    if (session.kind === 'sleep') {
      nextState = {
        ...nextState,
        calendar: {
          ...nextState.calendar,
          energy: BALANCE.maxEnergy,
          hoursRemaining: Math.max(
            nextState.calendar.hoursRemaining,
            BALANCE.hoursPerDay
          ),
        },
      };
    }

    nextState = restoreClockAfterTimeLapse(nextState, session, safeNow);
    return {
      nextState,
      nextSession: null,
      completed: true,
      advancedSimMinutes: Math.max(
        0,
        (nextState.gameClock.simEpochMs - curEpochMs) / ONE_MINUTE_MS
      ),
      toast,
    };
  }

  // Keep lastRealTickMs synced so normal clock never accumulates catch-up burst
  nextState = {
    ...nextState,
    gameClock: {
      ...nextState.gameClock,
      lastRealTickMs: safeNow,
    },
  };

  return {
    nextState,
    nextSession: {
      ...session,
      lastStepRealMs: safeNow,
      stepsExecuted: session.stepsExecuted + 1,
    },
    completed: false,
    advancedSimMinutes: Math.max(
      0,
      (nextState.gameClock.simEpochMs - curEpochMs) / ONE_MINUTE_MS
    ),
    toast,
  };
}

/**
 * Cancels an active Time-Lapse immediately at the current committed `simEpochMs`.
 * - NEVER rolls back already-processed events, income, expenses, or project progress.
 * - NEVER silently completes the remaining Time-Lapse duration.
 * - Restores pre-Time-Lapse speed/pause state (or applies `overrideSpeed` if triggered
 *   via Pause / 1x / 2x / 4x / 0.5x).
 */
export function cancelTimeLapseSession(
  state: GameState,
  session: TimeLapseSession,
  realNowMs = Date.now(),
  overrideSpeed?: GameSpeedMultiplier
): TimeLapseCancelResult {
  const nextState = restoreClockAfterTimeLapse(state, session, realNowMs, overrideSpeed);
  const committedEpochMs = nextState.gameClock.simEpochMs;
  const advancedSimMinutes = Math.max(
    0,
    (committedEpochMs - session.startSimEpochMs) / ONE_MINUTE_MS
  );
  const remainingSimMinutes = Math.max(
    0,
    (session.targetSimEpochMs - committedEpochMs) / ONE_MINUTE_MS
  );

  return {
    nextState,
    advancedSimMinutes,
    remainingSimMinutes,
  };
}

/**
 * Computes read-only HUD presentation data directly from committed `simEpochMs`.
 */
export function getTimeLapseView(
  session: TimeLapseSession,
  currentSimEpochMs: number
): TimeLapseView {
  const totalMs = Math.max(1, session.targetSimEpochMs - session.startSimEpochMs);
  const elapsedMs = Math.max(
    0,
    Math.min(totalMs, currentSimEpochMs - session.startSimEpochMs)
  );
  const progress01 = Math.max(0, Math.min(1, elapsedMs / totalMs));
  const curView = simClockToCalendarView(currentSimEpochMs);
  const targetView = simClockToCalendarView(session.targetSimEpochMs);

  return {
    kind: session.kind,
    progress01,
    percent: Math.round(progress01 * 100),
    elapsedSimMinutes: elapsedMs / ONE_MINUTE_MS,
    remainingSimMinutes: Math.max(0, (session.targetSimEpochMs - currentSimEpochMs) / ONE_MINUTE_MS),
    totalSimMinutes: session.totalSimMinutes,
    currentClock24: curView.formattedClock24,
    targetClock24: targetView.formattedClock24,
    crossesDateBoundary:
      curView.formattedDateDdMmYyyy !== targetView.formattedDateDdMmYyyy,
  };
}
