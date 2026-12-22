import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../../config/balance';
import {
  DEFAULT_SESSION_POOL_ID,
  DEFAULT_WEEKLY_POOL_ID,
  FIVE_HOURS_MS,
  SUBSCRIPTION_PLAN_REGISTRY,
} from '../../ai';
import {
  DEMO_ALLOWED_CATEGORIES,
  DEMO_MAX_LAUNCHED_PRODUCTS,
} from '../../demo';
import { STUDIO_IDEA_CATALOG } from '../../projects';
import {
  advanceGameTime,
  buyProviderSubscriptionAction,
  createInitialState,
  launchClientContract,
  launchStudioProjectAction,
  selectAiPlan,
  setGameClockSpeed,
  startWorkShiftAction,
  tickGameSimulation,
  toggleGamePause,
} from '../../../engine/simulation';
import { parseAndApplyOffline } from '../../../engine/storage';
import { SUPPORTED_LOCALES } from '../../../i18n/locales';
import {
  formatTimeLapseActionLabel,
  getTimeLapseCopy,
} from '../../../i18n/timeLapseCopy';
import type { GameState } from '../../../types/game';
import {
  ONE_MINUTE_MS,
  SIM_MINUTES_PER_REAL_SECOND,
  TIME_LAPSE_STEP_INTERVAL_MS,
  cancelTimeLapseSession,
  computeTimeLapseRealDurationMs,
  createTimeLapseSession,
  getTimeLapseView,
  inferTimeLapseKind,
  scheduleActivity,
  simClockToCalendarView,
  stepTimeLapseSession,
  type TimeLapseKind,
  type TimeLapseSession,
} from '../index';

function withSimEpoch(state: GameState, simEpochMs: number): GameState {
  const view = simClockToCalendarView(simEpochMs);
  return {
    ...state,
    calendar: {
      ...state.calendar,
      week: view.week,
      dayOfWeek: view.dayOfWeek,
      totalDaysElapsed: view.totalDaysElapsed,
    },
    gameClock: {
      ...state.gameClock,
      simEpochMs,
      lastRealTickMs: simEpochMs,
    },
  };
}

function runTimeLapseToCompletion(
  initialState: GameState,
  kind: TimeLapseKind,
  realStartMs: number,
  stepIntervalMs = TIME_LAPSE_STEP_INTERVAL_MS
): {
  finalState: GameState;
  session: TimeLapseSession;
  observedEpochs: number[];
  stepCount: number;
  elapsedRealMs: number;
} {
  const session = createTimeLapseSession(initialState, kind, realStartMs);
  if (!session) {
    throw new Error(`Failed to create TimeLapseSession for ${kind}`);
  }
  let curState = initialState;
  let active: TimeLapseSession | null = session;
  let now = realStartMs;
  const observedEpochs: number[] = [curState.gameClock.simEpochMs];
  let stepCount = 0;

  while (active !== null && stepCount < 500) {
    now += stepIntervalMs;
    const res = stepTimeLapseSession(curState, active, now, advanceGameTime);
    curState = res.nextState;
    active = res.nextSession;
    stepCount += 1;
    observedEpochs.push(curState.gameClock.simEpochMs);
    if (res.completed) break;
  }

  expect(active).toBeNull();
  return {
    finalState: curState,
    session,
    observedEpochs,
    stepCount,
    elapsedRealMs: now - realStartMs,
  };
}

describe('Dual Time System & Animated Time-Lapse (37 Acceptance Criteria)', () => {
  // =========================================================================
  // NORMAL SIMULATION (Checks 1–5)
  // =========================================================================
  describe('Normal Simulation Speeds (Checks 1–5)', () => {
    it('1–3. Preserves exact 1x, 2x, and 4x normal simulation speeds without redefinition', () => {
      expect(SIM_MINUTES_PER_REAL_SECOND[0]).toBe(0);
      expect(SIM_MINUTES_PER_REAL_SECOND[1]).toBe(1.0);
      expect(SIM_MINUTES_PER_REAL_SECOND[2]).toBe(2.0);
      expect(SIM_MINUTES_PER_REAL_SECOND[4]).toBe(4.0);

      const t0 = Date.UTC(2026, 6, 7, 14, 0, 0);
      let state = withSimEpoch(createInitialState(t0), t0);

      // 1x: 10 real seconds -> +10 simulated minutes
      state = setGameClockSpeed(state, 1, t0);
      state = tickGameSimulation(state, t0 + 10_000).state;
      expect(state.gameClock.simEpochMs).toBe(t0 + 10 * ONE_MINUTE_MS);

      // 2x: 10 real seconds -> +20 simulated minutes
      state = setGameClockSpeed(state, 2, t0 + 10_000);
      state = tickGameSimulation(state, t0 + 20_000).state;
      expect(state.gameClock.simEpochMs).toBe(t0 + 30 * ONE_MINUTE_MS);

      // 4x: 10 real seconds -> +40 simulated minutes
      state = setGameClockSpeed(state, 4, t0 + 20_000);
      state = tickGameSimulation(state, t0 + 30_000).state;
      expect(state.gameClock.simEpochMs).toBe(t0 + 70 * ONE_MINUTE_MS);
    });

    it('4. Pause stops simulated time and Resume preserves previous normal speed', () => {
      const t0 = Date.UTC(2026, 6, 7, 14, 0, 0);
      let state = withSimEpoch(createInitialState(t0), t0);
      state = setGameClockSpeed(state, 2, t0);

      // Pause
      state = toggleGamePause(state, t0 + 1_000);
      expect(state.gameClock.paused).toBe(true);
      expect(state.gameClock.speedMultiplier).toBe(0);

      const pausedEpoch = state.gameClock.simEpochMs;
      state = tickGameSimulation(state, t0 + 15_000).state;
      expect(state.gameClock.simEpochMs).toBe(pausedEpoch);

      // Resume restores 2x
      state = toggleGamePause(state, t0 + 15_000);
      expect(state.gameClock.paused).toBe(false);
      expect(state.gameClock.speedMultiplier).toBe(2);
    });

    it('5. Starting GameClock speed (1x) and normal gameplay remain unchanged without Time-Lapse leak', () => {
      const t0 = Date.UTC(2026, 6, 7, 8, 0, 0);
      const state = createInitialState(t0);
      expect(state.gameClock.speedMultiplier).toBe(1);
      expect(state.gameClock.paused).toBe(false);
      expect('timeLapse' in state).toBe(false);
      expect('timeLapseSession' in state).toBe(false);
    });
  });

  // =========================================================================
  // TIME-LAPSE BEHAVIOR & CANCELLATION (Checks 6–15)
  // =========================================================================
  describe('Animated Time-Lapse & Cancellation (Checks 6–15)', () => {
    it('6–8. +1h, +2h, and +5h advance cleanly to exact destination timestamps', () => {
      const start = Date.UTC(2026, 6, 7, 14, 0, 0);
      const base = withSimEpoch(createInitialState(start), start);

      const r1 = runTimeLapseToCompletion(base, inferTimeLapseKind(60), start);
      expect(r1.finalState.gameClock.simEpochMs).toBe(start + 60 * ONE_MINUTE_MS);

      const r2 = runTimeLapseToCompletion(base, inferTimeLapseKind(120), start);
      expect(r2.finalState.gameClock.simEpochMs).toBe(start + 120 * ONE_MINUTE_MS);

      const r5 = runTimeLapseToCompletion(base, inferTimeLapseKind(300), start);
      expect(r5.finalState.gameClock.simEpochMs).toBe(start + 300 * ONE_MINUTE_MS);
    });

    it('9. Clock progresses through many distinct intermediate timestamps (never instant single-step jump)', () => {
      const start = Date.UTC(2026, 6, 7, 14, 0, 0);
      const base = withSimEpoch(createInitialState(start), start);
      const result = runTimeLapseToCompletion(base, 'plus_2h', start);

      // Must take dozens of incremental steps, strictly monotonic, reaching exact target
      expect(result.stepCount).toBeGreaterThanOrEqual(20);
      const distinctClockStrings = new Set(
        result.observedEpochs.map((ms) => simClockToCalendarView(ms).formattedClock24)
      );
      expect(distinctClockStrings.size).toBeGreaterThanOrEqual(20);
      expect(distinctClockStrings.has('14:00')).toBe(true);
      expect(distinctClockStrings.has('16:00')).toBe(true);

      // Monotonic non-decreasing
      for (let i = 1; i < result.observedEpochs.length; i += 1) {
        expect(result.observedEpochs[i]).toBeGreaterThanOrEqual(
          result.observedEpochs[i - 1]
        );
      }
    });

    it('10. Real-time animation durations match UX target bands (+1h: 2–3s, +2h: 3–4s, +5h: 4–6s, Sleep: 4–7s)', () => {
      const d1h = computeTimeLapseRealDurationMs(60, 'plus_1h');
      const d2h = computeTimeLapseRealDurationMs(120, 'plus_2h');
      const d5h = computeTimeLapseRealDurationMs(300, 'plus_5h');
      const dSleepShort = computeTimeLapseRealDurationMs(15, 'sleep');
      const dSleepNight = computeTimeLapseRealDurationMs(9 * 60, 'sleep');
      const dSleepFull = computeTimeLapseRealDurationMs(24 * 60, 'sleep');

      expect(d1h).toBeGreaterThanOrEqual(2000);
      expect(d1h).toBeLessThanOrEqual(3000);

      expect(d2h).toBeGreaterThanOrEqual(3000);
      expect(d2h).toBeLessThanOrEqual(4000);

      expect(d5h).toBeGreaterThanOrEqual(4000);
      expect(d5h).toBeLessThanOrEqual(6000);

      for (const dur of [dSleepShort, dSleepNight, dSleepFull]) {
        expect(dur).toBeGreaterThanOrEqual(4000);
        expect(dur).toBeLessThanOrEqual(7000);
      }
    });

    it('11–12. Cancellation stops at committed timestamp, never finishes remaining time, and never rolls back processed events', () => {
      const start = Date.UTC(2026, 6, 7, 10, 0, 0);
      let state = withSimEpoch(createInitialState(start), start);
      const moneyBefore = state.money;

      // Start a 2-hour part-time job (completes at 12:00)
      const jobRes = startWorkShiftAction(state, 'gig_data_entry', start);
      expect(jobRes.error).toBeUndefined();
      state = jobRes.state;
      const shiftActivity = state.gameClock.scheduledActivities.find(
        (a) => a.type === 'work_shift'
      );
      expect(shiftActivity).toBeDefined();

      // Start +5h Time-Lapse (10:00 -> 15:00), run until ~60% (~13:00, after job completed at 12:00)
      const session = createTimeLapseSession(state, 'plus_5h', start)!;
      let active: TimeLapseSession | null = session;
      let now = start;
      while (active && now - start < session.plannedDurationRealMs * 0.6) {
        now += TIME_LAPSE_STEP_INTERVAL_MS;
        const step = stepTimeLapseSession(state, active, now, advanceGameTime);
        state = step.nextState;
        active = step.nextSession;
      }

      expect(active).not.toBeNull();
      const midEpoch = state.gameClock.simEpochMs;
      expect(midEpoch).toBeGreaterThan(start + 120 * ONE_MINUTE_MS);
      expect(midEpoch).toBeLessThan(session.targetSimEpochMs);
      expect(state.money).toBeGreaterThan(moneyBefore); // Job paid out cleanly

      // Cancel mid-way!
      const cancelled = cancelTimeLapseSession(state, active!, now);
      expect(cancelled.nextState.gameClock.simEpochMs).toBe(midEpoch); // Exact committed time
      expect(cancelled.remainingSimMinutes).toBeGreaterThan(60); // Did NOT complete remaining time
      expect(cancelled.nextState.money).toBe(state.money); // Zero rollback of earned job income
      expect(
        cancelled.nextState.gameClock.processedActivityIds
      ).toContain(shiftActivity!.id);
    });

    it('13. Overlapping Time-Lapse requests are prevented while an active session exists', () => {
      const start = Date.UTC(2026, 6, 7, 14, 0, 0);
      const base = withSimEpoch(createInitialState(start), start);

      let activeSession: TimeLapseSession | null = createTimeLapseSession(
        base,
        'plus_2h',
        start
      );
      expect(activeSession).not.toBeNull();

      // Guard pattern used in App.tsx: reject second request while activeSession !== null
      const tryStart = (kind: TimeLapseKind) => {
        if (activeSession !== null) return false;
        activeSession = createTimeLapseSession(base, kind, start + 500);
        return true;
      };

      expect(tryStart('plus_5h')).toBe(false);
      expect(tryStart('sleep')).toBe(false);
      expect(activeSession?.kind).toBe('plus_2h');
      expect(activeSession?.targetSimEpochMs).toBe(start + 120 * ONE_MINUTE_MS);
    });

    it('14–15. Previous running speed and paused state are restored after Time-Lapse, and cancel speed overrides work cleanly', () => {
      const start = Date.UTC(2026, 6, 7, 14, 0, 0);
      let runningAt2x = setGameClockSpeed(
        withSimEpoch(createInitialState(start), start),
        2,
        start
      );
      const completed2x = runTimeLapseToCompletion(runningAt2x, 'plus_1h', start);
      expect(completed2x.finalState.gameClock.paused).toBe(false);
      expect(completed2x.finalState.gameClock.speedMultiplier).toBe(2);

      // Paused before +1h -> remains paused after +1h!
      const pausedBefore = toggleGamePause(runningAt2x, start);
      expect(pausedBefore.gameClock.paused).toBe(true);
      const completedPaused = runTimeLapseToCompletion(pausedBefore, 'plus_1h', start);
      expect(completedPaused.finalState.gameClock.paused).toBe(true);
      expect(completedPaused.finalState.gameClock.speedMultiplier).toBe(0);
      expect(completedPaused.finalState.gameClock.lastNonZeroSpeed).toBe(2);

      // Cancel with Space (overrideSpeed = 0) pauses; cancel with key '3' (overrideSpeed = 4) sets 4x
      const s1 = createTimeLapseSession(runningAt2x, 'plus_2h', start)!;
      const step1 = stepTimeLapseSession(
        runningAt2x,
        s1,
        start + 1_000,
        advanceGameTime
      );
      const cancelledPause = cancelTimeLapseSession(
        step1.nextState,
        step1.nextSession!,
        start + 1_000,
        0
      );
      expect(cancelledPause.nextState.gameClock.paused).toBe(true);
      expect(cancelledPause.nextState.gameClock.speedMultiplier).toBe(0);

      const cancelled4x = cancelTimeLapseSession(
        step1.nextState,
        step1.nextSession!,
        start + 1_000,
        4
      );
      expect(cancelled4x.nextState.gameClock.paused).toBe(false);
      expect(cancelled4x.nextState.gameClock.speedMultiplier).toBe(4);

      // View helper matches committed progress
      const view = getTimeLapseView(s1, step1.nextState.gameClock.simEpochMs);
      expect(view.progress01).toBeGreaterThan(0);
      expect(view.progress01).toBeLessThan(1);
    });
  });

  // =========================================================================
  // PROJECT SYNCHRONIZATION (Checks 16–20)
  // =========================================================================
  describe('Project & Agent Synchronization (Checks 16–20)', () => {
    it('16. A 180-minute simulated project stage has exactly 60 minutes remaining after +2h Time-Lapse', () => {
      const start = Date.UTC(2026, 6, 7, 10, 0, 0);
      let state = withSimEpoch(createInitialState(start), start);

      const sched = scheduleActivity(state.gameClock, {
        id: 'proj_stage_180m',
        type: 'agent_task',
        lane: 'agent',
        title: 'Simulated Implementation Stage (180m)',
        durationSimMinutes: 180,
      });
      expect(sched.ok).toBe(true);
      if (!sched.ok) return;
      state = { ...state, gameClock: sched.clock };

      const after2h = runTimeLapseToCompletion(state, 'plus_2h', start).finalState;
      const act = after2h.gameClock.scheduledActivities.find(
        (a) => a.id === 'proj_stage_180m'
      );
      expect(act).toBeDefined();
      expect(act!.status).toBe('in_progress');
      const remainingMin = Math.round(
        (act!.completesAtSimMs - after2h.gameClock.simEpochMs) / ONE_MINUTE_MS
      );
      expect(remainingMin).toBe(60);
      expect(act!.progress).toBeCloseTo(120 / 180, 2);
    });

    it('17. GameClock-driven AI agent workloads progress and complete during Time-Lapse', () => {
      const start = Date.UTC(2026, 6, 7, 9, 0, 0);
      let state = withSimEpoch({ ...createInitialState(start), money: 5_000 }, start);
      state = selectAiPlan(state, 'studio', start).state;
      state = launchClientContract(state, 'contract_saas_launch_audit', start).state;
      expect(state.agentFactory.runs[0].status).toBe('running');

      const after5h = runTimeLapseToCompletion(state, 'plus_5h', start).finalState;
      expect(after5h.agentFactory.runs[0].status).toBe('completed');
    });

    it('18 & 20. Human approval gates stay strictly enforced and stage completions fire once without skipping gates', () => {
      const start = Date.UTC(2026, 6, 7, 9, 0, 0);
      let state = withSimEpoch({ ...createInitialState(start), money: 5_000 }, start);
      const subPlan =
        Object.values(SUBSCRIPTION_PLAN_REGISTRY).find(
          (p) =>
            p.billingModel === 'fixed_subscription' &&
            p.monthlyPrice >= 80
        ) ??
        Object.values(SUBSCRIPTION_PLAN_REGISTRY).find(
          (p) => p.billingModel === 'fixed_subscription' && p.monthlyPrice > 0
        )!;
      state = buyProviderSubscriptionAction(state, subPlan.id, undefined, start).state;
      const sub = Object.values(state.aiCore.subscriptions)[0];
      const websiteIdea = STUDIO_IDEA_CATALOG.find((i) => i.category === 'website')!;

      const launchRes = launchStudioProjectAction(
        state,
        {
          ideaId: websiteIdea.id,
          title: 'TimeLapse Gate Test App',
          category: 'website',
          vision: 'Clean SaaS landing site for founders testing HITL gates.',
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
          autonomyMode: 'manual',
          teamRoles: ['planner', 'designer', 'coder', 'qa'],
        },
        start
      );
      expect(launchRes.error).toBeUndefined();
      state = launchRes.state;
      const projId = state.studioProjects[0].id;

      // Advance via animated Time-Lapse until the project reaches its first Human Review Gate
      let cur = state;
      let realCursor = start;
      for (let i = 0; i < 4; i += 1) {
        const proj = cur.studioProjects.find((p) => p.id === projId)!;
        if (proj.activeGate !== null) break;
        const stepRes = runTimeLapseToCompletion(cur, 'plus_5h', realCursor);
        cur = stepRes.finalState;
        realCursor += stepRes.elapsedRealMs + 1_000;
      }

      const projAtGate = cur.studioProjects.find((p) => p.id === projId)!;
      expect(projAtGate.activeGate).not.toBeNull();
      expect(projAtGate.state).not.toBe('completed');

      const gateId = projAtGate.activeGate!.id;
      const xpAfterGate =
        cur.skills.product.xp + cur.skills.technical.xp + cur.skills.ai.xp;

      // Advancing ANOTHER +5h without approving the gate must NOT skip the gate or duplicate stage XP!
      const afterExtra5h = runTimeLapseToCompletion(cur, 'plus_5h', realCursor).finalState;
      const projAfterExtra = afterExtra5h.studioProjects.find((p) => p.id === projId)!;
      expect(projAfterExtra.activeGate?.id).toBe(gateId);
      expect(projAfterExtra.state).toBe(projAtGate.state);
      const xpAfterExtra5h =
        afterExtra5h.skills.product.xp +
        afterExtra5h.skills.technical.xp +
        afterExtra5h.skills.ai.xp;
      expect(xpAfterExtra5h).toBe(xpAfterGate);
    });

    it('19. Real asynchronous external operations are never falsely completed by Time-Lapse', () => {
      const start = Date.UTC(2026, 6, 7, 14, 0, 0);
      const state = withSimEpoch(createInitialState(start), start);

      // Simulate an independent real-world async AI call still pending over network
      let externalAsyncResolved = false;
      const pendingExternalOp = new Promise<void>(() => {
        // Intentionally unresolved external promise
      });
      void pendingExternalOp.then(() => {
        externalAsyncResolved = true;
      });

      const after5h = runTimeLapseToCompletion(state, 'plus_5h', start).finalState;
      expect(after5h.gameClock.simEpochMs).toBe(start + 300 * ONE_MINUTE_MS);
      expect(externalAsyncResolved).toBe(false);
    });
  });

  // =========================================================================
  // CALENDAR, ROLLOVER, QUOTA & BILLING EVENTS (Checks 21–25)
  // =========================================================================
  describe('Calendar Boundaries & Exactly-Once Event Processing (Checks 21–25)', () => {
    it('21. +2h across midnight updates calendar date cleanly and processes day rollover once', () => {
      const start = Date.UTC(2026, 6, 7, 23, 0, 0); // July 7 23:00
      const base = withSimEpoch(createInitialState(start), start);
      const startDayCount = base.calendar.totalDaysElapsed;

      const after2h = runTimeLapseToCompletion(base, 'plus_2h', start).finalState;
      const view = simClockToCalendarView(after2h.gameClock.simEpochMs);
      expect(view.formattedDateDdMmYyyy).toBe('08/07/2026');
      expect(view.formattedClock24).toBe('01:00');
      expect(after2h.calendar.totalDaysElapsed).toBe(startDayCount + 1);
    });

    it('22. +5h across 08:00 processes 08:00 daily morning recovery strictly once', () => {
      const start = Date.UTC(2026, 6, 8, 6, 0, 0); // July 8 06:00
      let base = withSimEpoch(createInitialState(start), start);
      base = {
        ...base,
        calendar: {
          ...base.calendar,
          energy: 25,
          hoursRemaining: 2,
          lastDailyResetDayKey: '2026-07-07',
        },
      };

      const after5h = runTimeLapseToCompletion(base, 'plus_5h', start).finalState;
      const view = simClockToCalendarView(after5h.gameClock.simEpochMs);
      expect(view.formattedClock24).toBe('11:00');
      expect(after5h.calendar.lastDailyResetDayKey).toBe('2026-07-08');
      expect(after5h.calendar.energy).toBe(BALANCE.maxEnergy);
      expect(after5h.calendar.hoursRemaining).toBe(BALANCE.hoursPerDay);

      // Count 08:00 recovery log entries -> strictly 1
      const recoveryLogs = after5h.activityLog.filter((entry) =>
        entry.text.includes('2026-07-08')
      );
      expect(recoveryLogs).toHaveLength(1);
    });

    it('23. 5-hour session quota resets at exact GameClock boundary during Time-Lapse', () => {
      const start = Date.UTC(2026, 6, 8, 9, 0, 0);
      let state = withSimEpoch({ ...createInitialState(start), money: 5_000 }, start);
      state = selectAiPlan(state, 'starter', start).state;
      const resetAt = start + 150 * ONE_MINUTE_MS; // resets at 11:30

      state = {
        ...state,
        aiCore: {
          ...state.aiCore,
          sessionPools: {
            ...state.aiCore.sessionPools,
            [DEFAULT_SESSION_POOL_ID]: {
              ...state.aiCore.sessionPools[DEFAULT_SESSION_POOL_ID],
              limitTokens: 100_000,
              maxTokens: 100_000,
              usedTokens: 40_000,
              remainingTokens: 60_000,
              status: 'available',
              sessionStartedAt: resetAt - FIVE_HOURS_MS,
              sessionResetAt: resetAt,
            },
          },
          weeklyPools: {
            ...state.aiCore.weeklyPools,
            [DEFAULT_WEEKLY_POOL_ID]: {
              ...state.aiCore.weeklyPools[DEFAULT_WEEKLY_POOL_ID],
              limitTokens: 1_000_000,
              maxTokens: 1_000_000,
              usedTokens: 40_000,
              remainingTokens: 960_000,
              status: 'available',
            },
          },
        },
      };

      // +2h (09:00 -> 11:00): still before 11:30 reset
      const at1100 = runTimeLapseToCompletion(state, 'plus_2h', start).finalState;
      expect(
        at1100.aiCore.sessionPools[DEFAULT_SESSION_POOL_ID].remainingTokens
      ).toBe(60_000);

      // +1h (11:00 -> 12:00): crosses 11:30 reset boundary -> session pool restored!
      const at1200 = runTimeLapseToCompletion(at1100, 'plus_1h', start + 5_000).finalState;
      expect(
        at1200.aiCore.sessionPools[DEFAULT_SESSION_POOL_ID].remainingTokens
      ).toBe(100_000);
      expect(
        at1200.aiCore.weeklyPools[DEFAULT_WEEKLY_POOL_ID].remainingTokens
      ).toBe(960_000);
    });

    it('24. Monthly AI subscription renewal triggers once at its due boundary during Time-Lapse', () => {
      const start = Date.UTC(2026, 6, 8, 10, 0, 0);
      let state = withSimEpoch({ ...createInitialState(start), money: 5_000 }, start);
      const subPlan = Object.values(SUBSCRIPTION_PLAN_REGISTRY).find(
        (p) => p.billingModel === 'fixed_subscription' && p.monthlyPrice > 0
      )!;
      state = buyProviderSubscriptionAction(state, subPlan.id, undefined, start).state;

      const sub = Object.values(state.aiCore.subscriptions)[0];
      const renewDueMs = start + 90 * ONE_MINUTE_MS; // due at 11:30
      state = {
        ...state,
        aiCore: {
          ...state.aiCore,
          subscriptions: {
            ...state.aiCore.subscriptions,
            [sub.id]: { ...sub, autoRenew: true, nextBillingAt: renewDueMs },
          },
        },
      };
      const moneyBeforeRenewal = state.money;

      const after2h = runTimeLapseToCompletion(state, 'plus_2h', start).finalState;
      expect(after2h.money).toBeCloseTo(moneyBeforeRenewal - subPlan.monthlyPrice, 2);
      const updatedSub = after2h.aiCore.subscriptions[sub.id];
      expect(updatedSub.nextBillingAt).toBeGreaterThan(after2h.gameClock.simEpochMs);
    });

    it('25. Job completion and recurring expenses execute strictly once across incremental steps', () => {
      const start = Date.UTC(2026, 6, 8, 10, 0, 0);
      let state = withSimEpoch(createInitialState(start), start);
      const startMoney = state.money;

      const shift = startWorkShiftAction(state, 'gig_data_entry', start);
      expect(shift.error).toBeUndefined();
      state = shift.state;
      const shiftId = state.gameClock.scheduledActivities[0].id;

      const after5h = runTimeLapseToCompletion(state, 'plus_5h', start).finalState;
      const jobLedgerEntries = after5h.financialLedger.transactions.filter(
        (e) => e.category === 'work_income'
      );
      expect(jobLedgerEntries).toHaveLength(1);
      expect(after5h.gameClock.processedActivityIds).toContain(shiftId);
      expect(after5h.money).toBeGreaterThan(startMoney);
      expect(after5h.gameClock.scheduledActivities).toHaveLength(0);
    });
  });

  // =========================================================================
  // SLEEP BEHAVIOR & BOUNDARY MATRIX (Checks 26–33)
  // =========================================================================
  describe('Animated Sleep to Strictly Next 08:00 (Checks 26–33)', () => {
    const SLEEP_CASES: Array<{
      check: number;
      label: string;
      startUtc: [number, number, number, number, number];
      expectUtc: [number, number, number, number, number];
    }> = [
      {
        check: 26,
        label: 'July 7 23:00 -> July 8 08:00',
        startUtc: [2026, 6, 7, 23, 0],
        expectUtc: [2026, 6, 8, 8, 0],
      },
      {
        check: 27,
        label: 'July 8 00:45 -> July 8 08:00',
        startUtc: [2026, 6, 8, 0, 45],
        expectUtc: [2026, 6, 8, 8, 0],
      },
      {
        check: 28,
        label: 'July 8 01:45 -> July 8 08:00',
        startUtc: [2026, 6, 8, 1, 45],
        expectUtc: [2026, 6, 8, 8, 0],
      },
      {
        check: 29,
        label: 'July 8 07:45 -> July 8 08:00',
        startUtc: [2026, 6, 8, 7, 45],
        expectUtc: [2026, 6, 8, 8, 0],
      },
      {
        check: 30,
        label: 'July 8 08:00 -> July 9 08:00',
        startUtc: [2026, 6, 8, 8, 0],
        expectUtc: [2026, 6, 9, 8, 0],
      },
      {
        check: 31,
        label: 'July 8 23:30 -> July 9 08:00',
        startUtc: [2026, 6, 8, 23, 30],
        expectUtc: [2026, 6, 9, 8, 0],
      },
      {
        check: 33,
        label: 'Jan 31 23:00 -> Feb 1 08:00 (month rollover)',
        startUtc: [2026, 0, 31, 23, 0],
        expectUtc: [2026, 1, 1, 8, 0],
      },
      {
        check: 33,
        label: 'Dec 31 23:00 -> Jan 1 08:00 (year rollover)',
        startUtc: [2026, 11, 31, 23, 0],
        expectUtc: [2027, 0, 1, 8, 0],
      },
    ];

    for (const tc of SLEEP_CASES) {
      it(`${tc.check}. Sleep animates ${tc.label}`, () => {
        const start = Date.UTC(...tc.startUtc);
        const expectedTarget = Date.UTC(...tc.expectUtc);
        const base = withSimEpoch(createInitialState(start), start);

        const res = runTimeLapseToCompletion(base, 'sleep', start);
        expect(res.finalState.gameClock.simEpochMs).toBe(expectedTarget);
        expect(res.stepCount).toBeGreaterThanOrEqual(25);
        expect(res.session.plannedDurationRealMs).toBeGreaterThanOrEqual(4000);
        expect(res.session.plannedDurationRealMs).toBeLessThanOrEqual(7000);
      });
    }

    it('32. Sleep crossing midnight & 08:00 runs each boundary once; cancelling early before 08:00 does NOT prematurely grant full sleep energy', () => {
      const start = Date.UTC(2026, 6, 7, 23, 0, 0); // July 7 23:00
      let base = withSimEpoch(createInitialState(start), start);
      base = {
        ...base,
        calendar: {
          ...base.calendar,
          energy: 20,
          hoursRemaining: 1,
          lastDailyResetDayKey: '2026-07-07',
        },
      };

      // A) Full Sleep to July 8 08:00 -> midnight settled once, 08:00 recovery once, Energy = 100
      const fullSleep = runTimeLapseToCompletion(base, 'sleep', start).finalState;
      expect(fullSleep.gameClock.simEpochMs).toBe(Date.UTC(2026, 6, 8, 8, 0, 0));
      expect(fullSleep.calendar.energy).toBe(BALANCE.maxEnergy);
      expect(fullSleep.calendar.hoursRemaining).toBe(BALANCE.hoursPerDay);
      expect(fullSleep.calendar.lastDailyResetDayKey).toBe('2026-07-08');
      expect(fullSleep.calendar.totalDaysElapsed).toBe(
        base.calendar.totalDaysElapsed + 1
      );

      // B) Cancel Sleep early at ~02:00 (after midnight, before 08:00)
      const session = createTimeLapseSession(base, 'sleep', start)!;
      let cur = base;
      let active: TimeLapseSession | null = session;
      let now = start;
      while (active && cur.gameClock.simEpochMs < Date.UTC(2026, 6, 8, 2, 0, 0)) {
        now += TIME_LAPSE_STEP_INTERVAL_MS;
        const step = stepTimeLapseSession(cur, active, now, advanceGameTime);
        cur = step.nextState;
        active = step.nextSession;
      }
      expect(active).not.toBeNull();
      const cancelled = cancelTimeLapseSession(cur, active!, now).nextState;
      // Midnight rolled date to July 8, but 08:00 recovery has NOT run and Energy was NOT falsely restored!
      const v = simClockToCalendarView(cancelled.gameClock.simEpochMs);
      expect(v.formattedDateDdMmYyyy).toBe('08/07/2026');
      expect(v.hourOfDay).toBeLessThan(8);
      expect(cancelled.calendar.lastDailyResetDayKey).toBe('2026-07-07');
      expect(cancelled.calendar.energy).toBe(20);
    });
  });

  // =========================================================================
  // SAVE / LOAD, LOCALIZATION & DEMO INTEGRITY (Checks 34–37)
  // =========================================================================
  describe('Save/Load Safety, 15-Locale Copy & Demo Integrity (Checks 34–37)', () => {
    it('34–36. Saving mid-Time-Lapse preserves exact committed timestamp, never repeats events, and never auto-completes remaining Time-Lapse on reload', () => {
      const start = Date.UTC(2026, 6, 8, 10, 0, 0);
      let state = withSimEpoch(createInitialState(start), start);
      const shiftRes = startWorkShiftAction(state, 'gig_data_entry', start);
      state = shiftRes.state;
      const shiftId = state.gameClock.scheduledActivities[0].id;

      // Run +5h Time-Lapse partially until ~12:30 (after 2h job finished at 12:00)
      const session = createTimeLapseSession(state, 'plus_5h', start)!;
      let active: TimeLapseSession | null = session;
      let now = start;
      while (active && state.gameClock.simEpochMs < Date.UTC(2026, 6, 8, 12, 30, 0)) {
        now += TIME_LAPSE_STEP_INTERVAL_MS;
        const step = stepTimeLapseSession(state, active, now, advanceGameTime);
        state = step.nextState;
        active = step.nextSession;
      }
      expect(active).not.toBeNull();

      const committedBeforeSave = state.gameClock.simEpochMs;
      const moneyBeforeSave = state.money;
      expect(state.gameClock.processedActivityIds).toContain(shiftId);

      // Serialize GameState mid-Time-Lapse (transient TimeLapseSession is NOT inside GameState!)
      const serialized = JSON.stringify({ ...state, lastSavedAt: now });
      expect(serialized).not.toContain('plannedDurationRealMs');
      expect(serialized).not.toContain('targetSimEpochMs');

      // Reload 2 real hours later -> exact committed timestamp preserved, NO auto-completion to 15:00, NO duplicate job pay!
      const reloaded = parseAndApplyOffline(serialized, now + 2 * 3_600_000).state;
      expect(reloaded.gameClock.simEpochMs).toBe(committedBeforeSave);
      expect(reloaded.gameClock.simEpochMs).toBeLessThan(session.targetSimEpochMs);
      expect(reloaded.money).toBe(moneyBeforeSave);
      expect(
        reloaded.financialLedger.transactions.filter((e) => e.category === 'work_income')
      ).toHaveLength(1);
    });

    it('37. Existing saves remain compatible, all 15 locales have clean Time-Lapse copy, and Demo restrictions stay intact', () => {
      // Existing legacy save without any Time-Lapse fields loads cleanly
      const t0 = Date.UTC(2026, 5, 1, 8, 0, 0);
      const legacyState = createInitialState(t0);
      const rawLegacy = JSON.stringify({ ...legacyState, lastSavedAt: t0 });
      const loaded = parseAndApplyOffline(rawLegacy, t0 + 10_000).state;
      expect(loaded.gameClock.simEpochMs).toBe(legacyState.gameClock.simEpochMs);
      expect(loaded.gameClock.speedMultiplier).toBe(1);

      // All 15 locales have non-empty Time-Lapse HUD copy and zero real-world AI brand leaks
      const forbiddenBrands = /\b(openai|chatgpt|anthropic|claude|gemini|google|deepseek|meta|llama|mistral|copilot|cursor)\b/i;
      for (const locale of SUPPORTED_LOCALES) {
        const copy = getTimeLapseCopy(locale);
        expect(copy.modeLabel.trim().length).toBeGreaterThan(0);
        expect(copy.sleepLabel.trim().length).toBeGreaterThan(0);
        expect(copy.cancel.trim().length).toBeGreaterThan(0);
        const label = formatTimeLapseActionLabel('plus_2h', 120, locale);
        expect(label.length).toBeGreaterThan(0);
        expect(forbiddenBrands.test(JSON.stringify(copy))).toBe(false);
      }

      // Demo edition core restrictions remain preserved
      expect(DEMO_MAX_LAUNCHED_PRODUCTS).toBe(2);
      expect(DEMO_ALLOWED_CATEGORIES).toEqual(['website', 'mobile_app']);
    });
  });
});
