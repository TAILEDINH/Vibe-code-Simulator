import { describe, expect, it } from 'vitest';
import {
  advanceDay,
  createInitialState,
  enrollCourse,
  fastForwardGameSimulation,
  launchClientContract,
  selectAiPlan,
  setGameClockSpeed,
  studyCourseModule,
  tickGameSimulation,
  toggleGamePause,
} from '../../../engine/simulation';
import { parseAndApplyOffline } from '../../../engine/storage';
import { DEFAULT_SESSION_POOL_ID, DEFAULT_WEEKLY_POOL_ID, FIVE_HOURS_MS } from '../../ai';

describe('GameClock & Scheduled Activity Engine (Section 2.7 Acceptance Tests 1–10)', () => {
  it('1. Game time advances continuously via tickGameSimulation without time buttons', () => {
    const t0 = Date.UTC(2026, 5, 1, 8, 0, 0);
    let state = createInitialState(t0);
    const startSimMs = state.gameClock.simEpochMs;

    // 5 real seconds at 1x speed (1.0 sim-min/sec) -> +5 simulated minutes
    state = tickGameSimulation(state, t0 + 5_000).state;
    expect(state.gameClock.simEpochMs).toBe(startSimMs + 5 * 60_000);
  });

  it('2-3. Study for 2 hours does NOT jump clock immediately and completes ONLY after full 120 sim-min elapse', () => {
    const t0 = Date.UTC(2026, 5, 1, 8, 0, 0);
    let state = createInitialState(t0);
    state = enrollCourse(state, 'course_design_1', t0).state;
    const simBeforeStudy = state.gameClock.simEpochMs;
    const designXpBefore = state.skills.design.totalXpFromCourses;

    // Schedule Study Module 1 (2 hours)
    state = studyCourseModule(state, t0).state;

    // MUST NOT advance GameClock immediately or grant XP immediately!
    expect(state.gameClock.simEpochMs).toBe(simBeforeStudy);
    expect(state.activeCourse?.modulesCompleted).toBe(0);
    expect(state.skills.design.totalXpFromCourses).toBe(designXpBefore);
    expect(state.gameClock.scheduledActivities).toHaveLength(1);
    expect(state.gameClock.scheduledActivities[0].type).toBe('study');

    // After 119 sim minutes -> STILL in progress, not yet rewarded
    state = fastForwardGameSimulation(state, 119, t0 + 1_000).state;
    expect(state.activeCourse?.modulesCompleted).toBe(0);
    expect(state.skills.design.totalXpFromCourses).toBe(designXpBefore);
    expect(state.gameClock.scheduledActivities[0].progress).toBeGreaterThan(0.95);

    // Final 1 sim minute -> completes at 120m and grants module + XP
    state = fastForwardGameSimulation(state, 1, t0 + 2_000).state;
    expect(state.gameClock.scheduledActivities).toHaveLength(0);
    expect(state.activeCourse?.modulesCompleted).toBe(1);
    expect(state.skills.design.totalXpFromCourses).toBeGreaterThan(designXpBefore);
  });

  it('4-5. Concurrent agent tasks progress while studying and fast-forward processes chronological boundaries', () => {
    const t0 = Date.UTC(2026, 5, 1, 8, 0, 0);
    let state = createInitialState(t0);
    state = { ...state, money: 5_000 };
    state = selectAiPlan(state, 'studio', t0).state;

    // Launch AI contract AND start Player Study at the same time
    state = enrollCourse(state, 'course_ai_1', t0).state;
    state = studyCourseModule(state, t0).state;
    state = launchClientContract(state, 'contract_saas_launch_audit', t0).state;

    // Both player lane ('study') and agent lane ('agent_task') run concurrently!
    expect(state.gameClock.scheduledActivities.length).toBeGreaterThanOrEqual(2);

    // Fast-forward 180 sim minutes -> both study module completes AND parallel/sequential audit contract finishes!
    state = fastForwardGameSimulation(state, 180, t0 + 5_000).state;
    expect(state.activeCourse?.modulesCompleted).toBe(1);
    expect(state.agentFactory.runs[0].status).toBe('completed');
    expect(state.gameClock.completedHistory.length).toBeGreaterThanOrEqual(4);
  });

  it('6-7. Pause freezes simulated time and speed multipliers (1x/2x/4x) scale tick rate accurately', () => {
    const t0 = Date.UTC(2026, 5, 1, 8, 0, 0);
    let state = createInitialState(t0);

    state = toggleGamePause(state, t0);
    expect(state.gameClock.paused).toBe(true);
    const pausedSim = state.gameClock.simEpochMs;
    state = tickGameSimulation(state, t0 + 10_000).state;
    expect(state.gameClock.simEpochMs).toBe(pausedSim);

    // Unpause -> 1x (1 sim-min/s) advances 10 min over 10s; 4x (4 sim-min/s) advances 40 min over 10s
    state = setGameClockSpeed(state, 1, t0 + 10_000);
    state = tickGameSimulation(state, t0 + 20_000).state;
    const after1x = state.gameClock.simEpochMs - pausedSim;
    expect(after1x).toBe(10 * 60_000);

    state = setGameClockSpeed(state, 4, t0 + 20_000);
    state = tickGameSimulation(state, t0 + 30_000).state;
    const after4x = state.gameClock.simEpochMs - (pausedSim + after1x);
    expect(after4x).toBe(40 * 60_000);
  });

  it('8-9. Save/load preserves active study & GameClock state without wall-clock mutation across restarts', () => {
    const t0 = Date.UTC(2026, 5, 1, 8, 0, 0);
    let state = createInitialState(t0);
    state = enrollCourse(state, 'course_design_1', t0).state;
    state = studyCourseModule(state, t0).state;
    const saved = JSON.stringify({ ...state, lastSavedAt: t0 });

    // Reopen 10 real hours later -> GameClock & quota are preserved strictly without wall-clock silent advance!
    const reloadedLater = parseAndApplyOffline(saved, t0 + 10 * 3_600_000).state;
    expect(reloadedLater.gameClock.simEpochMs).toBe(state.gameClock.simEpochMs);
    expect(reloadedLater.activeCourse?.modulesCompleted).toBe(0);
    expect(reloadedLater.gameClock.scheduledActivities).toHaveLength(1);

    // Explicit GameClock advance completes ONCE and processedActivityIds guards against double reward
    const afterAdvance = fastForwardGameSimulation(reloadedLater, 130, t0 + 10 * 3_600_000 + 1_000).state;
    expect(afterAdvance.activeCourse?.modulesCompleted).toBe(1);
    const xpAfterFirstComplete = afterAdvance.skills.design.totalXpFromCourses;

    const replaySave = JSON.stringify({ ...afterAdvance, lastSavedAt: t0 + 30_000 });
    const replayed = parseAndApplyOffline(replaySave, t0 + 60_000).state;
    expect(replayed.activeCourse?.modulesCompleted).toBe(1);
    expect(replayed.skills.design.totalXpFromCourses).toBe(xpAfterFirstComplete);
  });

  it('10. GameClock is the sole time system for 5h & Monday 00:00 quota resets (Real-time mode removed)', () => {
    const t0 = Date.UTC(2026, 5, 1, 8, 0, 0);
    let state = selectAiPlan({ ...createInitialState(t0), money: 5_000 }, 'starter', t0).state;
    const simNow = state.gameClock.simEpochMs;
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
            usedTokens: 20_000,
            remainingTokens: 80_000,
            status: 'available',
            sessionStartedAt: simNow,
            sessionResetAt: simNow + FIVE_HOURS_MS,
          },
        },
        weeklyPools: {
          ...state.aiCore.weeklyPools,
          [DEFAULT_WEEKLY_POOL_ID]: {
            ...state.aiCore.weeklyPools[DEFAULT_WEEKLY_POOL_ID],
            limitTokens: 1_000_000,
            maxTokens: 1_000_000,
            usedTokens: 100_000,
            remainingTokens: 900_000,
            status: 'available',
          },
        },
      },
    };

    // Advancing 4h59m keeps 5h quota consumed
    state = fastForwardGameSimulation(state, 299, t0 + 1_000).state;
    expect(state.aiCore.sessionPools[DEFAULT_SESSION_POOL_ID].remainingTokens).toBe(80_000);

    // Crossing the 5h GameClock boundary resets 5h session quota to 100,000 while weekly remains at 900,000!
    state = fastForwardGameSimulation(state, 2, t0 + 2_000).state;
    expect(state.aiCore.sessionPools[DEFAULT_SESSION_POOL_ID].remainingTokens).toBe(100_000);
    expect(state.aiCore.weeklyPools[DEFAULT_WEEKLY_POOL_ID].remainingTokens).toBe(900_000);

    // Crossing Monday 00:00 resets weekly quota cleanly
    state = advanceDay(state, t0 + 3_000).state;
    state = fastForwardGameSimulation(state, 7 * 24 * 60, t0 + 4_000).state;
    expect(state.aiCore.weeklyPools[DEFAULT_WEEKLY_POOL_ID].remainingTokens).toBe(1_000_000);
  });
});
