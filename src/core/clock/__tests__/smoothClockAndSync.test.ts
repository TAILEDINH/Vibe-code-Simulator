import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../../config/balance';
import {
  advanceGameTime,
  buyProviderSubscriptionAction,
  createInitialState,
  launchStudioProjectAction,
  setGameClockSpeed,
  startWorkShiftAction,
  tickGameSimulation,
  toggleGamePause,
} from '../../../engine/simulation';
import { computeHonestProjectCompletionPct } from '../../../components/ProjectDevWorkspace';
import { SUBSCRIPTION_PLAN_REGISTRY } from '../../ai';
import {
  STUDIO_IDEA_CATALOG,
  computeAuthoritativeProjectProgressPct,
} from '../../projects';
import {
  CLOCK_PULSE_INTERVAL_MS,
  ONE_MINUTE_MS,
  TIME_LAPSE_STEP_INTERVAL_MS,
  cancelTimeLapseSession,
  createTimeLapseSession,
  gameClockScheduler,
  getActiveSchedulerCount,
  shouldCommitSmoothClockTick,
  simClockToCalendarView,
  stepTimeLapseSession,
  type GameSpeedMultiplier,
} from '../index';
import type { GameState } from '../../../types/game';

function withSimEpoch(state: GameState, simEpochMs: number, realNowMs = simEpochMs): GameState {
  const view = simClockToCalendarView(simEpochMs);
  return {
    ...state,
    gameClock: {
      ...state.gameClock,
      simEpochMs,
      lastRealTickMs: realNowMs,
    },
    calendar: {
      ...state.calendar,
      week: view.week,
      dayOfWeek: view.dayOfWeek,
      totalDaysElapsed: view.totalDaysElapsed,
      hoursRemaining: BALANCE.hoursPerDay,
      energy: BALANCE.maxEnergy,
    },
  };
}

/**
 * Drives the exact runtime App.tsx normal-speed scheduler pipeline:
 * 50 ms pulses -> `shouldCommitSmoothClockTick` -> `tickGameSimulation`.
 * Records every visible minute change (`HH:MM`) and its exact real timestamp.
 */
function runHighResNormalSimulation(params: {
  initialState: GameState;
  startRealMs: number;
  durationRealMs: number;
  pulseIntervalMs?: number;
  jitterPatternMs?: number[];
}): {
  finalState: GameState;
  commitCount: number;
  minuteTransitions: Array<{
    realElapsedMs: number;
    prevClock: string;
    nextClock: string;
    minuteJump: number;
  }>;
  maxMinuteJump: number;
  meanMinuteIntervalMs: number;
} {
  let state = params.initialState;
  const startRealMs = params.startRealMs;
  const endRealMs = startRealMs + params.durationRealMs;
  const basePulse = params.pulseIntervalMs ?? CLOCK_PULSE_INTERVAL_MS;
  const jitter = params.jitterPatternMs;

  let curRealMs = startRealMs;
  let pulseIdx = 0;
  let commitCount = 0;
  const minuteTransitions: Array<{
    realElapsedMs: number;
    prevClock: string;
    nextClock: string;
    minuteJump: number;
  }> = [];

  let prevMinuteIndex = Math.floor(state.gameClock.simEpochMs / ONE_MINUTE_MS);
  let prevClockLabel = simClockToCalendarView(state.gameClock.simEpochMs).formattedClock24;

  while (curRealMs < endRealMs) {
    const stepMs = jitter ? jitter[pulseIdx % jitter.length]! : basePulse;
    pulseIdx += 1;
    curRealMs = Math.min(endRealMs, curRealMs + stepMs);

    const hasActiveProgress = state.gameClock.scheduledActivities.some(
      (a) => a.status === 'in_progress'
    );
    if (
      shouldCommitSmoothClockTick(state.gameClock, curRealMs, {
        hasActiveProgress,
        minActiveProgressCommitMs: 250,
      })
    ) {
      commitCount += 1;
      state = tickGameSimulation(state, curRealMs).state;
      const nextMinuteIndex = Math.floor(state.gameClock.simEpochMs / ONE_MINUTE_MS);
      if (nextMinuteIndex !== prevMinuteIndex) {
        const nextClockLabel = simClockToCalendarView(state.gameClock.simEpochMs).formattedClock24;
        minuteTransitions.push({
          realElapsedMs: curRealMs - startRealMs,
          prevClock: prevClockLabel,
          nextClock: nextClockLabel,
          minuteJump: nextMinuteIndex - prevMinuteIndex,
        });
        prevMinuteIndex = nextMinuteIndex;
        prevClockLabel = nextClockLabel;
      }
    }
  }

  const maxMinuteJump = minuteTransitions.reduce(
    (max, t) => Math.max(max, t.minuteJump),
    0
  );
  const intervals: number[] = [];
  for (let i = 0; i < minuteTransitions.length; i += 1) {
    const prevT = i === 0 ? 0 : minuteTransitions[i - 1]!.realElapsedMs;
    intervals.push(minuteTransitions[i]!.realElapsedMs - prevT);
  }
  const meanMinuteIntervalMs =
    intervals.length > 0
      ? intervals.reduce((sum, v) => sum + v, 0) / intervals.length
      : 0;

  return {
    finalState: state,
    commitCount,
    minuteTransitions,
    maxMinuteJump,
    meanMinuteIntervalMs,
  };
}

/**
 * Sets up a clean funded Demo state with an active Studio Project whose first active stage
 * has a deterministic duration (e.g. 60 sim min) so 1x/2x/4x timing can be verified cleanly.
 */
function createStateWithActiveProjectStage(
  simEpochMs: number,
  stageDurationSimMinutes: number
): { state: GameState; projectId: string; activityId: string; initialStage: string } {
  const base = withSimEpoch(createInitialState(simEpochMs, 'en'), simEpochMs, simEpochMs);
  const funded: GameState = {
    ...base,
    money: 5_000,
    aiCore: {
      ...base.aiCore,
      accounts: Object.fromEntries(
        Object.entries(base.aiCore.accounts).map(([id, acct]) => [
          id,
          {
            ...acct,
            budget: {
              ...acct.budget,
              prepaidCreditBalanceUsd:
                typeof acct.budget.prepaidCreditBalanceUsd === 'number'
                  ? Math.max(acct.budget.prepaidCreditBalanceUsd, 500)
                  : acct.budget.prepaidCreditBalanceUsd,
            },
          },
        ])
      ),
    },
  };

  let prepared = funded;
  const subPlan =
    Object.values(SUBSCRIPTION_PLAN_REGISTRY).find(
      (p) =>
        p.providerId === 'openai' &&
        p.billingModel === 'fixed_subscription' &&
        p.monthlyPrice >= 80
    ) ??
    Object.values(SUBSCRIPTION_PLAN_REGISTRY).find(
      (p) => p.billingModel === 'fixed_subscription' && p.monthlyPrice > 0
    )!;
  const bought = buyProviderSubscriptionAction(prepared, subPlan.id, undefined, simEpochMs);
  expect(bought.error).toBeUndefined();
  prepared = bought.state;

  const sub = Object.values(prepared.aiCore.subscriptions)[0]!;
  const websiteIdea = STUDIO_IDEA_CATALOG.find((i) => i.category === 'website')!;

  const launched = launchStudioProjectAction(
    prepared,
    {
      ideaId: websiteIdea.id,
      title: 'Clock Sync SaaS MVP',
      category: 'website',
      vision: 'Deterministic smooth-clock sync test project',
      targetAudience: 'Indie founders',
      coreFeatures: ['Landing page', 'Dashboard'],
      visualDirection: 'Warm Minimal',
      priority: 'balanced',
      scope: 'mvp',
      monetizationModel: 'advertising',
      qualityTarget: 75,
      deadlineDays: 6,
      budgetUsd: 0,
      providerId: sub.providerId,
      accountId: sub.accountId,
      subscriptionInstanceId: sub.id,
      mainModelId: sub.selectedModelId,
      useRouterPolicy: false,
      autonomyMode: 'autonomous',
      teamRoles: ['planner', 'designer', 'coder', 'qa'],
    },
    simEpochMs
  );

  expect(launched.error).toBeUndefined();
  const project = launched.state.studioProjects[0]!;
  expect(project).toBeDefined();

  const stageAct = launched.state.gameClock.scheduledActivities.find(
    (a) => a.status === 'in_progress' && a.payload?.studioProjectId === project.id
  )!;
  expect(stageAct).toBeDefined();

  // Normalize this active stage's duration to exact `stageDurationSimMinutes` for controlled testing
  const normalizedClock = {
    ...launched.state.gameClock,
    scheduledActivities: launched.state.gameClock.scheduledActivities.map((a) =>
      a.id === stageAct.id
        ? {
            ...a,
            startedAtSimMs: simEpochMs,
            durationSimMinutes: stageDurationSimMinutes,
            completesAtSimMs: simEpochMs + stageDurationSimMinutes * ONE_MINUTE_MS,
            progress: 0,
          }
        : a
    ),
  };

  return {
    state: {
      ...launched.state,
      gameClock: normalizedClock,
    },
    projectId: project.id,
    activityId: stageAct.id,
    initialStage: project.state,
  };
}

describe('Smooth Game Clock, True 2x/4x Speed & Synchronized Simulation', () => {
  describe('1. High-resolution normal speed (1x / 2x / 4x) 10-second controlled tests', () => {
    it('1x advances exactly 10 sim min in 10 real sec with +1 min every ~1000 ms (max jump = 1)', () => {
      const t0 = Date.UTC(2026, 6, 7, 10, 0, 0);
      const startState = setGameClockSpeed(
        withSimEpoch(createInitialState(t0, 'en'), t0, t0),
        1,
        t0
      );

      const res = runHighResNormalSimulation({
        initialState: startState,
        startRealMs: t0,
        durationRealMs: 10_000,
      });

      const elapsedSimMin =
        (res.finalState.gameClock.simEpochMs - t0) / ONE_MINUTE_MS;
      expect(elapsedSimMin).toBe(10);
      expect(simClockToCalendarView(res.finalState.gameClock.simEpochMs).formattedClock24).toBe(
        '10:10'
      );
      expect(res.minuteTransitions).toHaveLength(10);
      expect(res.maxMinuteJump).toBe(1);
      expect(res.meanMinuteIntervalMs).toBeCloseTo(1000, 1);
      expect(res.minuteTransitions.map((m) => m.nextClock)).toEqual([
        '10:01',
        '10:02',
        '10:03',
        '10:04',
        '10:05',
        '10:06',
        '10:07',
        '10:08',
        '10:09',
        '10:10',
      ]);
    });

    it('2x advances exactly 20 sim min in 10 real sec with +1 min every ~500 ms (NEVER jumping +2m)', () => {
      const t0 = Date.UTC(2026, 6, 7, 10, 0, 0);
      const startState = setGameClockSpeed(
        withSimEpoch(createInitialState(t0, 'en'), t0, t0),
        2,
        t0
      );

      const res = runHighResNormalSimulation({
        initialState: startState,
        startRealMs: t0,
        durationRealMs: 10_000,
      });

      const elapsedSimMin =
        (res.finalState.gameClock.simEpochMs - t0) / ONE_MINUTE_MS;
      expect(elapsedSimMin).toBe(20);
      expect(simClockToCalendarView(res.finalState.gameClock.simEpochMs).formattedClock24).toBe(
        '10:20'
      );
      expect(res.minuteTransitions).toHaveLength(20);
      expect(res.maxMinuteJump).toBe(1);
      expect(res.meanMinuteIntervalMs).toBeCloseTo(500, 1);
      expect(res.minuteTransitions.slice(0, 6).map((m) => m.nextClock)).toEqual([
        '10:01',
        '10:02',
        '10:03',
        '10:04',
        '10:05',
        '10:06',
      ]);
    });

    it('4x advances exactly 40 sim min in 10 real sec with +1 min every ~250 ms (NEVER jumping +4m)', () => {
      const t0 = Date.UTC(2026, 6, 7, 10, 0, 0);
      const startState = setGameClockSpeed(
        withSimEpoch(createInitialState(t0, 'en'), t0, t0),
        4,
        t0
      );

      const res = runHighResNormalSimulation({
        initialState: startState,
        startRealMs: t0,
        durationRealMs: 10_000,
      });

      const elapsedSimMin =
        (res.finalState.gameClock.simEpochMs - t0) / ONE_MINUTE_MS;
      expect(elapsedSimMin).toBe(40);
      expect(simClockToCalendarView(res.finalState.gameClock.simEpochMs).formattedClock24).toBe(
        '10:40'
      );
      expect(res.minuteTransitions).toHaveLength(40);
      expect(res.maxMinuteJump).toBe(1);
      expect(res.meanMinuteIntervalMs).toBeCloseTo(250, 1);
      expect(res.minuteTransitions.slice(0, 8).map((m) => m.nextClock)).toEqual([
        '10:01',
        '10:02',
        '10:03',
        '10:04',
        '10:05',
        '10:06',
        '10:07',
        '10:08',
      ]);
    });

    it('remains drift-free under OS timer jitter (+/- 15 ms) at 1x, 2x, and 4x', () => {
      const jitterPattern = [43, 61, 47, 54, 38, 63, 49, 45];
      const cases: Array<{ speed: GameSpeedMultiplier; expectedMin: number }> = [
        { speed: 1, expectedMin: 10 },
        { speed: 2, expectedMin: 20 },
        { speed: 4, expectedMin: 40 },
      ];

      for (const tc of cases) {
        const t0 = Date.UTC(2026, 6, 7, 10, 0, 0);
        const startState = setGameClockSpeed(
          withSimEpoch(createInitialState(t0, 'en'), t0, t0),
          tc.speed,
          t0
        );
        const res = runHighResNormalSimulation({
          initialState: startState,
          startRealMs: t0,
          durationRealMs: 10_000,
          jitterPatternMs: jitterPattern,
        });
        const elapsedSimMin =
          (res.finalState.gameClock.simEpochMs - t0) / ONE_MINUTE_MS;
        expect(elapsedSimMin).toBeCloseTo(tc.expectedMin, 4);
        expect(res.maxMinuteJump).toBe(1);
        expect(res.minuteTransitions).toHaveLength(tc.expectedMin);
      }
    });

    it('preserves fractional simulated time seamlessly across mid-minute speed switches (1x -> 2x -> 4x -> Pause -> Resume)', () => {
      const t0 = Date.UTC(2026, 6, 7, 10, 0, 0);
      let state = setGameClockSpeed(
        withSimEpoch(createInitialState(t0, 'en'), t0, t0),
        1,
        t0
      );

      // 350 ms at 1x -> 0.35 sim min (21,000 sim ms)
      state = setGameClockSpeed(state, 2, t0 + 350);
      expect(state.gameClock.simEpochMs - t0).toBe(21_000);

      // 325 ms at 2x -> 0.65 sim min (39,000 sim ms) -> exact 1.00 sim min (10:01)
      state = setGameClockSpeed(state, 4, t0 + 675);
      expect(state.gameClock.simEpochMs - t0).toBe(60_000);
      expect(simClockToCalendarView(state.gameClock.simEpochMs).formattedClock24).toBe('10:01');

      // 250 ms at 4x -> 1.00 sim min (60,000 sim ms) -> exact 2.00 sim min (10:02)
      state = toggleGamePause(state, t0 + 925);
      expect(state.gameClock.paused).toBe(true);
      expect(state.gameClock.simEpochMs - t0).toBe(120_000);

      // Stay paused for 10 real seconds -> 0 simulated advance
      const pausedTick = tickGameSimulation(state, t0 + 10_925);
      expect(pausedTick.state).toBe(state);
      expect(pausedTick.state.gameClock.simEpochMs - t0).toBe(120_000);

      // Resume -> remembers 4x and advances +1 sim min in 250 ms
      state = toggleGamePause(state, t0 + 10_925);
      expect(state.gameClock.paused).toBe(false);
      expect(state.gameClock.speedMultiplier).toBe(4);
      state = tickGameSimulation(state, t0 + 11_175).state;
      expect(state.gameClock.simEpochMs - t0).toBe(180_000);
      expect(simClockToCalendarView(state.gameClock.simEpochMs).formattedClock24).toBe('10:03');
    });
  });

  describe('2. Deterministic 60-sim-minute Job acceleration (1x / 2x / 4x) & single payment', () => {
    const run60MinJobAtSpeed = (speed: Exclude<GameSpeedMultiplier, 0>) => {
      const t0 = Date.UTC(2026, 6, 7, 10, 0, 0);
      let state = setGameClockSpeed(
        withSimEpoch(createInitialState(t0, 'en'), t0, t0),
        speed,
        t0
      );
      const moneyBefore = state.money;

      const started = startWorkShiftAction(state, 'gig_data_entry', t0);
      expect(started.error).toBeUndefined();
      state = started.state;

      // Normalize the active work_shift to exact 60 simulated minutes for controlled 60s / 30s / 15s test
      const shiftAct = state.gameClock.scheduledActivities.find(
        (a) => a.type === 'work_shift' && a.status === 'in_progress'
      )!;
      expect(shiftAct).toBeDefined();
      state = {
        ...state,
        gameClock: {
          ...state.gameClock,
          scheduledActivities: state.gameClock.scheduledActivities.map((a) =>
            a.id === shiftAct.id
              ? {
                  ...a,
                  startedAtSimMs: t0,
                  durationSimMinutes: 60,
                  completesAtSimMs: t0 + 60 * ONE_MINUTE_MS,
                  progress: 0,
                }
              : a
          ),
        },
      };

      let curRealMs = t0;
      let completedAtRealElapsedMs: number | null = null;
      const progressSamples: number[] = [];

      for (let i = 0; i < 2000; i += 1) {
        curRealMs += CLOCK_PULSE_INTERVAL_MS;
        const hasActiveProgress = state.gameClock.scheduledActivities.some(
          (a) => a.status === 'in_progress'
        );
        if (
          shouldCommitSmoothClockTick(state.gameClock, curRealMs, {
            hasActiveProgress,
            minActiveProgressCommitMs: 250,
          })
        ) {
          state = tickGameSimulation(state, curRealMs).state;
          const active = state.gameClock.scheduledActivities.find(
            (a) => a.id === shiftAct.id
          );
          if (active) {
            progressSamples.push(active.progress);
          } else if (completedAtRealElapsedMs === null) {
            completedAtRealElapsedMs = curRealMs - t0;
            break;
          }
        }
      }

      // Extra ticks after completion must NOT double-pay!
      const moneyAtCompletion = state.money;
      state = tickGameSimulation(state, curRealMs + 5_000).state;

      return {
        completedAtRealElapsedMs,
        simMinutesElapsedAtCompletion:
          (state.gameClock.simEpochMs - t0) / ONE_MINUTE_MS,
        moneyGained: moneyAtCompletion - moneyBefore,
        moneyAfterExtraTicks: state.money - moneyBefore,
        progressSamples,
        processedIds: state.gameClock.processedActivityIds,
        shiftId: shiftAct.id,
      };
    };

    it('completes a 60-sim-min job in 60s at 1x, 30s at 2x, and 15s at 4x with payment credited exactly once', () => {
      const r1 = run60MinJobAtSpeed(1);
      const r2 = run60MinJobAtSpeed(2);
      const r4 = run60MinJobAtSpeed(4);

      expect(r1.completedAtRealElapsedMs).toBe(60_000);
      expect(r2.completedAtRealElapsedMs).toBe(30_000);
      expect(r4.completedAtRealElapsedMs).toBe(15_000);

      for (const r of [r1, r2, r4]) {
        expect(r.moneyGained).toBeGreaterThan(0);
        expect(r.moneyAfterExtraTicks).toBe(r.moneyGained);
        expect(r.processedIds).toContain(r.shiftId);
        // Progress advanced smoothly across multiple monotonic intermediate samples
        expect(r.progressSamples.length).toBeGreaterThanOrEqual(20);
        for (let i = 1; i < r.progressSamples.length; i += 1) {
          expect(r.progressSamples[i]!).toBeGreaterThanOrEqual(r.progressSamples[i - 1]!);
        }
      }
      // Identical wage across all speeds
      expect(r2.moneyGained).toBe(r1.moneyGained);
      expect(r4.moneyGained).toBe(r1.moneyGained);
    });
  });

  describe('3. Deterministic 60-sim-minute Product Development acceleration & progress sync (1x / 2x / 4x)', () => {
    const run60MinStageAtSpeed = (speed: Exclude<GameSpeedMultiplier, 0>) => {
      const t0 = Date.UTC(2026, 6, 7, 10, 0, 0);
      const setup = createStateWithActiveProjectStage(t0, 60);
      let state = setGameClockSpeed(setup.state, speed, t0);

      let curRealMs = t0;
      let completedAtRealElapsedMs: number | null = null;
      const storedPctHistory: number[] = [];
      let maxSyncMismatch = 0;

      for (let i = 0; i < 2000; i += 1) {
        curRealMs += CLOCK_PULSE_INTERVAL_MS;
        const hasActiveProgress = state.gameClock.scheduledActivities.some(
          (a) => a.status === 'in_progress'
        );
        if (
          shouldCommitSmoothClockTick(state.gameClock, curRealMs, {
            hasActiveProgress,
            minActiveProgressCommitMs: 250,
          })
        ) {
          state = tickGameSimulation(state, curRealMs).state;
          const proj = state.studioProjects.find((p) => p.id === setup.projectId)!;
          const liveTasks = state.gameClock.scheduledActivities.filter(
            (a) => a.status === 'in_progress' && a.payload?.studioProjectId === proj.id
          );
          const stageStillActive = liveTasks.some((a) => a.id === setup.activityId);

          if (stageStillActive) {
            const displayedPct = computeHonestProjectCompletionPct(proj, liveTasks);
            const authoritativePct = computeAuthoritativeProjectProgressPct(proj, liveTasks);
            maxSyncMismatch = Math.max(
              maxSyncMismatch,
              Math.abs(proj.progressPct - displayedPct),
              Math.abs(proj.progressPct - authoritativePct)
            );
            storedPctHistory.push(proj.progressPct);
          } else if (completedAtRealElapsedMs === null) {
            completedAtRealElapsedMs = curRealMs - t0;
            break;
          }
        }
      }

      const finalProj = state.studioProjects.find((p) => p.id === setup.projectId)!;
      return {
        completedAtRealElapsedMs,
        initialStage: setup.initialStage,
        nextStage: finalProj.state,
        storedPctHistory,
        maxSyncMismatch,
      };
    };

    it('completes a 60-sim-min development stage in 60s at 1x, 30s at 2x, and 15s at 4x with stored === displayed progress', () => {
      const p1 = run60MinStageAtSpeed(1);
      const p2 = run60MinStageAtSpeed(2);
      const p4 = run60MinStageAtSpeed(4);

      expect(p1.completedAtRealElapsedMs).toBe(60_000);
      expect(p2.completedAtRealElapsedMs).toBe(30_000);
      expect(p4.completedAtRealElapsedMs).toBe(15_000);

      for (const p of [p1, p2, p4]) {
        expect(p.nextStage).not.toBe(p.initialStage);
        // Stored progressPct strictly equals displayed progressPct on every tick
        expect(p.maxSyncMismatch).toBe(0);
        // Stored progressPct visibly progressed mid-stage rather than staying frozen!
        expect(p.storedPctHistory[p.storedPctHistory.length - 1]!).toBeGreaterThan(
          p.storedPctHistory[0]!
        );
      }
    });

    it('does NOT prematurely complete a 90-sim-min stage when Fast Forward (+1h) ends', () => {
      const t0 = Date.UTC(2026, 6, 7, 10, 0, 0);
      const setup = createStateWithActiveProjectStage(t0, 90);
      let state = setup.state;

      const session = createTimeLapseSession(state, 'plus_1h', t0)!;
      let active: typeof session | null = session;
      let now = t0;

      while (active) {
        now += TIME_LAPSE_STEP_INTERVAL_MS;
        const step = stepTimeLapseSession(state, active, now, advanceGameTime);
        state = step.nextState;
        active = step.nextSession;
      }

      expect(state.gameClock.simEpochMs).toBe(t0 + 60 * ONE_MINUTE_MS);
      const proj = state.studioProjects.find((p) => p.id === setup.projectId)!;
      const stageAct = state.gameClock.scheduledActivities.find(
        (a) => a.id === setup.activityId && a.status === 'in_progress'
      );
      // Stage MUST still be in progress at ~66.7% (30 sim min left), NOT falsely completed!
      expect(stageAct).toBeDefined();
      expect(stageAct!.progress).toBeCloseTo(60 / 90, 2);
      expect(proj.state).toBe(setup.initialStage);
      expect(proj.progressPct).toBe(computeHonestProjectCompletionPct(proj, [stageAct!]));
      expect(proj.progressPct).toBeGreaterThan(4);
    });
  });

  describe('4. Fast Forward (+1h / +2h / +5h) & Sleep synchronized simulation', () => {
    it('+1h, +2h, and +5h advance every single game minute smoothly (max minute jump <= 1) and synchronize jobs/projects/midnight', () => {
      const cases = [
        { kind: 'plus_1h' as const, expectedMin: 60 },
        { kind: 'plus_2h' as const, expectedMin: 120 },
        { kind: 'plus_5h' as const, expectedMin: 300 },
      ];

      for (const tc of cases) {
        const t0 = Date.UTC(2026, 6, 7, 23, 30, 0);
        let state = withSimEpoch(createInitialState(t0, 'en'), t0, t0);
        const session = createTimeLapseSession(state, tc.kind, t0)!;
        let active: typeof session | null = session;
        let now = t0;
        let prevMinIdx = Math.floor(state.gameClock.simEpochMs / ONE_MINUTE_MS);
        let maxJump = 0;
        let visibleMinuteChanges = 0;

        while (active) {
          now += TIME_LAPSE_STEP_INTERVAL_MS;
          const step = stepTimeLapseSession(state, active, now, advanceGameTime);
          state = step.nextState;
          active = step.nextSession;
          const nextMinIdx = Math.floor(state.gameClock.simEpochMs / ONE_MINUTE_MS);
          if (nextMinIdx > prevMinIdx) {
            maxJump = Math.max(maxJump, nextMinIdx - prevMinIdx);
            visibleMinuteChanges += 1;
            prevMinIdx = nextMinIdx;
          }
        }

        expect(state.gameClock.simEpochMs).toBe(t0 + tc.expectedMin * ONE_MINUTE_MS);
        expect(maxJump).toBe(1);
        expect(visibleMinuteChanges).toBe(tc.expectedMin);
        // Crossed midnight (23:30 -> next day) cleanly once
        expect(state.calendar.totalDaysElapsed).toBe(
          simClockToCalendarView(t0).totalDaysElapsed + 1
        );
      }
    });

    it('Fast Forward (+1h) completes a 60-sim-min job and advances an active project stage in lockstep, with clean cancellation', () => {
      const t0 = Date.UTC(2026, 6, 7, 10, 0, 0);
      const setup = createStateWithActiveProjectStage(t0, 60);
      let state = setup.state;

      const shiftRes = startWorkShiftAction(state, 'gig_data_entry', t0);
      expect(shiftRes.error).toBeUndefined();
      state = shiftRes.state;
      const shiftAct = state.gameClock.scheduledActivities.find(
        (a) => a.type === 'work_shift' && a.status === 'in_progress'
      )!;
      // Set job to exact 60 sim minutes
      state = {
        ...state,
        gameClock: {
          ...state.gameClock,
          scheduledActivities: state.gameClock.scheduledActivities.map((a) =>
            a.id === shiftAct.id
              ? { ...a, durationSimMinutes: 60, completesAtSimMs: t0 + 60 * ONE_MINUTE_MS }
              : a
          ),
        },
      };

      const moneyBefore = state.money;
      const session = createTimeLapseSession(state, 'plus_1h', t0)!;

      // Run halfway (~50%), then verify partial progress & cancellation preservation
      let midState = state;
      let midSession: typeof session | null = session;
      let midNow = t0;
      for (let i = 0; i < 75 && midSession; i += 1) {
        midNow += TIME_LAPSE_STEP_INTERVAL_MS;
        const step = stepTimeLapseSession(midState, midSession, midNow, advanceGameTime);
        midState = step.nextState;
        midSession = step.nextSession;
      }
      expect(midSession).not.toBeNull();
      const cancelled = cancelTimeLapseSession(midState, midSession!, midNow, 1);
      expect(cancelled.advancedSimMinutes).toBeGreaterThan(20);
      expect(cancelled.advancedSimMinutes).toBeLessThan(40);
      expect(cancelled.remainingSimMinutes).toBeGreaterThan(20);
      // Neither job nor project falsely completed on mid-cancel
      expect(
        cancelled.nextState.gameClock.scheduledActivities.some(
          (a) => a.id === shiftAct.id && a.status === 'in_progress'
        )
      ).toBe(true);

      // Now run a fresh +1h to completion -> both job and 60-min stage complete cleanly!
      let fullState = state;
      let fullSession: typeof session | null = session;
      let fullNow = t0;
      while (fullSession) {
        fullNow += TIME_LAPSE_STEP_INTERVAL_MS;
        const step = stepTimeLapseSession(fullState, fullSession, fullNow, advanceGameTime);
        fullState = step.nextState;
        fullSession = step.nextSession;
      }

      expect(fullState.gameClock.simEpochMs).toBe(t0 + 60 * ONE_MINUTE_MS);
      expect(fullState.money).toBeGreaterThan(moneyBefore);
      expect(fullState.gameClock.processedActivityIds).toContain(shiftAct.id);
      const completedProj = fullState.studioProjects.find((p) => p.id === setup.projectId)!;
      expect(completedProj.state).not.toBe(setup.initialStage);
    });

    it('Sleep handles all 5 canonical next-08:00 edge cases accurately and advances active simulation', () => {
      const cases = [
        {
          label: 'Jul 7 23:00 -> Jul 8 08:00',
          start: Date.UTC(2026, 6, 7, 23, 0, 0),
          expected: Date.UTC(2026, 6, 8, 8, 0, 0),
        },
        {
          label: 'Jul 8 00:45 -> Jul 8 08:00',
          start: Date.UTC(2026, 6, 8, 0, 45, 0),
          expected: Date.UTC(2026, 6, 8, 8, 0, 0),
        },
        {
          label: 'Jul 8 07:45 -> Jul 8 08:00',
          start: Date.UTC(2026, 6, 8, 7, 45, 0),
          expected: Date.UTC(2026, 6, 8, 8, 0, 0),
        },
        {
          label: 'Jul 8 08:00 -> Jul 9 08:00',
          start: Date.UTC(2026, 6, 8, 8, 0, 0),
          expected: Date.UTC(2026, 6, 9, 8, 0, 0),
        },
        {
          label: 'Jul 8 23:30 -> Jul 9 08:00',
          start: Date.UTC(2026, 6, 8, 23, 30, 0),
          expected: Date.UTC(2026, 6, 9, 8, 0, 0),
        },
      ];

      for (const tc of cases) {
        let state = withSimEpoch(createInitialState(tc.start, 'en'), tc.start, tc.start);
        state = {
          ...state,
          calendar: { ...state.calendar, energy: 25 },
        };
        const session = createTimeLapseSession(state, 'sleep', tc.start)!;
        expect(session.targetSimEpochMs).toBe(tc.expected);

        let active: typeof session | null = session;
        let now = tc.start;
        while (active) {
          now += TIME_LAPSE_STEP_INTERVAL_MS;
          const step = stepTimeLapseSession(state, active, now, advanceGameTime);
          state = step.nextState;
          active = step.nextSession;
        }

        expect(state.gameClock.simEpochMs, tc.label).toBe(tc.expected);
        expect(state.calendar.energy, tc.label).toBe(BALANCE.maxEnergy);
      }
    });

    it('keeps a single authoritative scheduler active when both high-res and 1 Hz macro listeners subscribe', () => {
      const startCount = getActiveSchedulerCount();
      const u1 = gameClockScheduler.subscribe(() => {});
      const u2 = gameClockScheduler.subscribeMacro1Hz(() => {});
      expect(getActiveSchedulerCount()).toBe(1);
      expect(gameClockScheduler.getSubscriberCount()).toBeGreaterThanOrEqual(2);
      u1();
      expect(getActiveSchedulerCount()).toBe(1);
      u2();
      expect(getActiveSchedulerCount()).toBe(startCount);
    });
  });
});
